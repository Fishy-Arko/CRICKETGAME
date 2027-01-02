const API_BASE = import.meta.env.VITE_API_URL || '';

function getStoredProfileId() {
  let id = localStorage.getItem('arko_profile_id');
  if (!id) {
    id = `plr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem('arko_profile_id', id);
  }
  return id;
}

const SNAPSHOT_KEY = 'arko_profile_snapshot_v1';

export function saveProfileSnapshot(profile) {
  if (!profile?.id) return;
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ ...profile, _savedAt: Date.now() }));
  } catch {}
}

export function loadProfileSnapshot() {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id === getStoredProfileId() ? parsed : null;
  } catch {
    return null;
  }
}

export function getProfileId() {
  return getStoredProfileId();
}

export function switchProfileId(newId) {
  if (!newId) return;
  localStorage.setItem('arko_profile_id', String(newId));
  try {
    localStorage.removeItem(SNAPSHOT_KEY);
  } catch {}
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  initProfile: (displayName) =>
    request('/api/profile/init', {
      method: 'POST',
      body: JSON.stringify({
        profileId: getProfileId(),
        displayName,
        savedSnapshot: loadProfileSnapshot(),
      }),
    }),

  updateProfile: (payload) =>
    request(`/api/profile/${getProfileId()}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  buyItem: (itemId) =>
    request('/api/shop/buy-item', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), itemId }),
    }),

  buyCard: (cardId) =>
    request('/api/shop/buy-card', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), cardId }),
    }),

  upgradeCard: (cardId) =>
    request('/api/cards/upgrade', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), cardId }),
    }),

  startTournament: (payload) =>
    request('/api/tournament/start', {
      method: 'POST',
      body: JSON.stringify({ ...payload, profileId: getProfileId() }),
    }),

  claimStarterLegend: (cardId) =>
    request('/api/profile/claim-starter-legend', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), cardId }),
    }),

  openCrate: () =>
    request('/api/shop/open-crate', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId() }),
    }),

  openPack: (packId) =>
    request('/api/shop/open-pack', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), packId }),
    }),

  redeemDust: (cardId) =>
    request('/api/shop/redeem-dust', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), cardId }),
    }),

  claimStreak: () =>
    request('/api/quests/claim-streak', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId() }),
    }),

  claimQuest: (questId) =>
    request('/api/quests/claim', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), questId }),
    }),

  redeemCode: (code) =>
    request('/api/shop/redeem-code', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), code }),
    }),

  getLeaderboard: () => request('/api/leaderboard'),

  createMatch: (payload) =>
    request('/api/match/create', {
      method: 'POST',
      body: JSON.stringify({ ...payload, profileId: getProfileId() }),
    }),

  flipToss: (matchId, call) =>
    request(`/api/match/${matchId}/toss/flip`, {
      method: 'POST',
      body: JSON.stringify({ call }),
    }),

  decideToss: (matchId, decision) =>
    request(`/api/match/${matchId}/toss/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    }),

  selectOpeners: (matchId, strikerSlot, nonStrikerSlot) =>
    request(`/api/match/${matchId}/select-openers`, {
      method: 'POST',
      body: JSON.stringify({ strikerSlot, nonStrikerSlot }),
    }),

  selectNextBatter: (matchId, batterSlot) =>
    request(`/api/match/${matchId}/select-batter`, {
      method: 'POST',
      body: JSON.stringify({ batterSlot }),
    }),

  selectBowler: (matchId, bowlerSlot) =>
    request(`/api/match/${matchId}/select-bowler`, {
      method: 'POST',
      body: JSON.stringify({ bowlerSlot }),
    }),

  playBall: (matchId, bowlMove, batMove) =>
    request(`/api/match/${matchId}/ball`, {
      method: 'POST',
      body: JSON.stringify({ bowlMove, batMove }),
    }),

  nextInnings: (matchId) =>
    request(`/api/match/${matchId}/next-innings`, {
      method: 'POST',
    }),

  setFieldPreset: (matchId, preset) =>
    request(`/api/match/${matchId}/field`, {
      method: 'POST',
      body: JSON.stringify({ preset }),
    }),

  requestDrs: (matchId) =>
    request(`/api/match/${matchId}/drs`, {
      method: 'POST',
    }),

  startSuperOver: (matchId) =>
    request(`/api/match/${matchId}/super-over`, {
      method: 'POST',
    }),

  activatePowerOver: (matchId, type) =>
    request(`/api/match/${matchId}/power-over`, {
      method: 'POST',
      body: JSON.stringify({ type }),
    }),

  buyPowerUp: (powerUpId, qty = 1) =>
    request('/api/shop/buy-powerup', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), powerUpId, qty }),
    }),

  activatePowerUp: (matchId, powerUpId, teamSlot = 0) =>
    request(`/api/match/${matchId}/power-up`, {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), powerUpId, teamSlot }),
    }),

  submitReview: ({ originalName, teamName, category, message }) =>
    request('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), originalName, teamName, category, message }),
    }),

  getAdminReviews: (password) =>
    request('/api/reviews/admin', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  resolveAdminReview: (password, reviewId, resolved) =>
    request('/api/reviews/admin/resolve', {
      method: 'POST',
      body: JSON.stringify({ password, reviewId, resolved }),
    }),

  deleteAdminReview: (password, reviewId) =>
    request('/api/reviews/admin/delete', {
      method: 'POST',
      body: JSON.stringify({ password, reviewId }),
    }),

  ackBlessings: (giftIds = null) =>
    request('/api/profile/ack-blessings', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), giftIds }),
    }),

  ackMessages: (messageIds = null) =>
    request('/api/profile/ack-messages', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), messageIds }),
    }),

  checkProfileStatus: ({ screen = 'home', inMatch = false, matchSummary = '' } = {}) =>
    request('/api/profile/check-status', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), screen, inMatch, matchSummary }),
    }),

  getAdminPlayers: (password) =>
    request('/api/admin/players', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  adminGiveCoins: (password, targetProfileId, amount, note = '') =>
    request('/api/admin/player/give-coins', {
      method: 'POST',
      body: JSON.stringify({ password, targetProfileId, amount, note }),
    }),

  adminDeductCoins: (password, targetProfileId, amount, note = '') =>
    request('/api/admin/player/deduct-coins', {
      method: 'POST',
      body: JSON.stringify({ password, targetProfileId, amount, note }),
    }),

  adminSendMessage: (password, targetProfileId, title, message) =>
    request('/api/admin/player/send-message', {
      method: 'POST',
      body: JSON.stringify({ password, targetProfileId, title, message }),
    }),

  adminSetBan: (password, targetProfileId, banned, reason = '', durationHours = null) =>
    request('/api/admin/player/ban', {
      method: 'POST',
      body: JSON.stringify({ password, targetProfileId, banned, reason, durationHours }),
    }),

  adminResetPassword: (password, targetProfileId, newPassword = '') =>
    request('/api/admin/player/reset-password', {
      method: 'POST',
      body: JSON.stringify({ password, targetProfileId, newPassword }),
    }),

  authStatus: () =>
    request('/api/auth/status', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId() }),
    }),

  authRegister: ({ realName, identifier, password }) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), realName, identifier, password }),
    }),

  authLogin: ({ identifier, password }) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  authChangePassword: ({ currentPassword, newPassword }) =>
    request('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), currentPassword, newPassword }),
    }),

  getFriendsOverview: () =>
    request(`/api/friends/${getProfileId()}`, { method: 'GET' }),

  addFriendByCode: (friendCode) =>
    request('/api/friends/add', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), friendCode }),
    }),

  removeFriend: (friendId) =>
    request('/api/friends/remove', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), friendId }),
    }),

  sendFriendInvite: ({ toProfileId, roomCode, maxOvers = 3, tournamentName = '' }) =>
    request('/api/friends/invite', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), toProfileId, roomCode, maxOvers, tournamentName }),
    }),

  dismissFriendInvite: (inviteId, accepted = false) =>
    request('/api/friends/invite/dismiss', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), inviteId, accepted }),
    }),

  createFriendTournament: ({ name, maxPlayers = 4, maxOvers = 3 }) =>
    request('/api/tournaments/create', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), name, maxPlayers, maxOvers }),
    }),

  joinFriendTournament: (code) =>
    request('/api/tournaments/join', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), code }),
    }),

  startFriendTournament: (tournamentId) =>
    request('/api/tournaments/start', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), tournamentId }),
    }),

  linkTournamentRoom: (tournamentId, matchId, roomCode) =>
    request('/api/tournaments/link-room', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), tournamentId, matchId, roomCode }),
    }),

  recordTournamentWinner: (tournamentId, matchId, winnerProfileId) =>
    request('/api/tournaments/record-winner', {
      method: 'POST',
      body: JSON.stringify({ profileId: getProfileId(), tournamentId, matchId, winnerProfileId }),
    }),
};
