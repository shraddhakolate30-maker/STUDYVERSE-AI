# STUDYVERSE AI — RAG Document Intelligence Architecture & Setup

## Runtime Note (Important Transparency)
This repository contains **both**:
1. **Live Integrated RAG Engine (`/server_rag.ts` mounted in `/server.ts`)** — powers the running STUDYVERSE AI web application directly inside Node.js environments (including AI Studio preview) using `pdfjs-dist` (PDF page extraction), multi-encoding TXT decoding, token-aware sliding-window chunking, real `gemini-embedding-2` embeddings with SHA-256 deduplication, an L2-normalized Float32 inner-product similarity index persisted on disk (`.rag_store/index.json`), and grounded answers via `gemini-helium`.
2. **Standalone Python FastAPI + PyPDF + FAISS Microservice (`/backend_rag/`)** — complete modular Python implementation ready to run locally or deploy on Python hosting with `uvicorn`.

## 1. Local Setup (Python FastAPI + PyPDF + FAISS)
```bash
cd backend_rag
python3 -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Add your real GEMINI_API_KEY inside .env
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Verify health: `GET http://localhost:8000/health`

## 2. RAG Pipeline Architecture
```text
User Upload (PDF / TXT)
  -> Validation (format, non-empty, <= 15 MB)
  -> Text Extraction (PyPDF page-by-page / pdfjs-dist; UTF-8/UTF-16/Latin-1 TXT)
     [Scanned / image-only PDFs explicitly flagged as requiring OCR]
  -> Sentence-Aware Sliding-Window Chunking (~800 tokens, ~150 token overlap)
     [Preserves documentId, documentName, pageNumber, chunkIndex, tokenEstimate]
  -> SHA-256 Deduplication Check (skips re-embedding unchanged files)
  -> Gemini Embedding API (`gemini-embedding-2`) -> L2-normalized float32 vectors
  -> FAISS `IndexFlatIP` (exact cosine similarity via inner product)

User Question
  -> Embed Question with `gemini-embedding-2` (L2-normalized)
  -> FAISS Similarity Search (Top-K = 5, optional multi-document filter)
  -> Minimum Similarity Gate (default 0.25)
  -> Structured Grounded Prompt (system role, rules, numbered context blocks, question)
  -> Gemini Answer Generation
  -> Answer + Expandable Source Context Cards (filename, page, similarity, excerpt)
```

## 3. Why 800 Tokens with 150-Token Overlap?
- **800 tokens (~3,200 characters)** keeps complete conceptual explanations, definitions, and worked examples inside a single retrieval unit without drowning the generator prompt in irrelevant paragraphs.
- **150 tokens (~600 characters, ~18.75% overlap)** preserves continuity across chunk boundaries so sentences, formulas, or ideas split near the end of one chunk remain intact at the start of the next.
- Both values are configurable in the upload UI and via environment variables (`RAG_CHUNK_SIZE_TOKENS`, `RAG_CHUNK_OVERLAP_TOKENS`).

## 4. Structured Grounded Prompt Design
Every query injects the top retrieved chunks into a strict prompt instructing the model to:
1. Answer **only** using the supplied document context.
2. Never invent unsupported facts.
3. Explicitly state when uploaded documents do not provide sufficient information.
4. Explain difficult concepts in simple, student-friendly language.
5. Cite relevant source document names and page numbers.

## 5. Error Handling & Validation
Handled cleanly without crashing:
- Unsupported file formats (only `.pdf` and `.txt` accepted)
- Empty (0-byte) files or files > 15 MB
- Password-protected / corrupted PDFs
- Scanned or image-only PDFs (clearly reports OCR is required)
- Empty questions & questions submitted before uploading any document
- Embedding API errors, rate limits (429 backoff retry), and dimension mismatch
- Vector search errors and low-relevance queries (insufficient context response)

## 6. Sample Test Cases
1. **PDF Upload & Grounded QA**: Upload a lecture PDF, verify extracted pages & chunk count, ask a specific question from page 2, confirm answer cites `(file.pdf, Page 2)` and source card shows matching passage.
2. **TXT Upload**: Upload a UTF-8 or Latin-1 `.txt` study sheet and verify encoding label & grounded answer.
3. **Unrelated Question (Hallucination Check)**: Ask a question unrelated to uploaded documents (e.g., *"Who won the 2022 World Cup?"* against a biology PDF). Confirm response explicitly reports insufficient document information.
4. **Multi-Document Filter**: Upload 2 documents, filter query to only Document A, verify returned source cards contain only Document A chunks.
5. **Invalid / Empty Input**: Upload a `.csv` or 0-byte file, or click Ask with empty input — verify clear error message without crash.
6. **Deletion & Rebuild**: Remove a document and ask about it again; confirm index no longer retrieves its chunks.
