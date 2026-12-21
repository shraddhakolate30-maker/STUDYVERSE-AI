import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface RagChunkMetadata {
  documentId: string;
  documentName: string;
  fileType: 'pdf' | 'txt';
  pageNumber: number | null;
  chunkIndex: number;
  totalChunksInDoc: number;
  tokenEstimate: number;
  charStart: number;
  charEnd: number;
}

export interface RagChunk {
  id: string;
  text: string;
  metadata: RagChunkMetadata;
  embedding: number[];
}

export interface RagDocumentRecord {
  id: string;
  name: string;
  fileType: 'pdf' | 'txt';
  fileSizeBytes: number;
  contentHash: string;
  pageCount: number | null;
  characterCount: number;
  chunkCount: number;
  encoding?: string;
  chunkSizeTokens: number;
  chunkOverlapTokens: number;
  embeddingModel: string;
  embeddingDimension: number;
  status: 'indexed' | 'reused';
  uploadedAt: string;
}

export interface RetrievedChunkResult {
  chunkId: string;
  documentId: string;
  documentName: string;
  fileType: 'pdf' | 'txt';
  pageNumber: number | null;
  chunkIndex: number;
  tokenEstimate: number;
  similarityScore: number;
  text: string;
}

interface PersistedRagStore {
  embeddingModel: string;
  chunkSizeTokens: number;
  chunkOverlapTokens: number;
  documents: RagDocumentRecord[];
  chunks: RagChunk[];
}

interface ExtractedPage {
  pageNumber: number | null;
  text: string;
}

const RAG_DIR = path.resolve(process.cwd(), '.rag_store');
const STORE_PATH = path.join(RAG_DIR, 'index.json');

export const EMBEDDING_MODEL = process.env.RAG_EMBEDDING_MODEL || 'gemini-embedding-2';
export const DEFAULT_CHUNK_SIZE_TOKENS = Number(process.env.RAG_CHUNK_SIZE_TOKENS) || 800;
export const DEFAULT_CHUNK_OVERLAP_TOKENS = Number(process.env.RAG_CHUNK_OVERLAP_TOKENS) || 150;
export const DEFAULT_TOP_K = Number(process.env.RAG_TOP_K) || 5;
export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const MIN_RELEVANCE_THRESHOLD = Number(process.env.RAG_MIN_SIMILARITY) || 0.25;

// Approximate tokens for prose (1 token ~= 4 chars / ~0.75 words).
function estimateTokens(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const charEstimate = Math.ceil(text.length / 4);
  return Math.max(words, charEstimate);
}

function l2Normalize(vec: number[]): number[] {
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    sumSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sumSq);
  if (!norm || !Number.isFinite(norm)) return vec;
  const out = new Array<number>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    out[i] = vec[i] / norm;
  }
  return out;
}

function cosineSimilarityNormalized(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

function loadStore(): PersistedRagStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedRagStore>;
      if (Array.isArray(parsed.documents) && Array.isArray(parsed.chunks)) {
        return {
          embeddingModel: parsed.embeddingModel || EMBEDDING_MODEL,
          chunkSizeTokens: parsed.chunkSizeTokens || DEFAULT_CHUNK_SIZE_TOKENS,
          chunkOverlapTokens: parsed.chunkOverlapTokens || DEFAULT_CHUNK_OVERLAP_TOKENS,
          documents: parsed.documents,
          chunks: parsed.chunks,
        };
      }
    }
  } catch {
    // Re-initialize cleanly if store file is corrupted
  }
  return {
    embeddingModel: EMBEDDING_MODEL,
    chunkSizeTokens: DEFAULT_CHUNK_SIZE_TOKENS,
    chunkOverlapTokens: DEFAULT_CHUNK_OVERLAP_TOKENS,
    documents: [],
    chunks: [],
  };
}

