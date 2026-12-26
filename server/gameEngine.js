'use strict';

const CONFIG = require('./config');
const { pickGame } = require('./microgameCatalog');
const { scheduleBotActions, scheduleBotStickers } = require('./botController');

class GameEngine {
  constructor(roomManager) {
    this.rm = roomManager;
  }

  startMatch(room) {
    this.rm.clearTimers(room);
    room.lastActivity = Date.now();
    room.roundIndex = 0;
    room.speedTier = 1;
    room.recentGameIds = [];
    room.teamLives = CONFIG.ENDLESS_LIVES;
    room.teamScore = 0;
    room.leaderId = null;
    room.roundLimit = room.mode === 'coop' ? CONFIG.COOP_ROUNDS : room.mode === 'endless' ? 99 : CONFIG.DEFAULT_ROUNDS;

    for (const p of room.players) {
      p.score = 0;
      p.streak = 0;
      p.bestStreak = 0;
      p.wins = 0;
      p.fails = 0;
      p.fastWins = 0;
      p.bossWins = 0;
      p.stickersSent = 0;
      p.lives = CONFIG.ENDLESS_LIVES;
      p.eliminated = false;
      p.roundStatus = 'ready';
      p.roundProgress = 0;
    }

    if (room.mode === 'sabotage' && room.players.length > 0) {
      room.bombHolderId = room.players[Math.floor(Math.random() * room.players.length)].id;
    } else {
      room.bombHolderId = null;
    }

    this.nextRound(room);
  }

  nextRound(room) {
    this.rm.clearTimers(room);
    room.roundIndex += 1;

    // Speed escalation every 3 rounds!
    const prevTier = room.speedTier;
    const newTier = Math.min(CONFIG.SPEED_TIERS.length, 1 + Math.floor((room.roundIndex - 1) / 3));
    room.speedTier = newTier;
    const speedChanged = newTier > prevTier;

    // Boss Showdown on every 4th round (or final round of VS / Co-op!)
    const isFinalRound = room.mode !== 'endless' && room.roundIndex >= room.roundLimit;
    const isBoss = isFinalRound || (room.roundIndex > 1 && room.roundIndex % 4 === 0);

    const game = pickGame({ recentIds: room.recentGameIds, isBoss });
    room.recentGameIds = [...room.recentGameIds.slice(-7), game.id];

    const tierInfo = CONFIG.SPEED_TIERS[room.speedTier - 1];
    const durationMs = Math.max(
      isBoss ? 9200 : 3100,
      Math.round(game.baseDurationMs / tierInfo.multiplier)
    );
    const difficulty = Math.min(3, room.speedTier);

    for (const p of room.players) {
      p.roundStatus = p.eliminated ? 'eliminated' : 'playing';
      p.roundProgress = 0;
    }

    room.phase = 'transition';
    room.currentRound = {
      roundIndex: room.roundIndex,
      game,
      durationMs,
      difficulty,
      isBoss,
      seed: Math.floor(Math.random() * 999999),
      startedAt: 0,
      submissions: new Map(),
      coopTotal: 0,
      coopGoal: Math.max(1, room.players.length) * (game.coopTargetPerPlayer || 1),
    };

    const waitMs = isBoss ? CONFIG.BOSS_INTRO_MS : speedChanged ? CONFIG.SPEEDUP_MS : CONFIG.TRANSITION_MS;

    this.rm.broadcast(room, {
      type: 'round_transition',
      room: this.rm.serializeRoom(room),
      roundIndex: room.roundIndex,
      roundLimit: room.roundLimit,
      speedTier: tierInfo,
      speedChanged,
      isBoss,
      game,
      waitMs,
    });

    const t = setTimeout(() => this._beginActiveRound(room), waitMs);
    room.timers.push(t);
  }

  _beginActiveRound(room) {
    if (!room.currentRound) return;
    room.phase = 'playing';
    const round = room.currentRound;
    round.startedAt = Date.now();

    this.rm.broadcast(room, {
      type: 'round_start',
      room: this.rm.serializeRoom(room),
      roundIndex: round.roundIndex,
      game: round.game,
      durationMs: round.durationMs,
      difficulty: round.difficulty,
      seed: round.seed,
      coopGoal: round.coopGoal,
    });

    room.cancelBots = scheduleBotActions(
      room,
      { durationMs: round.durationMs, difficulty: round.difficulty, isBoss: round.isBoss },
      (botId, progress) => this.handleProgress(room, botId, progress),
      (botId, passed, bonus) => this.handleResult(room, botId, passed, bonus)
    );

    const endTimer = setTimeout(() => this._finishRound(room), round.durationMs + 450);
    room.timers.push(endTimer);
  }

