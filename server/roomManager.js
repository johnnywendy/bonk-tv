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

  _sanitizeName(raw, fallback = 'Star') {
    const clean = String(raw || '')
      .replace(/[\r\n\t\x00-\x1F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 14);
    return clean || fallback;
  }

  ensureUniqueName(room, desiredName, excludePlayerId = null) {
    const base = this._sanitizeName(desiredName, 'Star');
    const existing = new Set(
      room.players
        .filter((p) => p.id !== excludePlayerId)
        .map((p) => p.name.toLowerCase())
    );
    if (!existing.has(base.toLowerCase())) return base;
    for (let n = 2; n <= 99; n++) {
      const suffix = `#${n}`;
      const candidate = `${base.slice(0, 14 - suffix.length).trim()}${suffix}`;
      if (!existing.has(candidate.toLowerCase())) return candidate;
    }
    return base;
  }

  findFreeCastId(room, excludePlayerId = null) {
    const used = new Set(
      room.players
        .filter((p) => p.id !== excludePlayerId)
        .map((p) => p.castId)
    );
    return CONFIG.CAST_IDS.find((c) => !used.has(c)) || CONFIG.CAST_IDS[0];
  }

  _reassignBotToFreeCast(room, bot, avoidCastId) {
    const used = new Set(
      room.players
        .filter((p) => p.id !== bot.id)
        .map((p) => p.castId)
    );
    if (avoidCastId) used.add(avoidCastId);
    const nextCast = CONFIG.CAST_IDS.find((c) => !used.has(c));
    if (!nextCast) return false;
    bot.castId = nextCast;
    const idx = CONFIG.CAST_IDS.indexOf(nextCast);
    if (idx >= 0 && CONFIG.BOT_NAMES[idx]) {
      bot.name = this.ensureUniqueName(room, CONFIG.BOT_NAMES[idx], bot.id);
    }
    return true;
  }

  /**
   * Resolves a cast selection strictly without duplicates:
   * - If held by a BOT: bumps the bot to an unclaimed cast star so the human gets their pick.
   * - If held by another HUMAN:
   *   - allowAutoFallback=true (on join): assigns first unclaimed star + returns notice info.
   *   - allowAutoFallback=false (on update_profile): rejects with locked info.
   */
  resolveCastAssignment(room, requestedCastId, { forPlayerId = null, isBot = false, allowAutoFallback = true } = {}) {
    const validReq = CONFIG.CAST_IDS.includes(requestedCastId) ? requestedCastId : null;
    if (!validReq) {
      return { ok: true, castId: this.findFreeCastId(room, forPlayerId), notice: null };
    }

    const holder = room.players.find((p) => p.castId === validReq && p.id !== forPlayerId);
    if (!holder) {
      return { ok: true, castId: validReq, notice: null };
    }

    if (holder.isBot && !isBot) {
      const prevBotName = holder.name;
      this._reassignBotToFreeCast(room, holder, validReq);
      return {
        ok: true,
        castId: validReq,
        bumpedBot: prevBotName,
        notice: null,
      };
    }

    if (!allowAutoFallback) {
      return {
        ok: false,
        lockedBy: holder.name,
        castId: validReq,
      };
    }

    const fallback = this.findFreeCastId(room, forPlayerId);
    return {
      ok: true,
      castId: fallback,
      reassigned: true,
      requestedCastId: validReq,
      lockedBy: holder.name,
      notice: `${this._castDisplayName(validReq)} was already claimed by ${holder.name} — assigned you ${this._castDisplayName(fallback)}! Pick any open star below.`,
    };
  }

  _castDisplayName(castId) {
    const map = {
      alpaca: 'Alfonso',
      capybara: 'Mochi',
      shiba: 'Banzai',
      frog: 'Croak',
      cockatoo: 'Koko',
      bear: 'Olga',
      raccoon: 'Houdini',
      hamster: 'Nibbles',
      octopus: 'Tako',
      pigeon: 'Pidge',
      chameleon: 'Camo',
      calico: 'Mikan',
      owl: 'Grump & Hoot',
      goat: 'Rocco',
      mouse: 'Dr. Squeaks',
      hippo: 'Maestra Bella',
    };
    return map[castId] || castId;
  }

  createRoom({ hostName, castId, isTvHost = false, ws }) {
    const code = this.generateRoomCode();
    const room = {
      code,
      createdAt: Date.now(),
      lastActivity: Date.now(),
      phase: 'lobby',
      mode: 'vs',
      ramp: 'classic', // chill | classic | chaos
      botDifficulty: 'normal', // chill | normal | spicy
      partyPreset: 'quick', // quick | grand | marathon | full | custom
      customGameIds: [],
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
      partyState: null,
      isArcadeParty: false,
      timers: [],
      intervals: [],
      cancelBots: null,
      leaderId: null,
    };

    if (isTvHost) {
      const tvId = `tv_${crypto.randomBytes(4).toString('hex')}`;
      room.hostId = tvId;
      room.tvClients.add({ id: tvId, ws });
      this.rooms.set(code, room);
      return { room, player: null, tvId, notice: null };
    }

    const assign = this.resolveCastAssignment(room, castId, { isBot: false, allowAutoFallback: true });
    const player = this._makePlayer(room, {
      name: hostName || 'Host',
      castId: assign.castId,
      ws,
      isBot: false,
    });
    room.hostId = player.id;
    room.players.push(player);
    this.rooms.set(code, room);
    return { room, player, tvId: null, notice: assign.notice };
  }

  getRoom(code) {
    if (!code) return null;
    return this.rooms.get(String(code).toUpperCase().trim()) || null;
  }

  getMaxPlayers(room) {
    return room?.mode === 'bonkparty' ? CONFIG.PARTY_MAX_PLAYERS : CONFIG.MAX_PLAYERS;
  }

  enforceModePlayerCap(room) {
    const cap = this.getMaxPlayers(room);
    let trimmedBots = 0;
    while (room.players.length > cap) {
      const botIdx = [...room.players].reverse().findIndex((p) => p.isBot);
      if (botIdx === -1) break;
      const actualIdx = room.players.length - 1 - botIdx;
      room.players.splice(actualIdx, 1);
      trimmedBots++;
    }
    const excessHumans = Math.max(0, room.players.length - cap);
    return { cap, trimmedBots, excessHumans };
  }

  joinRoom(code, { name, castId, isTvHost = false, ws }) {
    const room = this.getRoom(code);
    if (!room) return { error: `Channel "${code}" not found! Check the 4-letter code.` };
    room.lastActivity = Date.now();

    if (isTvHost) {
      const tvId = `tv_${crypto.randomBytes(4).toString('hex')}`;
      room.tvClients.add({ id: tvId, ws });
      return { room, player: null, tvId, notice: null };
    }

    const cap = this.getMaxPlayers(room);
    if (room.players.length >= cap) {
      return {
        error: room.mode === 'bonkparty'
          ? `SUPER BONK PARTY!! is full (${cap}/${cap} players max)! Watch in TV Host Mode instead.`
          : `Studio is full (${cap}/${cap} players)! Watch in TV Host Mode instead.`,
      };
    }
    if (room.phase !== 'lobby') {
      return { error: 'Show is already LIVE! Wait for the next broadcast or open TV View.' };
    }

    const assign = this.resolveCastAssignment(room, castId, { isBot: false, allowAutoFallback: true });
    const player = this._makePlayer(room, {
      name: name || `Star ${room.players.length + 1}`,
      castId: assign.castId,
      ws,
      isBot: false,
    });
    room.players.push(player);
    if (!room.hostId) room.hostId = player.id;
    return { room, player, tvId: null, notice: assign.notice };
  }

  updateProfile(room, playerId, { name, castId }) {
    const p = room.players.find((pl) => pl.id === playerId);
    if (!p) return { ok: false, error: 'Player not found.' };

    let castLocked = null;
    if (castId != null && castId !== p.castId) {
      const assign = this.resolveCastAssignment(room, castId, {
        forPlayerId: p.id,
        isBot: p.isBot,
        allowAutoFallback: false,
      });
      if (!assign.ok) {
        castLocked = { castId: assign.castId, lockedBy: assign.lockedBy };
      } else {
        p.castId = assign.castId;
      }
    }

    if (name !== undefined && String(name).trim().length > 0) {
      p.name = this.ensureUniqueName(room, name, p.id);
    }

    return { ok: !castLocked, player: p, castLocked };
  }

  toggleReady(room, playerId) {
    const p = room.players.find((pl) => pl.id === playerId);
    if (!p || p.isBot) return null;
    p.ready = !p.ready;
    return p;
  }

  addBot(room) {
    const cap = this.getMaxPlayers(room);
    if (room.players.length >= cap) return null;
    const freeCast = this.findFreeCastId(room);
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

  fillBots(room, targetCount = null) {
    const cap = this.getMaxPlayers(room);
    const limit = targetCount == null ? cap : Math.min(cap, targetCount);
    const added = [];
    while (room.players.length < limit) {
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
      try { room.cancelBots(); } catch { /* ignore */ }
      room.cancelBots = null;
    }
    for (const t of room.timers) clearTimeout(t);
    room.timers = [];
    if (room.intervals) {
      for (const iv of room.intervals) clearInterval(iv);
      room.intervals = [];
    }
  }

  _makePlayer(room, { name, castId, ws, isBot }) {
    const uniqueName = this.ensureUniqueName(room, name || 'Player');
    const chosenCast = CONFIG.CAST_IDS.includes(castId) ? castId : this.findFreeCastId(room);
    return {
      id: `p_${crypto.randomBytes(4).toString('hex')}`,
      name: uniqueName,
      castId: chosenCast,
      ws,
      isBot: Boolean(isBot),
      connected: true,
      ready: Boolean(isBot),
      score: 0,
      streak: 0,
      bestStreak: 0,
      wins: 0,
      fails: 0,
      fastWins: 0,
      bossWins: 0,
      stickersSent: 0,
      lives: CONFIG.KNOCKOUT_LIVES,
      eliminated: false,
      roundStatus: 'ready',
      roundProgress: 0,
      // Party stats (Super BONK Party + Late Night BONK)
      screwsLeft: 2,
      partyStats: {
        kos: 0,
        survivals: 0,
        fastHits: 0,
        fooledCount: 0,
        screwsLanded: 0,
        comedyVotes: 0,
        comebackPts: 0,
        disasters: 0,
      },
    };
  }

  serializeRoom(room) {
    return {
      code: room.code,
      phase: room.phase,
      mode: room.mode,
      maxPlayers: this.getMaxPlayers(room),
      ramp: room.ramp,
      botDifficulty: room.botDifficulty || 'normal',
      partyPreset: room.partyPreset,
      customGameIds: room.customGameIds || [],
      roundLimit: room.roundLimit,
      roundIndex: room.roundIndex,
      speedTier: room.speedTier,
      teamLives: room.teamLives,
      teamScore: room.teamScore,
      hostId: room.hostId,
      bombHolderId: room.bombHolderId,
      hasTvScreen: room.tvClients.size > 0,
      isArcadeParty: Boolean(room.isArcadeParty),
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        castId: p.castId,
        isBot: p.isBot,
        connected: p.connected,
        ready: p.ready,
        score: p.score,
        streak: p.streak,
        bestStreak: p.bestStreak,
        wins: p.wins,
        fails: p.fails,
        lives: p.lives,
        eliminated: p.eliminated,
        roundStatus: p.roundStatus,
        roundProgress: p.roundProgress,
        screwsLeft: p.screwsLeft,
      })),
    };
  }

  serializeRoomPeek(room) {
    const modeCfg = CONFIG.MODES[room.mode] || CONFIG.MODES.vs;
    return {
      ok: true,
      code: room.code,
      phase: room.phase,
      mode: room.mode,
      modeName: modeCfg.name,
      modeIcon: modeCfg.icon,
      modeBadge: modeCfg.badge,
      playerCount: room.players.length,
      maxPlayers: this.getMaxPlayers(room),
      hasTvScreen: room.tvClients.size > 0,
      takenCastIds: room.players.filter((p) => !p.isBot).map((p) => p.castId),
      botCastIds: room.players.filter((p) => p.isBot).map((p) => p.castId),
      players: room.players.map((p) => ({
        name: p.name,
        castId: p.castId,
        isBot: p.isBot,
        isHost: p.id === room.hostId,
        ready: p.ready,
      })),
    };
  }

  sendToPlayer(room, playerId, payload) {
    const p = room.players.find((pl) => pl.id === playerId);
    if (p && p.ws && p.ws.readyState === 1) {
      try { p.ws.send(JSON.stringify(payload)); } catch { /* ignore */ }
    }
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
