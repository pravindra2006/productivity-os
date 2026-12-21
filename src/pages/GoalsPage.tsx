import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Goal } from '../types';
import { Target, Plus, Trash2, Calendar, Award, CheckCircle2 } from 'lucide-react';

interface GoalsPageProps {
  onOpenQuickAdd: (tab?: 'goal') => void;
}

export const GoalsPage: React.FC<GoalsPageProps> = ({ onOpenQuickAdd }) => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    try {
      setLoading(true);
      const res = await api.getGoals();
      setGoals(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this goal?')) return;
    try {
      await api.deleteGoal(id);
      await loadGoals();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateProgress = async (goal: Goal, delta: number) => {
    const nextVal = Math.max(0, goal.currentValue + delta);
    const isCompleted = nextVal >= goal.targetValue;
    try {
      await api.updateGoal(goal.id, {
        currentValue: nextVal,
        status: isCompleted ? 'COMPLETED' : 'IN_PROGRESS',
      });
      await loadGoals();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Target className="h-5 w-5 text-rose-400" />
            <span>Personal Goals & Milestones</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Track multi-month ambitious study, class completion and coding goals
          </p>
        </div>
        <button
          onClick={() => onOpenQuickAdd('goal')}
          className="flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-rose-950 hover:bg-rose-500 transition self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Goal</span>
        </button>
      </div>

      {/* Goals Grid */}
      {loading ? (
        <div className="py-12 text-center text-xs text-neutral-400">Loading goals...</div>
      ) : goals.length === 0 ? (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-12 text-center text-xs text-neutral-500">
          No goals added yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map(goal => {
            const percent = Math.min(100, Math.round((goal.currentValue / (goal.targetValue || 1)) * 100));
            const isDone = goal.status === 'COMPLETED' || percent >= 100;

            return (
              <div
                key={goal.id}
                className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-4 transition hover:border-neutral-700"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-white text-base">{goal.title}</h3>
                    {goal.description && (
                      <p className="text-xs text-neutral-400 mt-1">{goal.description}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(goal.id)}
                    className="p-1 text-neutral-500 hover:text-rose-400 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Progress bar */}
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-bold text-neutral-200">
                      {goal.currentValue} / {goal.targetValue} {goal.unit}
                    </span>
                    <span className="font-bold text-rose-400 font-mono">{percent}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-500 rounded-full transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                {/* Quick Increment Controls */}
                <div className="flex items-center justify-between pt-2 border-t border-neutral-800/80 text-xs">
                  <div className="flex items-center gap-1.5 text-neutral-400 text-[11px]">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Deadline: {goal.deadline}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleUpdateProgress(goal, -1)}
                      className="px-2 py-1 rounded bg-neutral-800 text-neutral-300 hover:bg-neutral-700 text-xs font-bold"
                    >
                      -1
                    </button>
                    <button
                      onClick={() => handleUpdateProgress(goal, 1)}
                      className="px-2.5 py-1 rounded bg-rose-600 text-white hover:bg-rose-500 text-xs font-bold"
                    >
                      +1 {goal.unit}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
