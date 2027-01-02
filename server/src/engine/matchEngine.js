import { BASE_PLAYER_CARDS, DELIVERIES, getDeliveriesForStyle, PITCH_CONDITIONS, SHOT_DIRECTIONS, SHOTS } from '../db/seedData.js';
import {
  activatePowerUpOnInnings,
  buildPowerUpClientView,
  consumeSingleUsePowerUp,
  createInningsPowerUpState,
  getSignaturePowerUp,
  hasActivePowerUp,
  tickPowerUpsAfterBall,
} from './powerUpManager.js';
import { clamp, generateId, sanitizeName } from '../utils/security.js';

export const MAX_OVERS = 5;
export const BALLS_PER_OVER = 6;
export const MAX_LEGAL_BALLS = MAX_OVERS * BALLS_PER_OVER; // 30
export const MAX_WICKETS = 10;
export const MAX_MOMENTUM = 4;
export const TOUGH_BALLS_PER_OVER = 2;

const DELIVERY_SET = new Set(DELIVERIES.map((d) => d.id));
const SHOT_SET = new Set(SHOTS.map((s) => s.id));
const SHOT_DIRECTION_SET = new Set(SHOT_DIRECTIONS.map((d) => d.id));
const DIRECTION_LABELS = { off: 'Off Side', straight: 'Straight', leg: 'Leg Side' };

// Which side the batsman plays vs where each delivery moves!
// 'sweet' = perfect line match, 'good' = playable, 'mismatch' = hitting across the line!
export const DIRECTION_MATCHUP = {
  // Pace
  Inswing:         { off: 'mismatch', straight: 'good',     leg: 'sweet' },
  Outswing:        { off: 'sweet',    straight: 'good',     leg: 'mismatch' },
  Bouncer:         { off: 'good',     straight: 'mismatch', leg: 'sweet' },
  'Reverse Swing': { off: 'sweet',    straight: 'good',     leg: 'mismatch' },
  Yorker:          { off: 'mismatch', straight: 'sweet',    leg: 'good' },
  // Spin
  Googly:          { off: 'mismatch', straight: 'good',     leg: 'sweet' },
  Doosra:          { off: 'sweet',    straight: 'mismatch', leg: 'good' },
  'Leg Spin':      { off: 'sweet',    straight: 'good',     leg: 'mismatch' },
  'Off Spin':      { off: 'mismatch', straight: 'sweet',    leg: 'good' },
};

function computeShotAngle(shotDirection) {
  if (shotDirection === 'off') return Math.round(135 + Math.random() * 90);       // 135°–225° (Windows / Left)
  if (shotDirection === 'leg') return Math.round((315 + Math.random() * 90) % 360); // 315°–45° (Door / Right)
  return Math.round(62 + Math.random() * 56);                                      // 62°–118° (Straight / Down pitch)
}

// Balanced Matchup Matrix across Pace (5) and Spin (4) deliveries
// Fair rock-paper-scissors tradeoffs so EVERY delivery & shot has balanced play!
const MATCHUP_MATRIX = {
  // Pace
  Inswing:         { Defend: 0.04, Single: 0.02, Double: -0.02, Four: -0.04, Six: -0.07 },
  Outswing:        { Defend: 0.05, Single: 0.02, Double: -0.01, Four: 0.03,  Six: -0.06 },
  Bouncer:         { Defend: -0.03, Single: 0.00, Double: 0.02, Four: 0.05,  Six: 0.05 },
  'Reverse Swing': { Defend: -0.02, Single: -0.02, Double: -0.04, Four: -0.06, Six: -0.08 },
  Yorker:          { Defend: 0.00,  Single: -0.03, Double: -0.05, Four: -0.07, Six: -0.09 },
  // Spin
  Googly:          { Defend: 0.05, Single: -0.01, Double: -0.03, Four: -0.05, Six: -0.07 },
  Doosra:          { Defend: 0.05, Single: -0.01, Double: -0.03, Four: -0.05, Six: -0.08 },
  'Leg Spin':      { Defend: 0.06, Single: 0.03, Double: 0.01,  Four: 0.00,  Six: -0.04 },
  'Off Spin':      { Defend: 0.06, Single: 0.03, Double: 0.02,  Four: 0.01,  Six: -0.03 },
};

const WICKET_TYPES = {
  Yorker: 'Bowled',
  Inswing: 'LBW',
  Outswing: 'Caught Behind',
  Bouncer: 'Caught',
  'Reverse Swing': 'Bowled',
  Googly: 'Stumped',
  Doosra: 'Stumped',
  'Leg Spin': 'Caught',
  'Off Spin': 'Bowled',
};

export const FIELD_PRESETS = {
  attacking: { id: 'attacking', label: 'Attacking', desc: '+Wicket edge • tighter ring', wicketMod: 0.065, fourMod: 0.07 },
  balanced:  { id: 'balanced',  label: 'Balanced',  desc: 'Classic classroom spread',  wicketMod: 0,     fourMod: 0 },
  boundary:  { id: 'boundary',  label: 'Boundary',  desc: 'Deep near desks • saves 4s', wicketMod: -0.04, fourMod: -0.11 },
};

const OFFICIAL_NON_LEGEND = BASE_PLAYER_CARDS.filter((c) => !c.isGodarko && !c.isShreyanLegend && !c.isStarterLegend && !c.isRareVariant);

function computeTeamChemistry(squad = []) {
  const girlsCount = squad.filter((p) => p.gender === 'F').length;
  const paceCount = squad.filter((p) => p.bowlingStyle === 'pace').length;
  const spinCount = squad.filter((p) => p.bowlingStyle === 'spin').length;
  const legendCount = squad.filter((p) => p.rarity === 'Legendary').length;
  const badges = [];
  if (girlsCount >= 3) badges.push({ id: 'girls_power', label: 'Girls Power', desc: '+4 Fielding Synergy' });
  if (paceCount >= 5) badges.push({ id: 'pace_terror', label: 'Pace Terror', desc: '+4 Pace Swing' });
  if (spinCount >= 3) badges.push({ id: 'spin_web', label: 'Spin Web', desc: '+4 Spin Turn' });
  if (legendCount >= 2) badges.push({ id: 'legend_aura', label: 'Legend Aura', desc: '+3 Clutch Power' });
  return badges;
}

function buildPlayerSquad(customCards = [], baseName = 'Team', includeGodarko = false, includeShreyanLegend = false, captainId = null) {
  const godarkoMaster = BASE_PLAYER_CARDS.find((c) => c.isGodarko);
  const shreyanMaster = BASE_PLAYER_CARDS.find((c) => c.isShreyanLegend);
  const hasCustomSquad = Array.isArray(customCards) && customCards.length > 0;
  let pool = hasCustomSquad
    ? customCards.filter(Boolean)
    : [...OFFICIAL_NON_LEGEND];

  // Only auto-prepend unlocked legends when NO explicit Playing XI (customCards) is provided.
  // When a player passes their My Team XI, strictly respect the cards they put in their XI!
  if (!hasCustomSquad) {
    if (includeGodarko && godarkoMaster && !pool.some((c) => c.isGodarko)) {
      pool = [godarkoMaster, ...pool];
    }
    if (includeShreyanLegend && shreyanMaster && !pool.some((c) => c.isShreyanLegend)) {
      pool = [shreyanMaster, ...pool];
    }
  }

  // Enforce mutual exclusion hierarchy: Legendary (3) > Rare (2) > Common (1)!
  const rank = (r) => (r === 'Legendary' ? 3 : r === 'Rare' ? 2 : 1);
  const maxRankByGroup = new Map();
  for (const c of pool) {
    if (!c?.playerGroup) continue;
    const prev = maxRankByGroup.get(c.playerGroup) || 0;
    if (rank(c.rarity) > prev) maxRankByGroup.set(c.playerGroup, rank(c.rarity));
  }

  const seenIds = new Set();
  const seenGroups = new Set();
  const unique = [];
  for (const c of pool) {
    if (!c?.id || seenIds.has(c.id)) continue;
    if (c.isGodarko && !includeGodarko) continue;
    if (c.isShreyanLegend && !includeShreyanLegend) continue;
    if (c.playerGroup && rank(c.rarity) < (maxRankByGroup.get(c.playerGroup) || 0)) continue;
    if (c.playerGroup && seenGroups.has(c.playerGroup)) continue;
    seenIds.add(c.id);
    if (c.playerGroup) seenGroups.add(c.playerGroup);
    unique.push(c);
  }

  // Pad to 11 playing members from the official roster without violating playerGroup exclusion
  if (unique.length < 11) {
    for (const c of OFFICIAL_NON_LEGEND) {
      if (unique.length >= 11) break;
      if (seenIds.has(c.id)) continue;
      if (c.playerGroup && (maxRankByGroup.has(c.playerGroup) || seenGroups.has(c.playerGroup))) continue;
      seenIds.add(c.id);
      if (c.playerGroup) seenGroups.add(c.playerGroup);
      unique.push(c);
    }
  }

  return unique.slice(0, 11).map((src, i) => {
    const isGod = Boolean(src.isGodarko);
    const statCap = isGod ? 101 : 100;
    const batting = clamp(src.batting ?? 68, 25, statCap);
    const bowling = clamp(src.bowling ?? 62, 25, statCap);
    const fielding = clamp(src.fielding ?? 65, 25, statCap);
    const isShreyan = Boolean(src.isShreyanLegend);
    const isCaptain = Boolean(captainId && src.id === captainId);
    // Pre-match random Form Arrows (DOOMARKO is always steady 101!)
    const formRoll = Math.random();
    const form = isGod ? 'steady' : formRoll < 0.22 ? 'hot' : formRoll > 0.88 ? 'cold' : 'steady';
    const formDelta = form === 'hot' ? 4 : form === 'cold' ? -3 : 0;
    const adjBat = clamp(batting + formDelta, 25, statCap);
    const adjBowl = clamp(bowling + formDelta, 25, statCap);
    const sigPowerUp = getSignaturePowerUp({ ...src, overall: clamp(Math.round((adjBat + adjBowl + fielding) / 3), 25, statCap), isGodarko: isGod, isShreyanLegend: isShreyan });
    return {
      id: `${src.id}_s${i}`,
      cardId: src.id,
      number: src.number ?? (i + 1),
      name: src.name,
      gender: src.gender || 'M',
      nickname: src.nickname || '',
      teamOwner: baseName,
      role: src.role || 'All-Rounder',
      bowlingStyle: isGod || isShreyan || src.bowlingStyle === 'all' ? 'all' : (src.bowlingStyle === 'spin' ? 'spin' : 'pace'),
      rarity: src.rarity || 'Common',
      batting: adjBat,
      bowling: adjBowl,
      fielding,
      form,
      isCaptain,
      overall: clamp(Math.round((adjBat + adjBowl + fielding) / 3), 25, statCap),
      specialAbility: sigPowerUp.name,
      signaturePowerUpId: sigPowerUp.id,
      signaturePowerUp: sigPowerUp,
      abilityKey: src.abilityKey || 'steady_hands',
      avatarConfig: src.avatarConfig || OFFICIAL_NON_LEGEND[0].avatarConfig,
      isGodarko: isGod,
      isShreyanLegend: isShreyan,
      isMarvelEdition: Boolean(src.isMarvelEdition),
      marvelTheme: src.marvelTheme || null,
      isNewYearEdition: Boolean(src.isNewYearEdition),
    };
  });
}

function createInningsState(battingIdx, bowlingIdx, battingTeam, bowlingTeam, target = null, maxBalls = MAX_LEGAL_BALLS, maxWickets = MAX_WICKETS) {
  return {
    battingIdx,
    bowlingIdx,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    maxBalls,
    maxWickets,
    extras: { wides: 0, noBalls: 0, total: 0 },
    target,
    strikerSlot: 0,
    nonStrikerSlot: 1,
    bowlerSlot: 0,
    lastBowlerSlot: null,
    needsOpeners: true,
    needsNextBatter: false,
    newBatterAtNonStriker: false,
    needsBowler: true,
    freeHit: false,
    fieldPreset: 'balanced',
    toughBallsLeftInOver: TOUGH_BALLS_PER_OVER,
    drsReviews: 1,
    lastWicketDrs: null,
    powerOverUsedBat: false,
    powerOverUsedBowl: false,
    powerOverType: null, // 'double_runs' | 'thunder_over'
    powerOverBalls: 0,
    powerUpState: createInningsPowerUpState(),
    bonusChallenge: null,
    consecutiveSixes: 0,
    consecutiveFours: 0,
    consecutiveDots: 0,
    consecutiveWickets: 0,
    brokenWindows: 0,
    currentOverBalls: [],
    oversHistory: [],
    fallOfWickets: [],
    allBalls: [],
    battingStats: battingTeam.squad.map((p, slot) => ({
      slot,
      id: p.id,
      name: p.name,
      role: p.role,
      rarity: p.rarity,
      isGodarko: p.isGodarko,
      isShreyanLegend: p.isShreyanLegend,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      momentum: 0,
      justHitSix: false,
      out: false,
      dismissal: 'not out',
      didBat: false,
    })),
    bowlingStats: bowlingTeam.squad.map((p, slot) => ({
      slot,
      id: p.id,
      name: p.name,
      role: p.role,
      bowlingStyle: p.bowlingStyle,
      rarity: p.rarity,
      isGodarko: p.isGodarko,
      balls: 0,
      runsConceded: 0,
      wickets: 0,
      dots: 0,
      extras: 0,
    })),
  };
}

