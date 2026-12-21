import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, ArrowRight, RotateCcw, Award, AlertCircle } from 'lucide-react';
import type { QuizDifficulty, QuizQuestion } from '../types';

interface InteractiveQuizPlayerProps {
  title: string;
  topic: string;
  difficulty: QuizDifficulty;
  questions: QuizQuestion[];
  studyTips?: string[];
  source: 'quiz' | 'notes';
  onFinish: (result: { score: number; total: number; weakTopics: string[] }) => void;
  onReset: () => void;
}

export function InteractiveQuizPlayer({
  title,
  topic,
  difficulty,
  questions,
  studyTips = [],
  onFinish,
  onReset,
}: InteractiveQuizPlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[currentIndex];
  const selectedOption = selectedAnswers[currentIndex];
  const hasAnswered = selectedOption !== undefined;
  const isCorrect = hasAnswered && selectedOption === currentQuestion?.correctIndex;

  const summary = useMemo(() => {
    let score = 0;
    const weakSet = new Set<string>();
    questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctIndex) {
        score += 1;
      } else {
        weakSet.add(q.subtopic || topic);
      }
    });
    const total = questions.length;
    const percent = total > 0 ? Math.round((score / total) * 100) : 0;
    return { score, total, percent, weakTopics: Array.from(weakSet) };
  }, [questions, selectedAnswers, topic]);

  const handleSelectOption = (optionIndex: number) => {
    if (hasAnswered) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentIndex]: optionIndex }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setFinished(true);
      onFinish({
        score: summary.score,
        total: summary.total,
        weakTopics: summary.weakTopics,
      });
    }
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setCurrentIndex(0);
    setFinished(false);
  };

  if (finished) {
    const scoreTone =
      summary.percent >= 80
        ? { label: 'Strong mastery', color: 'text-[#B8E6D0]' }
        : summary.percent >= 55
        ? { label: 'Good progress', color: 'text-[#FFD6B0]' }
        : { label: 'Keep practicing', color: 'text-[#F4B8D0]' };

    return (
      <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 sm:p-8 space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#2A2A34]">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#A6A3B0]">
              Quiz Complete · {difficulty} · {topic}
            </p>
            <h2 className="text-2xl font-semibold text-[#F5F3FA]">{title}</h2>
            <p className={`text-sm font-medium ${scoreTone.color}`}>{scoreTone.label}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#0D0D0F] border border-[#2A2A34] flex items-center justify-center">
              <Award className="w-7 h-7 text-[#C8B6FF]" />
            </div>
            <div className="tabular-nums">
              <div className="text-3xl font-semibold text-[#F5F3FA]">{summary.percent}%</div>
              <div className="text-xs text-[#A6A3B0]">
                {summary.score} of {summary.total} correct
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F5F3FA]">Weak Topics to Review</h3>
            {summary.weakTopics.length === 0 ? (
              <p className="text-sm text-[#B8E6D0] leading-relaxed">
                No weak subtopics detected in this quiz. You answered every question accurately — try a higher difficulty next.
              </p>
            ) : (
              <ul className="space-y-2">
                {summary.weakTopics.map((wt) => (
                  <li key={wt} className="flex items-start gap-2.5 text-sm text-[#F5F3FA]">
                    <AlertCircle className="w-4 h-4 text-[#F4B8D0] shrink-0 mt-0.5" />
                    <span>{wt}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F5F3FA]">Improvement Suggestions</h3>
            <ul className="space-y-2 text-sm text-[#A6A3B0] leading-relaxed">
              {(studyTips.length > 0
                ? studyTips
                : [
                    'Re-read the explanations for missed questions and rewrite them in your own words.',
                    'Ask Explain Concepts to break down the trickiest subtopic with a real-life analogy.',
                    'Schedule a short 15-minute recall session in your Smart Study Planner tomorrow.',
                  ]
              ).map((tip, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#C8B6FF] mt-0.5 tabular-nums">0{i + 1}.</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-[#2A2A34]">
          <h3 className="text-sm font-semibold text-[#F5F3FA]">Answer Review</h3>
          <div className="divide-y divide-[#21212A]">
            {questions.map((q, idx) => {
              const userAns = selectedAnswers[idx];
              const right = userAns === q.correctIndex;
              return (
                <div key={q.id} className="py-4 space-y-1.5">
                  <div className="flex items-start gap-2.5">
                    {right ? (
                      <CheckCircle2 className="w-4 h-4 text-[#B8E6D0] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#F4B8D0] shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-medium text-[#F5F3FA]">
                        {idx + 1}. {q.question}
                      </p>
                      <p className="text-xs text-[#A6A3B0]">
                        {right ? 'Correct' : `Your answer: ${q.options[userAns] ?? 'None'}`}
                        {!right && ` · Correct answer: ${q.options[q.correctIndex]}`}
                      </p>
                      <p className="text-xs text-[#C8B6FF]/90 leading-relaxed">{q.explanation}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleRetake}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25252F] text-[#F5F3FA] text-sm font-medium hover:bg-[#2F2F3C] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Retake Quiz
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
          >
            Generate Another Quiz
          </button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const progressPct = ((currentIndex + (hasAnswered ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 sm:p-8 space-y-6 animate-fade-in">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4 text-xs text-[#A6A3B0]">
          <span className="truncate">
            {title} · {difficulty}
          </span>
          <span className="font-mono tabular-nums shrink-0 text-[#F5F3FA]">
            Question {currentIndex + 1} / {questions.length}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#0D0D0F] overflow-hidden">
          <div
            className="h-full rounded-full pastel-gradient-primary transition-all duration-300"
            style={{ width: `${Math.max(progressPct, 4)}%` }}
          />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-[#C8B6FF]">{currentQuestion.subtopic}</p>
        <h2 className="text-lg sm:text-xl font-semibold text-[#F5F3FA] leading-snug">
          {currentQuestion.question}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {currentQuestion.options.map((opt, idx) => {
          const isThisSelected = selectedOption === idx;
          const isThisCorrect = idx === currentQuestion.correctIndex;
          const letter = String.fromCharCode(65 + idx);

          let rowStyle =
            'bg-[#0D0D0F] border-[#2A2A34] text-[#F5F3FA] hover:border-[#C8B6FF]/60 hover:bg-[#14141A]';
          if (hasAnswered) {
            if (isThisCorrect) {
              rowStyle = 'bg-[#B8E6D0]/10 border-[#B8E6D0]/70 text-[#F5F3FA]';
            } else if (isThisSelected && !isThisCorrect) {
              rowStyle = 'bg-[#F4B8D0]/10 border-[#F4B8D0]/70 text-[#F5F3FA]';
            } else {
              rowStyle = 'bg-[#0D0D0F]/60 border-[#21212A] text-[#A6A3B0]';
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={hasAnswered}
              onClick={() => handleSelectOption(idx)}
              className={`w-full text-left flex items-center gap-3.5 px-4 py-3.5 rounded-xl border transition-colors ${
                hasAnswered ? 'cursor-default' : 'cursor-pointer'
              } ${rowStyle}`}
            >
              <span
                className={`w-7 h-7 rounded-lg font-mono text-xs font-medium flex items-center justify-center shrink-0 border ${
                  hasAnswered && isThisCorrect
                    ? 'bg-[#B8E6D0] text-[#0D0D0F] border-[#B8E6D0]'
                    : hasAnswered && isThisSelected && !isThisCorrect
                    ? 'bg-[#F4B8D0] text-[#0D0D0F] border-[#F4B8D0]'
                    : 'bg-[#19191F] text-[#A6A3B0] border-[#2A2A34]'
                }`}
              >
                {letter}
              </span>
              <span className="text-sm sm:text-[15px] flex-1 leading-snug">{opt}</span>
              {hasAnswered && isThisCorrect && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B8E6D0] shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                  Correct
                </span>
              )}
              {hasAnswered && isThisSelected && !isThisCorrect && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F4B8D0] shrink-0">
                  <XCircle className="w-4 h-4" />
                  Incorrect
                </span>
              )}
            </button>
          );
        })}
      </div>

      {hasAnswered && (
        <div className="pt-4 border-t border-[#2A2A34] space-y-4 animate-fade-in">
          <div className="space-y-1">
            <p className={`text-sm font-semibold ${isCorrect ? 'text-[#B8E6D0]' : 'text-[#F4B8D0]'}`}>
              {isCorrect ? 'Nice work — that is correct.' : `Correct answer: ${currentQuestion.options[currentQuestion.correctIndex]}`}
            </p>
            <p className="text-sm text-[#A6A3B0] leading-relaxed">{currentQuestion.explanation}</p>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
            >
              {currentIndex < questions.length - 1 ? 'Next Question' : 'View Final Score'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
