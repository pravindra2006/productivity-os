import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Task, ClassSession } from '../types';
import {
  AlertCircle, CheckSquare, GraduationCap, Calendar,
  CheckCircle2, ArrowRight, Trash2, Clock
} from 'lucide-react';

interface BacklogPageProps {
  onRefreshAll: () => void;
}

export const BacklogPage: React.FC<BacklogPageProps> = ({ onRefreshAll }) => {
  const [backlog, setBacklog] = useState<{
    overdueTasks: Task[];
    missedClasses: ClassSession[];
    revisionBacklog: ClassSession[];
    totalItems: number;
  }>({ overdueTasks: [], missedClasses: [], revisionBacklog: [], totalItems: 0 });
  const [loading, setLoading] = useState(true);

  // Reschedule date picker state
  const [reschedulingItem, setReschedulingItem] = useState<{ type: 'task' | 'class'; id: string } | null>(null);
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadBacklog();
  }, []);

  const loadBacklog = async () => {
    try {
      setLoading(true);
      const res = await api.getBacklog();
      setBacklog(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteTask = async (id: string) => {
    try {
      await api.toggleTask(id);
      await loadBacklog();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCompleteClass = async (id: string) => {
    try {
      await api.updateClassChecklist(id, { attended: true, recordingWatched: true });
      await loadBacklog();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRescheduleSubmit = async () => {
    if (!reschedulingItem) return;
    try {
      await api.rescheduleBacklog(reschedulingItem.type, reschedulingItem.id, newDate);
      setReschedulingItem(null);
      await loadBacklog();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="border-b border-neutral-800 pb-5">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-rose-400" />
          <span>Productivity Backlog & Missed Work Manager</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-1">
          Auto-detected overdue tasks, missed classes, and pending subject revisions
        </p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-neutral-400">Scanning backlog...</div>
      ) : backlog.totalItems === 0 ? (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-12 text-center">
          <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto mb-2" />
          <p className="text-sm font-bold text-white">Backlog is Completely Clear!</p>
          <p className="text-xs text-neutral-400 mt-1">You are fully caught up with all tasks, lectures and revisions.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. Overdue Tasks */}
          {backlog.overdueTasks.length > 0 && (
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-amber-400" />
                <span>Overdue Tasks ({backlog.overdueTasks.length})</span>
              </h3>

              <div className="space-y-2">
                {backlog.overdueTasks.map(t => (
                  <div
                    key={t.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between rounded-lg border border-neutral-800 bg-neutral-950/60 p-3 text-xs gap-3"
                  >
                    <div>
                      <div className="font-semibold text-white">{t.title}</div>
                      <div className="text-[11px] text-rose-400 mt-0.5">
                        Due: {t.dueDate} • Priority: {t.priority}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        onClick={() => handleCompleteTask(t.id)}
                        className="rounded-lg bg-emerald-950/80 px-2.5 py-1 text-emerald-400 font-semibold border border-emerald-800/60 hover:bg-emerald-900 transition"
                      >
                        ✓ Mark Done
                      </button>
                      <button
                        onClick={() => setReschedulingItem({ type: 'task', id: t.id })}
                        className="rounded-lg bg-neutral-800 px-2.5 py-1 text-neutral-200 font-semibold hover:bg-neutral-700 transition"
                      >
                        Reschedule →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. Missed Classes */}
          {backlog.missedClasses.length > 0 && (
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-rose-400" />
                <span>Missed / Pending Online Classes ({backlog.missedClasses.length})</span>
              </h3>

              <div className="space-y-2">
                {backlog.missedClasses.map(c => (
                  <div
                    key={c.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between rounded-lg border border-neutral-800 bg-neutral-950/60 p-3 text-xs gap-3"
                  >
                    <div>
                      <div className="font-semibold text-white">{c.subject} — {c.chapter || `Class #${c.classNumber}`}</div>
                      <div className="text-[11px] text-rose-400 mt-0.5">
                        Originally Scheduled: {c.date} • {c.durationMinutes} mins
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        onClick={() => handleCompleteClass(c.id)}
                        className="rounded-lg bg-cyan-950/80 px-2.5 py-1 text-cyan-400 font-semibold border border-cyan-800/60 hover:bg-cyan-900 transition"
                      >
                        ✓ Watched
                      </button>
                      <button
                        onClick={() => setReschedulingItem({ type: 'class', id: c.id })}
                        className="rounded-lg bg-neutral-800 px-2.5 py-1 text-neutral-200 font-semibold hover:bg-neutral-700 transition"
                      >
                        Reschedule →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Incomplete Class Revisions */}
          {backlog.revisionBacklog.length > 0 && (
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="h-4 w-4 text-purple-400" />
                <span>Attended Lectures Pending Subject Revision ({backlog.revisionBacklog.length})</span>
              </h3>

              <div className="space-y-2">
                {backlog.revisionBacklog.map(c => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-950/60 p-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{c.subject} — {c.chapter}</div>
                      <div className="text-[11px] text-neutral-400">Class attended on {c.date}</div>
                    </div>
                    <button
                      onClick={async () => {
                        await api.updateClassChecklist(c.id, { revisionCompleted: true });
                        await loadBacklog();
                        onRefreshAll();
                      }}
                      className="rounded-lg bg-purple-950/80 px-2.5 py-1 text-purple-400 font-semibold border border-purple-800/60 hover:bg-purple-900 transition"
                    >
                      ✓ Revision Done (+8 pts)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reschedule Date Modal */}
      {reschedulingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl text-neutral-100">
            <h3 className="text-sm font-bold text-white mb-2">Reschedule Item</h3>
            <p className="text-xs text-neutral-400 mb-4">Choose the new target date to execute this work.</p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-400 mb-1">New Date</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={e => setNewDate(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 p-2 text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setReschedulingItem(null)}
                  className="rounded-lg bg-neutral-900 px-3 py-1.5 text-neutral-400"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRescheduleSubmit}
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 font-semibold text-white"
                >
                  Reschedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
