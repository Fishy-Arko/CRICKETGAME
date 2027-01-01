import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Target, Trophy, X } from 'lucide-react';
import { SHOT_DIRECTIONS, SHOTS } from '../data/constants.js';
import { soundEngine } from '../audio/soundEngine.js';
import { triggerHaptic } from '../utils/haptics.js';

const DELIVERIES = ['Inswing', 'Outswing', 'Bouncer', 'Reverse Swing', 'Yorker', 'Googly', 'Doosra', 'Leg Spin', 'Off Spin'];
const MOMENTUM_LABELS = ['Fresh', 'Warming', 'Settled', 'On Song', 'Red Hot'];
const MOMENTUM_COLORS = ['bg-slate-400', 'bg-sky-400', 'bg-emerald-400', 'bg-amber-400', 'bg-rose-500'];
const DIRECTION_MATCHUP = {
  Inswing: { off: 'mismatch', straight: 'good', leg: 'sweet' },
  Outswing: { off: 'sweet', straight: 'good', leg: 'mismatch' },
  Bouncer: { off: 'good', straight: 'mismatch', leg: 'sweet' },
  'Reverse Swing': { off: 'sweet', straight: 'good', leg: 'mismatch' },
  Yorker: { off: 'mismatch', straight: 'sweet', leg: 'good' },
  Googly: { off: 'mismatch', straight: 'good', leg: 'sweet' },
  Doosra: { off: 'sweet', straight: 'mismatch', leg: 'good' },
  'Leg Spin': { off: 'sweet', straight: 'good', leg: 'mismatch' },
  'Off Spin': { off: 'mismatch', straight: 'sweet', leg: 'good' },
};
const MAX_BALLS = 10;
const MAX_MOMENTUM = 4;

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

/**
 * Mirrors the real match's Rhythm Momentum + Shot Side + post-Six cooldown odds!
 */
function computeNetOdds(shot, delivery, shotDirection, momentum, justHitSix) {
  const dirMatch = DIRECTION_MATCHUP[delivery]?.[shotDirection] || 'good';
  const mom = justHitSix ? 0 : clamp(momentum, 0, MAX_MOMENTUM);
  const postSixPenalty = justHitSix ? 0.08 : 0;
  const postSixWkt = justHitSix ? 0.05 : 0;

  if (shot === 'Six') {
    const out = clamp(0.28 + postSixWkt - mom * 0.025 + (dirMatch === 'sweet' ? -0.08 : dirMatch === 'mismatch' ? 0.05 : 0), 0.08, 0.48);
    const r6Raw = clamp(0.16 + mom * 0.095 - postSixPenalty + (dirMatch === 'sweet' ? 0.12 : dirMatch === 'mismatch' ? -0.05 : 0), 0.06, 0.72);
    const r6 = Math.min(r6Raw, Math.max(0, 1 - out));
    const r0 = Math.max(0, 1 - out - r6);
    return { r6, r4: 0, r2: 0, r1: 0, r0, out };
  }

  const baseOut = { Defend: 0.02, Single: 0.04, Double: 0.07, Four: 0.13 }[shot] ?? 0.05;
  const out = clamp(baseOut + postSixWkt - mom * 0.015 + (dirMatch === 'sweet' ? -0.05 : dirMatch === 'mismatch' ? 0.04 : 0), 0.015, 0.42);
  const safe = Math.max(0, 1 - out);

  if (shot === 'Defend') return { r6: 0, r4: 0, r2: 0, r1: safe * 0.30, r0: safe * 0.70, out };
  if (shot === 'Single') {
    const p1 = dirMatch === 'sweet' ? 0.80 : 0.72;
    const p2 = 0.14;
    return { r6: 0, r4: 0, r2: safe * p2, r1: safe * p1, r0: Math.max(0, safe * (1 - p1 - p2)), out };
  }
  if (shot === 'Double') {
    const p2 = clamp(0.54 + (dirMatch === 'sweet' ? 0.12 : dirMatch === 'mismatch' ? -0.08 : 0), 0.30, 0.72);
    const p1 = 0.28;
    return { r6: 0, r4: 0, r2: safe * p2, r1: safe * p1, r0: Math.max(0, safe * (1 - p2 - p1)), out };
  }
  // Four
  const p4 = clamp(0.28 + mom * 0.095 - postSixPenalty + (dirMatch === 'sweet' ? 0.14 : dirMatch === 'mismatch' ? -0.06 : 0), 0.10, 0.76);
  const rem = Math.max(0, 1 - p4);
  return { r6: 0, r4: safe * p4, r2: safe * rem * 0.44, r1: safe * rem * 0.38, r0: safe * rem * 0.18, out };
}

