import React from 'react';
import { Crown, Shield, Sparkles, Zap, Check } from 'lucide-react';
import { AvatarSvg } from './AvatarSvg.jsx';
import { POWER_UP_ICONS } from './PowerUpDock.jsx';
import { RARITY_COLORS } from '../data/constants.js';

const MARVEL_CARD_STYLES = {
  spider: 'bg-gradient-to-br from-red-700 via-rose-800 to-blue-900 border-red-300',
  ironman: 'bg-gradient-to-br from-red-800 via-amber-700 to-yellow-600 border-yellow-300',
  thor: 'bg-gradient-to-br from-slate-900 via-blue-900 to-sky-600 border-sky-300',
  hulk: 'bg-gradient-to-br from-emerald-800 via-green-700 to-purple-900 border-lime-300',
  scarlet: 'bg-gradient-to-br from-rose-950 via-red-800 to-fuchsia-900 border-pink-300',
  antman: 'bg-gradient-to-br from-slate-950 via-red-900 to-cyan-800 border-cyan-300',
  captain: 'bg-gradient-to-br from-blue-900 via-rose-700 to-amber-500 border-yellow-200',
  panther: 'bg-gradient-to-br from-zinc-950 via-indigo-950 to-purple-800 border-purple-300',
};

const MARVEL_GLOW_COLORS = {
  spider: 'rgba(239, 68, 68, 0.85)',
  ironman: 'rgba(250, 204, 21, 0.88)',
  thor: 'rgba(56, 189, 248, 0.88)',
  hulk: 'rgba(74, 222, 128, 0.86)',
  scarlet: 'rgba(244, 114, 182, 0.88)',
  antman: 'rgba(34, 211, 238, 0.85)',
  captain: 'rgba(253, 224, 71, 0.9)',
  panther: 'rgba(168, 85, 247, 0.9)',
};

