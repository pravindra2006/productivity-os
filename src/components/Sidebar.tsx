import React from 'react';
import {
  LayoutDashboard, Sun, CheckSquare, Repeat, GraduationCap,
  Clock, Timer, Calendar, Target, Flame, AlertCircle,
  BarChart3, Sliders, Settings, HardDrive, ShieldCheck
} from 'lucide-react';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  todayScore?: number;
  currentStreak?: number;
  backlogCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  todayScore = 0,
  currentStreak = 0,
  backlogCount = 0,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'today', label: 'Today', icon: Sun },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'habits', label: 'Habits', icon: Repeat },
    { id: 'classes', label: 'Online Classes', icon: GraduationCap },
    { id: 'routine', label: 'Daily Routine', icon: Clock },
    { id: 'timer', label: 'Time Tracker', icon: Timer },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'goals', label: 'Goals', icon: Target },
    { id: 'streaks', label: 'Streaks', icon: Flame },
    { id: 'backlog', label: 'Backlog', icon: AlertCircle, badge: backlogCount },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'admin', label: 'Admin Panel', icon: Sliders },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 flex-shrink-0 border-r border-neutral-800/80 bg-neutral-950 flex flex-col justify-between h-screen sticky top-0 overflow-y-auto z-30 select-none">
      <div>
        {/* App Branding */}
        <div className="p-5 border-b border-neutral-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 shadow-md shadow-emerald-950 text-white font-bold text-lg">
              ⚡
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
                <span>Productivity OS</span>
                <span className="rounded bg-emerald-950/80 px-1 py-0.2 text-[9px] font-semibold text-emerald-400 border border-emerald-800/60">
                  OMARCHY
                </span>
              </h1>
              <p className="text-[10px] text-neutral-400 font-mono">Personal Life & Study System</p>
            </div>
          </div>
        </div>

        {/* Live Quick Status Pill */}
        <div className="mx-3 my-3 p-2.5 rounded-xl border border-neutral-800 bg-neutral-900/60 text-xs flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-neutral-400 font-medium text-[11px]">Today:</span>
            <span className="font-bold text-emerald-400">{todayScore}%</span>
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            <span>🔥</span>
            <span className="font-semibold text-amber-400">{currentStreak}d</span>
            <span className="text-neutral-500 text-[10px]">streak</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="px-3 py-1 space-y-0.5">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition duration-150 ${
                  isActive
                    ? 'bg-neutral-800 text-white border border-neutral-700/80 shadow-sm'
                    : 'text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-400' : 'text-neutral-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-rose-950 px-1.5 py-0.2 text-[10px] font-semibold text-rose-400 border border-rose-800/60">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Storage & Privacy Status at bottom */}
      <div className="p-3 border-t border-neutral-800/80 bg-neutral-950/80">
        <div className="rounded-xl border border-neutral-900 bg-neutral-900/40 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-300">
            <div className="flex items-center gap-1 text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Offline-First</span>
            </div>
            <span className="text-[10px] text-neutral-400 font-mono">SQLite v3</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-neutral-400 truncate" title="~/.local/share/productivity-os/database/productivity.db">
            <HardDrive className="h-3 w-3 flex-shrink-0 text-neutral-500" />
            <span className="truncate font-mono">~/.local/share/productivity-os</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
