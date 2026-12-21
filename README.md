# ⚡ Productivity OS — Personal Life, Study, Habit & Progress Tracking System

> **A Complete Offline-First Personal Productivity Operating System for Linux & Omarchy**  
> GitHub Contribution Graph • Weighted Scoring Engine • Habit Tracker • Online Class Tracker • Task Manager • Daily Routine • Focus Timer • Backlog • Waybar Integration • Local SQLite

---

## 🌟 Overview

Productivity OS is an offline-first **personal productivity operating system** designed specifically for Linux (Arch / Omarchy) users. All data physically resides in a local SQLite database on your machine—no cloud, no remote APIs, and no telemetry.

### Key Capabilities
- **GitHub-Style Contribution Graph**: 365-day heatmap with 5-tier productivity intensity levels, hover breakdowns, and single-click drill-down into any day's full activities.
- **Dynamic Scoring Engine**: Customizable weighted scoring (urgent/high tasks, online classes, lecture revisions, problem practice, habits, study hours, morning routine) normalized to 0–100%.
- **Dedicated Online Class Tracker**: Complete tracking of lectures, courses, teachers, and chapters with a 5-point checklist (*Attendance*, *Recording*, *Notes*, *Revision*, *Practice*) and subject-wise analytics.
- **Habit Tracker**: Daily/weekly habits with streak monitoring, weighted scoring, and 7-day matrix check-off grid.
- **Task Management**: Priority-weighted (Urgent, High, Medium, Low), scheduled times, estimated durations, and recurring rules.
- **Daily Routine Checkpoints**: Planned vs. actual timeline execution.
- **Live Focus Timer**: Stopwatch and Pomodoro sessions logged directly to your local database.
- **Backlog Management**: Auto-identifies overdue tasks, missed lectures, and incomplete revisions with single-click rescheduling.
- **Reports & Analytics**: Weekly, monthly (month-over-month % comparisons), and yearly reviews with rule-based natural language summaries and PDF/CSV export.
- **Waybar & Omarchy Integration**: Ultra-fast CLI bridge (`productivity-status`) reading local SQLite in `<10ms` without network overhead.
- **Native Desktop Notifications**: Offline alerts for classes starting in 15 minutes, scheduled tasks, and streak warnings via `notify-send`.

---

## 📁 Local Storage Architecture

In accordance with standard Linux filesystem conventions:

```
~/.local/share/productivity-os/
├── database/
│   └── productivity.db       # Native SQLite v3 database file
├── backups/
│   └── backup-v1-*.json      # Versioned JSON full database snapshots
├── exports/
│   └── *.csv                 # Exported task, class, and score reports
└── logs/
    └── server.log            # Background daemon log
```

Your data belongs strictly to you and remains on your physical machine.

---

## 🚀 Quick Launch & Running

### 1. Launch the Desktop Application
Run any of the following from your terminal, app launcher (Rofi / Wofi / Omarchy menu), or desktop icon:
```bash
productivity-os
# or
omarchy-productivity
```
*If running Brave or Chromium, it launches as a frameless, standalone desktop window.*

### 2. Background Daemon Service
Productivity OS runs as a lightweight `systemd` user service:
```bash
# Check status
systemctl --user status productivity-os.service

# Restart service
systemctl --user restart productivity-os.service
```

### 3. Development & Build Commands
```bash
cd ~/productivity-os

# Development mode (Hot-reload)
npm run dev

# Production build
npm run build

# Direct server run
npm run server
```

---

## 🖥️ Waybar Integration

Productivity OS includes a dedicated CLI bridge at `~/.local/bin/productivity-status`:

### CLI Commands
```bash
# Full Waybar-compliant JSON payload
productivity-status --json

# Compact status
productivity-status --compact

# Specific metrics
productivity-status --score      # e.g. 100%
productivity-status --streak     # e.g. 18
productivity-status --study      # e.g. 6h59m
productivity-status --tasks      # e.g. 3/3
productivity-status --classes    # e.g. 1/1
productivity-status --tooltip    # Full multiline status text
```

### Add to Waybar

1. **Module Definition** (`~/.config/waybar/modules/productivity.jsonc`):
```jsonc
{
  "custom/productivity": {
    "format": "{}",
    "return-type": "json",
    "exec": "$HOME/.local/bin/productivity-status --json",
    "interval": 30,
    "on-click": "$HOME/.local/bin/productivity-os",
    "on-click-right": "$HOME/.local/bin/productivity-status --tooltip | xargs -0 notify-send 'Productivity OS Summary'",
    "tooltip": true
  }
}
```

2. **Add to Waybar Layout** (`~/.config/waybar/config.jsonc`):
Include `"custom/productivity"` in your `"modules-right"` or `"modules-center"` array, and include `"modules/productivity.jsonc"`.

3. **Styling** (`~/.config/waybar/modules/productivity.css`):
```css
#custom-productivity {
  padding: 0 10px;
  margin: 0 4px;
  border-radius: 8px;
  background-color: rgba(24, 24, 27, 0.7);
  color: #e4e4e7;
  font-weight: 500;
}
#custom-productivity.excellent {
  color: #34d399;
  border-bottom: 2px solid #10b981;
}
#custom-productivity.good {
  color: #38bdf8;
  border-bottom: 2px solid #06b6d4;
}
#custom-productivity.moderate {
  color: #fbbf24;
  border-bottom: 2px solid #f59e0b;
}
```

---

## ⌨️ Global Keyboard Shortcuts

| Shortcut | Action |
|:---:|:---|
| <kbd>/</kbd> | Open Global Search |
| <kbd>N</kbd> | Quick Add Task |
| <kbd>H</kbd> | Quick Add Habit |
| <kbd>C</kbd> | Quick Add Online Class |
| <kbd>D</kbd> | Go to Dashboard |
| <kbd>T</kbd> | Go to Today Page |
| <kbd>B</kbd> | Go to Backlog |
| <kbd>G</kbd> | Go to Goals |

---

## 💾 Backups, Restore & Demo Data

### Create a Backup
In the **Admin Panel** (`/admin`), navigate to **Local Storage & Backups** and click **Create New Backup**, or run:
```bash
curl -X POST http://127.0.0.1:4884/api/backup
```
Snapshots are stored in `~/.local/share/productivity-os/backups/`.

### Restore a Snapshot
Click **Restore Snapshot** next to any versioned backup file in the Admin Panel.

### Demo Data Controls
- **Seed 30-Day Demo Data**: Generates realistic sample data for testing all heatmaps, charts, reports, and streaks.
- **Clear Demo Data**: Single-click wipe of sample data, leaving your database clean and ready for personal use.

---

## 🛠️ Troubleshooting

- **Service not responding**: Run `systemctl --user restart productivity-os.service` and inspect logs at `~/.local/share/productivity-os/logs/server.log`.
- **Port Conflict**: By default, the bridge server runs on port `4884`. Override via `PORT=XXXX` in `~/.config/systemd/user/productivity-os.service`.
- **Database Inspection**: Inspect directly using standard SQLite:
  ```bash
  sqlite3 ~/.local/share/productivity-os/database/productivity.db "SELECT * FROM daily_scores ORDER BY date DESC LIMIT 5;"
  ```
