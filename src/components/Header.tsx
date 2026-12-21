import React from 'react';
import { Search, Plus, Bell, Calendar as CalendarIcon, Moon, Sun, Sparkles } from 'lucide-react';

interface HeaderProps {
  userName?: string;
  onOpenSearch: () => void;
  onOpenQuickAdd: () => void;
  onOpenDailyReview: () => void;
  onSendNotificationTest: () => void;
  todayScore?: number;
  currentStreak?: number;
}

export const Header: React.FC<HeaderProps> = ({
  userName = 'PRAVINDRA',
  onOpenSearch,
  onOpenQuickAdd,
  onOpenDailyReview,
  onSendNotificationTest,
}) => {
  const now = new Date();
  const hours = now.getHours();
  let greeting = 'GOOD MORNING';
  if (hours >= 12 && hours < 17) greeting = 'GOOD AFTERNOON';
  else if (hours >= 17) greeting = 'GOOD EVENING';

  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <header className="sticky top-0 z-20 border-b border-neutral-800/80 bg-neutral-950/80 backdrop-blur-md px-6 py-4 flex items-center justify-between">
      {/* Greeting & Date */}
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-extrabold tracking-tight text-white flex items-center gap-1.5">
            <span>{greeting}, {userName.toUpperCase()}</span>
          </h2>
        </div>
        <div className="flex items-center gap-2 mt-0.5 text-xs text-neutral-400">
          <CalendarIcon className="h-3.5 w-3.5 text-emerald-400" />
          <span>{formattedDate}</span>
          <span className="text-neutral-600">•</span>
          <span className="text-neutral-400">Local System Time</span>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="flex items-center gap-2.5">
        {/* Global Search Button */}
        <button
          onClick={onOpenSearch}
          className="flex items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-900/80 px-3 py-1.5 text-xs text-neutral-400 hover:border-neutral-700 hover:text-neutral-200 transition"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search...</span>
          <kbd className="hidden sm:inline rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400 border border-neutral-700">
            /
          </kbd>
        </button>

        {/* Daily Review Trigger */}
        <button
          onClick={onOpenDailyReview}
          title="Daily Evening Review"
          className="flex items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900/80 px-3 py-1.5 text-xs font-medium text-amber-400 hover:border-amber-800/60 hover:bg-amber-950/20 transition"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Review</span>
        </button>

        {/* Desktop Notification Test */}
        <button
          onClick={onSendNotificationTest}
          title="Test Linux notify-send Desktop Notification"
          className="rounded-xl border border-neutral-800 bg-neutral-900/80 p-2 text-neutral-400 hover:border-neutral-700 hover:text-white transition"
        >
          <Bell className="h-4 w-4" />
        </button>

        {/* Quick Add Button */}
        <button
          onClick={onOpenQuickAdd}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-emerald-950/40 hover:bg-emerald-500 transition"
        >
          <Plus className="h-4 w-4" />
          <span>Quick Add</span>
          <kbd className="hidden lg:inline rounded bg-emerald-700 px-1 py-0.2 font-mono text-[10px] text-emerald-200">
            N
          </kbd>
        </button>
      </div>
    </header>
  );
};
