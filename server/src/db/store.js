import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { config } from '../config.js';
import { BASE_PLAYER_CARDS, SHOP_ITEMS, STARTER_OWNED_CARD_IDS } from './seedData.js';
import { normalizeInventory, STARTER_POWER_UP_INVENTORY } from '../engine/powerUpManager.js';
import { clamp, deriveFriendCode, generateId, generateRoomCode, hashPassword, normalizeContactIdentifier, sanitizeName, verifyPassword } from '../utils/security.js';

/**
 * Unified storage repository.
 * Uses Supabase PostgreSQL when SUPABASE_URL + key are configured,
 * and seamlessly falls back to an atomic local JSON store so the game runs out of the box.
 */
class DataStore {
  constructor() {
    this.mode = 'local';
    this.supabase = null;
    this.lastError = null;
    this.state = {
      profiles: {},
      customCards: {},
      matches: {},
      codeRedemptions: {},
      reviews: [],
      adminMeta: {},
      social: { friendships: {}, tournaments: [], invites: [] },
    };
    this.presence = new Map(); // profileId -> { lastSeenMs, screen, inMatch, matchSummary }
    this._lastPresencePersistMs = new Map(); // throttled DB updated_at heartbeat timestamps
  }

  async init() {
    if (config.supabaseUrl && config.supabaseServiceKey) {
      try {
        this.supabase = createClient(config.supabaseUrl, config.supabaseServiceKey, {
          auth: { persistSession: false },
        });
        const { error } = await this.supabase.from('shop_items').select('id').limit(1);
        if (!error) {
          this.mode = 'supabase';
          await this.seedSupabaseCatalog();
          console.log('[DB] Connected to Supabase PostgreSQL');
          return;
        }
        console.warn('[DB] Supabase unreachable or schema missing, falling back to local JSON:', error.message);
      } catch (err) {
        console.warn('[DB] Supabase init failed, falling back to local JSON:', err.message);
      }
    }

    this.mode = 'local';
    this.loadLocal();
    console.log(`[DB] Using local JSON fallback store at ${config.localDbPath}`);
  }

  loadLocal() {
    try {
      const dir = path.dirname(config.localDbPath);
      fs.mkdirSync(dir, { recursive: true });
      if (fs.existsSync(config.localDbPath)) {
        const raw = fs.readFileSync(config.localDbPath, 'utf8');
        const parsed = JSON.parse(raw);
        this.state = {
          profiles: parsed.profiles || {},
          customCards: parsed.customCards || {},
          matches: parsed.matches || {},
          codeRedemptions: parsed.codeRedemptions || {},
          reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
          adminMeta: parsed.adminMeta && typeof parsed.adminMeta === 'object' ? parsed.adminMeta : {},
          social: parsed.social && typeof parsed.social === 'object'
            ? {
                friendships: parsed.social.friendships || {},
                tournaments: Array.isArray(parsed.social.tournaments) ? parsed.social.tournaments : [],
                invites: Array.isArray(parsed.social.invites) ? parsed.social.invites : [],
              }
            : { friendships: {}, tournaments: [], invites: [] },
        };
      } else {
        this.saveLocal();
      }
    } catch (err) {
      console.warn('[DB] Failed reading local DB, starting fresh:', err.message);
    }
  }

