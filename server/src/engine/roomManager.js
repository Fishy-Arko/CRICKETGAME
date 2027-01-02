import { db } from '../db/store.js';
import { MAX_CARD_LEVEL } from '../db/seedData.js';
import {
  activatePowerOver,
  activatePowerUp,
  applyTossDecision,
  buildClientView,
  createMatch,
  getActiveInnings,
  performToss,
  resolveDelivery,
  reviewLastWicketDRS,
  selectBowler,
  selectNextBatter,
  selectOpeners,
  setFieldPreset,
  startSecondInnings,
  startSuperOver,
} from './matchEngine.js';
import { generateId, generateRoomCode, sanitizeName } from '../utils/security.js';

/**
 * Real-time Socket.IO room manager with:
 * - Unique 6-character room codes
 * - Disconnection & token-based reconnection
 * - Duplicate-move prevention
 * - Secret simultaneous move submission & reveal
 * - Server-side validation of GODARKO unlock status & room membership
 */
class RoomManager {
  constructor() {
    this.rooms = new Map(); // roomCode -> roomObj
    this.socketToRoom = new Map(); // socketId -> { roomCode, slot }
    this.disconnectTimers = new Map(); // `${roomCode}:${slot}` -> timeoutId
    this.matchmakingQueue = []; // live random matchmaking queue
  }

  removeFromQueue(socketId) {
    if (!socketId) return;
    this.matchmakingQueue = this.matchmakingQueue.filter((entry) => entry.socketId !== socketId);
  }

  pruneQueue(io) {
    this.matchmakingQueue = this.matchmakingQueue.filter((entry) => {
      const sock = io.sockets?.sockets?.get(entry.socketId);
      return Boolean(sock && sock.connected);
    });
  }

  disconnectTimerKey(roomCode, slot) {
    return `${String(roomCode || '').toUpperCase()}:${slot}`;
  }