  handleProgress(room, playerId, progress) {
    if (room.phase !== 'playing' || !room.currentRound) return;
    const p = room.players.find((pl) => pl.id === playerId);
    if (!p || p.eliminated) return;
    const clamped = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
    if (clamped === p.roundProgress) return;
    p.roundProgress = clamped;

    this.rm.broadcast(room, {
      type: 'player_progress',
      playerId,
      progress: clamped,
    });
  }

  handleResult(room, playerId, passed, bonus = 0) {
    if (room.phase !== 'playing' || !room.currentRound) return;
    const round = room.currentRound;
    if (round.submissions.has(playerId)) return;

    const p = room.players.find((pl) => pl.id === playerId);
    if (!p || p.eliminated) return;

    const elapsedMs = Date.now() - round.startedAt;
    const won = Boolean(passed);
    round.submissions.set(playerId, { passed: won, bonus: Math.max(0, Math.min(300, Math.round(Number(bonus) || 0))), elapsedMs });
    p.roundStatus = won ? 'passed' : 'failed';
    p.roundProgress = won ? 100 : p.roundProgress;

    // Hot-Potato Bomb pass! First winner who holds the bomb passes it to a random still-playing rival!
    if (room.mode === 'sabotage' && won && room.bombHolderId === playerId) {
      const others = room.players.filter((o) => o.id !== playerId && !o.eliminated && o.roundStatus !== 'passed');
      if (others.length > 0) {
        room.bombHolderId = others[Math.floor(Math.random() * others.length)].id;
      }
    }

    this.rm.broadcast(room, {
      type: 'player_locked',
      playerId,
      passed: won,
      bombHolderId: room.bombHolderId,
    });

    // Finish early once every active player has submitted
    const active = room.players.filter((pl) => !pl.eliminated);
    if (active.length > 0 && active.every((pl) => round.submissions.has(pl.id))) {
      this.rm.clearTimers(room);
      const t = setTimeout(() => this._finishRound(room), 380);
      room.timers.push(t);
    }
  }

  _finishRound(room) {
    if (room.phase !== 'playing' || !room.currentRound) return;
    this.rm.clearTimers(room);
    room.phase = 'result';

    const round = room.currentRound;
    const active = room.players.filter((p) => !p.eliminated);
    let passCount = 0;

    for (const p of active) {
      const sub = round.submissions.get(p.id) || { passed: false, bonus: 0, elapsedMs: round.durationMs };
      if (sub.passed) {
        passCount++;
        p.wins += 1;
        p.streak += 1;
        p.bestStreak = Math.max(p.bestStreak, p.streak);
        if (sub.elapsedMs < round.durationMs * 0.55) p.fastWins += 1;
        if (round.isBoss) p.bossWins += 1;
        const basePts = round.isBoss ? 300 : 120;
        const streakPts = Math.min(150, (p.streak - 1) * 35);
        p.score += basePts + streakPts + sub.bonus;
        p.roundStatus = 'passed';
      } else {
        p.fails += 1;
        p.streak = 0;
        p.roundStatus = 'failed';
      }
    }

    const allPassed = active.length > 0 && passCount === active.length;
    const nonePassed = active.length > 0 && passCount === 0;
    const coopWin = active.length > 0 && passCount >= Math.ceil(active.length * 0.5);
    const callouts = [];

    if (allPassed && active.length >= 2) {
      for (const p of active) p.score += 100;
      callouts.push({ text: 'FULL STUDIO SWEEP!! +100', tone: 'gold' });
    } else if (nonePassed) {
      callouts.push({ text: 'TOTAL STUDIO CHAOS!!', tone: 'danger' });
    }

    if (room.mode === 'sabotage' && room.bombHolderId) {
      const holder = room.players.find((p) => p.id === room.bombHolderId);
      if (holder && holder.roundStatus !== 'passed') {
        holder.score = Math.max(0, holder.score - 120);
        callouts.push({ text: `${holder.name.toUpperCase()} GOT BONK-BOMBED! -120`, tone: 'danger' });
      }
      // Assign fresh bomb for next round to current leader!
      const sorted = [...room.players].sort((a, b) => b.score - a.score);
      if (sorted[0]) room.bombHolderId = sorted[0].id;
    }

    if (room.mode === 'coop') {
      if (coopWin) {
        room.teamScore += round.isBoss ? 500 : 200;
        callouts.push({ text: `TEAM CLEAR! (${passCount}/${active.length})`, tone: 'mint' });
      } else {
        room.teamLives = Math.max(0, room.teamLives - 1);
        callouts.push({ text: `RATINGS DROP! ❤️ ${room.teamLives} LEFT`, tone: 'danger' });
      }
    } else if (room.mode === 'endless') {
      if (!coopWin) {
        room.teamLives = Math.max(0, room.teamLives - 1);
        callouts.push({ text: `LIFE LOST! ❤️ ${room.teamLives} LEFT`, tone: 'danger' });
      }
    }

    // Track leader change drama!
    const top = [...room.players].sort((a, b) => b.score - a.score)[0];
    if (top && top.score > 0 && room.leaderId && top.id !== room.leaderId) {
      callouts.push({ text: `NEW STAR: ${top.name.toUpperCase()}!`, tone: 'cyan' });
    }
    if (top && top.score > 0) room.leaderId = top.id;

    // Hot streak callout
    const streaker = active.find((p) => p.streak >= 3 && p.streak % 3 === 0);
    if (streaker) {
      callouts.push({ text: `🔥 ${streaker.name.toUpperCase()} ${streaker.streak}x STREAK!`, tone: 'gold' });
    }

    this.rm.broadcast(room, {
      type: 'round_result',
      room: this.rm.serializeRoom(room),
      roundIndex: round.roundIndex,
      game: round.game,
      passCount,
      totalActive: active.length,
      allPassed,
      coopWin,
      callouts,
    });

    // Bots throw playful stickers during results!
    scheduleBotStickers(room, (bot, sticker) => {
      this.rm.broadcast(room, {
        type: 'sticker_bomb',
        playerId: bot.id,
        name: bot.name,
        castId: bot.castId,
        sticker,
      });
    });

    const isGameOver =
      ((room.mode === 'coop' || room.mode === 'endless') && room.teamLives <= 0) ||
      (room.mode !== 'endless' && room.roundIndex >= room.roundLimit);

    const nextTimer = setTimeout(() => {
      if (isGameOver) this._finishMatch(room);
      else this.nextRound(room);
    }, CONFIG.RESULT_MS);
    room.timers.push(nextTimer);
  }

