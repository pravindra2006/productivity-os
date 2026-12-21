#!/usr/bin/env node
const path = require('node:path');
const os = require('node:os');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.PRODUCTIVITY_DATA_DIR || path.join(os.homedir(), '.local', 'share', 'productivity-os');
const DB_PATH = path.join(DATA_DIR, 'database', 'productivity.db');

function formatMinutes(mins) {
  if (!mins) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h${m}m`;
}

function getStatusData() {
  const today = new Date().toISOString().split('T')[0];
  let db = null;

  try {
    db = new DatabaseSync(DB_PATH);
  } catch (err) {
    return {
      text: "⚡ 0% | 🔥 0",
      tooltip: "Productivity OS is initializing...",
      class: "idle",
      score: 0,
      streak: 0,
      tasksCompleted: 0,
      tasksTotal: 0,
      studyMinutes: 0,
      classesCompleted: 0,
      classesTotal: 0,
    };
  }

  try {
    // 1. Get today's score
    const scoreRow = db.prepare('SELECT * FROM daily_scores WHERE date = ?').get(today);

    // 2. Fallback query if daily_scores not yet calculated for today
    let score = scoreRow ? scoreRow.score : 0;
    let tasksCompleted = scoreRow ? scoreRow.tasksCompleted : 0;
    let tasksTotal = scoreRow ? scoreRow.tasksTotal : 0;
    let habitsCompleted = scoreRow ? scoreRow.habitsCompleted : 0;
    let habitsTotal = scoreRow ? scoreRow.habitsTotal : 0;
    let classesCompleted = scoreRow ? scoreRow.classesCompleted : 0;
    let classesTotal = scoreRow ? scoreRow.classesTotal : 0;
    let studyMinutes = scoreRow ? scoreRow.studyMinutes : 0;

    if (!scoreRow) {
      const taskCount = db.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN status='COMPLETED' THEN 1 ELSE 0 END) as done FROM tasks WHERE dueDate = ?").get(today);
      if (taskCount) {
        tasksTotal = taskCount.total || 0;
        tasksCompleted = taskCount.done || 0;
      }
    }

    // 3. Streak calculation
    const pastDays = db.prepare('SELECT date, score FROM daily_scores WHERE date <= ? ORDER BY date DESC').all(today);
    let streak = 0;
    let checkDate = new Date();
    let checkDateStr = checkDate.toISOString().split('T')[0];

    // Map by date
    const dateMap = new Map();
    for (const r of pastDays) dateMap.set(r.date, r);

    // If today is not yet >= 25, check if yesterday was part of streak
    if (!dateMap.get(checkDateStr) || dateMap.get(checkDateStr).score < 25) {
      checkDate = new Date(Date.now() - 86400000);
      checkDateStr = checkDate.toISOString().split('T')[0];
    }

    while (true) {
      const entry = dateMap.get(checkDateStr);
      if (entry && entry.score >= 25) {
        streak++;
        checkDate = new Date(checkDate.getTime() - 86400000);
        checkDateStr = checkDate.toISOString().split('T')[0];
      } else {
        break;
      }
    }

    // Determine status badge class for CSS styling
    let statusClass = "low";
    if (score >= 75) statusClass = "excellent";
    else if (score >= 50) statusClass = "good";
    else if (score >= 25) statusClass = "moderate";

    const formattedStudy = formatMinutes(studyMinutes);

    // Formatted display text
    // E.g. "87% 🔥12 📚3h25m" or "⚡ 87% | 🔥 12 | ✓ 8/10"
    const text = `⚡ ${score}%  🔥 ${streak}  📚 ${formattedStudy}  ✓ ${tasksCompleted}/${tasksTotal}`;

    // Rich tooltip for Waybar hover
    const tooltip = [
      `Productivity Operating System`,
      `Date: ${today}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `⚡ Daily Score: ${score}/100 (${statusClass.toUpperCase()})`,
      `🔥 Active Streak: ${streak} day${streak === 1 ? '' : 's'}`,
      `📚 Study Time: ${formattedStudy}`,
      `✓ Tasks Completed: ${tasksCompleted} of ${tasksTotal}`,
      `🎓 Classes Completed: ${classesCompleted} of ${classesTotal}`,
      `🌿 Habits Completed: ${habitsCompleted} of ${habitsTotal}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `[Left Click] Open Productivity OS`,
      `[Right Click] Quick Actions Menu`
    ].join('\n');

    return {
      text,
      tooltip,
      class: statusClass,
      percentage: score,
      score,
      streak,
      tasksCompleted,
      tasksTotal,
      studyMinutes,
      classesCompleted,
      classesTotal,
      habitsCompleted,
      habitsTotal,
    };
  } catch (err) {
    return {
      text: "⚡ 0%",
      tooltip: `Database error: ${err.message}`,
      class: "error",
      score: 0,
      streak: 0,
    };
  }
}

// CLI argument handler
const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h')) {
  console.log(`
Productivity Status CLI for Waybar & Omarchy
Usage: productivity-status [options]

Options:
  --json         Print full JSON payload (Waybar compatible)
  --score        Print today's productivity score (0-100)
  --streak       Print current streak days
  --tasks        Print tasks ratio (completed/total)
  --study        Print formatted study time (e.g. 3h 25m)
  --classes      Print classes ratio (completed/total)
  --compact      Print compact one-line status
  --tooltip      Print detailed tooltip text
  -h, --help     Show this help message
`);
  process.exit(0);
}

const data = getStatusData();

if (args.includes('--score')) {
  console.log(`${data.score}%`);
} else if (args.includes('--streak')) {
  console.log(`${data.streak}`);
} else if (args.includes('--tasks')) {
  console.log(`${data.tasksCompleted}/${data.tasksTotal}`);
} else if (args.includes('--study')) {
  console.log(formatMinutes(data.studyMinutes));
} else if (args.includes('--classes')) {
  console.log(`${data.classesCompleted}/${data.classesTotal}`);
} else if (args.includes('--compact')) {
  console.log(`⚡ ${data.score}% | 🔥 ${data.streak} | 📚 ${formatMinutes(data.studyMinutes)}`);
} else if (args.includes('--tooltip')) {
  console.log(data.tooltip);
} else {
  // Default is Waybar json output
  console.log(JSON.stringify(data));
}
