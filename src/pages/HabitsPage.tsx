import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Habit } from '../types';
import {
  Repeat, Plus, Flame, CheckCircle2, Circle, Trophy,
  Trash2, TrendingUp, Calendar, Check
} from 'lucide-react';

interface HabitsPageProps {
  onRefreshAll: () => void;
  onOpenQuickAdd: (tab?: 'habit') => void;
}

export const HabitsPage: React.FC<HabitsPageProps> = ({
  onRefreshAll,
  onOpenQuickAdd,
}) => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  // Week days for the 7-day grid check-off
  const weekDates: Array<{ dateStr: string; dayName: string; isToday: boolean }> = [];
  const todayStr = new Date().toISOString().split('T')[0];
  const now = new Date();
  const dayOfWeek = (now.getDay() + 6) % 7; // Monday = 0
  const monday = new Date(now);
  monday.setDate(monday.getDate() - dayOfWeek);

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    weekDates.push({
      dateStr,
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      isToday: dateStr === todayStr,
    });
  }

  // Habits status map: habitId -> dateStr -> boolean
  const [habitStatusMap, setHabitStatusMap] = useState<Record<string, Record<string, boolean>>>({});

  useEffect(() => {
    loadHabits();
  }, []);

  const loadHabits = async () => {
    try {
      setLoading(true);
      const res = await api.getHabits();
      setHabits(res);

      // Load status for the 7 days of this week
      const statusObj: Record<string, Record<string, boolean>> = {};
      for (const h of res) {
        statusObj[h.id] = {};
      }

      for (const wd of weekDates) {
        const dayRes = await api.getDayDetail(wd.dateStr);
        for (const dh of dayRes.habits) {
          const isDone = (dh as any).completed === 1 || !!dh.isCompletedToday;
          if (!statusObj[dh.id]) statusObj[dh.id] = {};
          statusObj[dh.id][wd.dateStr] = isDone;
        }
      }

      setHabitStatusMap(statusObj);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleHabitDay = async (habitId: string, dateStr: string) => {
    const current = habitStatusMap[habitId]?.[dateStr] || false;
    try {
      await api.toggleHabit(habitId, dateStr, !current);
      setHabitStatusMap(prev => ({
        ...prev,
        [habitId]: {
          ...(prev[habitId] || {}),
          [dateStr]: !current,
        },
      }));
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteHabit = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this habit and its historical logs?')) return;
    try {
      await api.deleteHabit(id);
      await loadHabits();
      onRefreshAll();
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
            <Repeat className="h-5 w-5 text-amber-400" />
            <span>Habit Tracker & Consistency Matrix</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Build compounding daily routines with weighted scoring and streak tracking
          </p>
        </div>
        <button
          onClick={() => onOpenQuickAdd('habit')}
          className="flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-amber-950 hover:bg-amber-500 transition self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Habit</span>
        </button>
      </div>

      {/* Habits Matrix Table */}
      {loading ? (
        <div className="py-12 text-center text-xs text-neutral-400">Loading habits matrix...</div>
      ) : habits.length === 0 ? (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-12 text-center">
          <Repeat className="h-8 w-8 text-neutral-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-neutral-300">No habits tracked yet</p>
          <p className="text-xs text-neutral-500 mt-1">Add habits like "Morning Walk", "SSC Maths Revision", "Drink Water".</p>
        </div>
      ) : (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-neutral-300">
              <thead className="border-b border-neutral-800 bg-neutral-950/80 text-[11px] font-semibold uppercase text-neutral-400">
                <tr>
                  <th className="px-4 py-3 min-w-[200px]">Habit Name</th>
                  <th className="px-2 py-3 text-center">Weight</th>
                  {weekDates.map(wd => (
                    <th
                      key={wd.dateStr}
                      className={`px-3 py-3 text-center min-w-[48px] ${wd.isToday ? 'text-amber-400 font-bold bg-amber-950/20' : ''}`}
                    >
                      <div>{wd.dayName}</div>
                      <div className="text-[9px] text-neutral-500 font-normal">{wd.dateStr.slice(8)}</div>
                    </th>
                  ))}
                  <th className="px-3 py-3 text-center">Weekly %</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {habits.map(habit => {
                  const daysDone = weekDates.filter(wd => habitStatusMap[habit.id]?.[wd.dateStr]).length;
                  const weeklyRate = Math.round((daysDone / 7) * 100);

                  return (
                    <tr key={habit.id} className="hover:bg-neutral-800/30 transition">
                      {/* Name & Details */}
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{habit.name}</div>
                        <div className="text-[10px] text-neutral-500 flex items-center gap-2 mt-0.5">
                          <span className="capitalize">{habit.frequency}</span>
                          {habit.preferredTime && <span>🕒 {habit.preferredTime}</span>}
                          <span>Target: {habit.targetCount} {habit.unit}</span>
                        </div>
                      </td>

                      {/* Weight */}
                      <td className="px-2 py-3 text-center font-mono text-emerald-400 font-semibold">
                        +{habit.scoringWeight}p
                      </td>

                      {/* 7-Day Check-off Matrix */}
                      {weekDates.map(wd => {
                        const isDone = habitStatusMap[habit.id]?.[wd.dateStr] || false;
                        return (
                          <td
                            key={wd.dateStr}
                            className={`px-3 py-3 text-center ${wd.isToday ? 'bg-amber-950/10' : ''}`}
                          >
                            <button
                              onClick={() => handleToggleHabitDay(habit.id, wd.dateStr)}
                              className={`h-7 w-7 rounded-lg flex items-center justify-center transition mx-auto border ${
                                isDone
                                  ? 'bg-amber-500 text-black border-amber-400 font-bold shadow-sm'
                                  : 'bg-neutral-900 border-neutral-800 text-neutral-600 hover:border-neutral-600'
                              }`}
                            >
                              {isDone ? <Check className="h-4 w-4 stroke-[3]" /> : <span className="text-[10px]">•</span>}
                            </button>
                          </td>
                        );
                      })}

                      {/* Weekly Rate */}
                      <td className="px-3 py-3 text-center">
                        <span className={`font-semibold font-mono ${
                          weeklyRate >= 70 ? 'text-emerald-400' : weeklyRate >= 40 ? 'text-amber-400' : 'text-neutral-500'
                        }`}>
                          {weeklyRate}%
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-3 py-3 text-right">
                        <button
                          onClick={() => handleDeleteHabit(habit.id)}
                          className="rounded p-1 text-neutral-500 hover:text-rose-400 hover:bg-neutral-800 transition"
                          title="Delete Habit"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
