# STUDYVERSE AI

> **Your Learning. Your Pace. Your AI Companion.**

**STUDYVERSE AI** is a full-stack, AI-powered student learning web application built with React, TypeScript, Tailwind CSS, Express, and the Google Gemini API. It combines an 11-section student learning workspace with a 12th module — **AI Document Intelligence** — implementing an Intermediate-level Retrieval-Augmented Generation (RAG) system for grounded question answering over uploaded PDF and TXT study materials.

- **Repository URL:** `https://github.com/<your-username>/<your-repo-name>` *(placeholder — replace with your repository URL)*
- **Submission Context:** ShadowFox AI Engineering Internship (Beginner + Intermediate Level)
- **Design Theme:** Matte Black (`#0D0D0F`) & Charcoal (`#19191F`) with Soft Pastel accents — Lavender (`#C8B6FF`), Pink (`#F4B8D0`), Mint (`#B8E6D0`), and Peach (`#FFD6B0`)

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [Key Features](#4-key-features)
5. [AI Document Intelligence Overview](#5-ai-document-intelligence-overview)
6. [Supported File Formats](#6-supported-file-formats)
7. [RAG Architecture and Workflow](#7-rag-architecture-and-workflow)
8. [Document Extraction and Chunking Strategy](#8-document-extraction-and-chunking-strategy)
9. [Embedding Generation](#9-embedding-generation)
10. [FAISS Vector Search](#10-faiss-vector-search)
11. [Grounded Answer Generation](#11-grounded-answer-generation)
12. [Source Context and Citation Support](#12-source-context-and-citation-support)
13. [Technology Stack](#13-technology-stack)
14. [Project Folder Structure](#14-project-folder-structure)
15. [Installation and Setup Instructions](#15-installation-and-setup-instructions)
16. [Environment Variables](#16-environment-variables)
17. [How to Run the Project](#17-how-to-run-the-project)
18. [Testing and Verification](#18-testing-and-verification)
19. [Screenshots](#19-screenshots)
20. [Limitations](#20-limitations)
21. [Future Enhancements](#21-future-enhancements)
22. [Author and Acknowledgements](#22-author-and-acknowledgements)

---

## 1. Project Overview

STUDYVERSE AI brings together everyday student study workflows — quizzes, note summarization, concept explanations, pronunciation practice with English and Marathi support, vocabulary building, writing improvement, study planning, progress analytics, and supportive encouragement — alongside a document-grounded RAG assistant.

### Important Runtime Distinction

This repository intentionally contains **two verified RAG backend implementations**:

| Implementation | Location | Runtime | Purpose |
| :--- | :--- | :--- | :--- |
| **Live Integrated RAG Backend** | `server.ts` + `server_rag.ts` | Node.js / Express (port `3000`) | Powers the **live running web application** (including the AI Studio preview environment where `pip` / `fastapi` are not preinstalled). Uses `pdfjs-dist` (`legacy/build/pdf.mjs`), `gemini-embedding-2`, an L2-normalized Float32 cosine-similarity vector store persisted to `.rag_store/index.json`, and `gemini-helium` via `@google/genai` (`ai.interactions.create`). |
| **Standalone Python FastAPI RAG Microservice** | `backend_rag/` | Python 3.11+ / FastAPI / Uvicorn (port `8000`) | Implements the modular **Python + FastAPI + Pydantic + PyPDF + FAISS (`IndexFlatIP`)** backend requested for the ShadowFox AI Engineering Internship specification. Syntax-checked with `python3 -m py_compile` and ready to run locally. |

Both backends share the same core RAG design: strict PDF/TXT validation, scanned-PDF detection, ~800-token chunking with ~150-token overlap, SHA-256 deduplication, `gemini-embedding-2` embeddings, L2-normalized inner-product cosine retrieval (Top-K = 5 default), minimum similarity gating (`0.25`), structured grounded prompts, and source-citation metadata.

---

## 2. Problem Statement

Students routinely juggle scattered textbooks, lecture PDFs, vocabulary lists, mock quizzes, and written assignments across multiple disconnected tools. When using general-purpose AI chatbots directly for exam preparation, two core issues arise:

1. **Lack of Grounding (Hallucinations):** Standard chatbots often blend syllabus content with external assumptions or confidently invent answers when a document does not cover a question.
2. **Poor Study Workflow Cohesion:** Turning notes into structured quizzes, practicing pronunciation (especially for bilingual English/Marathi learners), polishing exam answers, and tracking consistency typically require switching between several apps.

STUDYVERSE AI addresses both challenges in one unified, calm, student-friendly interface with strict document-grounded question answering.

---

## 3. Project Objectives

- Provide an accessible, responsive, Matte Black + Soft Pastel learning dashboard covering core student study needs.
- Keep all Gemini API keys strictly on the server side via environment variables (`process.env.GEMINI_API_KEY` / `os.getenv("GEMINI_API_KEY")`).
- Build a working end-to-end **RAG pipeline** supporting multiple uploaded PDF and TXT documents.
- Ground every document answer strictly in retrieved context, explicitly declining to invent information when the uploaded content is insufficient.
- Expose transparent **source context and citations** (document name, page or section number, similarity score, token estimate, and supporting excerpt).
- Persist student progress, vocabulary, tasks, quiz history, and preferences locally in the browser (`localStorage`), with JSON backup export and reset controls.

---

## 4. Key Features

The application sidebar provides **12 functional sections** (the original 11 learning dashboard sections plus **AI Document Intelligence**):

| # | Section | File | Implemented Functionality |
| :- | :--- | :--- | :--- |
| 1 | **Home Dashboard** | `src/pages/HomeDashboard.tsx` | Welcome banner with AI quick-search bar (`Explain Concept`, `Generate Quiz`, `Pronounce Word`, `Ask Companion`), daily goal progress bar, weekly focus hours bar chart (`recharts`), quick-access tool cards, recent learning activities, and recommended next steps. |
| 2 | **AI Document Intelligence** | `src/pages/DocumentIntelligencePage.tsx` | Multi-file PDF/TXT upload, configurable chunk size/overlap, document processing status, index stats strip, document list with metadata and checkbox filtering, delete + rebuild vector index, Top-K question box, grounded answer display, and expandable source context cards. |
| 3 | **AI Quiz Generator** | `src/pages/QuizGeneratorPage.tsx` | Generates structured MCQs for any topic with `Easy` / `Medium` / `Hard` difficulty and `3` / `5` / `8` / `10` question options. Powered by `src/components/InteractiveQuizPlayer.tsx` with instant feedback, explanations, score summary, weak-topic detection, answer review, and retake support. |
| 4 | **Notes & PDF to Quiz** | `src/pages/NotesToQuizPage.tsx` | Client-side PDF upload and text extraction (`src/lib/pdf.ts` using `pdfjs-dist` with base64 fallback for scanned PDFs), paste-notes input with sample biology notes, concise summary, key revision takeaways, important topics list, and a grounded interactive quiz. |
| 5 | **Explain Concepts** | `src/pages/ExplainConceptsPage.tsx` | Breaks difficult topics into bite-sized sections with real-life examples, key points, and quick revision notes across three levels (`Beginner (Simple)`, `College / High School`, `Exam Revision`), plus multi-turn follow-up Q&A. |
| 6 | **Pronunciation Assistant** | `src/pages/PronunciationPage.tsx` | Displays part of speech, IPA transcription, easy syllable spelling, Marathi pronunciation (Devanagari), simple English meaning, Marathi meaning, example sentence, speaking tip, browser Text-to-Speech (`Listen` and `Slow` 0.65x), and practiced-word history. |
| 7 | **Vocabulary Builder** | `src/pages/VocabularyPage.tsx` | Daily AI-generated themed word batches, custom word lookup and save, live search, `All Words` / `Saved` / `Daily Practice` flashcard tabs, Marathi pronunciation/meaning support, TTS playback, favourite toggling, and mastery tracking. |
| 8 | **Answer Improver** | `src/pages/AnswerImproverPage.tsx` | Reviews student draft answers against an optional prompt and style focus, returning `Exam-Friendly`, `Improved`, and `Grammar Fix` versions, copy-to-clipboard, overall feedback, and highlighted before/after improvements. |
| 9 | **Smart Study Planner** | `src/pages/StudyPlannerPage.tsx` | Create/complete/delete scheduled tasks with subject, due date, time slot, duration, priority, and reminder flag; track study goals with `−10%` / `+10%` adjustments; view daily and weekly progress bars; and request AI-suggested study techniques and daily time blocks. |
| 10 | **AI Companion** | `src/pages/CompanionPage.tsx` | Friendly, non-judgmental study partner with mood check-ins (`Calm`, `Motivated`, `Tired`, `Stressed`), starter prompts, Markdown-formatted replies, and chat reset. Clearly notes that it offers study encouragement and does not replace professional care. |
| 11 | **My Progress** | `src/pages/ProgressPage.tsx` | Displays 6 summary metrics (quizzes completed, average score, topics learned, saved vocabulary, study hours, learning streak), weekly study hours bar chart, average score trend area chart (`recharts`), learned topics list, and weak areas to revisit. |
| 12 | **Settings** | `src/pages/SettingsPage.tsx` | Edit student name, daily goal minutes, default quiz difficulty, preferred daily study time, TTS speech rate slider with voice test, Marathi support toggle, JSON backup export, and inline-confirmed sample data reset. |

> **Client Persistence:** Because Firebase cloud setup was declined for this workspace, user progress, quiz attempts, vocabulary, pronunciation history, planner tasks/goals, companion chat, activities, and settings are persisted automatically via browser `localStorage` under the key `studyverse_ai_state_v1` (`src/data/store.ts`). Preloaded sample study data lets users explore every view immediately.

---

## 5. AI Document Intelligence Overview

The **AI Document Intelligence** page (`src/pages/DocumentIntelligencePage.tsx`) provides a complete document-based Q&A workspace:

- **Upload Documents:** Drag-and-drop or multi-select `.pdf` and `.txt` files (up to 15 MB each).
- **Chunking Controls:** Optional toggle to adjust chunk size (`200–1600` tokens, default `800`) and overlap (`0` to `chunkSize / 2` tokens, default `150`).
- **Processing Status & Deduplication:** Shows active stage messages during extraction, chunking, embedding, and indexing. Unchanged files with matching SHA-256 content hash and chunk/embedding settings are marked `Cached` (`status: "reused"`) to avoid redundant API calls.
- **Uploaded Documents List:** Displays file type, size, page count (for PDFs) or detected encoding (for TXT), chunk count, character count, and index status. Supports per-document deletion and checkbox selection to restrict queries to specific documents.
- **Rebuild Vector Index:** Re-normalizes and cleanly rebuilds the vector store from valid remaining documents/chunks.
- **Question & Grounded Answer Panel:** Includes a `Top-K` selector (`3`, `5`, or `8` chunks, default `5`), clear inline validation/error messages, insufficient-context signaling, top similarity percentage, and Markdown-rendered responses.
- **Expandable Source Context:** Collapsible source panel displaying retrieved passages with rank, document name, page/section number, similarity score, and estimated token count.

---

## 6. Supported File Formats

Both backend implementations enforce strict server-side validation:

| Format | Extension | Extraction Library | Verification & Handling |
| :--- | :--- | :--- | :--- |
| **PDF Document** | `.pdf` | `pdfjs-dist` (`server_rag.ts`, live Node app) and `pypdf` (`backend_rag/extractor.py`, standalone Python API) | Extracts text page by page while preserving `pageNumber`. Password-protected, corrupted, or empty PDFs return clear errors. **Scanned/image-only PDFs are detected honestly and rejected with a message stating that OCR is required.** |
| **Plain Text** | `.txt` | `TextDecoder` (`server_rag.ts`) and Python `bytes.decode` (`backend_rag/extractor.py`) | Handles BOM and encoding fallback across `utf-8-bom`, `utf-16le`, `utf-16be`, `utf-8`, and `latin-1` (plus `cp1252` in Python). Empty or whitespace-only files are rejected. |

**Validation limits enforced across AI Document Intelligence (frontend and both RAG backends):**
- Only `.pdf` and `.txt` extensions are accepted (unsupported formats such as `.csv` return HTTP `400`).
- Empty (`0`-byte) files are rejected (HTTP `400`).
- Maximum file size is **15 MB** per uploaded file in AI Document Intelligence (`server_rag.ts` & `backend_rag/main.py`).
- Empty questions and questions submitted before any document is uploaded return HTTP `400`.
- *(Separately, the **Notes & PDF to Quiz** page (`src/pages/NotesToQuizPage.tsx`) accepts `.pdf` files up to **10 MB**, plus pasted text, and sends scanned PDFs as base64 directly to Gemini when extracted text is under 120 characters.)*

---

## 7. RAG Architecture and Workflow

```text
+-----------------------------------------------------------------------+
|                         INGESTION PIPELINE                            |
+-----------------------------------------------------------------------+
  PDF / TXT Upload(s)
         |
         v
  Validation (extension, non-empty, <= 15 MB)
         |
         v
  SHA-256 Deduplication Check (skip re-embedding unchanged documents)
         |
         v
  Text Extraction
    - Live Node backend: pdfjs-dist (page-by-page) / TextDecoder
    - Standalone Python: PyPDF (page-by-page) / multi-encoding decode
    - Scanned PDFs flagged explicitly as requiring OCR
         |
         v
  Sliding-Window Chunking (~800 tokens, ~150-token overlap)
    - Preserves documentId, documentName, fileType, pageNumber,
      chunkIndex, totalChunksInDoc, tokenEstimate, charStart, charEnd
         |
         v
  Embedding Generation (`gemini-embedding-2`, batched, retry backoff)
    - L2-normalized float32 vectors (3,072 dimensions verified live)
         |
         v
  Persistent Vector Store
    - Live Node backend: .rag_store/index.json (exact cosine dot product)
    - Standalone Python: FAISS `IndexFlatIP` (.rag_store/faiss.index + metadata.json)

+-----------------------------------------------------------------------+
|                     QUERY & ANSWERING PIPELINE                        |
+-----------------------------------------------------------------------+
  User Question (+ optional documentIds filter, Top-K = 5 default)
         |
         v
  Embed Question with `gemini-embedding-2` (L2-normalized)
         |
         v
  Semantic Similarity Search (Top-K cosine similarity)
         |
         v
  Minimum Similarity Gate (RAG_MIN_SIMILARITY = 0.25)
    - Below threshold -> return insufficient-context message directly
         |
         v
  Construct Structured Grounded Prompt
    - System Role + Grounding Rules + Numbered Source Context + Question
         |
         v
  Gemini Answer Generation
    - Live Node backend: `gemini-helium` via `ai.interactions.create`
    - Standalone Python: `RAG_QA_MODEL` (default `gemini-2.5-flash`)
         |
         v
  UI Display: Grounded Answer + Expandable Source Context Cards
```

### Live Backend REST Endpoints (`server.ts`)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health check |
| `GET` | `/api/rag/documents` | List indexed documents and index statistics |
| `POST` | `/api/rag/upload` | Upload, validate, extract, chunk, embed, and index one or more PDF/TXT files (base64 JSON) |
| `DELETE` | `/api/rag/documents/:id` | Delete a document and its indexed chunks |
| `POST` | `/api/rag/rebuild` | Re-normalize and rebuild the persisted vector index |
| `POST` | `/api/rag/ask` | Embed question, retrieve Top-K chunks (optional `documentIds` filter), and return grounded answer + sources |

### Existing Study Tool Endpoints (`server.ts`)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/ai/quiz` | Generate structured MCQ quiz JSON (`gemini-helium`) |
| `POST` | `/api/ai/notes-analyze` | Summarize notes/PDF and generate topics, takeaways, and quiz |
| `POST` | `/api/ai/explain` | Structured concept explanation + multi-turn follow-up Q&A |
| `POST` | `/api/ai/pronunciation` | English pronunciation guide with IPA, easy spelling, and Marathi support |
| `POST` | `/api/ai/vocabulary` | Daily themed word batch or custom word lookup |
| `POST` | `/api/ai/improve-answer` | Grammar correction, improved phrasing, exam-friendly rewrite, and diff highlights |
| `POST` | `/api/ai/study-tips` | Personalized study techniques and suggested time-blocked schedule |
| `POST` | `/api/ai/companion` | Supportive, non-judgmental study companion chat |

### Standalone Python FastAPI Endpoints (`backend_rag/main.py`)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health check with document/chunk counts |
| `GET` | `/documents` | List indexed documents and index stats |
| `POST` | `/upload` | Multipart upload (`files`, `chunkSizeTokens`, `chunkOverlapTokens`) |
| `DELETE` | `/documents/{document_id}` | Remove document and rebuild FAISS index |
| `POST` | `/rebuild` | Rebuild FAISS `IndexFlatIP` from persisted chunk embeddings |
| `POST` | `/ask` | Pydantic-validated query (`question`, optional `documentIds`, `topK`) |

---

## 8. Document Extraction and Chunking Strategy

- **Default Chunk Size:** `800` tokens (`~3,200` characters)
- **Default Overlap:** `150` tokens (`~600` characters, `~18.75%` overlap)
- **Configurable Bounds:** Chunk size `200–1600` tokens; overlap `0` to `chunkSize / 2` tokens.
- **Token Estimation:** Approximated via `max(word_count, ceil(char_length / 4))`.
- **Boundary Awareness:** When splitting a page longer than the chunk window, both chunkers search the trailing 35% of the window for a clean boundary in priority order: paragraph break (`\n\n`), sentence terminator (`. `, `? `, `! `, `.\n`), and finally word space (` `). Overlap starts are aligned to word boundaries when possible.
- **Why 800 / 150?**
  - **800 tokens** is large enough to preserve full definitions, explanations, and worked examples inside a single retrieval unit without crowding the prompt with unrelated sections.
  - **150 tokens of overlap** reduces the chance of losing meaning when a key idea or formula crosses a chunk boundary.
- **Preserved Metadata per Chunk:** `documentId`, `documentName`, `fileType`, `pageNumber` (`null` for TXT), `chunkIndex`, `totalChunksInDoc`, `tokenEstimate`, `charStart`, and `charEnd`.

---

## 9. Embedding Generation

- **Model:** `gemini-embedding-2` (configurable via `RAG_EMBEDDING_MODEL`).
- **Live SDK Call (`server_rag.ts`):** `ai.models.embedContent({ model: EMBEDDING_MODEL, contents: batch })` using `@google/genai`.
- **Python SDK Call (`backend_rag/embeddings.py`):** `client.models.embed_content(model=model, contents=batch)` using `google-genai`.
- **Verified Output Dimension:** `3072`-dimensional float vectors (observed during live end-to-end testing).
- **Batching & Resilience:** Chunks are embedded in batches of `16` with retry/backoff (`429`, `RESOURCE_EXHAUSTED`, `503`, `timeout`). No random, mock, or placeholder embeddings are used anywhere in the codebase.
- **Deduplication:** Each uploaded file is hashed with SHA-256. If an identical file with the same `chunkSizeTokens`, `chunkOverlapTokens`, and `embeddingModel` is already indexed, existing embeddings are reused (`status: "reused"`).
- **Normalization:** Every stored and query embedding is L2-normalized so that inner product equals exact cosine similarity.

---

## 10. FAISS Vector Search

### Standalone Python Backend (`backend_rag/vector_store.py`)
- Uses **`faiss.IndexFlatIP(dim)`** (exact inner-product search over L2-normalized `float32` vectors, equivalent to cosine similarity).
- Persists the binary index to `.rag_store/faiss.index` and chunk/document metadata to `.rag_store/metadata.json`.
- Supports **multi-document filtering**: when `documentIds` is provided, FAISS scores all indexed chunks and filters results to only the requested documents up to `top_k`.
- Automatically **rebuilds** the FAISS index cleanly whenever a document is deleted (`remove_document` -> `rebuild_index`) or when `POST /rebuild` is called.
- Checks vector dimensions on insert and search to prevent silent index mismatches.

### Live Node.js Preview Backend (`server_rag.ts`)
- Performs exact **cosine similarity search via dot product** over L2-normalized `float32`-equivalent numeric arrays stored in `.rag_store/index.json` (mathematically equivalent to `faiss.IndexFlatIP` for small-to-medium student document libraries).
- Supports the same `topK` (default `5`), `documentIds` subset filtering, document deletion, atomic index writes (`.tmp` rename), and `POST /api/rag/rebuild`.

---

## 11. Grounded Answer Generation

Both backends wrap the retrieved chunks in a structured grounding prompt before invoking Gemini:

```text
SYSTEM ROLE:
You are STUDYVERSE AI, a document-based learning assistant.

INSTRUCTIONS:
1. Answer using only the supplied document context.
2. Do not invent facts or unsupported information.
3. If the context does not contain the answer, clearly say that the uploaded documents do not provide sufficient information.
4. Explain difficult concepts in simple student-friendly language.
5. Keep answers organized and readable with clear headings or concise bullet points where helpful.
6. When possible, mention the relevant source document and page number (e.g., "(filename.pdf, Page 3)").

DOCUMENT CONTEXT:
[Source 1 | Document: <name> | Page <n> / Section <n> | Similarity: <pct>%]
<chunk text>

USER QUESTION:
<question>

EXPECTED OUTPUT:
A clear, structured, document-grounded answer with source references.
```

- **Minimum Similarity Gate:** Queries whose top retrieved similarity falls below `RAG_MIN_SIMILARITY` (`0.25` default) immediately return an insufficient-context notice without calling the generation model.
- **Post-Generation Check:** Even when similarity clears `0.25`, if Gemini responds that the uploaded documents do not contain sufficient information, the UI flags the response as `Insufficient Context Found` (`sufficientContext: false`).
- **Models Used:**
  - Live Node.js app (`server.ts` / `server_rag.ts`): `gemini-helium` via `ai.interactions.create` with `store: false`.
  - Standalone Python microservice (`backend_rag/rag_service.py`): `RAG_QA_MODEL` env var, defaulting to `gemini-2.5-flash` via `client.models.generate_content`.

---

## 12. Source Context and Citation Support

After every RAG answer, **AI Document Intelligence** renders:

- Grounding status (`Grounded in Retrieved Document Context` or `Insufficient Context Found`).
- Top match similarity percentage and retrieved vs. searched chunk counts.
- Inline document and page/section citations inside the Markdown answer.
- A collapsible **Retrieved Source Context** card containing each retrieved chunk as an expandable/collapsible accordion (the top 2 passages expand automatically for quick verification), displaying:
  - Rank (`01.`, `02.`, ...)
  - Source document filename
  - Page number (`Page X` for PDFs) or section (`Section X` for TXT)
  - Cosine similarity percentage
  - Approximate token count
  - Exact supporting passage text

---

## 13. Technology Stack

### Frontend & Live Full-Stack Server (`package.json`)
- **UI Framework:** `react` `^19.0.1`, `react-dom` `^19.0.1`, `typescript` `^7.0.2`
- **Build & Dev Tooling:** `vite` `^8.3.0`, `@vitejs/plugin-react` `^6.1.1`, `tsx` `^4.21.0`, `esbuild` `^0.25.0`
- **Styling:** `tailwindcss` `^4.3.3`, `@tailwindcss/vite` `^4.3.3`, `autoprefixer` `^10.4.21`
- **Icons, Charts & Markdown:** `lucide-react` `^0.546.0`, `recharts` `^3.11.3`, `react-markdown` `^10.1.0`, `remark-gfm` `^4.0.1`
- **PDF Extraction:** `pdfjs-dist` `^6.5.438` (browser worker in `src/lib/pdf.ts` + Node legacy build in `server_rag.ts`)
- **Server & AI SDK:** `express` `^4.21.2`, `dotenv` `^17.2.3`, `@google/genai` `^2.4.0`
- **Speech Synthesis:** Browser Web Speech API (`window.speechSynthesis` via `src/lib/speech.ts`)
- **Fonts:** `Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono` (loaded via Google Fonts in `index.html`)

### Standalone Python RAG Microservice (`backend_rag/requirements.txt`)
- **API Framework:** `fastapi>=0.115.0`, `uvicorn[standard]>=0.30.0`, `pydantic>=2.8.0`, `python-multipart>=0.0.9`
- **Document Extraction:** `pypdf>=5.0.0`
- **Embeddings & Generation:** `google-genai>=1.0.0`
- **Vector Search:** `faiss-cpu>=1.8.0`, `numpy>=1.26.0`
- **Environment Loading:** `python-dotenv>=1.0.1`

---

## 14. Project Folder Structure

```text
.
├── .env.example                 # Root environment variable template (no secrets)
├── .gitignore                   # Ignores node_modules, dist, .env*, .rag_store/
├── bun.lock                     # Lockfile
├── index.html                   # HTML entry point, SEO metadata, Google Fonts
├── metadata.json                # Application metadata & capabilities
├── package.json                 # Node.js scripts and dependencies
├── README.md                    # Project documentation
├── server.ts                    # Express server + Gemini & RAG API routes + Vite middleware
├── server_rag.ts                # Live Node.js RAG engine (pdfjs-dist, chunker, embeddings, cosine store)
├── tsconfig.json                # TypeScript configuration
├── vite.config.ts               # Vite configuration + asset copy plugin
├── backend_rag/                 # Standalone Python FastAPI + PyPDF + FAISS backend
│   ├── .env.example             # Python service environment variable template
│   ├── README.md                # FastAPI microservice setup & architecture notes
│   ├── requirements.txt         # Pinned Python dependencies
│   ├── main.py                  # FastAPI routes, Pydantic models, CORS, validation
│   ├── extractor.py             # PyPDF page extractor + multi-encoding TXT decoder
│   ├── chunker.py               # Sliding-window token-aware chunker (800 / 150)
│   ├── embeddings.py            # Gemini embeddings (`gemini-embedding-2`) + L2 norm + retries
│   ├── vector_store.py          # Persistent FAISS `IndexFlatIP` vector store
│   └── rag_service.py           # Structured grounded prompt builder + QA service
└── src/
    ├── App.tsx                  # App shell, responsive 12-item sidebar, persistent state wiring
    ├── index.css                # Tailwind v4 `@theme` Matte Black + Pastel design tokens
    ├── main.tsx                 # React root mount
    ├── types.ts                 # Shared TypeScript interfaces (incl. RAG types)
    ├── assets/
    │   └── images/
    │       ├── companion_emblem_art_1797866320401.jpg
    │       ├── hero_study_abstract_1797866320776.jpg
    │       └── student_avatar_pastel_1797866320428.jpg
    ├── components/
    │   ├── FallbackImage.tsx    # Resilient image component with fallback UI
    │   ├── InteractiveQuizPlayer.tsx  # Shared interactive quiz runner & review UI
    │   ├── MarkdownContent.tsx  # Safe `react-markdown` + `remark-gfm` renderer
    │   └── PageHeader.tsx       # Consistent page header component
    ├── data/
    │   └── store.ts             # `localStorage` persistence & sample starter study data
    ├── lib/
    │   ├── api.ts               # Typed client wrapper for `/api/ai/*` and `/api/rag/*`
    │   ├── pdf.ts               # Client-side PDF text extraction (`pdfjs-dist`)
    │   └── speech.ts            # Browser Text-to-Speech helper
    └── pages/
        ├── HomeDashboard.tsx
        ├── DocumentIntelligencePage.tsx
        ├── QuizGeneratorPage.tsx
        ├── NotesToQuizPage.tsx
        ├── ExplainConceptsPage.tsx
        ├── PronunciationPage.tsx
        ├── VocabularyPage.tsx
        ├── AnswerImproverPage.tsx
        ├── StudyPlannerPage.tsx
        ├── CompanionPage.tsx
        ├── ProgressPage.tsx
        └── SettingsPage.tsx
```

---

## 15. Installation and Setup Instructions

### Prerequisites
- **Node.js** (v22+ recommended to match `node server.ts` and `@types/node` `^22.14.0`) and `npm`
- **Python 3.11+** and `pip` *(only required if running the standalone `backend_rag/` FastAPI microservice)*
- A valid **Gemini API Key**

### Option A: Live Full-Stack App (React + Express + Node RAG Engine)

```bash
# 1. Clone your repository
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>

# 2. Install Node.js dependencies
npm install

# 3. Create your local environment file
cp .env.example .env
# Edit .env and replace MY_GEMINI_API_KEY with your actual Gemini API key
```

### Option B: Standalone Python FastAPI + PyPDF + FAISS Microservice

```bash
cd backend_rag
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit backend_rag/.env and add your real GEMINI_API_KEY
```

---

## 16. Environment Variables

Never commit real `.env` files or API keys to version control (`.gitignore` ignores `.env*` while keeping `.env.example`).

### Root App (`.env.example` & `server.ts` / `server_rag.ts`)

| Variable | Default in Code / `.env.example` | Source Verified | Purpose |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | `"MY_GEMINI_API_KEY"` *(placeholder)* | `.env.example`, `server.ts` | Required server-side key for Gemini generation and embeddings |
| `APP_URL` | `"MY_APP_URL"` *(placeholder)* | `.env.example` | Optional hosted application URL |
| `PORT` | `3000` *(not listed in `.env.example`)* | `server.ts` | Optional HTTP server port override |
| `RAG_EMBEDDING_MODEL` | `"gemini-embedding-2"` | `.env.example`, `server_rag.ts` | Embedding model used by `server_rag.ts` |
| `RAG_CHUNK_SIZE_TOKENS` | `"800"` | `.env.example`, `server_rag.ts` | Default tokens per chunk |
| `RAG_CHUNK_OVERLAP_TOKENS` | `"150"` | `.env.example`, `server_rag.ts` | Default overlap tokens between chunks |
| `RAG_TOP_K` | `"5"` | `.env.example`, `server_rag.ts` | Default number of retrieved chunks per question |
| `RAG_MIN_SIMILARITY` | `"0.25"` | `.env.example`, `server_rag.ts` | Minimum cosine similarity required before invoking answer generation |

> **QA Model in Live App:** `server.ts` defines `MODEL_NAME = 'gemini-helium'` directly in code (not driven by an environment variable) for both `/api/ai/*` and `/api/rag/ask`.

### Python Microservice (`backend_rag/.env.example` & `backend_rag/*.py`)

| Variable | Default in Code / `.env.example` | Source Verified | Purpose |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | `"MY_GEMINI_API_KEY"` *(placeholder)* | `backend_rag/.env.example`, `main.py` | Required Gemini API key |
| `RAG_EMBEDDING_MODEL` | `"gemini-embedding-2"` | `backend_rag/.env.example`, `embeddings.py` | Gemini embedding model |
| `RAG_QA_MODEL` | `"gemini-2.5-flash"` | `backend_rag/.env.example`, `rag_service.py` | Gemini generation model for grounded answers |
| `RAG_CHUNK_SIZE_TOKENS` | `"800"` | `backend_rag/.env.example`, `main.py` | Default chunk size in tokens |
| `RAG_CHUNK_OVERLAP_TOKENS` | `"150"` | `backend_rag/.env.example`, `main.py` | Default chunk overlap in tokens |
| `RAG_MIN_SIMILARITY` | `"0.25"` | `backend_rag/.env.example`, `rag_service.py` | Minimum similarity threshold |
| `RAG_STORE_DIR` | `".rag_store"` | `backend_rag/.env.example`, `main.py` | Local directory for `faiss.index` and `metadata.json` |
| `ALLOWED_ORIGINS` | `"http://localhost:3000"` | `backend_rag/.env.example`, `main.py` | Comma-separated CORS origins |

---

## 17. How to Run the Project

### Run the Full-Stack STUDYVERSE AI App (Development)
```bash
npm run dev
```
Runs `tsx server.ts`, mounting Vite middleware and serving both the UI and `/api/*` endpoints at `http://localhost:3000`.

### Build, Lint, and Production Start
```bash
npm run lint     # Runs TypeScript check (`tsc --noEmit`)
npm run build    # Builds frontend bundle into dist/ (`vite build`)
npm start        # Runs `node server.ts` serving dist/ and /api/* on port 3000
```

### Run the Standalone FastAPI RAG Backend
```bash
cd backend_rag
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
Interactive API docs will be available at `http://localhost:8000/docs`.

---

## 18. Testing and Verification

### Feature Verification Status

| Category | Status | Details |
| :--- | :--- | :--- |
| **Build & Type Checking** | **Verified** | `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) passed with zero errors. |
| **Live Node.js RAG API (`server.ts` + `server_rag.ts`)** | **Implemented & Live-Tested** | All 12 API test cases below passed against `http://localhost:3000`. |
| **React Frontend & `/api/ai/*` Study Tools** | **Implemented & Compiled** | All 12 sidebar sections compile and type-check cleanly; individual `/api/ai/*` endpoints and browser interactions were not covered by an automated script in this pass. |
| **Python FastAPI + PyPDF + FAISS (`backend_rag/`)** | **Implemented & Syntax-Checked Only** | Verified with `python3 -m py_compile backend_rag/*.py` (zero syntax errors). Not runtime-tested in this container because `pip`, `fastapi`, and `faiss-cpu` are not preinstalled. |
| **OCR, Cloud Sync, Hybrid Search, Automated Test Suites** | **Planned** | Documented under [Future Enhancements](#21-future-enhancements); not currently implemented. |

### Live End-to-End RAG API Test Suite (`http://localhost:3000`)

| # | Test Case | Result |
| :- | :--- | :--- |
| 1 | `GET /api/health` | `200` — `{ "ok": true }` |
| 2 | Empty question (`POST /api/rag/ask`) | `400` — rejected cleanly |
| 3 | Question before any document upload | `400` — *"Please upload at least one PDF or TXT document before asking a question."* |
| 4 | Unsupported file format (`.csv`) | `400` — *"Unsupported file format \".csv\". Only PDF (.pdf) and TXT (.txt) files are supported."* |
| 5 | Empty `.txt` upload (`0` bytes / empty payload) | `400` — rejected cleanly |
| 6 | Valid `.txt` upload (`biology_notes.txt`, 800 / 150) | `200` — `status: "indexed"`, real **`3072`-dimensional** `gemini-embedding-2` vector, `1` chunk |
| 7 | Re-upload unchanged `.txt` (SHA-256 check) | `200` — `status: "reused"` (no redundant embedding call) |
| 8 | Valid `.pdf` upload (`physics_sample.pdf`) | `200` — `status: "indexed"`, `pageCount: 1`, `characterCount: 87` |
| 9 | Grounded question (*"Where does the Calvin cycle occur and what does it produce?"*) | `200` — `sufficientContext: true`, `topSimilarity: 0.749`, cites `(biology_notes.txt, Section 1)` |
| 10 | Unrelated question (*"Who won the 2022 FIFA World Cup final and what was the score?"*) | `200` — `sufficientContext: false`, explicitly reported insufficient information instead of inventing an answer |
| 11 | Multi-document filtered query (`documentIds: [physics_sample.pdf]`) | `200` — retrieved only `physics_sample.pdf:p1` |
| 12 | Delete uploaded test documents | `200` — `0` documents remaining |

> **Verification Note:** The live hosted container does not have `pip`, `fastapi`, or `faiss-cpu` installed, so live HTTP tests were executed only against the Node.js server (`server.ts` / `server_rag.ts`). The standalone `backend_rag/` Python modules have been syntax-checked only (`python3 -m py_compile`) and should be runtime-tested locally after installing `backend_rag/requirements.txt`.

---

## 19. Screenshots

*(Placeholders — capture and place your screenshots inside a `docs/screenshots/` folder, then update the paths below.)*

| Screen | Preview |
| :--- | :--- |
| **Home Dashboard** | `![Home Dashboard](docs/screenshots/home-dashboard.png)` |
| **AI Document Intelligence — Upload & Indexed Documents** | `![AI Document Intelligence Upload](docs/screenshots/doc-intelligence-upload.png)` |
| **AI Document Intelligence — Grounded Answer & Source Context** | `![AI Document Intelligence QA](docs/screenshots/doc-intelligence-qa.png)` |
| **AI Quiz Generator & Interactive Feedback** | `![AI Quiz Generator](docs/screenshots/quiz-generator.png)` |
| **Pronunciation Assistant (English + Marathi)** | `![Pronunciation Assistant](docs/screenshots/pronunciation-assistant.png)` |
| **My Progress Analytics** | `![My Progress](docs/screenshots/my-progress.png)` |

---

## 20. Limitations

- **No Built-in OCR:** Scanned or image-only PDFs cannot be indexed for RAG retrieval; the extractor detects zero-text PDFs and asks the user to run OCR first. *(Note: the separate **Notes & PDF to Quiz** page supports sending a scanned PDF via base64 to Gemini for one-shot summarization/quiz generation.)*
- **Local Client Storage:** User progress, vocabulary, quiz attempts, study plans, and settings are stored in browser `localStorage` rather than a multi-device cloud database (Firebase setup was declined for this workspace). Clearing browser storage removes local progress unless exported via Settings.
- **Local File-Backed Vector Store:** Both `.rag_store/index.json` (Node) and `.rag_store/faiss.index` (Python) persist locally on disk and are designed for single-user / small-to-medium document sets rather than horizontally scaled multi-tenant deployments.
- **Live Preview Runtime:** The running Node.js preview server uses exact L2-normalized Float32 cosine similarity in `server_rag.ts`, while FAISS (`faiss.IndexFlatIP`) lives in the standalone `backend_rag/` Python microservice.
- **Browser Text-to-Speech Dependency:** Pronunciation audio relies on the user's browser `window.speechSynthesis` voices, which vary by OS and browser.
- **AI Companion Scope:** The AI Companion provides supportive study encouragement only and is not a substitute for professional mental health or counseling support.

---

## 21. Future Enhancements

- Connect the frontend seamlessly to the standalone Python FastAPI + FAISS backend via an optional environment-driven proxy URL (`VITE_RAG_API_URL` / Express proxy).
- Add OCR preprocessing (e.g., Tesseract or multimodal Gemini OCR step) for scanned PDFs inside the RAG ingestion pipeline.
- Migrate user progress, vocabulary, quiz history, and per-user vector namespaces to an authenticated cloud database for cross-device sync.
- Add hybrid retrieval (BM25 keyword search + dense vector similarity with reciprocal rank fusion) and cross-encoder reranking.
- Support additional document formats such as `.docx`, `.md`, and `.pptx`.
- Add automated unit and integration tests for both the TypeScript (`vitest`) and Python (`pytest`) backends.

---

## 22. Author and Acknowledgements

- **Author:** `<Your Name>` *(placeholder — replace with your full name)*
- **Program:** ShadowFox AI Engineering Internship (Beginner & Intermediate Level Project Submission)
- **GitHub:** `https://github.com/<your-username>` *(placeholder)*
- **LinkedIn:** `https://linkedin.com/in/<your-profile>` *(placeholder)*

### Acknowledgements
- Google Gemini API (`@google/genai` and `google-genai`) for `gemini-helium`, `gemini-embedding-2`, and `gemini-2.5-flash` support.
- Open-source libraries powering STUDYVERSE AI: React, Vite, Tailwind CSS, Express, `pdfjs-dist`, Recharts, Lucide React, FastAPI, Pydantic, PyPDF, NumPy, and FAISS.
