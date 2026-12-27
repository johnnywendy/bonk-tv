'use strict';

/**
 * BONK TV!! v3 — Unified Authoritative Party Game Engine
 * Drives BOTH:
 *   - SUPER BONK PARTY!! (`bonkparty` — 25 Mario Party-style zero-typing games + Bonus Stars!)
 *   - LATE NIGHT BONK!!  (`latenight` — 10 Jackbox + YDKJ comedy/trivia games + BONK SCREW + Halftime + Bonk Attack Finale!)
 *
 * Theatrical 4-Beat Broadcast Lifecycle per game:
 *   1. intro      (Live-scene pre-roll + Channel 88 Game Card + 3-2-1-GO!! — optional host skip)
 *   2. play       (20Hz authoritative sim & multi-phase gameplay)
 *   3. outro      (Freeze/FINISH!! + golden spotlight on winner + floating point-delta popups)
 *   4. scoreboard (Broadcast standings + Halftime Spotlight or Bonus Stars -> next game / gameover)
 */

const { PARTY_BY_ID, pickPartyPlaylist } = require('./partyGameCatalog');
const BONK_ARENA = require('./partyGames/bonkPartyArena');
const BONK_ACTION = require('./partyGames/bonkPartyAction');
const BONK_RACE = require('./partyGames/bonkPartyRace');
const LATE_JACKBOX = require('./partyGames/lateNightJackbox');
const LATE_YDKJ = require('./partyGames/lateNightYdkj');
const { scheduleBotStickers } = require('./botController');

const GAME_FACTORIES = {
  ...BONK_ARENA,
  ...BONK_ACTION,
  ...BONK_RACE,
  ...LATE_JACKBOX,
  ...LATE_YDKJ,
};

class PartyGameEngine {
  constructor(roomManager) {
    this.rm = roomManager;
  }

  startMatch(room, { singleGameId = null } = {}) {
    this.rm.clearTimers(room);
    room.lastActivity = Date.now();
    room.roundIndex = 0;

    let playlist;
    if (singleGameId && PARTY_BY_ID[singleGameId]) {
      playlist = [PARTY_BY_ID[singleGameId]];
    } else {
      playlist = pickPartyPlaylist(room.mode, room.partyPreset, room.customGameIds);
    }

    for (const p of room.players) {
      p.score = 0;
      p.wins = 0;
      p.fails = 0;
      p.streak = 0;
      p.bestStreak = 0;
      p.stickersSent = 0;
      p.eliminated = false;
      p.screwsLeft = 2;
      p.partyStats = {
        kos: 0,
        survivals: 0,
        fastHits: 0,
        fooledCount: 0,
        screwsLanded: 0,
        comedyVotes: 0,
        comebackPts: 0,
        disasters: 0,
      };
    }

    room.partyState = {
      mode: room.mode,
      playlist,
      gameIdx: -1,
      active: null,
      subPhase: 'idle', // intro | play | outro | scoreboard | bonus_stars
      eventsQueue: [],
      deltas: new Map(), // playerId -> { total, tags: [] }
      isSingleArcade: Boolean(singleGameId),
    };
    room.roundLimit = playlist.length;

    this.nextGame(room);
  }

