import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { DailyScore, Task, ClassSession, Habit, Activity, RoutineItem } from '../types';
import { X, CheckCircle2, Circle, Clock, BookOpen, GraduationCap, Repeat, Calendar as CalendarIcon, Plus } from 'lucide-react';

interface DayDetailModalProps {
  date: string | null;
  onClose: () => void;
  onDataChanged: () => void;
}

export const DayDetailModal: React.FC<DayDetailModalProps> = ({
  date,
  onClose,
  onDataChanged,
}) => {
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState<DailyScore | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [routine, setRoutine] = useState<RoutineItem[]>([]);

  useEffect(() => {
    if (!date) return;
    loadDayData();
  }, [date]);

  const loadDayData = async () => {
    if (!date) return;
    try {
      setLoading(true);
      const res = await api.getDayDetail(date);
      setScore(res.score);
      setTasks(res.tasks);
      setClasses(res.classes);
      setHabits(res.habits);
      setActivities(res.activities);
      setRoutine(res.routine);
    } catch (err) {
      console.error('Failed to load day data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!date) return null;

  const handleToggleTask = async (taskId: string) => {
    try {
      await api.toggleTask(taskId);
      await loadDayData();
      onDataChanged();
    } catch (err) {
      console.error('Failed to toggle task:', err);
    }
  };

  const handleToggleHabit = async (habitId: string, currentCompleted?: number) => {
    try {
      await api.toggleHabit(habitId, date, currentCompleted ? false : true);
      await loadDayData();
      onDataChanged();
    } catch (err) {
      console.error('Failed to toggle habit:', err);
    }
  };

  const handleToggleClassChecklist = async (classId: string, field: 'attended' | 'recordingWatched' | 'notesCompleted' | 'revisionCompleted' | 'practiceCompleted', currentVal: number) => {
    try {
      await api.updateClassChecklist(classId, { [field]: !currentVal });
      await loadDayData();
      onDataChanged();
    } catch (err) {
      console.error('Failed to update class checklist:', err);
    }
  };

  const formattedDate = new Date(date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl border border-neutral-800 bg-neutral-950 p-6 shadow-2xl text-neutral-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-neutral-800 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
              <CalendarIcon className="h-4 w-4" />
              <span>Day Activity Log</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-white">{formattedDate}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm text-neutral-400">Loading activity records...</div>
        ) : (
          <div className="overflow-y-auto flex-1 pr-1 space-y-6 pt-4">
            {/* Score Banner */}
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Productivity Score</span>
                  <div className="text-3xl font-extrabold text-white mt-0.5">
                    {score?.score || 0}<span className="text-sm font-normal text-neutral-400">/100</span>
                  </div>
                </div>
                <div className="flex gap-4 text-xs text-neutral-300">
                  <div className="text-right">
                    <div className="text-neutral-500">Tasks Earned</div>
                    <div className="font-semibold text-emerald-400">{score?.taskPoints || 0} pts</div>
                  </div>
                  <div className="text-right">
                    <div className="text-neutral-500">Classes Earned</div>
                    <div className="font-semibold text-cyan-400">{score?.classPoints || 0} pts</div>
                  </div>
                  <div className="text-right">
                    <div className="text-neutral-500">Habits Earned</div>
                    <div className="font-semibold text-amber-400">{score?.habitPoints || 0} pts</div>
                  </div>
                  <div className="text-right">
                    <div className="text-neutral-500">Study Earned</div>
                    <div className="font-semibold text-purple-400">{score?.studyPoints || 0} pts</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tasks Section */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-semibold text-neutral-200 flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  <span>Tasks ({tasks.filter(t => t.status === 'COMPLETED').length}/{tasks.length})</span>
                </h3>
              </div>
              {tasks.length === 0 ? (
                <div className="rounded-lg border border-neutral-900 bg-neutral-900/30 p-3 text-xs text-neutral-500 text-center">
                  No tasks recorded for this day.
                </div>
              ) : (
                <div className="space-y-2">
                  {tasks.map(t => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-lg border border-neutral-800/80 bg-neutral-900/40 p-3 transition hover:border-neutral-700"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleToggleTask(t.id)}
                          className="text-neutral-400 hover:text-emerald-400 transition"
                        >
                          {t.status === 'COMPLETED' ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <div>
                          <p className={`text-sm font-medium ${t.status === 'COMPLETED' ? 'line-through text-neutral-500' : 'text-neutral-200'}`}>
                            {t.title}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-xs text-neutral-500">
                            {t.scheduledTime && <span>🕒 {t.scheduledTime}</span>}
                            {t.estimatedDuration > 0 && <span>⏱️ {t.estimatedDuration}m</span>}
                            <span className="uppercase text-[10px] font-semibold text-neutral-400">{t.priority}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded font-medium border ${
                        t.status === 'COMPLETED' ? 'bg-emerald-950/60 text-emerald-400 border-emerald-900' : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                      }`}>
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Online Classes Section */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-semibold text-neutral-200 flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-cyan-400" />
                  <span>Online Classes ({classes.filter(c => c.status === 'COMPLETED' || c.attended).length}/{classes.length})</span>
                </h3>
              </div>
              {classes.length === 0 ? (
                <div className="rounded-lg border border-neutral-900 bg-neutral-900/30 p-3 text-xs text-neutral-500 text-center">
                  No online classes scheduled for this day.
                </div>
              ) : (
                <div className="space-y-3">
                  {classes.map(c => (
                    <div key={c.id} className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-xs font-semibold text-cyan-400">{c.subject}</div>
                          <div className="text-sm font-medium text-white">{c.chapter ? `${c.chapter} (#${c.classNumber})` : `Class #${c.classNumber}`}</div>
                          {c.teacher && <div className="text-xs text-neutral-500">Teacher: {c.teacher}</div>}
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded font-medium border ${
                          c.status === 'COMPLETED' ? 'bg-emerald-950/60 text-emerald-400 border-emerald-900' : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                        }`}>
                          {c.status}
                        </span>
                      </div>

                      {/* 5-item checklist */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-neutral-800/80 text-xs">
                        <label className="flex items-center gap-1.5 cursor-pointer text-neutral-300">
                          <input
                            type="checkbox"
                            checked={!!c.attended}
                            onChange={() => handleToggleClassChecklist(c.id, 'attended', c.attended)}
                            className="rounded border-neutral-700 text-emerald-500 focus:ring-0 bg-neutral-800"
                          />
                          <span>Attended</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-neutral-300">
                          <input
                            type="checkbox"
                            checked={!!c.recordingWatched}
                            onChange={() => handleToggleClassChecklist(c.id, 'recordingWatched', c.recordingWatched)}
                            className="rounded border-neutral-700 text-emerald-500 focus:ring-0 bg-neutral-800"
                          />
                          <span>Recorded</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-neutral-300">
                          <input
                            type="checkbox"
                            checked={!!c.notesCompleted}
                            onChange={() => handleToggleClassChecklist(c.id, 'notesCompleted', c.notesCompleted)}
                            className="rounded border-neutral-700 text-emerald-500 focus:ring-0 bg-neutral-800"
                          />
                          <span>Notes</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-neutral-300">
                          <input
                            type="checkbox"
                            checked={!!c.revisionCompleted}
                            onChange={() => handleToggleClassChecklist(c.id, 'revisionCompleted', c.revisionCompleted)}
                            className="rounded border-neutral-700 text-emerald-500 focus:ring-0 bg-neutral-800"
                          />
                          <span>Revision</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-neutral-300">
                          <input
                            type="checkbox"
                            checked={!!c.practiceCompleted}
                            onChange={() => handleToggleClassChecklist(c.id, 'practiceCompleted', c.practiceCompleted)}
                            className="rounded border-neutral-700 text-emerald-500 focus:ring-0 bg-neutral-800"
                          />
                          <span>Practice</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Habits Section */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-semibold text-neutral-200 flex items-center gap-1.5">
                  <Repeat className="h-4 w-4 text-amber-400" />
                  <span>Habits ({habits.filter(h => h.isCompletedToday || h.logCount).length}/{habits.length})</span>
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {habits.map(h => {
                  const isDone = (h as any).completed === 1 || !!h.isCompletedToday;
                  return (
                    <div
                      key={h.id}
                      onClick={() => handleToggleHabit(h.id, isDone ? 1 : 0)}
                      className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition ${
                        isDone ? 'bg-amber-950/20 border-amber-800/40 text-amber-200' : 'bg-neutral-900/40 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isDone ? <CheckCircle2 className="h-4 w-4 text-amber-400" /> : <Circle className="h-4 w-4 text-neutral-500" />}
                        <span className="text-xs font-medium">{h.name}</span>
                      </div>
                      <span className="text-[10px] text-neutral-500 font-mono">+{h.scoringWeight}pts</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Activities / Study Logs */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-semibold text-neutral-200 flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-purple-400" />
                  <span>Study & Focused Time Logs ({activities.length})</span>
                </h3>
              </div>
              {activities.length === 0 ? (
                <div className="rounded-lg border border-neutral-900 bg-neutral-900/30 p-3 text-xs text-neutral-500 text-center">
                  No study or focused activities logged for this day.
                </div>
              ) : (
                <div className="space-y-2">
                  {activities.map(a => (
                    <div key={a.id} className="flex items-center justify-between p-2.5 rounded-lg border border-neutral-800 bg-neutral-900/40 text-xs">
                      <div>
                        <div className="font-medium text-white">{a.title}</div>
                        {a.notes && <div className="text-neutral-500">{a.notes}</div>}
                      </div>
                      <div className="text-right">
                        <span className="font-semibold text-purple-400">{Math.floor(a.durationMinutes / 60)}h {a.durationMinutes % 60}m</span>
                        <div className="text-[10px] text-neutral-500 capitalize">{a.activityType}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="border-t border-neutral-800 pt-3 mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-neutral-800 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