function saveStore(store: PersistedRagStore): void {
  if (!fs.existsSync(RAG_DIR)) {
    fs.mkdirSync(RAG_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

let storeCache: PersistedRagStore | null = null;
function getStore(): PersistedRagStore {
  if (!storeCache) {
    storeCache = loadStore();
  }
  return storeCache;
}

function decodeTextBuffer(buffer: Buffer): { text: string; encoding: string } {
  // Check BOM signatures first
  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return { text: new TextDecoder('utf-8').decode(buffer.subarray(3)), encoding: 'utf-8-bom' };
  }
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
    return { text: new TextDecoder('utf-16le').decode(buffer.subarray(2)), encoding: 'utf-16le' };
  }
  if (buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff) {
    return { text: new TextDecoder('utf-16be').decode(buffer.subarray(2)), encoding: 'utf-16be' };
  }

  // Try strict UTF-8 decoding; fall back to Windows-1252 / Latin-1 if invalid sequences exist
  try {
    const utf8 = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    return { text: utf8, encoding: 'utf-8' };
  } catch {
    return { text: new TextDecoder('latin1').decode(buffer), encoding: 'latin-1' };
  }
}

async function extractPdfPages(buffer: Buffer): Promise<{ pages: ExtractedPage[]; pageCount: number }> {
  let doc: Awaited<ReturnType<typeof pdfjsLib.getDocument>['promise']>;
  try {
    const data = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength).slice();
    const loadingTask = pdfjsLib.getDocument({
      data,
      useSystemFonts: true,
      verbosity: 0,
    });
    doc = await loadingTask.promise;
  } catch (err) {
    const detail = err instanceof Error ? err.message : '';
    if (/password/i.test(detail)) {
      throw new Error('This PDF is password-protected. Please unlock it before uploading.');
    }
    throw new Error('Unable to parse this PDF file. It may be corrupted or not a valid PDF document.');
  }

  const pageCount = doc.numPages;
  if (!pageCount || pageCount < 1) {
    throw new Error('This PDF contains no pages.');
  }

  const pages: ExtractedPage[] = [];
  for (let p = 1; p <= pageCount; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';

    for (const item of content.items) {
      if ('str' in item) {
        currentLine += item.str;
        if ('hasEOL' in item && item.hasEOL) {
          lines.push(currentLine.trim());
          currentLine = '';
        } else {
          currentLine += ' ';
        }
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    const normalized = lines
      .join('\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (normalized) {
      pages.push({ pageNumber: p, text: normalized });
    }
  }

  if (pages.length === 0) {
    throw new Error(
      'No readable text was found in this PDF. It appears to be a scanned or image-only document — OCR is required before indexing.'
    );
  }

  return { pages, pageCount };
}

function splitPageIntoChunks(
  text: string,
  pageNumber: number | null,
  chunkSizeTokens: number,
  chunkOverlapTokens: number
): Array<{ text: string; pageNumber: number | null; charStart: number; charEnd: number; tokenEstimate: number }> {
  const safeChunkChars = Math.max(400, Math.round(chunkSizeTokens * 4));
  const safeOverlapChars = Math.min(
    Math.floor(safeChunkChars / 2),
    Math.max(0, Math.round(chunkOverlapTokens * 4))
  );

  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  if (cleaned.length <= safeChunkChars) {
    return [
      {
        text: cleaned,
        pageNumber,
        charStart: 0,
        charEnd: cleaned.length,
        tokenEstimate: estimateTokens(cleaned),
      },
    ];
  }

  const out: Array<{ text: string; pageNumber: number | null; charStart: number; charEnd: number; tokenEstimate: number }> = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + safeChunkChars, cleaned.length);

    // Prefer clean paragraph or sentence boundaries near the target window end
    if (end < cleaned.length) {
      const searchStart = Math.min(end, start + Math.floor(safeChunkChars * 0.65));
      const slice = cleaned.slice(searchStart, end);
      const paraIdx = slice.lastIndexOf('\n\n');
      const sentMatch = Math.max(
        slice.lastIndexOf('. '),
        slice.lastIndexOf('? '),
        slice.lastIndexOf('! '),
        slice.lastIndexOf('.\n')
      );
      if (paraIdx !== -1) {
        end = searchStart + paraIdx + 2;
      } else if (sentMatch !== -1) {
        end = searchStart + sentMatch + 1;
      } else {
        const spaceIdx = slice.lastIndexOf(' ');
        if (spaceIdx !== -1) {
          end = searchStart + spaceIdx;
        }
      }
    }

    const chunkText = cleaned.slice(start, end).trim();
    if (chunkText.length > 0) {
      out.push({
        text: chunkText,
        pageNumber,
        charStart: start,
        charEnd: end,
        tokenEstimate: estimateTokens(chunkText),
      });
    }

    if (end >= cleaned.length) break;
    const nextStart = Math.max(start + 1, end - safeOverlapChars);
    // Align overlap start cleanly to a word boundary when possible
    if (nextStart > 0 && nextStart < cleaned.length && cleaned[nextStart - 1] !== ' ' && cleaned[nextStart - 1] !== '\n') {
      const forwardSpace = cleaned.indexOf(' ', nextStart);
      start = forwardSpace !== -1 && forwardSpace < end ? forwardSpace + 1 : nextStart;
    } else {
      start = nextStart;
    }
  }

  return out;
}

