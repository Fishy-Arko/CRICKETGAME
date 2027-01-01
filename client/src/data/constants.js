// UI metadata ONLY — zero secrets or unlock codes live in client code.

export const PACE_DELIVERIES = [
  { id: 'Inswing', label: 'Inswing', category: 'Pace', tip: 'Curls inward', color: '#ef4444' },
  { id: 'Outswing', label: 'Outswing', category: 'Pace', tip: 'Leaves edge', color: '#f97316' },
  { id: 'Bouncer', label: 'Bouncer', category: 'Pace', tip: 'Steep rise', color: '#eab308' },
  { id: 'Reverse Swing', label: 'Reverse Swing', category: 'Pace', tip: 'Late wicked tail', color: '#f43f5e' },
  { id: 'Yorker', label: 'Yorker', category: 'Pace', tip: 'Base of stumps', color: '#ec4899' },
];

export const SPIN_DELIVERIES = [
  { id: 'Googly', label: 'Googly', category: 'Spin', tip: 'Turns opposite', color: '#a855f7' },
  { id: 'Doosra', label: 'Doosra', category: 'Spin', tip: 'Drifts & rips away', color: '#8b5cf6' },
  { id: 'Leg Spin', label: 'Leg Spin', category: 'Spin', tip: 'Rips away', color: '#06b6d4' },
  { id: 'Off Spin', label: 'Off Spin', category: 'Spin', tip: 'Bites inward', color: '#3b82f6' },
];

export const DELIVERIES = [...PACE_DELIVERIES, ...SPIN_DELIVERIES];

export function getDeliveriesForStyle(bowlingStyle) {
  if (bowlingStyle === 'spin') return SPIN_DELIVERIES;
  if (bowlingStyle === 'all') return DELIVERIES;
  return PACE_DELIVERIES;
}

export const SHOTS = [
  { id: 'Defend', label: 'Defend', risk: 'SAFE', runs: '0–1', color: '#64748b', gradient: 'from-slate-600 to-slate-800' },
  { id: 'Single', label: 'Single', risk: 'LOW', runs: '1', color: '#22c55e', gradient: 'from-emerald-500 to-green-700' },
  { id: 'Double', label: 'Double', risk: 'MED', runs: '2', color: '#0ea5e9', gradient: 'from-sky-500 to-blue-700' },
  { id: 'Four', label: 'Four', risk: 'HIGH', runs: '4', color: '#f59e0b', gradient: 'from-amber-400 to-orange-600' },
  { id: 'Six', label: 'Six', risk: '6 / 0 / OUT', runs: '6', color: '#d946ef', gradient: 'from-fuchsia-500 to-purple-700' },
];

export const SHOT_DIRECTIONS = [
  { id: 'off', label: 'Off Side', arrow: '←', tip: 'Windows', keyHint: 'Q', color: '#38bdf8' },
  { id: 'straight', label: 'Straight', arrow: '↑', tip: 'Down pitch', keyHint: 'W', color: '#facc15' },
  { id: 'leg', label: 'Leg Side', arrow: '→', tip: 'Door side', keyHint: 'E', color: '#f472b6' },
];

export const DIFFICULTIES = [
  { id: 'Easy', label: 'Easy', desc: 'Casual classroom warmup' },
  { id: 'Medium', label: 'Medium', desc: 'Balanced tactical play' },
  { id: 'Hard', label: 'Hard', desc: 'Reads habits & counters' },
  { id: 'Legendary', label: 'Legendary', desc: 'Ruthless mind-game AI' },
];

