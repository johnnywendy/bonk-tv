'use strict';

module.exports = {
  PORT: Number(process.env.PORT) || 8080,
  HOST: process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1',
  MAX_PLAYERS: 8,
  PARTY_MAX_PLAYERS: 4,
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
    { level: 9, band: 'kaizo', label: 'LVL 9 • KAIZO STUDIO', multiplier: 2.10, introMs: 920, badge: 'LVL 9 • KAIZO!', note: 'Mechanical mutators active: feints, direction flips & decoy hazards!' },
    { level: 10, band: 'kaizo', label: 'LVL 10 • MAX BONK!!', multiplier: 2.30, introMs: 820, badge: 'LVL 10 • MAX BONK 💀', note: 'Peak Channel 88 Kaizo mastery! Red/gold studio fever & full twists!' },
  ],

  /**
   * Controls whose stages have mandatory demo/wait/rhythm phases.
   * Overclock scales their simSpeed gently so demos play brisker without cutting off inputs!
   */
  WAIT_GATED_CONTROLS: [
    'memory',
    'track',
    'feint-pose',
    'gong-wait',
    'rhythm-knock',
    'kickline-sync',
    'chicken-choir',
    'precision',
    'hold-freeze',
    'boomerang-catch',
    'tilt-shake',
    'dial-stop',
    'pendulum',
    'aim-charge',
    'crane',
    'rhythm-toss',
    'drop',
  ],

  /**
   * Channel 88 Overtime Broadcast Mutators — activate automatically in Endless/Knockout Overtime
   * (and Chaos/Kaizo final stretch) + playable anytime in Solo Arcade Lab!
   * Every mutator preserves 100% text readability & fair timing on wait/memory stages.
   */
  BROADCAST_MUTATORS: {
    turbo: {
      id: 'turbo',
      name: 'TURBO FEED',
      badge: '⚡ TURBO FEED',
      banner: '⚡ MUTATOR: TURBO FEED (SYNCED SPEEDUP)!!',
      desc: 'Stage action & timer run 22% faster in lockstep — pure WarioWare rush!',
      color: 'cyan',
      simSpeedMult: 1.22,
      waitGatedMult: 1.10,
      practiceAllowed: true,
    },
    blind_intro: {
      id: 'blind_intro',
      name: 'BLIND PRE-ROLL',
      badge: '🙈 BLIND INTRO',
      banner: '🙈 MUTATOR: BLIND PRE-ROLL — READ THE STAGE!!',
      desc: 'Zero title or hint during 3-2-1 — spot the stage from the live studio!',
      color: 'magenta',
      introScale: 0.78,
      practiceAllowed: true,
    },
    blackout: {
      id: 'blackout',
      name: 'STUDIO BLACKOUT',
      badge: '🔦 BLACKOUT',
      banner: '🔦 MUTATOR: STUDIO POWER OUTAGE!!',
      desc: 'Stage lights cut out! Track the action inside the studio spotlight cone!',
      color: 'yellow',
      practiceAllowed: true,
    },
    drunk_cam: {
      id: 'drunk_cam',
      name: 'WOBBLE CAM',
      badge: '🎥 WOBBLE CAM',
      banner: '🎥 MUTATOR: DRUNK CAMERAMAN LIVE!!',
      desc: 'Swaying, tilting live TV camera — taps stay 1:1 pixel-accurate!',
      color: 'cyan',
      practiceAllowed: true,
    },
    hidden_clock: {
      id: 'hidden_clock',
      name: 'HIDDEN CLOCK',
      badge: '❓ NO CLOCK',
      banner: '❓ MUTATOR: TIMER GLITCH — FEEL THE BEAT!!',
      desc: 'Broadcast clock scrambles to ??? — play by pure studio rhythm!',
      color: 'magenta',
      practiceAllowed: true,
    },
    boss_rush: {
      id: 'boss_rush',
      name: 'BOSS RUSH',
      badge: '👑 BOSS RUSH (+1❤️)',
      banner: '👑 MUTATOR: EMERGENCY BOSS RUSH (+1 ❤️ ON SWEEP)!!',
      desc: 'Surprise Boss Showdown! Clearing as a team restores +1 ❤️ in Endless!',
      color: 'gold',
      forceBoss: true,
      practiceAllowed: false,
    },
    sudden_death: {
      id: 'sudden_death',
      name: 'SUDDEN DEATH',
      badge: '💀 2× STAKES',
      banner: '💀 MUTATOR: DOUBLE STAKES (+250 CLUTCH BONUS)!!',
      desc: 'Failing costs 2 lives — clearing pays a massive +250 Clutch Bonus!',
      color: 'kaizo',
      doubleDamage: true,
      clearBonus: 250,
      practiceAllowed: false,
    },
  },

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
      endlessMaxLevel: 8,
      desc: 'Gentle Party Prime-Time curve (LVL 1 → LVL 5, up to LVL 8 in Endless) for families & casual nights.',
    },
    classic: {
      id: 'classic',
      name: '⚡ Classic BONK',
      startLevel: 1,
      roundsPerLevel: 1.5,
      maxLevel: 8,
      endlessMaxLevel: 10,
      desc: 'Climbs LVL 1 → LVL 8 in standard shows, and rockets into LVL 10+ OVERCLOCK & Mutators in Endless/Knockout!',
    },
    chaos: {
      id: 'chaos',
      name: '🔥 Instant Chaos',
      startLevel: 4,
      roundsPerLevel: 1.5,
      maxLevel: 10,
      endlessMaxLevel: 10,
      desc: 'Skips warm-up — starts at LVL 4 SPEED UP and hits LVL 10+ OVERCLOCK & Broadcast Mutators fast!',
    },
    kaizo: {
      id: 'kaizo',
      name: '💀 Kaizo Gauntlet',
      startLevel: 7,
      roundsPerLevel: 1,
      maxLevel: 10,
      endlessMaxLevel: 10,
      desc: 'Starts at LVL 7 TURBO PANIC and unleashes LVL 10+ OVERCLOCK & Mutators immediately!',
    },
  },

  /**
   * Bot AI Difficulty Presets (applies to both Party Games and Micro-Games)
   */
  BOT_DIFFICULTIES: {
    chill: {
      id: 'chill',
      name: '🌱 Chill Bots',
      desc: 'Relaxed, goofy bots with slower reactions & funny slip-ups — great for kids & casual play.',
      speedScale: 0.66,
      reactMin: 0.45,
      reactMax: 0.95,
      aimJitter: 0.34,
      mistakeRate: 0.34,
      microBaseSkill: 0.50,
    },
    normal: {
      id: 'normal',
      name: '😊 Fun & Fair',
      desc: 'Human-like bots that keep it exciting while letting players regularly win rounds.',
      speedScale: 0.79,
      reactMin: 0.28,
      reactMax: 0.62,
      aimJitter: 0.22,
      mistakeRate: 0.22,
      microBaseSkill: 0.64,
    },
    spicy: {
      id: 'spicy',
      name: '🌶️ Spicy Rivals',
      desc: 'Competitive, mischievous bots that still make human mistakes — tough but fair!',
      speedScale: 0.91,
      reactMin: 0.16,
      reactMax: 0.38,
      aimJitter: 0.12,
      mistakeRate: 0.11,
      microBaseSkill: 0.76,
    },
  },

  /**
   * Presets for Super BONK Party & Late Night BONK
   */
  PARTY_PRESETS: {
    bonkparty: {
      quick: { id: 'quick', name: '⚡ Quick Party (5)', count: 5, desc: '5 pure-PvP couch party showdowns + Bonus Stars!' },
      grand: { id: 'grand', name: '🌟 Grand Party (7)', count: 7, desc: '7 sunlit Mario Party brawls + dramatic Bonus Stars!' },
      marathon: { id: 'marathon', name: '🏆 Full Roster (10)', count: 10, desc: 'All 10 pure-PvP party games back-to-back!' },
      custom: { id: 'custom', name: '🎛️ Pick Games', count: 5, desc: 'Hand-pick your exact playlist from all 10 PvP party games!' },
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
      badge: '🧒 2–4 Players • Zero Typing!',
      shortDesc: 'Mario Party-style action, physics, rhythm & memory showdowns — 2–4 players, ZERO typing!',
      howToWin: 'Dominate 5–10 medium mini-games and snag Mario Party-style Bonus Stars at the finale!',
      twist: 'Bumper turntables, foam-tank battles, falling hexes, photobomb brawls, face warping & Bonus Stars that can flip the podium!',
      scaling: 'Big tactile touch & arrow controls — young kids who can’t type play right alongside adults!',
      bestFor: 'All ages, families & 4-player couch brawls (2–4 players max)',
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
