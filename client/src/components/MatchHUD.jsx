import React, { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Crown,
  EyeOff,
  FileText,
  HelpCircle,
  Lock,
  LogOut,
  Mic,
  MicOff,
  Music,
  RotateCcw,
  Smile,
  CheckCircle2,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { getDeliveriesForStyle, REACTION_EMOJIS, SHOT_DIRECTIONS, SHOTS } from '../data/constants.js';
import { PowerUpDock } from './PowerUpDock.jsx';

const MOMENTUM_LABELS = ['Fresh', 'Warming', 'Settled', 'On Song', 'Red Hot'];
const MOMENTUM_COLORS = ['bg-slate-400', 'bg-sky-400', 'bg-emerald-400', 'bg-amber-400', 'bg-rose-500'];

export function MatchHUD({
  match,
  mySlot = 0,
  isMultiplayer = false,
  isSpectator = false,
  spectatorCount = 0,
  quickChatTaunts = [],
  pendingLocks = [false, false],
  cameraMode,
  onCycleCamera,
  onReplayLastBall,
  canReplay = false,
  onActivatePowerOver,
  onSubmitMove,
  onSetFieldPreset,
  onOpenScorecard,
  onOpenGuide,
  onExitMatch,
  onSendReaction,
  onSendTaunt,
  reactions = [],
  busy = false,
  animationHold = false,
  muted = false,
  onToggleMute,
  musicOn = false,
  onToggleMusic,
  commentaryOn = true,
  onToggleCommentary,
  opponentConnected = true,
  roomCode = null,
  teamEmblem = '🦁',
  powerUpsCatalog = [],
  powerUpInventory = {},
  onActivatePowerUp,
}) {
  const sb = match?.scoreboard;
  const isLocal = match?.mode === 'local';

  const [localPhase, setLocalPhase] = useState('bowl');
  const [localBowlMove, setLocalBowlMove] = useState(null);
  const [panelHidden, setPanelHidden] = useState(false);

  const allowedDeliveries = sb?.availableDeliveries?.length
    ? sb.availableDeliveries
    : getDeliveriesForStyle(sb?.bowler?.bowlingStyle);

  const [selectedDelivery, setSelectedDelivery] = useState(allowedDeliveries[0]?.id || 'Inswing');
  const [selectedShot, setSelectedShot] = useState('Four');
  const [shotDirection, setShotDirection] = useState('straight');
  const [toughBall, setToughBall] = useState(false);
  const [showEmojiBar, setShowEmojiBar] = useState(false);

  useEffect(() => {
    const ids = new Set(allowedDeliveries.map((d) => d.id));
    if (!ids.has(selectedDelivery)) setSelectedDelivery(allowedDeliveries[0]?.id || 'Inswing');
  }, [sb?.bowlerSlot, sb?.bowler?.bowlingStyle, allowedDeliveries, selectedDelivery]);

  // Desktop Pro Keyboard Controls: 1-5 picks shot/delivery, Q/W/E or Arrows pick shot side!
  useEffect(() => {
    if (isSpectator || animationHold) return;
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const roleNow = match?.mode === 'local' ? 'bat' : (sb?.battingTeamSlot === mySlot ? 'bat' : 'bowl');
      const k = e.key.toLowerCase();
      if (roleNow === 'bat') {
        if (k === 'q' || e.key === 'ArrowLeft') { setShotDirection('off'); return; }
        if (k === 'w' || e.key === 'ArrowUp') { setShotDirection('straight'); return; }
        if (k === 'e' || e.key === 'ArrowRight') { setShotDirection('leg'); return; }
      }
      const num = parseInt(e.key, 10);
      if (!(num >= 1 && num <= 5)) return;
      if (roleNow === 'bat' && SHOTS[num - 1]) {
        setSelectedShot(SHOTS[num - 1].id);
      } else if (roleNow === 'bowl' && allowedDeliveries[num - 1]) {
        setSelectedDelivery(allowedDeliveries[num - 1].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSpectator, animationHold, match?.mode, sb?.battingTeamSlot, mySlot, allowedDeliveries]);

  if (!sb) return null;

  let activeRole = 'bat';
  let actorSlot = mySlot;

  if (isLocal) {
    if (localPhase === 'bowl') {
      activeRole = 'bowl';
      actorSlot = sb.bowlingTeamSlot;
    } else if (localPhase === 'bat') {
      activeRole = 'bat';
      actorSlot = sb.battingTeamSlot;
    } else {
      activeRole = 'handoff';
      actorSlot = sb.battingTeamSlot;
    }
  } else if (isMultiplayer) {
    activeRole = sb.battingTeamSlot === mySlot ? 'bat' : 'bowl';
    actorSlot = mySlot;
  } else {
    activeRole = sb.battingTeamSlot === 0 ? 'bat' : 'bowl';
    actorSlot = 0;
  }

  const actor = match.players[actorSlot];
  const iAmLocked = isMultiplayer && pendingLocks[mySlot];
  const opponentLocked = isMultiplayer && pendingLocks[1 - mySlot];
  const isGod = Boolean(sb.striker?.isGodarko);
  const bowlerIsGod = Boolean(sb.bowler?.isGodarko);
  const bowlerIsShreyan = Boolean(sb.bowler?.isShreyanLegend);
  const slayerDuel = isGod && bowlerIsShreyan;
  const strikerIsGod = isGod && !bowlerIsShreyan;
  const styleLabel = sb.bowler?.bowlingStyle === 'all' ? 'LEGEND' : sb.bowler?.bowlingStyle === 'spin' ? 'SPIN' : 'PACE';

  const toughBallsLeft = sb.toughBallsLeftInOver ?? 2;
  const maxToughBalls = sb.maxToughBallsPerOver ?? 2;
  const batterMomentum = sb.batterMomentum ?? 0;
  const strikerJustHitSix = Boolean(sb.strikerJustHitSix);
  const maxMomentum = sb.maxMomentum ?? 4;
  const currentOdds = sb.shotOdds?.[shotDirection]?.[selectedShot] || { r6: 0, r4: 0, r2: 0, r1: 0, r0: 0, out: 0 };

  const handleConfirmBowl = () => {
    const useTough = toughBall && toughBallsLeft > 0 && !bowlerIsGod;
    const move = { delivery: selectedDelivery, toughBall: useTough };
    setToughBall(false);
    if (isLocal) {
      setLocalBowlMove(move);
      setLocalPhase('handoff');
    } else {
      onSubmitMove(move, null);
    }
  };

  const handleConfirmBat = () => {
    const move = {
      shot: selectedShot,
      shotDirection,
    };
    if (isLocal) {
      onSubmitMove(localBowlMove, move);
      setLocalBowlMove(null);
      setLocalPhase('bowl');
    } else {
      onSubmitMove(null, move);
    }
  };

  // Auto-hide bottom console during the 3D ball animation so the entire classroom pitch is visible!
  const hideBottom = animationHold || panelHidden;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-1.5 sm:p-4">
      {/* ================= TOP SCOREBOARD BAR ================= */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-5xl flex-col gap-1 sm:gap-1.5">
        <div className="glass-dark flex items-center justify-between gap-1.5 rounded-2xl px-2.5 py-1.5 shadow-2xl sm:px-4 sm:py-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-300 sm:text-[10px]">
              <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-emerald-400" />
              <span>{teamEmblem}</span>
              <span className="truncate">{sb.battingTeamName}</span>
              <span className="hidden text-slate-500 xs:inline">vs {sb.bowlingTeamName}</span>
              {roomCode && (
                <span className="rounded bg-sky-500/25 px-1 text-[8px] font-black tracking-widest text-sky-300">
                  {roomCode}
                </span>
              )}
              {match?.isSuperOver && (
                <span className="rounded bg-yellow-300 px-1 text-[8px] font-black text-purple-950">
                  SUPER OVER
                </span>
              )}
              {sb.freeHit && (
                <span className="animate-pulse rounded bg-amber-400 px-1.5 text-[8px] font-black text-slate-950">
                  FREE HIT!
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-1.5 sm:gap-2.5">
              <span className="font-display text-xl font-extrabold leading-none text-white sm:text-3xl">
                {sb.runs}<span className="text-amber-400">/</span>{sb.wickets}
              </span>
              <span className="text-[10px] font-bold text-amber-300 sm:text-xs">
                {sb.overs}/{sb.maxOvers}.0
              </span>
              <span className="hidden text-[11px] font-semibold text-emerald-300 sm:inline">
                CRR {sb.currentRunRate}
              </span>
              {sb.projectedScore !== null && sb.projectedScore !== undefined && (
                <span className="hidden rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-black text-emerald-200 md:inline">
                  Proj {sb.projectedScore}
                </span>
              )}
              {sb.partnershipBalls > 0 && (
                <span className="hidden rounded bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-black text-amber-200 lg:inline">
                  P&apos;ship {sb.partnershipRuns}({sb.partnershipBalls})
                </span>
              )}
              {sb.target !== null && (
                <span className="rounded bg-fuchsia-500/25 px-1.5 py-0.5 text-[9px] font-black text-fuchsia-200 sm:hidden">
                  Tgt {sb.target} ({sb.runsNeeded}/{sb.ballsRemaining}b)
                </span>
              )}
            </div>
          </div>

          {sb.target !== null && (
            <div className="hidden rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/15 px-3 py-1 text-center sm:block">
              <div className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-200">Target {sb.target}</div>
              <div className="text-xs font-extrabold text-white">
                Need {sb.runsNeeded} in {sb.ballsRemaining}b{sb.requiredRunRate ? ` • RRR ${sb.requiredRunRate}` : ''}
              </div>
            </div>
          )}

          <div className="hidden items-center gap-1 lg:flex">
            {sb.recentBalls.slice(-6).map((b, i) => (
              <span
                key={i}
                className={`flex h-7 min-w-[28px] items-center justify-center rounded-full px-1 text-[11px] font-extrabold shadow ${
                  b.label === 'W'
                    ? 'bg-rose-500 text-white'
                    : b.label === '6'
                      ? 'bg-fuchsia-500 text-white'
                      : b.label === '4'
                        ? 'bg-amber-400 text-slate-950'
                        : b.isExtra
                          ? 'bg-sky-500 text-white'
                          : 'bg-white/15 text-white'
                }`}
              >
                {b.label}
              </span>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {onToggleCommentary && (
              <button
                onClick={onToggleCommentary}
                title={commentaryOn ? 'Mute voice commentary' : 'Enable voice commentary'}
                className="rounded-lg bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
              >
                {commentaryOn ? <Mic className="h-3.5 w-3.5 text-emerald-300" /> : <MicOff className="h-3.5 w-3.5 text-rose-300" />}
              </button>
            )}
            {onToggleMute && (
              <button
                onClick={onToggleMute}
                title={muted ? 'Unmute SFX' : 'Mute SFX'}
                className="rounded-lg bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-300" /> : <Volume2 className="h-3.5 w-3.5 text-amber-300" />}
              </button>
            )}
            {onToggleMusic && (
              <button
                onClick={onToggleMusic}
                title={musicOn ? 'Mute lobby groove' : 'Play background groove'}
                className={`rounded-lg p-1.5 transition ${musicOn ? 'bg-amber-400/25 text-amber-300' : 'bg-white/10 text-slate-300 hover:bg-white/20'}`}
              >
                <Music className="h-3.5 w-3.5" />
              </button>
            )}
            {canReplay && onReplayLastBall && (
              <button
                onClick={onReplayLastBall}
                title="Slow-Mo Replay"
                className="flex items-center gap-1 rounded-lg bg-fuchsia-500/25 px-2 py-1.5 text-[10px] font-black uppercase text-fuchsia-200 hover:bg-fuchsia-500/40"
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden md:inline">Replay</span>
              </button>
            )}
            <button
              onClick={onCycleCamera}
              title={`Camera: ${cameraMode}`}
              className="flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1.5 text-[10px] font-bold uppercase text-slate-200 hover:bg-white/20"
            >
              <Camera className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden md:inline">{cameraMode}</span>
            </button>
            <button
              onClick={onOpenScorecard}
              title="Full Scorecard"
              className="rounded-lg bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
            >
              <FileText className="h-3.5 w-3.5 text-sky-300" />
            </button>
            {onOpenGuide && (
              <button
                onClick={onOpenGuide}
                title="How to Bat & Bowl"
                className="rounded-lg bg-white/10 p-1.5 text-amber-200 hover:bg-white/20"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>
            )}
            {isMultiplayer && (
              <button
                onClick={() => setShowEmojiBar((s) => !s)}
                title="Reactions"
                className="rounded-lg bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
              >
                <Smile className="h-3.5 w-3.5 text-amber-300" />
              </button>
            )}
            <button
              onClick={onExitMatch}
              title="Leave Match"
              className="rounded-lg bg-rose-500/20 p-1.5 text-rose-200 hover:bg-rose-500/35"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Ultra-slim Batter / Bowler + Pitch Condition + Hot-Streak / Fatigue + Thriller pills */}
        <div className="flex flex-wrap items-center justify-between gap-1 px-0.5">
          <div className="glass-dark flex flex-wrap items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] sm:text-[11px]">
            <span className="inline-flex items-center gap-0.5 font-bold text-amber-300">
              {isGod && <Crown className="h-2.5 w-2.5 text-yellow-300" />}
              {sb.striker?.isCaptain && <span className="text-yellow-300">★</span>}
              🏏 {sb.striker?.name}* <span className="text-white">{sb.strikerStats?.runs}({sb.strikerStats?.balls})</span>
              {sb.striker?.form === 'hot' && <span className="text-[9px] text-emerald-300">▲</span>}
              {sb.striker?.form === 'cold' && <span className="text-[9px] text-rose-400">▼</span>}
            </span>
            {sb.batterOnFire && (
              <span className="animate-pulse rounded bg-orange-500 px-1 text-[8px] font-black text-white">🔥 ON FIRE</span>
            )}
            <span className="text-slate-500">|</span>
            <span className="inline-flex items-center gap-0.5 font-bold text-cyan-300">
              {bowlerIsGod && <Crown className="h-2.5 w-2.5 text-yellow-300" />}
              ⚾ {sb.bowler?.name} <span className="text-white">{sb.bowlerStats?.wickets}/{sb.bowlerStats?.runsConceded}</span>
              {sb.bowler?.form === 'hot' && <span className="text-[9px] text-emerald-300">▲</span>}
              {sb.bowler?.form === 'cold' && <span className="text-[9px] text-rose-400">▼</span>}
            </span>
            {sb.bowlerFatigued && (
              <span className="rounded bg-rose-500/35 px-1 text-[8px] font-black text-rose-200">TIRED</span>
            )}
            {match?.pitchCondition && (
              <span className="hidden rounded bg-white/10 px-1.5 text-[9px] font-bold text-emerald-200 sm:inline">
                {match.pitchCondition.badge}: {match.pitchCondition.label}
              </span>
            )}
            {sb.isFinalBallThriller && (
              <span className="animate-pulse rounded bg-rose-600 px-1.5 text-[9px] font-black uppercase text-yellow-200">
                ⚡ THRILLER!
              </span>
            )}
            {spectatorCount > 0 && (
              <span className="rounded bg-cyan-500/25 px-1.5 text-[9px] font-black text-cyan-200">
                👀 {spectatorCount}
              </span>
            )}
            {sb.powerOverBalls > 0 && (
              <span className="animate-pulse rounded bg-yellow-300 px-1.5 text-[9px] font-black uppercase text-slate-950">
                {sb.powerOverType === 'double_runs' ? `2× RUNS (${sb.powerOverBalls}b)` : `THUNDER (${sb.powerOverBalls}b)`}
              </span>
            )}
            {(match.players?.[sb.battingTeamSlot]?.chemistry || []).slice(0, 1).map((c) => (
              <span key={c.id} className="hidden rounded bg-purple-500/30 px-1.5 text-[8px] font-black text-purple-200 md:inline">
                {c.label}
              </span>
            ))}
            {sb.fallOfWickets?.length > 0 && (
              <span className="hidden text-[9px] font-semibold text-rose-300/90 xl:inline">
                FoW: {sb.fallOfWickets.slice(-2).map((f) => `${f.score}/${f.wicketNumber}`).join(', ')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            {sb.recentBalls.slice(-5).map((b, i) => (
              <span
                key={i}
                className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[9px] font-extrabold ${
                  b.label === 'W'
                    ? 'bg-rose-500 text-white'
                    : b.label === '6'
                      ? 'bg-fuchsia-500 text-white'
                      : b.label === '4'
                        ? 'bg-amber-400 text-slate-950'
                        : b.isExtra
                          ? 'bg-sky-500 text-white'
                          : 'bg-white/15 text-white'
                }`}
              >
                {b.label}
              </span>
            ))}
          </div>
        </div>

        {/* Live Bonus Challenge & Captain's Power Over Bar (Works Offline AND Online Multiplayer!) */}
        {!isSpectator && (sb.bonusChallenge || (onActivatePowerOver && sb.powerOverBalls === 0 && ((activeRole === 'bat' && !sb.powerOverUsedBat) || (activeRole === 'bowl' && !sb.powerOverUsedBowl)))) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {sb.bonusChallenge && (
              <span className="animate-pulse rounded-full border border-yellow-300/70 bg-amber-500/25 px-3 py-0.5 text-[10px] font-black text-yellow-200 shadow">
                🎯 {sb.bonusChallenge.title} (+{sb.bonusChallenge.reward}c)
              </span>
            )}
            {onActivatePowerOver && sb.powerOverBalls === 0 && activeRole === 'bat' && !sb.powerOverUsedBat && (
              <button
                type="button"
                onClick={() => onActivatePowerOver('double_runs')}
                className="rounded-full border border-yellow-300 bg-gradient-to-r from-amber-400 to-yellow-300 px-3 py-0.5 text-[10px] font-black uppercase text-slate-950 shadow transition hover:scale-105"
              >
                ⚡ Call 2× Runs Over (6b)
              </button>
            )}
            {onActivatePowerOver && sb.powerOverBalls === 0 && activeRole === 'bowl' && !sb.powerOverUsedBowl && (
              <button
                type="button"
                onClick={() => onActivatePowerOver('thunder_over')}
                className="rounded-full border border-rose-300 bg-gradient-to-r from-rose-600 to-purple-700 px-3 py-0.5 text-[10px] font-black uppercase text-white shadow transition hover:scale-105"
              >
                ⚡ Call Thunder Over (6b)
              </button>
            )}
          </div>
        )}

        {/* Live commentary line */}
        {match.lastBall && (
          <div className="glass-dark mx-auto w-full truncate rounded-lg px-2.5 py-1 text-[10px] font-medium text-slate-100 sm:text-[11px]">
            <span className="mr-1.5 font-extrabold text-amber-300">{match.lastBall.overDisplay}</span>
            {match.lastBall.commentary}
          </div>
        )}

        {!opponentConnected && isMultiplayer && (
          <div className="flex items-center gap-1.5 rounded-xl bg-rose-600/90 px-3 py-1 text-[11px] font-bold text-white shadow">
            <WifiOff className="h-3.5 w-3.5" />
            Opponent disconnected — waiting for reconnect...
          </div>
        )}

        {showEmojiBar && isMultiplayer && (
          <div className="glass-dark flex w-fit flex-col items-end gap-1.5 self-end rounded-2xl p-2">
            <div className="flex items-center gap-1">
              {REACTION_EMOJIS.map((em) => (
                <button
                  key={em}
                  onClick={() => {
                    onSendReaction(em);
                    setShowEmojiBar(false);
                  }}
                  className="rounded-lg px-2 py-1 text-lg transition hover:scale-125 hover:bg-white/10"
                >
                  {em}
                </button>
              ))}
            </div>
            {quickChatTaunts.length > 0 && onSendTaunt && (
              <div className="flex flex-wrap justify-end gap-1">
                {quickChatTaunts.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      onSendTaunt(t.text);
                      setShowEmojiBar(false);
                    }}
                    className="rounded-full border border-amber-300/40 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200 transition hover:bg-amber-400/30"
                  >
                    {t.text}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Incoming Reactions */}
      <div className="pointer-events-none fixed right-3 top-28 z-30 flex flex-col gap-1.5">
        {reactions.slice(-3).map((r) => (
          <div key={r.at} className="glass-dark animate-pop-in rounded-full px-3 py-1 text-xs font-bold text-white shadow">
            <span className="mr-1 text-base">{r.emoji}</span> {r.name}
          </div>
        ))}
      </div>

      {/* ================= BOTTOM ACTION CONSOLE (Ultra-Compact + Auto-Hides During Ball Animation!) ================= */}
      <div className="pointer-events-auto mx-auto w-full max-w-4xl safe-bottom">
        {/* Manual Show/Hide Controls Toggle on Mobile when NOT animating */}
        {!animationHold && (
          <div className="mb-1 flex justify-center sm:hidden">
            <button
              type="button"
              onClick={() => setPanelHidden((h) => !h)}
              className="glass-dark inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-200"
            >
              {panelHidden ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              {panelHidden ? 'Show Controls' : 'View Pitch'}
            </button>
          </div>
        )}

        <div
          className={`transition-all duration-300 ${
            hideBottom
              ? 'pointer-events-none translate-y-6 opacity-0 h-0 overflow-hidden'
              : 'translate-y-0 opacity-100'
          }`}
        >
          {!isSpectator && activeRole !== 'handoff' && !iAmLocked && powerUpsCatalog.length > 0 && (
            <PowerUpDock
              catalog={powerUpsCatalog}
              actorCard={activeRole === 'bat' ? sb.striker : sb.bowler}
              usedByCard={sb.powerUps?.usedByCardBySlot?.[actorSlot] || {}}
              activeList={sb.powerUps?.activeBySlot?.[actorSlot] || []}
              cooldowns={sb.powerUps?.cooldownsBySlot?.[actorSlot] || {}}
              actorRole={activeRole}
              disabled={busy}
              onActivate={(id) => onActivatePowerUp?.(id, actorSlot)}
            />
          )}

          {isSpectator ? (
            <div className="glass-dark rounded-2xl border border-cyan-300/50 px-4 py-2.5 text-center text-xs font-extrabold text-cyan-200 shadow-2xl">
              👀 SPECTATOR MODE — Cheering from the classroom desks! Tap 😊 to fire banter &amp; emojis.
            </div>
          ) : activeRole === 'handoff' ? (
            <div className="glass-dark animate-pop-in rounded-2xl border border-amber-400/40 p-3.5 text-center shadow-2xl sm:rounded-3xl sm:p-5">
              <EyeOff className="mx-auto h-6 w-6 text-amber-300" />
              <h3 className="mt-1 font-display text-lg font-bold text-white">Bowler Locked Secretly!</h3>
              <p className="text-[11px] text-slate-300">
                Pass to <span className="font-bold text-amber-300">{actor?.name}</span> to bat.
              </p>
              <button
                onClick={() => setLocalPhase('bat')}
                className="mt-3 rounded-xl bg-amber-400 px-5 py-2 font-display text-xs font-extrabold text-slate-950 shadow-lg"
              >
                Show Batting Shots ({actor?.name})
              </button>
            </div>
          ) : iAmLocked ? (
            <div className="glass-dark flex items-center justify-center gap-2.5 rounded-2xl border border-emerald-400/40 px-4 py-3 text-center shadow-2xl">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <div>
                <div className="font-display text-sm font-bold text-white">Move Locked In!</div>
                <div className="text-[10px] text-slate-300">
                  {opponentLocked ? 'Resolving delivery...' : 'Waiting for opponent...'}
                </div>
              </div>
            </div>
          ) : activeRole === 'bowl' ? (
            <div className="ls-hud-console glass-dark rounded-2xl border border-cyan-400/30 p-2 shadow-2xl sm:rounded-3xl sm:p-3.5">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                <span className="truncate rounded-md bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-cyan-300 sm:text-[10px]">
                  BOWL • {sb.bowler?.name} ({styleLabel})
                </span>
                {/* Live Field Preset Switcher (moves 3D fielders!) */}
                {onSetFieldPreset && (
                  <div className="flex items-center gap-0.5 rounded-lg bg-black/45 p-0.5">
                    {[
                      { id: 'attacking', label: 'ATK' },
                      { id: 'balanced', label: 'BAL' },
                      { id: 'boundary', label: 'BND' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onSetFieldPreset(f.id)}
                        className={`rounded px-1.5 py-0.5 text-[8px] font-black transition sm:text-[9px] ${
                          (sb.fieldPreset || 'balanced') === f.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                )}
                {bowlerIsGod && (
                  <span className="godarko-foil shrink-0 rounded-full border border-yellow-300 px-2 py-0.5 text-[8px] font-black uppercase text-yellow-100 sm:text-[10px]">
                    GUARANTEED WKT
                  </span>
                )}
                {slayerDuel && (
                  <span className="shrink-0 rounded-full border border-emerald-300 bg-emerald-700/85 px-2 py-0.5 text-[8px] font-black uppercase text-yellow-200 animate-pulse sm:text-[10px]">
                    SLAYER DUEL!
                  </span>
                )}
              </div>

              <div className={`grid gap-1 ${allowedDeliveries.length === 4 ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-5'}`}>
                {allowedDeliveries.map((d) => {
                  const active = selectedDelivery === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDelivery(d.id)}
                      className={`rounded-lg border px-1.5 py-1.5 text-center transition active:scale-95 sm:rounded-xl sm:p-2 sm:text-left ${
                        active
                          ? 'border-amber-300 bg-amber-400/25 shadow'
                          : 'border-white/10 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <div className="truncate text-[10px] font-extrabold text-white sm:text-xs">{d.label}</div>
                      <div className="hidden text-[9px] text-slate-300 sm:block">{d.tip}</div>
                    </button>
                  );
                })}
              </div>

              {/* Bowler's tactical Tough Ball weapon! */}
              {!bowlerIsGod && (
                <button
                  type="button"
                  disabled={toughBallsLeft <= 0}
                  onClick={() => setToughBall((prev) => !prev)}
                  className={`mt-1.5 flex w-full items-center justify-between rounded-xl border px-3 py-1.5 text-[10px] font-extrabold transition sm:text-xs ${
                    toughBallsLeft <= 0
                      ? 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                      : toughBall
                        ? 'border-rose-300 bg-gradient-to-r from-rose-600/80 via-orange-600/80 to-rose-600/80 text-white shadow-[0_0_16px_rgba(244,63,94,0.55)]'
                        : 'border-rose-400/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span>🔥</span>
                    <span>
                      {toughBall ? 'TOUGH BALL ARMED!' : 'Bowl Tough Ball'}
                      <span className="ml-1.5 hidden text-[9px] font-semibold opacity-80 sm:inline">
                        (-4/6 odds, +Wicket • slight Wide/NB risk)
                      </span>
                    </span>
                  </span>
                  <span className="rounded-md bg-black/35 px-1.5 py-0.5 text-[9px] font-black">
                    {toughBallsLeft}/{maxToughBalls} left
                  </span>
                </button>
              )}

              <button
                disabled={busy}
                onClick={handleConfirmBowl}
                className={`ls-hud-btn mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-extrabold shadow-lg transition hover:brightness-110 disabled:opacity-50 sm:mt-2 sm:rounded-2xl sm:py-2.5 sm:text-sm ${
                  bowlerIsGod
                    ? 'godarko-foil border border-yellow-300 text-yellow-100'
                    : toughBall && toughBallsLeft > 0
                      ? 'bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 text-white'
                      : 'bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600 text-slate-950'
                }`}
              >
                {bowlerIsGod ? <Crown className="h-3.5 w-3.5 text-yellow-300" /> : <Lock className="h-3.5 w-3.5" />}
                {bowlerIsGod
                  ? `DOOMARKO Bowl (${selectedDelivery})`
                  : toughBall && toughBallsLeft > 0
                    ? `Bowl TOUGH ${selectedDelivery}!`
                    : `Bowl ${selectedDelivery}`}
              </button>
            </div>
          ) : (
            <div className="ls-hud-console glass-dark rounded-2xl border border-amber-400/30 p-2 shadow-2xl sm:rounded-3xl sm:p-3.5">
              {/* Compact header row with live Rhythm / Momentum meter */}
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                <span className="truncate rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-300 sm:text-[10px]">
                  BAT • {sb.striker?.name}
                </span>
                {!strikerIsGod && (
                  <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-2 py-0.5">
                    <span className="text-[8px] font-black uppercase tracking-wider text-slate-300 sm:text-[9px]">
                      Rhythm
                    </span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: maxMomentum }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-2 w-2.5 rounded-sm transition-all ${
                            idx < batterMomentum ? MOMENTUM_COLORS[batterMomentum] : 'bg-white/15'
                          }`}
                        />
                      ))}
                    </div>
                    <span className={`text-[8px] font-black uppercase sm:text-[9px] ${
                      strikerJustHitSix
                        ? 'text-cyan-300'
                        : batterMomentum >= 3
                          ? 'text-amber-300'
                          : batterMomentum >= 1
                            ? 'text-emerald-300'
                            : 'text-slate-300'
                    }`}>
                      {strikerJustHitSix ? 'COOLED ↓' : MOMENTUM_LABELS[batterMomentum] || 'Fresh'}
                    </span>
                  </div>
                )}
                {strikerIsGod && (
                  <span className="godarko-foil shrink-0 rounded-full border border-yellow-300 px-2 py-0.5 text-[8px] font-black uppercase text-yellow-100 sm:text-[10px]">
                    ALL SIXES • UNBEATABLE
                  </span>
                )}
                {slayerDuel && (
                  <span className="shrink-0 rounded-full border border-emerald-300 bg-emerald-700/85 px-2 py-0.5 text-[8px] font-black uppercase text-yellow-200 animate-pulse sm:text-[10px]">
                    WARNING: SHREYAN CAN OUT!
                  </span>
                )}
              </div>

              {/* When GODARKO bats vs normal bowler, skip Direction/Shots/Timing to leave 80% of the classroom open! */}
              {!strikerIsGod && (
                <>
                  {/* Shot side selector (Off Side / Straight / Leg Side) */}
                  <div className="mb-1.5 grid grid-cols-3 gap-1">
                    {SHOT_DIRECTIONS.map((dir) => {
                      const active = shotDirection === dir.id;
                      return (
                        <button
                          key={dir.id}
                          type="button"
                          onClick={() => setShotDirection(dir.id)}
                          className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-extrabold transition active:scale-95 sm:py-1.5 sm:text-xs ${
                            active
                              ? 'border-cyan-300 bg-gradient-to-r from-cyan-500/35 to-sky-500/35 text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          <span className="text-xs leading-none" style={{ color: active ? dir.color : undefined }}>{dir.arrow}</span>
                          <span>{dir.label}</span>
                          <span className="hidden text-[9px] font-semibold opacity-70 sm:inline">• {dir.tip}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Shot selector + Live Run Chances Panel (replaces TimingMeter!) */}
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[1fr_250px]">
                    <div className="grid grid-cols-5 gap-1">
                      {SHOTS.map((s) => {
                        const active = selectedShot === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedShot(s.id)}
                            className={`rounded-lg border px-0.5 py-1.5 text-center transition active:scale-95 sm:rounded-xl sm:p-2 ${
                              active
                                ? `border-yellow-200 bg-gradient-to-b ${s.gradient} text-white shadow`
                                : 'border-white/10 bg-white/5 text-slate-200'
                            }`}
                          >
                            <div className="text-[10px] font-extrabold leading-tight sm:text-xs">{s.label}</div>
                            <div className="text-[7px] font-bold opacity-85 sm:text-[8px]">{s.risk}</div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Probability Breakdown */}
                    <div className="flex flex-col justify-center rounded-xl border border-white/15 bg-black/45 px-2 py-1.5">
                      <div className="mb-1 flex items-center justify-between text-[8px] font-black uppercase tracking-wider text-slate-300 sm:text-[9px]">
                        <span>Run Chances • {selectedShot}</span>
                        <span className={strikerJustHitSix ? 'text-cyan-300' : 'text-amber-300'}>
                          {strikerJustHitSix
                            ? 'After 6: Lower ↓'
                            : batterMomentum === 0
                              ? '1s/2s High'
                              : batterMomentum >= 3
                                ? '4/6 Hot! (6 resets)'
                                : 'Building 4/6 ↑'}
                        </span>
                      </div>
                      {/* Stacked probability bar */}
                      <div className="mb-1 flex h-2 w-full overflow-hidden rounded-full bg-white/10">
                        {currentOdds.r6 > 0 && <div className="h-full bg-fuchsia-500 transition-all" style={{ width: `${currentOdds.r6}%` }} />}
                        {currentOdds.r4 > 0 && <div className="h-full bg-amber-400 transition-all" style={{ width: `${currentOdds.r4}%` }} />}
                        {currentOdds.r2 > 0 && <div className="h-full bg-sky-400 transition-all" style={{ width: `${currentOdds.r2}%` }} />}
                        {currentOdds.r1 > 0 && <div className="h-full bg-emerald-400 transition-all" style={{ width: `${currentOdds.r1}%` }} />}
                        {currentOdds.r0 > 0 && <div className="h-full bg-slate-500 transition-all" style={{ width: `${currentOdds.r0}%` }} />}
                        {currentOdds.out > 0 && <div className="h-full bg-rose-500 transition-all" style={{ width: `${currentOdds.out}%` }} />}
                      </div>
                      {/* Exact integer percentages */}
                      <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5 text-[9px] font-extrabold tabular-nums">
                        {selectedShot === 'Six' && (
                          <span className="text-fuchsia-300">6: {currentOdds.r6}%</span>
                        )}
                        {selectedShot === 'Four' && (
                          <span className="text-amber-300">4: {currentOdds.r4}%</span>
                        )}
                        {selectedShot !== 'Six' && selectedShot !== 'Defend' && (
                          <span className="text-sky-300">2: {currentOdds.r2}%</span>
                        )}
                        {selectedShot !== 'Six' && (
                          <span className="text-emerald-300">1: {currentOdds.r1}%</span>
                        )}
                        <span className="text-slate-300">{selectedShot === 'Six' ? 'Miss' : '0'}: {currentOdds.r0}%</span>
                        <span className="text-rose-400">OUT: {currentOdds.out}%</span>
                      </div>
                    </div>
                  </div>
                </>
              )}

              <button
                disabled={busy}
                onClick={handleConfirmBat}
                className={`ls-hud-btn mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-extrabold shadow-lg transition hover:brightness-110 disabled:opacity-50 sm:mt-2 sm:rounded-2xl sm:py-2.5 sm:text-sm ${
                  strikerIsGod
                    ? 'godarko-foil border border-yellow-300 text-yellow-100'
                    : 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 text-slate-950'
                }`}
              >
                {strikerIsGod ? <Crown className="h-4 w-4 text-yellow-300" /> : <Lock className="h-3.5 w-3.5" />}
                {strikerIsGod
                  ? 'DOOMARKO SWING — SIX!'
                  : `Play ${selectedShot} • ${SHOT_DIRECTIONS.find((d) => d.id === shotDirection)?.label || 'Straight'}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
