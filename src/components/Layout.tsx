import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Brain,
  Flame,
  Gift,
  Layers,
  Menu,
  MoonStar,
  Quote,
  RefreshCw,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { SyncStatusBadge } from './SyncStatusBadge';
import { useGame } from '../context/GameContext';
import type { PageId } from '../types/game';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'my-life', label: 'MY LIFE', icon: Layers },
  { id: 'money-ideas', label: 'My Money Ideas', icon: Wallet },
  { id: 'discipline', label: 'NO-FAP COUNTER', icon: Shield },
  { id: 'motivation', label: 'My Motivation', icon: Quote },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'achievements', label: 'Achievements', icon: Trophy },
  { id: 'bosses', label: 'Boss Battles', icon: Skull },
  { id: 'loop-breaker', label: 'Loop Breaker', icon: RefreshCw },
  { id: 'mind-space', label: 'Mind Space', icon: Brain },
  { id: 'reflection', label: 'Daily Reflection', icon: MoonStar },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Layout({
  activePage,
  onNavigate,
  children,
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}) {
  const {
    state,
    levelInfo,
    syncStatus,
    syncError,
    retryCloudSync,
    updateSettings,
    canClaimDailyReward,
    setShowDailyLoginModal,
  } = useGame();

  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeBossCount = state.bosses.filter((b) => b.status === 'active').length;

  // Close drawer on Escape key
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleNav = (id: PageId) => {
    onNavigate(id);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen w-full cyber-grid flex flex-col text-slate-100 overflow-x-hidden">
      {/* Compact Top Header — Zero permanent sidebar width reserved */}
      <header className="sticky top-0 z-30 h-15 px-4 sm:px-6 flex items-center justify-between bg-[#070b18]/90 backdrop-blur-xl border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="w-10 h-10 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-purple-400/60 flex items-center justify-center text-slate-200 hover:text-white transition"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            onClick={() => handleNav('my-life')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-purple-500/25 group-hover:scale-105 transition-transform">
              <Sparkles className="w-4.5 h-4.5 text-white" />
            </div>
            <div className="hidden sm:block">
              <div className="font-display font-bold tracking-wider text-sm text-gradient-rpg leading-none">
                LIFEQUEST
              </div>
              <div className="text-[9px] tracking-[0.2em] text-slate-400 uppercase font-gaming mt-0.5">
                Full-Screen OS
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <SyncStatusBadge status={syncStatus} error={syncError} onRetry={retryCloudSync} />
          {canClaimDailyReward && (
            <button
              onClick={() => setShowDailyLoginModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-200 text-[11px] font-gaming font-bold hover:brightness-110 transition"
            >
              <Gift className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Daily Reward</span>
            </button>
          )}
          <div className="hidden md:flex items-center gap-1.5 text-xs font-gaming text-amber-300 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800">
            <Flame className="w-3.5 h-3.5" />
            <span>{state.profile.currentStreak}d</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/90 border border-purple-500/35 text-xs font-gaming font-bold">
            <span>{state.profile.avatar}</span>
            <span className="text-purple-300">LVL {levelInfo.level}</span>
            <span className="hidden sm:inline text-slate-600">&bull;</span>
            <span className="hidden sm:inline text-cyan-300">{state.profile.totalXP.toLocaleString()} XP</span>
          </div>
          <button
            onClick={() => updateSettings({ soundEnabled: !state.settings.soundEnabled })}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition"
            aria-label="Toggle Sound"
          >
            {state.settings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-cyan-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>
        </div>
      </header>

      {/* Full-Width Main Content */}
      <main className="flex-1 w-full max-w-[1640px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Popup Overlay Navigation Drawer (Hidden unless clicked) */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[290px] max-w-[85vw] h-full bg-[#070b18]/98 border-r border-slate-800/90 shadow-2xl flex flex-col"
            >
              {/* Drawer Header */}
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-400 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm tracking-wider text-gradient-rpg">
                      LIFEQUEST
                    </div>
                    <div className="text-[10px] font-gaming uppercase tracking-widest text-slate-400">
                      Navigation
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Player Card inside Drawer */}
              <div className="px-4 py-4 border-b border-slate-800/70">
                <div className="p-3 rounded-2xl bg-slate-900/70 border border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600/30 to-cyan-500/20 border border-purple-500/40 flex items-center justify-center text-xl">
                      {state.profile.avatar}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-xs font-bold text-white truncate">
                        {state.profile.name}
                      </div>
                      <div className="text-[11px] font-gaming text-purple-300">
                        LVL {levelInfo.level} &bull;{' '}
                        <span style={{ color: levelInfo.rank.color }}>{levelInfo.rank.name}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 h-1.5 rounded-full xp-bar-track">
                    <div
                      className="h-full rounded-full xp-bar-fill transition-all duration-500"
                      style={{ width: `${levelInfo.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Drawer Nav Items */}
              <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  const badge = item.id === 'bosses' && activeBossCount > 0 ? activeBossCount : 0;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition relative ${
                        isActive
                          ? 'bg-gradient-to-r from-purple-600/30 via-blue-600/15 to-transparent text-white border border-purple-500/40'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
                      }`}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-purple-400 to-cyan-400" />
                      )}
                      <Icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`} />
                      <span className="flex-1 text-left font-gaming tracking-wide text-[15px]">
                        {item.label}
                      </span>
                      {badge > 0 && (
                        <span className="text-[11px] font-gaming font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30">
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="p-4 border-t border-slate-800/80 text-[11px] font-gaming text-slate-500 text-center">
                Press <span className="text-slate-300">Esc</span> or click outside to close
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
