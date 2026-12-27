'use strict';

const CONFIG = require('./config');

const STICKERS = ['LIVE!! 📺', 'BONK!! 💥', 'SLAY!! ⭐', 'SUS... 🔍', 'WOO!! 🎉', 'CHAOS!! 🔥'];

/**
 * Schedules lifelike AI bots that progress smoothly, respect lobby botDifficulty,
 * occasionally stumble even on early rounds, and throw funny sticker reactions.
 */
function scheduleBotActions(room, roundInfo, onProgress, onComplete) {
  const timers = [];
  const bots = room.players.filter((p) => p.isBot && !p.eliminated);
  const { durationMs, difficulty, overclock = 0, mutator = null, isBoss } = roundInfo;
  const diffCfg = CONFIG.BOT_DIFFICULTIES[room.botDifficulty || 'normal'] || CONFIG.BOT_DIFFICULTIES.normal;

  for (const bot of bots) {
    const lvlNorm = Math.max(0, Math.min(1, ((Number(difficulty) || 1) - 1) / 9));
    // Rebalanced curve: ~64% at LVL 1 on Normal, scaling smoothly through LVL 10 & Overclock +1..+6!
    const baseSkill = diffCfg.microBaseSkill || 0.64;
    const ocPenalty = (Number(overclock) || 0) * 0.035 + (mutator ? 0.04 : 0);
    const skill = Math.max(0.18, baseSkill - lvlNorm * 0.30 - ocPenalty + (Math.random() * 0.16 - 0.08));
    const willWin = Math.random() < skill;
    const speedLag = room.botDifficulty === 'chill' ? 0.14 : room.botDifficulty === 'spicy' ? 0.0 : 0.07;
    const finishRatio = isBoss
      ? Math.min(0.94, 0.62 + speedLag + Math.random() * 0.28)
      : Math.min(0.93, 0.48 + speedLag + Math.random() * 0.38);
    const finishMs = Math.min(durationMs - 220, Math.max(850, Math.round(durationMs * finishRatio)));

    // Mid-round live progress pulses for TV scoreboard animation
    const steps = isBoss ? 4 : 2;
    for (let s = 1; s <= steps; s++) {
      const t = Math.round((finishMs * s) / (steps + 1));
      timers.push(
        setTimeout(() => {
          onProgress(bot.id, Math.round((s / (steps + 1)) * (willWin ? 90 : 55)));
        }, t)
      );
    }

    timers.push(
      setTimeout(() => {
        const bonus = willWin ? Math.round((1 - finishRatio) * 140) : 0;
        onComplete(bot.id, willWin, bonus);
      }, finishMs)
    );
  }

  return () => timers.forEach((t) => clearTimeout(t));
}

function scheduleBotStickers(room, onSticker) {
  const bots = room.players.filter((p) => p.isBot);
  if (!bots.length) return;
  const count = Math.min(2, bots.length);
  for (let i = 0; i < count; i++) {
    const bot = bots[Math.floor(Math.random() * bots.length)];
    const t = setTimeout(() => {
      if (room.phase === 'result' || room.phase === 'party_scoreboard') {
        onSticker(bot, STICKERS[Math.floor(Math.random() * STICKERS.length)]);
      }
    }, 350 + Math.random() * 900);
    if (Array.isArray(room.timers)) room.timers.push(t);
  }
}

module.exports = { scheduleBotActions, scheduleBotStickers };
