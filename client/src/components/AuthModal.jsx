import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  LogIn,
  LogOut,
  MessageSquarePlus,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';

/**
 * Cross-device Account Sync & Auth Gate modal.
 * - Unsynced players see 3 clear options: Login | Register | Continue as Guest
 * - Tapping Continue as Guest shows a warning with 2 options: Register | Your progress will not be saved
 * - Registering links the player's current cards, coins, ranks & friends seamlessly!
 */
export function AuthModal({ account = null, defaultRealName = '', onSuccess, onLogout, onOpenReview, onClose }) {
  const [view, setView] = useState('choose'); // 'choose' | 'login' | 'register' | 'guest_warn'
  const [realName, setRealName] = useState(defaultRealName);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showChangePw, setShowChangePw] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setPwBusy(true);
    try {
      const res = await api.authChangePassword({ currentPassword: curPw, newPassword: newPw });
      setNotice(res.message || 'Password updated!');
      setCurPw('');
      setNewPw('');
      setShowChangePw(false);
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setPwBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (view === 'register') {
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
      className="fixed inset-0 z-[82] flex items-center justify-center bg-slate-950/90 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-cyan-400/60 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 p-5 shadow-[0_0_55px_rgba(34,211,238,0.28)] sm:p-6">
        <button
          type="button"
          onClick={() => (!account ? setView('guest_warn') : onClose())}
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
            {account
              ? 'Synced Account'
              : view === 'guest_warn'
                ? 'Are You Sure?'
                : view === 'login'
                  ? 'Login to Sync'
                  : view === 'register'
                    ? 'Register & Sync'
                    : 'Sync Your Profile'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {account
              ? 'Your cards, coins, ranks & friends are safely synced across all your devices.'
              : view === 'guest_warn'
                ? 'Choose whether to save your progress or continue without syncing.'
                : <>This is done to achieve a <strong className="text-cyan-300">cross-device playing experience</strong> — keep your <strong className="text-amber-300">cards, coins, ranks &amp; friends</strong> on any phone or PC!</>}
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

            {/* Reset / Change Password Option for Synced Players */}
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

            {showChangePw ? (
              <form onSubmit={handleChangePassword} className="space-y-2.5 rounded-2xl border border-amber-300/40 bg-black/35 p-3.5 text-left">
                <div className="flex items-center justify-between text-[11px] font-black uppercase text-amber-300">
                  <span className="inline-flex items-center gap-1">
                    <KeyRound className="h-3.5 w-3.5" /> Reset / Change Password
                  </span>
                  <button
                    type="button"
                    onClick={() => { setShowChangePw(false); setError(''); }}
                    className="text-[10px] font-bold text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  placeholder="Current or Temp Password (TMP-...)"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-amber-400"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="New Password (min 6 characters)"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={pwBusy}
                  className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 py-2 text-xs font-black text-slate-950 transition hover:brightness-110 disabled:opacity-50"
                >
                  {pwBusy ? 'Updating...' : 'Save New Password'}
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => { setShowChangePw(true); setError(''); setNotice(''); }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300/45 bg-amber-500/15 py-2.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/25"
              >
                <KeyRound className="h-4 w-4" />
                Reset / Change Password
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 py-2.5 text-xs font-extrabold text-rose-200 transition hover:bg-rose-500/30"
            >
              <LogOut className="h-4 w-4" />
              Switch Account / Log Out
            </button>
          </div>
        ) : view === 'choose' ? (
          /* ============== 3 CLEAR OPTIONS: LOGIN / REGISTER / CONTINUE AS GUEST ============== */
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={() => { setError(''); setNotice(''); setView('login'); }}
              className="flex w-full items-center justify-between rounded-2xl border-2 border-cyan-300/60 bg-gradient-to-r from-cyan-500/25 to-sky-600/25 px-4 py-3.5 text-left transition hover:border-cyan-300 hover:brightness-110 active:scale-[0.98]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 shadow">
                  <LogIn className="h-5 w-5" />
                </span>
                <div>
                  <div className="font-display text-base font-black text-white">Login</div>
                  <div className="text-[11px] font-semibold text-cyan-200">Already synced? Load your account</div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => { setError(''); setNotice(''); setView('register'); }}
              className="flex w-full items-center justify-between rounded-2xl border-2 border-amber-300/80 bg-gradient-to-r from-amber-400/25 to-yellow-500/20 px-4 py-3.5 text-left transition hover:border-amber-300 hover:brightness-110 active:scale-[0.98]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow">
                  <UserPlus className="h-5 w-5" />
                </span>
                <div>
                  <div className="font-display text-base font-black text-white">Register</div>
                  <div className="text-[11px] font-semibold text-amber-200">Sync your profile across all devices!</div>
                </div>
              </div>
              <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[9px] font-black uppercase text-slate-950">
                Best
              </span>
            </button>

            <button
              type="button"
              onClick={() => setView('guest_warn')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-extrabold text-slate-200 transition hover:bg-white/15 hover:text-white active:scale-[0.98]"
            >
              <UserCheck className="h-4 w-4 text-slate-400" />
              Continue as Guest
            </button>
          </div>
        ) : view === 'guest_warn' ? (
          /* ============== GUEST WARNING: EXACTLY 2 OPTIONS ============== */
          <div className="mt-5 space-y-3">
            <div className="rounded-2xl border-2 border-amber-400/75 bg-amber-950/45 p-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/20 text-amber-300">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="mt-2 font-display text-lg font-black text-amber-200">
                Your Progress Will Not Be Saved!
              </div>
              <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
                Playing as a guest means if you switch phones or clear browser data, your <strong className="text-white">cards, coins, ranks &amp; friends</strong> cannot be recovered.
              </p>
            </div>

            <button
              type="button"
              onClick={() => { setError(''); setNotice(''); setView('register'); }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 py-3 font-display text-sm font-black text-slate-950 shadow-xl transition hover:brightness-110 active:scale-[0.98]"
            >
              <UserPlus className="h-4 w-4" />
              Register &amp; Save Progress
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl border border-rose-400/45 bg-rose-500/15 py-3 text-xs font-extrabold text-rose-200 transition hover:bg-rose-500/30 active:scale-[0.98]"
            >
              Your Progress Will Not Be Saved — Continue
            </button>
          </div>
        ) : (
          /* ============== LOGIN / REGISTER FORM ============== */
          <>
            <button
              type="button"
              onClick={() => { setError(''); setNotice(''); setView('choose'); }}
              className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-slate-300 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to options
            </button>

            <form onSubmit={handleSubmit} className="mt-3 space-y-3">
              {view === 'register' && (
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
                    placeholder={view === 'register' ? 'At least 6 characters...' : 'Enter your password...'}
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
                {view === 'register' ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                {busy ? 'Syncing...' : view === 'register' ? 'Register & Sync Progress' : 'Login & Load Progress'}
              </button>
            </form>

            {/* Forgot Password -> Ask in Review Section */}
            {view === 'login' && (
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
