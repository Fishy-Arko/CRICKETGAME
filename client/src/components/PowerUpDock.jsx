import React, { useState } from 'react';
import {
  Clock,
  Crosshair,
  Crown,
  Flame,
  Gift,
  Lock,
  RotateCcw,
  Shield,
  Snowflake,
  Sparkles,
  Zap,
} from 'lucide-react';

export const POWER_UP_ICONS = {
  zap: Zap,
  flame: Flame,
  crosshair: Crosshair,
  sparkles: Sparkles,
  shield: Shield,
  'rotate-ccw': RotateCcw,
  snowflake: Snowflake,
  gift: Gift,
  clock: Clock,
  crown: Crown,
};

const RARITY_RING = {
  Common: 'border-slate-400/60',
  Rare: 'border-sky-300/80',
  Epic: 'border-fuchsia-300/85',
  Legendary: 'border-yellow-300',
};

/**
 * Responsive Hitwicket-inspired in-match Power-Up control dock.
 * Shows icons, hover/tap tooltip descriptions, remaining charges,
 * active glowing countdowns, cooldown badges, and locked states.
 */
export function PowerUpDock({
  catalog = [],
  inventory = {},
  activeList = [],
  cooldowns = {},
  actorRole = 'bat', // 'bat' | 'bowl'
  disabled = false,
  onActivate,
}) {
  const [inspectId, setInspectId] = useState(null);
  const activeMap = new Map((activeList || []).map((a) => [a.id, a]));
  const activeGroups = new Set(
    (activeList || [])
      .map((a) => catalog.find((c) => c.id === a.id)?.group)
      .filter((g) => g && g !== 'instant')
  );

  if (!catalog || catalog.length === 0) return null;

  const inspected = catalog.find((p) => p.id === inspectId) || null;

  return (
    <div className="mb-1 space-y-1">
      {/* Hover / Tap Tooltip Pill */}
      {inspected && (
        <div className="glass-dark mx-auto flex w-fit max-w-full items-center gap-2 rounded-xl border border-amber-300/40 px-3 py-1 text-[10px] text-slate-100 shadow-lg">
          <span className="font-black" style={{ color: inspected.color }}>
            {inspected.name}
          </span>
          <span className="hidden text-slate-300 sm:inline">• {inspected.desc}</span>
          <span className="text-slate-300 sm:hidden">• {inspected.shortDesc}</span>
          <span className="rounded bg-white/10 px-1.5 text-[9px] font-bold uppercase text-amber-200">
            {inspected.rarity}
          </span>
        </div>
      )}

      {/* Horizontal scrollable sleek Power-Up Strip */}
      <div className="glass-dark mx-auto flex w-full max-w-4xl items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/15 px-2 py-1.5 shadow-xl">
        <span className="shrink-0 px-1 text-[9px] font-black uppercase tracking-wider text-amber-300 hidden sm:inline">
          Power-Ups
        </span>

        {catalog.map((pu) => {
          const Icon = POWER_UP_ICONS[pu.icon] || Zap;
          const charges = Number(inventory?.[pu.id] || 0);
          const activeEntry = activeMap.get(pu.id);
          const cd = Number(cooldowns?.[pu.id] || 0);
          const wrongSide = pu.side === 'bat' && actorRole !== 'bat';
          const incompatible = !activeEntry && pu.group && pu.group !== 'instant' && activeGroups.has(pu.group);
          const locked = charges <= 0 || cd > 0 || wrongSide || incompatible;

          return (
            <button
              key={pu.id}
              type="button"
              disabled={disabled || (!activeEntry && locked)}
              onMouseEnter={() => setInspectId(pu.id)}
              onMouseLeave={() => setInspectId((prev) => (prev === pu.id ? null : prev))}
              onClick={() => {
                setInspectId(pu.id);
                if (!activeEntry && !locked && onActivate) {
                  onActivate(pu.id);
                }
              }}
              className={`relative flex shrink-0 flex-col items-center justify-center rounded-xl border-2 px-2 py-1 transition sm:min-w-[58px] ${
                activeEntry
                  ? 'animate-pulse-glow border-yellow-300 bg-gradient-to-b from-amber-500/35 to-purple-900/60 scale-105'
                  : locked
                    ? 'border-white/10 bg-black/45 opacity-55 cursor-not-allowed'
                    : `${RARITY_RING[pu.rarity] || 'border-white/25'} bg-white/10 hover:scale-105 hover:bg-white/20`
              }`}
              title={`${pu.name}: ${pu.desc}`}
            >
              <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" style={{ color: activeEntry ? '#fde047' : pu.color }} />
              <span className="mt-0.5 max-w-[56px] truncate text-[8px] font-black text-white">
                {pu.name.split(' ')[0]}
              </span>

              {/* Active duration countdown pill */}
              {activeEntry && (
                <span className="absolute -top-1.5 -right-1 rounded-full bg-yellow-300 px-1 text-[8px] font-black text-slate-950 shadow">
                  {activeEntry.singleUse ? 'ON' : `${activeEntry.remaining}b`}
                </span>
              )}

              {/* Cooldown pill */}
              {!activeEntry && cd > 0 && (
                <span className="absolute -top-1.5 -right-1 rounded-full bg-rose-600 px-1 text-[8px] font-black text-white shadow">
                  {cd}b
                </span>
              )}

              {/* Charge count badge */}
              {!activeEntry && cd === 0 && (
                <span
                  className={`absolute -top-1.5 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[8px] font-black shadow ${
                    charges > 0 ? 'bg-emerald-400 text-slate-950' : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {charges > 0 ? charges : <Lock className="h-2.5 w-2.5" />}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