export function createMatch({
  mode = 'ai',
  aiDifficulty = 'Medium',
  maxOvers = MAX_OVERS,
  chaosRules = [],
  pitchCondition = null,
  player1,
  player2,
  roomCode = null,
}) {
  const safeOvers = clamp(Math.round(Number(maxOvers) || MAX_OVERS), 1, 20);
  const pickedPitch =
    PITCH_CONDITIONS.find((p) => p.id === pitchCondition) ||
    PITCH_CONDITIONS[Math.floor(Math.random() * PITCH_CONDITIONS.length)];
  const safeChaosRules = Array.isArray(chaosRules) ? [...new Set(chaosRules)] : [];
  const p1Name = sanitizeName(player1?.name, 'Team Alpha');
  const p2Name = sanitizeName(player2?.name, mode === 'ai' ? 'AI' : 'Team Bravo');
  const p1God = Boolean(player1?.godarkoUnlocked);
  const p2God = Boolean(player2?.godarkoUnlocked);
  const p1Shreyan = Boolean(player1?.shreyanUnlocked);
  const p2Shreyan = Boolean(player2?.shreyanUnlocked);

  const p1 = {
    slot: 0,
    profileId: player1?.profileId || null,
    name: p1Name,
    isAI: false,
    teamColor: player1?.teamColor || '#2563eb',
    equippedBatAbility: player1?.equippedBatAbility || null,
    equippedBowlAbility: player1?.equippedBowlAbility || null,
    selectedCosmetic: player1?.selectedCosmetic || 'default_bat',
    godarkoUnlocked: p1God,
    shreyanUnlocked: p1Shreyan,
    captainId: player1?.captainId || null,
    squad: buildPlayerSquad(player1?.squad, p1Name, p1God, p1Shreyan, player1?.captainId || null),
  };
  p1.chemistry = computeTeamChemistry(p1.squad);

  const p2 = {
    slot: 1,
    profileId: player2?.profileId || null,
    name: p2Name,
    isAI: mode === 'ai',
    teamColor: player2?.teamColor || '#dc2626',
    equippedBatAbility: player2?.equippedBatAbility || null,
    equippedBowlAbility: player2?.equippedBowlAbility || null,
    selectedCosmetic: player2?.selectedCosmetic || 'default_bat',
    godarkoUnlocked: p2God,
    shreyanUnlocked: p2Shreyan,
    captainId: player2?.captainId || null,
    squad: buildPlayerSquad(player2?.squad, p2Name, p2God, p2Shreyan, player2?.captainId || null),
  };
  p2.chemistry = computeTeamChemistry(p2.squad);

  return {
    matchId: generateId('match'),
    roomCode,
    mode,
    aiDifficulty: mode === 'ai' ? aiDifficulty : null,
    maxOvers: safeOvers,
    maxLegalBalls: safeOvers * BALLS_PER_OVER,
    chaosRules: safeChaosRules,
    pitchCondition: pickedPitch,
    theme: player1?.selectedTheme || 'classic_green',
    status: 'toss',
    players: [p1, p2],
    toss: {
      callerSlot: 0,
      call: null,
      result: null,
      winnerSlot: null,
      winnerName: null,
      decision: null,
    },
    currentInningsNumber: 1,
    isSuperOver: false,
    superOverPhase: 0, // 0 = regular match, 1 = SO inn1, 2 = SO inn2
    innings: [null, null],
    superOverInnings: [null, null],
    lastBall: null,
    result: null,
    patternMemory: {
      playerShots: [],
      playerDeliveries: [],
    },
    triggeredEvents: [],
    createdAt: new Date().toISOString(),
  };
}

function autoPickAIOpeners(match, innings) {
  const batTeam = match.players[innings.battingIdx];
  if (!batTeam.isAI) return;
  const order = batTeam.squad
    .map((p, slot) => ({ slot, score: p.batting + (p.role === 'Batsman' ? 8 : 0) }))
    .sort((a, b) => b.score - a.score);
  innings.strikerSlot = order[0].slot;
  innings.nonStrikerSlot = order[1].slot;
  innings.battingStats[innings.strikerSlot].didBat = true;
  innings.battingStats[innings.nonStrikerSlot].didBat = true;
  innings.needsOpeners = false;
}

function autoPickAIBowler(match, innings) {
  const bowlTeam = match.players[innings.bowlingIdx];
  if (!bowlTeam.isAI) return;
  const candidates = bowlTeam.squad
    .map((p, slot) => ({ slot, score: p.bowling + (p.role === 'Bowler' ? 10 : 0) + Math.random() * 8 }))
    .filter((c) => c.slot !== innings.lastBowlerSlot)
    .sort((a, b) => b.score - a.score);
  innings.bowlerSlot = candidates[0]?.slot ?? 0;
  innings.needsBowler = false;
}

function autoPickAINextBatter(match, innings) {
  const batTeam = match.players[innings.battingIdx];
  if (!batTeam.isAI) return;
  const survivingEndSlot = innings.newBatterAtNonStriker ? innings.strikerSlot : innings.nonStrikerSlot;
  const remaining = innings.battingStats
    .filter((b) => !b.out && b.slot !== survivingEndSlot)
    .map((b) => ({ slot: b.slot, score: batTeam.squad[b.slot].batting }))
    .sort((a, b) => b.score - a.score);
  if (remaining.length > 0) {
    if (innings.newBatterAtNonStriker) innings.nonStrikerSlot = remaining[0].slot;
    else innings.strikerSlot = remaining[0].slot;
    innings.battingStats[remaining[0].slot].didBat = true;
  }
  innings.needsNextBatter = false;
  innings.newBatterAtNonStriker = false;
}

export function performToss(match, call) {
  const normalized = String(call || 'Heads').toUpperCase() === 'TAILS' ? 'Tails' : 'Heads';
  const result = Math.random() < 0.5 ? 'Heads' : 'Tails';
  const winnerSlot = result === normalized ? match.toss.callerSlot : 1 - match.toss.callerSlot;
  match.toss = {
    ...match.toss,
    call: normalized,
    result,
    winnerSlot,
    winnerName: match.players[winnerSlot].name,
    decision: null,
  };
  return match.toss;
}

export function applyTossDecision(match, actorSlot, decision) {
  if (match.status !== 'toss') {
    throw new Error('Toss already completed.');
  }
  if (match.toss.winnerSlot === null) {
    throw new Error('Flip the coin first.');
  }
  if (actorSlot !== match.toss.winnerSlot && !match.players[match.toss.winnerSlot].isAI) {
    throw new Error('Only the toss winner can choose to bat or bowl.');
  }
  const normalized = String(decision || 'BAT').toUpperCase() === 'BOWL' ? 'BOWL' : 'BAT';
  match.toss.decision = normalized;

  const battingIdx = normalized === 'BAT' ? match.toss.winnerSlot : 1 - match.toss.winnerSlot;
  const bowlingIdx = 1 - battingIdx;

  match.currentInningsNumber = 1;
  const inn = createInningsState(
    battingIdx,
    bowlingIdx,
    match.players[battingIdx],
    match.players[bowlingIdx],
    null,
    match.maxLegalBalls ?? MAX_LEGAL_BALLS,
    MAX_WICKETS
  );
  match.innings[0] = inn;
  autoPickAIOpeners(match, inn);
  autoPickAIBowler(match, inn);
  match.status = 'active';
  return match;
}

export function startSecondInnings(match) {
  if (match.status !== 'innings_break') {
    throw new Error('Not at innings break.');
  }
  const first = match.innings[0];
  const battingIdx = first.bowlingIdx;
  const bowlingIdx = first.battingIdx;
  const target = first.runs + 1;

  match.currentInningsNumber = 2;
  const inn = createInningsState(
    battingIdx,
    bowlingIdx,
    match.players[battingIdx],
    match.players[bowlingIdx],
    target,
    match.maxLegalBalls ?? MAX_LEGAL_BALLS,
    MAX_WICKETS
  );
  match.innings[1] = inn;
  autoPickAIOpeners(match, inn);
  autoPickAIBowler(match, inn);
  match.status = 'active';
  match.lastBall = null;
  return match;
}

export function selectOpeners(match, actorSlot, strikerSlot, nonStrikerSlot) {
  const inn = getActiveInnings(match);
  if (!inn || !inn.needsOpeners) throw new Error('Openers are already selected.');
  if (match.mode === 'multiplayer' && actorSlot !== inn.battingIdx) {
    throw new Error('Only the batting team selects openers.');
  }
  const s = Number(strikerSlot);
  const ns = Number(nonStrikerSlot);
  const maxIdx = match.players[inn.battingIdx].squad.length - 1;
  if (!Number.isInteger(s) || !Number.isInteger(ns) || s < 0 || ns < 0 || s > maxIdx || ns > maxIdx || s === ns) {
    throw new Error('Select two different players for Striker and Non-Striker.');
  }
  inn.strikerSlot = s;
  inn.nonStrikerSlot = ns;
  inn.battingStats[s].didBat = true;
  inn.battingStats[ns].didBat = true;
  inn.needsOpeners = false;
  return inn;
}

export function selectNextBatter(match, actorSlot, batterSlot) {
  const inn = getActiveInnings(match);
  if (!inn || !inn.needsNextBatter) throw new Error('No new batter needed right now.');
  if (match.mode === 'multiplayer' && actorSlot !== inn.battingIdx) {
    throw new Error('Only the batting team selects the next batter.');
  }
  const slot = Number(batterSlot);
  const stat = inn.battingStats[slot];
  const survivingEndSlot = inn.newBatterAtNonStriker ? inn.strikerSlot : inn.nonStrikerSlot;
  if (!stat || stat.out || slot === survivingEndSlot) {
    throw new Error('Selected player is unavailable to bat.');
  }
  if (inn.newBatterAtNonStriker) {
    inn.nonStrikerSlot = slot;
  } else {
    inn.strikerSlot = slot;
  }
  stat.didBat = true;
  inn.needsNextBatter = false;
  inn.newBatterAtNonStriker = false;
  return inn;
}

export function selectBowler(match, actorSlot, bowlerSlot) {
  const inn = getActiveInnings(match);
  if (!inn || !inn.needsBowler) throw new Error('Bowler is already selected for this over.');
  if (match.mode === 'multiplayer' && actorSlot !== inn.bowlingIdx) {
    throw new Error('Only the bowling team selects the bowler.');
  }
  const slot = Number(bowlerSlot);
  const maxIdx = match.players[inn.bowlingIdx].squad.length - 1;
  if (!Number.isInteger(slot) || slot < 0 || slot > maxIdx) {
    throw new Error('Invalid bowler selection.');
  }
  if (inn.lastBowlerSlot !== null && slot === inn.lastBowlerSlot && maxIdx >= 1) {
    throw new Error('A bowler cannot bowl two consecutive overs. Choose another teammate.');
  }
  inn.bowlerSlot = slot;
  inn.needsBowler = false;
  return inn;
}

export function startSuperOver(match) {
  if (match.status !== 'super_over_break' && match.status !== 'super_over_inn_break') {
    throw new Error('Super Over is not ready.');
  }
  if (match.status === 'super_over_break') {
    // Real cricket rule: team that batted 2nd in regulation bats 1st in the Super Over!
    const regInn2 = match.innings[1];
    const batIdx = regInn2.battingIdx;
    const bowlIdx = regInn2.bowlingIdx;
    match.isSuperOver = true;
    match.superOverPhase = 1;
    const soInn = createInningsState(batIdx, bowlIdx, match.players[batIdx], match.players[bowlIdx], null, 6, 2);
    match.superOverInnings[0] = soInn;
    autoPickAIOpeners(match, soInn);
    autoPickAIBowler(match, soInn);
    match.status = 'active';
    match.lastBall = null;
  } else {
    const so1 = match.superOverInnings[0];
    match.superOverPhase = 2;
    const soInn = createInningsState(so1.bowlingIdx, so1.battingIdx, match.players[so1.bowlingIdx], match.players[so1.battingIdx], so1.runs + 1, 6, 2);
    match.superOverInnings[1] = soInn;
    autoPickAIOpeners(match, soInn);
    autoPickAIBowler(match, soInn);
    match.status = 'active';
    match.lastBall = null;
  }
  return match;
}

