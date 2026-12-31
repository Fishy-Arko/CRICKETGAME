import React, { useEffect, useState } from 'react';
import { Crown, Trophy } from 'lucide-react';
import { api } from '../services/api.js';

export function LeaderboardView() {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getLeaderboard()
      .then((res) => setLeaders(res.leaders || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-slate-950/82 px-3 pb-24 pt-16 backdrop-blur-md sm:px-4 sm:pb-16 sm:pt-20">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-3xl font-extrabold text-white">Classroom Rankings</h2>
            <p className="text-xs text-slate-300">Top champions across wins, runs, sixes & wickets.</p>
          </div>
        </div>

        <div className="glass-dark mt-5 overflow-x-auto rounded-3xl border border-white/10">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-400">Loading chalk records...</div>
          ) : leaders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-300">
              Play a match to carve your name onto the Classroom Hall of Fame!
            </div>
          ) : (
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="bg-white/5 text-[10px] uppercase tracking-wider text-slate-300">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-3 py-3 text-right">W</th>
                  <th className="px-3 py-3 text-right">L</th>
                  <th className="px-3 py-3 text-right">Runs</th>
                  <th className="px-3 py-3 text-right">6s</th>
                  <th className="px-4 py-3 text-right">Wkts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {leaders.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-white/5">
                    <td className="px-4 py-3 font-display text-base font-extrabold text-amber-300">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 font-bold text-white">
                        {p.displayName}
                        {p.godarkoUnlocked && <Crown className="h-3.5 w-3.5 text-yellow-300" />}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-extrabold text-emerald-300">{p.wins}</td>
                    <td className="px-3 py-3 text-right text-slate-400">{p.losses}</td>
                    <td className="px-3 py-3 text-right font-bold text-amber-200">{p.totalRuns}</td>
                    <td className="px-3 py-3 text-right text-fuchsia-300">{p.sixesHit}</td>
                    <td className="px-4 py-3 text-right text-cyan-300">{p.totalWickets}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
