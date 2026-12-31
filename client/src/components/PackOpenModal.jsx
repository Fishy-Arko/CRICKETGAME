import React, { useState } from 'react';
import { Coins, Crown, PackageOpen, Sparkles, X } from 'lucide-react';
import { PlayerCard } from './PlayerCard.jsx';
import { soundEngine } from '../audio/soundEngine.js';
import { triggerHaptic } from '../utils/haptics.js';

/**
 * Interactive multi-card Pack Opening experience!
 * Step 1: Sealed glowing pack -> Tap "RIP OPEN PACK!"
 * Step 2: Reveal each pulled card one-by-one or "Reveal All"!
 */
export function PackOpenModal({ pack, pulls = [], onClose }) {
  const [ripped, setRipped] = useState(false);
  const [revealedCount, setRevealedCount] = useState(0);

  if (!pack) return null;

  const hasLegend = pulls.some((p) => p.rarity === 'Legendary' && p.card);
  const allRevealed = ripped && revealedCount >= pulls.length;

  const handleRip = () => {
    setRipped(true);
    setRevealedCount(1);
    if (hasLegend) {
      soundEngine.godarkoFanfare();
      triggerHaptic('window');
    } else {
      soundEngine.crateOpen();
      triggerHaptic('six');
    }
  };

  const handleRevealNext = () => {
    if (revealedCount < pulls.length) {
      const nxt = pulls[revealedCount];
      if (nxt?.rarity === 'Legendary' && nxt?.card) soundEngine.godarkoFanfare();
      else soundEngine.unlockChime();
      triggerHaptic('crack');
      setRevealedCount((c) => c + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center overflow-y-auto bg-slate-950/90 p-4 backdrop-blur-md">
      <div className="relative my-auto w-full max-w-4xl animate-pop-in rounded-3xl border-2 border-yellow-300/60 bg-gradient-to-b from-slate-900 via-purple-950/75 to-slate-950 p-5 text-center shadow-[0_0_90px_rgba(250,204,21,0.3)] sm:p-7">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-yellow-300/20 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">
          {hasLegend ? <Crown className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
          {pack.name}
        </div>

        {!ripped ? (
          <div className="my-8 flex flex-col items-center">
            <button
              onClick={handleRip}
              className={`group relative flex h-64 w-48 animate-float-slow flex-col items-center justify-center rounded-3xl border-4 bg-gradient-to-br p-5 shadow-[0_0_60px_rgba(250,204,21,0.45)] transition hover:scale-105 active:scale-95 ${pack.gradient} ${pack.accent}`}
            >
              <PackageOpen className="h-16 w-16 text-yellow-200 drop-shadow-lg transition group-hover:scale-110" />
              <div className="mt-3 font-display text-lg font-black text-white drop-shadow">{pack.name}</div>
              <div className="mt-1 rounded-full bg-black/50 px-3 py-0.5 text-[10px] font-black uppercase text-yellow-300">
                {pulls.length} Pulls Inside
              </div>
            </button>
            <button
              onClick={handleRip}
              className="mt-6 rounded-2xl bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-8 py-3 font-display text-base font-black text-slate-950 shadow-xl transition hover:brightness-110"
            >
              RIP OPEN PACK!
            </button>
          </div>
        ) : (
          <>
            <h3 className="mt-2 font-display text-2xl font-black text-white sm:text-3xl">
              {hasLegend && allRevealed ? 'LEGENDARY PULL!!' : 'Pack Contents'}
            </h3>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {pulls.map((p, idx) => {
                const isShown = idx < revealedCount;
                if (!isShown) {
                  return (
                    <button
                      key={idx}
                      onClick={handleRevealNext}
                      className={`flex min-h-[210px] flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-gradient-to-br p-4 transition hover:scale-[1.03] ${pack.gradient} ${pack.accent}`}
                    >
                      <Sparkles className="h-8 w-8 animate-pulse text-yellow-200" />
                      <span className="mt-2 text-xs font-black uppercase text-yellow-100">Tap to Flip</span>
                    </button>
                  );
                }

                if (p.card) {
                  return (
                    <div key={idx} className="relative animate-pop-in">
                      <PlayerCard card={p.card} compact owned />
                      <span
                        className={`pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase shadow-lg ${
                          p.isNew
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-fuchsia-500 text-white'
                        }`}
                      >
                        {p.isNew ? 'NEW CARD!' : `LV ${p.newLevel} UP!`}
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={idx}
                    className="flex min-h-[210px] animate-pop-in flex-col items-center justify-center rounded-2xl border-2 border-amber-300/70 bg-gradient-to-br from-amber-500/25 via-slate-900 to-purple-950/80 p-4"
                  >
                    <Coins className="h-10 w-10 text-yellow-300" />
                    <div className="mt-2 font-display text-xl font-black text-amber-300">{p.title}</div>
                    <div className="mt-1 text-[10px] font-bold text-slate-200">{p.desc}</div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {!allRevealed ? (
                <>
                  <button
                    onClick={handleRevealNext}
                    className="rounded-2xl bg-amber-400 px-6 py-2.5 font-display text-sm font-black text-slate-950 hover:brightness-110"
                  >
                    Flip Next ({revealedCount}/{pulls.length})
                  </button>
                  <button
                    onClick={() => setRevealedCount(pulls.length)}
                    className="rounded-2xl bg-white/15 px-6 py-2.5 font-display text-sm font-black text-white hover:bg-white/25"
                  >
                    Reveal All
                  </button>
                </>
              ) : (
                <button
                  onClick={onClose}
                  className="rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 px-8 py-3 font-display text-sm font-black text-slate-950 shadow-xl hover:brightness-110"
                >
                  Send to My Team!
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
