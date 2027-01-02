import React, { useEffect, useState } from 'react';
import { LogOut, Shield, Zap } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics.js';

/**
 * Silky-smooth GPU CSS 3D Coin (zero extra WebGL context!)
 * Always lands flat facing HEADS or TAILS clearly — never stuck sideways!
 */
function TossCoinCSS({ flipping, result }) {
  const isTails = result === 'Tails';
  return (
    <div className="relative flex h-24 w-24 items-center justify-center sm:h-32 sm:w-32" style={{ perspective: '600px' }}>
      <div
        className="relative h-full w-full rounded-full transition-transform duration-700"
        style={{
          transformStyle: 'preserve-3d',
          animation: flipping ? 'coin-flip-3d 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards' : 'none',
          transform: flipping ? undefined : isTails ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* HEADS face */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center rounded-full border-4 border-amber-200 bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 text-slate-950 shadow-[0_0_28px_rgba(250,204,21,0.55)]"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <span className="font-display text-xl font-black tracking-wider sm:text-2xl">H</span>
          <span className="text-[9px] font-black uppercase tracking-widest sm:text-[10px]">HEADS</span>
        </div>
        {/* TAILS face */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center rounded-full border-4 border-purple-200 bg-gradient-to-br from-fuchsia-300 via-purple-600 to-indigo-900 text-white shadow-[0_0_28px_rgba(168,85,247,0.55)]"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <span className="font-display text-xl font-black tracking-wider sm:text-2xl">T</span>
          <span className="text-[9px] font-black uppercase tracking-widest sm:text-[10px]">TAILS</span>
        </div>
      </div>
    </div>
  );
}

export function TossScreen({ match, mySlot = 0, isMultiplayer = false, opponentConnected = true, onFlip, onDecide, onExit }) {
  const [flipping, setFlipping] = useState(false);
  const [tossStats, setTossStats] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cricket_toss_stats') || '{"won":0,"total":0}');
    } catch {
      return { won: 0, total: 0 };
    }
  });
  const toss = match?.toss || {};
  const p1 = match?.players?.[0];
  const p2 = match?.players?.[1];
  const canCall = !isMultiplayer || mySlot === toss.callerSlot;
  const iWonToss = toss.winnerSlot !== null && (!isMultiplayer || mySlot === toss.winnerSlot);

  useEffect(() => {
    if (!toss.result || !canCall) return;
    const key = `toss_counted_${match?.matchId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    setTossStats((prev) => {
      const next = { won: prev.won + (iWonToss ? 1 : 0), total: prev.total + 1 };
      localStorage.setItem('cricket_toss_stats', JSON.stringify(next));
      return next;
    });
  }, [toss.result, canCall, iWonToss, match?.matchId]);

  const handleCall = async (choice) => {
    triggerHaptic('coin');
    setFlipping(true);
    await onFlip(choice);
    setTimeout(() => setFlipping(false), 1180);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-2 sm:p-4">
      <div className="glass-dark max-h-[94dvh] w-full max-w-xl animate-pop-in overflow-y-auto rounded-3xl border border-amber-400/45 p-3.5 text-center shadow-2xl sm:p-6">
        {/* Versus header */}
        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-1.5 text-xs font-extrabold sm:rounded-2xl sm:px-4 sm:py-2 sm:text-sm">
          <span className="truncate text-sky-300">{p1?.name}</span>
          <span className="shrink-0 rounded-md bg-amber-400/20 px-2 py-0.5 text-[9px] font-black text-amber-300">VS</span>
          <span className="truncate text-rose-300">{p2?.name}</span>
        </div>

        {/* Horizontal-friendly layout: coin sits beside controls on landscape phones! */}
        <div className="mt-3 flex flex-col items-center gap-3 sm:mt-4 sm:flex-row sm:items-center sm:justify-around sm:gap-5">
          <div className="flex flex-col items-center">
            <TossCoinCSS flipping={flipping} result={toss.result || 'Heads'} />
            {tossStats.total > 0 && (
              <div className="mt-1.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300/90 sm:text-[10px]">
                Toss Record: {tossStats.won}/{tossStats.total} Won
              </div>
            )}
          </div>

          <div className="w-full flex-1 space-y-2.5 text-center sm:text-left">
            <div>
              <h2 className="font-display text-2xl font-extrabold leading-tight text-amber-300 sm:text-3xl">THE TOSS</h2>
              <p className="mt-0.5 text-[11px] font-medium text-slate-200 sm:text-xs">
                {!toss.result
                  ? `${p1?.name} calls Heads or Tails`
                  : `Result: ${toss.result.toUpperCase()} — ${toss.winnerName} wins!`}
              </p>
            </div>

            {/* Step 1: Call Heads / Tails */}
            {!toss.result && (
              canCall ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={flipping}
                    onClick={() => handleCall('Heads')}
                    className="rounded-xl border-2 border-amber-300 bg-gradient-to-br from-amber-400 to-yellow-600 py-2.5 font-display text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50 sm:rounded-2xl sm:py-3 sm:text-base"
                  >
                    HEADS
                  </button>
                  <button
                    disabled={flipping}
                    onClick={() => handleCall('Tails')}
                    className="rounded-xl border-2 border-purple-400 bg-gradient-to-br from-purple-600 to-indigo-700 py-2.5 font-display text-sm font-extrabold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50 sm:rounded-2xl sm:py-3 sm:text-base"
                  >
                    TAILS
                  </button>
                </div>
              ) : (
                <div className="rounded-xl bg-white/10 py-2.5 text-center text-xs font-semibold text-amber-200">
                  Waiting for {p1?.name} to flip the coin...
                </div>
              )
            )}

            {/* Step 2: Winner picks BAT / BOWL */}
            {toss.result && !flipping && (
              match.players[toss.winnerSlot]?.isAI ? (
                <div className="rounded-xl bg-white/10 py-2.5 text-center text-xs font-bold text-amber-200">
                  {toss.winnerName} is deciding whether to BAT or BOWL...
                </div>
              ) : iWonToss ? (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Choose your advantage!
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => onDecide('BAT')}
                      className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-amber-300 bg-gradient-to-br from-amber-400 to-orange-500 py-2.5 font-display text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 sm:rounded-2xl sm:py-3 sm:text-base"
                    >
                      <Zap className="h-4 w-4" />
                      BAT FIRST
                    </button>
                    <button
                      onClick={() => onDecide('BOWL')}
                      className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-cyan-300 bg-gradient-to-br from-cyan-500 to-blue-700 py-2.5 font-display text-sm font-extrabold text-white shadow-lg transition hover:brightness-110 sm:rounded-2xl sm:py-3 sm:text-base"
                    >
                      <Shield className="h-4 w-4" />
                      BOWL FIRST
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-white/10 py-2.5 text-center text-xs font-semibold text-sky-200">
                  Waiting for {toss.winnerName} to choose BAT or BOWL...
                </div>
              )
            )}

            {isMultiplayer && !opponentConnected && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-center text-[11px] font-bold text-rose-200">
                Opponent disconnected — you win automatically if they don&apos;t return in 30s!
              </div>
            )}
          </div>
        </div>

        {onExit && (
          <div className="mt-3 flex items-center justify-center border-t border-white/10 pt-2.5">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-200 transition hover:bg-rose-500/30 active:scale-95"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isMultiplayer ? 'Quit & Forfeit Match' : 'Leave Match'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