export function setFieldPreset(match, actorSlot, preset) {
  const inn = getActiveInnings(match);
  if (!inn) throw new Error('No active innings.');
  if (match.mode === 'multiplayer' && actorSlot !== inn.bowlingIdx) {
    throw new Error('Only the bowling team can change the field.');
  }
  if (!FIELD_PRESETS[preset]) throw new Error('Invalid field preset.');
  inn.fieldPreset = preset;
  return inn.fieldPreset;
}

export function reviewLastWicketDRS(match, actorSlot) {
  const inn = getActiveInnings(match);
  if (!inn || !inn.lastWicketDrs) throw new Error('No wicket available to review.');
  const info = inn.lastWicketDrs;
  if (info.wicketType !== 'LBW') {
    throw new Error('DRS review is only available for LBW dismissals.');
  }
  if (match.mode !== 'local' && actorSlot !== inn.battingIdx) {
    throw new Error('Only the batting team can request a DRS review.');
  }
  if (inn.drsReviews <= 0) throw new Error('No DRS reviews remaining in this innings.');
  inn.lastWicketDrs = null;

  // Higher overturn odds on LBW / Caught Behind; DOOMARKO wickets are never overturned!
  const overturnProb = info.isDoomWicket
    ? 0
    : info.wicketType === 'LBW'
      ? 0.42
      : info.wicketType === 'Caught Behind'
        ? 0.36
        : 0.22;

  const overturned = Math.random() < overturnProb;
  const tracking = {
    pitching: overturned ? 'OUTSIDE LEG' : 'IN LINE',
    impact: overturned && info.wicketType === 'LBW' ? 'UMPIRE CALL / OUTSIDE' : 'IN LINE',
    wickets: overturned ? 'MISSING STUMPS!' : 'HITTING STUMPS!',
    overturned,
    wicketType: info.wicketType,
    batterName: info.batterName,
    bowlerName: info.bowlerName,
    verdict: overturned ? 'NOT OUT' : 'OUT',
  };

  if (overturned) {
    // Restore batter cleanly! Successful review is retained!
    inn.wickets = Math.max(0, inn.wickets - 1);
    const bStat = inn.battingStats[info.dismissedSlot];
    if (bStat) {
      bStat.out = false;
      bStat.dismissal = 'not out';
    }
    const bwStat = inn.bowlingStats[info.bowlerSlot];
    if (bwStat && info.wicketType !== 'Run Out') {
      bwStat.wickets = Math.max(0, bwStat.wickets - 1);
    }
    inn.fallOfWickets.pop();
    inn.needsNextBatter = false;
    inn.newBatterAtNonStriker = false;
    if (match.lastBall) {
      match.lastBall.isWicket = false;
      match.lastBall.label = '0';
      match.lastBall.commentary = `DRS OVERTURNED! Hawk-Eye shows ${tracking.wickets} — ${info.batterName} is NOT OUT! Review retained!`;
    }
  } else {
    inn.drsReviews = Math.max(0, inn.drsReviews - 1);
    if (match.lastBall) {
      match.lastBall.commentary = `DRS UPHELD! Ball tracking confirms ${tracking.wickets} — ${info.batterName} stays OUT! Review lost.`;
    }
  }

  return tracking;
}

export function activatePowerOver(match, actorSlot, type) {
  const inn = getActiveInnings(match);
  if (!inn || match.status !== 'active') throw new Error('No active innings.');
  if (inn.powerOverBalls > 0) throw new Error('A Power Over is already active!');
  const isBattingSide = actorSlot === inn.battingIdx;
  if (type === 'double_runs') {
    if (!isBattingSide) throw new Error('Only the batting captain can call Double Runs Over.');
    if (inn.powerOverUsedBat) throw new Error('Double Runs Over already used this innings.');
    inn.powerOverUsedBat = true;
  } else if (type === 'thunder_over') {
    if (isBattingSide) throw new Error('Only the bowling captain can call Thunder Over.');
    if (inn.powerOverUsedBowl) throw new Error('Thunder Over already used this innings.');
    inn.powerOverUsedBowl = true;
  } else {
    throw new Error('Invalid Power Over type.');
  }
  inn.powerOverType = type;
  inn.powerOverBalls = 6;
  return { type, balls: 6 };
}

export function activatePowerUp(match, teamSlot, powerUpId, inventory = {}) {
  const inn = getActiveInnings(match);
  if (!inn || match.status !== 'active') throw new Error('Match is not active.');
  const team = match.players[teamSlot];
  const isBattingSide = teamSlot === inn.battingIdx;
  const actorCard = isBattingSide
    ? team?.squad?.[inn.strikerSlot]
    : team?.squad?.[inn.bowlerSlot];
  return activatePowerUpOnInnings({
    innings: inn,
    player: team,
    teamSlot,
    powerUpId,
    inventory,
    actorCard,
  });
}

export function getActiveInnings(match) {
  if (match.isSuperOver && match.superOverPhase > 0) {
    return match.superOverInnings[match.superOverPhase - 1];
  }
  return match.innings[match.currentInningsNumber - 1];
}

function formatOvers(legalBalls) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

const UNEXPECTED_EVENTS = [
  {
    type: 'TEACHER_SCOLDING',
    title: 'TEACHER IS HERE!',
    sub: 'Everyone is getting scolded! Hide the bat!',
    lines: [
      'Freeze! The teacher just walked in! Everyone is getting scolded — hide the bat under the bench right now!',
      'Busted! The maths teacher caught the whole class playing! Pretend that bat is a ruler and look serious!',
      'Red alert! Teacher at the door! Half the fielders just dived behind their desks pretending to read!',
    ],
  },
  {
    type: 'PRINCIPAL_PATROL',
    title: 'PRINCIPAL ALERT!',
    sub: 'Footsteps in the corridor! Act normal!',
    lines: [
      'Oh no! The Principal is outside the door! Complete silence in the classroom — whisper commentary only!',
      'Code red! The Principal just walked past the window! Somebody lock the door before we all get detention!',
      'Hearts stopped! Principal on patrol! Keep your notebooks open while the bowler walks back!',
    ],
  },
  {
    type: 'CHALK_DUST_STORM',
    title: 'CHALK STORM!',
    sub: 'Duster cloud exploded across the pitch!',
    lines: [
      'Chaos! Someone slammed the blackboard duster and created a full chalk dust storm across the crease!',
      'Zero visibility! A giant white cloud of chalk dust just drifted right across the pitch!',
    ],
  },
  {
    type: 'DOG_ON_GROUND',
    title: 'DOG ON PITCH!',
    sub: 'School dog stole the spare ball!',
    lines: [
      'Hold everything! A stray dog just trotted through the classroom door and ran off with the spare ball!',
      'Classic school cricket! Wait a second while the front-benchers chase a puppy past the stumps!',
    ],
  },
  {
    type: 'RECESS_BELL',
    title: 'RECESS CROWD!',
    sub: 'Whole corridor rushed in to watch!',
    lines: [
      'The recess bell just rang and thirty students from the next classroom squeezed into the doorway to cheer!',
      'Stadium vibes! The bell went off and now the whole floor is packed outside the window!',
    ],
  },
  {
    type: 'POWER_CUT',
    title: 'POWER CUT!',
    sub: 'Lights flickered — instant night thriller!',
    lines: [
      'Whoa! Power cut! The tube lights flickered and the ceiling fans groaned — instant floodlight thriller!',
      'Darkness for a second! Classroom lights just blinked right in the middle of the delivery!',
    ],
  },
  {
    type: 'MONITOR_SNITCH',
    title: 'NAME ON BOARD!',
    sub: 'Class monitor grabbed the chalk!',
    lines: [
      'Drama! The class monitor started writing names on the blackboard — and nobody cares, play on!',
      'Uh oh! Monitor warning! Three talkers on the board, zero regrets on the pitch!',
    ],
  },
  {
    type: 'WATER_BOTTLE_SAVE',
    title: 'BOTTLE SAVE!',
    sub: 'Steel bottle rolled onto the pitch!',
    lines: [
      'Clang! A steel water bottle rolled off the front bench and nearly turned into an extra fielder!',
      'What a noise! Someone knocked a metal water bottle down the aisle right as the ball zipped by!',
    ],
  },
];

function maybePickUnexpectedEvent(match, isGodarkoEvent, hasChaos, hasMilestone) {
  if (isGodarkoEvent || hasChaos || hasMilestone) return null;
  if (!Array.isArray(match.triggeredEvents)) match.triggeredEvents = [];
  const used = new Set(match.triggeredEvents);
  const available = UNEXPECTED_EVENTS.filter((ev) => !used.has(ev.type));
  if (available.length === 0) return null;
  // Higher chance (~28%, or ~55% in 2x Chaos Events mode!) strictly ONCE per match each!
  const eventChance = Array.isArray(match.chaosRules) && match.chaosRules.includes('double_events') ? 0.55 : 0.28;
  if (Math.random() > eventChance) return null;
  const chosen = pickRandom(available);
  match.triggeredEvents.push(chosen.type);
  return {
    type: chosen.type,
    title: chosen.title,
    sub: chosen.sub,
    line: pickRandom(chosen.lines),
  };
}

