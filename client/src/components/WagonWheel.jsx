import React, { useState } from 'react';

const COLOR_MAP = {
  six: '#e879f9',
  four: '#facc15',
  wicket: '#f43f5e',
  run: '#38bdf8',
  dot: '#94a3b8',
};

/**
 * Interactive Classroom Wagon Wheel plotting every ball's ray across
 * the circular classroom boundary, desks, and breakable windows.
 */
export function WagonWheel({ innings }) {
  const [filter, setFilter] = useState('all'); // all | 6 | 4 | W
  const balls = (innings?.oversHistory || []).flat();
  if (balls.length === 0) return null;

  const filtered = balls.filter((b) => {
    if (b.isExtra) return false;
    if (filter === '6') return !b.isWicket && b.runs >= 6;
    if (filter === '4') return !b.isWicket && b.runs === 4;
    if (filter === 'W') return b.isWicket;
    return true;
  });

  const cx = 110;
  const cy = 110;
  const R = 86;

  return (
    <div className="rounded-xl border border-amber-300/25 bg-[#10281d] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
          Classroom Wagon Wheel
        </span>
        <div className="flex gap-1">
          {[
            { id: 'all', label: 'All' },
            { id: '6', label: '6s' },
            { id: '4', label: '4s' },
            { id: 'W', label: 'Wkts' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-md px-2 py-0.5 text-[9px] font-extrabold transition ${
                filter === f.id ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-around">
        <svg viewBox="0 0 220 220" className="h-44 w-44 shrink-0">
          {/* Outer classroom circle */}
          <circle cx={cx} cy={cy} r={R} fill="#143828" stroke="#facc15" strokeWidth="2.5" strokeDasharray="5 4" />
          <circle cx={cx} cy={cy} r={R * 0.56} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          {/* Pitch strip */}
          <rect x={cx - 7} y={cy - 22} width="14" height="44" rx="2" fill="#d4be92" opacity="0.9" />
          {/* Desk/Window landmarks */}
          <text x={cx} y="14" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="bold">BLACKBOARD</text>
          <text x={cx} y="213" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="bold">BACK DESKS</text>
          <text x="12" y={cy + 3} textAnchor="middle" fill="#7dd3fc" fontSize="7" fontWeight="bold" transform={`rotate(-90 12 ${cy})`}>WINDOWS</text>
          <text x="208" y={cy + 3} textAnchor="middle" fill="#fcd34d" fontSize="7" fontWeight="bold" transform={`rotate(90 208 ${cy})`}>DOOR</text>

          {/* Shot rays */}
          {filtered.map((b, i) => {
            const deg = Number.isFinite(b.shotAngle) ? b.shotAngle : (i * 47 + 23) % 360;
            const rad = (deg * Math.PI) / 180;
            const len = b.isWicket
              ? R * 0.42
              : b.runs >= 6
                ? R * 0.99
                : b.runs === 4
                  ? R * 0.88
                  : b.runs === 2
                    ? R * 0.62
                    : b.runs === 1
                      ? R * 0.42
                      : R * 0.16;
            const x2 = cx + Math.cos(rad) * len;
            const y2 = cy + Math.sin(rad) * len;
            const col = b.isWicket
              ? COLOR_MAP.wicket
              : b.runs >= 6
                ? COLOR_MAP.six
                : b.runs === 4
                  ? COLOR_MAP.four
                  : b.runs > 0
                    ? COLOR_MAP.run
                    : COLOR_MAP.dot;
            return (
              <g key={i}>
                <line x1={cx} y1={cy} x2={x2} y2={y2} stroke={col} strokeWidth={b.runs >= 4 || b.isWicket ? '2.2' : '1.3'} opacity="0.85" />
                <circle cx={x2} cy={y2} r={b.runs >= 4 || b.isWicket ? '3.4' : '2.1'} fill={col} />
              </g>
            );
          })}
          <circle cx={cx} cy={cy} r="3.5" fill="#fff" />
        </svg>

        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] font-bold">
          <span className="inline-flex items-center gap-1.5 text-fuchsia-300"><span className="h-2.5 w-2.5 rounded-full bg-fuchsia-400" />Six (6)</span>
          <span className="inline-flex items-center gap-1.5 text-amber-300"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" />Four (4)</span>
          <span className="inline-flex items-center gap-1.5 text-sky-300"><span className="h-2.5 w-2.5 rounded-full bg-sky-400" />1s / 2s</span>
          <span className="inline-flex items-center gap-1.5 text-rose-300"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" />Wicket</span>
          <span className="col-span-2 mt-1 text-[9px] text-slate-400">
            Showing {filtered.length} legal shots from {innings.battingTeamName}.
          </span>
        </div>
      </div>
    </div>
  );
}
