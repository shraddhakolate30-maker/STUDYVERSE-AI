"""STUDYVERSE AI — FastAPI RAG Document Intelligence Backend."""

from __future__ import annotations

import hashlib
import os
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from pydantic import BaseModel, Field

from chunker import chunk_document
from embeddings import DEFAULT_EMBEDDING_MODEL, EmbeddingError, generate_embeddings
from extractor import DocumentExtractionError, extract_document
from rag_service import answer_question
from vector_store import FaissVectorStore, VectorStoreError

load_dotenv()

MAX_FILE_BYTES = 15 * 1024 * 1024
DEFAULT_CHUNK_SIZE = int(os.getenv("RAG_CHUNK_SIZE_TOKENS", "800"))
DEFAULT_CHUNK_OVERLAP = int(os.getenv("RAG_CHUNK_OVERLAP_TOKENS", "150"))

app = FastAPI(
    title="STUDYVERSE AI — RAG Document Intelligence API",
    version="1.0.0",
    description="FastAPI + PyPDF + Gemini Embeddings + FAISS Retrieval-Augmented Generation service.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

store = FaissVectorStore(store_dir=os.getenv("RAG_STORE_DIR", ".rag_store"))


def get_gemini_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "MY_GEMINI_API_KEY":
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured. Please set it in your environment.",
        )
    return genai.Client(api_key=api_key)


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    documentIds: Optional[List[str]] = None
    topK: int = Field(default=5, ge=1, le=10)


@app.get("/health")
def health() -> dict:
    return {"ok": True, "documents": len(store.documents), "chunks": len(store.chunks)}


@app.get("/documents")
def list_documents() -> dict:
    return {
        "documents": store.documents,
        "indexStats": {
            "embeddingModel": DEFAULT_EMBEDDING_MODEL,
            "totalChunks": len(store.chunks),
            "chunkSizeTokens": DEFAULT_CHUNK_SIZE,
            "chunkOverlapTokens": DEFAULT_CHUNK_OVERLAP,
            "topKDefault": 5,
        },
    }


@app.post("/upload")
async def upload_documents(
    files: List[UploadFile] = File(...),
    chunkSizeTokens: int = Form(default=DEFAULT_CHUNK_SIZE),
    chunkOverlapTokens: int = Form(default=DEFAULT_CHUNK_OVERLAP),
) -> dict:
    if not files:
        raise HTTPException(status_code=400, detail="Please select at least one PDF or TXT file.")

    chunk_size = min(max(chunkSizeTokens, 200), 1600)
    chunk_overlap = min(max(chunkOverlapTokens, 0), chunk_size // 2)
    client = get_gemini_client()

    processed = []
    errors = []

    for upload in files:
        filename = upload.filename or "untitled"
        try:
            raw = await upload.read()
            content_hash = hashlib.sha256(raw).hexdigest()

            existing = store.find_document_by_hash(
                content_hash, chunk_size, chunk_overlap, DEFAULT_EMBEDDING_MODEL
            )
            if existing:
                processed.append({**existing, "status": "reused"})
                continue

            extracted = extract_document(raw, filename, max_bytes=MAX_FILE_BYTES)
            doc_id = f"doc-{uuid.uuid4().hex[:8]}"
            chunks = chunk_document(
                extracted,
                document_id=doc_id,
                chunk_size_tokens=chunk_size,
                chunk_overlap_tokens=chunk_overlap,
            )
            if not chunks:
                raise DocumentExtractionError(f"No readable chunks created from '{filename}'.")

            vectors = generate_embeddings(
                client,
                [c.text for c in chunks],
                model=DEFAULT_EMBEDDING_MODEL,
            )
            doc_record = {
                "id": doc_id,
                "name": extracted.file_name,
                "fileType": extracted.file_type,
                "fileSizeBytes": len(raw),
                "contentHash": content_hash,
                "pageCount": extracted.page_count,
                "characterCount": extracted.total_chars,
                "chunkCount": len(chunks),
                "encoding": extracted.encoding,
                "chunkSizeTokens": chunk_size,
                "chunkOverlapTokens": chunk_overlap,
                "embeddingModel": DEFAULT_EMBEDDING_MODEL,
                "embeddingDimension": int(vectors.shape[1]),
                "status": "indexed",
                "uploadedAt": datetime.now(timezone.utc).isoformat(),
            }
            store.add_document(doc_record, chunks, vectors)
            processed.append(doc_record)
        except DocumentExtractionError as exc:
            errors.append({"fileName": filename, "error": str(exc)})
        except (EmbeddingError, VectorStoreError) as exc:
            errors.append({"fileName": filename, "error": str(exc)})
        except Exception as exc:
            errors.append({"fileName": filename, "error": f"Unexpected processing error: {exc}"})

    if not processed and errors:
        raise HTTPException(status_code=400, detail={"documents": [], "errors": errors})

    return {"documents": processed, "errors": errors, "index": list_documents()["indexStats"]}


@app.delete("/documents/{document_id}")
def delete_document(document_id: str) -> dict:
    removed = store.remove_document(document_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Document not found.")
    return {"deleted": True, "index": list_documents()["indexStats"]}


@app.post("/rebuild")
def rebuild_index() -> dict:
    stats = store.rebuild_index()
    return {"rebuilt": True, **stats}


@app.post("/ask")
def ask_documents(body: AskRequest) -> dict:
    client = get_gemini_client()
    try:
        return answer_question(
            client=client,
            store=store,
            question=body.question,
            document_ids=body.documentIds,
            top_k=body.topK,
            embedding_model=DEFAULT_EMBEDDING_MODEL,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except (EmbeddingError, VectorStoreError) as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Answer generation failed: {exc}") from exc
