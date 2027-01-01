import {
  AlertTriangle,
  Download,
  Eraser,
  RotateCcw,
  Save,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { AVATAR_OPTIONS } from '../utils/gameLogic';

export function SettingsPage() {
  const {
    state,
    updateProfile,
    updateSettings,
    exportData,
    importData,
    clearDemoData,
    resetAllData,
  } = useGame();

  const [name, setName] = useState(state.profile.name);
  const [title, setTitle] = useState(state.profile.title);
  const [avatar, setAvatar] = useState(state.profile.avatar);
  const [savedMsg, setSavedMsg] = useState(false);

  const [focusMins, setFocusMins] = useState(state.settings.focusDefaults.focus);
  const [shortMins, setShortMins] = useState(state.settings.focusDefaults.shortBreak);
  const [longMins, setLongMins] = useState(state.settings.focusDefaults.longBreak);
  const [dailyTarget, setDailyTarget] = useState(state.settings.dailyQuestTarget);

  const [importError, setImportError] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [includeSensitiveExport, setIncludeSensitiveExport] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || 'PLAYER ONE',
      title: title.trim() || 'Shadow Challenger',
      avatar,
    });
    updateSettings({
      dailyQuestTarget: Math.max(1, Math.min(30, dailyTarget)),
      focusDefaults: {
        ...state.settings.focusDefaults,
        focus: Math.max(5, Math.min(120, focusMins)),
        shortBreak: Math.max(1, Math.min(30, shortMins)),
        longBreak: Math.max(5, Math.min(60, longMins)),
      },
    });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2200);
  };

  const handleExport = () => {
    const json = exportData(includeSensitiveExport);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifequest-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importData(String(reader.result || ''));
      if (!res.ok) {
        setImportError(res.error || 'Import failed.');
      } else {
        setImportError('');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="text-[11px] font-gaming tracking-[0.22em] text-cyan-300 uppercase">
          System Configuration
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
          SETTINGS
        </h1>
      </div>

      {/* Player Profile & Preferences */}
      <form onSubmit={handleSaveProfile} className="rpg-card rounded-3xl p-6 space-y-5">
        <h2 className="font-display text-sm font-bold tracking-wider text-white">
          PLAYER PROFILE
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
              Player Name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rpg-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-gaming uppercase text-slate-400 mb-1.5">
              Character Title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rpg-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-gaming uppercase text-slate-400 mb-2">
            Avatar Emblem
          </label>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
            {AVATAR_OPTIONS.map((em) => (
              <button
                type="button"
                key={em}
                onClick={() => setAvatar(em)}
                className={`h-11 rounded-xl border text-xl flex items-center justify-center transition ${
                  avatar === em
                    ? 'bg-purple-600/30 border-cyan-400 scale-105'
                    : 'bg-slate-900/70 border-slate-800 hover:border-purple-400/40'
                }`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/70">
          <h3 className="font-display text-xs font-bold tracking-wider text-slate-200 mb-3">
            GAMEPLAY & FOCUS DEFAULTS
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-gaming uppercase text-slate-400 mb-1">
                Daily Quest Goal
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={dailyTarget}
                onChange={(e) => setDailyTarget(Number(e.target.value))}
                className="rpg-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-gaming uppercase text-slate-400 mb-1">
                Focus (mins)
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={focusMins}
                onChange={(e) => setFocusMins(Number(e.target.value))}
                className="rpg-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-gaming uppercase text-slate-400 mb-1">
                Short Break
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={shortMins}
                onChange={(e) => setShortMins(Number(e.target.value))}
                className="rpg-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-gaming uppercase text-slate-400 mb-1">
                Long Break
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={longMins}
                onChange={(e) => setLongMins(Number(e.target.value))}
                className="rpg-input w-full px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !state.settings.soundEnabled })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-gaming font-bold text-slate-200"
          >
            {state.settings.soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-cyan-300" /> Sound FX: ON
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-slate-500" /> Sound FX: OFF
              </>
            )}
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display text-xs font-bold tracking-wider text-white hover:brightness-110 transition"
          >
            <Save className="w-4 h-4" />
            {savedMsg ? 'SAVED!' : 'SAVE SETTINGS'}
          </button>
        </div>
      </form>

      {/* Data Backup & Restore */}
      <div className="rpg-card rounded-3xl p-6 space-y-4">
        <h2 className="font-display text-sm font-bold tracking-wider text-white">
          DATA BACKUP & PORTABILITY
        </h2>
        <p className="text-xs text-slate-400">
          All progress persists locally on this device. Export a JSON snapshot anytime to back up
          your quests, habits, XP, achievements, and boss battles.
        </p>
        <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={includeSensitiveExport}
            onChange={(e) => setIncludeSensitiveExport(e.target.checked)}
            className="accent-purple-500"
          />
          Include private Mind Space journal &amp; Discipline Streak records in export
        </label>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-200 text-xs font-gaming font-bold hover:bg-blue-600/30 transition"
          >
            <Download className="w-4 h-4" />
            Export JSON Backup
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600/20 border border-purple-500/40 text-purple-200 text-xs font-gaming font-bold hover:bg-purple-600/30 transition"
          >
            <Upload className="w-4 h-4" />
            Import JSON Backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          {state.profile.isDemoData && (
            <button
              onClick={clearDemoData}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-gaming font-bold hover:bg-amber-500/25 transition"
            >
              <Eraser className="w-4 h-4" />
              Clear Demo Data
            </button>
          )}
        </div>
        {importError && <p className="text-xs text-red-400">{importError}</p>}
      </div>

      {/* Danger Zone */}
      <div className="rpg-card rounded-3xl p-6 border border-red-500/30 space-y-3">
        <div className="flex items-center gap-2 text-red-400 font-display text-sm font-bold tracking-wider">
          <AlertTriangle className="w-4 h-4" />
          DANGER ZONE
        </div>
        <p className="text-xs text-slate-400">
          Permanently wipe all local data and reset your character to Level 1 with zero XP.
        </p>
        {!confirmResetOpen ? (
          <button
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-gaming font-bold hover:bg-red-500/25 transition"
          >
            <RotateCcw className="w-4 h-4" />
            Reset All Progress
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-2xl bg-red-950/35 border border-red-500/40">
            <span className="text-xs text-red-200 font-medium">
              Are you sure? This action cannot be undone.
            </span>
            <button
              onClick={() => {
                resetAllData();
                setConfirmResetOpen(false);
              }}
              className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-display font-bold"
            >
              YES, RESET ALL
            </button>
            <button
              onClick={() => setConfirmResetOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
