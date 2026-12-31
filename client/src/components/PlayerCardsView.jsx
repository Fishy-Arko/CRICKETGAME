import React, { useState } from 'react';
import { ArrowUpCircle, Coins, Crown, Lock, Users } from 'lucide-react';
import { PlayerCard } from './PlayerCard.jsx';
import { PlayerCareerModal } from './PlayerCareerModal.jsx';

export function PlayerCardsView({ profile, cards = [], onToggleTeamCard, onApplyPresetXI, onSetCaptain, onBuyCard, onUpgradeCard }) {
  const [filterGender, setFilterGender] = useState('All'); // All | M | F
  const [filterRarity, setFilterRarity] = useState('All');
  const [careerCard, setCareerCard] = useState(null);

  const ownedSet = new Set(profile?.ownedCardIds || []);
  const teamSet = new Set(profile?.activeTeamIds || []);

  // Track highest active rarity per playerGroup: Legendary (3) > Rare (2) > Common (1)
  const rarityRank = (r) => (r === 'Legendary' ? 3 : r === 'Rare' ? 2 : 1);
  const maxActiveRankByGroup = new Map();
  cards.forEach((c) => {
    if (!teamSet.has(c.id) || !c.playerGroup) return;
    const prev = maxActiveRankByGroup.get(c.playerGroup) || 0;
    if (rarityRank(c.rarity) > prev) maxActiveRankByGroup.set(c.playerGroup, rarityRank(c.rarity));
  });

  const filteredCards = cards.filter((c) => {
    if (filterGender !== 'All' && !c.isGodarko && !c.isShreyanLegend && c.gender !== filterGender) return false;
    if (filterRarity !== 'All' && c.rarity !== filterRarity) return false;
    return true;
  });

  const boysCount = cards.filter((c) => !c.isGodarko && !c.isShreyanLegend && !c.isStarterLegend && !c.isRareVariant && c.gender === 'M').length;
  const girlsCount = cards.filter((c) => !c.isGodarko && !c.isShreyanLegend && !c.isStarterLegend && !c.isRareVariant && c.gender === 'F').length;
  const legendsOwned = cards.filter((c) => c.rarity === 'Legendary' && (ownedSet.has(c.id) || (c.isGodarko && profile?.godarkoUnlocked) || (c.isShreyanLegend && profile?.shreyanUnlocked))).length;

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
              {boysCount} Boys + {girlsCount} Girls + {legendsOwned} Legends • Pick up to 11 ({teamSet.size}/11 selected). Using a Legendary card locks its Rare/Common version.
            </p>
          </div>
          {profile?.godarkoUnlocked && (
            <span className="godarko-foil inline-flex items-center gap-1.5 rounded-full border border-yellow-300 px-3 py-1 text-xs font-black text-yellow-100">
              <Crown className="h-3.5 w-3.5 text-yellow-300" />
              DOOMARKO Ready in Squad
            </span>
          )}
        </div>

        {/* Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-full bg-white/5 p-1">
            {[
              { id: 'All', label: 'All Players' },
              { id: 'M', label: `Boys` },
              { id: 'F', label: `Girls (${girlsCount})` },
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
            const owned =
              ownedSet.has(card.id) ||
              (card.isGodarko && profile?.godarkoUnlocked) ||
              (card.isShreyanLegend && profile?.shreyanUnlocked);
            const selected = teamSet.has(card.id);
            const groupMaxRank = card.playerGroup ? (maxActiveRankByGroup.get(card.playerGroup) || 0) : 0;
            const blockedByHigher = groupMaxRank > rarityRank(card.rarity);
            const blockerLabel = groupMaxRank === 3 ? 'Legend in XI 🔒' : 'Rare in XI 🔒';

            let actionLabel = 'Locked';
            let onAction;
            if (owned) {
              if (blockedByHigher) {
                actionLabel = blockerLabel;
                onAction = undefined;
              } else {
                actionLabel = selected ? 'In XI ✓' : 'Add to XI';
                onAction = () => onToggleTeamCard(card.id);
              }
            } else if (card.shopPrice > 0) {
              actionLabel = profile?.infiniteCoins ? 'Claim Free (∞)' : `Buy ${card.shopPrice}c`;
              onAction = () => onBuyCard?.(card.id);
            }

            const cardLevel = Math.max(1, Math.min(5, Number(card.level || profile?.cardLevels?.[card.id] || 1)));
            const upgradeTables = {
              Legendary: [0, 800, 1500, 2400, 3500],
              Rare: [0, 550, 1050, 1700, 2500],
              Common: [0, 450, 850, 1350, 2000],
            };
            const upgradeCost = cardLevel >= 5 ? 0 : (upgradeTables[card.rarity] || upgradeTables.Common)[cardLevel];
            const upgradeLabel =
              owned && !card.isGodarko && cardLevel < 5
                ? profile?.infiniteCoins
                  ? `Upgrade Lv ${cardLevel + 1} (FREE ∞)`
                  : `Upgrade Lv ${cardLevel + 1} (${upgradeCost}c)`
                : undefined;

            return (
              <div key={card.id} className="relative">
                <PlayerCard
                  card={card}
                  owned={owned}
                  selected={selected}
                  isCaptain={profile?.captainId === card.id}
                  level={cardLevel}
                  onClick={() => setCareerCard(card)}
                  actionLabel={actionLabel}
                  onAction={onAction}
                  upgradeLabel={upgradeLabel}
                  onUpgrade={owned && !card.isGodarko && cardLevel < 5 && onUpgradeCard ? () => onUpgradeCard(card.id) : undefined}
                />
                {blockedByHigher && (
                  <div className="pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 rounded-xl border border-amber-300/60 bg-slate-950/90 px-2 py-1.5 text-center text-[10px] font-extrabold text-amber-200 shadow-lg">
                    <Lock className="mx-auto mb-0.5 h-3.5 w-3.5 text-amber-300" />
                    {groupMaxRank === 3 ? 'Legendary version active in XI' : 'Rare version active in XI'}
                  </div>
                )}
                {!owned && card.shopPrice > 0 && (
                  <div className="pointer-events-none absolute left-2 top-2 rounded-full bg-slate-950/85 px-2 py-0.5 text-[9px] font-black text-amber-300">
                    <Coins className="mr-0.5 inline h-2.5 w-2.5" />
                    {profile?.infiniteCoins ? 'FREE ∞' : card.shopPrice}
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
            ownedSet.has(careerCard.id) && onSetCaptain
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