  saveLocal() {
    if (this.mode !== 'local') return;
    try {
      const dir = path.dirname(config.localDbPath);
      fs.mkdirSync(dir, { recursive: true });
      const tmp = `${config.localDbPath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tmp, config.localDbPath);
    } catch (err) {
      console.error('[DB] Failed saving local DB:', err.message);
    }
  }

  async seedSupabaseCatalog() {
    if (!this.supabase) return;
    const cardRows = BASE_PLAYER_CARDS.map((c) => ({
      id: c.id,
      owner_profile_id: null,
      is_custom: false,
      name: c.name,
      nickname: c.nickname,
      role: c.role,
      rarity: c.rarity,
      batting: c.batting,
      bowling: c.bowling,
      fielding: c.fielding,
      overall: c.overall,
      special_ability: c.specialAbility,
      ability_key: c.abilityKey,
      avatar_config: c.avatarConfig,
      is_godarko: Boolean(c.isGodarko),
      shop_price: c.shopPrice,
    }));
    let { error: cardErr } = await this.supabase.from('player_cards').upsert(cardRows, { onConflict: 'id' });
    if (cardErr && /check constraint/i.test(cardErr.message || '')) {
      // Fallback for older Supabase databases whose CHECK constraint is still 1..100:
      // keep seeding working smoothly while the live app still serves DOOMARKO as 101!
      const clampedRows = cardRows.map((r) => ({
        ...r,
        batting: Math.min(100, r.batting),
        bowling: Math.min(100, r.bowling),
        fielding: Math.min(100, r.fielding),
        overall: Math.min(100, r.overall),
      }));
      const retry = await this.supabase.from('player_cards').upsert(clampedRows, { onConflict: 'id' });
      cardErr = retry.error;
      if (!cardErr) {
        console.warn('[DB] Seeded player_cards clamped to 100 (run supabase/schema.sql check upgrade for raw 101 storage).');
      }
    }
    if (cardErr) console.warn('[DB] Supabase player_cards seed error:', cardErr.message);

    const shopRows = SHOP_ITEMS.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      rarity: s.rarity,
      price: s.price,
      description: s.description,
      metadata: s.metadata,
      is_secret_locked: Boolean(s.isSecretLocked),
      active: true,
    }));
    await this.supabase.from('shop_items').upsert(shopRows, { onConflict: 'id' });
  }

  defaultProfile(id, displayName = 'Challenger') {
    return {
      id,
      displayName: sanitizeName(displayName, 'Challenger'),
      chalkCoins: 1200,
      infiniteCoins: false,
      starterLegendClaimed: false,
      godarkoUnlocked: false,
      shreyanUnlocked: false,
      selectedTheme: 'classic_green',
      selectedCosmetic: 'default_bat',
      selectedBatSkin: 'default_bat',
      selectedBallSkin: 'default_ball',
      teamJerseyColor: '#2563eb',
      teamAccentColor: '#fde047',
      equippedBatAbility: null,
      equippedBowlAbility: null,
      cardLevels: {},
      achievements: [],
      tournament: { active: false, round: 1, completedCups: 0, maxOvers: 3 },
      dailyQuests: { date: '', quests: [] },
      loginStreak: { days: 0, lastClaimDate: '' },
      careerStats: {},
      captainId: null,
      matchHistory: [],
      difficultyStats: {},
      chalkDust: 0,
      goldenPackPity: 0,
      powerUpInventory: { ...STARTER_POWER_UP_INVENTORY },
      wins: 0,
      losses: 0,
      ties: 0,
      matchesPlayed: 0,
      totalRuns: 0,
      totalWickets: 0,
      sixesHit: 0,
      highestScore: 0,
      ownedCardIds: [...STARTER_OWNED_CARD_IDS],
      ownedItemIds: ['theme_classic_green'],
      activeTeamIds: [...STARTER_OWNED_CARD_IDS],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  async getOrCreateProfile(profileId, displayName) {
    const safeId = typeof profileId === 'string' && profileId.length >= 6 && profileId.length <= 64
      ? profileId.replace(/[^a-zA-Z0-9_-]/g, '')
      : generateId('plr');

    if (this.mode === 'supabase') {
      const { data, error: selErr } = await this.supabase.from('profiles').select('*').eq('id', safeId).maybeSingle();
      if (selErr) {
        this.lastError = `profiles select: ${selErr.message}`;
        console.warn('[DB] Supabase profile select error:', selErr.message);
      }
      if (data) {
        const { data: owned, error: ownErr } = await this.supabase.from('owned_cards').select('card_id').eq('profile_id', safeId);
        if (ownErr) {
          this.lastError = `owned_cards select: ${ownErr.message}`;
          console.warn('[DB] Supabase owned_cards select error:', ownErr.message);
        }
        return this.mapSupabaseProfile(data, (owned || []).map((o) => o.card_id));
      }
      const created = this.defaultProfile(safeId, displayName);
      const { error: insErr } = await this.supabase.from('profiles').upsert({
        id: created.id,
        display_name: created.displayName,
        chalk_coins: created.chalkCoins,
        godarko_unlocked: false,
        selected_theme: created.selectedTheme,
        selected_cosmetic: created.selectedCosmetic,
        owned_items: created.ownedItemIds,
        active_team_ids: created.activeTeamIds,
      }, { onConflict: 'id' });
      if (insErr) {
        this.lastError = `profiles insert: ${insErr.message}`;
        console.warn('[DB] Supabase profile insert error:', insErr.message);
      }
      const { error: ownInsErr } = await this.supabase.from('owned_cards').upsert(
        STARTER_OWNED_CARD_IDS.map((card_id) => ({ profile_id: safeId, card_id })),
        { onConflict: 'profile_id,card_id' }
      );
      if (ownInsErr) {
        this.lastError = `owned_cards insert: ${ownInsErr.message}`;
        console.warn('[DB] Supabase owned_cards insert error:', ownInsErr.message);
      }
      return created;
    }

    if (!this.state.profiles[safeId]) {
      this.state.profiles[safeId] = this.defaultProfile(safeId, displayName);
      this.saveLocal();
    } else {
      const p = this.state.profiles[safeId];
      // Migrate old roster IDs cleanly to the official 19-player classroom roster
      const validIds = new Set(STARTER_OWNED_CARD_IDS);
      const legendIds = new Set(BASE_PLAYER_CARDS.filter((c) => c.isGodarko || c.isShreyanLegend || c.isStarterLegend || c.isRareVariant).map((c) => c.id));
      const keptLegends = (p.ownedCardIds || []).filter((id) => legendIds.has(id));
      const needsSync =
        (p.ownedCardIds || []).some((id) => !legendIds.has(id) && !validIds.has(id)) ||
        STARTER_OWNED_CARD_IDS.some((id) => !(p.ownedCardIds || []).includes(id));
      if (needsSync) {
        const merged = [...new Set([...STARTER_OWNED_CARD_IDS, ...keptLegends])];
        if (p.godarkoUnlocked && !merged.includes('card_godarko')) merged.push('card_godarko');
        if (p.shreyanUnlocked && !merged.includes('card_shreyan_legend')) merged.push('card_shreyan_legend');
        p.ownedCardIds = merged;
        const keptTeam = (p.activeTeamIds || []).filter((id) => merged.includes(id));
        p.activeTeamIds = keptTeam.length >= 2 ? keptTeam : merged.slice(0, 11);
        this.saveLocal();
      }
      if (p.shreyanUnlocked === undefined) p.shreyanUnlocked = false;
      if (p.infiniteCoins === undefined) p.infiniteCoins = false;
      if (p.starterLegendClaimed === undefined) p.starterLegendClaimed = false;
      if (!p.selectedBatSkin) p.selectedBatSkin = p.selectedCosmetic?.endsWith('_bat') ? p.selectedCosmetic : 'default_bat';
      if (!p.selectedBallSkin) p.selectedBallSkin = p.selectedCosmetic?.endsWith('_ball') ? p.selectedCosmetic : 'default_ball';
      if (!p.teamJerseyColor) p.teamJerseyColor = '#2563eb';
      if (!p.teamAccentColor) p.teamAccentColor = '#fde047';
      if (!p.cardLevels || typeof p.cardLevels !== 'object') p.cardLevels = {};
      if (!Array.isArray(p.achievements)) p.achievements = [];
      if (!p.tournament) p.tournament = { active: false, round: 1, completedCups: 0, maxOvers: 3 };
      if (!p.dailyQuests || !Array.isArray(p.dailyQuests.quests)) p.dailyQuests = { date: '', quests: [] };
      if (!p.loginStreak || typeof p.loginStreak !== 'object') p.loginStreak = { days: 0, lastClaimDate: '' };
      if (!p.careerStats || typeof p.careerStats !== 'object') p.careerStats = {};
      if (!Array.isArray(p.matchHistory)) p.matchHistory = [];
      if (!p.difficultyStats || typeof p.difficultyStats !== 'object') p.difficultyStats = {};
      if (!Number.isFinite(Number(p.chalkDust))) p.chalkDust = 0;
      if (!Number.isFinite(Number(p.goldenPackPity))) p.goldenPackPity = 0;
      if (!p.powerUpInventory || typeof p.powerUpInventory !== 'object') {
        p.powerUpInventory = { ...STARTER_POWER_UP_INVENTORY };
      } else {
        p.powerUpInventory = normalizeInventory(p.powerUpInventory);
      }
      if (p.captainId === undefined) p.captainId = null;
      if (displayName && displayName.trim()) {
        p.displayName = sanitizeName(displayName, p.displayName);
        p.updatedAt = new Date().toISOString();
        this.saveLocal();
      }
    }
    return this.state.profiles[safeId];
  }

  mapSupabaseProfile(row, ownedCardIds) {
    return {
      id: row.id,
      displayName: row.display_name,
      chalkCoins: row.chalk_coins,
      infiniteCoins: Boolean(row.infinite_coins),
      starterLegendClaimed: Boolean(row.starter_legend_claimed),
      godarkoUnlocked: Boolean(row.godarko_unlocked),
      shreyanUnlocked: Boolean(row.shreyan_unlocked),
      selectedTheme: row.selected_theme,
      selectedCosmetic: row.selected_cosmetic,
      selectedBatSkin: row.selected_bat_skin || 'default_bat',
      selectedBallSkin: row.selected_ball_skin || 'default_ball',
      teamJerseyColor: row.team_jersey_color || '#2563eb',
      teamAccentColor: row.team_accent_color || '#fde047',
      equippedBatAbility: row.equipped_bat_ability,
      equippedBowlAbility: row.equipped_bowl_ability,
      cardLevels: row.card_levels || {},
      achievements: Array.isArray(row.achievements) ? row.achievements : [],
      tournament: row.tournament || { active: false, round: 1, completedCups: 0, maxOvers: 3 },
      dailyQuests: row.daily_quests || { date: '', quests: [] },
      loginStreak: row.login_streak || { days: 0, lastClaimDate: '' },
      careerStats: row.career_stats || {},
      captainId: row.captain_id || null,
      matchHistory: Array.isArray(row.match_history) ? row.match_history : [],
      difficultyStats: row.difficulty_stats || {},
      chalkDust: Number(row.chalk_dust || 0),
      goldenPackPity: Number(row.golden_pack_pity || 0),
      powerUpInventory: row.power_up_inventory && Object.keys(row.power_up_inventory).length
        ? normalizeInventory(row.power_up_inventory)
        : { ...STARTER_POWER_UP_INVENTORY },
      wins: row.wins,
      losses: row.losses,
      ties: row.ties,
      matchesPlayed: row.matches_played,
      totalRuns: row.total_runs,
      totalWickets: row.total_wickets,
      sixesHit: row.sixes_hit,
      highestScore: row.highest_score,
      ownedCardIds: ownedCardIds?.length ? ownedCardIds : [...STARTER_OWNED_CARD_IDS],
      ownedItemIds: Array.isArray(row.owned_items) ? row.owned_items : ['theme_classic_green'],
      activeTeamIds: Array.isArray(row.active_team_ids) ? row.active_team_ids : [...STARTER_OWNED_CARD_IDS],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async saveProfile(profile) {
    profile.updatedAt = new Date().toISOString();
    if (this.mode === 'supabase') {
      const payload = {
        id: profile.id,
        display_name: profile.displayName,
        chalk_coins: profile.chalkCoins,
        infinite_coins: Boolean(profile.infiniteCoins),
        starter_legend_claimed: Boolean(profile.starterLegendClaimed),
        godarko_unlocked: Boolean(profile.godarkoUnlocked),
        shreyan_unlocked: Boolean(profile.shreyanUnlocked),
        selected_theme: profile.selectedTheme,
        selected_cosmetic: profile.selectedCosmetic,
        selected_bat_skin: profile.selectedBatSkin || 'default_bat',
        selected_ball_skin: profile.selectedBallSkin || 'default_ball',
        team_jersey_color: profile.teamJerseyColor || '#2563eb',
        team_accent_color: profile.teamAccentColor || '#fde047',
        equipped_bat_ability: profile.equippedBatAbility,
        equipped_bowl_ability: profile.equippedBowlAbility,
        card_levels: profile.cardLevels || {},
        achievements: profile.achievements || [],
        tournament: profile.tournament || { active: false, round: 1, completedCups: 0, maxOvers: 3 },
        daily_quests: profile.dailyQuests || { date: '', quests: [] },
        login_streak: profile.loginStreak || { days: 0, lastClaimDate: '' },
        career_stats: profile.careerStats || {},
        captain_id: profile.captainId || null,
        match_history: Array.isArray(profile.matchHistory) ? profile.matchHistory : [],
        difficulty_stats: profile.difficultyStats || {},
        chalk_dust: Number(profile.chalkDust || 0),
        golden_pack_pity: Number(profile.goldenPackPity || 0),
        power_up_inventory: normalizeInventory(profile.powerUpInventory),
        wins: profile.wins || 0,
        losses: profile.losses || 0,
        ties: profile.ties || 0,
        matches_played: profile.matchesPlayed || 0,
        total_runs: profile.totalRuns || 0,
        total_wickets: profile.totalWickets || 0,
        sixes_hit: profile.sixesHit || 0,
        highest_score: profile.highestScore || 0,
        owned_items: profile.ownedItemIds || ['theme_classic_green'],
        active_team_ids: profile.activeTeamIds || [],
        updated_at: profile.updatedAt,
      };

      // Self-healing upsert: if an older Supabase table is missing a newer column,
      // strip just that unknown column and retry so progress/cards STILL save!
      let lastUpdErr = null;
      for (let attempt = 0; attempt < 16; attempt++) {
        const { error: updErr } = await this.supabase.from('profiles').upsert(payload, { onConflict: 'id' });
        if (!updErr) {
          lastUpdErr = null;
          break;
        }
        lastUpdErr = updErr;
        const msg = updErr.message || '';
        const missingMatch =
          msg.match(/Could not find the '([^']+)' column/i) ||
          msg.match(/column "([^"]+)" of relation "profiles" does not exist/i);
        if (missingMatch && missingMatch[1] && missingMatch[1] in payload) {
          console.warn(`[DB] Missing Supabase column '${missingMatch[1]}' — retrying without it. Run supabase/schema.sql to add it!`);
          this.lastError = `Missing column: ${missingMatch[1]} (run supabase/schema.sql)`;
          delete payload[missingMatch[1]];
          continue;
        }
        break;
      }
      if (lastUpdErr) {
        this.lastError = `profiles upsert: ${lastUpdErr.message}`;
        console.warn('[DB] Supabase profile upsert error:', lastUpdErr.message);
      }

      if (profile.ownedCardIds?.length) {
        let { error: ownedErr } = await this.supabase.from('owned_cards').upsert(
          profile.ownedCardIds.map((card_id) => ({ profile_id: profile.id, card_id })),
          { onConflict: 'profile_id,card_id' }
        );
        if (ownedErr && (ownedErr.code === '23503' || /foreign key/i.test(ownedErr.message || ''))) {
          // Re-seed player_cards in case catalog wasn't fully populated yet, then retry!
          await this.seedSupabaseCatalog();
          const retry = await this.supabase.from('owned_cards').upsert(
            profile.ownedCardIds.map((card_id) => ({ profile_id: profile.id, card_id })),
            { onConflict: 'profile_id,card_id' }
          );
          ownedErr = retry.error;
        }
        if (ownedErr) {
          this.lastError = `owned_cards upsert: ${ownedErr.message}`;
          console.warn('[DB] Supabase owned_cards upsert error:', ownedErr.message);
        }
      }
      return profile;
    }
    this.state.profiles[profile.id] = profile;
    this.saveLocal();
    return profile;
  }

  async getAllCardsForProfile() {
    return [...BASE_PLAYER_CARDS];
  }

  async getCustomCards(profileId) {
    if (this.mode === 'supabase') {
      const { data } = await this.supabase
        .from('player_cards')
        .select('*')
        .eq('owner_profile_id', profileId)
        .eq('is_custom', true);
      return (data || []).map((c) => ({
        id: c.id,
        ownerProfileId: c.owner_profile_id,
        isCustom: true,
        name: c.name,
        nickname: c.nickname,
        role: c.role,
        rarity: c.rarity,
        batting: c.batting,
        bowling: c.bowling,
        fielding: c.fielding,
        overall: c.overall,
        specialAbility: c.special_ability,
        abilityKey: c.ability_key,
        avatarConfig: c.avatar_config,
        isGodarko: false,
        shopPrice: null,
      }));
    }
    return Object.values(this.state.customCards).filter((c) => c.ownerProfileId === profileId);
  }

  async createCustomCard(profileId, card) {
    const cleanCard = { ...card, ownerProfileId: profileId, isCustom: true, isGodarko: false };
    if (this.mode === 'supabase') {
      await this.supabase.from('player_cards').insert({
        id: cleanCard.id,
        owner_profile_id: profileId,
        is_custom: true,
        name: cleanCard.name,
        nickname: cleanCard.nickname,
        role: cleanCard.role,
        rarity: cleanCard.rarity,
        batting: cleanCard.batting,
        bowling: cleanCard.bowling,
        fielding: cleanCard.fielding,
        overall: cleanCard.overall,
        special_ability: cleanCard.specialAbility,
        ability_key: cleanCard.abilityKey,
        avatar_config: cleanCard.avatarConfig,
        is_godarko: false,
        shop_price: null,
      });
      await this.supabase.from('owned_cards').upsert(
        { profile_id: profileId, card_id: cleanCard.id },
        { onConflict: 'profile_id,card_id' }
      );
    } else {
      this.state.customCards[cleanCard.id] = cleanCard;
    }

    const profile = await this.getOrCreateProfile(profileId);
    if (!profile.ownedCardIds.includes(cleanCard.id)) {
      profile.ownedCardIds.push(cleanCard.id);
    }
    await this.saveProfile(profile);
    return cleanCard;
  }

  async recordCodeRedemption(profileId, rewardKey) {
    if (this.mode === 'supabase') {
      await this.supabase.from('code_redemptions').upsert(
        { profile_id: profileId, reward_key: rewardKey },
        { onConflict: 'profile_id,reward_key' }
      );
      return;
    }
    const key = `${profileId}:${rewardKey}`;
    this.state.codeRedemptions[key] = new Date().toISOString();
    this.saveLocal();
  }

  async recordMatchResult(matchState) {
    if (this.mode === 'supabase') {
      await this.supabase.from('matches').upsert({
        id: matchState.matchId,
        room_code: matchState.roomCode || null,
        mode: matchState.mode,
        ai_difficulty: matchState.aiDifficulty || null,
        player1_id: matchState.players[0].profileId || null,
        player1_name: matchState.players[0].name,
        player2_id: matchState.players[1].profileId || null,
        player2_name: matchState.players[1].name,
        toss_winner: matchState.toss?.winnerName || null,
        toss_decision: matchState.toss?.decision || null,
        status: matchState.status,
        winner_name: matchState.result?.winnerName || null,
        result_summary: matchState.result?.summary || null,
        final_state: matchState,
        completed_at: matchState.status === 'completed' ? new Date().toISOString() : null,
      }, { onConflict: 'id' });
      return;
    }
    this.state.matches[matchState.matchId] = {
      matchId: matchState.matchId,
      mode: matchState.mode,
      player1Name: matchState.players[0].name,
      player2Name: matchState.players[1].name,
      winnerName: matchState.result?.winnerName || null,
      summary: matchState.result?.summary || '',
      completedAt: new Date().toISOString(),
    };
    this.saveLocal();
  }

  computeRankEntry(raw) {
  const wins = Number(raw.wins || 0);
  const losses = Number(raw.losses || 0);
  const ties = Number(raw.ties || 0);
  const matchesPlayed = Number(raw.matchesPlayed || raw.matches_played || (wins + losses + ties));
  const totalRuns = Number(raw.totalRuns ?? raw.total_runs ?? 0);
  const totalWickets = Number(raw.totalWickets ?? raw.total_wickets ?? 0);
  const sixesHit = Number(raw.sixesHit ?? raw.sixes_hit ?? 0);
  const highestScore = Number(raw.highestScore ?? raw.highest_score ?? 0);
  const completedCups = Number(raw.tournament?.completedCups || 0);
  const rankPoints = Math.max(0, wins * 120 + totalRuns + totalWickets * 18 + sixesHit * 5 + completedCups * 250 - losses * 20);
  const winRate = matchesPlayed > 0 ? Math.round((wins / matchesPlayed) * 100) : 0;
  const tier =
    rankPoints >= 3500 ? 'Principal Legend'
      : rankPoints >= 2200 ? 'Prefect Master'
        : rankPoints >= 1300 ? 'Monitor Elite'
          : rankPoints >= 700 ? 'Backbench Striker'
            : rankPoints >= 300 ? 'Chalk Rookie'
              : 'Benchwarmer';

  return {
    id: raw.id,
    displayName: raw.displayName || raw.display_name || 'Challenger',
    wins,
    losses,
    ties,
    matchesPlayed,
    winRate,
    totalRuns,
    totalWickets,
    sixesHit,
    highestScore,
    completedCups,
    rankPoints,
    tier,
    godarkoUnlocked: Boolean(raw.godarkoUnlocked ?? raw.godarko_unlocked),
  };
}

  isBanCurrentlyActive(meta) {
    if (!meta?.banned) return false;
    if (!meta.banExpiresAt) return true;
    const expMs = new Date(meta.banExpiresAt).getTime();
    return Number.isFinite(expMs) && expMs > Date.now();
  }

  async getLeaderboard() {
    const SYSTEM_IDS = ['__arko_reviews_store__', '__arko_admin_meta__', '__arko_social_store__', '__arko_auth_store__'];
    const metaMap = await this.readAdminMetaMap();
    const attachMeta = (entry) => {
      const m = metaMap[entry.id];
      const active = this.isBanCurrentlyActive(m);
      return {
        ...entry,
        banned: active,
        banDurationLabel: active ? (m.banDurationLabel || 'PERMANENT') : '',
        banExpiresAt: active ? (m.banExpiresAt || null) : null,
        presence: this.getPresence(entry.id),
      };
    };
    if (this.mode === 'supabase') {
      const { data } = await this.supabase
        .from('profiles')
        .select('id, display_name, wins, losses, ties, matches_played, total_runs, total_wickets, sixes_hit, highest_score, godarko_unlocked, tournament')
        .not('id', 'in', `(${SYSTEM_IDS.join(',')})`)
        .limit(100);
      return (data || [])
        .filter((r) => !SYSTEM_IDS.includes(r.id))
        .map((r) => attachMeta(this.computeRankEntry(r)))
        .sort((a, b) => (b.rankPoints - a.rankPoints) || (b.wins - a.wins) || (b.totalRuns - a.totalRuns))
        .slice(0, 50);
    }
    return Object.values(this.state.profiles)
      .filter((p) => !SYSTEM_IDS.includes(p.id))
      .map((p) => attachMeta(this.computeRankEntry(p)))
      .sort((a, b) => (b.rankPoints - a.rankPoints) || (b.wins - a.wins) || (b.totalRuns - a.totalRuns))
      .slice(0, 50);
  }

  async getActivePlayersForRank() {
    const SYSTEM_IDS = new Set(['__arko_reviews_store__', '__arko_admin_meta__', '__arko_social_store__', '__arko_auth_store__']);
    const activeIds = [];
    for (const id of this.presence.keys()) {
      if (!id || SYSTEM_IDS.has(id)) continue;
      const p = this.getPresence(id);
      if (p.status === 'online' || p.status === 'playing') activeIds.push(id);
    }
    if (activeIds.length === 0) return [];
    const metaMap = await this.readAdminMetaMap();
    const attach = (raw) => {
      const entry = this.computeRankEntry(raw);
      const m = metaMap[entry.id];
      const activeBan = this.isBanCurrentlyActive(m);
      return {
        ...entry,
        banned: activeBan,
        banDurationLabel: activeBan ? (m.banDurationLabel || 'PERMANENT') : '',
        banExpiresAt: activeBan ? (m.banExpiresAt || null) : null,
        presence: this.getPresence(entry.id),
      };
    };
    const sortActive = (a, b) => {
      const w = (x) => (x.presence?.status === 'playing' ? 2 : 1);
      return (w(b) - w(a)) || (b.rankPoints - a.rankPoints);
    };
    if (this.mode === 'supabase' && this.supabase) {
      const { data } = await this.supabase
        .from('profiles')
        .select('id, display_name, wins, losses, ties, matches_played, total_runs, total_wickets, sixes_hit, highest_score, godarko_unlocked, tournament')
        .in('id', activeIds);
      return (data || []).filter((r) => !SYSTEM_IDS.has(r.id)).map(attach).sort(sortActive);
    }
    return activeIds
      .map((id) => this.state.profiles?.[id])
      .filter((p) => p && !SYSTEM_IDS.has(p.id))
      .map(attach)
      .sort(sortActive);
  }

  // ==================== ADMIN META (BAN STATUS + "ADMIN ARKO HAS BLESSED YOU!" GIFTS) ====================
  // Stored persistently inside Supabase public.profiles (__arko_admin_meta__) so zero SQL migration is required!
  async readAdminMetaMap() {
    if (this.mode === 'supabase' && this.supabase) {
      const { data, error } = await this.supabase
        .from('profiles')
        .select('owned_items')
        .eq('id', '__arko_admin_meta__')
        .maybeSingle();
      if (!error) {
        const list = Array.isArray(data?.owned_items) ? data.owned_items : [];
        const map = {};
        for (const item of list) {
          if (item && item.profileId) map[item.profileId] = item;
        }
        return map;
      }
    }
    return this.state.adminMeta && typeof this.state.adminMeta === 'object' ? { ...this.state.adminMeta } : {};
  }

  async writeAdminMetaMap(map) {
    const cleanMap = map && typeof map === 'object' ? map : {};
    if (this.mode === 'supabase' && this.supabase) {
      const arr = Object.entries(cleanMap).map(([profileId, val]) => ({ ...val, profileId }));
      const { error } = await this.supabase.from('profiles').upsert(
        {
          id: '__arko_admin_meta__',
          display_name: '__SYSTEM_ADMIN_META__',
          chalk_coins: 0,
          owned_items: arr,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
      if (!error) return true;
      console.warn('[DB] Supabase admin_meta write fallback:', error.message);
    }
    this.state.adminMeta = cleanMap;
    this.saveLocal();
    return true;
  }

  recordPresence(profileId, { screen = 'home', inMatch = false, matchSummary = '' } = {}) {
    const id = String(profileId || '').trim();
    if (!id || id.startsWith('__arko_')) return;
    const now = Date.now();
    this.presence.set(id, {
      lastSeenMs: now,
      screen: String(screen || 'home').slice(0, 24),
      inMatch: Boolean(inMatch),
      matchSummary: String(matchSummary || '').slice(0, 80),
    });
    // Persist last-online timestamp in DB at most once every 2 minutes so it survives server restarts
    const lastPersist = this._lastPresencePersistMs.get(id) || 0;
    if (now - lastPersist >= 120_000) {
      this._lastPresencePersistMs.set(id, now);
      const iso = new Date(now).toISOString();
      if (this.mode === 'supabase' && this.supabase) {
        Promise.resolve(
          this.supabase.from('profiles').update({ updated_at: iso }).eq('id', id)
        ).catch(() => {});
      } else if (this.state.profiles?.[id]) {
        this.state.profiles[id].updatedAt = iso;
      }
    }
  }

  getPresence(profileId) {
    const raw = this.presence.get(profileId);
    if (!raw) return { status: 'offline', screen: null, inMatch: false, matchSummary: '', lastSeenMs: null };
    const ageMs = Date.now() - raw.lastSeenMs;
    if (ageMs <= 75_000) {
      return {
        status: raw.inMatch ? 'playing' : 'online',
        screen: raw.screen,
        inMatch: raw.inMatch,
        matchSummary: raw.matchSummary,
        lastSeenMs: raw.lastSeenMs,
      };
    }
    return {
      status: 'offline',
      screen: raw.screen,
      inMatch: false,
      matchSummary: '',
      lastSeenMs: raw.lastSeenMs,
    };
  }

  async getPlayerAdminMeta(profileId) {
    const map = await this.readAdminMetaMap();
    const raw = map[profileId] || {};
    let banned = Boolean(raw.banned);
    let banReason = String(raw.banReason || '');
    let bannedAt = raw.bannedAt || null;
    let banExpiresAt = raw.banExpiresAt || null;
    let banDurationLabel = String(raw.banDurationLabel || (banned ? 'PERMANENT' : ''));
    // Automatically lift expired timed bans cleanly!
    if (banned && banExpiresAt && new Date(banExpiresAt).getTime() <= Date.now()) {
      banned = false;
      banReason = '';
      bannedAt = null;
      banExpiresAt = null;
      banDurationLabel = '';
      map[profileId] = { ...raw, profileId, banned: false, banReason: '', bannedAt: null, banExpiresAt: null, banDurationLabel: '' };
      await this.writeAdminMetaMap(map);
    }
    return {
      banned,
      banReason,
      bannedAt,
      banExpiresAt,
      banDurationLabel,
      pendingGifts: Array.isArray(raw.pendingGifts) ? raw.pendingGifts : [],
      pendingMessages: Array.isArray(raw.pendingMessages) ? raw.pendingMessages : [],
    };
  }

  async sendCustomMessageToPlayer(profileId, title = '', message = '', fromLabel = 'ADMIN ARKO', defaultTitle = 'Message from Admin Arko') {
    const id = String(profileId || '').trim();
    const cleanMsg = String(message || '').trim().slice(0, 500);
    if (!id || id.startsWith('__arko_') || !cleanMsg) return null;
    const map = await this.readAdminMetaMap();
    const prev = map[id] || { profileId: id, banned: false, banReason: '', pendingGifts: [], pendingMessages: [], messageHistory: [] };
    const safeTitle = String(title || defaultTitle).trim().slice(0, 80) || defaultTitle;
    const entry = {
      id: generateId('msg'),
      title: safeTitle,
      message: cleanMsg,
      from: String(fromLabel || 'ADMIN ARKO').trim().toUpperCase().slice(0, 32) || 'ADMIN ARKO',
      at: new Date().toISOString(),
      seen: false,
      seenAt: null,
    };
    const nextMsgs = [...(Array.isArray(prev.pendingMessages) ? prev.pendingMessages : []), entry].slice(-12);
    const nextHistory = [entry, ...(Array.isArray(prev.messageHistory) ? prev.messageHistory : [])].slice(0, 15);
    map[id] = { ...prev, profileId: id, pendingMessages: nextMsgs, messageHistory: nextHistory };
    await this.writeAdminMetaMap(map);
    return entry;
  }

  async acknowledgeMessages(profileId, messageIds = null) {
    const id = String(profileId || '').trim();
    if (!id) return [];
    const map = await this.readAdminMetaMap();
    const prev = map[id];
    if (!prev || !Array.isArray(prev.pendingMessages) || prev.pendingMessages.length === 0) return [];
    const idSet = Array.isArray(messageIds) && messageIds.length > 0 ? new Set(messageIds) : null;
    const seenIds = new Set(
      (idSet ? prev.pendingMessages.filter((m) => idSet.has(m.id)) : prev.pendingMessages).map((m) => m.id)
    );
    const nowIso = new Date().toISOString();
    const remaining = idSet ? prev.pendingMessages.filter((m) => !idSet.has(m.id)) : [];
    const updatedHistory = (Array.isArray(prev.messageHistory) ? prev.messageHistory : []).map((h) =>
      seenIds.has(h.id) ? { ...h, seen: true, seenAt: h.seenAt || nowIso } : h
    );
    map[id] = { ...prev, profileId: id, pendingMessages: remaining, messageHistory: updatedHistory };
    await this.writeAdminMetaMap(map);
    return remaining;
  }

  async setPlayerBan(profileId, banned, reason = '', durationHours = null) {
    const id = String(profileId || '').trim();
    if (!id || id.startsWith('__arko_')) return null;
    const map = await this.readAdminMetaMap();
    const prev = map[id] || { profileId: id, pendingGifts: [] };
    const isBan = Boolean(banned);
    const hrs = Number(durationHours);
    let banExpiresAt = null;
    let banDurationLabel = '';
    if (isBan) {
      if (hrs === 1) {
        banExpiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
        banDurationLabel = '1 HR';
      } else if (hrs === 24) {
        banExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        banDurationLabel = '1 DAY';
      } else if (hrs === 168) {
        banExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        banDurationLabel = '7 DAYS';
      } else if (Number.isFinite(hrs) && hrs > 0) {
        const clampedHrs = Math.min(24 * 365, Math.max(0.1, hrs));
        banExpiresAt = new Date(Date.now() + clampedHrs * 60 * 60 * 1000).toISOString();
        banDurationLabel = `${clampedHrs} HR`;
      } else {
        banExpiresAt = null;
        banDurationLabel = 'PERMANENT';
      }
    }
    map[id] = {
      ...prev,
      profileId: id,
      banned: isBan,
      banReason: isBan ? String(reason || 'Suspended by Admin Arko for exploiting bugs.').trim().slice(0, 180) : '',
      bannedAt: isBan ? new Date().toISOString() : null,
      banExpiresAt,
      banDurationLabel,
      pendingGifts: Array.isArray(prev.pendingGifts) ? prev.pendingGifts : [],
    };
    await this.writeAdminMetaMap(map);
    return map[id];
  }

  async grantCoinsWithBlessing(profileId, amount, note = '', fromLabel = 'ADMIN ARKO') {
    const id = String(profileId || '').trim();
    const delta = Math.round(Number(amount) || 0);
    if (!id || id.startsWith('__arko_') || delta <= 0) return null;
    const profile = await this.getOrCreateProfile(id);
    profile.chalkCoins = Math.min(999999999, Math.max(0, Number(profile.chalkCoins || 0) + delta));
    await this.saveProfile(profile);

    const map = await this.readAdminMetaMap();
    const prev = map[id] || { profileId: id, banned: false, banReason: '', pendingGifts: [] };
    const gift = {
      id: generateId('gift'),
      amount: delta,
      note: String(note || '').trim().slice(0, 160),
      from: String(fromLabel || 'ADMIN ARKO').trim().toUpperCase().slice(0, 32) || 'ADMIN ARKO',
      at: new Date().toISOString(),
    };
    const nextGifts = [...(Array.isArray(prev.pendingGifts) ? prev.pendingGifts : []), gift].slice(-12);
    map[id] = { ...prev, profileId: id, pendingGifts: nextGifts };
    await this.writeAdminMetaMap(map);
    return { profile, gift };
  }

  async deductCoinsByAdmin(profileId, amount, note = '', fromLabel = 'ADMIN ARKO') {
    const id = String(profileId || '').trim();
    const requested = Math.round(Number(amount) || 0);
    if (!id || id.startsWith('__arko_') || requested <= 0) return null;
    const profile = await this.getOrCreateProfile(id);
    const before = Math.max(0, Number(profile.chalkCoins || 0));
    const after = Math.max(0, before - requested);
    const deducted = before - after;
    profile.chalkCoins = after;
    await this.saveProfile(profile);

    const safeFrom = String(fromLabel || 'ADMIN ARKO').trim().toUpperCase().slice(0, 32) || 'ADMIN ARKO';
    const prettyFrom = safeFrom.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());
    const cleanNote = String(note || '').trim().slice(0, 160);
    const reasonText = cleanNote ? `\nReason: "${cleanNote}"` : '';
    const map = await this.readAdminMetaMap();
    const prev = map[id] || { profileId: id, banned: false, banReason: '', pendingGifts: [], pendingMessages: [], messageHistory: [] };
    const entry = {
      id: generateId('msg'),
      title: `-${deducted.toLocaleString()} Chalk Coins Deducted`,
      message: `${prettyFrom} took away ${deducted.toLocaleString()} Chalk Coins from your account.${reasonText}\nNew balance: ${after.toLocaleString()} Chalk Coins.`,
      from: safeFrom,
      at: new Date().toISOString(),
      seen: false,
      seenAt: null,
    };
    const nextMsgs = [...(Array.isArray(prev.pendingMessages) ? prev.pendingMessages : []), entry].slice(-12);
    const nextHistory = [entry, ...(Array.isArray(prev.messageHistory) ? prev.messageHistory : [])].slice(0, 15);
    map[id] = { ...prev, profileId: id, pendingMessages: nextMsgs, messageHistory: nextHistory };
    await this.writeAdminMetaMap(map);
    return { profile, deducted, message: entry };
  }

  async acknowledgeBlessings(profileId, giftIds = null) {
    const id = String(profileId || '').trim();
    if (!id) return [];
    const map = await this.readAdminMetaMap();
    const prev = map[id];
    if (!prev || !Array.isArray(prev.pendingGifts) || prev.pendingGifts.length === 0) return [];
    const idSet = Array.isArray(giftIds) && giftIds.length > 0 ? new Set(giftIds) : null;
    const remaining = idSet ? prev.pendingGifts.filter((g) => !idSet.has(g.id)) : [];
    map[id] = { ...prev, profileId: id, pendingGifts: remaining };
    await this.writeAdminMetaMap(map);
    return remaining;
  }

  async getAllProfilesForAdmin() {
    const SYSTEM_IDS = new Set(['__arko_reviews_store__', '__arko_admin_meta__', '__arko_social_store__', '__arko_auth_store__']);
    const [metaMap, authMap] = await Promise.all([this.readAdminMetaMap(), this.readAuthStoreMap()]);
    const authByProfileId = new Map();
    for (const acc of Object.values(authMap || {})) {
      if (acc?.profileId) authByProfileId.set(acc.profileId, acc);
    }
    const cardById = new Map(BASE_PLAYER_CARDS.map((c) => [c.id, c]));

    const buildSummary = (raw, ownedCardIds = []) => {
      const rank = this.computeRankEntry(raw);
      const idSet = new Set(ownedCardIds || []);
      if (rank.godarkoUnlocked) idSet.add('card_godarko');
      if (Boolean(raw.shreyanUnlocked ?? raw.shreyan_unlocked)) idSet.add('card_shreyan_legend');
      const allOwned = [...idSet].map((cid) => cardById.get(cid)).filter(Boolean);
      const unlockedSpecials = allOwned
        .filter((c) => c.isGodarko || c.isShreyanLegend || c.isRishikaLegend || c.isMarvelEdition || c.isNewYearEdition || c.rarity === 'Legendary' || c.isRareVariant)
        .sort((a, b) => (b.overall || 0) - (a.overall || 0))
        .map((c) => ({
          id: c.id,
          name: c.name,
          rarity: c.isMarvelEdition ? 'MARVEL' : c.isNewYearEdition ? "NY '27" : c.rarity,
          overall: c.overall,
          isGodarko: Boolean(c.isGodarko),
        }));
      const meta = metaMap[raw.id] || {};
      const activeBan = this.isBanCurrentlyActive(meta);
      const livePresence = this.getPresence(raw.id);
      const authAcc = authByProfileId.get(raw.id);
      const updatedAtRaw = raw.updatedAt || raw.updated_at || null;
      const updatedAtMs = updatedAtRaw ? Date.parse(updatedAtRaw) : 0;
      const lastLoginMs = authAcc?.lastLoginAt ? Date.parse(authAcc.lastLoginAt) : 0;
      const lastOnlineMs = Math.max(
        livePresence.lastSeenMs || 0,
        Number.isFinite(updatedAtMs) ? updatedAtMs : 0,
        Number.isFinite(lastLoginMs) ? lastLoginMs : 0
      );
      const presence = {
        ...livePresence,
        lastSeenMs: lastOnlineMs > 0 ? lastOnlineMs : null,
      };
      return {
        id: raw.id,
        displayName: raw.displayName || raw.display_name || 'Challenger',
        chalkCoins: Number(raw.chalkCoins ?? raw.chalk_coins ?? 0),
        infiniteCoins: Boolean(raw.infiniteCoins ?? raw.infinite_coins),
        godarkoUnlocked: rank.godarkoUnlocked,
        shreyanUnlocked: Boolean(raw.shreyanUnlocked ?? raw.shreyan_unlocked),
        wins: rank.wins,
        losses: rank.losses,
        matchesPlayed: rank.matchesPlayed,
        totalRuns: rank.totalRuns,
        totalWickets: rank.totalWickets,
        rankPoints: rank.rankPoints,
        tier: rank.tier,
        ownedCount: allOwned.length,
        unlockedSpecials,
        ownedItemCount: Array.isArray(raw.ownedItemIds ?? raw.owned_items) ? (raw.ownedItemIds ?? raw.owned_items).length : 0,
        banned: activeBan,
        banReason: activeBan ? (meta.banReason || '') : '',
        bannedAt: activeBan ? (meta.bannedAt || null) : null,
        banExpiresAt: activeBan ? (meta.banExpiresAt || null) : null,
        banDurationLabel: activeBan ? (meta.banDurationLabel || 'PERMANENT') : '',
        pendingGiftsCount: Array.isArray(meta.pendingGifts) ? meta.pendingGifts.length : 0,
        pendingMessagesCount: Array.isArray(meta.pendingMessages) ? meta.pendingMessages.length : 0,
        messageHistory: Array.isArray(meta.messageHistory) ? meta.messageHistory : [],
        authAccount: (() => {
          if (!authAcc) return null;
          return {
            realName: authAcc.realName || '',
            identifier: authAcc.identifier || '',
            contactType: authAcc.contactType || 'email',
            registeredAt: authAcc.createdAt || null,
            lastLoginAt: authAcc.lastLoginAt || null,
          };
        })(),
        presence,
        lastOnlineAt: lastOnlineMs > 0 ? new Date(lastOnlineMs).toISOString() : null,
        updatedAt: updatedAtRaw,
      };
    };

    const sortByActivity = (a, b) => {
      const rankStatus = (p) => (p.presence?.status === 'playing' ? 2 : p.presence?.status === 'online' ? 1 : 0);
      const diff = rankStatus(b) - rankStatus(a);
      if (diff !== 0) return diff;
      return (b.presence?.lastSeenMs || 0) - (a.presence?.lastSeenMs || 0);
    };

    if (this.mode === 'supabase' && this.supabase) {
      const { data: rows, error } = await this.supabase
        .from('profiles')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(200);
      if (!error && Array.isArray(rows)) {
        const { data: ownedRows } = await this.supabase.from('owned_cards').select('profile_id, card_id').limit(5000);
        const cardsByProfile = new Map();
        for (const r of ownedRows || []) {
          if (!cardsByProfile.has(r.profile_id)) cardsByProfile.set(r.profile_id, []);
          cardsByProfile.get(r.profile_id).push(r.card_id);
        }
        return rows
          .filter((r) => r?.id && !SYSTEM_IDS.has(r.id))
          .map((r) => buildSummary(r, cardsByProfile.get(r.id) || [...STARTER_OWNED_CARD_IDS]))
          .sort(sortByActivity);
      }
    }
    return Object.values(this.state.profiles || {})
      .filter((p) => p?.id && !SYSTEM_IDS.has(p.id))
      .map((p) => buildSummary(p, p.ownedCardIds || []))
      .sort(sortByActivity);
  }

  // ==================== CROSS-DEVICE AUTH ACCOUNTS (Salted scrypt hashes!) ====================
  // Persisted inside Supabase public.profiles (__arko_auth_store__) — zero SQL migration required!
  async readAuthStoreMap() {
    if (this.mode === 'supabase' && this.supabase) {
      const { data, error } = await this.supabase
        .from('profiles')
        .select('owned_items')
        .eq('id', '__arko_auth_store__')
        .maybeSingle();
      if (!error) {
        const list = Array.isArray(data?.owned_items) ? data.owned_items : [];
        const map = {};
        for (const item of list) {
          if (item?.identifier && item?.profileId) {
            const key = item.canonicalKey || normalizeContactIdentifier(item.identifier)?.canonicalKey || item.identifier;
            map[key] = item;
          }
        }
        return map;
      }
    }
    return this.state.authAccounts && typeof this.state.authAccounts === 'object' ? { ...this.state.authAccounts } : {};
  }

  async writeAuthStoreMap(map) {
    const clean = map && typeof map === 'object' ? map : {};
    if (this.mode === 'supabase' && this.supabase) {
      const arr = Object.values(clean);
      const { error } = await this.supabase.from('profiles').upsert(
        {
          id: '__arko_auth_store__',
          display_name: '__SYSTEM_AUTH__',
          chalk_coins: 0,
          owned_items: arr,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
      if (!error) return true;
      console.warn('[DB] Supabase auth_store write fallback:', error.message);
    }
    this.state.authAccounts = clean;
    this.saveLocal();
    return true;
  }

  async getAuthStatusForProfile(profileId) {
    const map = await this.readAuthStoreMap();
    const acc = Object.values(map).find((a) => a.profileId === profileId);
    if (!acc) return null;
    return {
      realName: acc.realName,
      identifier: acc.identifier,
      contactType: acc.contactType,
      registeredAt: acc.createdAt,
      lastLoginAt: acc.lastLoginAt,
    };
  }

  async registerAccount({ profileId, realName, identifier, password }) {
    const cleanName = sanitizeName(realName, '');
    if (!cleanName || cleanName.length < 2) {
      throw new Error('Please enter your real name (at least 2 characters).');
    }
    const parsed = normalizeContactIdentifier(identifier);
    if (!parsed) {
      throw new Error('Enter a valid email address or 10-digit mobile number.');
    }
    const pw = String(password || '');
    if (pw.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const map = await this.readAuthStoreMap();
    const existingEntry = Object.values(map).find((acc) => {
      const p = normalizeContactIdentifier(acc.identifier);
      return acc.canonicalKey === parsed.canonicalKey || p?.canonicalKey === parsed.canonicalKey || acc.identifier === parsed.identifier;
    });
    if (existingEntry) {
      throw new Error(
        `That ${parsed.contactType === 'mobile' ? 'mobile number' : 'email'} is already registered to another player! Each user must use a unique phone number or email. Switch to Login instead.`
      );
    }

    const pid = String(profileId || '').trim() || generateId('plr');
    const alreadySyncedProfile = Object.values(map).find((acc) => acc.profileId === pid);
    if (alreadySyncedProfile) {
      throw new Error(
        `This profile is already registered with ${alreadySyncedProfile.identifier}. Log out first if you want to create a new account.`
      );
    }

    const profile = await this.getOrCreateProfile(pid, cleanName);
    if (!profile.displayName || profile.displayName === 'Challenger') {
      profile.displayName = cleanName;
      await this.saveProfile(profile);
    }

    const nowIso = new Date().toISOString();
    map[parsed.canonicalKey] = {
      profileId: pid,
      realName: cleanName,
      identifier: parsed.identifier,
      canonicalKey: parsed.canonicalKey,
      contactType: parsed.contactType,
      passwordHash: hashPassword(pw),
      createdAt: nowIso,
      lastLoginAt: nowIso,
    };
    await this.writeAuthStoreMap(map);

    return {
      profile,
      account: {
        realName: cleanName,
        identifier: parsed.identifier,
        contactType: parsed.contactType,
        registeredAt: nowIso,
        lastLoginAt: nowIso,
      },
    };
  }

  async loginAccount({ identifier, password }) {
    const parsed = normalizeContactIdentifier(identifier);
    if (!parsed) {
      throw new Error('Enter a valid email address or 10-digit mobile number.');
    }
    const map = await this.readAuthStoreMap();
    const matchEntry = Object.entries(map).find(([, acc]) => {
      const p = normalizeContactIdentifier(acc.identifier);
      return acc.canonicalKey === parsed.canonicalKey || p?.canonicalKey === parsed.canonicalKey || acc.identifier === parsed.identifier;
    });
    const accKey = matchEntry?.[0];
    const acc = matchEntry?.[1];
    if (!acc || !verifyPassword(password, acc.passwordHash)) {
      throw new Error('Invalid email/mobile or password. Forgot it? Ask Admin Arko in the Review section!');
    }
    const nowIso = new Date().toISOString();
    acc.lastLoginAt = nowIso;
    map[accKey] = acc;
    await this.writeAuthStoreMap(map);

    const profile = await this.getOrCreateProfile(acc.profileId, acc.realName);
    return {
      profile,
      account: {
        realName: acc.realName,
        identifier: acc.identifier,
        contactType: acc.contactType,
        registeredAt: acc.createdAt,
        lastLoginAt: nowIso,
      },
    };
  }

  async resetAccountPasswordByAdmin(targetProfileId, newPassword) {
    const pw = String(newPassword || '');
    if (pw.length < 6) throw new Error('Temporary password must be at least 6 characters.');
    const map = await this.readAuthStoreMap();
    const entry = Object.entries(map).find(([, v]) => v.profileId === targetProfileId);
    if (!entry) throw new Error('This player has not registered a cross-device account yet.');
    const [key, acc] = entry;
    map[key] = { ...acc, passwordHash: hashPassword(pw), passwordResetAt: new Date().toISOString() };
    await this.writeAuthStoreMap(map);
    return { identifier: acc.identifier, realName: acc.realName };
  }

  async changeAccountPassword({ profileId, currentPassword, newPassword }) {
    const pw = String(newPassword || '');
    if (pw.length < 6) throw new Error('New password must be at least 6 characters.');
    const map = await this.readAuthStoreMap();
    const entry = Object.entries(map).find(([, v]) => v.profileId === profileId);
    if (!entry) throw new Error('No registered account found for this profile.');
    const [key, acc] = entry;
    if (!verifyPassword(currentPassword, acc.passwordHash)) {
      throw new Error('Current password is incorrect.');
    }
    map[key] = { ...acc, passwordHash: hashPassword(pw), passwordChangedAt: new Date().toISOString() };
    await this.writeAuthStoreMap(map);
    return { ok: true, identifier: acc.identifier, realName: acc.realName };
  }

  // Fallback persistent Supabase storage row inside public.profiles (owned_items JSONB)
  // so reviews survive Render restarts/reloads IMMEDIATELY even before player_reviews table is created!
  async readSupabaseReviewFallback() {
    if (this.mode !== 'supabase' || !this.supabase) return null;
    const { data, error } = await this.supabase
      .from('profiles')
      .select('owned_items')
      .eq('id', '__arko_reviews_store__')
      .maybeSingle();
    if (error) {
      this.lastError = `review_store read: ${error.message}`;
      return null;
    }
    const raw = data?.owned_items;
    return Array.isArray(raw) ? raw.filter((r) => r && typeof r === 'object' && r.id && r.message) : [];
  }

  async writeSupabaseReviewFallback(reviews) {
    if (this.mode !== 'supabase' || !this.supabase) return false;
    const safeList = (reviews || []).slice(0, 500);
    const { error } = await this.supabase.from('profiles').upsert(
      {
        id: '__arko_reviews_store__',
        display_name: '__SYSTEM_REVIEWS__',
        chalk_coins: 0,
        owned_items: safeList,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) {
      this.lastError = `review_store write: ${error.message}`;
      console.warn('[DB] Supabase review_store fallback write failed:', error.message);
      return false;
    }
    this.lastError = null;
    return true;
  }

  async addReview({ profileId = null, originalName, teamName = '', category = 'Feature Request', message }) {
    const entry = {
      id: generateId('rev'),
      profileId: profileId || null,
      originalName: String(originalName || '').trim().slice(0, 60),
      teamName: String(teamName || '').trim().slice(0, 40),
      category: String(category || 'Feature Request').trim().slice(0, 32),
      message: String(message || '').trim().slice(0, 600),
      resolved: false,
      createdAt: new Date().toISOString(),
    };
    if (this.mode === 'supabase' && this.supabase) {
      const { error } = await this.supabase.from('player_reviews').insert({
        id: entry.id,
        profile_id: entry.profileId,
        original_name: entry.originalName,
        team_name: entry.teamName,
        category: entry.category,
        message: entry.message,
        resolved: false,
        created_at: entry.createdAt,
      });
      if (!error) return entry;
      // Table doesn't exist yet -> persist immediately inside Supabase review_store row!
      const existing = await this.readSupabaseReviewFallback();
      if (existing !== null) {
        const merged = [entry, ...existing.filter((r) => r.id !== entry.id)];
        const ok = await this.writeSupabaseReviewFallback(merged);
        if (ok) return entry;
      }
    }
    if (!Array.isArray(this.state.reviews)) this.state.reviews = [];
    this.state.reviews.unshift(entry);
    if (this.state.reviews.length > 500) this.state.reviews = this.state.reviews.slice(0, 500);
    this.saveLocal();
    return entry;
  }

  async getReviews() {
    if (this.mode === 'supabase' && this.supabase) {
      const { data, error } = await this.supabase
        .from('player_reviews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      const fallbackList = await this.readSupabaseReviewFallback();
      if (!error) {
        const primary = (data || []).map((r) => ({
          id: r.id,
          profileId: r.profile_id,
          originalName: r.original_name,
          teamName: r.team_name || '',
          category: r.category || 'Feature Request',
          message: r.message,
          resolved: Boolean(r.resolved),
          createdAt: r.created_at,
        }));
        // Union with any reviews saved earlier in fallback row so nothing is ever lost!
        const seen = new Set(primary.map((r) => r.id));
        const extra = (fallbackList || []).filter((r) => !seen.has(r.id));
        return [...primary, ...extra].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
      if (fallbackList !== null) {
        return [...fallbackList].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    }
    return Array.isArray(this.state.reviews) ? [...this.state.reviews] : [];
  }

  async updateReviewResolved(reviewId, resolved) {
    const id = String(reviewId || '').trim();
    if (!id) return false;
    const flag = Boolean(resolved);
    if (this.mode === 'supabase' && this.supabase) {
      const { error } = await this.supabase.from('player_reviews').update({ resolved: flag }).eq('id', id);
      if (!error) return true;
      const existing = await this.readSupabaseReviewFallback();
      if (existing !== null) {
        const next = existing.map((r) => (r.id === id ? { ...r, resolved: flag } : r));
        return await this.writeSupabaseReviewFallback(next);
      }
    }
    const found = (this.state.reviews || []).find((r) => r.id === id);
    if (found) {
      found.resolved = flag;
      this.saveLocal();
      return true;
    }
    return false;
  }

  async deleteReview(reviewId) {
    const id = String(reviewId || '').trim();
    if (!id) return false;
    if (this.mode === 'supabase' && this.supabase) {
      const { error } = await this.supabase.from('player_reviews').delete().eq('id', id);
      const existing = await this.readSupabaseReviewFallback();
      if (existing !== null && existing.some((r) => r.id === id)) {
        await this.writeSupabaseReviewFallback(existing.filter((r) => r.id !== id));
      }
      if (!error || existing !== null) return true;
    }
    if (Array.isArray(this.state.reviews)) {
      const before = this.state.reviews.length;
      this.state.reviews = this.state.reviews.filter((r) => r.id !== id);
      if (this.state.reviews.length !== before) {
        this.saveLocal();
        return true;
      }
    }
    return false;
  }

  // ==================== FRIENDS, MATCH INVITES & FRIEND TOURNAMENTS ====================
  // Stored persistently inside Supabase public.profiles (__arko_social_store__) — zero SQL migration required!
  async readSocialState() {
    if (this.mode === 'supabase' && this.supabase) {
      const { data, error } = await this.supabase
        .from('profiles')
        .select('owned_items')
        .eq('id', '__arko_social_store__')
        .maybeSingle();
      if (!error) {
        const list = Array.isArray(data?.owned_items) ? data.owned_items : [];
        const byKey = new Map(list.filter((x) => x && x.key).map((x) => [x.key, x.data]));
        return {
          friendships: byKey.get('friendships') && typeof byKey.get('friendships') === 'object' ? byKey.get('friendships') : {},
          tournaments: Array.isArray(byKey.get('tournaments')) ? byKey.get('tournaments') : [],
          invites: Array.isArray(byKey.get('invites')) ? byKey.get('invites') : [],
          notices: Array.isArray(byKey.get('notices')) ? byKey.get('notices') : [],
        };
      }
    }
    const s = this.state.social || {};
    return {
      friendships: s.friendships && typeof s.friendships === 'object' ? { ...s.friendships } : {},
      tournaments: Array.isArray(s.tournaments) ? [...s.tournaments] : [],
      invites: Array.isArray(s.invites) ? [...s.invites] : [],
      notices: Array.isArray(s.notices) ? [...s.notices] : [],
    };
  }

  async writeSocialState(social) {
    const cutoff = Date.now() - 10 * 60 * 1000;
    const rawNotices = Array.isArray(social?.notices) ? social.notices : [];
    const clean = {
      friendships: social?.friendships && typeof social.friendships === 'object' ? social.friendships : {},
      tournaments: Array.isArray(social?.tournaments) ? social.tournaments.slice(0, 60) : [],
      invites: Array.isArray(social?.invites) ? social.invites.slice(0, 120) : [],
      notices: rawNotices.filter((n) => n && (!n.at || Date.parse(n.at) >= cutoff)).slice(0, 40),
    };
    if (this.mode === 'supabase' && this.supabase) {
      const payload = [
        { key: 'friendships', data: clean.friendships },
        { key: 'tournaments', data: clean.tournaments },
        { key: 'invites', data: clean.invites },
        { key: 'notices', data: clean.notices },
      ];
      const { error } = await this.supabase.from('profiles').upsert(
        {
          id: '__arko_social_store__',
          display_name: '__SYSTEM_SOCIAL__',
          chalk_coins: 0,
          owned_items: payload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
      if (!error) return true;
      console.warn('[DB] Supabase social_store write fallback:', error.message);
    }
    this.state.social = clean;
    this.saveLocal();
    return true;
  }

  async listAllRealProfilesLight() {
    const SYSTEM_IDS = new Set(['__arko_reviews_store__', '__arko_admin_meta__', '__arko_social_store__']);
    if (this.mode === 'supabase' && this.supabase) {
      const { data, error } = await this.supabase
        .from('profiles')
        .select('id, display_name, wins, losses, ties, matches_played, total_runs, total_wickets, sixes_hit, highest_score, godarko_unlocked, tournament')
        .limit(300);
      if (!error && Array.isArray(data)) {
        return data.filter((r) => r?.id && !SYSTEM_IDS.has(r.id)).map((r) => this.computeRankEntry(r));
      }
    }
    return Object.values(this.state.profiles || {})
      .filter((p) => p?.id && !SYSTEM_IDS.has(p.id))
      .map((p) => this.computeRankEntry(p));
  }

  async getFriendsOverview(profileId) {
    const myId = String(profileId || '').trim();
    const myFriendCode = deriveFriendCode(myId);
    const [social, allProfiles] = await Promise.all([
      this.readSocialState(),
      this.listAllRealProfilesLight(),
    ]);
    const byId = new Map(allProfiles.map((p) => [p.id, p]));
    const friendIds = Array.isArray(social.friendships[myId]) ? social.friendships[myId] : [];
    const friendSet = new Set(friendIds);

    const friends = friendIds
      .map((fid) => {
        const p = byId.get(fid);
        if (!p) return null;
        return {
          ...p,
          friendCode: deriveFriendCode(fid),
          presence: this.getPresence(fid),
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        const score = (x) => (x.presence?.status === 'playing' ? 2 : x.presence?.status === 'online' ? 1 : 0);
        return score(b) - score(a) || b.rankPoints - a.rankPoints;
      });

    // Only keep recent invites (< 2 hours old)
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    const invites = (social.invites || [])
      .filter((inv) => inv.toProfileId === myId && new Date(inv.at).getTime() >= cutoff)
      .map((inv) => ({
        ...inv,
        fromName: byId.get(inv.fromProfileId)?.displayName || inv.fromName || 'Friend',
        fromPresence: this.getPresence(inv.fromProfileId),
      }))
      .slice(0, 15);
    const sentInvites = (social.invites || [])
      .filter((inv) => inv.fromProfileId === myId && new Date(inv.at).getTime() >= cutoff)
      .map((inv) => ({
        ...inv,
        toName: byId.get(inv.toProfileId)?.displayName || 'Friend',
        toPresence: this.getPresence(inv.toProfileId),
      }))
      .slice(0, 15);

    // Show tournaments user hosts, joined, OR open tournaments hosted by a friend!
    const tournaments = (social.tournaments || [])
      .filter((t) => {
        if (t.hostProfileId === myId) return true;
        if ((t.participants || []).some((pt) => pt.profileId === myId)) return true;
        if (t.status === 'open' && friendSet.has(t.hostProfileId)) return true;
        return false;
      })
      .map((t) => ({
        ...t,
        participants: (t.participants || []).map((pt) => ({
          ...pt,
          displayName: byId.get(pt.profileId)?.displayName || pt.displayName || 'Player',
          presence: this.getPresence(pt.profileId),
        })),
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20);

    // Drain any queued declined/cancelled match request notices for this player (mobile reconnect-safe!)
    const allNotices = Array.isArray(social.notices) ? social.notices : [];
    const notices = allNotices.filter((n) => n && n.toProfileId === myId);
    if (notices.length > 0) {
      social.notices = allNotices.filter((n) => n && n.toProfileId !== myId);
      await this.writeSocialState(social);
    }

    return { myFriendCode, friends, invites, sentInvites, tournaments, notices };
  }

  async queueSocialNotice({ toProfileId, byName, roomCode = '', role = 'receiver', message }) {
    const targetId = String(toProfileId || '').trim();
    if (!targetId || !message) return null;
    const social = await this.readSocialState();
    const notice = {
      id: generateId('ntc'),
      toProfileId: targetId,
      byName: String(byName || 'Friend').slice(0, 40),
      roomCode: String(roomCode || '').trim().toUpperCase(),
      role,
      message: String(message).slice(0, 180),
      at: new Date().toISOString(),
    };
    social.notices = [notice, ...(Array.isArray(social.notices) ? social.notices : [])].slice(0, 40);
    await this.writeSocialState(social);
    return notice;
  }

  async dismissInvitesByRoomCode(roomCode, actorProfileId = null) {
    const code = String(roomCode || '').trim().toUpperCase();
    if (!code) return [];
    const social = await this.readSocialState();
    const removed = (social.invites || []).filter(
      (inv) => inv.roomCode === code && (!actorProfileId || inv.fromProfileId === actorProfileId)
    );
    if (removed.length === 0) return [];
    social.invites = (social.invites || []).filter((inv) => !removed.includes(inv));
    await this.writeSocialState(social);
    return removed;
  }

  async addFriendByCode(profileId, rawCode) {
    const myId = String(profileId || '').trim();
    const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) {
      throw new Error('Friend code must be exactly 6 characters.');
    }
    if (deriveFriendCode(myId) === code) {
      throw new Error('You cannot add your own Friend Code!');
    }
    const [social, allProfiles] = await Promise.all([
      this.readSocialState(),
      this.listAllRealProfilesLight(),
    ]);
    const target = allProfiles.find((p) => deriveFriendCode(p.id) === code);
    if (!target) {
      throw new Error('No player found with that 6-character Friend Code. Ask them to open the game once first!');
    }
    const myList = new Set(Array.isArray(social.friendships[myId]) ? social.friendships[myId] : []);
    const theirList = new Set(Array.isArray(social.friendships[target.id]) ? social.friendships[target.id] : []);
    if (myList.has(target.id)) {
      throw new Error(`${target.displayName} is already in your Friends list!`);
    }
    myList.add(target.id);
    theirList.add(myId);
    social.friendships[myId] = [...myList];
    social.friendships[target.id] = [...theirList];
    await this.writeSocialState(social);
    return target;
  }

  async removeFriend(profileId, friendId) {
    const myId = String(profileId || '').trim();
    const fid = String(friendId || '').trim();
    const social = await this.readSocialState();
    social.friendships[myId] = (social.friendships[myId] || []).filter((x) => x !== fid);
    social.friendships[fid] = (social.friendships[fid] || []).filter((x) => x !== myId);
    await this.writeSocialState(social);
    return true;
  }

  async createMatchInvite({ fromProfileId, toProfileId, roomCode, maxOvers = 3, tournamentName = '' }) {
    const social = await this.readSocialState();
    const fromProf = await this.getOrCreateProfile(fromProfileId);
    const invite = {
      id: generateId('inv'),
      fromProfileId,
      fromName: fromProf.displayName || 'Friend',
      toProfileId,
      roomCode: String(roomCode || '').trim().toUpperCase(),
      maxOvers: clamp(Math.round(Number(maxOvers) || 3), 1, 20),
      tournamentName: String(tournamentName || '').slice(0, 40),
      at: new Date().toISOString(),
    };
    social.invites = [invite, ...(social.invites || []).filter((x) => !(x.fromProfileId === fromProfileId && x.toProfileId === toProfileId))].slice(0, 100);
    await this.writeSocialState(social);
    return invite;
  }

  async dismissMatchInvite(profileId, inviteId) {
    const social = await this.readSocialState();
    const target = (social.invites || []).find(
      (inv) => inv.id === inviteId && (inv.toProfileId === profileId || inv.fromProfileId === profileId)
    ) || null;
    social.invites = (social.invites || []).filter(
      (inv) => !(inv.id === inviteId && (inv.toProfileId === profileId || inv.fromProfileId === profileId))
    );
    await this.writeSocialState(social);
    return target;
  }

  async createFriendTournament({ hostProfileId, name, maxPlayers = 4, maxOvers = 3 }) {
    const host = await this.getOrCreateProfile(hostProfileId);
    const social = await this.readSocialState();
    const existingCodes = new Set((social.tournaments || []).map((t) => t.code));
    const code = generateRoomCode(existingCodes);
    const cleanSize = Number(maxPlayers) >= 8 ? 8 : 4;
    const cleanOvers = clamp(Math.round(Number(maxOvers) || 3), 1, 20);
    const tournament = {
      id: generateId('cup'),
      code,
      name: sanitizeName(name, `${host.displayName}'s Cup`),
      hostProfileId: host.id,
      hostName: host.displayName || 'Host',
      maxPlayers: cleanSize,
      maxOvers: cleanOvers,
      status: 'open', // open | active | completed
      participants: [{ profileId: host.id, displayName: host.displayName || 'Host', friendCode: deriveFriendCode(host.id) }],
      rounds: [], // [ [ { id, round, p1, p2, winnerId, roomCode } ], ... ]
      championId: null,
      championName: null,
      createdAt: new Date().toISOString(),
    };
    social.tournaments = [tournament, ...(social.tournaments || [])].slice(0, 50);
    await this.writeSocialState(social);
    return tournament;
  }

