const { getDb } = require('./db.cjs');

/**
 * Get active scoring rules as a key-value dictionary
 */
function getScoringWeights(db) {
  const rules = db.prepare('SELECT ruleKey, weight, enabled FROM scoring_rules').all();
  const weights = {
    task_urgent: 15,
    task_high: 10,
    task_normal: 5,
    task_low: 3,
    class_complete: 10,
    class_revision: 8,
    class_practice: 5,
    habit_complete: 3,
    study_hour: 5,
    morning_routine: 3,
  };
  for (const r of rules) {
    if (r.enabled) {
      weights[r.ruleKey] = Number(r.weight);
    } else {
      weights[r.ruleKey] = 0;
    }
  }
  return weights;
}

/**
 * Get target daily points setting
 */
function getTargetDailyPoints(db) {
  const setting = db.prepare('SELECT value FROM settings WHERE key = ?').get('targetDailyPoints');
  if (setting && setting.value) {
    try {
      const val = JSON.parse(setting.value);
      return Number(val) || 60;
    } catch {
      return 60;
    }
  }
  return 60;
}

/**
 * Calculate and save score for a single date (YYYY-MM-DD)
 */
function calculateScoreForDate(dateStr) {
  const db = getDb();
  const weights = getScoringWeights(db);
  const targetPoints = getTargetDailyPoints(db);

  // 1. Task points
  const tasks = db.prepare('SELECT priority, status, completedAt FROM tasks WHERE dueDate = ? OR date(completedAt) = ?').all(dateStr, dateStr);
  let taskPoints = 0;
  let tasksCompleted = 0;
  let tasksTotal = 0;

  for (const t of tasks) {
    tasksTotal++;
    const isCompleted = t.status === 'COMPLETED' || (t.completedAt && t.completedAt.startsWith(dateStr));
    if (isCompleted) {
      tasksCompleted++;
      const p = (t.priority || 'MEDIUM').toUpperCase();
      if (p === 'URGENT') taskPoints += weights.task_urgent;
      else if (p === 'HIGH') taskPoints += weights.task_high;
      else if (p === 'MEDIUM' || p === 'NORMAL') taskPoints += weights.task_normal;
      else taskPoints += weights.task_low;
    }
  }

  // 2. Habit points
  const habitLogs = db.prepare('SELECT hl.completed, h.scoringWeight FROM habit_logs hl JOIN habits h ON hl.habitId = h.id WHERE hl.date = ?').all(dateStr);
  const allActiveHabits = db.prepare('SELECT COUNT(*) as count FROM habits WHERE isActive = 1').get().count;
  let habitPoints = 0;
  let habitsCompleted = 0;
  const habitsTotal = allActiveHabits;

  for (const hl of habitLogs) {
    if (hl.completed) {
      habitsCompleted++;
      const weight = (hl.scoringWeight !== null && hl.scoringWeight !== undefined) ? Number(hl.scoringWeight) : weights.habit_complete;
      habitPoints += weight;
    }
  }

  // 3. Class points
  const classes = db.prepare('SELECT status, attended, recordingWatched, revisionCompleted, practiceCompleted FROM classes WHERE date = ?').all(dateStr);
  let classPoints = 0;
  let classesCompleted = 0;
  const classesTotal = classes.length;

  for (const c of classes) {
    if (c.status === 'COMPLETED' || c.attended || c.recordingWatched) {
      classesCompleted++;
      classPoints += weights.class_complete;
    }
    if (c.revisionCompleted) {
      classPoints += weights.class_revision;
    }
    if (c.practiceCompleted) {
      classPoints += weights.class_practice;
    }
  }

  // 4. Study / Activity time points
  const activities = db.prepare('SELECT activityType, durationMinutes FROM activities WHERE date = ?').all(dateStr);
  let studyMinutes = 0;
  for (const a of activities) {
    if (a.activityType === 'study' || a.activityType === 'class' || a.activityType === 'project') {
      studyMinutes += Number(a.durationMinutes || 0);
    }
  }

  // Also include duration from completed tasks with actualDuration
  const taskMinutes = db.prepare("SELECT actualDuration FROM tasks WHERE (dueDate = ? OR date(completedAt) = ?) AND status = 'COMPLETED'").all(dateStr, dateStr);
  for (const tm of taskMinutes) {
    studyMinutes += Number(tm.actualDuration || 0);
  }

  const studyHours = studyMinutes / 60;
  const studyPoints = Math.round(studyHours * weights.study_hour * 10) / 10;

  // 5. Routine points
  const routineLogs = db.prepare('SELECT status FROM routine_logs WHERE date = ?').all(dateStr);
  let routinePoints = 0;
  for (const rl of routineLogs) {
    if (rl.status === 'COMPLETED') {
      routinePoints += weights.morning_routine;
    }
  }

  // Total raw points
  const rawScore = taskPoints + habitPoints + classPoints + studyPoints + routinePoints;
  // Normalized score: 0-100
  const normalizedScore = Math.min(100, Math.round((rawScore / targetPoints) * 100));

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO daily_scores (
      date, score, rawScore, taskPoints, habitPoints, classPoints, studyPoints, routinePoints,
      tasksCompleted, tasksTotal, habitsCompleted, habitsTotal, classesCompleted, classesTotal,
      studyMinutes, calculatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(date) DO UPDATE SET
      score = excluded.score,
      rawScore = excluded.rawScore,
      taskPoints = excluded.taskPoints,
      habitPoints = excluded.habitPoints,
      classPoints = excluded.classPoints,
      studyPoints = excluded.studyPoints,
      routinePoints = excluded.routinePoints,
      tasksCompleted = excluded.tasksCompleted,
      tasksTotal = excluded.tasksTotal,
      habitsCompleted = excluded.habitsCompleted,
      habitsTotal = excluded.habitsTotal,
      classesCompleted = excluded.classesCompleted,
      classesTotal = excluded.classesTotal,
      studyMinutes = excluded.studyMinutes,
      calculatedAt = excluded.calculatedAt
  `).run(
    dateStr, normalizedScore, rawScore, taskPoints, habitPoints, classPoints, studyPoints, routinePoints,
    tasksCompleted, tasksTotal, habitsCompleted, habitsTotal, classesCompleted, classesTotal,
    studyMinutes, now
  );

  return {
    date: dateStr,
    score: normalizedScore,
    rawScore,
    taskPoints,
    habitPoints,
    classPoints,
    studyPoints,
    routinePoints,
    tasksCompleted,
    tasksTotal,
    habitsCompleted,
    habitsTotal,
    classesCompleted,
    classesTotal,
    studyMinutes,
    calculatedAt: now,
  };
}

/**
 * Calculate streaks from daily_scores
 */
function calculateStreaks() {
  const db = getDb();
  const rows = db.prepare('SELECT date, score, studyMinutes, habitsCompleted, classesCompleted FROM daily_scores ORDER BY date DESC').all();

  if (rows.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      studyStreak: 0,
      habitStreak: 0,
      classStreak: 0,
      breakReason: 'No activity recorded yet',
    };
  }

  // Format today as YYYY-MM-DD
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  const map = new Map();
  for (const r of rows) {
    map.set(r.date, r);
  }

  // Overall Productivity streak (score >= 25 is productive)
  let currentStreak = 0;
  let checkDate = new Date();
  
  // If today is not yet productive, check if yesterday was part of ongoing streak
  let checkDateStr = checkDate.toISOString().split('T')[0];
  let todayRecord = map.get(checkDateStr);

  if (!todayRecord || todayRecord.score < 25) {
    // Check yesterday
    checkDate = new Date(Date.now() - 86400000);
    checkDateStr = checkDate.toISOString().split('T')[0];
  }

  while (true) {
    const entry = map.get(checkDateStr);
    if (entry && entry.score >= 25) {
      currentStreak++;
      checkDate = new Date(checkDate.getTime() - 86400000);
      checkDateStr = checkDate.toISOString().split('T')[0];
    } else {
      break;
    }
  }

  // Best streak across all recorded history
  // Sort ascending by date
  const sortedRows = [...rows].reverse();
  let bestStreak = 0;
  let tempStreak = 0;
  let prevTime = null;

  for (const r of sortedRows) {
    if (r.score >= 25) {
      const curTime = new Date(r.date).getTime();
      if (prevTime === null || Math.abs(curTime - prevTime - 86400000) < 3600000 * 4) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
      prevTime = curTime;
      if (tempStreak > bestStreak) bestStreak = tempStreak;
    } else {
      tempStreak = 0;
      prevTime = null;
    }
  }
  if (currentStreak > bestStreak) bestStreak = currentStreak;

  // Study streak
  let studyStreak = 0;
  let sDate = new Date();
  let sDateStr = sDate.toISOString().split('T')[0];
  if (!map.get(sDateStr) || (map.get(sDateStr).studyMinutes || 0) === 0) {
    sDate = new Date(Date.now() - 86400000);
    sDateStr = sDate.toISOString().split('T')[0];
  }
  while (true) {
    const entry = map.get(sDateStr);
    if (entry && (entry.studyMinutes || 0) > 0) {
      studyStreak++;
      sDate = new Date(sDate.getTime() - 86400000);
      sDateStr = sDate.toISOString().split('T')[0];
    } else {
      break;
    }
  }

  // Habit streak
  let habitStreak = 0;
  let hDate = new Date();
  let hDateStr = hDate.toISOString().split('T')[0];
  if (!map.get(hDateStr) || (map.get(hDateStr).habitsCompleted || 0) === 0) {
    hDate = new Date(Date.now() - 86400000);
    hDateStr = hDate.toISOString().split('T')[0];
  }
  while (true) {
    const entry = map.get(hDateStr);
    if (entry && (entry.habitsCompleted || 0) > 0) {
      habitStreak++;
      hDate = new Date(hDate.getTime() - 86400000);
      hDateStr = hDate.toISOString().split('T')[0];
    } else {
      break;
    }
  }

  // Class streak
  let classStreak = 0;
  let cDate = new Date();
  let cDateStr = cDate.toISOString().split('T')[0];
  if (!map.get(cDateStr) || (map.get(cDateStr).classesCompleted || 0) === 0) {
    cDate = new Date(Date.now() - 86400000);
    cDateStr = cDate.toISOString().split('T')[0];
  }
  while (true) {
    const entry = map.get(cDateStr);
    if (entry && (entry.classesCompleted || 0) > 0) {
      classStreak++;
      cDate = new Date(cDate.getTime() - 86400000);
      cDateStr = cDate.toISOString().split('T')[0];
    } else {
      break;
    }
  }

  // Reason if streak broke
  let breakReason = null;
  const breakCandidateDate = new Date(checkDateStr).toISOString().split('T')[0];
  const breakRecord = map.get(breakCandidateDate);
  if (breakRecord && breakRecord.score < 25) {
    breakReason = `Score on ${breakCandidateDate} was ${breakRecord.score}/100 (${breakRecord.studyMinutes}m study, ${breakRecord.habitsCompleted} habits). Minimum for streak is 25.`;
  }

  return {
    currentStreak,
    bestStreak,
    studyStreak,
    habitStreak,
    classStreak,
    breakReason,
  };
}

/**
 * Recalculate scores for all recorded days (useful after changing scoring weights or importing)
 */
function recalculateAllScores() {
  const db = getDb();
  // Get all unique dates from tasks, habit_logs, classes, activities, routine_logs
  const dates = new Set();
  const tDates = db.prepare('SELECT dueDate FROM tasks WHERE dueDate IS NOT NULL').all();
  for (const r of tDates) dates.add(r.dueDate);
  const hlDates = db.prepare('SELECT date FROM habit_logs').all();
  for (const r of hlDates) dates.add(r.date);
  const cDates = db.prepare('SELECT date FROM classes').all();
  for (const r of cDates) dates.add(r.date);
  const aDates = db.prepare('SELECT date FROM activities').all();
  for (const r of aDates) dates.add(r.date);
  const rDates = db.prepare('SELECT date FROM routine_logs').all();
  for (const r of rDates) dates.add(r.date);

  // Always include today
  dates.add(new Date().toISOString().split('T')[0]);

  for (const d of dates) {
    if (d && d.length === 10) {
      calculateScoreForDate(d);
    }
  }
}

module.exports = {
  calculateScoreForDate,
  calculateStreaks,
  recalculateAllScores,
  getScoringWeights,
  getTargetDailyPoints,
};
