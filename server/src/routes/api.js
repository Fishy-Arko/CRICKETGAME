import express from 'express';
import { config } from '../config.js';
import { db } from '../db/store.js';
import {
  ACHIEVEMENTS,
  BASE_PLAYER_CARDS,
  CARD_PACKS,
  CHAOS_MODIFIERS,
  DAILY_QUEST_TEMPLATES,
  DELIVERIES,
  getCardUpgradeCost,
  LOGIN_STREAK_REWARDS,
  MAX_CARD_LEVEL,
  MYSTERY_BOX_PRICE,
  PACE_DELIVERIES,
  PITCH_CONDITIONS,
  QUICK_CHAT_TAUNTS,
  SHOP_ITEMS,
  SHOTS,
  SPIN_DELIVERIES,
  TEAM_KIT_PRESETS,
  TOURNAMENT_ROUNDS,
} from '../db/seedData.js';
import {
  activatePowerOver,
  activatePowerUp,
  applyTossDecision,
  buildClientView,
  createMatch,
  getActiveInnings,
  performToss,
  resolveDelivery,
  reviewLastWicketDRS,
  selectBowler,
  selectNextBatter,
  selectOpeners,
  setFieldPreset,
  startSecondInnings,
  startSuperOver,
} from '../engine/matchEngine.js';
import { chooseAIMove, chooseAITossDecision } from '../engine/aiEngine.js';
import { getSignaturePowerUp, normalizeInventory, POWER_UP_CATALOG, POWER_UP_MAP } from '../engine/powerUpManager.js';
import { generateTempPassword, RateLimiter, sanitizeName, verifySecretCode } from '../utils/security.js';

export const apiRouter = express.Router();

const activeMatches = new Map();
const redeemLimiter = new RateLimiter(8, 60_000);

function emitToProfile(req, profileId, event, payload = {}) {
  try {
    const io = req.app?.get?.('io');
    const pid = String(profileId || '').trim();
    if (io && pid) io.to(`user:${pid}`).emit(event, payload);
  } catch {}
}

function emitTournamentUpdate(req, tournament) {
  if (!tournament) return;
  const targets = new Set([tournament.hostProfileId]);
  for (const pt of tournament.participants || []) {
    if (pt?.profileId) targets.add(pt.profileId);
  }
  for (const pid of targets) {
    emitToProfile(req, pid, 'social:updated', { tournamentId: tournament.id });
  }
}

// Centralized server-side ban enforcement (cannot be bypassed from frontend!)
apiRouter.use(async (req, res, next) => {
  if (req.method !== 'POST' && req.method !== 'PATCH') return next();
  const p = req.path || '';
  if (
    p.startsWith('/admin/') ||
    p.startsWith('/reviews/admin') ||
    p.startsWith('/auth/') ||
    p === '/profile/init' ||
    p === '/profile/check-status' ||
    p === '/profile/ack-blessings' ||
    p === '/profile/ack-messages'
  ) {
    return next();
  }
  const pid = req.body?.profileId || (p.startsWith('/profile/') ? p.split('/')[2] : null);
  if (!pid || String(pid).startsWith('__arko_')) return next();
  try {
    const meta = await db.getPlayerAdminMeta(pid);
    if (meta?.banned) {
      const expText = meta.banExpiresAt
        ? ` (Expires: ${new Date(meta.banExpiresAt).toLocaleString()})`
        : ' (Permanent)';
      return res.status(403).json({
        ok: false,
        banned: true,
        banExpiresAt: meta.banExpiresAt || null,
        banDurationLabel: meta.banDurationLabel || 'PERMANENT',
        error: `Account banned${expText}: ${meta.banReason || 'Suspended by Admin Arko for exploiting bugs.'}`,
      });
    }
  } catch {}
  return next();
});

function enforceUniquePlayerGroups(teamIds, allCards) {
  const byId = new Map(allCards.map((c) => [c.id, c]));
  const selected = (teamIds || []).map((id) => byId.get(id)).filter(Boolean);
  const rank = (r) => (r === 'Legendary' ? 3 : r === 'Rare' ? 2 : 1);
  const maxRankByGroup = new Map();
  for (const c of selected) {
    if (!c.playerGroup) continue;
    const prev = maxRankByGroup.get(c.playerGroup) || 0;
    if (rank(c.rarity) > prev) maxRankByGroup.set(c.playerGroup, rank(c.rarity));
  }
  const seenGroups = new Set();
  const result = [];
  for (const c of selected) {
    if (c.playerGroup && rank(c.rarity) < (maxRankByGroup.get(c.playerGroup) || 0)) continue;
    if (c.playerGroup && seenGroups.has(c.playerGroup)) continue;
    if (c.playerGroup) seenGroups.add(c.playerGroup);
    result.push(c.id);
  }
  return result.slice(0, 11);
}

function applyCardLevelBoost(card, cardLevels = {}) {
  const level = Math.max(1, Math.min(MAX_CARD_LEVEL, Number(cardLevels?.[card.id] || 1)));
  const bonus = level <= 1 || card.isGodarko ? 0 : (level - 1) * 2;
  const batting = card.isGodarko ? card.batting : Math.max(card.batting, Math.min(100, card.batting + bonus));
  const bowling = card.isGodarko ? card.bowling : Math.max(card.bowling, Math.min(100, card.bowling + bonus));
  const fielding = card.isGodarko ? card.fielding : Math.max(card.fielding, Math.min(100, card.fielding + bonus));
  const overall = card.isGodarko ? card.overall : Math.max(card.overall, Math.round((batting + bowling + fielding) / 3));
  const sigPowerUp = getSignaturePowerUp({ ...card, overall });
  return {
    ...card,
    level,
    batting,
    bowling,
    fielding,
    overall,
    signaturePowerUpId: sigPowerUp.id,
    signaturePowerUp: sigPowerUp,
    specialAbility: sigPowerUp.name,
  };
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function ensureDailyQuests(profile) {
  const today = todayIso();
  if (!profile.dailyQuests || profile.dailyQuests.date !== today || !Array.isArray(profile.dailyQuests.quests) || profile.dailyQuests.quests.length === 0) {
    const pool = [...DAILY_QUEST_TEMPLATES].sort(() => Math.random() - 0.5).slice(0, 3);
    profile.dailyQuests = {
      date: today,
      quests: pool.map((q) => ({ ...q, progress: 0, claimed: false })),
    };
    return true;
  }
  return false;
}

function progressDailyQuests(profile, deltas = {}) {
  ensureDailyQuests(profile);
  let changed = false;
  for (const q of profile.dailyQuests.quests) {
    if (q.claimed) continue;
    const inc = Number(deltas[q.metric] || 0);
    if (inc > 0 && q.progress < q.goal) {
      q.progress = Math.min(q.goal, q.progress + inc);
      changed = true;
    }
  }
  return changed;
}

function updateCareerStatsFromMatch(profile, match, slot = 0) {
  if (!profile.careerStats || typeof profile.careerStats !== 'object') profile.careerStats = {};
  const team = match.players?.[slot];
  if (!team?.squad) return;

  const seenCard = new Set();
  for (const inn of match.innings || []) {
    if (!inn) continue;
    if (inn.battingIdx === slot) {
      for (const b of inn.battingStats || []) {
        if (!b.didBat) continue;
        const cardId = team.squad[b.slot]?.cardId;
        if (!cardId) continue;
        if (!profile.careerStats[cardId]) {
          profile.careerStats[cardId] = { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, fifties: 0, hundreds: 0, highScore: 0, wickets: 0, runsConceded: 0, ballsBowled: 0, bestWickets: 0, bestRuns: 0 };
        }
        const st = profile.careerStats[cardId];
        if (!seenCard.has(cardId)) { st.matches += 1; seenCard.add(cardId); }
        st.runs += b.runs;
        st.balls += b.balls;
        st.fours += b.fours;
        st.sixes += b.sixes;
        if (b.runs >= 100) st.hundreds += 1;
        else if (b.runs >= 50) st.fifties += 1;
        if (b.runs > st.highScore) st.highScore = b.runs;
      }
    }
    if (inn.bowlingIdx === slot) {
      for (const bw of inn.bowlingStats || []) {
        if (bw.balls <= 0) continue;
        const cardId = team.squad[bw.slot]?.cardId;
        if (!cardId) continue;
        if (!profile.careerStats[cardId]) {
          profile.careerStats[cardId] = { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, fifties: 0, hundreds: 0, highScore: 0, wickets: 0, runsConceded: 0, ballsBowled: 0, bestWickets: 0, bestRuns: 0 };
        }
        const st = profile.careerStats[cardId];
        if (!seenCard.has(cardId)) { st.matches += 1; seenCard.add(cardId); }
        st.wickets += bw.wickets;
        st.runsConceded += bw.runsConceded;
        st.ballsBowled += bw.balls;
        if (bw.wickets > st.bestWickets || (bw.wickets === st.bestWickets && bw.runsConceded < st.bestRuns)) {
          st.bestWickets = bw.wickets;
          st.bestRuns = bw.runsConceded;
        }
      }
    }
  }
}

function awardAchievement(profile, achievementId) {
  if (!Array.isArray(profile.achievements)) profile.achievements = [];
  if (profile.achievements.includes(achievementId)) return null;
  const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!def) return null;
  profile.achievements.push(achievementId);
  if (!profile.infiniteCoins) profile.chalkCoins += def.reward;
  return def;
}

async function buildSquadForProfile(profile, requestedIds = null) {
  const allCards = await db.getAllCardsForProfile(profile.id);
  const byId = new Map(allCards.map((c) => [c.id, applyCardLevelBoost(c, profile.cardLevels)]));
  const ids = Array.isArray(requestedIds) && requestedIds.length > 0
    ? requestedIds
    : profile.activeTeamIds;
  const dedupedIds = enforceUniquePlayerGroups(ids, allCards);
  const squad = dedupedIds
    .map((id) => byId.get(id))
    .filter((c) => c && (c.isGodarko ? profile.godarkoUnlocked : c.isShreyanLegend ? profile.shreyanUnlocked : profile.ownedCardIds.includes(c.id)));
  if (squad.length > 0) return squad;
  return allCards.filter((c) => !c.isGodarko && !c.isShreyanLegend && !c.isStarterLegend).map((c) => applyCardLevelBoost(c, profile.cardLevels));
}

apiRouter.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'CRICKET: Classroom Edition API',
    dbMode: db.getDbMode(),
    dbLastError: db.getLastError(),
    time: new Date().toISOString(),
  });
});

