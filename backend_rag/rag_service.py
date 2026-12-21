"""Retrieval-Augmented Generation prompt construction and grounded answer synthesis."""

from __future__ import annotations

import os
from typing import Dict, List, Optional, Set

from google import genai

from embeddings import DEFAULT_EMBEDDING_MODEL, generate_embeddings
from vector_store import FaissVectorStore

DEFAULT_QA_MODEL = os.getenv("RAG_QA_MODEL", "gemini-2.5-flash")
DEFAULT_MIN_SIMILARITY = float(os.getenv("RAG_MIN_SIMILARITY", "0.25"))


def build_grounded_prompt(question: str, retrieved: List[Dict]) -> str:
    context_blocks = []
    for i, item in enumerate(retrieved, start=1):
        location = (
            f"Page {item['pageNumber']}"
            if item.get("pageNumber") is not None
            else f"Section {item['chunkIndex'] + 1}"
        )
        similarity_pct = f"{item['similarityScore'] * 100:.1f}%"
        context_blocks.append(
            f"[Source {i} | Document: {item['documentName']} | {location} | Similarity: {similarity_pct}]\n"
            f"{item['text']}"
        )

    joined_context = "\n\n---\n\n".join(context_blocks)
    return f"""SYSTEM ROLE:
You are STUDYVERSE AI, a document-based learning assistant.

INSTRUCTIONS:
1. Answer using only the supplied document context.
2. Do not invent facts or unsupported information.
3. If the context does not contain the answer, clearly say that the uploaded documents do not provide sufficient information.
4. Explain difficult concepts in simple student-friendly language.
5. Keep answers organized and readable.
6. When possible, mention the relevant source document and page number.

DOCUMENT CONTEXT:
{joined_context}

USER QUESTION:
{question}

EXPECTED OUTPUT:
A clear, structured, document-grounded answer with source references."""


def answer_question(
    client: genai.Client,
    store: FaissVectorStore,
    question: str,
    document_ids: Optional[List[str]] = None,
    top_k: int = 5,
    embedding_model: str = DEFAULT_EMBEDDING_MODEL,
    qa_model: str = DEFAULT_QA_MODEL,
    min_similarity: float = DEFAULT_MIN_SIMILARITY,
) -> Dict:
    cleaned_q = question.strip()
    if not cleaned_q:
        raise ValueError("Please enter a question before submitting.")

    if not store.documents or not store.chunks:
        raise ValueError("Please upload at least one PDF or TXT document before asking a question.")

    allowed: Optional[Set[str]] = set(document_ids) if document_ids else None
    q_vec = generate_embeddings(client, [cleaned_q], model=embedding_model)[0]
    raw_hits = store.search(q_vec, top_k=top_k, allowed_doc_ids=allowed)

    sources = [
        {
            "chunkId": chunk["chunk_id"],
            "documentId": chunk["document_id"],
            "documentName": chunk["document_name"],
            "fileType": chunk["file_type"],
            "pageNumber": chunk["page_number"],
            "chunkIndex": chunk["chunk_index"],
            "tokenEstimate": chunk["token_estimate"],
            "similarityScore": round(score, 4),
            "text": chunk["text"],
        }
        for score, chunk in raw_hits
    ]

    selected_docs = [
        d["name"] for d in store.documents if allowed is None or d["id"] in allowed
    ]
    top_similarity = sources[0]["similarityScore"] if sources else 0.0

    if not sources or top_similarity < min_similarity:
        return {
            "answer": (
                "The uploaded documents do not provide sufficient relevant information to answer "
                "this question accurately. Try rephrasing your question or uploading a document "
                "that covers this topic."
            ),
            "sufficientContext": False,
            "topSimilarity": top_similarity,
            "sources": sources,
            "queryStats": {
                "embeddingModel": embedding_model,
                "searchedChunks": len(store.chunks),
                "retrievedChunks": len(sources),
                "topK": top_k,
                "selectedDocuments": selected_docs,
            },
        }

    prompt = build_grounded_prompt(cleaned_q, sources)
    response = client.models.generate_content(
        model=qa_model,
        contents=prompt,
    )
    answer_text = (getattr(response, "text", None) or "").strip()
    if not answer_text:
        answer_text = "The uploaded documents do not provide sufficient information to answer this question."

    insufficient = any(
        phrase in answer_text.lower()
        for phrase in (
            "do not provide sufficient information",
            "does not provide sufficient information",
            "not mentioned in the uploaded documents",
        )
    )

    return {
        "answer": answer_text,
        "sufficientContext": not insufficient,
        "topSimilarity": top_similarity,
        "sources": sources,
        "queryStats": {
            "embeddingModel": embedding_model,
            "searchedChunks": len(store.chunks),
            "retrievedChunks": len(sources),
            "topK": top_k,
            "selectedDocuments": selected_docs,
        },
    }
