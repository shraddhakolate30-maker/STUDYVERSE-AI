import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { PageHeader } from '../components/PageHeader';
import type { StudyverseState } from '../types';

interface ProgressPageProps {
  state: StudyverseState;
}

export function ProgressPage({ state }: ProgressPageProps) {
  const avgScore =
    state.quizAttempts.length > 0
      ? Math.round(state.quizAttempts.reduce((sum, q) => sum + q.percent, 0) / state.quizAttempts.length)
      : 0;
  const savedVocab = state.vocabulary.filter((v) => v.saved).length;
  const masteredVocab = state.vocabulary.filter((v) => v.mastered).length;
  const weakTopics = Array.from(new Set(state.quizAttempts.flatMap((q) => q.weakTopics))).slice(0, 6);

  const metrics = [
    { label: 'Quizzes Completed', value: state.quizAttempts.length, color: 'text-[#C8B6FF]', sub: 'Interactive & PDF' },
    { label: 'Average Quiz Score', value: `${avgScore}%`, color: 'text-[#B8E6D0]', sub: 'Across all attempts' },
    { label: 'Topics Learned', value: state.topicsLearned.length, color: 'text-[#FFD6B0]', sub: 'Explained & reviewed' },
    { label: 'Vocabulary Saved', value: savedVocab, color: 'text-[#F4B8D0]', sub: `${masteredVocab} mastered` },
    { label: 'Study Hours', value: `${state.totalStudyHours.toFixed(1)}h`, color: 'text-[#C8B6FF]', sub: 'Total logged' },
    { label: 'Learning Streak', value: `${state.streakDays}d`, color: 'text-[#B8E6D0]', sub: 'Consecutive days' },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="My Progress"
        subtitle="Track your quiz accuracy, study hours, saved vocabulary, daily streak, and focus topics over time."
        accent="mint"
      />

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {metrics.map((m) => (
          <div key={m.label} className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-5 space-y-1.5">
            <p className="text-xs text-[#A6A3B0]">{m.label}</p>
            <p className={`text-2xl font-semibold tabular-nums ${m.color}`}>{m.value}</p>
            <p className="text-[11px] text-[#A6A3B0]/80">{m.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
          <div>
            <p className="text-xs text-[#A6A3B0]">Weekly Study Time</p>
            <h2 className="text-lg font-semibold text-[#F5F3FA]">Hours Focused per Day</h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={state.weeklyStudy} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#21212A" vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#A6A3B0', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#A6A3B0', fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: 'rgba(200,182,255,0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0D0D0F',
                    borderColor: '#2A2A34',
                    borderRadius: '12px',
                    color: '#F5F3FA',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [`${v} hrs`, 'Study Time']}
                />
                <Bar dataKey="hours" fill="#C8B6FF" radius={[8, 8, 4, 4]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
          <div>
            <p className="text-xs text-[#A6A3B0]">Quiz Accuracy Trend</p>
            <h2 className="text-lg font-semibold text-[#F5F3FA]">Average Score (%)</h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={state.weeklyStudy} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreMintFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B8E6D0" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#B8E6D0" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#21212A" vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#A6A3B0', fontSize: 12 }} />
                <YAxis domain={[40, 100]} axisLine={false} tickLine={false} tick={{ fill: '#A6A3B0', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D0D0F',
                    borderColor: '#2A2A34',
                    borderRadius: '12px',
                    color: '#F5F3FA',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [`${v}%`, 'Avg Score']}
                />
                <Area
                  type="monotone"
                  dataKey="avgScore"
                  stroke="#B8E6D0"
                  strokeWidth={2.5}
                  fill="url(#scoreMintFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Topics Learned & Weak Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#F5F3FA]">Topics Learned</h2>
          <div className="divide-y divide-[#21212A]">
            {state.topicsLearned.map((t, i) => (
              <div key={`${t}-${i}`} className="py-3 flex items-center justify-between gap-4">
                <span className="text-sm text-[#E9E6F2]">{t}</span>
                <span className="text-xs font-mono text-[#B8E6D0] tabular-nums">0{i + 1}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#F5F3FA]">Areas to Revisit</h2>
          {weakTopics.length === 0 ? (
            <p className="text-sm text-[#B8E6D0]">No weak topics flagged across your quizzes right now.</p>
          ) : (
            <div className="divide-y divide-[#21212A]">
              {weakTopics.map((wt) => (
                <div key={wt} className="py-3 text-sm text-[#F4B8D0]">
                  {wt}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
