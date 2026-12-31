import React, { useState } from 'react';
import { MatchGraphs } from './MatchGraphs.jsx';
import { WagonWheel } from './WagonWheel.jsx';

export function FullScorecard({ match }) {
  const summaries = (match?.inningsSummaries || []).filter(Boolean);
  const [tab, setTab] = useState(summaries.length > 1 ? 1 : 0);
  const inn = summaries[tab] || summaries[0];

  if (!inn) return <div className="p-4 text-center text-xs text-slate-400">No innings data yet.</div>;

  return (
    <div className="space-y-3 text-left text-xs text-slate-100">
      {/* Innings selector */}
      <div className="flex gap-2">
        {summaries.map((s, idx) => (
          <button
            key={idx}
            onClick={() => setTab(idx)}
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
              tab === idx
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            {s.battingTeamName}: {s.runs}/{s.wickets} ({s.overs})
          </button>
        ))}
      </div>

      {/* Batting Table */}
      <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/35">
        <table className="w-full min-w-[360px]">
          <thead className="bg-white/10 text-[10px] uppercase tracking-wider text-slate-300">
            <tr>
              <th className="px-3 py-2 text-left">Batter</th>
              <th className="px-2 py-2 text-right">R</th>
              <th className="px-2 py-2 text-right">B</th>
              <th className="px-2 py-2 text-right">4s</th>
              <th className="px-2 py-2 text-right">6s</th>
              <th className="px-3 py-2 text-right">SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {inn.battingStats.map((b) => {
              const sr = b.balls > 0 ? Math.round((b.runs / b.balls) * 100) : 0;
              return (
                <tr key={b.id}>
                  <td className="px-3 py-1.5">
                    <div className="font-bold text-white">{b.name}</div>
                    <div className="text-[10px] text-slate-400">{b.dismissal}</div>
                  </td>
                  <td className="px-2 py-1.5 text-right font-extrabold text-amber-300">{b.runs}</td>
                  <td className="px-2 py-1.5 text-right text-slate-300">{b.balls}</td>
                  <td className="px-2 py-1.5 text-right text-slate-300">{b.fours}</td>
                  <td className="px-2 py-1.5 text-right text-fuchsia-300">{b.sixes}</td>
                  <td className="px-3 py-1.5 text-right text-slate-300">{sr}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Extras */}
      <div className="flex justify-between rounded-lg bg-white/5 px-3 py-1.5 text-[11px] text-slate-300">
        <span>Extras: {inn.extras.total} (W {inn.extras.wides}, NB {inn.extras.noBalls})</span>
        <span className="font-bold text-amber-300">Total: {inn.runs}/{inn.wickets} ({inn.overs} ov)</span>
      </div>

      {/* Bowling Table */}
      <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/35">
        <table className="w-full min-w-[340px]">
          <thead className="bg-white/10 text-[10px] uppercase tracking-wider text-slate-300">
            <tr>
              <th className="px-3 py-2 text-left">Bowler</th>
              <th className="px-2 py-2 text-right">O</th>
              <th className="px-2 py-2 text-right">R</th>
              <th className="px-2 py-2 text-right">W</th>
              <th className="px-3 py-2 text-right">ECO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {inn.bowlingStats.map((bw) => {
              const ov = `${Math.floor(bw.balls / 6)}.${bw.balls % 6}`;
              const eco = bw.balls > 0 ? ((bw.runsConceded / bw.balls) * 6).toFixed(1) : '0.0';
              return (
                <tr key={bw.id}>
                  <td className="px-3 py-1.5 font-bold text-white">{bw.name}</td>
                  <td className="px-2 py-1.5 text-right text-slate-300">{ov}</td>
                  <td className="px-2 py-1.5 text-right text-slate-300">{bw.runsConceded}</td>
                  <td className="px-2 py-1.5 text-right font-extrabold text-rose-300">{bw.wickets}</td>
                  <td className="px-3 py-1.5 text-right text-slate-300">{eco}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Chalkboard Run Worm & Manhattan Bar Chart */}
      <MatchGraphs match={match} />

      {/* Interactive Classroom Wagon Wheel */}
      <WagonWheel innings={inn} />

      {/* Over-by-over pills */}
      {inn.oversHistory?.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Over Summary</div>
          <div className="space-y-1">
            {inn.oversHistory.map((ov, i) => (
              <div key={i} className="flex flex-wrap items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5">
                <span className="mr-1 text-[10px] font-bold text-amber-300">OV {i + 1}</span>
                {ov.map((b, bi) => (
                  <span
                    key={bi}
                    className={`flex h-6 min-w-[24px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold ${
                      b.label === 'W'
                        ? 'bg-rose-500 text-white'
                        : b.label === '6'
                          ? 'bg-fuchsia-500 text-white'
                          : b.label === '4'
                            ? 'bg-amber-400 text-slate-950'
                            : b.isExtra
                              ? 'bg-sky-500 text-white'
                              : 'bg-white/15 text-slate-100'
                    }`}
                  >
                    {b.label}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