  async joinFriendTournament(profileId, rawCode) {
    const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const prof = await this.getOrCreateProfile(profileId);
    const social = await this.readSocialState();
    const t = (social.tournaments || []).find((x) => x.code === code);
    if (!t) throw new Error('No tournament found with that 6-character code.');
    if (t.status !== 'open') throw new Error('This tournament has already started or finished.');
    if (t.participants.some((pt) => pt.profileId === prof.id)) {
      throw new Error('You already joined this tournament!');
    }
    if (t.participants.length >= t.maxPlayers) {
      throw new Error('This tournament is already full!');
    }
    t.participants.push({ profileId: prof.id, displayName: prof.displayName || 'Player', friendCode: deriveFriendCode(prof.id) });
    await this.writeSocialState(social);
    return t;
  }

  async startFriendTournament(hostProfileId, tournamentId) {
    const social = await this.readSocialState();
    const t = (social.tournaments || []).find((x) => x.id === tournamentId);
    if (!t) throw new Error('Tournament not found.');
    if (t.hostProfileId !== hostProfileId) throw new Error('Only the host can start this tournament.');
    if (t.status !== 'open') throw new Error('Tournament already started.');
    if (t.participants.length < 2) throw new Error('Need at least 2 players to start the bracket!');

    // Shuffle players & build Round 1 knockout bracket (handle odd count with clean BYE!)
    const shuffled = [...t.participants].sort(() => Math.random() - 0.5);
    const round1 = [];
    for (let i = 0; i < shuffled.length; i += 2) {
      const p1 = shuffled[i];
      const p2 = shuffled[i + 1] || null;
      round1.push({
        id: generateId('tm'),
        round: 1,
        p1,
        p2,
        winnerId: p2 ? null : p1.profileId,
        roomCode: null,
      });
    }
    t.rounds = [round1];
    t.status = 'active';

    // If Round 1 only had 1 match (2 players) wait for play; otherwise if all matches have winners auto-advance
    this._advanceTournamentIfReady(t);
    await this.writeSocialState(social);
    return t;
  }

