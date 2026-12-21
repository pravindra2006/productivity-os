const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { getDb, DATA_DIR, BACKUP_DIR, EXPORT_DIR, DB_PATH } = require('./db.cjs');
const { calculateScoreForDate, calculateStreaks, recalculateAllScores, getScoringWeights, getTargetDailyPoints } = require('./scoring.cjs');
const { sendNotification, startReminderService } = require('./notifier.cjs');
const { seedDemoData, clearDemoData } = require('./demo-data.cjs');

const PORT = process.env.PORT || 4884;
const DIST_DIR = path.resolve(__dirname, '../dist');

// Helper to parse JSON body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 20 * 1024 * 1024) { // 20MB limit
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

// Helper to send JSON response
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(data));
}

// Helper to send CSV response
function sendCsv(res, filename, csvString) {
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Access-Control-Allow-Origin': '*',
  });
  res.end(csvString);
}

// Generate unique ID
function makeId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// Create HTTP server
const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;
  const method = req.method;

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    return res.end();
  }

  const db = getDb();
  const today = new Date().toISOString().split('T')[0];

  try {
    // -------------------------------------------------------------
    // 1. STATUS & DASHBOARD
    // -------------------------------------------------------------
    if (pathname === '/api/status' && method === 'GET') {
      calculateScoreForDate(today);
      const scoreRow = db.prepare('SELECT * FROM daily_scores WHERE date = ?').get(today) || {
        score: 0, rawScore: 0, tasksCompleted: 0, tasksTotal: 0, habitsCompleted: 0, habitsTotal: 0, classesCompleted: 0, classesTotal: 0, studyMinutes: 0
      };
      const streaks = calculateStreaks();
      return sendJson(res, 200, {
        today,
        score: scoreRow.score,
        rawScore: scoreRow.rawScore,
        tasksCompleted: scoreRow.tasksCompleted,
        tasksTotal: scoreRow.tasksTotal,
        habitsCompleted: scoreRow.habitsCompleted,
        habitsTotal: scoreRow.habitsTotal,
        classesCompleted: scoreRow.classesCompleted,
        classesTotal: scoreRow.classesTotal,
        studyMinutes: scoreRow.studyMinutes,
        ...streaks,
      });
    }

    if (pathname === '/api/dashboard' && method === 'GET') {
      const year = urlObj.searchParams.get('year') || String(new Date().getFullYear());
      calculateScoreForDate(today);

      const scoreRow = db.prepare('SELECT * FROM daily_scores WHERE date = ?').get(today) || {
        score: 0, tasksCompleted: 0, tasksTotal: 0, habitsCompleted: 0, habitsTotal: 0, classesCompleted: 0, classesTotal: 0, studyMinutes: 0
      };
      const streaks = calculateStreaks();

      // Today's tasks
      const tasks = db.prepare('SELECT t.*, c.name as categoryName, c.color as categoryColor FROM tasks t LEFT JOIN categories c ON t.categoryId = c.id WHERE t.dueDate = ? ORDER BY t.priority DESC, t.scheduledTime ASC').all(today);

      // Today's classes
      const classes = db.prepare('SELECT cl.*, co.title as courseTitle, co.color as courseColor FROM classes cl LEFT JOIN courses co ON cl.courseId = co.id WHERE cl.date = ? ORDER BY cl.scheduledTime ASC').all(today);

      // Today's habits with log state
      const habits = db.prepare(`
        SELECT h.*, hl.completed as isCompletedToday, hl.count as logCount, hl.notes as logNotes
        FROM habits h
        LEFT JOIN habit_logs hl ON h.id = hl.habitId AND hl.date = ?
        WHERE h.isActive = 1
        ORDER BY h.name ASC
      `).all(today);

      // Today's routine items
      const routineItems = db.prepare(`
        SELECT r.*, rl.status as logStatus, rl.actualTime as logActualTime
        FROM routine_items r
        LEFT JOIN routine_logs rl ON r.id = rl.routineItemId AND rl.date = ?
        WHERE r.isActive = 1
        ORDER BY r.sortOrder ASC, r.plannedTime ASC
      `).all(today);

      // Active goals
      const goals = db.prepare("SELECT * FROM goals WHERE status != 'COMPLETED' AND status != 'CANCELLED' ORDER BY deadline ASC LIMIT 4").all();

      // Heatmap data for requested year
      const heatmapRows = db.prepare('SELECT * FROM daily_scores WHERE date LIKE ? ORDER BY date ASC').all(`${year}-%`);

      // Weekly score calculation (last 7 days average)
      const weekRows = db.prepare("SELECT score, studyMinutes, tasksCompleted, tasksTotal FROM daily_scores WHERE date >= date(?, '-6 days') AND date <= ?").all(today, today);
      const weekAvgScore = weekRows.length ? Math.round(weekRows.reduce((a, b) => a + b.score, 0) / weekRows.length) : scoreRow.score;
      const weekStudyHours = Math.round((weekRows.reduce((a, b) => a + (b.studyMinutes || 0), 0) / 60) * 10) / 10;

      // Monthly score calculation (current month average)
      const currentMonth = today.slice(0, 7);
      const monthRows = db.prepare('SELECT score FROM daily_scores WHERE date LIKE ?').all(`${currentMonth}-%`);
      const monthAvgScore = monthRows.length ? Math.round(monthRows.reduce((a, b) => a + b.score, 0) / monthRows.length) : scoreRow.score;

      return sendJson(res, 200, {
        today,
        scoreRow,
        streaks,
        weekAvgScore,
        weekStudyHours,
        monthAvgScore,
        tasks,
        classes,
        habits,
        routineItems,
        goals,
        heatmapRows,
      });
    }

    // -------------------------------------------------------------
    // 2. HEATMAP & DAY DETAIL
    // -------------------------------------------------------------
    if (pathname === '/api/heatmap' && method === 'GET') {
      const year = urlObj.searchParams.get('year') || String(new Date().getFullYear());
      const rows = db.prepare('SELECT * FROM daily_scores WHERE date LIKE ? ORDER BY date ASC').all(`${year}-%`);
      return sendJson(res, 200, rows);
    }

    if (pathname.startsWith('/api/day/') && method === 'GET') {
      const dateStr = pathname.split('/api/day/')[1];
      calculateScoreForDate(dateStr);
      const score = db.prepare('SELECT * FROM daily_scores WHERE date = ?').get(dateStr);
      const tasks = db.prepare('SELECT t.*, c.name as categoryName, c.color as categoryColor FROM tasks t LEFT JOIN categories c ON t.categoryId = c.id WHERE t.dueDate = ? OR date(t.completedAt) = ?').all(dateStr, dateStr);
      const classes = db.prepare('SELECT cl.*, co.title as courseTitle, co.color as courseColor FROM classes cl LEFT JOIN courses co ON cl.courseId = co.id WHERE cl.date = ?').all(dateStr);
      const habits = db.prepare(`
        SELECT h.*, hl.completed, hl.count as logCount, hl.notes as logNotes, hl.completedAt as logCompletedAt
        FROM habits h
        LEFT JOIN habit_logs hl ON h.id = hl.habitId AND hl.date = ?
      `).all(dateStr);
      const activities = db.prepare('SELECT * FROM activities WHERE date = ? ORDER BY startTime ASC').all(dateStr);
      const routine = db.prepare(`
        SELECT r.*, rl.status as logStatus, rl.actualTime as logActualTime
        FROM routine_items r
        LEFT JOIN routine_logs rl ON r.id = rl.routineItemId AND rl.date = ?
        ORDER BY r.sortOrder ASC
      `).all(dateStr);

      return sendJson(res, 200, {
        date: dateStr,
        score: score || { score: 0, rawScore: 0, tasksCompleted: 0, tasksTotal: 0, habitsCompleted: 0, habitsTotal: 0, classesCompleted: 0, classesTotal: 0, studyMinutes: 0 },
        tasks,
        classes,
        habits,
        activities,
        routine,
      });
    }

    // -------------------------------------------------------------
    // 3. TASKS
    // -------------------------------------------------------------
    if (pathname === '/api/tasks' && method === 'GET') {
      const date = urlObj.searchParams.get('date');
      const status = urlObj.searchParams.get('status');
      let query = 'SELECT t.*, c.name as categoryName, c.color as categoryColor FROM tasks t LEFT JOIN categories c ON t.categoryId = c.id WHERE 1=1';
      const params = [];
      if (date) {
        query += ' AND t.dueDate = ?';
        params.push(date);
      }
      if (status) {
        query += ' AND t.status = ?';
        params.push(status);
      }
      query += ' ORDER BY t.dueDate DESC, t.priority DESC, t.scheduledTime ASC';
      const tasks = db.prepare(query).all(...params);
      return sendJson(res, 200, tasks);
    }

    if (pathname === '/api/tasks' && method === 'POST') {
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const id = body.id || makeId('task');
      const dueDate = body.dueDate || today;
      db.prepare(`
        INSERT INTO tasks (
          id, title, description, categoryId, priority, dueDate, scheduledTime,
          estimatedDuration, actualDuration, status, recurringRule, notes, completedAt, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, body.title, body.description || '', body.categoryId || 'cat-study', body.priority || 'MEDIUM',
        dueDate, body.scheduledTime || null, Number(body.estimatedDuration || 0),
        Number(body.actualDuration || 0), body.status || 'TODO', body.recurringRule ? JSON.stringify(body.recurringRule) : null,
        body.notes || '', body.completedAt || null, now, now
      );
      calculateScoreForDate(dueDate);
      const created = db.prepare('SELECT t.*, c.name as categoryName, c.color as categoryColor FROM tasks t LEFT JOIN categories c ON t.categoryId = c.id WHERE t.id = ?').get(id);
      return sendJson(res, 201, created);
    }

    if (pathname.startsWith('/api/tasks/') && method === 'PUT') {
      const id = pathname.split('/api/tasks/')[1];
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Task not found' });

      let completedAt = existing.completedAt;
      if (body.status === 'COMPLETED' && existing.status !== 'COMPLETED') {
        completedAt = now;
      } else if (body.status && body.status !== 'COMPLETED') {
        completedAt = null;
      }

      db.prepare(`
        UPDATE tasks SET
          title = COALESCE(?, title),
          description = COALESCE(?, description),
          categoryId = COALESCE(?, categoryId),
          priority = COALESCE(?, priority),
          dueDate = COALESCE(?, dueDate),
          scheduledTime = COALESCE(?, scheduledTime),
          estimatedDuration = COALESCE(?, estimatedDuration),
          actualDuration = COALESCE(?, actualDuration),
          status = COALESCE(?, status),
          recurringRule = COALESCE(?, recurringRule),
          notes = COALESCE(?, notes),
          completedAt = ?,
          updatedAt = ?
        WHERE id = ?
      `).run(
        body.title, body.description, body.categoryId, body.priority, body.dueDate, body.scheduledTime,
        body.estimatedDuration !== undefined ? Number(body.estimatedDuration) : null,
        body.actualDuration !== undefined ? Number(body.actualDuration) : null,
        body.status, body.recurringRule ? JSON.stringify(body.recurringRule) : null, body.notes,
        completedAt, now, id
      );

      const targetDueDate = body.dueDate || existing.dueDate;
      calculateScoreForDate(targetDueDate);
      if (existing.dueDate && existing.dueDate !== targetDueDate) {
        calculateScoreForDate(existing.dueDate);
      }

      const updated = db.prepare('SELECT t.*, c.name as categoryName, c.color as categoryColor FROM tasks t LEFT JOIN categories c ON t.categoryId = c.id WHERE t.id = ?').get(id);
      return sendJson(res, 200, updated);
    }

    if (pathname.startsWith('/api/tasks/') && pathname.endsWith('/toggle') && method === 'POST') {
      const id = pathname.replace('/api/tasks/', '').replace('/toggle', '');
      const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Task not found' });

      const newStatus = existing.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';
      const now = new Date().toISOString();
      const completedAt = newStatus === 'COMPLETED' ? now : null;

      db.prepare('UPDATE tasks SET status = ?, completedAt = ?, updatedAt = ? WHERE id = ?').run(newStatus, completedAt, now, id);
      calculateScoreForDate(existing.dueDate);
      const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
      return sendJson(res, 200, updated);
    }

    if (pathname.startsWith('/api/tasks/') && method === 'DELETE') {
      const id = pathname.split('/api/tasks/')[1];
      const existing = db.prepare('SELECT dueDate FROM tasks WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Task not found' });

      db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
      if (existing.dueDate) calculateScoreForDate(existing.dueDate);
      return sendJson(res, 200, { success: true, id });
    }

    // -------------------------------------------------------------
    // 4. HABITS
    // -------------------------------------------------------------
    if (pathname === '/api/habits' && method === 'GET') {
      const habits = db.prepare(`
        SELECT h.*, c.name as categoryName, c.color as categoryColor
        FROM habits h
        LEFT JOIN categories c ON h.categoryId = c.id
        ORDER BY h.createdAt ASC
      `).all();
      return sendJson(res, 200, habits);
    }

    if (pathname === '/api/habits' && method === 'POST') {
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const id = body.id || makeId('habit');
      db.prepare(`
        INSERT INTO habits (
          id, name, categoryId, frequency, targetCount, unit, preferredTime,
          startDate, endDate, isActive, scoringWeight, scheduleDays, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, body.name, body.categoryId || 'cat-habits', body.frequency || 'daily',
        Number(body.targetCount || 1), body.unit || 'times', body.preferredTime || '',
        body.startDate || today, body.endDate || null, body.isActive !== undefined ? (body.isActive ? 1 : 0) : 1,
        Number(body.scoringWeight || 3), body.scheduleDays ? JSON.stringify(body.scheduleDays) : null,
        now, now
      );
      const created = db.prepare('SELECT * FROM habits WHERE id = ?').get(id);
      return sendJson(res, 201, created);
    }

    if (pathname.startsWith('/api/habits/') && method === 'PUT') {
      const id = pathname.split('/api/habits/')[1];
      const body = await parseBody(req);
      const now = new Date().toISOString();
      db.prepare(`
        UPDATE habits SET
          name = COALESCE(?, name),
          categoryId = COALESCE(?, categoryId),
          frequency = COALESCE(?, frequency),
          targetCount = COALESCE(?, targetCount),
          unit = COALESCE(?, unit),
          preferredTime = COALESCE(?, preferredTime),
          startDate = COALESCE(?, startDate),
          endDate = COALESCE(?, endDate),
          isActive = COALESCE(?, isActive),
          scoringWeight = COALESCE(?, scoringWeight),
          scheduleDays = COALESCE(?, scheduleDays),
          updatedAt = ?
        WHERE id = ?
      `).run(
        body.name, body.categoryId, body.frequency,
        body.targetCount !== undefined ? Number(body.targetCount) : null,
        body.unit, body.preferredTime, body.startDate, body.endDate,
        body.isActive !== undefined ? (body.isActive ? 1 : 0) : null,
        body.scoringWeight !== undefined ? Number(body.scoringWeight) : null,
        body.scheduleDays ? JSON.stringify(body.scheduleDays) : null,
        now, id
      );
      const updated = db.prepare('SELECT * FROM habits WHERE id = ?').get(id);
      return sendJson(res, 200, updated);
    }

    if (pathname === '/api/habits/toggle' && method === 'POST') {
      const body = await parseBody(req);
      const { habitId, date, completed } = body;
      const targetDate = date || today;
      const now = new Date().toISOString();

      const existingLog = db.prepare('SELECT * FROM habit_logs WHERE habitId = ? AND date = ?').get(habitId, targetDate);

      if (existingLog) {
        const nextVal = completed !== undefined ? (completed ? 1 : 0) : (existingLog.completed ? 0 : 1);
        db.prepare('UPDATE habit_logs SET completed = ?, count = ?, completedAt = ?, updatedAt = ? WHERE id = ?').run(
          nextVal, nextVal, nextVal ? now : null, now, existingLog.id
        );
      } else {
        const nextVal = completed !== undefined ? (completed ? 1 : 0) : 1;
        const logId = makeId('hlog');
        db.prepare('INSERT INTO habit_logs (id, habitId, date, completed, count, notes, completedAt, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
          logId, habitId, targetDate, nextVal, nextVal, '', nextVal ? now : null, now, now
        );
      }

      calculateScoreForDate(targetDate);
      return sendJson(res, 200, { success: true, habitId, date: targetDate });
    }

    if (pathname.startsWith('/api/habits/') && method === 'DELETE') {
      const id = pathname.split('/api/habits/')[1];
      db.prepare('DELETE FROM habit_logs WHERE habitId = ?').run(id);
      db.prepare('DELETE FROM habits WHERE id = ?').run(id);
      recalculateAllScores();
      return sendJson(res, 200, { success: true, id });
    }

    // -------------------------------------------------------------
    // 5. ONLINE CLASSES & COURSES
    // -------------------------------------------------------------
    if (pathname === '/api/courses' && method === 'GET') {
      const courses = db.prepare('SELECT * FROM courses ORDER BY createdAt ASC').all();
      return sendJson(res, 200, courses);
    }

    if (pathname === '/api/courses' && method === 'POST') {
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const id = body.id || makeId('course');
      db.prepare('INSERT INTO courses (id, title, description, instructor, color, icon, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
        id, body.title, body.description || '', body.instructor || '', body.color || '#06b6d4', body.icon || 'GraduationCap', now, now
      );
      return sendJson(res, 201, db.prepare('SELECT * FROM courses WHERE id = ?').get(id));
    }

    if (pathname.startsWith('/api/courses/') && method === 'DELETE') {
      const id = pathname.split('/api/courses/')[1];
      db.prepare('DELETE FROM courses WHERE id = ?').run(id);
      return sendJson(res, 200, { success: true, id });
    }

    if (pathname === '/api/classes' && method === 'GET') {
      const date = urlObj.searchParams.get('date');
      const courseId = urlObj.searchParams.get('courseId');
      let query = 'SELECT cl.*, co.title as courseTitle, co.color as courseColor FROM classes cl LEFT JOIN courses co ON cl.courseId = co.id WHERE 1=1';
      const params = [];
      if (date) {
        query += ' AND cl.date = ?';
        params.push(date);
      }
      if (courseId) {
        query += ' AND cl.courseId = ?';
        params.push(courseId);
      }
      query += ' ORDER BY cl.date DESC, cl.scheduledTime ASC';
      const classes = db.prepare(query).all(...params);
      return sendJson(res, 200, classes);
    }

    if (pathname === '/api/classes' && method === 'POST') {
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const id = body.id || makeId('class');
      const classDate = body.date || today;

      db.prepare(`
        INSERT INTO classes (
          id, courseId, subject, chapter, classNumber, date, scheduledTime,
          durationMinutes, teacher, notes, status, attended, recordingWatched,
          notesCompleted, revisionCompleted, practiceCompleted, completedAt, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, body.courseId || null, body.subject, body.chapter || '', Number(body.classNumber || 1),
        classDate, body.scheduledTime || '10:00', Number(body.durationMinutes || 60),
        body.teacher || '', body.notes || '', body.status || 'NOT STARTED',
        body.attended ? 1 : 0, body.recordingWatched ? 1 : 0, body.notesCompleted ? 1 : 0,
        body.revisionCompleted ? 1 : 0, body.practiceCompleted ? 1 : 0,
        body.status === 'COMPLETED' ? now : null, now, now
      );

      calculateScoreForDate(classDate);
      const created = db.prepare('SELECT cl.*, co.title as courseTitle, co.color as courseColor FROM classes cl LEFT JOIN courses co ON cl.courseId = co.id WHERE cl.id = ?').get(id);
      return sendJson(res, 201, created);
    }

    if (pathname.startsWith('/api/classes/') && pathname.endsWith('/checklist') && method === 'PATCH') {
      const id = pathname.replace('/api/classes/', '').replace('/checklist', '');
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const existing = db.prepare('SELECT * FROM classes WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Class not found' });

      const attended = body.attended !== undefined ? (body.attended ? 1 : 0) : existing.attended;
      const recordingWatched = body.recordingWatched !== undefined ? (body.recordingWatched ? 1 : 0) : existing.recordingWatched;
      const notesCompleted = body.notesCompleted !== undefined ? (body.notesCompleted ? 1 : 0) : existing.notesCompleted;
      const revisionCompleted = body.revisionCompleted !== undefined ? (body.revisionCompleted ? 1 : 0) : existing.revisionCompleted;
      const practiceCompleted = body.practiceCompleted !== undefined ? (body.practiceCompleted ? 1 : 0) : existing.practiceCompleted;

      let status = existing.status;
      if (attended || recordingWatched) {
        status = 'COMPLETED';
      } else if (notesCompleted || revisionCompleted || practiceCompleted) {
        status = 'PARTIALLY COMPLETED';
      }

      db.prepare(`
        UPDATE classes SET
          attended = ?, recordingWatched = ?, notesCompleted = ?, revisionCompleted = ?, practiceCompleted = ?,
          status = ?, completedAt = ?, updatedAt = ?
        WHERE id = ?
      `).run(
        attended, recordingWatched, notesCompleted, revisionCompleted, practiceCompleted,
        status, status === 'COMPLETED' ? now : null, now, id
      );

      calculateScoreForDate(existing.date);
      const updated = db.prepare('SELECT cl.*, co.title as courseTitle, co.color as courseColor FROM classes cl LEFT JOIN courses co ON cl.courseId = co.id WHERE cl.id = ?').get(id);
      return sendJson(res, 200, updated);
    }

    if (pathname.startsWith('/api/classes/') && method === 'PUT') {
      const id = pathname.split('/api/classes/')[1];
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const existing = db.prepare('SELECT * FROM classes WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Class not found' });

      db.prepare(`
        UPDATE classes SET
          courseId = COALESCE(?, courseId),
          subject = COALESCE(?, subject),
          chapter = COALESCE(?, chapter),
          classNumber = COALESCE(?, classNumber),
          date = COALESCE(?, date),
          scheduledTime = COALESCE(?, scheduledTime),
          durationMinutes = COALESCE(?, durationMinutes),
          teacher = COALESCE(?, teacher),
          notes = COALESCE(?, notes),
          status = COALESCE(?, status),
          attended = COALESCE(?, attended),
          recordingWatched = COALESCE(?, recordingWatched),
          notesCompleted = COALESCE(?, notesCompleted),
          revisionCompleted = COALESCE(?, revisionCompleted),
          practiceCompleted = COALESCE(?, practiceCompleted),
          updatedAt = ?
        WHERE id = ?
      `).run(
        body.courseId, body.subject, body.chapter,
        body.classNumber !== undefined ? Number(body.classNumber) : null,
        body.date, body.scheduledTime,
        body.durationMinutes !== undefined ? Number(body.durationMinutes) : null,
        body.teacher, body.notes, body.status,
        body.attended !== undefined ? (body.attended ? 1 : 0) : null,
        body.recordingWatched !== undefined ? (body.recordingWatched ? 1 : 0) : null,
        body.notesCompleted !== undefined ? (body.notesCompleted ? 1 : 0) : null,
        body.revisionCompleted !== undefined ? (body.revisionCompleted ? 1 : 0) : null,
        body.practiceCompleted !== undefined ? (body.practiceCompleted ? 1 : 0) : null,
        now, id
      );

      const targetDate = body.date || existing.date;
      calculateScoreForDate(targetDate);
      if (existing.date !== targetDate) calculateScoreForDate(existing.date);

      const updated = db.prepare('SELECT cl.*, co.title as courseTitle, co.color as courseColor FROM classes cl LEFT JOIN courses co ON cl.courseId = co.id WHERE cl.id = ?').get(id);
      return sendJson(res, 200, updated);
    }

    if (pathname.startsWith('/api/classes/') && method === 'DELETE') {
      const id = pathname.split('/api/classes/')[1];
      const existing = db.prepare('SELECT date FROM classes WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Class not found' });

      db.prepare('DELETE FROM classes WHERE id = ?').run(id);
      calculateScoreForDate(existing.date);
      return sendJson(res, 200, { success: true, id });
    }

    if (pathname === '/api/classes-analytics' && method === 'GET') {
      const totalClasses = db.prepare('SELECT COUNT(*) as count FROM classes').get().count;
      const completedClasses = db.prepare("SELECT COUNT(*) as count FROM classes WHERE status = 'COMPLETED' OR attended = 1 OR recordingWatched = 1").get().count;
      const missedClasses = db.prepare("SELECT COUNT(*) as count FROM classes WHERE status = 'MISSED' OR (date < ? AND status = 'NOT STARTED')").get(today).count;
      const partialClasses = db.prepare("SELECT COUNT(*) as count FROM classes WHERE status = 'PARTIALLY COMPLETED'").get().count;
      const backlogClasses = db.prepare("SELECT COUNT(*) as count FROM classes WHERE (status = 'MISSED' OR (date < ? AND status = 'NOT STARTED')) AND attended = 0").get(today).count;
      const totalMinutes = db.prepare("SELECT SUM(durationMinutes) as total FROM classes WHERE status = 'COMPLETED' OR attended = 1").get().total || 0;
      const attendanceRate = totalClasses ? Math.round((completedClasses / totalClasses) * 100) : 0;

      // Per subject breakdown
      const subjectStats = db.prepare(`
        SELECT subject,
          COUNT(*) as total,
          SUM(CASE WHEN status = 'COMPLETED' OR attended = 1 THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN revisionCompleted = 1 THEN 1 ELSE 0 END) as revised,
          SUM(CASE WHEN practiceCompleted = 1 THEN 1 ELSE 0 END) as practiced,
          SUM(durationMinutes) as totalMinutes
        FROM classes
        GROUP BY subject
        ORDER BY total DESC
      `).all();

      return sendJson(res, 200, {
        totalClasses,
        completedClasses,
        missedClasses,
        partialClasses,
        backlogClasses,
        attendanceRate,
        totalClassHours: Math.round((totalMinutes / 60) * 10) / 10,
        subjectStats,
      });
    }

    // -------------------------------------------------------------
    // 6. ROUTINE
    // -------------------------------------------------------------
    if (pathname === '/api/routine' && method === 'GET') {
      const date = urlObj.searchParams.get('date') || today;
      const items = db.prepare(`
        SELECT r.*, rl.status as logStatus, rl.actualTime as logActualTime, rl.notes as logNotes
        FROM routine_items r
        LEFT JOIN routine_logs rl ON r.id = rl.routineItemId AND rl.date = ?
        ORDER BY r.sortOrder ASC, r.plannedTime ASC
      `).all(date);
      return sendJson(res, 200, items);
    }

    if (pathname === '/api/routine' && method === 'POST') {
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const id = body.id || makeId('rt');
      db.prepare(`
        INSERT INTO routine_items (id, title, plannedTime, plannedDurationMinutes, categoryId, daysOfWeek, isActive, sortOrder, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, body.title, body.plannedTime || '08:00', Number(body.plannedDurationMinutes || 15),
        body.categoryId || 'cat-routine', body.daysOfWeek ? JSON.stringify(body.daysOfWeek) : JSON.stringify([0,1,2,3,4,5,6]),
        body.isActive !== undefined ? (body.isActive ? 1 : 0) : 1, Number(body.sortOrder || 0), now, now
      );
      return sendJson(res, 201, db.prepare('SELECT * FROM routine_items WHERE id = ?').get(id));
    }

    if (pathname.startsWith('/api/routine/') && method === 'PUT') {
      const id = pathname.split('/api/routine/')[1];
      const body = await parseBody(req);
      const now = new Date().toISOString();
      db.prepare(`
        UPDATE routine_items SET
          title = COALESCE(?, title),
          plannedTime = COALESCE(?, plannedTime),
          plannedDurationMinutes = COALESCE(?, plannedDurationMinutes),
          categoryId = COALESCE(?, categoryId),
          daysOfWeek = COALESCE(?, daysOfWeek),
          isActive = COALESCE(?, isActive),
          sortOrder = COALESCE(?, sortOrder),
          updatedAt = ?
        WHERE id = ?
      `).run(
        body.title, body.plannedTime, body.plannedDurationMinutes ? Number(body.plannedDurationMinutes) : null,
        body.categoryId, body.daysOfWeek ? JSON.stringify(body.daysOfWeek) : null,
        body.isActive !== undefined ? (body.isActive ? 1 : 0) : null,
        body.sortOrder !== undefined ? Number(body.sortOrder) : null,
        now, id
      );
      return sendJson(res, 200, db.prepare('SELECT * FROM routine_items WHERE id = ?').get(id));
    }

    if (pathname === '/api/routine/toggle' && method === 'POST') {
      const body = await parseBody(req);
      const { routineItemId, date, status, actualTime } = body;
      const targetDate = date || today;
      const now = new Date().toISOString();

      const existing = db.prepare('SELECT * FROM routine_logs WHERE routineItemId = ? AND date = ?').get(routineItemId, targetDate);
      if (existing) {
        const nextStatus = status || (existing.status === 'COMPLETED' ? 'PLANNED' : 'COMPLETED');
        db.prepare('UPDATE routine_logs SET status = ?, actualTime = ?, updatedAt = ? WHERE id = ?').run(
          nextStatus, actualTime || null, now, existing.id
        );
      } else {
        const nextStatus = status || 'COMPLETED';
        const logId = makeId('rlog');
        db.prepare('INSERT INTO routine_logs (id, routineItemId, date, status, actualTime, notes, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
          logId, routineItemId, targetDate, nextStatus, actualTime || null, '', now, now
        );
      }

      calculateScoreForDate(targetDate);
      return sendJson(res, 200, { success: true, routineItemId, date: targetDate });
    }

    if (pathname.startsWith('/api/routine/') && method === 'DELETE') {
      const id = pathname.split('/api/routine/')[1];
      db.prepare('DELETE FROM routine_logs WHERE routineItemId = ?').run(id);
      db.prepare('DELETE FROM routine_items WHERE id = ?').run(id);
      return sendJson(res, 200, { success: true, id });
    }

    // -------------------------------------------------------------
    // 7. TIME TRACKING & ACTIVITIES
    // -------------------------------------------------------------
    if (pathname === '/api/activities' && method === 'GET') {
      const date = urlObj.searchParams.get('date');
      let query = 'SELECT a.*, c.name as categoryName, c.color as categoryColor FROM activities a LEFT JOIN categories c ON a.categoryId = c.id WHERE 1=1';
      const params = [];
      if (date) {
        query += ' AND a.date = ?';
        params.push(date);
      }
      query += ' ORDER BY a.startTime DESC';
      const activities = db.prepare(query).all(...params);
      return sendJson(res, 200, activities);
    }

    if (pathname === '/api/activities' && method === 'POST') {
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const id = body.id || makeId('act');
      const actDate = body.date || today;

      db.prepare(`
        INSERT INTO activities (
          id, title, categoryId, activityType, startTime, endTime, durationMinutes, date, notes, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, body.title, body.categoryId || 'cat-study', body.activityType || 'study',
        body.startTime || now, body.endTime || null, Number(body.durationMinutes || 0),
        actDate, body.notes || '', now, now
      );

      calculateScoreForDate(actDate);
      const created = db.prepare('SELECT a.*, c.name as categoryName, c.color as categoryColor FROM activities a LEFT JOIN categories c ON a.categoryId = c.id WHERE a.id = ?').get(id);
      return sendJson(res, 201, created);
    }

    if (pathname.startsWith('/api/activities/') && method === 'DELETE') {
      const id = pathname.split('/api/activities/')[1];
      const existing = db.prepare('SELECT date FROM activities WHERE id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Activity not found' });

      db.prepare('DELETE FROM activities WHERE id = ?').run(id);
      calculateScoreForDate(existing.date);
      return sendJson(res, 200, { success: true, id });
    }

    // -------------------------------------------------------------
    // 8. GOALS
    // -------------------------------------------------------------
    if (pathname === '/api/goals' && method === 'GET') {
      const goals = db.prepare('SELECT g.*, c.name as categoryName, c.color as categoryColor FROM goals g LEFT JOIN categories c ON g.categoryId = c.id ORDER BY g.deadline ASC').all();
      return sendJson(res, 200, goals);
    }

    if (pathname === '/api/goals' && method === 'POST') {
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const id = body.id || makeId('goal');
      db.prepare(`
        INSERT INTO goals (
          id, title, description, categoryId, targetValue, currentValue, unit, deadline, status,
          relatedTaskIds, relatedHabitIds, notes, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, body.title, body.description || '', body.categoryId || 'cat-study',
        Number(body.targetValue || 100), Number(body.currentValue || 0), body.unit || '%',
        body.deadline || '2026-12-31', body.status || 'IN_PROGRESS',
        body.relatedTaskIds ? JSON.stringify(body.relatedTaskIds) : null,
        body.relatedHabitIds ? JSON.stringify(body.relatedHabitIds) : null,
        body.notes || '', now, now
      );
      return sendJson(res, 201, db.prepare('SELECT * FROM goals WHERE id = ?').get(id));
    }

    if (pathname.startsWith('/api/goals/') && method === 'PUT') {
      const id = pathname.split('/api/goals/')[1];
      const body = await parseBody(req);
      const now = new Date().toISOString();
      db.prepare(`
        UPDATE goals SET
          title = COALESCE(?, title),
          description = COALESCE(?, description),
          categoryId = COALESCE(?, categoryId),
          targetValue = COALESCE(?, targetValue),
          currentValue = COALESCE(?, currentValue),
          unit = COALESCE(?, unit),
          deadline = COALESCE(?, deadline),
          status = COALESCE(?, status),
          notes = COALESCE(?, notes),
          updatedAt = ?
        WHERE id = ?
      `).run(
        body.title, body.description, body.categoryId,
        body.targetValue !== undefined ? Number(body.targetValue) : null,
        body.currentValue !== undefined ? Number(body.currentValue) : null,
        body.unit, body.deadline, body.status, body.notes, now, id
      );
      return sendJson(res, 200, db.prepare('SELECT * FROM goals WHERE id = ?').get(id));
    }

    if (pathname.startsWith('/api/goals/') && method === 'DELETE') {
      const id = pathname.split('/api/goals/')[1];
      db.prepare('DELETE FROM goals WHERE id = ?').run(id);
      return sendJson(res, 200, { success: true, id });
    }

    // -------------------------------------------------------------
    // 9. BACKLOG
    // -------------------------------------------------------------
    if (pathname === '/api/backlog' && method === 'GET') {
      // Overdue tasks
      const overdueTasks = db.prepare("SELECT t.*, c.name as categoryName, c.color as categoryColor FROM tasks t LEFT JOIN categories c ON t.categoryId = c.id WHERE t.dueDate < ? AND t.status != 'COMPLETED' AND t.status != 'CANCELLED' ORDER BY t.dueDate ASC").all(today);

      // Missed classes
      const missedClasses = db.prepare("SELECT cl.*, co.title as courseTitle, co.color as courseColor FROM classes cl LEFT JOIN courses co ON cl.courseId = co.id WHERE (cl.status = 'MISSED' OR (cl.date < ? AND cl.status = 'NOT STARTED')) AND cl.attended = 0 ORDER BY cl.date ASC").all(today);

      // Incomplete class revisions
      const revisionBacklog = db.prepare('SELECT cl.*, co.title as courseTitle, co.color as courseColor FROM classes cl LEFT JOIN courses co ON cl.courseId = co.id WHERE cl.attended = 1 AND cl.revisionCompleted = 0 ORDER BY cl.date DESC').all();

      return sendJson(res, 200, {
        overdueTasks,
        missedClasses,
        revisionBacklog,
        totalItems: overdueTasks.length + missedClasses.length + revisionBacklog.length,
      });
    }

    if (pathname === '/api/backlog/reschedule' && method === 'POST') {
      const body = await parseBody(req);
      const { type, id, newDate } = body;
      const targetDate = newDate || today;
      const now = new Date().toISOString();

      if (type === 'task') {
        const t = db.prepare('SELECT dueDate FROM tasks WHERE id = ?').get(id);
        if (!t) return sendJson(res, 404, { error: 'Task not found' });
        db.prepare("UPDATE tasks SET dueDate = ?, notes = notes || ' [Rescheduled from ' || ? || ']', updatedAt = ? WHERE id = ?").run(targetDate, t.dueDate, now, id);
        calculateScoreForDate(t.dueDate);
        calculateScoreForDate(targetDate);
      } else if (type === 'class') {
        const c = db.prepare('SELECT date FROM classes WHERE id = ?').get(id);
        if (!c) return sendJson(res, 404, { error: 'Class not found' });
        db.prepare("UPDATE classes SET date = ?, status = 'RESCHEDULED', notes = notes || ' [Rescheduled from ' || ? || ']', updatedAt = ? WHERE id = ?").run(targetDate, c.date, now, id);
        calculateScoreForDate(c.date);
        calculateScoreForDate(targetDate);
      }
      return sendJson(res, 200, { success: true, id, newDate: targetDate });
    }

    // -------------------------------------------------------------
    // 10. REPORTS (WEEKLY, MONTHLY, YEARLY)
    // -------------------------------------------------------------
    if (pathname === '/api/reports/weekly' && method === 'GET') {
      const offset = Number(urlObj.searchParams.get('offset') || 0);
      // Determine week start and end (Monday to Sunday)
      const nowD = new Date();
      nowD.setDate(nowD.getDate() - (offset * 7));
      const dayOfWeek = (nowD.getDay() + 6) % 7; // Monday = 0
      const monday = new Date(nowD);
      monday.setDate(monday.getDate() - dayOfWeek);
      const sunday = new Date(monday);
      sunday.setDate(sunday.getDate() + 6);

      const mStr = monday.toISOString().split('T')[0];
      const sStr = sunday.toISOString().split('T')[0];

      const days = db.prepare('SELECT * FROM daily_scores WHERE date >= ? AND date <= ? ORDER BY date ASC').all(mStr, sStr);
      const tasks = db.prepare('SELECT priority, status, categoryId FROM tasks WHERE dueDate >= ? AND dueDate <= ?').all(mStr, sStr);
      const classes = db.prepare('SELECT status, attended, revisionCompleted, durationMinutes FROM classes WHERE date >= ? AND date <= ?').all(mStr, sStr);
      const habitsLogged = db.prepare('SELECT completed FROM habit_logs WHERE date >= ? AND date <= ?').all(mStr, sStr);

      const tasksTotal = tasks.length;
      const tasksCompleted = tasks.filter(t => t.status === 'COMPLETED').length;
      const taskCompletionRate = tasksTotal ? Math.round((tasksCompleted / tasksTotal) * 100) : 0;

      const classesTotal = classes.length;
      const classesCompleted = classes.filter(c => c.status === 'COMPLETED' || c.attended).length;

      const habitsTotal = habitsLogged.length;
      const habitsDone = habitsLogged.filter(h => h.completed).length;
      const habitCompletionRate = habitsTotal ? Math.round((habitsDone / habitsTotal) * 100) : 0;

      const totalStudyMinutes = days.reduce((a, b) => a + (b.studyMinutes || 0), 0);
      const studyHours = Math.round((totalStudyMinutes / 60) * 10) / 10;
      const avgScore = days.length ? Math.round(days.reduce((a, b) => a + b.score, 0) / days.length) : 0;

      // Best and worst day
      let bestDay = null;
      let worstDay = null;
      for (const d of days) {
        if (!bestDay || d.score > bestDay.score) bestDay = d;
        if (!worstDay || d.score < worstDay.score) worstDay = d;
      }

      // Automated natural language insights
      const insights = [];
      if (taskCompletionRate >= 80) {
        insights.push(`You completed ${taskCompletionRate}% of your planned work this week — extraordinary execution!`);
      } else if (taskCompletionRate >= 50) {
        insights.push(`You completed ${taskCompletionRate}% of your planned work this week with consistent effort.`);
      } else {
        insights.push(`Task completion was ${taskCompletionRate}%. Focus on trimming non-essential items.`);
      }

      if (bestDay) {
        const dName = new Date(bestDay.date).toLocaleDateString('en-US', { weekday: 'long' });
        insights.push(`${dName} was your strongest day with a productivity score of ${bestDay.score}/100.`);
      }

      if (habitCompletionRate < 70) {
        insights.push('Your biggest improvement area is habit consistency and morning routine.');
      } else {
        insights.push('Habit execution was solid across the week.');
      }

      return sendJson(res, 200, {
        startDate: mStr,
        endDate: sStr,
        avgScore,
        studyHours,
        tasksTotal,
        tasksCompleted,
        taskCompletionRate,
        classesTotal,
        classesCompleted,
        habitCompletionRate,
        bestDay,
        worstDay,
        days,
        insights,
      });
    }

    if (pathname === '/api/reports/monthly' && method === 'GET') {
      const monthStr = urlObj.searchParams.get('month') || today.slice(0, 7); // e.g. "2026-10"
      const currentDays = db.prepare('SELECT * FROM daily_scores WHERE date LIKE ? ORDER BY date ASC').all(`${monthStr}-%`);

      // Calculate previous month
      const [yearNum, monthNum] = monthStr.split('-').map(Number);
      const prevDate = new Date(yearNum, monthNum - 2, 1);
      const prevMonthStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
      const prevDays = db.prepare('SELECT * FROM daily_scores WHERE date LIKE ?').all(`${prevMonthStr}-%`);

      const curAvgScore = currentDays.length ? Math.round(currentDays.reduce((a, b) => a + b.score, 0) / currentDays.length) : 0;
      const prevAvgScore = prevDays.length ? Math.round(prevDays.reduce((a, b) => a + b.score, 0) / prevDays.length) : 0;
      const scoreDiff = prevAvgScore ? Math.round(((curAvgScore - prevAvgScore) / prevAvgScore) * 100) : 0;

      const curStudyMinutes = currentDays.reduce((a, b) => a + (b.studyMinutes || 0), 0);
      const prevStudyMinutes = prevDays.reduce((a, b) => a + (b.studyMinutes || 0), 0);
      const studyDiff = prevStudyMinutes ? Math.round(((curStudyMinutes - prevStudyMinutes) / prevStudyMinutes) * 100) : 0;

      const curClasses = currentDays.reduce((a, b) => a + (b.classesCompleted || 0), 0);
      const prevClasses = prevDays.reduce((a, b) => a + (b.classesCompleted || 0), 0);
      const classDiff = prevClasses ? Math.round(((curClasses - prevClasses) / prevClasses) * 100) : 0;

      const curHabits = currentDays.reduce((a, b) => a + (b.habitsCompleted || 0), 0);
      const prevHabits = prevDays.reduce((a, b) => a + (b.habitsCompleted || 0), 0);
      const habitDiff = prevHabits ? Math.round(((curHabits - prevHabits) / prevHabits) * 100) : 0;

      // Best and worst days
      let bestDay = null;
      let worstDay = null;
      for (const d of currentDays) {
        if (!bestDay || d.score > bestDay.score) bestDay = d;
        if (!worstDay || d.score < worstDay.score) worstDay = d;
      }

      return sendJson(res, 200, {
        month: monthStr,
        prevMonth: prevMonthStr,
        curAvgScore,
        prevAvgScore,
        scoreDiff,
        curStudyHours: Math.round((curStudyMinutes / 60) * 10) / 10,
        studyDiff,
        curClasses,
        classDiff,
        curHabits,
        habitDiff,
        bestDay,
        worstDay,
        days: currentDays,
      });
    }

    if (pathname === '/api/reports/yearly' && method === 'GET') {
      const yearStr = urlObj.searchParams.get('year') || String(new Date().getFullYear());
      const days = db.prepare('SELECT * FROM daily_scores WHERE date LIKE ? ORDER BY date ASC').all(`${yearStr}-%`);

      const totalProductiveDays = days.filter(d => d.score >= 25).length;
      const totalStudyMinutes = days.reduce((a, b) => a + (b.studyMinutes || 0), 0);
      const totalTasks = days.reduce((a, b) => a + (b.tasksCompleted || 0), 0);
      const totalClasses = days.reduce((a, b) => a + (b.classesCompleted || 0), 0);
      const avgScore = days.length ? Math.round(days.reduce((a, b) => a + b.score, 0) / days.length) : 0;

      // Monthly aggregates
      const monthlyBuckets = {};
      for (const d of days) {
        const m = d.date.slice(0, 7);
        if (!monthlyBuckets[m]) monthlyBuckets[m] = { count: 0, sumScore: 0 };
        monthlyBuckets[m].count++;
        monthlyBuckets[m].sumScore += d.score;
      }

      let mostProductiveMonth = null;
      let bestMonthAvg = 0;
      for (const [m, b] of Object.entries(monthlyBuckets)) {
        const avg = Math.round(b.sumScore / b.count);
        if (avg > bestMonthAvg) {
          bestMonthAvg = avg;
          mostProductiveMonth = m;
        }
      }

      return sendJson(res, 200, {
        year: yearStr,
        totalProductiveDays,
        totalStudyHours: Math.round((totalStudyMinutes / 60) * 10) / 10,
        totalTasks,
        totalClasses,
        avgScore,
        mostProductiveMonth,
        bestMonthAvg,
        days,
      });
    }

    // -------------------------------------------------------------
    // 11. ADMIN & CONFIGURATION
    // -------------------------------------------------------------
    if (pathname === '/api/categories' && method === 'GET') {
      const categories = db.prepare('SELECT * FROM categories ORDER BY sortOrder ASC, name ASC').all();
      return sendJson(res, 200, categories);
    }

    if (pathname === '/api/categories' && method === 'POST') {
      const body = await parseBody(req);
      const now = new Date().toISOString();
      const id = body.id || makeId('cat');
      db.prepare('INSERT INTO categories (id, name, color, icon, isArchived, sortOrder, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
        id, body.name, body.color || '#10b981', body.icon || 'Folder', body.isArchived ? 1 : 0, Number(body.sortOrder || 0), now, now
      );
      return sendJson(res, 201, db.prepare('SELECT * FROM categories WHERE id = ?').get(id));
    }

    if (pathname.startsWith('/api/categories/') && method === 'PUT') {
      const id = pathname.split('/api/categories/')[1];
      const body = await parseBody(req);
      const now = new Date().toISOString();
      db.prepare(`
        UPDATE categories SET
          name = COALESCE(?, name),
          color = COALESCE(?, color),
          icon = COALESCE(?, icon),
          isArchived = COALESCE(?, isArchived),
          sortOrder = COALESCE(?, sortOrder),
          updatedAt = ?
        WHERE id = ?
      `).run(
        body.name, body.color, body.icon,
        body.isArchived !== undefined ? (body.isArchived ? 1 : 0) : null,
        body.sortOrder !== undefined ? Number(body.sortOrder) : null,
        now, id
      );
      return sendJson(res, 200, db.prepare('SELECT * FROM categories WHERE id = ?').get(id));
    }

    if (pathname.startsWith('/api/categories/') && method === 'DELETE') {
      const id = pathname.split('/api/categories/')[1];
      // Check for associated records to avoid silent deletion
      const tasksCount = db.prepare('SELECT COUNT(*) as count FROM tasks WHERE categoryId = ?').get(id).count;
      const habitsCount = db.prepare('SELECT COUNT(*) as count FROM habits WHERE categoryId = ?').get(id).count;
      if (tasksCount > 0 || habitsCount > 0) {
        // Archive instead of hard delete
        db.prepare('UPDATE categories SET isArchived = 1 WHERE id = ?').run(id);
        return sendJson(res, 200, { success: true, archived: true, message: `Category has ${tasksCount} tasks and ${habitsCount} habits. Archived safely instead of deleting.` });
      }
      db.prepare('DELETE FROM categories WHERE id = ?').run(id);
      return sendJson(res, 200, { success: true, id });
    }

    if (pathname === '/api/scoring-rules' && method === 'GET') {
      const rules = db.prepare('SELECT * FROM scoring_rules ORDER BY createdAt ASC').all();
      return sendJson(res, 200, rules);
    }

    if (pathname.startsWith('/api/scoring-rules/') && method === 'PUT') {
      const id = pathname.split('/api/scoring-rules/')[1];
      const body = await parseBody(req);
      const now = new Date().toISOString();
      db.prepare(`
        UPDATE scoring_rules SET
          weight = COALESCE(?, weight),
          enabled = COALESCE(?, enabled),
          updatedAt = ?
        WHERE id = ?
      `).run(
        body.weight !== undefined ? Number(body.weight) : null,
        body.enabled !== undefined ? (body.enabled ? 1 : 0) : null,
        now, id
      );
      recalculateAllScores();
      return sendJson(res, 200, db.prepare('SELECT * FROM scoring_rules WHERE id = ?').get(id));
    }

    if (pathname === '/api/scoring-rules/recalculate' && method === 'POST') {
      recalculateAllScores();
      return sendJson(res, 200, { success: true, message: 'All scores recalculated successfully' });
    }

    if (pathname === '/api/settings' && method === 'GET') {
      const rows = db.prepare('SELECT key, value FROM settings').all();
      const settings = {};
      for (const r of rows) {
        try {
          settings[r.key] = JSON.parse(r.value);
        } catch {
          settings[r.key] = r.value;
        }
      }
      settings.dataPath = DATA_DIR;
      settings.databasePath = DB_PATH;
      return sendJson(res, 200, settings);
    }

    if (pathname === '/api/settings' && method === 'POST') {
      const body = await parseBody(req);
      const insertOrUpdate = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
      for (const [k, v] of Object.entries(body)) {
        insertOrUpdate.run(k, JSON.stringify(v));
      }
      return sendJson(res, 200, { success: true });
    }

    // -------------------------------------------------------------
    // 12. BACKUP & RESTORE & EXPORT
    // -------------------------------------------------------------
    if (pathname === '/api/backup' && method === 'POST') {
      const now = new Date();
      const timestamp = now.toISOString().replace(/[:.]/g, '-');
      const filename = `backup-v1-${timestamp}.json`;
      const backupPath = path.join(BACKUP_DIR, filename);

      const dump = {
        backupVersion: 1,
        createdAt: now.toISOString(),
        categories: db.prepare('SELECT * FROM categories').all(),
        tasks: db.prepare('SELECT * FROM tasks').all(),
        habits: db.prepare('SELECT * FROM habits').all(),
        habit_logs: db.prepare('SELECT * FROM habit_logs').all(),
        courses: db.prepare('SELECT * FROM courses').all(),
        classes: db.prepare('SELECT * FROM classes').all(),
        goals: db.prepare('SELECT * FROM goals').all(),
        routine_items: db.prepare('SELECT * FROM routine_items').all(),
        routine_logs: db.prepare('SELECT * FROM routine_logs').all(),
        activities: db.prepare('SELECT * FROM activities').all(),
        scoring_rules: db.prepare('SELECT * FROM scoring_rules').all(),
        daily_scores: db.prepare('SELECT * FROM daily_scores').all(),
        settings: db.prepare('SELECT * FROM settings').all(),
      };

      fs.writeFileSync(backupPath, JSON.stringify(dump, null, 2), 'utf-8');
      return sendJson(res, 200, { success: true, filename, path: backupPath, size: fs.statSync(backupPath).size });
    }

    if (pathname === '/api/backups' && method === 'GET') {
      const files = fs.readdirSync(BACKUP_DIR)
        .filter(f => f.endsWith('.json'))
        .map(f => {
          const stat = fs.statSync(path.join(BACKUP_DIR, f));
          return { filename: f, size: stat.size, createdAt: stat.mtime.toISOString() };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return sendJson(res, 200, files);
    }

    if (pathname === '/api/restore' && method === 'POST') {
      const body = await parseBody(req);
      let dump = body.dump;
      if (!dump && body.filename) {
        const fullPath = path.join(BACKUP_DIR, body.filename);
        if (fs.existsSync(fullPath)) {
          dump = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
        }
      }
      if (!dump) return sendJson(res, 400, { error: 'No backup data provided' });

      // Run restore inside transaction
      db.exec('BEGIN TRANSACTION;');
      try {
        db.exec(`
          DELETE FROM tasks;
          DELETE FROM habit_logs;
          DELETE FROM habits;
          DELETE FROM classes;
          DELETE FROM courses;
          DELETE FROM goals;
          DELETE FROM activities;
          DELETE FROM routine_logs;
          DELETE FROM routine_items;
          DELETE FROM scoring_rules;
          DELETE FROM daily_scores;
          DELETE FROM categories;
        `);

        if (dump.categories) {
          const insert = db.prepare('INSERT INTO categories (id, name, color, icon, isArchived, sortOrder, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
          for (const c of dump.categories) insert.run(c.id, c.name, c.color, c.icon, c.isArchived, c.sortOrder, c.createdAt, c.updatedAt);
        }
        if (dump.tasks) {
          const insert = db.prepare('INSERT INTO tasks (id, title, description, categoryId, priority, dueDate, scheduledTime, estimatedDuration, actualDuration, status, recurringRule, notes, completedAt, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
          for (const t of dump.tasks) insert.run(t.id, t.title, t.description, t.categoryId, t.priority, t.dueDate, t.scheduledTime, t.estimatedDuration, t.actualDuration, t.status, t.recurringRule, t.notes, t.completedAt, t.createdAt, t.updatedAt);
        }
        if (dump.habits) {
          const insert = db.prepare('INSERT INTO habits (id, name, categoryId, frequency, targetCount, unit, preferredTime, startDate, endDate, isActive, scoringWeight, scheduleDays, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
          for (const h of dump.habits) insert.run(h.id, h.name, h.categoryId, h.frequency, h.targetCount, h.unit, h.preferredTime, h.startDate, h.endDate, h.isActive, h.scoringWeight, h.scheduleDays, h.createdAt, h.updatedAt);
        }
        if (dump.habit_logs) {
          const insert = db.prepare('INSERT INTO habit_logs (id, habitId, date, completed, count, notes, completedAt, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
          for (const hl of dump.habit_logs) insert.run(hl.id, hl.habitId, hl.date, hl.completed, hl.count, hl.notes, hl.completedAt, hl.createdAt, hl.updatedAt);
        }
        if (dump.courses) {
          const insert = db.prepare('INSERT INTO courses (id, title, description, instructor, color, icon, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
          for (const co of dump.courses) insert.run(co.id, co.title, co.description, co.instructor, co.color, co.icon, co.createdAt, co.updatedAt);
        }
        if (dump.classes) {
          const insert = db.prepare('INSERT INTO classes (id, courseId, subject, chapter, classNumber, date, scheduledTime, durationMinutes, teacher, notes, status, attended, recordingWatched, notesCompleted, revisionCompleted, practiceCompleted, completedAt, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
          for (const cl of dump.classes) insert.run(cl.id, cl.courseId, cl.subject, cl.chapter, cl.classNumber, cl.date, cl.scheduledTime, cl.durationMinutes, cl.teacher, cl.notes, cl.status, cl.attended, cl.recordingWatched, cl.notesCompleted, cl.revisionCompleted, cl.practiceCompleted, cl.completedAt, cl.createdAt, cl.updatedAt);
        }
        if (dump.goals) {
          const insert = db.prepare('INSERT INTO goals (id, title, description, categoryId, targetValue, currentValue, unit, deadline, status, relatedTaskIds, relatedHabitIds, notes, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
          for (const g of dump.goals) insert.run(g.id, g.title, g.description, g.categoryId, g.targetValue, g.currentValue, g.unit, g.deadline, g.status, g.relatedTaskIds, g.relatedHabitIds, g.notes, g.createdAt, g.updatedAt);
        }
        if (dump.routine_items) {
          const insert = db.prepare('INSERT INTO routine_items (id, title, plannedTime, plannedDurationMinutes, categoryId, daysOfWeek, isActive, sortOrder, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
          for (const r of dump.routine_items) insert.run(r.id, r.title, r.plannedTime, r.plannedDurationMinutes, r.categoryId, r.daysOfWeek, r.isActive, r.sortOrder, r.createdAt, r.updatedAt);
        }
        if (dump.routine_logs) {
          const insert = db.prepare('INSERT INTO routine_logs (id, routineItemId, date, status, actualTime, notes, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
          for (const rl of dump.routine_logs) insert.run(rl.id, rl.routineItemId, rl.date, rl.status, rl.actualTime, rl.notes, rl.createdAt, rl.updatedAt);
        }
        if (dump.activities) {
          const insert = db.prepare('INSERT INTO activities (id, title, categoryId, activityType, startTime, endTime, durationMinutes, date, notes, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
          for (const a of dump.activities) insert.run(a.id, a.title, a.categoryId, a.activityType, a.startTime, a.endTime, a.durationMinutes, a.date, a.notes, a.createdAt, a.updatedAt);
        }
        if (dump.scoring_rules) {
          const insert = db.prepare('INSERT INTO scoring_rules (id, ruleKey, name, description, weight, enabled, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
          for (const sr of dump.scoring_rules) insert.run(sr.id, sr.ruleKey, sr.name, sr.description, sr.weight, sr.enabled, sr.createdAt, sr.updatedAt);
        }
        db.exec('COMMIT;');
      } catch (e) {
        db.exec('ROLLBACK;');
        throw e;
      }

      recalculateAllScores();
      return sendJson(res, 200, { success: true, message: 'Restore completed successfully' });
    }

    if (pathname === '/api/export/csv' && method === 'GET') {
      const table = urlObj.searchParams.get('table') || 'tasks';
      let rows = [];
      if (table === 'tasks') rows = db.prepare('SELECT * FROM tasks ORDER BY dueDate DESC').all();
      else if (table === 'classes') rows = db.prepare('SELECT * FROM classes ORDER BY date DESC').all();
      else if (table === 'habits') rows = db.prepare('SELECT * FROM habits').all();
      else if (table === 'daily_scores') rows = db.prepare('SELECT * FROM daily_scores ORDER BY date DESC').all();

      if (rows.length === 0) return sendCsv(res, `${table}.csv`, '');
      const headers = Object.keys(rows[0]);
      const csvLines = [headers.join(',')];
      for (const r of rows) {
        const line = headers.map(h => {
          const val = r[h] === null || r[h] === undefined ? '' : String(r[h]);
          return `"${val.replace(/"/g, '""')}"`;
        }).join(',');
        csvLines.push(line);
      }
      return sendCsv(res, `${table}-${today}.csv`, csvLines.join('\n'));
    }

    if (pathname === '/api/demo/seed' && method === 'POST') {
      seedDemoData();
      return sendJson(res, 200, { success: true, message: '30-day realistic sample data generated!' });
    }

    if (pathname === '/api/demo/clear' && method === 'POST') {
      clearDemoData();
      return sendJson(res, 200, { success: true, message: 'All demo data cleared. System is clean and ready.' });
    }

    if (pathname === '/api/clear-all' && method === 'POST') {
      const body = await parseBody(req);
      if (body.confirmation !== 'DELETE ALL LOCAL PRODUCTIVITY DATA') {
        return sendJson(res, 400, { error: 'Confirmation token does not match' });
      }
      clearDemoData();
      return sendJson(res, 200, { success: true, message: 'All local productivity data removed.' });
    }

    // -------------------------------------------------------------
    // 13. GLOBAL SEARCH
    // -------------------------------------------------------------
    if (pathname === '/api/search' && method === 'GET') {
      const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
      if (!q) return sendJson(res, 200, { tasks: [], classes: [], habits: [], goals: [] });

      const term = `%${q}%`;
      const tasks = db.prepare('SELECT * FROM tasks WHERE lower(title) LIKE ? OR lower(description) LIKE ? OR lower(notes) LIKE ? LIMIT 10').all(term, term, term);
      const classes = db.prepare('SELECT * FROM classes WHERE lower(subject) LIKE ? OR lower(chapter) LIKE ? OR lower(teacher) LIKE ? OR lower(notes) LIKE ? LIMIT 10').all(term, term, term, term);
      const habits = db.prepare('SELECT * FROM habits WHERE lower(name) LIKE ? LIMIT 10').all(term);
      const goals = db.prepare('SELECT * FROM goals WHERE lower(title) LIKE ? OR lower(description) LIKE ? LIMIT 10').all(term, term);

      return sendJson(res, 200, { tasks, classes, habits, goals });
    }

    // -------------------------------------------------------------
    // 14. NOTIFICATIONS
    // -------------------------------------------------------------
    if (pathname === '/api/notify' && method === 'POST') {
      const body = await parseBody(req);
      sendNotification(body.title || 'Productivity OS', body.message || 'Notification test', body.urgency || 'normal');
      return sendJson(res, 200, { success: true });
    }

    // -------------------------------------------------------------
    // 15. STATIC FILES (PRODUCTION FRONTEND)
    // -------------------------------------------------------------
    if (fs.existsSync(DIST_DIR)) {
      let filePath = path.join(DIST_DIR, pathname === '/' ? 'index.html' : pathname);
      if (!fs.existsSync(filePath)) {
        filePath = path.join(DIST_DIR, 'index.html'); // SPA fallback
      }
      if (fs.existsSync(filePath)) {
        const ext = path.extname(filePath);
        const mimeTypes = {
          '.html': 'text/html',
          '.js': 'text/javascript',
          '.css': 'text/css',
          '.json': 'application/json',
          '.png': 'image/png',
          '.svg': 'image/svg+xml',
          '.ico': 'image/x-icon',
          '.woff2': 'font/woff2',
        };
        res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
        return;
      }
    }

    // 404
    sendJson(res, 404, { error: 'Route not found' });
  } catch (err) {
    console.error('Server API error:', err);
    sendJson(res, 500, { error: err.message });
  }
});

function startServer() {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Productivity OS Server running at http://127.0.0.1:${PORT}`);
    startReminderService();
  });
}

module.exports = {
  server,
  startServer,
};

if (require.main === module) {
  startServer();
}
