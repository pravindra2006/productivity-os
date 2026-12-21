import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Activity, ActivityType } from '../types';
import {
  Timer, Play, Pause, RotateCcw, Plus, Trash2,
  Clock, CheckCircle, PieChart, BarChart2
} from 'lucide-react';

interface TimerPageProps {
  onRefreshAll: () => void;
}

export const TimerPage: React.FC<TimerPageProps> = ({ onRefreshAll }) => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [sessionTitle, setSessionTitle] = useState('Focused Study Block');
  const [sessionType, setSessionType] = useState<ActivityType>('study');
  const [sessionNotes, setSessionNotes] = useState('');
  const [mode, setMode] = useState<'stopwatch' | 'pomodoro'>('stopwatch');
  const [pomodoroTarget, setPomodoroTarget] = useState(25 * 60);

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadActivities();
  }, []);

  useEffect(() => {
    let interval: any = null;
    if (isActive) {
      interval = setInterval(() => {
        setSeconds(s => s + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isActive]);

  const loadActivities = async () => {
    try {
      const res = await api.getActivities(todayStr);
      setActivities(res);
    } catch (err) {
      console.error(err);
    }
  };

  const handleReset = () => {
    setIsActive(false);
    setSeconds(0);
  };

  const handleSaveSession = async () => {
    if (seconds < 60) {
      alert('Session must be at least 1 minute long to save.');
      return;
    }
    const durationMinutes = Math.round(seconds / 60);
    try {
      await api.createActivity({
        title: sessionTitle.trim(),
        activityType: sessionType,
        durationMinutes,
        date: todayStr,
        startTime: `${todayStr}T${new Date().toTimeString().slice(0, 5)}:00Z`,
        notes: sessionNotes.trim() || undefined,
      });
      handleReset();
      setSessionNotes('');
      await loadActivities();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteActivity = async (id: string) => {
    try {
      await api.deleteActivity(id);
      await loadActivities();
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  const formatDigits = (totalSec: number) => {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Time calculations
  const totalMinutesToday = activities.reduce((a, b) => a + Number(b.durationMinutes || 0), 0);
  const studyMinutes = activities.filter(a => a.activityType === 'study').reduce((a, b) => a + Number(b.durationMinutes || 0), 0);
  const classMinutes = activities.filter(a => a.activityType === 'class').reduce((a, b) => a + Number(b.durationMinutes || 0), 0);
  const projectMinutes = activities.filter(a => a.activityType === 'project').reduce((a, b) => a + Number(b.durationMinutes || 0), 0);
  const personalMinutes = activities.filter(a => a.activityType === 'personal').reduce((a, b) => a + Number(b.durationMinutes || 0), 0);

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="border-b border-neutral-800 pb-5">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Timer className="h-5 w-5 text-purple-400" />
          <span>Productive Time Tracker & Focus Engine</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-1">
          Stopwatch & Pomodoro timer logged directly into your local database
        </p>
      </div>

      {/* Main Timer Display */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-8 flex flex-col items-center justify-center text-center space-y-6">
          <div className="flex gap-2 bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs">
            <button
              onClick={() => { setMode('stopwatch'); handleReset(); }}
              className={`px-3 py-1 rounded-lg transition ${mode === 'stopwatch' ? 'bg-purple-600 text-white font-semibold' : 'text-neutral-400'}`}
            >
              Stopwatch
            </button>
            <button
              onClick={() => { setMode('pomodoro'); handleReset(); }}
              className={`px-3 py-1 rounded-lg transition ${mode === 'pomodoro' ? 'bg-purple-600 text-white font-semibold' : 'text-neutral-400'}`}
            >
              Pomodoro (25m)
            </button>
          </div>

          {/* Large Clock Display */}
          <div className="py-4 font-mono text-6xl sm:text-7xl font-black text-white tracking-widest drop-shadow-[0_0_20px_rgba(168,85,247,0.3)]">
            {formatDigits(seconds)}
          </div>

          {/* Session Details Inputs */}
          <div className="w-full max-w-md space-y-3">
            <input
              type="text"
              placeholder="Session Title..."
              value={sessionTitle}
              onChange={e => setSessionTitle(e.target.value)}
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2 text-sm text-center text-white font-medium focus:border-purple-500 focus:outline-none"
            />
            <div className="flex justify-center gap-2">
              {(['study', 'class', 'project', 'personal'] as ActivityType[]).map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSessionType(type)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize border transition ${
                    sessionType === type
                      ? 'bg-purple-950 text-purple-300 border-purple-700'
                      : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3 pt-2">
            {!isActive ? (
              <button
                onClick={() => setIsActive(true)}
                className="flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-purple-950 hover:bg-purple-500 transition"
              >
                <Play className="h-4 w-4" />
                <span>Start Session</span>
              </button>
            ) : (
              <button
                onClick={() => setIsActive(false)}
                className="flex items-center gap-2 rounded-xl bg-amber-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-amber-500 transition"
              >
                <Pause className="h-4 w-4" />
                <span>Pause</span>
              </button>
            )}

            <button
              onClick={handleReset}
              className="rounded-xl border border-neutral-800 bg-neutral-950 p-2.5 text-neutral-400 hover:text-white transition"
              title="Reset Timer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            {seconds > 0 && (
              <button
                onClick={handleSaveSession}
                className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow hover:bg-emerald-500 transition"
              >
                ✓ Save to Database
              </button>
            )}
          </div>
        </div>

        {/* Today's Distribution Stats */}
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <PieChart className="h-4 w-4 text-purple-400" />
            <span>Today's Time Distribution</span>
          </h3>

          <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-950/60">
            <span className="text-xs text-neutral-400 uppercase font-semibold">Total Productive Time</span>
            <div className="text-3xl font-extrabold text-white mt-0.5">
              {Math.floor(totalMinutesToday / 60)}h {totalMinutesToday % 60}m
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between p-2 rounded-lg bg-neutral-950/40 border border-neutral-800/80">
              <span className="text-neutral-400">📚 Self Study:</span>
              <span className="font-bold text-purple-400">{Math.floor(studyMinutes / 60)}h {studyMinutes % 60}m</span>
            </div>
            <div className="flex justify-between p-2 rounded-lg bg-neutral-950/40 border border-neutral-800/80">
              <span className="text-neutral-400">🎓 Online Classes:</span>
              <span className="font-bold text-cyan-400">{Math.floor(classMinutes / 60)}h {classMinutes % 60}m</span>
            </div>
            <div className="flex justify-between p-2 rounded-lg bg-neutral-950/40 border border-neutral-800/80">
              <span className="text-neutral-400">💻 Projects & Code:</span>
              <span className="font-bold text-emerald-400">{Math.floor(projectMinutes / 60)}h {projectMinutes % 60}m</span>
            </div>
            <div className="flex justify-between p-2 rounded-lg bg-neutral-950/40 border border-neutral-800/80">
              <span className="text-neutral-400">👤 Personal Work:</span>
              <span className="font-bold text-neutral-300">{Math.floor(personalMinutes / 60)}h {personalMinutes % 60}m</span>
            </div>
          </div>
        </div>
      </div>

      {/* Logged Sessions List */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-3">
        <h3 className="text-sm font-bold text-white">Today's Logged Sessions ({activities.length})</h3>
        {activities.length === 0 ? (
          <div className="py-6 text-center text-xs text-neutral-500">
            No activities logged yet today. Start the timer above!
          </div>
        ) : (
          <div className="space-y-2">
            {activities.map(act => (
              <div
                key={act.id}
                className="flex items-center justify-between rounded-lg border border-neutral-800/80 bg-neutral-950/40 p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">{act.title}</div>
                  <div className="text-[10px] text-neutral-500 capitalize">
                    {act.activityType} • {act.startTime?.slice(11, 16)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-purple-400 text-sm">
                    {Math.floor(act.durationMinutes / 60)}h {act.durationMinutes % 60}m
                  </span>
                  <button
                    onClick={() => handleDeleteActivity(act.id)}
                    className="p-1 text-neutral-500 hover:text-rose-400 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
