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
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';
import { getSocket } from '../services/socket.js';

const CATEGORIES = ['Feature Request', 'Bug / Issue', 'Card Idea', 'Other'];
const COIN_PRESETS = [500, 1000, 5000, 10000];

const ANIMATION_GROUPS = [
  {
    title: 'Marvel Edition Entrances (8)',
    tone: 'border-red-400/40 bg-red-950/25',
    badge: 'bg-red-600 text-white',
    items: [
      { id: 'mv_spider', label: 'Spider Woman Web Drop', sub: 'Ceiling silk web + 3D spider', kind: 'marvel', theme: 'spider' },
      { id: 'mv_ironman', label: 'Iron Man Sky Fly-In', sub: 'Repulsor beam touchdown', kind: 'marvel', theme: 'ironman' },
      { id: 'mv_thor', label: 'Thor Thunderbolt', sub: 'Sky lightning storm + shake', kind: 'marvel', theme: 'thor' },
      { id: 'mv_hulk', label: 'Hulk Pitch Smash', sub: 'Cracks, rubble & huge shake!', kind: 'marvel', theme: 'hulk' },
      { id: 'mv_scarlet', label: 'Scarlet Witch Rise', sub: 'Chaos magic ground portal', kind: 'marvel', theme: 'scarlet' },
      { id: 'mv_antman', label: 'Ant-Man Grow-Up', sub: 'Scales 0.08× → 1.0×', kind: 'marvel', theme: 'antman' },
      { id: 'mv_captain', label: 'Captain Marvel Swoop', sub: 'Gold & blue photon beam', kind: 'marvel', theme: 'captain' },
      { id: 'mv_panther', label: 'Black Panther Pulse', sub: 'Violet vibranium shockwave', kind: 'marvel', theme: 'panther' },
    ],
  },
  {
    title: 'Batting & Boundaries (5)',
    tone: 'border-amber-400/35 bg-amber-950/20',
    badge: 'bg-amber-400 text-slate-950',
    items: [
      { id: 'bat_six', label: 'Massive Six', sub: 'Loft + crowd cheer + confetti', kind: 'ball', banner: 'MASSIVE SIX!', ball: { runs: 6, shot: 'Six', shotDirection: 'straight', delivery: 'Yorker', shotAngle: 92, isWicket: false } },
      { id: 'bat_four', label: 'Cracking Four', sub: 'Races to boundary!', kind: 'ball', banner: 'CRACKING FOUR!', ball: { runs: 4, shot: 'Four', shotDirection: 'off', delivery: 'Outswing', shotAngle: 175, isWicket: false } },
      { id: 'bat_two', label: 'Double (2 Runs)', sub: 'Running between wickets', kind: 'ball', banner: '2 RUNS!', ball: { runs: 2, shot: 'Double', shotDirection: 'leg', delivery: 'Inswing', shotAngle: 18, isWicket: false } },
      { id: 'bat_one', label: 'Single & Strike Swap', sub: 'Strike rotation run', kind: 'ball', banner: '1 RUN', ball: { runs: 1, shot: 'Single', shotDirection: 'straight', delivery: 'Off Spin', shotAngle: 88, isWicket: false } },
      { id: 'bat_miss', label: 'Swing & Miss', sub: 'Cleanly beaten!', kind: 'ball', banner: 'SWING & MISS!', ball: { runs: 0, missedSix: true, shot: 'Six', delivery: 'Bouncer', isWicket: false } },
    ],
  },
  {
    title: 'Wickets & Dismissals (6)',
    tone: 'border-rose-400/35 bg-rose-950/20',
    badge: 'bg-rose-600 text-white',
    items: [
      { id: 'wkt_bowled', label: 'Bowled Out', sub: 'Glowing Zing stumps fly!', kind: 'ball', banner: 'BOWLED OUT!', ball: { runs: 0, isWicket: true, wicketType: 'Bowled', delivery: 'Yorker', shot: 'Four' } },
      { id: 'wkt_behind', label: 'Caught Behind', sub: 'Nick spark + keeper dive!', kind: 'ball', banner: 'CAUGHT BEHIND!', ball: { runs: 0, isWicket: true, wicketType: 'Caught Behind', delivery: 'Outswing', shot: 'Four' } },
      { id: 'wkt_caught', label: 'Caught Out', sub: 'Fielder runs & catches!', kind: 'ball', banner: 'CAUGHT OUT!', ball: { runs: 0, isWicket: true, wicketType: 'Caught', delivery: 'Bouncer', shot: 'Six', shotAngle: 170 } },
      { id: 'wkt_stumped', label: 'Stump Out', sub: 'Keeper whip + Zing flash', kind: 'ball', banner: 'STUMPED!', ball: { runs: 0, isWicket: true, wicketType: 'Stumped', delivery: 'Googly', shot: 'Four' } },
      { id: 'wkt_runout', label: 'Run Out', sub: 'Throw hits stumps mid-run!', kind: 'ball', banner: 'RUN OUT!', ball: { runs: 0, isWicket: true, wicketType: 'Run Out', delivery: 'Inswing', shot: 'Double' } },
      { id: 'wkt_doom', label: 'DOOMARKO Wicket', sub: 'Royal purple obliteration!', kind: 'ball', banner: 'DOOMARKO WICKET!', ball: { runs: 0, isWicket: true, wicketType: 'Bowled', godarkoEvent: 'bowling', delivery: 'Yorker' } },
    ],
  },
  {
    title: 'Classroom Chaos & Legends (9)',
    tone: 'border-purple-400/35 bg-purple-950/20',
    badge: 'bg-purple-500 text-white',
    items: [
      { id: 'ch_teacher', label: 'Teacher Arrives!', sub: 'Door opens — scramble to benches!', kind: 'ball', banner: 'TEACHER ALERT!', ball: { runs: 0, isWicket: false, unexpectedEvent: { type: 'TEACHER_SCOLDING', title: 'TEACHER ALERT!' } } },
      { id: 'ch_principal', label: 'Principal Patrol!', sub: 'Everyone freezes in fear!', kind: 'ball', banner: 'PRINCIPAL HERE!', ball: { runs: 0, isWicket: false, unexpectedEvent: { type: 'PRINCIPAL_PATROL', title: 'PRINCIPAL HERE!' } } },
      { id: 'ch_window', label: 'Window Broken!', sub: 'Six shatters classroom glass!', kind: 'ball', banner: 'WINDOW BROKEN!', ball: { runs: 6, isWicket: false, shot: 'Six', shotAngle: 172, chaosEvent: { type: 'WINDOW_BROKEN', title: 'WINDOW BROKEN!' } } },
      { id: 'ch_fan', label: 'Ceiling Fan Hit!', sub: 'Ball sparks off ceiling fan!', kind: 'ball', banner: 'FAN SMASHED!', ball: { runs: 6, isWicket: false, shot: 'Six', shotAngle: 95, chaosEvent: { type: 'CEILING_FAN_HIT', title: 'FAN SMASHED!' } } },
      { id: 'ch_powercut', label: 'Power Cut!', sub: 'Classroom lights flicker dark!', kind: 'ball', banner: 'POWER CUT!', ball: { runs: 0, isWicket: false, unexpectedEvent: { type: 'POWER_CUT', title: 'POWER CUT!' } } },
      { id: 'ch_bottle', label: 'Water Bottle Save', sub: 'Saves a boundary!', kind: 'ball', banner: 'BOTTLE SAVE!', ball: { runs: 1, isWicket: false, unexpectedEvent: { type: 'WATER_BOTTLE_SAVE', title: 'BOTTLE SAVE!' } } },
      { id: 'ch_doom6', label: 'DOOMARKO Six', sub: 'Royal purple spotlight beam!', kind: 'ball', banner: 'DOOMARKO SIX!', ball: { runs: 6, isWicket: false, shot: 'Six', godarkoEvent: 'batting', shotAngle: 90 } },
      { id: 'ch_slay', label: 'DOOMARKO Falls!', sub: 'Shreyan Panda slayer moment!', kind: 'ball', banner: 'DOOMARKO FALLS!', ball: { runs: 0, isWicket: true, wicketType: 'Bowled', shreyanSlayedGodarko: true } },
      { id: 'ch_dance', label: 'Victory Dance!', sub: 'Whole team celebrates!', kind: 'dance' },
    ],
  },
];

