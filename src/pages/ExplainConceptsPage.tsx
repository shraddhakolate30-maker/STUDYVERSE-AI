import { useEffect, useState } from 'react';
import { Loader2, Send, Lightbulb, BookMarked } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { MarkdownContent } from '../components/MarkdownContent';
import { askConceptFollowUp, explainConcept } from '../lib/api';
import type { ConceptExplanation } from '../types';

interface ExplainConceptsPageProps {
  initialTopic?: string;
  defaultLevel: string;
  onLearnedTopic: (topic: string) => void;
}

const sampleConcepts = [
  'How DNS works on the internet',
  'Quantum superposition in simple words',
  'Opportunity cost in economics',
  'How the human immune system remembers viruses',
];

export function ExplainConceptsPage({
  initialTopic = '',
  defaultLevel,
  onLearnedTopic,
}: ExplainConceptsPageProps) {
  const [topic, setTopic] = useState(initialTopic);
  const [level, setLevel] = useState(defaultLevel || 'College / High School');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [explanation, setExplanation] = useState<ConceptExplanation | null>(null);
  const [followUpInput, setFollowUpInput] = useState('');
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [thread, setThread] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic]);

  const handleExplain = async (e?: React.FormEvent, overrideTopic?: string) => {
    e?.preventDefault();
    const target = (overrideTopic ?? topic).trim();
    if (!target) {
      setError('Please enter a concept to explain.');
      return;
    }
    setError('');
    setLoading(true);
    setExplanation(null);
    setThread([]);
    try {
      const data = await explainConcept({ topic: target, level });
      setExplanation(data);
      onLearnedTopic(data.title || target);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to explain this concept right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = followUpInput.trim();
    if (!q || !explanation) return;
    setFollowUpInput('');
    const nextHistory = [...thread, { role: 'user' as const, text: q }];
    setThread(nextHistory);
    setFollowUpLoading(true);
    try {
      const { reply } = await askConceptFollowUp({
        topic: explanation.title,
        level,
        followUp: q,
        history: nextHistory,
      });
      setThread((prev) => [...prev, { role: 'assistant', text: reply }]);
    } catch (err) {
      setThread((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Could not answer that follow-up right now.',
        },
      ]);
    } finally {
      setFollowUpLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Explain Concepts"
        subtitle="Break difficult topics into simple sections with real-life analogies, key takeaways, quick revision notes, and follow-up Q&A."
        accent="peach"
      />

      <form
        onSubmit={handleExplain}
        className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter a difficult topic (e.g., Recursion, Kirchhoff's Laws, Inflation)"
            className="md:col-span-7 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#FFD6B0] px-4 py-3 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none"
          />
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="md:col-span-3 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#FFD6B0] px-3 py-3 text-sm text-[#F5F3FA] focus:outline-none"
          >
            <option value="Beginner (Simple)">Beginner (Simple)</option>
            <option value="College / High School">College / High School</option>
            <option value="Exam Revision">Exam Revision</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className="md:col-span-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl pastel-gradient-peach text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity whitespace-nowrap cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Explain'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#A6A3B0]">Examples:</span>
          {sampleConcepts.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setTopic(c);
                void handleExplain(undefined, c);
              }}
              className="text-xs px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-[#2A2A34] text-[#A6A3B0] hover:text-[#F5F3FA] hover:border-[#FFD6B0]/50 transition-colors cursor-pointer"
            >
              {c}
            </button>
          ))}
        </div>

        {error && (
          <p className="text-sm text-[#F4B8D0] bg-[#F4B8D0]/10 border border-[#F4B8D0]/30 rounded-xl px-4 py-3">
            {error}
          </p>
        )}
      </form>

      {explanation && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-2 pb-5 border-b border-[#21212A]">
              <p className="text-xs font-medium text-[#FFD6B0]">{level}</p>
              <h2 className="text-2xl font-semibold text-[#F5F3FA]">{explanation.title}</h2>
              <p className="text-sm sm:text-[15px] text-[#E9E6F2] leading-relaxed">{explanation.simpleOverview}</p>
            </div>

            <div className="space-y-6">
              {explanation.sections.map((sec, idx) => (
                <div key={idx} className="space-y-2">
                  <h3 className="text-base font-semibold text-[#F5F3FA]">
                    <span className="font-mono text-xs text-[#C8B6FF] mr-2 tabular-nums">0{idx + 1}.</span>
                    {sec.heading}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-[#A6A3B0] leading-relaxed">{sec.explanation}</p>
                  <p className="text-sm text-[#FFD6B0]/95 bg-[#0D0D0F] border border-[#21212A] rounded-xl px-4 py-3 leading-relaxed">
                    <span className="font-semibold text-[#FFD6B0]">Real-life example: </span>
                    {sec.realLifeExample}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[#21212A]">
              <div className="space-y-2.5">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#B8E6D0]">
                  <Lightbulb className="w-4 h-4" />
                  Key Points
                </h3>
                <ul className="space-y-2 text-sm text-[#E9E6F2] leading-relaxed list-disc pl-5">
                  {explanation.keyPoints.map((kp, i) => (
                    <li key={i}>{kp}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2.5">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#C8B6FF]">
                  <BookMarked className="w-4 h-4" />
                  Quick Revision Notes
                </h3>
                <ul className="space-y-2 text-sm text-[#A6A3B0] leading-relaxed list-disc pl-5">
                  {explanation.revisionNotes.map((rn, i) => (
                    <li key={i}>{rn}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Follow-up questions */}
          <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#F5F3FA]">Ask a Follow-Up Question</h3>
            {thread.length > 0 && (
              <div className="space-y-4 pb-2">
                {thread.map((msg, i) => (
                  <div
                    key={i}
                    className={`rounded-xl px-4 py-3 text-sm ${
                      msg.role === 'user'
                        ? 'bg-[#262632] text-[#F5F3FA] ml-auto max-w-2xl'
                        : 'bg-[#0D0D0F] border border-[#21212A] text-[#E9E6F2] max-w-3xl'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p>{msg.text}</p>
                    ) : (
                      <MarkdownContent content={msg.text} />
                    )}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleFollowUp} className="flex items-center gap-2.5">
              <input
                type="text"
                value={followUpInput}
                onChange={(e) => setFollowUpInput(e.target.value)}
                placeholder="Ask for another analogy, diagram breakdown, or exam question..."
                className="flex-1 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#C8B6FF] px-4 py-2.5 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none"
              />
              <button
                type="submit"
                disabled={followUpLoading || !followUpInput.trim()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C8B6FF] text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity shrink-0 cursor-pointer"
              >
                {followUpLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Ask
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
