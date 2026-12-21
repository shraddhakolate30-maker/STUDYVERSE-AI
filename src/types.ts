export type NavSection =
  | 'dashboard'
  | 'documents'
  | 'quiz'
  | 'notes'
  | 'explain'
  | 'pronunciation'
  | 'vocabulary'
  | 'improver'
  | 'planner'
  | 'companion'
  | 'progress'
  | 'settings';

export type QuizDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subtopic: string;
}

export interface QuizResult {
  title: string;
  topic: string;
  difficulty: QuizDifficulty;
  questions: QuizQuestion[];
  studyTips?: string[];
}

export interface QuizAttempt {
  id: string;
  title: string;
  topic: string;
  difficulty: QuizDifficulty;
  score: number;
  total: number;
  percent: number;
  weakTopics: string[];
  source: 'quiz' | 'notes';
  createdAt: string;
}

export interface NotesAnalysisResult {
  title: string;
  summary: string;
  importantTopics: Array<{ title: string; description: string }>;
  keyTakeaways: string[];
  questions: QuizQuestion[];
}

export interface ConceptExplanation {
  title: string;
  simpleOverview: string;
  sections: Array<{
    heading: string;
    explanation: string;
    realLifeExample: string;
  }>;
  keyPoints: string[];
  revisionNotes: string[];
}

export interface PronunciationEntry {
  word: string;
  partOfSpeech: string;
  phoneticIpa: string;
  easySpelling: string;
  marathiPronunciation: string;
  simpleMeaning: string;
  marathiMeaning: string;
  exampleSentence: string;
  pronunciationTip: string;
}

export interface VocabWord {
  id: string;
  word: string;
  partOfSpeech: string;
  easySpelling: string;
  marathiPronunciation: string;
  meaning: string;
  marathiMeaning: string;
  exampleSentence: string;
  synonyms: string[];
  saved: boolean;
  mastered?: boolean;
  addedAt: string;
}

export interface AnswerImprovementResult {
  correctedGrammar: string;
  improvedAnswer: string;
  examFriendlyVersion: string;
  keyImprovements: Array<{
    aspect: string;
    before: string;
    after: string;
    reason: string;
  }>;
  overallFeedback: string;
}

export interface StudyTask {
  id: string;
  subject: string;
  topic: string;
  dueDate: string;
  timeSlot: string;
  durationMinutes: number;
  priority: 'Low' | 'Medium' | 'High';
  completed: boolean;
  reminder?: boolean;
}

export interface StudyGoal {
  id: string;
  title: string;
  target: string;
  progress: number;
}

export interface StudyTipsResponse {
  techniques: Array<{
    name: string;
    howToApply: string;
    bestFor: string;
  }>;
  suggestedBlocks: Array<{
    timeSlot: string;
    activity: string;
    durationMinutes: number;
  }>;
  encouragement: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface ActivityItem {
  id: string;
  section: NavSection;
  title: string;
  detail: string;
  minutes: number;
  createdAt: string;
}

export interface WeeklyStudyPoint {
  day: string;
  hours: number;
  quizzes: number;
  avgScore: number;
}

export interface UserSettings {
  studentName: string;
  dailyGoalMinutes: number;
  preferredSpeechRate: number;
  showMarathiSupport: boolean;
  defaultDifficulty: QuizDifficulty;
  studyReminderTime: string;
  defaultGradeLevel: string;
}

export interface StudyverseState {
  settings: UserSettings;
  quizAttempts: QuizAttempt[];
  vocabulary: VocabWord[];
  pronunciationHistory: PronunciationEntry[];
  studyTasks: StudyTask[];
  studyGoals: StudyGoal[];
  activities: ActivityItem[];
  topicsLearned: string[];
  weeklyStudy: WeeklyStudyPoint[];
  companionMessages: ChatMessage[];
  streakDays: number;
  todayMinutes: number;
  totalStudyHours: number;
  lastActiveDate: string;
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

export interface RagIndexStats {
  embeddingModel: string;
  totalChunks: number;
  chunkSizeTokens: number;
  chunkOverlapTokens: number;
  topKDefault: number;
}

export interface RagSourceChunk {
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

export interface RagAnswerResponse {
  answer: string;
  sufficientContext: boolean;
  topSimilarity: number;
  sources: RagSourceChunk[];
  queryStats: {
    embeddingModel: string;
    searchedChunks: number;
    retrievedChunks: number;
    topK: number;
    selectedDocuments: string[];
  };
}