export function ReviewModal({ defaultTeamName = '', onPreviewAnimation, onClose }) {
  const [tab, setTab] = useState('submit'); // submit | admin
  const [adminSubTab, setAdminSubTab] = useState('players'); // players | reviews | animations
  const [previewItem, setPreviewItem] = useState(null);
  const [marvelPreviewSide, setMarvelPreviewSide] = useState('bat'); // bat | bowl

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
  const [unlockedAdmin, setUnlockedAdmin] = useState(null); // { name, label }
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
  const [resetPasswordsById, setResetPasswordsById] = useState({}); // playerId -> tempPassword
  const [customResetPwById, setCustomResetPwById] = useState({}); // playerId -> admin-typed custom password
  const [copiedResetId, setCopiedResetId] = useState(null);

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
    const adminInfo = revRes.admin || plrRes.admin || { name: 'Arko', label: 'Admin Arko' };
    setUnlockedAdmin(adminInfo);
    return adminInfo;
  };

  const handleAdminUnlock = async (e) => {
    e.preventDefault();
    setAdminError('');
    if (!adminPassword.trim()) return;
    setAdminBusy(true);
    try {
      const pw = adminPassword.trim();
      const adminInfo = await loadAdminData(pw);
      setMsgTitle(`Message from ${adminInfo.label}`);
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

  const handleDeductCoins = async (targetId, amount) => {
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) return setAdminError('Enter a positive coin amount to take away.');
    setAdminBusy(true);
    setAdminError('');
    try {
      const res = await api.adminDeductCoins(unlockedPassword, targetId, amt, giftNote.trim());
      setPlayers(res.players || []);
      setGiftNote('');
      showAdminNotice(res.message || `Deducted -${amt} Chalk Coins!`);
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminBusy(false);
    }
  };

  const handleResetPassword = async (player) => {
    setAdminBusy(true);
    setAdminError('');
    try {
      const typed = String(customResetPwById[player.id] || '').trim();
      if (typed && typed.length < 6) {
        setAdminBusy(false);
        return setAdminError('Custom password must be at least 6 characters (or leave blank to auto-generate).');
      }
      const res = await api.adminResetPassword(unlockedPassword, player.id, typed);
      setPlayers(res.players || []);
      if (res.tempPassword) {
        setResetPasswordsById((prev) => ({ ...prev, [player.id]: res.tempPassword }));
      }
      setCustomResetPwById((prev) => ({ ...prev, [player.id]: '' }));
      showAdminNotice(`Password reset! See new password inside ${player.displayName}'s card below.`);
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminBusy(false);
    }
  };

  const handleCopyTempPassword = (playerId, pw) => {
    navigator.clipboard?.writeText(pw).catch(() => {});
    setCopiedResetId(playerId);
    setTimeout(() => setCopiedResetId(null), 1800);
  };

  const handleSendTempPasswordAsMessage = (player, pw) => {
    setMsgTargetId(player.id);
    setMsgTitle('Your Password Was Reset');
    setMsgBody(`Hi ${player.authAccount?.realName || player.displayName}! Admin Arko reset your password. Your new temporary password is: ${pw}`);
  };

  const handleBanWithDuration = async (player, durationHours = null) => {
    setAdminBusy(true);
    setAdminError('');
    try {
      const res = await api.adminSetBan(unlockedPassword, player.id, true, banReason.trim(), durationHours);
      setPlayers(res.players || []);
      showAdminNotice(res.message || 'Player banned.');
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
      const res = await api.adminSetBan(unlockedPassword, player.id, nextBanned, nextBanned ? banReason.trim() : '', null);
      setPlayers(res.players || []);
      showAdminNotice(res.message || (nextBanned ? 'Player banned.' : 'Player unbanned.'));
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminBusy(false);
    }
  };

  const formatBanRemaining = (expiresAt) => {
    if (!expiresAt) return 'Permanent';
    const ms = new Date(expiresAt).getTime() - Date.now();
    if (ms <= 0) return 'Expiring...';
    const totalMin = Math.ceil(ms / 60000);
    if (totalMin < 60) return `${totalMin}m left`;
    const totalHr = Math.floor(totalMin / 60);
    const remMin = totalMin % 60;
    if (totalHr < 24) return remMin > 0 ? `${totalHr}h ${remMin}m left` : `${totalHr}h left`;
    const days = Math.floor(totalHr / 24);
    const remHr = totalHr % 24;
    return remHr > 0 ? `${days}d ${remHr}h left` : `${days}d left`;
  };

  const handleSendMessage = async (targetId) => {
    if (!msgBody.trim()) return setAdminError('Write a message before sending.');
    setAdminBusy(true);
    setAdminError('');
    try {
      const res = await api.adminSendMessage(
        unlockedPassword,
        targetId,
        msgTitle.trim() || `Message from ${unlockedAdmin?.label || 'Admin Arko'}`,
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
    const hr = Math.round(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const days = Math.round(hr / 24);
    return `${days}d ago`;
  };

  const formatLastSeenDateTime = (ms) => {
    if (!ms) return '';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const dayDiff = Math.round((startOfToday - startOfTarget) / 86_400_000);
    const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (dayDiff === 0) return `Today, ${timeStr}`;
    if (dayDiff === 1) return `Yesterday, ${timeStr}`;
    const sameYear = d.getFullYear() === now.getFullYear();
    const dateStr = d.toLocaleDateString([], sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
    return `${dateStr}, ${timeStr}`;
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

  const handleTriggerPreview = (item) => {
    const withSide = item.kind === 'marvel' ? { ...item, side: marvelPreviewSide } : item;
    setPreviewItem(withSide);
    onPreviewAnimation?.(withSide);
  };

  const handleClosePreview = () => {
    setPreviewItem(null);
    onPreviewAnimation?.({ kind: 'clear' });
  };

  if (previewItem) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[90] flex justify-center px-3">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-fuchsia-400/70 bg-slate-950/90 px-4 py-2.5 shadow-[0_0_40px_rgba(217,70,239,0.45)] backdrop-blur-md">
          <div className="text-left">
            <div className="text-[9px] font-black uppercase tracking-widest text-fuchsia-300">
              Admin Preview Playing
            </div>
            <div className="font-display text-sm font-black text-white">
              {previewItem.label}
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleTriggerPreview(previewItem)}
            className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 transition hover:brightness-110 active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay
          </button>
          <button
            type="button"
            onClick={handleClosePreview}
            className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-white/20"
          >
            Back to Animations
          </button>
        </div>
      </div>
    );
  }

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
              Private <strong className="text-white">Admin Panel (Arko &amp; Shreyan)</strong> — inspect players, coins, unlocks, ban exploiters, bless coins &amp; read reviews.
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
                <button
                  type="button"
                  onClick={() => setAdminSubTab('animations')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                    adminSubTab === 'animations' ? 'bg-fuchsia-500 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Animations
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                {unlockedAdmin?.label && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-purple-400/50 bg-purple-500/20 px-2.5 py-1 text-[10px] font-black uppercase text-purple-200">
                    <ShieldCheck className="h-3 w-3 text-purple-300" />
                    {unlockedAdmin.label}
                  </span>
                )}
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
                    setUnlockedAdmin(null);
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
                    placeholder="Blessing / deduct reason (optional)"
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
                                  <span
                                    title={p.presence?.lastSeenMs ? `Active now • Last ping: ${new Date(p.presence.lastSeenMs).toLocaleString()}` : 'Active now'}
                                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-300 ring-1 ring-emerald-400/60"
                                  >
                                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                                    Playing{p.presence.matchSummary ? ` • ${p.presence.matchSummary}` : ''}
                                  </span>
                                ) : p.presence?.status === 'online' ? (
                                  <span
                                    title={p.presence?.lastSeenMs ? `Online now • Last ping: ${new Date(p.presence.lastSeenMs).toLocaleString()}` : 'Online now'}
                                    className="inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-2 py-0.5 text-[9px] font-black uppercase text-sky-300"
                                  >
                                    <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                                    Online • {p.presence.screen || 'home'}
                                  </span>
                                ) : (() => {
                                  const lastMs = p.presence?.lastSeenMs || (p.lastOnlineAt ? Date.parse(p.lastOnlineAt) : 0) || 0;
                                  return (
                                    <span
                                      title={lastMs ? `Last online: ${new Date(lastMs).toLocaleString()}` : 'Never seen online'}
                                      className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold text-slate-300"
                                    >
                                      {lastMs
                                        ? `Offline • Last online ${formatLastSeenDateTime(lastMs)} (${formatLastSeen(lastMs)})`
                                        : 'Offline • Never seen'}
                                    </span>
                                  );
                                })()}
                                {p.banned && (
                                  <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                                    BANNED{p.banDurationLabel ? ` • ${p.banDurationLabel}` : ''}
                                  </span>
                                )}
                                {p.authAccount && (
                                  <span className="rounded bg-cyan-600/80 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                                    SYNCED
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
                              {p.banned ? (
                                <button
                                  type="button"
                                  disabled={adminBusy}
                                  onClick={() => handleToggleBan(p)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300/60 bg-emerald-500/30 px-2.5 py-1 text-[10px] font-black text-emerald-100 transition hover:bg-emerald-500/50"
                                >
                                  <ShieldCheck className="h-3 w-3" />
                                  Unban Player
                                </button>
                              ) : (
                                <div className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-rose-500/40 bg-rose-950/50 p-0.5">
                                  <span className="px-1 text-[9px] font-black uppercase text-rose-300">
                                    <Ban className="inline h-2.5 w-2.5" />
                                  </span>
                                  {[
                                    { label: '1h', hours: 1, title: 'Ban for 1 Hour' },
                                    { label: '1d', hours: 24, title: 'Ban for 1 Day' },
                                    { label: '7d', hours: 168, title: 'Ban for 7 Days' },
                                    { label: 'Perm', hours: null, title: 'Permanent Ban' },
                                  ].map((opt) => (
                                    <button
                                      key={opt.label}
                                      type="button"
                                      disabled={adminBusy}
                                      title={opt.title}
                                      onClick={() => handleBanWithDuration(p, opt.hours)}
                                      className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase transition ${
                                        opt.hours === null
                                          ? 'bg-rose-600 text-white hover:bg-rose-500'
                                          : 'bg-rose-500/30 text-rose-100 hover:bg-rose-500 hover:text-white'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>
                              )}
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

                          {/* Deduct / Take Away Coins Bar */}
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            <span className="mr-1 inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-300">
                              <Coins className="h-3 w-3" /> Take:
                            </span>
                            {COIN_PRESETS.map((amt) => (
                              <button
                                key={amt}
                                type="button"
                                disabled={adminBusy || p.chalkCoins <= 0}
                                onClick={() => handleDeductCoins(p.id, amt)}
                                className="rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-extrabold text-rose-200 transition hover:bg-rose-500 hover:text-white disabled:opacity-40"
                              >
                                -{amt.toLocaleString()}
                              </button>
                            ))}
                            <button
                              type="button"
                              disabled={adminBusy || p.chalkCoins <= 0}
                              onClick={() => handleDeductCoins(p.id, customCoins)}
                              className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white transition hover:bg-rose-500 disabled:opacity-40"
                            >
                              -Custom
                            </button>
                          </div>

                          {/* Cross-Device Account Details (never shows plaintext password!) */}
                          {p.authAccount && (
                            <div className="mt-1.5 space-y-1.5 rounded-lg border border-cyan-400/35 bg-cyan-950/35 px-2.5 py-1.5 text-[10px] text-cyan-100">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                                  <span><span className="text-slate-400">Real Name:</span> <strong className="text-white">{p.authAccount.realName}</strong></span>
                                  <span><span className="text-slate-400">{p.authAccount.contactType === 'mobile' ? 'Mobile:' : 'Email:'}</span> <strong className="text-cyan-200">{p.authAccount.identifier}</strong></span>
                                  <span className="text-emerald-300">Password: Set (Hashed)</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1">
                                  <input
                                    type="text"
                                    value={customResetPwById[p.id] || ''}
                                    onChange={(e) => setCustomResetPwById((prev) => ({ ...prev, [p.id]: e.target.value }))}
                                    placeholder="Custom pw (optional)"
                                    className="w-32 rounded-md border border-amber-300/30 bg-slate-950 px-2 py-0.5 text-[9px] text-white outline-none focus:border-amber-300"
                                  />
                                  <button
                                    type="button"
                                    disabled={adminBusy}
                                    onClick={() => handleResetPassword(p)}
                                    className="shrink-0 rounded-md bg-amber-400/25 px-2 py-0.5 text-[9px] font-black uppercase text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
                                  >
                                    Reset Password
                                  </button>
                                </div>
                              </div>

                              {/* Persistent freshly generated Temp Password box (never auto-hides!) */}
                              {resetPasswordsById[p.id] && (
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300/70 bg-amber-950/60 px-2.5 py-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-[9px] font-black uppercase tracking-wider text-amber-300">
                                      New Temp Password:
                                    </span>
                                    <code className="select-all rounded bg-black/60 px-2 py-0.5 font-mono text-xs font-black tracking-wider text-yellow-200">
                                      {resetPasswordsById[p.id]}
                                    </code>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleCopyTempPassword(p.id, resetPasswordsById[p.id])}
                                      className="rounded bg-amber-400 px-2 py-0.5 text-[9px] font-black uppercase text-slate-950 hover:bg-amber-300"
                                    >
                                      {copiedResetId === p.id ? 'Copied ✓' : 'Copy'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSendTempPasswordAsMessage(p, resetPasswordsById[p.id])}
                                      className="rounded bg-purple-500 px-2 py-0.5 text-[9px] font-black uppercase text-white hover:bg-purple-400"
                                    >
                                      Send via Msg
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setResetPasswordsById((prev) => {
                                          const copy = { ...prev };
                                          delete copy[p.id];
                                          return copy;
                                        })
                                      }
                                      className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-slate-300 hover:bg-white/20"
                                    >
                                      Hide
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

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
                              <span>
                                <strong className="text-rose-300">{p.banDurationLabel || 'PERMANENT'}</strong>
                                {' • '}
                                {formatBanRemaining(p.banExpiresAt)}
                                {' • '}
                                {p.banReason || 'Suspended by Admin Arko.'}
                              </span>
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

            {/* ---------- ANIMATIONS SHOWCASE TAB ---------- */}
            {adminSubTab === 'animations' && (
              <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
                <p className="text-[11px] font-semibold text-slate-300">
                  Tap any animation to hide this panel and watch it live on the <strong className="text-fuchsia-300">3D classroom pitch</strong>!
                </p>
                {ANIMATION_GROUPS.map((grp) => (
                  <div key={grp.title} className={`rounded-2xl border p-3 ${grp.tone}`}>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-xs font-black uppercase tracking-wider text-white">
                        {grp.title}
                      </span>
                      {grp.title.startsWith('Marvel') ? (
                        <div className="flex items-center gap-0.5 rounded-full bg-black/50 p-0.5 text-[9px] font-black uppercase">
                          {['bat', 'bowl'].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setMarvelPreviewSide(s)}
                              className={`rounded-full px-2.5 py-0.5 transition ${
                                marvelPreviewSide === s ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              As {s === 'bat' ? 'Batter' : 'Bowler'}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${grp.badge}`}>
                          Live 3D
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {grp.items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleTriggerPreview(item)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/45 px-3 py-2 text-left transition hover:border-amber-300/60 hover:bg-black/65 active:scale-[0.98]"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-extrabold text-white">{item.label}</div>
                            <div className="truncate text-[10px] text-slate-300">{item.sub}</div>
                          </div>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15 text-amber-300">
                            <Play className="h-3.5 w-3.5 fill-current" />
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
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
