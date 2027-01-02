import React, { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Crown,
  Gift,
  Lock,
  Mail,
  MessageSquarePlus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';
import { getSocket } from '../services/socket.js';

const CATEGORIES = ['Feature Request', 'Bug / Issue', 'Card Idea', 'Other'];
const COIN_PRESETS = [500, 1000, 5000, 10000];

export function ReviewModal({ defaultTeamName = '', onClose }) {
  const [tab, setTab] = useState('submit'); // submit | admin
  const [adminSubTab, setAdminSubTab] = useState('players'); // players | reviews

  // Review submission state
  const [originalName, setOriginalName] = useState('');
  const [category, setCategory] = useState('Feature Request');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Admin panel state (strictly password-protected on the server!)
  const [adminPassword, setAdminPassword] = useState('');
  const [unlockedPassword, setUnlockedPassword] = useState('');
  const [reviews, setReviews] = useState([]);
  const [players, setPlayers] = useState([]);
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerFilter, setPlayerFilter] = useState('all'); // all | playing | online | banned | vault
  const [expandedPlayerId, setExpandedPlayerId] = useState(null);
  const [msgTargetId, setMsgTargetId] = useState(null);
  const [msgTitle, setMsgTitle] = useState('Message from Admin Arko');
  const [msgBody, setMsgBody] = useState('');
  const [customCoins, setCustomCoins] = useState('2500');
  const [giftNote, setGiftNote] = useState('');
  const [banReason, setBanReason] = useState('Exploiting bugs');
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminNotice, setAdminNotice] = useState('');

  const showAdminNotice = (msg) => {
    setAdminNotice(msg);
    setTimeout(() => setAdminNotice(''), 3500);
  };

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

  const loadAdminData = async (pw) => {
    const [revRes, plrRes] = await Promise.all([
      api.getAdminReviews(pw),
      api.getAdminPlayers(pw),
    ]);
    setReviews(revRes.reviews || []);
    setPlayers(plrRes.players || []);
  };

  const handleAdminUnlock = async (e) => {
    e.preventDefault();
    setAdminError('');
    if (!adminPassword.trim()) return;
    setAdminBusy(true);
    try {
      const pw = adminPassword.trim();
      await loadAdminData(pw);
      setUnlockedPassword(pw);
      setAdminPassword('');
    } catch (err) {
      setAdminError(err.message || 'Wrong admin password.');
    } finally {
      setAdminBusy(false);
    }
  };

  const handleRefreshAdmin = async () => {
    if (!unlockedPassword) return;
    setAdminBusy(true);
    setAdminError('');
    try {
      await loadAdminData(unlockedPassword);
      showAdminNotice('Data refreshed from Supabase!');
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminBusy(false);
    }
  };

  // Live update read receipts when a player closes / reads an Admin Message popup!
  useEffect(() => {
    if (!unlockedPassword) return;
    const socket = getSocket();
    const onSeen = () => {
      api.getAdminPlayers(unlockedPassword)
        .then((res) => {
          if (Array.isArray(res?.players)) setPlayers(res.players);
        })
        .catch(() => {});
    };
    socket.on('admin:message_seen', onSeen);
    return () => {
      socket.off('admin:message_seen', onSeen);
    };
  }, [unlockedPassword]);

  const handleGiveCoins = async (targetId, amount) => {
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) return setAdminError('Enter a positive coin amount.');
    setAdminBusy(true);
    setAdminError('');
    try {
      const res = await api.adminGiveCoins(unlockedPassword, targetId, amt, giftNote.trim());
      setPlayers(res.players || []);
      setGiftNote('');
      showAdminNotice(res.message || `Blessed with +${amt} Chalk Coins!`);
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminBusy(false);
    }
  };

  const handleToggleBan = async (player) => {
    setAdminBusy(true);
    setAdminError('');
    try {
      const nextBanned = !player.banned;
      const res = await api.adminSetBan(unlockedPassword, player.id, nextBanned, nextBanned ? banReason.trim() : '');
      setPlayers(res.players || []);
      showAdminNotice(res.message || (nextBanned ? 'Player banned.' : 'Player unbanned.'));
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminBusy(false);
    }
  };

  const handleSendMessage = async (targetId) => {
    if (!msgBody.trim()) return setAdminError('Write a message before sending.');
    setAdminBusy(true);
    setAdminError('');
    try {
      const res = await api.adminSendMessage(
        unlockedPassword,
        targetId,
        msgTitle.trim() || 'Message from Admin Arko',
        msgBody.trim()
      );
      setPlayers(res.players || []);
      setMsgBody('');
      setMsgTargetId(null);
      showAdminNotice(res.message || 'Custom popup message sent!');
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminBusy(false);
    }
  };

  const formatLastSeen = (ms) => {
    if (!ms) return 'Never seen';
    const sec = Math.max(0, Math.round((Date.now() - ms) / 1000));
    if (sec < 60) return `${sec}s ago`;
    const min = Math.round(sec / 60);
    if (min < 60) return `${min}m ago`;
    return `${Math.round(min / 60)}h ago`;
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
  const bannedCount = players.filter((p) => p.banned).length;
  const unseenMsgCount = players.filter((p) => (p.pendingMessagesCount || 0) > 0).length;
  const playingCount = players.filter((p) => p.presence?.status === 'playing').length;
  const onlineCount = players.filter((p) => p.presence?.status === 'online' || p.presence?.status === 'playing').length;
  const q = playerSearch.trim().toLowerCase();
  const filteredPlayers = players.filter((p) => {
    if (playerFilter === 'playing' && p.presence?.status !== 'playing') return false;
    if (playerFilter === 'online' && !['online', 'playing'].includes(p.presence?.status)) return false;
    if (playerFilter === 'banned' && !p.banned) return false;
    if (playerFilter === 'unseen' && !(p.pendingMessagesCount > 0)) return false;
    if (playerFilter === 'vault' && !(p.godarkoUnlocked || p.shreyanUnlocked || p.infiniteCoins)) return false;
    if (!q) return true;
    return `${p.displayName} ${p.id} ${p.tier}`.toLowerCase().includes(q);
  });

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      <div
        className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-3xl border-2 border-amber-300/60 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 p-5 shadow-[0_0_50px_rgba(251,191,36,0.25)] sm:p-6 ${
          tab === 'admin' && unlockedPassword ? 'max-w-3xl' : 'max-w-lg'
        }`}
      >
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
            {tab === 'admin' && unlockedPassword ? (
              <>
                <Crown className="h-3 w-3 text-yellow-300" />
                Owner Admin Panel
              </>
            ) : (
              <>
                <MessageSquarePlus className="h-3 w-3" />
                Direct Feedback
              </>
            )}
          </span>
          <h2 id="review-modal-title" className="mt-2 font-display text-2xl font-black text-white">
            {tab === 'admin' && unlockedPassword ? 'Admin Control Panel' : 'Review & Requests'}
          </h2>
          {!(tab === 'admin' && unlockedPassword) && (
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              You can ask for <strong className="text-amber-300">anything</strong> or report{' '}
              <strong className="text-rose-300">any issue</strong> — it will be reviewed and resolved!
              Please enter your <strong className="text-white">original name</strong> first.
            </p>
          )}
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
            Admin Panel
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

        {/* ==================== ADMIN LOGIN ==================== */}
        {tab === 'admin' && !unlockedPassword && (
          <form onSubmit={handleAdminUnlock} className="mt-5 space-y-3 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-purple-400/50 bg-purple-500/20">
              <ShieldCheck className="h-6 w-6 text-purple-300" />
            </div>
            <p className="text-xs font-semibold text-slate-300">
              Private <strong className="text-white">Admin Arko</strong> control panel — inspect players, coins, unlocks, ban exploiters, bless coins &amp; read reviews.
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
              {adminBusy ? 'Checking...' : 'Unlock Admin Panel'}
            </button>
          </form>
        )}

        {/* ==================== UNLOCKED ADMIN CONTROL PANEL ==================== */}
        {tab === 'admin' && unlockedPassword && (
          <div className="mt-4 space-y-3">
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5 rounded-xl bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => setAdminSubTab('players')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                    adminSubTab === 'players' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Players ({players.length})
                  {bannedCount > 0 && (
                    <span className="rounded bg-rose-600 px-1 text-[9px] text-white">{bannedCount} BAN</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setAdminSubTab('reviews')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                    adminSubTab === 'reviews' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Reviews ({unresolvedCount} Open)
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleRefreshAdmin}
                  disabled={adminBusy}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-white/20"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${adminBusy ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUnlockedPassword('');
                    setPlayers([]);
                    setReviews([]);
                  }}
                  className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-white/20"
                >
                  Lock
                </button>
              </div>
            </div>

            {adminNotice && (
              <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-200">
                {adminNotice}
              </div>
            )}
            {adminError && (
              <div className="rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
                {adminError}
              </div>
            )}

            {/* ---------- PLAYERS INSPECTOR TAB ---------- */}
            {adminSubTab === 'players' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={playerSearch}
                    onChange={(e) => setPlayerSearch(e.target.value)}
                    placeholder="Search player name, ID, tier..."
                    className="flex-1 rounded-xl border border-white/15 bg-slate-950/90 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-amber-400"
                  />
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'playing', label: `Playing (${playingCount})` },
                    { id: 'online', label: `Online (${onlineCount})` },
                    { id: 'vault', label: 'Vault / ∞' },
                    { id: 'unseen', label: `Unseen Msg (${unseenMsgCount})` },
                    { id: 'banned', label: `Banned (${bannedCount})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPlayerFilter(f.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                        playerFilter === f.id
                          ? f.id === 'banned'
                            ? 'bg-rose-500 text-white'
                            : 'bg-amber-400 text-slate-950'
                          : f.id === 'banned' && bannedCount > 0
                            ? 'border border-rose-400/50 bg-rose-500/20 text-rose-200 hover:bg-rose-500/35'
                            : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="text-[10px] font-semibold text-slate-400">
                  Read Receipts: <span className="font-black text-amber-200">✓ UNSEEN</span> = not opened yet •{' '}
                  <span className="font-black text-emerald-300">✓✓ SEEN</span> = player clicked &ldquo;Got It!&rdquo; (updates live!)
                </div>

                {/* Global quick inputs for Blessing Note / Custom Coins / Ban Reason */}
                <div className="grid grid-cols-1 gap-2 rounded-2xl border border-white/10 bg-black/35 p-2.5 sm:grid-cols-3">
                  <input
                    type="number"
                    min="1"
                    max="10000000"
                    value={customCoins}
                    onChange={(e) => setCustomCoins(e.target.value)}
                    placeholder="Custom Coins"
                    className="rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-amber-300 outline-none focus:border-amber-400"
                  />
                  <input
                    type="text"
                    maxLength={120}
                    value={giftNote}
                    onChange={(e) => setGiftNote(e.target.value)}
                    placeholder="Blessing note (optional)"
                    className="rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                  />
                  <input
                    type="text"
                    maxLength={120}
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    placeholder="Ban reason..."
                    className="rounded-lg border border-rose-400/30 bg-slate-950 px-2.5 py-1.5 text-xs text-rose-200 outline-none focus:border-rose-400"
                  />
                </div>

                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {filteredPlayers.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-black/30 p-6 text-center text-xs text-slate-400">
                      No matching players found.
                    </div>
                  ) : (
                    filteredPlayers.map((p) => {
                      const isExpanded = expandedPlayerId === p.id;
                      return (
                        <div
                          key={p.id}
                          className={`rounded-2xl border p-3 ${
                            p.banned
                              ? 'border-rose-500/60 bg-rose-950/35'
                              : 'border-white/15 bg-black/45'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate font-display text-sm font-black text-white">
                                  {p.displayName}
                                </span>
                                {p.presence?.status === 'playing' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-300 ring-1 ring-emerald-400/60">
                                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                                    Playing{p.presence.matchSummary ? ` • ${p.presence.matchSummary}` : ''}
                                  </span>
                                ) : p.presence?.status === 'online' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-2 py-0.5 text-[9px] font-black uppercase text-sky-300">
                                    <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                                    Online • {p.presence.screen || 'home'}
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold text-slate-400">
                                    Offline{p.presence?.lastSeenMs ? ` • ${formatLastSeen(p.presence.lastSeenMs)}` : ''}
                                  </span>
                                )}
                                {p.banned && (
                                  <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                                    BANNED
                                  </span>
                                )}
                                {p.godarkoUnlocked && (
                                  <span className="rounded bg-purple-600 px-1.5 py-0.5 text-[9px] font-black text-yellow-200">
                                    DOOM
                                  </span>
                                )}
                                {p.shreyanUnlocked && (
                                  <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[9px] font-black text-white">
                                    SHREYAN
                                  </span>
                                )}
                                {p.infiniteCoins && (
                                  <span className="rounded bg-yellow-300 px-1.5 py-0.5 text-[9px] font-black text-purple-950">
                                    ∞ COINS
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-semibold text-slate-400">
                                <span className="inline-flex items-center gap-1 text-amber-300">
                                  <Coins className="h-3 w-3" />
                                  {p.infiniteCoins ? '∞' : p.chalkCoins.toLocaleString()}
                                </span>
                                <span>{p.ownedCount} Cards</span>
                                <span>{p.ownedItemCount} Items</span>
                                <span>{p.wins}W/{p.losses}L</span>
                                <span className="text-sky-300">{p.rankPoints} RP ({p.tier})</span>
                                <span className="font-mono text-[9px] text-slate-500">{p.id.slice(0, 14)}…</span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setMsgTargetId(msgTargetId === p.id ? null : p.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-purple-500/30 px-2 py-1 text-[10px] font-bold text-purple-100 hover:bg-purple-500/50"
                              >
                                <Mail className="h-3 w-3" />
                                Message
                                {p.pendingMessagesCount > 0 ? (
                                  <span className="rounded bg-amber-400/30 px-1 text-[9px] text-amber-200">
                                    ✓ {p.pendingMessagesCount}
                                  </span>
                                ) : (p.messageHistory?.length || 0) > 0 ? (
                                  <span className="rounded bg-emerald-500/30 px-1 text-[9px] text-emerald-200">
                                    ✓✓
                                  </span>
                                ) : null}
                              </button>
                              <button
                                type="button"
                                onClick={() => setExpandedPlayerId(isExpanded ? null : p.id)}
                                className="inline-flex items-center gap-0.5 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-white/20"
                              >
                                Cards {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                              </button>
                              <button
                                type="button"
                                disabled={adminBusy}
                                onClick={() => handleToggleBan(p)}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-black transition ${
                                  p.banned
                                    ? 'border border-emerald-300/60 bg-emerald-500/30 text-emerald-100 hover:bg-emerald-500/50'
                                    : 'bg-rose-600/80 text-white hover:bg-rose-500'
                                }`}
                              >
                                {p.banned ? <ShieldCheck className="h-3 w-3" /> : <Ban className="h-3 w-3" />}
                                {p.banned ? 'Unban Player' : 'Ban'}
                              </button>
                            </div>
                          </div>

                          {/* Give Coins Blessing Bar */}
                          <div className="mt-2 flex flex-wrap items-center gap-1">
                            <span className="mr-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-300">
                              <Gift className="h-3 w-3" /> Bless:
                            </span>
                            {COIN_PRESETS.map((amt) => (
                              <button
                                key={amt}
                                type="button"
                                disabled={adminBusy}
                                onClick={() => handleGiveCoins(p.id, amt)}
                                className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
                              >
                                +{amt.toLocaleString()}
                              </button>
                            ))}
                            <button
                              type="button"
                              disabled={adminBusy}
                              onClick={() => handleGiveCoins(p.id, customCoins)}
                              className="rounded-md bg-yellow-300 px-2 py-0.5 text-[10px] font-black text-purple-950 transition hover:bg-yellow-200"
                            >
                              +Custom
                            </button>
                          </div>

                          {/* Visible Message Read-Receipt Status Strip right on the card! */}
                          {Array.isArray(p.messageHistory) && p.messageHistory.length > 0 && (() => {
                            const latest = p.messageHistory[0];
                            const unseenCount = p.messageHistory.filter((m) => !m.seen).length;
                            return (
                              <button
                                type="button"
                                onClick={() => setMsgTargetId(msgTargetId === p.id ? null : p.id)}
                                className={`mt-1.5 flex w-full flex-wrap items-center justify-between gap-1 rounded-lg border px-2.5 py-1 text-left text-[10px] transition ${
                                  unseenCount > 0
                                    ? 'border-amber-400/40 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'
                                    : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                                }`}
                              >
                                <span className="truncate font-semibold">
                                  Last msg: <strong className="text-white">{latest.title}</strong>
                                </span>
                                {unseenCount > 0 ? (
                                  <span className="shrink-0 rounded-full bg-amber-400/30 px-1.5 py-0.5 text-[9px] font-black text-amber-100">
                                    ✓ UNSEEN ({unseenCount})
                                  </span>
                                ) : (
                                  <span className="shrink-0 rounded-full bg-emerald-500/30 px-1.5 py-0.5 text-[9px] font-black text-emerald-200">
                                    ✓✓ SEEN{latest.seenAt ? ` • ${new Date(latest.seenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                                  </span>
                                )}
                              </button>
                            );
                          })()}

                          {p.banned && (
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-950/50 px-2.5 py-1.5 text-[10px] font-semibold text-rose-200">
                              <span>Ban reason: {p.banReason || 'Suspended by Admin Arko.'}</span>
                              <button
                                type="button"
                                disabled={adminBusy}
                                onClick={() => handleToggleBan(p)}
                                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-slate-950 transition hover:bg-emerald-400"
                              >
                                <ShieldCheck className="h-3 w-3" />
                                Unban Now
                              </button>
                            </div>
                          )}

                          {/* Inline Custom Popup Message Composer */}
                          {msgTargetId === p.id && (
                            <div className="mt-2.5 space-y-2 rounded-xl border border-purple-400/45 bg-purple-950/35 p-2.5">
                              <div className="flex items-center justify-between text-[10px] font-black uppercase text-purple-200">
                                <span>Send Popup Message to {p.displayName}</span>
                                <button
                                  type="button"
                                  onClick={() => setMsgTargetId(null)}
                                  className="text-slate-400 hover:text-white"
                                >
                                  Cancel
                                </button>
                              </div>
                              <input
                                type="text"
                                maxLength={80}
                                value={msgTitle}
                                onChange={(e) => setMsgTitle(e.target.value)}
                                placeholder="Popup Title"
                                className="w-full rounded-lg border border-purple-300/35 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-purple-300"
                              />
                              <textarea
                                rows={2}
                                maxLength={500}
                                value={msgBody}
                                onChange={(e) => setMsgBody(e.target.value)}
                                placeholder="Write your custom popup message..."
                                className="w-full resize-none rounded-lg border border-purple-300/35 bg-slate-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-purple-300"
                              />
                              <button
                                type="button"
                                disabled={adminBusy || !msgBody.trim()}
                                onClick={() => handleSendMessage(p.id)}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-500 to-indigo-500 py-1.5 text-xs font-black text-white shadow hover:brightness-110 disabled:opacity-50"
                              >
                                <Send className="h-3 w-3" />
                                Send Custom Popup
                              </button>

                              {/* Read Receipts: Sent Message History (Seen vs Unseen!) */}
                              {Array.isArray(p.messageHistory) && p.messageHistory.length > 0 && (
                                <div className="mt-2 space-y-1.5 border-t border-purple-300/20 pt-2">
                                  <div className="text-[9px] font-black uppercase tracking-wider text-purple-300">
                                    Sent History ({p.messageHistory.length})
                                  </div>
                                  {p.messageHistory.map((m) => (
                                    <div
                                      key={m.id}
                                      className="rounded-lg border border-white/10 bg-black/40 p-2 text-[10px]"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-1">
                                        <span className="font-bold text-white">{m.title}</span>
                                        {m.seen ? (
                                          <span className="rounded-full bg-emerald-500/25 px-1.5 py-0.5 text-[9px] font-black text-emerald-300">
                                            ✓✓ SEEN{m.seenAt ? ` • ${new Date(m.seenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                                          </span>
                                        ) : (
                                          <span className="rounded-full bg-amber-500/25 px-1.5 py-0.5 text-[9px] font-black text-amber-200">
                                            ✓ UNSEEN
                                          </span>
                                        )}
                                      </div>
                                      <div className="mt-0.5 whitespace-pre-wrap text-slate-300">
                                        {m.message}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Expandable Unlocked Special Cards */}
                          {isExpanded && (
                            <div className="mt-2.5 border-t border-white/10 pt-2">
                              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Unlocked Rare / Legend / NY '27 Cards ({p.unlockedSpecials.length})
                              </div>
                              {p.unlockedSpecials.length === 0 ? (
                                <span className="text-[10px] text-slate-500">Only starter cards owned.</span>
                              ) : (
                                <div className="flex flex-wrap gap-1">
                                  {p.unlockedSpecials.map((c) => (
                                    <span
                                      key={c.id}
                                      className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                                        c.isGodarko
                                          ? 'bg-yellow-300 text-purple-950'
                                          : c.rarity === "NY '27"
                                            ? 'bg-indigo-700 text-yellow-200'
                                            : c.rarity === 'Legendary'
                                              ? 'bg-amber-500/30 text-amber-200'
                                              : 'bg-sky-500/25 text-sky-200'
                                      }`}
                                    >
                                      {c.name} ({c.overall} {c.rarity})
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ---------- REVIEWS INBOX TAB ---------- */}
            {adminSubTab === 'reviews' && (
              reviews.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-black/30 p-6 text-center text-xs text-slate-400">
                  No reviews or requests submitted yet.
                </div>
              ) : (
                <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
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
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
