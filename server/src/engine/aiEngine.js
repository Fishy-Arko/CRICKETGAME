import { getDeliveriesForStyle, SHOTS } from '../db/seedData.js';
import { DIRECTION_MATCHUP, MAX_LEGAL_BALLS, getActiveInnings } from './matchEngine.js';

const DIFFICULTY_PROFILES = {
  Easy:      { patternWeight: 0.15, predictionAccuracy: 0.20, timingRange: [0.22, 0.78], tacticalAwareness: 0.2 },
  Medium:    { patternWeight: 0.45, predictionAccuracy: 0.40, timingRange: [0.34, 0.66], tacticalAwareness: 0.55 },
  Hard:      { patternWeight: 0.72, predictionAccuracy: 0.62, timingRange: [0.40, 0.60], tacticalAwareness: 0.85 },
  Legendary: { patternWeight: 0.90, predictionAccuracy: 0.78, timingRange: [0.44, 0.56], tacticalAwareness: 0.98 },
};

function countFrequency(items = []) {
  const freq = {};
  for (const item of items) {
    freq[item] = (freq[item] || 0) + 1;
  }
  return freq;
}

function weightedPick(weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  if (total <= 0) return entries[0]?.[0];
  let roll = Math.random() * total;
  for (const [key, w] of entries) {
    roll -= w;
    if (roll <= 0) return key;
  }
  return entries[entries.length - 1][0];
}

/**
 * Intelligent strategic AI opponent.
 * Strictly respects the active bowler's Pace vs Spin delivery repertoire!
 */
