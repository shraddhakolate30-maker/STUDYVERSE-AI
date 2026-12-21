import type { StudyverseState, ActivityItem, NavSection } from '../types';

export const STORAGE_KEY = 'studyverse_ai_state_v1';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_study_abstract_1797866320776.jpg';
export const COMPANION_IMAGE_PATH = '/src/assets/images/companion_emblem_art_1797866320401.jpg';
export const STUDENT_AVATAR_PATH = '/src/assets/images/student_avatar_pastel_1797866320428.jpg';

const todayIso = () => new Date().toISOString().slice(0, 10);

export function createInitialState(): StudyverseState {
  return {
    settings: {
      studentName: 'Aarav',
      dailyGoalMinutes: 60,
      preferredSpeechRate: 0.92,
      showMarathiSupport: true,
      defaultDifficulty: 'Medium',
      studyReminderTime: '18:30',
      defaultGradeLevel: 'College / High School',
    },
    streakDays: 6,
    todayMinutes: 42,
    totalStudyHours: 24.5,
    lastActiveDate: todayIso(),
    topicsLearned: [
      'Photosynthesis & Light Reactions',
      'Newton’s Laws of Motion',
      'Binary Search Trees',
      'Active vs Passive Voice',
      'Indian Freedom Movement (1919–1947)',
      'Cell Division: Mitosis vs Meiosis',
    ],
    weeklyStudy: [
      { day: 'Mon', hours: 1.5, quizzes: 1, avgScore: 76 },
      { day: 'Tue', hours: 2.0, quizzes: 2, avgScore: 80 },
      { day: 'Wed', hours: 1.2, quizzes: 1, avgScore: 84 },
      { day: 'Thu', hours: 2.4, quizzes: 2, avgScore: 82 },
      { day: 'Fri', hours: 1.8, quizzes: 1, avgScore: 88 },
      { day: 'Sat', hours: 2.8, quizzes: 2, avgScore: 90 },
      { day: 'Sun', hours: 1.4, quizzes: 1, avgScore: 85 },
    ],
    quizAttempts: [
      {
        id: 'qa-1',
        title: 'Cell Biology Basics',
        topic: 'Mitosis and Meiosis',
        difficulty: 'Medium',
        score: 4,
        total: 5,
        percent: 80,
        weakTopics: ['Prophase I Crossing Over'],
        source: 'quiz',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      },
      {
        id: 'qa-2',
        title: 'Forces & Motion',
        topic: 'Newton’s Laws',
        difficulty: 'Easy',
        score: 5,
        total: 5,
        percent: 100,
        weakTopics: [],
        source: 'quiz',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString(),
      },
      {
        id: 'qa-3',
        title: 'Modern World History Notes',
        topic: 'Industrial Revolution',
        difficulty: 'Medium',
        score: 4,
        total: 6,
        percent: 67,
        weakTopics: ['Steam Engine Milestones', 'Urban Labor Reforms'],
        source: 'notes',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 52).toISOString(),
      },
    ],
    vocabulary: [
      {
        id: 'v-1',
        word: 'Resilient',
        partOfSpeech: 'Adjective',
        easySpelling: 'ri-ZIL-yuhnt',
        marathiPronunciation: 'रिझिल्यंट',
        meaning: 'Able to recover quickly after facing difficulties or setbacks.',
        marathiMeaning: 'संकटातून लवकर सावरणारा, लवचिक',
        exampleSentence: 'She stayed resilient even after struggling with the first mock exam.',
        synonyms: ['adaptable', 'strong', 'persistent'],
        saved: true,
        mastered: false,
        addedAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
      },
      {
        id: 'v-2',
        word: 'Eloquent',
        partOfSpeech: 'Adjective',
        easySpelling: 'EL-uh-kwuhnt',
        marathiPronunciation: 'एलक्वंट',
        meaning: 'Speaking or writing clearly, smoothly, and persuasively.',
        marathiMeaning: 'ओघवत्या व प्रभावी भाषेत बोलणारा, वाक्पटू',
        exampleSentence: 'His eloquent presentation made a complex physics idea easy to grasp.',
        synonyms: ['expressive', 'articulate', 'fluent'],
        saved: true,
        mastered: true,
        addedAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
      },
      {
        id: 'v-3',
        word: 'Synthesize',
        partOfSpeech: 'Verb',
        easySpelling: 'SIN-thuh-syz',
        marathiPronunciation: 'सिंथसाईझ',
        meaning: 'To combine different ideas or information into one clear whole.',
        marathiMeaning: 'एकत्रित करून नवी रचना करणे, संश्लेषण करणे',
        exampleSentence: 'Good exam answers synthesize textbook definitions with real examples.',
        synonyms: ['combine', 'integrate', 'blend'],
        saved: false,
        mastered: false,
        addedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      },
      {
        id: 'v-4',
        word: 'Pragmatic',
        partOfSpeech: 'Adjective',
        easySpelling: 'prag-MAT-ik',
        marathiPronunciation: 'प्रॅग्मॅटिक',
        meaning: 'Dealing with things in a practical, realistic way rather than only theory.',
        marathiMeaning: 'व्यावहारिक, वास्तववादी',
        exampleSentence: 'He made a pragmatic study plan with short daily goals before finals.',
        synonyms: ['practical', 'realistic', 'sensible'],
        saved: true,
        mastered: false,
        addedAt: new Date(Date.now() - 1000 * 60 * 60 * 64).toISOString(),
      },
      {
        id: 'v-5',
        word: 'Ubiquitous',
        partOfSpeech: 'Adjective',
        easySpelling: 'yoo-BIK-wi-tuhs',
        marathiPronunciation: 'युबिक्विटस',
        meaning: 'Present, appearing, or found almost everywhere at once.',
        marathiMeaning: 'सर्वत्र आढळणारा, सर्वव्यापी',
        exampleSentence: 'Digital flashcards have become ubiquitous among medical and engineering students.',
        synonyms: ['everywhere', 'widespread', 'common'],
        saved: false,
        mastered: false,
        addedAt: new Date(Date.now() - 1000 * 60 * 60 * 78).toISOString(),
      },
      {
        id: 'v-6',
        word: 'Diligent',
        partOfSpeech: 'Adjective',
        easySpelling: 'DIL-i-juhnt',
        marathiPronunciation: 'डिलिजंट',
        meaning: 'Showing careful, steady effort in your work or studies.',
        marathiMeaning: 'मेहनती, कष्टाळू व लक्षपूर्वक काम करणारा',
        exampleSentence: 'Diligent daily revision matters far more than last-minute cramming.',
        synonyms: ['hardworking', 'thorough', 'focused'],
        saved: true,
        mastered: true,
        addedAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
      },
    ],
    pronunciationHistory: [
      {
        word: 'Perseverance',
        partOfSpeech: 'Noun',
        phoneticIpa: '/ˌpɜː.sɪˈvɪə.rəns/',
        easySpelling: 'pur-suh-VEER-uhns',
        marathiPronunciation: 'पर-स-व्हिअ-रन्स',
        simpleMeaning: 'Continuing to try steadily even when something feels difficult or takes time.',
        marathiMeaning: 'चिकाटी, सातत्य आणि धैर्य',
        exampleSentence: 'Learning a new language takes patience and daily perseverance.',
        pronunciationTip: 'Put the strongest stress on the third syllable: "VEER".',
      },
      {
        word: 'Hypothesis',
        partOfSpeech: 'Noun',
        phoneticIpa: '/haɪˈpɒθ.ə.sɪs/',
        easySpelling: 'hy-POTH-uh-sis',
        marathiPronunciation: 'हाय-पॉथ-अ-सिस',
        simpleMeaning: 'An educated guess you test through research or an experiment.',
        marathiMeaning: 'गृहीतक, प्रयोगापूर्वी केलेला अंदाज',
        exampleSentence: 'Our chemistry lab began by writing down a clear hypothesis.',
        pronunciationTip: 'Stress "POTH" cleanly, and pronounce "th" softly with your tongue near your teeth.',
      },
    ],
    studyTasks: [
      {
        id: 'st-1',
        subject: 'Biology',
        topic: 'Revise Photosynthesis light & dark reactions',
        dueDate: todayIso(),
        timeSlot: '17:00',
        durationMinutes: 35,
        priority: 'High',
        completed: true,
        reminder: true,
      },
      {
        id: 'st-2',
        subject: 'English',
        topic: 'Practice 5 new vocabulary words aloud',
        dueDate: todayIso(),
        timeSlot: '18:15',
        durationMinutes: 20,
        priority: 'Medium',
        completed: false,
        reminder: true,
      },
      {
        id: 'st-3',
        subject: 'Physics',
        topic: 'Take a 5-question quiz on Kinematics',
        dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        timeSlot: '16:30',
        durationMinutes: 30,
        priority: 'High',
        completed: false,
        reminder: false,
      },
      {
        id: 'st-4',
        subject: 'History',
        topic: 'Summarize Chapter 4 lecture PDF notes',
        dueDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
        timeSlot: '19:00',
        durationMinutes: 40,
        priority: 'Low',
        completed: false,
        reminder: false,
      },
    ],
    studyGoals: [
      { id: 'sg-1', title: 'Complete 10 quizzes this week', target: '6 / 10 quizzes', progress: 60 },
      { id: 'sg-2', title: 'Save 15 active vocabulary words', target: '4 / 15 words', progress: 27 },
      { id: 'sg-3', title: 'Finish Physics Unit 2 revision', target: '3 / 4 topics', progress: 75 },
    ],
    activities: [
      {
        id: 'act-1',
        section: 'quiz',
        title: 'Completed Cell Biology Basics Quiz',
        detail: 'Scored 4/5 (80%) · Medium',
        minutes: 12,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      },
      {
        id: 'act-2',
        section: 'pronunciation',
        title: 'Practiced “Perseverance”',
        detail: 'English & Marathi pronunciation guide',
        minutes: 6,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
      },
      {
        id: 'act-3',
        section: 'vocabulary',
        title: 'Saved “Resilient” & “Pragmatic”',
        detail: 'Vocabulary Builder practice',
        minutes: 10,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
      },
      {
        id: 'act-4',
        section: 'notes',
        title: 'Analyzed Modern World History PDF',
        detail: 'Generated summary & 6 quiz questions',
        minutes: 18,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
      },
    ],
    companionMessages: [
      {
        id: 'cm-1',
        role: 'assistant',
        text: 'Welcome back to your calm study space. You do not need to finish everything at once today — even one focused 20-minute session counts. What subject or thought is on your mind right now?',
        timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
      },
    ],
  };
}

