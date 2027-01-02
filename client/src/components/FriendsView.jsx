import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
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

export function FriendsView({ profile, onChallengeFriend, onJoinRoomCode, onToast }) {
  const myId = getProfileId();
  const [subTab, setSubTab] = useState('friends'); // friends | tournaments
  const [myCode, setMyCode] = useState('');
  const [friends, setFriends] = useState([]);
  const [invites, setInvites] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  // Add friend state
  const [friendCodeInput, setFriendCodeInput] = useState('');

  // Tournament host/join state
  const [cupName, setCupName] = useState('');
  const [cupOvers, setCupOvers] = useState(3);
  const [cupSize, setCupSize] = useState(4);
  const [cupCodeInput, setCupCodeInput] = useState('');

  const applyOverview = (res) => {
    if (!res) return;
    if (res.myFriendCode) setMyCode(res.myFriendCode);
    if (Array.isArray(res.friends)) setFriends(res.friends);
    if (Array.isArray(res.invites)) setInvites(res.invites);
    if (Array.isArray(res.tournaments)) setTournaments(res.tournaments);
  };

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
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 20_000);
    return () => clearInterval(timer);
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

  const handleAcceptInvite = async (inv) => {
    try {
      await api.dismissFriendInvite(inv.id);
    } catch {}
    onJoinRoomCode?.(inv.roomCode);
  };

  const handleDeclineInvite = async (inv) => {
    try {
      const res = await api.dismissFriendInvite(inv.id);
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
              Share your 6-digit code to add friends, challenge them live, or host knockout cups!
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
          <div className="flex gap-1.5 rounded-2xl bg-white/10 p-1">
            <button
              type="button"
              onClick={() => setSubTab('friends')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-black transition ${
                subTab === 'friends'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Friends ({friends.length})
              {invites.length > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 text-[9px] text-white">
                  {invites.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('tournaments')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-black transition ${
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

            {/* Incoming Live Match Invites */}
            {invites.length > 0 && (
              <div className="space-y-2 rounded-2xl border-2 border-emerald-400/60 bg-emerald-950/35 p-3.5">
                <div className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                  Incoming Match Invites ({invites.length})
                </div>
                {invites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/45 p-3"
                  >
                    <div>
                      <div className="font-display text-sm font-black text-white">
                        ⚔️ {inv.fromName} challenged you!
                      </div>
                      <div className="text-[11px] text-emerald-200">
                        {inv.maxOvers} Overs • Room <span className="font-mono font-black">{inv.roomCode}</span>
                        {inv.tournamentName ? ` • ${inv.tournamentName}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAcceptInvite(inv)}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-400 px-3.5 py-1.5 text-xs font-black text-slate-950 shadow hover:bg-emerald-300"
                      >
                        <Play className="h-3.5 w-3.5 fill-slate-950" />
                        Accept &amp; Join
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeclineInvite(inv)}
                        className="rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-rose-500/30 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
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
                        {f.presence?.status === 'playing' ? (
                          <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-300">
                            ● Playing
                          </span>
                        ) : f.presence?.status === 'online' ? (
                          <span className="rounded-full bg-sky-500/25 px-2 py-0.5 text-[9px] font-black uppercase text-sky-300">
                            ● Online
                          </span>
                        ) : (
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold text-slate-400">
                            Offline
                          </span>
                        )}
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
                        onClick={() => onChallengeFriend?.(f, { maxOvers: 3 })}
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

        {/* ==================== FRIEND TOURNAMENTS TAB ==================== */}
        {subTab === 'tournaments' && (
          <div className="space-y-4">
            {/* Host + Join Row */}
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

            {/* Tournaments List & Live Knockout Brackets */}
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

                      {/* Participants strip while open */}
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

                      {/* Knockout Bracket Rounds */}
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
    </div>
  );
}
