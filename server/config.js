'use strict';

module.exports = {
  PORT: Number(process.env.PORT) || 8080,
  HOST: process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1',
  MAX_PLAYERS: 8,
  ROOM_CODE_LEN: 4,
  ROOM_TTL_MS: 30 * 60 * 1000,
  TRANSITION_MS: 2100,
  SPEEDUP_MS: 2400,
  BOSS_INTRO_MS: 2800,
  RESULT_MS: 2300,
  DEFAULT_ROUNDS: 10,
  COOP_ROUNDS: 9,
  ENDLESS_LIVES: 4,
  SPEED_TIERS: [
    { level: 1, label: 'CHANNEL 1', multiplier: 1.0, badge: 'ON AIR' },
    { level: 2, label: 'PRIME TIME', multiplier: 1.18, badge: 'SPEED UP!' },
    { level: 3, label: 'OVERDRIVE!', multiplier: 1.38, badge: 'HYPER!!' },
    { level: 4, label: 'MAX BONK!!', multiplier: 1.58, badge: 'LUDICROUS!!' },
  ],
  MODES: {
    vs: { id: 'vs', name: 'Chaos VS', desc: 'Out-score everyone across wild TV segments & boss finales!' },
    coop: { id: 'coop', name: 'Family Co-op', desc: 'Team up! Everyone’s taps combine to beat giant studio bosses!' },
    sabotage: { id: 'sabotage', name: 'Hot-Potato Chaos', desc: 'Win fast to pass the Ratings Bomb—don’t get BONKED!' },
    endless: { id: 'endless', name: 'Endless Fever', desc: '4 shared lives. Survive non-stop escalating Channel 88 madness!' },
  },
  CAST_IDS: [
    'alpaca', 'capybara', 'shiba', 'frog',
    'cockatoo', 'bear', 'raccoon', 'hamster',
    'octopus', 'pigeon', 'chameleon', 'calico',
  ],
  BOT_NAMES: [
    'Alfonso-Bot', 'Mochi-Bot', 'Banzai-Bot', 'Croak-Bot',
    'Koko-Bot', 'Olga-Bot', 'Houdini-Bot', 'Nibbles-Bot',
    'Tako-Bot', 'Pidge-Bot', 'Camo-Bot', 'Mikan-Bot',
  ],
};
