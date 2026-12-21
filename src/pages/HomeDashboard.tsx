import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  FileText,
  Lightbulb,
  Volume2,
  Languages,
  PenLine,
  CalendarCheck,
  HeartHandshake,
  Search,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, Cell } from 'recharts';
import { HERO_IMAGE_PATH, formatRelativeTime } from '../data/store';
import { FallbackImage } from '../components/FallbackImage';
import type { NavSection, StudyverseState } from '../types';

interface HomeDashboardProps {
  state: StudyverseState;
  onNavigate: (section: NavSection, initialQuery?: string) => void;
}

const quickFeatures: Array<{
  id: NavSection;
  title: string;
  desc: string;
  icon: typeof BookOpen;
  accent: string;
}> = [
  {
    id: 'quiz',
    title: 'AI Quiz Generator',
    desc: 'Interactive questions on any subject with instant feedback',
    icon: BookOpen,
    accent: 'text-[#C8B6FF]',
  },
  {
    id: 'notes',
    title: 'Notes & PDF to Quiz',
    desc: 'Upload PDFs for summaries, topics, and practice quizzes',
    icon: FileText,
    accent: 'text-[#F4B8D0]',
  },
  {
    id: 'explain',
    title: 'Explain Concepts',
    desc: 'Break complex topics into simple ideas & real examples',
    icon: Lightbulb,
    accent: 'text-[#FFD6B0]',
  },
  {
    id: 'pronunciation',
    title: 'Pronunciation Assistant',
    desc: 'Audio practice with English & Marathi meanings',
    icon: Volume2,
    accent: 'text-[#B8E6D0]',
  },
  {
    id: 'vocabulary',
    title: 'Vocabulary Builder',
    desc: 'Daily words, favourites, search, and quick practice',
    icon: Languages,
    accent: 'text-[#C8B6FF]',
  },
  {
    id: 'improver',
    title: 'Answer Improver',
    desc: 'Polish grammar, clarity, and exam-ready structure',
    icon: PenLine,
    accent: 'text-[#F4B8D0]',
  },
];