  clearDisconnectTimer(roomCode, slot) {
    const key = this.disconnectTimerKey(roomCode, slot);
    const timer = this.disconnectTimers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.disconnectTimers.delete(key);
    }
  }

  clearRoomDisconnectTimers(roomCode) {
    this.clearDisconnectTimer(roomCode, 0);
    this.clearDisconnectTimer(roomCode, 1);
  }

  async forfeitMatch(io, room, forfeiterSlot, reason = 'forfeit') {
    if (!room?.match || room.match.status === 'completed') return null;
    if (forfeiterSlot !== 0 && forfeiterSlot !== 1) return null;

    const winnerSlot = 1 - forfeiterSlot;
    const winner = room.players[winnerSlot];
    const leaver = room.players[forfeiterSlot];
    if (!winner || !leaver) return null;

    this.clearRoomDisconnectTimers(room.roomCode);

    const isTimeout = reason === 'disconnect_timeout';
    const summary = isTimeout
      ? `${winner.name} wins by forfeit! (${leaver.name} disconnected)`
      : `${winner.name} wins by forfeit! (${leaver.name} quit the match)`;

    const winnerCaptain =
      winner.squad?.find((c) => c.id === winner.captainId) || winner.squad?.[0] || null;

    room.match.status = 'completed';
    room.match.result = {
      winnerSlot,
      winnerName: winner.name,
      margin: 'by forfeit',
      reason: 'forfeit',
      forfeiterSlot,
      forfeiterName: leaver.name,
      summary,
      mvp: {
        name: winnerCaptain?.name || winner.name,
        teamName: winner.name,
        role: winnerCaptain?.role || 'Captain',
        rarity: winnerCaptain?.rarity || 'Common',
        isGodarko: Boolean(winnerCaptain?.isGodarko),
        isShreyanLegend: Boolean(winnerCaptain?.isShreyanLegend),
        avatarConfig: winnerCaptain?.avatarConfig || {},
        stat: 'Won by Forfeit',
        headline: isTimeout ? `${leaver.name} disconnected` : `${leaver.name} left the match`,
      },
      rewards: {
        winnerCoins: 250,
        participantCoins: 0,
      },
    };
    room.status = 'completed';
    room.pendingMoves = { 0: null, 1: null };
    room.updatedAt = Date.now();

    await this.updateProfilesAfterMatch(room.match);

    const state = this.publicRoomState(room);
    io.to(room.roomCode).emit('room:forfeited', {
      winnerSlot,
      winnerName: winner.name,
      forfeiterSlot,
      forfeiterName: leaver.name,
      reason,
      summary,
      room: state,
    });
    io.to(room.roomCode).emit('room:update', state);
    return state;
  }

  getRoom(roomCode) {
    return this.rooms.get(String(roomCode || '').trim().toUpperCase()) || null;
  }

  async resolvePlayerPayload(profileId, fallbackName, customSquad = null, teamColor = '#2563eb') {
    const profile = await db.getOrCreateProfile(profileId, fallbackName);
    const rawCards = await db.getAllCardsForProfile(profile.id);
    const cardLevels = profile.cardLevels || {};
    const allCards = rawCards.map((card) => {
      const level = Math.max(1, Math.min(MAX_CARD_LEVEL, Number(cardLevels[card.id] || 1)));
      if (level <= 1 || card.isGodarko) return { ...card, level };
      const bonus = (level - 1) * 2;
      const batting = Math.max(card.batting, Math.min(100, card.batting + bonus));
      const bowling = Math.max(card.bowling, Math.min(100, card.bowling + bonus));
      const fielding = Math.max(card.fielding, Math.min(100, card.fielding + bonus));
      return { ...card, level, batting, bowling, fielding, overall: Math.max(card.overall, Math.round((batting + bowling + fielding) / 3)) };
    });
    const cardMap = new Map(allCards.map((c) => [c.id, c]));

    const isOwned = (c) =>
      c && (c.isGodarko ? Boolean(profile.godarkoUnlocked) : c.isShreyanLegend ? Boolean(profile.shreyanUnlocked) : profile.ownedCardIds.includes(c.id));
    const rank = (r) => (r === 'Legendary' ? 3 : r === 'Rare' ? 2 : 1);
    const requestedIds = Array.isArray(customSquad) && customSquad.length > 0
      ? customSquad
      : profile.activeTeamIds?.length > 0
        ? profile.activeTeamIds
        : [];
    const ownedSelected = requestedIds.map((id) => cardMap.get(id)).filter(isOwned);
    const maxRankByGroup = new Map();
    for (const c of ownedSelected) {
      if (!c.playerGroup) continue;
      const prev = maxRankByGroup.get(c.playerGroup) || 0;
      if (rank(c.rarity) > prev) maxRankByGroup.set(c.playerGroup, rank(c.rarity));
    }
    const seenGroups = new Set();
    let squad = [];
    for (const c of ownedSelected) {
      if (c.playerGroup && rank(c.rarity) < (maxRankByGroup.get(c.playerGroup) || 0)) continue;
      if (c.playerGroup && seenGroups.has(c.playerGroup)) continue;
      if (c.playerGroup) seenGroups.add(c.playerGroup);
      squad.push(c);
    }
    squad = squad.slice(0, 11);
    if (squad.length === 0) {
      squad = allCards.filter(
        (c) => !c.isGodarko && !c.isShreyanLegend && !c.isStarterLegend && !c.isRareVariant
      );
    }

    return {
      profileId: profile.id,
      name: sanitizeName(fallbackName, profile.displayName),
      teamColor: profile.teamJerseyColor || teamColor,
      godarkoUnlocked: Boolean(profile.godarkoUnlocked),
      shreyanUnlocked: Boolean(profile.shreyanUnlocked),
      captainId: profile.captainId || null,
      equippedBatAbility: profile.equippedBatAbility,
      equippedBowlAbility: profile.equippedBowlAbility,
      selectedCosmetic: profile.selectedCosmetic,
      selectedTheme: profile.selectedTheme,
      squad,
    };
  }

  detachSocketFromOtherRooms(io, socket, keepRoomCode = null) {
    const existing = this.socketToRoom.get(socket.id);
    if (!existing) return;
    if (keepRoomCode && existing.roomCode === keepRoomCode) return;

    this.socketToRoom.delete(socket.id);
    socket.leave(existing.roomCode);

    const oldRoom = this.getRoom(existing.roomCode);
    if (!oldRoom) return;

    if (existing.slot === -1) {
      oldRoom.spectators?.delete(socket.id);
      io.to(oldRoom.roomCode).emit('room:update', this.publicRoomState(oldRoom));
      return;
    }

    const oldPlayer = oldRoom.players[existing.slot];
    if (oldPlayer && oldPlayer.socketId === socket.id) {
      oldPlayer.connected = false;
      oldRoom.updatedAt = Date.now();
      io.to(oldRoom.roomCode).emit('player:disconnected', {
        slot: existing.slot,
        name: oldPlayer.name,
        explicitLeave: true,
        room: this.publicRoomState(oldRoom),
      });
      if (!oldRoom.players.some((p) => p && p.connected)) {
        this.clearRoomDisconnectTimers(oldRoom.roomCode);
        this.rooms.delete(oldRoom.roomCode);
      }
    }
  }

  publicRoomState(room) {
    return {
      roomCode: room.roomCode,
      status: room.status,
      players: room.players.map((p, slot) =>
        p
          ? {
              slot,
              name: p.name,
              connected: p.connected,
              godarkoUnlocked: p.godarkoUnlocked,
              teamColor: p.teamColor,
              lockedIn: Boolean(room.pendingMoves[slot]),
            }
          : null
      ),
      match: room.match ? buildClientView(room.match) : null,
      moveSeq: room.moveSeq,
      pendingLocks: [Boolean(room.pendingMoves[0]), Boolean(room.pendingMoves[1])],
      spectatorCount: room.spectators ? room.spectators.size : 0,
      rematchVotes: [...room.rematchVotes],
      updatedAt: room.updatedAt,
    };
  }

  async updateProfilesAfterMatch(match) {
    if (!match || match.status !== 'completed' || match._statsSaved) return;
    match._statsSaved = true;

    await db.recordMatchResult(match);

    for (let slot = 0; slot < 2; slot++) {
      const p = match.players[slot];
      if (!p.profileId || p.isAI) continue;
      const profile = await db.getOrCreateProfile(p.profileId);
      profile.matchesPlayed += 1;
      const isWinner = match.result?.winnerSlot === slot;
      const isTie = match.result?.winnerSlot === null;
      if (isWinner) {
        profile.wins += 1;
        profile.chalkCoins += match.result.rewards.winnerCoins;
      } else if (isTie) {
        profile.ties += 1;
        profile.chalkCoins += 150;
      } else {
        profile.losses += 1;
        profile.chalkCoins += match.result.rewards.participantCoins;
      }

      // Accumulate batting/bowling stats for this player's innings
      for (const inn of match.innings) {
        if (!inn) continue;
        if (inn.battingIdx === slot) {
          profile.totalRuns += inn.runs;
          profile.highestScore = Math.max(profile.highestScore, inn.runs);
          profile.sixesHit += inn.allBalls.filter((b) => b.runs === 6 && !b.isExtra).length;
        }
        if (inn.bowlingIdx === slot) {
          profile.totalWickets += inn.wickets;
        }
      }
      await db.saveProfile(profile);
    }
  }

  attach(io) {
    io.on('connection', (socket) => {
      // Quick Matchmaking: match real active players online!
      socket.on('matchmake:join', async (payload = {}, ack = () => {}) => {
        try {
          this.removeFromQueue(socket.id);
          this.detachSocketFromOtherRooms(io, socket);
          this.pruneQueue(io);

          const myProfileId = String(payload.profileId || '').trim();
          const myOvers = Math.max(1, Math.min(20, Math.round(Number(payload.maxOvers) || 5)));

          // Prefer an opponent requesting the same overs; otherwise pair with any real active player waiting!
          let oppIdx = this.matchmakingQueue.findIndex(
            (e) => e.socketId !== socket.id && (!myProfileId || e.profileId !== myProfileId) && e.maxOvers === myOvers
          );
          if (oppIdx === -1) {
            oppIdx = this.matchmakingQueue.findIndex(
              (e) => e.socketId !== socket.id && (!myProfileId || e.profileId !== myProfileId)
            );
          }

          if (oppIdx !== -1) {
            const [opp] = this.matchmakingQueue.splice(oppIdx, 1);
            const oppSocket = io.sockets?.sockets?.get(opp.socketId);
            if (oppSocket && oppSocket.connected) {
              const existingCodes = new Set(this.rooms.keys());
              const roomCode = generateRoomCode(existingCodes);
              const [p1Data, p2Data] = await Promise.all([
                this.resolvePlayerPayload(opp.profileId, opp.playerName || 'Player 1', opp.teamCardIds, '#2563eb'),
                this.resolvePlayerPayload(payload.profileId, payload.playerName || 'Player 2', payload.teamCardIds, '#dc2626'),
              ]);
              const p1Token = generateId('sess');
              const p2Token = generateId('sess');
              const matchedOvers = opp.maxOvers || myOvers;
              const matchedPitch = opp.pitchCondition || payload.pitchCondition || null;
              const matchedChaos = (Array.isArray(opp.chaosRules) && opp.chaosRules.length > 0)
                ? opp.chaosRules
                : (Array.isArray(payload.chaosRules) ? payload.chaosRules : []);

              const room = {
                roomCode,
                status: 'playing',
                isPublic: false,
                maxOvers: matchedOvers,
                pitchCondition: matchedPitch,
                chaosRules: matchedChaos,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                players: [
                  { ...p1Data, socketId: oppSocket.id, sessionToken: p1Token, connected: true },
                  { ...p2Data, socketId: socket.id, sessionToken: p2Token, connected: true },
                ],
                match: null,
                moveSeq: 1,
                pendingMoves: { 0: null, 1: null },
                spectators: new Set(),
                rematchVotes: new Set(),
              };

              room.match = createMatch({
                mode: 'multiplayer',
                roomCode,
                maxOvers: matchedOvers,
                pitchCondition: matchedPitch,
                chaosRules: matchedChaos,
                player1: room.players[0],
                player2: room.players[1],
              });

              this.rooms.set(roomCode, room);
              this.socketToRoom.set(oppSocket.id, { roomCode, slot: 0 });
              this.socketToRoom.set(socket.id, { roomCode, slot: 1 });
              oppSocket.join(roomCode);
              socket.join(roomCode);

              const state = this.publicRoomState(room);
              oppSocket.emit('matchmake:matched', {
                roomCode,
                slot: 0,
                sessionToken: p1Token,
                opponentName: p2Data.name,
                room: state,
              });
              return ack({
                ok: true,
                status: 'matched',
                roomCode,
                slot: 1,
                sessionToken: p2Token,
                opponentName: p1Data.name,
                room: state,
              });
            }
          }

          this.matchmakingQueue.push({
            socketId: socket.id,
            profileId: myProfileId,
            playerName: sanitizeName(payload.playerName, 'Player'),
            teamCardIds: payload.teamCardIds,
            maxOvers: myOvers,
            pitchCondition: payload.pitchCondition || null,
            chaosRules: Array.isArray(payload.chaosRules) ? payload.chaosRules : [],
            joinedAt: Date.now(),
          });

          ack({
            ok: true,
            status: 'searching',
            queueSize: this.matchmakingQueue.length,
            timeoutSec: 10,
          });
        } catch (err) {
          ack({ ok: false, error: err.message || 'Matchmaking failed.' });
        }
      });

      socket.on('matchmake:cancel', (_, ack = () => {}) => {
        this.removeFromQueue(socket.id);
        ack({ ok: true });
      });

      // Create a new 6-character room
      socket.on('room:create', async (payload = {}, ack = () => {}) => {
        try {
          this.removeFromQueue(socket.id);
          this.detachSocketFromOtherRooms(io, socket);
          const existingCodes = new Set(this.rooms.keys());
          const roomCode = generateRoomCode(existingCodes);
          const p1Data = await this.resolvePlayerPayload(
            payload.profileId,
            payload.playerName || 'Player 1',
            payload.teamCardIds,
            '#2563eb'
          );
          const sessionToken = generateId('sess');

          const room = {
            roomCode,
            status: 'waiting', // waiting | ready | playing
            isPublic: Boolean(payload.isPublic),
            maxOvers: Math.max(1, Math.min(20, Math.round(Number(payload.maxOvers) || 5))),
            pitchCondition: payload.pitchCondition || null,
            chaosRules: Array.isArray(payload.chaosRules) ? payload.chaosRules : [],
            createdAt: Date.now(),
            updatedAt: Date.now(),
            players: [
              {
                ...p1Data,
                socketId: socket.id,
                sessionToken,
                connected: true,
              },
              null,
            ],
            match: null,
            moveSeq: 1,
            pendingMoves: { 0: null, 1: null },
            spectators: new Set(),
            rematchVotes: new Set(),
          };

          this.rooms.set(roomCode, room);
          this.socketToRoom.set(socket.id, { roomCode, slot: 0 });
          socket.join(roomCode);

          ack({ ok: true, roomCode, slot: 0, sessionToken, room: this.publicRoomState(room) });
        } catch (err) {
          ack({ ok: false, error: err.message || 'Could not create room' });
        }
      });

      // Join an existing room
      socket.on('room:join', async (payload = {}, ack = () => {}) => {
        try {
          this.removeFromQueue(socket.id);
          const roomCode = String(payload.roomCode || '').trim().toUpperCase();
          const room = this.getRoom(roomCode);
          if (!room) return ack({ ok: false, error: 'Room not found. Check the 6-character code.' });

          // Check if player is reconnecting with existing sessionToken
          if (payload.sessionToken) {
            const matchSlot = room.players.findIndex((p) => p && p.sessionToken === payload.sessionToken);
            if (matchSlot !== -1) {
              this.detachSocketFromOtherRooms(io, socket, roomCode);
              return this.handleReconnect(io, socket, room, matchSlot, ack);
            }
          }

          // Reconnect a disconnected slot by profileId without wiping the live match!
          if (payload.profileId) {
            const reconnectSlot = room.players.findIndex(
              (p) => p && !p.connected && p.profileId && p.profileId === payload.profileId
            );
            if (reconnectSlot !== -1) {
              this.detachSocketFromOtherRooms(io, socket, roomCode);
              return this.handleReconnect(io, socket, room, reconnectSlot, ack);
            }
          }

          // Never overwrite an active match or occupied room
          if (room.players[1]) {
            if (room.players[1].connected || (room.match && room.match.status !== 'completed')) {
              return ack({
                ok: false,
                error: room.match && room.match.status !== 'completed'
                  ? 'This match is already in progress! Watch live as Spectator or start a new room.'
                  : 'This classroom match room is already full.',
              });
            }
          }

          this.detachSocketFromOtherRooms(io, socket, roomCode);

          const p2Data = await this.resolvePlayerPayload(
            payload.profileId,
            payload.playerName || 'Player 2',
            payload.teamCardIds,
            '#dc2626'
          );
          const sessionToken = generateId('sess');

          room.players[1] = {
            ...p2Data,
            socketId: socket.id,
            sessionToken,
            connected: true,
          };
          room.status = 'playing';
          room.moveSeq = 1;
          room.pendingMoves = { 0: null, 1: null };
          room.rematchVotes.clear();
          room.updatedAt = Date.now();

          room.match = createMatch({
            mode: 'multiplayer',
            roomCode,
            maxOvers: room.maxOvers || 5,
            pitchCondition: room.pitchCondition || null,
            chaosRules: room.chaosRules || [],
            player1: room.players[0],
            player2: room.players[1],
          });

          this.socketToRoom.set(socket.id, { roomCode, slot: 1 });
          socket.join(roomCode);

          const state = this.publicRoomState(room);
          // Notify host & spectators immediately; joiner receives slot + state atomically via ack!
          socket.to(roomCode).emit('room:update', state);
          ack({ ok: true, roomCode, slot: 1, sessionToken, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message || 'Could not join room' });
        }
      });

      // Authoritative state sync request (used after tab resume / stale moveSeq / mobile hiccup)
      socket.on('room:sync', (_, ack = () => {}) => {
        const ctx = this.socketToRoom.get(socket.id);
        if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
        const room = this.getRoom(ctx.roomCode);
        if (!room) return ack({ ok: false, error: 'Room not found.' });
        ack({ ok: true, slot: ctx.slot, room: this.publicRoomState(room) });
      });

      // Explicit reconnect event
      socket.on('room:reconnect', (payload = {}, ack = () => {}) => {
        const roomCode = String(payload.roomCode || '').trim().toUpperCase();
        const room = this.getRoom(roomCode);
        if (!room) return ack({ ok: false, error: 'Room expired or not found.' });
        const slot = room.players.findIndex((p) => p && p.sessionToken === payload.sessionToken);
        if (slot === -1) return ack({ ok: false, error: 'Invalid session token for this room.' });
        this.detachSocketFromOtherRooms(io, socket, roomCode);
        this.handleReconnect(io, socket, room, slot, ack);
      });

      // Toss flip
      socket.on('toss:flip', (payload = {}, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match || room.match.status !== 'toss') {
            return ack({ ok: false, error: 'Toss is not active.' });
          }
          if (room.match.toss.result) {
            return ack({ ok: false, error: 'Coin has already been flipped.' });
          }
          if (ctx.slot !== room.match.toss.callerSlot) {
            return ack({ ok: false, error: 'Waiting for Player 1 to call the toss.' });
          }

          const toss = performToss(room.match, payload.call);
          room.updatedAt = Date.now();
          io.to(room.roomCode).emit('toss:result', { toss, room: this.publicRoomState(room) });
          ack({ ok: true, toss });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      // Toss decision (BAT / BOWL)
      socket.on('toss:decide', (payload = {}, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match) return ack({ ok: false, error: 'No active match.' });

          applyTossDecision(room.match, ctx.slot, payload.decision);
          room.moveSeq = 1;
          room.pendingMoves = { 0: null, 1: null };
          room.updatedAt = Date.now();

          const state = this.publicRoomState(room);
          io.to(room.roomCode).emit('room:update', state);
          ack({ ok: true, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      // Secret move submission with duplicate prevention
      socket.on('move:submit', async (payload = {}, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match || room.match.status !== 'active') {
            return ack({ ok: false, error: 'Match is not accepting moves.' });
          }

          if (Number(payload.moveSeq) !== room.moveSeq) {
            return ack({ ok: false, error: 'Stale or duplicate move ignored.' });
          }

          if (room._resolving) {
            return ack({ ok: false, error: 'Previous ball is resolving. Syncing...' });
          }

          if (room.pendingMoves[ctx.slot]) {
            return ack({ ok: false, error: 'You have already locked in your move for this ball!' });
          }

          const innings = getActiveInnings(room.match);
          const isBowler = innings.bowlingIdx === ctx.slot;
          const isBatter = innings.battingIdx === ctx.slot;
          if (!isBowler && !isBatter) {
            return ack({ ok: false, error: 'Invalid player slot.' });
          }

          const sanitizedMove = isBowler
            ? {
                role: 'bowl',
                delivery: String(payload.delivery || ''),
                toughBall: Boolean(payload.toughBall),
              }
            : {
                role: 'bat',
                shot: String(payload.shot || ''),
                shotDirection: payload.shotDirection ? String(payload.shotDirection) : null,
                prediction: payload.prediction ? String(payload.prediction) : null,
                timing: Number.isFinite(Number(payload.timing)) ? Number(payload.timing) : 0.5,
              };

          room.pendingMoves[ctx.slot] = sanitizedMove;
          room.updatedAt = Date.now();

          // Broadcast lock status WITHOUT revealing the opponent's secret choice
          io.to(room.roomCode).emit('move:locked', {
            slot: ctx.slot,
            moveSeq: room.moveSeq,
            pendingLocks: [Boolean(room.pendingMoves[0]), Boolean(room.pendingMoves[1])],
          });

          // If both players locked in, resolve delivery authoritatively!
          if (room.pendingMoves[0] && room.pendingMoves[1]) {
            room._resolving = true;
            try {
              const bowlMove = room.pendingMoves[innings.bowlingIdx];
              const batMove = room.pendingMoves[innings.battingIdx];
              const ballResult = resolveDelivery(room.match, bowlMove, batMove);

              room.pendingMoves = { 0: null, 1: null };
              room.moveSeq += 1;
              room.updatedAt = Date.now();

              if (room.match.status === 'completed') {
                await this.updateProfilesAfterMatch(room.match);
              }

              io.to(room.roomCode).emit('ball:resolved', {
                ball: ballResult,
                room: this.publicRoomState(room),
              });
            } finally {
              room._resolving = false;
            }
          }

          ack({ ok: true, locked: true });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      // Lineup selection events (openers, next batter after wicket, bowler per over)
      socket.on('lineup:openers', (payload = {}, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match) return ack({ ok: false, error: 'No active match.' });
          selectOpeners(room.match, ctx.slot, payload.strikerSlot, payload.nonStrikerSlot);
          room.updatedAt = Date.now();
          const state = this.publicRoomState(room);
          io.to(room.roomCode).emit('room:update', state);
          ack({ ok: true, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      socket.on('lineup:nextBatter', (payload = {}, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match) return ack({ ok: false, error: 'No active match.' });
          selectNextBatter(room.match, ctx.slot, payload.batterSlot);
          room.updatedAt = Date.now();
          const state = this.publicRoomState(room);
          io.to(room.roomCode).emit('room:update', state);
          ack({ ok: true, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      socket.on('lineup:bowler', (payload = {}, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match) return ack({ ok: false, error: 'No active match.' });
          selectBowler(room.match, ctx.slot, payload.bowlerSlot);
          room.updatedAt = Date.now();
          const state = this.publicRoomState(room);
          io.to(room.roomCode).emit('room:update', state);
          ack({ ok: true, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      // Start second innings
      socket.on('match:nextInnings', (_, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match || room.match.status !== 'innings_break') {
            return ack({ ok: false, error: 'Not at innings break.' });
          }

          startSecondInnings(room.match);
          room.pendingMoves = { 0: null, 1: null };
          room.moveSeq += 1;
          room.updatedAt = Date.now();

          const state = this.publicRoomState(room);
          io.to(room.roomCode).emit('room:update', state);
          ack({ ok: true, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      // Live Field Preset switch
      socket.on('match:field', (payload = {}, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match) return ack({ ok: false, error: 'No active match.' });
          setFieldPreset(room.match, ctx.slot, payload.preset);
          room.updatedAt = Date.now();
          const state = this.publicRoomState(room);
          io.to(room.roomCode).emit('room:update', state);
          ack({ ok: true, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      // DRS / Chalkboard Review
      socket.on('match:drs', (_, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match) return ack({ ok: false, error: 'No active match.' });
          const tracking = reviewLastWicketDRS(room.match, ctx.slot);
          room.updatedAt = Date.now();
          const state = this.publicRoomState(room);
          io.to(room.roomCode).emit('drs:result', { tracking, room: state });
          ack({ ok: true, tracking, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      // Super Over tie-breaker start
      socket.on('match:superOver', (_, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match) return ack({ ok: false, error: 'No active match.' });
          startSuperOver(room.match);
          room.pendingMoves = { 0: null, 1: null };
          room.moveSeq += 1;
          room.updatedAt = Date.now();
          const state = this.publicRoomState(room);
          io.to(room.roomCode).emit('room:update', state);
          ack({ ok: true, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      // Rematch request
      socket.on('match:rematch', (_, ack = () => {}) => {
        const ctx = this.socketToRoom.get(socket.id);
        if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
        const room = this.getRoom(ctx.roomCode);
        if (!room || !room.players[0] || !room.players[1]) return ack({ ok: false, error: 'Room not ready.' });

        room.rematchVotes.add(ctx.slot);
        if (room.rematchVotes.size >= 2) {
          room.rematchVotes.clear();
          this.clearRoomDisconnectTimers(room.roomCode);
          room.status = 'playing';
          room.match = createMatch({
            mode: 'multiplayer',
            roomCode: room.roomCode,
            maxOvers: room.maxOvers || 5,
            player1: room.players[0],
            player2: room.players[1],
          });
          room.moveSeq = 1;
          room.pendingMoves = { 0: null, 1: null };
        }
        room.updatedAt = Date.now();
        io.to(room.roomCode).emit('room:update', this.publicRoomState(room));
        ack({ ok: true });
      });

      // List public open rooms so friends can join without typing a code!
      socket.on('rooms:list', (_, ack = () => {}) => {
        const open = [];
        for (const room of this.rooms.values()) {
          if (room.isPublic && room.status === 'waiting' && room.players[0]?.connected) {
            open.push({
              roomCode: room.roomCode,
              hostName: room.players[0].name,
              maxOvers: room.maxOvers,
              pitchCondition: room.pitchCondition,
              chaosCount: (room.chaosRules || []).length,
            });
          }
        }
        ack({ ok: true, rooms: open.slice(0, 12) });
      });

      // Online Strategic Power-Up activation (server-authoritative inventory check & cooldown!)
      socket.on('match:activatePowerUp', async (payload = {}, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx || ctx.slot < 0) return ack({ ok: false, error: 'Only players can activate power-ups.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match) return ack({ ok: false, error: 'No active match.' });
          const player = room.players[ctx.slot];
          if (!player?.profileId) return ack({ ok: false, error: 'Profile unavailable.' });
          const profile = await db.getOrCreateProfile(player.profileId);
          const result = activatePowerUp(room.match, ctx.slot, payload.powerUpId);
          if (result.instantReward?.kind === 'coins' && !profile.infiniteCoins) {
            profile.chalkCoins += result.instantReward.amount;
            await db.saveProfile(profile);
          }
          const state = this.publicRoomState(room);
          io.to(room.roomCode).emit('powerup:activated', {
            slot: ctx.slot,
            playerName: player.name,
            powerUp: result.def,
            banner: result.banner,
            instantReward: result.instantReward,
            room: state,
          });
          ack({ ok: true, profile, activated: result.def, banner: result.banner, instantReward: result.instantReward, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      // Online Captain's Power Over (Double Runs / Thunder Over)
      socket.on('match:powerOver', (payload = {}, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx || ctx.slot < 0) return ack({ ok: false, error: 'Only players can call a Power Over.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room?.match) return ack({ ok: false, error: 'No active match.' });
          const result = activatePowerOver(room.match, ctx.slot, payload.type);
          const state = this.publicRoomState(room);
          io.to(room.roomCode).emit('room:update', state);
          ack({ ok: true, powerOver: result, room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      // Explicit Spectator join (friends sit in the classroom desks & watch live!)
      socket.on('room:spectate', (payload = {}, ack = () => {}) => {
        const roomCode = String(payload.roomCode || '').trim().toUpperCase();
        const room = this.getRoom(roomCode);
        if (!room) return ack({ ok: false, error: 'Room not found. Check the 6-character code.' });
        this.detachSocketFromOtherRooms(io, socket, roomCode);
        if (!room.spectators) room.spectators = new Set();
        const specName = sanitizeName(payload.playerName, 'Spectator');
        room.spectators.add(socket.id);
        this.socketToRoom.set(socket.id, { roomCode, slot: -1, spectatorName: specName });
        socket.join(roomCode);
        const state = this.publicRoomState(room);
        io.to(roomCode).emit('room:update', state);
        ack({ ok: true, roomCode, isSpectator: true, room: state });
      });

      // Fun classroom reactions + quick-chat banter!
      socket.on('room:reaction', (payload = {}) => {
        const ctx = this.socketToRoom.get(socket.id);
        if (!ctx) return;
        const room = this.getRoom(ctx.roomCode);
        if (!room) return;
        const allowed = new Set(['👏', '🔥', '😮', '🏏', '💀', '👑', '🎯', '😂']);
        const allowedTaunts = new Set(['Chalked!', "Principal's coming!", 'Too easy!', 'Review it!', 'I AM DOOM!', 'What a shot!']);
        const emoji = payload.text && allowedTaunts.has(payload.text)
          ? payload.text
          : allowed.has(payload.emoji) ? payload.emoji : '👏';
        const senderName = ctx.slot >= 0 ? (room.players[ctx.slot]?.name || 'Player') : (`👀 ${ctx.spectatorName || 'Spectator'}`);
        io.to(room.roomCode).emit('room:reaction', {
          slot: ctx.slot,
          name: senderName,
          emoji,
          isTaunt: Boolean(payload.text && allowedTaunts.has(payload.text)),
          at: Date.now(),
        });
      });

      // Explicit forfeit: quitter loses, opponent immediately declared winner!
      socket.on('room:forfeit', async (_, ack = () => {}) => {
        try {
          const ctx = this.socketToRoom.get(socket.id);
          if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
          const room = this.getRoom(ctx.roomCode);
          if (!room) {
            this.socketToRoom.delete(socket.id);
            return ack({ ok: true, forfeited: false });
          }

          if (ctx.slot === -1) {
            await this.handleDisconnect(io, socket, true);
            return ack({ ok: true, forfeited: false });
          }

          const player = room.players[ctx.slot];
          if (player) player.connected = false;
          this.clearDisconnectTimer(room.roomCode, ctx.slot);

          let state = null;
          if (room.match && room.match.status !== 'completed' && room.players[0] && room.players[1]) {
            state = await this.forfeitMatch(io, room, ctx.slot, 'forfeit');
          } else {
            state = this.publicRoomState(room);
            io.to(room.roomCode).emit('player:disconnected', {
              slot: ctx.slot,
              name: player?.name || 'Player',
              explicitLeave: true,
              room: state,
            });
          }

          this.socketToRoom.delete(socket.id);
          socket.leave(room.roomCode);

          if (!room.players.some((p) => p && p.connected)) {
            this.clearRoomDisconnectTimers(room.roomCode);
            this.rooms.delete(room.roomCode);
          }

          ack({ ok: true, forfeited: Boolean(room.match?.result?.reason === 'forfeit'), room: state });
        } catch (err) {
          ack({ ok: false, error: err.message });
        }
      });

      socket.on('room:leave', () => {
        this.handleDisconnect(io, socket, true);
      });

      socket.on('disconnect', () => {
        this.handleDisconnect(io, socket, false);
      });
    });

    // Clean up stale rooms older than 2 hours
    setInterval(() => {
      const cutoff = Date.now() - 2 * 60 * 60 * 1000;
      for (const [code, room] of this.rooms.entries()) {
        if (room.updatedAt < cutoff) {
          this.rooms.delete(code);
        }
      }
    }, 10 * 60 * 1000).unref();
  }

  handleReconnect(io, socket, room, slot, ack) {
    const player = room.players[slot];
    if (player.socketId && player.socketId !== socket.id) {
      this.socketToRoom.delete(player.socketId);
    }
    player.socketId = socket.id;
    player.connected = true;
    room.updatedAt = Date.now();
    this.clearDisconnectTimer(room.roomCode, slot);

    this.socketToRoom.set(socket.id, { roomCode: room.roomCode, slot });
    socket.join(room.roomCode);

    const state = this.publicRoomState(room);
    socket.to(room.roomCode).emit('player:reconnected', { slot, name: player.name, room: state });
    ack({ ok: true, roomCode: room.roomCode, slot, sessionToken: player.sessionToken, room: state });
  }

  async handleDisconnect(io, socket, explicitLeave) {
    this.removeFromQueue(socket.id);
    const ctx = this.socketToRoom.get(socket.id);
    if (!ctx) return;
    this.socketToRoom.delete(socket.id);

    const room = this.getRoom(ctx.roomCode);
    if (!room) return;
    socket.leave(room.roomCode);
    if (ctx.slot === -1) {
      room.spectators?.delete(socket.id);
      io.to(room.roomCode).emit('room:update', this.publicRoomState(room));
      return;
    }
    const player = room.players[ctx.slot];
    if (!player) return;

    // Ignore stale disconnect from an older socket after player already reconnected!
    if (player.socketId && player.socketId !== socket.id) {
      return;
    }

    player.connected = false;
    room.updatedAt = Date.now();

    const canForfeit =
      Boolean(room.match && room.match.status !== 'completed' && room.players[0] && room.players[1]);

    // If host cancels/leaves a waiting room before anyone joins, also cancel any pending friend invites & notify them!
    if (explicitLeave && !room.match && ctx.slot === 0) {
      try {
        const removedInvites = await db.dismissInvitesByRoomCode(room.roomCode, player.profileId);
        for (const inv of removedInvites) {
          if (!inv?.toProfileId) continue;
          const msg = `${player.name || 'Your friend'} cancelled the match request — doesn't want to play right now.`;
          const notice = await db.queueSocialNotice({
            toProfileId: inv.toProfileId,
            byName: player.name || 'Your friend',
            roomCode: room.roomCode,
            role: 'sender',
            message: msg,
          });
          io.to(`user:${inv.toProfileId}`).emit('social:updated', { kind: 'invite_declined' });
          io.to(`user:${inv.toProfileId}`).emit('social:invite_declined', {
            id: notice?.id,
            byName: player.name || 'Your friend',
            roomCode: room.roomCode,
            role: 'sender',
            message: msg,
          });
        }
      } catch {}
    }

    if (explicitLeave && canForfeit) {
      await this.forfeitMatch(io, room, ctx.slot, 'forfeit');
      if (!room.players.some((p) => p && p.connected)) {
        this.clearRoomDisconnectTimers(room.roomCode);
        this.rooms.delete(room.roomCode);
      }
      return;
    }

    const graceSec = !explicitLeave && canForfeit ? 30 : 0;
    io.to(room.roomCode).emit('player:disconnected', {
      slot: ctx.slot,
      name: player.name,
      explicitLeave,
      forfeitGraceSec: graceSec || undefined,
      room: this.publicRoomState(room),
    });

    if (graceSec > 0) {
      this.clearDisconnectTimer(room.roomCode, ctx.slot);
      const timerKey = this.disconnectTimerKey(room.roomCode, ctx.slot);
      const timer = setTimeout(() => {
        this.disconnectTimers.delete(timerKey);
        const liveRoom = this.getRoom(room.roomCode);
        if (!liveRoom) return;
        const p = liveRoom.players[ctx.slot];
        if (!p || p.connected) return;
        if (!liveRoom.match || liveRoom.match.status === 'completed') return;
        this.forfeitMatch(io, liveRoom, ctx.slot, 'disconnect_timeout').catch(() => {});
      }, graceSec * 1000);
      timer.unref?.();
      this.disconnectTimers.set(timerKey, timer);
    }

    if (!room.players.some((p) => p && p.connected) && explicitLeave) {
      this.clearRoomDisconnectTimers(room.roomCode);
      this.rooms.delete(room.roomCode);
    }
  }
}

export const roomManager = new RoomManager();
