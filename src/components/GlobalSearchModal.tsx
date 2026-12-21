import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Task, ClassSession, Habit, Goal } from '../types';
import { Search, X, CheckSquare, GraduationCap, Repeat, Target, ArrowRight } from 'lucide-react';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{
    tasks: Task[];
    classes: ClassSession[];
    habits: Habit[];
    goals: Goal[];
  }>({ tasks: [], classes: [], habits: [], goals: [] });

  useEffect(() => {
    if (!query.trim()) {
      setResults({ tasks: [], classes: [], habits: [], goals: [] });
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await api.search(query.trim());
        setResults(res);
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  const totalResults = results.tasks.length + results.classes.length + results.habits.length + results.goals.length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm p-4 pt-20">
      <div className="relative w-full max-w-2xl rounded-2xl border border-neutral-800 bg-neutral-950 p-4 shadow-2xl text-neutral-100 flex flex-col max-h-[80vh]">
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-neutral-800 pb-3 px-2">
          <Search className="h-5 w-5 text-neutral-400" />
          <input
            type="text"
            placeholder="Search tasks, classes, habits, goals, notes..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full bg-transparent text-base text-white placeholder-neutral-500 focus:outline-none font-medium"
            autoFocus
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search Results */}
        <div className="overflow-y-auto py-3 space-y-4 flex-1">
          {loading && (
            <div className="py-8 text-center text-xs text-neutral-400">Searching local database...</div>
          )}

          {!loading && query.trim() && totalResults === 0 && (
            <div className="py-8 text-center text-xs text-neutral-400">
              No results found for "{query}".
            </div>
          )}

          {!loading && !query.trim() && (
            <div className="py-6 text-center text-xs text-neutral-500">
              Type to search locally across all your productivity items. Press ESC to dismiss.
            </div>
          )}

          {/* Tasks Results */}
          {results.tasks.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-400 uppercase tracking-wider px-2 mb-1.5">
                <CheckSquare className="h-3.5 w-3.5 text-emerald-400" />
                <span>Tasks ({results.tasks.length})</span>
              </div>
              <div className="space-y-1">
                {results.tasks.map(t => (
                  <div
                    key={t.id}
                    onClick={() => { onNavigate('tasks'); onClose(); }}
                    className="flex items-center justify-between rounded-lg p-2.5 hover:bg-neutral-900 cursor-pointer transition text-xs border border-transparent hover:border-neutral-800"
                  >
                    <div>
                      <span className="font-medium text-white">{t.title}</span>
                      <span className="ml-2 text-neutral-500">Due: {t.dueDate}</span>
                    </div>
                    <span className="text-[10px] uppercase font-semibold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-900/60">
                      {t.priority}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Classes Results */}
          {results.classes.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-400 uppercase tracking-wider px-2 mb-1.5">
                <GraduationCap className="h-3.5 w-3.5 text-cyan-400" />
                <span>Online Classes ({results.classes.length})</span>
              </div>
              <div className="space-y-1">
                {results.classes.map(c => (
                  <div
                    key={c.id}
                    onClick={() => { onNavigate('classes'); onClose(); }}
                    className="flex items-center justify-between rounded-lg p-2.5 hover:bg-neutral-900 cursor-pointer transition text-xs border border-transparent hover:border-neutral-800"
                  >
                    <div>
                      <span className="font-medium text-white">{c.subject}</span>
                      {c.chapter && <span className="ml-2 text-neutral-400">— {c.chapter}</span>}
                      {c.teacher && <span className="ml-2 text-neutral-500">({c.teacher})</span>}
                    </div>
                    <span className="text-[10px] text-cyan-400 bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-900/60">
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Habits Results */}
          {results.habits.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-400 uppercase tracking-wider px-2 mb-1.5">
                <Repeat className="h-3.5 w-3.5 text-amber-400" />
                <span>Habits ({results.habits.length})</span>
              </div>
              <div className="space-y-1">
                {results.habits.map(h => (
                  <div
                    key={h.id}
                    onClick={() => { onNavigate('habits'); onClose(); }}
                    className="flex items-center justify-between rounded-lg p-2.5 hover:bg-neutral-900 cursor-pointer transition text-xs border border-transparent hover:border-neutral-800"
                  >
                    <span className="font-medium text-white">{h.name}</span>
                    <span className="text-[10px] text-amber-400 font-mono">+{h.scoringWeight} pts</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Goals Results */}
          {results.goals.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-400 uppercase tracking-wider px-2 mb-1.5">
                <Target className="h-3.5 w-3.5 text-rose-400" />
                <span>Goals ({results.goals.length})</span>
              </div>
              <div className="space-y-1">
                {results.goals.map(g => (
                  <div
                    key={g.id}
                    onClick={() => { onNavigate('goals'); onClose(); }}
                    className="flex items-center justify-between rounded-lg p-2.5 hover:bg-neutral-900 cursor-pointer transition text-xs border border-transparent hover:border-neutral-800"
                  >
                    <div>
                      <span className="font-medium text-white">{g.title}</span>
                      <span className="ml-2 text-neutral-500">Target: {g.targetValue} {g.unit}</span>
                    </div>
                    <span className="text-[10px] text-rose-400 bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-900/60">
                      {g.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-neutral-800 pt-2 px-2 flex justify-between text-[11px] text-neutral-500">
          <span>Search scope: Local SQLite on this computer</span>
          <span>Press ESC to close</span>
        </div>
      </div>
    </div>
  );
};
