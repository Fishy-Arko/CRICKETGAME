import React, { useState } from 'react';
import { ArrowRight, Play, RotateCcw, Sparkles, X } from 'lucide-react';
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
 * Players can tap ANY hero card right inside the popup to watch its
 * blackout-spotlight 3D entrance animation live on the classroom pitch!
 */
export function MarvelPopupModal({ cards = [], onCheckItOut, onPreviewHero, onClose }) {
  const [showAll, setShowAll] = useState(false);
  const [previewSide, setPreviewSide] = useState('bat'); // 'bat' | 'bowl'
  const [previewingCard, setPreviewingCard] = useState(null);

  const allMarvelCards = cards
    .filter((c) => c.isMarvelEdition)
    .sort((a, b) => {
      const priority = ['spider', 'ironman', 'thor', 'scarlet', 'hulk', 'antman', 'captain', 'panther'];
      const ia = priority.indexOf(a.marvelTheme);
      const ib = priority.indexOf(b.marvelTheme);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return b.overall - a.overall;
    });

  const shownCards = showAll ? allMarvelCards : allMarvelCards.slice(0, 4);

  const handleWatch = (card, sideOverride = null) => {
    const side = sideOverride || previewSide;
    setPreviewSide(side);
    setPreviewingCard(card);
    onPreviewHero?.(card, side);
  };

  const handleBackToPopup = () => {
    setPreviewingCard(null);
    onPreviewHero?.(null);
  };

  const handleNextHero = () => {
    if (!allMarvelCards.length || !previewingCard) return;
    const idx = allMarvelCards.findIndex((c) => c.id === previewingCard.id);
    const next = allMarvelCards[(idx + 1) % allMarvelCards.length];
    handleWatch(next, previewSide);
  };

  // Floating minimal bar while the blackout spotlight animation plays live on the 3D pitch!
  if (previewingCard) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[90] flex justify-center px-3">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-red-400/80 bg-slate-950/92 px-4 py-2.5 shadow-[0_0_40px_rgba(239,68,68,0.5)]">
          <div className="text-left">
            <div className="text-[9px] font-black uppercase tracking-widest text-red-300">
              {previewSide === 'bowl' ? 'Bowling Entry Spotlight' : 'Batting Entry Spotlight'}
            </div>
            <div className="font-display text-sm font-black text-white">
              {previewingCard.name}
            </div>
          </div>
          <div className="flex items-center gap-0.5 rounded-xl bg-black/55 p-0.5 text-[10px] font-black uppercase">
            {['bat', 'bowl'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleWatch(previewingCard, s)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  previewSide === s ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {s === 'bat' ? 'Bat' : 'Bowl'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => handleWatch(previewingCard, previewSide)}
            className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 transition hover:brightness-110 active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay
          </button>
          <button
            type="button"
            onClick={handleNextHero}
            className="inline-flex items-center gap-1 rounded-xl bg-red-500 px-3 py-1.5 text-xs font-black text-white transition hover:brightness-110 active:scale-95"
          >
            Next
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleBackToPopup}
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-white/20"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[76] flex items-center justify-center bg-slate-950/88 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="marvel-popup-title"
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-[520px] flex-col justify-between overflow-hidden overflow-y-auto rounded-3xl border-2 border-red-400/85 bg-gradient-to-br from-slate-950 via-red-950 to-blue-950 p-5 text-center shadow-[0_0_50px_rgba(239,68,68,0.4)] sm:min-h-[420px] sm:p-6">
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
          <p className="mx-auto mt-1 max-w-sm text-xs font-medium leading-relaxed text-slate-100/90">
            All 8 heroes get <strong className="text-yellow-300">Batting &amp; Bowling</strong> spotlight entries! Pick a mode &amp; tap any card below.
          </p>

          {/* Batting / Bowling Animation Toggle */}
          <div className="mx-auto mt-2.5 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 p-1 text-[10px] font-black uppercase tracking-wider">
            {[
              { id: 'bat', label: 'Batting Entry' },
              { id: 'bowl', label: 'Bowling Entry' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreviewSide(opt.id)}
                className={`rounded-full px-3 py-1 transition ${
                  previewSide === opt.id
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Hero preview cards (clickable to watch entrance animations!) */}
          {shownCards.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {shownCards.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleWatch(c)}
                  className={`group relative flex flex-col items-center rounded-2xl border bg-gradient-to-br p-2 text-center shadow-inner transition hover:-translate-y-0.5 hover:border-yellow-200 active:scale-95 ${PREVIEW_BG[c.marvelTheme] || 'from-red-800 to-slate-900 border-red-300/60'}`}
                >
                  <span className="mb-1 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] font-black text-white shadow">
                    {c.overall} OVR
                  </span>
                  <AvatarSvg config={c.avatarConfig} gender={c.gender} size={40} />
                  <div className="mt-1 line-clamp-2 w-full text-[9px] font-black leading-tight text-white">
                    {c.name}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-0.5 rounded-full bg-black/50 px-1.5 py-0.5 text-[8px] font-black uppercase text-yellow-200">
                    <Play className="h-2.5 w-2.5 fill-current" />
                    {previewSide === 'bowl' ? 'Bowl' : 'Bat'}
                  </div>
                </button>
              ))}
            </div>
          )}

          {allMarvelCards.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="mx-auto mt-2 text-[10px] font-black uppercase tracking-wider text-yellow-200 underline-offset-2 hover:underline"
            >
              {showAll ? 'Show Top 4' : `Show All ${allMarvelCards.length} Heroes (Watch Animations)`}
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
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