  _finishMatch(room) {
    this.rm.clearTimers(room);
    room.phase = 'gameover';

    const standings = [...room.players].sort((a, b) => b.score - a.score || b.wins - a.wins);
    const awards = this._buildComedyAwards(standings);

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
      teamScore: room.teamScore,
      teamWon: room.mode === 'coop' ? room.teamLives > 0 : true,
    });
  }

  _buildComedyAwards(players) {
    if (!players.length) return [];
    const awards = [];
    const top = players[0];
    if (top) {
      awards.push({
        icon: '🏆',
        title: 'CHANNEL 88 MEGASTAR',
        winner: top.name,
        castId: top.castId,
        note: `${top.score.toLocaleString()} pts • ${top.wins} clears`,
      });
    }
    const speedy = [...players].sort((a, b) => b.fastWins - a.fastWins)[0];
    if (speedy && speedy.fastWins > 0) {
      awards.push({
        icon: '⚡',
        title: 'MOST CHAOTIC THUMBS',
        winner: speedy.name,
        castId: speedy.castId,
        note: `${speedy.fastWins} lightning-fast clears!`,
      });
    }
    const streaky = [...players].sort((a, b) => b.bestStreak - a.bestStreak)[0];
    if (streaky && streaky.bestStreak >= 2) {
      awards.push({
        icon: '🔥',
        title: 'CLUTCH LEGEND',
        winner: streaky.name,
        castId: streaky.castId,
        note: `${streaky.bestStreak}x unstoppable streak!`,
      });
    }
    const disaster = [...players].sort((a, b) => b.fails - a.fails)[0];
    if (disaster && disaster.fails > 0 && players.length > 1) {
      awards.push({
        icon: '💥',
        title: 'CERTIFIED DISASTER',
        winner: disaster.name,
        castId: disaster.castId,
        note: `${disaster.fails} hilarious wipeouts`,
      });
    }
    const spammer = [...players].sort((a, b) => b.stickersSent - a.stickersSent)[0];
    if (spammer && spammer.stickersSent > 0) {
      awards.push({
        icon: '📺',
        title: 'STICKER MENACE',
        winner: spammer.name,
        castId: spammer.castId,
        note: `Spammed ${spammer.stickersSent} stickers!`,
      });
    }
    return awards.slice(0, 4);
  }
}

module.exports = GameEngine;
