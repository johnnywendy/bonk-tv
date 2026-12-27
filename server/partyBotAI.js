'use strict';

/**
 * BONK TV!! v3 — Party Bot AI Personality & Social Banter Helpers
 * Complements the real-time per-game AI inside server/partyGames/* with
 * personality-tuned Green Room stickers, post-round taunts, and Screw targeting weights.
 */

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
  alpaca: { aggression: 0.6, risk: 0.7, screwBias: 0.65, taunt: 'BREAKING: I’M WINNING!!' },
  capybara: { aggression: 0.35, risk: 0.3, screwBias: 0.25, taunt: 'Stay calm. Collect stars.' },
  shiba: { aggression: 0.9, risk: 0.85, screwBias: 0.8, taunt: 'TURBO RADICAL!! 🛹' },
  frog: { aggression: 0.5, risk: 0.45, screwBias: 0.7, taunt: 'Elementary deduction.' },
  cockatoo: { aggression: 0.75, risk: 0.8, screwBias: 0.75, taunt: 'SPOTLIGHT ON ME!!' },
  bear: { aggression: 0.85, risk: 0.5, screwBias: 0.5, taunt: 'Grandma doesn’t miss!!' },
  raccoon: { aggression: 0.8, risk: 0.9, screwBias: 0.9, taunt: 'Now you see your lead…' },
  hamster: { aggression: 0.7, risk: 0.75, screwBias: 0.6, taunt: 'DROP THE BASS!! 🎧' },
  octopus: { aggression: 0.6, risk: 0.6, screwBias: 0.5, taunt: 'Eight arms, max points!' },
  pigeon: { aggression: 0.85, risk: 0.85, screwBias: 0.7, taunt: 'COO-COO-ZOOM!!' },
  chameleon: { aggression: 0.5, risk: 0.6, screwBias: 0.85, taunt: 'Totally invisible…' },
  calico: { aggression: 0.75, risk: 0.65, screwBias: 0.8, taunt: 'RATINGS GOLD!! 🎬' },
};

function getBotProfile(castId) {
  return BOT_PERSONALITIES[castId] || BOT_PERSONALITIES.alpaca;
}

function pickPartySticker() {
  return PARTY_STICKERS[Math.floor(Math.random() * PARTY_STICKERS.length)];
}

module.exports = {
  PARTY_STICKERS,
  BOT_PERSONALITIES,
  getBotProfile,
  pickPartySticker,
};
