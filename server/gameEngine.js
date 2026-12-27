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
    const rampCfg = CONFIG.RAMPS[room.ramp] || CONFIG.RAMPS.classic;
    room.speedTier = rampCfg.startLevel;
    room.recentGameIds = [];
    room.teamLives = CONFIG.ENDLESS_LIVES;
    room.teamScore = 0;
    room.leaderId = null;
    room.roundLimit =
      room.mode === 'coop'
        ? CONFIG.COOP_ROUNDS
        : room.mode === 'endless' || room.mode === 'knockout'
        ? 99
        : CONFIG.DEFAULT_ROUNDS;

    for (const p of room.players) {
      p.score = 0;
      p.streak = 0;
      p.bestStreak = 0;
      p.wins = 0;
      p.fails = 0;
      p.fastWins = 0;
      p.bossWins = 0;
      p.stickersSent = 0;
      p.lives = CONFIG.KNOCKOUT_LIVES;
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

    // True 5-Level Escalation using chosen Ramp Preset!
    const rampCfg = CONFIG.RAMPS[room.ramp] || CONFIG.RAMPS.classic;
    const prevTier = room.speedTier;
    const computed = rampCfg.startLevel + Math.floor((room.roundIndex - 1) / rampCfg.roundsPerLevel);
    const newTier = Math.min(rampCfg.maxLevel, CONFIG.SPEED_TIERS.length, computed);
    room.speedTier = newTier;
    const speedChanged = room.roundIndex > 1 && newTier > prevTier;

    // Boss Showdown every 4th round (or final round of VS / Co-op / Sabotage!)
    const isFinalRound =
      room.mode !== 'endless' && room.mode !== 'knockout' && room.roundIndex >= room.roundLimit;
    const isBoss = isFinalRound || (room.roundIndex > 1 && room.roundIndex % 4 === 0);

    const game = pickGame({ recentIds: room.recentGameIds, isBoss });
    room.recentGameIds = [...room.recentGameIds.slice(-9), game.id];

    const tierInfo = CONFIG.SPEED_TIERS[room.speedTier - 1];
    const durationMs = Math.max(
      isBoss ? 8600 : 2850,
      Math.round(game.baseDurationMs / tierInfo.multiplier)
    );
    // Pass TRUE Level 1..5 difficulty straight into every micro-game!
    const difficulty = room.speedTier;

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
    round.submissions.set(playerId, {
      passed: won,
      bonus: Math.max(0, Math.min(350, Math.round(Number(bonus) || 0))),
      elapsedMs,
    });
    p.roundStatus = won ? 'passed' : 'failed';
    p.roundProgress = won ? 100 : p.roundProgress;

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
    const eliminatedNames = [];

    for (const p of active) {
      const sub = round.submissions.get(p.id) || { passed: false, bonus: 0, elapsedMs: round.durationMs };
      if (sub.passed) {
        passCount++;
        p.wins += 1;
        p.streak += 1;
        p.bestStreak = Math.max(p.bestStreak, p.streak);
        if (sub.elapsedMs < round.durationMs * 0.55) p.fastWins += 1;
        if (round.isBoss) p.bossWins += 1;
        const basePts = round.isBoss ? 300 : 120 + (round.difficulty - 1) * 25;
        const streakPts = Math.min(180, (p.streak - 1) * 35);
        p.score += basePts + streakPts + sub.bonus;
        p.roundStatus = 'passed';
      } else {
        p.fails += 1;
        p.streak = 0;
        p.roundStatus = 'failed';
        if (room.mode === 'knockout') {
          p.lives = Math.max(0, p.lives - 1);
          if (p.lives <= 0) {
            p.eliminated = true;
            p.roundStatus = 'eliminated';
            eliminatedNames.push(p.name);
          }
        }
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

    if (eliminatedNames.length > 0) {
      callouts.push({ text: `💀 ELIMINATED: ${eliminatedNames.join(', ').toUpperCase()}`, tone: 'danger' });
    }

    if (room.mode === 'sabotage' && room.bombHolderId) {
      const holder = room.players.find((p) => p.id === room.bombHolderId);
      if (holder && holder.roundStatus !== 'passed') {
        holder.score = Math.max(0, holder.score - 150);
        callouts.push({ text: `💣 ${holder.name.toUpperCase()} GOT BONK-BOMBED! -150`, tone: 'danger' });
      }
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

    const top = [...room.players].sort((a, b) => b.score - a.score)[0];
    if (top && top.score > 0 && room.leaderId && top.id !== room.leaderId) {
      callouts.push({ text: `NEW STAR: ${top.name.toUpperCase()}!`, tone: 'cyan' });
    }
    if (top && top.score > 0) room.leaderId = top.id;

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

    scheduleBotStickers(room, (bot, sticker) => {
      this.rm.broadcast(room, {
        type: 'sticker_bomb',
        playerId: bot.id,
        name: bot.name,
        castId: bot.castId,
        sticker,
      });
    });

    const survivors = room.players.filter((p) => !p.eliminated);
    const knockoutOver =
      room.mode === 'knockout' &&
      ((room.players.length > 1 && survivors.length <= 1) || (room.players.length === 1 && survivors.length === 0));

    const isGameOver =
      knockoutOver ||
      ((room.mode === 'coop' || room.mode === 'endless') && room.teamLives <= 0) ||
      (room.mode !== 'endless' && room.mode !== 'knockout' && room.roundIndex >= room.roundLimit);

    const nextTimer = setTimeout(() => {
      if (isGameOver) this._finishMatch(room);
      else this.nextRound(room);
    }, CONFIG.RESULT_MS);
    room.timers.push(nextTimer);
  }

  _finishMatch(room) {
    this.rm.clearTimers(room);
    room.phase = 'gameover';

    const standings = [...room.players].sort((a, b) => {
      if (room.mode === 'knockout') {
        if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
        if (b.lives !== a.lives) return b.lives - a.lives;
      }
      return b.score - a.score || b.wins - a.wins;
    });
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
        lives: p.lives,
        eliminated: p.eliminated,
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
