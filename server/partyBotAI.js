'use strict';

/**
 * BONK TV!! v4 — Humanized Party Bot AI Brain & Personality Helpers
 * Replaces robotic frame-perfect targeting across server/partyGames/* with
 * reaction delays, aim/steering jitter, personality-driven quirks, and
 * lobby-configurable Bot Difficulty (chill | normal | spicy).
 */

const CONFIG = require('./config');

const PARTY_STICKERS = [
  'BONK!! 💥',
  'SCREWED!! 🔩',
  'FOOLED ’EM!! 🎭',
  'PLOT TWIST!! ⚡',
  'SLAY!! ⭐',
  'CHAOS!! 🔥',
  'SUS... 🔍',
  'NO WAY!! 📺',
];

const BOT_PERSONALITIES = {
  alpaca:    { aggression: 0.60, risk: 0.68, screwBias: 0.65, clumsy: 0.20, taunt: 'BREAKING: I’M WINNING!!' },
  capybara:  { aggression: 0.30, risk: 0.30, screwBias: 0.25, clumsy: 0.26, taunt: 'Stay calm. Collect stars.' },
  shiba:     { aggression: 0.88, risk: 0.85, screwBias: 0.80, clumsy: 0.32, taunt: 'TURBO RADICAL!! 🛹' },
  frog:      { aggression: 0.45, risk: 0.42, screwBias: 0.70, clumsy: 0.16, taunt: 'Elementary deduction.' },
  cockatoo:  { aggression: 0.78, risk: 0.82, screwBias: 0.75, clumsy: 0.28, taunt: 'SPOTLIGHT ON ME!!' },
  bear:      { aggression: 0.80, risk: 0.48, screwBias: 0.50, clumsy: 0.22, taunt: 'Grandma doesn’t miss!!' },
  raccoon:   { aggression: 0.82, risk: 0.90, screwBias: 0.90, clumsy: 0.26, taunt: 'Now you see your lead…' },
  hamster:   { aggression: 0.72, risk: 0.78, screwBias: 0.60, clumsy: 0.30, taunt: 'DROP THE BASS!! 🎧' },
  octopus:   { aggression: 0.58, risk: 0.60, screwBias: 0.50, clumsy: 0.20, taunt: 'Eight arms, max points!' },
  pigeon:    { aggression: 0.85, risk: 0.88, screwBias: 0.70, clumsy: 0.36, taunt: 'COO-COO-ZOOM!!' },
  chameleon: { aggression: 0.48, risk: 0.58, screwBias: 0.85, clumsy: 0.22, taunt: 'Totally invisible…' },
  calico:    { aggression: 0.74, risk: 0.66, screwBias: 0.80, clumsy: 0.20, taunt: 'RATINGS GOLD!! 🎬' },
  owl:       { aggression: 0.44, risk: 0.38, screwBias: 0.65, clumsy: 0.24, taunt: 'Hoo asked for chaos?!' },
  goat:      { aggression: 0.90, risk: 0.92, screwBias: 0.75, clumsy: 0.38, taunt: 'HEADBUTT FIRST, THINK LATER!!' },
  mouse:     { aggression: 0.55, risk: 0.72, screwBias: 0.85, clumsy: 0.28, taunt: 'Science predicts a BONK!' },
  hippo:     { aggression: 0.62, risk: 0.52, screwBias: 0.55, clumsy: 0.24, taunt: 'BRAVO!! ENCORE!! 🎭' },
};

function getBotProfile(castId) {
  return BOT_PERSONALITIES[castId] || BOT_PERSONALITIES.alpaca;
}

function getBotDifficultyConfig(diffId = 'normal') {
  return CONFIG.BOT_DIFFICULTIES[diffId] || CONFIG.BOT_DIFFICULTIES.normal;
}

function pickPartySticker() {
  return PARTY_STICKERS[Math.floor(Math.random() * PARTY_STICKERS.length)];
}

/**
 * Creates a per-bot stateful human-like brain for a mini-game.
 * Gives each bot reaction latency, steering smoothing, wander drift, and blunder odds.
 */
function createBotBrain(castId, diffId = 'normal') {
  const profile = getBotProfile(castId);
  const diff = getBotDifficultyConfig(diffId);
  const randRange = (lo, hi) => lo + Math.random() * (hi - lo);

  const brain = {
    profile,
    diff,
    speedScale: diff.speedScale * (0.94 + Math.random() * 0.12),
    mistakeRate: Math.min(0.55, diff.mistakeRate * (0.75 + profile.clumsy * 1.15)),
    aimJitter: diff.aimJitter * (0.8 + profile.clumsy * 0.9),
    thinkCd: randRange(diff.reactMin * 0.6, diff.reactMax),
    goalX: 0.5,
    goalY: 0.5,
    goalId: null,
    wanderAng: Math.random() * Math.PI * 2,
    wanderTimer: randRange(0.4, 1.3),
    hesitateTimer: 0,
    blunderActive: false,

    /** Returns true only when the bot's reaction timer has elapsed, then resets it. */
    shouldThink(dt, mult = 1) {
      this.thinkCd -= dt;
      if (this.thinkCd <= 0) {
        this.thinkCd = randRange(diff.reactMin, diff.reactMax) * mult;
        return true;
      }
      return false;
    },

    /** Computes a human-like reaction delay in seconds. */
    reactionDelay(mult = 1) {
      return randRange(diff.reactMin, diff.reactMax) * mult;
    },

    /** Returns true with difficulty & personality-scaled blunder probability. */
    rollMistake(mult = 1) {
      return Math.random() < Math.min(0.7, this.mistakeRate * mult);
    },

    /** Convenience alias for rollMistake used across reimagined phone-native party games. */
    wantsBlunder(mult = 1) {
      return this.rollMistake(mult);
    },

    /** Smoothly steers pl.dx/pl.dy toward (tx, ty) with human turn inertia + slight wobble. */
    steerToward(pl, tx, ty, dt, { stopDist = 0.035, jitter = 1, turnRate = 7.5 } = {}) {
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0) {
        this.wanderTimer = randRange(0.55, 1.45);
        this.wanderAng += randRange(-1.4, 1.4);
      }
      const j = this.aimJitter * 0.16 * jitter;
      const gx = tx + Math.cos(this.wanderAng) * j;
      const gy = ty + Math.sin(this.wanderAng) * j;
      const dx = gx - pl.x;
      const dy = gy - pl.y;
      const d = Math.hypot(dx, dy);
      let wantX = 0;
      let wantY = 0;
      if (d > stopDist) {
        wantX = (dx / d) * this.speedScale;
        wantY = (dy / d) * this.speedScale;
      }
      const blend = Math.min(1, dt * turnRate);
      pl.dx = (pl.dx || 0) + (wantX - (pl.dx || 0)) * blend;
      pl.dy = (pl.dy || 0) + (wantY - (pl.dy || 0)) * blend;
    },

    /** Adds realistic angle error (radians) to a bot's aim direction. */
    jitterAngle(ang, mult = 1) {
      return ang + (Math.random() - 0.5) * 2 * this.aimJitter * 1.45 * mult;
    },
  };

  return brain;
}

module.exports = {
  PARTY_STICKERS,
  BOT_PERSONALITIES,
  getBotProfile,
  getBotDifficultyConfig,
  pickPartySticker,
  createBotBrain,
};
