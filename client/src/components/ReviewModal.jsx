import React, { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';

const CATEGORIES = ['Feature Request', 'Bug / Issue', 'Card Idea', 'Other'];

export function ReviewModal({ defaultTeamName = '', onClose }) {
  const [tab, setTab] = useState('submit'); // submit | admin
  const [originalName, setOriginalName] = useState('');
  const [category, setCategory] = useState('Feature Request');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Admin inbox state (strictly password-protected on the server!)
  const [adminPassword, setAdminPassword] = useState('');
  const [unlockedPassword, setUnlockedPassword] = useState('');
  const [reviews, setReviews] = useState([]);
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminError, setAdminError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const cleanName = originalName.trim();
    const cleanMsg = message.trim();
    if (cleanName.length < 2) {
      setError('Please enter your original name first.');
      return;
    }
    if (cleanMsg.length < 4) {
      setError('Please describe your request or issue.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.submitReview({
        originalName: cleanName,
        teamName: defaultTeamName,
        category,
        message: cleanMsg,
      });
      setSuccessMsg(res.message || 'Submitted! It will be reviewed and resolved soon.');
      setMessage('');
    } catch (err) {
      setError(err.message || 'Could not send review right now.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdminUnlock = async (e) => {
    e.preventDefault();
    setAdminError('');
    if (!adminPassword.trim()) return;
    setAdminBusy(true);
    try {
      const res = await api.getAdminReviews(adminPassword.trim());
      setReviews(res.reviews || []);
      setUnlockedPassword(adminPassword.trim());
      setAdminPassword('');
    } catch (err) {
      setAdminError(err.message || 'Wrong admin password.');
    } finally {
      setAdminBusy(false);
    }
  };

  const handleToggleResolve = async (id, current) => {
    try {
      const res = await api.resolveAdminReview(unlockedPassword, id, !current);
      setReviews(res.reviews || []);
    } catch (err) {
      setAdminError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await api.deleteAdminReview(unlockedPassword, id);
      setReviews(res.reviews || []);
    } catch (err) {
      setAdminError(err.message);
    }
  };

  const unresolvedCount = reviews.filter((r) => !r.resolved).length;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      <div className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-amber-300/60 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 p-5 shadow-[0_0_50px_rgba(251,191,36,0.25)] sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close review popup"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="pr-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/40 bg-sky-400/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-sky-200">
            <MessageSquarePlus className="h-3 w-3" />
            Direct Feedback
          </span>
          <h2 id="review-modal-title" className="mt-2 font-display text-2xl font-black text-white">
            Review &amp; Requests
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            You can ask for <strong className="text-amber-300">anything</strong> or report{' '}
            <strong className="text-rose-300">any issue</strong> — it will be reviewed and resolved!
            Please enter your <strong className="text-white">original name</strong> first.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-black/40 p-1">
          <button
            type="button"
            onClick={() => setTab('submit')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
              tab === 'submit'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Send className="h-3.5 w-3.5" />
            Send Review
          </button>
          <button
            type="button"
            onClick={() => setTab('admin')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
              tab === 'admin'
                ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            Admin Only
          </button>
        </div>

        {/* ==================== PUBLIC SUBMISSION FORM ==================== */}
        {tab === 'submit' && (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="review-original-name"
                className="mb-1 block text-[11px] font-black uppercase tracking-wider text-amber-300"
              >
                Your Original Name *
              </label>
              <input
                id="review-original-name"
                type="text"
                required
                maxLength={60}
                value={originalName}
                onChange={(e) => setOriginalName(e.target.value)}
                placeholder="Enter your real name..."
                className="w-full rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2.5 text-sm font-semibold text-white outline-none transition focus:border-amber-400"
              />
            </div>

            <div>
              <span className="mb-1 block text-[11px] font-black uppercase tracking-wider text-slate-300">
                Type
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      category === cat
                        ? 'bg-sky-400 text-slate-950 shadow'
                        : 'bg-white/10 text-slate-300 hover:bg-white/20'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="review-message"
                className="mb-1 block text-[11px] font-black uppercase tracking-wider text-slate-300"
              >
                Your Request or Issue *
              </label>
              <textarea
                id="review-message"
                required
                rows={4}
                maxLength={600}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask for a new card, feature, or tell us about any bug/issue..."
                className="w-full resize-none rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-amber-400"
              />
              <div className="mt-1 text-right text-[10px] text-slate-400">
                {message.length}/600
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-2.5 text-xs font-bold text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 py-3 font-display text-sm font-black text-slate-950 shadow-xl transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {busy ? 'Sending...' : 'Submit Request / Issue'}
            </button>
          </form>
        )}

        {/* ==================== PASSWORD-PROTECTED ADMIN INBOX ==================== */}
        {tab === 'admin' && !unlockedPassword && (
          <form onSubmit={handleAdminUnlock} className="mt-5 space-y-3 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-purple-400/50 bg-purple-500/20">
              <ShieldCheck className="h-6 w-6 text-purple-300" />
            </div>
            <p className="text-xs font-semibold text-slate-300">
              Private inbox — visible <strong className="text-white">only to the owner</strong> after entering the admin password.
            </p>
            <input
              type="password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Enter admin password..."
              className="w-full rounded-xl border border-purple-400/50 bg-slate-950/90 px-4 py-2.5 text-center font-mono text-sm font-bold tracking-widest text-white outline-none focus:border-purple-300"
            />
            {adminError && (
              <div className="rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
                {adminError}
              </div>
            )}
            <button
              type="submit"
              disabled={adminBusy || !adminPassword.trim()}
              className="w-full rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 py-2.5 font-display text-sm font-black text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
            >
              {adminBusy ? 'Checking...' : 'Unlock Reviews'}
            </button>
          </form>
        )}

        {tab === 'admin' && unlockedPassword && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-emerald-300">
                Saved in DB • {reviews.length} Total ({unresolvedCount} Open)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await api.getAdminReviews(unlockedPassword);
                      setReviews(res.reviews || []);
                    } catch (err) {
                      setAdminError(err.message);
                    }
                  }}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] text-amber-200 hover:bg-white/20"
                >
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUnlockedPassword('');
                    setReviews([]);
                  }}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] text-slate-200 hover:bg-white/20"
                >
                  Lock
                </button>
              </div>
            </div>

            {adminError && (
              <div className="rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
                {adminError}
              </div>
            )}

            {reviews.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-black/30 p-6 text-center text-xs text-slate-400">
                No reviews or requests submitted yet.
              </div>
            ) : (
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {reviews.map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-2xl border p-3 text-left ${
                      r.resolved
                        ? 'border-emerald-400/30 bg-emerald-950/25 opacity-75'
                        : 'border-amber-300/35 bg-black/45'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-display text-sm font-black text-white">
                          {r.originalName}
                        </span>
                        {r.teamName && (
                          <span className="ml-1.5 text-[10px] font-semibold text-slate-400">
                            ({r.teamName})
                          </span>
                        )}
                      </div>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-extrabold uppercase text-amber-200">
                        {r.category}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                      {r.message}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span>{new Date(r.createdAt).toLocaleString()}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleResolve(r.id, r.resolved)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-bold transition ${
                            r.resolved
                              ? 'bg-emerald-500/30 text-emerald-200'
                              : 'bg-white/10 text-slate-200 hover:bg-emerald-500/30 hover:text-emerald-200'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {r.resolved ? 'Resolved' : 'Mark Done'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r.id)}
                          aria-label="Delete review"
                          className="rounded-lg bg-rose-500/15 p-1 text-rose-300 transition hover:bg-rose-500/35"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
