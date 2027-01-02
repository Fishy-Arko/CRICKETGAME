import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Ban,
  CheckCircle2,
  Crown,
  Eye,
  Flame,
  Lock,
  Medal,
  RefreshCw,
  Shield,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { api } from '../services/api.js';

const BADGE_ICONS = {
  trophy: Trophy,
  flame: Flame,
  crown: Crown,
  award: Award,
  zap: Zap,
  eye: Eye,
  shield: Shield,
};

const RANK_TIERS = [
  { name: 'Benchwarmer', min: 0, max: 300, color: '#94a3b8', ring: 'border-slate-400/50', bg: 'from-slate-800/80 to-slate-950/90' },
  { name: 'Chalk Rookie', min: 300, max: 700, color: '#fbbf24', ring: 'border-amber-500/55', bg: 'from-amber-950/75 to-slate-950/90' },
  { name: 'Backbench Striker', min: 700, max: 1300, color: '#38bdf8', ring: 'border-sky-400/60', bg: 'from-sky-950/80 to-slate-950/90' },
  { name: 'Monitor Elite', min: 1300, max: 2200, color: '#34d399', ring: 'border-emerald-400/65', bg: 'from-emerald-950/80 to-slate-950/90' },
  { name: 'Prefect Master', min: 2200, max: 3500, color: '#c084fc', ring: 'border-purple-400/75', bg: 'from-purple-950/85 to-slate-950/90' },
  { name: 'Principal Legend', min: 3500, max: null, color: '#fde047', ring: 'border-yellow-300', bg: 'godarko-foil' },
];

function computeRankPoints(p) {
  if (!p) return 0;
  const wins = Number(p.wins || 0);
  const losses = Number(p.losses || 0);
  const runs = Number(p.totalRuns || 0);
  const wkts = Number(p.totalWickets || 0);
  const sixes = Number(p.sixesHit || 0);
  const cups = Number(p.tournament?.completedCups || p.completedCups || 0);
  return Math.max(0, wins * 120 + runs + wkts * 18 + sixes * 5 + cups * 250 - losses * 20);
}

function getTierInfo(rp) {
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (rp >= RANK_TIERS[i].min) {
      const cur = RANK_TIERS[i];
      const next = RANK_TIERS[i + 1] || null;
      const pct = next ? Math.min(100, Math.max(0, Math.round(((rp - cur.min) / (next.min - cur.min)) * 100))) : 100;
      return { ...cur, next, pct, needed: next ? Math.max(0, next.min - rp) : 0 };
    }
  }
  return { ...RANK_TIERS[0], next: RANK_TIERS[1], pct: 0, needed: 300 };
}

const SORT_MODES = [
  { id: 'rankPoints', label: 'Rank RP' },
  { id: 'wins', label: 'Wins' },
  { id: 'totalRuns', label: 'Runs' },
  { id: 'totalWickets', label: 'Wickets' },
  { id: 'sixesHit', label: '6s' },
];

