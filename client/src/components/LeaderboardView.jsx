import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Crown, Eye, Flame, Lock, Shield, Trophy, Zap } from 'lucide-react';
import { api } from '../services/api.js';

const BADGE_ICONS = {
  trophy: Trophy,
  flame: Flame,
  crown: Crown,
  award: Award,
  zap: Zap,
  eye: Eye,
  shield: Shield,
};

export function LeaderboardView({ profile, achievementsCatalog = [] }) {
  const [tab, setTab] = useState('ranks'); // ranks | badges
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getLeaderboard()
      .then((res) => setLeaders(res.leaders || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const unlockedSet = new Set(profile?.achievements || []);
  const completedCups = Number(profile?.tournament?.completedCups || 0);

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-slate-950/82 px-3 pb-24 pt-16 backdrop-blur-md sm:px-4 sm:pb-16 sm:pt-20">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-extrabold text-white">
                {tab === 'ranks' ? 'Classroom Rankings' : 'Trophies & Badges'}
              </h2>
              <p className="text-xs text-slate-300">
                {tab === 'ranks'
                  ? 'Top champions across wins, runs, sixes & wickets.'
                  : `${unlockedSet.size}/${achievementsCatalog.length} Unlocked • ${completedCups} Classroom Cup${completedCups === 1 ? '' : 's'} Won`}
              </p>
            </div>
          </div>

          <div className="flex gap-1 rounded-full bg-white/10 p-1">
            <button
              onClick={() => setTab('ranks')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                tab === 'ranks' ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:text-white'
              }`}
            >
              Rankings
            </button>
            <button
              onClick={() => setTab('badges')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                tab === 'badges' ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:text-white'
              }`}
            >
              Badges ({unlockedSet.size}/{achievementsCatalog.length})
            </button>
          </div>
        </div>

        {tab === 'badges' ? (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {achievementsCatalog.map((ach) => {
              const unlocked = unlockedSet.has(ach.id);
              const Icon = BADGE_ICONS[ach.icon] || Trophy;
              return (
                <div
                  key={ach.id}
                  className={`flex items-center gap-3 rounded-2xl border p-4 transition ${
                    unlocked
                      ? 'border-amber-300/60 bg-gradient-to-br from-amber-500/20 via-emerald-950/50 to-slate-950/80 shadow-[0_0_24px_rgba(250,204,21,0.18)]'
                      : 'border-white/10 bg-black/40 opacity-75'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                      unlocked ? 'bg-amber-400 text-slate-950 shadow-lg' : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className={`truncate font-display text-sm font-extrabold ${unlocked ? 'text-amber-200' : 'text-white'}`}>
                        {ach.title}
                      </h3>
                      {unlocked ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300">{ach.desc}</p>
                    <div className="mt-1 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                      {unlocked ? 'UNLOCKED ✓' : `Reward: +${ach.reward} Chalk Coins`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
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
        )}
      </div>
    </div>
  );
}
