import { useRef, useState } from 'react';
import { Upload, FileText, Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { InteractiveQuizPlayer } from '../components/InteractiveQuizPlayer';
import { extractTextFromPdf } from '../lib/pdf';
import { analyzeNotes } from '../lib/api';
import type { NotesAnalysisResult, QuizAttempt, QuizDifficulty } from '../types';

interface NotesToQuizPageProps {
  defaultDifficulty: QuizDifficulty;
  onRecordAttempt: (attempt: Omit<QuizAttempt, 'id' | 'createdAt'>) => void;
}

const sampleNotesText = `Cell Division: Mitosis and Meiosis
Mitosis is a type of cell division that results in two genetically identical daughter cells, each having the same number of chromosomes as the parent nucleus. It occurs in somatic (body) cells and supports growth and tissue repair. The main phases are Prophase, Metaphase, Anaphase, and Telophase, followed by Cytokinesis.

Meiosis is a reductional division occurring in reproductive cells to produce four genetically unique haploid gametes. It involves two sequential divisions: Meiosis I and Meiosis II. During Prophase I, homologous chromosomes pair up and exchange DNA segments in a process called crossing over, which increases genetic variation.`;

export function NotesToQuizPage({ defaultDifficulty, onRecordAttempt }: NotesToQuizPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [extractedText, setExtractedText] = useState('');
  const [pdfBase64, setPdfBase64] = useState('');
  const [difficulty, setDifficulty] = useState<QuizDifficulty>(defaultDifficulty);
  const [questionCount, setQuestionCount] = useState(5);
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<NotesAnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'topics' | 'quiz'>('summary');

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a valid PDF file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Please upload a PDF smaller than 10 MB.');
      return;
    }
    setError('');
    setExtracting(true);
    setAnalysis(null);
    setFileName(file.name);
    try {
      const result = await extractTextFromPdf(file);
      setExtractedText(result.text);
      setPageCount(result.pageCount);
      setPdfBase64(result.base64);
    } catch {
      setError('Could not read the PDF. You can also paste your notes directly below.');
    } finally {
      setExtracting(false);
    }
  };

  const handleAnalyze = async () => {
    if (!extractedText.trim() && !pdfBase64) {
      setError('Upload a PDF document or paste your study notes first.');
      return;
    }
    setError('');
    setAnalyzing(true);
    try {
      const result = await analyzeNotes({
        text: extractedText,
        pdfBase64: extractedText.trim().length < 120 ? pdfBase64 : undefined,
        fileName: fileName || 'Pasted Study Notes',
        difficulty,
        questionCount,
      });
      setAnalysis(result);
      setActiveTab('summary');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze notes.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Notes & PDF to Quiz"
        subtitle="Upload PDF notes or paste lecture text to extract key concepts, generate concise summaries, and build a grounded practice quiz."
        accent="pink"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-5">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFileChange(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-2xl border border-dashed border-[#383848] hover:border-[#F4B8D0]/70 bg-[#0D0D0F] p-6 text-center space-y-2.5 transition-colors cursor-pointer"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => void handleFileChange(e.target.files?.[0])}
            />
            {extracting ? (
              <Loader2 className="w-7 h-7 text-[#F4B8D0] mx-auto animate-spin" />
            ) : (
              <Upload className="w-7 h-7 text-[#F4B8D0] mx-auto" />
            )}
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#F5F3FA]">
                {fileName ? fileName : 'Drop a PDF here or click to upload'}
              </p>
              <p className="text-xs text-[#A6A3B0]">
                {extracting
                  ? 'Extracting text from your PDF...'
                  : pageCount > 0
                  ? `${pageCount} page(s) loaded · ${extractedText.length.toLocaleString()} characters extracted`
                  : 'PDF up to 10 MB · Scanned PDFs supported too'}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="notes-textarea" className="text-xs font-medium text-[#A6A3B0]">
                Extracted / Pasted Notes
              </label>
              <button
                type="button"
                onClick={() => {
                  setFileName('Sample Biology Notes');
                  setExtractedText(sampleNotesText);
                  setPageCount(1);
                  setPdfBase64('');
                  setError('');
                }}
                className="text-xs text-[#F4B8D0] hover:underline cursor-pointer"
              >
                Load sample notes
              </button>
            </div>
            <textarea
              id="notes-textarea"
              rows={7}
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              placeholder="Upload a PDF above or paste your lecture notes here..."
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#F4B8D0] p-3.5 text-sm text-[#F5F3FA] placeholder:text-[#A6A3B0]/70 focus:outline-none leading-relaxed resize-y"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#A6A3B0]">Difficulty</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as QuizDifficulty)}
                className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-2 text-sm text-[#F5F3FA] focus:outline-none focus:border-[#F4B8D0]"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#A6A3B0]">Quiz Questions</span>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-2 text-sm text-[#F5F3FA] font-mono tabular-nums focus:outline-none focus:border-[#F4B8D0]"
              >
                {[3, 5, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} questions
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="text-sm text-[#F4B8D0] bg-[#F4B8D0]/10 border border-[#F4B8D0]/30 rounded-xl px-4 py-3">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={analyzing || extracting}
            onClick={() => void handleAnalyze()}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl pastel-gradient-primary text-[#0D0D0F] text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing Notes & Building Quiz...
              </>
            ) : (
              <>
                Summarize & Generate Quiz
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {!analysis ? (
            <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-8 text-center space-y-3">
              <FileText className="w-8 h-8 text-[#F4B8D0]/70 mx-auto" />
              <h2 className="text-lg font-semibold text-[#F5F3FA]">Ready to analyze your study material</h2>
              <p className="text-sm text-[#A6A3B0] max-w-md mx-auto leading-relaxed">
                Upload a chapter PDF or load the sample notes on the left to instantly get a concise summary, important topics, revision takeaways, and an interactive quiz.
              </p>
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold text-[#F5F3FA]">{analysis.title}</h2>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#19191F] border border-[#2A2A34]">
                  {(
                    [
                      { id: 'summary', label: 'Summary' },
                      { id: 'topics', label: 'Important Topics' },
                      { id: 'quiz', label: `Quiz (${analysis.questions.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeTab === tab.id
                          ? 'bg-[#F4B8D0] text-[#0D0D0F] font-semibold'
                          : 'text-[#A6A3B0] hover:text-[#F5F3FA]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab === 'summary' && (
                <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 space-y-6">
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-[#F4B8D0]">Concise Summary</h3>
                    <p className="text-sm sm:text-[15px] text-[#E9E6F2] leading-relaxed whitespace-pre-line">
                      {analysis.summary}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-[#21212A] space-y-3">
                    <h3 className="text-sm font-semibold text-[#B8E6D0]">Key Revision Takeaways</h3>
                    <ul className="space-y-2">
                      {analysis.keyTakeaways.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-[#E9E6F2] leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-[#B8E6D0] shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'topics' && (
                <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 divide-y divide-[#21212A]">
                  {analysis.importantTopics.map((t, i) => (
                    <div key={i} className="py-4 first:pt-0 last:pb-0 space-y-1">
                      <p className="text-xs font-mono text-[#C8B6FF] tabular-nums">0{i + 1}.</p>
                      <h3 className="text-base font-semibold text-[#F5F3FA]">{t.title}</h3>
                      <p className="text-sm text-[#A6A3B0] leading-relaxed">{t.description}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'quiz' && (
                <InteractiveQuizPlayer
                  title={analysis.title}
                  topic={fileName || 'Study Notes'}
                  difficulty={difficulty}
                  questions={analysis.questions}
                  source="notes"
                  onFinish={({ score, total, weakTopics }) => {
                    onRecordAttempt({
                      title: `${analysis.title} (Notes)`,
                      topic: fileName || 'Study Notes',
                      difficulty,
                      score,
                      total,
                      percent: total > 0 ? Math.round((score / total) * 100) : 0,
                      weakTopics,
                      source: 'notes',
                    });
                  }}
                  onReset={() => setActiveTab('summary')}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
