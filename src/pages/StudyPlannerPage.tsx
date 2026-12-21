import { useState } from 'react';
import { Plus, Trash2, CheckCircle2, Circle, Loader2, Bell, Lightbulb } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { getStudyTips } from '../lib/api';
import type { StudyGoal, StudyTask, StudyTipsResponse } from '../types';

interface StudyPlannerPageProps {
  tasks: StudyTask[];
  goals: StudyGoal[];
  dailyGoalMinutes: number;
  todayMinutes: number;
  onAddTask: (task: Omit<StudyTask, 'id' | 'completed'>) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onAddGoal: (title: string, target: string) => void;
  onBumpGoal: (id: string, delta: number) => void;
  onDeleteGoal: (id: string) => void;
}

export function StudyPlannerPage({
  tasks,
  goals,
  dailyGoalMinutes,
  todayMinutes,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddGoal,
  onBumpGoal,
  onDeleteGoal,
}: StudyPlannerPageProps) {
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('17:30');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [reminder, setReminder] = useState(true);

  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');

  const [tipsLoading, setTipsLoading] = useState(false);
  const [tipsError, setTipsError] = useState('');
  const [tips, setTips] = useState<StudyTipsResponse | null>(null);

  const completedCount = tasks.filter((t) => t.completed).length;
  const taskProgressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;
  const dailyPct = Math.min(100, Math.round((todayMinutes / Math.max(dailyGoalMinutes, 15)) * 100));

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !topic.trim()) return;
    onAddTask({
      subject: subject.trim(),
      topic: topic.trim(),
      dueDate,
      timeSlot,
      durationMinutes,
      priority,
      reminder,
    });
    setSubject('');
    setTopic('');
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    onAddGoal(goalTitle.trim(), goalTarget.trim() || 'In progress');
    setGoalTitle('');
    setGoalTarget('');
  };

  const handleFetchTips = async () => {
    setTipsError('');
    setTipsLoading(true);
    try {
      const subjects = Array.from(new Set(tasks.map((t) => t.subject)));
      const goalNames = goals.map((g) => g.title);
      const result = await getStudyTips({
        subjects,
        goals: goalNames,
        dailyHours: Math.max(1, Math.round((dailyGoalMinutes / 60) * 10) / 10),
      });
      setTips(result);
    } catch (err) {
      setTipsError(err instanceof Error ? err.message : 'Unable to fetch study suggestions.');
    } finally {
      setTipsLoading(false);
    }
  };

  const priorityColor = (p: StudyTask['priority']) =>
    p === 'High' ? 'text-[#F4B8D0]' : p === 'Medium' ? 'text-[#FFD6B0]' : 'text-[#B8E6D0]';

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Smart Study Planner"
        subtitle="Organize subjects, deadlines, daily schedules, and reminders while getting calm, effective study techniques."
        accent="peach"
        action={
          <button
            type="button"
            disabled={tipsLoading}
            onClick={() => void handleFetchTips()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl pastel-gradient-peach text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity whitespace-nowrap cursor-pointer"
          >
            {tipsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lightbulb className="w-4 h-4" />}
            Suggest Study Plan
          </button>
        }
      />

      {/* Daily & Weekly Progress Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between text-xs text-[#A6A3B0]">
            <span>Daily Study Goal</span>
            <span className="font-mono tabular-nums text-[#B8E6D0]">
              {todayMinutes} / {dailyGoalMinutes} min
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#0D0D0F] overflow-hidden">
            <div className="h-full rounded-full pastel-gradient-mint" style={{ width: `${dailyPct}%` }} />
          </div>
          <p className="text-xs text-[#A6A3B0]">{dailyPct}% of today’s target logged</p>
        </div>

        <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between text-xs text-[#A6A3B0]">
            <span>Weekly Planner Tasks</span>
            <span className="font-mono tabular-nums text-[#C8B6FF]">
              {completedCount} / {tasks.length} done
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#0D0D0F] overflow-hidden">
            <div className="h-full rounded-full pastel-gradient-primary" style={{ width: `${taskProgressPct}%` }} />
          </div>
          <p className="text-xs text-[#A6A3B0]">{taskProgressPct}% of scheduled tasks completed</p>
        </div>
      </div>

      {/* Add Task + Task List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleTaskSubmit}
          className="lg:col-span-5 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#F5F3FA]">Add Study Task</h2>
          <div className="space-y-3">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (e.g., Physics, English)"
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#FFD6B0] px-4 py-2.5 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none"
            />
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topic or task (e.g., Revise Chapter 3 numericals)"
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#FFD6B0] px-4 py-2.5 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#A6A3B0]">Due date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-2 text-xs text-[#F5F3FA] focus:outline-none focus:border-[#FFD6B0]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#A6A3B0]">Time slot</label>
                <input
                  type="time"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-2 text-xs text-[#F5F3FA] focus:outline-none focus:border-[#FFD6B0]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#A6A3B0]">Duration (min)</label>
                <input
                  type="number"
                  min={10}
                  max={240}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) || 30)}
                  className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-2 text-xs text-[#F5F3FA] font-mono tabular-nums focus:outline-none focus:border-[#FFD6B0]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#A6A3B0]">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'Low' | 'Medium' | 'High')}
                  className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-2 text-xs text-[#F5F3FA] focus:outline-none focus:border-[#FFD6B0]"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#A6A3B0] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={reminder}
                onChange={(e) => setReminder(e.target.checked)}
                className="rounded accent-[#C8B6FF]"
              />
              Set reminder flag on this schedule item
            </label>
          </div>
          <button
            type="submit"
            disabled={!subject.trim() || !topic.trim()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C8B6FF] text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add to Schedule
          </button>
        </form>

        <div className="lg:col-span-7 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#F5F3FA]">Daily Schedule & Deadlines</h2>
          {tasks.length === 0 ? (
            <p className="text-sm text-[#A6A3B0]">No study tasks scheduled yet. Add your first topic on the left.</p>
          ) : (
            <div className="divide-y divide-[#21212A]">
              {tasks.map((task) => (
                <div key={task.id} className="py-3.5 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="mt-0.5 text-[#A6A3B0] hover:text-[#B8E6D0] transition-colors shrink-0 cursor-pointer"
                    aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#B8E6D0]" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p
                      className={`text-sm font-medium ${
                        task.completed ? 'line-through text-[#A6A3B0]' : 'text-[#F5F3FA]'
                      }`}
                    >
                      {task.topic}
                    </p>
                    <p className="text-xs text-[#A6A3B0] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                      <span className="text-[#C8B6FF]">{task.subject}</span>
                      <span>·</span>
                      <span>{task.dueDate}</span>
                      <span>·</span>
                      <span>{task.timeSlot}</span>
                      <span>·</span>
                      <span>{task.durationMinutes} min</span>
                      <span>·</span>
                      <span className={priorityColor(task.priority)}>{task.priority}</span>
                      {task.reminder && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-[#FFD6B0]">
                            <Bell className="w-3 h-3" /> Reminder
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    className="p-1.5 text-[#A6A3B0] hover:text-[#F4B8D0] transition-colors shrink-0 cursor-pointer"
                    aria-label="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Study Goals */}
      <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-semibold text-[#F5F3FA]">Study Goals</h2>
          <form onSubmit={handleGoalSubmit} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="New goal..."
              className="rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-1.5 text-xs text-[#F5F3FA] focus:outline-none focus:border-[#C8B6FF]"
            />
            <input
              type="text"
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              placeholder="Target (e.g., 5 chapters)"
              className="rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-1.5 text-xs text-[#F5F3FA] focus:outline-none focus:border-[#C8B6FF] w-36"
            />
            <button
              type="submit"
              disabled={!goalTitle.trim()}
              className="px-3.5 py-1.5 rounded-xl bg-[#25252F] text-xs font-medium text-[#F5F3FA] hover:bg-[#30303E] disabled:opacity-50 cursor-pointer"
            >
              Add Goal
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {goals.map((g) => (
            <div key={g.id} className="rounded-xl bg-[#0D0D0F] border border-[#21212A] p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-[#F5F3FA]">{g.title}</p>
                  <p className="text-xs text-[#A6A3B0]">{g.target}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteGoal(g.id)}
                  className="text-[#A6A3B0] hover:text-[#F4B8D0] cursor-pointer"
                  aria-label="Remove goal"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="h-1.5 rounded-full bg-[#19191F] overflow-hidden">
                <div className="h-full rounded-full pastel-gradient-primary" style={{ width: `${g.progress}%` }} />
              </div>
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="text-[#C8B6FF]">{g.progress}%</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onBumpGoal(g.id, -10)}
                    className="px-2 py-0.5 rounded bg-[#19191F] text-[#A6A3B0] hover:text-[#F5F3FA] cursor-pointer"
                  >
                    −10%
                  </button>
                  <button
                    type="button"
                    onClick={() => onBumpGoal(g.id, 10)}
                    className="px-2 py-0.5 rounded bg-[#19191F] text-[#B8E6D0] hover:opacity-90 cursor-pointer"
                  >
                    +10%
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {tipsError && (
        <p className="text-sm text-[#F4B8D0] bg-[#F4B8D0]/10 border border-[#F4B8D0]/30 rounded-xl px-4 py-3">
          {tipsError}
        </p>
      )}

      {tips && (
        <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-6 animate-fade-in">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#F5F3FA]">Recommended Study Techniques</h2>
            <p className="text-sm text-[#B8E6D0]">{tips.encouragement}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tips.techniques.map((tech, i) => (
              <div key={i} className="rounded-xl bg-[#0D0D0F] border border-[#21212A] p-4 space-y-1.5">
                <p className="text-sm font-semibold text-[#FFD6B0]">{tech.name}</p>
                <p className="text-xs text-[#E9E6F2] leading-relaxed">{tech.howToApply}</p>
                <p className="text-xs text-[#A6A3B0]">Best for: {tech.bestFor}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 pt-3 border-t border-[#21212A]">
            <h3 className="text-sm font-semibold text-[#F5F3FA]">Suggested Daily Flow</h3>
            <div className="divide-y divide-[#21212A]">
              {tips.suggestedBlocks.map((b, i) => (
                <div key={i} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-[#C8B6FF] tabular-nums shrink-0">{b.timeSlot}</span>
                    <span className="text-[#E9E6F2] truncate">{b.activity}</span>
                  </div>
                  <span className="text-xs font-mono text-[#A6A3B0] tabular-nums shrink-0">
                    {b.durationMinutes} min
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
