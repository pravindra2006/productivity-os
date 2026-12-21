import React, { useState, useEffect, useCallback } from 'react';
import { api } from './services/api';
import { DashboardData, StatusSummary } from './types';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DayDetailModal } from './components/DayDetailModal';
import { QuickAddModal } from './components/QuickAddModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { DailyReviewModal } from './components/DailyReviewModal';

// Pages
import { DashboardPage } from './pages/DashboardPage';
import { TodayPage } from './pages/TodayPage';
import { TasksPage } from './pages/TasksPage';
import { HabitsPage } from './pages/HabitsPage';
import { ClassesPage } from './pages/ClassesPage';
import { RoutinePage } from './pages/RoutinePage';
import { TimerPage } from './pages/TimerPage';
import { CalendarPage } from './pages/CalendarPage';
import { GoalsPage } from './pages/GoalsPage';
import { StreaksPage } from './pages/StreaksPage';
import { BacklogPage } from './pages/BacklogPage';
import { ReportsPage } from './pages/ReportsPage';
import { AdminPage } from './pages/AdminPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<string>('dashboard');
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [statusData, setStatusData] = useState<StatusSummary | null>(null);
  const [backlogCount, setBacklogCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals
  const [selectedDayDate, setSelectedDayDate] = useState<string | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState<boolean>(false);
  const [quickAddTab, setQuickAddTab] = useState<'task' | 'habit' | 'class' | 'activity' | 'goal'>('task');
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [dailyReviewOpen, setDailyReviewOpen] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    try {
      const [dash, stat, back] = await Promise.all([
        api.getDashboard(),
        api.getStatus(),
        api.getBacklog(),
      ]);
      setDashboardData(dash);
      setStatusData(stat);
      setBacklogCount(back.totalItems);
    } catch (err) {
      console.error('Failed to load initial data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not trigger if typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      const key = e.key.toUpperCase();
      if (key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (key === 'N') {
        e.preventDefault();
        setQuickAddTab('task');
        setQuickAddOpen(true);
      } else if (key === 'H') {
        e.preventDefault();
        setQuickAddTab('habit');
        setQuickAddOpen(true);
      } else if (key === 'C') {
        e.preventDefault();
        setQuickAddTab('class');
        setQuickAddOpen(true);
      } else if (key === 'D') {
        e.preventDefault();
        setCurrentPage('dashboard');
      } else if (key === 'T') {
        e.preventDefault();
        setCurrentPage('today');
      } else if (key === 'B') {
        e.preventDefault();
        setCurrentPage('backlog');
      } else if (key === 'G') {
        e.preventDefault();
        setCurrentPage('goals');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const openQuickAdd = (tab: 'task' | 'habit' | 'class' | 'activity' | 'goal' = 'task') => {
    setQuickAddTab(tab);
    setQuickAddOpen(true);
  };

  const handleTestNotification = async () => {
    try {
      await api.sendNotification(
        'Productivity OS',
        `Current Score: ${statusData?.score || 0}% • Streak: ${statusData?.currentStreak || 0} days`
      );
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex min-h-screen bg-neutral-950 text-neutral-100 font-sans antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* 1. Sidebar */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        todayScore={statusData?.score || 0}
        currentStreak={statusData?.currentStreak || 0}
        backlogCount={backlogCount}
      />

      {/* 2. Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          userName="PRAVINDRA"
          onOpenSearch={() => setSearchOpen(true)}
          onOpenQuickAdd={() => openQuickAdd('task')}
          onOpenDailyReview={() => setDailyReviewOpen(true)}
          onSendNotificationTest={handleTestNotification}
          todayScore={statusData?.score || 0}
          currentStreak={statusData?.currentStreak || 0}
        />

        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="flex h-96 items-center justify-center">
              <div className="flex items-center gap-3 text-sm text-neutral-400">
                <span className="h-4 w-4 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
                <span>Loading Productivity OS from local database...</span>
              </div>
            </div>
          ) : (
            <>
              {currentPage === 'dashboard' && dashboardData && (
                <DashboardPage
                  data={dashboardData}
                  onRefresh={loadData}
                  onSelectDate={setSelectedDayDate}
                  onNavigate={setCurrentPage}
                  onOpenQuickAdd={openQuickAdd}
                />
              )}

              {currentPage === 'today' && (
                <TodayPage
                  onRefreshAll={loadData}
                  onOpenQuickAdd={openQuickAdd}
                />
              )}

              {currentPage === 'tasks' && (
                <TasksPage
                  onRefreshAll={loadData}
                  onOpenQuickAdd={openQuickAdd}
                />
              )}

              {currentPage === 'habits' && (
                <HabitsPage
                  onRefreshAll={loadData}
                  onOpenQuickAdd={openQuickAdd}
                />
              )}

              {currentPage === 'classes' && (
                <ClassesPage
                  onRefreshAll={loadData}
                  onOpenQuickAdd={openQuickAdd}
                />
              )}

              {currentPage === 'routine' && (
                <RoutinePage
                  onRefreshAll={loadData}
                />
              )}

              {currentPage === 'timer' && (
                <TimerPage
                  onRefreshAll={loadData}
                />
              )}

              {currentPage === 'calendar' && (
                <CalendarPage
                  onSelectDate={setSelectedDayDate}
                />
              )}

              {currentPage === 'goals' && (
                <GoalsPage
                  onOpenQuickAdd={openQuickAdd}
                />
              )}

              {currentPage === 'streaks' && (
                <StreaksPage />
              )}

              {currentPage === 'backlog' && (
                <BacklogPage
                  onRefreshAll={loadData}
                />
              )}

              {currentPage === 'reports' && (
                <ReportsPage />
              )}

              {currentPage === 'admin' && (
                <AdminPage
                  onRefreshAll={loadData}
                />
              )}

              {currentPage === 'settings' && (
                <SettingsPage />
              )}
            </>
          )}
        </main>
      </div>

      {/* Floating Action Quick-Add Button */}
      <button
        onClick={() => openQuickAdd('task')}
        className="fixed bottom-6 right-6 z-40 flex h-13 w-13 items-center justify-center rounded-2xl bg-emerald-500 text-black shadow-xl shadow-emerald-950/80 hover:bg-emerald-400 hover:scale-105 transition active:scale-95 border-2 border-emerald-300/40"
        title="Quick Add (Shortcut: N)"
      >
        <span className="text-2xl font-black leading-none">+</span>
      </button>

      {/* Modals */}
      <DayDetailModal
        date={selectedDayDate}
        onClose={() => setSelectedDayDate(null)}
        onDataChanged={loadData}
      />

      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onItemAdded={loadData}
        initialTab={quickAddTab}
      />

      <GlobalSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={setCurrentPage}
      />

      <DailyReviewModal
        isOpen={dailyReviewOpen}
        onClose={() => setDailyReviewOpen(false)}
        score={dashboardData?.scoreRow || null}
      />
    </div>
  );
};
