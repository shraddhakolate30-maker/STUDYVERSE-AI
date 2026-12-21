import { useState } from 'react';
import { Loader2, ArrowRight, Copy, Check } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { improveAnswer } from '../lib/api';
import type { AnswerImprovementResult } from '../types';

const sampleAnswer = {
  question: 'Why is photosynthesis important for life on Earth?',
  answer:
    'Photosynthesis is very important because plants makes food using sunlight and water. Also it give oxygen which human and animals need to breath. Without plants doing this process we cannot survive and food chain will stop.',
};

interface AnswerImproverPageProps {
  onImproved: () => void;
}

export function AnswerImproverPage({ onImproved }: AnswerImproverPageProps) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [focus, setFocus] = useState('Exam-friendly clarity');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AnswerImprovementResult | null>(null);
  const [activeVersion, setActiveVersion] = useState<'exam' | 'improved' | 'grammar'>('exam');
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) {
      setError('Please enter your written answer first.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await improveAnswer({ answer, question, focus });
      setResult(data);
      setActiveVersion('exam');
      onImproved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to improve answer right now.');
    } finally {
      setLoading(false);
    }
  };

  const currentText =
    activeVersion === 'exam'
      ? result?.examFriendlyVersion
      : activeVersion === 'improved'
      ? result?.improvedAnswer
      : result?.correctedGrammar;

  const handleCopy = async () => {
    if (!currentText) return;
    try {
      await navigator.clipboard.writeText(currentText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Answer Improver"
        subtitle="Correct grammar, sharpen clarity, preserve your original meaning, and generate an exam-ready version with clear explanations."
        accent="pink"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#F5F3FA]">Your Draft Answer</h2>
            <button
              type="button"
              onClick={() => {
                setQuestion(sampleAnswer.question);
                setAnswer(sampleAnswer.answer);
                setError('');
              }}
              className="text-xs text-[#F4B8D0] hover:underline cursor-pointer"
            >
              Load sample draft
            </button>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="imp-q" className="text-xs font-medium text-[#A6A3B0]">
              Question / Prompt (optional)
            </label>
            <input
              id="imp-q"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Explain the causes of the Industrial Revolution."
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#F4B8D0] px-4 py-2.5 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="imp-a" className="text-xs font-medium text-[#A6A3B0]">
              Written Answer
            </label>
            <textarea
              id="imp-a"
              rows={8}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Paste or type your paragraph answer here..."
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#F4B8D0] p-4 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none leading-relaxed resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="imp-focus" className="text-xs font-medium text-[#A6A3B0]">
              Improvement Style
            </label>
            <select
              id="imp-focus"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-2.5 text-sm text-[#F5F3FA] focus:outline-none focus:border-[#F4B8D0]"
            >
              <option value="Exam-friendly clarity">Exam-friendly clarity</option>
              <option value="Concise & well-structured">Concise & well-structured</option>
              <option value="Formal academic tone">Formal academic tone</option>
              <option value="Simple, easy English">Simple, easy English</option>
            </select>
          </div>

          {error && (
            <p className="text-sm text-[#F4B8D0] bg-[#F4B8D0]/10 border border-[#F4B8D0]/30 rounded-xl px-4 py-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Reviewing Your Answer...
              </>
            ) : (
              <>
                Improve My Answer
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="lg:col-span-6 space-y-5">
          {!result ? (
            <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-8 text-center space-y-2">
              <h2 className="text-lg font-semibold text-[#F5F3FA]">Clear feedback without losing your voice</h2>
              <p className="text-sm text-[#A6A3B0] leading-relaxed">
                Submit a draft on the left to compare grammar fixes, smoother phrasing, and an exam-ready rewrite alongside highlighted improvements.
              </p>
            </div>
          ) : (
            <div className="space-y-5 animate-fade-in">
              <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-[#2A2A34]">
                    {(
                      [
                        { id: 'exam', label: 'Exam-Friendly' },
                        { id: 'improved', label: 'Improved' },
                        { id: 'grammar', label: 'Grammar Fix' },
                      ] as const
                    ).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setActiveVersion(v.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          activeVersion === v.id
                            ? 'bg-[#B8E6D0] text-[#0D0D0F] font-semibold'
                            : 'text-[#A6A3B0] hover:text-[#F5F3FA]'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-[#2A2A34] text-xs text-[#F5F3FA] hover:border-[#C8B6FF]/50 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#B8E6D0]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <p className="text-sm sm:text-[15px] text-[#F5F3FA] leading-relaxed whitespace-pre-line">
                  {currentText}
                </p>

                <p className="text-xs text-[#A6A3B0] pt-3 border-t border-[#21212A] leading-relaxed">
                  {result.overallFeedback}
                </p>
              </div>

              <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-semibold text-[#F5F3FA]">Important Improvements</h3>
                <div className="divide-y divide-[#21212A]">
                  {result.keyImprovements.map((imp, idx) => (
                    <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5 text-sm">
                      <p className="text-xs font-medium text-[#C8B6FF]">{imp.aspect}</p>
                      <p className="text-xs text-[#F4B8D0] line-through opacity-90">{imp.before}</p>
                      <p className="text-sm text-[#B8E6D0]">{imp.after}</p>
                      <p className="text-xs text-[#A6A3B0]">{imp.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