async function generateEmbeddingsBatch(
  ai: GoogleGenAI,
  texts: string[],
  retries = 2
): Promise<number[][]> {
  if (texts.length === 0) return [];
  const BATCH_SIZE = 16;
  const allVectors: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);

    let attempt = 0;
    while (true) {
      try {
        const result = await ai.models.embedContent({
          model: EMBEDDING_MODEL,
          contents: batch,
        });
        const embeddings = result.embeddings ?? [];
        if (embeddings.length !== batch.length) {
          throw new Error(
            `Embedding API returned ${embeddings.length} vectors for ${batch.length} chunks.`
          );
        }
        for (const emb of embeddings) {
          const values = emb.values;
          if (!Array.isArray(values) || values.length === 0) {
            throw new Error('Embedding API returned an empty vector.');
          }
          allVectors.push(l2Normalize(values));
        }
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient = /429|RESOURCE_EXHAUSTED|503|ECONNRESET|timeout/i.test(msg);
        if (isTransient && attempt < retries) {
          attempt += 1;
          await new Promise((r) => setTimeout(r, 1000 * attempt));
          continue;
        }
        throw new Error(`Embedding generation failed: ${msg}`);
      }
    }
  }

  return allVectors;
}

export function listRagDocuments(): {
  documents: RagDocumentRecord[];
  indexStats: {
    embeddingModel: string;
    totalChunks: number;
    chunkSizeTokens: number;
    chunkOverlapTokens: number;
    topKDefault: number;
  };
} {
  const store = getStore();
  return {
    documents: store.documents,
    indexStats: {
      embeddingModel: EMBEDDING_MODEL,
      totalChunks: store.chunks.length,
      chunkSizeTokens: store.chunkSizeTokens,
      chunkOverlapTokens: store.chunkOverlapTokens,
      topKDefault: DEFAULT_TOP_K,
    },
  };
}