  nextGame(room) {
    this.rm.clearTimers(room);
    const ps = room.partyState;
    if (!ps) return;
    if (!room.players.length) {
      this._finishMatch(room);
      return;
    }

    ps.gameIdx += 1;
    if (ps.gameIdx >= ps.playlist.length) {
      if (room.mode === 'bonkparty' && !ps.isSingleArcade && room.players.length >= 2) {
        this._runBonusStars(room);
      } else {
        this._finishMatch(room);
      }
      return;
    }

    room.roundIndex = ps.gameIdx + 1;
    const meta = ps.playlist[ps.gameIdx];
    const factory = GAME_FACTORIES[meta.id];
    if (!factory) {
      this.nextGame(room);
      return;
    }

    // Comeback Screw Recharge in Late Night BONK: trailing half gets +1 screw (max 2) on round 3+
    if (room.mode === 'latenight' && ps.gameIdx >= 2 && ps.gameIdx < ps.playlist.length - 1) {
      const sorted = [...room.players].sort((a, b) => a.score - b.score);
      const trailCount = Math.max(1, Math.floor(sorted.length / 2));
      for (let i = 0; i < trailCount; i++) {
        if (sorted[i].screwsLeft < 2) sorted[i].screwsLeft += 1;
      }
    }

    ps.eventsQueue = [];
    ps.deltas = new Map();
    for (const p of room.players) ps.deltas.set(p.id, { total: 0, tags: [] });

    let finishedEarly = false;
    const ctx = {
      players: room.players,
      meta,
      botDifficulty: room.botDifficulty || 'normal',
      durationSec: meta.durationMs / 1000,
      emitEvent: (ev) => {
        ps.eventsQueue.push(ev);
      },
      addPoints: (playerId, delta, label) => {
        const p = room.players.find((x) => x.id === playerId);
        if (!p) return;
        const d = Math.round(Number(delta) || 0);
        const prevScore = p.score;
        p.score = Math.max(0, p.score + d);
        const actualDelta = p.score - prevScore;
        const rec = ps.deltas.get(playerId) || { total: 0, tags: [] };
        rec.total += actualDelta;
        if (label && rec.tags.length < 4) rec.tags.push(label);
        ps.deltas.set(playerId, rec);
      },
      recordStat: (playerId, key, inc = 1) => {
        const p = room.players.find((x) => x.id === playerId);
        if (p && p.partyStats && key in p.partyStats) p.partyStats[key] += inc;
      },
      finishNow: (headline) => {
        if (finishedEarly || ps.subPhase !== 'play') return;
        finishedEarly = true;
        this._enterOutro(room, headline);
      },
    };

    let instance;
    try {
      instance = factory(ctx);
    } catch (err) {
      console.error(`[PartyEngine] factory error in ${meta.id}:`, err);
      this.nextGame(room);
      return;
    }
    ps.active = {
      meta,
      instance,
      elapsed: 0,
      durationSec: meta.durationMs / 1000,
      introMs: meta.introMs || 3800,
      outroMs: meta.outroMs || 3200,
    };

    room.phase = 'party_intro';
    ps.subPhase = 'intro';

    // Broadcast live-scene pre-roll intro with initial scene snapshot so canvas renders IMMEDIATELY!
    this._broadcastPhase(room, 'party_intro', {
      gameIdx: ps.gameIdx,
      totalGames: ps.playlist.length,
      meta,
      introMs: ps.active.introMs,
      durationMs: meta.durationMs,
      isFinale: meta.id === 'bonk-attack',
    });

    const t = setTimeout(() => this._beginActivePlay(room), ps.active.introMs);
    room.timers.push(t);
  }

  skipIntro(room) {
    const ps = room.partyState;
    if (!ps || ps.subPhase !== 'intro') return;
    this.rm.clearTimers(room);
    this._beginActivePlay(room);
  }

  _beginActivePlay(room) {
    const ps = room.partyState;
    if (!ps || !ps.active || ps.subPhase !== 'intro') return;
    this.rm.clearTimers(room);
    room.phase = 'party_play';
    ps.subPhase = 'play';
    ps.active.elapsed = 0;

    this._broadcastPhase(room, 'party_play', {
      meta: ps.active.meta,
      durationMs: ps.active.meta.durationMs,
    });

    // 30Hz authoritative simulation tick (paired with 60/120Hz client snapshot interpolation!)
    let lastTickMs = Date.now();
    const iv = setInterval(() => {
      if (!room.partyState || room.partyState.subPhase !== 'play' || !room.partyState.active) return;
      const act = room.partyState.active;
      const nowMs = Date.now();
      const dt = Math.min(0.05, Math.max(0.015, (nowMs - lastTickMs) / 1000));
      lastTickMs = nowMs;
      act.elapsed += dt;
      try {
        act.instance.tick(dt, act.elapsed);
      } catch (err) {
        console.error(`[PartyEngine] tick error in ${act.meta.id}:`, err);
      }
      if (room.partyState.subPhase !== 'play') return;

      this._broadcastStateTick(room);

      if (act.elapsed >= act.durationSec) {
        this._enterOutro(room, 'TIME!!');
      }
    }, 33);
    room.intervals.push(iv);
  }

