import React, { useEffect, useState } from 'react';
import { CoinToss3D } from '../game3d/CoinToss3D.jsx';
import { Shield, Zap } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics.js';

export function TossScreen({ match, mySlot = 0, isMultiplayer = false, onFlip, onDecide }) {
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
    setTimeout(() => setFlipping(false), 1250);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[3px]">
      <div className="glass-dark w-full max-w-lg animate-pop-in rounded-3xl border border-amber-400/40 p-6 text-center shadow-2xl">
        {/* Versus header */}
        <div className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-2.5 text-sm font-extrabold">
          <span className="truncate text-sky-300">{p1?.name}</span>
          <span className="rounded-lg bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-300">VS</span>
          <span className="truncate text-rose-300">{p2?.name}</span>
        </div>

        <h2 className="mt-4 font-display text-3xl font-extrabold text-amber-300">THE TOSS</h2>
        <p className="text-xs font-medium text-slate-300">
          {!toss.result
            ? `${p1?.name} calls Heads or Tails`
            : `Result: ${toss.result.toUpperCase()} — ${toss.winnerName} wins the toss!`}
        </p>
        {tossStats.total > 0 && (
          <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300/90">
            Toss Record: {tossStats.won}/{tossStats.total} Won
          </div>
        )}

        {/* 3D Coin */}
        <div className="my-2 flex justify-center">
          <CoinToss3D flipping={flipping} result={toss.result || 'Heads'} />
        </div>

        {/* Step 1: Call Heads / Tails */}
        {!toss.result && (
          <div className="space-y-3">
            {canCall ? (
              <div className="grid grid-cols-2 gap-3">
                <button
                  disabled={flipping}
                  onClick={() => handleCall('Heads')}
                  className="rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-400 to-yellow-600 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg transition hover:scale-[1.02] disabled:opacity-50"
                >
                  HEADS
                </button>
                <button
                  disabled={flipping}
                  onClick={() => handleCall('Tails')}
                  className="rounded-2xl border-2 border-purple-400 bg-gradient-to-br from-purple-600 to-indigo-700 py-3 font-display text-lg font-extrabold text-white shadow-lg transition hover:scale-[1.02] disabled:opacity-50"
                >
                  TAILS
                </button>
              </div>
            ) : (
              <div className="rounded-xl bg-white/10 py-3 text-sm font-semibold text-amber-200">
                Waiting for {p1?.name} to flip the coin...
              </div>
            )}
          </div>
        )}

        {/* Step 2: Winner picks BAT / BOWL */}
        {toss.result && !flipping && (
          <div className="animate-pop-in space-y-3">
            {match.players[toss.winnerSlot]?.isAI ? (
              <div className="rounded-xl bg-white/10 py-3 text-sm font-bold text-amber-200">
                {toss.winnerName} is deciding whether to BAT or BOWL...
              </div>
            ) : iWonToss ? (
              <>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Choose your advantage!
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => onDecide('BAT')}
                    className="flex items-center justify-center gap-2 rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-400 to-orange-500 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg transition hover:scale-[1.02]"
                  >
                    <Zap className="h-5 w-5" />
                    BAT FIRST
                  </button>
                  <button
                    onClick={() => onDecide('BOWL')}
                    className="flex items-center justify-center gap-2 rounded-2xl border-2 border-cyan-300 bg-gradient-to-br from-cyan-500 to-blue-700 py-3 font-display text-lg font-extrabold text-white shadow-lg transition hover:scale-[1.02]"
                  >
                    <Shield className="h-5 w-5" />
                    BOWL FIRST
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-xl bg-white/10 py-3 text-sm font-semibold text-sky-200">
                Waiting for {toss.winnerName} to choose BAT or BOWL...
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
