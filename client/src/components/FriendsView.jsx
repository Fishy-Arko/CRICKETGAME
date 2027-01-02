import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Mail,
  Play,
  RefreshCw,
  Swords,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api, getProfileId } from '../services/api.js';

const PITCH_OPTS = [
  { id: '', label: 'Random' },
  { id: 'sunny_window', label: 'Sunny Window' },
  { id: 'chalk_dusty', label: 'Chalk Dusty' },
  { id: 'wet_floor', label: 'Wet Floor' },
  { id: 'exam_tension', label: 'Exam Tension' },
];

const CHAOS_OPTS = [
  { id: 'double_events', label: '2x Chaos Events' },
  { id: 'sixes_only', label: 'Sixes Frenzy' },
];

function formatLastSeen(ms) {
  if (!ms) return '';
  const sec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  return `${Math.round(min / 60)}h ago`;
}

export function FriendsView({ profile, initialTab = 'friends', onChallengeFriend, onJoinRoomCode, onToast, onInvitesCount }) {
  const myId = getProfileId();
  const [subTab, setSubTab] = useState(initialTab); // friends | inbox | tournaments
  const [myCode, setMyCode] = useState('');
  const [friends, setFriends] = useState([]);
  const [invites, setInvites] = useState([]);
  const [sentInvites, setSentInvites] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  // Add friend state
  const [friendCodeInput, setFriendCodeInput] = useState('');

  // Quick Challenge Picker Modal state (so tapping Play lets you pick Overs/Pitch/Chaos instantly!)
  const [challengeTarget, setChallengeTarget] = useState(null);
  const [challengeOvers, setChallengeOvers] = useState(3);
  const [challengePitch, setChallengePitch] = useState('');
  const [challengeChaos, setChallengeChaos] = useState([]);

  // Tournament host/join state
  const [cupName, setCupName] = useState('');
  const [cupOvers, setCupOvers] = useState(3);
  const [cupSize, setCupSize] = useState(4);
  const [cupCodeInput, setCupCodeInput] = useState('');

  const applyOverview = useCallback((res) => {
    if (!res) return;
    if (res.myFriendCode) setMyCode(res.myFriendCode);
    if (Array.isArray(res.friends)) setFriends(res.friends);
    if (Array.isArray(res.invites)) {
      setInvites(res.invites);
      onInvitesCount?.(res.invites.length);
    }
    if (Array.isArray(res.sentInvites)) setSentInvites(res.sentInvites);
    if (Array.isArray(res.tournaments)) setTournaments(res.tournaments);
  }, [onInvitesCount]);

  const refresh = useCallback(async () => {
    setError('');
    try {
      const res = await api.getFriendsOverview();
      applyOverview(res);
    } catch (err) {
      setError(err.message || 'Could not load friends.');
    } finally {
      setLoading(false);
    }
  }, [applyOverview]);

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    refresh();
    const onLiveSync = () => refresh();
    window.addEventListener('arko-social-sync', onLiveSync);
    const timer = setInterval(refresh, 15_000);
    return () => {
      window.removeEventListener('arko-social-sync', onLiveSync);
      clearInterval(timer);
    };
  }, [refresh]);

  const showNotice = (msg) => {
    setNotice(msg);
    onToast?.(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const copyText = (text, key) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    showNotice(`Copied code: ${text}`);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleAddFriend = async (e) => {
    e.preventDefault();
    const code = friendCodeInput.trim().toUpperCase();
    if (code.length !== 6) return setError('Enter a 6-character Friend Code.');
    setBusy(true);
    setError('');
    try {
      const res = await api.addFriendByCode(code);
      applyOverview(res);
      setFriendCodeInput('');
      showNotice(res.message || 'Friend added!');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveFriend = async (friend) => {
    setBusy(true);
    setError('');
    try {
      const res = await api.removeFriend(friend.id);
      applyOverview(res);
      showNotice(`Removed ${friend.displayName}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSendChallenge = () => {
    if (!challengeTarget) return;
    const f = challengeTarget;
    const opts = {
      maxOvers: challengeOvers,
      pitchCondition: challengePitch || null,
      chaosRules: challengeChaos,
    };
    setChallengeTarget(null);
    onChallengeFriend?.(f, opts);
  };

  const handleAcceptInvite = async (inv) => {
    try {
      const res = await api.dismissFriendInvite(inv.id, true);
      applyOverview(res);
    } catch {}
    onJoinRoomCode?.(inv.roomCode);
  };

  const handleDeclineInvite = async (inv) => {
    try {
      const res = await api.dismissFriendInvite(inv.id, false);
      applyOverview(res);
    } catch {}
  };

  const handleCreateCup = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.createFriendTournament({
        name: cupName.trim() || `${profile?.displayName || 'Class'}'s Cup`,
        maxPlayers: cupSize,
        maxOvers: cupOvers,
      });
      applyOverview(res);
      setCupName('');
      showNotice(res.message || 'Tournament hosted!');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleJoinCup = async (codeOverride = null) => {
    const code = String(codeOverride ?? cupCodeInput).trim().toUpperCase();
    if (code.length !== 6) return setError('Enter a 6-character Tournament Code.');
    setBusy(true);
    setError('');
    try {
      const res = await api.joinFriendTournament(code);
      applyOverview(res);
      setCupCodeInput('');
      showNotice(res.message || 'Joined tournament!');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStartCup = async (tournamentId) => {
    setBusy(true);
    setError('');
    try {
      const res = await api.startFriendTournament(tournamentId);
      applyOverview(res);
      showNotice(res.message || 'Tournament bracket started!');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRecordWinner = async (tournamentId, matchId, winnerProfileId) => {
    setBusy(true);
    setError('');
    try {
      const res = await api.recordTournamentWinner(tournamentId, matchId, winnerProfileId);
      applyOverview(res);
      showNotice(res.message || 'Winner recorded!');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePlayBracketMatch = (tournament, m) => {
    if (m.roomCode) {
      onJoinRoomCode?.(m.roomCode);
      return;
    }
    const opponent = m.p1?.profileId === myId ? m.p2 : m.p1;
    onChallengeFriend?.(opponent || null, {
      maxOvers: tournament.maxOvers || 3,
      tournamentId: tournament.id,
      matchId: m.id,
      tournamentName: tournament.name,
    });
  };

  const renderPresenceBadge = (p) => {
    if (p?.status === 'playing') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-300 ring-1 ring-emerald-400/50">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
          Playing{p.matchSummary ? ` • ${p.matchSummary}` : ''}
        </span>
      );
    }
    if (p?.status === 'online') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-2 py-0.5 text-[9px] font-black uppercase text-sky-300">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
          Online{p.screen ? ` • ${p.screen}` : ''}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold text-slate-400">
        Offline{p?.lastSeenMs ? ` • ${formatLastSeen(p.lastSeenMs)}` : ''}
      </span>
    );
  };

  const roundLabel = (rIdx, totalRounds) => {
    if (rIdx === totalRounds - 1 && totalRounds >= 1) return 'Grand Final';
    if (rIdx === totalRounds - 2) return 'Semifinals';
    return `Round ${rIdx + 1}`;
  };

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-slate-950/88 px-3 pb-24 pt-16 backdrop-blur-md sm:px-5 sm:pb-16 sm:pt-20">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Top Hero: Title + YOUR 6-DIGIT FRIEND CODE */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-300/35 bg-gradient-to-br from-indigo-950/90 via-slate-950/90 to-purple-950/80 p-4 shadow-2xl sm:p-5">
          <div>
            <h2 className="flex items-center gap-2 font-display text-2xl font-black text-white sm:text-3xl">
              <UserPlus className="h-7 w-7 text-amber-300" />
              Friends &amp; Tournaments
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Share your 6-digit code to add friends, send match requests, or host knockout cups!
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border-2 border-yellow-300/70 bg-black/50 px-3.5 py-2">
            <div>
              <div className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-300">
                Your Friend Code
              </div>
              <div className="font-mono text-2xl font-black tracking-[0.22em] text-white">
                {myCode || '------'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyText(myCode, 'my_code')}
              className="ml-1 flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-300 text-slate-950 shadow transition hover:bg-yellow-200"
              aria-label="Copy friend code"
            >
              {copiedKey === 'my_code' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 rounded-2xl bg-white/10 p-1">
            <button
              type="button"
              onClick={() => setSubTab('friends')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                subTab === 'friends'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Friends ({friends.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('inbox')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                subTab === 'inbox'
                  ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              Message Box
              {invites.length > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 text-[9px] text-white">
                  {invites.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('tournaments')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                subTab === 'tournaments'
                  ? 'bg-gradient-to-r from-purple-500 to-amber-400 text-slate-950 shadow'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              Tournaments ({tournaments.length})
            </button>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-white/20"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {notice && (
          <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-200">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-400/50 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-200">
            {error}
          </div>
        )}

        {/* ==================== FRIENDS TAB ==================== */}
        {subTab === 'friends' && (
          <div className="space-y-4">
            {/* Add Friend by 6-Digit Code */}
            <form
              onSubmit={handleAddFriend}
              className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-black/40 p-3.5 sm:flex-row sm:items-center"
            >
              <input
                type="text"
                maxLength={6}
                value={friendCodeInput}
                onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
                placeholder="Enter Friend's 6-Digit Code..."
                className="flex-1 rounded-xl border border-amber-300/40 bg-slate-950/90 px-4 py-2.5 font-mono text-sm font-bold tracking-[0.2em] text-amber-200 placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-400 outline-none focus:border-amber-300"
              />
              <button
                type="submit"
                disabled={busy || friendCodeInput.trim().length < 6}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-2.5 font-display text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                Add Friend
              </button>
            </form>

            {/* Quick peek banner if unread match requests arrived! */}
            {invites.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-emerald-400/60 bg-emerald-950/40 px-4 py-3">
                <div className="text-xs font-extrabold text-emerald-200">
                  📬 You have <strong className="text-white">{invites.length}</strong> incoming match request{invites.length > 1 ? 's' : ''}!
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab('inbox')}
                  className="rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-emerald-300"
                >
                  Open Message Box →
                </button>
              </div>
            )}

            {/* Friends List */}
            {friends.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-black/35 p-8 text-center">
                <Users className="mx-auto mb-2 h-9 w-9 text-slate-500" />
                <p className="text-sm font-bold text-slate-300">No friends added yet</p>
                <p className="mt-1 text-xs text-slate-400">
                  Share your code <strong className="font-mono text-amber-300">{myCode}</strong> or enter a friend's 6-digit code above!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {friends.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-black/45 p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate font-display text-base font-black text-white">
                          {f.displayName}
                        </span>
                        {f.godarkoUnlocked && <Crown className="h-3.5 w-3.5 text-yellow-300" />}
                        {renderPresenceBadge(f.presence)}
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-x-2.5 text-[10px] font-bold text-slate-400">
                        <span className="font-mono text-amber-300">{f.friendCode}</span>
                        <span>{f.wins}W / {f.losses}L</span>
                        <span className="text-sky-300">{f.rankPoints} RP • {f.tier}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setChallengeTarget(f);
                          setChallengeOvers(3);
                          setChallengePitch('');
                          setChallengeChaos([]);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-3 py-2 text-xs font-black text-white shadow transition hover:brightness-110"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        Play
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveFriend(f)}
                        aria-label={`Remove ${f.displayName}`}
                        className="rounded-xl bg-white/10 p-2 text-slate-400 transition hover:bg-rose-500/30 hover:text-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== MESSAGE BOX (MATCH REQUESTS INBOX & SENT) ==================== */}
        {subTab === 'inbox' && (
          <div className="space-y-4">
            {/* Incoming Requests */}
            <div className="space-y-2.5 rounded-3xl border border-emerald-400/40 bg-black/45 p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-lg font-black text-emerald-300">
                  <Mail className="h-5 w-5" />
                  Incoming Match Requests ({invites.length})
                </h3>
              </div>
              {invites.length === 0 ? (
                <p className="rounded-xl bg-white/5 p-5 text-center text-xs text-slate-400">
                  No incoming match requests right now. When a friend challenges you, it will appear here!
                </p>
              ) : (
                <div className="space-y-2">
                  {invites.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-emerald-400/35 bg-emerald-950/35 p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-sm font-black text-white">
                            ⚔️ {inv.fromName} challenged you!
                          </span>
                          {renderPresenceBadge(inv.fromPresence)}
                        </div>
                        <div className="mt-0.5 text-[11px] font-semibold text-emerald-200">
                          {inv.maxOvers} Overs • Room{' '}
                          <span className="font-mono font-black text-yellow-200">{inv.roomCode}</span>
                          {inv.tournamentName ? ` • ${inv.tournamentName}` : ''}
                          <span className="ml-2 text-slate-400">
                            {new Date(inv.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAcceptInvite(inv)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow hover:bg-emerald-300"
                        >
                          <Play className="h-3.5 w-3.5 fill-slate-950" />
                          Accept &amp; Play
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeclineInvite(inv)}
                          className="rounded-xl bg-white/10 p-2 text-slate-300 hover:bg-rose-500/30 hover:text-white"
                          aria-label="Decline invite"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sent Outgoing Requests */}
            <div className="space-y-2.5 rounded-3xl border border-indigo-400/35 bg-black/45 p-4">
              <h3 className="font-display text-base font-black text-indigo-200">
                Sent Requests ({sentInvites.length})
              </h3>
              {sentInvites.length === 0 ? (
                <p className="rounded-xl bg-white/5 p-4 text-center text-xs text-slate-400">
                  No outgoing challenges sent yet. Tap <strong>Play</strong> next to a friend to send one!
                </p>
              ) : (
                <div className="space-y-2">
                  {sentInvites.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-slate-950/70 p-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-sm font-black text-white">
                            To: {inv.toName}
                          </span>
                          {renderPresenceBadge(inv.toPresence)}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-300">
                          {inv.maxOvers} OV • Room <span className="font-mono font-bold text-amber-300">{inv.roomCode}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyText(inv.roomCode, inv.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold text-amber-200 hover:bg-white/20"
                        >
                          {copiedKey === inv.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeclineInvite(inv)}
                          className="rounded-lg bg-rose-500/20 px-2.5 py-1 text-[10px] font-bold text-rose-200 hover:bg-rose-500/35"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== FRIEND TOURNAMENTS TAB ==================== */}
        {subTab === 'tournaments' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.4fr_1fr]">
              <form
                onSubmit={handleCreateCup}
                className="space-y-2.5 rounded-2xl border border-purple-400/45 bg-gradient-to-br from-purple-950/60 to-slate-950/80 p-4"
              >
                <div className="flex items-center gap-1.5 font-display text-base font-black text-yellow-300">
                  <Trophy className="h-4 w-4" />
                  Host Friend Tournament
                </div>
                <input
                  type="text"
                  maxLength={24}
                  value={cupName}
                  onChange={(e) => setCupName(e.target.value)}
                  placeholder="Tournament Name (e.g. Arko Cup)"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2 text-xs font-bold text-white outline-none focus:border-yellow-300"
                />
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="text-slate-300">Overs:</span>
                  {[2, 3, 5].map((ov) => (
                    <button
                      key={ov}
                      type="button"
                      onClick={() => setCupOvers(ov)}
                      className={`rounded-lg px-2.5 py-1 ${cupOvers === ov ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-200'}`}
                    >
                      {ov} OV
                    </button>
                  ))}
                  <span className="ml-2 text-slate-300">Size:</span>
                  {[4, 8].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setCupSize(sz)}
                      className={`rounded-lg px-2.5 py-1 ${cupSize === sz ? 'bg-purple-400 text-slate-950' : 'bg-white/10 text-slate-200'}`}
                    >
                      {sz} Players
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 py-2.5 font-display text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
                >
                  Create Tournament
                </button>
              </form>

              <div className="flex flex-col justify-between gap-2.5 rounded-2xl border border-sky-400/35 bg-black/45 p-4">
                <div>
                  <div className="font-display text-base font-black text-sky-300">
                    Join by Code
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Enter your friend's 6-digit Tournament Code to enter the bracket.
                  </p>
                </div>
                <input
                  type="text"
                  maxLength={6}
                  value={cupCodeInput}
                  onChange={(e) => setCupCodeInput(e.target.value.toUpperCase())}
                  placeholder="CUP CODE"
                  className="w-full rounded-xl border border-sky-400/40 bg-slate-950 px-3.5 py-2.5 text-center font-mono text-base font-black tracking-[0.25em] text-sky-200 outline-none focus:border-sky-300"
                />
                <button
                  type="button"
                  disabled={busy || cupCodeInput.trim().length < 6}
                  onClick={() => handleJoinCup()}
                  className="w-full rounded-xl bg-sky-400 py-2.5 font-display text-sm font-black text-slate-950 shadow transition hover:bg-sky-300 disabled:opacity-50"
                >
                  Join Tournament
                </button>
              </div>
            </div>

            {tournaments.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-black/35 p-8 text-center text-xs text-slate-400">
                No friend tournaments yet. Host one above and share the 6-digit code with your friends!
              </div>
            ) : (
              <div className="space-y-4">
                {tournaments.map((t) => {
                  const isHost = t.hostProfileId === myId;
                  const joined = t.participants.some((pt) => pt.profileId === myId);
                  return (
                    <div
                      key={t.id}
                      className="rounded-3xl border-2 border-yellow-300/45 bg-gradient-to-br from-slate-950/90 via-indigo-950/60 to-slate-950/90 p-4 shadow-xl"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-lg font-black text-white">
                              {t.name}
                            </span>
                            <span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
                              t.status === 'completed'
                                ? 'bg-yellow-300 text-slate-950'
                                : t.status === 'active'
                                  ? 'bg-emerald-500/30 text-emerald-200'
                                  : 'bg-sky-500/30 text-sky-200'
                            }`}>
                              {t.status}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-300">
                            Host: <strong>{t.hostName}</strong> • {t.maxOvers} OV • {t.participants.length}/{t.maxPlayers} Players
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => copyText(t.code, t.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-yellow-300/50 bg-black/50 px-3 py-1.5 font-mono text-xs font-black tracking-widest text-yellow-200"
                          >
                            {t.code}
                            {copiedKey === t.id ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                          {t.status === 'open' && !joined && (
                            <button
                              type="button"
                              onClick={() => handleJoinCup(t.code)}
                              className="rounded-xl bg-sky-400 px-3 py-1.5 text-xs font-black text-slate-950"
                            >
                              Join
                            </button>
                          )}
                          {t.status === 'open' && isHost && t.participants.length >= 2 && (
                            <button
                              type="button"
                              onClick={() => handleStartCup(t.id)}
                              className="rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-black text-slate-950"
                            >
                              Start Bracket
                            </button>
                          )}
                        </div>
                      </div>

                      {t.status === 'completed' && t.championName && (
                        <div className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-yellow-300 bg-yellow-400/20 py-2.5 font-display text-base font-black text-yellow-200">
                          <Trophy className="h-5 w-5 text-yellow-300" />
                          Champion: {t.championName}!
                        </div>
                      )}

                      {t.status === 'open' && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {t.participants.map((pt) => (
                            <span
                              key={pt.profileId}
                              className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              {pt.displayName}
                            </span>
                          ))}
                        </div>
                      )}

                      {t.rounds?.length > 0 && (
                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {t.rounds.map((round, rIdx) => (
                            <div key={rIdx} className="space-y-2 rounded-2xl border border-white/10 bg-black/35 p-3">
                              <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                                {roundLabel(rIdx, t.rounds.length)}
                              </div>
                              {round.map((m) => {
                                const canPlay = m.p1 && m.p2 && !m.winnerId && (isHost || m.p1.profileId === myId || m.p2.profileId === myId);
                                return (
                                  <div key={m.id} className="space-y-1.5 rounded-xl border border-white/10 bg-slate-950/80 p-2.5 text-xs">
                                    <div className={`flex items-center justify-between ${m.winnerId === m.p1?.profileId ? 'font-black text-emerald-300' : 'text-white'}`}>
                                      <span className="truncate">{m.p1?.displayName || 'TBD'}</span>
                                      {m.winnerId === m.p1?.profileId && <Crown className="h-3.5 w-3.5 text-yellow-300" />}
                                    </div>
                                    <div className="text-[9px] font-bold text-slate-500">vs</div>
                                    <div className={`flex items-center justify-between ${m.winnerId === m.p2?.profileId ? 'font-black text-emerald-300' : 'text-white'}`}>
                                      <span className="truncate">{m.p2?.displayName || 'BYE'}</span>
                                      {m.winnerId === m.p2?.profileId && <Crown className="h-3.5 w-3.5 text-yellow-300" />}
                                    </div>

                                    {canPlay && (
                                      <div className="mt-1.5 space-y-1 border-t border-white/10 pt-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handlePlayBracketMatch(t, m)}
                                          className="flex w-full items-center justify-center gap-1 rounded-lg bg-indigo-500 py-1 text-[10px] font-black text-white hover:bg-indigo-400"
                                        >
                                          <Swords className="h-3 w-3" />
                                          {m.roomCode ? `Join Room ${m.roomCode}` : 'Play Match'}
                                        </button>
                                        <div className="grid grid-cols-2 gap-1">
                                          <button
                                            type="button"
                                            onClick={() => handleRecordWinner(t.id, m.id, m.p1.profileId)}
                                            className="truncate rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200 hover:bg-emerald-500/40"
                                          >
                                            {m.p1.displayName.split(' ')[0]} Won
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleRecordWinner(t.id, m.id, m.p2.profileId)}
                                            className="truncate rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200 hover:bg-emerald-500/40"
                                          >
                                            {m.p2.displayName.split(' ')[0]} Won
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================== CHALLENGE SETUP POPUP (PICK OVERS / PITCH / CHAOS!) ==================== */}
      {challengeTarget && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md space-y-4 rounded-3xl border-2 border-indigo-400/70 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 p-5 shadow-2xl">
            <button
              type="button"
              onClick={() => setChallengeTarget(null)}
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-indigo-300">
                1v1 Live Challenge
              </div>
              <h3 className="font-display text-2xl font-black text-white">
                Play vs {challengeTarget.displayName}
              </h3>
              <div className="mt-1">{renderPresenceBadge(challengeTarget.presence)}</div>
            </div>

            <div>
              <div className="mb-1 text-[10px] font-black uppercase text-amber-300">Overs</div>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 5, 10].map((ov) => (
                  <button
                    key={ov}
                    type="button"
                    onClick={() => setChallengeOvers(ov)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                      challengeOvers === ov ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {ov} OV
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[10px] font-black uppercase text-sky-300">Pitch Condition</div>
              <div className="flex flex-wrap gap-1.5">
                {PITCH_OPTS.map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setChallengePitch(pt.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      challengePitch === pt.id ? 'bg-sky-400 text-slate-950' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[10px] font-black uppercase text-purple-300">Chaos Modifiers</div>
              <div className="flex flex-wrap gap-1.5">
                {CHAOS_OPTS.map((ch) => {
                  const active = challengeChaos.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() =>
                        setChallengeChaos((prev) =>
                          active ? prev.filter((x) => x !== ch.id) : [...prev, ch.id]
                        )
                      }
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        active ? 'bg-purple-400 text-slate-950' : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSendChallenge}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 py-3 font-display text-sm font-black text-white shadow-xl transition hover:brightness-110"
            >
              <Swords className="h-4 w-4" />
              Send Challenge &amp; Open Room
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
