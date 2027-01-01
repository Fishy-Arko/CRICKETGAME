import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Eye } from 'lucide-react';

/**
 * Animated Chalkboard Hawk-Eye Ball-Tracking DRS Replay Modal.
 * Reveals Pitching -> Impact -> Wickets -> Final Verdict step by step!
 */
export function DrsReviewModal({ tracking, onDone }) {
  const [step, setStep] = useState(0); // 0=drawing, 1=pitching, 2=impact, 3=wickets, 4=verdict

  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 650);
    const t2 = setTimeout(() => setStep(2), 1300);
    const t3 = setTimeout(() => setStep(3), 1950);
    const t4 = setTimeout(() => setStep(4), 2600);
    const t5 = setTimeout(() => onDone?.(), 4700);
    return () => [t1, t2, t3, t4, t5].forEach(clearTimeout);
  }, [onDone]);

  if (!tracking) return null;

  const isNotOut = Boolean(tracking.overturned);

  return (
    <div
      onClick={() => step >= 4 && onDone?.()}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/88 p-2 backdrop-blur-md sm:p-4"
    >
      <div className="max-h-[94dvh] w-full max-w-md animate-pop-in overflow-y-auto rounded-3xl border-4 border-amber-700/80 bg-[#143326] p-3.5 text-center shadow-[0_0_60px_rgba(0,0,0,0.85)] sm:p-5">
        <div className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-[0.24em] text-yellow-300">
          <Eye className="h-4 w-4 animate-pulse" />
          Chalkboard DRS • Ball Tracking
        </div>

        <div className="chalk-text mt-1 text-lg text-emerald-100">
          {tracking.batterName} vs {tracking.bowlerName} ({tracking.wicketType})
        </div>

        {/* Animated SVG Pitch Ball-Tracking Replay */}
        <div className="relative mx-auto mt-3 overflow-hidden rounded-2xl border-2 border-white/25 bg-[#0f291e] p-2">
          <svg viewBox="0 0 320 150" className="w-full">
            {/* Pitch strip */}
            <rect x="20" y="38" width="280" height="74" rx="6" fill="#214d38" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
            {/* Crease lines */}
            <line x1="65" y1="32" x2="65" y2="118" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
            <line x1="255" y1="32" x2="255" y2="118" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
            {/* 3 Stumps at batting end */}
            <rect x="262" y="54" width="6" height="42" rx="2" fill="#facc15" />
            <rect x="272" y="54" width="6" height="42" rx="2" fill="#facc15" />
            <rect x="282" y="54" width="6" height="42" rx="2" fill="#facc15" />

            {/* Ball trajectory path */}
            <path
              d={
                isNotOut
                  ? 'M 32 76 Q 150 96 276 26'
                  : 'M 32 72 Q 152 60 275 74'
              }
              fill="none"
              stroke={isNotOut ? '#4ade80' : '#f43f5e'}
              strokeWidth="5"
              strokeDasharray="340"
              strokeDashoffset={step === 0 ? '340' : '0'}
              style={{ transition: 'stroke-dashoffset 1.3s ease-out' }}
            />
            {/* Bounce marker */}
            <circle cx="155" cy={isNotOut ? '85' : '68'} r="8" fill="#fde047" opacity={step >= 1 ? 1 : 0} />
            {/* Impact marker */}
            <circle cx="215" cy={isNotOut ? '62' : '71'} r="9" fill="#38bdf8" stroke="#fff" strokeWidth="2" opacity={step >= 2 ? 1 : 0} />
            {/* Ball reaching stumps */}
            <circle cx="275" cy={isNotOut ? '26' : '74'} r="8" fill={isNotOut ? '#4ade80' : '#ef4444'} stroke="#fff" strokeWidth="2" opacity={step >= 3 ? 1 : 0} />
          </svg>
        </div>

        {/* Step-by-step DRS table */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[10px] font-black uppercase">
          <div className="rounded-xl bg-black/35 p-2">
            <div className="text-slate-300">Pitching</div>
            <div className={`mt-0.5 text-xs ${step >= 1 ? (isNotOut ? 'text-emerald-300' : 'text-rose-300') : 'text-slate-500'}`}>
              {step >= 1 ? tracking.pitching : '...'}
            </div>
          </div>
          <div className="rounded-xl bg-black/35 p-2">
            <div className="text-slate-300">Impact</div>
            <div className={`mt-0.5 text-xs ${step >= 2 ? (isNotOut ? 'text-emerald-300' : 'text-rose-300') : 'text-slate-500'}`}>
              {step >= 2 ? tracking.impact : '...'}
            </div>
          </div>
          <div className="rounded-xl bg-black/35 p-2">
            <div className="text-slate-300">Wickets</div>
            <div className={`mt-0.5 text-xs ${step >= 3 ? (isNotOut ? 'text-emerald-300' : 'text-rose-300') : 'text-slate-500'}`}>
              {step >= 3 ? (isNotOut ? 'MISSING' : 'HITTING') : '...'}
            </div>
          </div>
        </div>

        {/* Final Verdict Stamp */}
        <div className="mt-4 min-h-[68px] flex items-center justify-center">
          {step < 4 ? (
            <div className="chalk-text text-xl text-amber-200 animate-pulse">
              Third Umpire checking...
            </div>
          ) : (
            <div
              className={`inline-flex animate-pop-in items-center gap-2 rounded-2xl border-2 px-6 py-3 font-display text-3xl font-black shadow-2xl ${
                isNotOut
                  ? 'border-emerald-200 bg-emerald-500 text-slate-950'
                  : 'border-rose-200 bg-rose-600 text-white'
              }`}
            >
              {isNotOut ? <CheckCircle2 className="h-8 w-8" /> : <XCircle className="h-8 w-8" />}
              {tracking.verdict}!
            </div>
          )}
        </div>
        {step >= 4 && (
          <div className="mt-1 text-[11px] font-bold text-amber-200">
            {isNotOut ? 'Review Retained • Tap to continue' : 'Review Lost • Tap to continue'}
          </div>
        )}
      </div>
    </div>
  );
}
