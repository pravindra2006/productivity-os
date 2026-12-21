import {
  DashboardData, StatusSummary, Task, Habit, Course, ClassSession,
  RoutineItem, Activity, Goal, DailyScore, Category, ScoringRule, AppSettings
} from '../types';

const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let errMessage = `API error: ${res.status} ${res.statusText}`;
    try {
      const errJson = await res.json();
      if (errJson.error) errMessage = errJson.error;
    } catch {}
    throw new Error(errMessage);
  }

  return res.json();
}

export const api = {
  // Status & Dashboard
  getStatus: () => request<StatusSummary>('/status'),
  getDashboard: (year?: string) => request<DashboardData>(`/dashboard${year ? `?year=${year}` : ''}`),
  getHeatmap: (year?: string) => request<DailyScore[]>(`/heatmap${year ? `?year=${year}` : ''}`),
  getDayDetail: (date: string) => request<{
    date: string;
    score: DailyScore;
    tasks: Task[];
    classes: ClassSession[];
    habits: Habit[];
    activities: Activity[];
    routine: RoutineItem[];
  }>(`/day/${date}`),

  // Tasks
  getTasks: (date?: string, status?: string) => {
    const params = new URLSearchParams();
    if (date) params.append('date', date);
    if (status) params.append('status', status);
    const qs = params.toString();
    return request<Task[]>(`/tasks${qs ? `?${qs}` : ''}`);
  },
  createTask: (task: Partial<Task>) => request<Task>('/tasks', { method: 'POST', body: JSON.stringify(task) }),
  updateTask: (id: string, task: Partial<Task>) => request<Task>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(task) }),
  toggleTask: (id: string) => request<Task>(`/tasks/${id}/toggle`, { method: 'POST' }),
  deleteTask: (id: string) => request<{ success: boolean; id: string }>(`/tasks/${id}`, { method: 'DELETE' }),

  // Habits
  getHabits: () => request<Habit[]>('/habits'),
  createHabit: (habit: Partial<Habit>) => request<Habit>('/habits', { method: 'POST', body: JSON.stringify(habit) }),
  updateHabit: (id: string, habit: Partial<Habit>) => request<Habit>(`/habits/${id}`, { method: 'PUT', body: JSON.stringify(habit) }),
  toggleHabit: (habitId: string, date: string, completed?: boolean) => request<{ success: boolean }>('/habits/toggle', { method: 'POST', body: JSON.stringify({ habitId, date, completed }) }),
  deleteHabit: (id: string) => request<{ success: boolean; id: string }>(`/habits/${id}`, { method: 'DELETE' }),

  // Courses & Online Classes
  getCourses: () => request<Course[]>('/courses'),
  createCourse: (course: Partial<Course>) => request<Course>('/courses', { method: 'POST', body: JSON.stringify(course) }),
  deleteCourse: (id: string) => request<{ success: boolean; id: string }>(`/courses/${id}`, { method: 'DELETE' }),

  getClasses: (date?: string, courseId?: string) => {
    const params = new URLSearchParams();
    if (date) params.append('date', date);
    if (courseId) params.append('courseId', courseId);
    const qs = params.toString();
    return request<ClassSession[]>(`/classes${qs ? `?${qs}` : ''}`);
  },
  createClass: (cls: Partial<ClassSession>) => request<ClassSession>('/classes', { method: 'POST', body: JSON.stringify(cls) }),
  updateClass: (id: string, cls: Partial<ClassSession>) => request<ClassSession>(`/classes/${id}`, { method: 'PUT', body: JSON.stringify(cls) }),
  updateClassChecklist: (id: string, checklist: {
    attended?: boolean;
    recordingWatched?: boolean;
    notesCompleted?: boolean;
    revisionCompleted?: boolean;
    practiceCompleted?: boolean;
  }) => request<ClassSession>(`/classes/${id}/checklist`, { method: 'PATCH', body: JSON.stringify(checklist) }),
  deleteClass: (id: string) => request<{ success: boolean; id: string }>(`/classes/${id}`, { method: 'DELETE' }),
  getClassesAnalytics: () => request<{
    totalClasses: number;
    completedClasses: number;
    missedClasses: number;
    partialClasses: number;
    backlogClasses: number;
    attendanceRate: number;
    totalClassHours: number;
    subjectStats: Array<{
      subject: string;
      total: number;
      completed: number;
      revised: number;
      practiced: number;
      totalMinutes: number;
    }>;
  }>('/classes-analytics'),

  // Routine
  getRoutine: (date?: string) => request<RoutineItem[]>(`/routine${date ? `?date=${date}` : ''}`),
  createRoutineItem: (item: Partial<RoutineItem>) => request<RoutineItem>('/routine', { method: 'POST', body: JSON.stringify(item) }),
  updateRoutineItem: (id: string, item: Partial<RoutineItem>) => request<RoutineItem>(`/routine/${id}`, { method: 'PUT', body: JSON.stringify(item) }),
  toggleRoutineItem: (routineItemId: string, date: string, status?: string, actualTime?: string) =>
    request<{ success: boolean }>('/routine/toggle', { method: 'POST', body: JSON.stringify({ routineItemId, date, status, actualTime }) }),
  deleteRoutineItem: (id: string) => request<{ success: boolean; id: string }>(`/routine/${id}`, { method: 'DELETE' }),

  // Activities & Time Tracker
  getActivities: (date?: string) => request<Activity[]>(`/activities${date ? `?date=${date}` : ''}`),
  createActivity: (act: Partial<Activity>) => request<Activity>('/activities', { method: 'POST', body: JSON.stringify(act) }),
  deleteActivity: (id: string) => request<{ success: boolean; id: string }>(`/activities/${id}`, { method: 'DELETE' }),

  // Goals
  getGoals: () => request<Goal[]>('/goals'),
  createGoal: (goal: Partial<Goal>) => request<Goal>('/goals', { method: 'POST', body: JSON.stringify(goal) }),
  updateGoal: (id: string, goal: Partial<Goal>) => request<Goal>(`/goals/${id}`, { method: 'PUT', body: JSON.stringify(goal) }),
  deleteGoal: (id: string) => request<{ success: boolean; id: string }>(`/goals/${id}`, { method: 'DELETE' }),

  // Backlog
  getBacklog: () => request<{
    overdueTasks: Task[];
    missedClasses: ClassSession[];
    revisionBacklog: ClassSession[];
    totalItems: number;
  }>('/backlog'),
  rescheduleBacklog: (type: 'task' | 'class', id: string, newDate: string) =>
    request<{ success: boolean; id: string; newDate: string }>('/backlog/reschedule', {
      method: 'POST',
      body: JSON.stringify({ type, id, newDate }),
    }),

  // Reports
  getWeeklyReport: (offset: number = 0) => request<{
    startDate: string;
    endDate: string;
    avgScore: number;
    studyHours: number;
    tasksTotal: number;
    tasksCompleted: number;
    taskCompletionRate: number;
    classesTotal: number;
    classesCompleted: number;
    habitCompletionRate: number;
    bestDay: DailyScore | null;
    worstDay: DailyScore | null;
    days: DailyScore[];
    insights: string[];
  }>(`/reports/weekly?offset=${offset}`),

  getMonthlyReport: (month?: string) => request<{
    month: string;
    prevMonth: string;
    curAvgScore: number;
    prevAvgScore: number;
    scoreDiff: number;
    curStudyHours: number;
    studyDiff: number;
    curClasses: number;
    classDiff: number;
    curHabits: number;
    habitDiff: number;
    bestDay: DailyScore | null;
    worstDay: DailyScore | null;
    days: DailyScore[];
  }>(`/reports/monthly${month ? `?month=${month}` : ''}`),

  getYearlyReport: (year?: string) => request<{
    year: string;
    totalProductiveDays: number;
    totalStudyHours: number;
    totalTasks: number;
    totalClasses: number;
    avgScore: number;
    mostProductiveMonth: string | null;
    bestMonthAvg: number;
    days: DailyScore[];
  }>(`/reports/yearly${year ? `?year=${year}` : ''}`),

  // Categories
  getCategories: () => request<Category[]>('/categories'),
  createCategory: (cat: Partial<Category>) => request<Category>('/categories', { method: 'POST', body: JSON.stringify(cat) }),
  updateCategory: (id: string, cat: Partial<Category>) => request<Category>(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(cat) }),
  deleteCategory: (id: string) => request<{ success: boolean; archived?: boolean; message?: string }>(`/categories/${id}`, { method: 'DELETE' }),

  // Scoring Rules
  getScoringRules: () => request<ScoringRule[]>('/scoring-rules'),
  updateScoringRule: (id: string, rule: Partial<ScoringRule>) => request<ScoringRule>(`/scoring-rules/${id}`, { method: 'PUT', body: JSON.stringify(rule) }),
  recalculateScores: () => request<{ success: boolean; message: string }>('/scoring-rules/recalculate', { method: 'POST' }),

  // Settings
  getSettings: () => request<AppSettings>('/settings'),
  saveSettings: (settings: Partial<AppSettings>) => request<{ success: boolean }>('/settings', { method: 'POST', body: JSON.stringify(settings) }),

  // Backups & Maintenance
  createBackup: () => request<{ success: boolean; filename: string; path: string; size: number }>('/backup', { method: 'POST' }),
  getBackups: () => request<Array<{ filename: string; size: number; createdAt: string }>>('/backups'),
  restoreBackup: (filename?: string, dump?: unknown) => request<{ success: boolean; message: string }>('/restore', { method: 'POST', body: JSON.stringify({ filename, dump }) }),
  seedDemoData: () => request<{ success: boolean; message: string }>('/demo/seed', { method: 'POST' }),
  clearDemoData: () => request<{ success: boolean; message: string }>('/demo/clear', { method: 'POST' }),
  clearAllData: () => request<{ success: boolean; message: string }>('/clear-all', { method: 'POST', body: JSON.stringify({ confirmation: 'DELETE ALL LOCAL PRODUCTIVITY DATA' }) }),

  // Search & Notifications
  search: (query: string) => request<{ tasks: Task[]; classes: ClassSession[]; habits: Habit[]; goals: Goal[] }>(`/search?q=${encodeURIComponent(query)}`),
  sendNotification: (title: string, message: string, urgency?: string) => request<{ success: boolean }>('/notify', { method: 'POST', body: JSON.stringify({ title, message, urgency }) }),
};
