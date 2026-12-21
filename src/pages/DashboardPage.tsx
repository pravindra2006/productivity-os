import React, { useState } from 'react';
import { DashboardData, DailyScore } from '../types';
import { MetricCard } from '../components/MetricCard';
import { ContributionGraph } from '../components/ContributionGraph';
import { api } from '../services/api';
import {
  Flame, Zap, BookOpen, CheckSquare, GraduationCap, Target,
  CheckCircle2, Circle, Clock, ArrowRight, AlertTriangle, Plus
} from 'lucide-react';

interface DashboardPageProps {
  data: DashboardData;
  onRefresh: () => void;
  onSelectDate: (date: string) => void;
  onNavigate: (page: string) => void;
  onOpenQuickAdd: (tab?: 'task' | 'habit' | 'class' | 'activity' | 'goal') => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  data,
  onRefresh,
  onSelectDate,
  onNavigate,
  onOpenQuickAdd,
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const score = data.scoreRow;
  const streaks = data.streaks;

  const handleToggleTask = async (taskId: string) => {
    try {
      await api.toggleTask(taskId);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleHabit = async (habitId: string, currentStatus?: number) => {
    try {
      await api.toggleHabit(habitId, data.today, currentStatus ? false : true);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const formatStudy = (mins: number) => {
    if (!mins) return '0h 0m';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m`;
  };

  // Average goal progress
  const avgGoalProgress = data.goals.length > 0
    ? Math.round(data.goals.reduce((acc, g) => acc + Math.min(100, Math.round((g.currentValue / (g.targetValue || 1)) * 100)), 0) / data.goals.length)
    : 0;

  return (
    <div className="space-y-6 pb-12">
      {/* 1. TOP METRIC CARDS */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6 sm:grid-cols-3">
        <MetricCard
          title="Current Streak"
          value={`${streaks.currentStreak}d`}
          subtitle={`Best: ${streaks.bestStreak} days`}
          icon={<Flame className="h-5 w-5 text-amber-400" />}
          trend={streaks.currentStreak > 0 ? 'Active 🔥' : undefined}
          color="amber"
          onClick={() => onNavigate('streaks')}
        />
        <MetricCard
          title="Today's Score"
          value={`${score.score}/100`}
          subtitle={`Raw: ${Math.round(score.rawScore)} pts`}
          icon={<Zap className="h-5 w-5 text-emerald-400" />}
          trend={score.score >= 75 ? 'Excellent' : score.score >= 50 ? 'Good' : undefined}
          color="emerald"
          onClick={() => onSelectDate(data.today)}
        />
        <MetricCard
          title="Study Time"
          value={formatStudy(score.studyMinutes)}
          subtitle={`Week: ${data.weekStudyHours}h`}
          icon={<BookOpen className="h-5 w-5 text-purple-400" />}
          color="purple"
          onClick={() => onNavigate('timer')}
        />
        <MetricCard
          title="Tasks Done"
          value={`${score.tasksCompleted}/${score.tasksTotal}`}
          subtitle={`${data.tasks.filter(t => t.status === 'TODO').length} remaining`}
          icon={<CheckSquare className="h-5 w-5 text-blue-400" />}
          color="blue"
          onClick={() => onNavigate('tasks')}
        />
        <MetricCard
          title="Classes Done"
          value={`${score.classesCompleted}/${score.classesTotal}`}
          subtitle={`${data.classes.length} scheduled`}
          icon={<GraduationCap className="h-5 w-5 text-cyan-400" />}
          color="cyan"
          onClick={() => onNavigate('classes')}
        />
        <MetricCard
          title="Goal Progress"
          value={`${avgGoalProgress}%`}
          subtitle={`${data.goals.length} active goals`}
          icon={<Target className="h-5 w-5 text-rose-400" />}
          color="rose"
          onClick={() => onNavigate('goals')}
        />
      </div>

      {/* 2. GITHUB-STYLE YEARLY CONTRIBUTION GRAPH */}
      <ContributionGraph
        data={data.heatmapRows}
        selectedYear={selectedYear}
        onYearChange={setSelectedYear}
        onSelectDate={onSelectDate}
      />

      {/* 3. TODAY'S PROGRESS & SCHEDULES */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Today's Tasks */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">Upcoming Tasks</h3>
            </div>
            <button
              onClick={() => onOpenQuickAdd('task')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          {data.tasks.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-500">
              No tasks scheduled for today.
            </div>
          ) : (
            <div className="space-y-2">
              {data.tasks.slice(0, 5).map(task => (
                <div
                  key={task.id}
                  className="flex items-center justify-between rounded-lg border border-neutral-800/80 bg-neutral-950/40 p-2.5 text-xs transition hover:border-neutral-700"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      onClick={() => handleToggleTask(task.id)}
                      className="text-neutral-500 hover:text-emerald-400 flex-shrink-0 transition"
                    >
                      {task.status === 'COMPLETED' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Circle className="h-4 w-4" />
                      )}
                    </button>
                    <span className={`truncate font-medium ${task.status === 'COMPLETED' ? 'line-through text-neutral-500' : 'text-neutral-200'}`}>
                      {task.title}
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold text-neutral-400 uppercase flex-shrink-0 ml-2">
                    {task.priority}
                  </span>
                </div>
              ))}
            </div>
          )}

          {data.tasks.length > 5 && (
            <button
              onClick={() => onNavigate('tasks')}
              className="mt-3 w-full text-center text-xs text-neutral-400 hover:text-white transition py-1"
            >
              View all {data.tasks.length} tasks →
            </button>
          )}
        </div>

        {/* Today's Classes */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">Upcoming Classes</h3>
            </div>
            <button
              onClick={() => onOpenQuickAdd('class')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          {data.classes.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-500">
              No online classes scheduled for today.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.classes.map(cls => (
                <div
                  key={cls.id}
                  className="rounded-lg border border-neutral-800/80 bg-neutral-950/40 p-3 text-xs space-y-1"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-semibold text-cyan-400">{cls.subject}</div>
                      <div className="font-medium text-white truncate">{cls.chapter || `Class #${cls.classNumber}`}</div>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 border border-neutral-700">
                      {cls.scheduledTime || '10:00'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-1">
                    <span>{cls.durationMinutes} mins</span>
                    <span className={cls.attended ? 'text-emerald-400 font-medium' : 'text-neutral-500'}>
                      {cls.attended ? '✓ Attended' : 'Pending'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={() => onNavigate('classes')}
            className="mt-3 w-full text-center text-xs text-neutral-400 hover:text-white transition py-1"
          >
            Manage courses & classes →
          </button>
        </div>

        {/* Today's Habits */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">Daily Habits</h3>
            </div>
            <button
              onClick={() => onOpenQuickAdd('habit')}
              className="text-xs text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          {data.habits.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-500">
              No habits configured yet.
            </div>
          ) : (
            <div className="space-y-2">
              {data.habits.slice(0, 6).map(h => {
                const isDone = !!h.isCompletedToday;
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
                    <span className="text-[10px] font-mono text-neutral-500 flex-shrink-0 ml-2">
                      +{h.scoringWeight}p
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <button
            onClick={() => onNavigate('habits')}
            className="mt-3 w-full text-center text-xs text-neutral-400 hover:text-white transition py-1"
          >
            View all habits & streaks →
          </button>
        </div>
      </div>

      {/* 4. WEEKLY SUMMARY CARD */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">7-Day Consistency</span>
          <h3 className="text-base font-bold text-white mt-1">
            Weekly Average Score: <span className="text-emerald-400">{data.weekAvgScore}/100</span>
          </h3>
          <p className="text-xs text-neutral-400 mt-0.5">
            You logged <span className="text-purple-300 font-semibold">{data.weekStudyHours} hours</span> of focused study over the last 7 days.
          </p>
        </div>
        <button
          onClick={() => onNavigate('reports')}
          className="flex items-center gap-2 rounded-lg bg-neutral-800 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-700 transition"
        >
          <span>Full Weekly & Monthly Reports</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
