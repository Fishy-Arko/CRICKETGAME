import React from 'react';

/**
 * Chalkboard-styled SVG Run Worm & Over-by-Over Manhattan Bar Chart
 * comparing Innings 1 vs Innings 2 inside the Full Scorecard.
 */
export function MatchGraphs({ match }) {
  const summaries = (match?.inningsSummaries || []).filter(Boolean);
  if (summaries.length === 0) return null;

  const overSeries = summaries.map((s) => {
    let cum = 0;
    const pts = [];
    (s.oversHistory || []).forEach((ov, i) => {
      const runs = ov.reduce((sum, b) => sum + (b.runs || 0), 0);
      const wkts = ov.filter((b) => b.isWicket).length;
      cum += runs;
      pts.push({ over: i + 1, runs, wkts, cum });
    });
    return { name: s.battingTeamName, pts };
  });

  const maxOvers = Math.max(1, ...overSeries.map((s) => s.pts.length));
  const maxCum = Math.max(10, ...overSeries.flatMap((s) => s.pts.map((p) => p.cum)));
  const maxOverRuns = Math.max(6, ...overSeries.flatMap((s) => s.pts.map((p) => p.runs)));

  const W = 360;
  const H = 135;
  const PAD = 26;
  const xAt = (ov) => PAD + (ov / maxOvers) * (W - PAD * 1.6);
  const yAt = (val, max) => H - PAD - (val / max) * (H - PAD * 1.7);
  const colors = ['#facc15', '#38bdf8'];

  return (
    <div className="space-y-3">
      {/* Cumulative Run Worm */}
      <div className="rounded-xl border border-emerald-400/25 bg-[#122b20] p-3">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
          <span className="text-emerald-200">Chalkboard Run Worm</span>
          <div className="flex gap-3">
            {overSeries.map((s, idx) => (
              <span key={idx} className="inline-flex items-center gap-1" style={{ color: colors[idx % 2] }}>
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[idx % 2] }} />
                {s.name}
              </span>
            ))}
          </div>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          {/* Axes */}
          <line x1={PAD} y1={10} x2={PAD} y2={H - PAD} stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
          <line x1={PAD} y1={H - PAD} x2={W - 12} y2={H - PAD} stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
          {[0.5, 1].map((f) => (
            <line
              key={f}
              x1={PAD}
              y1={yAt(maxCum * f, maxCum)}
              x2={W - 12}
              y2={yAt(maxCum * f, maxCum)}
              stroke="rgba(255,255,255,0.1)"
              strokeDasharray="4 4"
            />
          ))}

          {overSeries.map((s, idx) => {
            const path = [`M ${xAt(0)} ${yAt(0, maxCum)}`, ...s.pts.map((p) => `L ${xAt(p.over)} ${yAt(p.cum, maxCum)}`)].join(' ');
            const stroke = colors[idx % 2];
            return (
              <g key={idx}>
                <path d={path} fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                {s.pts.map((p) => (
                  <g key={p.over}>
                    <circle cx={xAt(p.over)} cy={yAt(p.cum, maxCum)} r="3.5" fill={stroke} />
                    {p.wkts > 0 && (
                      <circle cx={xAt(p.over)} cy={yAt(p.cum, maxCum)} r="6" fill="none" stroke="#f43f5e" strokeWidth="2" />
                    )}
                  </g>
                ))}
              </g>
            );
          })}

          {Array.from({ length: maxOvers }, (_, i) => (
            <text
              key={i}
              x={xAt(i + 1)}
              y={H - 8}
              textAnchor="middle"
              fontSize="9"
              fill="rgba(255,255,255,0.6)"
            >
              O{i + 1}
            </text>
          ))}
        </svg>
      </div>

      {/* Manhattan Over-by-Over Bars */}
      <div className="rounded-xl border border-white/10 bg-black/35 p-3">
        <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-amber-200">
          Runs Per Over (Manhattan)
        </div>
        <div className="flex items-end gap-1.5 overflow-x-auto pb-1" style={{ minHeight: 74 }}>
          {Array.from({ length: maxOvers }, (_, i) => (
            <div key={i} className="flex min-w-[28px] flex-1 flex-col items-center gap-0.5">
              <div className="flex h-14 w-full items-end justify-center gap-0.5">
                {overSeries.map((s, si) => {
                  const pt = s.pts[i];
                  const h = pt ? Math.max(4, Math.round((pt.runs / maxOverRuns) * 52)) : 0;
                  return (
                    <div
                      key={si}
                      title={`${s.name} O${i + 1}: ${pt?.runs ?? 0}r${pt?.wkts ? ` (${pt.wkts}W)` : ''}`}
                      className="relative w-2.5 rounded-t"
                      style={{ height: h, backgroundColor: colors[si % 2] }}
                    >
                      {pt?.wkts > 0 && (
                        <span className="absolute -top-2 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-rose-500" />
                      )}
                    </div>
                  );
                })}
              </div>
              <span className="text-[9px] font-bold text-slate-400">O{i + 1}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
