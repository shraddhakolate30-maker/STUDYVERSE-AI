import { useMemo, useState } from 'react';
import {
  Search,
  Volume2,
  Heart,
  Loader2,
  RefreshCw,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { fetchVocabulary } from '../lib/api';
import { speakText } from '../lib/speech';
import type { VocabWord } from '../types';

interface VocabularyPageProps {
  words: VocabWord[];
  speechRate: number;
  showMarathi: boolean;
  onAddWords: (words: VocabWord[]) => void;
  onToggleSave: (id: string) => void;
  onToggleMastered: (id: string) => void;
}

const themes = [
  'Academic & Exam Writing',
  'Confident Speaking',
  'Science & Reasoning',
  'Everyday Fluency',
];

export function VocabularyPage({
  words,
  speechRate,
  showMarathi,
  onAddWords,
  onToggleSave,
  onToggleMastered,
}: VocabularyPageProps) {
  const [tab, setTab] = useState<'all' | 'saved' | 'practice'>('all');
  const [search, setSearch] = useState('');
  const [lookupWord, setLookupWord] = useState('');
  const [selectedTheme, setSelectedTheme] = useState(themes[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return words.filter((w) => {
      if (tab === 'saved' && !w.saved) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q) ||
        w.marathiMeaning.toLowerCase().includes(q)
      );
    });
  }, [words, search, tab]);

  const practicePool = useMemo(() => {
    const saved = words.filter((w) => w.saved);
    return saved.length > 0 ? saved : words;
  }, [words]);

  const currentCard = practicePool[practiceIdx % Math.max(practicePool.length, 1)];

  const handleGenerateDaily = async () => {
    setError('');
    setLoading(true);
    try {
      const generated = await fetchVocabulary({ mode: 'daily', theme: selectedTheme });
      if (generated.length > 0) {
        onAddWords(generated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate daily words right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleLookupCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = lookupWord.trim();
    if (!target) return;
    setError('');
    setLoading(true);
    try {
      const results = await fetchVocabulary({ mode: 'lookup', word: target });
      if (results.length > 0) {
        onAddWords(results.map((w) => ({ ...w, saved: true })));
        setLookupWord('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add that word.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Vocabulary Builder"
        subtitle="Discover daily English words with clear pronunciation, Marathi support, saved favourites, search, and flashcard practice."
        accent="lavender"
        action={
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGenerateDaily()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity whitespace-nowrap cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            New Daily Words
          </button>
        }
      />

      {/* Toolbar: Tabs, Search, Add Custom Word */}
      <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] w-fit">
            {(
              [
                { id: 'all', label: `All Words (${words.length})` },
                { id: 'saved', label: `Saved (${words.filter((w) => w.saved).length})` },
                { id: 'practice', label: 'Daily Practice' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setRevealed(false);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#C8B6FF] text-[#0D0D0F] font-semibold'
                    : 'text-[#A6A3B0] hover:text-[#F5F3FA]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              value={selectedTheme}
              onChange={(e) => setSelectedTheme(e.target.value)}
              className="rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-2 text-xs text-[#F5F3FA] focus:outline-none focus:border-[#C8B6FF]"
            >
              {themes.map((th) => (
                <option key={th} value={th}>
                  {th}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="w-4 h-4 text-[#A6A3B0] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search words..."
                className="w-full sm:w-52 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#C8B6FF] pl-9 pr-3 py-2 text-xs text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <form onSubmit={handleLookupCustom} className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-[#21212A]">
          <input
            type="text"
            value={lookupWord}
            onChange={(e) => setLookupWord(e.target.value)}
            placeholder="Add & define a specific word (e.g., Meticulous, Catalyst)..."
            className="flex-1 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#C8B6FF] px-4 py-2.5 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !lookupWord.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#25252F] text-[#F5F3FA] text-sm font-medium hover:bg-[#30303E] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Word
          </button>
        </form>

        {error && (
          <p className="text-sm text-[#F4B8D0] bg-[#F4B8D0]/10 border border-[#F4B8D0]/30 rounded-xl px-4 py-3">
            {error}
          </p>
        )}
      </div>

      {tab === 'practice' ? (
        currentCard ? (
          <div className="max-w-2xl mx-auto bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 sm:p-8 space-y-6 animate-fade-in">
            <div className="flex items-center justify-between text-xs text-[#A6A3B0]">
              <span>
                Flashcard Practice · {practicePool.length} cards
              </span>
              <span className="font-mono tabular-nums text-[#F5F3FA]">
                {(practiceIdx % practicePool.length) + 1} / {practicePool.length}
              </span>
            </div>

            <div className="py-6 text-center space-y-3">
              <p className="text-xs font-medium text-[#C8B6FF]">{currentCard.partOfSpeech}</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-[#F5F3FA]">{currentCard.word}</h2>
              <p className="text-sm font-mono text-[#A6A3B0]">
                {currentCard.easySpelling}
                {showMarathi ? ` · ${currentCard.marathiPronunciation}` : ''}
              </p>
              <button
                type="button"
                onClick={() => speakText(currentCard.word, speechRate)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] text-xs font-medium text-[#B8E6D0] hover:border-[#B8E6D0]/60 transition-colors cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                Listen
              </button>
            </div>

            {revealed ? (
              <div className="pt-5 border-t border-[#21212A] space-y-3 text-center animate-fade-in">
                <p className="text-[15px] text-[#F5F3FA] leading-relaxed">{currentCard.meaning}</p>
                {showMarathi && <p className="text-sm text-[#FFD6B0]">{currentCard.marathiMeaning}</p>}
                <p className="text-sm text-[#A6A3B0] italic">“{currentCard.exampleSentence}”</p>
                <div className="flex flex-wrap justify-center gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => onToggleMastered(currentCard.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      currentCard.mastered
                        ? 'bg-[#B8E6D0] text-[#0D0D0F] border-[#B8E6D0]'
                        : 'bg-[#0D0D0F] text-[#F5F3FA] border-[#2A2A34] hover:border-[#B8E6D0]/50'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {currentCard.mastered ? 'Mastered' : 'Mark Mastered'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeIdx((p) => p + 1);
                      setRevealed(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    Next Word
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="px-6 py-2.5 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                >
                  Reveal Meaning
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPracticeIdx((p) => p + 1);
                    setRevealed(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0D0D0F] border border-[#2A2A34] text-[#A6A3B0] text-sm hover:text-[#F5F3FA] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Skip
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-8 text-center text-sm text-[#A6A3B0]">
            Add or generate words first to start practicing.
          </div>
        )
      ) : filtered.length === 0 ? (
        <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-8 text-center text-sm text-[#A6A3B0]">
          No vocabulary words match your filter. Try clearing the search or generating a new daily set.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#C8B6FF]/40 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#A6A3B0]">
                      {item.partOfSpeech}
                      {item.mastered ? ' · Mastered' : ''}
                    </p>
                    <h3 className="text-xl font-semibold text-[#F5F3FA]">{item.word}</h3>
                    <p className="text-xs font-mono text-[#C8B6FF] mt-0.5">
                      {item.easySpelling}
                      {showMarathi ? ` · ${item.marathiPronunciation}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakText(item.word, speechRate)}
                      className="p-2 rounded-lg bg-[#0D0D0F] border border-[#2A2A34] text-[#B8E6D0] hover:border-[#B8E6D0]/60 transition-colors cursor-pointer"
                      aria-label={`Listen to ${item.word}`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSave(item.id)}
                      className={`p-2 rounded-lg bg-[#0D0D0F] border transition-colors cursor-pointer ${
                        item.saved
                          ? 'border-[#F4B8D0]/70 text-[#F4B8D0]'
                          : 'border-[#2A2A34] text-[#A6A3B0] hover:text-[#F5F3FA]'
                      }`}
                      aria-label={item.saved ? 'Remove from favourites' : 'Save to favourites'}
                    >
                      <Heart className={`w-4 h-4 ${item.saved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-sm text-[#E9E6F2] leading-relaxed">{item.meaning}</p>
                  {showMarathi && <p className="text-xs text-[#FFD6B0]">{item.marathiMeaning}</p>}
                  <p className="text-xs text-[#A6A3B0] italic leading-relaxed">“{item.exampleSentence}”</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#21212A] text-xs text-[#A6A3B0]">
                <span className="truncate">
                  {item.synonyms.length > 0 ? `Synonyms: ${item.synonyms.join(', ')}` : 'Vocabulary card'}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleMastered(item.id)}
                  className={`whitespace-nowrap shrink-0 font-medium transition-colors cursor-pointer ${
                    item.mastered ? 'text-[#B8E6D0]' : 'text-[#A6A3B0] hover:text-[#F5F3FA]'
                  }`}
                >
                  {item.mastered ? 'Mastered' : 'Mark mastered'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
