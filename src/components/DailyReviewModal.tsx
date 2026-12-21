import React, { useState } from 'react';
import { DailyScore } from '../types';
import { X, Award, CheckCircle2, AlertTriangle, ArrowRight, Sparkles } from 'lucide-react';

interface DailyReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  score: DailyScore | null;
  onPlanTomorrow?: () => void;
}

export const DailyReviewModal: React.FC<DailyReviewModalProps> = ({
  isOpen,
  onClose,
  score,
  onPlanTomorrow,
}) => {
  const [achievement, setAchievement] = useState('');
  const [movedToTomorrow, setMovedToTomorrow] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSaveReview = () => {
    // Save to local storage for personal journal
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem(`review-${today}`, JSON.stringify({ achievement, movedToTomorrow, timestamp: new Date().toISOString() }));
    setSubmitted(true);
    setTimeout(() => {
      onClose();
      setSubmitted(false);
    }, 1200);
  };

  const currentScore = score?.score || 0;
  const isExcellent = currentScore >= 75;
  const isGood = currentScore >= 50;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl text-neutral-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
              <Award className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">Daily Evening Review</h2>
              <p className="text-xs text-neutral-400">Reflect on today's execution and wrap up</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Score Summary Box */}
        <div className="my-5 rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Today's Productivity</span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-3xl font-extrabold text-white">{currentScore}</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded border ${isExcellent ? 'bg-emerald-950 text-emerald-400 border-emerald-800' : isGood ? 'bg-cyan-950 text-cyan-400 border-cyan-800' : 'bg-amber-950 text-amber-400 border-amber-800'}">
                  {isExcellent ? '🌟 EXCELLENT' : isGood ? '⚡ GOOD' : '🌱 MODERATE'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-right text-xs">
              <div>
                <span className="text-neutral-500">Tasks: </span>
                <span className="font-semibold text-white">{score?.tasksCompleted || 0}/{score?.tasksTotal || 0}</span>
              </div>
              <div>
                <span className="text-neutral-500">Classes: </span>
                <span className="font-semibold text-white">{score?.classesCompleted || 0}/{score?.classesTotal || 0}</span>
              </div>
              <div>
                <span className="text-neutral-500">Study: </span>
                <span className="font-semibold text-white">{Math.floor((score?.studyMinutes || 0) / 60)}h {(score?.studyMinutes || 0) % 60}m</span>
              </div>
              <div>
                <span className="text-neutral-500">Habits: </span>
                <span className="font-semibold text-white">{score?.habitsCompleted || 0}/{score?.habitsTotal || 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Reflection Questions */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>What was your biggest accomplishment today?</span>
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Completed percentage revision and maintained my 3-hour study block without phone distractions."
              value={achievement}
              onChange={e => setAchievement(e.target.value)}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-2.5 text-xs text-white placeholder-neutral-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center gap-1.5">
              <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
              <span>What unfinished work should move to tomorrow?</span>
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Finish the reasoning mock test and 20 idioms flashcards."
              value={movedToTomorrow}
              onChange={e => setMovedToTomorrow(e.target.value)}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-2.5 text-xs text-white placeholder-neutral-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-neutral-800 pt-4 mt-5 flex items-center justify-between">
          <span className="text-[11px] text-neutral-500">Saved to local memory</span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-800"
            >
              Skip
            </button>
            <button
              onClick={handleSaveReview}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white shadow hover:bg-emerald-500 transition"
            >
              {submitted ? '✓ Saved!' : 'Complete Review'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
