import React from 'react';
import { CalendarCheck, CheckCircle2, Coins, Gift, Sparkles, X } from 'lucide-react';

export function DailyQuestsModal({
  profile,
  streakRewards = [100, 140, 180, 220, 280, 360, 500],
  onClaimStreak,
  onClaimQuest,
  onClose,
}) {
  const today = new Date().toISOString().slice(0, 10);
  const streak = profile?.loginStreak || { days: 0, lastClaimDate: '' };
  const canClaimStreak = streak.lastClaimDate !== today;
  const quests = profile?.dailyQuests?.quests || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-md">
      <div className="glass-dark relative max-h-[90vh] w-full max-w-xl animate-pop-in overflow-y-auto rounded-3xl border-2 border-amber-400/50 p-5 shadow-2xl sm:p-6">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold text-white">Daily Quests &amp; Streak</h2>
            <p className="text-xs text-slate-300">Fresh classroom missions every day for bonus Chalk Coins.</p>
          </div>
        </div>

        {/* 7-Day Login Streak */}
        <div className="mt-5 rounded-2xl border border-amber-300/35 bg-amber-500/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-300">
              <Gift className="h-4 w-4" />
              7-Day Login Streak (Day {streak.days || 0}/7)
            </div>
            {canClaimStreak ? (
              <button
                onClick={onClaimStreak}
                className="animate-pulse-glow rounded-xl bg-amber-400 px-3 py-1 text-[11px] font-black text-slate-950 transition hover:brightness-110"
              >
                Claim Today!
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" /> Claimed Today
              </span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {streakRewards.map((amt, i) => {
              const day = i + 1;
              const done = day <= (streak.days || 0);
              const isNext = canClaimStreak && day === ((streak.days || 0) % 7) + 1;
              return (
                <div
                  key={day}
                  className={`rounded-xl border py-2 text-center ${
                    done
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                      : isNext
                        ? 'border-yellow-300 bg-yellow-300/20 text-yellow-200'
                        : 'border-white/10 bg-black/30 text-slate-400'
                  }`}
                >
                  <div className="text-[9px] font-extrabold">D{day}</div>
                  <div className="mt-0.5 text-[10px] font-black">{amt}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3 Daily Quests */}
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-fuchsia-300" />
            Today&apos;s Classroom Quests
          </div>
          {quests.map((q) => {
            const pct = Math.min(100, Math.round(((q.progress || 0) / Math.max(1, q.goal)) * 100));
            const ready = q.progress >= q.goal && !q.claimed;
            return (
              <div
                key={q.id}
                className={`rounded-2xl border p-3.5 ${
                  ready
                    ? 'border-emerald-400/60 bg-emerald-500/15'
                    : q.claimed
                      ? 'border-white/10 bg-black/30 opacity-65'
                      : 'border-white/10 bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-extrabold text-white">{q.title}</div>
                    <div className="text-[11px] font-semibold text-amber-300">
                      <Coins className="mr-1 inline h-3 w-3" />+{q.reward} Chalk Coins
                    </div>
                  </div>
                  {q.claimed ? (
                    <span className="rounded-full bg-emerald-500/25 px-3 py-1 text-[10px] font-black text-emerald-300">
                      CLAIMED ✓
                    </span>
                  ) : ready ? (
                    <button
                      onClick={() => onClaimQuest(q.id)}
                      className="rounded-xl bg-emerald-400 px-3 py-1.5 text-[11px] font-black text-slate-950 transition hover:brightness-110"
                    >
                      Claim +{q.reward}
                    </button>
                  ) : (
                    <span className="text-xs font-extrabold text-slate-200">
                      {q.progress}/{q.goal}
                    </span>
                  )}
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/50">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      ready || q.claimed ? 'bg-emerald-400' : 'bg-gradient-to-r from-amber-400 to-fuchsia-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
