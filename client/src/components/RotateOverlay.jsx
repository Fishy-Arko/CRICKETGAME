import React, { useEffect, useState } from 'react';
import { Maximize2, Smartphone } from 'lucide-react';

/**
 * Encourages mobile players held vertically to rotate to Landscape (horizontal)
 * for a full stadium-wide classroom view and smoother gameplay!
 * Includes a one-tap Fullscreen Landscape trigger + Dismiss option.
 */
export function RotateOverlay() {
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('cricket_pref_orientation') === 'portrait');

  useEffect(() => {
    const check = () => {
      const w = window.innerWidth || 0;
      const h = window.innerHeight || 0;
      const isTouch = window.matchMedia?.('(pointer: coarse)').matches || w < 900;
      if (localStorage.getItem('cricket_pref_orientation') === 'portrait') {
        setShow(false);
        return;
      }
      setShow(isTouch && w > 0 && w < 820 && h > w);
    };
    const onPrefChange = () => {
      const pref = localStorage.getItem('cricket_pref_orientation');
      setDismissed(pref === 'portrait');
      check();
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    window.addEventListener('cricket-orientation-pref', onPrefChange);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
      window.removeEventListener('cricket-orientation-pref', onPrefChange);
    };
  }, []);

  const enterLandscape = async () => {
    try {
      const el = document.documentElement;
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      if (window.screen?.orientation?.lock) {
        await window.screen.orientation.lock('landscape');
      }
    } catch {
      // iOS Safari may block programmatic orientation lock; user can rotate manually
    }
  };

  if (!show || dismissed) return null;

  return (
    <div className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-slate-950/96 p-6 text-center backdrop-blur-sm">
      <div className="relative mb-5 flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-amber-400/60 bg-amber-500/15 shadow-[0_0_40px_rgba(250,204,21,0.25)]">
        <Smartphone className="h-12 w-12 text-amber-300 transition-transform" style={{ animation: 'rotate-hint 2.2s ease-in-out infinite' }} />
      </div>
      <h2 className="font-display text-2xl font-black text-white">
        Rotate Your Phone Horizontal
      </h2>
      <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-300">
        <strong className="text-amber-300">CRICKET: Classroom Edition</strong> looks wider, cleaner, and runs much smoother in <strong>Landscape Mode</strong>!
      </p>

      <div className="mt-5 flex w-full max-w-xs flex-col gap-2.5">
        <button
          type="button"
          onClick={enterLandscape}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 py-3 font-display text-sm font-black text-slate-950 shadow-xl"
        >
          <Maximize2 className="h-4 w-4" />
          Go Fullscreen Landscape
        </button>
        <button
          type="button"
          onClick={() => {
            localStorage.setItem('cricket_pref_orientation', 'portrait');
            setDismissed(true);
          }}
          className="rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-bold text-slate-300 hover:bg-white/10"
        >
          Continue in Portrait
        </button>
      </div>
    </div>
  );
}