function toPct(odds) {
  return {
    r6: Math.round(odds.r6 * 100),
    r4: Math.round(odds.r4 * 100),
    r2: Math.round(odds.r2 * 100),
    r1: Math.round(odds.r1 * 100),
    r0: Math.round(odds.r0 * 100),
    out: Math.round(odds.out * 100),
  };
}

export function PracticeNetsModal({ onTriggerBallAnim, onClose }) {
  const [bestScore, setBestScore] = useState(() => Number(localStorage.getItem('cricket_nets_best') || 0));
  const [ballsLeft, setBallsLeft] = useState(MAX_BALLS);
  const [wickets, setWickets] = useState(0);
  const [score, setScore] = useState(0);
  const [momentum, setMomentum] = useState(0);
  const [justHitSix, setJustHitSix] = useState(false);
  const [history, setHistory] = useState([]);
  const [selectedShot, setSelectedShot] = useState('Four');
  const [shotDirection, setShotDirection] = useState('straight');
  const [nextDelivery, setNextDelivery] = useState(() => DELIVERIES[Math.floor(Math.random() * DELIVERIES.length)]);
  const [lastResult, setLastResult] = useState('');
  const [swinging, setSwinging] = useState(false);
  const timerRef = useRef(null);

  const rawOdds = useMemo(
    () => computeNetOdds(selectedShot, nextDelivery, shotDirection, momentum, justHitSix),
    [selectedShot, nextDelivery, shotDirection, momentum, justHitSix]
  );
  const pct = useMemo(() => toPct(rawOdds), [rawOdds]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const swing = useCallback(() => {
    if (ballsLeft <= 0 || swinging) return;
    const roll = Math.random();
    let runs = 0;
    let isWicket = false;
    let missedSix = false;

    if (roll < rawOdds.out) {
      isWicket = true;
    } else if (selectedShot === 'Six') {
      if (roll < rawOdds.out + rawOdds.r6) runs = 6;
      else missedSix = true;
    } else {
      let cursor = rawOdds.out;
      if (roll < (cursor += rawOdds.r4)) runs = 4;
      else if (roll < (cursor += rawOdds.r2)) runs = 2;
      else if (roll < (cursor += rawOdds.r1)) runs = 1;
      else runs = 0;
    }

    const nextScore = score + runs;
    const nextBalls = ballsLeft - 1;
    const nextWkts = isWicket ? wickets + 1 : wickets;
    setScore(nextScore);
    setBallsLeft(nextBalls);
    setWickets(nextWkts);
    setHistory((h) => [...h, isWicket ? 'W' : runs]);

    // Update Rhythm Momentum + post-Six cooldown identically to real matches!
    if (isWicket) {
      setMomentum(0);
      setJustHitSix(false);
      setLastResult('OUT! Rhythm Reset');
      soundEngine.wicketShatter();
      triggerHaptic('wicket');
    } else if (runs === 6) {
      setMomentum(0);
      setJustHitSix(true);
      setLastResult('MASSIVE 6! Cooldown ↓');
      soundEngine.sixCelebration();
      triggerHaptic('six');
    } else {
      setJustHitSix(false);
      setMomentum((m) => Math.min(MAX_MOMENTUM, m + 1));
      if (runs === 4) {
        setLastResult('CRACKING 4!');
        soundEngine.fourCelebration();
        triggerHaptic('four');
      } else if (runs > 0) {
        setLastResult(`+${runs} Run${runs > 1 ? 's' : ''} • Rhythm ↑`);
        soundEngine.batCrack(0.65);
        triggerHaptic('crack');
      } else {
        setLastResult(missedSix ? 'Swing & Miss!' : 'Solid Dot • Rhythm ↑');
        soundEngine.swingAndMiss();
      }
    }

    const seq = MAX_BALLS - ballsLeft + 1;
    onTriggerBallAnim?.({
      triggerId: `nets_${Date.now()}_${seq}`,
      ball: {
        seq,
        delivery: nextDelivery,
        shot: selectedShot,
        shotDirection,
        runs,
        isWicket,
        missedSix,
        wicketType: isWicket ? (selectedShot === 'Six' ? 'Caught' : 'Bowled') : null,
        overEnded: false,
      },
      banner: isWicket ? 'OUT!' : runs >= 4 ? `${runs}!` : missedSix ? 'MISS!' : null,
    });

    if (nextBalls === 0 && nextScore > bestScore) {
      setBestScore(nextScore);
      localStorage.setItem('cricket_nets_best', String(nextScore));
    }

    setSwinging(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setSwinging(false);
      setNextDelivery(DELIVERIES[Math.floor(Math.random() * DELIVERIES.length)]);
    }, 1450);
  }, [ballsLeft, swinging, rawOdds, selectedShot, score, wickets, nextDelivery, shotDirection, bestScore, onTriggerBallAnim]);

  useEffect(() => {
    const onKey = (e) => {
      if (ballsLeft <= 0 || swinging) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (k === 'q' || e.key === 'ArrowLeft') setShotDirection('off');
      else if (k === 'w' || e.key === 'ArrowUp') setShotDirection('straight');
      else if (k === 'e' || e.key === 'ArrowRight') setShotDirection('leg');
      else if (k >= '1' && k <= '5' && SHOTS[Number(k) - 1]) setSelectedShot(SHOTS[Number(k) - 1].id);
      else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        swing();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ballsLeft, swinging, swing]);

  const reset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSwinging(false);
    setBallsLeft(MAX_BALLS);
    setWickets(0);
    setScore(0);
    setMomentum(0);
    setJustHitSix(false);
    setHistory([]);
    setLastResult('');
    setNextDelivery(DELIVERIES[Math.floor(Math.random() * DELIVERIES.length)]);
  };

  const dirLabel = SHOT_DIRECTIONS.find((d) => d.id === shotDirection)?.label || 'Straight';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 p-2 sm:p-5">
      <div
        className={`pointer-events-auto glass-dark relative mx-auto w-full max-w-xl rounded-3xl border-2 border-emerald-400/55 p-3.5 shadow-2xl transition-all duration-300 ${
          swinging ? 'translate-y-4 opacity-30' : 'translate-y-0 opacity-100'
        }`}
      >
        <button
          onClick={onClose}
          className="absolute right-3.5 top-3.5 rounded-xl bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center justify-between gap-2 pr-8">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-emerald-300" />
            <div>
              <h3 className="font-display text-lg font-black leading-tight text-white">Practice Nets</h3>
              <p className="text-[10px] font-bold text-emerald-200">
                {ballsLeft} ball{ballsLeft === 1 ? '' : 's'} left • {wickets} wkt{wickets === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2 py-0.5">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: MAX_MOMENTUM }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2 w-2 rounded-sm ${idx < momentum ? MOMENTUM_COLORS[momentum] : 'bg-white/15'}`}
                  />
                ))}
              </div>
              <span className={`text-[8px] font-black uppercase ${justHitSix ? 'text-cyan-300' : 'text-amber-200'}`}>
                {justHitSix ? 'COOLED ↓' : MOMENTUM_LABELS[momentum]}
              </span>
            </div>
            <div className="text-right">
              <div className="font-display text-xl font-black leading-none text-amber-300">{score}/{wickets}</div>
              <div className="text-[9px] font-bold uppercase text-slate-300">Best: {bestScore}</div>
            </div>
          </div>
        </div>

        {/* Ball history pips */}
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {history.map((r, i) => (
            <span
              key={i}
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black ${
                r === 'W'
                  ? 'bg-rose-600 text-white'
                  : r === 6
                    ? 'bg-fuchsia-500 text-white'
                    : r === 4
                      ? 'bg-amber-400 text-slate-950'
                      : r > 0
                        ? 'bg-sky-500 text-white'
                        : 'bg-white/15 text-slate-300'
              }`}
            >
              {r}
            </span>
          ))}
          {lastResult && <span className="ml-auto text-[11px] font-black text-amber-300">{lastResult}</span>}
        </div>

        {ballsLeft > 0 ? (
          <div className="mt-2.5 space-y-2">
            {/* Shot Side selector */}
            <div className="grid grid-cols-3 gap-1">
              {SHOT_DIRECTIONS.map((dir) => {
                const active = shotDirection === dir.id;
                return (
                  <button
                    key={dir.id}
                    type="button"
                    onClick={() => setShotDirection(dir.id)}
                    className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-extrabold transition ${
                      active
                        ? 'border-cyan-300 bg-cyan-500/30 text-white shadow'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span style={{ color: active ? dir.color : undefined }}>{dir.arrow}</span>
                    <span>{dir.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 5 Shots */}
            <div className="grid grid-cols-5 gap-1">
              {SHOTS.map((s, idx) => {
                const active = selectedShot === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedShot(s.id)}
                    className={`rounded-lg border px-0.5 py-1.5 text-center transition active:scale-95 ${
                      active
                        ? `border-yellow-200 bg-gradient-to-b ${s.gradient} text-white shadow`
                        : 'border-white/10 bg-white/5 text-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-extrabold">{s.label}</div>
                    <div className="text-[7px] opacity-80">[{idx + 1}]</div>
                  </button>
                );
              })}
            </div>

            {/* Live Odds bar */}
            <div className="rounded-xl border border-white/15 bg-black/45 px-2.5 py-1.5">
              <div className="mb-1 flex h-2 w-full overflow-hidden rounded-full bg-white/10">
                {pct.r6 > 0 && <div className="h-full bg-fuchsia-500 transition-all" style={{ width: `${pct.r6}%` }} />}
                {pct.r4 > 0 && <div className="h-full bg-amber-400 transition-all" style={{ width: `${pct.r4}%` }} />}
                {pct.r2 > 0 && <div className="h-full bg-sky-400 transition-all" style={{ width: `${pct.r2}%` }} />}
                {pct.r1 > 0 && <div className="h-full bg-emerald-400 transition-all" style={{ width: `${pct.r1}%` }} />}
                {pct.r0 > 0 && <div className="h-full bg-slate-500 transition-all" style={{ width: `${pct.r0}%` }} />}
                {pct.out > 0 && <div className="h-full bg-rose-500 transition-all" style={{ width: `${pct.out}%` }} />}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 text-[9px] font-extrabold tabular-nums">
                {selectedShot === 'Six' && <span className="text-fuchsia-300">6: {pct.r6}%</span>}
                {selectedShot === 'Four' && <span className="text-amber-300">4: {pct.r4}%</span>}
                {selectedShot !== 'Six' && selectedShot !== 'Defend' && <span className="text-sky-300">2: {pct.r2}%</span>}
                {selectedShot !== 'Six' && <span className="text-emerald-300">1: {pct.r1}%</span>}
                <span className="text-slate-300">{selectedShot === 'Six' ? 'Miss' : '0'}: {pct.r0}%</span>
                <span className="text-rose-400">OUT: {pct.out}%</span>
              </div>
            </div>

            <button
              type="button"
              disabled={swinging}
              onClick={swing}
              className="w-full rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500 py-2 font-display text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
            >
              {swinging ? 'Swinging...' : `Play ${selectedShot} • ${dirLabel}`}
            </button>
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between rounded-2xl border border-amber-300/40 bg-amber-500/15 p-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-6 w-6 text-amber-300" />
              <div>
                <div className="font-display text-base font-black text-white">Net Session Complete: {score}/{wickets}!</div>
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
