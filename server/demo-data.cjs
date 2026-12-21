const { getDb } = require('./db.cjs');
const { calculateScoreForDate } = require('./scoring.cjs');

function seedDemoData() {
  const db = getDb();
  const now = new Date();
  const nowIso = now.toISOString();

  // Clear previous demo items if any
  clearDemoData();

  console.log('Seeding 30 days of realistic sample data...');

  // 1. Ensure courses
  const courses = [
    { id: 'course-ssc-maths', title: 'SSC Mathematics Masterclass', description: 'Complete Arithmetic and Advanced Maths for Competitive Exams', instructor: 'Dr. R. Sharma', color: '#10b981', icon: 'Calculator' },
    { id: 'course-ssc-english', title: 'SSC English Comprehension & Vocab', description: 'Grammar, Reading Comprehension and Vocabulary Mastery', instructor: 'P. Verma', color: '#06b6d4', icon: 'Book' },
    { id: 'course-reasoning', title: 'Logical & Analytical Reasoning', description: 'Verbal and Non-verbal analytical problem solving', instructor: 'A. Kumar', color: '#8b5cf6', icon: 'Brain' },
    { id: 'course-cs-systems', title: 'Systems Programming & Linux OS', description: 'Hyprland, Wayland, Shell Scripting, Arch Linux & Kernel', instructor: 'Omarchy Tech', color: '#f59e0b', icon: 'Terminal' },
  ];

  const insertCourse = db.prepare('INSERT INTO courses (id, title, description, instructor, color, icon, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  for (const c of courses) {
    insertCourse.run(c.id, c.title, c.description, c.instructor, c.color, c.icon, nowIso, nowIso);
  }

  // 2. Habits
  const habits = [
    { id: 'h-1', name: 'Wake up early (06:30)', categoryId: 'cat-routine', frequency: 'daily', targetCount: 1, unit: 'times', preferredTime: '06:30', scoringWeight: 3 },
    { id: 'h-2', name: 'Morning physical workout / walk', categoryId: 'cat-habits', frequency: 'daily', targetCount: 30, unit: 'mins', preferredTime: '07:15', scoringWeight: 4 },
    { id: 'h-3', name: 'Dedicated study block (3h+)', categoryId: 'cat-study', frequency: 'daily', targetCount: 180, unit: 'mins', preferredTime: '09:00', scoringWeight: 5 },
    { id: 'h-4', name: 'Evening subject revision', categoryId: 'cat-study', frequency: 'daily', targetCount: 1, unit: 'session', preferredTime: '19:00', scoringWeight: 4 },
    { id: 'h-5', name: 'Drink 3L water', categoryId: 'cat-habits', frequency: 'daily', targetCount: 3, unit: 'liters', preferredTime: 'all day', scoringWeight: 2 },
    { id: 'h-6', name: 'Avoid unnecessary social scrolling', categoryId: 'cat-personal', frequency: 'daily', targetCount: 1, unit: 'day', preferredTime: 'all day', scoringWeight: 3 },
    { id: 'h-7', name: 'Sleep by 23:30', categoryId: 'cat-routine', frequency: 'daily', targetCount: 1, unit: 'times', preferredTime: '23:30', scoringWeight: 3 },
  ];

  const insertHabit = db.prepare('INSERT INTO habits (id, name, categoryId, frequency, targetCount, unit, preferredTime, startDate, isActive, scoringWeight, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)');
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
  for (const h of habits) {
    insertHabit.run(h.id, h.name, h.categoryId, h.frequency, h.targetCount, h.unit, h.preferredTime, thirtyDaysAgo, h.scoringWeight, nowIso, nowIso);
  }

  // 3. Goals
  const goals = [
    { id: 'g-1', title: 'Complete SSC CGL Mathematics Course', description: 'Cover all 12 arithmetic and 8 advanced mathematics chapters', categoryId: 'cat-study', targetValue: 80, currentValue: 46, unit: 'classes', deadline: '2026-12-31', status: 'IN_PROGRESS' },
    { id: 'g-2', title: 'Study 500 Focused Hours', description: 'Deep work study tracker across study and coding sessions', categoryId: 'cat-study', targetValue: 500, currentValue: 184, unit: 'hours', deadline: '2027-01-31', status: 'IN_PROGRESS' },
    { id: 'g-3', title: 'Build Personal Productivity OS', description: 'Complete offline-first personal operating system for Linux', categoryId: 'cat-coding', targetValue: 100, currentValue: 92, unit: '%', deadline: '2026-10-15', status: 'IN_PROGRESS' },
    { id: 'g-4', title: 'Complete 30-Day Consistent Habit Streak', description: 'Maintain habits and wake up early every day', categoryId: 'cat-habits', targetValue: 30, currentValue: 14, unit: 'days', deadline: '2026-10-31', status: 'IN_PROGRESS' },
  ];

  const insertGoal = db.prepare('INSERT INTO goals (id, title, description, categoryId, targetValue, currentValue, unit, deadline, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  for (const g of goals) {
    insertGoal.run(g.id, g.title, g.description, g.categoryId, g.targetValue, g.currentValue, g.unit, g.deadline, g.status, nowIso, nowIso);
  }

  // 4. Generate 30 days of past activity
  const insertTask = db.prepare(`
    INSERT INTO tasks (id, title, description, categoryId, priority, dueDate, scheduledTime, estimatedDuration, actualDuration, status, completedAt, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertHabitLog = db.prepare(`
    INSERT INTO habit_logs (id, habitId, date, completed, count, notes, completedAt, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertClass = db.prepare(`
    INSERT INTO classes (id, courseId, subject, chapter, classNumber, date, scheduledTime, durationMinutes, teacher, notes, status, attended, recordingWatched, notesCompleted, revisionCompleted, practiceCompleted, completedAt, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertActivity = db.prepare(`
    INSERT INTO activities (id, title, categoryId, activityType, startTime, endTime, durationMinutes, date, notes, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertRoutineLog = db.prepare(`
    INSERT INTO routine_logs (id, routineItemId, date, status, actualTime, notes, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const taskTemplates = [
    { title: 'SSC Percentage Practice Questions (50 MCQs)', categoryId: 'cat-study', priority: 'HIGH', duration: 75 },
    { title: 'Memorize 30 Vocab & Idioms Flashcards', categoryId: 'cat-study', priority: 'MEDIUM', duration: 40 },
    { title: 'Geometry Triangle Theorems Revision', categoryId: 'cat-study', priority: 'HIGH', duration: 90 },
    { title: 'Number System Previous Year Questions', categoryId: 'cat-study', priority: 'URGENT', duration: 110 },
    { title: 'Hyprland Keybinding optimizations & test', categoryId: 'cat-coding', priority: 'LOW', duration: 45 },
    { title: 'Syllogisms & Analytical Reasoning drills', categoryId: 'cat-study', priority: 'MEDIUM', duration: 60 },
    { title: 'Weekly Mock Test Analysis', categoryId: 'cat-study', priority: 'URGENT', duration: 120 },
    { title: 'Current Affairs & Monthly GK Notes', categoryId: 'cat-study', priority: 'NORMAL', duration: 50 },
    { title: 'Review Backlog Classes & Doubt Clearing', categoryId: 'cat-classes', priority: 'HIGH', duration: 80 },
  ];

  const classSubjects = [
    { courseId: 'course-ssc-maths', subject: 'SSC Mathematics', chapters: ['Percentage', 'Profit & Loss', 'Ratio & Proportion', 'Time & Work', 'Geometry', 'Trigonometry'], teacher: 'Dr. R. Sharma', duration: 90 },
    { courseId: 'course-ssc-english', subject: 'SSC English', chapters: ['Reading Comprehension', 'Direct/Indirect Speech', 'Active/Passive Voice', 'Vocabulary Clues'], teacher: 'P. Verma', duration: 60 },
    { courseId: 'course-reasoning', subject: 'Reasoning', chapters: ['Coding Decoding', 'Blood Relations', 'Seating Arrangement', 'Direction Sense'], teacher: 'A. Kumar', duration: 75 },
  ];

  // Routine items for morning routine
  const routineItems = db.prepare('SELECT id FROM routine_items').all();

  for (let i = 29; i >= 0; i--) {
    const dayDate = new Date(Date.now() - i * 86400000);
    const dayStr = dayDate.toISOString().split('T')[0];
    const isToday = (i === 0);
    const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;

    // Simulate high consistency with a couple of realistic rest/lower days
    const isRestDay = (i === 18 || i === 8);
    const completionFactor = isRestDay ? 0.3 : (0.75 + Math.random() * 0.25);

    // 4.1 Tasks for this day
    const tasksForDayCount = isWeekend ? 2 : (3 + (i % 2));
    for (let tIdx = 0; tIdx < tasksForDayCount; tIdx++) {
      const template = taskTemplates[(i * 3 + tIdx) % taskTemplates.length];
      const isCompleted = Math.random() < completionFactor;
      const status = isCompleted ? 'COMPLETED' : (isToday ? 'TODO' : 'CANCELLED');
      const taskId = `demo-task-${dayStr}-${tIdx}`;

      insertTask.run(
        taskId,
        template.title,
        `Sample task note for ${template.title}`,
        template.categoryId,
        template.priority,
        dayStr,
        `1${tIdx + 0}:00`,
        template.duration,
        isCompleted ? template.duration + Math.floor(Math.random() * 20 - 10) : 0,
        status,
        isCompleted ? `${dayStr}T1${tIdx + 1}:30:00Z` : null,
        nowIso,
        nowIso
      );
    }

    // 4.2 Habits for this day
    for (let hIdx = 0; hIdx < habits.length; hIdx++) {
      const habit = habits[hIdx];
      const completed = Math.random() < completionFactor;
      const logId = `demo-hlog-${dayStr}-${habit.id}`;
      insertHabitLog.run(
        logId,
        habit.id,
        dayStr,
        completed ? 1 : 0,
        completed ? 1 : 0,
        completed ? 'Completed on schedule' : 'Missed',
        completed ? `${dayStr}T${habit.preferredTime || '12:00'}:00Z` : null,
        nowIso,
        nowIso
      );
    }

    // 4.3 Classes (approx 1-2 classes every weekday)
    if (!isWeekend && !isRestDay) {
      const subjChoice = classSubjects[i % classSubjects.length];
      const chapName = subjChoice.chapters[(i % subjChoice.chapters.length)];
      const classNum = (30 - i);
      const isClassCompleted = Math.random() < 0.9;
      const classId = `demo-class-${dayStr}`;

      insertClass.run(
        classId,
        subjChoice.courseId,
        subjChoice.subject,
        chapName,
        classNum,
        dayStr,
        '10:30',
        subjChoice.duration,
        subjChoice.teacher,
        `Important formulas for ${chapName}. Revise type 3 problems.`,
        isClassCompleted ? 'COMPLETED' : 'MISSED',
        isClassCompleted ? 1 : 0,
        isClassCompleted ? 1 : 0,
        isClassCompleted ? 1 : 0,
        isClassCompleted ? 1 : 0,
        isClassCompleted && Math.random() > 0.3 ? 1 : 0,
        isClassCompleted ? `${dayStr}T12:00:00Z` : null,
        nowIso,
        nowIso
      );
    }

    // 4.4 Study & Coding Activities
    if (!isRestDay) {
      const studyMins = isWeekend ? 150 : Math.floor(180 + Math.random() * 90);
      insertActivity.run(
        `demo-act-study-${dayStr}`,
        'Core Subject Study & Problem Solving',
        'cat-study',
        'study',
        `${dayStr}T09:00:00Z`,
        `${dayStr}T12:30:00Z`,
        studyMins,
        dayStr,
        'Focused study session without distractions.',
        nowIso,
        nowIso
      );
    }

    // 4.5 Routine items
    for (const rItem of routineItems) {
      const rCompleted = Math.random() < completionFactor;
      insertRoutineLog.run(
        `demo-routine-${dayStr}-${rItem.id}`,
        rItem.id,
        dayStr,
        rCompleted ? 'COMPLETED' : 'MISSED',
        rCompleted ? '07:10' : null,
        '',
        nowIso,
        nowIso
      );
    }

    // 4.6 Calculate score for this date
    calculateScoreForDate(dayStr);
  }

  console.log('Sample data seeding complete!');
}

function clearDemoData() {
  const db = getDb();
  console.log('Clearing all demo data...');
  db.exec(`
    DELETE FROM tasks;
    DELETE FROM habit_logs;
    DELETE FROM classes;
    DELETE FROM activities;
    DELETE FROM routine_logs;
    DELETE FROM daily_scores;
    DELETE FROM goals;
    DELETE FROM courses;
  `);
  // Re-calculate today's blank score
  const today = new Date().toISOString().split('T')[0];
  calculateScoreForDate(today);
}

module.exports = {
  seedDemoData,
  clearDemoData,
};