function MarvelHeroBackdrop({ theme }) {
  if (!theme) return null;
  if (theme === 'spider') {
    return (
      <svg viewBox="0 0 200 260" className="pointer-events-none absolute inset-0 h-full w-full opacity-30" preserveAspectRatio="xMidYMid slice">
        <g stroke="#fff" strokeWidth="1.4" fill="none">
          <line x1="100" y1="0" x2="100" y2="260" />
          <line x1="0" y1="115" x2="200" y2="115" />
          <line x1="0" y1="0" x2="200" y2="230" />
          <line x1="200" y1="0" x2="0" y2="230" />
          <line x1="40" y1="0" x2="160" y2="260" />
          <line x1="160" y1="0" x2="40" y2="260" />
          <circle cx="100" cy="115" r="24" />
          <circle cx="100" cy="115" r="50" />
          <circle cx="100" cy="115" r="78" />
          <circle cx="100" cy="115" r="108" />
        </g>
      </svg>
    );
  }
  if (theme === 'ironman') {
    return (
      <svg viewBox="0 0 200 260" className="pointer-events-none absolute inset-0 h-full w-full opacity-35" preserveAspectRatio="xMidYMid slice">
        <circle cx="100" cy="108" r="52" fill="none" stroke="#67e8f9" strokeWidth="5" />
        <circle cx="100" cy="108" r="36" fill="#a5f3fc" fillOpacity="0.22" stroke="#e0f2fe" strokeWidth="2.5" />
        <polygon points="100,136 74,90 126,90" fill="none" stroke="#fde047" strokeWidth="2.5" />
        <path d="M0 30 L52 75 M200 30 L148 75 M0 215 L62 165 M200 215 L138 165" stroke="#fde047" strokeWidth="2" opacity="0.6" />
      </svg>
    );
  }
  if (theme === 'thor') {
    return (
      <svg viewBox="0 0 200 260" className="pointer-events-none absolute inset-0 h-full w-full opacity-40" preserveAspectRatio="xMidYMid slice">
        <path d="M46 0 L28 70 L56 76 L20 175 L76 88 L48 80 L84 0 Z" fill="#bae6fd" fillOpacity="0.35" />
        <path d="M168 0 L144 82 L172 90 L132 215 L192 98 L162 88 L194 0 Z" fill="#7dd3fc" fillOpacity="0.3" />
        <circle cx="100" cy="100" r="68" fill="none" stroke="#e0f2fe" strokeWidth="1.5" strokeDasharray="8 6" opacity="0.5" />
      </svg>
    );
  }
  if (theme === 'hulk') {
    return (
      <svg viewBox="0 0 200 260" className="pointer-events-none absolute inset-0 h-full w-full opacity-45" preserveAspectRatio="xMidYMid slice">
        {/* Gamma glow aura */}
        <circle cx="104" cy="118" r="68" fill="#4ade80" fillOpacity="0.18" />
        {/* Tilted Gamma Injection / Syringe across the card */}
        <g transform="translate(100 120) rotate(-36)">
          {/* Plunger handle & rod */}
          <rect x="-24" y="-102" width="48" height="8" rx="3" fill="#e2e8f0" />
          <rect x="-6" y="-94" width="12" height="36" fill="#cbd5e1" />
          {/* Finger flanges */}
          <rect x="-32" y="-58" width="64" height="7" rx="3" fill="#f1f5f9" />
          {/* Glass barrel */}
          <rect x="-20" y="-51" width="40" height="96" rx="6" fill="#052e16" fillOpacity="0.6" stroke="#dcfce7" strokeWidth="3" />
          {/* Glowing green Gamma serum liquid */}
          <rect x="-17" y="-10" width="34" height="52" rx="3" fill="#4ade80" fillOpacity="0.88" />
          <rect x="-17" y="-10" width="34" height="6" fill="#bef264" />
          {/* Bubbles inside serum */}
          <circle cx="-7" cy="12" r="3" fill="#ecfccb" />
          <circle cx="8" cy="24" r="2.2" fill="#ecfccb" />
          <circle cx="-2" cy="34" r="2.5" fill="#bef264" />
          {/* Measurement tick marks */}
          {[-38, -26, -14, -2, 10, 22, 34].map((y) => (
            <line key={y} x1="8" y1={y} x2="18" y2={y} stroke="#f0fdf4" strokeWidth="2" />
          ))}
          {/* Needle hub & sharp needle */}
          <rect x="-9" y="45" width="18" height="14" rx="2" fill="#94a3b8" />
          <line x1="0" y1="59" x2="0" y2="112" stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round" />
          {/* Dripping glowing gamma droplets */}
          <circle cx="0" cy="122" r="5" fill="#86efac" />
          <circle cx="-8" cy="108" r="2.5" fill="#4ade80" />
          <circle cx="10" cy="116" r="3" fill="#a3e635" />
        </g>
        {/* Subtle smash cracks */}
        <path d="M18 228 L52 198 L72 214 M182 32 L148 64 L162 84" stroke="#bef264" strokeWidth="2.5" fill="none" opacity="0.55" />
      </svg>
    );
  }
  if (theme === 'scarlet') {
    return (
      <svg viewBox="0 0 200 260" className="pointer-events-none absolute inset-0 h-full w-full opacity-45" preserveAspectRatio="xMidYMid slice">
        {/* Chaos magic aura */}
        <circle cx="100" cy="112" r="72" fill="#f43f5e" fillOpacity="0.2" />
        {/* Iconic Scarlet Witch headpiece / tiara crown */}
        <path
          d="M36 96 L56 42 L82 78 L100 18 L118 78 L144 42 L164 96 L140 88 L118 98 L100 66 L82 98 L60 88 Z"
          fill="#fb7185"
          fillOpacity="0.38"
          stroke="#fecdd3"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Flowing chaos magic tendrils */}
        <path d="M12 190 Q46 112 22 44 M188 190 Q154 112 178 44" stroke="#fb7185" strokeWidth="3.5" fill="none" opacity="0.7" />
        <path d="M24 230 Q100 148 176 230" stroke="#f472b6" strokeWidth="2.5" fill="none" opacity="0.7" />
        {/* Twin glowing chaos magic orbs */}
        <circle cx="28" cy="138" r="14" fill="#fb7185" fillOpacity="0.55" stroke="#fff" strokeWidth="1.5" />
        <circle cx="172" cy="138" r="14" fill="#fb7185" fillOpacity="0.55" stroke="#fff" strokeWidth="1.5" />
        <circle cx="100" cy="112" r="56" fill="none" stroke="#fda4af" strokeWidth="1.8" strokeDasharray="10 6" opacity="0.7" />
      </svg>
    );
  }
  if (theme === 'antman') {
    const ants = [
      { x: 34, y: 52, rot: 28, s: 1.05 },
      { x: 162, y: 66, rot: -135, s: 0.95 },
      { x: 26, y: 126, rot: 72, s: 0.85 },
      { x: 174, y: 138, rot: -64, s: 1.1 },
      { x: 48, y: 204, rot: 18, s: 1.0 },
      { x: 152, y: 214, rot: -26, s: 0.9 },
      { x: 98, y: 232, rot: 90, s: 0.78 },
      { x: 92, y: 34, rot: -15, s: 0.82 },
    ];
    return (
      <svg viewBox="0 0 200 260" className="pointer-events-none absolute inset-0 h-full w-full opacity-45" preserveAspectRatio="xMidYMid slice">
        {/* Subtle quantum rings behind the ants */}
        {[34, 62, 90].map((r) => (
          <circle key={r} cx="100" cy="116" r={r} fill="none" stroke={r === 62 ? '#22d3ee' : '#f87171'} strokeWidth="1.6" strokeDasharray="6 6" opacity="0.5" />
        ))}
        {/* March of detailed Ant silhouettes */}
        {ants.map((a, idx) => (
          <g key={idx} transform={`translate(${a.x} ${a.y}) rotate(${a.rot}) scale(${a.s})`}>
            {/* Legs */}
            <g stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round">
              <line x1="-10" y1="-5" x2="10" y2="-5" />
              <line x1="-12" y1="0" x2="12" y2="0" />
              <line x1="-10" y1="5" x2="10" y2="5" />
            </g>
            {/* Antennae */}
            <path d="M-2 -10 L-7 -18 M2 -10 L7 -18" stroke="#fca5a5" strokeWidth="1.3" fill="none" />
            {/* Head, thorax, abdomen */}
            <ellipse cx="0" cy="-9" rx="3.8" ry="3.5" fill="#09090b" stroke="#22d3ee" strokeWidth="0.9" />
            <ellipse cx="0" cy="-1" rx="3.2" ry="4.5" fill="#18181b" stroke="#f87171" strokeWidth="0.9" />
            <ellipse cx="0" cy="10" rx="5.2" ry="7.2" fill="#09090b" stroke="#22d3ee" strokeWidth="1" />
          </g>
        ))}
      </svg>
    );
  }
  if (theme === 'captain') {
    return (
      <svg viewBox="0 0 200 260" className="pointer-events-none absolute inset-0 h-full w-full opacity-35" preserveAspectRatio="xMidYMid slice">
        <polygon points="100,26 118,82 176,82 128,116 146,172 100,138 54,172 72,116 24,82 82,82" fill="#fde047" fillOpacity="0.28" stroke="#fef08a" strokeWidth="2" />
        <circle cx="100" cy="108" r="78" fill="none" stroke="#fef08a" strokeWidth="1.5" strokeDasharray="6 6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 260" className="pointer-events-none absolute inset-0 h-full w-full opacity-50" preserveAspectRatio="xMidYMid slice">
      {/* Dramatic Black Panther mask silhouette */}
      <path
        d="M52 84 L46 28 L80 62 L100 56 L120 62 L154 28 L148 84 L160 128 L138 176 L100 198 L62 176 L40 128 Z"
        fill="#09090b"
        fillOpacity="0.82"
        stroke="#a855f7"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Wakandan geometric mask plates */}
      <path d="M100 56 L100 198 M58 92 L100 116 L142 92 M66 148 L100 132 L134 148" stroke="#c084fc" strokeWidth="1.5" opacity="0.55" fill="none" />
      {/* Glowing violet panther eyes */}
      <polygon points="62,106 90,118 82,126 60,116" fill="#e9d5ff" />
      <polygon points="138,106 110,118 118,126 140,116" fill="#e9d5ff" />
      {/* Silver tooth necklace arc */}
      <path d="M40 218 Q100 242 160 218" stroke="#e2e8f0" strokeWidth="2.2" fill="none" opacity="0.7" />
      {[-44, -26, -8, 8, 26, 44].map((dx) => (
        <polygon key={dx} points={`${100 + dx - 3},226 ${100 + dx + 3},226 ${100 + dx},242`} fill="#f8fafc" opacity="0.85" />
      ))}
      {/* Glowing vibranium claw slash marks */}
      <path d="M14 26 L44 128 M26 16 L54 122 M186 26 L156 128 M174 16 L146 122" stroke="#c084fc" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}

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
  const isMarvel = Boolean(card.isMarvelEdition);
  const rarityStyle = RARITY_COLORS[card.rarity] || RARITY_COLORS.Common;
  const rarityBg = isGod
    ? 'godarko-foil border-yellow-300 shadow-[0_0_28px_rgba(250,204,21,0.45)]'
    : isMarvel
      ? (MARVEL_CARD_STYLES[card.marvelTheme] || MARVEL_CARD_STYLES.ironman)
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
      style={isMarvel ? { '--marvel-glow': MARVEL_GLOW_COLORS[card.marvelTheme] || 'rgba(239,68,68,0.85)' } : undefined}
      className={`group relative overflow-hidden rounded-2xl border-2 p-3 transition-all duration-300 ${rarityBg} ${
        isMarvel ? 'marvel-glow-card' : ''
      } ${
        onClick ? 'cursor-pointer hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgba(0,0,0,0.5)]' : ''
      } ${selected ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-slate-950' : ''} ${
        !owned && !isGod ? 'opacity-85' : ''
      }`}
    >
      {/* Bespoke Marvel hero backdrop inside card */}
      {isMarvel && <MarvelHeroBackdrop theme={card.marvelTheme} />}
      {/* Foil diagonal sheen */}
      <div className="pointer-events-none absolute -inset-full rotate-12 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
      {/* Subtle top specular glass rim */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />

      {/* Top row: Overall + Rarity badge (strict min-w-0 so badges never overflow card edges!) */}
      <div className="relative z-10 flex items-start justify-between gap-1.5">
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
            isMarvel
              ? 'bg-red-600 text-white border border-white/60 shadow'
              : isGod || isNewYear
                ? 'bg-yellow-300 text-indigo-950'
                : rarityStyle.badge
          }`}>
            {(isGod || isNewYear || isMarvel) && <Sparkles className="h-2.5 w-2.5 shrink-0" />}
            <span className="truncate">{isMarvel ? 'MARVEL' : isNewYear ? "NY '27" : card.rarity}</span>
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
      <div className="relative z-10 my-2 flex justify-center">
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
      <div className="relative z-10 text-center">
        <h3 className={`truncate font-display text-base font-bold ${isGod ? 'text-yellow-200 drop-shadow' : 'text-white'}`}>
          {card.name}
        </h3>
        <p className="truncate text-[11px] font-medium text-slate-200/80">{card.nickname || card.role}</p>
      </div>

      {/* Stats */}
      <div className="relative z-10 mt-2.5 grid grid-cols-3 gap-1.5 text-center">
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
            className={`relative z-10 mt-2 flex items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${badgeCls}`}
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
          className={`relative z-10 mt-2.5 w-full rounded-xl py-1.5 text-xs font-extrabold uppercase tracking-wide transition ${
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
          className="relative z-10 mt-1.5 w-full rounded-xl border border-amber-300/50 bg-amber-400/20 py-1 text-[10px] font-black uppercase tracking-wide text-amber-200 transition hover:bg-amber-400/35"
        >
          {upgradeLabel}
        </button>
      )}
    </div>
  );
}