  _advanceTournamentIfReady(t) {
    let guard = 0;
    while (t.status === 'active' && guard++ < 5) {
      const curRound = t.rounds[t.rounds.length - 1];
      if (!curRound || curRound.length === 0) break;
      if (curRound.some((m) => !m.winnerId)) break;
      const winners = curRound.map((m) => (m.winnerId === m.p1?.profileId ? m.p1 : m.p2)).filter(Boolean);
      if (winners.length === 1) {
        t.status = 'completed';
        t.championId = winners[0].profileId;
        t.championName = winners[0].displayName;
        break;
      }
      const nextRound = [];
      const rNum = t.rounds.length + 1;
      for (let i = 0; i < winners.length; i += 2) {
        const p1 = winners[i];
        const p2 = winners[i + 1] || null;
        nextRound.push({
          id: generateId('tm'),
          round: rNum,
          p1,
          p2,
          winnerId: p2 ? null : p1.profileId,
          roomCode: null,
        });
      }
      t.rounds.push(nextRound);
    }
  }

  async linkTournamentMatchRoom(tournamentId, matchId, roomCode) {
    const social = await this.readSocialState();
    const t = (social.tournaments || []).find((x) => x.id === tournamentId);
    if (!t) throw new Error('Tournament not found.');
    for (const r of t.rounds || []) {
      const m = r.find((x) => x.id === matchId);
      if (m) {
        m.roomCode = String(roomCode || '').trim().toUpperCase();
        await this.writeSocialState(social);
        return t;
      }
    }
    throw new Error('Match not found in bracket.');
  }

