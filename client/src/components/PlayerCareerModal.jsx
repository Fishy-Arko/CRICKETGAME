import React from 'react';
import { Award, X } from 'lucide-react';
import { AvatarSvg } from './AvatarSvg.jsx';

export function PlayerCareerModal({ card, stats, isCaptain = false, onSetCaptain, onClose }) {
  if (!card) return null;
  const st = stats || {
    matches: 0,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    fifties: 0,
    hundreds: 0,
    highScore: 0,
    wickets: 0,
    runsConceded: 0,
    ballsBowled: 0,
    bestWickets: 0,
    bestRuns: 0,
  };
  const sr = st.balls > 0 ? ((st.runs / st.balls) * 100).toFixed(1) : '0.0';
  const eco = st.ballsBowled > 0 ? ((st.runsConceded / st.ballsBowled) * 6).toFixed(1) : '0.0';
  const bestBowl = st.ballsBowled > 0 ? `${st.bestWickets}/${st.bestRuns}` : '—';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-md">
      <div className="glass-dark relative w-full max-w-md animate-pop-in rounded-3xl border border-amber-300/50 p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-4">
          <AvatarSvg config={card.avatarConfig} gender={card.gender} isGodarko={Boolean(card.isGodarko)} size={78} />
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-300">
              <Award className="h-3 w-3" />
              Lifetime Career
            </span>
            <h3 className="mt-1 font-display text-2xl font-black text-white">{card.name}</h3>
            <p className="text-xs font-semibold text-slate-300">
              {card.rarity} {card.role} • {card.overall} OVR
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-black/40 p-2.5">
            <div className="font-display text-xl font-black text-white">{st.matches}</div>
            <div className="text-[9px] font-bold uppercase text-slate-400">Matches</div>
          </div>
          <div className="rounded-xl bg-black/40 p-2.5">
            <div className="font-display text-xl font-black text-amber-300">{st.runs}</div>
            <div className="text-[9px] font-bold uppercase text-slate-400">Runs</div>
          </div>
          <div className="rounded-xl bg-black/40 p-2.5">
            <div className="font-display text-xl font-black text-rose-300">{st.wickets}</div>
            <div className="text-[9px] font-bold uppercase text-slate-400">Wickets</div>
          </div>
          <div className="rounded-xl bg-black/40 p-2.5">
            <div className="font-display text-lg font-extrabold text-emerald-300">{st.highScore}</div>
            <div className="text-[9px] font-bold uppercase text-slate-400">High Score</div>
          </div>
          <div className="rounded-xl bg-black/40 p-2.5">
            <div className="font-display text-lg font-extrabold text-sky-300">{sr}</div>
            <div className="text-[9px] font-bold uppercase text-slate-400">Strike Rate</div>
          </div>
          <div className="rounded-xl bg-black/40 p-2.5">
            <div className="font-display text-lg font-extrabold text-cyan-300">{bestBowl}</div>
            <div className="text-[9px] font-bold uppercase text-slate-400">Best Bowl</div>
          </div>
        </div>

        <div className="mt-3 flex justify-between rounded-xl bg-white/5 px-3.5 py-2 text-[11px] font-semibold text-slate-200">
          <span>4s: {st.fours} • 6s: {st.sixes}</span>
          <span>50s: {st.fifties} • 100s: {st.hundreds}</span>
          <span>Eco: {eco}</span>
        </div>

        {st.matches === 0 && (
          <p className="mt-3 text-center text-[11px] text-slate-400">
            Play matches with {card.name} in your XI to build their classroom legacy!
          </p>
        )}

        {onSetCaptain && (
          <button
            onClick={() => onSetCaptain(card.id)}
            className={`mt-4 w-full rounded-2xl py-2.5 font-display text-xs font-black uppercase tracking-wider transition ${
              isCaptain
                ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                : 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:brightness-110'
            }`}
          >
            {isCaptain ? '★ Current Team Captain' : 'Make Team Captain ★ (+Chase Composure)'}
          </button>
        )}
      </div>
    </div>
  );
}
