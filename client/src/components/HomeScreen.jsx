import React from 'react';
import { Bell, CalendarCheck, Gavel, Globe, Play, Settings, Swords, Target, Trophy, ArrowRight } from 'lucide-react';

const TEAM_EMBLEMS = ['🦁', '⚡', '🔥', '👑', '🦅', '🎯', '🛡️', '🏆'];

export function HomeScreen({
  profile,
  kitPresets = [],
  tournamentRounds = [],
  teamName,
  teamEmblem = '🦁',
  onTeamEmblemChange,
  onTeamNameChange,
  onSaveTeamName,
  onOpenRegister,
  onOpenCupBracket,
  onOpenAuctionDraft,
  onOpenPracticeNets,
  onOpenSettings,
  onOpenAuth,
  authAccount = null,
  onSetTeamKit,
  onOpenQuests,
  pendingInvitesCount = 0,
  onOpenFriendInbox,
  onNavigate,
}) {
  const ready = teamName.trim().length > 0;
  const activeCup = profile?.tournament?.active ? profile.tournament : null;
  const nextRoundNum = activeCup ? Math.max(1, Math.min(3, Number(activeCup.round) || 1)) : 1;
  const nextRoundCfg = tournamentRounds[nextRoundNum - 1] || { stage: 'Quarterfinal', opponentName: 'Backbench XI' };
  const today = new Date().toISOString().slice(0, 10);
  const hasQuestAlert =
    profile?.loginStreak?.lastClaimDate !== today ||
    (profile?.dailyQuests?.quests || []).some((q) => q.progress >= q.goal && !q.claimed);

  return (
    <div className="ls-home-wrap pointer-events-auto fixed inset-0 z-20 flex flex-col justify-start overflow-y-auto overscroll-contain px-3 pb-24 pt-[4.75rem] sm:pointer-events-none sm:justify-between sm:p-8 sm:pt-24">
      {/* Top hero title floating over live 3D classroom (hidden on short landscape phones where Navbar already shows the brand!) */}
      <div className="ls-hide mx-auto mb-3 mt-1 max-w-2xl text-center sm:mb-0">
        <h1 className="ls-title font-display text-3xl font-black tracking-tight text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.85)] xs:text-4xl sm:text-6xl">
          CRICKET
          <span className="chalk-text ls-title ml-2 block bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-2xl font-bold text-transparent sm:inline sm:text-5xl">
            : Classroom Edition
          </span>
        </h1>
        <p className="ls-subtitle mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/55 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-100/95 backdrop-blur-sm sm:text-xs">
          21 Stars • Rare & Legendary Packs • Live 3D Arena
        </p>
      </div>

      {/* Fluid Team Name + Mode Selector */}
      <div className="pointer-events-auto mx-auto w-full max-w-3xl pb-4 sm:pb-0">
        {/* Gentle reminder banner for unsynced / guest players */}
        {!authAccount && onOpenAuth && (
          <button
            type="button"
            onClick={onOpenAuth}
            className="mb-2.5 flex w-full items-center justify-between gap-2 rounded-2xl border border-cyan-300/55 bg-gradient-to-r from-cyan-600/35 via-sky-700/35 to-indigo-800/45 px-3.5 py-2 text-left text-white shadow-lg transition hover:border-cyan-200 hover:brightness-110"
          >
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 shrink-0 text-cyan-300" />
              <div className="text-[11px] font-bold leading-tight">
                <span className="font-black text-cyan-200">Sync Your Profile!</span>{' '}
                <span className="text-slate-200">Register or Login so your cards &amp; coins follow you across devices.</span>
              </div>
            </div>
            <span className="shrink-0 rounded-lg bg-cyan-400 px-2 py-0.5 text-[10px] font-black uppercase text-slate-950">
              Sync
            </span>
          </button>
        )}

        {/* Live Match Request Notification Banner on Home Page */}
        {pendingInvitesCount > 0 && (
          <button
            type="button"
            onClick={() => (onOpenFriendInbox ? onOpenFriendInbox() : onNavigate('friends'))}
            className="mb-2.5 flex w-full animate-pulse items-center justify-between gap-2 rounded-2xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-600/95 via-teal-600/95 to-indigo-700/95 px-4 py-2.5 text-left text-white shadow-[0_0_28px_rgba(16,185,129,0.5)] transition hover:brightness-110"
          >
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-black/30">
                <Bell className="h-4 w-4 text-yellow-300" />
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
                  {pendingInvitesCount}
                </span>
              </span>
              <div>
                <div className="font-display text-sm font-black leading-tight">
                  {pendingInvitesCount} New Match Request{pendingInvitesCount > 1 ? 's' : ''}!
                </div>
                <div className="text-[10px] font-bold text-emerald-100">
                  A friend challenged you — tap to open Message Box!
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-yellow-200" />
          </button>
        )}

        {/* Step 1: Enter Team Name + Team Kit Colors */}
        <div className="ls-home-card glass-dark mb-2.5 rounded-2xl border border-amber-300/35 p-3 shadow-2xl sm:mb-3 sm:p-4">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
            <label
              htmlFor="home-team-name-input"
              className="shrink-0 text-[11px] font-black uppercase tracking-[0.18em] text-amber-300"
            >
              Your Team Name
            </label>
            <input
              id="home-team-name-input"
              type="text"
              maxLength={22}
              value={teamName}
              onChange={(e) => onTeamNameChange(e.target.value)}
              onBlur={onSaveTeamName}
              placeholder="e.g. Backbench Titans"
              className="w-full scroll-mt-24 rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 font-display text-base font-bold text-white outline-none transition focus:border-amber-400"
            />
          </div>

          {kitPresets.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300">Kit:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {kitPresets.map((kit) => {
                  const isActive = (profile?.teamJerseyColor || '#2563eb') === kit.primary;
                  return (
                    <button
                      key={kit.id}
                      type="button"
                      title={kit.label}
                      aria-label={kit.label}
                      onClick={() => onSetTeamKit?.(kit)}
                      className={`h-6 w-6 rounded-full border-2 transition ${
                        isActive
                          ? 'scale-110 border-white ring-2 ring-amber-300'
                          : 'border-white/30 hover:scale-105 hover:border-white/80'
                      }`}
                      style={{ background: `linear-gradient(135deg, ${kit.primary} 55%, ${kit.accent} 100%)` }}
                    />
                  );
                })}
              </div>

              {onTeamEmblemChange && (
                <div className="ml-auto flex flex-wrap items-center gap-1">
                  {TEAM_EMBLEMS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => onTeamEmblemChange(em)}
                      className={`h-6 w-6 rounded-lg text-sm transition ${
                        teamEmblem === em ? 'bg-amber-400/35 ring-2 ring-amber-300 scale-110' : 'bg-white/5 hover:bg-white/15'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 2: Single Player / Multiplayer / Local */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          <button
            disabled={!ready}
            onClick={() => {
              onSaveTeamName();
              onOpenRegister('ai');
            }}
            className="ls-home-btn group relative overflow-hidden rounded-2xl border-2 border-amber-300/80 bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 p-3 text-left text-slate-950 shadow-[0_12px_36px_rgba(245,158,11,0.45)] transition duration-200 hover:-translate-y-1 active:scale-[0.98] disabled:opacity-50 sm:p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-950/15 sm:h-10 sm:w-10">
                <Play className="h-4 w-4 fill-slate-950 sm:h-5 sm:w-5" />
              </div>
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
            <div className="ls-home-btn-title mt-2.5 font-display text-xl font-extrabold">Single Player</div>
            <div className="ls-hide text-xs font-semibold text-slate-900/80">Challenge the smart AI</div>
          </button>

          <button
            disabled={!ready}
            onClick={() => {
              onSaveTeamName();
              onOpenRegister('multiplayer');
            }}
            className="ls-home-btn group relative overflow-hidden rounded-2xl border-2 border-sky-300/60 bg-gradient-to-br from-blue-600/90 to-indigo-800/90 p-3 text-left text-white shadow-[0_12px_36px_rgba(37,99,235,0.4)] transition duration-200 hover:-translate-y-1 active:scale-[0.98] disabled:opacity-50 sm:p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 sm:h-10 sm:w-10">
                <Globe className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <span className="rounded-full bg-sky-300/25 px-2 py-0.5 text-[10px] font-extrabold uppercase text-sky-200">
                5 OV LIVE
              </span>
            </div>
            <div className="ls-home-btn-title mt-2.5 font-display text-xl font-extrabold">Multiplayer</div>
            <div className="ls-hide text-xs font-medium text-sky-100/85">Instant matchmaking • 5 Overs</div>
          </button>

          <button
            disabled={!ready}
            onClick={() => {
              onSaveTeamName();
              onOpenRegister('local');
            }}
            className="ls-home-btn group relative overflow-hidden rounded-2xl border-2 border-emerald-300/50 bg-gradient-to-br from-emerald-600/90 to-teal-800/90 p-3 text-left text-white shadow-[0_12px_36px_rgba(16,185,129,0.35)] transition duration-200 hover:-translate-y-1 active:scale-[0.98] disabled:opacity-50 sm:p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 sm:h-10 sm:w-10">
                <Swords className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <span className="rounded-full bg-emerald-300/25 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-100">
                2P Local
              </span>
            </div>
            <div className="ls-home-btn-title mt-2.5 font-display text-xl font-extrabold">Pass & Play</div>
            <div className="ls-hide text-xs font-medium text-emerald-100/85">Same device showdown</div>
          </button>
        </div>

        {/* Classroom Cup Bracket + Auction Draft Row */}
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-[1.5fr_1fr]">
          <button
            disabled={!ready}
            onClick={() => {
              onSaveTeamName();
              onOpenCupBracket?.();
            }}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-yellow-300/75 bg-gradient-to-r from-purple-900/90 via-amber-700/85 to-yellow-600/90 px-4 py-2.5 text-left text-white shadow-[0_10px_28px_rgba(234,179,8,0.3)] backdrop-blur-md transition hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-yellow-300 text-slate-950 shadow">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-sm font-black tracking-wide sm:text-base">
                  {activeCup ? `Cup Bracket: ${nextRoundCfg.stage}` : 'Classroom Cup'}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-yellow-100/90">
                  {activeCup
                    ? `vs ${nextRoundCfg.opponentName} • Round ${nextRoundNum}/3`
                    : `3-Round Knockout${profile?.tournament?.completedCups ? ` (${profile.tournament.completedCups} Won)` : ''}`}
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-yellow-200" />
          </button>

          <button
            disabled={!ready}
            onClick={() => {
              onSaveTeamName();
              onOpenAuctionDraft?.();
            }}
            className="flex w-full items-center justify-between gap-2 rounded-2xl border-2 border-cyan-300/60 bg-gradient-to-r from-cyan-900/90 to-indigo-900/90 px-4 py-2.5 text-left text-white shadow-lg backdrop-blur-md transition hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-300 text-slate-950 shadow">
                <Gavel className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-sm font-black">Auction Draft</div>
                <div className="text-[10px] font-bold uppercase text-cyan-200">1000-Pt Bid vs AI</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-cyan-200" />
          </button>
        </div>

        {/* Clean quick action row (Sound, Commentary, Music, Guide, Review, Sync & Display live inside Settings!) */}
        <div className="mt-2.5 flex items-center justify-center gap-2 sm:mt-3">
          <button
            onClick={onOpenQuests}
            className="glass-dark relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-white/15 sm:px-4"
          >
            <CalendarCheck className="h-3.5 w-3.5 text-amber-300" />
            Quests
            {hasQuestAlert && <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />}
          </button>
          <button
            onClick={onOpenPracticeNets}
            className="glass-dark inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-emerald-200 transition hover:bg-white/15 sm:px-4"
          >
            <Target className="h-3.5 w-3.5 text-emerald-300" />
            Practice Nets
          </button>
          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              className="glass-dark inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-bold text-slate-100 transition hover:border-amber-300/50 hover:bg-white/15 sm:px-4"
            >
              <Settings className="h-3.5 w-3.5 text-amber-300" />
              Settings
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
