import React from 'react';
import { Crown, Flame, RotateCcw, Trophy, Home, ArrowRight, FileText, LogOut, X } from 'lucide-react';
import { FullScorecard } from './FullScorecard.jsx';
import { ShareCardButton } from './ShareCardButton.jsx';

export function EventBanner({ event }) {
  if (!event?.ball) return null;
  const b = event.ball;

  let title = '';
  let sub = '';
  let style = 'from-amber-400 via-yellow-400 to-orange-500 text-slate-950';

  if (b.chaosEvent?.type === 'WINDOW_BROKEN' || b.chaosEvent?.type === 'CEILING_FAN_HIT' || b.chaosEvent?.type === 'PRINCIPAL_ALERT') {
    title = b.chaosEvent.title;
    sub = b.chaosEvent.sub;
    style =
      b.chaosEvent.type === 'WINDOW_BROKEN'
        ? 'from-sky-400 via-cyan-200 to-rose-500 text-slate-950 border-2 border-white animate-shake'
        : b.chaosEvent.type === 'PRINCIPAL_ALERT'
          ? 'from-rose-700 via-red-600 to-amber-500 text-white border-2 border-yellow-300 animate-shake'
          : 'from-amber-400 via-orange-500 to-fuchsia-600 text-white border-2 border-yellow-300';
  } else if (b.unexpectedEvent) {
    title = b.unexpectedEvent.title;
    sub = b.unexpectedEvent.sub;
    const isDanger = b.unexpectedEvent.type === 'TEACHER_SCOLDING' || b.unexpectedEvent.type === 'PRINCIPAL_PATROL';
    style = isDanger
      ? 'from-red-700 via-orange-600 to-yellow-500 text-white border-2 border-yellow-200 animate-shake'
      : 'from-teal-500 via-cyan-600 to-indigo-700 text-white border-2 border-cyan-200';
  } else if (b.milestone) {
    title = b.milestone.title;
    sub = b.milestone.sub;
    style =
      b.milestone.type === 'HATTRICK' || b.milestone.type === '5_WICKETS' || b.milestone.type === '3_WICKETS'
        ? 'from-rose-600 via-amber-500 to-purple-700 text-white border-2 border-yellow-300'
        : 'from-amber-400 via-yellow-300 to-emerald-400 text-slate-950 border-2 border-white';
  } else if (b.shreyanSlayedGodarko) {
    title = 'DOOMARKO FALLS!';
    sub = `SHREYAN PANDA DISMISSES DOOM (${b.wicketType})!`;
    style = 'from-emerald-600 via-teal-600 to-amber-500 text-white border-2 border-yellow-300';
  } else if (b.godarkoEvent === 'clash') {
    title = 'DOOM CLASH!';
    sub = 'Dual Legend Power • Ball Rocketed for SIX!';
    style = 'godarko-foil text-yellow-100 border-2 border-yellow-300';
  } else if (b.godarkoEvent === 'batting') {
    title = 'DOOMARKO SIX!';
    sub = 'I AM DOOM • Guaranteed Maximum!';
    style = 'godarko-foil text-yellow-100 border-2 border-yellow-300';
  } else if (b.godarkoEvent === 'bowling') {
    title = 'DOOMARKO WICKET!';
    sub = 'I AM DOOM • Stumps Vaporized!';
    style = 'godarko-foil text-yellow-100 border-2 border-yellow-300';
  } else if (b.isWicket) {
    title = b.wicketType === 'Run Out' ? 'RUN OUT!' : 'WICKET!';
    sub = `${b.wicketType} • ${b.batterName}`;
    style = 'from-rose-600 via-red-600 to-rose-800 text-white';
  } else if (b.missedSix) {
    title = 'SWING & MISS!';
    sub = `All-in for 6 • Beat by ${b.delivery}!`;
    style = 'from-slate-700 via-slate-800 to-slate-900 text-amber-200 border border-amber-400/40';
  } else if (b.runs === 6) {
    title = 'MASSIVE SIX!';
    sub = b.predictionCorrect ? 'Perfect Prediction + Power!' : 'Out of the Classroom!';
    style = 'from-fuchsia-500 via-purple-600 to-amber-400 text-white';
  } else if (b.runs === 4) {
    title = 'CRACKING FOUR!';
    sub = `${b.delivery} smashed past the desks!`;
    style = 'from-amber-400 via-orange-500 to-amber-600 text-slate-950';
  } else if (b.isExtra) {
    title = b.extraType === 'No Ball' ? 'NO BALL • FREE HIT!' : b.extraType.toUpperCase() + '!';
    sub = b.extraType === 'No Ball' ? 'Next ball: CANNOT GET OUT (except Run Out)!' : '+1 Extra • Free Re-bowl';
    style = b.extraType === 'No Ball'
      ? 'from-amber-400 via-yellow-300 to-rose-500 text-slate-950 border-2 border-white'
      : 'from-sky-400 to-blue-600 text-white';
  } else {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-24 z-30 flex justify-center px-4 sm:top-28">
      <div className={`animate-pop-in rounded-3xl bg-gradient-to-r px-8 py-3 text-center shadow-[0_18px_50px_rgba(0,0,0,0.55)] ${style}`}>
        <div className="flex items-center justify-center gap-2 font-display text-3xl font-black tracking-wide sm:text-5xl">
          {b.godarkoEvent && <Crown className="h-8 w-8 text-yellow-300" />}
          {title}
        </div>
        <div className="mt-0.5 text-xs font-bold uppercase tracking-[0.2em] opacity-90 sm:text-sm">
          {sub}
        </div>
      </div>
    </div>
  );
}