apiRouter.get('/meta', (_req, res) => {
  res.json({
    deliveries: DELIVERIES,
    paceDeliveries: PACE_DELIVERIES,
    spinDeliveries: SPIN_DELIVERIES,
    shots: SHOTS,
    maxOvers: 5,
    maxWickets: 10,
  });
});

function mergeProfileSnapshot(profile, snap) {
  if (!snap || typeof snap !== 'object' || snap.id !== profile.id) return false;
  // Evaluate freshness BEFORE latching starterLegendClaimed so ownedCardIds/activeTeamIds still restore!
  const serverFresh =
    profile.matchesPlayed === 0 &&
    !profile.starterLegendClaimed &&
    !profile.godarkoUnlocked &&
    !profile.shreyanUnlocked &&
    !profile.infiniteCoins &&
    (profile.ownedCardIds?.length || 0) <= 21;
  const snapNewer = Boolean(snap.updatedAt && profile.updatedAt && new Date(snap.updatedAt).getTime() > new Date(profile.updatedAt).getTime() + 1000);

  // One-way latch: NEVER lose a claimed starter legend or unlocked card!
  let latched = false;
  if (snap.starterLegendClaimed && !profile.starterLegendClaimed) {
    profile.starterLegendClaimed = true;
    latched = true;
  }
  const validCardIds = new Set(BASE_PLAYER_CARDS.map((c) => c.id));
  if (Array.isArray(snap.ownedCardIds)) {
    const ownedSet = new Set(profile.ownedCardIds || []);
    const beforeSize = ownedSet.size;
    snap.ownedCardIds.forEach((id) => { if (validCardIds.has(id)) ownedSet.add(id); });
    if (ownedSet.size > beforeSize) {
      profile.ownedCardIds = [...ownedSet];
      latched = true;
    }
  }
  if (!serverFresh && !snapNewer) return latched;

  const validItemIds = new Set(SHOP_ITEMS.map((i) => i.id));

  if (snap.displayName) profile.displayName = sanitizeName(snap.displayName, profile.displayName);
  if (Number.isFinite(Number(snap.chalkCoins)) && Number(snap.chalkCoins) >= 0) {
    profile.chalkCoins = serverFresh ? Number(snap.chalkCoins) : Math.max(profile.chalkCoins, Number(snap.chalkCoins));
  }
  if (snap.infiniteCoins) { profile.infiniteCoins = true; profile.chalkCoins = 999999999; }
  if (snap.starterLegendClaimed) profile.starterLegendClaimed = true;
  if (snap.godarkoUnlocked) profile.godarkoUnlocked = true;
  if (snap.shreyanUnlocked) profile.shreyanUnlocked = true;
  if (Number.isFinite(Number(snap.chalkDust))) {
    profile.chalkDust = Math.max(Number(profile.chalkDust || 0), Number(snap.chalkDust));
  }
  if (Number.isFinite(Number(snap.goldenPackPity))) {
    profile.goldenPackPity = Math.max(0, Math.min(3, Number(snap.goldenPackPity)));
  }

  // Merge owned cards & items (union — never lose unlocks!)
  if (Array.isArray(snap.ownedCardIds)) {
    const merged = new Set(profile.ownedCardIds || []);
    snap.ownedCardIds.forEach((id) => { if (validCardIds.has(id)) merged.add(id); });
    if (profile.godarkoUnlocked) merged.add('card_godarko');
    if (profile.shreyanUnlocked) merged.add('card_shreyan_legend');
    profile.ownedCardIds = [...merged];
  }
  if (Array.isArray(snap.ownedItemIds)) {
    const merged = new Set(profile.ownedItemIds || []);
    snap.ownedItemIds.forEach((id) => { if (validItemIds.has(id)) merged.add(id); });
    profile.ownedItemIds = [...merged];
  }
  if (Array.isArray(snap.activeTeamIds) && snap.activeTeamIds.length >= 2) {
    const ownedSet = new Set(profile.ownedCardIds || []);
    const validTeam = snap.activeTeamIds.filter((id) => ownedSet.has(id));
    if (validTeam.length >= 2) profile.activeTeamIds = enforceUniquePlayerGroups(validTeam, BASE_PLAYER_CARDS);
  }

  // Restore selections & cosmetics
  if (snap.selectedTheme) profile.selectedTheme = snap.selectedTheme;
  if (snap.selectedCosmetic) profile.selectedCosmetic = snap.selectedCosmetic;
  if (snap.selectedBatSkin) profile.selectedBatSkin = snap.selectedBatSkin;
  if (snap.selectedBallSkin) profile.selectedBallSkin = snap.selectedBallSkin;
  if (typeof snap.teamJerseyColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(snap.teamJerseyColor)) profile.teamJerseyColor = snap.teamJerseyColor;
  if (typeof snap.teamAccentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(snap.teamAccentColor)) profile.teamAccentColor = snap.teamAccentColor;
  if (snap.captainId) profile.captainId = snap.captainId;
  if (snap.equippedBatAbility !== undefined) profile.equippedBatAbility = snap.equippedBatAbility;
  if (snap.equippedBowlAbility !== undefined) profile.equippedBowlAbility = snap.equippedBowlAbility;

  // Take MAX card level per card so upgrades are never reverted!
  if (snap.cardLevels && typeof snap.cardLevels === 'object') {
    if (!profile.cardLevels) profile.cardLevels = {};
    for (const [k, v] of Object.entries(snap.cardLevels)) {
      if (!validCardIds.has(k)) continue;
      const lv = Math.max(1, Math.min(MAX_CARD_LEVEL, Number(v) || 1));
      profile.cardLevels[k] = Math.max(Number(profile.cardLevels[k] || 1), lv);
    }
  }

  // Union achievements & restore progression counters if snapshot is richer
  if (Array.isArray(snap.achievements)) {
    profile.achievements = [...new Set([...(profile.achievements || []), ...snap.achievements])];
  }
  if ((Number(snap.matchesPlayed) || 0) > (profile.matchesPlayed || 0)) {
    profile.wins = Math.max(profile.wins || 0, Number(snap.wins) || 0);
    profile.losses = Math.max(profile.losses || 0, Number(snap.losses) || 0);
    profile.ties = Math.max(profile.ties || 0, Number(snap.ties) || 0);
    profile.matchesPlayed = Number(snap.matchesPlayed) || 0;
    profile.totalRuns = Math.max(profile.totalRuns || 0, Number(snap.totalRuns) || 0);
    profile.totalWickets = Math.max(profile.totalWickets || 0, Number(snap.totalWickets) || 0);
    profile.sixesHit = Math.max(profile.sixesHit || 0, Number(snap.sixesHit) || 0);
    profile.highestScore = Math.max(profile.highestScore || 0, Number(snap.highestScore) || 0);
  }
  if (snap.tournament && typeof snap.tournament === 'object') {
    const completed = Math.max(profile.tournament?.completedCups || 0, Number(snap.tournament.completedCups) || 0);
    profile.tournament = serverFresh ? { ...snap.tournament, completedCups: completed } : { ...profile.tournament, completedCups: completed };
  }
  if (snap.dailyQuests?.date === todayIso()) profile.dailyQuests = snap.dailyQuests;
  if (snap.loginStreak && (snap.loginStreak.days || 0) >= (profile.loginStreak?.days || 0)) profile.loginStreak = snap.loginStreak;
  if (snap.careerStats && typeof snap.careerStats === 'object' && Object.keys(snap.careerStats).length >= Object.keys(profile.careerStats || {}).length) {
    profile.careerStats = snap.careerStats;
  }
  if (Array.isArray(snap.matchHistory) && snap.matchHistory.length > (profile.matchHistory?.length || 0)) {
    profile.matchHistory = snap.matchHistory.slice(0, 20);
  }
  if (snap.difficultyStats && typeof snap.difficultyStats === 'object' && Object.keys(snap.difficultyStats).length >= Object.keys(profile.difficultyStats || {}).length) {
    profile.difficultyStats = snap.difficultyStats;
  }
  if (snap.powerUpInventory && typeof snap.powerUpInventory === 'object') {
    profile.powerUpInventory = normalizeInventory(snap.powerUpInventory);
  }
  return true;
}