function computeShotOddsSingle({
  match,
  innings,
  battingPlayer,
  bowlingPlayer,
  batter,
  bowler,
  fielder,
  shot,
  shotDirection,
  delivery,
  directionQuality,
  timingAccuracy = 0.5,
  toughBall = false,
  wasFreeHit = false,
  isGodarkoSlayerDuel = false,
  effectiveMomentum = 0,
  justHitSix = false,
}) {
  const pitchCfg = match.pitchCondition || PITCH_CONDITIONS[0];
  const fieldCfg = FIELD_PRESETS[innings.fieldPreset] || FIELD_PRESETS.balanced;
  const isSpinDelivery = ['Googly', 'Doosra', 'Leg Spin', 'Off Spin'].includes(delivery);
  const pitchWktMod = isSpinDelivery ? (pitchCfg.spinWktMod || 0) : (pitchCfg.paceWktMod || 0);
  const sixesFrenzy = Array.isArray(match.chaosRules) && match.chaosRules.includes('sixes_only');
  // Post-Six cooldown disables On-Fire carryover so chances genuinely drop after hitting a 6!
  const batterOnFire = !justHitSix && (innings.consecutiveSixes || 0) + (innings.consecutiveFours || 0) >= 2;
  const onFireBonus = batterOnFire ? 0.08 : 0;
  const curBowlerBalls = innings.bowlingStats[innings.bowlerSlot]?.balls || 0;
  const fatiguePenalty = curBowlerBalls >= Math.max(12, Math.floor((match.maxLegalBalls || 30) * 0.45)) ? 0.05 : 0;

  const batChem = battingPlayer.chemistry || [];
  const bowlChem = bowlingPlayer.chemistry || [];
  const chemBatBonus = batChem.some((c) => c.id === 'legend_aura') ? 0.035 : 0;
  const captainChaseBonus = batter.isCaptain && innings.target !== null ? 0.04 : 0;
  const chemBowlBonus =
    (bowlChem.some((c) => c.id === 'pace_terror') && !isSpinDelivery ? 0.04 : 0) +
    (bowlChem.some((c) => c.id === 'spin_web') && isSpinDelivery ? 0.045 : 0) +
    (innings.powerOverType === 'thunder_over' && innings.powerOverBalls > 0 ? 0.075 : 0);
  const fieldChemBonus = bowlChem.some((c) => c.id === 'girls_power') ? 0.04 : 0;

  const batSlot = innings.battingIdx;
  const bowlSlot = innings.bowlingIdx;
  const batFreeze = hasActivePowerUp(innings, batSlot, 'freeze');
  const bowlFreeze = hasActivePowerUp(innings, bowlSlot, 'freeze');
  const batSuperHit = hasActivePowerUp(innings, batSlot, 'super_hit') || hasActivePowerUp(innings, batSlot, 'ultimate_power');
  const batInfinityBlitz = hasActivePowerUp(innings, batSlot, 'infinity_blitz');
  const batTitanArmor = hasActivePowerUp(innings, batSlot, 'titan_armor');
  const batQuantum = hasActivePowerUp(innings, batSlot, 'quantum_yorker');
  const bowlQuantum = hasActivePowerUp(innings, bowlSlot, 'quantum_yorker');
  const bowlThunder = hasActivePowerUp(innings, bowlSlot, 'thunder_strike');
  const batCalmFocus = hasActivePowerUp(innings, batSlot, 'time_extension');

  // Rhythm momentum: starts at 0 (high 1/2, lower 4/6), builds +1 per non-6 ball up to 4 (high 4/6!),
  // and resets straight to 0 + brief cooldown right after hitting a 6!
  const mom = justHitSix || bowlThunder ? 0 : clamp(effectiveMomentum + (batCalmFocus ? 2 : 0) + (batQuantum ? 3 : 0), 0, MAX_MOMENTUM);
  const momSixBoost = mom * 0.095;     // 0 -> +0.00, 4 -> +0.38
  const momFourBoost = mom * 0.095;    // 0 -> +0.00, 4 -> +0.38
  const momOutDrop = mom * 0.025;      // 0 -> -0.00, 4 -> -0.10
  const postSixPenalty = justHitSix ? 0.08 : 0;
  const postSixWktBoost = justHitSix ? 0.05 : 0;

  // Bowler's Tough Ball & Quantum Lock pressure: cuts 4/6 chances & boosts wicket/dot threat
  const toughPenalty = (toughBall ? 0.14 : 0) + (bowlQuantum ? 0.22 : 0);
  const toughWktBoost = (toughBall ? 0.09 : 0) + (bowlQuantum ? 0.16 : 0) + (bowlThunder ? 0.12 : 0);

  // Strong skill & rarity-tier scaling so better stats unmistakably play better!
  const rawSkillGap = (batter.batting - bowler.bowling) / 100;
  const statDiff = clamp(rawSkillGap + captainChaseBonus + (bowlFreeze ? 0 : chemBatBonus), -0.45, 0.45);
  const rarityTier = (r) => (r === 'Legendary' ? 3 : r === 'Rare' ? 2 : 1);
  const batTier = batter.isGodarko ? 4 : rarityTier(batter.rarity);
  const bowlTier = bowler.isGodarko ? 4 : rarityTier(bowler.rarity);
  const tierGap = batTier - bowlTier;
  // Slightly harder for a lower-tier bowler to dismiss a higher-tier / Legendary batter (and vice versa!)
  const legendBatResistance = tierGap > 0 && !isGodarkoSlayerDuel ? tierGap * 0.045 : 0;
  const legendBowlPressure = tierGap < 0 ? Math.abs(tierGap) * 0.035 : 0;
  const tierBoundaryEdge = tierGap > 0 ? tierGap * 0.035 : tierGap * 0.025;

  const slayerWicketBoost = isGodarkoSlayerDuel ? 0.14 : 0;
  const fieldFactor = clamp((fielder.fielding - 60) / 100 + fieldChemBonus, -0.25, 0.45);
  const matchup = MATCHUP_MATRIX[delivery]?.[shot] ?? 0;
  const dirMatch = directionQuality || (DIRECTION_MATCHUP[delivery]?.[shotDirection] || 'good');
  const predictionCorrect = dirMatch === 'sweet';

  const isFinalOver = (match.maxLegalBalls ?? MAX_LEGAL_BALLS) - innings.legalBalls <= 6;
  const rawBatAbilityBonus =
    (battingPlayer.equippedBatAbility === 'blackboard_smash' && predictionCorrect && (shot === 'Four' || shot === 'Six') ? 0.07 : 0) +
    (battingPlayer.equippedBatAbility === 'chalk_sweep' && bowler.bowlingStyle === 'spin' ? 0.08 : 0) +
    (battingPlayer.equippedBatAbility === 'last_bench_finisher' && isFinalOver && (shot === 'Four' || shot === 'Six') ? 0.09 : 0) +
    (battingPlayer.equippedBatAbility === 'strike_rotator' && shot === 'Double' ? 0.10 : 0) +
    (batter.abilityKey === 'boundary_magnet' && (shot === 'Four' || shot === 'Six') ? 0.04 : 0) +
    (batter.abilityKey === 'power_loft' && shot === 'Six' ? 0.05 : 0);
  const batAbilityBonus = (bowlFreeze ? 0 : clamp(rawBatAbilityBonus, 0, 0.14)) + (batSuperHit ? 0.24 : 0) + (batInfinityBlitz ? 0.28 : 0);

  const batSafetyBonus = clamp(
    (battingPlayer.equippedBatAbility === 'frontbench_eye' && timingAccuracy > 0.45 ? 0.05 : 0) +
    (battingPlayer.equippedBatAbility === 'iron_deflect' && (shot === 'Defend' || shot === 'Single') ? 0.06 : 0) +
    (batter.abilityKey === 'steady_hands' && (shot === 'Defend' || shot === 'Single') ? 0.04 : 0) +
    (batter.abilityKey === 'clutch_calm' && innings.wickets >= 5 ? 0.04 : 0) +
    (batCalmFocus ? 0.06 : 0) +
    (batTitanArmor ? 0.18 : 0),
    0,
    0.26
  );

  const rawBowlDeceptionBonus =
    (bowlingPlayer.equippedBowlAbility === 'duster_cloud' && bowler.bowlingStyle === 'spin' ? 0.07 : 0) +
    (bowlingPlayer.equippedBowlAbility === 'last_bell_yorker' && bowler.bowlingStyle === 'pace' ? 0.08 : 0) +
    (bowlingPlayer.equippedBowlAbility === 'bouncer_barrage' && (delivery === 'Bouncer' || delivery === 'Reverse Swing') ? 0.08 : 0) +
    (bowlingPlayer.equippedBowlAbility === 'mystery_grip' && (delivery === 'Googly' || delivery === 'Doosra') ? 0.09 : 0) +
    (bowlingPlayer.equippedBowlAbility === 'pressure_squeeze' && (shot === 'Four' || shot === 'Six') ? 0.07 : 0) +
    (bowler.abilityKey === 'phantom_googly' && (delivery === 'Googly' || delivery === 'Doosra') ? 0.05 : 0) +
    (bowler.abilityKey === 'toe_crusher' && (delivery === 'Yorker' || delivery === 'Reverse Swing') ? 0.05 : 0);
  const bowlDeceptionBonus = batFreeze ? 0 : clamp(rawBowlDeceptionBonus, 0, 0.14);
  const totalBowlEdge = batFreeze ? 0 : clamp(bowlDeceptionBonus + chemBowlBonus + pitchWktMod - fatiguePenalty * 0.5, -0.06, 0.18);

  if (shot === 'Six') {
    const outChance = wasFreeHit ? 0 : clamp(
      0.30 +
        slayerWicketBoost +
        fieldCfg.wicketMod * 0.70 +
        totalBowlEdge * 0.70 +
        toughWktBoost +
        postSixWktBoost +
        legendBowlPressure +
        Math.max(0, -matchup) * 0.45 -
        statDiff * 0.45 -
        legendBatResistance -
        batSafetyBonus -
        momOutDrop +
        (sixesFrenzy ? -0.10 : 0) +
        (dirMatch === 'sweet' ? -0.08 : dirMatch === 'mismatch' ? 0.05 : 0) +
        (0.5 - timingAccuracy) * 0.18,
      0.05,
      0.58
    );
    const sixChanceRaw = clamp(
      0.16 +
        momSixBoost +
        statDiff * 0.52 +
        tierBoundaryEdge +
        matchup * 0.50 +
        batAbilityBonus +
        onFireBonus * 0.65 +
        fatiguePenalty * 0.6 +
        (pitchCfg.sixMod || 0) +
        (sixesFrenzy ? 0.22 : 0) +
        (dirMatch === 'sweet' ? 0.12 : dirMatch === 'mismatch' ? -0.05 : 0) +
        (timingAccuracy - 0.5) * 0.18 +
        (wasFreeHit ? 0.18 : 0) -
        totalBowlEdge * 0.40 -
        toughPenalty -
        postSixPenalty,
      0.05,
      0.78
    );
    const sixChance = Math.min(sixChanceRaw, Math.max(0, 1 - outChance));
    const missChance = Math.max(0, 1 - outChance - sixChance);
    return { out: outChance, r6: sixChance, r4: 0, r2: 0, r1: 0, r0: missChance, fieldFactor, totalBowlEdge };
  }

  const baseWicketRisk = { Defend: 0.02, Single: 0.04, Double: 0.072, Four: 0.14 }[shot];
  const dirWktMod = dirMatch === 'sweet' ? -0.06 : dirMatch === 'mismatch' ? 0.04 : 0;
  const timingWktMod = (0.5 - timingAccuracy) * 0.10;
  const rawOut = clamp(
    baseWicketRisk +
      slayerWicketBoost +
      fieldCfg.wicketMod * 0.70 +
      totalBowlEdge * 0.65 +
      toughWktBoost +
      postSixWktBoost +
      legendBowlPressure +
      Math.max(0, -matchup) * 0.40 -
      statDiff * 0.34 -
      legendBatResistance * 0.85 -
      batSafetyBonus -
      (shot === 'Four' ? momOutDrop * 0.8 : momOutDrop * 0.4) +
      dirWktMod +
      timingWktMod,
    0.01,
    0.55
  );
  // Free Hit prevents non-Run-Out dismissals (only tiny run-out risk on 1/2)
  const outChance = wasFreeHit ? ((shot === 'Single' || shot === 'Double') ? rawOut * 0.2 : 0) : rawOut;
  const safe = Math.max(0, 1 - outChance);

  const scorePower = clamp(
    0.58 +
      statDiff * 0.62 +
      tierBoundaryEdge +
      matchup * 0.65 +
      batAbilityBonus +
      onFireBonus * 0.60 +
      fatiguePenalty * 0.55 +
      (shot === 'Four' ? fieldCfg.fourMod * 0.75 + (pitchCfg.fourMod || 0) - Math.max(0, fieldFactor) * 0.12 : 0) +
      (sixesFrenzy ? 0.14 : 0) -
      totalBowlEdge * 0.40 -
      toughPenalty +
      (dirMatch === 'sweet' ? 0.14 : dirMatch === 'mismatch' ? -0.05 : 0) +
      (timingAccuracy - 0.5) * 0.22,
    0.16,
    0.96
  );

  let r4 = 0, r2 = 0, r1 = 0, r0 = 0;
  if (shot === 'Defend') {
    r1 = safe * 0.30;
    r0 = safe * 0.70;
  } else if (shot === 'Single') {
    const p1 = clamp(0.76 + (scorePower - 0.58) * 0.22, 0.50, 0.86);
    const p2 = clamp(0.14 - mom * 0.01 + (scorePower - 0.58) * 0.12, 0.06, 0.24);
    r1 = safe * p1;
    r2 = safe * Math.min(p2, 1 - p1);
    r0 = Math.max(0, safe - r1 - r2);
  } else if (shot === 'Double') {
    const p2 = clamp(0.56 + (scorePower - 0.58) * 0.35 - (toughBall ? 0.08 : 0), 0.28, 0.72);
    const p1 = clamp(0.28, 0.18, Math.max(0, 1 - p2));
    r2 = safe * p2;
    r1 = safe * Math.min(p1, 1 - p2);
    r0 = Math.max(0, safe - r2 - r1);
  } else if (shot === 'Four') {
    // At mom=0: 4 is modest (~28%), 1 & 2 are HIGH (~56% combined!). As mom or stats climb -> 4 climbs strongly!
    const p4 = clamp(0.28 + momFourBoost + (scorePower - 0.58) * 0.55 - (toughBall ? 0.10 : 0) - postSixPenalty, 0.08, 0.84);
    const rem = Math.max(0, 1 - p4);
    const p2 = rem * 0.44;
    const p1 = rem * 0.38;
    const p0 = rem * 0.18;
    r4 = safe * p4;
    r2 = safe * p2;
    r1 = safe * p1;
    r0 = safe * p0;
  }

  return { out: outChance, r6: 0, r4, r2, r1, r0, fieldFactor, totalBowlEdge };
}