  handleAction(room, playerId, action) {
    const ps = room.partyState;
    if (!ps || ps.subPhase !== 'play' || !ps.active || !action) return;
    try {
      ps.active.instance.onAction(playerId, action);
    } catch (err) {
      console.error(`[PartyEngine] action error in ${ps.active.meta.id}:`, err);
    }
  }

  handlePlayerLeave(room, playerId) {
    const ps = room.partyState;
    if (!ps) return;
    if (ps.active && ps.active.instance && typeof ps.active.instance.onPlayerLeave === 'function') {
      try {
        ps.active.instance.onPlayerLeave(playerId);
      } catch (err) {
        console.error(`[PartyEngine] onPlayerLeave error in ${ps.active.meta.id}:`, err);
      }
    }
    if (!room.players.length && room.phase !== 'lobby' && room.phase !== 'gameover') {
      this._finishMatch(room);
    }
  }

  _enterOutro(room, earlyHeadline = '') {
    const ps = room.partyState;
    if (!ps || !ps.active || ps.subPhase === 'outro') return;
    this.rm.clearTimers(room);
    room.phase = 'party_outro';
    ps.subPhase = 'outro';

    let fin = { winners: [], headline: earlyHeadline || 'FINISH!!' };
    try {
      fin = ps.active.instance.finalize() || fin;
    } catch (err) {
      console.error(`[PartyEngine] finalize error in ${ps.active.meta.id}:`, err);
    }

    for (const wid of fin.winners || []) {
      const p = room.players.find((x) => x.id === wid);
      if (p) p.wins += 1;
    }

    const deltasObj = {};
    for (const [pid, rec] of ps.deltas.entries()) {
      deltasObj[pid] = rec;
    }

    this._broadcastPhase(room, 'party_outro', {
      meta: ps.active.meta,
      winners: fin.winners || [],
      headline: fin.headline || earlyHeadline || 'FINISH!!',
      deltas: deltasObj,
      outroMs: ps.active.outroMs,
    });

    const t = setTimeout(() => this._enterScoreboard(room), ps.active.outroMs);
    room.timers.push(t);
  }

  _enterScoreboard(room) {
    const ps = room.partyState;
    if (!ps) return;
    this.rm.clearTimers(room);

    if (ps.isSingleArcade || !room.players.length) {
      this._finishMatch(room);
      return;
    }

    room.phase = 'party_scoreboard';
    ps.subPhase = 'scoreboard';

    const standings = [...room.players]
      .sort((a, b) => b.score - a.score || b.wins - a.wins)
      .map((p, i) => ({
        rank: i + 1,
        id: p.id,
        name: p.name,
        castId: p.castId,
        score: p.score,
        wins: p.wins,
        screwsLeft: p.screwsLeft,
        delta: ps.deltas.get(p.id)?.total || 0,
      }));

    const isHalftime =
      room.mode === 'latenight' &&
      ps.playlist.length >= 5 &&
      ps.gameIdx === Math.floor((ps.playlist.length - 1) / 2) - 1;
    const nextMeta = ps.playlist[ps.gameIdx + 1] || null;

    this.rm.broadcast(room, {
      type: 'party_scoreboard',
      room: this.rm.serializeRoom(room),
      gameIdx: ps.gameIdx,
      totalGames: ps.playlist.length,
      standings,
      isHalftime,
      nextGame: nextMeta ? { id: nextMeta.id, title: nextMeta.title, tagline: nextMeta.tagline, star: nextMeta.star } : null,
      waitMs: isHalftime ? 4200 : 3400,
    });

    scheduleBotStickers(room, (bot, sticker) => {
      this.rm.broadcast(room, {
        type: 'sticker_bomb',
        playerId: bot.id,
        name: bot.name,
        castId: bot.castId,
        sticker,
      });
    });

    const t = setTimeout(() => this.nextGame(room), isHalftime ? 4200 : 3400);
    room.timers.push(t);
  }

