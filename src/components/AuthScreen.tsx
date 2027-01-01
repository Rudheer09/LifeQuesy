import { Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export function AuthScreen({ onContinueLocal }: { onContinueLocal?: () => void }) {
  const { signIn, signUp, resetPassword, isConfigured } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);

    if (mode === 'login') {
      const res = await signIn(email, password);
      if (res.error) setError(res.error);
    } else if (mode === 'signup') {
      const res = await signUp(email, password);
      if (res.error) setError(res.error);
      else if (res.needsEmailConfirm) {
        setInfo('Account created! Check your email to confirm your address before signing in.');
      }
    } else {
      const res = await resetPassword(email);
      if (res.error) setError(res.error);
      else setInfo('Password reset link sent to your email.');
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen w-full cyber-grid flex items-center justify-center p-4">
      <div className="w-full max-w-md rpg-card rounded-3xl p-7 sm:p-8 border border-purple-500/35 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-purple-500/30">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <h1 className="font-display text-2xl font-black text-gradient-rpg tracking-wider">
            LIFEQUEST
          </h1>
          <p className="text-xs font-gaming text-slate-400 tracking-wider uppercase">
            {mode === 'login'
              ? 'Sign in to sync across all devices'
              : mode === 'signup'
              ? 'Create your personal cloud account'
              : 'Reset your account password'}
          </p>
        </div>

        {!isConfigured ? (
          <div className="p-4 rounded-2xl bg-amber-950/25 border border-amber-400/40 text-xs text-amber-200 leading-relaxed space-y-2">
            <p className="font-bold">Supabase is not connected yet.</p>
            <p>
              Copy <code>.env.example</code> to <code>.env</code> and add your{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to enable cloud
              login and multi-device sync.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[10px] font-gaming uppercase text-slate-400 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="rpg-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-[10px] font-gaming uppercase text-slate-400 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="rpg-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            {error && <p className="text-xs text-red-400">{error}</p>}
            {info && <p className="text-xs text-emerald-300">{info}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 font-display text-xs font-bold tracking-widest text-white disabled:opacity-50"
            >
              {busy
                ? 'PLEASE WAIT...'
                : mode === 'login'
                ? 'SIGN IN'
                : mode === 'signup'
                ? 'CREATE ACCOUNT'
                : 'SEND RESET LINK'}
            </button>

            <div className="flex items-center justify-between text-xs font-gaming text-slate-400 pt-1">
              <button
                type="button"
                onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                className="hover:text-cyan-300 transition"
              >
                {mode === 'login' ? 'Create an account' : 'Back to sign in'}
              </button>
              {mode !== 'reset' && (
                <button
                  type="button"
                  onClick={() => setMode('reset')}
                  className="hover:text-purple-300 transition"
                >
                  Forgot password?
                </button>
              )}
            </div>
          </form>
        )}

        {onContinueLocal && (
          <button
            onClick={onContinueLocal}
            className="w-full py-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-400/40 text-xs font-gaming font-bold text-slate-300 transition"
          >
            Continue in Local Mode
          </button>
        )}
      </div>
    </div>
  );
}