export function computePreviewShotOdds(match, innings) {
  if (!match || !innings) return null;
  const batTeam = match.players[innings.battingIdx];
  const bowlTeam = match.players[innings.bowlingIdx];
  const batter = batTeam?.squad[innings.strikerSlot];
  const bowler = bowlTeam?.squad[innings.bowlerSlot];
  const fielder = bowlTeam?.squad[(innings.bowlerSlot + 2) % bowlTeam.squad.length];
  if (!batter || !bowler || !fielder) return null;

  const isGodBat = Boolean(batter.isGodarko);
  const isGodBowl = Boolean(bowler.isGodarko);
  const isShreyanBowl = Boolean(bowler.isShreyanLegend);
  const isSlayer = isGodBat && isShreyanBowl;

  const outMap = {};
  const allowed = getDeliveriesForStyle(bowler.bowlingStyle).map((d) => d.id);
  const mom = innings.battingStats[innings.strikerSlot]?.momentum || 0;
  const justHitSix = Boolean(innings.battingStats[innings.strikerSlot]?.justHitSix);

  for (const dir of SHOT_DIRECTIONS) {
    outMap[dir.id] = {};
    for (const sh of SHOTS) {
      if (isGodBat && !isShreyanBowl) {
        outMap[dir.id][sh.id] = { r6: 100, r4: 0, r2: 0, r1: 0, r0: 0, out: 0 };
        continue;
      }
      if (isGodBowl) {
        outMap[dir.id][sh.id] = { r6: 0, r4: 0, r2: 0, r1: 0, r0: 0, out: 100 };
        continue;
      }
      let acc = { r6: 0, r4: 0, r2: 0, r1: 0, r0: 0, out: 0 };
      for (const del of allowed) {
        const p = computeShotOddsSingle({
          match,
          innings,
          battingPlayer: batTeam,
          bowlingPlayer: bowlTeam,
          batter,
          bowler,
          fielder,
          shot: sh.id,
          shotDirection: dir.id,
          delivery: del,
          timingAccuracy: 0.5,
          toughBall: false,
          wasFreeHit: Boolean(innings.freeHit),
          isGodarkoSlayerDuel: isSlayer,
          effectiveMomentum: mom,
          justHitSix,
        });
        acc.r6 += p.r6;
        acc.r4 += p.r4;
        acc.r2 += p.r2;
        acc.r1 += p.r1;
        acc.r0 += p.r0;
        acc.out += p.out;
      }
      const n = Math.max(1, allowed.length);
      outMap[dir.id][sh.id] = {
        r6: Math.round((acc.r6 / n) * 100),
        r4: Math.round((acc.r4 / n) * 100),
        r2: Math.round((acc.r2 / n) * 100),
        r1: Math.round((acc.r1 / n) * 100),
        r0: Math.round((acc.r0 / n) * 100),
        out: Math.round((acc.out / n) * 100),
      };
    }
  }
  return outMap;
}

function pickCommentary({
  delivery,
  shot,
  shotDirection = 'straight',
  toughBall = false,
  runs,
  isWicket,
  wicketType,
  isExtra,
  extraType,
  predictionCorrect,
  timingQuality,
  batterName,
  bowlerName,
  isGodarkoBat,
  isGodarkoBowl,
  shreyanSlayedGodarko,
  clash,
  missedSix,
  milestone,
  chaosEvent,
  unexpectedEvent,
  chaseContext,
}) {
  if (shreyanSlayedGodarko) {
    return pickRandom([
      `Stop everything! History just happened! Legendary Shreyan Panda breaks Doomarko and sends him packing (${wicketType})!`,
      `Unbelievable scene in the classroom! Shreyan Panda just dismissed Doomarko! Call the principal right now!`,
      `The unstoppable has fallen! Shreyan Panda takes down Doomarko with a killer ${delivery}!`,
    ]);
  }
  if (chaosEvent?.type === 'WINDOW_BROKEN') {
    return pickRandom([
      `Smash! Glass everywhere! Back-to-back sixes by ${batterName} just shattered the classroom window! Who is paying for that?!`,
      `Window broken! Two massive sixes in a row! That ball flew straight out into the playground!`,
      `Crash! ${batterName} just broke window number ${chaosEvent.count}! The whole school heard that one!`,
    ]);
  }
  if (chaosEvent?.type === 'CEILING_FAN_HIT') {
    return `Oh no! Three sixes in a row! ${batterName} just smashed the spinning ceiling fan! Sparks flying across the desks!`;
  }
  if (chaosEvent?.type === 'PRINCIPAL_ALERT') {
    return `Code red! Four straight sixes! The principal is walking down the corridor — hide the bat, hide the stumps!`;
  }
  if (milestone?.type === 'HATTRICK') {
    return `Hat-trick! Three wickets in three balls for ${bowlerName}! Absolute mayhem — students are dancing on the benches!`;
  }
  if (milestone?.type === 'HUNDRED') {
    return `Century! One hundred unforgettable runs for ${batterName}! Raise the bat to the blackboard!`;
  }
  if (milestone?.type === 'FIFTY') {
    return `Fifty up! Blazing half-century for ${batterName}! The classroom roof is lifting off!`;
  }
  if (milestone?.type === '5_WICKETS') {
    return `Five-wicket haul! ${bowlerName} is tearing through the entire batting order! Pure destruction!`;
  }
  if (milestone?.type === '3_WICKETS') {
    return `Three wickets already for ${bowlerName}! Unplayable bowling in Period 5!`;
  }
  if (clash) {
    return `Doomarko versus Doomarko! A cosmic shockwave rockets the ${delivery} clean out the window for six!`;
  }

  let base = '';
  if (isGodarkoBat) {
    base = pickRandom([
      `Doomarko strikes again! Launches ${bowlerName}'s ${delivery} straight into orbit for six!`,
      `No mercy from Doomarko! Treats that ${delivery} like a paper plane — massive six!`,
      `Boom! Six more! Nobody can stop Doomarko right now!`,
    ]);
  } else if (isGodarkoBowl) {
    base = pickRandom([
      `Stumps shattered! Doomarko's lethal ${delivery} sends ${batterName} straight back to the bench!`,
      `Wicket! Purple-gold thunder from Doomarko freezes ${batterName}!`,
      `Timber flies across the classroom! You cannot survive a Doomarko ${delivery}!`,
    ]);
  } else if (isExtra) {
    base = pickRandom([
      `${extraType}! Slipped right off the chalk dust — free run and re-bowl!`,
      `${extraType}! ${bowlerName} sprayed it near the dustbin — bonus run!`,
    ]);
  } else if (isWicket) {
    if (wicketType === 'Run Out') {
      base = pickRandom([
        `Run out! Bullet throw off the back bench catches ${batterName} miles short!`,
        `Direct hit! Lightning classroom fielding ends ${batterName}'s stay!`,
      ]);
    } else {
      base = pickRandom([
        `Out! ${wicketType}! ${bowlerName}'s wicked ${delivery} fools ${batterName}! What a roar!`,
        `Timber! ${bowlerName} outsmarts ${batterName} with a peach of a ${delivery}!`,
        `Gone! The whole class erupts as ${batterName} walks back (${wicketType})!`,
      ]);
    }
  } else if (missedSix) {
    base = pickRandom([
      `Whoosh! Fresh air! ${batterName} swung for the sky on that ${delivery} and missed completely!`,
      `Swing and a miss! ${bowlerName} grins as the ${delivery} zips right past the willow!`,
      `Big gamble, zero contact! ${batterName} wanted six, got pure classroom breeze!`,
    ]);
  } else if (runs === 6) {
    const dirWord = DIRECTION_LABELS[shotDirection] || 'Straight';
    base = pickRandom([
      `Huge six toward ${dirWord}! ${batterName} launches the ${delivery} over the ${shotDirection === 'off' ? 'windows' : shotDirection === 'leg' ? 'classroom door' : 'back benches'}! ${predictionCorrect ? 'Cleanest line pickup!' : 'Pure muscle!'}`,
      `Outta the room on the ${dirWord}! ${batterName} crushes ${bowlerName} for a colossal six!`,
      `Kaboom! Six runs! That ${delivery} is flying over the ${shotDirection === 'off' ? 'window ledge' : shotDirection === 'leg' ? 'corridor door' : 'school courtyard'}!`,
      `Maximum! Textbook ${dirWord} power from ${batterName} — the benches are bouncing!`,
      `Goodbye ball! That ${delivery} just vanished into the afternoon sky for six!`,
    ]);
  } else if (runs === 4) {
    const dirWord = DIRECTION_LABELS[shotDirection] || 'Straight';
    base = pickRandom([
      `Cracking four to the ${dirWord}! ${batterName} smashes the ${delivery} past the front row!`,
      `Bullet to the ${dirWord} boundary! Sweet shot by ${batterName} for four runs!`,
      `Pierced the desks on the ${dirWord}! Glorious classroom four!`,
      `Crunched! Sounded like pure thunder off the bat — racing away for four!`,
      `Precision! Right through the ${dirWord} gap for a sizzling boundary!`,
    ]);
  } else if (runs === 2) {
    base = pickRandom([
      `Quick double! ${batterName} threads the middle aisle for two!`,
      `Smart hustle! Two stolen runs right between the benches.`,
    ]);
  } else if (runs === 1) {
    base = pickRandom([
      `Tidy single! ${batterName} nudges the ${delivery} and rotates strike.`,
      `Easy one! Keeps the chalk scoreboard ticking.`,
    ]);
  } else if (timingQuality === 'mistimed') {
    base = `Dot ball! ${batterName} mistimed that ${shot} against the ${delivery} — pressure rises!`;
  } else {
    base = pickRandom([
      `Solid dot! ${bowlerName} keeps it tight with a disciplined ${delivery}.`,
      `No run! Electric energy in the classroom field!`,
      `Tight line! ${bowlerName} refuses to give an inch off that ${delivery}.`,
      `Straight to the desk fielder! Zero run, maximum tension!`,
    ]);
  }

  // Append unexpected classroom comedy event!
  if (unexpectedEvent?.line) {
    base += ` ${unexpectedEvent.line}`;
  }

  // Append energetic streak & target/chase context!
  if (chaosEvent?.type === 'DESK_SMASH') {
    base += ` Back-to-back fours — notebooks flying off the front desks!`;
  } else if (chaosEvent?.type === 'PRESSURE_COOKER') {
    base += ` Three straight dots! Pin-drop silence in the classroom — pressure cooker!`;
  } else if (chaosEvent?.type === 'HATTRICK_BALL') {
    base += ` Hat-trick ball coming up! Stand on your benches!`;
  }

  if (chaseContext?.won) {
    base += ` Target chased down! Match over — champions!`;
  } else if (chaseContext?.target !== null && chaseContext?.runsNeeded > 0) {
    if (chaseContext.ballsRemaining === 6) {
      base += ` Final over! Need ${chaseContext.runsNeeded} runs from 6 balls!`;
    } else if (chaseContext.ballsRemaining <= 5 && chaseContext.runsNeeded <= 18) {
      base += ` Crunch time! ${chaseContext.runsNeeded} needed from ${chaseContext.ballsRemaining} ball${chaseContext.ballsRemaining === 1 ? '' : 's'}!`;
    } else if (runs >= 4 || isWicket) {
      base += ` Target ${chaseContext.target}: need ${chaseContext.runsNeeded} from ${chaseContext.ballsRemaining} balls!`;
    }
  } else if (chaseContext?.ballsRemaining === 6 && chaseContext?.target === null) {
    base += ` Final over of the first innings! Finish big!`;
  }

  const toughPrefix = toughBall && !isExtra ? 'TOUGH BALL! ' : '';
  return `${toughPrefix}${base}`;
}

