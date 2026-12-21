import type {
  AnswerImprovementResult,
  ConceptExplanation,
  NotesAnalysisResult,
  PronunciationEntry,
  QuizDifficulty,
  QuizResult,
  RagAnswerResponse,
  RagDocumentRecord,
  RagIndexStats,
  StudyTipsResponse,
  VocabWord,
} from '../types';

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data && typeof data.error === 'string' && data.error) || `Request failed (${res.status}).`);
  }
  return data as T;
}

export function generateQuiz(params: { topic: string; difficulty: QuizDifficulty; count: number }) {
  return postJson<QuizResult>('/api/ai/quiz', params);
}

export function analyzeNotes(params: {
  text: string;
  pdfBase64?: string;
  fileName: string;
  difficulty: QuizDifficulty;
  questionCount: number;
}) {
  return postJson<NotesAnalysisResult>('/api/ai/notes-analyze', params);
}

export function explainConcept(params: { topic: string; level: string }) {
  return postJson<ConceptExplanation>('/api/ai/explain', params);
}

export function askConceptFollowUp(params: {
  topic: string;
  level: string;
  followUp: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
}) {
  return postJson<{ reply: string }>('/api/ai/explain', params);
}

export function lookupPronunciation(word: string) {
  return postJson<PronunciationEntry>('/api/ai/pronunciation', { word });
}

export async function fetchVocabulary(params: {
  mode: 'daily' | 'lookup';
  theme?: string;
  word?: string;
}): Promise<VocabWord[]> {
  const data = await postJson<{
    words: Array<{
      word: string;
      partOfSpeech: string;
      easySpelling: string;
      marathiPronunciation: string;
      meaning: string;
      marathiMeaning: string;
      exampleSentence: string;
      synonyms: string[];
    }>;
  }>('/api/ai/vocabulary', params);

  return (data.words ?? []).map((w, idx) => ({
    id: `v-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    word: w.word,
    partOfSpeech: w.partOfSpeech,
    easySpelling: w.easySpelling,
    marathiPronunciation: w.marathiPronunciation,
    meaning: w.meaning,
    marathiMeaning: w.marathiMeaning,
    exampleSentence: w.exampleSentence,
    synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
    saved: false,
    mastered: false,
    addedAt: new Date().toISOString(),
  }));
}

export function improveAnswer(params: { answer: string; question?: string; focus?: string }) {
  return postJson<AnswerImprovementResult>('/api/ai/improve-answer', params);
}

export function getStudyTips(params: { subjects: string[]; goals: string[]; dailyHours: number }) {
  return postJson<StudyTipsResponse>('/api/ai/study-tips', params);
}

export function sendCompanionMessage(params: {
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
  mood?: string;
  studentName?: string;
  dailyGoalMinutes?: number;
}) {
  return postJson<{ reply: string }>('/api/ai/companion', params);
}

// RAG Document Intelligence API
export async function listRagDocuments(): Promise<{
  documents: RagDocumentRecord[];
  indexStats: RagIndexStats;
}> {
  const res = await fetch('/api/rag/documents');
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data && typeof data.error === 'string' && data.error) || `Request failed (${res.status}).`);
  }
  return data;
}

export function uploadRagDocuments(params: {
  files: Array<{ name: string; contentBase64: string }>;
  chunkSizeTokens: number;
  chunkOverlapTokens: number;
}) {
  return postJson<{
    documents: RagDocumentRecord[];
    errors: Array<{ fileName: string; error: string }>;
    allDocuments: RagDocumentRecord[];
    indexStats: RagIndexStats;
  }>('/api/rag/upload', params);
}

export async function deleteRagDocument(documentId: string): Promise<{
  deleted: boolean;
  allDocuments: RagDocumentRecord[];
  indexStats: RagIndexStats;
}> {
  const res = await fetch(`/api/rag/documents/${encodeURIComponent(documentId)}`, {
    method: 'DELETE',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data && typeof data.error === 'string' && data.error) || `Request failed (${res.status}).`);
  }
  return data;
}

export function rebuildRagIndex() {
  return postJson<{
    rebuilt: boolean;
    totalDocuments: number;
    totalChunks: number;
    rebuiltAt: string;
    allDocuments: RagDocumentRecord[];
    indexStats: RagIndexStats;
  }>('/api/rag/rebuild', {});
}

export function askRagQuestion(params: {
  question: string;
  documentIds?: string[];
  topK?: number;
}) {
  return postJson<RagAnswerResponse>('/api/rag/ask', params);
}
