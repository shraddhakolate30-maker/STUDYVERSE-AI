import { useEffect, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  RefreshCw,
  Loader2,
  Send,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Database,
  CheckSquare,
  Square,
  SlidersHorizontal,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { MarkdownContent } from '../components/MarkdownContent';
import {
  askRagQuestion,
  deleteRagDocument,
  listRagDocuments,
  rebuildRagIndex,
  uploadRagDocuments,
} from '../lib/api';
import type { RagAnswerResponse, RagDocumentRecord, RagIndexStats } from '../types';

interface DocumentIntelligencePageProps {
  onActivityLogged?: (title: string, detail: string, minutes: number) => void;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentIntelligencePage({ onActivityLogged }: DocumentIntelligencePageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [documents, setDocuments] = useState<RagDocumentRecord[]>([]);
  const [indexStats, setIndexStats] = useState<RagIndexStats>({
    embeddingModel: 'gemini-embedding-2',
    totalChunks: 0,
    chunkSizeTokens: 800,
    chunkOverlapTokens: 150,
    topKDefault: 5,
  });
  const [initialLoading, setInitialLoading] = useState(true);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);

  // Upload & processing configuration
  const [chunkSizeTokens, setChunkSizeTokens] = useState(800);
  const [chunkOverlapTokens, setChunkOverlapTokens] = useState(150);
  const [showChunkConfig, setShowChunkConfig] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [processingStage, setProcessingStage] = useState('');
  const [uploadErrors, setUploadErrors] = useState<Array<{ fileName: string; error: string }>>([]);
  const [uploadNotice, setUploadNotice] = useState('');
  const [rebuilding, setRebuilding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Question answering state
  const [question, setQuestion] = useState('');
  const [topK, setTopK] = useState(5);
  const [asking, setAsking] = useState(false);
  const [qaError, setQaError] = useState('');
  const [answerResult, setAnswerResult] = useState<RagAnswerResponse | null>(null);
  const [lastAskedQuestion, setLastAskedQuestion] = useState('');
  const [sourcesExpanded, setSourcesExpanded] = useState(true);
  const [expandedChunkIds, setExpandedChunkIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await listRagDocuments();
        if (!active) return;
        setDocuments(data.documents);
        setIndexStats(data.indexStats);
      } catch (err) {
        if (!active) return;
        setQaError(err instanceof Error ? err.message : 'Unable to load indexed documents.');
      } finally {
        if (active) setInitialLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadErrors([]);
    setUploadNotice('');
    setQaError('');

    const rawFiles = Array.from(fileList);
    const localErrors: Array<{ fileName: string; error: string }> = [];
    const validFiles: File[] = [];

    for (const file of rawFiles) {
      const lower = file.name.toLowerCase();
      if (!lower.endsWith('.pdf') && !lower.endsWith('.txt')) {
        localErrors.push({
          fileName: file.name,
          error: 'Unsupported format. Only PDF (.pdf) and TXT (.txt) files are allowed.',
        });
      } else if (file.size === 0) {
        localErrors.push({
          fileName: file.name,
          error: 'File is empty (0 bytes).',
        });
      } else if (file.size > 15 * 1024 * 1024) {
        localErrors.push({
          fileName: file.name,
          error: 'File exceeds the 15 MB size limit.',
        });
      } else {
        validFiles.push(file);
      }
    }

    if (localErrors.length > 0) {
      setUploadErrors(localErrors);
    }
    if (validFiles.length === 0) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    setProcessingStage('Reading and validating document bytes...');
    try {
      const encoded = await Promise.all(
        validFiles.map(async (f) => ({
          name: f.name,
          contentBase64: await fileToBase64(f),
        }))
      );

      setProcessingStage(
        `Extracting text, chunking (~${chunkSizeTokens} tokens / ${chunkOverlapTokens} overlap), generating embeddings, and updating vector index...`
      );

      const response = await uploadRagDocuments({
        files: encoded,
        chunkSizeTokens,
        chunkOverlapTokens,
      });

      setDocuments(response.allDocuments);
      setIndexStats(response.indexStats);

      if (response.errors.length > 0) {
        setUploadErrors((prev) => [...prev, ...response.errors]);
      }

      const newlyIndexed = response.documents.filter((d) => d.status === 'indexed');
      const reused = response.documents.filter((d) => d.status === 'reused');
      const parts: string[] = [];
      if (newlyIndexed.length > 0) {
        parts.push(
          `Indexed ${newlyIndexed.length} document${newlyIndexed.length === 1 ? '' : 's'} (${newlyIndexed.reduce((s, d) => s + d.chunkCount, 0)} chunks)`
        );
      }
      if (reused.length > 0) {
        parts.push(`Reused existing embeddings for ${reused.length} unchanged file${reused.length === 1 ? '' : 's'}`);
      }
      if (parts.length > 0) {
        setUploadNotice(`${parts.join(' · ')}.`);
        onActivityLogged?.(
          `Indexed ${response.documents.length} document${response.documents.length === 1 ? '' : 's'}`,
          response.documents.map((d) => d.name).slice(0, 2).join(', '),
          5
        );
      }
    } catch (err) {
      setUploadErrors((prev) => [
        ...prev,
        {
          fileName: validFiles.map((f) => f.name).join(', '),
          error: err instanceof Error ? err.message : 'Document processing failed.',
        },
      ]);
    } finally {
      setUploading(false);
      setProcessingStage('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleToggleSelectDoc = (docId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleDeleteDoc = async (doc: RagDocumentRecord) => {
    setDeletingId(doc.id);
    setQaError('');
    setUploadNotice('');
    try {
      const res = await deleteRagDocument(doc.id);
      setDocuments(res.allDocuments);
      setIndexStats(res.indexStats);
      setSelectedDocIds((prev) => prev.filter((id) => id !== doc.id));
      if (answerResult?.sources.some((s) => s.documentId === doc.id)) {
        setAnswerResult(null);
      }
      setUploadNotice(`Removed "${doc.name}" and updated the vector index.`);
    } catch (err) {
      setQaError(err instanceof Error ? err.message : 'Could not delete document.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleRebuildIndex = async () => {
    setRebuilding(true);
    setQaError('');
    setUploadNotice('');
    try {
      const res = await rebuildRagIndex();
      setDocuments(res.allDocuments);
      setIndexStats(res.indexStats);
      setUploadNotice(`Vector index rebuilt cleanly across ${res.totalDocuments} document(s) and ${res.totalChunks} chunk(s).`);
    } catch (err) {
      setQaError(err instanceof Error ? err.message : 'Could not rebuild vector index.');
    } finally {
      setRebuilding(false);
    }
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = question.trim();
    if (!cleaned) {
      setQaError('Please enter a question before submitting.');
      return;
    }
    if (documents.length === 0) {
      setQaError('Please upload at least one PDF or TXT document before asking a question.');
      return;
    }

    setQaError('');
    setAsking(true);
    setLastAskedQuestion(cleaned);
    try {
      const result = await askRagQuestion({
        question: cleaned,
        documentIds: selectedDocIds.length > 0 ? selectedDocIds : undefined,
        topK,
      });
      setAnswerResult(result);
      setSourcesExpanded(true);
      // Expand first 2 retrieved passages by default for effortless verification
      const initialExpanded: Record<string, boolean> = {};
      result.sources.slice(0, 2).forEach((s) => {
        initialExpanded[s.chunkId] = true;
      });
      setExpandedChunkIds(initialExpanded);
      onActivityLogged?.(
        'Asked AI Document Intelligence',
        `${result.sources.length} source chunks retrieved`,
        4
      );
    } catch (err) {
      setQaError(err instanceof Error ? err.message : 'Failed to generate answer.');
    } finally {
      setAsking(false);
    }
  };

  const toggleChunkExpand = (chunkId: string) => {
    setExpandedChunkIds((prev) => ({ ...prev, [chunkId]: !prev[chunkId] }));
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="AI Document Intelligence"
        subtitle="Upload multiple PDF or TXT documents and ask questions grounded directly in retrieved passages with page-level source verification."
        accent="mint"
        action={
          <button
            type="button"
            disabled={rebuilding || documents.length === 0}
            onClick={() => void handleRebuildIndex()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2A2A34] bg-[#19191F] text-xs font-medium text-[#F5F3FA] hover:border-[#B8E6D0]/60 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
          >
            {rebuilding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Rebuild Vector Index
          </button>
        }
      />

      {/* Top Index Summary Strip (unboxed tabular figures) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#A6A3B0]">Indexed Documents</p>
          <p className="text-2xl font-semibold text-[#F5F3FA] tabular-nums">{documents.length}</p>
        </div>
        <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#A6A3B0]">Vector Chunks</p>
          <p className="text-2xl font-semibold text-[#B8E6D0] tabular-nums">{indexStats.totalChunks}</p>
        </div>
        <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#A6A3B0]">Chunk Config</p>
          <p className="text-lg font-semibold text-[#C8B6FF] font-mono tabular-nums">
            {chunkSizeTokens} / {chunkOverlapTokens}
          </p>
          <p className="text-[11px] text-[#A6A3B0]">tokens · overlap</p>
        </div>
        <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#A6A3B0]">Embedding Model</p>
          <p className="text-sm font-medium text-[#FFD6B0] font-mono truncate">{indexStats.embeddingModel}</p>
          <p className="text-[11px] text-[#A6A3B0]">cosine Top-K retrieval</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Upload & Document Library */}
        <div className="lg:col-span-5 space-y-6">
          {/* Upload Area */}
          <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#F5F3FA]">Upload Documents</h2>
              <button
                type="button"
                onClick={() => setShowChunkConfig((s) => !s)}
                className="inline-flex items-center gap-1.5 text-xs text-[#A6A3B0] hover:text-[#F5F3FA] transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Chunking
              </button>
            </div>

            {showChunkConfig && (
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#0D0D0F] border border-[#21212A]">
                <div className="space-y-1">
                  <label htmlFor="rag-chunk-size" className="text-[11px] text-[#A6A3B0]">
                    Chunk size (tokens)
                  </label>
                  <input
                    id="rag-chunk-size"
                    type="number"
                    min={200}
                    max={1600}
                    step={50}
                    value={chunkSizeTokens}
                    onChange={(e) => setChunkSizeTokens(Math.min(1600, Math.max(200, Number(e.target.value) || 800)))}
                    className="w-full rounded-lg bg-[#19191F] border border-[#2A2A34] px-2.5 py-1.5 text-xs text-[#F5F3FA] font-mono tabular-nums focus:outline-none focus:border-[#C8B6FF]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="rag-chunk-overlap" className="text-[11px] text-[#A6A3B0]">
                    Overlap (tokens)
                  </label>
                  <input
                    id="rag-chunk-overlap"
                    type="number"
                    min={0}
                    max={Math.floor(chunkSizeTokens / 2)}
                    step={25}
                    value={chunkOverlapTokens}
                    onChange={(e) =>
                      setChunkOverlapTokens(
                        Math.min(Math.floor(chunkSizeTokens / 2), Math.max(0, Number(e.target.value) || 0))
                      )
                    }
                    className="w-full rounded-lg bg-[#19191F] border border-[#2A2A34] px-2.5 py-1.5 text-xs text-[#F5F3FA] font-mono tabular-nums focus:outline-none focus:border-[#C8B6FF]"
                  />
                </div>
              </div>
            )}

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleFilesSelected(e.dataTransfer.files);
              }}
              onClick={() => !uploading && fileInputRef.current?.click()}
              className={`rounded-2xl border border-dashed border-[#3A3A4A] hover:border-[#B8E6D0]/70 bg-[#0D0D0F] p-6 text-center space-y-2.5 transition-colors ${
                uploading ? 'opacity-70 cursor-wait' : 'cursor-pointer'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.txt,application/pdf,text/plain"
                className="hidden"
                onChange={(e) => void handleFilesSelected(e.target.files)}
              />
              {uploading ? (
                <Loader2 className="w-7 h-7 text-[#B8E6D0] mx-auto animate-spin" />
              ) : (
                <Upload className="w-7 h-7 text-[#B8E6D0] mx-auto" />
              )}
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#F5F3FA]">
                  {uploading ? 'Processing & embedding documents...' : 'Drop PDF or TXT files here'}
                </p>
                <p className="text-xs text-[#A6A3B0] leading-relaxed">
                  {uploading
                    ? processingStage
                    : 'Supports multiple files · Max 15 MB each · Scanned PDFs detected'}
                </p>
              </div>
            </div>

            {uploadNotice && (
              <div className="flex items-start gap-2.5 rounded-xl bg-[#B8E6D0]/10 border border-[#B8E6D0]/35 px-4 py-3 text-xs text-[#B8E6D0]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{uploadNotice}</span>
              </div>
            )}

            {uploadErrors.length > 0 && (
              <div className="space-y-2">
                {uploadErrors.map((err, idx) => (
                  <div
                    key={`${err.fileName}-${idx}`}
                    className="flex items-start gap-2.5 rounded-xl bg-[#F4B8D0]/10 border border-[#F4B8D0]/35 px-4 py-3 text-xs text-[#F4B8D0]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{err.fileName}</p>
                      <p className="opacity-90 leading-relaxed">{err.error}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Uploaded Documents List */}
          <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="text-base font-semibold text-[#F5F3FA]">Uploaded Documents</h2>
                <p className="text-xs text-[#A6A3B0]">
                  {selectedDocIds.length === 0
                    ? 'Querying across all documents'
                    : `Filtered to ${selectedDocIds.length} selected`}
                </p>
              </div>
              {selectedDocIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedDocIds([])}
                  className="text-xs text-[#C8B6FF] hover:underline cursor-pointer"
                >
                  Query all
                </button>
              )}
            </div>

            {initialLoading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#A6A3B0]">
                <Loader2 className="w-4 h-4 animate-spin text-[#C8B6FF]" />
                Loading vector index...
              </div>
            ) : documents.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <Database className="w-7 h-7 text-[#A6A3B0]/60 mx-auto" />
                <p className="text-sm text-[#A6A3B0]">No documents indexed yet.</p>
                <p className="text-xs text-[#A6A3B0]/80">
                  Upload lecture notes (PDF or TXT) to build your searchable knowledge base.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#21212A]">
                {documents.map((doc) => {
                  const selected = selectedDocIds.includes(doc.id);
                  return (
                    <div key={doc.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleSelectDoc(doc.id)}
                        className="mt-0.5 text-[#A6A3B0] hover:text-[#C8B6FF] transition-colors shrink-0 cursor-pointer"
                        aria-label={selected ? `Exclude ${doc.name} from filter` : `Filter query to ${doc.name}`}
                      >
                        {selected ? (
                          <CheckSquare className="w-4 h-4 text-[#C8B6FF]" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText
                            className={`w-3.5 h-3.5 shrink-0 ${
                              doc.fileType === 'pdf' ? 'text-[#F4B8D0]' : 'text-[#B8E6D0]'
                            }`}
                          />
                          <p className="text-sm font-medium text-[#F5F3FA] truncate">{doc.name}</p>
                        </div>
                        <p className="text-xs text-[#A6A3B0] tabular-nums">
                          {doc.fileType.toUpperCase()} · {formatBytes(doc.fileSizeBytes)}
                          {doc.pageCount !== null ? ` · ${doc.pageCount} pg` : ''}
                          {doc.encoding ? ` · ${doc.encoding}` : ''}
                        </p>
                        <p className="text-[11px] text-[#A6A3B0]/90 tabular-nums">
                          {doc.chunkCount} chunks · {doc.characterCount.toLocaleString()} chars ·{' '}
                          <span className="text-[#B8E6D0]">
                            {doc.status === 'reused' ? 'Cached' : 'Indexed'}
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={deletingId === doc.id}
                        onClick={() => void handleDeleteDoc(doc)}
                        className="p-1.5 text-[#A6A3B0] hover:text-[#F4B8D0] disabled:opacity-40 transition-colors shrink-0 cursor-pointer"
                        aria-label={`Remove ${doc.name}`}
                      >
                        {deletingId === doc.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Ask Question + Grounded Answer + Expandable Source Context */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleAsk}
            className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <label htmlFor="rag-question" className="text-base font-semibold text-[#F5F3FA]">
                Ask a Question
              </label>
              <div className="flex items-center gap-2 text-xs text-[#A6A3B0]">
                <span>Retrieve Top-K:</span>
                <select
                  value={topK}
                  onChange={(e) => setTopK(Number(e.target.value))}
                  className="rounded-lg bg-[#0D0D0F] border border-[#2A2A34] px-2.5 py-1 text-xs font-mono text-[#F5F3FA] focus:outline-none focus:border-[#C8B6FF]"
                >
                  {[3, 5, 8].map((k) => (
                    <option key={k} value={k}>
                      {k} chunks
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <textarea
              id="rag-question"
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                documents.length === 0
                  ? 'Upload a PDF or TXT document on the left first, then ask a question here...'
                  : 'Ask anything covered in your uploaded documents...'
              }
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#C8B6FF] px-4 py-3 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none leading-relaxed resize-y"
            />

            {qaError && (
              <div className="flex items-start gap-2.5 rounded-xl bg-[#F4B8D0]/10 border border-[#F4B8D0]/35 px-4 py-3 text-xs text-[#F4B8D0]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{qaError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#A6A3B0]">
                {selectedDocIds.length > 0
                  ? `Searching ${selectedDocIds.length} selected document(s)`
                  : `Searching all ${documents.length} uploaded document(s)`}
              </p>
              <button
                type="submit"
                disabled={asking}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                {asking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Searching & Answering...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Generate Answer
                  </>
                )}
              </button>
            </div>
          </form>

          {/* AI Answer Display */}
          {answerResult ? (
            <div className="space-y-5 animate-fade-in">
              <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#21212A]">
                  <div className="space-y-1 min-w-0">
                    <p
                      className={`text-xs font-medium ${
                        answerResult.sufficientContext ? 'text-[#B8E6D0]' : 'text-[#FFD6B0]'
                      }`}
                    >
                      {answerResult.sufficientContext
                        ? 'Grounded in Retrieved Document Context'
                        : 'Insufficient Context Found'}
                    </p>
                    <h3 className="text-base font-semibold text-[#F5F3FA]">{lastAskedQuestion}</h3>
                  </div>
                  <div className="text-right text-xs text-[#A6A3B0] tabular-nums shrink-0">
                    <div>Top match {(answerResult.topSimilarity * 100).toFixed(1)}%</div>
                    <div>
                      {answerResult.queryStats.retrievedChunks} of {answerResult.queryStats.searchedChunks} chunks
                    </div>
                  </div>
                </div>

                <MarkdownContent content={answerResult.answer} />
              </div>

              {/* Expandable Retrieved Source Context */}
              <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setSourcesExpanded((prev) => !prev)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#202028]/60 transition-colors cursor-pointer"
                >
                  <div className="text-left">
                    <h3 className="text-sm font-semibold text-[#F5F3FA]">
                      Retrieved Source Context ({answerResult.sources.length})
                    </h3>
                    <p className="text-xs text-[#A6A3B0]">
                      Supporting passages used to ground the answer above
                    </p>
                  </div>
                  {sourcesExpanded ? (
                    <ChevronUp className="w-4 h-4 text-[#A6A3B0]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#A6A3B0]" />
                  )}
                </button>

                {sourcesExpanded && (
                  <div className="px-6 pb-6 divide-y divide-[#21212A] border-t border-[#21212A]">
                    {answerResult.sources.map((src, idx) => {
                      const isOpen = !!expandedChunkIds[src.chunkId];
                      const location =
                        src.pageNumber !== null ? `Page ${src.pageNumber}` : `Section ${src.chunkIndex + 1}`;
                      return (
                        <div key={src.chunkId} className="py-4 first:pt-4 last:pb-0 space-y-2.5">
                          <button
                            type="button"
                            onClick={() => toggleChunkExpand(src.chunkId)}
                            className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <p className="text-sm font-medium text-[#F5F3FA] truncate">
                                <span className="font-mono text-xs text-[#C8B6FF] mr-2 tabular-nums">
                                  0{idx + 1}.
                                </span>
                                {src.documentName}
                              </p>
                              <p className="text-xs text-[#A6A3B0] tabular-nums">
                                {location} · Similarity {(src.similarityScore * 100).toFixed(1)}% · ~{src.tokenEstimate} tokens
                              </p>
                            </div>
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4 text-[#A6A3B0] shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#A6A3B0] shrink-0" />
                            )}
                          </button>

                          {isOpen && (
                            <div className="rounded-xl bg-[#0D0D0F] border border-[#21212A] p-4 text-xs sm:text-[13px] text-[#E9E6F2] leading-relaxed whitespace-pre-line">
                              {src.text}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-8 space-y-3 text-center">
              <FileText className="w-8 h-8 text-[#C8B6FF]/70 mx-auto" />
              <h3 className="text-base font-semibold text-[#F5F3FA]">Document-grounded answers with citations</h3>
              <p className="text-sm text-[#A6A3B0] max-w-md mx-auto leading-relaxed">
                Every question is embedded with Gemini, matched against your uploaded document chunks via semantic similarity, and answered strictly from retrieved passages.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
