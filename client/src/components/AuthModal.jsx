import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  LogIn,
  LogOut,
  MessageSquarePlus,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';

/**
 * Cross-device Account Login & Register modal.
 * Players register with Real Name + Email or Mobile Number + Password
 * so their coins, cards, ranks & friends sync seamlessly across every device!
 */
export function AuthModal({ account = null, defaultRealName = '', onSuccess, onLogout, onOpenReview, onClose }) {
  const [mode, setMode] = useState('register'); // 'login' | 'register'
  const [confirmGuest, setConfirmGuest] = useState(false);
  const [realName, setRealName] = useState(defaultRealName);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await api.authRegister({
          realName: realName.trim(),
          identifier: identifier.trim(),
          password,
        });
        setNotice(res.message || 'Registered & synced!');
        onSuccess?.(res);
      } else {
        const res = await api.authLogin({
          identifier: identifier.trim(),
          password,
        });
        setNotice(res.message || 'Logged in & synced!');
        onSuccess?.(res);
      }
    } catch (err) {
      setError(err.message || 'Could not complete request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[82] flex items-center justify-center bg-slate-950/88 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-cyan-400/60 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 p-5 shadow-[0_0_55px_rgba(34,211,238,0.28)] sm:p-6">
        <button
          type="button"
          onClick={() => (!account ? setConfirmGuest(true) : onClose())}
          aria-label="Close account modal"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="pr-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/40 bg-cyan-400/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-cyan-200">
            <Globe className="h-3 w-3" />
            Cross-Device Play
          </span>
          <h2 id="auth-modal-title" className="mt-2 font-display text-2xl font-black text-white">
            {account ? 'Synced Account' : mode === 'register' ? 'Create Account' : 'Login to Sync'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            This is done to achieve a <strong className="text-cyan-300">cross-device playing experience</strong> — keep your <strong className="text-amber-300">cards, coins, ranks &amp; friends</strong> on any phone or PC!
          </p>
        </div>

        {/* Already synced view */}
        {account ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-emerald-400/50 bg-emerald-950/35 p-4 text-left">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Cross-Device Sync Active
              </div>
              <div className="mt-2 space-y-1 text-xs text-slate-200">
                <div><span className="text-slate-400">Real Name:</span> <strong className="text-white">{account.realName}</strong></div>
                <div>
                  <span className="text-slate-400">{account.contactType === 'mobile' ? 'Mobile:' : 'Email:'}</span>{' '}
                  <strong className="text-cyan-200">{account.identifier}</strong>
                </div>
                {account.registeredAt && (
                  <div className="text-[10px] text-slate-400">
                    Registered: {new Date(account.registeredAt).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 py-2.5 text-xs font-extrabold text-rose-200 transition hover:bg-rose-500/30"
            >
              <LogOut className="h-4 w-4" />
              Switch Account / Log Out
            </button>
          </div>
        ) : (
          <>
            {/* Mode toggle */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-black/40 p-1">
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); setNotice(''); }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Register
              </button>
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setNotice(''); }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                Login
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-real-name" className="mb-1 block text-[11px] font-black uppercase tracking-wider text-amber-300">
                    Your Real Name *
                  </label>
                  <input
                    id="auth-real-name"
                    type="text"
                    required
                    maxLength={40}
                    value={realName}
                    onChange={(e) => setRealName(e.target.value)}
                    placeholder="Enter your real name..."
                    className="w-full rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2.5 text-sm font-semibold text-white outline-none transition focus:border-amber-400"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-identifier" className="mb-1 block text-[11px] font-black uppercase tracking-wider text-slate-200">
                  Mobile Number or Email *
                </label>
                <input
                  id="auth-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. 9876543210 or name@gmail.com"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2.5 text-sm font-semibold text-white outline-none transition focus:border-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1 block text-[11px] font-black uppercase tracking-wider text-slate-200">
                  Password *
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 6 characters...' : 'Enter your password...'}
                    className="w-full rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2.5 pr-10 text-sm font-semibold text-white outline-none transition focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
                  {error}
                </div>
              )}
              {notice && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{notice}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-400 py-3 font-display text-sm font-black text-slate-950 shadow-xl transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
              >
                {mode === 'register' ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                {busy ? 'Syncing...' : mode === 'register' ? 'Register & Sync Progress' : 'Login & Load Progress'}
              </button>
            </form>

            {/* Guest Play Warning Confirmation Step */}
            {confirmGuest ? (
              <div className="mt-4 rounded-2xl border-2 border-amber-400/70 bg-amber-950/45 p-3.5 text-center">
                <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                  ⚠ Warning: Play as Guest
                </div>
                <p className="mt-1.5 text-xs font-semibold leading-relaxed text-amber-100">
                  Your data <strong className="text-rose-300">will NOT be saved across devices</strong>! If you switch phones or clear your browser, your cards, coins, ranks &amp; friends may be lost.
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-xl bg-amber-400 py-2 text-xs font-black text-slate-950 transition hover:brightness-110"
                  >
                    OK, Continue as Guest
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmGuest(false);
                      setMode('register');
                    }}
                    className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
                  >
                    Register Instead
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmGuest(true)}
                className="mt-3 w-full rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-bold text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Continue as Guest
              </button>
            )}

            {/* Forgot Password -> Ask in Review Section */}
            {mode === 'login' && (
              <div className="mt-4 rounded-2xl border border-amber-300/35 bg-amber-500/10 p-3 text-center">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-200">
                  <KeyRound className="h-3.5 w-3.5" />
                  Forgot your password?
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-200">
                  You can ask for your password reset in the <strong className="text-amber-300">Review</strong> section (include your Real Name &amp; Email/Mobile)!
                </p>
                {onOpenReview && (
                  <button
                    type="button"
                    onClick={onOpenReview}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-amber-400/20 px-3 py-1.5 text-[11px] font-black text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Go to Review Section
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
