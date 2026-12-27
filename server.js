'use strict';

const http = require('http');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');
const CONFIG = require('./server/config');
const { MICROGAMES } = require('./server/microgameCatalog');
const { ALL_PARTY_GAMES, PARTY_BY_ID } = require('./server/partyGameCatalog');
const RoomManager = require('./server/roomManager');
const GameEngine = require('./server/gameEngine');
const PartyGameEngine = require('./server/partyGameEngine');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 256 * 1024 });
const rm = new RoomManager();
const engine = new GameEngine(rm);
const partyEngine = new PartyGameEngine(rm);

app.use(express.static(path.join(__dirname, 'public'), { etag: false, maxAge: 0 }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'bonk-tv',
    version: '4.0.0',
    rooms: rm.rooms.size,
    games: MICROGAMES.length,
    partyGames: ALL_PARTY_GAMES.length,
    totalGames: MICROGAMES.length + ALL_PARTY_GAMES.length,
    cast: CONFIG.CAST_IDS.length,
  });
});

app.get('/api/catalog', (_req, res) => {
  res.json({
    games: MICROGAMES,
    partyGames: ALL_PARTY_GAMES,
    modes: CONFIG.MODES,
    ramps: CONFIG.RAMPS,
    botDifficulties: CONFIG.BOT_DIFFICULTIES,
    partyPresets: CONFIG.PARTY_PRESETS,
    speedTiers: CONFIG.SPEED_TIERS,
    mutators: CONFIG.BROADCAST_MUTATORS,
    randomNames: CONFIG.RANDOM_NAMES,
  });
});

// Pre-Join Green Room Peek!
app.get('/api/room/:code', (req, res) => {
  const room = rm.getRoom(req.params.code);
  if (!room) {
    return res.status(404).json({ ok: false, error: `Channel "${String(req.params.code || '').toUpperCase()}" not found.` });
  }
  return res.json(rm.serializeRoomPeek(room));
});