  _runBonusStars(room) {
    const ps = room.partyState;
    this.rm.clearTimers(room);
    if (!room.players.length) {
      this._finishMatch(room);
      return;
    }

    const stars = [];
    const koStar = [...room.players].sort((a, b) => b.partyStats.kos - a.partyStats.kos)[0];
    if (koStar && koStar.partyStats.kos > 0) {
      koStar.score += 300;
      stars.push({ icon: '🥊', title: 'KO BONK STAR', winnerId: koStar.id, winner: koStar.name, castId: koStar.castId, bonus: 300, note: `${koStar.partyStats.kos} studio knockouts!` });
    }
    const survStar = [...room.players].sort((a, b) => b.partyStats.survivals - a.partyStats.survivals || b.wins - a.wins)[0];
    if (survStar && (survStar.partyStats.survivals > 0 || survStar.wins > 0)) {
      survStar.score += 300;
      stars.push({ icon: '🛡️', title: 'CLUTCH SURVIVOR STAR', winnerId: survStar.id, winner: survStar.name, castId: survStar.castId, bonus: 300, note: `${survStar.wins} mini-game victories!` });
    }
    const fastStar = [...room.players].sort((a, b) => b.partyStats.fastHits - a.partyStats.fastHits)[0];
    if (fastStar && fastStar.partyStats.fastHits > 0) {
      fastStar.score += 300;
      stars.push({ icon: '⚡', title: 'FASTEST THUMBS STAR', winnerId: fastStar.id, winner: fastStar.name, castId: fastStar.castId, bonus: 300, note: 'Unstoppable arcade reflexes!' });
    }

    if (!stars.length) {
      this._finishMatch(room);
      return;
    }

    room.phase = 'party_bonus_stars';
    ps.subPhase = 'bonus_stars';

    this.rm.broadcast(room, {
      type: 'party_bonus_stars',
      room: this.rm.serializeRoom(room),
      stars,
      waitMs: 4600,
    });

    const t = setTimeout(() => this._finishMatch(room), 4600);
    room.timers.push(t);
  }

  _finishMatch(room) {
    this.rm.clearTimers(room);
    room.phase = 'gameover';
    const standings = [...room.players].sort((a, b) => b.score - a.score || b.wins - a.wins);
    const awards = this._buildPartyAwards(room, standings);

    this.rm.broadcast(room, {
      type: 'match_gameover',
      room: this.rm.serializeRoom(room),
      standings: standings.map((p, idx) => ({
        rank: idx + 1,
        id: p.id,
        name: p.name,
        castId: p.castId,
        score: p.score,
        wins: p.wins,
        fails: p.fails,
        bestStreak: p.bestStreak,
      })),
      awards,
      isPartyMode: true,
      partyMode: room.mode,
      isSingleArcade: Boolean(room.partyState?.isSingleArcade),
    });
  }

