import React from 'react';
import {
  Clock,
  CloudLightning,
  Crosshair,
  Crown,
  Flame,
  Gift,
  Lock,
  Rocket,
  RotateCcw,
  Shield,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';

export const POWER_UP_ICONS = {
  zap: Zap,
  flame: Flame,
  crosshair: Crosshair,
  sparkles: Sparkles,
  shield: Shield,
  'shield-check': ShieldCheck,
  'rotate-ccw': RotateCcw,
  snowflake: Snowflake,
  gift: Gift,
  clock: Clock,
  crown: Crown,
  rocket: Rocket,
  target: Target,
  'cloud-lightning': CloudLightning,
};

const RARITY_STYLES = {
  Common: 'border-slate-400/50 bg-slate-900/75',
  Rare: 'border-sky-300/75 bg-gradient-to-r from-sky-950/90 via-slate-900/85 to-sky-950/90',
  Epic: 'border-fuchsia-300/80 bg-gradient-to-r from-purple-950/90 via-slate-900/85 to-fuchsia-950/90',
  Legendary: 'border-yellow-300 godarko-foil',
};

/**
 * Displays the active player's OWN built-in Signature Ability (1 free use per card per innings!).
 * Common cards bring low-tier utility, Rare/Epic bring solid tactical boosts,
 * and Legendary cards bring the strongest game-changing abilities.
 */
export function PowerUpDock({
  catalog = [],
  actorCard = null,
  usedByCard = {},
  activeList = [],
  cooldowns = {},
  actorRole = 'bat', // 'bat' | 'bowl'
  disabled = false,
  onActivate,
}) {
  if (!actorCard) return null;

  const pu =
    actorCard.signaturePowerUp ||
    catalog.find((p) => p.id === actorCard.signaturePowerUpId) ||
    null;

  if (!pu) return null;

  const Icon = POWER_UP_ICONS[pu.icon] || Zap;
  const cardKey = actorCard.id || actorCard.cardId;
  const alreadyUsed = Boolean(usedByCard?.[cardKey]);
  const activeEntry = (activeList || []).find((a) => a.id === pu.id) || null;
  const activeGroups = new Set(
    (activeList || [])
      .map((a) => catalog.find((c) => c.id === a.id)?.group)
      .filter((g) => g && g !== 'instant')
  );
  const cd = Number(cooldowns?.[pu.id] || 0);
  const wrongSide = pu.side === 'bat' && actorRole !== 'bat';
  const incompatible = !activeEntry && pu.group && pu.group !== 'instant' && activeGroups.has(pu.group);
  const locked = alreadyUsed || cd > 0 || wrongSide || incompatible;

  const statusText = activeEntry
    ? activeEntry.singleUse
      ? 'ACTIVE • ON'
      : `ACTIVE • ${activeEntry.remaining}b`
    : alreadyUsed
      ? 'USED THIS INN'
      : wrongSide
        ? 'BAT ONLY'
        : cd > 0
          ? `COOL ${cd}b`
          : incompatible
            ? 'STACKED'
            : 'ACTIVATE • FREE';

  return (
    <div className="mb-0.5 flex justify-center">
      <button
        type="button"
        disabled={disabled || (!activeEntry && locked)}
        onClick={() => {
          if (!activeEntry && !locked && onActivate) {
            onActivate(pu.id);
          }
        }}
        title={`${actorCard.name} — ${pu.name}: ${pu.desc}`}
        className={`mx-auto flex w-full max-w-xl items-center justify-between gap-2 rounded-xl border px-2.5 py-1 text-left shadow-lg transition ${
          activeEntry
            ? 'animate-pulse-glow border-yellow-300 bg-gradient-to-r from-amber-500/40 via-purple-900/75 to-amber-500/40'
            : locked
              ? 'cursor-not-allowed border-white/15 bg-black/55 opacity-65'
              : `${RARITY_STYLES[pu.rarity] || RARITY_STYLES.Common} hover:scale-[1.01] hover:brightness-110`
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-black/40">
            <Icon className="h-4.5 w-4.5" style={{ color: activeEntry ? '#fde047' : pu.color }} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-display text-xs font-black text-white sm:text-sm">
                {pu.name}
              </span>
              <span className="shrink-0 rounded bg-black/45 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-amber-200">
                {pu.rarity}
              </span>
            </div>
            <div className="truncate text-[9px] font-semibold text-slate-200/90 sm:text-[10px]">
              {actorCard.name} • {pu.shortDesc}
            </div>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[9px] font-black uppercase tracking-wider shadow sm:text-[10px] ${
            activeEntry
              ? 'bg-yellow-300 text-slate-950'
              : locked
                ? 'bg-white/10 text-slate-300'
                : 'bg-emerald-400 text-slate-950'
          }`}
        >
          {locked && !activeEntry && <Lock className="h-3 w-3" />}
          {statusText}
        </span>
      </button>
    </div>
  );
}
