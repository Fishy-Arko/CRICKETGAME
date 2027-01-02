import React from 'react';
import { Coins, Crown, Sparkles } from 'lucide-react';

/**
 * Heavenly golden popup displayed whenever Admin Arko blesses a player with Chalk Coins!
 */
export function AdminBlessingModal({ gifts = [], onClaim }) {
  if (!gifts || gifts.length === 0) return null;
  const totalCoins = gifts.reduce((sum, g) => sum + Number(g.amount || 0), 0);
  const notes = gifts.map((g) => g.note).filter(Boolean);
  const sender = String(gifts[gifts.length - 1]?.from || 'ADMIN ARKO').trim().toUpperCase();

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blessing-title"
    >
      <div className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-yellow-300 bg-gradient-to-br from-amber-700 via-yellow-600 to-purple-900 p-6 text-center shadow-[0_0_80px_rgba(250,204,21,0.55)]">
        <div className="pointer-events-none absolute left-6 top-6 h-2.5 w-2.5 animate-ping rounded-full bg-yellow-200" />
        <div className="pointer-events-none absolute right-6 top-10 h-2 w-2 animate-pulse rounded-full bg-white" />

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-yellow-200 bg-slate-950/60 shadow-2xl">
          <Crown className="h-9 w-9 text-yellow-300" />
        </div>

        <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-black/40 px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-yellow-200">
          <Sparkles className="h-3.5 w-3.5" />
          Royal Classroom Blessing
        </span>

        <h2
          id="blessing-title"
          className="mt-2 font-display text-2xl font-black leading-tight text-white drop-shadow sm:text-3xl"
        >
          {sender} HAS BLESSED YOU!
        </h2>

        <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border-2 border-yellow-200 bg-slate-950/75 px-5 py-3 shadow-inner">
          <Coins className="h-7 w-7 text-yellow-300" />
          <span className="font-display text-3xl font-black text-yellow-300">
            +{totalCoins.toLocaleString()}
          </span>
          <span className="text-xs font-extrabold uppercase text-amber-100">
            Chalk Coins
          </span>
        </div>

        {notes.length > 0 && (
          <div className="mt-3 rounded-xl border border-yellow-200/35 bg-black/35 px-3.5 py-2 text-xs font-semibold italic text-yellow-100">
            “{notes[notes.length - 1]}”
          </div>
        )}

        <button
          type="button"
          onClick={onClaim}
          className="mt-5 w-full rounded-2xl bg-yellow-300 py-3 font-display text-base font-black text-purple-950 shadow-xl transition hover:bg-yellow-200 active:scale-[0.98]"
        >
          🙏 Claim Blessing!
        </button>
      </div>
    </div>
  );
}
