'use strict';

module.exports = {
  PORT: Number(process.env.PORT) || 8080,
  HOST: process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1',
  MAX_PLAYERS: 8,
  ROOM_CODE_LEN: 4,
  ROOM_TTL_MS: 30 * 60 * 1000,
  TRANSITION_MS: 2000,
  SPEEDUP_MS: 2450,
  BOSS_INTRO_MS: 2700,
  RESULT_MS: 2250,
  DEFAULT_ROUNDS: 12,
  COOP_ROUNDS: 10,
  ENDLESS_LIVES: 4,
  KNOCKOUT_LIVES: 3,

  /**
   * 5 True Escalating Speed & Mechanical Difficulty Tiers!
   * Starts easy & welcoming (LVL 1) and genuinely ramps into frantic WarioWare panic (LVL 5).
   */
  SPEED_TIERS: [
    { level: 1, label: 'LVL 1 • WARM-UP', multiplier: 1.0, badge: 'LVL 1 • CHILL', note: 'Relaxed pace — learn the chaos!' },
    { level: 2, label: 'LVL 2 • PRIME TIME', multiplier: 1.18, badge: 'LVL 2 • FASTER!', note: 'Brisker timers & extra obstacles!' },
    { level: 3, label: 'LVL 3 • SPEED UP!!', multiplier: 1.38, badge: 'LVL 3 • SPEED UP!', note: 'Tighter targets, faster patterns & hotter beats!' },
    { level: 4, label: 'LVL 4 • OVERDRIVE!!', multiplier: 1.58, badge: 'LVL 4 • OVERDRIVE!', note: 'Studio Fever! High-speed reflexes required!' },
    { level: 5, label: 'LVL 5 • MAX BONK!!', multiplier: 1.78, badge: 'LVL 5 • LUDICROUS!', note: 'Peak Channel 88 madness — hold onto your thumbs!' },
  ],

  /**
   * Lobby Difficulty Ramp Presets
   */
  RAMPS: {
    chill: {
      id: 'chill',
      name: '🌱 Family Chill',
      startLevel: 1,
      roundsPerLevel: 3,
      maxLevel: 4,
      desc: 'Starts super gentle (LVL 1) and steps up every 3 rounds up to LVL 4.',
    },
    classic: {
      id: 'classic',
      name: '⚡ Classic Wario',
      startLevel: 1,
      roundsPerLevel: 2,
      maxLevel: 5,
      desc: 'Starts easy (LVL 1) and cranks up every 2 rounds all the way to LVL 5 MAX BONK!',
    },
    chaos: {
      id: 'chaos',
      name: '🔥 Instant Chaos',
      startLevel: 2,
      roundsPerLevel: 2,
      maxLevel: 5,
      desc: 'Skips warm-up — starts at LVL 2 and rockets straight into LVL 5 Overdrive!',
    },
  },

  /**
   * 5 Distinct Party Modes with full player-facing Rules & Info
   */
  MODES: {
    vs: {
      id: 'vs',
      name: 'Chaos VS',
      icon: '🏆',
      shortDesc: 'Out-score rivals across 12 escalating segments & 3 bosses!',
      howToWin: 'Highest score after 12 segments takes the Channel 88 Crown.',
      twist: 'Faster clears earn Speed Bonuses, win streaks multiply points, and Boss Showdowns pay 2.5×!',
      scaling: 'Starts easy at LVL 1 and speeds up every 2 segments through LVL 5!',
      bestFor: 'Classic party rivalry (2–8 players)',
      length: '12 segments (~3 min)',
    },
    coop: {
      id: 'coop',
      name: 'Family Co-op',
      icon: '🤝',
      shortDesc: 'Team up! Share 4 studio hearts to conquer the Season Finale!',
      howToWin: 'Survive all 10 segments (including 3 Bosses) with at least 1 Team Heart left.',
      twist: 'At least half the studio must clear each micro-game to protect your 4 shared ❤️ hearts!',
      scaling: 'Team score climbs as difficulty ramps — clutch teammates can carry younger players!',
      bestFor: 'Mixed-age families & couch teamwork',
      length: '10 segments (~2.5 min)',
    },
    sabotage: {
      id: 'sabotage',
      name: 'Hot-Potato Chaos',
      icon: '💣',
      shortDesc: 'Pass the ticking BONK BOMB by winning fast—don’t get blown up!',
      howToWin: 'Score the most points across 12 segments while dodging bomb blasts.',
      twist: 'One star holds the 💣 Bomb each round. Clear fast to fling it to a rival — whoever holds it on a fail loses -150 pts!',
      scaling: 'As timers shrink at LVL 3–5, passing the bomb turns into pure screaming panic!',
      bestFor: 'Loud laughs & playful sabotage',
      length: '12 segments (~3 min)',
    },
    knockout: {
      id: 'knockout',
      name: 'Last Star Standing',
      icon: '👑',
      shortDesc: '3 personal hearts each! Fail a segment, lose a heart — last alive wins!',
      howToWin: 'Outlast every other player as speed escalates toward LVL 5 MAX BONK!!',
      twist: 'Every player gets 3 personal ❤️❤️❤️ hearts. Lose all 3 and you’re eliminated to the cheering audience (you can still throw stickers!).',
      scaling: 'Escalates relentlessly until only 1 champion survives (or a tie-break mega-boss)!',
      bestFor: 'High-stakes tournament finales',
      length: 'Until 1 star survives',
    },
    endless: {
      id: 'endless',
      name: 'Endless Fever',
      icon: '🔥',
      shortDesc: 'No round limit! 4 shared hearts against non-stop LVL 5 madness!',
      howToWin: 'Push your Studio Segment Streak as high as humanly possible!',
      twist: 'Boss Showdowns hit every 4th segment and the studio stays locked in LVL 5 MAX BONK overdrive once reached.',
      scaling: 'Starts easy at LVL 1 and climbs permanently into LVL 5 Ludicrous Speed!',
      bestFor: 'High-score chasing & marathon nights',
      length: 'Endless (until 4 ❤️ lost)',
    },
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
