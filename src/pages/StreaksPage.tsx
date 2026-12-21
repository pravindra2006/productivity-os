import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { StatusSummary } from '../types';
import {
  Flame, Trophy, BookOpen, GraduationCap, Repeat,
  AlertTriangle, ShieldCheck, TrendingUp
} from 'lucide-react';

export const StreaksPage: React.FC = () => {
  const [status, setStatus] = useState<StatusSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getStatus().then(setStatus).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading || !status) {
    return <div className="py-12 text-center text-xs text-neutral-400">Loading streak data...</div>;
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="border-b border-neutral-800 pb-5">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Flame className="h-5 w-5 text-amber-400" />
          <span>Productivity Streak & Consistency Engine</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-1">
          Detailed metrics on your active daily consistency and streak breakdown analysis
        </p>
      </div>

      {/* Main Big Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Active Streak */}
        <div className="rounded-2xl border border-amber-900/50 bg-gradient-to-br from-amber-950/40 to-neutral-950 p-6 flex items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 text-3xl">
            🔥
          </div>
          <div>
            <span className="text-xs uppercase font-bold text-amber-400 tracking-wider">Active Daily Streak</span>
            <div className="text-4xl font-black text-white mt-0.5">
              {status.currentStreak} <span className="text-lg font-normal text-neutral-400">days</span>
            </div>
            <p className="text-xs text-neutral-400 mt-1">Consistent productivity (daily score ≥ 25%)</p>
          </div>
        </div>

        {/* Best Historical Streak */}
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 flex items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-3xl">
            🏆
          </div>
          <div>
            <span className="text-xs uppercase font-bold text-emerald-400 tracking-wider">All-Time Best Streak</span>
            <div className="text-4xl font-black text-white mt-0.5">
              {status.bestStreak} <span className="text-lg font-normal text-neutral-400">days</span>
            </div>
            <p className="text-xs text-neutral-400 mt-1">Your personal all-time record</p>
          </div>
        </div>
      </div>

      {/* Sub-streaks Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
          <div className="flex items-center gap-2 text-purple-400 mb-2">
            <BookOpen className="h-4 w-4" />
            <span className="text-xs font-bold uppercase">Study Streak</span>
          </div>
          <div className="text-2xl font-bold text-white">{status.studyStreak} consecutive days</div>
          <p className="text-[11px] text-neutral-400 mt-1">Days with deep focused study & practice</p>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
          <div className="flex items-center gap-2 text-cyan-400 mb-2">
            <GraduationCap className="h-4 w-4" />
            <span className="text-xs font-bold uppercase">Class Streak</span>
          </div>
          <div className="text-2xl font-bold text-white">{status.classStreak} consecutive days</div>
          <p className="text-[11px] text-neutral-400 mt-1">Days attending or revising lectures</p>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
          <div className="flex items-center gap-2 text-amber-400 mb-2">
            <Repeat className="h-4 w-4" />
            <span className="text-xs font-bold uppercase">Habit Streak</span>
          </div>
          <div className="text-2xl font-bold text-white">{status.habitStreak} consecutive days</div>
          <p className="text-[11px] text-neutral-400 mt-1">Days checking off essential habits</p>
        </div>
      </div>

      {/* Streak Break Reason Card */}
      {status.breakReason && (
        <div className="rounded-xl border border-rose-900/40 bg-rose-950/20 p-5 space-y-2">
          <div className="flex items-center gap-2 text-rose-400">
            <AlertTriangle className="h-4 w-4" />
            <h4 className="text-xs font-bold uppercase tracking-wider">Why Did The Previous Streak Break?</h4>
          </div>
          <p className="text-xs text-neutral-300 font-medium">
            {status.breakReason}
          </p>
          <p className="text-[11px] text-neutral-500">
            Rule engine: A daily score of at least 25 points is required to maintain your active streak.
          </p>
        </div>
      )}
    </div>
  );
};
