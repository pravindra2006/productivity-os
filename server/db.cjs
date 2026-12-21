const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

// Standard Linux application data directory: ~/.local/share/productivity-os/
const DATA_DIR = process.env.PRODUCTIVITY_DATA_DIR || path.join(os.homedir(), '.local', 'share', 'productivity-os');
const DB_DIR = path.join(DATA_DIR, 'database');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const EXPORT_DIR = path.join(DATA_DIR, 'exports');
const LOG_DIR = path.join(DATA_DIR, 'logs');
const DB_PATH = path.join(DB_DIR, 'productivity.db');

// Ensure directories exist
for (const dir of [DATA_DIR, DB_DIR, BACKUP_DIR, EXPORT_DIR, LOG_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

let dbInstance = null;

function getDb() {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH);
    initSchema(dbInstance);
  }
  return dbInstance;
}

function initSchema(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      icon TEXT NOT NULL,
      isArchived INTEGER DEFAULT 0,
      sortOrder INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      categoryId TEXT,
      priority TEXT NOT NULL,
      dueDate TEXT NOT NULL,
      scheduledTime TEXT,
      estimatedDuration INTEGER DEFAULT 0,
      actualDuration INTEGER DEFAULT 0,
      status TEXT NOT NULL,
      recurringRule TEXT,
      notes TEXT,
      completedAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      categoryId TEXT,
      frequency TEXT NOT NULL,
      targetCount INTEGER DEFAULT 1,
      unit TEXT DEFAULT 'times',
      preferredTime TEXT,
      startDate TEXT NOT NULL,
      endDate TEXT,
      isActive INTEGER DEFAULT 1,
      scoringWeight REAL DEFAULT 3,
      scheduleDays TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habit_logs (
      id TEXT PRIMARY KEY,
      habitId TEXT NOT NULL,
      date TEXT NOT NULL,
      completed INTEGER NOT NULL,
      count INTEGER DEFAULT 1,
      notes TEXT,
      completedAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(habitId, date)
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      instructor TEXT,
      color TEXT,
      icon TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      courseId TEXT,
      subject TEXT NOT NULL,
      chapter TEXT,
      classNumber INTEGER DEFAULT 1,
      date TEXT NOT NULL,
      scheduledTime TEXT,
      durationMinutes INTEGER DEFAULT 60,
      teacher TEXT,
      notes TEXT,
      status TEXT NOT NULL,
      attended INTEGER DEFAULT 0,
      recordingWatched INTEGER DEFAULT 0,
      notesCompleted INTEGER DEFAULT 0,
      revisionCompleted INTEGER DEFAULT 0,
      practiceCompleted INTEGER DEFAULT 0,
      completedAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS routine_items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      plannedTime TEXT NOT NULL,
      plannedDurationMinutes INTEGER DEFAULT 15,
      categoryId TEXT,
      daysOfWeek TEXT,
      isActive INTEGER DEFAULT 1,
      sortOrder INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS routine_logs (
      id TEXT PRIMARY KEY,
      routineItemId TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL,
      actualTime TEXT,
      notes TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(routineItemId, date)
    );

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      categoryId TEXT,
      activityType TEXT NOT NULL,
      startTime TEXT NOT NULL,
      endTime TEXT,
      durationMinutes INTEGER DEFAULT 0,
      date TEXT NOT NULL,
      notes TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      categoryId TEXT,
      targetValue REAL NOT NULL,
      currentValue REAL DEFAULT 0,
      unit TEXT NOT NULL,
      deadline TEXT NOT NULL,
      status TEXT NOT NULL,
      relatedTaskIds TEXT,
      relatedHabitIds TEXT,
      notes TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scoring_rules (
      id TEXT PRIMARY KEY,
      ruleKey TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      weight REAL NOT NULL,
      enabled INTEGER DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_scores (
      date TEXT PRIMARY KEY,
      score INTEGER NOT NULL,
      rawScore REAL NOT NULL,
      taskPoints REAL DEFAULT 0,
      habitPoints REAL DEFAULT 0,
      classPoints REAL DEFAULT 0,
      studyPoints REAL DEFAULT 0,
      routinePoints REAL DEFAULT 0,
      tasksCompleted INTEGER DEFAULT 0,
      tasksTotal INTEGER DEFAULT 0,
      habitsCompleted INTEGER DEFAULT 0,
      habitsTotal INTEGER DEFAULT 0,
      classesCompleted INTEGER DEFAULT 0,
      classesTotal INTEGER DEFAULT 0,
      studyMinutes INTEGER DEFAULT 0,
      calculatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(dueDate);
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(date);
    CREATE INDEX IF NOT EXISTS idx_classes_date ON classes(date);
    CREATE INDEX IF NOT EXISTS idx_activities_date ON activities(date);
    CREATE INDEX IF NOT EXISTS idx_routine_logs_date ON routine_logs(date);
  `);

  // Seed default scoring rules if empty
  const ruleCount = db.prepare('SELECT COUNT(*) as count FROM scoring_rules').get().count;
  if (ruleCount === 0) {
    const now = new Date().toISOString();
    const defaultRules = [
      { id: 'rule-1', ruleKey: 'task_urgent', name: 'Urgent Task Completed', description: 'Points for completing urgent priority task', weight: 15 },
      { id: 'rule-2', ruleKey: 'task_high', name: 'High Priority Task Completed', description: 'Points for completing high priority task', weight: 10 },
      { id: 'rule-3', ruleKey: 'task_normal', name: 'Normal/Medium Task Completed', description: 'Points for completing medium priority task', weight: 5 },
      { id: 'rule-4', ruleKey: 'task_low', name: 'Low Priority Task Completed', description: 'Points for completing low priority task', weight: 3 },
      { id: 'rule-5', ruleKey: 'class_complete', name: 'Online Class Attended/Completed', description: 'Points for attending or finishing an online class', weight: 10 },
      { id: 'rule-6', ruleKey: 'class_revision', name: 'Class Revision Completed', description: 'Extra points for completing revision of a class', weight: 8 },
      { id: 'rule-7', ruleKey: 'class_practice', name: 'Class Practice Completed', description: 'Extra points for solving class practice problems', weight: 5 },
      { id: 'rule-8', ruleKey: 'habit_complete', name: 'Habit Completed', description: 'Base points for checking off a daily habit', weight: 3 },
      { id: 'rule-9', ruleKey: 'study_hour', name: 'Study Hour (60 mins)', description: 'Points awarded per hour of dedicated study', weight: 5 },
      { id: 'rule-10', ruleKey: 'morning_routine', name: 'Morning Routine Followed', description: 'Points for completing morning routine items', weight: 3 },
    ];
    const insertRule = db.prepare('INSERT INTO scoring_rules (id, ruleKey, name, description, weight, enabled, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, 1, ?, ?)');
    for (const r of defaultRules) {
      insertRule.run(r.id, r.ruleKey, r.name, r.description, r.weight, now, now);
    }
  }

  // Seed default categories if empty
  const catCount = db.prepare('SELECT COUNT(*) as count FROM categories').get().count;
  if (catCount === 0) {
    const now = new Date().toISOString();
    const defaultCats = [
      { id: 'cat-study', name: 'Study & Prep', color: '#10b981', icon: 'BookOpen', sortOrder: 1 },
      { id: 'cat-classes', name: 'Online Classes', color: '#06b6d4', icon: 'GraduationCap', sortOrder: 2 },
      { id: 'cat-coding', name: 'Projects & Code', color: '#8b5cf6', icon: 'Code', sortOrder: 3 },
      { id: 'cat-habits', name: 'Habits & Health', color: '#f59e0b', icon: 'Heart', sortOrder: 4 },
      { id: 'cat-routine', name: 'Daily Routine', color: '#3b82f6', icon: 'Clock', sortOrder: 5 },
      { id: 'cat-personal', name: 'Personal & Admin', color: '#ec4899', icon: 'User', sortOrder: 6 },
    ];
    const insertCat = db.prepare('INSERT INTO categories (id, name, color, icon, isArchived, sortOrder, createdAt, updatedAt) VALUES (?, ?, ?, ?, 0, ?, ?, ?)');
    for (const c of defaultCats) {
      insertCat.run(c.id, c.name, c.color, c.icon, c.sortOrder, now, now);
    }
  }

  // Seed default settings if empty
  const settingsCount = db.prepare('SELECT COUNT(*) as count FROM settings').get().count;
  if (settingsCount === 0) {
    const defaultSettings = {
      userName: 'Pravindra',
      targetDailyPoints: 60,
      notificationLeadMinutes: 15,
      enableDesktopNotifications: true,
      heatmapIntensity: 'standard',
      startOfWeek: 'monday',
      soundEnabled: false,
      dataPath: DATA_DIR,
      databasePath: DB_PATH,
    };
    const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    for (const [key, val] of Object.entries(defaultSettings)) {
      insertSetting.run(key, JSON.stringify(val));
    }
  }

  // Seed default routine items if empty
  const routineCount = db.prepare('SELECT COUNT(*) as count FROM routine_items').get().count;
  if (routineCount === 0) {
    const now = new Date().toISOString();
    const defaultRoutines = [
      { id: 'rt-1', title: 'Wake up early & hydrate', plannedTime: '07:00', plannedDurationMinutes: 15, categoryId: 'cat-routine', daysOfWeek: JSON.stringify([0,1,2,3,4,5,6]), sortOrder: 1 },
      { id: 'rt-2', title: 'Morning physical routine / walk', plannedTime: '07:15', plannedDurationMinutes: 30, categoryId: 'cat-habits', daysOfWeek: JSON.stringify([0,1,2,3,4,5,6]), sortOrder: 2 },
      { id: 'rt-3', title: 'Healthy Breakfast', plannedTime: '07:45', plannedDurationMinutes: 30, categoryId: 'cat-routine', daysOfWeek: JSON.stringify([0,1,2,3,4,5,6]), sortOrder: 3 },
      { id: 'rt-4', title: 'Morning Deep Study Block', plannedTime: '08:15', plannedDurationMinutes: 120, categoryId: 'cat-study', daysOfWeek: JSON.stringify([1,2,3,4,5,6]), sortOrder: 4 },
      { id: 'rt-5', title: 'Online Classes Session', plannedTime: '11:00', plannedDurationMinutes: 90, categoryId: 'cat-classes', daysOfWeek: JSON.stringify([1,2,3,4,5]), sortOrder: 5 },
      { id: 'rt-6', title: 'Evening Revision & Notes', plannedTime: '18:00', plannedDurationMinutes: 60, categoryId: 'cat-study', daysOfWeek: JSON.stringify([1,2,3,4,5,6]), sortOrder: 6 },
      { id: 'rt-7', title: 'Daily Review & Plan Tomorrow', plannedTime: '22:30', plannedDurationMinutes: 20, categoryId: 'cat-routine', daysOfWeek: JSON.stringify([0,1,2,3,4,5,6]), sortOrder: 7 },
    ];
    const insertRoutine = db.prepare('INSERT INTO routine_items (id, title, plannedTime, plannedDurationMinutes, categoryId, daysOfWeek, isActive, sortOrder, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)');
    for (const r of defaultRoutines) {
      insertRoutine.run(r.id, r.title, r.plannedTime, r.plannedDurationMinutes, r.categoryId, r.daysOfWeek, r.sortOrder, now, now);
    }
  }
}

module.exports = {
  getDb,
  DATA_DIR,
  DB_DIR,
  BACKUP_DIR,
  EXPORT_DIR,
  LOG_DIR,
  DB_PATH,
};
