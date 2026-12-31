import React, { useEffect, useState } from 'react';
import { RotateCcw, Target, Trophy, X } from 'lucide-react';
import { TimingMeter } from './TimingMeter.jsx';
import { soundEngine } from '../audio/soundEngine.js';
import { triggerHaptic } from '../utils/haptics.js';

const DELIVERIES = ['Inswing', 'Outswing', 'Bouncer', 'Yorker', 'Googly', 'Leg Spin', 'Off Spin'];

export function PracticeNetsModal({ onTriggerBallAnim, onClose }) {
  const [bestScore, setBestScore] = useState(() => Number(localStorage.getItem('cricket_nets_best') || 0));
  const [ballsLeft, setBallsLeft] = useState(10);
  const [score, setScore] = useState(0);
  const [history, setHistory] = useState([]);
  const [nextDelivery, setNextDelivery] = useState(() => DELIVERIES[Math.floor(Math.random() * DELIVERIES.length)]);
  const [lastResult, setLastResult] = useState('');
  const [lockedTiming, setLockedTiming] = useState(null);

  const swing = (shot) => {
    if (ballsLeft <= 0) return;
    const timing = lockedTiming ?? 0.5;
    setLockedTiming(null);
    const acc = 1 - Math.min(1, Math.abs(timing - 0.5) * 2);

    let runs = 0;
    if (shot === 'Six') {
      runs = acc >= 0.72 ? 6 : acc >= 0.45 ? 0 : 0;
    } else if (shot === 'Four') {
      runs = acc >= 0.65 ? 4 : acc >= 0.4 ? 2 : 1;
    } else if (shot === 'Double') {
      runs = acc >= 0.5 ? 2 : 1;
    } else {
      runs = acc >= 0.35 ? 1 : 0;
    }

    const nextScore = score + runs;
    setScore(nextScore);
    setBallsLeft((b) => b - 1);
    setHistory((h) => [...h, runs]);
    setLastResult(runs === 6 ? 'MASSIVE 6!' : runs === 4 ? 'CRACKING 4!' : runs > 0 ? `+${runs} Run${runs > 1 ? 's' : ''}` : 'Dot / Missed!');

    if (runs === 6) {
      soundEngine.sixCelebration();
      triggerHaptic('six');
    } else if (runs === 4) {
      soundEngine.fourCelebration();
      triggerHaptic('four');
    } else if (runs > 0) {
      soundEngine.batCrack(0.6);
      triggerHaptic('crack');
    } else {
      soundEngine.swingAndMiss();
    }

    onTriggerBallAnim?.({
      triggerId: `nets_${Date.now()}`,
      ball: {
        seq: 11 - ballsLeft,
        delivery: nextDelivery,
        shot,
        runs,
        isWicket: false,
        overEnded: false,
      },
      banner: runs >= 4 ? `${runs}!` : null,
    });

    if (ballsLeft === 1 && nextScore > bestScore) {
      setBestScore(nextScore);
      localStorage.setItem('cricket_nets_best', String(nextScore));
    }
    setNextDelivery(DELIVERIES[Math.floor(Math.random() * DELIVERIES.length)]);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (ballsLeft <= 0) return;
      if (e.key === '1') swing('Single');
      else if (e.key === '2') swing('Double');
      else if (e.key === '3') swing('Four');
      else if (e.key === '4') swing('Six');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const reset = () => {
    setBallsLeft(10);
    setScore(0);
    setHistory([]);
    setLastResult('');
    setLockedTiming(null);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-2 sm:p-5">
      <div className="glass-dark relative mx-auto w-full max-w-lg animate-pop-in rounded-3xl border-2 border-emerald-400/55 p-4 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-3.5 top-3.5 rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center justify-between gap-2 pr-8">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-emerald-300" />
            <div>
              <h3 className="font-display text-lg font-black text-white">Practice Nets</h3>
              <p className="text-[10px] font-bold text-emerald-200">
                Incoming: {nextDelivery} • {ballsLeft} balls left
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="font-display text-xl font-black text-amber-300">{score}</div>
            <div className="text-[9px] font-bold uppercase text-slate-300">Best: {bestScore}</div>
          </div>
        </div>

        {/* Ball pips */}
        <div className="mt-2 flex flex-wrap gap-1">
          {history.map((r, i) => (
            <span
              key={i}
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black ${
                r === 6 ? 'bg-fuchsia-500 text-white' : r === 4 ? 'bg-amber-400 text-slate-950' : r > 0 ? 'bg-sky-500 text-white' : 'bg-white/15 text-slate-300'
              }`}
            >
              {r}
            </span>
          ))}
          {lastResult && <span className="ml-auto self-center text-xs font-black text-amber-300">{lastResult}</span>}
        </div>

        {ballsLeft > 0 ? (
          <div className="mt-3 space-y-2.5">
            <TimingMeter
              lockedValue={lockedTiming}
              onLock={(val) => {
                setLockedTiming(val);
                triggerHaptic('tap');
              }}
            />
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'Single', label: '1', sub: 'Safe' },
                { id: 'Double', label: '2', sub: 'Med' },
                { id: 'Four', label: '4', sub: 'Drive' },
                { id: 'Six', label: '6', sub: 'Loft!' },
              ].map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => swing(s.id)}
                  className="rounded-xl border border-emerald-300/40 bg-emerald-500/20 py-2 text-center transition hover:bg-emerald-500/35 active:scale-95"
                >
                  <div className="font-display text-sm font-black text-white">{s.label} <span className="text-[9px] text-emerald-200">[{idx + 1}]</span></div>
                  <div className="text-[9px] font-bold text-slate-300">{s.sub}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between rounded-2xl border border-amber-300/40 bg-amber-500/15 p-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-6 w-6 text-amber-300" />
              <div>
                <div className="font-display text-base font-black text-white">Net Session Complete: {score} Runs!</div>
                <div className="text-[10px] font-bold text-amber-200">{score >= bestScore ? 'NEW BEST SCORE!' : `High Score: ${bestScore}`}</div>
              </div>
            </div>
            <button
              onClick={reset}
              className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