export function InningsBreakModal({ match, onNextInnings, onExit }) {
  const inn1 = match?.inningsSummaries?.[0];
  if (!inn1) return null;
  const target = inn1.runs + 1;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4">
      <div className="glass-dark max-h-[94dvh] w-full max-w-md animate-pop-in overflow-y-auto rounded-3xl border border-amber-400/50 p-4 text-center shadow-2xl sm:p-6">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
          <Flame className="h-3.5 w-3.5" />
          Innings Break
        </span>
        <h2 className="mt-3 font-display text-3xl font-extrabold text-white">
          {inn1.battingTeamName}: {inn1.runs}/{inn1.wickets}
        </h2>
        <p className="text-xs text-slate-300">({inn1.overs} overs completed)</p>

        <div className="my-5 rounded-2xl border border-fuchsia-400/40 bg-fuchsia-500/15 py-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-fuchsia-200">
            Target Set for {inn1.bowlingTeamName}
          </div>
          <div className="font-display text-5xl font-black text-amber-300">{target}</div>
          <div className="text-xs font-semibold text-slate-200">
            in {(match?.maxOvers ?? 5) * 6} legal deliveries ({match?.maxOvers ?? 5} overs)
          </div>
        </div>

        <button
          onClick={onNextInnings}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 font-display text-base font-extrabold text-slate-950 shadow-lg hover:brightness-110"
        >
          Start 2nd Innings
          <ArrowRight className="h-5 w-5" />
        </button>

        {onExit && (
          <button
            type="button"
            onClick={onExit}
            className="mt-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-200 transition hover:bg-rose-500/30"
          >
            <LogOut className="h-3.5 w-3.5" />
            Leave Match
          </button>
        )}
      </div>
    </div>
  );
}