wss.on('connection', (ws) => {
  const session = { roomCode: null, playerId: null, tvId: null };
  ws.on('error', () => {});

  const send = (payload) => {
    if (ws.readyState === 1) ws.send(JSON.stringify(payload));
  };

  const leaveCurrentRoom = () => {
    const prev = rm.getRoom(session.roomCode);
    if (!prev) return;
    if (session.playerId) {
      const leavingId = session.playerId;
      rm.removePlayer(prev, leavingId);
      partyEngine.handlePlayerLeave(prev, leavingId);
      rm.broadcast(prev, { type: 'room_state', room: rm.serializeRoom(prev) });
    } else if (session.tvId) {
      rm.removeTvClient(prev, session.tvId);
      rm.broadcast(prev, { type: 'room_state', room: rm.serializeRoom(prev) });
    }
    session.roomCode = null;
    session.playerId = null;
    session.tvId = null;
  };

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;

    if (msg.type === 'create_room') {
      leaveCurrentRoom();
      const { room, player, tvId, notice } = rm.createRoom({
        hostName: msg.name,
        castId: msg.castId,
        isTvHost: Boolean(msg.isTvHost),
        ws,
      });
      session.roomCode = room.code;
      session.playerId = player ? player.id : null;
      session.tvId = tvId || null;
      send({
        type: 'room_joined',
        playerId: session.playerId,
        tvId: session.tvId,
        isTvHost: Boolean(tvId),
        notice: notice || null,
        room: rm.serializeRoom(room),
      });
      return;
    }

    if (msg.type === 'join_room') {
      const targetCode = String(msg.code || '').trim().toUpperCase();
      if (targetCode && targetCode === session.roomCode) {
        leaveCurrentRoom();
      }
      const res = rm.joinRoom(msg.code, {
        name: msg.name,
        castId: msg.castId,
        isTvHost: Boolean(msg.isTvHost),
        ws,
      });
      if (res.error) {
        send({ type: 'error_msg', error: res.error });
        return;
      }
      if (session.roomCode && session.roomCode !== res.room.code) {
        leaveCurrentRoom();
      }
      session.roomCode = res.room.code;
      session.playerId = res.player ? res.player.id : null;
      session.tvId = res.tvId || null;
      send({
        type: 'room_joined',
        playerId: session.playerId,
        tvId: session.tvId,
        isTvHost: Boolean(res.tvId),
        notice: res.notice || null,
        room: rm.serializeRoom(res.room),
      });
      rm.broadcast(res.room, { type: 'room_state', room: rm.serializeRoom(res.room) });
      return;
    }

    // Instant-launch any of the Super BONK Party or Late Night BONK games in Solo Arcade with AI Bots!
    if (msg.type === 'start_arcade_party') {
      const meta = PARTY_BY_ID[msg.gameId];
      if (!meta) {
        send({ type: 'error_msg', error: 'Game not found in party catalog.' });
        return;
      }
      leaveCurrentRoom();
      const { room, player } = rm.createRoom({
        hostName: msg.name || 'Star',
        castId: msg.castId,
        isTvHost: false,
        ws,
      });
      room.mode = meta.mode;
      room.isArcadeParty = true;
      rm.fillBots(room, 4);
      session.roomCode = room.code;
      session.playerId = player.id;
      session.tvId = null;
      send({
        type: 'arcade_party_joined',
        playerId: player.id,
        room: rm.serializeRoom(room),
      });
      partyEngine.startMatch(room, { singleGameId: meta.id });
      return;
    }

    if (msg.type === 'leave_room') {
      leaveCurrentRoom();
      return;
    }

    const room = rm.getRoom(session.roomCode);
    if (!room) return;
    room.lastActivity = Date.now();
    const myActorId = session.playerId || session.tvId;
    const isHost = room.hostId === myActorId;

    if (msg.type === 'update_profile' && session.playerId && room.phase === 'lobby') {
      const res = rm.updateProfile(room, session.playerId, {
        name: msg.name,
        castId: msg.castId,
      });
      if (res.castLocked) {
        send({
          type: 'cast_locked',
          castId: res.castLocked.castId,
          lockedBy: res.castLocked.lockedBy,
        });
      }
      rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      return;
    }

    if (msg.type === 'toggle_ready' && session.playerId && room.phase === 'lobby') {
      rm.toggleReady(room, session.playerId);
      rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      return;
    }

    if (msg.type === 'set_mode' && isHost && room.phase === 'lobby') {
      if (CONFIG.MODES[msg.mode]) {
        const prevMode = room.mode;
        room.mode = msg.mode;
        if (prevMode !== msg.mode) {
          room.customGameIds = [];
          if (room.partyPreset === 'custom') room.partyPreset = 'quick';
        }
        if (msg.mode === 'bonkparty' && !CONFIG.PARTY_PRESETS.bonkparty[room.partyPreset]) {
          room.partyPreset = 'quick';
        } else if (msg.mode === 'latenight' && !CONFIG.PARTY_PRESETS.latenight[room.partyPreset]) {
          room.partyPreset = 'quick';
        }
        const capInfo = rm.enforceModePlayerCap(room);
        rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
        if (capInfo.excessHumans > 0) {
          send({
            type: 'error_msg',
            error: `SUPER BONK PARTY!! is capped at ${capInfo.cap} players max (${room.players.length} humans seated). Switch to an 8-player mode or move extra players to TV View.`,
          });
        }
      }
      return;
    }

    if (msg.type === 'set_ramp' && isHost && room.phase === 'lobby') {
      if (CONFIG.RAMPS[msg.ramp]) {
        room.ramp = msg.ramp;
        rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      }
      return;
    }

    if (msg.type === 'set_bot_difficulty' && isHost && room.phase === 'lobby') {
      if (CONFIG.BOT_DIFFICULTIES[msg.difficulty]) {
        room.botDifficulty = msg.difficulty;
        rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      }
      return;
    }

    if (msg.type === 'set_party_preset' && isHost && room.phase === 'lobby') {
      const presets = CONFIG.PARTY_PRESETS[room.mode];
      if (presets && presets[msg.preset]) {
        room.partyPreset = msg.preset;
        rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      }
      return;
    }

    if (msg.type === 'set_custom_games' && isHost && room.phase === 'lobby') {
      if (Array.isArray(msg.gameIds)) {
        room.customGameIds = msg.gameIds
          .filter((id) => PARTY_BY_ID[id]?.mode === room.mode)
          .slice(0, 12);
        if (room.customGameIds.length > 0) room.partyPreset = 'custom';
        rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      }
      return;
    }

    if (msg.type === 'add_bot' && isHost && room.phase === 'lobby') {
      const added = rm.addBot(room);
      if (!added) {
        const cap = rm.getMaxPlayers(room);
        send({ type: 'error_msg', error: `Lobby is full (${cap}/${cap} players max for this mode)!` });
      }
      rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      return;
    }

    if (msg.type === 'fill_bots' && isHost && room.phase === 'lobby') {
      rm.fillBots(room, rm.getMaxPlayers(room));
      rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      return;
    }

    if (msg.type === 'remove_bot' && isHost && room.phase === 'lobby') {
      const target = room.players.find((p) => p.id === msg.botId && p.isBot);
      if (target) {
        rm.removePlayer(room, target.id);
        rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      }
      return;
    }

    if (msg.type === 'start_game' && isHost && (room.phase === 'lobby' || room.phase === 'gameover')) {
      if (room.players.length === 0) {
        send({ type: 'error_msg', error: 'Add at least 1 player or click Fill Bots to start the show!' });
        return;
      }
      if (room.mode === 'bonkparty' || room.mode === 'latenight') {
        const capInfo = rm.enforceModePlayerCap(room);
        if (capInfo.excessHumans > 0) {
          send({
            type: 'error_msg',
            error: `SUPER BONK PARTY!! allows at most ${capInfo.cap} players (${room.players.length} humans seated).`,
          });
          return;
        }
        // Ensure at least 2 players (auto-add AI stars up to 4 if solo human clicks GO LIVE!)
        if (room.players.length < 2) {
          rm.fillBots(room, Math.min(4, rm.getMaxPlayers(room)));
          rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
        }
        partyEngine.startMatch(room);
      } else {
        engine.startMatch(room);
      }
      return;
    }

    if (msg.type === 'return_lobby' && isHost) {
      rm.clearTimers(room);
      room.phase = 'lobby';
      room.partyState = null;
      room.currentRound = null;
      for (const p of room.players) {
        if (!p.isBot) p.ready = false;
      }
      rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      return;
    }

    if (msg.type === 'round_progress' && session.playerId) {
      engine.handleProgress(room, session.playerId, msg.progress);
      return;
    }

    if (msg.type === 'round_submit' && session.playerId) {
      engine.handleResult(room, session.playerId, msg.passed, msg.bonus);
      return;
    }

    if (msg.type === 'party_action' && session.playerId) {
      partyEngine.handleAction(room, session.playerId, msg.action);
      return;
    }

    if (msg.type === 'party_skip_intro' && isHost) {
      partyEngine.skipIntro(room);
      return;
    }

    if (msg.type === 'send_sticker') {
      const p = room.players.find((pl) => pl.id === session.playerId);
      const sticker = String(msg.sticker || 'BONK!! 💥').slice(0, 22);
      if (p) p.stickersSent += 1;
      rm.broadcast(room, {
        type: 'sticker_bomb',
        playerId: session.playerId || session.tvId,
        name: p ? p.name : 'TV STUDIO',
        castId: p ? p.castId : 'calico',
        sticker,
      });
    }
  });

  ws.on('close', () => {
    leaveCurrentRoom();
  });
});

server.listen(CONFIG.PORT, CONFIG.HOST, () => {
  console.log(`BONK TV!! v4 Channel 88 live at http://${CONFIG.HOST}:${CONFIG.PORT} (${MICROGAMES.length} Micro-Blitz + ${ALL_PARTY_GAMES.length} party games, ${CONFIG.CAST_IDS.length} cast stars)`);
});
