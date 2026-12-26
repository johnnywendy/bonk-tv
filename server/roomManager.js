'use strict';

const crypto = require('crypto');
const CONFIG = require('./config');

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

class RoomManager {
  constructor() {
    this.rooms = new Map();
    setInterval(() => this.cleanupStaleRooms(), 60_000).unref();
  }

  generateRoomCode() {
    for (let i = 0; i < 60; i++) {
      let code = '';
      for (let j = 0; j < CONFIG.ROOM_CODE_LEN; j++) {
        code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return crypto.randomBytes(2).toString('hex').toUpperCase();
  }

  createRoom({ hostName, castId, isTvHost = false, ws }) {
    const code = this.generateRoomCode();
    const room = {
      code,
      createdAt: Date.now(),
      lastActivity: Date.now(),
      phase: 'lobby', // lobby | transition | playing | result | gameover
      mode: 'vs',
      roundLimit: CONFIG.DEFAULT_ROUNDS,
      roundIndex: 0,
      speedTier: 1,
      recentGameIds: [],
      teamLives: CONFIG.ENDLESS_LIVES,
      teamScore: 0,
      hostId: null,
      tvClients: new Set(),
      players: [],
      bombHolderId: null,
      currentRound: null,
      timers: [],
      cancelBots: null,
      leaderId: null,
    };

    if (isTvHost) {
      const tvId = `tv_${crypto.randomBytes(4).toString('hex')}`;
      room.hostId = tvId;
      room.tvClients.add({ id: tvId, ws });
      this.rooms.set(code, room);
      return { room, player: null, tvId };
    }

    const player = this._makePlayer(room, { name: hostName || 'Host', castId, ws, isBot: false });
    room.hostId = player.id;
    room.players.push(player);
    this.rooms.set(code, room);
    return { room, player, tvId: null };
  }

  getRoom(code) {
    if (!code) return null;
    return this.rooms.get(String(code).toUpperCase().trim()) || null;
  }

  joinRoom(code, { name, castId, isTvHost = false, ws }) {
    const room = this.getRoom(code);
    if (!room) return { error: `Channel "${code}" not found! Check the 4-letter code.` };
    room.lastActivity = Date.now();

    if (isTvHost) {
      const tvId = `tv_${crypto.randomBytes(4).toString('hex')}`;
      room.tvClients.add({ id: tvId, ws });
      return { room, player: null, tvId };
    }

    if (room.players.length >= CONFIG.MAX_PLAYERS) {
      return { error: 'Studio is full (8/8 players)! Watch in TV Host Mode instead.' };
    }
    if (room.phase !== 'lobby') {
      return { error: 'Show is already LIVE! Wait for the next broadcast or open TV View.' };
    }

    const player = this._makePlayer(room, { name: name || `Star ${room.players.length + 1}`, castId, ws, isBot: false });
    room.players.push(player);
    if (!room.hostId) room.hostId = player.id;
    return { room, player, tvId: null };
  }

  addBot(room) {
    if (room.players.length >= CONFIG.MAX_PLAYERS) return null;
    const usedCast = new Set(room.players.map((p) => p.castId));
    const freeCast = CONFIG.CAST_IDS.find((c) => !usedCast.has(c)) || CONFIG.CAST_IDS[room.players.length % CONFIG.CAST_IDS.length];
    const idx = CONFIG.CAST_IDS.indexOf(freeCast);
    const bot = this._makePlayer(room, {
      name: CONFIG.BOT_NAMES[idx] || `Studio Bot ${room.players.length + 1}`,
      castId: freeCast,
      ws: null,
      isBot: true,
    });
    room.players.push(bot);
    return bot;
  }

  fillBots(room, targetCount = CONFIG.MAX_PLAYERS) {
    const added = [];
    while (room.players.length < Math.min(CONFIG.MAX_PLAYERS, targetCount)) {
      const b = this.addBot(room);
      if (!b) break;
      added.push(b);
    }
    return added;
  }

  removePlayer(room, playerId) {
    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;
    room.players.splice(idx, 1);
    if (room.hostId === playerId) {
      const nextHuman = room.players.find((p) => !p.isBot);
      const firstTv = [...room.tvClients][0];
      room.hostId = nextHuman ? nextHuman.id : firstTv ? firstTv.id : null;
    }
    this._pruneIfEmpty(room);
  }

  removeTvClient(room, tvId) {
    for (const tv of room.tvClients) {
      if (tv.id === tvId) room.tvClients.delete(tv);
    }
    if (room.hostId === tvId) {
      const nextHuman = room.players.find((p) => !p.isBot);
      const firstTv = [...room.tvClients][0];
      room.hostId = firstTv ? firstTv.id : nextHuman ? nextHuman.id : null;
    }
    this._pruneIfEmpty(room);
  }

  _pruneIfEmpty(room) {
    const hasHumans = room.players.some((p) => !p.isBot);
    if (!hasHumans && room.tvClients.size === 0) {
      this.clearTimers(room);
      this.rooms.delete(room.code);
    }
  }

  clearTimers(room) {
    if (room.cancelBots) {
      room.cancelBots();
      room.cancelBots = null;
    }
    for (const t of room.timers) clearTimeout(t);
    room.timers = [];
  }

  _makePlayer(room, { name, castId, ws, isBot }) {
    const usedCast = new Set(room.players.map((p) => p.castId));
    const chosenCast = CONFIG.CAST_IDS.includes(castId)
      ? castId
      : CONFIG.CAST_IDS.find((c) => !usedCast.has(c)) || CONFIG.CAST_IDS[0];
    return {
      id: `p_${crypto.randomBytes(4).toString('hex')}`,
      name: String(name || 'Player').trim().slice(0, 14) || 'Player',
      castId: chosenCast,
      ws,
      isBot: Boolean(isBot),
      connected: true,
      score: 0,
      streak: 0,
      bestStreak: 0,
      wins: 0,
      fails: 0,
      fastWins: 0,
      bossWins: 0,
      stickersSent: 0,
      lives: CONFIG.ENDLESS_LIVES,
      eliminated: false,
      roundStatus: 'ready', // ready | passed | failed
      roundProgress: 0,
    };
  }

  serializeRoom(room) {
    return {
      code: room.code,
      phase: room.phase,
      mode: room.mode,
      roundLimit: room.roundLimit,
      roundIndex: room.roundIndex,
      speedTier: room.speedTier,
      teamLives: room.teamLives,
      teamScore: room.teamScore,
      hostId: room.hostId,
      bombHolderId: room.bombHolderId,
      hasTvScreen: room.tvClients.size > 0,
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        castId: p.castId,
        isBot: p.isBot,
        connected: p.connected,
        score: p.score,
        streak: p.streak,
        bestStreak: p.bestStreak,
        wins: p.wins,
        fails: p.fails,
        lives: p.lives,
        eliminated: p.eliminated,
        roundStatus: p.roundStatus,
        roundProgress: p.roundProgress,
      })),
    };
  }

  broadcast(room, payload) {
    const msg = JSON.stringify(payload);
    for (const p of room.players) {
      if (p.ws && p.ws.readyState === 1) {
        try { p.ws.send(msg); } catch { /* ignore */ }
      }
    }
    for (const tv of room.tvClients) {
      if (tv.ws && tv.ws.readyState === 1) {
        try { tv.ws.send(msg); } catch { /* ignore */ }
      }
    }
  }

  cleanupStaleRooms() {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.lastActivity > CONFIG.ROOM_TTL_MS) {
        this.clearTimers(room);
        this.rooms.delete(code);
      }
    }
  }
}

module.exports = RoomManager;
