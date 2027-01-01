import React from 'react';
import { Crown, Shield, Sparkles, Zap, Check } from 'lucide-react';
import { AvatarSvg } from './AvatarSvg.jsx';
import { POWER_UP_ICONS } from './PowerUpDock.jsx';
import { RARITY_COLORS } from '../data/constants.js';

export function PlayerCard({
  card,
  owned = true,
  selected = false,
  isCaptain = false,
  onClick,
  actionLabel,
  onAction,
  level = 1,
  upgradeLabel,
  onUpgrade,
  compact = false,
}) {
  const isGod = Boolean(card.isGodarko);
  const isShreyan = Boolean(card.isShreyanLegend);
  const isRishika = Boolean(card.isRishikaLegend || card.id === 'card_rishika_legend');
  const isNewYear = Boolean(card.isNewYearEdition);
  const rarityStyle = RARITY_COLORS[card.rarity] || RARITY_COLORS.Common;
  const rarityBg = isGod
    ? 'godarko-foil border-yellow-300 shadow-[0_0_28px_rgba(250,204,21,0.45)]'
    : isRishika
      ? 'bg-gradient-to-br from-fuchsia-700 via-rose-700 to-amber-500 border-yellow-200 shadow-[0_0_28px_rgba(244,114,182,0.55)]'
      : isNewYear
        ? 'bg-gradient-to-br from-slate-950 via-indigo-950 to-amber-700 border-yellow-300 shadow-[0_0_26px_rgba(253,224,71,0.45)]'
        : isShreyan
          ? 'bg-gradient-to-br from-emerald-800 via-teal-900 to-amber-700 border-emerald-300 shadow-[0_0_26px_rgba(52,211,153,0.45)]'
          : `card-rarity-${card.rarity.toLowerCase()} ${rarityStyle.border} ${rarityStyle.glow}`;

  return (
    <div
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl border-2 p-3 transition-all duration-300 ${rarityBg} ${
        onClick ? 'cursor-pointer hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgba(0,0,0,0.5)]' : ''
      } ${selected ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-slate-950' : ''} ${
        !owned && !isGod ? 'opacity-85' : ''
      }`}
    >
      {/* Foil diagonal sheen */}
      <div className="pointer-events-none absolute -inset-full rotate-12 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
      {/* Subtle top specular glass rim */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />

      {/* Top row: Overall + Rarity badge (strict min-w-0 so badges never overflow card edges!) */}
      <div className="flex items-start justify-between gap-1.5">
        <div className="flex shrink-0 flex-col items-center rounded-xl bg-black/45 px-2 py-1 backdrop-blur-sm">
          <span className={`font-display text-xl font-bold leading-none sm:text-2xl ${isGod ? 'text-yellow-300' : 'text-white'}`}>
            {card.overall}
          </span>
          <span className="text-[8px] font-bold uppercase tracking-wider text-slate-300">OVR</span>
          {owned && !isGod && (
            <span className="mt-0.5 rounded bg-emerald-400/25 px-1 py-0.2 text-[7px] font-black uppercase text-emerald-200">
              Lv {level}{level >= 5 ? ' MAX' : ''}
            </span>
          )}
          {isCaptain && (
            <span className="mt-0.5 rounded bg-amber-300 px-1 py-0.2 text-[7px] font-black uppercase text-slate-950">
              ★ C
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-end gap-0.5">
          <span className={`inline-flex max-w-full items-center gap-0.5 truncate rounded-full px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide ${
            isGod || isNewYear ? 'bg-yellow-300 text-indigo-950' : rarityStyle.badge
          }`}>
            {(isGod || isNewYear) && <Sparkles className="h-2.5 w-2.5 shrink-0" />}
            <span className="truncate">{isNewYear ? "NY '27" : card.rarity}</span>
          </span>
          <span className="max-w-full truncate text-[9px] font-semibold uppercase tracking-wide text-slate-200/80">
            {card.role}
          </span>
          <span className={`rounded px-1.5 py-0.5 text-[8px] font-black uppercase ${
            isGod || card.bowlingStyle === 'all'
              ? 'bg-yellow-300/90 text-purple-950'
              : card.bowlingStyle === 'spin'
                ? 'bg-purple-500/35 text-purple-200'
                : 'bg-orange-500/35 text-orange-200'
          }`}>
            {isGod || card.bowlingStyle === 'all' ? 'ALL' : card.bowlingStyle === 'spin' ? 'SPIN' : 'PACE'}
          </span>
        </div>
      </div>

      {/* Avatar */}
      <div className="my-2 flex justify-center">
        <div className={`relative ${isGod ? 'animate-float-slow' : ''}`}>
          <AvatarSvg config={card.avatarConfig} gender={card.gender} isGodarko={isGod} size={compact ? 64 : 84} />
          {selected && (
            <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400 text-slate-950 shadow-lg">
              <Check className="h-4 w-4 stroke-[3]" />
            </span>
          )}
        </div>
      </div>

      {/* Name */}
      <div className="text-center">
        <h3 className={`truncate font-display text-base font-bold ${isGod ? 'text-yellow-200 drop-shadow' : 'text-white'}`}>
          {card.name}
        </h3>
        <p className="truncate text-[11px] font-medium text-slate-200/80">{card.nickname || card.role}</p>
      </div>

      {/* Stats */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
        <div className="rounded-lg bg-black/40 py-1">
          <div className="text-xs font-extrabold text-amber-300">{card.batting}</div>
          <div className="text-[9px] font-semibold uppercase text-slate-300">BAT</div>
        </div>
        <div className="rounded-lg bg-black/40 py-1">
          <div className="text-xs font-extrabold text-cyan-300">{card.bowling}</div>
          <div className="text-[9px] font-semibold uppercase text-slate-300">BOWL</div>
        </div>
        <div className="rounded-lg bg-black/40 py-1">
          <div className="text-xs font-extrabold text-emerald-300">{card.fielding}</div>
          <div className="text-[9px] font-semibold uppercase text-slate-300">FLD</div>
        </div>
      </div>

      {/* Built-in Signature Power-Up Ability (tier-matched to rarity!) */}
      {(() => {
        const sig = card.signaturePowerUp;
        const SigIcon = sig ? (POWER_UP_ICONS[sig.icon] || Zap) : Zap;
        const badgeCls = isGod || sig?.rarity === 'Legendary'
          ? 'bg-purple-950/80 text-yellow-200 border border-yellow-300/50'
          : sig?.rarity === 'Epic'
            ? 'bg-fuchsia-950/75 text-fuchsia-200 border border-fuchsia-400/40'
            : sig?.rarity === 'Rare'
              ? 'bg-sky-950/75 text-sky-200 border border-sky-400/40'
              : 'bg-black/40 text-slate-300 border border-white/10';
        return (
          <div
            title={sig ? `${sig.name} (${sig.rarity}): ${sig.desc}` : card.specialAbility}
            className={`mt-2 flex items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${badgeCls}`}
          >
            {isGod ? (
              <Sparkles className="h-3 w-3 shrink-0 text-yellow-300" />
            ) : (
              <SigIcon className="h-3 w-3 shrink-0" style={{ color: sig?.color || '#fbbf24' }} />
            )}
            <span className="truncate">{sig?.name || card.specialAbility}</span>
          </div>
        );
      })()}

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAction();
          }}
          className={`mt-2.5 w-full rounded-xl py-1.5 text-xs font-extrabold uppercase tracking-wide transition ${
            isGod
              ? 'bg-yellow-300 text-purple-950 hover:bg-yellow-200'
              : selected
                ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/50 hover:bg-emerald-500/40'
                : 'bg-white/15 text-white hover:bg-white/25'
          }`}
        >
          {actionLabel}
        </button>
      )}

      {owned && !isGod && onUpgrade && upgradeLabel && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onUpgrade();
          }}
          className="mt-1.5 w-full rounded-xl border border-amber-300/50 bg-amber-400/20 py-1 text-[10px] font-black uppercase tracking-wide text-amber-200 transition hover:bg-amber-400/35"
        >
          {upgradeLabel}
        </button>
      )}
    </div>
  );
}
