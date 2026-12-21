import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { RoutineItem } from '../types';
import {
  Clock, Plus, CheckCircle2, Circle, AlertCircle,
  Trash2, Edit3, Check, X
} from 'lucide-react';

interface RoutinePageProps {
  onRefreshAll: () => void;
}

export const RoutinePage: React.FC<RoutinePageProps> = ({ onRefreshAll }) => {
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  // New item form
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('08:00');
  const [newDuration, setNewDuration] = useState('30');

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadRoutine();
  }, []);

  const loadRoutine = async () => {
    try {
      setLoading(true);
      const res = await api.getRoutine(todayStr);
      setItems(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (id: string, currentStatus?: string) => {
    try {
      const nextStatus = currentStatus === 'COMPLETED' ? 'PLANNED' : 'COMPLETED';
      const nowTime = new Date().toTimeString().slice(0, 5);
      await api.toggleRoutineItem(id, todayStr, nextStatus, nextStatus === 'COMPLETED' ? nowTime : undefined);
      await loadRoutine();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this routine checkpoint?')) return;
    try {
      await api.deleteRoutineItem(id);
      await loadRoutine();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      await api.createRoutineItem({
        title: newTitle.trim(),
        plannedTime: newTime,
        plannedDurationMinutes: Number(newDuration) || 15,
        sortOrder: items.length + 1,
      });
      setNewTitle('');
      setShowAdd(false);
      await loadRoutine();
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
            <Clock className="h-5 w-5 text-blue-400" />
            <span>Daily Routine & Schedule Timeline</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Planned vs Actual execution tracking across your daily morning and evening schedule
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-950 hover:bg-blue-500 transition self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Add Checkpoint</span>
        </button>
      </div>

      {/* Routine Timeline */}
      {loading ? (
        <div className="py-12 text-center text-xs text-neutral-400">Loading daily routine...</div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-12 text-center text-xs text-neutral-500">
          No routine items configured.
        </div>
      ) : (
        <div className="relative pl-6 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-neutral-800 space-y-4">
          {items.map(item => {
            const isCompleted = item.logStatus === 'COMPLETED';
            return (
              <div key={item.id} className="relative flex items-start gap-4">
                {/* Dot */}
                <button
                  onClick={() => handleToggle(item.id, item.logStatus)}
                  className={`absolute -left-6 mt-1 flex h-6 w-6 items-center justify-center rounded-full border transition ${
                    isCompleted
                      ? 'bg-blue-500 border-blue-400 text-black shadow-md shadow-blue-950'
                      : 'bg-neutral-950 border-neutral-700 text-neutral-500 hover:border-neutral-500'
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : <span className="h-2 w-2 rounded-full bg-neutral-600" />}
                </button>

                {/* Card */}
                <div
                  className={`flex-1 rounded-xl border p-4 transition ${
                    isCompleted
                      ? 'border-blue-900/50 bg-blue-950/20 text-neutral-300'
                      : 'border-neutral-800 bg-neutral-900/60 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-400">{item.plannedTime}</span>
                        <span className="text-[10px] text-neutral-500">({item.plannedDurationMinutes}m)</span>
                      </div>
                      <h4 className={`text-sm font-bold mt-0.5 ${isCompleted ? 'text-neutral-300 line-through' : 'text-white'}`}>
                        {item.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${
                        isCompleted ? 'bg-blue-950 text-blue-400 border-blue-800' : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                      }`}>
                        {isCompleted ? `✓ Done (${item.logActualTime || 'On time'})` : 'Planned'}
                      </span>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1 text-neutral-500 hover:text-rose-400 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl text-neutral-100">
            <h3 className="text-base font-bold text-white mb-3">Add Routine Checkpoint</h3>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-400 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Evening Revision & Flashcards"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1">Planned Time</label>
                  <input
                    type="time"
                    value={newTime}
                    onChange={e => setNewTime(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1">Duration (mins)</label>
                  <input
                    type="number"
                    value={newDuration}
                    onChange={e => setNewDuration(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2 text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg bg-neutral-900 px-3 py-1.5 text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-1.5 font-semibold text-white hover:bg-blue-500"
                >
                  Add Checkpoint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
