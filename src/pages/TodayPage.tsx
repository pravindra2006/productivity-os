import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Task, ClassSession, Habit, RoutineItem, Activity, DailyScore } from '../types';
import {
  Sun, CheckSquare, GraduationCap, Repeat, Clock, Timer,
  CheckCircle2, Circle, Plus, ChevronLeft, ChevronRight, Play, Square, Award
} from 'lucide-react';

interface TodayPageProps {
  onRefreshAll: () => void;
  onOpenQuickAdd: (tab?: 'task' | 'habit' | 'class' | 'activity' | 'goal') => void;
}

export const TodayPage: React.FC<TodayPageProps> = ({
  onRefreshAll,
  onOpenQuickAdd,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState<DailyScore | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [routine, setRoutine] = useState<RoutineItem[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);

  // Mini active study timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [timerTitle, setTimerTitle] = useState('Deep Work Study Session');

  useEffect(() => {
    loadDateData(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    let interval: any = null;
    if (timerRunning) {
      interval = setInterval(() => {
        setSecondsElapsed(s => s + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);

  const loadDateData = async (date: string) => {
    try {
      setLoading(true);
      const res = await api.getDayDetail(date);
      setScore(res.score);
      setTasks(res.tasks);
      setClasses(res.classes);
      setHabits(res.habits);
      setRoutine(res.routine);
      setActivities(res.activities);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTask = async (taskId: string) => {
    try {
      await api.toggleTask(taskId);
      await loadDateData(selectedDate);
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleHabit = async (habitId: string, currentCompleted?: number) => {
    try {
      await api.toggleHabit(habitId, selectedDate, currentCompleted ? false : true);
      await loadDateData(selectedDate);
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleClass = async (classId: string, field: 'attended' | 'recordingWatched' | 'notesCompleted' | 'revisionCompleted' | 'practiceCompleted', curVal: number) => {
    try {
      await api.updateClassChecklist(classId, { [field]: !curVal });
      await loadDateData(selectedDate);
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleRoutine = async (routineId: string, curStatus?: string) => {
    try {
      const nextStatus = curStatus === 'COMPLETED' ? 'PLANNED' : 'COMPLETED';
      await api.toggleRoutineItem(routineId, selectedDate, nextStatus);
      await loadDateData(selectedDate);
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveTimer = async () => {
    if (secondsElapsed < 60) return;
    const durationMinutes = Math.round(secondsElapsed / 60);
    try {
      await api.createActivity({
        title: timerTitle,
        activityType: 'study',
        durationMinutes,
        date: selectedDate,
        startTime: `${selectedDate}T${new Date().toTimeString().slice(0, 5)}:00Z`,
      });
      setSecondsElapsed(0);
      setTimerRunning(false);
      await loadDateData(selectedDate);
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const changeDay = (offset: number) => {
    const cur = new Date(selectedDate);
    cur.setDate(cur.getDate() + offset);
    setSelectedDate(cur.toISOString().split('T')[0]);
  };

  const formattedDate = new Date(selectedDate).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  const formatTimerDigits = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Date Navigation & Daily Score Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-5 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Sun className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold text-white">{formattedDate}</h2>
              {isToday && (
                <span className="rounded-full bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-800/60 uppercase">
                  Today
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-400">Personal schedule, routine checkpoints & real-time productivity</p>
          </div>
        </div>

        {/* Date Selector & Score Badge */}
        <div className="flex items-center gap-3 self-end sm:self-auto">
          <div className="flex items-center bg-neutral-950 rounded-xl border border-neutral-800 p-1">
            <button
              onClick={() => changeDay(-1)}
              className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition"
              title="Previous Day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
              className="px-2.5 py-1 text-xs font-semibold text-neutral-200 hover:text-white"
            >
              Today
            </button>
            <button
              onClick={() => changeDay(1)}
              className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition"
              title="Next Day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="rounded-xl border border-emerald-800/50 bg-emerald-950/40 px-3.5 py-1.5 text-right">
            <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">Productivity Score</span>
            <div className="text-xl font-black text-white">{score?.score || 0}<span className="text-xs text-neutral-400 font-normal">/100</span></div>
          </div>
        </div>
      </div>

      {/* Focus Timer Widget */}
      <div className="rounded-xl border border-purple-900/40 bg-purple-950/20 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-purple-900/50 text-purple-300 border border-purple-700/50">
            <Timer className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-300">Live Study & Focus Stopwatch</span>
            <input
              type="text"
              value={timerTitle}
              onChange={e => setTimerTitle(e.target.value)}
              className="block bg-transparent text-sm font-bold text-white border-b border-purple-800/60 focus:outline-none focus:border-purple-400 mt-0.5"
            />
          </div>
        </div>

        <div className="flex items-center gap-4 self-end sm:self-auto">
          <span className="font-mono text-3xl font-extrabold text-white tracking-widest">
            {formatTimerDigits(secondsElapsed)}
          </span>
          <div className="flex items-center gap-2">
            {!timerRunning ? (
              <button
                onClick={() => setTimerRunning(true)}
                className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-500 transition"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Start</span>
              </button>
            ) : (
              <button
                onClick={() => setTimerRunning(false)}
                className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-amber-500 transition"
              >
                <span>Pause</span>
              </button>
            )}

            {secondsElapsed > 0 && (
              <button
                onClick={handleSaveTimer}
                className="flex items-center gap-1.5 rounded-lg bg-neutral-800 px-3 py-1.5 text-xs font-semibold text-emerald-400 border border-emerald-800/60 hover:bg-emerald-950/40 transition"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Log to Database</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Sections Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* SECTION 1: MORNING ROUTINE */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-400" />
              <span>Daily Routine Checkpoints</span>
            </h3>
            <span className="text-xs text-neutral-400">
              {routine.filter(r => r.logStatus === 'COMPLETED').length}/{routine.length} done
            </span>
          </div>

          {routine.length === 0 ? (
            <div className="py-6 text-center text-xs text-neutral-500">No routine items set.</div>
          ) : (
            <div className="space-y-2">
              {routine.map(r => {
                const isCompleted = r.logStatus === 'COMPLETED';
                return (
                  <div
                    key={r.id}
                    onClick={() => handleToggleRoutine(r.id, r.logStatus)}
                    className={`flex items-center justify-between rounded-lg border p-2.5 text-xs cursor-pointer transition ${
                      isCompleted
                        ? 'border-blue-900/50 bg-blue-950/20 text-blue-200'
                        : 'border-neutral-800/80 bg-neutral-950/40 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 text-blue-400" />
                      ) : (
                        <Circle className="h-4 w-4 text-neutral-500" />
                      )}
                      <div>
                        <div className={`font-medium ${isCompleted ? 'line-through text-neutral-400' : 'text-white'}`}>
                          {r.title}
                        </div>
                        <div className="text-[10px] text-neutral-500">
                          Planned: {r.plannedTime} ({r.plannedDurationMinutes}m)
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-semibold text-neutral-400">
                      {isCompleted ? '✓ Done' : 'Pending'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* SECTION 2: TASKS */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-emerald-400" />
              <span>Today's Tasks ({tasks.filter(t => t.status === 'COMPLETED').length}/{tasks.length})</span>
            </h3>
            <button
              onClick={() => onOpenQuickAdd('task')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          {tasks.length === 0 ? (
            <div className="py-6 text-center text-xs text-neutral-500">No tasks for this day.</div>
          ) : (
            <div className="space-y-2">
              {tasks.map(t => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-lg border border-neutral-800/80 bg-neutral-950/40 p-2.5 text-xs transition hover:border-neutral-700"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      onClick={() => handleToggleTask(t.id)}
                      className="text-neutral-500 hover:text-emerald-400 flex-shrink-0 transition"
                    >
                      {t.status === 'COMPLETED' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Circle className="h-4 w-4" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div className={`truncate font-medium ${t.status === 'COMPLETED' ? 'line-through text-neutral-500' : 'text-neutral-200'}`}>
                        {t.title}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-neutral-500 mt-0.5">
                        {t.scheduledTime && <span>🕒 {t.scheduledTime}</span>}
                        {t.estimatedDuration > 0 && <span>⏱️ {t.estimatedDuration}m</span>}
                      </div>
                    </div>
                  </div>
                  <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${
                    t.priority === 'URGENT' ? 'bg-rose-950 text-rose-400 border-rose-900' :
                    t.priority === 'HIGH' ? 'bg-amber-950 text-amber-400 border-amber-900' :
                    'bg-neutral-800 text-neutral-300 border-neutral-700'
                  }`}>
                    {t.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION 3: ONLINE CLASSES */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-cyan-400" />
              <span>Online Classes Scheduled</span>
            </h3>
            <button
              onClick={() => onOpenQuickAdd('class')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          {classes.length === 0 ? (
            <div className="py-6 text-center text-xs text-neutral-500">No classes scheduled for this day.</div>
          ) : (
            <div className="space-y-3">
              {classes.map(c => (
                <div key={c.id} className="rounded-xl border border-neutral-800/80 bg-neutral-950/40 p-3 text-xs space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-semibold text-cyan-400">{c.subject}</span>
                      <div className="text-sm font-bold text-white mt-0.5">{c.chapter || `Class #${c.classNumber}`}</div>
                      {c.teacher && <div className="text-[11px] text-neutral-400">Teacher: {c.teacher}</div>}
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded font-medium border bg-neutral-800 text-neutral-300 border-neutral-700">
                      {c.scheduledTime || '10:00'} ({c.durationMinutes}m)
                    </span>
                  </div>

                  {/* 5-item Checklist */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-neutral-800/80 text-[11px]">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!c.attended}
                        onChange={() => handleToggleClass(c.id, 'attended', c.attended)}
                        className="rounded border-neutral-700 text-cyan-500 focus:ring-0 bg-neutral-800"
                      />
                      <span>Attended</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!c.recordingWatched}
                        onChange={() => handleToggleClass(c.id, 'recordingWatched', c.recordingWatched)}
                        className="rounded border-neutral-700 text-cyan-500 focus:ring-0 bg-neutral-800"
                      />
                      <span>Recorded</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!c.notesCompleted}
                        onChange={() => handleToggleClass(c.id, 'notesCompleted', c.notesCompleted)}
                        className="rounded border-neutral-700 text-cyan-500 focus:ring-0 bg-neutral-800"
                      />
                      <span>Notes</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!c.revisionCompleted}
                        onChange={() => handleToggleClass(c.id, 'revisionCompleted', c.revisionCompleted)}
                        className="rounded border-neutral-700 text-cyan-500 focus:ring-0 bg-neutral-800"
                      />
                      <span>Revision</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!c.practiceCompleted}
                        onChange={() => handleToggleClass(c.id, 'practiceCompleted', c.practiceCompleted)}
                        className="rounded border-neutral-700 text-cyan-500 focus:ring-0 bg-neutral-800"
                      />
                      <span>Practice</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION 4: HABITS */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Repeat className="h-4 w-4 text-amber-400" />
              <span>Habits ({habits.filter(h => (h as any).completed === 1 || h.isCompletedToday).length}/{habits.length})</span>
            </h3>
            <button
              onClick={() => onOpenQuickAdd('habit')}
              className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {habits.map(h => {
              const isDone = (h as any).completed === 1 || !!h.isCompletedToday;
              return (
                <div
                  key={h.id}
                  onClick={() => handleToggleHabit(h.id, isDone ? 1 : 0)}
                  className={`flex items-center justify-between rounded-lg border p-2.5 text-xs cursor-pointer transition ${
                    isDone
                      ? 'border-amber-800/40 bg-amber-950/20 text-amber-200'
                      : 'border-neutral-800/80 bg-neutral-950/40 text-neutral-300 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 text-amber-400 flex-shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-neutral-500 flex-shrink-0" />
                    )}
                    <span className="truncate font-medium">{h.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-neutral-500 flex-shrink-0 ml-1">
                    +{h.scoringWeight}p
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