export function loadState(): StudyverseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<StudyverseState>;
    const defaults = createInitialState();
    return {
      ...defaults,
      ...parsed,
      settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
      quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : defaults.quizAttempts,
      vocabulary: Array.isArray(parsed.vocabulary) ? parsed.vocabulary : defaults.vocabulary,
      pronunciationHistory: Array.isArray(parsed.pronunciationHistory)
        ? parsed.pronunciationHistory
        : defaults.pronunciationHistory,
      studyTasks: Array.isArray(parsed.studyTasks) ? parsed.studyTasks : defaults.studyTasks,
      studyGoals: Array.isArray(parsed.studyGoals) ? parsed.studyGoals : defaults.studyGoals,
      activities: Array.isArray(parsed.activities) ? parsed.activities : defaults.activities,
      topicsLearned: Array.isArray(parsed.topicsLearned) ? parsed.topicsLearned : defaults.topicsLearned,
      weeklyStudy: Array.isArray(parsed.weeklyStudy) ? parsed.weeklyStudy : defaults.weeklyStudy,
      companionMessages: Array.isArray(parsed.companionMessages)
        ? parsed.companionMessages
        : defaults.companionMessages,
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: StudyverseState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues quietly
  }
}

export function buildActivity(
  section: NavSection,
  title: string,
  detail: string,
  minutes: number
): ActivityItem {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    section,
    title,
    detail,
    minutes,
    createdAt: new Date().toISOString(),
  };
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}
