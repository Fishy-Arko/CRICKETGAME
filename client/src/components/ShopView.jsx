import React, { useRef, useState } from 'react';
import { Coins, Crown, KeyRound, Lock, Palette, Package, Sparkles, Shield, Zap, CheckCircle2 } from 'lucide-react';
import { PlayerCard } from './PlayerCard.jsx';

export function ShopView({
  profile,
  shopItems = [],
  cards = [],
  godarkoCard = null,
  shreyanCard = null,
  mysteryBoxPrice = 250,
  cardPacks = [],
  powerUpsCatalog = [],
  onRedeemCode,
  onBuyItem,
  onBuyCard,
  onBuyPowerUp,
  onOpenCrate,
  onOpenPack,
  onRedeemDust,
  onEquipTheme,
  onEquipCosmetic,
  onEquipAbility,
}) {
  const [vaultCode, setVaultCode] = useState('');
  const [vaultBusy, setVaultBusy] = useState(false);
  const [crateBusy, setCrateBusy] = useState(false);
  const [packBusyId, setPackBusyId] = useState(null);
  const [crateReward, setCrateReward] = useState(null);
  const [cardSearch, setCardSearch] = useState('');
  const [hideOwned, setHideOwned] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const [category, setCategory] = useState('all');

  const handleOpenPack = async (pack) => {
    if (!onOpenPack) return;
    setPackBusyId(pack.id);
    try {
      await onOpenPack(pack.id);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPackBusyId(null);
    }
  };

  const handleOpenCrate = async () => {
    if (!onOpenCrate) return;
    setCrateBusy(true);
    try {
      const res = await onOpenCrate();
      setCrateReward(res.reward);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCrateBusy(false);
    }
  };

  const showToast = (text, tone = 'success') => {
    setToast({ text: text || 'Something went wrong.', tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3800);
  };

  const handleRedeem = async (e) => {
    e.preventDefault();
    if (!vaultCode.trim()) return;
    setVaultBusy(true);
    try {
      const res = await onRedeemCode(vaultCode.trim());
      setVaultCode('');
      showToast(res.message || 'GODARKO Unlocked!', 'godarko');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setVaultBusy(false);
    }
  };

  const handlePurchase = async (item) => {
    const balance = Number(profile?.chalkCoins ?? 0);
    if (!profile?.infiniteCoins && balance < item.price) {
      showToast(`Not enough Chalk Coins! Need ${item.price.toLocaleString()} (you have ${balance.toLocaleString()}).`, 'error');
      return;
    }
    try {
      const res = await onBuyItem(item.id);
      if (res.rewardCard) {
        showToast(`Pack Opened! You pulled ${res.rewardCard.name} (${res.rewardCard.rarity})!`, 'success');
      } else {
        showToast(`Unlocked & equipped ${item.name}!`, 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const visibleItems = shopItems.filter(
    (i) => i.category !== 'godarko' && (category === 'all' || i.category === category)
  );

  const ownedItems = new Set(profile?.ownedItemIds || []);
  const ownedCards = new Set(profile?.ownedCardIds || []);
  const q = cardSearch.trim().toLowerCase();
  const matchesFilter = (c, owned) => {
    if (hideOwned && owned) return false;
    if (!q) return true;
    return `${c.name} ${c.role} ${c.bowlingStyle}`.toLowerCase().includes(q);
  };

  const marvelCards = cards
    .filter((c) => c.isMarvelEdition && c.shopPrice > 0)
    .filter((c) => matchesFilter(c, ownedCards.has(c.id)))
    .sort((a, b) => b.overall - a.overall);
  const newYearCards = cards
    .filter((c) => c.isNewYearEdition && c.shopPrice > 0)
    .filter((c) => matchesFilter(c, ownedCards.has(c.id)))
    .sort((a, b) => b.overall - a.overall);
  const coinLegends = cards
    .filter((c) => !c.isGodarko && !c.isMarvelEdition && !c.isNewYearEdition && c.rarity === 'Legendary' && c.shopPrice > 0)
    .filter((c) => matchesFilter(c, ownedCards.has(c.id) || (c.isShreyanLegend && profile?.shreyanUnlocked)))
    .sort((a, b) => b.overall - a.overall || (b.isShreyanLegend ? 1 : 0) - (a.isShreyanLegend ? 1 : 0));
  const rareCards = cards
    .filter((c) => c.isRareVariant && c.shopPrice > 0)
    .filter((c) => matchesFilter(c, ownedCards.has(c.id)))
    .sort((a, b) => b.overall - a.overall);
  const goldenPityLeft = Math.max(1, 4 - Number(profile?.goldenPackPity || 0));
  const chalkDust = Number(profile?.chalkDust || 0);

  const categories = [
    { id: 'all', label: 'All Items' },
    { id: 'batting_ability', label: 'Batting' },
    { id: 'bowling_ability', label: 'Bowling' },
    { id: 'cosmetic', label: 'Cosmetics' },
    { id: 'theme', label: 'Classroom Themes' },
  ];

  return (
    <>
    <div className="fixed inset-0 z-20 overflow-y-auto bg-slate-950/82 px-3 pb-24 pt-16 backdrop-blur-md sm:px-4 sm:pb-16 sm:pt-20">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-white">Classroom Shop</h2>
            <p className="text-xs text-slate-300">
              Unlock card packs, abilities, cosmetics, classroom themes & the Legendary Vault.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-fuchsia-400/45 bg-fuchsia-500/15 px-3 py-2 font-display text-sm font-extrabold text-fuchsia-200">
              <Sparkles className="h-4 w-4" />
              {chalkDust} Dust
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-400/50 bg-amber-500/15 px-4 py-2 font-display text-lg font-extrabold text-amber-300">
              <Coins className="h-5 w-5" />
              {profile?.infiniteCoins ? '∞ Infinite Coins' : `${profile?.chalkCoins ?? 0} Chalk Coins`}
            </div>
          </div>
        </div>

        {/* ==================== CLASSROOM CARD PACKS (PACK OPENING!) ==================== */}
        {cardPacks.length > 0 && (
          <section className="space-y-3">
            <div>
              <h3 className="flex items-center gap-2 font-display text-2xl font-extrabold text-amber-300">
                <Sparkles className="h-6 w-6 text-yellow-300" />
                Classroom Card Packs
              </h3>
              <p className="text-xs text-slate-300">
                Rip open multi-card packs for Rare & Legendary pulls — duplicates automatically upgrade card levels!
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {cardPacks.map((pack) => (
                <div
                  key={pack.id}
                  className={`flex flex-col justify-between rounded-3xl border-2 bg-gradient-to-br p-5 shadow-xl transition hover:-translate-y-1 ${pack.gradient} ${pack.accent}`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-yellow-200">
                        {pack.tier} Pack
                      </span>
                      <span className="text-[10px] font-black uppercase text-white/85">
                        {pack.pullCount} Pulls
                      </span>
                    </div>
                    <h4 className="mt-2.5 font-display text-xl font-black text-white">{pack.name}</h4>
                    <p className="mt-1 text-xs font-semibold text-white/85">{pack.desc}</p>
                    {pack.id === 'pack_golden_bench' && (
                      <div className="mt-2 inline-flex rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-black text-yellow-300">
                        Pity: Guaranteed Legend in {goldenPityLeft} pack{goldenPityLeft === 1 ? '' : 's'}
                      </div>
                    )}
                  </div>
                  <button
                    disabled={packBusyId === pack.id}
                    onClick={() => handleOpenPack(pack)}
                    className="mt-4 w-full rounded-2xl bg-yellow-300 py-2.5 font-display text-sm font-black text-purple-950 shadow-lg transition hover:bg-yellow-200 active:scale-95 disabled:opacity-60"
                  >
                    {packBusyId === pack.id
                      ? 'Opening Pack...'
                      : profile?.infiniteCoins
                        ? 'Open Pack (FREE ∞)'
                        : `Open Pack (${pack.price}c)`}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ==================== MYSTERY CHALK BOX CRATE ==================== */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-cyan-300/60 bg-gradient-to-r from-cyan-900/70 via-indigo-950/85 to-purple-900/70 p-4 shadow-xl sm:p-5">
          <div className="flex items-center gap-3.5">
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-cyan-400/20 text-cyan-200 ${crateBusy ? 'animate-bounce' : ''}`}>
              <Package className="h-8 w-8" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300">Shop Crate</div>
              <h3 className="font-display text-xl font-black text-white">Mystery Chalk Box</h3>
              <p className="text-xs text-slate-200/85">Win random cosmetics, themes, card level-ups, or up to 700 Chalk Coins!</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <button
              disabled={crateBusy}
              onClick={handleOpenCrate}
              className="rounded-2xl bg-gradient-to-r from-cyan-300 via-sky-400 to-amber-300 px-5 py-2.5 font-display text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-95 disabled:opacity-60"
            >
              {crateBusy ? 'Opening...' : profile?.infiniteCoins ? 'Open Box (FREE ∞)' : `Open Box (${mysteryBoxPrice}c)`}
            </button>
            {crateReward && (
              <div className="animate-pop-in rounded-xl border border-yellow-300/70 bg-slate-950/85 px-3 py-1.5 text-right text-xs font-extrabold text-yellow-200">
                🎉 {crateReward.title} <span className="block text-[10px] font-semibold text-slate-300">{crateReward.desc}</span>
              </div>
            )}
          </div>
        </section>

        {/* ==================== SECRET LEGENDARY VAULT (GODARKO + SHREYAN PANDA) ==================== */}
        <section className="godarko-foil relative overflow-hidden rounded-3xl border-2 border-yellow-300 p-5 shadow-[0_0_50px_rgba(168,85,247,0.4)] sm:p-6">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_auto]">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-yellow-300/40 bg-purple-950/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-yellow-300">
                <Crown className="h-3.5 w-3.5" />
                Secret Legendary Vault
              </div>
              <h3 className="mt-2 font-display text-3xl font-black text-white drop-shadow sm:text-4xl">
                DOOMARKO <span className="text-yellow-300">&amp;</span>{' '}
                <span className="text-emerald-300">SHREYAN PANDA</span>
              </h3>
              <p className="mt-1 max-w-xl text-sm font-semibold text-purple-100/95">
                <strong>DOOMARKO (101 OVR):</strong> Cannot get out, hits every ball for 6, and takes wickets every ball bowling.
                <br />
                <strong>SHREYAN PANDA (99 OVR):</strong> Now available in the Store (or via Vault Code) — the <em>ONLY</em> bowler who can dismiss DOOMARKO!
              </p>

              <div className="mt-3 flex flex-wrap gap-2 text-xs font-extrabold">
                <span
                  className={`rounded-full px-3 py-1 ${
                    profile?.godarkoUnlocked
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-400/50'
                      : 'bg-black/45 text-amber-200 border border-amber-300/30'
                  }`}
                >
                  {profile?.godarkoUnlocked ? '✓ DOOMARKO Unlocked' : '🔒 DOOMARKO Locked'}
                </span>
                <span
                  className={`rounded-full px-3 py-1 ${
                    profile?.shreyanUnlocked
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-400/50'
                      : 'bg-black/45 text-emerald-200 border border-emerald-300/30'
                  }`}
                >
                  {profile?.shreyanUnlocked ? '✓ SHREYAN PANDA Unlocked' : '🔒 SHREYAN PANDA Locked'}
                </span>
                <span
                  className={`rounded-full px-3 py-1 ${
                    profile?.infiniteCoins
                      ? 'bg-yellow-300 text-purple-950 border border-yellow-200'
                      : 'bg-black/45 text-yellow-200 border border-yellow-300/30'
                  }`}
                >
                  {profile?.infiniteCoins ? '∞ Infinite Coins Active' : '🔒 ∞ Coins Vault'}
                </span>
                <span
                  className={`rounded-full px-3 py-1 ${
                    (profile?.wins || 0) >= 500
                      ? 'bg-amber-300 text-slate-950 border border-amber-200'
                      : 'bg-black/45 text-amber-200 border border-amber-300/30'
                  }`}
                >
                  {(profile?.wins || 0) >= 500 ? '👑 Max RP Active' : '🔒 Max RP Vault'}
                </span>
              </div>

              <form onSubmit={handleRedeem} className="mt-4 flex flex-col gap-2 sm:max-w-md sm:flex-row">
                <div className="relative flex-1">
                  <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-yellow-300" />
                  <input
                    type="text"
                    value={vaultCode}
                    onChange={(e) => setVaultCode(e.target.value.toUpperCase())}
                    placeholder="Enter Secret Code (Legends / ∞ / RP)..."
                    className="w-full rounded-xl border-2 border-yellow-300/70 bg-slate-950/85 py-2.5 pl-9 pr-3 font-mono text-sm font-bold tracking-widest text-yellow-200 placeholder:text-slate-400 outline-none focus:border-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={vaultBusy || !vaultCode.trim()}
                  className="rounded-xl bg-yellow-300 px-5 py-2.5 font-display text-sm font-black text-purple-950 shadow-lg transition hover:bg-yellow-200 disabled:opacity-50"
                >
                  {vaultBusy ? 'Verifying...' : 'Unlock Vault'}
                </button>
              </form>
              <p className="mt-2 text-[10px] font-semibold text-yellow-100/75">
                Codes are verified strictly server-side with anti-tamper protection.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <div className="w-52 sm:w-56">
                <PlayerCard
                  compact
                  card={
                    godarkoCard || {
                      id: 'card_godarko',
                      name: 'DOOMARKO',
                      nickname: 'Invincible Legend',
                      role: 'Legend',
                      rarity: 'Legendary',
                      bowlingStyle: 'all',
                      batting: 101,
                      bowling: 101,
                      fielding: 101,
                      overall: 101,
                      specialAbility: 'Always 6 / Always W',
                      isGodarko: true,
                      avatarConfig: { skin: '#e8bc8a', hair: '#3b0764', jersey: '#4c1d95', accent: '#facc15', style: 'royal' },
                    }
                  }
                  owned={Boolean(profile?.godarkoUnlocked)}
                />
              </div>
              <div className="w-52 sm:w-56">
                <PlayerCard
                  compact
                  card={
                    shreyanCard || {
                      id: 'card_shreyan_legend',
                      name: 'SHREYAN PANDA',
                      nickname: 'DOOMARKO Slayer',
                      role: 'Legend',
                      rarity: 'Legendary',
                      bowlingStyle: 'all',
                      batting: 99,
                      bowling: 99,
                      fielding: 99,
                      overall: 99,
                      shopPrice: 6500,
                      specialAbility: 'Can Out DOOMARKO',
                      isShreyanLegend: true,
                      avatarConfig: { skin: '#d1925c', hair: '#0f172a', jersey: '#065f46', accent: '#facc15', style: 'fade', accessory: 'crown' },
                    }
                  }
                  owned={Boolean(profile?.shreyanUnlocked || ownedCards.has('card_shreyan_legend'))}
                  actionLabel={
                    profile?.shreyanUnlocked || ownedCards.has('card_shreyan_legend')
                      ? 'Owned ✓'
                      : profile?.infiniteCoins
                        ? 'Claim Free (∞)'
                        : 'Buy (6500c)'
                  }
                  onAction={
                    profile?.shreyanUnlocked || ownedCards.has('card_shreyan_legend')
                      ? undefined
                      : async () => {
                          try {
                            await onBuyCard?.('card_shreyan_legend');
                            showToast('Unlocked 99 OVR SHREYAN PANDA! Added to your XI!', 'godarko');
                          } catch (err) {
                            showToast(err.message, 'error');
                          }
                        }
                  }
                />
              </div>
            </div>
          </div>
        </section>

        {/* ==================== SHOP CARD SEARCH & HIDE OWNED ==================== */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/35 p-3">
          <input
            type="text"
            value={cardSearch}
            onChange={(e) => setCardSearch(e.target.value)}
            placeholder="Search player, role, pace or spin..."
            className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white outline-none focus:border-amber-400 sm:max-w-xs"
          />
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-200">
            <input
              type="checkbox"
              checked={hideOwned}
              onChange={(e) => setHideOwned(e.target.checked)}
              className="h-4 w-4 accent-amber-400"
            />
            Unowned Only
          </label>
        </div>

        {/* ==================== MARVEL EDITION SPECIALISTS ==================== */}
        {marvelCards.length > 0 && (
          <section className="space-y-3 rounded-3xl border-2 border-red-400/80 bg-gradient-to-br from-slate-950/92 via-red-950/80 to-blue-950/80 p-4 shadow-[0_0_38px_rgba(239,68,68,0.28)] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/50 bg-red-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] text-white shadow">
                  <Sparkles className="h-3 w-3 text-yellow-200" />
                  Marvel Edition • Limited
                </span>
                <h3 className="mt-1 font-display text-2xl font-black text-white sm:text-3xl">
                  Marvel Superhero Specialists
                </h3>
                <p className="text-xs text-slate-100/85">
                  Custom hero card art rated <strong>92–95 OVR</strong> — each hero is a pure <strong>Batsman</strong> or <strong>Bowler</strong> specialist!
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-black uppercase">
                <span className="rounded-full bg-amber-400/25 px-2.5 py-1 text-amber-200">4 Batters</span>
                <span className="rounded-full bg-sky-500/25 px-2.5 py-1 text-sky-200">2 Pacers</span>
                <span className="rounded-full bg-pink-500/25 px-2.5 py-1 text-pink-200">2 Spinners</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {marvelCards.map((card) => {
                const owned = ownedCards.has(card.id);
                return (
                  <PlayerCard
                    key={card.id}
                    card={card}
                    compact
                    owned={owned}
                    actionLabel={
                      owned
                        ? 'Owned ✓'
                        : chalkDust >= 100 && onRedeemDust
                          ? 'Craft (100 Dust)'
                          : profile?.infiniteCoins
                            ? 'Claim Free (∞)'
                            : `Buy (${card.shopPrice} Coins)`
                    }
                    onAction={
                      owned
                        ? undefined
                        : async () => {
                            try {
                              if (chalkDust >= 100 && onRedeemDust) {
                                await onRedeemDust(card.id);
                                showToast(`Crafted MARVEL ${card.name}!`, 'godarko');
                              } else {
                                await onBuyCard?.(card.id);
                                showToast(`Unlocked MARVEL ${card.name}! Added to your XI!`, 'godarko');
                              }
                            } catch (err) {
                              showToast(err.message, 'error');
                            }
                          }
                    }
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== HAPPY NEW YEAR 2027 EDITION ==================== */}
        {newYearCards.length > 0 && (
          <section className="space-y-3 rounded-3xl border-2 border-yellow-300/70 bg-gradient-to-br from-slate-950/90 via-indigo-950/85 to-amber-900/55 p-4 shadow-[0_0_36px_rgba(253,224,71,0.2)] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full border border-yellow-300/60 bg-yellow-300/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] text-yellow-200">
                  <Sparkles className="h-3 w-3" />
                  Limited Edition • 2027
                </span>
                <h3 className="mt-1 font-display text-2xl font-black text-white sm:text-3xl">
                  Happy New Year Edition
                </h3>
                <p className="text-xs text-amber-100/85">
                  Specialists rated <strong>90–95 OVR</strong> with elite fielding (<strong>94–96 FLD</strong>) — pure <strong>Batters</strong>, <strong>Pace</strong> &amp; <strong>Spin</strong> Bowlers!
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-black uppercase">
                <span className="rounded-full bg-amber-400/25 px-2.5 py-1 text-amber-200">4 Batters</span>
                <span className="rounded-full bg-orange-500/25 px-2.5 py-1 text-orange-200">2 Pacers</span>
                <span className="rounded-full bg-purple-500/25 px-2.5 py-1 text-purple-200">2 Spinners</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {newYearCards.map((card) => {
                const owned = ownedCards.has(card.id);
                return (
                  <PlayerCard
                    key={card.id}
                    card={card}
                    compact
                    owned={owned}
                    actionLabel={
                      owned
                        ? 'Owned ✓'
                        : chalkDust >= 100 && onRedeemDust
                          ? 'Craft (100 Dust)'
                          : profile?.infiniteCoins
                            ? 'Claim Free (∞)'
                            : `Buy (${card.shopPrice} Coins)`
                    }
                    onAction={
                      owned
                        ? undefined
                        : async () => {
                            try {
                              if (chalkDust >= 100 && onRedeemDust) {
                                await onRedeemDust(card.id);
                                showToast(`Crafted NY '27 ${card.name}!`, 'godarko');
                              } else {
                                await onBuyCard?.(card.id);
                                showToast(`Unlocked NY '27 ${card.name}! Added to your XI!`, 'godarko');
                              }
                            } catch (err) {
                              showToast(err.message, 'error');
                            }
                          }
                    }
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== COIN-EARNABLE LEGENDARY STARS ==================== */}
        {coinLegends.length > 0 && (
          <section className="space-y-3">
            <div>
              <h3 className="font-display text-2xl font-extrabold text-amber-300">
                Legendary Classroom Stars
              </h3>
              <p className="text-xs text-slate-300">
                Unlock elite Legends with Chalk Coins. Using a player's Legendary card locks their Rare card out of your XI.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {coinLegends.map((card) => {
                const owned = ownedCards.has(card.id) || (card.isShreyanLegend && profile?.shreyanUnlocked);
                return (
                  <PlayerCard
                    key={card.id}
                    card={card}
                    compact
                    owned={owned}
                    actionLabel={
                      owned
                        ? 'Owned ✓'
                        : chalkDust >= 100 && onRedeemDust
                          ? `Craft (100 Dust)`
                          : profile?.infiniteCoins
                            ? 'Claim Free (∞)'
                            : `Buy (${card.shopPrice} Coins)`
                    }
                    onAction={
                      owned
                        ? undefined
                        : async () => {
                            try {
                              if (chalkDust >= 100 && onRedeemDust) {
                                await onRedeemDust(card.id);
                                showToast(`Crafted Legendary ${card.name} with 100 Chalk Dust!`, 'godarko');
                              } else {
                                await onBuyCard?.(card.id);
                                showToast(`Unlocked Legendary ${card.name}! Added to your XI!`, 'godarko');
                              }
                            } catch (err) {
                              showToast(err.message, 'error');
                            }
                          }
                    }
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== RARE UPGRADE CARDS ==================== */}
        {rareCards.length > 0 && (
          <section className="space-y-3">
            <div>
              <h3 className="font-display text-2xl font-extrabold text-sky-300">
                Rare Classroom Cards
              </h3>
              <p className="text-xs text-slate-300">
                Upgrade Common classmates to boosted Rare cards with higher BAT, BOWL & FLD ratings!
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {rareCards.map((card) => {
                const owned = ownedCards.has(card.id);
                return (
                  <PlayerCard
                    key={card.id}
                    card={card}
                    compact
                    owned={owned}
                    actionLabel={
                      owned
                        ? 'Owned ✓'
                        : profile?.infiniteCoins
                          ? 'Claim Free (∞)'
                          : `Buy (${card.shopPrice} Coins)`
                    }
                    onAction={
                      owned
                        ? undefined
                        : async () => {
                            try {
                              await onBuyCard?.(card.id);
                              showToast(`Unlocked Rare ${card.name}!`, 'success');
                            } catch (err) {
                              showToast(err.message, 'error');
                            }
                          }
                    }
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* Category Filter */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                category === c.id ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Shop Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const isPack = item.category === 'card_pack';
            const owned = !isPack && (item.price === 0 || ownedItems.has(item.id));
            const isEquipped =
              (item.category === 'theme' && profile?.selectedTheme === item.metadata?.themeKey) ||
              (item.category === 'cosmetic' &&
                ((item.metadata?.subType === 'ball' && profile?.selectedBallSkin === item.metadata?.cosmeticKey) ||
                  (item.metadata?.subType !== 'ball' && (profile?.selectedBatSkin || profile?.selectedCosmetic) === item.metadata?.cosmeticKey))) ||
              (item.category === 'batting_ability' && profile?.equippedBatAbility === item.metadata?.effectKey) ||
              (item.category === 'bowling_ability' && profile?.equippedBowlAbility === item.metadata?.effectKey);

            const Icon =
              item.category === 'card_pack'
                ? Package
                : item.category === 'theme'
                  ? Palette
                  : item.category === 'batting_ability'
                    ? Zap
                    : item.category === 'bowling_ability'
                      ? Shield
                      : Sparkles;

            const isLegendaryCosmetic = item.rarity === 'Legendary' && item.category === 'cosmetic';
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                  isLegendaryCosmetic
                    ? 'bg-gradient-to-br from-orange-950/90 via-purple-950/85 to-slate-950/95 border-amber-300/80 shadow-[0_0_26px_rgba(249,115,22,0.3)] hover:border-yellow-200'
                    : 'glass-dark border-white/12 hover:border-amber-300/50'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-200">
                      {item.rarity}
                    </span>
                  </div>
                  <h4 className="mt-3 font-display text-lg font-bold text-white">{item.name}</h4>
                  <p className="mt-1 text-xs text-slate-300">{item.description}</p>
                  {item.category === 'theme' && Array.isArray(item.metadata?.swatch) && (
                    <div className="mt-2.5 flex items-center gap-1.5">
                      {item.metadata.swatch.map((hex, si) => (
                        <span
                          key={si}
                          className="h-5 w-5 rounded-full border border-white/40 shadow"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      <span className="ml-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Live 3D Palette
                      </span>
                    </div>
                  )}
                  {item.category === 'cosmetic' && (
                    <span className="mt-2 inline-block rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-200">
                      {item.metadata?.subType === 'ball' ? '⚾ Ball Skin' : '🏏 Bat Skin'}
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  {owned ? (
                    <button
                      onClick={() => {
                        if (item.category === 'theme') onEquipTheme(item.metadata.themeKey);
                        if (item.category === 'cosmetic') onEquipCosmetic(item.metadata.cosmeticKey, item.metadata.subType);
                        if (item.category === 'batting_ability') onEquipAbility('bat', item.metadata.effectKey);
                        if (item.category === 'bowling_ability') onEquipAbility('bowl', item.metadata.effectKey);
                      }}
                      className={`w-full rounded-xl py-2 text-xs font-extrabold uppercase transition ${
                        isEquipped
                          ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      }`}
                    >
                      {isEquipped ? 'Equipped ✓' : 'Equip'}
                    </button>
                  ) : (
                    <button
                      onClick={() => handlePurchase(item)}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
                        !profile?.infiniteCoins && (profile?.chalkCoins ?? 0) < item.price
                          ? 'border border-rose-400/40 bg-slate-800/80 text-slate-300 hover:bg-rose-950/60 hover:text-rose-200'
                          : 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 hover:brightness-110'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      {profile?.infiniteCoins ? 'Claim Free (∞)' : isPack ? `Open Pack (${item.price})` : `Buy (${item.price})`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>

    {/* Centered floating toast OUTSIDE backdrop-blur-md so it is ALWAYS dead-center on screen! */}
    {toast && (
      <div className="pointer-events-none fixed inset-0 z-[150] flex items-center justify-center p-4">
        <div
          className={`max-w-sm animate-pop-in rounded-2xl border-2 px-5 py-3.5 text-center text-sm font-extrabold shadow-[0_16px_50px_rgba(0,0,0,0.85)] ${
            toast.tone === 'godarko'
              ? 'godarko-foil border-yellow-300 text-yellow-100'
              : toast.tone === 'error'
                ? 'border-rose-400/90 bg-rose-950/95 text-rose-100'
                : 'border-emerald-400/90 bg-emerald-950/95 text-emerald-100'
          }`}
        >
          {toast.text}
        </div>
      </div>
    )}
    </>
  );
}