  _buildPartyAwards(room, players) {
    if (!players.length) return [];
    const awards = [];
    const top = players[0];
    awards.push({
      icon: '👑',
      title: room.mode === 'latenight' ? 'LATE NIGHT LEGEND' : 'SUPER BONK SUPERSTAR',
      winner: top.name,
      castId: top.castId,
      note: `${top.score.toLocaleString()} pts • ${top.wins} wins`,
    });

    if (room.mode === 'bonkparty') {
      const ko = [...players].sort((a, b) => b.partyStats.kos - a.partyStats.kos)[0];
      if (ko && ko.partyStats.kos > 0) {
        awards.push({ icon: '🥊', title: 'ARENA BOSS', winner: ko.name, castId: ko.castId, note: `${ko.partyStats.kos} rivals sent flying!` });
      }
      const surv = [...players].sort((a, b) => b.partyStats.survivals - a.partyStats.survivals)[0];
      if (surv && surv.partyStats.survivals > 0) {
        awards.push({ icon: '🛡️', title: 'CLUTCH SURVIVOR', winner: surv.name, castId: surv.castId, note: `${surv.partyStats.survivals} clutch finishes!` });
      }
      const fast = [...players].sort((a, b) => b.partyStats.fastHits - a.partyStats.fastHits)[0];
      if (fast && fast.partyStats.fastHits > 0) {
        awards.push({ icon: '📸', title: 'PHOTOBOMB MENACE', winner: fast.name, castId: fast.castId, note: 'Fastest thumbs on Channel 88!' });
      }
    } else {
      const liar = [...players].sort((a, b) => b.partyStats.fooledCount - a.partyStats.fooledCount)[0];
      if (liar && liar.partyStats.fooledCount > 0) {
        awards.push({ icon: '🎭', title: 'MASTER LIAR', winner: liar.name, castId: liar.castId, note: `Fooled ${liar.partyStats.fooledCount} rivals!` });
      }
      const screw = [...players].sort((a, b) => b.partyStats.screwsLanded - a.partyStats.screwsLanded)[0];
      if (screw && screw.partyStats.screwsLanded > 0) {
        awards.push({ icon: '🔩', title: 'SCREW ARTIST', winner: screw.name, castId: screw.castId, note: `${screw.partyStats.screwsLanded} brutal sabotages!` });
      }
      const comic = [...players].sort((a, b) => b.partyStats.comedyVotes - a.partyStats.comedyVotes)[0];
      if (comic && comic.partyStats.comedyVotes > 0) {
        awards.push({ icon: '🎤', title: 'COMEDY GOLD', winner: comic.name, castId: comic.castId, note: 'Stole the couch votes!' });
      }
      const comeback = [...players].sort((a, b) => b.partyStats.comebackPts - a.partyStats.comebackPts)[0];
      if (comeback && comeback.partyStats.comebackPts > 0) {
        awards.push({ icon: '⚡', title: 'COMEBACK KID', winner: comeback.name, castId: comeback.castId, note: `+${comeback.partyStats.comebackPts} in Bonk Attack!` });
      }
    }

    const disaster = [...players].sort((a, b) => b.partyStats.disasters - a.partyStats.disasters)[0];
    if (disaster && disaster.partyStats.disasters > 0 && players.length > 1) {
      awards.push({ icon: '💥', title: 'CERTIFIED DISASTER', winner: disaster.name, castId: disaster.castId, note: `${disaster.partyStats.disasters} hilarious wipeouts!` });
    }
    return awards.slice(0, 4);
  }

  _broadcastPhase(room, type, extra = {}) {
    const ps = room.partyState;
    const baseRoom = this.rm.serializeRoom(room);
    const events = ps.eventsQueue.splice(0, ps.eventsQueue.length);

    for (const p of room.players) {
      if (p.ws && p.ws.readyState === 1) {
        const snap = ps.active ? ps.active.instance.getSnapshot(p.id) : null;
        try {
          p.ws.send(JSON.stringify({ type, room: baseRoom, snap, events, ...extra }));
        } catch { /* ignore */ }
      }
    }
    const tvSnap = ps.active ? ps.active.instance.getSnapshot(null) : null;
    for (const tv of room.tvClients) {
      if (tv.ws && tv.ws.readyState === 1) {
        try {
          tv.ws.send(JSON.stringify({ type, room: baseRoom, snap: tvSnap, events, ...extra }));
        } catch { /* ignore */ }
      }
    }
  }

  _broadcastStateTick(room) {
    const ps = room.partyState;
    if (!ps || !ps.active) return;
    const events = ps.eventsQueue.splice(0, ps.eventsQueue.length);
    const remainingSec = +Math.max(0, ps.active.durationSec - ps.active.elapsed).toFixed(1);
    const scores = Object.fromEntries(room.players.map((p) => [p.id, p.score]));
    const serverTs = Date.now();

    for (const p of room.players) {
      if (p.ws && p.ws.readyState === 1) {
        const snap = ps.active.instance.getSnapshot(p.id);
        try {
          p.ws.send(JSON.stringify({ type: 'party_tick', snap, events, remainingSec, scores, serverTs }));
        } catch { /* ignore */ }
      }
    }
    const tvSnap = ps.active.instance.getSnapshot(null);
    for (const tv of room.tvClients) {
      if (tv.ws && tv.ws.readyState === 1) {
        try {
          tv.ws.send(JSON.stringify({ type: 'party_tick', snap: tvSnap, events, remainingSec, scores, serverTs }));
        } catch { /* ignore */ }
      }
    }
  }
}

module.exports = PartyGameEngine;
