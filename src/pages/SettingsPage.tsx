import { useState } from 'react';
import { Volume2, Download, RotateCcw, Check } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { speakText } from '../lib/speech';
import type { QuizDifficulty, StudyverseState, UserSettings } from '../types';

interface SettingsPageProps {
  state: StudyverseState;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onResetAll: () => void;
}

export function SettingsPage({ state, onUpdateSettings, onResetAll }: SettingsPageProps) {
  const { settings } = state;
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const flashSaved = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1600);
  };

  const handleUpdate = (patch: Partial<UserSettings>) => {
    onUpdateSettings(patch);
    flashSaved();
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyverse-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-3xl">
      <PageHeader
        title="Settings"
        subtitle="Personalize your study pace, Marathi pronunciation support, speech speed, and local data backups."
        accent="lavender"
        action={
          savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8E6D0]">
              <Check className="w-4 h-4" />
              Saved
            </span>
          )
        }
      />

      <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 sm:p-8 space-y-6">
        <h2 className="text-base font-semibold text-[#F5F3FA]">Learning Preferences</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="set-name" className="text-xs font-medium text-[#A6A3B0]">
              Your Name
            </label>
            <input
              id="set-name"
              type="text"
              value={settings.studentName}
              onChange={(e) => handleUpdate({ studentName: e.target.value })}
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#C8B6FF] px-4 py-2.5 text-sm text-[#F5F3FA] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-goal" className="text-xs font-medium text-[#A6A3B0]">
              Daily Goal (minutes)
            </label>
            <input
              id="set-goal"
              type="number"
              min={15}
              max={360}
              step={15}
              value={settings.dailyGoalMinutes}
              onChange={(e) => handleUpdate({ dailyGoalMinutes: Math.max(15, Number(e.target.value) || 60) })}
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] focus:border-[#C8B6FF] px-4 py-2.5 text-sm text-[#F5F3FA] font-mono tabular-nums focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-diff" className="text-xs font-medium text-[#A6A3B0]">
              Default Quiz Difficulty
            </label>
            <select
              id="set-diff"
              value={settings.defaultDifficulty}
              onChange={(e) => handleUpdate({ defaultDifficulty: e.target.value as QuizDifficulty })}
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-3 py-2.5 text-sm text-[#F5F3FA] focus:outline-none focus:border-[#C8B6FF]"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="set-reminder" className="text-xs font-medium text-[#A6A3B0]">
              Preferred Daily Study Time
            </label>
            <input
              id="set-reminder"
              type="time"
              value={settings.studyReminderTime}
              onChange={(e) => handleUpdate({ studyReminderTime: e.target.value })}
              className="w-full rounded-xl bg-[#0D0D0F] border border-[#2A2A34] px-4 py-2.5 text-sm text-[#F5F3FA] font-mono focus:outline-none focus:border-[#C8B6FF]"
            />
          </div>
        </div>

        <div className="space-y-2 pt-4 border-t border-[#21212A]">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="set-rate" className="text-sm font-medium text-[#F5F3FA]">
              Pronunciation Speech Speed: <span className="font-mono text-[#B8E6D0] tabular-nums">{settings.preferredSpeechRate.toFixed(2)}x</span>
            </label>
            <button
              type="button"
              onClick={() => speakText('Perseverance builds steady confidence every day.', settings.preferredSpeechRate)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-[#2A2A34] text-xs text-[#B8E6D0] hover:border-[#B8E6D0]/60 transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Test Voice
            </button>
          </div>
          <input
            id="set-rate"
            type="range"
            min={0.6}
            max={1.25}
            step={0.05}
            value={settings.preferredSpeechRate}
            onChange={(e) => handleUpdate({ preferredSpeechRate: Number(e.target.value) })}
            className="w-full accent-[#B8E6D0]"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#21212A]">
          <div>
            <p className="text-sm font-medium text-[#F5F3FA]">Marathi Pronunciation & Meanings</p>
            <p className="text-xs text-[#A6A3B0]">Show Marathi script guides in Pronunciation Assistant and Vocabulary Builder.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.showMarathiSupport}
            onClick={() => handleUpdate({ showMarathiSupport: !settings.showMarathiSupport })}
            className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 ${
              settings.showMarathiSupport ? 'bg-[#C8B6FF]' : 'bg-[#2A2A34]'
            }`}
          >
            <span
              className={`absolute top-1 w-5 h-5 rounded-full bg-[#0D0D0F] transition-transform ${
                settings.showMarathiSupport ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="bg-[#19191F] border border-[#2A2A34] rounded-2xl p-6 sm:p-8 space-y-4">
        <h2 className="text-base font-semibold text-[#F5F3FA]">Your Local Study Data</h2>
        <p className="text-xs text-[#A6A3B0] leading-relaxed">
          All quiz attempts, saved vocabulary words, study tasks, and preferences are saved automatically in your browser’s local storage.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25252F] text-[#F5F3FA] text-sm font-medium hover:bg-[#30303E] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Backup JSON
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#F4B8D0]/40 text-[#F4B8D0] text-sm font-medium hover:bg-[#F4B8D0]/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Sample Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#F4B8D0] text-[#0D0D0F] text-xs font-semibold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-xl bg-[#0D0D0F] text-[#A6A3B0] text-xs hover:text-[#F5F3FA] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
