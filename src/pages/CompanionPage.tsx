import { useEffect, useRef, useState } from 'react';
import { Send, Loader2, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { MarkdownContent } from '../components/MarkdownContent';
import { FallbackImage } from '../components/FallbackImage';
import { COMPANION_IMAGE_PATH } from '../data/store';
import { sendCompanionMessage } from '../lib/api';
import type { ChatMessage } from '../types';

interface CompanionPageProps {
  initialPrompt?: string;
  studentName: string;
  dailyGoalMinutes: number;
  messages: ChatMessage[];
  onUpdateMessages: (msgs: ChatMessage[]) => void;
}

const moods = ['Calm', 'Motivated', 'Tired', 'Stressed'];

const starters = [
  'I have a big exam soon and feel behind. Help me break it into small steps.',
  'Give me a calm 25-minute study plan to get started right now.',
  'Help me organize my scattered thoughts before revising.',
  'Share a grounded reminder to stay consistent without burning out.',
];

export function CompanionPage({
  initialPrompt = '',
  studentName,
  dailyGoalMinutes,
  messages,
  onUpdateMessages,
}: CompanionPageProps) {
  const [input, setInput] = useState(initialPrompt);
  const [mood, setMood] = useState('Calm');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
    }
  }, [initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  const handleSend = async (e?: React.FormEvent, override?: string) => {
    e?.preventDefault();
    const text = (override ?? input).trim();
    if (!text || loading) return;
    setError('');
    setInput('');

    const userMsg: ChatMessage = {
      id: `cm-${Date.now()}-u`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };
    const updated = [...messages, userMsg];
    onUpdateMessages(updated);
    setLoading(true);

    try {
      const { reply } = await sendCompanionMessage({
        messages: updated.map((m) => ({ role: m.role, text: m.text })),
        mood,
        studentName,
        dailyGoalMinutes,
      });
      const aiMsg: ChatMessage = {
        id: `cm-${Date.now()}-a`,
        role: 'assistant',
        text: reply,
        timestamp: new Date().toISOString(),
      };
      onUpdateMessages([...updated, aiMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reply right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    onUpdateMessages([
      {
        id: `cm-${Date.now()}-welcome`,
        role: 'assistant',
        text: `Fresh page, ${studentName}. Whenever you are ready, share one small thing you would like to focus on or talk through.`,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="AI Companion"
        subtitle="A friendly, supportive, non-judgmental study partner to help you stay encouraged, organize thoughts, and take realistic steps."
        accent="pink"
        action={
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#2A2A34] text-xs font-medium text-[#A6A3B0] hover:text-[#F5F3FA] hover:bg-[#19191F] transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            New Chat
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            <FallbackImage
              src={COMPANION_IMAGE_PATH}
              alt="Studyverse Companion calm layered botanical illustration"
              className="w-16 h-16 rounded-2xl object-cover border border-[#2A2A34] shrink-0"
            />
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-[#F5F3FA]">Studyverse Companion</h2>
              <p className="text-xs text-[#A6A3B0]">Warm encouragement · Manageable goals</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#A6A3B0]">How are you feeling about studying?</p>
            <div className="grid grid-cols-2 gap-2">
              {moods.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    mood === m
                      ? 'bg-[#F4B8D0]/15 border-[#F4B8D0]/70 text-[#F5F3FA]'
                      : 'bg-[#0D0D0F] border-[#2A2A34] text-[#A6A3B0] hover:text-[#F5F3FA]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#21212A]">
            <p className="text-xs font-medium text-[#A6A3B0]">Gentle prompts</p>
            <div className="space-y-2">
              {starters.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void handleSend(undefined, prompt)}
                  className="w-full text-left text-xs text-[#E9E6F2] bg-[#0D0D0F] border border-[#21212A] hover:border-[#C8B6FF]/50 rounded-xl px-3.5 py-2.5 leading-relaxed transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#A6A3B0]/80 leading-relaxed pt-2 border-t border-[#21212A]">
            Note: Studyverse Companion offers friendly study encouragement and planning support. It is not a therapist and does not replace professional care.
          </p>
        </aside>

        <div className="lg:col-span-8 bg-[#19191F] border border-[#2A2A34] rounded-2xl flex flex-col min-h-[520px] max-h-[680px]">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`rounded-2xl px-4 py-3.5 max-w-[88%] sm:max-w-[78%] text-sm ${
                    msg.role === 'user'
                      ? 'bg-[#2B2938] text-[#F5F3FA]'
                      : 'bg-[#0D0D0F] border border-[#21212A] text-[#E9E6F2]'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  ) : (
                    <MarkdownContent content={msg.text} />
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-[#0D0D0F] border border-[#21212A] inline-flex items-center gap-2 text-xs text-[#A6A3B0]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F4B8D0]" />
                  Thinking with you...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="p-4 border-t border-[#21212A] space-y-2">
            {error && <p className="text-xs text-[#F4B8D0] px-1">{error}</p>}
            <form onSubmit={handleSend} className="flex items-center gap-2.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Share what is on your mind or ask for a small next step..."
                className="flex-1 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#F4B8D0] px-4 py-3 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
