const { spawn } = require('node:child_process');
const { getDb } = require('./db.cjs');

/**
 * Send a native Linux desktop notification using notify-send
 */
function sendNotification(title, message, urgency = 'normal') {
  try {
    const proc = spawn('notify-send', [
      '-a', 'Productivity OS',
      '-u', urgency,
      '-i', 'calendar-check',
      title,
      message,
    ], { stdio: 'ignore' });
    proc.on('error', (err) => {
      console.warn('Failed to dispatch notify-send:', err.message);
    });
  } catch (err) {
    console.warn('Notification spawn error:', err.message);
  }
}

// Track sent reminders to avoid repeating within the same hour
const sentNotifications = new Set();

/**
 * Run reminder check
 */
function checkReminders() {
  try {
    const db = getDb();
    const settingsRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('enableDesktopNotifications');
    const enabled = settingsRow ? JSON.parse(settingsRow.value) : true;
    if (!enabled) return;

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    const currentTimeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`;

    // 1. Check upcoming online classes scheduled today
    const upcomingClasses = db.prepare(`
      SELECT id, subject, chapter, classNumber, scheduledTime
      FROM classes
      WHERE date = ? AND status != 'COMPLETED' AND scheduledTime IS NOT NULL
    `).all(todayStr);

    for (const c of upcomingClasses) {
      if (!c.scheduledTime) continue;
      const [cH, cM] = c.scheduledTime.split(':').map(Number);
      const classMins = cH * 60 + cM;
      const curMins = currentHour * 60 + currentMin;
      const diff = classMins - curMins;

      // Notify if class starts in 10-15 minutes
      if (diff >= 5 && diff <= 15) {
        const key = `class-${c.id}-${todayStr}`;
        if (!sentNotifications.has(key)) {
          sentNotifications.add(key);
          const className = `${c.subject}${c.chapter ? ' — ' + c.chapter : ''} (#${c.classNumber})`;
          sendNotification('Online Class Starting Soon', `${className} starts in ${diff} minutes!`, 'critical');
        }
      }
    }

    // 2. Check upcoming scheduled tasks
    const upcomingTasks = db.prepare(`
      SELECT id, title, priority, scheduledTime
      FROM tasks
      WHERE dueDate = ? AND status = 'TODO' AND scheduledTime IS NOT NULL
    `).all(todayStr);

    for (const t of upcomingTasks) {
      if (!t.scheduledTime) continue;
      const [tH, tM] = t.scheduledTime.split(':').map(Number);
      const taskMins = tH * 60 + tM;
      const curMins = currentHour * 60 + currentMin;
      const diff = taskMins - curMins;

      if (diff >= 5 && diff <= 15) {
        const key = `task-${t.id}-${todayStr}`;
        if (!sentNotifications.has(key)) {
          sentNotifications.add(key);
          sendNotification(`Task Reminder [${t.priority}]`, `"${t.title}" is scheduled at ${t.scheduledTime}`, 'normal');
        }
      }
    }

    // 3. Evening streak warning (around 20:00 or 21:00)
    if (currentHour === 20 && currentMin === 0) {
      const key = `streak-check-${todayStr}`;
      if (!sentNotifications.has(key)) {
        sentNotifications.add(key);
        const scoreRow = db.prepare('SELECT score, tasksCompleted, habitsCompleted FROM daily_scores WHERE date = ?').get(todayStr);
        const score = scoreRow ? scoreRow.score : 0;
        if (score < 25) {
          sendNotification('Productivity Streak At Risk! 🔥', `Today's score is currently ${score}%. Complete your habits or tasks to keep your streak alive!`, 'critical');
        } else {
          sendNotification('Great Progress Today! ⚡', `Your daily productivity score is currently ${score}%. Keep going!`, 'normal');
        }
      }
    }
  } catch (err) {
    console.warn('Error in reminder loop:', err);
  }
}

let reminderInterval = null;
function startReminderService() {
  if (reminderInterval) clearInterval(reminderInterval);
  // Check every 60 seconds
  reminderInterval = setInterval(checkReminders, 60000);
  // Run an immediate check
  setTimeout(checkReminders, 2000);
}

module.exports = {
  sendNotification,
  startReminderService,
  checkReminders,
};