  async recordTournamentMatchWinner(actorProfileId, tournamentId, matchId, winnerProfileId) {
    const social = await this.readSocialState();
    const t = (social.tournaments || []).find((x) => x.id === tournamentId);
    if (!t) throw new Error('Tournament not found.');
    if (t.status !== 'active') throw new Error('Tournament is not active.');
    for (const r of t.rounds || []) {
      const m = r.find((x) => x.id === matchId);
      if (!m) continue;
      const isParticipant = m.p1?.profileId === actorProfileId || m.p2?.profileId === actorProfileId;
      if (t.hostProfileId !== actorProfileId && !isParticipant) {
        throw new Error('Only the host or match players can report the winner.');
      }
      if (winnerProfileId !== m.p1?.profileId && winnerProfileId !== m.p2?.profileId) {
        throw new Error('Invalid winner selected.');
      }
      m.winnerId = winnerProfileId;
      this._advanceTournamentIfReady(t);
      await this.writeSocialState(social);
      return t;
    }
    throw new Error('Bracket match not found.');
  }

  getShopCatalog() {
    // Public catalog strictly omits any secret code data
    return SHOP_ITEMS.map((item) => ({ ...item }));
  }

  getDbMode() {
    return this.mode;
  }

  getLastError() {
    return this.lastError;
  }
}

export const db = new DataStore();
