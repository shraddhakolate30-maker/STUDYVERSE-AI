import { useEffect, useState } from 'react';
import {
  Home,
  BookOpen,
  FileText,
  Lightbulb,
  Volume2,
  Languages,
  PenLine,
  CalendarCheck,
  HeartHandshake,
  BarChart3,
  Settings,
  Menu,
  X,
  FolderSearch,
} from 'lucide-react';
import {
  buildActivity,
  createInitialState,
  loadState,
  saveState,
  STUDENT_AVATAR_PATH,
} from './data/store';
import { FallbackImage } from './components/FallbackImage';
import { HomeDashboard } from './pages/HomeDashboard';
import { DocumentIntelligencePage } from './pages/DocumentIntelligencePage';
import { QuizGeneratorPage } from './pages/QuizGeneratorPage';
import { NotesToQuizPage } from './pages/NotesToQuizPage';
import { ExplainConceptsPage } from './pages/ExplainConceptsPage';
import { PronunciationPage } from './pages/PronunciationPage';
import { VocabularyPage } from './pages/VocabularyPage';
import { AnswerImproverPage } from './pages/AnswerImproverPage';
import { StudyPlannerPage } from './pages/StudyPlannerPage';
import { CompanionPage } from './pages/CompanionPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import type {
  ChatMessage,
  NavSection,
  PronunciationEntry,
  QuizAttempt,
  StudyTask,
  StudyverseState,
  UserSettings,
  VocabWord,
} from './types';

const navItems: Array<{ id: NavSection; label: string; icon: typeof Home; accent: string }> = [
  { id: 'dashboard', label: 'Home Dashboard', icon: Home, accent: 'text-[#C8B6FF]' },
  { id: 'documents', label: 'AI Document Intelligence', icon: FolderSearch, accent: 'text-[#B8E6D0]' },
  { id: 'quiz', label: 'AI Quiz Generator', icon: BookOpen, accent: 'text-[#C8B6FF]' },
  { id: 'notes', label: 'Notes & PDF to Quiz', icon: FileText, accent: 'text-[#F4B8D0]' },
  { id: 'explain', label: 'Explain Concepts', icon: Lightbulb, accent: 'text-[#FFD6B0]' },
  { id: 'pronunciation', label: 'Pronunciation Assistant', icon: Volume2, accent: 'text-[#B8E6D0]' },
  { id: 'vocabulary', label: 'Vocabulary Builder', icon: Languages, accent: 'text-[#C8B6FF]' },
  { id: 'improver', label: 'Answer Improver', icon: PenLine, accent: 'text-[#F4B8D0]' },
  { id: 'planner', label: 'Smart Study Planner', icon: CalendarCheck, accent: 'text-[#FFD6B0]' },
  { id: 'companion', label: 'AI Companion', icon: HeartHandshake, accent: 'text-[#F4B8D0]' },
  { id: 'progress', label: 'My Progress', icon: BarChart3, accent: 'text-[#B8E6D0]' },
  { id: 'settings', label: 'Settings', icon: Settings, accent: 'text-[#A6A3B0]' },
];

