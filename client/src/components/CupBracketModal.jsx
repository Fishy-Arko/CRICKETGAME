import React from 'react';
import { ArrowRight, CheckCircle2, Lock, Trophy, X } from 'lucide-react';

export function CupBracketModal({ profile, tournamentRounds = [], onStartRound, onClose }) {
  const activeCup = profile?.tournament?.active ? profile.tournament : null;
  const currentRound = activeCup ? Math.max(1, Math.min(3, Number(activeCup.round) || 1)) : 1;
  const completedCups = Number(profile?.tournament?.completedCups || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="glass-dark relative w-full max-w-2xl animate-pop-in rounded-3xl border-2 border-yellow-300/60 p-5 shadow-2xl sm:p-6">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-yellow-300 text-slate-950 shadow-lg">
            <Trophy className="h-7 w-7" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-black text-white sm:text-3xl">Classroom Cup Bracket</h2>
            <p className="text-xs text-amber-200">
              3-Round Knockout • {completedCups} Trophy{completedCups === 1 ? '' : 's'} Won
            </p>
          </div>
        </div>

        {/* Visual Bracket Tree */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {tournamentRounds.map((r, i) => {
            const defeated = activeCup && r.round < currentRound;
            const isNow = r.round === currentRound;
            const locked = r.round > currentRound;

            return (
              <div
                key={r.round}
                className={`relative rounded-2xl border-2 p-4 transition ${
                  defeated
                    ? 'border-emerald-400/70 bg-emerald-500/15'
                    : isNow
                      ? 'border-yellow-300 bg-gradient-to-br from-amber-500/25 via-purple-950/70 to-slate-950 shadow-[0_0_28px_rgba(250,204,21,0.3)]'
                      : 'border-white/10 bg-black/40 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                    {r.stage}
                  </span>
                  {defeated ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : locked ? (
                    <Lock className="h-3.5 w-3.5 text-slate-500" />
                  ) : (
                    <span className="animate-pulse rounded bg-yellow-300 px-1.5 py-0.5 text-[8px] font-black text-slate-950">
                      NEXT
                    </span>
                  )}
                </div>

                <div className="mt-2 font-display text-lg font-black text-white">{r.opponentName}</div>
                <div className="text-[11px] font-semibold text-slate-300">AI: {r.difficulty}</div>
                <div className="mt-2 inline-flex rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-black text-emerald-300">
                  +{r.reward} Chalk Coins
                </div>

                {i < 2 && (
                  <ArrowRight className="hidden text-amber-300/60 sm:block sm:absolute sm:-right-3.5 sm:top-1/2 sm:h-5 sm:w-5 sm:-translate-y-1/2" />
                )}
              </div>
            );
          })}
        </div>

        <button
          onClick={() => onStartRound(currentRound)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 py-3 font-display text-base font-black text-slate-950 shadow-xl transition hover:brightness-110"
        >
          <Trophy className="h-5 w-5" />
          {activeCup ? `Play ${tournamentRounds[currentRound - 1]?.stage || 'Next Round'}` : 'Start Quarterfinal'}
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
