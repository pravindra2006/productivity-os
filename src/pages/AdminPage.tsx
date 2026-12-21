import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ScoringRule, Category, AppSettings } from '../types';
import {
  Sliders, Plus, Save, RefreshCw, Trash2, Download,
  Upload, HardDrive, Bell, Terminal, ShieldAlert, CheckCircle2, Copy
} from 'lucide-react';

interface AdminPageProps {
  onRefreshAll: () => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({ onRefreshAll }) => {
  const [activeSection, setActiveSection] = useState<'scoring' | 'categories' | 'notifications' | 'waybar' | 'data'>('scoring');
  const [scoringRules, setScoringRules] = useState<ScoringRule[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [backups, setBackups] = useState<Array<{ filename: string; size: number; createdAt: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // New category state
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#10b981');
  const [newCatIcon, setNewCatIcon] = useState('Folder');

  // Hard delete confirmation state
  const [deleteConfirmation, setDeleteConfirmation] = useState('');

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [rulesRes, catsRes, setsRes, backsRes] = await Promise.all([
        api.getScoringRules(),
        api.getCategories(),
        api.getSettings(),
        api.getBackups(),
      ]);
      setScoringRules(rulesRes);
      setCategories(catsRes);
      setSettings(setsRes);
      setBackups(backsRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showStatus = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  // 1. Scoring rule change
  const handleRuleWeightChange = async (ruleId: string, weight: number) => {
    try {
      await api.updateScoringRule(ruleId, { weight });
      setScoringRules(prev => prev.map(r => r.id === ruleId ? { ...r, weight } : r));
    } catch (err) {
      console.error(err);
    }
  };

  const handleRuleToggle = async (ruleId: string, enabled: boolean) => {
    try {
      await api.updateScoringRule(ruleId, { enabled: enabled ? 1 : 0 });
      setScoringRules(prev => prev.map(r => r.id === ruleId ? { ...r, enabled: enabled ? 1 : 0 } : r));
    } catch (err) {
      console.error(err);
    }
  };

  const handleRecalculateScores = async () => {
    try {
      await api.recalculateScores();
      showStatus('All historical scores dynamically recalculated!');
      onRefreshAll();
    } catch (err) {
      console.error(err);
    }
  };

  // 2. Categories
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await api.createCategory({
        name: newCatName.trim(),
        color: newCatColor,
        icon: newCatIcon,
        sortOrder: categories.length + 1,
      });
      setNewCatName('');
      await loadAll();
      showStatus('Category created successfully!');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm('Delete this category? (If tasks or habits use it, it will be safely archived instead)')) return;
    try {
      const res = await api.deleteCategory(id);
      await loadAll();
      showStatus(res.message || 'Category deleted');
    } catch (err) {
      console.error(err);
    }
  };

  // 3. Backups & Data
  const handleCreateBackup = async () => {
    try {
      const res = await api.createBackup();
      await loadAll();
      showStatus(`Local backup created: ${res.filename} (${(res.size / 1024).toFixed(1)} KB)`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRestoreBackup = async (filename: string) => {
    if (!window.confirm(`Restore database from ${filename}? This replaces current data with the backup snapshot.`)) return;
    try {
      await api.restoreBackup(filename);
      await loadAll();
      onRefreshAll();
      showStatus('Database successfully restored from backup snapshot!');
    } catch (err) {
      console.error(err);
    }
  };

  const handleSeedDemoData = async () => {
    try {
      await api.seedDemoData();
      await loadAll();
      onRefreshAll();
      showStatus('Realistic 30-day sample data generated!');
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearDemoData = async () => {
    if (!window.confirm('Clear all demo data and start with an empty database?')) return;
    try {
      await api.clearDemoData();
      await loadAll();
      onRefreshAll();
      showStatus('All sample data cleared. Ready for real tracking!');
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAllData = async () => {
    if (deleteConfirmation !== 'DELETE ALL LOCAL PRODUCTIVITY DATA') {
      alert('Please type the exact phrase to confirm wiping all local data.');
      return;
    }
    try {
      await api.clearAllData();
      setDeleteConfirmation('');
      await loadAll();
      onRefreshAll();
      showStatus('All local database records wiped.');
    } catch (err) {
      console.error(err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showStatus('Copied configuration to clipboard!');
  };

  const waybarConfigSnippet = `{
  "custom/productivity": {
    "format": "{}",
    "return-type": "json",
    "exec": "$HOME/.local/bin/productivity-status --json",
    "interval": 30,
    "on-click": "$HOME/.local/bin/productivity-os",
    "on-click-right": "$HOME/.local/bin/productivity-status --tooltip | xargs -0 notify-send 'Productivity OS'",
    "tooltip": true
  }
}`;

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="border-b border-neutral-800 pb-5">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Sliders className="h-5 w-5 text-emerald-400" />
          <span>System Administration & Customization Center</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-1">
          Configure scoring rules, category weights, Linux notifications, Waybar integration & local backups
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-900 bg-emerald-950/60 p-3 text-xs text-emerald-300 font-medium flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Navigation Sub-tabs */}
      <div className="flex flex-wrap gap-2 text-xs font-semibold">
        {[
          { id: 'scoring', label: 'Scoring Rules & Weights' },
          { id: 'categories', label: 'Categories' },
          { id: 'notifications', label: 'Linux Desktop Notifications' },
          { id: 'waybar', label: 'Waybar & Omarchy Integration' },
          { id: 'data', label: 'Local Storage, Backups & Maintenance' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveSection(tab.id as any)}
            className={`rounded-xl px-3.5 py-2 border transition ${
              activeSection === tab.id
                ? 'bg-neutral-800 text-white border-neutral-700 shadow'
                : 'bg-neutral-900/60 text-neutral-400 border-neutral-800 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. SCORING RULES */}
      {activeSection === 'scoring' && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-white">Dynamic Scoring Engine Weights</h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Adjust points for each activity. Daily scores are normalized against your daily target (default: 60 pts).
              </p>
            </div>
            <button
              onClick={handleRecalculateScores}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-500 transition self-start sm:self-auto"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Apply & Recalculate All Days</span>
            </button>
          </div>

          <div className="space-y-3">
            {scoringRules.map(rule => (
              <div
                key={rule.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-neutral-800 bg-neutral-950/60 p-4 gap-3"
              >
                <div>
                  <div className="font-bold text-white text-sm">{rule.name}</div>
                  <div className="text-xs text-neutral-400 mt-0.5">{rule.description}</div>
                  <div className="text-[10px] font-mono text-neutral-500 mt-1">Key: {rule.ruleKey}</div>
                </div>

                <div className="flex items-center gap-4 self-end sm:self-auto">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-neutral-400">Weight:</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={rule.weight}
                      onChange={e => handleRuleWeightChange(rule.id, Number(e.target.value))}
                      className="w-16 rounded-lg border border-neutral-800 bg-neutral-900 px-2 py-1 text-center font-mono text-sm font-bold text-emerald-400 focus:border-emerald-500 focus:outline-none"
                    />
                    <span className="text-xs font-bold text-neutral-400">pts</span>
                  </div>

                  <label className="flex items-center gap-1.5 cursor-pointer text-xs text-neutral-300">
                    <input
                      type="checkbox"
                      checked={!!rule.enabled}
                      onChange={e => handleRuleToggle(rule.id, e.target.checked)}
                      className="rounded border-neutral-700 text-emerald-500 bg-neutral-800"
                    />
                    <span>Active</span>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. CATEGORIES */}
      {activeSection === 'categories' && (
        <div className="space-y-6">
          {/* Add Category */}
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-4">
            <h3 className="text-base font-bold text-white">Create New Category</h3>
            <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                placeholder="Category Name (e.g. Competitive Exams)"
                value={newCatName}
                onChange={e => setNewCatName(e.target.value)}
                className="flex-1 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newCatColor}
                  onChange={e => setNewCatColor(e.target.value)}
                  className="h-9 w-10 cursor-pointer rounded-lg border border-neutral-800 bg-neutral-950 p-1"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-500 transition"
                >
                  Add Category
                </button>
              </div>
            </form>
          </div>

          {/* Existing Categories */}
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-3">
            <h3 className="text-base font-bold text-white">Active Categories ({categories.length})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categories.map(cat => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-950/60 p-3.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <div>
                      <span className="font-bold text-white text-sm">{cat.name}</span>
                      {cat.isArchived ? (
                        <span className="ml-2 rounded bg-neutral-800 px-1 py-0.2 text-[9px] text-neutral-400">Archived</span>
                      ) : null}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="p-1 text-neutral-500 hover:text-rose-400 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. NOTIFICATIONS */}
      {activeSection === 'notifications' && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-5">
          <div className="border-b border-neutral-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-400" />
              <span>Native Linux Offline Notifications (notify-send)</span>
            </h3>
            <p className="text-xs text-neutral-400 mt-1">
              Dispatches native system notifications for classes starting in 15 minutes, upcoming tasks, and streak warnings
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-4 rounded-xl border border-neutral-800 bg-neutral-950">
              <div>
                <div className="font-bold text-white text-sm">Background Notification Loop</div>
                <div className="text-neutral-400 mt-0.5">Runs locally every 60 seconds via Productivity OS background daemon</div>
              </div>
              <button
                onClick={async () => {
                  await api.sendNotification('Productivity OS Test', 'Offline notifications are configured and functioning correctly! ⚡');
                  showStatus('Dispatched test desktop notification!');
                }}
                className="rounded-xl bg-neutral-800 px-4 py-2 font-semibold text-white hover:bg-neutral-700 transition"
              >
                Send Test Notification
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. WAYBAR INTEGRATION */}
      {activeSection === 'waybar' && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-5">
          <div className="border-b border-neutral-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Terminal className="h-5 w-5 text-cyan-400" />
              <span>Waybar & Linux Desktop Status Module</span>
            </h3>
            <p className="text-xs text-neutral-400 mt-1">
              The CLI bridge tool <code className="text-emerald-400 font-mono">productivity-status</code> is installed at <code className="text-neutral-300 font-mono">~/.local/bin/productivity-status</code> and directly queries local SQLite with zero network overhead.
            </p>
          </div>

          {/* Test CLI Commands */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase text-neutral-400">Available Terminal Commands</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
              <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800">
                <span className="text-neutral-400">$</span> productivity-status --json
                <p className="text-[10px] text-neutral-500 font-sans mt-1">Outputs Waybar-ready JSON payload</p>
              </div>
              <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800">
                <span className="text-neutral-400">$</span> productivity-status --score
                <p className="text-[10px] text-neutral-500 font-sans mt-1">Outputs today's score (e.g. 100%)</p>
              </div>
              <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800">
                <span className="text-neutral-400">$</span> productivity-status --streak
                <p className="text-[10px] text-neutral-500 font-sans mt-1">Outputs active streak in days</p>
              </div>
              <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800">
                <span className="text-neutral-400">$</span> productivity-status --study
                <p className="text-[10px] text-neutral-500 font-sans mt-1">Outputs study hours (e.g. 6h59m)</p>
              </div>
            </div>
          </div>

          {/* Waybar Config Snippet */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase text-neutral-400">Waybar Module Definition (~/.config/waybar/config.jsonc)</h4>
              <button
                onClick={() => copyToClipboard(waybarConfigSnippet)}
                className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy JSON</span>
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 text-[11px] font-mono text-neutral-300 overflow-x-auto">
              {waybarConfigSnippet}
            </pre>
          </div>
        </div>
      )}

      {/* 5. DATA, BACKUP & MAINTENANCE */}
      {activeSection === 'data' && (
        <div className="space-y-6">
          {/* Storage Information */}
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <HardDrive className="h-5 w-5 text-emerald-400" />
              <span>Local Filesystem Directory Architecture</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800">
                <span className="text-neutral-500 block text-[10px] font-sans">SQLite Database File</span>
                <span className="text-emerald-400">~/.local/share/productivity-os/database/productivity.db</span>
              </div>
              <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800">
                <span className="text-neutral-500 block text-[10px] font-sans">Backup Snapshots</span>
                <span className="text-cyan-400">~/.local/share/productivity-os/backups/</span>
              </div>
            </div>
          </div>

          {/* Backup & Restore */}
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Versioned Local Backups</h3>
              <button
                onClick={handleCreateBackup}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-emerald-500 transition"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Create New Backup</span>
              </button>
            </div>

            {backups.length === 0 ? (
              <div className="text-xs text-neutral-500 py-4 text-center">No backup snapshots created yet.</div>
            ) : (
              <div className="space-y-2">
                {backups.map(b => (
                  <div
                    key={b.filename}
                    className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-950/60 p-3 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-white">{b.filename}</div>
                      <div className="text-[10px] text-neutral-500 mt-0.5">
                        Size: {(b.size / 1024).toFixed(1)} KB • Created: {new Date(b.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRestoreBackup(b.filename)}
                      className="rounded-lg bg-neutral-800 px-3 py-1 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 transition"
                    >
                      Restore Snapshot
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Demo Data Management */}
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-4">
            <h3 className="text-base font-bold text-white">Demo Data Controls</h3>
            <p className="text-xs text-neutral-400">
              Populate or clear 30 days of realistic sample data for testing heatmaps, streaks, and charts.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleSeedDemoData}
                className="rounded-xl bg-neutral-800 px-4 py-2 text-xs font-semibold text-emerald-400 border border-emerald-800/60 hover:bg-emerald-950/40 transition"
              >
                Seed 30-Day Demo Data
              </button>
              <button
                onClick={handleClearDemoData}
                className="rounded-xl bg-neutral-800 px-4 py-2 text-xs font-semibold text-rose-400 border border-rose-800/60 hover:bg-rose-950/40 transition"
              >
                Clear Demo Data
              </button>
            </div>
          </div>

          {/* Hard Nuclear Delete All Data */}
          <div className="rounded-2xl border border-rose-900/50 bg-rose-950/20 p-6 space-y-4">
            <div className="flex items-center gap-2 text-rose-400">
              <ShieldAlert className="h-5 w-5" />
              <h3 className="text-base font-bold">Nuclear Wipe: Delete All Productivity Data</h3>
            </div>
            <p className="text-xs text-neutral-300">
              To delete all stored tasks, habits, classes, activities, routine logs and scores from local SQLite, type:
              <strong className="block font-mono text-rose-300 mt-1 select-all">DELETE ALL LOCAL PRODUCTIVITY DATA</strong>
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Type confirmation phrase..."
                value={deleteConfirmation}
                onChange={e => setDeleteConfirmation(e.target.value)}
                className="flex-1 rounded-xl border border-rose-900/60 bg-neutral-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
              />
              <button
                onClick={handleClearAllData}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 transition"
              >
                Wipe All Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
