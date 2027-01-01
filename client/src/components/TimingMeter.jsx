import React, { useEffect, useRef, useState } from 'react';
import { Target } from 'lucide-react';

/**
 * Skill-based timing bar for the batsman.
 * Oscillating marker sweeps across a red -> amber -> green sweet spot (center 0.5).
 */
export function TimingMeter({ active = true, value, onChange, locked = false, slowMode = false }) {
  const [cursor, setCursor] = useState(0.5);
  const dirRef = useRef(1);
  const posRef = useRef(0.5);

  useEffect(() => {
    if (!active || locked) return;
    let raf;
    let last = performance.now();
    const speed = slowMode ? 0.64 : 1.18;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      posRef.current += dirRef.current * dt * speed;
      if (posRef.current >= 1) {
        posRef.current = 1;
        dirRef.current = -1;
      } else if (posRef.current <= 0) {
        posRef.current = 0;
        dirRef.current = 1;
      }
      setCursor(posRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, locked, slowMode]);

  const displayed = locked ? value : cursor;
  const accuracy = 1 - Math.min(1, Math.abs(displayed - 0.5) * 2);
  const qualityLabel = accuracy >= 0.78 ? 'PERFECT!' : accuracy >= 0.45 ? 'GOOD' : 'EARLY/LATE';
  const qualityColor = accuracy >= 0.78 ? 'text-emerald-300' : accuracy >= 0.45 ? 'text-amber-300' : 'text-rose-300';

  return (
    <div className={`rounded-lg border px-2 py-1 sm:rounded-xl sm:px-3 sm:py-2 ${slowMode ? 'border-cyan-300/70 bg-cyan-950/50 shadow-[0_0_16px_rgba(34,211,238,0.28)]' : 'border-white/10 bg-black/45'}`}>
      <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider sm:text-[10px]">
        <span className="flex items-center gap-1 text-slate-300">
          <Target className={`h-2.5 w-2.5 sm:h-3 sm:w-3 ${slowMode ? 'text-cyan-300 animate-pulse' : 'text-amber-300'}`} />
          {slowMode ? 'Time Ext • Slow Bar' : `Timing ${locked ? '(Locked)' : '• Tap'}`}
        </span>
        <span className={qualityColor}>{qualityLabel}</span>
      </div>

      <button
        type="button"
        disabled={locked}
        onClick={() => onChange(Number(cursor.toFixed(2)))}
        className="relative mt-1 h-6 w-full overflow-hidden rounded-full border border-white/25"
        style={{
          background:
            'linear-gradient(90deg, #dc2626 0%, #f59e0b 28%, #22c55e 44%, #4ade80 50%, #22c55e 56%, #f59e0b 72%, #dc2626 100%)',
        }}
      >
        {/* Center sweet-spot notch */}
        <div className="absolute bottom-0 top-0 left-1/2 w-0.5 -translate-x-1/2 bg-white/90" />
        {/* Moving marker */}
        <div
          className="absolute bottom-0 top-0 w-2.5 -translate-x-1/2 rounded-full border-2 border-slate-950 bg-white shadow-[0_0_10px_#fff]"
          style={{ left: `${displayed * 100}%` }}
        />
      </button>
    </div>
  );
}
