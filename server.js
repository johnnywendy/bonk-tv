'use strict';

const http = require('http');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');
const CONFIG = require('./server/config');
const { MICROGAMES } = require('./server/microgameCatalog');
const RoomManager = require('./server/roomManager');
const GameEngine = require('./server/gameEngine');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const rm = new RoomManager();
const engine = new GameEngine(rm);

app.use(express.static(path.join(__dirname, 'public'), { etag: false, maxAge: 0 }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'bonk-tv',
    rooms: rm.rooms.size,
    games: MICROGAMES.length,
    cast: CONFIG.CAST_IDS.length,
  });
});

app.get('/api/catalog', (_req, res) => {
  res.json({
    games: MICROGAMES,
    modes: CONFIG.MODES,
    ramps: CONFIG.RAMPS,
    speedTiers: CONFIG.SPEED_TIERS,
  });
});

wss.on('connection', (ws) => {
  const session = { roomCode: null, playerId: null, tvId: null };

  const send = (payload) => {
    if (ws.readyState === 1) ws.send(JSON.stringify(payload));
  };

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }

    if (msg.type === 'create_room') {
      const { room, player, tvId } = rm.createRoom({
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
        room: rm.serializeRoom(room),
      });
      return;
    }

    if (msg.type === 'join_room') {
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
      session.roomCode = res.room.code;
      session.playerId = res.player ? res.player.id : null;
      session.tvId = res.tvId || null;
      send({
        type: 'room_joined',
        playerId: session.playerId,
        tvId: session.tvId,
        isTvHost: Boolean(res.tvId),
        room: rm.serializeRoom(res.room),
      });
      rm.broadcast(res.room, { type: 'room_state', room: rm.serializeRoom(res.room) });
      return;
    }

    const room = rm.getRoom(session.roomCode);
    if (!room) return;
    room.lastActivity = Date.now();
    const myActorId = session.playerId || session.tvId;
    const isHost = room.hostId === myActorId;

    if (msg.type === 'update_profile' && session.playerId) {
      const p = room.players.find((pl) => pl.id === session.playerId);
      if (p) {
        if (msg.name) p.name = String(msg.name).trim().slice(0, 14) || p.name;
        if (CONFIG.CAST_IDS.includes(msg.castId)) p.castId = msg.castId;
        rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      }
      return;
    }

    if (msg.type === 'set_mode' && isHost && room.phase === 'lobby') {
      if (CONFIG.MODES[msg.mode]) {
        room.mode = msg.mode;
        rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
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

    if (msg.type === 'add_bot' && isHost && room.phase === 'lobby') {
      rm.addBot(room);
      rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
      return;
    }

    if (msg.type === 'fill_bots' && isHost && room.phase === 'lobby') {
      rm.fillBots(room, CONFIG.MAX_PLAYERS);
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
        // In TV Host mode with 0 phones joined yet, auto-add 2 bots so user can preview or tell them to join
        send({ type: 'error_msg', error: 'Add at least 1 player or click Fill Bots to start the show!' });
        return;
      }
      engine.startMatch(room);
      return;
    }

    if (msg.type === 'return_lobby' && isHost) {
      rm.clearTimers(room);
      room.phase = 'lobby';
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

    if (msg.type === 'send_sticker') {
      const p = room.players.find((pl) => pl.id === session.playerId);
      const sticker = String(msg.sticker || 'BONK!! 💥').slice(0, 18);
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
    const room = rm.getRoom(session.roomCode);
    if (!room) return;
    if (session.playerId) {
      rm.removePlayer(room, session.playerId);
      rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
    } else if (session.tvId) {
      rm.removeTvClient(room, session.tvId);
      rm.broadcast(room, { type: 'room_state', room: rm.serializeRoom(room) });
    }
  });
});

server.listen(CONFIG.PORT, CONFIG.HOST, () => {
  console.log(`BONK TV!! Channel 88 live at http://${CONFIG.HOST}:${CONFIG.PORT}`);
});