export function resolveDelivery(match, bowlerMove, batterMove) {
  if (match.status !== 'active') {
    throw new Error('Match is not currently active.');
  }

  const innings = getActiveInnings(match);
  if (!innings) throw new Error('Innings not initialized.');
  if (innings.needsOpeners || innings.needsNextBatter || innings.needsBowler) {
    throw new Error('Select batter and bowler before bowling this delivery.');
  }

  const battingPlayer = match.players[innings.battingIdx];
  const bowlingPlayer = match.players[innings.bowlingIdx];
  const batter = battingPlayer.squad[innings.strikerSlot];
  const bowler = bowlingPlayer.squad[innings.bowlerSlot];
  const fielder = bowlingPlayer.squad[(innings.bowlerSlot + 2) % bowlingPlayer.squad.length];

  const delivery = bowlerMove?.delivery;
  const shot = batterMove?.shot;
  const rawDir = batterMove?.shotDirection ? String(batterMove.shotDirection).toLowerCase() : null;
  const shotDirection = SHOT_DIRECTION_SET.has(rawDir) ? rawDir : 'straight';
  const prediction = batterMove?.prediction || null;

  if (!DELIVERY_SET.has(delivery)) {
    throw new Error(`Invalid delivery type: ${delivery}`);
  }
  if (!SHOT_SET.has(shot)) {
    throw new Error(`Invalid shot type: ${shot}`);
  }

  // Enforce bowler style restriction (pace only vs spin only; GODARKO gets all!)
  const allowedDeliveries = getDeliveriesForStyle(bowler.bowlingStyle).map((d) => d.id);
  if (!allowedDeliveries.includes(delivery)) {
    throw new Error(`${bowler.name} is a ${bowler.bowlingStyle} bowler and cannot bowl ${delivery}.`);
  }

  // GODARKO passive unstoppable powers — ONLY Legendary SHREYAN PANDA can get GODARKO out!
  const isGodarkoBat = Boolean(batter.isGodarko);
  const isGodarkoBowl = Boolean(bowler.isGodarko);
  const isShreyanBowl = Boolean(bowler.isShreyanLegend);
  const isGodarkoSlayerDuel = isGodarkoBat && isShreyanBowl;
  const wasFreeHit = Boolean(innings.freeHit);
  const fieldCfg = FIELD_PRESETS[innings.fieldPreset] || FIELD_PRESETS.balanced;
  innings.lastWicketDrs = null;

  const rawTiming = Number.isFinite(Number(batterMove?.timing)) ? clamp(Number(batterMove.timing), 0, 1) : 0.5;
  const timingAccuracy = 1 - Math.min(1, Math.abs(rawTiming - 0.5) * 2);
  const timingQuality = timingAccuracy >= 0.78 ? 'perfect' : timingAccuracy >= 0.45 ? 'good' : 'mistimed';

  // Bowler's tactical Tough Ball weapon (max TOUGH_BALLS_PER_OVER per over!)
  const requestedToughBall = Boolean(bowlerMove?.toughBall);
  const canBowlTough = (innings.toughBallsLeftInOver ?? TOUGH_BALLS_PER_OVER) > 0;
  const isToughBall = requestedToughBall && canBowlTough && !isGodarkoBowl;
  if (isToughBall) {
    innings.toughBallsLeftInOver = Math.max(0, (innings.toughBallsLeftInOver ?? TOUGH_BALLS_PER_OVER) - 1);
  }
  const batterMomentumBefore = innings.battingStats[innings.strikerSlot]?.momentum || 0;
  const batterJustHitSixBefore = Boolean(innings.battingStats[innings.strikerSlot]?.justHitSix);

  match.patternMemory.playerShots.push(shot);
  match.patternMemory.playerDeliveries.push(delivery);
  if (match.patternMemory.playerShots.length > 24) match.patternMemory.playerShots.shift();
  if (match.patternMemory.playerDeliveries.length > 24) match.patternMemory.playerDeliveries.shift();

  // Batsman plays a chosen side (Off Side / Straight / Leg Side) instead of guessing the delivery!
  // Fallback to legacy `prediction` only if an old client omits `shotDirection`.
  const directionQuality = rawDir
    ? (DIRECTION_MATCHUP[delivery]?.[shotDirection] || 'good')
    : (prediction ? (prediction === delivery ? 'sweet' : 'mismatch') : 'good');
  const predictionCorrect = directionQuality === 'sweet';

  let runs = 0;
  let isExtra = false;
  let extraType = null;
  let isWicket = false;
  let wicketType = null;
  let godarkoEvent = null;
  let shreyanSlayedGodarko = false;
  let clash = false;
  let missedSix = false;
  let legalDelivery = true;

  if (isGodarkoBat && isGodarkoBowl) {
    clash = true;
    godarkoEvent = 'clash';
    runs = 6;
  } else if (isGodarkoBat && !isShreyanBowl) {
    // Against every bowler EXCEPT Legendary Shreyan Panda: GODARKO cannot get out & hits EVERY ball for 6!
    godarkoEvent = 'batting';
    runs = 6;
  } else if (isGodarkoBowl) {
    // GODARKO takes a WICKET on EVERY ball he bowls!
    godarkoEvent = 'bowling';
    isWicket = true;
    wicketType = 'DOOMARKO Shatter';
  } else {
    // Unified single-source-of-truth odds engine (identical math to live HUD preview!)
    const baseExtra = clamp(0.04 - (bowler.bowling - 60) * 0.0003, 0.025, 0.055);
    const extraBase = bowlingPlayer.equippedBowlAbility === 'golden_line' ? baseExtra * 0.45 : baseExtra;
    const extraChance = extraBase + (isToughBall ? 0.05 : 0); // Tough Ball carries higher Wide/No Ball risk!
    const rngExtra = Math.random();

    if (rngExtra < extraChance) {
      isExtra = true;
      legalDelivery = false;
      extraType = rngExtra < extraChance * 0.65 ? 'Wide' : 'No Ball';
      runs = 1;
      if (extraType === 'No Ball') {
        innings.freeHit = true; // Next legal ball is a FREE HIT!
      }
    } else {
      const probs = computeShotOddsSingle({
        match,
        innings,
        battingPlayer,
        bowlingPlayer,
        batter,
        bowler,
        fielder,
        shot,
        shotDirection,
        delivery,
        directionQuality,
        timingAccuracy,
        toughBall: isToughBall,
        wasFreeHit,
        isGodarkoSlayerDuel,
        effectiveMomentum: batterMomentumBefore,
        justHitSix: batterJustHitSixBefore,
      });

      const roll = Math.random();
      if (roll < probs.out) {
        isWicket = true;
        wicketType = wasFreeHit ? 'Run Out' : (WICKET_TYPES[delivery] || (shot === 'Six' ? 'Caught' : 'Bowled'));
        if (isGodarkoSlayerDuel && !wasFreeHit) shreyanSlayedGodarko = true;
        if (!wasFreeHit && (shot === 'Single' || shot === 'Double') && Math.random() < clamp(0.24 + probs.fieldFactor * 0.22 - (battingPlayer.equippedBatAbility === 'strike_rotator' ? 0.10 : 0), 0.08, 0.45)) {
          wicketType = 'Run Out';
        }
        runs = 0;
      } else if (shot === 'Six') {
        if (roll < probs.out + probs.r6) {
          runs = 6;
        } else {
          runs = 0;
          missedSix = true;
        }
      } else {
        let cursor = probs.out;
        if (roll < (cursor += probs.r4)) runs = 4;
        else if (roll < (cursor += probs.r2)) runs = 2;
        else if (roll < (cursor += probs.r1)) runs = 1;
        else runs = 0;
      }
    }
  }

  // Apply Strategic Power-Ups: Shield, Second Chance, Double Score, Score Multiplier (3x), Critical Strike, Ultimate Power!
  const powerUpEvents = [];
  const batIdxNow = innings.battingIdx;
  const hasDoubleScore = hasActivePowerUp(innings, batIdxNow, 'double_score');
  const hasTripleScore = hasActivePowerUp(innings, batIdxNow, 'score_multiplier');
  const hasUltimate = hasActivePowerUp(innings, batIdxNow, 'ultimate_power');
  const hasCrit = hasActivePowerUp(innings, batIdxNow, 'critical_strike');
  const hasShield = hasActivePowerUp(innings, batIdxNow, 'shield');
  const hasTitanArmor = hasActivePowerUp(innings, batIdxNow, 'titan_armor');
  const hasInfinityBlitz = hasActivePowerUp(innings, batIdxNow, 'infinity_blitz');
  const hasThunderBat = hasActivePowerUp(innings, batIdxNow, 'thunder_strike');
  const hasSecondChance = hasActivePowerUp(innings, batIdxNow, 'second_chance');

  // Defensive saves trigger cleanly on failed outcomes (never overwrite DOOMARKO bowler unless Shield? Let Shield/Ultimate protect non-DOOM wickets!)
  if (!isExtra && !isGodarkoBowl && (isWicket || missedSix || (runs === 0 && shot !== 'Defend'))) {
    if (hasSecondChance) {
      consumeSingleUsePowerUp(innings, batIdxNow, 'second_chance');
      isWicket = false;
      wicketType = null;
      missedSix = false;
      legalDelivery = false; // Does NOT consume a legal delivery — free retry!
      runs = 0;
      powerUpEvents.push({ id: 'second_chance', label: 'SECOND CHANCE! FREE RETRY!' });
    } else if (isWicket && (hasShield || hasTitanArmor || hasUltimate)) {
      if (hasShield) consumeSingleUsePowerUp(innings, batIdxNow, 'shield');
      else if (hasTitanArmor) consumeSingleUsePowerUp(innings, batIdxNow, 'titan_armor');
      isWicket = false;
      wicketType = null;
      runs = 0;
      powerUpEvents.push({
        id: hasShield ? 'shield' : hasTitanArmor ? 'titan_armor' : 'ultimate_power',
        label: hasShield
          ? 'SHIELD BROKEN — WICKET SAVED!'
          : hasTitanArmor
            ? 'TITAN ARMOR ABSORBED WICKET!'
            : 'ULTIMATE SHIELD SAVED WICKET!',
      });
    }
  }

  // Thunder Strike batting: non-wicket dot balls turn into a crisp 2 runs!
  if (!isExtra && !isWicket && !isGodarkoBowl && hasThunderBat && runs === 0) {
    runs = 2;
    missedSix = false;
    powerUpEvents.push({ id: 'thunder_strike', label: 'THUNDER STRIKE! NO DOT (+2)!' });
  }

  // Apply Double Runs Captain Power Over + Offensive Power-Up Multipliers!
  const isDoubleRunsOver = innings.powerOverType === 'double_runs' && innings.powerOverBalls > 0;
  const rawScoredRuns = runs;
  let scoreMultApplied = 1;
  if (!isExtra && !isWicket && runs > 0) {
    if (hasTripleScore) {
      runs = runs * 3;
      scoreMultApplied = 3;
      powerUpEvents.push({ id: 'score_multiplier', label: '3× SCORE MULTIPLIER!' });
    } else if (hasDoubleScore || hasUltimate || isDoubleRunsOver) {
      runs = runs * 2;
      scoreMultApplied = 2;
      if (hasDoubleScore) powerUpEvents.push({ id: 'double_score', label: '2× DOUBLE SCORE!' });
      else if (hasUltimate) powerUpEvents.push({ id: 'ultimate_power', label: 'ULTIMATE 2× POWER!' });
    }
    if (hasInfinityBlitz) {
      runs += 2;
      powerUpEvents.push({ id: 'infinity_blitz', label: 'INFINITY BLITZ +2!' });
    }
    if (hasThunderBat && rawScoredRuns >= 4 && Math.random() < 0.50) {
      runs += 3;
      powerUpEvents.push({ id: 'thunder_strike', label: 'THUNDER BONUS +3!' });
    }
    if (hasCrit && Math.random() < 0.40) {
      runs += 4;
      powerUpEvents.push({ id: 'critical_strike', label: 'CRITICAL STRIKE +4!' });
    }
  }

  // Evaluate active Between-Over Bonus Challenge!
  let bonusWon = null;
  if (!isExtra && legalDelivery && innings.bonusChallenge) {
    const ch = innings.bonusChallenge;
    const succeeded =
      ch.kind === 'boundary'
        ? !isWicket && rawScoredRuns >= 4
        : ch.kind === 'six'
          ? !isWicket && rawScoredRuns >= 6
          : isWicket || rawScoredRuns === 0;
    if (succeeded) {
      bonusWon = { title: ch.title, reward: ch.reward };
    }
    innings.bonusChallenge = null;
  }

  const batterStat = innings.battingStats[innings.strikerSlot];
  const bowlerStat = innings.bowlingStats[innings.bowlerSlot];
  const prevBatterRuns = batterStat.runs;
  const prevBowlerWickets = bowlerStat.wickets;
  batterStat.didBat = true;

  // Update batter momentum rhythm!
  // Hitting a Six resets rhythm back to 0 + sets justHitSix cooldown so chances visibly drop right away!
  // Other legal non-wicket balls clear cooldown and build rhythm +1 (max 4)!
  let momentumReset = false;
  if (!isExtra && legalDelivery) {
    if (isWicket) {
      batterStat.momentum = 0;
      batterStat.justHitSix = false;
    } else if (rawScoredRuns >= 6) {
      batterStat.momentum = 0;
      batterStat.justHitSix = true;
      momentumReset = true;
    } else {
      batterStat.justHitSix = false;
      batterStat.momentum = Math.min(MAX_MOMENTUM, (batterStat.momentum || 0) + 1);
    }
  }

  if (isExtra) {
    innings.runs += runs;
    innings.extras.total += runs;
    if (extraType === 'Wide') innings.extras.wides += 1;
    else innings.extras.noBalls += 1;
    bowlerStat.runsConceded += runs;
    bowlerStat.extras += 1;
  } else if (legalDelivery) {
    innings.legalBalls += 1;
    batterStat.balls += 1;
    bowlerStat.balls += 1;

    if (isWicket) {
      innings.wickets += 1;
      batterStat.out = true;
      batterStat.dismissal = wicketType === 'Run Out'
        ? `run out (${fielder.name})`
        : `${wicketType.toLowerCase()} b ${bowler.name}`;
      if (wicketType !== 'Run Out') {
        bowlerStat.wickets += 1;
      }
      innings.fallOfWickets.push({
        wicketNumber: innings.wickets,
        score: innings.runs,
        over: formatOvers(innings.legalBalls),
        batterName: batter.name,
        dismissal: batterStat.dismissal,
      });
    } else {
      innings.runs += runs;
      batterStat.runs += runs;
      bowlerStat.runsConceded += runs;
      if (runs === 0) bowlerStat.dots += 1;
      if (runs === 4) batterStat.fours += 1;
      if (runs === 6) batterStat.sixes += 1;
    }
  }

  // Detect special milestone celebrations: 50, 100, 3-Wicket Haul, 5-Wicket Haul, Hat-Trick!
  let milestone = null;
  if (!isExtra && legalDelivery) {
    if (isWicket && wicketType !== 'Run Out') {
      const legalRecent = [...innings.allBalls.filter((b) => !b.isExtra).slice(-2)];
      const isHatTrick =
        legalRecent.length === 2 &&
        legalRecent.every((b) => b.isWicket && b.wicketType !== 'Run Out' && b.bowlerName === bowler.name);
      if (isHatTrick) {
        milestone = { type: 'HATTRICK', title: 'HAT-TRICK!!', sub: `${bowler.name} • 3 in 3!`, playerName: bowler.name };
      } else if (prevBowlerWickets < 5 && bowlerStat.wickets >= 5) {
        milestone = { type: '5_WICKETS', title: 'FIVE-FOR!! 5 WKTS', sub: `${bowler.name} (${bowlerStat.wickets}/${bowlerStat.runsConceded})`, playerName: bowler.name };
      } else if (prevBowlerWickets < 3 && bowlerStat.wickets >= 3) {
        milestone = { type: '3_WICKETS', title: '3-WICKET HAUL!', sub: `${bowler.name} is on FIRE!`, playerName: bowler.name };
      }
    } else if (!isWicket) {
      if (prevBatterRuns < 100 && batterStat.runs >= 100) {
        milestone = { type: 'HUNDRED', title: 'CENTURY!! 100', sub: `${batter.name} • ${batterStat.runs} (${batterStat.balls})`, playerName: batter.name };
      } else if (prevBatterRuns < 50 && batterStat.runs >= 50) {
        milestone = { type: 'FIFTY', title: 'HALF-CENTURY! 50', sub: `${batter.name} • ${batterStat.runs} (${batterStat.balls})`, playerName: batter.name };
      }
    }
  }

  // Track streaks & trigger Classroom Chaos Events (2 sixes = WINDOW BROKEN, etc.)!
  let chaosEvent = null;
  if (!isExtra && legalDelivery) {
    if (runs === 6 && !isWicket) {
      innings.consecutiveSixes = (innings.consecutiveSixes || 0) + 1;
      innings.consecutiveFours = 0;
      innings.consecutiveDots = 0;
      innings.consecutiveWickets = 0;
      if (innings.consecutiveSixes === 2) {
        innings.brokenWindows = Math.min(3, (innings.brokenWindows || 0) + 1);
        chaosEvent = { type: 'WINDOW_BROKEN', title: 'WINDOW BROKEN!!', sub: '2 Sixes in a row! Who is paying?!', count: innings.brokenWindows };
      } else if (innings.consecutiveSixes === 3) {
        innings.brokenWindows = Math.min(3, (innings.brokenWindows || 0) + 1);
        chaosEvent = { type: 'CEILING_FAN_HIT', title: 'FAN SMASHED!!', sub: '3 Sixes in a row! Sparks flying!' };
      } else if (innings.consecutiveSixes >= 4) {
        chaosEvent = { type: 'PRINCIPAL_ALERT', title: 'PRINCIPAL ALERT!', sub: `${innings.consecutiveSixes} Sixes in a row! Hide the bat!` };
      }
    } else if (runs === 4 && !isWicket) {
      innings.consecutiveFours = (innings.consecutiveFours || 0) + 1;
      innings.consecutiveSixes = 0;
      innings.consecutiveDots = 0;
      innings.consecutiveWickets = 0;
      if (innings.consecutiveFours >= 2) {
        chaosEvent = { type: 'DESK_SMASH', title: 'DESK SMASH!', sub: 'Back-to-back boundaries!' };
      }
    } else if (isWicket) {
      innings.consecutiveWickets = (innings.consecutiveWickets || 0) + 1;
      innings.consecutiveSixes = 0;
      innings.consecutiveFours = 0;
      innings.consecutiveDots = 0;
      if (innings.consecutiveWickets === 2 && !milestone) {
        chaosEvent = { type: 'HATTRICK_BALL', title: 'HAT-TRICK BALL!', sub: 'Next ball could make history!' };
      }
    } else if (runs === 0) {
      innings.consecutiveDots = (innings.consecutiveDots || 0) + 1;
      innings.consecutiveSixes = 0;
      innings.consecutiveFours = 0;
      innings.consecutiveWickets = 0;
      if (innings.consecutiveDots >= 3) {
        chaosEvent = { type: 'PRESSURE_COOKER', title: 'PRESSURE COOKER!', sub: `${innings.consecutiveDots} dots in a row!` };
      }
    } else {
      innings.consecutiveSixes = 0;
      innings.consecutiveFours = 0;
      innings.consecutiveDots = 0;
      innings.consecutiveWickets = 0;
    }
  }

  const maxBallsNow = match.maxLegalBalls ?? MAX_LEGAL_BALLS;
  const chaseContext = {
    target: innings.target,
    runsNeeded: innings.target !== null ? Math.max(0, innings.target - innings.runs) : null,
    ballsRemaining: Math.max(0, maxBallsNow - innings.legalBalls),
    won: match.currentInningsNumber === 2 && innings.target !== null && innings.runs >= innings.target,
  };

  const unexpectedEvent = maybePickUnexpectedEvent(
    match,
    Boolean(godarkoEvent || shreyanSlayedGodarko),
    Boolean(chaosEvent),
    Boolean(milestone)
  );

  // Consume Free Hit flag on a legal delivery
  if (legalDelivery && wasFreeHit) {
    innings.freeHit = false;
  }

  // Flag wicket eligibility for Chalkboard DRS Review (batting team only, LBW only, 1 per innings!)
  let drsEligible = false;
  if (isWicket && wicketType === 'LBW' && !isGodarkoBowl && innings.drsReviews > 0) {
    drsEligible = true;
    innings.lastWicketDrs = {
      dismissedSlot: innings.strikerSlot,
      bowlerSlot: innings.bowlerSlot,
      batterName: batter.name,
      bowlerName: bowler.name,
      wicketType,
      isDoomWicket: isGodarkoBowl,
    };
  }

  const label = isExtra
    ? (extraType === 'Wide' ? 'WD' : 'NB')
    : !legalDelivery
      ? '2C'
      : isWicket
        ? 'W'
        : String(runs);

  const ballRecord = {
    seq: innings.allBalls.length + 1,
    innings: match.currentInningsNumber,
    overNumber: Math.floor(Math.max(0, innings.legalBalls - (legalDelivery ? 1 : 0)) / 6) + 1,
    ballInOver: legalDelivery ? ((innings.legalBalls - 1) % 6) + 1 : innings.currentOverBalls.length + 1,
    overDisplay: formatOvers(innings.legalBalls),
    delivery,
    shot,
    shotDirection,
    directionQuality,
    toughBall: isToughBall,
    momentumAfter: batterStat.momentum || 0,
    momentumReset,
    prediction,
    predictionCorrect,
    timing: Number(rawTiming.toFixed(2)),
    timingQuality,
    runs,
    isExtra,
    extraType,
    wasFreeHit,
    nextBallFreeHit: Boolean(innings.freeHit),
    drsEligible,
    fieldPreset: innings.fieldPreset,
    isWicket,
    wicketType,
    missedSix,
    milestone,
    chaosEvent,
    unexpectedEvent,
    brokenWindows: innings.brokenWindows || 0,
    label,
    batterName: batter.name,
    bowlerName: bowler.name,
    bowlerStyle: bowler.bowlingStyle,
    godarkoEvent,
    shreyanSlayedGodarko,
    isGodarkoSlayerDuel,
    clash,
    bonusWon,
    doubleRunsActive: isDoubleRunsOver || scoreMultApplied >= 2,
    scoreMultApplied,
    powerUpEvents,
    expiredPowerUps: [],
    powerOverType: innings.powerOverType,
    shotAngle: computeShotAngle(shotDirection),
    overEnded: false,
    strikeRotated: false,
    commentary: pickCommentary({
      delivery,
      shot,
      shotDirection,
      toughBall: isToughBall,
      runs,
      isWicket,
      wicketType,
      isExtra,
      extraType,
      predictionCorrect,
      timingQuality,
      batterName: batter.name,
      bowlerName: bowler.name,
      isGodarkoBat: godarkoEvent === 'batting',
      isGodarkoBowl: godarkoEvent === 'bowling',
      shreyanSlayedGodarko,
      clash,
      missedSix,
      milestone,
      chaosEvent,
      unexpectedEvent,
      chaseContext,
    }),
  };

  innings.currentOverBalls.push(ballRecord);
  innings.allBalls.push(ballRecord);
  match.lastBall = ballRecord;

  if (!isExtra && !isWicket && runs % 2 === 1) {
    const tmp = innings.strikerSlot;
    innings.strikerSlot = innings.nonStrikerSlot;
    innings.nonStrikerSlot = tmp;
    ballRecord.strikeRotated = true;
  }

  const maxWkts = innings.maxWickets ?? MAX_WICKETS;
  const maxBalls = innings.maxBalls ?? match.maxLegalBalls ?? MAX_LEGAL_BALLS;
  const allOut = innings.wickets >= maxWkts;
  const oversDone = innings.legalBalls >= maxBalls;
  const chasedTarget = (match.isSuperOver ? match.superOverPhase === 2 : match.currentInningsNumber === 2) && innings.target !== null && innings.runs >= innings.target;

  // Decrement active Captain Power Over counter & tick all active Power-Ups / Cooldowns!
  if (legalDelivery && innings.powerOverBalls > 0) {
    innings.powerOverBalls = Math.max(0, innings.powerOverBalls - 1);
    if (innings.powerOverBalls === 0) innings.powerOverType = null;
  }
  if (legalDelivery) {
    ballRecord.expiredPowerUps = tickPowerUpsAfterBall(innings);
  }

  let overCompleted = false;
  if (legalDelivery && innings.legalBalls % 6 === 0) {
    overCompleted = true;
    ballRecord.overEnded = true;
    innings.oversHistory.push(innings.currentOverBalls);
    innings.currentOverBalls = [];
    innings.lastBowlerSlot = innings.bowlerSlot;
    innings.toughBallsLeftInOver = TOUGH_BALLS_PER_OVER; // Refresh Tough Ball uses every new over!

    // Generate optional Between-Over Bonus Challenge for the next ball!
    if (!allOut && !chasedTarget && !oversDone && !isGodarkoBat && !isGodarkoBowl) {
      const choices = [
        { kind: 'boundary', title: 'Next Ball Challenge: Hit a 4 or 6!', reward: 100 },
        { kind: 'dot_wkt', title: 'Bowler Challenge: Dot Ball or Wicket!', reward: 80 },
      ];
      innings.bonusChallenge = choices[Math.floor(Math.random() * choices.length)];
    }

    // ALWAYS rotate strike at end of the over!
    if (!allOut && !chasedTarget && !oversDone) {
      const tmp = innings.strikerSlot;
      innings.strikerSlot = innings.nonStrikerSlot;
      innings.nonStrikerSlot = tmp;
      ballRecord.strikeRotated = !ballRecord.strikeRotated;
      innings.needsBowler = true;
      autoPickAIBowler(match, innings);
    }
  }

  if (isWicket && !allOut && !chasedTarget && !oversDone) {
    innings.needsNextBatter = true;
    // If wicket fell on the 6th ball of the over, strike rotated, so the new batter takes the non-striker end!
    innings.newBatterAtNonStriker = overCompleted;
    autoPickAINextBatter(match, innings);
  }

  if (chasedTarget || allOut || oversDone) {
    innings.needsOpeners = false;
    innings.needsNextBatter = false;
    innings.needsBowler = false;
    if (innings.currentOverBalls.length > 0 && !overCompleted) {
      innings.oversHistory.push(innings.currentOverBalls);
      innings.currentOverBalls = [];
    }

    if (match.isSuperOver) {
      if (match.superOverPhase === 1) {
        match.status = 'super_over_inn_break';
      } else {
        finalizeMatch(match, true);
      }
    } else if (match.currentInningsNumber === 1) {
      match.status = 'innings_break';
    } else if (match.innings[0].runs === innings.runs) {
      // TIE! Trigger thrilling 1-over, 2-wicket SUDDEN-DEATH SUPER OVER!
      match.status = 'super_over_break';
    } else {
      finalizeMatch(match, false);
    }
  }

  return ballRecord;
}