export function LeaderboardView({ profile, achievementsCatalog = [], onBack }) {
  const [tab, setTab] = useState('ranks'); // ranks | active | badges | history
  const [sortBy, setSortBy] = useState('rankPoints');
  const [leaders, setLeaders] = useState([]);
  const [activePlayers, setActivePlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBoard = (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    return api
      .getLeaderboard()
      .then((res) => {
        setLeaders(res.leaders || []);
        setActivePlayers(Array.isArray(res.activePlayers) ? res.activePlayers : []);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    fetchBoard(false);
    const interval = setInterval(() => fetchBoard(false), 12_000);
    const onLive = () => fetchBoard(false);
    window.addEventListener('arko-social-sync', onLive);
    return () => {
      clearInterval(interval);
      window.removeEventListener('arko-social-sync', onLive);
    };
  }, []);

  const unlockedSet = new Set(profile?.achievements || []);
  const completedCups = Number(profile?.tournament?.completedCups || 0);
  const myRP = useMemo(() => computeRankPoints(profile), [profile]);
  const myTier = useMemo(() => getTierInfo(myRP), [myRP]);
  const myMatches = Number(profile?.matchesPlayed || 0);
  const myWinRate = myMatches > 0 ? Math.round((Number(profile?.wins || 0) / myMatches) * 100) : 0;

  const sortedLeaders = useMemo(() => {
    const list = [...leaders].map((l) => ({
      ...l,
      rankPoints: Number.isFinite(l.rankPoints) ? l.rankPoints : computeRankPoints(l),
      winRate: Number.isFinite(l.winRate) ? l.winRate : (l.matchesPlayed > 0 ? Math.round((l.wins / l.matchesPlayed) * 100) : 0),
    }));
    list.sort((a, b) => (Number(b[sortBy] || 0) - Number(a[sortBy] || 0)) || (b.rankPoints - a.rankPoints));
    return list;
  }, [leaders, sortBy]);

  const myPosition = sortedLeaders.findIndex((p) => p.id === profile?.id);
  const top3 = sortedLeaders.slice(0, 3);

  return (
    <div
      data-no-swipe="true"
      className="fixed inset-0 z-20 overflow-y-auto bg-slate-950/88 px-3 pb-24 pt-16 backdrop-blur-md sm:px-5 sm:pb-16 sm:pt-20"
    >
      <div className="mx-auto max-w-5xl space-y-4">
        {/* Header with explicit Back button (swipe nav is paused inside Ranks!) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
                title="Back to Play"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                {tab === 'ranks'
                  ? 'Classroom Rankings'
                  : tab === 'active'
                    ? 'Active Players Live'
                    : tab === 'badges'
                      ? 'Trophies & Badges'
                      : 'Match History'}
              </h2>
              <p className="text-[11px] text-slate-300">
                {tab === 'ranks'
                  ? 'Swipe nav paused here so you can freely explore every stat.'
                  : tab === 'active'
                    ? `${activePlayers.length} player${activePlayers.length === 1 ? '' : 's'} online right now — updates automatically!`
                    : `${unlockedSet.size}/${achievementsCatalog.length} Unlocked • ${completedCups} Cup${completedCups === 1 ? '' : 's'} Won`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1 rounded-full bg-white/10 p-1">
            {[
              { id: 'ranks', label: 'Rankings' },
              { id: 'active', label: `Active (${activePlayers.length})` },
              { id: 'badges', label: `Badges (${unlockedSet.size})` },
              { id: 'history', label: 'History' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                  tab === t.id
                    ? t.id === 'active'
                      ? 'bg-emerald-400 text-slate-950 shadow'
                      : 'bg-amber-400 text-slate-950 shadow'
                    : t.id === 'active' && activePlayers.length > 0
                      ? 'text-emerald-300 hover:bg-white/10 hover:text-emerald-200'
                      : 'text-slate-200 hover:text-white'
                }`}
              >
                {t.id === 'active' && (
                  <span className={`h-2 w-2 rounded-full ${activePlayers.length > 0 ? 'animate-pulse bg-emerald-400' : 'bg-slate-500'} ${tab === 'active' ? '!bg-slate-950' : ''}`} />
                )}
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* ==================== MY RANK HERO CARD ==================== */}
        {profile && (
          <div className={`rounded-3xl border-2 bg-gradient-to-br p-4 shadow-2xl ${myTier.ring} ${myTier.bg}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black/45 shadow-inner">
                  {myTier.name === 'Principal Legend' ? (
                    <Crown className="h-8 w-8 text-yellow-300" />
                  ) : (
                    <Medal className="h-8 w-8" style={{ color: myTier.color }} />
                  )}
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">
                    Your Competitive Tier
                  </div>
                  <div className="font-display text-2xl font-black leading-tight text-white">
                    {myTier.name}
                  </div>
                  <div className="text-xs font-bold text-slate-200">
                    {myRP.toLocaleString()} RP
                    {myPosition >= 0 && (
                      <span className="ml-2 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                        Rank #{myPosition + 1}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'W-L', value: `${profile.wins || 0}-${profile.losses || 0}`, cls: 'text-emerald-300' },
                  { label: 'Win %', value: `${myWinRate}%`, cls: 'text-sky-300' },
                  { label: 'Runs', value: profile.totalRuns || 0, cls: 'text-amber-300' },
                  { label: 'Best', value: profile.highestScore || 0, cls: 'text-fuchsia-300' },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl bg-black/40 px-2.5 py-1.5">
                    <div className={`font-display text-sm font-black sm:text-base ${s.cls}`}>{s.value}</div>
                    <div className="text-[9px] font-bold uppercase text-slate-300">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Progress bar to next rank tier */}
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-[10px] font-black uppercase">
                <span style={{ color: myTier.color }}>{myTier.name}</span>
                <span className="text-slate-200">
                  {myTier.next ? `${myTier.needed} RP to ${myTier.next.name}` : 'MAX RANK ACHIEVED!'}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${myTier.pct}%`, background: `linear-gradient(90deg, ${myTier.color}, #facc15)` }}
                />
              </div>
            </div>

            {/* Compact Tier Ladder */}
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
              {RANK_TIERS.map((t) => {
                const active = myTier.name === t.name;
                return (
                  <div
                    key={t.name}
                    className={`shrink-0 rounded-lg border px-2 py-1 text-[9px] font-black ${
                      active
                        ? 'border-yellow-300 bg-black/60 text-yellow-200'
                        : 'border-white/10 bg-black/25 text-slate-400'
                    }`}
                  >
                    <span style={{ color: t.color }}>●</span> {t.name} ({t.min}+)
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'active' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
                <Users className="h-4 w-4" />
                {activePlayers.length} Online Right Now
              </div>
              <button
                type="button"
                onClick={() => fetchBoard(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="glass-dark rounded-3xl border border-white/10 p-8 text-center text-sm text-slate-400">
                Checking who&apos;s online...
              </div>
            ) : activePlayers.length === 0 ? (
              <div className="glass-dark rounded-3xl border border-white/10 p-8 text-center text-sm text-slate-300">
                No players active right now. Start a match or invite a friend!
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {activePlayers.map((p) => {
                  const pt = getTierInfo(p.rankPoints);
                  const isPlaying = p.presence?.status === 'playing';
                  const isMe = profile?.id && p.id === profile.id;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                        p.banned
                          ? 'border-rose-500/60 bg-rose-950/35'
                          : isPlaying
                            ? 'border-emerald-400/60 bg-gradient-to-br from-emerald-950/60 to-slate-950/90'
                            : 'border-sky-400/45 bg-gradient-to-br from-sky-950/50 to-slate-950/90'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`truncate font-display text-sm font-black ${p.banned ? 'text-rose-300 line-through' : 'text-white'}`}>
                            {p.displayName}
                          </span>
                          {isMe && (
                            <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[8px] font-black text-slate-950">
                              YOU
                            </span>
                          )}
                          {p.banned && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-rose-600 px-1.5 py-0.5 text-[8px] font-black uppercase text-white">
                              <Ban className="h-2.5 w-2.5" />
                              BANNED
                            </span>
                          )}
                          {p.godarkoUnlocked && !p.banned && <Crown className="h-3.5 w-3.5 text-yellow-300" />}
                        </div>
                        <div className="mt-0.5 text-[10px] font-bold" style={{ color: pt.color }}>
                          {pt.name} • {p.rankPoints} RP • {p.wins}W-{p.losses}L
                        </div>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-black uppercase ${
                          isPlaying
                            ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/60'
                            : 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${isPlaying ? 'animate-pulse bg-emerald-300' : 'bg-sky-300'}`} />
                        {isPlaying
                          ? (p.presence?.matchSummary || 'Playing')
                          : `Online • ${p.presence?.screen || 'home'}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : tab === 'history' ? (
          <div className="space-y-3">
            {profile?.difficultyStats && Object.keys(profile.difficultyStats).length > 0 && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {['Easy', 'Medium', 'Hard', 'Legendary', 'Boss'].map((dk) => {
                  const s = profile.difficultyStats[dk];
                  if (!s) return null;
                  return (
                    <div key={dk} className="glass-dark rounded-2xl border border-white/10 p-2.5 text-center">
                      <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">{dk === 'Boss' ? 'DOOM Boss' : dk}</div>
                      <div className="mt-1 font-display text-base font-black text-white">
                        <span className="text-emerald-300">{s.wins}W</span> – <span className="text-rose-300">{s.losses}L</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {(!profile?.matchHistory || profile.matchHistory.length === 0) ? (
              <div className="glass-dark rounded-3xl border border-white/10 p-8 text-center text-sm text-slate-300">
                Complete a match to record your classroom match history here!
              </div>
            ) : (
              profile.matchHistory.map((h) => (
                <div
                  key={h.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
                    h.won
                      ? 'border-emerald-400/40 bg-emerald-950/40'
                      : h.tied
                        ? 'border-amber-300/40 bg-amber-950/35'
                        : 'border-rose-400/35 bg-rose-950/35'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                          h.won ? 'bg-emerald-400 text-slate-950' : h.tied ? 'bg-amber-300 text-slate-950' : 'bg-rose-500 text-white'
                        }`}
                      >
                        {h.won ? 'WIN' : h.tied ? 'TIE' : 'LOSS'}
                      </span>
                      <span className="font-display text-sm font-extrabold text-white">vs {h.opponent}</span>
                      {h.cupStage && (
                        <span className="rounded bg-yellow-300/20 px-1.5 py-0.5 text-[9px] font-black text-yellow-200">
                          Cup {h.cupStage}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-slate-200">
                      {h.score1}{h.score2 ? ` • ${h.score2}` : ''}
                    </div>
                    <div className="text-[11px] text-amber-200">{h.summary}</div>
                  </div>
                  <div className="text-right text-[10px] font-bold text-slate-300">
                    {h.mvp && <div className="text-purple-200">MOTM: {h.mvp}</div>}
                    <div>{new Date(h.at).toLocaleDateString()}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'badges' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {achievementsCatalog.map((ach) => {
              const unlocked = unlockedSet.has(ach.id);
              const Icon = BADGE_ICONS[ach.icon] || Trophy;
              return (
                <div
                  key={ach.id}
                  className={`flex items-center gap-3 rounded-2xl border p-4 transition ${
                    unlocked
                      ? 'border-amber-300/60 bg-gradient-to-br from-amber-500/20 via-emerald-950/50 to-slate-950/80 shadow-[0_0_24px_rgba(250,204,21,0.18)]'
                      : 'border-white/10 bg-black/40 opacity-75'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                      unlocked ? 'bg-amber-400 text-slate-950 shadow-lg' : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className={`truncate font-display text-sm font-extrabold ${unlocked ? 'text-amber-200' : 'text-white'}`}>
                        {ach.title}
                      </h3>
                      {unlocked ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300">{ach.desc}</p>
                    <div className="mt-1 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                      {unlocked ? 'UNLOCKED ✓' : `Reward: +${ach.reward} Chalk Coins`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Top 3 Podium */}
            {top3.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {top3.map((p, idx) => {
                  const pt = getTierInfo(p.rankPoints);
                  const medalCls = p.banned
                    ? 'border-rose-500/70 bg-gradient-to-br from-rose-950/60 to-slate-950/90'
                    : idx === 0
                      ? 'border-yellow-300 bg-gradient-to-br from-amber-500/25 via-purple-950/60 to-slate-950/90'
                      : idx === 1
                        ? 'border-slate-300/70 bg-gradient-to-br from-slate-600/25 to-slate-950/90'
                        : 'border-orange-400/60 bg-gradient-to-br from-orange-900/30 to-slate-950/90';
                  return (
                    <div key={p.id} className={`flex items-center gap-3 rounded-2xl border p-3.5 ${medalCls}`}>
                      <div className="text-2xl font-black">{idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}</div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`truncate font-display text-sm font-black ${p.banned ? 'text-rose-300 line-through' : 'text-white'}`}>
                            {p.displayName}
                          </span>
                          {p.banned && (
                            <span
                              title={p.banExpiresAt ? `Expires ${new Date(p.banExpiresAt).toLocaleString()}` : 'Permanent Ban'}
                              className="inline-flex items-center gap-0.5 rounded bg-rose-600 px-1.5 py-0.5 text-[8px] font-black uppercase text-white"
                            >
                              <Ban className="h-2.5 w-2.5" />
                              BANNED{p.banDurationLabel && p.banDurationLabel !== 'PERMANENT' ? ` • ${p.banDurationLabel}` : ''}
                            </span>
                          )}
                          {p.godarkoUnlocked && !p.banned && <Crown className="h-3.5 w-3.5 shrink-0 text-yellow-300" />}
                        </div>
                        <div className="text-[10px] font-bold" style={{ color: pt.color }}>
                          {pt.name} • {p.rankPoints} RP
                        </div>
                        <div className="text-[10px] text-slate-300">
                          {p.wins}W-{p.losses}L ({p.winRate}%) • {p.totalRuns}R • {p.totalWickets}W
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Sort controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-300">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Sort Leaderboard By:
              </div>
              <div className="flex flex-wrap gap-1">
                {SORT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSortBy(m.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[10px] font-extrabold transition ${
                      sortBy === m.id
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Full scrollable stats table */}
            <div className="glass-dark overflow-x-auto rounded-3xl border border-white/10" data-no-swipe="true">
              {loading ? (
                <div className="p-8 text-center text-sm text-slate-400">Loading chalk records...</div>
              ) : sortedLeaders.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-300">
                  Play a match to carve your name onto the Classroom Hall of Fame!
                </div>
              ) : (
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead className="bg-white/5 text-[10px] uppercase tracking-wider text-slate-300">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-3 py-3">Player</th>
                      <th className="px-3 py-3">Tier</th>
                      <th className="px-3 py-3 text-right">RP</th>
                      <th className="px-3 py-3 text-right">W-L</th>
                      <th className="px-3 py-3 text-right">Win%</th>
                      <th className="px-3 py-3 text-right">Runs</th>
                      <th className="px-3 py-3 text-right">6s</th>
                      <th className="px-4 py-3 text-right">Wkts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {sortedLeaders.map((p, idx) => {
                      const pt = getTierInfo(p.rankPoints);
                      const isMe = profile?.id && p.id === profile.id;
                      return (
                        <tr key={p.id} className={p.banned ? 'bg-rose-950/35 hover:bg-rose-950/50' : isMe ? 'bg-amber-400/12' : 'hover:bg-white/5'}>
                          <td className="px-4 py-3 font-display text-base font-extrabold text-amber-300">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-1.5 font-bold text-white">
                              <span className={p.banned ? 'text-rose-300 line-through' : 'text-white'}>
                                {p.displayName}
                              </span>
                              {(p.presence?.status === 'online' || p.presence?.status === 'playing') && !p.banned && (
                                <span
                                  title={p.presence.status === 'playing' ? `Playing${p.presence.matchSummary ? ` • ${p.presence.matchSummary}` : ''}` : `Online • ${p.presence.screen || 'home'}`}
                                  className={`inline-block h-2 w-2 rounded-full ${p.presence.status === 'playing' ? 'animate-pulse bg-emerald-400' : 'bg-sky-400'}`}
                                />
                              )}
                              {p.banned && (
                                <span
                                  title={p.banExpiresAt ? `Expires ${new Date(p.banExpiresAt).toLocaleString()}` : 'Permanent Ban'}
                                  className="inline-flex items-center gap-0.5 rounded bg-rose-600 px-1.5 py-0.5 text-[8px] font-black uppercase text-white"
                                >
                                  <Ban className="h-2.5 w-2.5" />
                                  BANNED{p.banDurationLabel && p.banDurationLabel !== 'PERMANENT' ? ` • ${p.banDurationLabel}` : ''}
                                </span>
                              )}
                              {isMe && (
                                <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[8px] font-black text-slate-950">
                                  YOU
                                </span>
                              )}
                              {p.godarkoUnlocked && !p.banned && <Crown className="h-3.5 w-3.5 text-yellow-300" />}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-[10px] font-black" style={{ color: pt.color }}>
                            {pt.name}
                          </td>
                          <td className="px-3 py-3 text-right font-display font-black text-yellow-300 tabular-nums">
                            {p.rankPoints}
                          </td>
                          <td className="px-3 py-3 text-right font-bold tabular-nums">
                            <span className="text-emerald-300">{p.wins}</span>
                            <span className="text-slate-500">-</span>
                            <span className="text-rose-300">{p.losses}</span>
                          </td>
                          <td className="px-3 py-3 text-right font-bold text-sky-300 tabular-nums">{p.winRate}%</td>
                          <td className="px-3 py-3 text-right font-bold text-amber-200 tabular-nums">{p.totalRuns}</td>
                          <td className="px-3 py-3 text-right text-fuchsia-300 tabular-nums">{p.sixesHit}</td>
                          <td className="px-4 py-3 text-right text-cyan-300 tabular-nums">{p.totalWickets}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
