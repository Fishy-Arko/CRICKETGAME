import React, { useState } from 'react';
import { Crown, Lock, ShoppingBag, Users } from 'lucide-react';
import { PlayerCard } from './PlayerCard.jsx';
import { PlayerCareerModal } from './PlayerCareerModal.jsx';

export function PlayerCardsView({
  profile,
  cards = [],
  onToggleTeamCard,
  onApplyPresetXI,
  onSetCaptain,
  onUpgradeCard,
  onOpenShop,
}) {
  const [viewTab, setViewTab] = useState('xi'); // xi (Current 11) | owned (All Owned Players)
  const [filterGender, setFilterGender] = useState('All'); // All | M | F
  const [filterRarity, setFilterRarity] = useState('All');
  const [careerCard, setCareerCard] = useState(null);

  const ownedSet = new Set(profile?.ownedCardIds || []);
  const teamSet = new Set(profile?.activeTeamIds || []);

  // STRICTLY show ONLY the players the user owns! Unowned cards live in the Shop!
  const isCardOwned = (c) =>
    ownedSet.has(c.id) ||
    (c.isGodarko && profile?.godarkoUnlocked) ||
    (c.isShreyanLegend && profile?.shreyanUnlocked);

  const ownedCards = cards.filter(isCardOwned);
  const currentXI = ownedCards
    .filter((c) => teamSet.has(c.id))
    .sort((a, b) => (b.isGodarko ? 1 : 0) - (a.isGodarko ? 1 : 0) || b.overall - a.overall);
  const shopAvailableCount = cards.filter((c) => !isCardOwned(c) && !c.isGodarko && c.shopPrice > 0).length;

  // Track highest active rarity per playerGroup: Legendary (3) > Rare (2) > Common (1)
  const rarityRank = (r) => (r === 'Legendary' ? 3 : r === 'Rare' ? 2 : 1);
  const maxActiveRankByGroup = new Map();
  ownedCards.forEach((c) => {
    if (!teamSet.has(c.id) || !c.playerGroup) return;
    const prev = maxActiveRankByGroup.get(c.playerGroup) || 0;
    if (rarityRank(c.rarity) > prev) maxActiveRankByGroup.set(c.playerGroup, rarityRank(c.rarity));
  });

  const baseList = viewTab === 'xi' ? currentXI : ownedCards;
  const filteredCards = baseList
    .filter((c) => {
      if (viewTab === 'xi') return true;
      if (filterGender !== 'All' && !c.isGodarko && !c.isShreyanLegend && c.gender !== filterGender) return false;
      if (filterRarity !== 'All' && c.rarity !== filterRarity) return false;
      return true;
    })
    .sort((a, b) => (teamSet.has(b.id) ? 1 : 0) - (teamSet.has(a.id) ? 1 : 0) || b.overall - a.overall);

  const legendsOwned = ownedCards.filter((c) => c.rarity === 'Legendary').length;

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-slate-950/82 px-3 pb-24 pt-16 backdrop-blur-md sm:px-4 sm:pb-16 sm:pt-20">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-3xl font-extrabold text-white">
              <Users className="h-7 w-7 text-amber-300" />
              My Team
            </h2>
            <p className="text-xs text-slate-300">
              Showing only players you own ({ownedCards.length} Owned • {legendsOwned} Legends • {currentXI.length}/11 in Current XI).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {profile?.godarkoUnlocked && (
              <span className="godarko-foil inline-flex items-center gap-1.5 rounded-full border border-yellow-300 px-3 py-1 text-xs font-black text-yellow-100">
                <Crown className="h-3.5 w-3.5 text-yellow-300" />
                DOOMARKO Ready
              </span>
            )}
            {onOpenShop && shopAvailableCount > 0 && (
              <button
                onClick={onOpenShop}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/20 px-3.5 py-1.5 text-xs font-black text-amber-200 transition hover:bg-amber-400/35"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                {shopAvailableCount} More in Shop →
              </button>
            )}
          </div>
        </div>

        {/* View Toggle: Current 11 vs All Owned Players */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5 rounded-2xl bg-white/10 p-1">
            <button
              onClick={() => setViewTab('xi')}
              className={`rounded-xl px-4 py-1.5 text-xs font-black transition ${
                viewTab === 'xi' ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow' : 'text-slate-200 hover:text-white'
              }`}
            >
              Current 11 ({currentXI.length}/11)
            </button>
            <button
              onClick={() => setViewTab('owned')}
              className={`rounded-xl px-4 py-1.5 text-xs font-black transition ${
                viewTab === 'owned' ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow' : 'text-slate-200 hover:text-white'
              }`}
            >
              All Owned ({ownedCards.length})
            </button>
          </div>

          {viewTab === 'owned' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1 rounded-full bg-white/5 p-1">
                {[
                  { id: 'All', label: 'All' },
                  { id: 'M', label: 'Boys' },
                  { id: 'F', label: 'Girls' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilterGender(f.id)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      filterGender === f.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-1">
                {['All', 'Common', 'Rare', 'Legendary'].map((r) => (
                  <button
                    key={r}
                    onClick={() => setFilterRarity(r)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      filterRarity === r ? 'bg-white text-slate-950' : 'bg-white/10 text-slate-300 hover:bg-white/20'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Squad Balance & Average OVR Bar (Current 11) */}
        {currentXI.length > 0 && (() => {
          const avg = (k) => Math.round(currentXI.reduce((sum, c) => sum + (Number(c[k]) || 0), 0) / currentXI.length);
          const paceCt = currentXI.filter((c) => c.bowlingStyle === 'pace' || c.bowlingStyle === 'all').length;
          const spinCt = currentXI.filter((c) => c.bowlingStyle === 'spin' || c.bowlingStyle === 'all').length;
          const girlsCt = currentXI.filter((c) => c.gender === 'F').length;
          return (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/30 bg-black/40 px-3.5 py-2.5 text-[11px] font-bold">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-amber-300">OVR <strong className="text-white">{avg('overall')}</strong></span>
                <span className="text-amber-200">BAT <strong className="text-white">{avg('batting')}</strong></span>
                <span className="text-cyan-300">BOWL <strong className="text-white">{avg('bowling')}</strong></span>
                <span className="text-emerald-300">FLD <strong className="text-white">{avg('fielding')}</strong></span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[10px]">
                <span className="rounded bg-orange-500/25 px-2 py-0.5 text-orange-200">Pace: {paceCt}</span>
                <span className="rounded bg-purple-500/25 px-2 py-0.5 text-purple-200">Spin: {spinCt}</span>
                <span className="rounded bg-pink-500/25 px-2 py-0.5 text-pink-200">Girls: {girlsCt}</span>
                {spinCt === 0 && (
                  <span className="rounded bg-rose-500/30 px-2 py-0.5 text-rose-200">⚠ No Spinner!</span>
                )}
              </div>
            </div>
          );
        })()}

        {/* Smart Auto-Pick XI Presets */}
        {onApplyPresetXI && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[10px] font-black uppercase tracking-wider text-amber-300">Auto-Pick:</span>
            {[
              { id: 'best', label: '★ Best XI' },
              { id: 'pace', label: 'Pace Attack' },
              { id: 'spin', label: 'Spin Web' },
              { id: 'girls', label: 'All Girls XI' },
            ].map((pr) => (
              <button
                key={pr.id}
                onClick={() => onApplyPresetXI(pr.id)}
                className="rounded-lg border border-amber-300/35 bg-amber-400/10 px-2.5 py-1 text-[10px] font-extrabold text-amber-200 transition hover:bg-amber-400/25"
              >
                {pr.label}
              </button>
            ))}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredCards.map((card) => {
            const selected = teamSet.has(card.id);
            const groupMaxRank = card.playerGroup ? (maxActiveRankByGroup.get(card.playerGroup) || 0) : 0;
            const blockedByHigher = groupMaxRank > rarityRank(card.rarity);
            const blockerLabel = groupMaxRank === 3 ? 'Legend in XI 🔒' : 'Rare in XI 🔒';

            let actionLabel = selected ? 'In XI ✓' : 'Add to XI';
            let onAction = () => onToggleTeamCard(card.id);
            if (blockedByHigher) {
              actionLabel = blockerLabel;
              onAction = undefined;
            }

            const cardLevel = Math.max(1, Math.min(5, Number(card.level || profile?.cardLevels?.[card.id] || 1)));
            const upgradeTables = {
              Legendary: [0, 800, 1500, 2400, 3500],
              Rare: [0, 550, 1050, 1700, 2500],
              Common: [0, 450, 850, 1350, 2000],
            };
            const upgradeCost = cardLevel >= 5 ? 0 : (upgradeTables[card.rarity] || upgradeTables.Common)[cardLevel];
            const upgradeLabel =
              !card.isGodarko && cardLevel < 5
                ? profile?.infiniteCoins
                  ? `Upgrade Lv ${cardLevel + 1} (FREE ∞)`
                  : `Upgrade Lv ${cardLevel + 1} (${upgradeCost}c)`
                : undefined;

            return (
              <div key={card.id} className="relative">
                <PlayerCard
                  card={card}
                  owned
                  selected={selected}
                  isCaptain={profile?.captainId === card.id}
                  level={cardLevel}
                  onClick={() => setCareerCard(card)}
                  actionLabel={actionLabel}
                  onAction={onAction}
                  upgradeLabel={upgradeLabel}
                  onUpgrade={!card.isGodarko && cardLevel < 5 && onUpgradeCard ? () => onUpgradeCard(card.id) : undefined}
                />
                {blockedByHigher && (
                  <div className="pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 rounded-xl border border-amber-300/60 bg-slate-950/90 px-2 py-1.5 text-center text-[10px] font-extrabold text-amber-200 shadow-lg">
                    <Lock className="mx-auto mb-0.5 h-3.5 w-3.5 text-amber-300" />
                    {groupMaxRank === 3 ? 'Legendary version active in XI' : 'Rare version active in XI'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {careerCard && (
        <PlayerCareerModal
          card={careerCard}
          stats={profile?.careerStats?.[careerCard.id]}
          isCaptain={profile?.captainId === careerCard.id}
          onSetCaptain={
            onSetCaptain
              ? (id) => {
                  onSetCaptain(id);
                  setCareerCard(null);
                }
              : undefined
          }
          onClose={() => setCareerCard(null)}
        />
      )}
    </div>
  );
}
