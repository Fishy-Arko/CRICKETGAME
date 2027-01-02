import React from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { AvatarSvg } from './AvatarSvg.jsx';

const PREVIEW_BG = {
  spider: 'from-red-700 to-blue-900 border-red-300/70',
  ironman: 'from-red-800 to-amber-600 border-yellow-300/70',
  thor: 'from-slate-900 to-sky-600 border-sky-300/70',
  scarlet: 'from-rose-950 to-fuchsia-800 border-pink-300/70',
  hulk: 'from-emerald-800 to-purple-900 border-lime-300/70',
  antman: 'from-slate-950 to-cyan-800 border-cyan-300/70',
  captain: 'from-blue-900 to-amber-500 border-yellow-200/70',
  panther: 'from-zinc-950 to-purple-800 border-purple-300/70',
};

/**
 * Announcement popup introducing the Marvel Edition hero specialist cards.
 * Shown every time the website opens before New Year & Review popups.
 */
export function MarvelPopupModal({ cards = [], onCheckItOut, onClose }) {
  const marvelCards = cards
    .filter((c) => c.isMarvelEdition)
    .sort((a, b) => {
      const priority = ['spider', 'ironman', 'thor', 'scarlet'];
      const ia = priority.indexOf(a.marvelTheme);
      const ib = priority.indexOf(b.marvelTheme);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return b.overall - a.overall;
    })
    .slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-[76] flex items-center justify-center bg-slate-950/82 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="marvel-popup-title"
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-[520px] flex-col justify-between overflow-hidden overflow-y-auto rounded-3xl border-2 border-red-400/85 bg-gradient-to-br from-slate-950 via-red-950 to-blue-950 p-5 text-center shadow-[0_0_65px_rgba(239,68,68,0.45)] sm:min-h-[420px] sm:p-6">
        {/* Subtle spiderweb corner accent */}
        <svg viewBox="0 0 120 120" className="pointer-events-none absolute -left-4 -top-4 h-28 w-28 opacity-20" aria-hidden="true">
          <g stroke="#fff" strokeWidth="1.5" fill="none">
            <line x1="0" y1="0" x2="120" y2="120" />
            <line x1="0" y1="0" x2="120" y2="50" />
            <line x1="0" y1="0" x2="50" y2="120" />
            <circle cx="0" cy="0" r="35" />
            <circle cx="0" cy="0" r="68" />
            <circle cx="0" cy="0" r="102" />
          </g>
        </svg>

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Marvel popup"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-1 flex-col justify-center">
        {/* Badge */}
        <div className="flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/50 bg-red-600 px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-white shadow-lg">
          <Sparkles className="h-3.5 w-3.5 text-yellow-200" />
          MARVEL EDITION DROP
        </span>
        </div>

        {/* Title */}
        <h2
          id="marvel-popup-title"
          className="mt-3 font-display text-2xl font-black leading-tight text-white sm:text-3xl"
        >
          <span className="bg-gradient-to-r from-red-300 via-yellow-200 to-sky-300 bg-clip-text text-transparent">
            Marvel Edition
          </span>{' '}
          Cards Are Here!
        </h2>
        <p className="mx-auto mt-1.5 max-w-sm text-xs font-medium leading-relaxed text-slate-100/90 sm:text-sm">
          8 superhero specialists with custom hero card art just landed in the Shop — rated{' '}
          <strong className="text-yellow-300">92–95 OVR</strong>!
        </p>

        {/* Specialist breakdown pills */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-black uppercase">
          <span className="rounded-full border border-amber-300/40 bg-amber-400/20 px-2.5 py-1 text-amber-200">
            4 Batters • 98–99 BAT
          </span>
          <span className="rounded-full border border-sky-300/40 bg-sky-500/20 px-2.5 py-1 text-sky-200">
            2 Pacers • 98–99 BOWL
          </span>
          <span className="rounded-full border border-pink-300/40 bg-pink-500/20 px-2.5 py-1 text-pink-200">
            2 Spinners • 98–99 BOWL
          </span>
        </div>

        {/* Hero preview cards */}
        {marvelCards.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {marvelCards.map((c) => (
              <div
                key={c.id}
                className={`flex flex-col items-center rounded-2xl border bg-gradient-to-br p-2 shadow-inner ${PREVIEW_BG[c.marvelTheme] || 'from-red-800 to-slate-900 border-red-300/60'}`}
              >
                <span className="mb-1 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] font-black text-white shadow">
                  {c.overall} OVR
                </span>
                <AvatarSvg config={c.avatarConfig} gender={c.gender} size={42} />
                <div className="mt-1 line-clamp-2 w-full text-[9px] font-black leading-tight text-white">
                  {c.name}
                </div>
                <div className="mt-0.5 text-[8px] font-bold uppercase text-yellow-200">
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
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-500 via-rose-500 to-amber-400 py-3 font-display text-sm font-black text-white shadow-xl transition hover:brightness-110 active:scale-[0.98]"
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