export function MatchResultModal({ match, onRematch, onHome, onNextTournamentRound, mySlot = 0 }) {
  const [showCard, setShowCard] = React.useState(false);
  const res = match?.result;
  if (!res) return null;

  const isTie = res.winnerSlot === null;
  const didWin = match.mode === 'local' ? true : res.winnerSlot === mySlot;
  const isCupMatch = Boolean(match.isTournament);
  const cupRound = Number(match.tournamentRound || 1);
  const canAdvanceCup = isCupMatch && didWin && cupRound < 3 && Boolean(onNextTournamentRound);
  const wonCupFinal = isCupMatch && didWin && cupRound >= 3;
  const nextStageLabel = cupRound === 1 ? 'Semifinal' : 'Grand Final';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-2 backdrop-blur-md sm:p-4">
      <div className="glass-dark max-h-[94dvh] w-full max-w-2xl animate-pop-in overflow-y-auto rounded-3xl border-2 border-amber-400/60 p-4 text-center shadow-2xl sm:p-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 text-slate-950 shadow-xl">
          <Trophy className="h-9 w-9" />
        </div>

        {isCupMatch && (
          <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-amber-300">
            Classroom Cup • {match.tournamentStage || `Round ${cupRound}`}
          </div>
        )}

        {res.reason === 'forfeit' && (
          <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/20 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-rose-200">
            {didWin ? 'WON BY FORFEIT' : 'MATCH FORFEITED'}
          </div>
        )}

        <h2 className="mt-3 font-display text-3xl font-black text-white sm:text-4xl">
          {wonCupFinal
            ? 'CUP CHAMPION!'
            : isTie
              ? 'MATCH TIED!'
              : didWin
                ? 'VICTORY!'
                : 'DEFEAT'}
        </h2>
        <p className="mt-1 text-sm font-bold text-amber-300">{res.summary}</p>

        {/* MVP card */}
        <div className="mt-4 inline-flex items-center gap-3 rounded-2xl border border-purple-400/40 bg-purple-950/60 px-4 py-2.5">
          <Crown className="h-5 w-5 text-yellow-300" />
          <div className="text-left">
            <div className="text-[10px] font-bold uppercase tracking-wider text-purple-200">Player of the Match</div>
            <div className="text-sm font-extrabold text-white">
              {res.mvp?.name} <span className="text-amber-300">({res.mvp?.stat})</span>
            </div>
          </div>
        </div>

        {/* Reward notice */}
        <div className="mt-3 text-xs font-bold text-emerald-300">
          {!didWin && res.reason === 'forfeit'
            ? '0 Chalk Coins (Match Forfeited)'
            : `+${didWin ? res.rewards.winnerCoins : isTie ? 150 : res.rewards.participantCoins} Chalk Coins Earned!`}
        </div>

        {/* Next Tournament Round CTA */}
        {canAdvanceCup && (
          <button
            onClick={() => onNextTournamentRound(cupRound + 1)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 py-3 font-display text-sm font-black uppercase tracking-wide text-slate-950 shadow-xl transition hover:brightness-110"
          >
            <Trophy className="h-4 w-4" />
            Advance to {nextStageLabel}
            <ArrowRight className="h-4 w-4" />
          </button>
        )}

        {/* Actions */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
          <button
            onClick={() => setShowCard((v) => !v)}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white/10 py-2.5 text-xs font-extrabold text-white hover:bg-white/20"
          >
            <FileText className="h-4 w-4 text-sky-300" />
            {showCard ? 'Hide Scorecard' : 'Scorecard'}
          </button>
          <ShareCardButton match={match} />
          <button
            onClick={onRematch}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          <button
            onClick={onHome}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white/10 py-2.5 text-xs font-extrabold text-slate-200 hover:bg-white/20"
          >
            <Home className="h-4 w-4" />
            Lobby
          </button>
        </div>

        {showCard && (
          <div className="mt-5 border-t border-white/10 pt-4">
            <FullScorecard match={match} />
          </div>
        )}
      </div>
    </div>
  );
}

export function SuperOverBreakModal({ match, onStartSuperOver }) {
  const isPhase2 = match?.status === 'super_over_inn_break';
  const target = isPhase2 && match?.scoreboard ? match.scoreboard.runs + 1 : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-2 backdrop-blur-md sm:p-4">
      <div className="godarko-foil max-h-[94dvh] w-full max-w-md animate-pop-in overflow-y-auto rounded-3xl border-2 border-yellow-300 p-4 text-center shadow-[0_0_60px_rgba(250,204,21,0.45)] sm:p-6">
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/70 px-3 py-1 text-[11px] font-black uppercase tracking-[0.22em] text-yellow-300">
          <Flame className="h-3.5 w-3.5" />
          Sudden Death Tie-Breaker
        </span>
        <h2 className="mt-3 font-display text-4xl font-black text-white drop-shadow">
          SUPER OVER!
        </h2>
        <p className="mt-1 text-xs font-bold text-yellow-100">
          {isPhase2
            ? `Target set: ${target} runs in 6 balls (2 wickets max)!`
            : 'Scores level! 1 Over • 2 Wickets Max • Winner Takes ALL!'}
        </p>

        <button
          onClick={onStartSuperOver}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-yellow-300 py-3 font-display text-base font-black text-purple-950 shadow-xl transition hover:bg-yellow-200"
        >
          {isPhase2 ? 'Start Super Over Chase' : 'Unleash Super Over!'}
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export function ScorecardModal({ match, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="glass-dark relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 p-5 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>
        <h3 className="mb-3 font-display text-xl font-bold text-amber-300">Full Match Scorecard</h3>
        <FullScorecard match={match} />
      </div>
    </div>
  );
}
