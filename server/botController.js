'use strict';

const STICKERS = ['LIVE!! 📺', 'BONK!! 💥', 'SLAY!! ⭐', 'SUS... 🔍', 'WOO!! 🎉', 'CHAOS!! 🔥'];

/**
 * Schedules lifelike AI bots that progress smoothly, occasionally fail at high speeds,
 * and throw funny sticker reactions between rounds.
 */
function scheduleBotActions(room, roundInfo, onProgress, onComplete) {
  const timers = [];
  const bots = room.players.filter((p) => p.isBot && !p.eliminated);
  const { durationMs, difficulty, isBoss } = roundInfo;

  for (const bot of bots) {
    const lvlNorm = Math.max(0, Math.min(1, ((Number(difficulty) || 1) - 1) / 9));
    const skill = Math.max(0.42, 0.88 - lvlNorm * 0.40 + (Math.random() * 0.16 - 0.08));
    const willWin = Math.random() < skill;
    const finishRatio = isBoss
      ? 0.58 + Math.random() * 0.34
      : 0.38 + Math.random() * 0.48;
    const finishMs = Math.min(durationMs - 220, Math.max(700, Math.round(durationMs * finishRatio)));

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
    setTimeout(() => {
      if (room.phase === 'result' || room.phase === 'transition') {
        onSticker(bot, STICKERS[Math.floor(Math.random() * STICKERS.length)]);
      }
    }, 350 + Math.random() * 900);
  }
}

module.exports = { scheduleBotActions, scheduleBotStickers };
