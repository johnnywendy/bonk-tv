'use strict';

module.exports = {
  PORT: Number(process.env.PORT) || 8080,
  HOST: process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1',
  MAX_PLAYERS: 8,
  ROOM_CODE_LEN: 4,
  ROOM_TTL_MS: 30 * 60 * 1000,
  TRANSITION_MS: 1150,
  SPEEDUP_MS: 1450,
  BOSS_INTRO_MS: 1650,
  MICRO_OUTRO_MS: 1050,
  RESULT_MS: 2200,
  DEFAULT_ROUNDS: 12,
  COOP_ROUNDS: 10,
  ENDLESS_LIVES: 4,
  KNOCKOUT_LIVES: 3,

  /**
   * 10 True Escalating Speed & Mechanical Difficulty Tiers across 3 Bands:
   *  - Band 1 (LVL 1-5): Party Prime-Time — welcoming, readable, family fun.
   *  - Band 2 (LVL 6-8): Sweaty Arcade Overdrive — sharp reflexes, decoys, twists.
   *  - Band 3 (LVL 9-10): Brutal Kaizo Mastery — peak speed & full twists, 100% beatable!
   */
  SPEED_TIERS: [
    { level: 1, band: 'party', label: 'LVL 1 • WARM-UP', multiplier: 1.00, introMs: 1550, badge: 'LVL 1 • WARM-UP', note: 'Ultra-welcoming onboarding; generous timing windows & low target counts.' },
    { level: 2, band: 'party', label: 'LVL 2 • PRIME TIME', multiplier: 1.12, introMs: 1500, badge: 'LVL 2 • PRIME', note: 'Brisker studio pace with mild movement & obstacles.' },
    { level: 3, band: 'party', label: 'LVL 3 • LIVE ACTION', multiplier: 1.25, introMs: 1400, badge: 'LVL 3 • LIVE', note: 'Solid arcade rhythm — real attention required!' },
    { level: 4, band: 'party', label: 'LVL 4 • SPEED UP!!', multiplier: 1.38, introMs: 1300, badge: 'LVL 4 • FASTER!', note: 'Fast timers, tighter targets & moving pieces!' },
    { level: 5, band: 'party', label: 'LVL 5 • PRIME FEVER', multiplier: 1.52, introMs: 1200, badge: 'LVL 5 • FEVER!', note: 'High-energy classic variety-show rush!' },
    { level: 6, band: 'arcade', label: 'LVL 6 • OVERDRIVE!!', multiplier: 1.66, introMs: 1100, badge: 'LVL 6 • OVERDRIVE', note: 'Extra obstacles & decoys activate at faster tempo!' },
    { level: 7, band: 'arcade', label: 'LVL 7 • TURBO PANIC', multiplier: 1.80, introMs: 1050, badge: 'LVL 7 • TURBO', note: 'Tighter timing windows, multi-step patterns & speed pressure!' },
    { level: 8, band: 'arcade', label: 'LVL 8 • HYPER BLITZ', multiplier: 1.94, introMs: 1000, badge: 'LVL 8 • HYPER!', note: 'Relentless arcade speed — mechanical twists kick in!' },
    { level: 9, band: 'kaizo', label: 'LVL 9 • KAIZO STUDIO', multiplier: 2.08, introMs: 950, badge: 'LVL 9 • KAIZO!', note: 'Mechanical mutators active: feints, direction flips & decoy hazards!' },
    { level: 10, band: 'kaizo', label: 'LVL 10 • MAX BONK!!', multiplier: 2.22, introMs: 900, badge: 'LVL 10 • MAX BONK 💀', note: 'Peak Channel 88 Kaizo mastery! Red/gold studio fever & full twists!' },
  ],

  /**
   * Lobby Difficulty Ramp Presets (for Micro-Blitz Modes)
   */
  RAMPS: {
    chill: {
      id: 'chill',
      name: '🌱 Family Chill',
      startLevel: 1,
      roundsPerLevel: 2.5,
      maxLevel: 5,
      endlessMaxLevel: 5,
      desc: 'Gentle Party Prime-Time curve (LVL 1 → LVL 5) for families & casual couch nights.',
    },
    classic: {
      id: 'classic',
      name: '⚡ Classic BONK',
      startLevel: 1,
      roundsPerLevel: 1.5,
      maxLevel: 8,
      endlessMaxLevel: 10,
      desc: 'Starts at LVL 1 and climbs to LVL 8 in standard matches (and LVL 10 MAX BONK in Endless/Knockout)!',
    },
    chaos: {
      id: 'chaos',
      name: '🔥 Instant Chaos',
      startLevel: 4,
      roundsPerLevel: 1.5,
      maxLevel: 10,
      endlessMaxLevel: 10,
      desc: 'Skips warm-up — starts at LVL 4 SPEED UP and rockets straight to LVL 10 MAX BONK!!',
    },
    kaizo: {
      id: 'kaizo',
      name: '💀 Kaizo Gauntlet',
      startLevel: 7,
      roundsPerLevel: 1,
      maxLevel: 10,
      endlessMaxLevel: 10,
      desc: 'Starts in LVL 7 TURBO PANIC and locks into LVL 10 MAX BONK Kaizo Studio!',
    },
  },

  /**
   * Presets for Super BONK Party & Late Night BONK
   */
  PARTY_PRESETS: {
    bonkparty: {
      quick: { id: 'quick', name: '⚡ Quick Party (5)', count: 5, desc: '5 action-packed zero-typing mini-games + Bonus Stars!' },
      grand: { id: 'grand', name: '🌟 Grand Party (7)', count: 7, desc: '7 Mario Party-style games + dramatic Bonus Stars!' },
      marathon: { id: 'marathon', name: '🏆 Marathon (10)', count: 10, desc: '10 non-stop party showdowns for ultimate bragging rights!' },
      custom: { id: 'custom', name: '🎛️ Pick Games', count: 5, desc: 'Hand-pick your exact playlist from all 25 games!' },
    },
    latenight: {
      quick: { id: 'quick', name: '⚡ Quick Episode (4 + Finale)', count: 4, hasFinale: true, desc: '4 Jackbox/YDKJ showdowns + Bonk Attack Finale!' },
      full: { id: 'full', name: '📺 Full Broadcast (6 + Finale)', count: 6, hasFinale: true, desc: '6 Late Night rounds, Halftime Standings & Bonk Attack Finale!' },
      custom: { id: 'custom', name: '🎛️ Pick Games', count: 4, hasFinale: false, desc: 'Choose specific Late Night games for your show!' },
    },
  },

  /**
   * 7 Distinct Party Modes (5 Micro-Game Modes + 2 Flagship Medium-Game Modes!)
   */
  MODES: {
    vs: {
      id: 'vs',
      group: 'micro',
      name: 'Chaos VS',
      icon: '🏆',
      badge: '⚡ BONK BLITZ',
      shortDesc: 'Out-score rivals across 12 escalating Micro-Blitz segments & 3 bosses!',
      howToWin: 'Highest score after 12 segments takes the Channel 88 Crown.',
      twist: 'Faster clears earn Speed Bonuses, win streaks multiply points, and Boss Showdowns pay 2.5×!',
      scaling: 'Starts welcoming at LVL 1 and scales across 10 mastery tiers up to LVL 10 MAX BONK!!',
      bestFor: 'Classic party rivalry (2–8 players)',
      length: '12 segments (~3 min)',
    },
    coop: {
      id: 'coop',
      group: 'micro',
      name: 'Family Co-op',
      icon: '🤝',
      badge: '⚡ BONK BLITZ',
      shortDesc: 'Team up! Share 4 studio hearts to conquer the Season Finale!',
      howToWin: 'Survive all 10 segments (including 3 Bosses) with at least 1 Team Heart left.',
      twist: 'At least half the studio must clear each micro-game to protect your 4 shared ❤️ hearts!',
      scaling: 'Team score climbs as difficulty ramps — clutch teammates can carry younger players!',
      bestFor: 'Mixed-age families & couch teamwork',
      length: '10 segments (~2.5 min)',
    },
    sabotage: {
      id: 'sabotage',
      group: 'micro',
      name: 'Hot-Potato Chaos',
      icon: '💣',
      badge: '⚡ BONK BLITZ',
      shortDesc: 'Pass the ticking BONK BOMB by winning fast—don’t get blown up!',
      howToWin: 'Score the most points across 12 segments while dodging bomb blasts.',
      twist: 'One star holds the 💣 Bomb each round. Clear fast to fling it to a rival — whoever holds it on a fail loses -150 pts!',
      scaling: 'As timers shrink into LVL 6–10 Overdrive & Kaizo, passing the bomb turns into pure screaming panic!',
      bestFor: 'Loud laughs & playful sabotage',
      length: '12 segments (~3 min)',
    },
    knockout: {
      id: 'knockout',
      group: 'micro',
      name: 'Last Star Standing',
      icon: '👑',
      badge: '⚡ BONK BLITZ',
      shortDesc: '3 personal hearts each! Fail a segment, lose a heart — last alive wins!',
      howToWin: 'Outlast every other player as speed escalates toward LVL 10 MAX BONK!!',
      twist: 'Every player gets 3 personal ❤️❤️❤️ hearts. Lose all 3 and you’re eliminated to the cheering audience (you can still throw stickers!).',
      scaling: 'Escalates relentlessly until only 1 champion survives (or a tie-break mega-boss)!',
      bestFor: 'High-stakes tournament finales',
      length: 'Until 1 star survives',
    },
    endless: {
      id: 'endless',
      group: 'micro',
      name: 'Endless Fever',
      icon: '🔥',
      badge: '⚡ BONK BLITZ',
      shortDesc: 'No round limit! 4 shared hearts against non-stop LVL 10 Kaizo madness!',
      howToWin: 'Push your Studio Segment Streak as high as humanly possible!',
      twist: 'Boss Showdowns hit every 4th segment and the studio stays locked in LVL 10 MAX BONK Kaizo Fever once reached.',
      scaling: 'Starts at LVL 1 and climbs relentlessly into LVL 10 MAX BONK!!',
      bestFor: 'High-score chasing & marathon nights',
      length: 'Endless (until 4 ❤️ lost)',
    },
    bonkparty: {
      id: 'bonkparty',
      group: 'bonkparty',
      name: 'SUPER BONK PARTY!!',
      icon: '🎲',
      badge: '🧒 Kid-Friendly • Zero Typing!',
      shortDesc: '25 Mario Party-style action, physics, rhythm & memory showdowns — ZERO typing!',
      howToWin: 'Dominate 5–10 medium mini-games and snag Mario Party-style Bonus Stars at the finale!',
      twist: 'Bumper turntables, foam-tank battles, falling hexes, photobomb brawls, face warping & Bonus Stars that can flip the podium!',
      scaling: 'Big tactile touch & arrow controls — young kids who can’t type play right alongside adults!',
      bestFor: 'All ages, families & couch brawls (2–8 players)',
      length: '5–10 games (~5–12 min)',
    },
    latenight: {
      id: 'latenight',
      group: 'latenight',
      name: 'LATE NIGHT BONK!!',
      icon: '🎙️',
      badge: '✍️ Typing & Trivia',
      shortDesc: '10 Jackbox + You Don’t Know Jack bluffing, drawing & sabotage trivia games!',
      howToWin: 'Fool rivals, win couch votes, nail twisted trivia, and crush the Bonk Attack Finale!',
      twist: 'Every star gets 2 BONK SCREW 🔩 tokens to ambush rivals with hazard tape & panic countdowns!',
      scaling: 'Co-hosted by Alfonso & Mikan with Halftime Standings and massive comeback points in Bonk Attack!',
      bestFor: 'Older kids, teens & adults (2–8 players)',
      length: '4–6 games + Finale (~8–15 min)',
    },
  },

  CAST_IDS: [
    'alpaca', 'capybara', 'shiba', 'frog',
    'cockatoo', 'bear', 'raccoon', 'hamster',
    'octopus', 'pigeon', 'chameleon', 'calico',
    'owl', 'goat', 'mouse', 'hippo',
  ],
  BOT_NAMES: [
    'Alfonso-Bot', 'Mochi-Bot', 'Banzai-Bot', 'Croak-Bot',
    'Koko-Bot', 'Olga-Bot', 'Houdini-Bot', 'Nibbles-Bot',
    'Tako-Bot', 'Pidge-Bot', 'Camo-Bot', 'Mikan-Bot',
    'Grump-Bot', 'Rocco-Bot', 'Squeaks-Bot', 'Bella-Bot',
  ],
  RANDOM_NAMES: [
    'Captain Bonk', 'Disco Alpaca', 'Noodle Baron', 'Turbo Mochi',
    'Sussy Croak', 'Glitter Koko', 'Chaos Nibbles', 'Baron Von Bonk',
    'Yuzu Ninja', 'Ramen Goblin', 'Mega Tako', 'Espresso Pidge',
    'Sneaky Camo', 'Buff Grandma', 'DJ Hammy', 'Spicy Burrito',
    'Toast Wizard', 'Neon Shiba', 'Velvet Mafia', 'Sushi Rocket',
    'Channel 88', 'Panic Panda', 'Sir Slaps', 'Giga Honk',
    'Boba Bandit', 'Crispy Duck', 'Astro Otter', 'Waffle King',
    'Sneeze Lord', 'Drama Llama', 'Truffle Fox', 'Laser Cat',
    'Bumper Boss', 'Claw Master', 'Pixel Frog', 'Fuzz Bomb',
    'Kaiten Ace', 'Miso Hyper', 'Glitch Duck', 'Banzai Kid',
    'Queen Mikan', 'Houdini Jr', 'Splat Star', 'Bonkzilla',
  ],
};
