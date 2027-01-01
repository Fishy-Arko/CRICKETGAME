/**
 * Centralized Server-Authoritative Power-Up Manager
 * Inspired by competitive Hitwicket strategic boosts.
 *
 * Handles:
 *  - Catalog of 10 functional power-ups (Offensive / Defensive / Special)
 *  - Rarity tiers (Common / Rare / Epic / Legendary) & balanced coin prices
 *  - Incompatibility groups (prevents exploitative stacking!)
 *  - Strict server-side inventory validation, cooldowns, duration ticking
 *  - Safe reset on innings break, Super Over & match completion
 */

export const POWER_UP_CATALOG = [
  // ================= OFFENSIVE =================
  {
    id: 'double_score',
    name: 'Double Score',
    category: 'offensive',
    rarity: 'Rare',
    price: 320,
    duration: 3, // legal balls
    cooldown: 4,
    group: 'score_mult',
    side: 'bat',
    icon: 'zap',
    color: '#facc15',
    shortDesc: '2× runs for 3 balls',
    desc: 'Doubles every legal run scored for the next 3 deliveries. Does not stack with Multiplier or Ultimate.',
  },
  {
    id: 'super_hit',
    name: 'Super Hit',
    category: 'offensive',
    rarity: 'Rare',
    price: 340,
    duration: 2,
    cooldown: 4,
    group: 'hit_boost',
    side: 'bat',
    icon: 'flame',
    color: '#f97316',
    shortDesc: 'Huge 4/6 chance (2b)',
    desc: 'Boosts Four & Six probability by +24% for 2 balls with blazing impact VFX.',
  },
  {
    id: 'critical_strike',
    name: 'Critical Strike',
    category: 'offensive',
    rarity: 'Epic',
    price: 480,
    duration: 3,
    cooldown: 5,
    group: 'crit',
    side: 'bat',
    icon: 'crosshair',
    color: '#e879f9',
    shortDesc: '40% +4 bonus runs (3b)',
    desc: 'Every scoring hit has a 40% chance to trigger a CRITICAL STRIKE for +4 bonus runs!',
  },
  {
    id: 'score_multiplier',
    name: 'Score Multiplier',
    category: 'offensive',
    rarity: 'Epic',
    price: 580,
    duration: 2,
    cooldown: 6,
    group: 'score_mult',
    side: 'bat',
    icon: 'sparkles',
    color: '#a855f7',
    shortDesc: '3× runs for 2 balls',
    desc: 'Triples every legal run scored for the next 2 balls! Cannot stack with Double Score or Ultimate.',
  },

  // ================= DEFENSIVE =================
  {
    id: 'shield',
    name: 'Shield',
    category: 'defensive',
    rarity: 'Rare',
    price: 360,
    duration: 0, // consumes when triggered (1 save)
    singleUseSave: true,
    cooldown: 5,
    group: 'defense_save',
    side: 'bat',
    icon: 'shield',
    color: '#38bdf8',
    shortDesc: 'Blocks 1 wicket once',
    desc: 'Protects the batter from getting out once! Automatically breaks after absorbing a wicket.',
  },
  {
    id: 'second_chance',
    name: 'Second Chance',
    category: 'defensive',
    rarity: 'Epic',
    price: 440,
    duration: 0,
    singleUseSave: true,
    cooldown: 5,
    group: 'defense_save',
    side: 'bat',
    icon: 'rotate-ccw',
    color: '#34d399',
    shortDesc: 'Retry 1 failed move',
    desc: 'Recovers from one failed ball (wicket, swing-and-miss, or dot) without consuming a legal delivery!',
  },
  {
    id: 'freeze',
    name: 'Freeze',
    category: 'defensive',
    rarity: 'Rare',
    price: 350,
    duration: 2,
    cooldown: 5,
    group: 'control',
    side: 'both',
    icon: 'snowflake',
    color: '#67e8f9',
    shortDesc: 'Chills opponent (2b)',
    desc: 'Freezes opponent pressure & nullifies enemy deception/power bonuses for 2 deliveries!',
  },

  // ================= SPECIAL =================
  {
    id: 'lucky_boost',
    name: 'Lucky Boost',
    category: 'special',
    rarity: 'Common',
    price: 220,
    duration: 0, // instant effect
    instant: true,
    cooldown: 4,
    group: 'instant',
    side: 'both',
    icon: 'gift',
    color: '#4ade80',
    shortDesc: 'Instant random reward',
    desc: 'Instantly grants a surprise reward: +90 to +220 Chalk Coins, +1 free DRS review, or a bonus +1 charge!',
  },
  {
    id: 'time_extension',
    name: 'Calm Focus',
    category: 'special',
    rarity: 'Common',
    price: 240,
    duration: 3,
    cooldown: 4,
    group: 'tempo',
    side: 'bat',
    icon: 'clock',
    color: '#22d3ee',
    shortDesc: '+2 Rhythm & safer odds (3b)',
    desc: 'Steadies the batter for 3 balls: grants +2 Momentum rhythm (bigger 4/6 odds!) and cuts wicket risk by 6%.',
  },
  {
    id: 'ultimate_power',
    name: 'Ultimate Power',
    category: 'special',
    rarity: 'Legendary',
    price: 950,
    duration: 2,
    cooldown: 8,
    group: 'score_mult',
    side: 'bat',
    icon: 'crown',
    color: '#fde047',
    shortDesc: '2× + Super Hit + Shield!',
    desc: 'Supreme boost for 2 balls: 2× Runs + Super Hit (+24% boundaries) + automatic Wicket Shield!',
  },
];