function finalizeMatch(match, afterSuperOver = false) {
  const inn1 = afterSuperOver ? match.superOverInnings[0] : match.innings[0];
  const inn2 = afterSuperOver ? match.superOverInnings[1] : match.innings[1];
  const team1 = match.players[inn1.battingIdx];
  const team2 = match.players[inn2.battingIdx];
  const maxWkts = afterSuperOver ? 2 : MAX_WICKETS;

  match.status = 'completed';

  let winnerSlot = null;
  let winnerName = 'TIE';
  let summary = '';

  if (inn2.runs > inn1.runs) {
    winnerSlot = inn2.battingIdx;
    winnerName = team2.name;
    const wicketsLeft = maxWkts - inn2.wickets;
    summary = afterSuperOver
      ? `${team2.name} WON THE SUPER OVER by ${wicketsLeft} wicket${wicketsLeft === 1 ? '' : 's'}!`
      : `${team2.name} won by ${wicketsLeft} wicket${wicketsLeft === 1 ? '' : 's'}!`;
  } else if (inn1.runs > inn2.runs) {
    winnerSlot = inn1.battingIdx;
    winnerName = team1.name;
    const margin = inn1.runs - inn2.runs;
    summary = afterSuperOver
      ? `${team1.name} WON THE SUPER OVER by ${margin} run${margin === 1 ? '' : 's'}!`
      : `${team1.name} won by ${margin} run${margin === 1 ? '' : 's'}!`;
  } else {
    summary = afterSuperOver
      ? `INCREDIBLE! Super Over TIED too at ${inn1.runs} — Trophy Shared!`
      : `Match Tied at ${inn1.runs} runs apiece!`;
  }

  const candidates = [];
  for (const inn of [inn1, inn2]) {
    const batTeam = match.players[inn.battingIdx];
    const bowlTeam = match.players[inn.bowlingIdx];
    const batWonTeam = winnerSlot === null || inn.battingIdx === winnerSlot;
    const bowlWonTeam = winnerSlot === null || inn.bowlingIdx === winnerSlot;

    if (batWonTeam) {
      inn.battingStats.forEach((b) => {
        if (b.didBat) {
          const card = batTeam.squad[b.slot] || {};
          candidates.push({
            name: b.name,
            teamSlot: inn.battingIdx,
            gender: card.gender || 'M',
            teamName: batTeam.name,
            role: card.role || 'Batsman',
            rarity: card.rarity || 'Common',
            isGodarko: Boolean(card.isGodarko),
            isShreyanLegend: Boolean(card.isShreyanLegend),
            avatarConfig: card.avatarConfig || {},
            score: b.runs * 1.4 + b.sixes * 6 + b.fours * 3,
            stat: `${b.runs} (${b.balls})${b.sixes ? ` • ${b.sixes}x6` : ''}`,
            headline: `${b.runs} Runs off ${b.balls} Balls`,
          });
        }
      });
    }
    if (bowlWonTeam) {
      inn.bowlingStats.forEach((bw) => {
        if (bw.balls > 0) {
          const card = bowlTeam.squad[bw.slot] || {};
          candidates.push({
            name: bw.name,
            teamSlot: inn.bowlingIdx,
            gender: card.gender || 'M',
            teamName: bowlTeam.name,
            role: card.role || 'Bowler',
            rarity: card.rarity || 'Common',
            isGodarko: Boolean(card.isGodarko),
            isShreyanLegend: Boolean(card.isShreyanLegend),
            avatarConfig: card.avatarConfig || {},
            score: bw.wickets * 24 + bw.dots * 2 - bw.runsConceded * 0.4,
            stat: `${bw.wickets}/${bw.runsConceded}`,
            headline: `${bw.wickets} Wicket${bw.wickets === 1 ? '' : 's'} for ${bw.runsConceded}`,
          });
        }
      });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const mvp = candidates[0] || {
    name: winnerName,
    teamName: winnerName,
    role: 'All-Rounder',
    rarity: 'Common',
    isGodarko: false,
    isShreyanLegend: false,
    avatarConfig: {},
    stat: 'Match Winner',
    headline: 'Clutch Classroom Performance',
  };

  match.result = {
    winnerSlot,
    winnerName,
    summary,
    mvp,
    rewards: {
      winnerCoins: 250,
      participantCoins: 100,
    },
  };
}

export function buildClientView(match) {
  const innings = getActiveInnings(match);
  const inn1 = match.innings[0];
  const inn2 = match.innings[1];
  const activeInn = innings || inn2 || inn1;

  let scoreboard = null;
  if (activeInn) {
    const batTeam = match.players[activeInn.battingIdx];
    const bowlTeam = match.players[activeInn.bowlingIdx];
    const matchMaxBalls = activeInn.maxBalls ?? match.maxLegalBalls ?? MAX_LEGAL_BALLS;
    const matchOvers = Math.round(matchMaxBalls / 6);
    const ballsRemaining = Math.max(0, matchMaxBalls - activeInn.legalBalls);
    const runsNeeded = activeInn.target !== null ? Math.max(0, activeInn.target - activeInn.runs) : null;
    const crr = activeInn.legalBalls > 0 ? ((activeInn.runs / activeInn.legalBalls) * 6).toFixed(2) : '0.00';
    const rrr = runsNeeded !== null && ballsRemaining > 0 ? ((runsNeeded / ballsRemaining) * 6).toFixed(2) : null;

    // Live Partnership & Projected Final Score (Innings 1)
    const lastFow = activeInn.fallOfWickets?.[activeInn.fallOfWickets.length - 1];
    const fowScore = lastFow ? lastFow.score : 0;
    const fowBalls = lastFow ? activeInn.allBalls.slice(0, activeInn.allBalls.findIndex((b) => b.isWicket)).filter((b) => !b.isExtra).length : 0;
    const partnershipRuns = Math.max(0, activeInn.runs - fowScore);
    const lastWktIdx = (() => {
      for (let i = activeInn.allBalls.length - 1; i >= 0; i--) {
        if (activeInn.allBalls[i].isWicket) return i;
      }
      return -1;
    })();
    const partnershipBalls = lastWktIdx >= 0
      ? activeInn.allBalls.slice(lastWktIdx + 1).filter((b) => !b.isExtra).length
      : activeInn.legalBalls;
    const projectedScore =
      activeInn.target === null && activeInn.legalBalls > 0
        ? Math.round((activeInn.runs / activeInn.legalBalls) * matchMaxBalls * 1.06)
        : null;
    void fowBalls;

    const currentBowler = bowlTeam.squad[activeInn.bowlerSlot];
    const openerCandidates = batTeam.squad.map((p, slot) => ({ ...p, slot }));
    const bowlerCandidates = bowlTeam.squad.map((p, slot) => ({
      ...p,
      slot,
      disabled: activeInn.lastBowlerSlot !== null && slot === activeInn.lastBowlerSlot,
      stats: activeInn.bowlingStats[slot],
    }));

    scoreboard = {
      inningsNumber: match.currentInningsNumber,
      battingTeamSlot: activeInn.battingIdx,
      bowlingTeamSlot: activeInn.bowlingIdx,
      battingTeamName: batTeam.name,
      bowlingTeamName: bowlTeam.name,
      runs: activeInn.runs,
      wickets: activeInn.wickets,
      legalBalls: activeInn.legalBalls,
      overs: formatOvers(activeInn.legalBalls),
      maxOvers: matchOvers,
      maxLegalBalls: matchMaxBalls,
      ballsRemaining,
      target: activeInn.target,
      runsNeeded,
      currentRunRate: crr,
      requiredRunRate: rrr,
      partnershipRuns,
      partnershipBalls,
      projectedScore,
      fallOfWickets: (activeInn.fallOfWickets || []).slice(-4),
      extras: activeInn.extras,
      striker: batTeam.squad[activeInn.strikerSlot],
      strikerSlot: activeInn.strikerSlot,
      strikerStats: activeInn.battingStats[activeInn.strikerSlot],
      nonStriker: batTeam.squad[activeInn.nonStrikerSlot],
      nonStrikerSlot: activeInn.nonStrikerSlot,
      nonStrikerStats: activeInn.battingStats[activeInn.nonStrikerSlot],
      bowler: currentBowler,
      bowlerSlot: activeInn.bowlerSlot,
      bowlerStats: activeInn.bowlingStats[activeInn.bowlerSlot],
      availableDeliveries: getDeliveriesForStyle(currentBowler?.bowlingStyle),
      needsOpeners: Boolean(activeInn.needsOpeners),
      needsNextBatter: Boolean(activeInn.needsNextBatter),
      newBatterAtNonStriker: Boolean(activeInn.newBatterAtNonStriker),
      needsBowler: Boolean(activeInn.needsBowler),
      freeHit: Boolean(activeInn.freeHit),
      fieldPreset: activeInn.fieldPreset || 'balanced',
      toughBallsLeftInOver: activeInn.toughBallsLeftInOver ?? TOUGH_BALLS_PER_OVER,
      maxToughBallsPerOver: TOUGH_BALLS_PER_OVER,
      batterMomentum: activeInn.battingStats[activeInn.strikerSlot]?.momentum || 0,
      strikerJustHitSix: Boolean(activeInn.battingStats[activeInn.strikerSlot]?.justHitSix),
      maxMomentum: MAX_MOMENTUM,
      shotOdds: computePreviewShotOdds(match, activeInn),
      drsReviews: activeInn.drsReviews ?? 1,
      canReviewDrs: Boolean(activeInn.lastWicketDrs && activeInn.drsReviews > 0),
      brokenWindows: activeInn.brokenWindows || 0,
      consecutiveSixes: activeInn.consecutiveSixes || 0,
      consecutiveFours: activeInn.consecutiveFours || 0,
      batterOnFire: (activeInn.consecutiveSixes || 0) + (activeInn.consecutiveFours || 0) >= 2,
      bowlerFatigued: (activeInn.bowlingStats[activeInn.bowlerSlot]?.balls || 0) >= Math.max(12, Math.floor((matchMaxBalls || 30) * 0.45)),
      isFinalBallThriller: activeInn.target !== null && ballsRemaining <= 6 && runsNeeded !== null && runsNeeded > 0 && runsNeeded <= 14,
      powerOverType: activeInn.powerOverType || null,
      powerOverBalls: activeInn.powerOverBalls || 0,
      powerOverUsedBat: Boolean(activeInn.powerOverUsedBat),
      powerOverUsedBowl: Boolean(activeInn.powerOverUsedBowl),
      powerUps: buildPowerUpClientView(activeInn),
      bonusChallenge: activeInn.bonusChallenge || null,
      lastBowlerSlot: activeInn.lastBowlerSlot,
      openerCandidates,
      availableBatters: activeInn.battingStats
        .filter((b) => {
          const survivingSlot = activeInn.newBatterAtNonStriker ? activeInn.strikerSlot : activeInn.nonStrikerSlot;
          return !b.out && b.slot !== survivingSlot;
        })
        .map((b) => ({ ...batTeam.squad[b.slot], slot: b.slot })),
      bowlerCandidates,
      currentOverBalls: activeInn.currentOverBalls,
      recentBalls: activeInn.allBalls.slice(-8),
    };
  }

  return {
    matchId: match.matchId,
    roomCode: match.roomCode,
    mode: match.mode,
    aiDifficulty: match.aiDifficulty,
    maxOvers: match.maxOvers ?? MAX_OVERS,
    chaosRules: match.chaosRules || [],
    pitchCondition: match.pitchCondition || PITCH_CONDITIONS[0],
    isSuperOver: Boolean(match.isSuperOver),
    superOverPhase: match.superOverPhase || 0,
    isTournament: Boolean(match.isTournament),
    tournamentRound: match.tournamentRound || null,
    tournamentStage: match.tournamentStage || null,
    theme: match.theme,
    status: match.status,
    toss: match.toss,
    currentInningsNumber: match.currentInningsNumber,
    players: match.players.map((p) => ({
      slot: p.slot,
      name: p.name,
      isAI: p.isAI,
      teamColor: p.teamColor,
      godarkoUnlocked: p.godarkoUnlocked,
      selectedCosmetic: p.selectedCosmetic,
      equippedBatAbility: p.equippedBatAbility,
      equippedBowlAbility: p.equippedBowlAbility,
      chemistry: p.chemistry || [],
      captainId: p.captainId || null,
      squad: p.squad,
    })),
    scoreboard,
    inningsSummaries: match.innings.map((inn, idx) =>
      inn
        ? {
            inningsNumber: idx + 1,
            battingTeamName: match.players[inn.battingIdx].name,
            bowlingTeamName: match.players[inn.bowlingIdx].name,
            runs: inn.runs,
            wickets: inn.wickets,
            overs: formatOvers(inn.legalBalls),
            target: inn.target,
            extras: inn.extras,
            battingStats: inn.battingStats.filter((b) => b.didBat),
            bowlingStats: inn.bowlingStats.filter((bw) => bw.balls > 0),
            fallOfWickets: inn.fallOfWickets,
            oversHistory: [...inn.oversHistory, ...(inn.currentOverBalls.length ? [inn.currentOverBalls] : [])],
          }
        : null
    ),
    lastBall: match.lastBall,
    result: match.result,
  };
}
