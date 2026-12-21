import { useEffect, useState } from 'react';
import { Loader2, ArrowRight, RotateCcw } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { InteractiveQuizPlayer } from '../components/InteractiveQuizPlayer';
import { generateQuiz } from '../lib/api';
import { formatRelativeTime } from '../data/store';
import type { QuizAttempt, QuizDifficulty, QuizResult } from '../types';

interface QuizGeneratorPageProps {
  initialTopic?: string;
  defaultDifficulty: QuizDifficulty;
  recentAttempts: QuizAttempt[];
  onRecordAttempt: (attempt: Omit<QuizAttempt, 'id' | 'createdAt'>) => void;
}

const sampleTopics = [
  'Photosynthesis & Cellular Respiration',
  'Newton’s Laws of Motion',
  'Indian Constitution Fundamental Rights',
  'Data Structures: Stacks & Queues',
  'Active and Passive Voice',
];

export function QuizGeneratorPage({
  initialTopic = '',
  defaultDifficulty,
  recentAttempts,
  onRecordAttempt,
}: QuizGeneratorPageProps) {
  const [topic, setTopic] = useState(initialTopic);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>(defaultDifficulty);
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quiz, setQuiz] = useState<QuizResult | null>(null);

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic]);

  const handleGenerate = async (e?: React.FormEvent, overrideTopic?: string) => {
    e?.preventDefault();
    const targetTopic = (overrideTopic ?? topic).trim();
    if (!targetTopic) {
      setError('Please enter a topic or subject first.');
      return;
    }
    setError('');
    setLoading(true);
    setQuiz(null);
    try {
      const result = await generateQuiz({ topic: targetTopic, difficulty, count });
      setQuiz({ ...result, difficulty });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate quiz. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="AI Quiz Generator"
        subtitle="Turn any topic into an interactive quiz with instant feedback, clear explanations, and weak-topic insights."
        accent="lavender"
        action={
          quiz && (
            <button
              type="button"
              onClick={() => setQuiz(null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2A2A34] text-sm text-[#F5F3FA] hover:bg-[#19191F] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              New Topic
            </button>
          )
        }
      />

      {!quiz ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleGenerate}
            className="lg:col-span-7 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="space-y-2">
              <label htmlFor="quiz-topic" className="block text-sm font-medium text-[#F5F3FA]">
                Topic or Subject
              </label>
              <input
                id="quiz-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Thermodynamics, French Revolution, JavaScript Promises"
                className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#C8B6FF] px-4 py-3 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <span className="block text-sm font-medium text-[#F5F3FA]">Difficulty</span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-[#2A2A34]">
                  {(['Easy', 'Medium', 'Hard'] as QuizDifficulty[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        difficulty === lvl
                          ? 'bg-[#C8B6FF] text-[#0D0D0F] font-semibold'
                          : 'text-[#A6A3B0] hover:text-[#F5F3FA]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-medium text-[#F5F3FA]">Number of Questions</span>
                <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-[#2A2A34]">
                  {[3, 5, 8, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCount(num)}
                      className={`py-2 text-xs font-medium font-mono tabular-nums rounded-lg transition-colors cursor-pointer ${
                        count === num
                          ? 'bg-[#B8E6D0] text-[#0D0D0F] font-semibold'
                          : 'text-[#A6A3B0] hover:text-[#F5F3FA]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {error && (
              <p className="text-sm text-[#F4B8D0] bg-[#F4B8D0]/10 border border-[#F4B8D0]/30 rounded-xl px-4 py-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating Quiz...
                </>
              ) : (
                <>
                  Generate AI Quiz
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-4 border-t border-[#21212A] space-y-2.5">
              <p className="text-xs text-[#A6A3B0]">Try a sample topic</p>
              <div className="flex flex-wrap gap-2">
                {sampleTopics.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setTopic(sample);
                      void handleGenerate(undefined, sample);
                    }}
                    className="text-xs px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-[#2A2A34] text-[#A6A3B0] hover:text-[#F5F3FA] hover:border-[#C8B6FF]/50 transition-colors cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </form>

          <div className="lg:col-span-5 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#F5F3FA]">Recent Quiz History</h2>
            {recentAttempts.length === 0 ? (
              <p className="text-sm text-[#A6A3B0]">Your completed quizzes will appear here.</p>
            ) : (
              <div className="divide-y divide-[#21212A]">
                {recentAttempts.slice(0, 6).map((a) => (
                  <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F5F3FA] truncate">{a.title}</p>
                      <p className="text-xs text-[#A6A3B0] truncate">
                        {a.difficulty} · {formatRelativeTime(a.createdAt)}
                      </p>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <div className="text-sm font-semibold text-[#C8B6FF]">{a.percent}%</div>
                      <div className="text-xs text-[#A6A3B0]">
                        {a.score}/{a.total}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <InteractiveQuizPlayer
          title={quiz.title}
          topic={quiz.topic}
          difficulty={quiz.difficulty}
          questions={quiz.questions}
          studyTips={quiz.studyTips}
          source="quiz"
          onFinish={({ score, total, weakTopics }) => {
            onRecordAttempt({
              title: quiz.title,
              topic: quiz.topic,
              difficulty: quiz.difficulty,
              score,
              total,
              percent: total > 0 ? Math.round((score / total) * 100) : 0,
              weakTopics,
              source: 'quiz',
            });
          }}
          onReset={() => setQuiz(null)}
        />
      )}
    </div>
  );
}
