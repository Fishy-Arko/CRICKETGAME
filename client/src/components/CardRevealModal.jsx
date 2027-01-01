import React from 'react';
import { Crown, Sparkles, X } from 'lucide-react';
import { PlayerCard } from './PlayerCard.jsx';

/**
 * Dramatic glowing card-flip reveal overlay when buying a Rare/Legendary card
 * or opening a Mystery Chalk Box reward.
 */
export function CardRevealModal({ card = null, reward = null, onClose }) {
  if (!card && !reward) return null;

  const isLegend = card?.rarity === 'Legendary' || reward?.rarity === 'Legendary';
  const isEpic = reward?.rarity === 'Epic';

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/88 p-2 backdrop-blur-md sm:p-4">
      <div
        className={`relative max-h-[94dvh] w-full max-w-sm animate-pop-in overflow-y-auto rounded-3xl border-2 p-4 text-center shadow-[0_0_80px_rgba(250,204,21,0.45)] sm:p-6 ${
          isLegend
            ? 'godarko-foil border-yellow-300'
            : isEpic
              ? 'border-fuchsia-300 bg-gradient-to-br from-purple-900 via-indigo-950 to-slate-950'
              : 'border-sky-300 bg-gradient-to-br from-sky-900 via-slate-900 to-slate-950'
        }`}
      >
        <button
          onClick={onClose}
          className="absolute right-3.5 top-3.5 rounded-xl bg-black/40 p-1.5 text-white hover:bg-black/60"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-yellow-300">
          {isLegend ? <Crown className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
          {card ? `${card.rarity} Unlocked!` : `${reward.rarity} Pull!`}
        </div>

        {card ? (
          <div className="mx-auto mt-4 max-w-[230px]">
            <PlayerCard card={card} owned />
          </div>
        ) : (
          <div className="my-6 rounded-2xl border border-white/20 bg-black/40 p-5">
            <div className="font-display text-3xl font-black text-white">{reward.title}</div>
            <p className="mt-1.5 text-xs font-semibold text-amber-200">{reward.desc}</p>
          </div>
        )}

        <button
          onClick={onClose}
          className="mt-5 w-full rounded-2xl bg-yellow-300 py-3 font-display text-sm font-black text-purple-950 shadow-xl transition hover:bg-yellow-200"
        >
          Awesome! Continue
        </button>
      </div>
    </div>
  );
}
