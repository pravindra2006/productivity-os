import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  BarChart3, Calendar, Download, Printer, ArrowUpRight,
  ArrowDownRight, Sparkles, Award, TrendingUp, CheckCircle2
} from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const [reportType, setReportType] = useState<'weekly' | 'monthly' | 'yearly'>('weekly');
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));

  const [weeklyData, setWeeklyData] = useState<any>(null);
  const [monthlyData, setMonthlyData] = useState<any>(null);
  const [yearlyData, setYearlyData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActiveReport();
  }, [reportType, weekOffset, selectedMonth, selectedYear]);

  const loadActiveReport = async () => {
    try {
      setLoading(true);
      if (reportType === 'weekly') {
        const res = await api.getWeeklyReport(weekOffset);
        setWeeklyData(res);
      } else if (reportType === 'monthly') {
        const res = await api.getMonthlyReport(selectedMonth);
        setMonthlyData(res);
      } else if (reportType === 'yearly') {
        const res = await api.getYearlyReport(selectedYear);
        setYearlyData(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-emerald-400" />
            <span>Productivity Analytics & Progress Reports</span>
          </h2>
          <p className="text-xs text-neutral-400 mt-1">
            Weekly reviews, month-over-month performance diffs, and multi-year consistency trends
          </p>
        </div>

        {/* Export & Print actions */}
        <div className="flex items-center gap-2 self-start sm:self-auto no-print">
          <button
            onClick={handlePrintPdf}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-200 hover:text-white hover:bg-neutral-800 transition"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / PDF</span>
          </button>
          <a
            href="/api/export/csv?table=daily_scores"
            download
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-emerald-500 transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </a>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl bg-neutral-900/60 p-1 border border-neutral-800 text-xs font-medium w-full sm:w-80 no-print">
        <button
          onClick={() => setReportType('weekly')}
          className={`flex-1 py-1.5 rounded-lg transition ${
            reportType === 'weekly' ? 'bg-neutral-800 text-emerald-300 font-semibold' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Weekly Report
        </button>
        <button
          onClick={() => setReportType('monthly')}
          className={`flex-1 py-1.5 rounded-lg transition ${
            reportType === 'monthly' ? 'bg-neutral-800 text-emerald-300 font-semibold' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Monthly Report
        </button>
        <button
          onClick={() => setReportType('yearly')}
          className={`flex-1 py-1.5 rounded-lg transition ${
            reportType === 'yearly' ? 'bg-neutral-800 text-emerald-300 font-semibold' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Yearly Report
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-neutral-400">Compiling progress reports...</div>
      ) : (
        <>
          {/* 1. WEEKLY REPORT */}
          {reportType === 'weekly' && weeklyData && (
            <div className="space-y-6">
              {/* Range Navigation */}
              <div className="flex items-center justify-between text-xs text-neutral-400 no-print">
                <button
                  onClick={() => setWeekOffset(w => w + 1)}
                  className="rounded px-2.5 py-1 bg-neutral-900 border border-neutral-800 hover:text-white"
                >
                  ← Older Week
                </button>
                <span className="font-bold text-white text-sm">
                  {weeklyData.startDate} — {weeklyData.endDate}
                </span>
                <button
                  disabled={weekOffset === 0}
                  onClick={() => setWeekOffset(w => Math.max(0, w - 1))}
                  className="rounded px-2.5 py-1 bg-neutral-900 border border-neutral-800 hover:text-white disabled:opacity-30"
                >
                  Newer Week →
                </button>
              </div>

              {/* Natural Language AI / Rules Insights Banner */}
              {weeklyData.insights?.length > 0 && (
                <div className="rounded-xl border border-emerald-900/40 bg-emerald-950/20 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="h-4 w-4" />
                    <span>Weekly Performance Highlights & Summary</span>
                  </div>
                  <ul className="space-y-1 text-xs text-neutral-200">
                    {weeklyData.insights.map((ins: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>{ins}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Weekly Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Average Daily Score</span>
                  <div className="text-2xl font-bold text-emerald-400 mt-1">{weeklyData.avgScore}/100</div>
                  <span className="text-[11px] text-neutral-500">Across 7 tracked days</span>
                </div>
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Study Logged</span>
                  <div className="text-2xl font-bold text-purple-400 mt-1">{weeklyData.studyHours}h</div>
                  <span className="text-[11px] text-neutral-500">Dedicated focus blocks</span>
                </div>
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Task Completion Rate</span>
                  <div className="text-2xl font-bold text-blue-400 mt-1">{weeklyData.taskCompletionRate}%</div>
                  <span className="text-[11px] text-neutral-500">{weeklyData.tasksCompleted}/{weeklyData.tasksTotal} planned tasks</span>
                </div>
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Classes Completed</span>
                  <div className="text-2xl font-bold text-cyan-400 mt-1">{weeklyData.classesCompleted}</div>
                  <span className="text-[11px] text-neutral-500">Out of {weeklyData.classesTotal} scheduled</span>
                </div>
              </div>

              {/* Daily Breakdown Bars */}
              <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-4">
                <h3 className="text-sm font-bold text-white">Daily Productivity Progression</h3>
                <div className="grid grid-cols-7 gap-2 text-center text-xs">
                  {weeklyData.days?.map((d: any) => {
                    const dName = new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' });
                    return (
                      <div key={d.date} className="flex flex-col items-center gap-2">
                        <div className="text-[11px] font-semibold text-neutral-400">{dName}</div>
                        <div className="h-32 w-8 rounded-lg bg-neutral-950 flex flex-col justify-end p-1 border border-neutral-800">
                          <div
                            className="w-full rounded-md bg-gradient-to-t from-emerald-600 to-teal-400 transition-all duration-300"
                            style={{ height: `${Math.max(5, d.score)}%` }}
                          />
                        </div>
                        <div className="font-mono text-xs font-bold text-emerald-400">{d.score}%</div>
                        <div className="text-[10px] text-neutral-500">{Math.floor(d.studyMinutes / 60)}h study</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 2. MONTHLY REPORT */}
          {reportType === 'monthly' && monthlyData && (
            <div className="space-y-6">
              <div className="flex items-center justify-between text-xs text-neutral-400 no-print">
                <span className="text-sm font-bold text-white">Month: {monthlyData.month}</span>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                  className="rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs text-white"
                />
              </div>

              {/* Month-over-Month Comparison Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Average Score</span>
                  <div className="text-2xl font-bold text-white mt-1">{monthlyData.curAvgScore}/100</div>
                  <div className="flex items-center gap-1 text-[11px] mt-1 font-semibold">
                    {monthlyData.scoreDiff >= 0 ? (
                      <span className="text-emerald-400 flex items-center">
                        <ArrowUpRight className="h-3.5 w-3.5" /> +{monthlyData.scoreDiff}% vs last mo
                      </span>
                    ) : (
                      <span className="text-rose-400 flex items-center">
                        <ArrowDownRight className="h-3.5 w-3.5" /> {monthlyData.scoreDiff}% vs last mo
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Total Study Hours</span>
                  <div className="text-2xl font-bold text-purple-400 mt-1">{monthlyData.curStudyHours}h</div>
                  <div className="flex items-center gap-1 text-[11px] mt-1 font-semibold">
                    {monthlyData.studyDiff >= 0 ? (
                      <span className="text-emerald-400 flex items-center">
                        <ArrowUpRight className="h-3.5 w-3.5" /> +{monthlyData.studyDiff}% vs last mo
                      </span>
                    ) : (
                      <span className="text-rose-400 flex items-center">
                        <ArrowDownRight className="h-3.5 w-3.5" /> {monthlyData.studyDiff}% vs last mo
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Classes Completed</span>
                  <div className="text-2xl font-bold text-cyan-400 mt-1">{monthlyData.curClasses}</div>
                  <div className="flex items-center gap-1 text-[11px] mt-1 font-semibold">
                    {monthlyData.classDiff >= 0 ? (
                      <span className="text-emerald-400 flex items-center">
                        <ArrowUpRight className="h-3.5 w-3.5" /> +{monthlyData.classDiff}%
                      </span>
                    ) : (
                      <span className="text-rose-400 flex items-center">
                        <ArrowDownRight className="h-3.5 w-3.5" /> {monthlyData.classDiff}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Habits Checked</span>
                  <div className="text-2xl font-bold text-amber-400 mt-1">{monthlyData.curHabits}</div>
                  <div className="flex items-center gap-1 text-[11px] mt-1 font-semibold">
                    {monthlyData.habitDiff >= 0 ? (
                      <span className="text-emerald-400 flex items-center">
                        <ArrowUpRight className="h-3.5 w-3.5" /> +{monthlyData.habitDiff}%
                      </span>
                    ) : (
                      <span className="text-rose-400 flex items-center">
                        <ArrowDownRight className="h-3.5 w-3.5" /> {monthlyData.habitDiff}%
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Best & Worst Day */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {monthlyData.bestDay && (
                  <div className="rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-4">
                    <span className="text-xs uppercase font-bold text-emerald-400">🌟 Most Productive Day</span>
                    <div className="text-lg font-bold text-white mt-1">{monthlyData.bestDay.date}</div>
                    <div className="text-xs text-neutral-300 mt-0.5">
                      Score: {monthlyData.bestDay.score}/100 • Study: {Math.floor(monthlyData.bestDay.studyMinutes / 60)}h {monthlyData.bestDay.studyMinutes % 60}m
                    </div>
                  </div>
                )}
                {monthlyData.worstDay && (
                  <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                    <span className="text-xs uppercase font-bold text-neutral-400">Lowest Activity Day</span>
                    <div className="text-lg font-bold text-white mt-1">{monthlyData.worstDay.date}</div>
                    <div className="text-xs text-neutral-400 mt-0.5">
                      Score: {monthlyData.worstDay.score}/100 • Rest/Off day
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. YEARLY REPORT */}
          {reportType === 'yearly' && yearlyData && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Productive Days</span>
                  <div className="text-2xl font-bold text-emerald-400 mt-1">{yearlyData.totalProductiveDays}</div>
                  <span className="text-[11px] text-neutral-500">Days with score ≥ 25%</span>
                </div>
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Total Study Hours</span>
                  <div className="text-2xl font-bold text-purple-400 mt-1">{yearlyData.totalStudyHours}h</div>
                  <span className="text-[11px] text-neutral-500">Across entire year</span>
                </div>
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Tasks Completed</span>
                  <div className="text-2xl font-bold text-blue-400 mt-1">{yearlyData.totalTasks}</div>
                  <span className="text-[11px] text-neutral-500">Total verified tasks</span>
                </div>
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <span className="text-xs text-neutral-400 uppercase font-semibold">Classes Completed</span>
                  <div className="text-2xl font-bold text-cyan-400 mt-1">{yearlyData.totalClasses}</div>
                  <span className="text-[11px] text-neutral-500">Lectures finished</span>
                </div>
              </div>

              {yearlyData.mostProductiveMonth && (
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-neutral-400 uppercase font-semibold">Most Productive Month</span>
                    <div className="text-xl font-bold text-white mt-0.5">{yearlyData.mostProductiveMonth}</div>
                  </div>
                  <span className="text-sm font-bold text-emerald-400">
                    Average: {yearlyData.bestMonthAvg}/100
                  </span>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