apiRouter.post('/profile/init', async (req, res) => {
  try {
    const profile = await db.getOrCreateProfile(req.body?.profileId, req.body?.displayName);
    let dirty = false;
    if (req.body?.savedSnapshot && mergeProfileSnapshot(profile, req.body.savedSnapshot)) {
      dirty = true;
    }
    if (ensureDailyQuests(profile)) {
      dirty = true;
    }
    if (dirty) {
      await db.saveProfile(profile);
    }
    const adminMeta = await db.getPlayerAdminMeta(profile.id);
    const cards = await db.getAllCardsForProfile(profile.id);
    const visibleCards = cards
      .filter((c) => !c.isGodarko || profile.godarkoUnlocked)
      .map((c) => applyCardLevelBoost(c, profile.cardLevels));
    res.json({
      profile: { ...profile, adminMeta },
      cards: visibleCards,
      allBaseCardCount: BASE_PLAYER_CARDS.length,
      shopItems: db.getShopCatalog(),
      achievementsCatalog: ACHIEVEMENTS,
      tournamentRounds: TOURNAMENT_ROUNDS,
      kitPresets: TEAM_KIT_PRESETS,
      pitchConditions: PITCH_CONDITIONS,
      chaosModifiers: CHAOS_MODIFIERS,
      quickChatTaunts: QUICK_CHAT_TAUNTS,
      streakRewards: LOGIN_STREAK_REWARDS,
      mysteryBoxPrice: MYSTERY_BOX_PRICE,
      cardPacks: CARD_PACKS,
      powerUpsCatalog: POWER_UP_CATALOG,
      dbMode: db.getDbMode(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.patch('/profile/:profileId', async (req, res) => {
  try {
    const profile = await db.getOrCreateProfile(req.params.profileId);
    const { displayName, activeTeamIds, captainId, selectedTheme, selectedCosmetic, selectedBatSkin, selectedBallSkin, teamJerseyColor, teamAccentColor, equippedBatAbility, equippedBowlAbility } = req.body || {};

    if (displayName) profile.displayName = sanitizeName(displayName, profile.displayName);
    if (captainId !== undefined) {
      profile.captainId = captainId === null ? null : String(captainId).slice(0, 64);
    }
    if (typeof teamJerseyColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(teamJerseyColor)) {
      profile.teamJerseyColor = teamJerseyColor;
    }
    if (typeof teamAccentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(teamAccentColor)) {
      profile.teamAccentColor = teamAccentColor;
    }
    if (Array.isArray(activeTeamIds)) {
      const allCards = await db.getAllCardsForProfile(profile.id);
      const valid = activeTeamIds
        .filter(
          (id) =>
            profile.ownedCardIds.includes(id) ||
            (id === 'card_godarko' && profile.godarkoUnlocked) ||
            (id === 'card_shreyan_legend' && profile.shreyanUnlocked)
        );
      const deduped = enforceUniquePlayerGroups(valid, allCards);
      if (deduped.length > 0) profile.activeTeamIds = deduped;
    }
    if (selectedTheme) {
      const themeItem = SHOP_ITEMS.find((i) => i.category === 'theme' && i.metadata?.themeKey === selectedTheme);
      if (themeItem && (themeItem.price === 0 || profile.ownedItemIds.includes(themeItem.id))) {
        profile.selectedTheme = selectedTheme;
      }
    }
    if (selectedCosmetic) {
      if (selectedCosmetic === 'default_bat') {
        profile.selectedCosmetic = 'default_bat';
        profile.selectedBatSkin = 'default_bat';
      } else {
        const cosItem = SHOP_ITEMS.find((i) => i.category === 'cosmetic' && i.metadata?.cosmeticKey === selectedCosmetic);
        if (cosItem && profile.ownedItemIds.includes(cosItem.id)) {
          profile.selectedCosmetic = selectedCosmetic;
          if (cosItem.metadata?.subType === 'ball') profile.selectedBallSkin = selectedCosmetic;
          else profile.selectedBatSkin = selectedCosmetic;
        }
      }
    }
    if (selectedBatSkin) {
      if (selectedBatSkin === 'default_bat') profile.selectedBatSkin = 'default_bat';
      else {
        const cosItem = SHOP_ITEMS.find((i) => i.category === 'cosmetic' && i.metadata?.cosmeticKey === selectedBatSkin && i.metadata?.subType === 'bat');
        if (cosItem && profile.ownedItemIds.includes(cosItem.id)) profile.selectedBatSkin = selectedBatSkin;
      }
    }
    if (selectedBallSkin) {
      if (selectedBallSkin === 'default_ball') profile.selectedBallSkin = 'default_ball';
      else {
        const cosItem = SHOP_ITEMS.find((i) => i.category === 'cosmetic' && i.metadata?.cosmeticKey === selectedBallSkin && i.metadata?.subType === 'ball');
        if (cosItem && profile.ownedItemIds.includes(cosItem.id)) profile.selectedBallSkin = selectedBallSkin;
      }
    }
    if (equippedBatAbility !== undefined) {
      if (equippedBatAbility === null) {
        profile.equippedBatAbility = null;
      } else {
        const abItem = SHOP_ITEMS.find((i) => i.category === 'batting_ability' && i.metadata?.effectKey === equippedBatAbility);
        if (abItem && profile.ownedItemIds.includes(abItem.id)) {
          profile.equippedBatAbility = equippedBatAbility;
        }
      }
    }
    if (equippedBowlAbility !== undefined) {
      if (equippedBowlAbility === null) {
        profile.equippedBowlAbility = null;
      } else {
        const abItem = SHOP_ITEMS.find((i) => i.category === 'bowling_ability' && i.metadata?.effectKey === equippedBowlAbility);
        if (abItem && profile.ownedItemIds.includes(abItem.id)) {
          profile.equippedBowlAbility = equippedBowlAbility;
        }
      }
    }

    await db.saveProfile(profile);
    res.json({ ok: true, profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// First-time login: claim 1 FREE Legendary starter (Prateek MN, Joshua Gomez, Sumojit Sil, or Ayan Das Gupta)
apiRouter.post('/profile/claim-starter-legend', async (req, res) => {
  try {
    const { profileId, cardId } = req.body || {};
    const profile = await db.getOrCreateProfile(profileId);
    const starterIds = BASE_PLAYER_CARDS.filter((c) => c.isStarterPickerEligible).map((c) => c.id);
    const alreadyOwnsStarter = (profile.ownedCardIds || []).some((id) => starterIds.includes(id));
    if (profile.starterLegendClaimed && alreadyOwnsStarter) {
      return res.status(400).json({ error: 'Free starter Legendary already claimed.' });
    }
    const chosen = BASE_PLAYER_CARDS.find((c) => c.id === cardId && c.isStarterPickerEligible);
    if (!chosen) {
      return res.status(400).json({ error: 'Invalid starter Legendary card.' });
    }
    profile.starterLegendClaimed = true;
    if (!profile.ownedCardIds.includes(chosen.id)) {
      profile.ownedCardIds.push(chosen.id);
    }
    // Automatically add Legend to active XI & replace its Rare/Common duplicate
    const allCards = await db.getAllCardsForProfile(profile.id);
    profile.activeTeamIds = enforceUniquePlayerGroups([chosen.id, ...(profile.activeTeamIds || [])], allCards);
    await db.saveProfile(profile);

    const visibleCards = allCards.filter(
      (c) => (!c.isGodarko || profile.godarkoUnlocked) && (!c.isShreyanLegend || profile.shreyanUnlocked)
    );
    const enrichedChosen = applyCardLevelBoost(chosen, profile.cardLevels);
    res.json({ ok: true, card: enrichedChosen, profile, cards: visibleCards });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Player Card Level-Up (Lv 1 -> Lv 5, boosts BAT / BOWL / FLD +2 per level!)
apiRouter.post('/cards/upgrade', async (req, res) => {
  try {
    const { profileId, cardId } = req.body || {};
    const profile = await db.getOrCreateProfile(profileId);
    const allCards = await db.getAllCardsForProfile(profile.id);
    const card = allCards.find((c) => c.id === cardId);
    if (!card || card.isGodarko) {
      return res.status(400).json({ error: 'This card cannot be upgraded.' });
    }
    const owned = profile.ownedCardIds.includes(card.id) || (card.isShreyanLegend && profile.shreyanUnlocked);
    if (!owned) {
      return res.status(403).json({ error: 'Own this card first before upgrading.' });
    }
    if (!profile.cardLevels) profile.cardLevels = {};
    const curLevel = Number(profile.cardLevels[card.id] || 1);
    if (curLevel >= MAX_CARD_LEVEL) {
      return res.status(400).json({ error: 'Card is already MAX LEVEL (Lv 5)!' });
    }
    const cost = getCardUpgradeCost(curLevel, card.rarity);
    if (!profile.infiniteCoins && profile.chalkCoins < cost) {
      return res.status(400).json({ error: `Need ${cost} Chalk Coins to upgrade ${card.rarity} card to Lv ${curLevel + 1}.` });
    }
    if (!profile.infiniteCoins) profile.chalkCoins -= cost;
    profile.cardLevels[card.id] = curLevel + 1;
    await db.saveProfile(profile);

    const visibleCards = allCards
      .filter((c) => !c.isGodarko || profile.godarkoUnlocked)
      .map((c) => applyCardLevelBoost(c, profile.cardLevels));
    res.json({
      ok: true,
      upgradedCard: applyCardLevelBoost(card, profile.cardLevels),
      profile,
      cards: visibleCards,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start a 3-Round Classroom Cup Tournament!
apiRouter.post('/tournament/start', async (req, res) => {
  try {
    const { profileId, maxOvers = 3, player1Name, player1TeamIds } = req.body || {};
    const profile = await db.getOrCreateProfile(profileId, player1Name);
    const roundIdx = Math.max(1, Math.min(3, Number(req.body?.round) || 1));
    const roundCfg = TOURNAMENT_ROUNDS[roundIdx - 1];
    profile.tournament = {
      active: true,
      round: roundIdx,
      stage: roundCfg.stage,
      opponentName: roundCfg.opponentName,
      maxOvers: Math.max(2, Math.min(10, Number(maxOvers) || 3)),
      completedCups: profile.tournament?.completedCups || 0,
    };
    await db.saveProfile(profile);

    const p1Squad = await buildSquadForProfile(profile, player1TeamIds);
    const aiSquad = BASE_PLAYER_CARDS.filter((c) => !c.isGodarko && !c.isShreyanLegend && !c.isStarterLegend && !c.isRareVariant)
      .sort(() => Math.random() - 0.5)
      .slice(0, 11);

    const match = createMatch({
      mode: 'ai',
      aiDifficulty: roundCfg.difficulty,
      maxOvers: profile.tournament.maxOvers,
      player1: {
        profileId: profile.id,
        name: sanitizeName(player1Name, profile.displayName),
        teamColor: profile.teamJerseyColor || '#2563eb',
        godarkoUnlocked: profile.godarkoUnlocked,
        shreyanUnlocked: profile.shreyanUnlocked,
        captainId: profile.captainId || null,
        equippedBatAbility: profile.equippedBatAbility,
        equippedBowlAbility: profile.equippedBowlAbility,
        selectedCosmetic: profile.selectedCosmetic,
        selectedTheme: profile.selectedTheme,
        squad: p1Squad,
      },
      player2: {
        profileId: null,
        name: roundCfg.opponentName,
        teamColor: '#dc2626',
        godarkoUnlocked: false,
        shreyanUnlocked: false,
        squad: aiSquad,
      },
    });
    match.isTournament = true;
    match.tournamentRound = roundIdx;
    match.tournamentStage = roundCfg.stage;
    activeMatches.set(match.matchId, match);
    res.json({ ok: true, profile, match: buildClientView(match), round: roundCfg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Buy ANY store-listed Rare or Legendary card (incl. 99 OVR SHREYAN PANDA!)
apiRouter.post('/shop/buy-card', async (req, res) => {
  try {
    const { profileId, cardId } = req.body || {};
    const profile = await db.getOrCreateProfile(profileId);
    const card = BASE_PLAYER_CARDS.find((c) => c.id === cardId && !c.isGodarko && c.shopPrice > 0);
    if (!card) {
      return res.status(400).json({ error: 'This card cannot be purchased with coins.' });
    }
    if (profile.ownedCardIds.includes(card.id)) {
      return res.status(400).json({ error: `You already own this ${card.rarity} card!` });
    }
    if (!profile.infiniteCoins && profile.chalkCoins < card.shopPrice) {
      return res.status(400).json({ error: `Not enough Chalk Coins! Need ${card.shopPrice}.` });
    }
    if (!profile.infiniteCoins) {
      profile.chalkCoins -= card.shopPrice;
    } else {
      profile.chalkCoins = 999999999;
    }
    profile.ownedCardIds.push(card.id);
    if (card.isShreyanLegend) profile.shreyanUnlocked = true;
    const allCards = await db.getAllCardsForProfile(profile.id);
    profile.activeTeamIds = enforceUniquePlayerGroups([card.id, ...(profile.activeTeamIds || [])], allCards);
    await db.saveProfile(profile);

    const visibleCards = allCards
      .filter((c) => !c.isGodarko || profile.godarkoUnlocked)
      .map((c) => applyCardLevelBoost(c, profile.cardLevels));
    res.json({ ok: true, card, profile, cards: visibleCards });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Buy classroom shop item (abilities, cosmetics, themes)
apiRouter.post('/shop/buy-item', async (req, res) => {
  try {
    const { profileId, itemId } = req.body || {};
    const profile = await db.getOrCreateProfile(profileId);
    const item = SHOP_ITEMS.find((i) => i.id === itemId);

    if (!item) return res.status(404).json({ error: 'Shop item not found.' });
    if (item.isSecretLocked) {
      return res.status(403).json({ error: 'DOOMARKO can only be unlocked through the secret code vault!' });
    }
    if (profile.ownedItemIds.includes(item.id)) {
      return res.status(400).json({ error: 'You already own this item.' });
    }
    if (!profile.infiniteCoins && profile.chalkCoins < item.price) {
      return res.status(400).json({ error: 'Not enough Chalk Coins!' });
    }

    if (!profile.infiniteCoins) {
      profile.chalkCoins -= item.price;
    } else {
      profile.chalkCoins = 999999999;
    }
    profile.ownedItemIds.push(item.id);
    if (item.category === 'theme') profile.selectedTheme = item.metadata.themeKey;
    if (item.category === 'cosmetic') {
      profile.selectedCosmetic = item.metadata.cosmeticKey;
      if (item.metadata.subType === 'ball') profile.selectedBallSkin = item.metadata.cosmeticKey;
      else profile.selectedBatSkin = item.metadata.cosmeticKey;
    }
    if (item.category === 'batting_ability') profile.equippedBatAbility = item.metadata.effectKey;
    if (item.category === 'bowling_ability') profile.equippedBowlAbility = item.metadata.effectKey;

    await db.saveProfile(profile);
    const allCards = await db.getAllCardsForProfile(profile.id);
    res.json({
      ok: true,
      item,
      profile,
      cards: allCards.filter((c) => !c.isGodarko || profile.godarkoUnlocked),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Secure Server-Side Secret Code Redemption (GODARKO Vault)
apiRouter.post('/shop/redeem-code', async (req, res) => {
  try {
    const rateKey = req.ip || req.body?.profileId || 'global';
    const rate = redeemLimiter.check(rateKey);
    if (!rate.allowed) {
      return res.status(429).json({ error: 'Too many attempts. Wait a moment before trying again.' });
    }

    const { profileId, code } = req.body || {};
    const profile = await db.getOrCreateProfile(profileId);

    const isGodarkoValid = verifySecretCode(code, config.godarkoCodeHash, config.godarkoSalt);
    const isShreyanValid = verifySecretCode(code, config.shreyanCodeHash, config.godarkoSalt);
    const isInfiniteCoinsValid = verifySecretCode(code, config.infiniteCoinsCodeHash, config.godarkoSalt);
    const isMaxRankValid = verifySecretCode(code, config.maxRankCodeHash, config.godarkoSalt);

    if (!isGodarkoValid && !isShreyanValid && !isInfiniteCoinsValid && !isMaxRankValid) {
      return res.status(403).json({
        ok: false,
        error: 'Invalid vault code. The blackboard remains sealed.',
      });
    }

    let unlockedCard = null;
    let alreadyUnlocked = false;
    let message = '';

    if (isMaxRankValid) {
      const currentRp = Math.max(
        0,
        Number(profile.wins || 0) * 120 +
          Number(profile.totalRuns || 0) +
          Number(profile.totalWickets || 0) * 18 +
          Number(profile.sixesHit || 0) * 5 +
          Number(profile.tournament?.completedCups || 0) * 250 -
          Number(profile.losses || 0) * 20
      );
      alreadyUnlocked = currentRp >= 99000;
      profile.wins = Math.max(Number(profile.wins || 0), 500);
      profile.totalRuns = Math.max(Number(profile.totalRuns || 0), 15000);
      profile.totalWickets = Math.max(Number(profile.totalWickets || 0), 500);
      profile.sixesHit = Math.max(Number(profile.sixesHit || 0), 1500);
      profile.highestScore = Math.max(Number(profile.highestScore || 0), 300);
      profile.matchesPlayed = Math.max(
        Number(profile.matchesPlayed || 0),
        profile.wins + Number(profile.losses || 0) + Number(profile.ties || 0)
      );
      if (!profile.tournament || typeof profile.tournament !== 'object') {
        profile.tournament = { active: false, round: 1, completedCups: 0, maxOvers: 3 };
      }
      profile.tournament.completedCups = Math.max(Number(profile.tournament.completedCups || 0), 34);
      await db.saveProfile(profile);
      await db.recordCodeRedemption(profile.id, 'MAX_RANK_RP_VAULT');
      message = alreadyUnlocked
        ? '👑 MAX RANK RP (Principal Legend) is already active!'
        : '👑 MAX RANK UNLOCKED! Boosted to Principal Legend (100,000+ RP)!';
    } else if (isInfiniteCoinsValid) {
      alreadyUnlocked = Boolean(profile.infiniteCoins);
      profile.infiniteCoins = true;
      profile.chalkCoins = 999999999;
      await db.saveProfile(profile);
      await db.recordCodeRedemption(profile.id, 'INFINITE_COINS_VAULT');
      message = alreadyUnlocked
        ? '∞ Infinite Chalk Coins are already active!'
        : 'UNLIMITED WEALTH UNLOCKED! ∞ Infinite Chalk Coins enabled forever!';
    } else if (isShreyanValid) {
      alreadyUnlocked = Boolean(profile.shreyanUnlocked);
      profile.shreyanUnlocked = true;
      if (!profile.ownedCardIds.includes('card_shreyan_legend')) {
        profile.ownedCardIds.push('card_shreyan_legend');
      }
      if (!alreadyUnlocked && !profile.activeTeamIds.includes('card_shreyan_legend')) {
        const allCardsTemp = await db.getAllCardsForProfile(profile.id);
        profile.activeTeamIds = enforceUniquePlayerGroups(
          ['card_shreyan_legend', ...profile.activeTeamIds],
          allCardsTemp
        );
      }
      if (!alreadyUnlocked) profile.chalkCoins += 400;
      await db.saveProfile(profile);
      await db.recordCodeRedemption(profile.id, 'SHREYAN_LEGENDARY_VAULT');
      unlockedCard = BASE_PLAYER_CARDS.find((c) => c.id === 'card_shreyan_legend');
      message = alreadyUnlocked
        ? 'Legendary SHREYAN PANDA is already unlocked in your squad!'
        : 'LEGENDARY UNLOCKED! SHREYAN PANDA (DOOMARKO Slayer) joins your XI (+400 Chalk Coins)!';
    } else {
      alreadyUnlocked = Boolean(profile.godarkoUnlocked);
      profile.godarkoUnlocked = true;
      if (!profile.ownedCardIds.includes('card_godarko')) {
        profile.ownedCardIds.push('card_godarko');
      }
      if (!alreadyUnlocked && !profile.activeTeamIds.includes('card_godarko')) {
        profile.activeTeamIds = ['card_godarko', ...profile.activeTeamIds].slice(0, 11);
      }
      if (!alreadyUnlocked) profile.chalkCoins += 500;
      await db.saveProfile(profile);
      await db.recordCodeRedemption(profile.id, 'GODARKO_LEGENDARY_VAULT');
      unlockedCard = BASE_PLAYER_CARDS.find((c) => c.id === 'card_godarko');
      message = alreadyUnlocked
        ? 'DOOMARKO is already unlocked in your roster!'
        : 'LEGENDARY UNLOCKED! DOOMARKO joins your squad (+500 Chalk Coins)!';
    }

    const allCards = await db.getAllCardsForProfile(profile.id);
    const visibleCards = allCards
      .filter((c) => !c.isGodarko || profile.godarkoUnlocked)
      .map((c) => applyCardLevelBoost(c, profile.cardLevels));

    res.json({
      ok: true,
      alreadyUnlocked,
      message,
      card: unlockedCard,
      profile,
      cards: visibleCards,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Daily Login Streak claim (Day 1 -> Day 7)
apiRouter.post('/quests/claim-streak', async (req, res) => {
  try {
    const profile = await db.getOrCreateProfile(req.body?.profileId);
    const today = todayIso();
    if (!profile.loginStreak) profile.loginStreak = { days: 0, lastClaimDate: '' };
    if (profile.loginStreak.lastClaimDate === today) {
      return res.status(400).json({ error: 'Today\'s login streak reward is already claimed!' });
    }
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const nextDay = profile.loginStreak.lastClaimDate === yesterday
      ? (profile.loginStreak.days % 7) + 1
      : 1;
    const reward = LOGIN_STREAK_REWARDS[nextDay - 1] || 100;
    profile.loginStreak = { days: nextDay, lastClaimDate: today };
    if (!profile.infiniteCoins) profile.chalkCoins += reward;
    await db.saveProfile(profile);
    res.json({ ok: true, day: nextDay, reward, profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Claim a completed Daily Classroom Quest
apiRouter.post('/quests/claim', async (req, res) => {
  try {
    const { profileId, questId } = req.body || {};
    const profile = await db.getOrCreateProfile(profileId);
    ensureDailyQuests(profile);
    const quest = profile.dailyQuests.quests.find((q) => q.id === questId);
    if (!quest) return res.status(404).json({ error: 'Quest not found.' });
    if (quest.claimed) return res.status(400).json({ error: 'Already claimed!' });
    if (quest.progress < quest.goal) return res.status(400).json({ error: `Progress: ${quest.progress}/${quest.goal}` });
    quest.claimed = true;
    if (!profile.infiniteCoins) profile.chalkCoins += quest.reward;
    await db.saveProfile(profile);
    res.json({ ok: true, reward: quest.reward, quest, profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Open a multi-card Classroom Pack (Starter / Golden Bench / Royal Principal!)
apiRouter.post('/shop/open-pack', async (req, res) => {
  try {
    const { profileId, packId } = req.body || {};
    const pack = CARD_PACKS.find((p) => p.id === packId);
    if (!pack) return res.status(404).json({ error: 'Pack not found.' });
    const profile = await db.getOrCreateProfile(profileId);
    if (!profile.infiniteCoins && profile.chalkCoins < pack.price) {
      return res.status(400).json({ error: `Need ${pack.price} Chalk Coins to open ${pack.name}.` });
    }
    if (!profile.infiniteCoins) profile.chalkCoins -= pack.price;

    const allCards = await db.getAllCardsForProfile(profile.id);
    if (!profile.cardLevels) profile.cardLevels = {};

    const pickCardPull = (rarity) => {
      const pool = allCards.filter((c) => !c.isGodarko && c.rarity === rarity && (rarity !== 'Legendary' || !c.isShreyanLegend || Math.random() < 0.14));
      const unowned = pool.filter((c) => !profile.ownedCardIds.includes(c.id));
      const chosenPool = unowned.length > 0 ? unowned : pool;
      const card = chosenPool[Math.floor(Math.random() * chosenPool.length)];
      if (!card) return null;
      const isNew = !profile.ownedCardIds.includes(card.id);
      if (isNew) {
        profile.ownedCardIds.push(card.id);
        if (card.isShreyanLegend) profile.shreyanUnlocked = true;
        return { kind: 'card', isNew: true, rarity: card.rarity, card };
      }
      // Duplicate card -> upgrades level (or grants bonus coins if already Lv 5!)
      const curLv = Number(profile.cardLevels[card.id] || 1);
      if (curLv < MAX_CARD_LEVEL) {
        profile.cardLevels[card.id] = curLv + 1;
        return { kind: 'levelup', isNew: false, newLevel: curLv + 1, rarity: card.rarity, card };
      }
      const dustComp = rarity === 'Legendary' ? 40 : rarity === 'Rare' ? 18 : 8;
      const coinComp = rarity === 'Legendary' ? 600 : rarity === 'Rare' ? 280 : 120;
      if (!profile.infiniteCoins) profile.chalkCoins += coinComp;
      profile.chalkDust = Number(profile.chalkDust || 0) + dustComp;
      return { kind: 'coins', rarity, title: `+${dustComp} Dust & +${coinComp}c`, desc: `Maxed ${card.name} duplicate converted!` };
    };

    const pulls = [];
    if (pack.id === 'pack_chalk_starter') {
      pulls.push(pickCardPull('Rare'));
      pulls.push(pickCardPull(Math.random() < 0.35 ? 'Rare' : 'Common'));
      const bonus = [180, 260, 350][Math.floor(Math.random() * 3)];
      if (!profile.infiniteCoins) profile.chalkCoins += bonus;
      pulls.push({ kind: 'coins', rarity: 'Rare', title: `+${bonus} Chalk Coins`, desc: 'Bonus Starter Coins!' });
    } else if (pack.id === 'pack_golden_bench') {
      const pityNow = Number(profile.goldenPackPity || 0) + 1;
      const pityHit = pityNow >= 4;
      const gotLegend = pityHit || Math.random() < 0.32;
      profile.goldenPackPity = gotLegend ? 0 : pityNow;
      pulls.push(pickCardPull(gotLegend ? 'Legendary' : 'Rare'));
      pulls.push(pickCardPull('Rare'));
      const bonus = [320, 450, 620][Math.floor(Math.random() * 3)];
      if (!profile.infiniteCoins) profile.chalkCoins += bonus;
      pulls.push({
        kind: 'coins',
        rarity: gotLegend ? 'Legendary' : 'Epic',
        title: `+${bonus} Chalk Coins`,
        desc: pityHit ? 'PITY TRIGGERED! Guaranteed Legend!' : 'Golden Bench Bonus!',
      });
    } else {
      // Royal Principal Pack: GUARANTEED 1 Legendary + 1 Rare + 1 Rare/Legendary + bonus coins!
      pulls.push(pickCardPull('Legendary'));
      pulls.push(pickCardPull(Math.random() < 0.25 ? 'Legendary' : 'Rare'));
      pulls.push(pickCardPull('Rare'));
      const bonus = [550, 750, 1000][Math.floor(Math.random() * 3)];
      if (!profile.infiniteCoins) profile.chalkCoins += bonus;
      pulls.push({ kind: 'coins', rarity: 'Legendary', title: `+${bonus} Chalk Coins`, desc: 'Principal Jackpot Bonus!' });
    }

    await db.saveProfile(profile);
    const visibleCards = allCards
      .filter((c) => !c.isGodarko || profile.godarkoUnlocked)
      .map((c) => applyCardLevelBoost(c, profile.cardLevels));
    res.json({ ok: true, pack, pulls: pulls.filter(Boolean), profile, cards: visibleCards });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Power-Ups are now built into every player card based on rarity (no buying needed!)
apiRouter.post('/shop/buy-powerup', async (req, res) => {
  res.status(400).json({ error: 'Power-Ups are now built directly into every player card! Upgrade or pull higher-tier cards for stronger abilities.' });
});

// Redeem 100 Chalk Dust to directly unlock ANY unowned Legendary Card (except DOOMARKO)
apiRouter.post('/shop/redeem-dust', async (req, res) => {
  try {
    const { profileId, cardId } = req.body || {};
    const profile = await db.getOrCreateProfile(profileId);
    const dustCost = 100;
    if (Number(profile.chalkDust || 0) < dustCost) {
      return res.status(400).json({ error: `Need ${dustCost} Chalk Dust (currently ${profile.chalkDust || 0}).` });
    }
    const card = BASE_PLAYER_CARDS.find((c) => c.id === cardId && !c.isGodarko && c.rarity === 'Legendary');
    if (!card) return res.status(404).json({ error: 'Legendary card not found.' });
    if (profile.ownedCardIds.includes(card.id)) {
      return res.status(400).json({ error: 'You already own this Legendary card!' });
    }
    profile.chalkDust = Number(profile.chalkDust || 0) - dustCost;
    profile.ownedCardIds.push(card.id);
    if (card.isShreyanLegend) profile.shreyanUnlocked = true;
    const allCards = await db.getAllCardsForProfile(profile.id);
    profile.activeTeamIds = enforceUniquePlayerGroups([card.id, ...(profile.activeTeamIds || [])], allCards);
    await db.saveProfile(profile);

    const visibleCards = allCards
      .filter((c) => !c.isGodarko || profile.godarkoUnlocked)
      .map((c) => applyCardLevelBoost(c, profile.cardLevels));
    res.json({ ok: true, card, profile, cards: visibleCards });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Open a Mystery Chalk Box crate (random cosmetic, card level-up, or bonus Chalk Coins!)
apiRouter.post('/shop/open-crate', async (req, res) => {
  try {
    const profile = await db.getOrCreateProfile(req.body?.profileId);
    if (!profile.infiniteCoins && profile.chalkCoins < MYSTERY_BOX_PRICE) {
      return res.status(400).json({ error: `Need ${MYSTERY_BOX_PRICE} Chalk Coins to open a Mystery Chalk Box.` });
    }
    if (!profile.infiniteCoins) profile.chalkCoins -= MYSTERY_BOX_PRICE;

    const allCards = await db.getAllCardsForProfile(profile.id);
    const unownedShop = SHOP_ITEMS.filter(
      (i) => !i.isSecretLocked && (i.category === 'cosmetic' || i.category === 'theme') && !profile.ownedItemIds.includes(i.id)
    );
    const upgradeable = allCards.filter(
      (c) => !c.isGodarko && (profile.ownedCardIds.includes(c.id) || (c.isShreyanLegend && profile.shreyanUnlocked)) && (profile.cardLevels?.[c.id] || 1) < MAX_CARD_LEVEL
    );

    const roll = Math.random();
    let reward = null;
    if (roll < 0.35 && unownedShop.length > 0) {
      const picked = unownedShop[Math.floor(Math.random() * unownedShop.length)];
      profile.ownedItemIds.push(picked.id);
      reward = { type: 'item', rarity: picked.rarity || 'Rare', title: picked.name, desc: picked.description, item: picked };
    } else if (roll < 0.72 && upgradeable.length > 0) {
      const picked = upgradeable[Math.floor(Math.random() * upgradeable.length)];
      if (!profile.cardLevels) profile.cardLevels = {};
      const nextLv = (profile.cardLevels[picked.id] || 1) + 1;
      profile.cardLevels[picked.id] = nextLv;
      reward = { type: 'levelup', rarity: 'Epic', title: `${picked.name} → Lv ${nextLv}!`, desc: '+2 BAT / BOWL / FLD permanent boost!', cardId: picked.id };
    } else {
      const bonus = [180, 260, 350, 480, 700][Math.floor(Math.random() * 5)];
      if (!profile.infiniteCoins) profile.chalkCoins += bonus;
      reward = { type: 'coins', rarity: bonus >= 480 ? 'Legendary' : bonus >= 350 ? 'Epic' : 'Rare', title: `+${bonus} Chalk Coins!`, desc: 'Bonus Chalk Jackpot inside the box!' };
    }

    await db.saveProfile(profile);
    const visibleCards = allCards
      .filter((c) => !c.isGodarko || profile.godarkoUnlocked)
      .map((c) => applyCardLevelBoost(c, profile.cardLevels));
    res.json({ ok: true, reward, profile, cards: visibleCards });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/leaderboard', async (_req, res) => {
  try {
    const [leaders, activePlayers] = await Promise.all([
      db.getLeaderboard(),
      db.getActivePlayersForRank(),
    ]);
    res.json({ leaders, activePlayers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===========================================================
// Server-Authoritative Local & AI Match Endpoints
// ===========================================================

apiRouter.post('/match/create', async (req, res) => {
  try {
    const { profileId, mode = 'ai', aiDifficulty = 'Medium', maxOvers = 5, player1Name, player2Name, player1TeamIds, chaosRules = [], pitchCondition = null, mirrorOpponent = false } = req.body || {};
    const validMode = mode === 'local' ? 'local' : 'ai';
    const validDiff = ['Easy', 'Medium', 'Hard', 'Legendary'].includes(aiDifficulty) ? aiDifficulty : 'Medium';
    const safeChaos = Array.isArray(chaosRules) ? chaosRules.filter((r) => CHAOS_MODIFIERS.some((m) => m.id === r)) : [];
    const effectiveOvers = safeChaos.includes('turbo_blitz') ? 1 : maxOvers;
    const bossMode = validMode === 'ai' && safeChaos.includes('boss_mode');

    const profile = await db.getOrCreateProfile(profileId, player1Name);
    const p1Squad = await buildSquadForProfile(profile, player1TeamIds);

    // AI picks a balanced 11 from the official starter roster (or Boss DOOMARKO squad!)
    const nonLegendPool = BASE_PLAYER_CARDS
      .filter((c) => !c.isGodarko && !c.isShreyanLegend && !c.isStarterLegend && !c.isRareVariant)
      .sort(() => Math.random() - 0.5);
    const godarkoMaster = BASE_PLAYER_CARDS.find((c) => c.isGodarko);
    const isMirror = validMode === 'ai' && Boolean(mirrorOpponent) && !bossMode;
    const aiSquad = isMirror
      ? p1Squad.map((c) => ({ ...c }))
      : bossMode && godarkoMaster
        ? [godarkoMaster, ...nonLegendPool.slice(0, 10)]
        : nonLegendPool.slice(0, 11);

    const match = createMatch({
      mode: validMode,
      aiDifficulty: validDiff,
      maxOvers: effectiveOvers,
      chaosRules: safeChaos,
      pitchCondition,
      player1: {
        profileId: profile.id,
        name: sanitizeName(player1Name, profile.displayName),
        teamColor: profile.teamJerseyColor || '#2563eb',
        godarkoUnlocked: profile.godarkoUnlocked,
        shreyanUnlocked: profile.shreyanUnlocked,
        captainId: profile.captainId || null,
        equippedBatAbility: profile.equippedBatAbility,
        equippedBowlAbility: profile.equippedBowlAbility,
        selectedCosmetic: profile.selectedCosmetic,
        selectedTheme: profile.selectedTheme,
        squad: p1Squad,
      },
      player2: {
        profileId: null,
        name: isMirror ? 'Mirror Squad' : bossMode ? 'DOOM BOSS XI' : validMode === 'ai' ? 'AI' : sanitizeName(player2Name, 'Team 2'),
        teamColor: bossMode ? '#581c87' : '#dc2626',
        godarkoUnlocked: bossMode || (isMirror && p1Squad.some((c) => c.isGodarko)),
        shreyanUnlocked: isMirror && p1Squad.some((c) => c.isShreyanLegend),
        squad: aiSquad,
      },
    });

    activeMatches.set(match.matchId, match);
    res.json({ ok: true, match: buildClientView(match) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/match/:matchId/toss/flip', (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    const toss = performToss(match, req.body?.call);
    const aiDecision = match.players[toss.winnerSlot].isAI ? chooseAITossDecision() : null;
    res.json({ ok: true, toss, aiDecision, match: buildClientView(match) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/match/:matchId/toss/decide', (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    const winnerSlot = match.toss.winnerSlot ?? 0;
    applyTossDecision(match, winnerSlot, req.body?.decision || 'BAT');
    res.json({ ok: true, match: buildClientView(match) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Lineup selection endpoints
apiRouter.post('/match/:matchId/select-openers', (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    selectOpeners(match, 0, req.body?.strikerSlot, req.body?.nonStrikerSlot);
    res.json({ ok: true, match: buildClientView(match) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/match/:matchId/select-batter', (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    selectNextBatter(match, 0, req.body?.batterSlot);
    res.json({ ok: true, match: buildClientView(match) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/match/:matchId/select-bowler', (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    selectBowler(match, 0, req.body?.bowlerSlot);
    res.json({ ok: true, match: buildClientView(match) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/match/:matchId/ball', async (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    const innings = getActiveInnings(match);
    if (!innings) return res.status(400).json({ error: 'Innings not started.' });

    let bowlMove = req.body?.bowlMove;
    let batMove = req.body?.batMove;

    if (match.mode === 'ai') {
      if (match.players[innings.bowlingIdx].isAI) {
        bowlMove = chooseAIMove(match, 'bowl');
      }
      if (match.players[innings.battingIdx].isAI) {
        batMove = chooseAIMove(match, 'bat');
      }
    }

    const ball = resolveDelivery(match, bowlMove, batMove);

    let updatedProfile = null;
    const newlyUnlockedBadges = [];
    // Track live ball-based achievements & Between-Over Bonus Challenges immediately!
    const p1Id = match.players[0]?.profileId;
    if (p1Id && (ball.bonusWon || ball.chaosEvent?.type === 'WINDOW_BROKEN' || ball.shreyanSlayedGodarko || ball.milestone?.type === 'HUNDRED' || ball.milestone?.type === 'HATTRICK' || ball.unexpectedEvent?.type === 'TEACHER_SCOLDING' || ball.unexpectedEvent?.type === 'PRINCIPAL_PATROL')) {
      const prof = await db.getOrCreateProfile(p1Id);
      let dirty = false;
      if (ball.bonusWon) {
        if (!prof.infiniteCoins) prof.chalkCoins += ball.bonusWon.reward;
        dirty = true;
      }
      if (ball.chaosEvent?.type === 'WINDOW_BROKEN') { const a = awardAchievement(prof, 'window_breaker'); if (a) { newlyUnlockedBadges.push(a); dirty = true; } }
      if (ball.shreyanSlayedGodarko) { const a = awardAchievement(prof, 'doom_slayer'); if (a) { newlyUnlockedBadges.push(a); dirty = true; } }
      if (ball.milestone?.type === 'HUNDRED') { const a = awardAchievement(prof, 'century_club'); if (a) { newlyUnlockedBadges.push(a); dirty = true; } }
      if (ball.milestone?.type === 'HATTRICK') { const a = awardAchievement(prof, 'hattrick_hero'); if (a) { newlyUnlockedBadges.push(a); dirty = true; } }
      if (ball.unexpectedEvent?.type === 'TEACHER_SCOLDING' || ball.unexpectedEvent?.type === 'PRINCIPAL_PATROL') {
        const a = awardAchievement(prof, 'teacher_survivor');
        if (a) { newlyUnlockedBadges.push(a); dirty = true; }
      }
      if (dirty) {
        await db.saveProfile(prof);
        updatedProfile = prof;
      }
    }

    if (match.status === 'completed') {
      await db.recordMatchResult(match);
      const p1 = match.players[0];
      if (p1.profileId) {
        const profile = await db.getOrCreateProfile(p1.profileId);
        profile.matchesPlayed += 1;
        const won = match.result?.winnerSlot === 0;
        if (won) {
          profile.wins += 1;
          if (!profile.infiniteCoins) profile.chalkCoins += match.result.rewards.winnerCoins;
          const fw = awardAchievement(profile, 'first_win');
          if (fw) newlyUnlockedBadges.push(fw);
          // Tournament progression!
          if (match.isTournament && profile.tournament?.active) {
            const curRound = Number(match.tournamentRound || profile.tournament.round || 1);
            const roundCfg = TOURNAMENT_ROUNDS[curRound - 1];
            if (!profile.infiniteCoins && roundCfg) profile.chalkCoins += roundCfg.reward;
            if (curRound >= 3) {
              profile.tournament.active = false;
              profile.tournament.round = 1;
              profile.tournament.completedCups = (profile.tournament.completedCups || 0) + 1;
              const cc = awardAchievement(profile, 'cup_champion');
              if (cc) newlyUnlockedBadges.push(cc);
            } else {
              profile.tournament.round = curRound + 1;
              profile.tournament.stage = TOURNAMENT_ROUNDS[curRound].stage;
            }
          }
        } else if (match.result?.winnerSlot === null) {
          profile.ties += 1;
          if (!profile.infiniteCoins) profile.chalkCoins += 150;
        } else {
          profile.losses += 1;
          if (!profile.infiniteCoins) profile.chalkCoins += match.result.rewards.participantCoins;
          if (match.isTournament && profile.tournament?.active) {
            profile.tournament.active = false;
            profile.tournament.round = 1;
          }
        }
        for (const inn of match.innings) {
          if (!inn) continue;
          if (inn.battingIdx === 0) {
            const sixesInInn = inn.allBalls.filter((b) => b.runs === 6 && !b.isExtra).length;
            const foursInInn = inn.allBalls.filter((b) => b.runs === 4 && !b.isExtra).length;
            profile.totalRuns += inn.runs;
            profile.highestScore = Math.max(profile.highestScore, inn.runs);
            profile.sixesHit += sixesInInn;
            progressDailyQuests(profile, { runs: inn.runs, sixes: sixesInInn, fours: foursInInn });
          }
          if (inn.bowlingIdx === 0) {
            profile.totalWickets += inn.wickets;
            const spinWkts = inn.allBalls.filter((b) => b.isWicket && b.wicketType !== 'Run Out' && ['Googly', 'Doosra', 'Leg Spin', 'Off Spin'].includes(b.delivery)).length;
            progressDailyQuests(profile, { wickets: inn.wickets, spinWickets: spinWkts });
          }
        }
        if (won) progressDailyQuests(profile, { wins: 1 });
        updateCareerStatsFromMatch(profile, match, 0);
        // Track Rivalry / AI Difficulty Win-Loss Record!
        if (match.mode === 'ai') {
          if (!profile.difficultyStats || typeof profile.difficultyStats !== 'object') profile.difficultyStats = {};
          const diffKey = (match.chaosRules || []).includes('boss_mode') ? 'Boss' : (match.aiDifficulty || 'Medium');
          if (!profile.difficultyStats[diffKey]) profile.difficultyStats[diffKey] = { wins: 0, losses: 0, ties: 0 };
          if (match.result?.winnerSlot === 0) profile.difficultyStats[diffKey].wins += 1;
          else if (match.result?.winnerSlot === null) profile.difficultyStats[diffKey].ties += 1;
          else profile.difficultyStats[diffKey].losses += 1;
        }
        // Append to Match History Log (keep latest 20!)
        if (!Array.isArray(profile.matchHistory)) profile.matchHistory = [];
        const inn1 = match.innings[0];
        const inn2 = match.innings[1];
        profile.matchHistory.unshift({
          id: match.matchId,
          at: new Date().toISOString(),
          mode: match.mode,
          opponent: match.players[1]?.name || 'Opponent',
          won: match.result?.winnerSlot === 0,
          tied: match.result?.winnerSlot === null,
          summary: match.result?.summary || 'Match complete',
          mvp: match.result?.mvp?.name || '',
          score1: inn1 ? `${match.players[inn1.battingIdx].name} ${inn1.runs}/${inn1.wickets}` : '',
          score2: inn2 ? `${match.players[inn2.battingIdx].name} ${inn2.runs}/${inn2.wickets}` : '',
          cupStage: match.isTournament ? match.tournamentStage : null,
        });
        profile.matchHistory = profile.matchHistory.slice(0, 20);
        await db.saveProfile(profile);
        updatedProfile = profile;
      }
    }

    res.json({ ok: true, ball, match: buildClientView(match), profile: updatedProfile, newlyUnlockedBadges });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/match/:matchId/next-innings', (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    startSecondInnings(match);
    res.json({ ok: true, match: buildClientView(match) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/match/:matchId/field', (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    const preset = setFieldPreset(match, 0, req.body?.preset);
    res.json({ ok: true, preset, match: buildClientView(match) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/match/:matchId/drs', async (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    const inn = getActiveInnings(match);
    const actorSlot = match.mode === 'local' ? inn?.battingIdx : 0;
    const tracking = reviewLastWicketDRS(match, actorSlot);
    let badge = null;
    if (tracking.overturned && match.players[0]?.profileId) {
      const prof = await db.getOrCreateProfile(match.players[0].profileId);
      badge = awardAchievement(prof, 'drs_genius');
      if (badge) await db.saveProfile(prof);
    }
    res.json({ ok: true, tracking, match: buildClientView(match), badge });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/match/:matchId/super-over', (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    startSuperOver(match);
    res.json({ ok: true, match: buildClientView(match) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/match/:matchId/power-over', (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    const inn = getActiveInnings(match);
    const actorSlot = req.body?.type === 'double_runs' ? inn.battingIdx : inn.bowlingIdx;
    const result = activatePowerOver(match, actorSlot, req.body?.type);
    res.json({ ok: true, powerOver: result, match: buildClientView(match) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Activate a strategic Power-Up during an active Local / AI / Cup match!
apiRouter.post('/match/:matchId/power-up', async (req, res) => {
  try {
    const match = activeMatches.get(req.params.matchId);
    if (!match) return res.status(404).json({ error: 'Match not found.' });
    const { profileId, powerUpId, teamSlot } = req.body || {};
    const profile = await db.getOrCreateProfile(profileId || match.players[0]?.profileId);
    const slot = match.mode === 'local' && (teamSlot === 0 || teamSlot === 1) ? teamSlot : 0;
    const result = activatePowerUp(match, slot, powerUpId);
    if (result.instantReward?.kind === 'coins' && !profile.infiniteCoins) {
      profile.chalkCoins += result.instantReward.amount;
      await db.saveProfile(profile);
    }
    res.json({
      ok: true,
      activated: result.def,
      banner: result.banner,
      instantReward: result.instantReward,
      profile,
      match: buildClientView(match),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== PLAYER REVIEWS / REQUESTS / ISSUES (ADMIN PASSWORD PROTECTED!) ====================
const reviewAdminLimiter = new RateLimiter(10, 60_000);
const reviewSubmitLimiter = new RateLimiter(6, 60_000);
const ALLOWED_REVIEW_CATEGORIES = new Set(['Feature Request', 'Bug / Issue', 'Card Idea', 'Other']);

apiRouter.post('/reviews', async (req, res) => {
  try {
    const rateKey = req.ip || req.body?.profileId || 'review';
    if (!reviewSubmitLimiter.check(rateKey).allowed) {
      return res.status(429).json({ error: 'Too many submissions. Please wait a minute.' });
    }
    const { profileId, originalName, teamName, category, message } = req.body || {};
    if (profileId) {
      const meta = await db.getPlayerAdminMeta(profileId);
      if (meta.banned) {
        return res.status(403).json({ error: `Account banned: ${meta.banReason || 'Suspended by Admin Arko.'}` });
      }
    }
    const cleanName = String(originalName || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 60);
    const cleanMsg = String(message || '').trim().slice(0, 600);
    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Please enter your original name (at least 2 characters).' });
    }
    if (cleanMsg.length < 4) {
      return res.status(400).json({ error: 'Please write your request or issue (at least 4 characters).' });
    }
    const safeCat = ALLOWED_REVIEW_CATEGORIES.has(category) ? category : 'Feature Request';
    const saved = await db.addReview({
      profileId: profileId || null,
      originalName: cleanName,
      teamName: sanitizeName(teamName, ''),
      category: safeCat,
      message: cleanMsg,
    });
    res.json({
      ok: true,
      reviewId: saved.id,
      message: 'Sent! Thank you — your request or issue will be reviewed and resolved soon.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function resolveAdmin(password) {
  if (verifySecretCode(password, config.adminReviewCodeHash, config.godarkoSalt)) {
    return { name: 'Arko', label: 'Admin Arko', upper: 'ADMIN ARKO' };
  }
  if (verifySecretCode(password, config.adminShreyanCodeHash, config.godarkoSalt)) {
    return { name: 'Shreyan', label: 'Admin Shreyan', upper: 'ADMIN SHREYAN' };
  }
  return null;
}

apiRouter.post('/reviews/admin', async (req, res) => {
  try {
    const rateKey = req.ip || 'review_admin';
    if (!reviewAdminLimiter.check(rateKey).allowed) {
      return res.status(429).json({ error: 'Too many password attempts. Please wait a moment.' });
    }
    const { password } = req.body || {};
    const admin = resolveAdmin(password);
    if (!admin) {
      return res.status(403).json({ ok: false, error: 'Wrong admin password. Access denied.' });
    }
    const reviews = await db.getReviews();
    res.json({ ok: true, admin: { name: admin.name, label: admin.label }, reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/reviews/admin/resolve', async (req, res) => {
  try {
    const { password, reviewId, resolved } = req.body || {};
    if (!resolveAdmin(password)) {
      return res.status(403).json({ ok: false, error: 'Wrong admin password.' });
    }
    await db.updateReviewResolved(reviewId, Boolean(resolved));
    const reviews = await db.getReviews();
    res.json({ ok: true, reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/reviews/admin/delete', async (req, res) => {
  try {
    const { password, reviewId } = req.body || {};
    if (!resolveAdmin(password)) {
      return res.status(403).json({ ok: false, error: 'Wrong admin password.' });
    }
    await db.deleteReview(reviewId);
    const reviews = await db.getReviews();
    res.json({ ok: true, reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== ADMIN PANEL: INSPECT PLAYERS, GIVE COINS + BLESSING POPUP, BAN/UNBAN ====================
apiRouter.post('/profile/ack-blessings', async (req, res) => {
  try {
    const { profileId, giftIds } = req.body || {};
    if (!profileId) return res.status(400).json({ error: 'Missing profileId.' });
    const remaining = await db.acknowledgeBlessings(profileId, giftIds);
    res.json({ ok: true, pendingGifts: remaining });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/profile/ack-messages', async (req, res) => {
  try {
    const { profileId, messageIds } = req.body || {};
    if (!profileId) return res.status(400).json({ error: 'Missing profileId.' });
    const remaining = await db.acknowledgeMessages(profileId, messageIds);
    const io = req.app?.get('io');
    if (io) io.emit('admin:message_seen', { profileId });
    res.json({ ok: true, pendingMessages: remaining });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/profile/check-status', async (req, res) => {
  try {
    const { profileId, screen, inMatch, matchSummary } = req.body || {};
    if (!profileId) return res.status(400).json({ error: 'Missing profileId.' });
    db.recordPresence(profileId, { screen, inMatch, matchSummary });
    const profile = await db.getOrCreateProfile(profileId);
    const adminMeta = await db.getPlayerAdminMeta(profileId);
    res.json({ ok: true, chalkCoins: profile.chalkCoins, infiniteCoins: profile.infiniteCoins, adminMeta });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/admin/players', async (req, res) => {
  try {
    const rateKey = req.ip || 'admin_players';
    if (!reviewAdminLimiter.check(rateKey).allowed) {
      return res.status(429).json({ error: 'Too many password attempts. Please wait a moment.' });
    }
    const { password } = req.body || {};
    const admin = resolveAdmin(password);
    if (!admin) {
      return res.status(403).json({ ok: false, error: 'Wrong admin password. Access denied.' });
    }
    const players = await db.getAllProfilesForAdmin();
    res.json({ ok: true, admin: { name: admin.name, label: admin.label }, players });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/admin/player/give-coins', async (req, res) => {
  try {
    const { password, targetProfileId, amount, note } = req.body || {};
    const admin = resolveAdmin(password);
    if (!admin) {
      return res.status(403).json({ ok: false, error: 'Wrong admin password.' });
    }
    const coins = Math.round(Number(amount) || 0);
    if (!targetProfileId || coins <= 0 || coins > 10000000) {
      return res.status(400).json({ error: 'Enter a valid coin amount (1 to 10,000,000).' });
    }
    const result = await db.grantCoinsWithBlessing(targetProfileId, coins, note, admin.upper);
    if (!result) return res.status(404).json({ error: 'Player not found.' });
    const players = await db.getAllProfilesForAdmin();
    emitToProfile(req, targetProfileId, 'admin:blessing', {
      chalkCoins: result.profile.chalkCoins,
      gift: result.gift,
    });
    res.json({
      ok: true,
      message: `${admin.label} blessed ${result.profile.displayName} with +${coins.toLocaleString()} Chalk Coins!`,
      players,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/admin/player/deduct-coins', async (req, res) => {
  try {
    const { password, targetProfileId, amount, note } = req.body || {};
    const admin = resolveAdmin(password);
    if (!admin) {
      return res.status(403).json({ ok: false, error: 'Wrong admin password.' });
    }
    const coins = Math.round(Number(amount) || 0);
    if (!targetProfileId || coins <= 0 || coins > 10000000) {
      return res.status(400).json({ error: 'Enter a valid coin amount (1 to 10,000,000).' });
    }
    const result = await db.deductCoinsByAdmin(targetProfileId, coins, note, admin.upper);
    if (!result) return res.status(404).json({ error: 'Player not found.' });
    const players = await db.getAllProfilesForAdmin();
    emitToProfile(req, targetProfileId, 'admin:coins_deducted', {
      chalkCoins: result.profile.chalkCoins,
      deducted: result.deducted,
      message: result.message,
    });
    res.json({
      ok: true,
      deducted: result.deducted,
      message: `${admin.label} deducted -${result.deducted.toLocaleString()} Chalk Coins from ${result.profile.displayName} (balance: ${result.profile.chalkCoins.toLocaleString()})!`,
      players,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/admin/player/send-message', async (req, res) => {
  try {
    const { password, targetProfileId, title, message } = req.body || {};
    const admin = resolveAdmin(password);
    if (!admin) {
      return res.status(403).json({ ok: false, error: 'Wrong admin password.' });
    }
    if (!targetProfileId || !String(message || '').trim()) {
      return res.status(400).json({ error: 'Please enter a message to send.' });
    }
    const sent = await db.sendCustomMessageToPlayer(
      targetProfileId,
      title,
      message,
      admin.upper,
      `Message from ${admin.label}`
    );
    if (!sent) return res.status(404).json({ error: 'Player not found.' });
    const players = await db.getAllProfilesForAdmin();
    emitToProfile(req, targetProfileId, 'admin:message', { message: sent });
    res.json({ ok: true, message: `Custom popup message sent as ${admin.label}!`, players });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== CROSS-DEVICE LOGIN / REGISTER (Salted scrypt hashes!) ====================
const authLimiter = new RateLimiter(15, 60_000);

apiRouter.post('/auth/status', async (req, res) => {
  try {
    const { profileId } = req.body || {};
    if (!profileId) return res.json({ ok: true, account: null });
    const account = await db.getAuthStatusForProfile(profileId);
    res.json({ ok: true, account });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/auth/register', async (req, res) => {
  try {
    if (!authLimiter.check(req.ip || 'auth_reg').allowed) {
      return res.status(429).json({ error: 'Too many attempts. Please wait a minute.' });
    }
    const { profileId, realName, identifier, password } = req.body || {};
    const { profile, account } = await db.registerAccount({ profileId, realName, identifier, password });
    res.json({
      ok: true,
      message: 'Account created! Your progress is now synced across devices.',
      profile,
      account,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/auth/login', async (req, res) => {
  try {
    if (!authLimiter.check(req.ip || 'auth_login').allowed) {
      return res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
    }
    const { identifier, password } = req.body || {};
    const { profile, account } = await db.loginAccount({ identifier, password });
    res.json({
      ok: true,
      message: `Welcome back, ${account.realName}! Cross-device progress loaded.`,
      profile,
      account,
    });
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
});

apiRouter.post('/auth/change-password', async (req, res) => {
  try {
    if (!authLimiter.check(req.ip || 'auth_chg').allowed) {
      return res.status(429).json({ error: 'Too many attempts. Please wait a minute.' });
    }
    const { profileId, currentPassword, newPassword } = req.body || {};
    if (!profileId) return res.status(400).json({ error: 'Missing profileId.' });
    await db.changeAccountPassword({ profileId, currentPassword, newPassword });
    res.json({ ok: true, message: 'Password updated successfully!' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/admin/player/reset-password', async (req, res) => {
  try {
    const { password, targetProfileId, newPassword } = req.body || {};
    if (!resolveAdmin(password)) {
      return res.status(403).json({ ok: false, error: 'Wrong admin password.' });
    }
    if (!targetProfileId) return res.status(400).json({ error: 'Missing player ID.' });
    const tempPassword = String(newPassword || '').trim().length >= 6
      ? String(newPassword).trim()
      : generateTempPassword();
    const info = await db.resetAccountPasswordByAdmin(targetProfileId, tempPassword);
    const players = await db.getAllProfilesForAdmin();
    res.json({
      ok: true,
      tempPassword,
      message: `Password reset for ${info.realName} (${info.identifier})! Share this temporary password: ${tempPassword}`,
      players,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/admin/player/ban', async (req, res) => {
  try {
    const { password, targetProfileId, banned, reason, durationHours } = req.body || {};
    if (!resolveAdmin(password)) {
      return res.status(403).json({ ok: false, error: 'Wrong admin password.' });
    }
    if (!targetProfileId) return res.status(400).json({ error: 'Missing player ID.' });
    const updated = await db.setPlayerBan(targetProfileId, Boolean(banned), reason, durationHours ?? null);
    emitToProfile(req, targetProfileId, 'admin:ban', {
      banned: Boolean(updated?.banned),
      reason: updated?.banReason || '',
      banExpiresAt: updated?.banExpiresAt || null,
      banDurationLabel: updated?.banDurationLabel || '',
    });
    const players = await db.getAllProfilesForAdmin();
    res.json({
      ok: true,
      message: banned
        ? `Player BANNED (${updated?.banDurationLabel || 'PERMANENT'}) successfully.`
        : 'Player UNBANNED successfully.',
      players,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== FRIENDS, 6-DIGIT CODES, MATCH INVITES & FRIEND TOURNAMENTS ====================
apiRouter.get('/friends/:profileId', async (req, res) => {
  try {
    const overview = await db.getFriendsOverview(req.params.profileId);
    res.json({ ok: true, ...overview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/friends/add', async (req, res) => {
  try {
    const { profileId, friendCode } = req.body || {};
    if (!profileId || !friendCode) return res.status(400).json({ error: 'Enter a 6-character Friend Code.' });
    const added = await db.addFriendByCode(profileId, friendCode);
    emitToProfile(req, added.id, 'social:updated', { kind: 'friend_added' });
    const overview = await db.getFriendsOverview(profileId);
    res.json({ ok: true, added, message: `Added ${added.displayName} as a friend!`, ...overview });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/friends/remove', async (req, res) => {
  try {
    const { profileId, friendId } = req.body || {};
    if (!profileId || !friendId) return res.status(400).json({ error: 'Missing friend ID.' });
    await db.removeFriend(profileId, friendId);
    emitToProfile(req, friendId, 'social:updated', { kind: 'friend_removed' });
    const overview = await db.getFriendsOverview(profileId);
    res.json({ ok: true, ...overview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/friends/invite', async (req, res) => {
  try {
    const { profileId, toProfileId, roomCode, maxOvers = 3, tournamentName = '' } = req.body || {};
    if (!profileId || !toProfileId || !roomCode) {
      return res.status(400).json({ error: 'Missing invite fields.' });
    }
    const invite = await db.createMatchInvite({ fromProfileId: profileId, toProfileId, roomCode, maxOvers, tournamentName });
    emitToProfile(req, toProfileId, 'social:invite', { invite });
    emitToProfile(req, profileId, 'social:updated', { kind: 'invite_sent' });
    res.json({ ok: true, invite });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/friends/invite/dismiss', async (req, res) => {
  try {
    const { profileId, inviteId, accepted = false } = req.body || {};
    if (!profileId || !inviteId) return res.status(400).json({ error: 'Missing invite ID.' });
    const removed = await db.dismissMatchInvite(profileId, inviteId);
    emitToProfile(req, profileId, 'social:updated', { kind: 'invite_dismissed' });
    if (removed) {
      const isSenderCancelling = removed.fromProfileId === profileId;
      const otherProfileId = isSenderCancelling ? removed.toProfileId : removed.fromProfileId;
      if (otherProfileId) {
        emitToProfile(req, otherProfileId, 'social:updated', { kind: accepted ? 'invite_accepted' : 'invite_declined' });
        if (!accepted) {
          const actor = await db.getOrCreateProfile(profileId);
          const actorName = actor?.displayName || 'Your friend';
          const role = isSenderCancelling ? 'sender' : 'receiver';
          const msg = isSenderCancelling
            ? `${actorName} cancelled the match request — doesn't want to play right now.`
            : `${actorName} declined your match request — doesn't want to play right now.`;
          const notice = await db.queueSocialNotice({
            toProfileId: otherProfileId,
            byName: actorName,
            roomCode: removed.roomCode || '',
            role,
            message: msg,
          });
          emitToProfile(req, otherProfileId, 'social:invite_declined', {
            id: notice?.id,
            byName: actorName,
            roomCode: removed.roomCode || '',
            role,
            message: msg,
          });
        }
      }
    }
    const overview = await db.getFriendsOverview(profileId);
    res.json({ ok: true, ...overview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/tournaments/create', async (req, res) => {
  try {
    const { profileId, name, maxPlayers = 4, maxOvers = 3 } = req.body || {};
    if (!profileId) return res.status(400).json({ error: 'Missing profileId.' });
    const tournament = await db.createFriendTournament({ hostProfileId: profileId, name, maxPlayers, maxOvers });
    const overview = await db.getFriendsOverview(profileId);
    res.json({ ok: true, tournament, message: `Tournament "${tournament.name}" hosted! Share code ${tournament.code}.`, ...overview });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/tournaments/join', async (req, res) => {
  try {
    const { profileId, code } = req.body || {};
    if (!profileId || !code) return res.status(400).json({ error: 'Enter a 6-character Tournament Code.' });
    const tournament = await db.joinFriendTournament(profileId, code);
    emitTournamentUpdate(req, tournament);
    const overview = await db.getFriendsOverview(profileId);
    res.json({ ok: true, tournament, message: `Joined "${tournament.name}"!`, ...overview });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/tournaments/start', async (req, res) => {
  try {
    const { profileId, tournamentId } = req.body || {};
    const tournament = await db.startFriendTournament(profileId, tournamentId);
    emitTournamentUpdate(req, tournament);
    const overview = await db.getFriendsOverview(profileId);
    res.json({ ok: true, tournament, message: `Bracket started for "${tournament.name}"!`, ...overview });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/tournaments/link-room', async (req, res) => {
  try {
    const { profileId, tournamentId, matchId, roomCode } = req.body || {};
    const tournament = await db.linkTournamentMatchRoom(tournamentId, matchId, roomCode);
    emitTournamentUpdate(req, tournament);
    const overview = await db.getFriendsOverview(profileId);
    res.json({ ok: true, tournament, ...overview });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

apiRouter.post('/tournaments/record-winner', async (req, res) => {
  try {
    const { profileId, tournamentId, matchId, winnerProfileId } = req.body || {};
    const tournament = await db.recordTournamentMatchWinner(profileId, tournamentId, matchId, winnerProfileId);
    emitTournamentUpdate(req, tournament);
    const overview = await db.getFriendsOverview(profileId);
    res.json({
      ok: true,
      tournament,
      message: tournament.status === 'completed'
        ? `🏆 ${tournament.championName} wins "${tournament.name}"!`
        : 'Winner recorded — bracket advanced!',
      ...overview,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
