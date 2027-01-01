import { CheckCircle2, Pause, Play, RotateCcw, Timer, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';
import type { FocusModeType } from '../types/game';

const MODE_META: Record<FocusModeType, { label: string; color: string }> = {
  focus: { label: 'Focus Session', color: '#22d3ee' },
  shortBreak: { label: 'Short Break', color: '#10b981' },
  longBreak: { label: 'Long Break', color: '#a855f7' },
  custom: { label: 'Custom Timer', color: '#3b82f6' },
};

export function FocusModePage() {
  const { state, logFocusSession } = useGame();
  const defaults = state.settings.focusDefaults;

  const [mode, setMode] = useState<FocusModeType>('focus');
  const [customMinutes, setCustomMinutes] = useState(defaults.custom || 45);
  const [label, setLabel] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  const durationMinutes =
    mode === 'custom' ? Math.max(1, customMinutes) : defaults[mode];
  const totalSeconds = durationMinutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);

  const handleSelectMode = (nextMode: FocusModeType) => {
    setMode(nextMode);
    setIsRunning(false);
    const nextMins =
      nextMode === 'custom' ? Math.max(1, customMinutes) : defaults[nextMode];
    setSecondsLeft(nextMins * 60);
  };

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsRunning(false);
          logFocusSession(mode, durationMinutes, label);
          return totalSeconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, mode, durationMinutes, totalSeconds, label, logFocusSession]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const progressPct = Math.min(100, ((totalSeconds - secondsLeft) / Math.max(1, totalSeconds)) * 100);

  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progressPct / 100) * circumference;

  const totalMinutesLogged = state.focusSessions
    .filter((s) => s.mode === 'focus' || s.mode === 'custom')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const handleCompleteNow = () => {
    const elapsedMins = Math.max(
      1,
      Math.round((totalSeconds - secondsLeft) / 60) || durationMinutes
    );
    setIsRunning(false);
    logFocusSession(mode, elapsedMins, label);
    setSecondsLeft(totalSeconds);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-[11px] font-gaming tracking-[0.22em] text-cyan-300 uppercase">
          Deep Work Arena
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
          FOCUS MODE
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Timer HUD */}
        <div className="lg:col-span-2 rpg-card rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center relative overflow-hidden border border-cyan-500/25">
          {isRunning && (
            <div className="pointer-events-none absolute inset-0 bg-radial from-cyan-500/10 via-transparent to-transparent animate-pulse-ring" />
          )}

          {/* Mode Tabs */}
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {(['focus', 'shortBreak', 'longBreak', 'custom'] as FocusModeType[]).map((m) => (
              <button
                key={m}
                onClick={() => handleSelectMode(m)}
                className={`px-3.5 py-2 rounded-xl text-xs font-gaming font-bold uppercase tracking-wider border transition ${
                  mode === m
                    ? 'bg-gradient-to-r from-purple-600/35 to-cyan-500/30 border-cyan-400/60 text-white'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {MODE_META[m].label}
              </button>
            ))}
          </div>

          {/* Status Banner */}
          <div
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-display font-bold tracking-[0.2em] mb-5 border transition ${
              isRunning
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 shadow-lg shadow-cyan-500/20'
                : 'bg-slate-900/80 border-slate-700 text-slate-400'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isRunning ? 'bg-cyan-300 animate-pulse' : 'bg-slate-500'
              }`}
            />
            {isRunning ? 'FOCUS MODE ACTIVATED' : 'READY TO ENGAGE'}
          </div>

          {/* Circular Countdown */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center mb-6">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 260 260">
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke="rgba(30,41,59,0.85)"
                strokeWidth="12"
              />
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke={MODE_META[mode].color}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="font-display text-5xl sm:text-6xl font-black tracking-wider text-white tabular-nums">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>
              <div className="text-xs font-gaming text-slate-400 mt-1">
                {mode === 'focus' || mode === 'custom'
                  ? `Reward: +${durationMinutes} XP`
                  : 'Recovery Reward: +5 XP'}
              </div>
            </div>
          </div>

          {/* Label & Custom Minutes */}
          <div className="w-full max-w-md flex flex-col sm:flex-row gap-2.5 mb-5">
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="What mission are you focusing on?"
              className="rpg-input flex-1 px-3.5 py-2.5 text-sm"
            />
            {mode === 'custom' && (
              <input
                type="number"
                min={1}
                max={180}
                value={customMinutes}
                onChange={(e) => {
                  const next = Math.max(1, Number(e.target.value));
                  setCustomMinutes(next);
                  setIsRunning(false);
                  setSecondsLeft(next * 60);
                }}
                className="rpg-input w-full sm:w-24 px-3 py-2.5 text-sm text-center"
                title="Custom minutes"
              />
            )}
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setIsRunning((r) => !r)}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display text-xs font-bold tracking-widest text-white shadow-lg shadow-cyan-500/25 hover:brightness-110 transition"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'PAUSE' : 'START'}
            </button>
            <button
              onClick={() => {
                setIsRunning(false);
                setSecondsLeft(totalSeconds);
              }}
              className="p-3.5 rounded-2xl bg-slate-900 border border-slate-700 hover:border-purple-400/50 text-slate-300 transition"
              title="Reset timer"
            >
              <RotateCcw className="w-4.5 h-4.5" />
            </button>
            <button
              onClick={handleCompleteNow}
              className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-gaming font-bold text-xs uppercase hover:bg-emerald-500/25 transition"
              title="Log session now"
            >
              <CheckCircle2 className="w-4 h-4" />
              Log Done
            </button>
          </div>
        </div>

        {/* Session Stats & History */}
        <div className="space-y-4">
          <div className="rpg-card rounded-3xl p-5 grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Sessions</div>
              <div className="font-display text-2xl font-bold text-white">
                {state.focusSessions.length}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-900/75 border border-slate-800">
              <div className="text-[10px] font-gaming uppercase text-slate-400">Deep Focus</div>
              <div className="font-display text-2xl font-bold text-cyan-300">
                {totalMinutesLogged}m
              </div>
            </div>
          </div>

          <div className="rpg-card rounded-3xl p-5">
            <div className="flex items-center gap-2 mb-3.5">
              <Timer className="w-4 h-4 text-purple-300" />
              <h2 className="font-display text-xs font-bold tracking-wider text-white">
                SESSION HISTORY
              </h2>
            </div>
            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {state.focusSessions.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Complete your first focus block to earn XP!
                </p>
              ) : (
                state.focusSessions.slice(0, 15).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-900/65 border border-slate-800/80"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{s.label}</div>
                      <div className="text-[10px] font-gaming text-slate-400 uppercase">
                        {s.durationMinutes}m • {s.date}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-0.5 text-xs font-gaming font-bold text-cyan-300 shrink-0">
                      <Zap className="w-3 h-3" />+{s.xpEarned}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