export const POWER_UP_MAP = new Map(POWER_UP_CATALOG.map((p) => [p.id, p]));

export const STARTER_POWER_UP_INVENTORY = {
  double_score: 2,
  super_hit: 2,
  critical_strike: 1,
  score_multiplier: 1,
  shield: 2,
  second_chance: 1,
  freeze: 1,
  lucky_boost: 2,
  time_extension: 2,
  ultimate_power: 1,
};

export function createTeamPowerUpState() {
  return {
    active: {}, // powerUpId -> { remaining: number, singleUse?: boolean, startedAt: number }
    cooldowns: {}, // powerUpId -> ballsRemaining
    usedInMatch: {}, // powerUpId -> count (anti-exploit cap per match)
  };
}

export function createInningsPowerUpState() {
  return [createTeamPowerUpState(), createTeamPowerUpState()];
}

export function normalizeInventory(inv) {
  const out = {};
  for (const def of POWER_UP_CATALOG) {
    const raw = inv && Number.isFinite(Number(inv[def.id])) ? Number(inv[def.id]) : 0;
    out[def.id] = Math.max(0, Math.min(99, Math.floor(raw)));
  }
  return out;
}

export function getActivePowerUpsForTeam(innings, teamSlot) {
  const st = innings?.powerUpState?.[teamSlot];
  return st ? st.active : {};
}

export function hasActivePowerUp(innings, teamSlot, powerUpId) {
  const active = getActivePowerUpsForTeam(innings, teamSlot);
  return Boolean(active[powerUpId]);
}

/**
 * Validates and activates a power-up for `teamSlot`.
 * Throws clean user-facing errors on locked/cooldown/incompatible attempts.
 */