export function HomeDashboard({ state, onNavigate }: HomeDashboardProps) {
  const [searchPrompt, setSearchPrompt] = useState('');
  const [intent, setIntent] = useState<'explain' | 'quiz' | 'pronunciation' | 'companion'>('explain');

  const goalPct = Math.min(100, Math.round((state.todayMinutes / Math.max(state.settings.dailyGoalMinutes, 15)) * 100));
  const remainingMins = Math.max(0, state.settings.dailyGoalMinutes - state.todayMinutes);
  const avgScore =
    state.quizAttempts.length > 0
      ? Math.round(state.quizAttempts.reduce((acc, q) => acc + q.percent, 0) / state.quizAttempts.length)
      : 0;
  const completedToday = state.studyTasks.filter((t) => t.completed).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchPrompt.trim();
    if (!q) {
      onNavigate(intent);
      return;
    }
    onNavigate(intent, q);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero Welcome Surface with AI Search */}
      <section className="relative overflow-hidden rounded-2xl border border-[#2A2A34] bg-[#19191F]">
        <FallbackImage
          src={HERO_IMAGE_PATH}
          alt="Minimalist matte black and pastel geometric study backdrop"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(13,13,15,0.96) 0%, rgba(13,13,15,0.88) 52%, rgba(25,25,31,0.72) 100%)',
          }}
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#C8B6FF]">
              Welcome back, {state.settings.studentName} · {state.streakDays}-day learning streak
            </p>
            <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#F5F3FA] leading-tight">
              Your Learning. Your Pace. Your AI Companion.
            </h1>
            <p className="text-sm sm:text-[15px] text-[#A6A3B0] leading-relaxed">
              Pick a concept to unpack, turn lecture PDFs into practice quizzes, or build fluency one calm session at a time.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2 bg-[#0D0D0F]/90 border border-[#2A2A34] focus-within:border-[#C8B6FF] rounded-2xl p-2 pl-4 transition-colors">
              <Search className="w-4 h-4 text-[#A6A3B0] shrink-0" />
              <input
                type="text"
                value={searchPrompt}
                onChange={(e) => setSearchPrompt(e.target.value)}
                placeholder="What would you like to learn today?"
                className="flex-1 bg-transparent text-sm sm:text-[15px] text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none py-1.5 min-w-0"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'explain', label: 'Explain Concept' },
                  { id: 'quiz', label: 'Generate Quiz' },
                  { id: 'pronunciation', label: 'Pronounce Word' },
                  { id: 'companion', label: 'Ask Companion' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setIntent(mode.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    intent === mode.id
                      ? 'bg-[#282834] text-[#F5F3FA] border border-[#C8B6FF]/50'
                      : 'text-[#A6A3B0] hover:text-[#F5F3FA] border border-transparent'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </form>
        </div>
      </section>

      {/* Daily Learning Goal + Progress Overview Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#A6A3B0]">Daily Learning Goal</p>
            <h2 className="text-xl font-semibold text-[#F5F3FA] tabular-nums">
              {state.todayMinutes} / {state.settings.dailyGoalMinutes} min
            </h2>
            <p className="text-sm text-[#A6A3B0]">
              {remainingMins === 0
                ? 'Daily goal reached — great consistency today.'
                : `${remainingMins} minutes remaining to hit today’s pace.`}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="h-2.5 w-full rounded-full bg-[#0D0D0F] overflow-hidden">
              <div
                className="h-full rounded-full pastel-gradient-mint transition-all duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#A6A3B0] tabular-nums">
              <span>{goalPct}% completed</span>
              <span>
                {completedToday} of {state.studyTasks.length} tasks done
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#21212A] tabular-nums">
            <div>
              <div className="text-lg font-semibold text-[#F5F3FA]">{state.quizAttempts.length}</div>
              <div className="text-xs text-[#A6A3B0]">Quizzes</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-[#B8E6D0]">{avgScore}%</div>
              <div className="text-xs text-[#A6A3B0]">Avg Score</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-[#C8B6FF]">
                {state.vocabulary.filter((v) => v.saved).length}
              </div>
              <div className="text-xs text-[#A6A3B0]">Saved Words</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#A6A3B0]">Study Progress Overview</p>
              <h2 className="text-lg font-semibold text-[#F5F3FA]">This Week’s Focus Hours</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-[#C8B6FF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View full analytics
            </button>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={state.weeklyStudy} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#A6A3B0', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(200, 182, 255, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0D0D0F',
                    borderColor: '#2A2A34',
                    borderRadius: '12px',
                    color: '#F5F3FA',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value} hrs`, 'Study time']}
                />
                <Bar dataKey="hours" radius={[8, 8, 4, 4]} maxBarSize={38}>
                  {state.weeklyStudy.map((entry, idx) => (
                    <Cell
                      key={entry.day}
                      fill={
                        idx === state.weeklyStudy.length - 2
                          ? '#C8B6FF'
                          : idx % 3 === 0
                          ? '#B8E6D0'
                          : idx % 2 === 0
                          ? '#F4B8D0'
                          : '#FFD6B0'
                      }
                      fillOpacity={0.85}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Quick Access Feature Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-[#F5F3FA]">Quick Access Tools</h2>
          <p className="text-xs text-[#A6A3B0]">Choose a workflow to begin</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <button
                key={feat.id}
                type="button"
                onClick={() => onNavigate(feat.id)}
                className="group text-left bg-[#19191F] border border-[#2A2A34] hover:border-[#C8B6FF]/50 hover:bg-[#1E1E26] rounded-2xl p-5 transition-colors flex flex-col gap-3 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <Icon className={`w-5 h-5 ${feat.accent}`} />
                  <ArrowRight className="w-4 h-4 text-[#A6A3B0] group-hover:text-[#F5F3FA] transition-transform group-hover:translate-x-0.5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[15px] font-semibold text-[#F5F3FA]">{feat.title}</h3>
                  <p className="text-xs text-[#A6A3B0] leading-relaxed">{feat.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Activities & Recommended Activities */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#F5F3FA]">Recent Learning Activities</h2>
            <span className="text-xs text-[#A6A3B0] tabular-nums">{state.activities.length} logged</span>
          </div>
          {state.activities.length === 0 ? (
            <p className="text-sm text-[#A6A3B0]">No activities yet — take a quiz or practice a word to begin.</p>
          ) : (
            <div className="divide-y divide-[#21212A]">
              {state.activities.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.section)}
                  className="w-full text-left py-3.5 flex items-start justify-between gap-4 hover:bg-[#202028]/50 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-[#F5F3FA] truncate">{item.title}</p>
                    <p className="text-xs text-[#A6A3B0] truncate">{item.detail}</p>
                  </div>
                  <div className="text-xs text-[#A6A3B0] whitespace-nowrap shrink-0 tabular-nums text-right">
                    <div>{formatRelativeTime(item.createdAt)}</div>
                    <div className="text-[#C8B6FF]">{item.minutes} min</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#F5F3FA]">Recommended Next</h2>
          <div className="divide-y divide-[#21212A]">
            <button
              type="button"
              onClick={() => onNavigate('pronunciation', 'Perseverance')}
              className="w-full text-left py-3.5 flex items-start gap-3 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-[#B8E6D0] shrink-0 mt-1" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-[#F5F3FA]">Pronunciation warm-up</p>
                <p className="text-xs text-[#A6A3B0]">Listen & repeat 2 academic words with Marathi meaning.</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="w-full text-left py-3.5 flex items-start gap-3 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 text-[#FFD6B0] shrink-0 mt-1" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-[#F5F3FA]">Check today’s study schedule</p>
                <p className="text-xs text-[#A6A3B0]">
                  {state.studyTasks.filter((t) => !t.completed).length} upcoming tasks waiting in your planner.
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('companion')}
              className="w-full text-left py-3.5 flex items-start gap-3 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <HeartHandshake className="w-4 h-4 text-[#F4B8D0] shrink-0 mt-1" />
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-[#F5F3FA]">Check in with your AI Companion</p>
                <p className="text-xs text-[#A6A3B0]">Plan a calm, realistic session when you feel overwhelmed.</p>
              </div>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
