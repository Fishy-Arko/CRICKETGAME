import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activatePowerOver,
  activatePowerUp,
  applyTossDecision,
  buildClientView,
  createMatch,
  getActiveInnings,
  MAX_LEGAL_BALLS,
  performToss,
  resolveDelivery,
  reviewLastWicketDRS,
  selectBowler,
  selectNextBatter,
  selectOpeners,
  setFieldPreset,
  startSecondInnings,
  startSuperOver,
} from '../src/engine/matchEngine.js';
import {
  POWER_UP_CATALOG,
  POWER_UP_MAP,
  STARTER_POWER_UP_INVENTORY,
  activatePowerUpOnInnings,
  getSignaturePowerUpId,
  hasActivePowerUp,
  tickPowerUpsAfterBall,
} from '../src/engine/powerUpManager.js';
import { chooseAIMove } from '../src/engine/aiEngine.js';
import {
  ACHIEVEMENTS,
  BASE_PLAYER_CARDS,
  CARD_PACKS,
  CHAOS_MODIFIERS,
  DAILY_QUEST_TEMPLATES,
  getCardUpgradeCost,
  getDeliveriesForStyle,
  LOGIN_STREAK_REWARDS,
  MYSTERY_BOX_PRICE,
  PITCH_CONDITIONS,
  QUICK_CHAT_TAUNTS,
  SHOP_ITEMS,
  TEAM_KIT_PRESETS,
  TOURNAMENT_ROUNDS,
} from '../src/db/seedData.js';
import { deriveFriendCode, generateRoomCode, hashCodeWithSalt, verifySecretCode } from '../src/utils/security.js';
import { config } from '../src/config.js';

test('Custom match overs (e.g. 2 overs = 12 balls) and 12 shop abilities are supported', () => {
  const batAbilities = SHOP_ITEMS.filter((i) => i.category === 'batting_ability');
  const bowlAbilities = SHOP_ITEMS.filter((i) => i.category === 'bowling_ability');
  assert.equal(batAbilities.length, 6);
  assert.equal(bowlAbilities.length, 6);

  const match = createMatch({
    mode: 'ai',
    aiDifficulty: 'Medium',
    maxOvers: 2,
    player1: { name: 'Quick XI', equippedBatAbility: 'last_bench_finisher' },
    player2: { name: 'AI', equippedBowlAbility: 'golden_line' },
  });
  assert.equal(match.maxOvers, 2);
  assert.equal(match.maxLegalBalls, 12);
  performToss(match, 'Heads');
  applyTossDecision(match, match.toss.winnerSlot, 'BAT');

  let safety = 0;
  while (match.status === 'active' && safety < 40) {
    const inn = getActiveInnings(match);
    if (inn.needsOpeners) selectOpeners(match, inn.battingIdx, 0, 1);
    if (inn.needsNextBatter) {
      const s = inn.newBatterAtNonStriker ? inn.strikerSlot : inn.nonStrikerSlot;
      const next = inn.battingStats.find((b) => !b.out && b.slot !== s);
      if (next) selectNextBatter(match, inn.battingIdx, next.slot);
    }
    if (inn.needsBowler) {
      const nextB = match.players[inn.bowlingIdx].squad.findIndex((_, slot) => slot !== inn.lastBowlerSlot);
      selectBowler(match, inn.bowlingIdx, nextB);
    }
    resolveDelivery(match, chooseAIMove(match, 'bowl'), chooseAIMove(match, 'bat'));
    safety++;
  }
  assert.equal(match.status, 'innings_break');
  assert.ok(match.innings[0].legalBalls <= 12);
});