export function activatePowerUpOnInnings({ innings, player, teamSlot, powerUpId, inventory }) {
  const def = POWER_UP_MAP.get(powerUpId);
  if (!def) throw new Error('Unknown power-up.');
  if (!innings) throw new Error('No active innings.');

  const isBattingSide = teamSlot === innings.battingIdx;
  if (def.side === 'bat' && !isBattingSide) {
    throw new Error(`${def.name} can only be used while batting!`);
  }

  if (!innings.powerUpState) innings.powerUpState = createInningsPowerUpState();
  const teamState = innings.powerUpState[teamSlot];
  const inv = normalizeInventory(inventory);
  if ((inv[powerUpId] || 0) <= 0) {
    throw new Error(`No ${def.name} charges left! Buy more in the Classroom Shop.`);
  }

  if (teamState.active[powerUpId]) {
    throw new Error(`${def.name} is already active!`);
  }

  const cd = Number(teamState.cooldowns[powerUpId] || 0);
  if (cd > 0) {
    throw new Error(`${def.name} is cooling down (${cd} ball${cd === 1 ? '' : 's'} left).`);
  }

  // Prevent incompatible power-ups from stacking (same group!)
  if (def.group && def.group !== 'instant') {
    for (const activeId of Object.keys(teamState.active)) {
      const other = POWER_UP_MAP.get(activeId);
      if (other && other.group === def.group) {
        throw new Error(`Cannot stack ${def.name} while ${other.name} is active!`);
      }
    }
  }

  // Anti-exploit cap: max 3 activations of any single power-up per innings
  if ((teamState.usedInMatch[powerUpId] || 0) >= 3) {
    throw new Error(`${def.name} reached its limit (3/innings).`);
  }

  // Consume 1 charge
  const nextInventory = { ...inv, [powerUpId]: Math.max(0, inv[powerUpId] - 1) };
  teamState.usedInMatch[powerUpId] = (teamState.usedInMatch[powerUpId] || 0) + 1;
  teamState.cooldowns[powerUpId] = def.cooldown;

  let instantReward = null;
  if (def.instant && def.id === 'lucky_boost') {
    const roll = Math.random();
    if (roll < 0.45) {
      const coins = [90, 130, 180, 220][Math.floor(Math.random() * 4)];
      instantReward = { kind: 'coins', amount: coins, label: `+${coins} Chalk Coins!` };
    } else if (roll < 0.78) {
      const pool = ['double_score', 'super_hit', 'shield', 'time_extension', 'freeze'];
      const giftId = pool[Math.floor(Math.random() * pool.length)];
      const giftDef = POWER_UP_MAP.get(giftId);
      nextInventory[giftId] = Math.min(99, (nextInventory[giftId] || 0) + 1);
      instantReward = { kind: 'powerup', powerUpId: giftId, label: `+1 Free ${giftDef.name}!` };
    } else {
      innings.drsReviews = (innings.drsReviews || 0) + 1;
      instantReward = { kind: 'drs', amount: 1, label: '+1 Bonus DRS Review!' };
    }
  } else {
    teamState.active[powerUpId] = {
      id: def.id,
      name: def.name,
      remaining: def.singleUseSave ? 1 : def.duration,
      singleUse: Boolean(def.singleUseSave),
      startedAt: Date.now(),
    };
  }

  return {
    def,
    inventory: nextInventory,
    instantReward,
    banner: `${def.name.toUpperCase()} ACTIVATED!`,
    playerName: player?.name || 'Player',
  };
}

/**
 * Ticks down durations & cooldowns after each legal delivery.
 * Returns list of expired power-up definitions so UI plays expiry FX!
 */
export function tickPowerUpsAfterBall(innings) {
  const expired = [];
  if (!innings?.powerUpState) return expired;

  for (let slot = 0; slot < 2; slot++) {
    const teamState = innings.powerUpState[slot];
    if (!teamState) continue;

    // Decrement cooldowns
    for (const [id, cd] of Object.entries(teamState.cooldowns)) {
      if (cd <= 1) delete teamState.cooldowns[id];
      else teamState.cooldowns[id] = cd - 1;
    }

    // Decrement active ball-duration power-ups (skip singleUseSave which expire on trigger)
    for (const [id, entry] of Object.entries(teamState.active)) {
      if (entry.singleUse) continue;
      entry.remaining -= 1;
      if (entry.remaining <= 0) {
        delete teamState.active[id];
        const def = POWER_UP_MAP.get(id);
        if (def) expired.push({ teamSlot: slot, id: def.id, name: def.name });
      }
    }
  }
  return expired;
}

export function consumeSingleUsePowerUp(innings, teamSlot, powerUpId) {
  const st = innings?.powerUpState?.[teamSlot];
  if (!st?.active?.[powerUpId]) return false;
  delete st.active[powerUpId];
  return true;
}

export function buildPowerUpClientView(innings) {
  const state = innings?.powerUpState || createInningsPowerUpState();
  return {
    activeBySlot: [
      Object.values(state[0]?.active || {}),
      Object.values(state[1]?.active || {}),
    ],
    cooldownsBySlot: [
      { ...(state[0]?.cooldowns || {}) },
      { ...(state[1]?.cooldowns || {}) },
    ],
    usedBySlot: [
      { ...(state[0]?.usedInMatch || {}) },
      { ...(state[1]?.usedInMatch || {}) },
    ],
  };
}
