import { useEffect, useState } from 'react';
import { Volume2, Loader2, Search, Gauge } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { lookupPronunciation } from '../lib/api';
import { isSpeechSupported, speakText } from '../lib/speech';
import type { PronunciationEntry } from '../types';

interface PronunciationPageProps {
  initialWord?: string;
  speechRate: number;
  showMarathi: boolean;
  history: PronunciationEntry[];
  onSaveEntry: (entry: PronunciationEntry) => void;
}

const trickyWords = ['Entrepreneur', 'Phenomenon', 'Conscientious', 'Schedule', 'Hierarchy', 'Mnemonic'];

export function PronunciationPage({
  initialWord = '',
  speechRate,
  showMarathi,
  history,
  onSaveEntry,
}: PronunciationPageProps) {
  const [query, setQuery] = useState(initialWord);
  const [current, setCurrent] = useState<PronunciationEntry | null>(history[0] ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ttsNotice, setTtsNotice] = useState('');

  useEffect(() => {
    if (initialWord) {
      setQuery(initialWord);
      void handleLookup(undefined, initialWord);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialWord]);

  const handleLookup = async (e?: React.FormEvent, overrideWord?: string) => {
    e?.preventDefault();
    const target = (overrideWord ?? query).trim();
    if (!target) {
      setError('Please enter an English word.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const entry = await lookupPronunciation(target);
      setCurrent(entry);
      onSaveEntry(entry);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch pronunciation guide.');
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = (text: string, rate: number) => {
    setTtsNotice('');
    if (!isSpeechSupported()) {
      setTtsNotice('Audio pronunciation is not supported in this browser.');
      return;
    }
    const ok = speakText(text, rate, 'en-US');
    if (!ok) {
      setTtsNotice('Unable to play speech audio right now.');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Pronunciation Assistant"
        subtitle="Master challenging English words with easy syllable spelling, Marathi pronunciation support, simple meanings, and live audio playback."
        accent="mint"
      />

      <form onSubmit={handleLookup} className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#A6A3B0] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter any English word (e.g., Perseverance, Algorithm, Subtle)"
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#B8E6D0] pl-11 pr-4 py-3 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl pastel-gradient-mint text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity shrink-0 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Get Guide'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#A6A3B0]">Practice words:</span>
          {trickyWords.map((word) => (
            <button
              key={word}
              type="button"
              onClick={() => {
                setQuery(word);
                void handleLookup(undefined, word);
              }}
              className="text-xs px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-[#2A2A34] text-[#A6A3B0] hover:text-[#F5F3FA] hover:border-[#B8E6D0]/50 transition-colors cursor-pointer"
            >
              {word}
            </button>
          ))}
        </div>

        {error && (
          <p className="text-sm text-[#F4B8D0] bg-[#F4B8D0]/10 border border-[#F4B8D0]/30 rounded-xl px-4 py-3">
            {error}
          </p>
        )}
        {ttsNotice && <p className="text-xs text-[#FFD6B0]">{ttsNotice}</p>}
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          {current ? (
            <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 sm:p-8 space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#21212A]">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#B8E6D0]">{current.partOfSpeech}</p>
                  <h2 className="text-3xl sm:text-4xl font-semibold text-[#F5F3FA] tracking-tight">
                    {current.word}
                  </h2>
                  <p className="text-sm font-mono text-[#A6A3B0]">{current.phoneticIpa}</p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSpeak(current.word, speechRate)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#B8E6D0] text-[#0D0D0F] text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    Listen
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSpeak(current.word, 0.65)}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] text-[#F5F3FA] text-sm font-medium hover:border-[#B8E6D0]/60 transition-colors cursor-pointer"
                  >
                    <Gauge className="w-4 h-4 text-[#B8E6D0]" />
                    Slow
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#A6A3B0]">Easy Pronunciation Spelling</p>
                  <p className="text-xl font-medium text-[#C8B6FF] font-mono">{current.easySpelling}</p>
                </div>

                {showMarathi && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#A6A3B0]">Marathi Pronunciation</p>
                    <p className="text-xl font-medium text-[#FFD6B0]">{current.marathiPronunciation}</p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#A6A3B0]">Simple English Meaning</p>
                  <p className="text-sm sm:text-[15px] text-[#F5F3FA] leading-relaxed">{current.simpleMeaning}</p>
                </div>

                {showMarathi && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#A6A3B0]">Marathi Meaning</p>
                    <p className="text-sm sm:text-[15px] text-[#F5F3FA] leading-relaxed">{current.marathiMeaning}</p>
                  </div>
                )}
              </div>

              <div className="pt-5 border-t border-[#21212A] space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-[#A6A3B0]">Example Sentence</p>
                    <p className="text-sm sm:text-[15px] text-[#E9E6F2] leading-relaxed">
                      “{current.exampleSentence}”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSpeak(current.exampleSentence, speechRate)}
                    className="p-2.5 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] text-[#B8E6D0] hover:border-[#B8E6D0]/60 transition-colors shrink-0 cursor-pointer"
                    aria-label="Listen to example sentence"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-[#A6A3B0] bg-[#0D0D0F] border border-[#21212A] rounded-xl px-4 py-3 leading-relaxed">
                  <span className="font-semibold text-[#C8B6FF]">Speaking tip: </span>
                  {current.pronunciationTip}
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-8 text-center text-sm text-[#A6A3B0]">
              Enter a word above to see its full pronunciation guide.
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#F5F3FA]">Practiced Words</h2>
          {history.length === 0 ? (
            <p className="text-sm text-[#A6A3B0]">Words you look up will be saved here for quick replay.</p>
          ) : (
            <div className="divide-y divide-[#21212A]">
              {history.slice(0, 8).map((item) => (
                <button
                  key={item.word}
                  type="button"
                  onClick={() => setCurrent(item)}
                  className="w-full text-left py-3 flex items-center justify-between gap-3 hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F5F3FA] truncate">{item.word}</p>
                    <p className="text-xs text-[#A6A3B0] truncate">
                      {item.easySpelling} {showMarathi ? `· ${item.marathiPronunciation}` : ''}
                    </p>
                  </div>
                  <Volume2 className="w-4 h-4 text-[#B8E6D0] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