export async function ingestDocument(params: {
  ai: GoogleGenAI;
  fileName: string;
  contentBase64: string;
  chunkSizeTokens?: number;
  chunkOverlapTokens?: number;
}): Promise<RagDocumentRecord> {
  const safeName = path.basename(String(params.fileName || '')).trim();
  if (!safeName) {
    throw new Error('Invalid file name.');
  }

  const ext = path.extname(safeName).toLowerCase();
  if (ext !== '.pdf' && ext !== '.txt') {
    throw new Error(`Unsupported file format "${ext || 'unknown'}". Only PDF (.pdf) and TXT (.txt) files are supported.`);
  }
  const fileType: 'pdf' | 'txt' = ext === '.pdf' ? 'pdf' : 'txt';

  if (!params.contentBase64 || typeof params.contentBase64 !== 'string') {
    throw new Error(`File "${safeName}" is empty or unreadable.`);
  }

  const buffer = Buffer.from(params.contentBase64, 'base64');
  if (buffer.length === 0) {
    throw new Error(`File "${safeName}" is empty (0 bytes).`);
  }
  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error(`File "${safeName}" exceeds the 15 MB size limit.`);
  }

  const chunkSizeTokens = Math.min(Math.max(Number(params.chunkSizeTokens) || DEFAULT_CHUNK_SIZE_TOKENS, 200), 1600);
  const chunkOverlapTokens = Math.min(
    Math.max(Number(params.chunkOverlapTokens) ?? DEFAULT_CHUNK_OVERLAP_TOKENS, 0),
    Math.floor(chunkSizeTokens / 2)
  );

  const contentHash = crypto.createHash('sha256').update(buffer).digest('hex');
  const store = getStore();

  // Deduplication: avoid regenerating embeddings for unchanged documents with same chunk config
  const existing = store.documents.find(
    (d) =>
      d.contentHash === contentHash &&
      d.chunkSizeTokens === chunkSizeTokens &&
      d.chunkOverlapTokens === chunkOverlapTokens &&
      d.embeddingModel === EMBEDDING_MODEL
  );
  if (existing) {
    return { ...existing, status: 'reused' };
  }

  let pages: ExtractedPage[] = [];
  let pageCount: number | null = null;
  let encoding: string | undefined;

  if (fileType === 'pdf') {
    const extracted = await extractPdfPages(buffer);
    pages = extracted.pages;
    pageCount = extracted.pageCount;
  } else {
    const decoded = decodeTextBuffer(buffer);
    encoding = decoded.encoding;
    const cleaned = decoded.text.replace(/\0/g, '').trim();
    if (!cleaned) {
      throw new Error(`Text file "${safeName}" contains no readable text.`);
    }
    pages = [{ pageNumber: null, text: cleaned }];
    pageCount = null;
  }

  const rawChunks = pages.flatMap((page) =>
    splitPageIntoChunks(page.text, page.pageNumber, chunkSizeTokens, chunkOverlapTokens)
  );
  if (rawChunks.length === 0) {
    throw new Error(`No extractable text chunks could be created from "${safeName}".`);
  }

  const totalChars = pages.reduce((acc, p) => acc + p.text.length, 0);
  const vectors = await generateEmbeddingsBatch(
    params.ai,
    rawChunks.map((c) => c.text)
  );

  const documentId = `doc-${crypto.randomUUID().slice(0, 8)}`;
  const newChunks: RagChunk[] = rawChunks.map((c, idx) => ({
    id: `${documentId}-chunk-${idx}`,
    text: c.text,
    metadata: {
      documentId,
      documentName: safeName,
      fileType,
      pageNumber: c.pageNumber,
      chunkIndex: idx,
      totalChunksInDoc: rawChunks.length,
      tokenEstimate: c.tokenEstimate,
      charStart: c.charStart,
      charEnd: c.charEnd,
    },
    embedding: vectors[idx],
  }));

  const docRecord: RagDocumentRecord = {
    id: documentId,
    name: safeName,
    fileType,
    fileSizeBytes: buffer.length,
    contentHash,
    pageCount,
    characterCount: totalChars,
    chunkCount: newChunks.length,
    encoding,
    chunkSizeTokens,
    chunkOverlapTokens,
    embeddingModel: EMBEDDING_MODEL,
    embeddingDimension: vectors[0]?.length ?? 0,
    status: 'indexed',
    uploadedAt: new Date().toISOString(),
  };

  store.documents = [docRecord, ...store.documents];
  store.chunks = [...store.chunks, ...newChunks];
  store.embeddingModel = EMBEDDING_MODEL;
  store.chunkSizeTokens = chunkSizeTokens;
  store.chunkOverlapTokens = chunkOverlapTokens;
  saveStore(store);

  return docRecord;
}

export function deleteRagDocument(documentId: string): { deleted: boolean; remainingChunks: number } {
  const store = getStore();
  const exists = store.documents.some((d) => d.id === documentId);
  if (!exists) {
    return { deleted: false, remainingChunks: store.chunks.length };
  }
  store.documents = store.documents.filter((d) => d.id !== documentId);
  store.chunks = store.chunks.filter((c) => c.metadata.documentId !== documentId);
  saveStore(store);
  return { deleted: true, remainingChunks: store.chunks.length };
}

export function rebuildRagIndex(): { totalDocuments: number; totalChunks: number; rebuiltAt: string } {
  const store = getStore();
  const validDocIds = new Set(store.documents.map((d) => d.id));
  store.chunks = store.chunks
    .filter((c) => validDocIds.has(c.metadata.documentId) && Array.isArray(c.embedding) && c.embedding.length > 0)
    .map((c) => ({ ...c, embedding: l2Normalize(c.embedding) }));
  saveStore(store);
  return {
    totalDocuments: store.documents.length,
    totalChunks: store.chunks.length,
    rebuiltAt: new Date().toISOString(),
  };
}

