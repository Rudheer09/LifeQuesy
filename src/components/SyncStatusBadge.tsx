import { Cloud, CloudOff, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { SyncStatus } from '../utils/cloudSync';

export function SyncStatusBadge({
  status,
  error,
  onRetry,
}: {
  status: SyncStatus;
  error?: string | null;
  onRetry?: () => void;
}) {
  const { user, signOut } = useAuth();

  const meta: Record<SyncStatus, { label: string; cls: string; icon: typeof Cloud }> = {
    synced: { label: 'Synced', cls: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10', icon: Cloud },
    syncing: { label: 'Syncing', cls: 'text-cyan-300 border-cyan-500/35 bg-cyan-500/10', icon: Loader2 },
    offline: { label: 'Offline', cls: 'text-amber-300 border-amber-500/35 bg-amber-500/10', icon: CloudOff },
    error: { label: 'Sync failed', cls: 'text-red-300 border-red-500/35 bg-red-500/10', icon: RefreshCw },
    local: { label: 'Local', cls: 'text-slate-400 border-slate-700 bg-slate-900/80', icon: CloudOff },
  };

  const info = meta[status];
  const Icon = info.icon;

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => {
          if (status === 'error' && error) {
            window.alert(`Supabase Sync Error:\n\n${error}\n\nClick OK to retry.`);
          }
          if (status === 'error' || status === 'offline') onRetry?.();
        }}
        title={
          status === 'error' && error
            ? `Sync failed: ${error} (click for details & retry)`
            : user
            ? `Cloud account: ${user.email}`
            : 'Running locally — configure Supabase to sync'
        }
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-gaming font-bold uppercase ${info.cls}`}
      >
        <Icon className={`w-3 h-3 ${status === 'syncing' ? 'animate-spin' : ''}`} />
        <span className="hidden sm:inline">{info.label}</span>
      </button>
      {user && (
        <button
          onClick={signOut}
          title="Sign out"
          className="p-1.5 rounded-xl text-slate-400 hover:text-red-300 hover:bg-slate-800/80 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
