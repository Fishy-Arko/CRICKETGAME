import React, { useEffect, useState } from 'react';
import { Award, Crown, Sparkles, ArrowRight } from 'lucide-react';
import { AvatarSvg } from './AvatarSvg.jsx';

/**
 * Dramatic full-screen Man of the Match reveal animation played when a match completes.
 * Smoothly transitions into the full Match Result & Scorecard screen after ~4.5s (or on tap).
 */
export function ManOfTheMatchOverlay({ match, onContinue }) {
  const [stage, setStage] = useState(0);
  const mvp = match?.result?.mvp;

  useEffect(() => {
    const t1 = setTimeout(() => setStage(1), 350);
    const t2 = setTimeout(() => setStage(2), 950);
    const t3 = setTimeout(() => onContinue?.(), 4700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onContinue]);

  if (!mvp) return null;

  const isGod = Boolean(mvp.isGodarko);
  const isShreyan = Boolean(mvp.isShreyanLegend);

  return (
    <div
      onClick={onContinue}
      className="fixed inset-0 z-[65] flex cursor-pointer items-center justify-center overflow-y-auto bg-slate-950/92 p-3 backdrop-blur-md sm:p-4"
    >
      {/* Rotating stadium golden light burst */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            'conic-gradient(from 0deg at 50% 50%, rgba(250,204,21,0.35) 0deg, transparent 28deg, rgba(168,85,247,0.28) 90deg, transparent 120deg, rgba(250,204,21,0.35) 180deg, transparent 210deg, rgba(16,185,129,0.28) 270deg, transparent 300deg, rgba(250,204,21,0.35) 360deg)',
          animation: 'spin 18s linear infinite',
        }}
      />

      {/* Decorative sparkle dots */}
      <div className="pointer-events-none absolute inset-0">
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            className="absolute h-2 w-2 rounded-full animate-pulse"
            style={{
              left: `${(i * 19 + 7) % 94}%`,
              top: `${(i * 29 + 11) % 88}%`,
              backgroundColor: i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#d946ef' : '#34d399',
              animationDelay: `${(i % 5) * 0.25}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border border-yellow-300/60 bg-amber-500/20 px-4 py-1 text-[11px] font-black uppercase tracking-[0.26em] text-yellow-200 transition-all duration-700 ${
            stage >= 0 ? 'translate-y-0 opacity-100' : '-translate-y-6 opacity-0'
          }`}
        >
          <Award className="h-4 w-4 text-yellow-300" />
          Man of the Match
        </div>

        {/* Hero portrait with glowing halo */}
        <div
          className={`relative mt-5 transition-all duration-700 ${
            stage >= 1 ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
          }`}
        >
          <div
            className={`animate-bounce rounded-full p-2 shadow-[0_0_65px_rgba(250,204,21,0.65)] ${
              isGod
                ? 'godarko-foil'
                : isShreyan
                  ? 'bg-gradient-to-br from-emerald-400 via-teal-500 to-amber-300'
                  : 'bg-gradient-to-br from-amber-300 via-yellow-500 to-orange-500'
            }`}
          >
            <AvatarSvg config={mvp.avatarConfig} gender={mvp.gender} isGodarko={isGod} size={136} />
          </div>
          {(isGod || isShreyan || mvp.rarity === 'Legendary') && (
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-yellow-300 px-3 py-0.5 text-[10px] font-black uppercase text-purple-950 shadow-lg">
              <Crown className="h-3 w-3" /> LEGEND
            </span>
          )}
        </div>

        {/* Name & team */}
        <div
          className={`mt-6 transition-all duration-700 ${
            stage >= 2 ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
          }`}
        >
          <h2 className="font-display text-4xl font-black tracking-tight text-white drop-shadow-[0_6px_26px_rgba(0,0,0,0.75)] sm:text-5xl">
            {mvp.name}
          </h2>
          {mvp.teamName && (
            <p className="mt-1 text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300">
              {mvp.teamName} • {mvp.role}
            </p>
          )}

          <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border-2 border-yellow-300/70 bg-slate-900/90 px-6 py-3 shadow-2xl">
            <Sparkles className="h-5 w-5 text-yellow-300" />
            <div className="text-left">
              <div className="font-display text-2xl font-black leading-none text-yellow-300">
                {mvp.stat}
              </div>
              {mvp.headline && (
                <div className="text-[11px] font-semibold text-slate-300">{mvp.headline}</div>
              )}
            </div>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-white/25"
            >
              View Result &amp; Scorecard
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
