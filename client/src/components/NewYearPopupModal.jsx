import React from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { AvatarSvg } from './AvatarSvg.jsx';

/**
 * One-time festive announcement popup introducing the Happy New Year 2027 Edition cards.
 * Responsive across desktop, portrait mobile, and short landscape mobile screens.
 */
export function NewYearPopupModal({ cards = [], onCheckItOut, onClose }) {
  const nyCards = cards
    .filter((c) => c.isNewYearEdition)
    .sort((a, b) => b.overall - a.overall)
    .slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ny27-popup-title"
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-[520px] flex-col justify-between overflow-hidden overflow-y-auto rounded-3xl border-2 border-yellow-300/80 bg-gradient-to-br from-slate-950 via-indigo-950 to-amber-900/90 p-5 text-center shadow-[0_0_60px_rgba(253,224,71,0.35)] sm:min-h-[420px] sm:p-6">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Subtle decorative confetti sparkles */}
        <div className="pointer-events-none absolute left-5 top-5 h-2 w-2 animate-pulse rounded-full bg-yellow-300" />
        <div className="pointer-events-none absolute right-14 top-8 h-1.5 w-1.5 animate-ping rounded-full bg-amber-300" />
        <div className="pointer-events-none absolute bottom-10 left-8 h-2 w-2 animate-pulse rounded-full bg-fuchsia-300" />

        <div className="flex flex-1 flex-col justify-center">
        {/* Badge */}
        <div className="flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-yellow-300/60 bg-yellow-300/20 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-yellow-200">
          <Sparkles className="h-3.5 w-3.5 text-yellow-300" />
          Limited Edition Drop
        </span>
        </div>

        {/* Title */}
        <h2
          id="ny27-popup-title"
          className="mt-3 font-display text-2xl font-black leading-tight text-white sm:text-3xl"
        >
          Happy New Year{' '}
          <span className="bg-gradient-to-r from-yellow-200 via-amber-300 to-yellow-400 bg-clip-text text-transparent">
            2027 Cards
          </span>{' '}
          Are Here!
        </h2>
        <p className="mx-auto mt-1.5 max-w-sm text-xs font-medium leading-relaxed text-amber-100/90 sm:text-sm">
          8 brand-new specialist Legends just dropped in the Shop — rated{' '}
          <strong className="text-yellow-300">90–95 OVR</strong> with elite fielding!
        </p>

        {/* Specialist breakdown pills */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-black uppercase">
          <span className="rounded-full border border-amber-300/40 bg-amber-400/20 px-2.5 py-1 text-amber-200">
            4 Batters • 98–99 BAT
          </span>
          <span className="rounded-full border border-orange-300/40 bg-orange-500/20 px-2.5 py-1 text-orange-200">
            2 Pacers • 98–99 BOWL
          </span>
          <span className="rounded-full border border-purple-300/40 bg-purple-500/20 px-2.5 py-1 text-purple-200">
            2 Spinners • 98–99 BOWL
          </span>
        </div>

        {/* Mini preview cards */}
        {nyCards.length > 0 && (
          <div className="mt-4 grid grid-cols-4 gap-2">
            {nyCards.map((c) => (
              <div
                key={c.id}
                className="flex flex-col items-center rounded-2xl border border-yellow-300/45 bg-black/35 p-2 shadow-inner"
              >
                <span className="mb-1 rounded-full bg-yellow-300 px-1.5 py-0.2 text-[9px] font-black text-indigo-950">
                  {c.overall}
                </span>
                <AvatarSvg config={c.avatarConfig} gender={c.gender} size={44} />
                <div className="mt-1 w-full truncate text-[9px] font-extrabold text-white">
                  {c.name.split(' ')[0]}
                </div>
                <div className="text-[8px] font-bold uppercase text-amber-300">
                  {c.role === 'Batsman' ? 'BAT' : c.bowlingStyle === 'spin' ? 'SPIN' : 'PACE'}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onCheckItOut}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 py-3 font-display text-sm font-black text-slate-950 shadow-xl transition hover:brightness-110 active:scale-[0.98]"
          >
            Check It Out in Shop
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-white/15 bg-white/10 px-5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-white/20"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
