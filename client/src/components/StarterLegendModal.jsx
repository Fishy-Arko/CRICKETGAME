import React, { useState } from 'react';
import { Crown, Sparkles, Loader2 } from 'lucide-react';
import { PlayerCard } from './PlayerCard.jsx';

/**
 * First-time login reward: choose 1 FREE Legendary card from the 4 coin-earnable stars:
 * PRATEEK MN, JOSHUA GOMEZ, SUMOJIT SIL, or AYAN DAS GUPTA.
 */
export function StarterLegendModal({ cards = [], onClaim, onDismiss }) {
  const [selectedId, setSelectedId] = useState(cards[0]?.id || null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const starterOptions = cards.filter((c) => c.isStarterPickerEligible);
  if (starterOptions.length === 0) return null;

  const activeId = selectedId || starterOptions[0].id;
  const activeCard = starterOptions.find((c) => c.id === activeId) || starterOptions[0];

  const handleConfirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onClaim(activeCard.id);
    } catch (err) {
      setError(err.message || 'Could not claim starter card.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/88 p-2 backdrop-blur-md sm:p-6">
      <div className="glass-dark relative my-auto max-h-[94dvh] w-full max-w-4xl animate-pop-in overflow-y-auto rounded-3xl border-2 border-yellow-300/60 p-3.5 text-center shadow-[0_0_60px_rgba(250,204,21,0.28)] sm:p-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-yellow-300/40 bg-amber-500/15 px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.22em] text-yellow-300">
          <Crown className="h-3.5 w-3.5" />
          First-Time Login Bonus
        </div>

        <h2 className="mt-2 font-display text-2xl font-black text-white sm:text-4xl">
          Choose Your <span className="text-amber-300">Free Legendary</span>
        </h2>
        <p className="mt-1 text-xs text-slate-300 sm:text-sm">
          Pick one Legendary star to lead your Playing XI. (Replaces their Rare card in your squad automatically.)
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {starterOptions.map((card) => (
            <PlayerCard
              key={card.id}
              card={card}
              compact
              owned
              selected={activeCard.id === card.id}
              onClick={() => setSelectedId(card.id)}
            />
          ))}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
            {error}
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2 sm:mt-5 sm:flex-row">
          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 py-2.5 font-display text-sm font-black text-slate-950 shadow-xl transition hover:brightness-110 disabled:opacity-50 sm:py-3 sm:text-base"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
            Claim {activeCard.name} ({activeCard.overall} OVR)
          </button>
          {onDismiss && (
            <button
              type="button"
              disabled={busy}
              onClick={onDismiss}
              className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-slate-200 transition hover:bg-white/20"
            >
              Later
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
