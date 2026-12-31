import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

/**
 * Full-screen cinematic opening splash animation revealing:
 *   CRICKET : CLASSROOM EDITION
 * Auto-advances smoothly into the Team Name & Mode setup screen.
 */
export function IntroSplash({ onFinish }) {
  const [stage, setStage] = useState(0); // 0=zoom in, 1=subtitle reveal, 2=fade out

  useEffect(() => {
    const t1 = setTimeout(() => setStage(1), 520);
    const t2 = setTimeout(() => setStage(2), 2350);
    const t3 = setTimeout(() => onFinish(), 2900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onFinish]);

  return (
    <div
      onClick={onFinish}
      className={`fixed inset-0 z-[100] flex cursor-pointer items-center justify-center overflow-hidden bg-slate-950 transition-opacity duration-500 ${
        stage === 2 ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Dramatic classroom chalk & floodlight radial glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.22)_0%,rgba(16,185,129,0.14)_35%,rgba(2,6,23,0.98)_76%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />

      {/* Animated cricket ball streak */}
      <div
        className={`pointer-events-none absolute h-3 w-48 rounded-full bg-gradient-to-r from-transparent via-amber-300 to-rose-500 blur-[1px] transition-all duration-700 ${
          stage >= 1 ? 'translate-x-[65vw] opacity-0' : '-translate-x-[65vw] opacity-95'
        }`}
        style={{ top: '42%' }}
      />

      <div className="relative z-10 px-6 text-center">
        <div
          className={`inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/10 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-amber-300 transition-all duration-700 ${
            stage >= 0 ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Recess Championship
        </div>

        <h1
          className={`mt-4 font-display text-5xl font-black tracking-tight text-white drop-shadow-[0_10px_40px_rgba(250,204,21,0.35)] transition-all duration-700 sm:text-7xl md:text-8xl ${
            stage >= 0 ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
          }`}
        >
          <span className="bg-gradient-to-b from-white via-amber-100 to-amber-400 bg-clip-text text-transparent">
            CRICKET
          </span>
        </h1>

        <div
          className={`chalk-text mt-2 text-2xl font-bold tracking-[0.18em] text-emerald-300 transition-all duration-700 sm:text-4xl ${
            stage >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
          }`}
        >
          : CLASSROOM EDITION
        </div>

        <div
          className={`mx-auto mt-6 h-1 rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-purple-500 transition-all duration-1000 ${
            stage >= 1 ? 'w-56 opacity-100' : 'w-0 opacity-0'
          }`}
        />

        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-400">
          Tap anywhere to skip
        </p>
      </div>
    </div>
  );
}