export async function askRagQuestion(params: {
  ai: GoogleGenAI;
  modelName: string;
  question: string;
  documentIds?: string[];
  topK?: number;
}): Promise<{
  answer: string;
  sufficientContext: boolean;
  topSimilarity: number;
  sources: RetrievedChunkResult[];
  queryStats: {
    embeddingModel: string;
    searchedChunks: number;
    retrievedChunks: number;
    topK: number;
    selectedDocuments: string[];
  };
}> {
  const question = String(params.question ?? '').trim();
  if (!question) {
    throw new Error('Please enter a question before submitting.');
  }

  const store = getStore();
  if (store.documents.length === 0 || store.chunks.length === 0) {
    throw new Error('Please upload at least one PDF or TXT document before asking a question.');
  }

  const allowedSet =
    Array.isArray(params.documentIds) && params.documentIds.length > 0
      ? new Set(params.documentIds)
      : null;

  const candidateChunks = allowedSet
    ? store.chunks.filter((c) => allowedSet.has(c.metadata.documentId))
    : store.chunks;

  if (candidateChunks.length === 0) {
    throw new Error('No indexed chunks found for the selected document(s).');
  }

  const selectedDocNames = store.documents
    .filter((d) => !allowedSet || allowedSet.has(d.id))
    .map((d) => d.name);

  // 1. Embed question using the same Gemini embedding model
  const [queryVector] = await generateEmbeddingsBatch(params.ai, [question]);
  if (!queryVector || queryVector.length === 0) {
    throw new Error('Failed to generate an embedding for your question.');
  }

  // 2. Semantic similarity search (exact cosine similarity on L2-normalized vectors)
  const topK = Math.min(Math.max(Number(params.topK) || DEFAULT_TOP_K, 1), 10);
  const scored: RetrievedChunkResult[] = candidateChunks
    .map((chunk) => ({
      chunkId: chunk.id,
      documentId: chunk.metadata.documentId,
      documentName: chunk.metadata.documentName,
      fileType: chunk.metadata.fileType,
      pageNumber: chunk.metadata.pageNumber,
      chunkIndex: chunk.metadata.chunkIndex,
      tokenEstimate: chunk.metadata.tokenEstimate,
      similarityScore: Number(cosineSimilarityNormalized(queryVector, chunk.embedding).toFixed(4)),
      text: chunk.text,
    }))
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, topK);

  const topSimilarity = scored[0]?.similarityScore ?? 0;

  // 3. Handle low relevance cleanly before asking Gemini
  if (scored.length === 0 || topSimilarity < MIN_RELEVANCE_THRESHOLD) {
    return {
      answer:
        'The uploaded documents do not provide sufficient relevant information to answer this question accurately. Try rephrasing your question or uploading a document that covers this topic.',
      sufficientContext: false,
      topSimilarity,
      sources: scored,
      queryStats: {
        embeddingModel: EMBEDDING_MODEL,
        searchedChunks: candidateChunks.length,
        retrievedChunks: scored.length,
        topK,
        selectedDocuments: selectedDocNames,
      },
    };
  }

  // 4. Construct structured grounded prompt
  const contextBlocks = scored
    .map((s, idx) => {
      const location = s.pageNumber !== null ? `Page ${s.pageNumber}` : `Section ${s.chunkIndex + 1}`;
      return `[Source ${idx + 1} | Document: ${s.documentName} | ${location} | Similarity: ${(s.similarityScore * 100).toFixed(1)}%]\n${s.text}`;
    })
    .join('\n\n---\n\n');

  const structuredPrompt = `SYSTEM ROLE:
You are STUDYVERSE AI, a document-based learning assistant.

INSTRUCTIONS:
1. Answer using only the supplied document context.
2. Do not invent facts or unsupported information.
3. If the context does not contain the answer, clearly say that the uploaded documents do not provide sufficient information.
4. Explain difficult concepts in simple student-friendly language.
5. Keep answers organized and readable with clear headings or concise bullet points where helpful.
6. When possible, mention the relevant source document and page number (e.g., "(filename.pdf, Page 3)").

DOCUMENT CONTEXT:
${contextBlocks}

USER QUESTION:
${question}

EXPECTED OUTPUT:
A clear, structured, document-grounded answer with source references.`;

  const interaction = await params.ai.interactions.create({
    model: params.modelName,
    input: structuredPrompt,
    store: false,
  });

  const answer =
    interaction.output_text?.trim() ||
    'The uploaded documents do not provide sufficient information to generate a response.';

  const indicatesInsufficient =
    /do(?:es)? not provide sufficient information|not mentioned in the (?:uploaded|supplied) documents|no information in the (?:uploaded|supplied) documents|cannot answer based only on the/i.test(
      answer
    );

  return {
    answer,
    sufficientContext: !indicatesInsufficient,
    topSimilarity,
    sources: scored,
    queryStats: {
      embeddingModel: EMBEDDING_MODEL,
      searchedChunks: candidateChunks.length,
      retrievedChunks: scored.length,
      topK,
      selectedDocuments: selectedDocNames,
    },
  };
}