export function chooseAIMove(match, role /* 'bowl' | 'bat' */) {
  const difficulty = match.aiDifficulty || 'Medium';
  const profile = DIFFICULTY_PROFILES[difficulty] || DIFFICULTY_PROFILES.Medium;
  const innings = getActiveInnings(match);
  const maxBalls = match.maxLegalBalls ?? MAX_LEGAL_BALLS;
  const ballsLeft = Math.max(1, maxBalls - (innings?.legalBalls || 0));
  const wicketsLeft = Math.max(1, 10 - (innings?.wickets || 0));
  const runsNeeded = innings?.target != null ? Math.max(0, innings.target - innings.runs) : null;
  const reqRate = runsNeeded != null ? (runsNeeded / ballsLeft) * 6 : null;
  const deathOvers = ballsLeft <= 9;

  const bowler = match.players[innings.bowlingIdx]?.squad[innings.bowlerSlot];
  const allowedDeliveries = getDeliveriesForStyle(bowler?.bowlingStyle);

  if (role === 'bowl') {
    const weights = {};
    for (const d of allowedDeliveries) weights[d.id] = 10;

    if (deathOvers || (reqRate !== null && reqRate > 10)) {
      if (weights.Yorker != null) weights.Yorker += 18 * profile.tacticalAwareness;
      if (weights['Reverse Swing'] != null) weights['Reverse Swing'] += 14 * profile.tacticalAwareness;
      if (weights.Googly != null) weights.Googly += 16 * profile.tacticalAwareness;
      if (weights.Doosra != null) weights.Doosra += 14 * profile.tacticalAwareness;
    } else if (innings && innings.wickets >= 5) {
      if (weights.Inswing != null) weights.Inswing += 10 * profile.tacticalAwareness;
      if (weights.Outswing != null) weights.Outswing += 8 * profile.tacticalAwareness;
      if (weights.Googly != null) weights.Googly += 12 * profile.tacticalAwareness;
    }

    const recentShots = (match.patternMemory?.playerShots || []).slice(-8);
    const freq = countFrequency(recentShots);
    const aggCount = (freq.Four || 0) + (freq.Six || 0);
    const defCount = (freq.Defend || 0) + (freq.Single || 0);

    if (aggCount >= 3) {
      if (weights.Yorker != null) weights.Yorker += 15 * profile.patternWeight;
      if (weights['Reverse Swing'] != null) weights['Reverse Swing'] += 12 * profile.patternWeight;
      if (weights.Googly != null) weights.Googly += 14 * profile.patternWeight;
      if (weights.Doosra != null) weights.Doosra += 12 * profile.patternWeight;
    } else if (defCount >= 3) {
      if (weights.Bouncer != null) weights.Bouncer += 11 * profile.patternWeight;
      if (weights.Outswing != null) weights.Outswing += 10 * profile.patternWeight;
      if (weights['Leg Spin'] != null) weights['Leg Spin'] += 10 * profile.patternWeight;
    }

    const lastDel = match.lastBall?.delivery;
    if (lastDel && weights[lastDel]) {
      weights[lastDel] = Math.max(2, weights[lastDel] * 0.45);
    }

    // Strategically bowl a Tough Ball when pressure is high or batter has built rhythm!
    const toughLeft = innings?.toughBallsLeftInOver ?? 0;
    const batterMom = innings?.battingStats?.[innings.strikerSlot]?.momentum || 0;
    const toughChance = toughLeft > 0
      ? Math.min(0.85, (deathOvers || (reqRate !== null && reqRate >= 10) ? 0.55 : batterMom >= 2 ? 0.42 : 0.16) * profile.tacticalAwareness)
      : 0;
    const toughBall = Math.random() < toughChance;

    return { delivery: weightedPick(weights), toughBall };
  }

  // Batting AI
  const weights = {};
  for (const s of SHOTS) weights[s.id] = 10;

  if (reqRate !== null) {
    if (reqRate >= 12) {
      weights.Six += 22 * profile.tacticalAwareness;
      weights.Four += 16 * profile.tacticalAwareness;
      weights.Defend = Math.max(1, weights.Defend - 7);
    } else if (reqRate >= 8) {
      weights.Four += 16 * profile.tacticalAwareness;
      weights.Double += 12 * profile.tacticalAwareness;
      weights.Six += 6 * profile.tacticalAwareness;
    } else if (reqRate <= 5 && wicketsLeft <= 4) {
      weights.Single += 18 * profile.tacticalAwareness;
      weights.Defend += 12 * profile.tacticalAwareness;
      weights.Six = Math.max(1, weights.Six - 8);
    }
  } else {
    if (deathOvers && wicketsLeft >= 3) {
      weights.Six += 16 * profile.tacticalAwareness;
      weights.Four += 16 * profile.tacticalAwareness;
    } else if (wicketsLeft <= 3) {
      weights.Defend += 12 * profile.tacticalAwareness;
      weights.Single += 16 * profile.tacticalAwareness;
      weights.Six = Math.max(1, weights.Six - 7);
    } else {
      weights.Single += 11;
      weights.Double += 11;
      weights.Four += 10;
      weights.Six += 4;
    }
  }

  const allowedIds = new Set(allowedDeliveries.map((d) => d.id));
  const recentDels = (match.patternMemory?.playerDeliveries || []).filter((d) => allowedIds.has(d)).slice(-10);
  const delFreq = countFrequency(recentDels);
  const mostCommonDel = Object.entries(delFreq).sort((a, b) => b[1] - a[1])[0]?.[0];

  // Choose which side to play (off / straight / leg) strategically based on opponent's line patterns!
  const sides = ['off', 'straight', 'leg'];
  let shotDirection = sides[Math.floor(Math.random() * sides.length)];
  if (mostCommonDel && Math.random() < profile.predictionAccuracy) {
    const sweetSide = sides.find((side) => DIRECTION_MATCHUP[mostCommonDel]?.[side] === 'sweet');
    if (sweetSide) shotDirection = sweetSide;
  }

  const [tMin, tMax] = profile.timingRange;
  const timing = tMin + Math.random() * (tMax - tMin);

  return {
    shot: weightedPick(weights),
    shotDirection,
    timing: Number(timing.toFixed(2)),
  };
}

export function chooseAITossDecision() {
  return Math.random() < 0.55 ? 'BAT' : 'BOWL';
}
