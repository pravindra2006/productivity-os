import React, { useState } from 'react';
import { DailyScore } from '../types';
import { ChevronLeft, ChevronRight, Calendar, Info } from 'lucide-react';

interface ContributionGraphProps {
  data: DailyScore[];
  selectedYear: number;
  onYearChange: (year: number) => void;
  onSelectDate: (date: string) => void;
}

export const ContributionGraph: React.FC<ContributionGraphProps> = ({
  data,
  selectedYear,
  onYearChange,
  onSelectDate,
}) => {
  const [hoveredDay, setHoveredDay] = useState<{
    date: string;
    score: number;
    tasksCompleted: number;
    tasksTotal: number;
    studyMinutes: number;
    classesCompleted: number;
    classesTotal: number;
    habitsCompleted: number;
    habitsTotal: number;
    x: number;
    y: number;
  } | null>(null);

  // Map data by date string
  const scoreMap = new Map<string, DailyScore>();
  for (const item of data) {
    scoreMap.set(item.date, item);
  }

  // Generate all days of the year
  const startOfYear = new Date(selectedYear, 0, 1);
  const endOfYear = new Date(selectedYear, 11, 31);
  
  // Pad start to Sunday/Monday
  const startDayOfWeek = startOfYear.getDay(); // 0 is Sunday
  
  // Create week columns
  const weeks: Array<Array<{ date: string; dateObj: Date; inYear: boolean }>> = [];
  let currentWeek: Array<{ date: string; dateObj: Date; inYear: boolean }> = [];

  // Pad beginning of first week
  for (let i = 0; i < startDayOfWeek; i++) {
    const padDate = new Date(selectedYear, 0, 1 - (startDayOfWeek - i));
    const padStr = padDate.toISOString().split('T')[0];
    currentWeek.push({ date: padStr, dateObj: padDate, inYear: false });
  }

  // Iterate all days of selected year
  const cur = new Date(startOfYear);
  while (cur <= endOfYear) {
    const dateStr = cur.toISOString().split('T')[0];
    currentWeek.push({ date: dateStr, dateObj: new Date(cur), inYear: true });

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    cur.setDate(cur.getDate() + 1);
  }

  // Pad end of last week
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) {
      const padDate = new Date(cur);
      const padStr = padDate.toISOString().split('T')[0];
      currentWeek.push({ date: padStr, dateObj: padDate, inYear: false });
      cur.setDate(cur.getDate() + 1);
    }
    weeks.push(currentWeek);
  }

  // Calculate intensity color
  const getColorClass = (score: number, inYear: boolean) => {
    if (!inYear) return 'bg-neutral-900/30 border-transparent';
    if (score === 0) return 'bg-neutral-900 border-neutral-800 hover:border-neutral-600';
    if (score <= 25) return 'bg-emerald-950/80 border-emerald-900/60 hover:border-emerald-700';
    if (score <= 50) return 'bg-emerald-800/80 border-emerald-700/70 hover:border-emerald-500';
    if (score <= 75) return 'bg-emerald-600 border-emerald-500 hover:border-emerald-400';
    return 'bg-emerald-400 border-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.3)] hover:bg-emerald-300';
  };

  const formatStudy = (mins: number) => {
    if (!mins) return '0m';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  // Month label indicators for week columns
  const monthLabels: Array<{ name: string; colIndex: number }> = [];
  let lastMonth = -1;
  weeks.forEach((week, index) => {
    const firstInYear = week.find(d => d.inYear);
    if (firstInYear) {
      const month = firstInYear.dateObj.getMonth();
      if (month !== lastMonth) {
        monthLabels.push({
          name: firstInYear.dateObj.toLocaleString('default', { month: 'short' }),
          colIndex: index,
        });
        lastMonth = month;
      }
    }
  });

  return (
    <div className="relative rounded-xl border border-neutral-800 bg-neutral-900/70 p-6 backdrop-blur">
      {/* Header with year selection & title */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-white tracking-wide">
              Productivity Contribution Heatmap
            </h3>
            <span className="rounded-full bg-emerald-950/80 px-2 py-0.5 text-xs font-medium text-emerald-400 border border-emerald-800/60">
              GitHub Style
            </span>
          </div>
          <p className="mt-1 text-xs text-neutral-400">
            Every square represents a day. Color intensity reflects calculated productivity score (0–100).
          </p>
        </div>

        {/* Year Selector */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-neutral-950 px-2 py-1 rounded-lg border border-neutral-800">
          <button
            onClick={() => onYearChange(selectedYear - 1)}
            className="p-1 text-neutral-400 hover:text-white transition rounded hover:bg-neutral-800"
            title="Previous Year"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 text-sm font-semibold text-neutral-200">{selectedYear}</span>
          <button
            onClick={() => onYearChange(selectedYear + 1)}
            className="p-1 text-neutral-400 hover:text-white transition rounded hover:bg-neutral-800"
            title="Next Year"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Heatmap Grid Container */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[760px]">
          {/* Month labels */}
          <div className="flex text-[11px] font-medium text-neutral-400 pl-8 mb-2 h-4 relative">
            {monthLabels.map(m => (
              <span
                key={`${m.name}-${m.colIndex}`}
                className="absolute"
                style={{ left: `${m.colIndex * 14 + 32}px` }}
              >
                {m.name}
              </span>
            ))}
          </div>

          <div className="flex gap-1.5">
            {/* Weekday labels */}
            <div className="flex flex-col justify-between text-[9px] font-medium text-neutral-500 pr-2 pt-1 h-[94px]">
              <span>Sun</span>
              <span>Tue</span>
              <span>Thu</span>
              <span>Sat</span>
            </div>

            {/* Weeks Columns */}
            <div className="flex gap-1">
              {weeks.map((week, wIndex) => (
                <div key={wIndex} className="flex flex-col gap-1">
                  {week.map(day => {
                    const record = scoreMap.get(day.date);
                    const score = record ? record.score : 0;
                    const colorClass = getColorClass(score, day.inYear);

                    return (
                      <button
                        key={day.date}
                        disabled={!day.inYear}
                        onClick={() => day.inYear && onSelectDate(day.date)}
                        onMouseEnter={e => {
                          if (!day.inYear) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHoveredDay({
                            date: day.date,
                            score,
                            tasksCompleted: record ? record.tasksCompleted : 0,
                            tasksTotal: record ? record.tasksTotal : 0,
                            studyMinutes: record ? record.studyMinutes : 0,
                            classesCompleted: record ? record.classesCompleted : 0,
                            classesTotal: record ? record.classesTotal : 0,
                            habitsCompleted: record ? record.habitsCompleted : 0,
                            habitsTotal: record ? record.habitsTotal : 0,
                            x: rect.left + rect.width / 2,
                            y: rect.top,
                          });
                        }}
                        onMouseLeave={() => setHoveredDay(null)}
                        className={`h-3 w-3 rounded-sm border transition-all duration-150 ${colorClass} ${
                          day.inYear ? 'cursor-pointer hover:scale-125 hover:z-20' : 'cursor-default opacity-20'
                        }`}
                        aria-label={`${day.date}: score ${score}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend & Summary Footer */}
      <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-neutral-800/80 pt-3 text-xs text-neutral-400">
        <div className="flex items-center gap-1.5 text-neutral-400">
          <Info className="h-3.5 w-3.5 text-emerald-400" />
          <span>Click any square to view or edit full activity for that day</span>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <span className="text-[11px] text-neutral-500">Less</span>
          <div className="flex gap-1">
            <span className="h-3 w-3 rounded-sm border border-neutral-800 bg-neutral-900" title="0 (No activity)" />
            <span className="h-3 w-3 rounded-sm border border-emerald-900/60 bg-emerald-950/80" title="1–25 (Low)" />
            <span className="h-3 w-3 rounded-sm border border-emerald-700/70 bg-emerald-800/80" title="26–50 (Moderate)" />
            <span className="h-3 w-3 rounded-sm border border-emerald-500 bg-emerald-600" title="51–75 (Good)" />
            <span className="h-3 w-3 rounded-sm border border-emerald-300 bg-emerald-400" title="76–100 (Excellent)" />
          </div>
          <span className="text-[11px] text-neutral-500">More</span>
        </div>
      </div>

      {/* Floating Tooltip */}
      {hoveredDay && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg border border-neutral-700 bg-neutral-950/95 px-3 py-2 text-xs shadow-xl backdrop-blur"
          style={{
            left: `${hoveredDay.x}px`,
            top: `${hoveredDay.y - 8}px`,
          }}
        >
          <div className="font-semibold text-white mb-1">
            {new Date(hoveredDay.date).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-neutral-300">
            <div className="flex items-center gap-1">
              <span className="text-neutral-500">Score:</span>
              <span className="font-bold text-emerald-400">{hoveredDay.score}/100</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-neutral-500">Study:</span>
              <span className="font-medium text-white">{formatStudy(hoveredDay.studyMinutes)}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-neutral-500">Tasks:</span>
              <span className="font-medium text-white">{hoveredDay.tasksCompleted}/{hoveredDay.tasksTotal}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-neutral-500">Classes:</span>
              <span className="font-medium text-white">{hoveredDay.classesCompleted}/{hoveredDay.classesTotal}</span>
            </div>
            <div className="flex items-center gap-1 col-span-2">
              <span className="text-neutral-500">Habits:</span>
              <span className="font-medium text-white">{hoveredDay.habitsCompleted}/{hoveredDay.habitsTotal}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
