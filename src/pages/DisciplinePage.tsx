import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  KeyRound,
  Lock,
  RefreshCcw,
  Shield,
  Unlock,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useGame } from '../context/GameContext';
import {
  DISCIPLINE_MILESTONES,
  formatLocalDateKey,
  getDisciplineStreakDays,
  getMonthCalendarCells,
  getNextDisciplineMilestone,
  getTodayKey,
} from '../utils/gameLogic';
import {
  getDisciplineConsistencyForRange,
  getStartOfMonthKey,
  getStartOfYearKey,
} from '../utils/metrics';

export function DisciplinePage() {
  const {
    state,
    checkInDiscipline,
    resetDiscipline,
    setDisciplineStartDate,
    setDisciplinePin,
    verifyDisciplinePin,
  } = useGame();

  const [unlockedView, setUnlockedView] = useState(!state.discipline.pinEnabled);
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetNote, setResetNote] = useState('');
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedCalDate, setSelectedCalDate] = useState<string>(getTodayKey());

  const today = getTodayKey();
  const currentYear = Number(today.slice(0, 4));
  const viewMonthDate = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + monthOffset, 1);
  }, [monthOffset]);
  const monthCells = useMemo(
    () => getMonthCalendarCells(viewMonthDate.getFullYear(), viewMonthDate.getMonth()),
    [viewMonthDate]
  );
  const monthlyConsistency = useMemo(
    () => getDisciplineConsistencyForRange(state, getStartOfMonthKey(today), today),
    [state, today]
  );
  const yearlyConsistency = useMemo(
    () => getDisciplineConsistencyForRange(state, getStartOfYearKey(today), today),
    [state, today]
  );
  const currentDays = getDisciplineStreakDays(
    state.discipline.startDate,
    today,
    state.discipline.resetDates || [],
    state.discipline.checkInDates || []
  );
  const longestStreak = Math.max(state.discipline.longestStreak, currentDays);
  const totalResets =
    state.discipline.totalResets ??
    state.discipline.history.filter((h) => h.action === 'reset').length;
  const checkedInToday = (state.discipline.checkInDates || []).includes(today);
  const nextMs = getNextDisciplineMilestone(currentDays);
  const daysRemaining = Math.max(0, nextMs.current - currentDays);

  const checkInSet = useMemo(
    () => new Set(state.discipline.checkInDates || []),
    [state.discipline.checkInDates]
  );
  const resetSet = useMemo(
    () =>
      new Set(
        state.discipline.resetDates ||
          state.discipline.history.filter((h) => h.action === 'reset').map((h) => h.date.slice(0, 10))
      ),
    [state.discipline.resetDates, state.discipline.history]
  );

  // Full yearly streak calendar (12 months)
  const yearMonths = useMemo(() => {
    return Array.from({ length: 12 }, (_, mIdx) => {
      const daysInMonth = new Date(currentYear, mIdx + 1, 0).getDate();
      const label = new Date(currentYear, mIdx, 1).toLocaleDateString(undefined, { month: 'short' });
      const days = Array.from({ length: daysInMonth }, (__, dIdx) =>
        formatLocalDateKey(new Date(currentYear, mIdx, dIdx + 1))
      );
      return { label, days };
    });
  }, [currentYear]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyDisciplinePin(pinEntry)) {
      setUnlockedView(true);
      setPinError('');
      setPinEntry('');
    } else {
      setPinError('Incorrect PIN. Please try again.');
    }
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) return;
    setDisciplinePin(newPin);
    setNewPin('');
    setPinModalOpen(false);
    setUnlockedView(true);
  };

  if (state.discipline.pinEnabled && !unlockedView) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center p-4">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm rpg-card rounded-3xl p-8 text-center border border-purple-500/35"
        >
          <div className="mx-auto w-16 h-16 rounded-2xl bg-purple-500/15 border border-purple-400/40 flex items-center justify-center text-purple-300 mb-4">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="font-display text-xl font-bold text-white mb-1">DISCIPLINE STREAK</h1>
          <p className="text-xs text-slate-400 mb-6">
            Enter your 4-digit privacy lock PIN to view.
          </p>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinEntry}
            onChange={(e) => setPinEntry(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="••••"
            className="rpg-input w-full text-center tracking-[0.6em] font-display text-2xl py-3 mb-3"
            autoFocus
          />
          {pinError && <p className="text-xs text-red-400 mb-3">{pinError}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 font-display text-xs font-bold tracking-widest text-slate-950"
          >
            UNLOCK
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-gaming tracking-[0.22em] text-amber-300 uppercase">
            <Shield className="w-3.5 h-3.5" />
            Private &bull; Separate from Productivity Score
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            NO-FAP COUNTER
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => (state.discipline.pinEnabled ? setDisciplinePin(null) : setPinModalOpen(true))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-gaming font-bold text-slate-200"
          >
            {state.discipline.pinEnabled ? (
              <>
                <Unlock className="w-4 h-4 text-emerald-300" /> Remove PIN
              </>
            ) : (
              <>
                <KeyRound className="w-4 h-4 text-amber-300" /> Set Privacy PIN
              </>
            )}
          </button>
          {state.discipline.pinEnabled && (
            <button
              onClick={() => setUnlockedView(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs font-gaming font-bold text-amber-200"
            >
              <Lock className="w-4 h-4" /> Lock
            </button>
          )}
        </div>
      </div>

      {/* Duolingo-Inspired Hero Streak Counter */}
      <div className="relative rpg-card rounded-3xl p-7 sm:p-10 text-center overflow-hidden border border-amber-400/35 bg-gradient-to-b from-amber-500/10 via-[#0d1427] to-purple-950/20">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-orange-500/18 blur-3xl" />
        <div className="relative">
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
            className="mx-auto w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 flex items-center justify-center shadow-2xl shadow-orange-500/35 mb-4"
          >
            <Flame className="w-12 h-12 text-white fill-white/25" />
          </motion.div>

          <div className="font-display text-5xl sm:text-7xl font-black tracking-tight text-white">
            🔥 {currentDays} <span className="text-amber-300">{currentDays === 1 ? 'DAY' : 'DAYS'}</span>
          </div>
          <p className="font-gaming text-lg text-slate-300 mt-1">
            Your discipline journey.
          </p>

          {/* Progress to next milestone */}
          <div className="max-w-md mx-auto mt-6">
            <div className="flex justify-between text-xs font-gaming mb-1.5">
              <span className="text-slate-400">Next Milestone: {nextMs.current} Days</span>
              <span className="text-amber-300 font-bold">{daysRemaining} days left ({nextMs.progressPercent}%)</span>
            </div>
            <div className="h-3.5 rounded-full bg-slate-950 border border-amber-500/30 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-cyan-400 transition-all duration-700"
                style={{ width: `${nextMs.progressPercent}%` }}
              />
            </div>
          </div>

          {/* Explicit Daily Check-in */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
            <button
              onClick={checkInDiscipline}
              disabled={checkedInToday}
              className={`inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-display text-xs font-bold tracking-widest transition ${
                checkedInToday
                  ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                  : 'bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 text-slate-950 hover:brightness-110 shadow-xl shadow-orange-500/25'
              }`}
            >
              <CheckCircle2 className="w-4.5 h-4.5" />
              {checkedInToday ? 'CHECKED IN TODAY' : 'CONFIRM SUCCESSFUL DAY'}
            </button>
            <button
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-slate-900 border border-slate-700 hover:border-amber-400/50 font-gaming font-bold text-xs uppercase text-slate-300 hover:text-amber-200 transition"
            >
              <RefreshCcw className="w-4 h-4" />
              Reset Streak
            </button>
          </div>
          <p className="text-[11px] text-slate-500 mt-3">
            Days are only marked successful when you explicitly check in.
          </p>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Current Streak', val: `${currentDays}d`, color: 'text-amber-300' },
          { label: 'Longest Streak', val: `${longestStreak}d`, color: 'text-purple-300' },
          { label: 'Successful Days', val: `${state.discipline.totalSuccessfulDays}`, color: 'text-emerald-300' },
          { label: 'Total Resets', val: `${totalResets}`, color: 'text-slate-200' },
          { label: 'Monthly %', val: monthlyConsistency.pct !== null ? `${monthlyConsistency.pct}%` : 'N/A', color: 'text-cyan-300' },
          { label: 'Yearly %', val: yearlyConsistency.pct !== null ? `${yearlyConsistency.pct}%` : 'N/A', color: 'text-blue-300' },
        ].map((s) => (
          <div key={s.label} className="rpg-card rounded-2xl p-4 text-center">
            <div className="text-[10px] font-gaming uppercase text-slate-400">{s.label}</div>
            <div className={`font-display text-lg font-bold mt-1 ${s.color}`}>{s.val}</div>
          </div>
        ))}
      </div>

      {/* Interactive Monthly Discipline Calendar */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-amber-300" />
            <h2 className="font-display text-sm sm:text-base font-bold text-white">
              {viewMonthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setMonthOffset((v) => v - 1)} className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-400/50">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => { setMonthOffset(0); setSelectedCalDate(today); }} className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-gaming font-bold">
              Today
            </button>
            <button onClick={() => setMonthOffset((v) => v + 1)} className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-400/50">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-gaming uppercase text-slate-500">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {monthCells.map((key, idx) => {
            if (!key) return <div key={`em_${idx}`} />;
            const isFuture = key > today;
            const isToday = key === today;
            const isSuccess = checkInSet.has(key);
            const isReset = resetSet.has(key);
            const isSelected = key === selectedCalDate;
            let cls = 'bg-slate-900/70 border-slate-800 text-slate-400';
            if (isFuture) cls = 'bg-slate-950/40 border-slate-900 text-slate-700';
            else if (isReset) cls = 'bg-red-500/35 border-red-400/50 text-white';
            else if (isSuccess) cls = 'bg-emerald-500/35 border-emerald-400/60 text-emerald-100';
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedCalDate(key)}
                className={`aspect-square rounded-xl border flex flex-col items-center justify-center text-xs font-gaming font-bold transition ${cls} ${
                  isToday ? 'ring-2 ring-amber-400' : ''
                } ${isSelected ? 'scale-105 border-cyan-400' : ''}`}
              >
                {Number(key.slice(8))}
              </button>
            );
          })}
        </div>

        {/* Selected Date Record Detail */}
        <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-display font-bold text-cyan-300 mr-2">{selectedCalDate}</span>
            <span className="text-slate-300">
              {selectedCalDate > today
                ? 'Future day'
                : resetSet.has(selectedCalDate)
                ? 'Reset recorded on this date'
                : checkInSet.has(selectedCalDate)
                ? 'Successful check-in recorded'
                : 'Unrecorded day'}
            </span>
          </div>
          {selectedCalDate === today && !checkedInToday && (
            <button onClick={checkInDiscipline} className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-display text-[10px] font-bold">
              CHECK IN TODAY
            </button>
          )}
        </div>
      </div>

      {/* 12 Milestones */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-sm font-bold tracking-wider text-white mb-4">
          STREAK MILESTONES (12)
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {DISCIPLINE_MILESTONES.map((days) => {
            const unlocked = currentDays >= days || longestStreak >= days || state.discipline.milestonesUnlocked.includes(days);
            return (
              <div
                key={days}
                className={`rounded-2xl p-3 border text-center ${
                  unlocked
                    ? 'bg-gradient-to-b from-amber-500/25 to-orange-500/15 border-amber-400/50 text-white'
                    : 'bg-slate-900/55 border-slate-800/80 text-slate-500'
                }`}
              >
                <div className="font-display text-lg font-black">{days}d</div>
                <div className="text-[10px] font-gaming uppercase">{unlocked ? 'Achieved' : 'Locked'}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Full Yearly Streak Calendar */}
      <div className="rpg-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold tracking-wider text-white">
            {currentYear} YEARLY STREAK CALENDAR
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-[10px] font-gaming text-slate-400">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-emerald-500/70" /> Successful</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-red-500/60" /> Reset</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-slate-800 border border-slate-700" /> Unrecorded</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded ring-1 ring-amber-400" /> Today</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-slate-950/60" /> Future</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {yearMonths.map((m) => (
            <div key={m.label} className="p-3 rounded-2xl bg-slate-950/50 border border-slate-800/80">
              <div className="text-xs font-display font-bold text-slate-200 mb-2">{m.label}</div>
              <div className="grid grid-cols-7 gap-1">
                {m.days.map((key) => {
                  const isFuture = key > today;
                  const isToday = key === today;
                  const isSuccess = checkInSet.has(key);
                  const isReset = resetSet.has(key);
                  let cls = 'bg-slate-800/70 text-slate-500';
                  if (isFuture) cls = 'bg-slate-950/50 text-slate-700';
                  else if (isReset) cls = 'bg-red-500/55 text-white';
                  else if (isSuccess) cls = 'bg-emerald-500/65 text-slate-950 font-bold';
                  return (
                    <div
                      key={key}
                      title={`${key}: ${isReset ? 'Reset' : isSuccess ? 'Successful' : isFuture ? 'Future' : 'Unrecorded'}`}
                      className={`aspect-square rounded-[4px] flex items-center justify-center text-[8px] font-gaming ${cls} ${
                        isToday ? 'ring-2 ring-amber-400' : ''
                      }`}
                    >
                      {Number(key.slice(8))}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Start Date + History + Security Note */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rpg-card rounded-3xl p-5 space-y-3">
          <div className="text-xs font-display font-bold text-white">SETTINGS &amp; PRIVACY</div>
          <div>
            <label className="text-[10px] font-gaming uppercase text-slate-400">Adjust Start Date</label>
            <input
              type="date"
              max={today}
              value={state.discipline.startDate}
              onChange={(e) => setDisciplineStartDate(e.target.value)}
              className="rpg-input w-full px-3 py-2 text-xs mt-1"
            />
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Note: The optional PIN lock is a local UI privacy convenience, not strong cryptographic
            encryption. Your data stays strictly inside this browser.
          </p>
        </div>

        <div className="lg:col-span-2 rpg-card rounded-3xl p-5">
          <div className="text-xs font-display font-bold text-white mb-3">STREAK HISTORY</div>
          <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
            {state.discipline.history.map((ev) => (
              <div key={ev.id} className="flex justify-between gap-2 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
                <div>
                  <span className="font-semibold text-white">
                    {ev.action === 'milestone'
                      ? `Milestone: ${ev.milestoneDays} Days`
                      : ev.action === 'reset'
                      ? `Restart (Prev: ${ev.previousStreak ?? 0}d)`
                      : 'Journey Started'}
                  </span>
                  {ev.note && <span className="text-slate-400"> — {ev.note}</span>}
                </div>
                <span className="text-[10px] font-gaming text-slate-500 shrink-0">{ev.date.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {pinModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPinModalOpen(false)}
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSavePin}
              className="w-full max-w-sm rpg-card rounded-3xl p-6 border border-amber-500/40"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-display text-base font-bold text-white">SET PRIVACY PIN</h3>
                <button type="button" onClick={() => setPinModalOpen(false)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                required
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4 digits"
                className="rpg-input w-full text-center tracking-[0.5em] font-display text-xl py-3 mb-4"
              />
              <button
                type="submit"
                disabled={newPin.length !== 4}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 disabled:opacity-40 font-display text-xs font-bold text-slate-950"
              >
                ENABLE PIN LOCK
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {resetModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setResetModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rpg-card rounded-3xl p-6 border border-amber-500/40"
            >
              <h3 className="font-display text-lg font-bold text-white mb-2">
                CONFIRM STREAK RESET
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                Your longest streak ({longestStreak} days), previous streaks, and history are all
                safely preserved. This records today as a reset and begins a fresh streak.
              </p>
              <input
                value={resetNote}
                onChange={(e) => setResetNote(e.target.value)}
                placeholder="Optional note (what triggered it?)"
                className="rpg-input w-full px-3.5 py-2.5 text-xs mb-4"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setResetModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-gaming font-bold"
                >
                  CANCEL
                </button>
                <button
                  onClick={() => {
                    resetDiscipline(resetNote);
                    setResetNote('');
                    setResetModalOpen(false);
                  }}
                  className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-display text-xs font-bold"
                >
                  RESET &amp; RESTART
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
