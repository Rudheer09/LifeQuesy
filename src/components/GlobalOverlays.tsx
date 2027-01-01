import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Crown,
  Flame,
  Gift,
  Skull,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { DAILY_LOGIN_REWARDS, getTodayKey } from '../utils/gameLogic';

export function GlobalOverlays() {
  const {
    state,
    levelInfo,
    toasts,
    dismissToast,
    levelUpEvent,
    dismissLevelUp,
    bossVictoryEvent,
    dismissBossVictory,
    showDailyLoginModal,
    setShowDailyLoginModal,
    canClaimDailyReward,
    claimDailyReward,
  } = useGame();

  const today = getTodayKey();
  const todayQuests = state.quests.filter((q) => q.status === 'active' || q.deadline === today);
  const potentialXP = state.quests
    .filter((q) => q.status === 'active')
    .reduce((sum, q) => sum + q.xpReward, 0);
  const loginDay = Math.max(1, Math.min(7, state.profile.loginStreakDay || 1));

  return (
    <>
      {/* Floating Toasts */}
      <div className="fixed top-4 right-4 z-[80] flex flex-col gap-2.5 max-w-[340px] w-[calc(100vw-2rem)] pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 40, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="pointer-events-auto rpg-card rounded-2xl p-3.5 border border-purple-500/35 shadow-xl flex items-start gap-3"
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  toast.type === 'achievement'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                    : toast.type === 'quest'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : toast.type === 'habit'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                    : toast.type === 'warning'
                    ? 'bg-red-500/20 text-red-300 border border-red-400/40'
                    : 'bg-purple-500/20 text-purple-300 border border-purple-400/40'
                }`}
              >
                {toast.type === 'achievement' ? (
                  <Trophy className="w-4.5 h-4.5" />
                ) : toast.type === 'quest' ? (
                  <CheckCircle2 className="w-4.5 h-4.5" />
                ) : toast.type === 'habit' ? (
                  <Flame className="w-4.5 h-4.5" />
                ) : toast.type === 'warning' ? (
                  <Skull className="w-4.5 h-4.5" />
                ) : (
                  <Zap className="w-4.5 h-4.5" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-[11px] font-bold tracking-wider text-white truncate">
                    {toast.title}
                  </div>
                  {toast.xpAmount ? (
                    <span className="text-xs font-gaming font-bold text-cyan-300 shrink-0">
                      +{toast.xpAmount} XP
                    </span>
                  ) : null}
                </div>
                {toast.subtitle && (
                  <div className="text-xs text-slate-400 truncate mt-0.5">{toast.subtitle}</div>
                )}
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="text-slate-500 hover:text-white transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Full-Screen Level Up Modal */}
      <AnimatePresence>
        {levelUpEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] bg-[#040711]/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={dismissLevelUp}
          >
            <motion.div
              initial={{ scale: 0.72, opacity: 0, y: 24 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-md w-full rpg-card rounded-3xl p-8 text-center border border-purple-400/50 rpg-glow-purple overflow-hidden"
            >
              <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-purple-600/25 blur-3xl pointer-events-none" />
              <motion.div
                initial={{ rotate: -15, scale: 0.5 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 240 }}
                className="relative mx-auto w-24 h-24 rounded-3xl bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-400 flex items-center justify-center shadow-2xl shadow-purple-500/40 mb-5"
              >
                <Crown className="w-12 h-12 text-white" />
              </motion.div>

              <div className="font-display text-xs tracking-[0.35em] text-cyan-300 uppercase mb-2">
                LEVEL UP ACHIEVED
              </div>
              <div className="font-display text-5xl font-black text-gradient-rpg mb-2">
                LVL {levelUpEvent.newLevel}
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/20 border border-purple-400/40 text-purple-200 font-gaming font-bold text-sm mb-4">
                <Sparkles className="w-4 h-4 text-cyan-300" />
                Rank: {levelUpEvent.rankName}
              </div>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">
                Outstanding execution, <span className="text-white font-semibold">{state.profile.name}</span>.
                Every real-life action just forged a stronger version of you.
              </p>
              <button
                onClick={dismissLevelUp}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display font-bold text-sm tracking-widest text-white hover:brightness-110 transition shadow-lg shadow-blue-600/30"
              >
                CONTINUE QUEST
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Boss Victory Modal */}
      <AnimatePresence>
        {bossVictoryEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] bg-[#040711]/92 backdrop-blur-md flex items-center justify-center p-4"
            onClick={dismissBossVictory}
          >
            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-md w-full rpg-card rounded-3xl p-8 text-center border border-amber-400/50 overflow-hidden"
            >
              <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />
              <div className="relative mx-auto w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-500 via-orange-500 to-red-500 flex items-center justify-center shadow-2xl shadow-amber-500/40 mb-5">
                <Trophy className="w-12 h-12 text-white" />
              </div>
              <div className="font-display text-xs tracking-[0.35em] text-amber-300 uppercase mb-2">
                BOSS DEFEATED
              </div>
              <h2 className="font-display text-2xl font-black text-white mb-2">
                {bossVictoryEvent.bossName}
              </h2>
              <div className="flex items-center justify-center gap-3 my-4">
                <span className="px-3.5 py-1.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-gaming font-bold text-sm">
                  +{bossVictoryEvent.xpReward} XP
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 font-gaming font-bold text-sm">
                  🏆 {bossVictoryEvent.trophyTitle}
                </span>
              </div>
              <p className="text-sm text-slate-300 mb-6">
                Victory claimed! A massive real-life milestone has been conquered.
              </p>
              <button
                onClick={dismissBossVictory}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-purple-600 font-display font-bold text-sm tracking-widest text-white hover:brightness-110 transition"
              >
                CLAIM VICTORY
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Daily Login Reward Modal */}
      <AnimatePresence>
        {showDailyLoginModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setShowDailyLoginModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-lg w-full rpg-card rounded-3xl p-6 sm:p-7 border border-purple-500/40 relative overflow-hidden"
            >
              <button
                onClick={() => setShowDailyLoginModal(false)}
                className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
                  <Gift className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="font-display text-xs tracking-[0.22em] text-cyan-300 uppercase">
                    WELCOME BACK, {state.profile.name}
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                    YOUR NEXT LEVEL IS WAITING
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 mb-5">
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                  <div className="text-[11px] font-gaming text-slate-400 uppercase">Level</div>
                  <div className="font-display text-lg font-bold text-purple-300">
                    {levelInfo.level}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                  <div className="text-[11px] font-gaming text-slate-400 uppercase">Active Quests</div>
                  <div className="font-display text-lg font-bold text-blue-300">
                    {todayQuests.filter((q) => q.status === 'active').length}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
                  <div className="text-[11px] font-gaming text-slate-400 uppercase">XP Potential</div>
                  <div className="font-display text-lg font-bold text-cyan-300">
                    +{potentialXP}
                  </div>
                </div>
              </div>

              <div className="mb-5">
                <div className="flex items-center justify-between text-xs font-gaming text-slate-400 uppercase mb-2.5">
                  <span>7-Day Login Rewards</span>
                  <span className="text-amber-300">Day {loginDay} of 7</span>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {DAILY_LOGIN_REWARDS.map((xp, idx) => {
                    const dayNum = idx + 1;
                    const claimed = dayNum < loginDay || (dayNum === loginDay && !canClaimDailyReward);
                    const isToday = dayNum === loginDay && canClaimDailyReward;
                    return (
                      <div
                        key={dayNum}
                        className={`rounded-xl py-2.5 px-1 text-center border transition ${
                          isToday
                            ? 'bg-gradient-to-b from-purple-600/40 to-blue-600/30 border-cyan-400 shadow-md shadow-cyan-500/20'
                            : claimed
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                            : 'bg-slate-900/70 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="text-[10px] font-gaming font-semibold">D{dayNum}</div>
                        <div
                          className={`text-xs font-display font-bold mt-1 ${
                            dayNum === 7
                              ? 'text-amber-300'
                              : isToday
                              ? 'text-white'
                              : claimed
                              ? 'text-emerald-300'
                              : 'text-slate-300'
                          }`}
                        >
                          +{xp}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {canClaimDailyReward ? (
                <button
                  onClick={claimDailyReward}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display font-bold text-sm tracking-widest text-white hover:brightness-110 transition shadow-lg shadow-purple-500/25"
                >
                  CLAIM +{DAILY_LOGIN_REWARDS[loginDay - 1]} XP REWARD
                </button>
              ) : (
                <button
                  onClick={() => setShowDailyLoginModal(false)}
                  className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 font-display font-bold text-xs tracking-widest text-slate-200 transition"
                >
                  ALREADY CLAIMED TODAY
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