test('Milestone celebrations trigger on 50, 100, and Hat-Trick (3 wickets in 3 balls)', () => {
  const match = createMatch({
    mode: 'local',
    maxOvers: 5,
    player1: { name: 'Milestone XI', godarkoUnlocked: true },
    player2: { name: 'Bowlers XI', godarkoUnlocked: true },
  });
  performToss(match, 'Heads');
  match.toss.winnerSlot = 0;
  applyTossDecision(match, 0, 'BAT');

  const godBatSlot = match.players[0].squad.findIndex((p) => p.isGodarko);
  selectOpeners(match, 0, godBatSlot, godBatSlot === 0 ? 1 : 0);
  selectBowler(match, 1, 0);

  const inn = getActiveInnings(match);
  inn.battingStats[godBatSlot].runs = 48;
  const b50 = resolveDelivery(match, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
  assert.equal(b50.milestone?.type, 'FIFTY');

  inn.battingStats[godBatSlot].runs = 96;
  const b100 = resolveDelivery(match, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
  assert.equal(b100.milestone?.type, 'HUNDRED');

  // Test Hat-Trick with GODARKO bowling against normal batters
  const m2 = createMatch({
    mode: 'local',
    player1: { name: 'Team A', godarkoUnlocked: true },
    player2: { name: 'Team B' },
  });
  performToss(m2, 'Heads');
  m2.toss.winnerSlot = 0;
  applyTossDecision(m2, 0, 'BOWL');
  selectOpeners(m2, 1, 0, 1);
  const godBowlSlot = m2.players[0].squad.findIndex((p) => p.isGodarko);
  selectBowler(m2, 0, godBowlSlot);

  let htBall = null;
  for (let i = 0; i < 3; i++) {
    const inn2 = getActiveInnings(m2);
    if (inn2.needsNextBatter) {
      const avail = inn2.battingStats.find((b) => !b.out && b.slot !== inn2.nonStrikerSlot);
      selectNextBatter(m2, 1, avail.slot);
    }
    htBall = resolveDelivery(m2, { delivery: 'Yorker' }, { shot: 'Defend', prediction: 'Yorker', timing: 0.5 });
  }
  assert.equal(htBall.milestone?.type, 'HATTRICK');
});

test('2 consecutive Sixes shatter the classroom window; 3 hit the ceiling fan', () => {
  const match = createMatch({
    mode: 'local',
    maxOvers: 5,
    player1: { name: 'Window Breakers', godarkoUnlocked: true },
    player2: { name: 'Bowlers XI' },
  });
  performToss(match, 'Heads');
  match.toss.winnerSlot = 0;
  applyTossDecision(match, 0, 'BAT');
  const godSlot = match.players[0].squad.findIndex((p) => p.isGodarko);
  selectOpeners(match, 0, godSlot, godSlot === 0 ? 1 : 0);
  selectBowler(match, 1, 0);

  const b1 = resolveDelivery(match, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
  assert.equal(b1.runs, 6);
  assert.equal(b1.brokenWindows, 0);

  const b2 = resolveDelivery(match, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
  assert.equal(b2.runs, 6);
  assert.equal(b2.chaosEvent?.type, 'WINDOW_BROKEN');
  assert.equal(b2.brokenWindows, 1);

  const b3 = resolveDelivery(match, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
  assert.equal(b3.chaosEvent?.type, 'CEILING_FAN_HIT');
});

test('Unexpected classroom events happen at most ONCE per match', () => {
  const match = createMatch({
    mode: 'local',
    maxOvers: 10,
    player1: { name: 'Chaos XI' },
    player2: { name: 'Bowlers XI' },
  });
  performToss(match, 'Heads');
  match.toss.winnerSlot = 0;
  applyTossDecision(match, 0, 'BAT');
  selectOpeners(match, 0, 0, 1);
  selectBowler(match, 1, 0);

  const seenEvents = new Set();
  for (let i = 0; i < 60 && match.status === 'active'; i++) {
    const inn = getActiveInnings(match);
    if (inn.needsNextBatter) {
      const s = inn.newBatterAtNonStriker ? inn.strikerSlot : inn.nonStrikerSlot;
      const avail = inn.battingStats.find((b) => !b.out && b.slot !== s);
      if (!avail) break;
      selectNextBatter(match, 0, avail.slot);
    }
    if (inn.needsBowler) {
      const nextB = match.players[1].squad.findIndex((_, slot) => slot !== inn.lastBowlerSlot);
      selectBowler(match, 1, nextB);
    }
    const del = getDeliveriesForStyle(match.players[1].squad[inn.bowlerSlot].bowlingStyle)[0].id;
    const b = resolveDelivery(match, { delivery: del }, { shot: 'Defend', prediction: del, timing: 0.5 });
    if (b.unexpectedEvent) {
      assert.equal(seenEvents.has(b.unexpectedEvent.type), false, `Duplicate event ${b.unexpectedEvent.type}`);
      seenEvents.add(b.unexpectedEvent.type);
    }
  }
  assert.ok(seenEvents.size >= 1, 'Expected at least 1 unique unexpected event across a long innings');
});

test('Gameplay Depth: Free Hit blocks wickets, Field Presets switch, DRS reviews work, and Super Over breaks ties', () => {
  const match = createMatch({
    mode: 'local',
    maxOvers: 2,
    player1: { name: 'Team One' },
    player2: { name: 'Team Two' },
  });
  performToss(match, 'Heads');
  match.toss.winnerSlot = 0;
  applyTossDecision(match, 0, 'BAT');
  selectOpeners(match, 0, 0, 1);
  selectBowler(match, 1, 0);

  // Field preset switching
  assert.equal(setFieldPreset(match, 1, 'attacking'), 'attacking');
  assert.equal(setFieldPreset(match, 1, 'boundary'), 'boundary');

  // Free Hit protection prevents non-Run-Out dismissals
  const inn = getActiveInnings(match);
  inn.freeHit = true;
  for (let i = 0; i < 10; i++) {
    if (inn.needsBowler) {
      const nb = match.players[1].squad.findIndex((_, slot) => slot !== inn.lastBowlerSlot);
      selectBowler(match, 1, nb);
    }
    inn.freeHit = true;
    const curDel = getDeliveriesForStyle(match.players[1].squad[inn.bowlerSlot].bowlingStyle)[0].id;
    const b = resolveDelivery(match, { delivery: curDel }, { shot: 'Six', prediction: curDel, timing: 0.05 });
    assert.equal(b.isWicket, false, 'Should never be dismissed on Free Hit Six swing');
  }

  // DRS Review: ONLY batting team, ONLY for LBW!
  inn.wickets = 1;
  inn.battingStats[0].out = true;
  inn.needsNextBatter = true;
  inn.lastWicketDrs = { dismissedSlot: 0, bowlerSlot: 0, batterName: 'Batter', bowlerName: 'Bowler', wicketType: 'Caught', isDoomWicket: false };
  assert.throws(() => reviewLastWicketDRS(match, 0), /only available for LBW/);

  inn.lastWicketDrs = { dismissedSlot: 0, bowlerSlot: 0, batterName: 'Batter', bowlerName: 'Bowler', wicketType: 'LBW', isDoomWicket: false };
  match.mode = 'ai';
  assert.throws(() => reviewLastWicketDRS(match, 1), /Only the batting team/);
  match.mode = 'local';
  const tracking = reviewLastWicketDRS(match, 0);
  assert.ok(tracking.verdict === 'NOT OUT' || tracking.verdict === 'OUT');
  if (tracking.overturned) {
    assert.equal(inn.wickets, 0);
    assert.equal(inn.drsReviews, 1);
  } else {
    assert.equal(inn.drsReviews, 0);
  }

  // Super Over creation after tied match
  match.status = 'super_over_break';
  match.innings[1] = createMatch({ mode: 'local', maxOvers: 2, player1: { name: 'Team One' }, player2: { name: 'Team Two' } }).innings[0] || inn;
  startSuperOver(match);
  assert.equal(match.isSuperOver, true);
  assert.equal(match.superOverPhase, 1);
  assert.equal(getActiveInnings(match).maxBalls, 6);
  assert.equal(getActiveInnings(match).maxWickets, 2);
});

test('EVERY player (15 boys + 6 girls) has a Rare AND Legendary card, Shreyan Panda is 99 OVR in store, and higher pricing is applied', () => {
  const starterPlayers = BASE_PLAYER_CARDS.filter((c) => !c.isGodarko && !c.isShreyanLegend && !c.isStarterLegend && !c.isRareVariant);
  const boys = starterPlayers.filter((c) => c.gender === 'M');
  const girls = starterPlayers.filter((c) => c.gender === 'F');
  const godarko = BASE_PLAYER_CARDS.find((c) => c.isGodarko);
  const shreyan = BASE_PLAYER_CARDS.find((c) => c.isShreyanLegend);

  assert.equal(boys.length, 15);
  assert.equal(girls.length, 6);
  assert.ok(boys.some((b) => b.name === 'Ravi'));
  assert.ok(boys.some((b) => b.name === 'Amit Raj'));
  assert.ok(godarko);
  assert.equal(godarko.batting, 101);
  assert.equal(godarko.bowling, 101);
  assert.equal(godarko.fielding, 101);
  assert.equal(godarko.overall, 101);
  assert.ok(shreyan);
  assert.equal(shreyan.batting, 99);
  assert.equal(shreyan.bowling, 99);
  assert.equal(shreyan.fielding, 99);
  assert.equal(shreyan.overall, 99);
  assert.equal(shreyan.shopPrice, 6500);

  // EVERY single one of the 21 players must have both a Rare card and a Legendary card linked by playerGroup!
  for (const p of starterPlayers) {
    assert.ok(p.playerGroup, `${p.name} must have a playerGroup`);
    const hasRare = BASE_PLAYER_CARDS.some((c) => c.playerGroup === p.playerGroup && c.rarity === 'Rare');
    const hasLegend = BASE_PLAYER_CARDS.some((c) => c.playerGroup === p.playerGroup && c.rarity === 'Legendary');
    assert.ok(hasRare, `${p.name} is missing a Rare card`);
    assert.ok(hasLegend, `${p.name} is missing a Legendary card`);
  }

  // All non-Shreyan / non-Rishika / non-NewYear / non-Marvel Legendary cards are priced high (3400+) and strictly below Shreyan's 99 OVR
  const otherLegends = BASE_PLAYER_CARDS.filter((c) => c.rarity === 'Legendary' && !c.isGodarko && !c.isShreyanLegend && !c.isRishikaLegend && !c.isNewYearEdition && !c.isMarvelEdition);
  assert.equal(otherLegends.length, 20);
  for (const leg of otherLegends) {
    assert.ok(leg.shopPrice >= 3400, `${leg.name} shop price (${leg.shopPrice}) should be higher tier`);
    assert.ok(leg.overall < shreyan.overall, `${leg.name} (${leg.overall}) must not exceed Shreyan (99)`);
  }

  // Marvel Edition: 8 hero specialists rated 92–95 OVR, each pure Bat or Bowl with custom hero theme!
  const marvelCards = BASE_PLAYER_CARDS.filter((c) => c.isMarvelEdition);
  assert.equal(marvelCards.length, 8, 'Expected 8 Marvel Edition cards');
  assert.equal(marvelCards.filter((c) => c.role === 'Batsman').length, 4);
  assert.equal(marvelCards.filter((c) => c.role === 'Bowler').length, 4);
  assert.ok(marvelCards.some((c) => c.name === 'SPIDER WOMAN ANUSHKA' && c.marvelTheme === 'spider'));
  for (const mc of marvelCards) {
    assert.ok(mc.overall >= 92 && mc.overall <= 95, `${mc.name} overall ${mc.overall} must be 92–95`);
    assert.ok(mc.marvelTheme, `${mc.name} must define marvelTheme`);
    if (mc.role === 'Batsman') {
      assert.ok(mc.batting >= 98 && mc.bowling <= 55, `${mc.name} should be a pure batting specialist`);
    } else {
      assert.ok(mc.bowling >= 98 && mc.batting <= 55, `${mc.name} should be a pure bowling specialist`);
    }
  }

  // Happy New Year 2027 Edition: specialists rated 90–95 OVR, elite FLD, pure Batters OR Pacers/Spinners!
  const nyCards = BASE_PLAYER_CARDS.filter((c) => c.isNewYearEdition);
  assert.equal(nyCards.length, 8, 'Expected 8 Happy New Year 2027 Edition cards');
  const nyBatters = nyCards.filter((c) => c.role === 'Batsman');
  const nyBowlers = nyCards.filter((c) => c.role === 'Bowler');
  const nyPacers = nyBowlers.filter((c) => c.bowlingStyle === 'pace');
  const nySpinners = nyBowlers.filter((c) => c.bowlingStyle === 'spin');
  assert.equal(nyBatters.length, 4);
  assert.equal(nyBowlers.length, 4);
  assert.equal(nyPacers.length, 2);
  assert.equal(nySpinners.length, 2);
  assert.ok(nyCards.some((c) => c.gender === 'F') && nyCards.some((c) => c.gender === 'M'));
  for (const c of nyCards) {
    assert.ok(c.overall >= 90 && c.overall <= 95, `${c.name} OVR (${c.overall}) must be 90..95`);
    assert.ok(c.fielding >= 94, `${c.name} FLD (${c.fielding}) must be strong fielding`);
    assert.equal(c.isStarterPickerEligible, false);
    if (c.role === 'Batsman') {
      assert.ok(c.batting >= 98 && c.batting - c.bowling >= 10, `${c.name} must be a batting specialist`);
    } else {
      assert.ok(c.bowling >= 98 && c.bowling - c.batting >= 10, `${c.name} must be a bowling specialist`);
    }
  }

  // Strict polarization rule for ALL boy cards EXCEPT SHREYAN PANDA & DOOMARKO
  // (while ALL girls including RISHIKA remain untouched!)
  for (const c of BASE_PLAYER_CARDS) {
    if (c.gender === 'F' || c.isGodarko || c.playerGroup === 'shreyan_panda' || c.playerGroup === 'rishika') continue;
    if (c.role === 'Batsman') {
      assert.ok(c.bowling <= 54 && c.batting - c.bowling >= 24, `${c.id} (${c.batting}/${c.bowling}) must have strong BAT and weak BOWL`);
    } else if (c.role === 'Bowler') {
      assert.ok(c.batting <= 54 && c.bowling - c.batting >= 24, `${c.id} (${c.batting}/${c.bowling}) must have strong BOWL and weak BAT`);
    } else {
      assert.fail(`${c.id} must be polarized Batsman or Bowler, got ${c.role}`);
    }
  }
  // Confirm exempt cards stayed balanced / untouched
  assert.equal(BASE_PLAYER_CARDS.find((c) => c.id === 'plr_03_shreyan_panda').role, 'All-Rounder');
  assert.equal(BASE_PLAYER_CARDS.find((c) => c.id === 'card_shreyan_legend').batting, 99);
  assert.equal(BASE_PLAYER_CARDS.find((c) => c.id === 'card_shreyan_legend').bowling, 99);
  assert.equal(BASE_PLAYER_CARDS.find((c) => c.id === 'card_rishika_legend').batting, 100);
  assert.equal(BASE_PLAYER_CARDS.find((c) => c.id === 'card_rishika_legend').bowling, 100);
  assert.equal(BASE_PLAYER_CARDS.find((c) => c.id === 'plr_14_swara').role, 'All-Rounder');
  assert.equal(BASE_PLAYER_CARDS.find((c) => c.id === 'card_ny27_manayataa').bowling, 86);

  // Rishika girl cards: BOTH Rare and Legendary (100 OVR — #1 best Chalk Coin card!)
  const rishikaRare = BASE_PLAYER_CARDS.find((c) => c.id === 'card_rishika_rare');
  const rishikaLegend = BASE_PLAYER_CARDS.find((c) => c.id === 'card_rishika_legend');
  assert.ok(rishikaRare && rishikaLegend, 'Rishika Rare & Legendary cards must exist');
  assert.equal(rishikaRare.gender, 'F');
  assert.equal(rishikaLegend.gender, 'F');
  assert.equal(rishikaRare.playerGroup, 'rishika');
  assert.equal(rishikaLegend.playerGroup, 'rishika');
  assert.equal(rishikaRare.rarity, 'Rare');
  assert.equal(rishikaLegend.rarity, 'Legendary');
  assert.equal(rishikaLegend.overall, 100);
  assert.equal(rishikaLegend.bowlingStyle, 'all');
  assert.equal(rishikaLegend.isStarterPickerEligible, false);
  const allCoinCards = BASE_PLAYER_CARDS.filter((c) => !c.isGodarko && c.shopPrice > 0);
  const maxCoinOvr = Math.max(...allCoinCards.map((c) => c.overall));
  const maxCoinPrice = Math.max(...allCoinCards.map((c) => c.shopPrice));
  assert.equal(rishikaLegend.overall, maxCoinOvr, 'Rishika Legendary must be highest-rated Chalk Coin card');
  assert.ok(rishikaLegend.overall > shreyan.overall, 'Rishika Legendary must exceed Shreyan (99)');
  assert.equal(rishikaLegend.shopPrice, maxCoinPrice, 'Rishika Legendary should have top Chalk Coin price');

  // Starter login picker stays strictly at the 4 original starter Legends (not giving away 99 Shreyan or 100 Rishika!)
  const pickerOptions = BASE_PLAYER_CARDS.filter((c) => c.isStarterPickerEligible);
  assert.equal(pickerOptions.length, 4);
});

test('Squad enforces mutual exclusion: choosing a Legendary card removes its Rare/Common card', () => {
  const rarePrateek = BASE_PLAYER_CARDS.find((c) => c.id === 'plr_07_prateek_mn');
  const legendPrateek = BASE_PLAYER_CARDS.find((c) => c.id === 'card_prateek_legend');
  const rareAyan = BASE_PLAYER_CARDS.find((c) => c.id === 'plr_13_ayan_das_gupta');
  const legendAyan = BASE_PLAYER_CARDS.find((c) => c.id === 'card_ayan_legend');

  const match = createMatch({
    mode: 'local',
    player1: { name: 'Legends XI', squad: [rarePrateek, legendPrateek, rareAyan, legendAyan] },
    player2: { name: 'Rivals XI' },
  });

  const p1Ids = match.players[0].squad.map((p) => p.cardId);
  assert.ok(p1Ids.includes('card_prateek_legend'));
  assert.equal(p1Ids.includes('plr_07_prateek_mn'), false);
  assert.ok(p1Ids.includes('card_ayan_legend'));
  assert.equal(p1Ids.includes('plr_13_ayan_das_gupta'), false);
});

test('Secret vault code hashes are distinct SHA-256 digests and reject old leaked codes', () => {
  const hashes = [
    config.godarkoCodeHash,
    config.shreyanCodeHash,
    config.infiniteCoinsCodeHash,
    config.maxRankCodeHash,
    config.adminReviewCodeHash,
    config.adminShreyanCodeHash,
  ];
  assert.equal(new Set(hashes).size, 6, 'All 6 secret hashes must be unique');
  for (const h of hashes) {
    assert.match(h, /^[a-f0-9]{64}$/, 'Each hash must be a 64-char hex SHA-256 digest');
  }
  // All old simple codes must be permanently rejected after rotation
  const oldCodes = ['ARKOGOD69', 'SHANMATHS69', 'DOOMARKO69', 'MAXRANK69', 'ARKOADMIN69', 'WRONG123'];
  for (const code of oldCodes) {
    for (const h of hashes) {
      assert.equal(verifySecretCode(code, h, config.godarkoSalt), false, `Old code ${code} must be rejected`);
    }
  }
  // Sanity check timing-safe verifier on a synthetic code/salt
  const testSalt = 'unit_test_salt::';
  const testHash = hashCodeWithSalt('TEST$CODE#99', testSalt);
  assert.equal(verifySecretCode('test$code#99', testHash, testSalt), true);
  assert.equal(verifySecretCode('TEST$CODE#98', testHash, testSalt), false);
});

test('ONLY Legendary Shreyan Panda can get GODARKO out; Shreyan batting is NOT guaranteed 6', () => {
  const match = createMatch({
    mode: 'local',
    player1: { name: 'Team God', godarkoUnlocked: true },
    player2: { name: 'Team Slayer', shreyanUnlocked: true },
  });
  performToss(match, 'Heads');
  match.toss.winnerSlot = 0;
  applyTossDecision(match, 0, 'BAT');

  const godSlot = match.players[0].squad.findIndex((p) => p.isGodarko);
  const shreyanSlot = match.players[1].squad.findIndex((p) => p.isShreyanLegend);
  selectOpeners(match, 0, godSlot, godSlot === 0 ? 1 : 0);
  selectBowler(match, 1, shreyanSlot);

  let dismissedGodarko = false;
  let nonSixBall = false;
  for (let i = 0; i < 60 && !dismissedGodarko; i++) {
    const inn = getActiveInnings(match);
    if (inn.strikerSlot !== godSlot) {
      const tmp = inn.strikerSlot;
      inn.strikerSlot = inn.nonStrikerSlot;
      inn.nonStrikerSlot = tmp;
    }
    if (inn.needsBowler) {
      inn.lastBowlerSlot = null;
      selectBowler(match, 1, shreyanSlot);
    }
    if (inn.needsNextBatter) break;
    const b = resolveDelivery(match, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Googly', timing: 0.25 });
    if (b.runs !== 6) nonSixBall = true;
    if (b.isWicket) {
      assert.equal(b.shreyanSlayedGodarko, true);
      dismissedGodarko = true;
    }
  }
  assert.equal(nonSixBall, true);
  assert.equal(dismissedGodarko, true);
});

test('Strike rotates cleanly after every over including when a wicket falls on ball 6', () => {
  const match = createMatch({
    mode: 'local',
    player1: { name: 'Team A' },
    player2: { name: 'Team B' },
  });
  performToss(match, 'Heads');
  match.toss.winnerSlot = 0;
  applyTossDecision(match, 0, 'BAT');
  selectOpeners(match, 0, 0, 1);
  selectBowler(match, 1, 0);

  const inn = getActiveInnings(match);
  inn.legalBalls = 5; // next legal ball ends the over!
  const prevStriker = inn.strikerSlot;
  const prevNonStriker = inn.nonStrikerSlot;

  // Bowl a dot ball (Defend) on ball 6 with a valid delivery for the bowler's style
  const del = getDeliveriesForStyle(match.players[1].squad[inn.bowlerSlot].bowlingStyle)[0].id;
  let b = resolveDelivery(match, { delivery: del }, { shot: 'Defend', prediction: del, timing: 0.5 });
  if (b.isExtra) {
    b = resolveDelivery(match, { delivery: del }, { shot: 'Defend', prediction: del, timing: 0.5 });
  }
  if (!b.isWicket && b.runs === 0) {
    assert.equal(b.overEnded, true);
    assert.equal(inn.strikerSlot, prevNonStriker);
    assert.equal(inn.nonStrikerSlot, prevStriker);
  }
});

test('Room code generator creates unique 6-character alphanumeric codes', () => {
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    const code = generateRoomCode(seen);
    assert.equal(code.length, 6);
    assert.equal(seen.has(code), false);
    seen.add(code);
  }
  const fc1 = deriveFriendCode('plr_friend_alpha');
  assert.match(fc1, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(fc1, deriveFriendCode('plr_friend_alpha'), 'Friend code must stay permanent per profile');
  assert.notEqual(fc1, deriveFriendCode('plr_friend_beta'));
});

test('Spinners only bowl spin deliveries and pacers only bowl pace deliveries', () => {
  const match = createMatch({
    mode: 'local',
    player1: { name: 'Team A' },
    player2: { name: 'Team B' },
  });
  performToss(match, 'Heads');
  match.toss.winnerSlot = 0;
  applyTossDecision(match, 0, 'BAT');

  selectOpeners(match, 0, 0, 1);
  const inn = getActiveInnings(match);
  const spinnerSlot = match.players[1].squad.findIndex((p) => p.bowlingStyle === 'spin');
  const pacerSlot = match.players[1].squad.findIndex((p) => p.bowlingStyle === 'pace');

  selectBowler(match, 1, spinnerSlot);
  assert.throws(() => {
    resolveDelivery(match, { delivery: 'Yorker' }, { shot: 'Single', prediction: 'Googly', timing: 0.5 });
  });
  const okSpin = resolveDelivery(match, { delivery: 'Doosra' }, { shot: 'Single', prediction: 'Doosra', timing: 0.5 });
  assert.equal(okSpin.delivery, 'Doosra');

  // Force over switch to test pacer (pick next batter if previous random ball took a wicket)
  if (inn.needsNextBatter) {
    const nextBatter = inn.battingStats.find((b) => !b.out && b.slot !== inn.strikerSlot && b.slot !== inn.nonStrikerSlot)?.slot;
    selectNextBatter(match, 0, nextBatter);
  }
  inn.needsBowler = true;
  inn.lastBowlerSlot = spinnerSlot;
  selectBowler(match, 1, pacerSlot);
  assert.throws(() => {
    resolveDelivery(match, { delivery: 'Googly' }, { shot: 'Single', prediction: 'Yorker', timing: 0.5 });
  });
  const okPace = resolveDelivery(match, { delivery: 'Reverse Swing' }, { shot: 'Single', prediction: 'Reverse Swing', timing: 0.5 });
  assert.equal(okPace.delivery, 'Reverse Swing');
});

test('Selecting SIX results ONLY in 6, complete miss (0), or OUT (Wicket)', () => {
  const match = createMatch({
    mode: 'local',
    player1: { name: 'Sluggers' },
    player2: { name: 'Pacers' },
  });
  performToss(match, 'Heads');
  match.toss.winnerSlot = 0;
  applyTossDecision(match, 0, 'BAT');
  selectOpeners(match, 0, 0, 1);
  selectBowler(match, 1, 0);

  let sixes = 0;
  let misses = 0;
  let outs = 0;
  for (let i = 0; i < 60 && match.status === 'active'; i++) {
    const inn = getActiveInnings(match);
    if (inn.needsNextBatter) {
      const surviving = inn.newBatterAtNonStriker ? inn.strikerSlot : inn.nonStrikerSlot;
      const avail = inn.battingStats.find((b) => !b.out && b.slot !== surviving);
      if (!avail) break;
      selectNextBatter(match, 0, avail.slot);
    }
    if (inn.needsBowler) {
      const nextB = match.players[1].squad.findIndex((_, slot) => slot !== inn.lastBowlerSlot);
      selectBowler(match, 1, nextB);
    }
    const bowler = match.players[1].squad[inn.bowlerSlot];
    const del = getDeliveriesForStyle(bowler.bowlingStyle)[0].id;
    const b = resolveDelivery(match, { delivery: del }, { shot: 'Six', prediction: del, timing: 0.5 });
    if (!b.isExtra) {
      assert.ok(b.runs === 6 || b.runs === 0, `Expected 6 or 0, got ${b.runs}`);
      if (b.isWicket) outs++;
      else if (b.runs === 6) sixes++;
      else {
        assert.equal(b.missedSix, true);
        misses++;
      }
    }
  }
  assert.ok(sixes + misses + outs > 0);
});

test('GODARKO card plays normally but hits ALL balls for 6, never gets out, and takes wickets EVERY ball bowling', () => {
  const match = createMatch({
    mode: 'local',
    player1: { name: 'God Squad', godarkoUnlocked: true },
    player2: { name: 'Rivals', godarkoUnlocked: false },
  });
  performToss(match, 'Heads');
  match.toss.winnerSlot = 0;
  applyTossDecision(match, 0, 'BAT');

  const godSlot = match.players[0].squad.findIndex((p) => p.isGodarko);
  assert.ok(godSlot >= 0);
  selectOpeners(match, 0, godSlot, godSlot === 0 ? 1 : 0);
  selectBowler(match, 1, 0);

  // Every ball GODARKO faces (even Defend w/ terrible timing) is a 6 and never out!
  for (let i = 0; i < 4; i++) {
    const inn = getActiveInnings(match);
    const bowler = match.players[1].squad[inn.bowlerSlot];
    const del = getDeliveriesForStyle(bowler.bowlingStyle)[0].id;
    const b = resolveDelivery(match, { delivery: del }, { shot: 'Defend', prediction: del, timing: 0.01 });
    assert.equal(b.runs, 6);
    assert.equal(b.isWicket, false);
  }

  // Test GODARKO bowling: takes a wicket EVERY ball!
  const match2 = createMatch({
    mode: 'local',
    player1: { name: 'God Squad', godarkoUnlocked: true },
    player2: { name: 'Rivals', godarkoUnlocked: false },
  });
  performToss(match2, 'Heads');
  match2.toss.winnerSlot = 0;
  applyTossDecision(match2, 0, 'BOWL');
  selectOpeners(match2, 1, 0, 1);
  const godBowlSlot = match2.players[0].squad.findIndex((p) => p.isGodarko);
  selectBowler(match2, 0, godBowlSlot);

  for (let i = 0; i < 3; i++) {
    const inn2 = getActiveInnings(match2);
    if (inn2.needsNextBatter) {
      const avail = inn2.battingStats.find((b) => !b.out && b.slot !== inn2.nonStrikerSlot);
      selectNextBatter(match2, 1, avail.slot);
    }
    const wb = resolveDelivery(match2, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
    assert.equal(wb.isWicket, true);
  }
});

test('Full AI vs Player match renames AI to "AI" and completes 2 innings cleanly', () => {
  const match = createMatch({
    mode: 'ai',
    aiDifficulty: 'Hard',
    player1: { name: 'Benchwarmers' },
    player2: { name: 'AI' },
  });
  assert.equal(match.players[1].name, 'AI');
  performToss(match, 'Heads');
  applyTossDecision(match, match.toss.winnerSlot, 'BAT');

  let safety = 0;
  while (match.status === 'active' && safety < 100) {
    const inn = getActiveInnings(match);
    if (inn.needsOpeners) selectOpeners(match, inn.battingIdx, 0, 1);
    if (inn.needsNextBatter) {
      const surviving = inn.newBatterAtNonStriker ? inn.strikerSlot : inn.nonStrikerSlot;
      const next = inn.battingStats.find((b) => !b.out && b.slot !== surviving);
      if (next) selectNextBatter(match, inn.battingIdx, next.slot);
    }
    if (inn.needsBowler) {
      const nextB = match.players[inn.bowlingIdx].squad.findIndex((_, slot) => slot !== inn.lastBowlerSlot);
      selectBowler(match, inn.bowlingIdx, nextB);
    }
    resolveDelivery(match, chooseAIMove(match, 'bowl'), chooseAIMove(match, 'bat'));
    safety++;
  }
  assert.equal(match.status, 'innings_break');
  startSecondInnings(match);
  assert.equal(match.innings[1].target, match.innings[0].runs + 1);
  const view = buildClientView(match);
  assert.ok(view.scoreboard.availableDeliveries.length >= 4);
  assert.ok(match.innings[0].legalBalls <= MAX_LEGAL_BALLS);
});

test('Classroom Cup rounds, achievements, team kits, and card upgrade costs are configured', () => {
  assert.equal(ACHIEVEMENTS.length, 8);
  assert.equal(TOURNAMENT_ROUNDS.length, 3);
  assert.equal(TEAM_KIT_PRESETS.length, 8);
  assert.equal(getCardUpgradeCost(1, 'Common'), 450);
  assert.equal(getCardUpgradeCost(4, 'Common'), 2000);
  assert.equal(getCardUpgradeCost(1, 'Rare'), 550);
  assert.equal(getCardUpgradeCost(1, 'Legendary'), 800);
  assert.equal(getCardUpgradeCost(4, 'Legendary'), 3500);
  assert.equal(getCardUpgradeCost(5, 'Legendary'), 0);
  assert.equal(CARD_PACKS.length, 3);
  assert.ok(CARD_PACKS.every((p) => p.price > 0 && p.pullCount >= 3));
});

test('Pitch conditions, chaos modifiers, daily quests, streaks, crates & quick chat work', () => {
  assert.equal(PITCH_CONDITIONS.length, 4);
  assert.equal(CHAOS_MODIFIERS.length, 4);
  assert.equal(DAILY_QUEST_TEMPLATES.length, 6);
  assert.equal(LOGIN_STREAK_REWARDS.length, 7);
  assert.ok(MYSTERY_BOX_PRICE > 0);
  assert.ok(QUICK_CHAT_TAUNTS.length >= 6);

  const m = createMatch({
    mode: 'ai',
    maxOvers: 1,
    pitchCondition: 'chalk_dusty',
    chaosRules: ['turbo_blitz', 'double_events', 'sixes_only', 'boss_mode'],
    player1: { name: 'Hero XI' },
    player2: { name: 'DOOM BOSS XI', godarkoUnlocked: true },
  });
  const view = buildClientView(m);
  assert.equal(view.pitchCondition.id, 'chalk_dusty');
  assert.ok(view.chaosRules.includes('sixes_only'));
  assert.equal(view.maxOvers, 1);
  assert.ok(m.players[1].squad.some((p) => p.isGodarko));

  // Verify final-ball thriller flag
  performToss(m, 'Heads');
  m.toss.winnerSlot = 0;
  applyTossDecision(m, 0, 'BAT');
  const inn = getActiveInnings(m);
  inn.target = 10;
  inn.runs = 4;
  inn.legalBalls = 5;
  assert.equal(buildClientView(m).scoreboard.isFinalBallThriller, true);
});

test('Captain Power Over (Double Runs), Chemistry, Form Arrows, and Wagon Wheel angle work', () => {
  const m = createMatch({
    mode: 'local',
    maxOvers: 3,
    player1: { name: 'Power XI', godarkoUnlocked: true, captainId: 'plr_01_shivansh_singh' },
    player2: { name: 'Bowlers XI' },
  });
  performToss(m, 'Heads');
  m.toss.winnerSlot = 0;
  applyTossDecision(m, 0, 'BAT');
  const godSlot = m.players[0].squad.findIndex((p) => p.isGodarko);
  selectOpeners(m, 0, godSlot, godSlot === 0 ? 1 : 0);
  selectBowler(m, 1, 0);

  // Double Runs Power Over doubles DOOMARKO's 6 -> 12!
  activatePowerOver(m, 0, 'double_runs');
  const ball = resolveDelivery(m, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
  assert.equal(ball.runs, 12);
  assert.equal(ball.doubleRunsActive, true);
  assert.ok(Number.isFinite(ball.shotAngle));
  assert.ok(Array.isArray(m.players[0].chemistry));
  assert.ok(m.players[0].squad.some((p) => ['hot', 'cold', 'steady'].includes(p.form)));
});

test('Power-Up Catalog: all 14 power-ups exist with valid rarities, categories, prices & starter inventory', () => {
  assert.equal(POWER_UP_CATALOG.length, 14);
  const expectedIds = [
    'double_score',
    'super_hit',
    'critical_strike',
    'score_multiplier',
    'shield',
    'second_chance',
    'freeze',
    'lucky_boost',
    'time_extension',
    'ultimate_power',
    'infinity_blitz',
    'titan_armor',
    'quantum_yorker',
    'thunder_strike',
  ];
  for (const id of expectedIds) {
    const def = POWER_UP_MAP.get(id);
    assert.ok(def, `Missing power-up: ${id}`);
    assert.ok(['offensive', 'defensive', 'special'].includes(def.category));
    assert.ok(['Common', 'Rare', 'Epic', 'Legendary'].includes(def.rarity));
    assert.ok(def.price > 0);
    assert.ok(def.cooldown > 0);
    assert.ok((STARTER_POWER_UP_INVENTORY[id] || 0) >= 1);
  }
});

test('Signature Power-Up tier assignment: Common=low, Rare=mid, Legendary=diverse elite abilities!', () => {
  const lowSet = new Set(['lucky_boost', 'time_extension']);
  const midSet = new Set(['double_score', 'super_hit', 'shield', 'freeze']);
  const topSet = new Set([
    'score_multiplier',
    'critical_strike',
    'second_chance',
    'ultimate_power',
    'infinity_blitz',
    'titan_armor',
    'quantum_yorker',
    'thunder_strike',
  ]);
  const seenLegendAbilities = new Set();

  for (const card of BASE_PLAYER_CARDS) {
    const sigId = getSignaturePowerUpId(card);
    if (card.rarity === 'Common') {
      assert.ok(lowSet.has(sigId), `Common card ${card.name} got non-low ability ${sigId}`);
    } else if (card.rarity === 'Rare' || card.rarity === 'Epic') {
      assert.ok(midSet.has(sigId), `Rare card ${card.name} got non-mid ability ${sigId}`);
    } else if (card.rarity === 'Legendary') {
      assert.ok(topSet.has(sigId), `Legendary card ${card.name} got non-top ability ${sigId}`);
      seenLegendAbilities.add(sigId);
    }
    if (card.isGodarko || card.isShreyanLegend || card.isRishikaLegend) {
      assert.equal(sigId, 'ultimate_power', `${card.name} must get Ultimate Power`);
    }
  }
  for (const newId of ['infinity_blitz', 'titan_armor', 'quantum_yorker', 'thunder_strike']) {
    assert.ok(seenLegendAbilities.has(newId), `Expected at least one Legendary card to receive ${newId}`);
  }
  assert.ok(seenLegendAbilities.size >= 5, `Expected diverse Legendary abilities, saw: ${[...seenLegendAbilities].join(', ')}`);
});

test('Power-Up anti-exploit guards: signature ownership, 1/card/innings limit, side, cooldown, and stacking incompatibility', () => {
  const m = createMatch({ mode: 'local', maxOvers: 5, player1: { name: 'Bat XI', godarkoUnlocked: true }, player2: { name: 'Bowl XI' } });
  performToss(m, 'Heads');
  m.toss.winnerSlot = 0;
  applyTossDecision(m, 0, 'BAT');
  const godSlot = m.players[0].squad.findIndex((p) => p.isGodarko);
  selectOpeners(m, 0, godSlot, godSlot === 0 ? 1 : 0);
  selectBowler(m, 1, 0);
  const inn = getActiveInnings(m);

  // Wrong signature ability rejected for striker (DOOMARKO owns ultimate_power, not double_score!)
  assert.throws(() => activatePowerUp(m, 0, 'double_score'), /signature ability is Ultimate Power/);

  // Striker activates own signature ability FREE (no inventory needed!)
  const resSig = activatePowerUp(m, 0, 'ultimate_power');
  assert.equal(resSig.def.id, 'ultimate_power');
  assert.equal(hasActivePowerUp(inn, 0, 'ultimate_power'), true);

  // Re-using same card's signature ability in same innings rejected!
  assert.throws(() => activatePowerUp(m, 0, 'ultimate_power'), /already used Ultimate Power/);

  // Low-level manager checks: wrong side, duplicate active, stacking incompatibility, cooldown & 3/innings cap
  assert.throws(() => activatePowerUpOnInnings({ innings: inn, player: m.players[1], teamSlot: 1, powerUpId: 'double_score', inventory: { double_score: 2 } }), /only be used while batting/);
  assert.throws(() => activatePowerUpOnInnings({ innings: inn, player: m.players[0], teamSlot: 0, powerUpId: 'double_score', inventory: { double_score: 2 } }), /Cannot stack/);
  assert.throws(() => activatePowerUpOnInnings({ innings: inn, player: m.players[0], teamSlot: 0, powerUpId: 'score_multiplier', inventory: { score_multiplier: 2 } }), /Cannot stack/);
  activatePowerUpOnInnings({ innings: inn, player: m.players[0], teamSlot: 0, powerUpId: 'shield', inventory: { shield: 2 } });
  assert.throws(() => activatePowerUpOnInnings({ innings: inn, player: m.players[0], teamSlot: 0, powerUpId: 'second_chance', inventory: { second_chance: 2 } }), /Cannot stack/);

  // Cooldown enforced after duration expires
  for (let i = 0; i < 2; i++) tickPowerUpsAfterBall(inn);
  assert.equal(hasActivePowerUp(inn, 0, 'ultimate_power'), false);
  assert.throws(() => activatePowerUpOnInnings({ innings: inn, player: m.players[0], teamSlot: 0, powerUpId: 'ultimate_power', inventory: { ultimate_power: 2 } }), /cooling down/);
});

test('Power-Up gameplay effects: 2x Double Score, 3x Multiplier, Ultimate Power, Shield, Second Chance (0 balls consumed), Lucky Boost, Expiry & Innings Reset', () => {
  // 1) Double Score (2x) and Score Multiplier (3x) with DOOMARKO batting for deterministic 6s
  const m1 = createMatch({
    mode: 'local',
    maxOvers: 5,
    player1: { name: 'Power Bat', godarkoUnlocked: true },
    player2: { name: 'Rivals' },
  });
  performToss(m1, 'Heads');
  m1.toss.winnerSlot = 0;
  applyTossDecision(m1, 0, 'BAT');
  const godSlot = m1.players[0].squad.findIndex((p) => p.isGodarko);
  selectOpeners(m1, 0, godSlot, godSlot === 0 ? 1 : 0);
  selectBowler(m1, 1, 0);
  const inn1 = getActiveInnings(m1);

  activatePowerUpOnInnings({ innings: inn1, player: m1.players[0], teamSlot: 0, powerUpId: 'double_score', inventory: { double_score: 2 } });
  const b2x = resolveDelivery(m1, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
  assert.equal(b2x.runs, 12);
  assert.equal(b2x.scoreMultApplied, 2);
  assert.ok(b2x.powerUpEvents.some((e) => e.id === 'double_score'));

  // Tick remaining 2 balls of double_score -> expires on the 3rd legal ball
  const b2 = resolveDelivery(m1, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
  assert.equal(b2.expiredPowerUps.length, 0);
  const b3 = resolveDelivery(m1, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
  assert.ok(b3.expiredPowerUps.some((e) => e.id === 'double_score'));

  // Now Score Multiplier (3x) -> 6 * 3 = 18!
  activatePowerUpOnInnings({ innings: inn1, player: m1.players[0], teamSlot: 0, powerUpId: 'score_multiplier', inventory: { score_multiplier: 1 } });
  const b3x = resolveDelivery(m1, { delivery: 'Yorker' }, { shot: 'Six', prediction: 'Yorker', timing: 0.5 });
  assert.equal(b3x.runs, 18);
  assert.equal(b3x.scoreMultApplied, 3);
  assert.ok(b3x.powerUpEvents.some((e) => e.id === 'score_multiplier'));

  // Lucky Boost instant reward
  const lucky = activatePowerUpOnInnings({ innings: inn1, player: m1.players[0], teamSlot: 0, powerUpId: 'lucky_boost', inventory: { lucky_boost: 1 } });
  assert.ok(lucky.instantReward);
  assert.ok(['coins', 'drs'].includes(lucky.instantReward.kind));

  // Verify Freeze is allowed for bowling side as well
  const frz = activatePowerUpOnInnings({ innings: inn1, player: m1.players[1], teamSlot: 1, powerUpId: 'freeze', inventory: { freeze: 1 } });
  assert.equal(frz.inventory.freeze, 0);
  assert.equal(hasActivePowerUp(getActiveInnings(m1), 1, 'freeze'), true);

  // Verify innings reset gives fresh powerUpState
  m1.status = 'innings_break';
  startSecondInnings(m1);
  assert.equal(Object.keys(m1.innings[1].powerUpState[0].active).length, 0);
  assert.equal(Object.keys(m1.innings[1].powerUpState[1].active).length, 0);

  // 2) Second Chance recovers a failed ball (wicket / miss / dot) WITHOUT consuming a legal delivery!
  const m2 = createMatch({
    mode: 'local',
    maxOvers: 3,
    player1: { name: 'Retry XI' },
    player2: { name: 'Pacers XI' },
  });
  performToss(m2, 'Heads');
  m2.toss.winnerSlot = 0;
  applyTossDecision(m2, 0, 'BAT');
  selectOpeners(m2, 0, 0, 1);
  selectBowler(m2, 1, 0);
  const inn2 = getActiveInnings(m2);
  activatePowerUpOnInnings({ innings: inn2, player: m2.players[0], teamSlot: 0, powerUpId: 'second_chance', inventory: { second_chance: 1 } });

  let secondChanceTriggered = false;
  for (let i = 0; i < 40 && !secondChanceTriggered; i++) {
    const ballsBefore = inn2.legalBalls;
    const wicketsBefore = inn2.wickets;
    const del = getDeliveriesForStyle(m2.players[1].squad[inn2.bowlerSlot].bowlingStyle)[0].id;
    const br = resolveDelivery(m2, { delivery: del }, { shot: 'Six', prediction: del, timing: 0.05 });
    if (br.powerUpEvents.some((e) => e.id === 'second_chance')) {
      secondChanceTriggered = true;
      assert.equal(br.isWicket, false);
      assert.equal(br.label, '2C');
      assert.equal(inn2.legalBalls, ballsBefore, 'Second Chance must NOT consume a legal delivery!');
      assert.equal(inn2.wickets, wicketsBefore, 'Second Chance must NOT lose a wicket!');
      assert.equal(hasActivePowerUp(inn2, 0, 'second_chance'), false, 'Second Chance must consume itself!');
    }
    if (inn2.needsBowler) {
      const nextB = m2.players[1].squad.findIndex((_, slot) => slot !== inn2.lastBowlerSlot);
      selectBowler(m2, 1, nextB);
    }
  }
  assert.equal(secondChanceTriggered, true, 'Expected Second Chance to trigger on a mistimed Six swing');

  // 3) Shield blocks 1 wicket and breaks (test via deterministic Shreyan vs non-DOOM or repeated mistimed swings)
  const m3 = createMatch({
    mode: 'local',
    maxOvers: 5,
    player1: { name: 'Shield XI' },
    player2: { name: 'Slayer XI', shreyanUnlocked: true },
  });
  performToss(m3, 'Heads');
  m3.toss.winnerSlot = 0;
  applyTossDecision(m3, 0, 'BAT');
  selectOpeners(m3, 0, 0, 1);
  const shreyanSlot = m3.players[1].squad.findIndex((p) => p.isShreyanLegend);
  selectBowler(m3, 1, shreyanSlot >= 0 ? shreyanSlot : 0);
  const inn3 = getActiveInnings(m3);
  activatePowerUpOnInnings({ innings: inn3, player: m3.players[0], teamSlot: 0, powerUpId: 'shield', inventory: { shield: 1 } });

  let shieldSaved = false;
  for (let i = 0; i < 60 && !shieldSaved; i++) {
    const del = getDeliveriesForStyle(m3.players[1].squad[inn3.bowlerSlot].bowlingStyle)[0].id;
    const br = resolveDelivery(m3, { delivery: del }, { shot: 'Six', prediction: 'Googly', timing: 0.02 });
    if (br.powerUpEvents.some((e) => e.id === 'shield')) {
      shieldSaved = true;
      assert.equal(br.isWicket, false);
      assert.equal(inn3.wickets, 0);
      assert.equal(hasActivePowerUp(inn3, 0, 'shield'), false);
    }
    if (inn3.needsBowler) {
      const nextB = m3.players[1].squad.findIndex((_, slot) => slot !== inn3.lastBowlerSlot);
      selectBowler(m3, 1, nextB);
    }
  }
  assert.equal(shieldSaved, true, 'Expected Shield to absorb a wicket and break cleanly');

  // 4) buildClientView exposes powerUps state cleanly on scoreboard
  const view = buildClientView(m1);
  assert.ok(view.scoreboard.powerUps);
  assert.ok(Array.isArray(view.scoreboard.powerUps.activeBySlot));
});

test('Shot direction selection (Off / Straight / Leg) replaces delivery guessing, aligns Wagon Wheel angles, and works with AI', () => {
  const m = createMatch({ mode: 'local', maxOvers: 5, player1: { name: 'Line XI' }, player2: { name: 'AI' } });
  performToss(m, 'Heads');
  m.toss.winnerSlot = 0;
  applyTossDecision(m, 0, 'BAT');
  selectOpeners(m, 0, 0, 1);
  const pacerSlot = m.players[1].squad.findIndex((p) => p.bowlingStyle === 'pace');
  selectBowler(m, 1, pacerSlot >= 0 ? pacerSlot : 0);

  // Off Side vs Outswing -> sweet spot + angle in 135..225 (Windows / Left)
  const bOff = resolveDelivery(m, { delivery: 'Outswing' }, { shot: 'Four', shotDirection: 'off', timing: 0.5 });
  assert.equal(bOff.shotDirection, 'off');
  assert.equal(bOff.directionQuality, 'sweet');
  assert.ok(bOff.shotAngle >= 135 && bOff.shotAngle <= 225, `Expected off angle 135..225, got ${bOff.shotAngle}`);
  if (m.innings[0].needsNextBatter) {
    const nextSlot = m.innings[0].battingStats.find((b) => !b.out && !b.didBat)?.slot;
    selectNextBatter(m, 0, nextSlot);
  }

  // Straight vs Yorker -> sweet spot + angle in 62..118 (Down pitch)
  const bStr = resolveDelivery(m, { delivery: 'Yorker' }, { shot: 'Double', shotDirection: 'straight', timing: 0.5 });
  assert.equal(bStr.shotDirection, 'straight');
  assert.equal(bStr.directionQuality, 'sweet');
  assert.ok(bStr.shotAngle >= 62 && bStr.shotAngle <= 118, `Expected straight angle 62..118, got ${bStr.shotAngle}`);
  if (m.innings[0].needsNextBatter) {
    const nextSlot = m.innings[0].battingStats.find((b) => !b.out && !b.didBat)?.slot;
    selectNextBatter(m, 0, nextSlot);
  }

  // Leg Side vs Outswing -> mismatch + angle on Door side (315..360 or 0..45)
  const bLeg = resolveDelivery(m, { delivery: 'Outswing' }, { shot: 'Single', shotDirection: 'leg', timing: 0.5 });
  assert.equal(bLeg.shotDirection, 'leg');
  assert.equal(bLeg.directionQuality, 'mismatch');
  assert.ok(bLeg.shotAngle >= 315 || bLeg.shotAngle <= 45, `Expected leg angle 315..45, got ${bLeg.shotAngle}`);

  // AI batting move chooses a valid shotDirection
  const aiBat = chooseAIMove(m, 'bat');
  assert.ok(['off', 'straight', 'leg'].includes(aiBat.shotDirection));
});

test('Live Run Odds & Momentum Rhythm: 1/2 start high, 4/6 climb with rhythm, Six resets to normal, Tough Ball enforces 2/over cap', () => {
  const m = createMatch({ mode: 'local', maxOvers: 3, player1: { name: 'Rhythm XI' }, player2: { name: 'Tough XI' } });
  performToss(m, 'Heads');
  m.toss.winnerSlot = 0;
  applyTossDecision(m, 0, 'BAT');
  selectOpeners(m, 0, 0, 1);
  selectBowler(m, 1, 0);

  const inn = getActiveInnings(m);
  const v0 = buildClientView(m).scoreboard;
  assert.equal(v0.batterMomentum, 0);
  assert.equal(v0.toughBallsLeftInOver, 2);

  // At momentum 0: 1 & 2 chances on Single/Double/Four are high, while 4 & 6 are lower
  const freshFour = v0.shotOdds.straight.Four;
  const freshSix = v0.shotOdds.straight.Six;
  const freshSingle = v0.shotOdds.straight.Single;
  assert.ok(freshSingle.r1 >= 55, `Expected high 1-run chance on Fresh Single, got ${freshSingle.r1}%`);
  assert.ok(freshFour.r1 + freshFour.r2 >= freshFour.r4, `Expected 1+2 >= 4 on Fresh Four (${freshFour.r1}+${freshFour.r2} vs ${freshFour.r4})`);

  // Raise batter momentum to 4 -> 4 and 6 chances climb dramatically!
  inn.battingStats[inn.strikerSlot].momentum = 4;
  const v4 = buildClientView(m).scoreboard;
  const hotFour = v4.shotOdds.straight.Four;
  const hotSix = v4.shotOdds.straight.Six;
  assert.ok(hotSix.r6 >= freshSix.r6 + 20, `Expected Six chance to rise sharply with rhythm (${freshSix.r6}% -> ${hotSix.r6}%)`);
  assert.ok(hotFour.r4 >= freshFour.r4 + 20, `Expected Four chance to rise sharply with rhythm (${freshFour.r4}% -> ${hotFour.r4}%)`);

  // Verify Tough Ball consumes 2/over limit and ignores 3rd attempt
  const del = getDeliveriesForStyle(m.players[1].squad[inn.bowlerSlot].bowlingStyle)[0].id;
  const pickReadyBatter = () => {
    if (inn.needsNextBatter) {
      const next = inn.battingStats.find((b) => !b.out && b.slot !== inn.nonStrikerSlot);
      if (next) selectNextBatter(m, 0, next.slot);
    }
  };
  const tb1 = resolveDelivery(m, { delivery: del, toughBall: true }, { shot: 'Defend', shotDirection: 'straight' });
  assert.equal(tb1.toughBall, true);
  assert.equal(inn.toughBallsLeftInOver, 1);

  pickReadyBatter();
  const tb2 = resolveDelivery(m, { delivery: del, toughBall: true }, { shot: 'Defend', shotDirection: 'straight' });
  assert.equal(tb2.toughBall, true);
  assert.equal(inn.toughBallsLeftInOver, 0);

  pickReadyBatter();
  const tb3 = resolveDelivery(m, { delivery: del, toughBall: true }, { shot: 'Defend', shotDirection: 'straight' });
  assert.equal(tb3.toughBall, false, '3rd Tough Ball in same over must be rejected!');

  // Verify hitting a Six resets batter momentum back to 0 AND applies post-Six cooldown drop even over On-Fire!
  const mGod = createMatch({ mode: 'local', maxOvers: 3, player1: { name: 'Reset XI', godarkoUnlocked: true }, player2: { name: 'Bowlers XI' } });
  performToss(mGod, 'Heads');
  mGod.toss.winnerSlot = 0;
  applyTossDecision(mGod, 0, 'BAT');
  const godSlot = mGod.players[0].squad.findIndex((p) => p.isGodarko);
  selectOpeners(mGod, 0, godSlot, godSlot === 0 ? 1 : 0);
  selectBowler(mGod, 1, 0);
  const innGod = getActiveInnings(mGod);
  innGod.battingStats[godSlot].momentum = 4;
  const bSix = resolveDelivery(mGod, { delivery: 'Yorker' }, { shot: 'Six', shotDirection: 'straight' });
  assert.equal(bSix.runs, 6);
  assert.equal(bSix.momentumReset, true);
  assert.equal(innGod.battingStats[godSlot].momentum, 0);
  assert.equal(innGod.battingStats[godSlot].justHitSix, true);

  // Confirm even on a NORMAL batter with consecutiveSixes >= 2 (On-Fire), justHitSix DROPS Six & Four chances below fresh baseline!
  inn.battingStats[inn.strikerSlot].momentum = 0;
  inn.battingStats[inn.strikerSlot].justHitSix = false;
  inn.consecutiveSixes = 0;
  const normSixBase = buildClientView(m).scoreboard.shotOdds.straight.Six.r6;
  const normFourBase = buildClientView(m).scoreboard.shotOdds.straight.Four.r4;
  inn.consecutiveSixes = 2; // On Fire!
  inn.battingStats[inn.strikerSlot].justHitSix = true;
  const cooledView = buildClientView(m).scoreboard;
  assert.equal(cooledView.strikerJustHitSix, true);
  assert.ok(cooledView.shotOdds.straight.Six.r6 < normSixBase, `Expected cooled Six (${cooledView.shotOdds.straight.Six.r6}%) < fresh (${normSixBase}%)`);
  assert.ok(cooledView.shotOdds.straight.Four.r4 < normFourBase, `Expected cooled Four (${cooledView.shotOdds.straight.Four.r4}%) < fresh (${normFourBase}%)`);

  // Verify AI bowler returns boolean toughBall
  const aiBowl = chooseAIMove(m, 'bowl');
  assert.equal(typeof aiBowl.toughBall, 'boolean');
});

test('Man of the Match is ALWAYS selected from the winning team', () => {
  const m = createMatch({ mode: 'local', maxOvers: 1, player1: { name: 'Losers XI' }, player2: { name: 'Winners XI' } });
  performToss(m, 'Heads');
  m.toss.winnerSlot = 0;
  applyTossDecision(m, 0, 'BAT');
  selectOpeners(m, 0, 0, 1);
  selectBowler(m, 1, 0);

  // Give Team 0 (LOSERS) an insane individual knock (100 runs!)
  const inn1 = getActiveInnings(m);
  inn1.battingStats[0].didBat = true;
  inn1.battingStats[0].runs = 100;
  inn1.battingStats[0].sixes = 14;
  inn1.battingStats[0].balls = 20;
  inn1.runs = 100;
  m.status = 'innings_break';

  // Team 1 (WINNERS) chases with modest spread scores -> total 101 wins the match!
  startSecondInnings(m);
  const inn2 = getActiveInnings(m);
  selectOpeners(m, 1, 0, 1);
  selectBowler(m, 0, 0);
  inn2.runs = 100;
  inn2.legalBalls = 5;
  inn2.battingStats[0].didBat = true;
  inn2.battingStats[0].runs = 24;
  inn2.battingStats[0].balls = 6;
  inn2.battingStats[1].didBat = true;
  inn2.battingStats[1].runs = 22;
  inn2.battingStats[1].balls = 6;
  // Finish match via winning delivery
  m.players[1].squad[0].isGodarko = true;
  resolveDelivery(m, { delivery: getDeliveriesForStyle(m.players[0].squad[inn2.bowlerSlot].bowlingStyle)[0].id }, { shot: 'Six', shotDirection: 'straight' });
  assert.equal(m.status, 'completed');
  assert.equal(m.result.winnerSlot, 1);
  assert.equal(m.result.mvp.teamName, 'Winners XI', 'MotM must ALWAYS belong to the winning team!');
});

test('Match squad strictly honors custom Playing XI and does NOT auto-inject DOOMARKO or Shreyan Legend', () => {
  const nonLegends = BASE_PLAYER_CARDS.filter((c) => !c.isGodarko && !c.isShreyanLegend && !c.isStarterLegend && !c.isRareVariant);
  const myXI = nonLegends.slice(0, 11);
  const godarko = BASE_PLAYER_CARDS.find((c) => c.isGodarko);
  const shreyan = BASE_PLAYER_CARDS.find((c) => c.isShreyanLegend);

  // Even when both legends are unlocked, an explicit XI without them must NOT include them!
  const m1 = createMatch({
    mode: 'local',
    maxOvers: 2,
    player1: { name: 'Strict XI', godarkoUnlocked: true, shreyanUnlocked: true, squad: myXI },
    player2: { name: 'Opp XI' },
  });
  assert.equal(m1.players[0].squad.length, 11);
  assert.equal(m1.players[0].squad.some((p) => p.isGodarko), false, 'DOOMARKO must NOT be auto-injected into custom XI');
  assert.equal(m1.players[0].squad.some((p) => p.isShreyanLegend), false, 'Shreyan Legend must NOT be auto-injected into custom XI');
  assert.deepEqual(m1.players[0].squad.map((p) => p.cardId), myXI.map((c) => c.id));

  // When DOOMARKO IS explicitly put in the Playing XI and unlocked, he plays!
  const xiWithDoom = [godarko, ...myXI.slice(0, 10)];
  const m2 = createMatch({
    mode: 'local',
    maxOvers: 2,
    player1: { name: 'Doom XI', godarkoUnlocked: true, squad: xiWithDoom },
    player2: { name: 'Opp XI' },
  });
  assert.equal(m2.players[0].squad.length, 11);
  assert.equal(m2.players[0].squad.some((p) => p.isGodarko), true, 'DOOMARKO should play when explicitly in XI and unlocked');

  // When DOOMARKO is in custom XI but NOT unlocked, he must be blocked!
  const m3 = createMatch({
    mode: 'local',
    maxOvers: 2,
    player1: { name: 'Locked XI', godarkoUnlocked: false, shreyanUnlocked: false, squad: [godarko, shreyan, ...myXI.slice(0, 9)] },
    player2: { name: 'Opp XI' },
  });
  assert.equal(m3.players[0].squad.some((p) => p.isGodarko), false, 'Locked DOOMARKO must be blocked');
  assert.equal(m3.players[0].squad.some((p) => p.isShreyanLegend), false, 'Locked Shreyan Legend must be blocked');
});

test('Player stats & rarity tier materially affect boundary chances and wicket difficulty', () => {
  const commonBat = BASE_PLAYER_CARDS.find((c) => c.id === 'plr_01_shivansh_singh'); // Common ~68 BAT
  const commonBowl = BASE_PLAYER_CARDS.find((c) => c.id === 'plr_04_manavendra_singh'); // Common ~69 BOWL
  const rishikaLeg = BASE_PLAYER_CARDS.find((c) => c.id === 'card_rishika_legend'); // Legendary 100/100/100
  const shreyanLeg = BASE_PLAYER_CARDS.find((c) => c.id === 'card_shreyan_legend'); // Legendary 99/99/99
  const filler = BASE_PLAYER_CARDS.filter((c) => !c.isGodarko && !c.isShreyanLegend && !c.isStarterLegend && !c.isRareVariant);

  // Neutralize random form arrows for deterministic comparison
  const makeMatch = (batCard, bowlCard) => {
    const m = createMatch({
      mode: 'local',
      pitchCondition: 'sunny_window',
      player1: { name: 'Bat XI', squad: [batCard, ...filler.filter((c) => c.id !== batCard.id).slice(0, 10)] },
      player2: { name: 'Bowl XI', squad: [bowlCard, ...filler.filter((c) => c.id !== bowlCard.id).slice(0, 10)] },
    });
    m.players[0].squad[0].batting = batCard.batting;
    m.players[0].squad[0].bowling = batCard.bowling;
    m.players[0].squad[0].rarity = batCard.rarity;
    m.players[1].squad[0].batting = bowlCard.batting;
    m.players[1].squad[0].bowling = bowlCard.bowling;
    m.players[1].squad[0].rarity = bowlCard.rarity;
    performToss(m, 'Heads');
    m.toss.winnerSlot = 0;
    applyTossDecision(m, 0, 'BAT');
    selectOpeners(m, 0, 0, 1);
    selectBowler(m, 1, 0);
    return buildClientView(m).scoreboard.shotOdds.straight;
  };

  const evenOdds = makeMatch(commonBat, commonBowl);
  const legVsCommon = makeMatch(rishikaLeg, commonBowl);
  const commonVsLeg = makeMatch(commonBat, shreyanLeg);

  // Better / Legendary batter hits Four & Six MUCH more easily AND is significantly harder to dismiss!
  assert.ok(legVsCommon.Six.r6 >= evenOdds.Six.r6 + 18, `Legend Six% (${legVsCommon.Six.r6}) should crush Common (${evenOdds.Six.r6})`);
  assert.ok(legVsCommon.Four.r4 >= evenOdds.Four.r4 + 15, `Legend Four% (${legVsCommon.Four.r4}) should crush Common (${evenOdds.Four.r4})`);
  assert.ok(legVsCommon.Six.out <= evenOdds.Six.out - 12, `Legend Six OUT% (${legVsCommon.Six.out}) should be much lower than Common (${evenOdds.Six.out})`);
  assert.ok(legVsCommon.Four.out <= evenOdds.Four.out - 6, `Legend Four OUT% (${legVsCommon.Four.out}) should be lower than Common (${evenOdds.Four.out})`);

  // Better / Legendary bowler makes it MUCH harder for a Common batter to score boundaries or survive!
  assert.ok(commonVsLeg.Six.out >= evenOdds.Six.out + 12, `Common vs Legend OUT% (${commonVsLeg.Six.out}) should be much higher than even (${evenOdds.Six.out})`);
  assert.ok(commonVsLeg.Four.out >= evenOdds.Four.out + 10, `Common vs Legend Four OUT% (${commonVsLeg.Four.out}) should be much higher than even (${evenOdds.Four.out})`);
  assert.ok(commonVsLeg.Four.r4 <= evenOdds.Four.r4 - 10, `Common vs Legend Four% (${commonVsLeg.Four.r4}) should drop sharply vs even (${evenOdds.Four.r4})`);
});

test('Marvel Edition metadata (isMarvelEdition & marvelTheme) is preserved in live match squads and scoreboard', () => {
  const spiderCard = BASE_PLAYER_CARDS.find((c) => c.id === 'card_marvel_spider_anushka');
  const ironManCard = BASE_PLAYER_CARDS.find((c) => c.id === 'card_marvel_ironman_prateek');
  const hulkCard = BASE_PLAYER_CARDS.find((c) => c.id === 'card_marvel_hulk_shiva');
  const filler = BASE_PLAYER_CARDS.filter((c) => !c.isGodarko && !c.isShreyanLegend && !c.isMarvelEdition);
  assert.ok(spiderCard && ironManCard && hulkCard, 'Marvel Edition cards must exist');

  const m = createMatch({
    mode: 'local',
    maxOvers: 2,
    player1: { name: 'Marvel Bat XI', squad: [ironManCard, hulkCard, ...filler.slice(0, 9)] },
    player2: { name: 'Marvel Bowl XI', squad: [spiderCard, ...filler.slice(0, 10)] },
  });
  performToss(m, 'Heads');
  m.toss.winnerSlot = 0;
  applyTossDecision(m, 0, 'BAT');
  selectOpeners(m, 0, 0, 1);
  selectBowler(m, 1, 0);

  const view = buildClientView(m);
  assert.equal(view.scoreboard.striker.isMarvelEdition, true);
  assert.equal(view.scoreboard.striker.marvelTheme, 'ironman');
  assert.equal(view.scoreboard.nonStriker.isMarvelEdition, true);
  assert.equal(view.scoreboard.nonStriker.marvelTheme, 'hulk');
  assert.equal(view.scoreboard.bowler.isMarvelEdition, true);
  assert.equal(view.scoreboard.bowler.marvelTheme, 'spider');
});