export default function App() {
  const [state, setState] = useState<StudyverseState>(() => loadState());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingQuery, setPendingQuery] = useState<{ section: NavSection; query: string } | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const handleNavigate = (section: NavSection, initialQuery?: string) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    if (initialQuery) {
      setPendingQuery({ section, query: initialQuery });
    } else {
      setPendingQuery(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const logMinutesAndActivity = (
    prev: StudyverseState,
    section: NavSection,
    title: string,
    detail: string,
    minutes: number
  ): StudyverseState => {
    const newWeekly = prev.weeklyStudy.map((pt, idx) =>
      idx === prev.weeklyStudy.length - 1
        ? { ...pt, hours: Number((pt.hours + minutes / 60).toFixed(2)) }
        : pt
    );
    return {
      ...prev,
      todayMinutes: prev.todayMinutes + minutes,
      totalStudyHours: Number((prev.totalStudyHours + minutes / 60).toFixed(2)),
      weeklyStudy: newWeekly,
      activities: [buildActivity(section, title, detail, minutes), ...prev.activities].slice(0, 30),
    };
  };

  const handleRecordQuizAttempt = (attempt: Omit<QuizAttempt, 'id' | 'createdAt'>) => {
    setState((prev) => {
      const created: QuizAttempt = {
        ...attempt,
        id: `qa-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const updatedTopics = prev.topicsLearned.includes(attempt.topic)
        ? prev.topicsLearned
        : [attempt.topic, ...prev.topicsLearned];
      const withActivity = logMinutesAndActivity(
        prev,
        attempt.source,
        `Completed ${attempt.title}`,
        `Scored ${attempt.score}/${attempt.total} (${attempt.percent}%) · ${attempt.difficulty}`,
        Math.max(5, attempt.total * 2)
      );
      const updatedWeekly = withActivity.weeklyStudy.map((pt, idx) =>
        idx === withActivity.weeklyStudy.length - 1
          ? {
              ...pt,
              quizzes: pt.quizzes + 1,
              avgScore: Math.round((pt.avgScore + attempt.percent) / 2),
            }
          : pt
      );
      return {
        ...withActivity,
        quizAttempts: [created, ...prev.quizAttempts],
        topicsLearned: updatedTopics,
        weeklyStudy: updatedWeekly,
      };
    });
  };

  const handleLearnedTopic = (topic: string) => {
    setState((prev) => {
      const updatedTopics = prev.topicsLearned.includes(topic)
        ? prev.topicsLearned
        : [topic, ...prev.topicsLearned];
      return {
        ...logMinutesAndActivity(prev, 'explain', `Studied “${topic}”`, 'Concept explanation session', 8),
        topicsLearned: updatedTopics,
      };
    });
  };

  const handleSavePronunciation = (entry: PronunciationEntry) => {
    setState((prev) => {
      const filtered = prev.pronunciationHistory.filter(
        (p) => p.word.toLowerCase() !== entry.word.toLowerCase()
      );
      return {
        ...logMinutesAndActivity(
          prev,
          'pronunciation',
          `Practiced “${entry.word}”`,
          'Pronunciation guide & audio',
          3
        ),
        pronunciationHistory: [entry, ...filtered].slice(0, 20),
      };
    });
  };

  const handleAddVocabWords = (newWords: VocabWord[]) => {
    setState((prev) => {
      const existingLower = new Set(prev.vocabulary.map((v) => v.word.toLowerCase()));
      const unique = newWords.filter((w) => !existingLower.has(w.word.toLowerCase()));
      if (unique.length === 0) return prev;
      return {
        ...logMinutesAndActivity(
          prev,
          'vocabulary',
          `Added ${unique.length} vocabulary word${unique.length === 1 ? '' : 's'}`,
          unique.map((u) => u.word).slice(0, 3).join(', '),
          5
        ),
        vocabulary: [...unique, ...prev.vocabulary],
      };
    });
  };

  const handleToggleVocabSave = (id: string) => {
    setState((prev) => ({
      ...prev,
      vocabulary: prev.vocabulary.map((w) => (w.id === id ? { ...w, saved: !w.saved } : w)),
    }));
  };

  const handleToggleVocabMastered = (id: string) => {
    setState((prev) => ({
      ...prev,
      vocabulary: prev.vocabulary.map((w) => (w.id === id ? { ...w, mastered: !w.mastered } : w)),
    }));
  };

  const handleAddTask = (task: Omit<StudyTask, 'id' | 'completed'>) => {
    setState((prev) => ({
      ...prev,
      studyTasks: [{ ...task, id: `st-${Date.now()}`, completed: false }, ...prev.studyTasks],
    }));
  };

  const handleToggleTask = (id: string) => {
    setState((prev) => {
      const target = prev.studyTasks.find((t) => t.id === id);
      const nextTasks = prev.studyTasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
      if (target && !target.completed) {
        return {
          ...logMinutesAndActivity(
            prev,
            'planner',
            `Completed “${target.topic}”`,
            target.subject,
            Math.min(target.durationMinutes, 45)
          ),
          studyTasks: nextTasks,
        };
      }
      return { ...prev, studyTasks: nextTasks };
    });
  };

  const handleDeleteTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      studyTasks: prev.studyTasks.filter((t) => t.id !== id),
    }));
  };

  const handleAddGoal = (title: string, target: string) => {
    setState((prev) => ({
      ...prev,
      studyGoals: [{ id: `sg-${Date.now()}`, title, target, progress: 0 }, ...prev.studyGoals],
    }));
  };

  const handleBumpGoal = (id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      studyGoals: prev.studyGoals.map((g) =>
        g.id === id ? { ...g, progress: Math.min(100, Math.max(0, g.progress + delta)) } : g
      ),
    }));
  };

  const handleDeleteGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      studyGoals: prev.studyGoals.filter((g) => g.id !== id),
    }));
  };

  const handleUpdateCompanionMessages = (msgs: ChatMessage[]) => {
    setState((prev) => ({ ...prev, companionMessages: msgs }));
  };

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const handleResetAll = () => {
    const fresh = createInitialState();
    setState(fresh);
    saveState(fresh);
  };

  const activeNavLabel = navItems.find((i) => i.id === activeSection)?.label ?? 'Home Dashboard';

  const queryFor = (sec: NavSection) => (pendingQuery?.section === sec ? pendingQuery.query : '');

  return (
    <div className="min-h-screen bg-[#0D0D0F] text-[#F5F3FA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#131317] border-r border-[#21212A] sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-[#21212A]">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="text-left group cursor-pointer"
          >
            <span className="block font-display text-lg font-bold tracking-tight text-[#F5F3FA] whitespace-nowrap">
              STUDYVERSE <span className="text-[#C8B6FF]">AI</span>
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1F1F28] text-[#F5F3FA] font-medium'
                    : 'text-[#A6A3B0] hover:text-[#F5F3FA] hover:bg-[#19191F]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? item.accent : 'text-[#A6A3B0]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#21212A]">
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[#19191F] transition-colors cursor-pointer"
          >
            <FallbackImage
              src={STUDENT_AVATAR_PATH}
              alt={`${state.settings.studentName} profile avatar`}
              className="w-9 h-9 rounded-xl object-cover border border-[#2A2A34] shrink-0"
            />
            <div className="text-left min-w-0">
              <p className="text-sm font-medium text-[#F5F3FA] truncate">{state.settings.studentName}</p>
              <p className="text-xs text-[#A6A3B0] tabular-nums truncate">{state.streakDays}d streak</p>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-[#131317] border-r border-[#21212A] flex flex-col h-full z-10">
            <div className="px-5 py-5 border-b border-[#21212A] flex items-center justify-between">
              <span className="font-display text-lg font-bold tracking-tight text-[#F5F3FA]">
                STUDYVERSE <span className="text-[#C8B6FF]">AI</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-[#A6A3B0] hover:text-[#F5F3FA]"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#1F1F28] text-[#F5F3FA] font-medium'
                        : 'text-[#A6A3B0] hover:text-[#F5F3FA] hover:bg-[#19191F]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? item.accent : 'text-[#A6A3B0]'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#0D0D0F]/92 backdrop-blur border-b border-[#21212A] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-[#A6A3B0] hover:text-[#F5F3FA] hover:bg-[#19191F]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-[#F5F3FA] truncate">{activeNavLabel}</span>
          </div>

          <div className="flex items-center gap-4 shrink-0 text-xs text-[#A6A3B0] tabular-nums">
            <span className="hidden sm:inline whitespace-nowrap">
              {state.todayMinutes}/{state.settings.dailyGoalMinutes} min today
            </span>
            <button
              type="button"
              onClick={() => handleNavigate('quiz')}
              className="px-3.5 py-1.5 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              Quick Quiz
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {activeSection === 'dashboard' && <HomeDashboard state={state} onNavigate={handleNavigate} />}
          {activeSection === 'documents' && (
            <DocumentIntelligencePage
              onActivityLogged={(title, detail, minutes) =>
                setState((prev) => logMinutesAndActivity(prev, 'documents', title, detail, minutes))
              }
            />
          )}
          {activeSection === 'quiz' && (
            <QuizGeneratorPage
              initialTopic={queryFor('quiz')}
              defaultDifficulty={state.settings.defaultDifficulty}
              recentAttempts={state.quizAttempts}
              onRecordAttempt={handleRecordQuizAttempt}
            />
          )}
          {activeSection === 'notes' && (
            <NotesToQuizPage
              defaultDifficulty={state.settings.defaultDifficulty}
              onRecordAttempt={handleRecordQuizAttempt}
            />
          )}
          {activeSection === 'explain' && (
            <ExplainConceptsPage
              initialTopic={queryFor('explain')}
              defaultLevel={state.settings.defaultGradeLevel}
              onLearnedTopic={handleLearnedTopic}
            />
          )}
          {activeSection === 'pronunciation' && (
            <PronunciationPage
              initialWord={queryFor('pronunciation')}
              speechRate={state.settings.preferredSpeechRate}
              showMarathi={state.settings.showMarathiSupport}
              history={state.pronunciationHistory}
              onSaveEntry={handleSavePronunciation}
            />
          )}
          {activeSection === 'vocabulary' && (
            <VocabularyPage
              words={state.vocabulary}
              speechRate={state.settings.preferredSpeechRate}
              showMarathi={state.settings.showMarathiSupport}
              onAddWords={handleAddVocabWords}
              onToggleSave={handleToggleVocabSave}
              onToggleMastered={handleToggleVocabMastered}
            />
          )}
          {activeSection === 'improver' && (
            <AnswerImproverPage
              onImproved={() =>
                setState((prev) =>
                  logMinutesAndActivity(prev, 'improver', 'Improved a written answer', 'Grammar & clarity polish', 6)
                )
              }
            />
          )}
          {activeSection === 'planner' && (
            <StudyPlannerPage
              tasks={state.studyTasks}
              goals={state.studyGoals}
              dailyGoalMinutes={state.settings.dailyGoalMinutes}
              todayMinutes={state.todayMinutes}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onAddGoal={handleAddGoal}
              onBumpGoal={handleBumpGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          )}
          {activeSection === 'companion' && (
            <CompanionPage
              initialPrompt={queryFor('companion')}
              studentName={state.settings.studentName}
              dailyGoalMinutes={state.settings.dailyGoalMinutes}
              messages={state.companionMessages}
              onUpdateMessages={handleUpdateCompanionMessages}
            />
          )}
          {activeSection === 'progress' && <ProgressPage state={state} />}
          {activeSection === 'settings' && (
            <SettingsPage state={state} onUpdateSettings={handleUpdateSettings} onResetAll={handleResetAll} />
          )}
        </main>
      </div>
    </div>
  );
}
