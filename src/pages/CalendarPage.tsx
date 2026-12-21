import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { DailyScore } from '../types';
import {
  Calendar as CalendarIcon, ChevronLeft, ChevronRight,
  Filter, CheckSquare, GraduationCap, Repeat, BookOpen
} from 'lucide-react';

interface CalendarPageProps {
  onSelectDate: (date: string) => void;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({ onSelectDate }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [scores, setScores] = useState<DailyScore[]>([]);
  const [filter, setFilter] = useState<'all' | 'study' | 'classes' | 'habits' | 'tasks'>('all');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  useEffect(() => {
    loadMonthScores();
  }, [year, month]);

  const loadMonthScores = async () => {
    try {
      const res = await api.getHeatmap(String(year));
      setScores(res);
    } catch (err) {
      console.error(err);
    }
  };

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Calendar cells calculation
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const scoreMap = new Map<string, DailyScore>();
  for (const s of scores) scoreMap.set(s.date, s);

  const daysArray: Array<{ dayNum: number; dateStr: string; isCurrentMonth: boolean }> = [];

  // Previous month padding
  const prevMonthDays = new Date(year, month, 0).getDate();
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    const dNum = prevMonthDays - i;
    const pDate = new Date(year, month - 1, dNum);
    daysArray.push({
      dayNum: dNum,
      dateStr: pDate.toISOString().split('T')[0],
      isCurrentMonth: false,
    });
  }

  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    const curDate = new Date(year, month, i);
    daysArray.push({
      dayNum: i,
      dateStr: curDate.toISOString().split('T')[0],
      isCurrentMonth: true,
    });
  }

  // Next month padding to fill grid
  const remaining = (7 - (daysArray.length % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    const nDate = new Date(year, month + 1, i);
    daysArray.push({
      dayNum: i,
      dateStr: nDate.toISOString().split('T')[0],
      isCurrentMonth: false,
    });
  }

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-emerald-400" />
            <span>Monthly Activity & Productivity Calendar</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Click any day to open its detailed breakdown, checklist and scores
          </p>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center gap-2 bg-neutral-900 px-3 py-1.5 rounded-xl border border-neutral-800 self-start sm:self-auto">
          <button
            onClick={prevMonth}
            className="p-1 text-neutral-400 hover:text-white rounded hover:bg-neutral-800 transition"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-bold text-xs text-white min-w-[130px] text-center">{monthName}</span>
          <button
            onClick={nextMonth}
            className="p-1 text-neutral-400 hover:text-white rounded hover:bg-neutral-800 transition"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-4">
        {/* Days of week header */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-neutral-400 pb-3 border-b border-neutral-800">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-2 pt-3">
          {daysArray.map((cell, idx) => {
            const sc = scoreMap.get(cell.dateStr);
            const scoreVal = sc ? sc.score : 0;
            const isToday = cell.dateStr === todayStr;

            return (
              <div
                key={idx}
                onClick={() => onSelectDate(cell.dateStr)}
                className={`min-h-[90px] rounded-xl border p-2 flex flex-col justify-between cursor-pointer transition hover:scale-[1.02] ${
                  cell.isCurrentMonth
                    ? isToday
                      ? 'border-emerald-500/80 bg-neutral-900 shadow-md shadow-emerald-950/20'
                      : 'border-neutral-800/80 bg-neutral-950/60 hover:border-neutral-700'
                    : 'border-transparent bg-neutral-950/20 opacity-30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${isToday ? 'text-emerald-400' : 'text-neutral-300'}`}>
                    {cell.dayNum}
                  </span>
                  {sc && sc.score > 0 && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                      sc.score >= 75 ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60' :
                      sc.score >= 50 ? 'bg-cyan-950 text-cyan-400 border border-cyan-800/60' :
                      'bg-neutral-800 text-neutral-400'
                    }`}>
                      {sc.score}%
                    </span>
                  )}
                </div>

                {/* Badges preview */}
                {sc && cell.isCurrentMonth && (
                  <div className="space-y-1 text-[10px] text-neutral-400 mt-1">
                    {sc.tasksCompleted > 0 && (
                      <div className="flex items-center gap-1 text-emerald-400">
                        <span>✓</span> <span>{sc.tasksCompleted} tasks</span>
                      </div>
                    )}
                    {sc.studyMinutes > 0 && (
                      <div className="flex items-center gap-1 text-purple-400">
                        <span>📚</span> <span>{Math.floor(sc.studyMinutes / 60)}h</span>
                      </div>
                    )}
                    {sc.classesCompleted > 0 && (
                      <div className="flex items-center gap-1 text-cyan-400">
                        <span>🎓</span> <span>{sc.classesCompleted} class</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
