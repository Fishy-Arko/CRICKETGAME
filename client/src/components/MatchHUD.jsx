import React, { useEffect, useState } from 'react';
import {
  Camera,
  Crown,
  EyeOff,
  FileText,
  Lock,
  LogOut,
  Smile,
  Target,
  CheckCircle2,
  WifiOff,
} from 'lucide-react';
import { getDeliveriesForStyle, REACTION_EMOJIS, SHOTS } from '../data/constants.js';
import { TimingMeter } from './TimingMeter.jsx';

export function MatchHUD({
  match,
  mySlot = 0,
  isMultiplayer = false,
  pendingLocks = [false, false],
  cameraMode,
  onCycleCamera,
  onSubmitMove,
  onOpenScorecard,
  onExitMatch,
  onSendReaction,
  reactions = [],
  busy = false,
  opponentConnected = true,
  roomCode = null,
}) {
  const sb = match?.scoreboard;
  const isLocal = match?.mode === 'local';

  const [localPhase, setLocalPhase] = useState('bowl');
  const [localBowlMove, setLocalBowlMove] = useState(null);

  const allowedDeliveries = sb?.availableDeliveries?.length
    ? sb.availableDeliveries
    : getDeliveriesForStyle(sb?.bowler?.bowlingStyle);

  const [selectedDelivery, setSelectedDelivery] = useState(allowedDeliveries[0]?.id || 'Inswing');
  const [selectedShot, setSelectedShot] = useState('Four');
  const [prediction, setPrediction] = useState(allowedDeliveries[0]?.id || 'Inswing');
  const [lockedTiming, setLockedTiming] = useState(null);
  const [showEmojiBar, setShowEmojiBar] = useState(false);

  // Auto-sync selected delivery & prediction whenever the bowler changes between Pace & Spin!
  useEffect(() => {
    const ids = new Set(allowedDeliveries.map((d) => d.id));
    if (!ids.has(selectedDelivery)) setSelectedDelivery(allowedDeliveries[0]?.id || 'Inswing');
    if (!ids.has(prediction)) setPrediction(allowedDeliveries[0]?.id || 'Inswing');
  }, [sb?.bowlerSlot, sb?.bowler?.bowlingStyle, allowedDeliveries, selectedDelivery, prediction]);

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

  const handleConfirmBowl = () => {
    const move = { delivery: selectedDelivery };
    if (isLocal) {
      setLocalBowlMove(move);
      setLocalPhase('handoff');
    } else {
      onSubmitMove(move, null);
    }
  };

  const handleConfirmBat = () => {
    const finalTiming = lockedTiming ?? 0.5;
    const move = {
      shot: selectedShot,
      prediction,
      timing: finalTiming,
    };
    setLockedTiming(null);
    if (isLocal) {
      onSubmitMove(localBowlMove, move);
      setLocalBowlMove(null);
      setLocalPhase('bowl');
    } else {
      onSubmitMove(null, move);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-4">
      {/* ================= TOP SCOREBOARD BAR ================= */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-5xl flex-col gap-1.5 sm:gap-2">
        <div className="glass-dark flex flex-wrap items-center justify-between gap-2 rounded-2xl px-2.5 py-1.5 shadow-2xl sm:px-4 sm:py-2">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                {sb.battingTeamName}
                <span className="text-slate-500">vs {sb.bowlingTeamName}</span>
                {roomCode && (
                  <span className="ml-1 rounded bg-sky-500/25 px-1.5 py-0.5 text-[9px] font-black tracking-widest text-sky-300">
                    {roomCode}
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-2xl font-extrabold leading-none text-white sm:text-3xl">
                  {sb.runs}<span className="text-amber-400">/</span>{sb.wickets}
                </span>
                <span className="text-xs font-bold text-amber-300">
                  {sb.overs} / {sb.maxOvers}.0 ov
                </span>
                <span className="hidden text-[11px] font-semibold text-emerald-300 sm:inline">
                  CRR {sb.currentRunRate}
                </span>
              </div>
            </div>
          </div>

          {sb.target !== null && (
            <div className="rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/15 px-3 py-1 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-200">
                Target {sb.target}
              </div>
              <div className="text-xs font-extrabold text-white">
                Need {sb.runsNeeded} in {sb.ballsRemaining}b
                {sb.requiredRunRate ? ` • RRR ${sb.requiredRunRate}` : ''}
              </div>
            </div>
          )}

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

          <div className="flex items-center gap-1.5">
            <button
              onClick={onCycleCamera}
              title={`Camera: ${cameraMode}`}
              className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase text-slate-200 hover:bg-white/20"
            >
              <Camera className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">{cameraMode}</span>
            </button>
            <button
              onClick={onOpenScorecard}
              title="Full Scorecard"
              className="rounded-xl bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
            >
              <FileText className="h-4 w-4 text-sky-300" />
            </button>
            {isMultiplayer && (
              <button
                onClick={() => setShowEmojiBar((s) => !s)}
                title="Reactions"
                className="rounded-xl bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
              >
                <Smile className="h-4 w-4 text-amber-300" />
              </button>
            )}
            <button
              onClick={onExitMatch}
              title="Leave Match"
              className="rounded-xl bg-rose-500/20 p-1.5 text-rose-200 hover:bg-rose-500/35"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Active Batter / Other End / Bowler Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="glass-dark flex flex-wrap items-center gap-2.5 rounded-xl px-3 py-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-amber-300">
              {strikerIsGod && <Crown className="h-3 w-3 text-yellow-300" />}
              🏏 {sb.striker?.name}* <span className="text-white">{sb.strikerStats?.runs}({sb.strikerStats?.balls})</span>
            </span>
            <span className="hidden text-slate-400 sm:inline">
              • {sb.nonStriker?.name} {sb.nonStrikerStats?.runs}({sb.nonStrikerStats?.balls})
            </span>
            <span className="text-slate-500">|</span>
            <span className="inline-flex items-center gap-1 font-bold text-cyan-300">
              {bowlerIsGod && <Crown className="h-3 w-3 text-yellow-300" />}
              ⚾ {sb.bowler?.name}
              <span
                className={`rounded px-1 text-[9px] font-black uppercase ${
                  sb.bowler?.bowlingStyle === 'spin'
                    ? 'bg-purple-500/35 text-purple-200'
                    : sb.bowler?.bowlingStyle === 'all'
                      ? 'bg-yellow-300 text-purple-950'
                      : 'bg-orange-500/35 text-orange-200'
                }`}
              >
                {styleLabel}
              </span>
              <span className="text-white">{sb.bowlerStats?.wickets}/{sb.bowlerStats?.runsConceded}</span>
            </span>
          </div>

          {!opponentConnected && isMultiplayer && (
            <div className="flex items-center gap-1.5 rounded-xl bg-rose-600/90 px-3 py-1 text-[11px] font-bold text-white shadow">
              <WifiOff className="h-3.5 w-3.5" />
              Opponent disconnected — waiting for reconnect...
            </div>
          )}

          {match.lastBall && (
            <div className="glass-dark max-w-md truncate rounded-xl px-3 py-1.5 text-[11px] font-medium text-slate-200">
              <span className="mr-1.5 font-extrabold text-amber-300">{match.lastBall.overDisplay}</span>
              {match.lastBall.commentary}
            </div>
          )}
        </div>

        {showEmojiBar && isMultiplayer && (
          <div className="glass-dark flex w-fit items-center gap-1.5 self-end rounded-2xl p-1.5">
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
        )}
      </div>

      {/* Incoming Reactions */}
      <div className="pointer-events-none fixed right-4 top-28 z-30 flex flex-col gap-1.5">
        {reactions.slice(-3).map((r) => (
          <div key={r.at} className="glass-dark animate-pop-in rounded-full px-3 py-1 text-xs font-bold text-white shadow">
            <span className="mr-1 text-base">{r.emoji}</span> {r.name}
          </div>
        ))}
      </div>

      {/* ================= BOTTOM ACTION CONSOLE ================= */}
      <div className="pointer-events-auto mx-auto w-full max-w-4xl safe-bottom">
        {activeRole === 'handoff' ? (
          <div className="glass-dark animate-pop-in rounded-3xl border border-amber-400/40 p-5 text-center shadow-2xl">
            <EyeOff className="mx-auto h-7 w-7 text-amber-300" />
            <h3 className="mt-2 font-display text-xl font-bold text-white">Bowler Locked In Secretly!</h3>
            <p className="text-xs text-slate-300">
              Hand the device to <span className="font-bold text-amber-300">{actor?.name}</span> to bat.
            </p>
            <button
              onClick={() => setLocalPhase('bat')}
              className="mt-4 rounded-2xl bg-amber-400 px-6 py-2.5 font-display text-sm font-extrabold text-slate-950 shadow-lg"
            >
              I am {actor?.name} — Show Batting Shots
            </button>
          </div>
        ) : iAmLocked ? (
          <div className="glass-dark flex items-center justify-center gap-3 rounded-2xl border border-emerald-400/40 px-5 py-4 text-center shadow-2xl">
            <CheckCircle2 className="h-6 w-6 text-emerald-400" />
            <div>
              <div className="font-display text-base font-bold text-white">Move Locked In!</div>
              <div className="text-xs text-slate-300">
                {opponentLocked ? 'Resolving delivery...' : 'Waiting for opponent to lock their secret move...'}
              </div>
            </div>
          </div>
        ) : activeRole === 'bowl' ? (
          <div className="glass-dark max-h-[44dvh] overflow-y-auto rounded-2xl border border-cyan-400/30 p-2.5 shadow-2xl sm:rounded-3xl sm:p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-cyan-500/20 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-cyan-300">
                  BOWLING • {sb.bowler?.name} ({styleLabel})
                </span>
                {opponentLocked && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    Opponent Ready!
                  </span>
                )}
              </div>

              {bowlerIsGod && (
                <span className="godarko-foil inline-flex items-center gap-1 rounded-full border border-yellow-300 px-3 py-0.5 text-[10px] font-black uppercase text-yellow-100">
                  <Crown className="h-3 w-3 text-yellow-300" />
                  GODARKO ACTIVE — GUARANTEED WICKET!
                </span>
              )}
              {slayerDuel && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-700/80 px-3 py-0.5 text-[10px] font-black uppercase text-yellow-200 animate-pulse">
                  <Crown className="h-3 w-3 text-yellow-300" />
                  SLAYER DUEL! SHREYAN CAN OUT GODARKO!
                </span>
              )}
            </div>

            <div className={`grid gap-1.5 ${allowedDeliveries.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 sm:grid-cols-5'}`}>
              {allowedDeliveries.map((d) => {
                const active = selectedDelivery === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDelivery(d.id)}
                    className={`rounded-xl border p-2.5 text-left transition active:scale-95 ${
                      active
                        ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_16px_rgba(250,204,21,0.3)]'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="truncate text-xs font-extrabold text-white">{d.label}</div>
                    <div className="text-[9px] font-semibold text-slate-300">{d.tip}</div>
                  </button>
                );
              })}
            </div>

            <button
              disabled={busy}
              onClick={handleConfirmBowl}
              className={`mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 font-display text-sm font-extrabold shadow-lg transition hover:brightness-110 disabled:opacity-50 ${
                bowlerIsGod
                  ? 'godarko-foil border border-yellow-300 text-yellow-100'
                  : 'bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600 text-slate-950'
              }`}
            >
              {bowlerIsGod ? <Crown className="h-4 w-4 text-yellow-300" /> : <Lock className="h-4 w-4" />}
              {bowlerIsGod ? `GODARKO Bowl (${selectedDelivery}) — Guaranteed Wicket!` : `Bowl ${selectedDelivery}`}
            </button>
          </div>
        ) : (
          <div className="glass-dark max-h-[46dvh] overflow-y-auto rounded-2xl border border-amber-400/30 p-2.5 shadow-2xl sm:rounded-3xl sm:p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-amber-400/20 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                  BATTING • {sb.striker?.name}
                </span>
                {opponentLocked && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    Bowler Ready!
                  </span>
                )}
              </div>

              {strikerIsGod && (
                <span className="godarko-foil inline-flex items-center gap-1 rounded-full border border-yellow-300 px-3 py-0.5 text-[10px] font-black uppercase text-yellow-100">
                  <Crown className="h-3 w-3 text-yellow-300" />
                  GODARKO ACTIVE — CANNOT GET OUT • ALL SIXES!
                </span>
              )}
              {slayerDuel && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-700/80 px-3 py-0.5 text-[10px] font-black uppercase text-yellow-200 animate-pulse">
                  <Crown className="h-3 w-3 text-yellow-300" />
                  WARNING: SHREYAN PANDA CAN GET GODARKO OUT!
                </span>
              )}
            </div>

            {/* Predict Delivery Strip filtered to active bowler's style */}
            <div className="mb-2">
              <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                <Target className="h-3 w-3 text-fuchsia-300" />
                Predict {sb.bowler?.name}'s {styleLabel} Delivery
              </div>
              <div className="flex flex-wrap gap-1">
                {allowedDeliveries.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setPrediction(d.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                      prediction === d.id
                        ? 'border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_220px]">
              <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
                {SHOTS.map((s) => {
                  const active = selectedShot === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedShot(s.id)}
                      className={`rounded-xl border px-1 py-2 text-center transition active:scale-95 sm:p-2 ${
                        active
                          ? `border-yellow-200 bg-gradient-to-b ${s.gradient} text-white shadow-lg`
                          : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold leading-tight sm:text-xs">{s.label}</div>
                      <div className="mt-0.5 text-[7px] font-bold leading-none opacity-85 sm:text-[8px]">{s.risk}</div>
                    </button>
                  );
                })}
              </div>

              <TimingMeter
                active={!strikerIsGod && !iAmLocked}
                value={lockedTiming ?? 0.5}
                locked={lockedTiming !== null}
                onChange={(val) => setLockedTiming(val)}
              />
            </div>

            <button
              disabled={busy}
              onClick={handleConfirmBat}
              className={`mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 font-display text-sm font-extrabold shadow-lg transition hover:brightness-110 disabled:opacity-50 ${
                strikerIsGod
                  ? 'godarko-foil border border-yellow-300 text-yellow-100'
                  : 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 text-slate-950'
              }`}
            >
              {strikerIsGod ? <Crown className="h-4 w-4 text-yellow-300" /> : <Lock className="h-4 w-4" />}
              {strikerIsGod
                ? 'GODARKO SWING — GUARANTEED SIX!'
                : `Play ${selectedShot} • Guess ${prediction}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
