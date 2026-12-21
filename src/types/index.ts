export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TaskStatus = 'TODO' | 'IN PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'OVERDUE';
export type ClassStatus = 'NOT STARTED' | 'COMPLETED' | 'PARTIALLY COMPLETED' | 'MISSED' | 'RESCHEDULED';
export type GoalStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type RoutineLogStatus = 'PLANNED' | 'COMPLETED' | 'MISSED' | 'DELAYED';
export type ActivityType = 'study' | 'class' | 'habit' | 'task' | 'routine' | 'project' | 'personal';

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  isArchived: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  categoryId: string;
  categoryName?: string;
  categoryColor?: string;
  priority: Priority;
  dueDate: string;
  scheduledTime?: string;
  estimatedDuration: number;
  actualDuration: number;
  status: TaskStatus;
  recurringRule?: string | null;
  notes?: string;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  name: string;
  categoryId: string;
  categoryName?: string;
  categoryColor?: string;
  frequency: 'daily' | 'weekly' | 'specific_days';
  targetCount: number;
  unit: string;
  preferredTime?: string;
  startDate: string;
  endDate?: string | null;
  isActive: number;
  scoringWeight: number;
  scheduleDays?: string | null;
  isCompletedToday?: number;
  logCount?: number;
  logNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  completed: number;
  count: number;
  notes?: string;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Course {
  id: string;
  title: string;
  description?: string;
  instructor?: string;
  color: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassSession {
  id: string;
  courseId?: string | null;
  courseTitle?: string;
  courseColor?: string;
  subject: string;
  chapter?: string;
  classNumber: number;
  date: string;
  scheduledTime?: string;
  durationMinutes: number;
  teacher?: string;
  notes?: string;
  status: ClassStatus;
  attended: number;
  recordingWatched: number;
  notesCompleted: number;
  revisionCompleted: number;
  practiceCompleted: number;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RoutineItem {
  id: string;
  title: string;
  plannedTime: string;
  plannedDurationMinutes: number;
  categoryId: string;
  daysOfWeek?: string;
  isActive: number;
  sortOrder: number;
  logStatus?: RoutineLogStatus;
  logActualTime?: string;
  logNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  title: string;
  categoryId: string;
  categoryName?: string;
  categoryColor?: string;
  activityType: ActivityType;
  startTime: string;
  endTime?: string | null;
  durationMinutes: number;
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  categoryId: string;
  categoryName?: string;
  categoryColor?: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline: string;
  status: GoalStatus;
  relatedTaskIds?: string;
  relatedHabitIds?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyScore {
  date: string;
  score: number;
  rawScore: number;
  taskPoints: number;
  habitPoints: number;
  classPoints: number;
  studyPoints: number;
  routinePoints: number;
  tasksCompleted: number;
  tasksTotal: number;
  habitsCompleted: number;
  habitsTotal: number;
  classesCompleted: number;
  classesTotal: number;
  studyMinutes: number;
  calculatedAt: string;
}

export interface ScoringRule {
  id: string;
  ruleKey: string;
  name: string;
  description?: string;
  weight: number;
  enabled: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  userName: string;
  targetDailyPoints: number;
  notificationLeadMinutes: number;
  enableDesktopNotifications: boolean;
  heatmapIntensity: string;
  startOfWeek: string;
  soundEnabled: boolean;
  dataPath?: string;
  databasePath?: string;
}

export interface StatusSummary {
  today: string;
  score: number;
  rawScore: number;
  tasksCompleted: number;
  tasksTotal: number;
  habitsCompleted: number;
  habitsTotal: number;
  classesCompleted: number;
  classesTotal: number;
  studyMinutes: number;
  currentStreak: number;
  bestStreak: number;
  studyStreak: number;
  habitStreak: number;
  classStreak: number;
  breakReason?: string | null;
}

export interface DashboardData {
  today: string;
  scoreRow: DailyScore;
  streaks: {
    currentStreak: number;
    bestStreak: number;
    studyStreak: number;
    habitStreak: number;
    classStreak: number;
    breakReason?: string | null;
  };
  weekAvgScore: number;
  weekStudyHours: number;
  monthAvgScore: number;
  tasks: Task[];
  classes: ClassSession[];
  habits: Habit[];
  routineItems: RoutineItem[];
  goals: Goal[];
  heatmapRows: DailyScore[];
}
