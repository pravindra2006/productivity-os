import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { AppSettings } from '../types';
import {
  Settings, ShieldCheck, Keyboard, HardDrive, User,
  CheckCircle2, Save, Terminal
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(console.error);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      await api.saveSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error(err);
    }
  };

  if (!settings) {
    return <div className="py-12 text-center text-xs text-neutral-400">Loading settings...</div>;
  }

  return (
    <div className="space-y-6 pb-16 max-w-4xl">
      {/* Header */}
      <div className="border-b border-neutral-800 pb-5">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Settings className="h-5 w-5 text-emerald-400" />
          <span>System Settings & Local Privacy</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-1">
          Manage local user preferences, keyboard shortcuts reference and privacy verification
        </p>
      </div>

      {saved && (
        <div className="rounded-xl border border-emerald-900 bg-emerald-950/60 p-3 text-xs text-emerald-300 font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>Settings saved successfully!</span>
        </div>
      )}

      {/* Privacy Badge Card */}
      <div className="rounded-2xl border border-emerald-800/40 bg-gradient-to-br from-emerald-950/30 to-neutral-950 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">Local Data Only</h3>
              <span className="rounded-full bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-800/60">
                100% OFFLINE
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              Zero telemetry, zero external APIs, zero cloud synchronisation. All productivity records physically reside on your local NVMe/SSD.
            </p>
          </div>
        </div>
      </div>

      {/* User Preferences Form */}
      <form onSubmit={handleSave} className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <User className="h-4 w-4 text-emerald-400" />
          <span>User Profile & Target Calibration</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-neutral-400 mb-1 font-semibold">User Display Name</label>
            <input
              type="text"
              value={settings.userName}
              onChange={e => setSettings({ ...settings, userName: e.target.value })}
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-neutral-400 mb-1 font-semibold">Target Daily Points for 100% Score</label>
            <input
              type="number"
              min="20"
              max="200"
              value={settings.targetDailyPoints}
              onChange={e => setSettings({ ...settings, targetDailyPoints: Number(e.target.value) })}
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
            />
            <span className="text-[10px] text-neutral-500 mt-0.5 block">Points required to achieve an 'Excellent' (100) score.</span>
          </div>

          <div>
            <label className="block text-neutral-400 mb-1 font-semibold">Class & Task Notification Lead Time</label>
            <select
              value={settings.notificationLeadMinutes}
              onChange={e => setSettings({ ...settings, notificationLeadMinutes: Number(e.target.value) })}
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value={10}>10 minutes before</option>
              <option value={15}>15 minutes before</option>
              <option value={30}>30 minutes before</option>
            </select>
          </div>

          <div>
            <label className="block text-neutral-400 mb-1 font-semibold">First Day of Week</label>
            <select
              value={settings.startOfWeek}
              onChange={e => setSettings({ ...settings, startOfWeek: e.target.value })}
              className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="monday">Monday (Standard)</option>
              <option value="sunday">Sunday</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-neutral-800 flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-500 transition"
          >
            <Save className="h-4 w-4" />
            <span>Save Preferences</span>
          </button>
        </div>
      </form>

      {/* Keyboard Shortcuts Reference */}
      <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-cyan-400" />
          <span>Global Keyboard Shortcuts</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono">
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-950 border border-neutral-800">
            <span className="text-neutral-400 font-sans">Quick Add Task</span>
            <kbd className="rounded bg-neutral-800 px-2 py-0.5 text-emerald-400 border border-neutral-700">N</kbd>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-950 border border-neutral-800">
            <span className="text-neutral-400 font-sans">Quick Add Habit</span>
            <kbd className="rounded bg-neutral-800 px-2 py-0.5 text-amber-400 border border-neutral-700">H</kbd>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-950 border border-neutral-800">
            <span className="text-neutral-400 font-sans">Quick Add Class</span>
            <kbd className="rounded bg-neutral-800 px-2 py-0.5 text-cyan-400 border border-neutral-700">C</kbd>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-950 border border-neutral-800">
            <span className="text-neutral-400 font-sans">Global Search</span>
            <kbd className="rounded bg-neutral-800 px-2 py-0.5 text-neutral-300 border border-neutral-700">/</kbd>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-950 border border-neutral-800">
            <span className="text-neutral-400 font-sans">Go to Dashboard</span>
            <kbd className="rounded bg-neutral-800 px-2 py-0.5 text-neutral-300 border border-neutral-700">D</kbd>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-950 border border-neutral-800">
            <span className="text-neutral-400 font-sans">Go to Today Page</span>
            <kbd className="rounded bg-neutral-800 px-2 py-0.5 text-neutral-300 border border-neutral-700">T</kbd>
          </div>
        </div>
      </div>
    </div>
  );
};