export const CLASSROOM_THEMES = {
  classic_green: {
    name: 'Classic Sage Classroom',
    wall: '#dce6d5',
    wallAccent: '#9eb69b',
    floor: '#b88b5a',
    floorPlank: '#a47647',
    boardBg: '#1c4230',
    boardFrame: '#6b4226',
    ambient: '#fff5e6',
    ambientIntensity: 0.78,
    sunColor: '#fff1cc',
    sunIntensity: 1.35,
    skyColor: '#9ad0f5',
    fogColor: '#cedcc8',
  },
  golden_hour: {
    name: 'Golden Hour Recess',
    wall: '#f5dec2',
    wallAccent: '#d6a473',
    floor: '#a86b3a',
    floorPlank: '#8f562b',
    boardBg: '#1f3b2c',
    boardFrame: '#593016',
    ambient: '#ffd29d',
    ambientIntensity: 0.75,
    sunColor: '#ffb35c',
    sunIntensity: 1.7,
    skyColor: '#f59e6b',
    fogColor: '#e8c49a',
  },
  midnight_champions: {
    name: 'Night Study Arena',
    wall: '#2b3954',
    wallAccent: '#1c2538',
    floor: '#5f4b38',
    floorPlank: '#4d3b2b',
    boardBg: '#0f2922',
    boardFrame: '#3b2f26',
    ambient: '#9ec5fe',
    ambientIntensity: 0.55,
    sunColor: '#cfe2ff',
    sunIntensity: 1.15,
    skyColor: '#0f172a',
    fogColor: '#1e293b',
  },
  royal_godarko: {
    name: 'Royal Purple Hall',
    wall: '#321e54',
    wallAccent: '#4c1d95',
    floor: '#4a304d',
    floorPlank: '#3b243e',
    boardBg: '#1a0e36',
    boardFrame: '#d4a017',
    ambient: '#e9d5ff',
    ambientIntensity: 0.65,
    sunColor: '#fde047',
    sunIntensity: 1.45,
    skyColor: '#1e1033',
    fogColor: '#261442',
  },
  sakura_spring: {
    name: 'Sakura Spring Room',
    wall: '#fce7f3',
    wallAccent: '#f9a8d4',
    floor: '#c49a7c',
    floorPlank: '#b08466',
    boardBg: '#3b243e',
    boardFrame: '#831843',
    ambient: '#ffe4ef',
    ambientIntensity: 0.85,
    sunColor: '#fbcfe8',
    sunIntensity: 1.4,
    skyColor: '#fbcfe8',
    fogColor: '#f8d8e8',
  },
  arctic_lab: {
    name: 'Arctic Lab Arena',
    wall: '#dbeafe',
    wallAccent: '#93c5fd',
    floor: '#cbd5e1',
    floorPlank: '#94a3b8',
    boardBg: '#0f2942',
    boardFrame: '#0284c7',
    ambient: '#e0f2fe',
    ambientIntensity: 0.88,
    sunColor: '#ffffff',
    sunIntensity: 1.5,
    skyColor: '#bae6fd',
    fogColor: '#dbeafe',
  },
  cyber_neon: {
    name: 'Cyber Neon Classroom',
    wall: '#1e1b4b',
    wallAccent: '#312e81',
    floor: '#1f2937',
    floorPlank: '#111827',
    boardBg: '#042f2e',
    boardFrame: '#ec4899',
    ambient: '#a5f3fc',
    ambientIntensity: 0.55,
    sunColor: '#f472b6',
    sunIntensity: 1.35,
    skyColor: '#0c0a2a',
    fogColor: '#17153b',
  },
  forest_cabin: {
    name: 'Forest Cabin School',
    wall: '#8c6239',
    wallAccent: '#5c3d22',
    floor: '#6b4423',
    floorPlank: '#52331a',
    boardBg: '#143326',
    boardFrame: '#3f2612',
    ambient: '#fef3c7',
    ambientIntensity: 0.72,
    sunColor: '#d9f99d',
    sunIntensity: 1.35,
    skyColor: '#86efac',
    fogColor: '#5c4b36',
  },
  sunset_rooftop: {
    name: 'Sunset Rooftop Class',
    wall: '#fed7aa',
    wallAccent: '#fb923c',
    floor: '#9a5a3a',
    floorPlank: '#7c4328',
    boardBg: '#3b1d2e',
    boardFrame: '#b45309',
    ambient: '#ffedd5',
    ambientIntensity: 0.78,
    sunColor: '#fb7185',
    sunIntensity: 1.65,
    skyColor: '#fdba74',
    fogColor: '#f4b183',
  },
  emerald_stadium: {
    name: 'Emerald Stadium Hall',
    wall: '#065f46',
    wallAccent: '#047857',
    floor: '#14532d',
    floorPlank: '#166534',
    boardBg: '#052e16',
    boardFrame: '#facc15',
    ambient: '#d1fae5',
    ambientIntensity: 0.76,
    sunColor: '#fef08a',
    sunIntensity: 1.45,
    skyColor: '#34d399',
    fogColor: '#0f4d3b',
  },
};

export const BAT_SKINS = {
  default_bat:      { color: '#e5b97b', emissive: '#000000', emissiveIntensity: 0, metalness: 0.08, roughness: 0.6 },
  gold_bat:         { color: '#facc15', emissive: '#b45309', emissiveIntensity: 0.28, metalness: 0.82, roughness: 0.18 },
  ruby_bat:         { color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.45, metalness: 0.55, roughness: 0.25 },
  emerald_bat:      { color: '#10b981', emissive: '#059669', emissiveIntensity: 0.42, metalness: 0.62, roughness: 0.22 },
  diamond_bat:      { color: '#7dd3fc', emissive: '#38bdf8', emissiveIntensity: 0.52, metalness: 0.88, roughness: 0.12 },
  inferno_fire_bat: { color: '#fb923c', emissive: '#ea580c', emissiveIntensity: 1.35, metalness: 0.45, roughness: 0.2, vfx: 'fire' },
  lightning_bat:    { color: '#bae6fd', emissive: '#0ea5e9', emissiveIntensity: 1.4, metalness: 0.9, roughness: 0.1, vfx: 'lightning' },
};

export const BALL_SKINS = {
  default_ball:      { color: '#dc2626', emissive: '#7f1d1d', emissiveIntensity: 0.18, trail: '#fbbf24' },
  neon_ball:         { color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.78, trail: '#38bdf8' },
  solar_ball:        { color: '#f59e0b', emissive: '#ea580c', emissiveIntensity: 0.82, trail: '#fde047' },
  violet_ball:       { color: '#a855f7', emissive: '#7e22ce', emissiveIntensity: 0.80, trail: '#e879f9' },
  cosmic_ball:       { color: '#ec4899', emissive: '#06b6d4', emissiveIntensity: 0.95, trail: '#fde047' },
  inferno_fire_ball: { color: '#ffedd5', emissive: '#f97316', emissiveIntensity: 1.8, trail: '#ef4444', vfx: 'fire' },
  thunder_ball:      { color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.85, trail: '#7dd3fc', vfx: 'lightning' },
};

export const RARITY_COLORS = {
  Common: { text: 'text-slate-200', border: 'border-slate-400/50', badge: 'bg-slate-600/60 text-slate-100', glow: '' },
  Rare: { text: 'text-sky-300', border: 'border-sky-400/60', badge: 'bg-sky-500/30 text-sky-200', glow: 'shadow-sky-500/20' },
  Epic: { text: 'text-fuchsia-300', border: 'border-fuchsia-400/60', badge: 'bg-purple-500/30 text-fuchsia-200', glow: 'shadow-purple-500/30' },
  Legendary: { text: 'text-amber-300', border: 'border-yellow-400/80', badge: 'bg-amber-500/30 text-yellow-200', glow: 'shadow-amber-400/40' },
};

export const REACTION_EMOJIS = ['👏', '🔥', '😮', '🏏', '💀', '👑', '🎯', '😂'];
