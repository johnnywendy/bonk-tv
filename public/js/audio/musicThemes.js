/**
 * BONK TV!! — 14 Bespoke Procedural Music Themes & Complete 80-Game Soundtrack Mapper
 *
 * Every game in BONK TV!! (60 Micro-Blitz + 10 Super Bonk Party + 10 Late Night + Lobby)
 * maps to a distinct multi-track musical composition with its own BPM, key, chord
 * progression, bassline, A/B melody, counter-arpeggio, instrument voices, and drum groove.
 *
 * Note encoding: MIDI note numbers (e.g. 60 = C4, 0 = rest).
 */

export function midiToHz(midi, transposeSemitones = 0) {
  if (!midi || midi <= 0) return 0;
  return 440 * Math.pow(2, (midi + transposeSemitones - 69) / 12);
}

/**
 * 32-step (2-bar, 16th-note) musical patterns.
 * Drum codes: K=kick, S=snare, H=closedHat, O=openHat, C=clap, W=woodblock, B=cowbell, R=ride, T=tom, X=crash
 */
export const MUSIC_THEMES = {
  // 1. Green Room Funk Lounge (warm Rhodes chords, chill slap bass, brushed groove)
  lobby: {
    id: 'lobby',
    label: 'Green Room Lounge',
    bpm: 108,
    swing: 0.14,
    bassInst: 'slap',
    leadInst: 'rhodes',
    chordInst: 'rhodes',
    arpInst: 'marimba',
    bassGain: 0.14,
    leadGain: 0.085,
    chordGain: 0.06,
    drumGain: 0.11,
    chords: {
      0: [53, 57, 60, 64],   // Fmaj7
      8: [55, 59, 62, 65],   // G7
      16: [52, 55, 59, 62],  // Em7
      24: [57, 60, 64, 67],  // Am7
    },
    bass: [
      41, 0, 0, 41, 0, 45, 48, 0,
      43, 0, 0, 43, 0, 47, 50, 48,
      40, 0, 0, 40, 0, 43, 47, 0,
      45, 0, 48, 0, 52, 0, 50, 48,
    ],
    lead: [
      72, 0, 74, 0, 76, 0, 0, 72,
      74, 0, 71, 0, 67, 0, 0, 0,
      71, 0, 72, 0, 74, 0, 79, 0,
      76, 0, 72, 0, 69, 0, 72, 0,
    ],
    arp: [
      0, 0, 69, 0, 0, 0, 72, 0,
      0, 0, 71, 0, 0, 0, 74, 0,
      0, 0, 71, 0, 0, 0, 76, 0,
      0, 0, 72, 0, 76, 0, 0, 0,
    ],
    drums: [
      'K', '', 'H', '', 'S', '', 'H', 'K',
      '', 'H', 'K', '', 'S', '', 'O', '',
      'K', '', 'H', '', 'S', '', 'H', '',
      'K', 'H', '', 'K', 'S', '', 'H', 'W',
    ],
  },

  // 2. Tokyo Izakaya / Trattoria Ska-Bossa (Sushi, Pizza, Burrito, Meatballs, Ramen, Toast)
  kitchen: {
    id: 'kitchen',
    label: 'Izakaya Kitchen Ska',
    bpm: 136,
    swing: 0.08,
    bassInst: 'upright',
    leadInst: 'marimba',
    chordInst: 'clav',
    arpInst: 'koto',
    bassGain: 0.16,
    leadGain: 0.12,
    chordGain: 0.06,
    drumGain: 0.13,
    chords: {
      2: [60, 64, 67],   // C skank
      6: [60, 64, 67],
      10: [65, 69, 72],  // F skank
      14: [65, 69, 72],
      18: [62, 65, 69],  // Dm skank
      22: [62, 65, 69],
      26: [67, 71, 74],  // G skank
      30: [67, 71, 74],
    },
    bass: [
      48, 0, 52, 0, 55, 0, 52, 0,
      53, 0, 57, 0, 60, 0, 57, 0,
      50, 0, 53, 0, 57, 0, 53, 0,
      55, 0, 59, 0, 62, 0, 59, 55,
    ],
    lead: [
      72, 0, 76, 79, 0, 81, 79, 76,
      77, 0, 81, 84, 0, 81, 77, 0,
      74, 0, 77, 81, 0, 79, 77, 74,
      79, 76, 74, 71, 74, 0, 79, 0,
    ],
    arp: [
      0, 84, 0, 0, 79, 0, 0, 0,
      0, 81, 0, 0, 84, 0, 0, 0,
      0, 81, 0, 0, 77, 0, 0, 0,
      0, 79, 0, 83, 0, 86, 0, 0,
    ],
    drums: [
      'K', '', 'W', 'H', 'S', '', 'H', 'W',
      'K', 'H', 'K', '', 'S', '', 'O', '',
      'K', '', 'W', 'H', 'S', '', 'H', 'W',
      'K', '', 'K', 'T', 'S', 'T', 'C', '',
    ],
  },

  // 3. Mount Fuji Onsen Lo-Fi Koto (Capybara Spa, Alpaca Trim, Vet, Pigeon Mail)
  'spa-zen': {
    id: 'spa-zen',
    label: 'Onsen Koto Chill',
    bpm: 112,
    swing: 0.1,
    bassInst: 'sub',
    leadInst: 'koto',
    chordInst: 'rhodes',
    arpInst: 'marimba',
    bassGain: 0.15,
    leadGain: 0.11,
    chordGain: 0.065,
    drumGain: 0.1,
    chords: {
      0: [50, 57, 62, 64],   // Dsus2
      16: [55, 62, 67, 69],  // Gsus2
    },
    bass: [
      38, 0, 0, 0, 45, 0, 0, 0,
      43, 0, 0, 0, 45, 0, 43, 0,
      43, 0, 0, 0, 50, 0, 0, 0,
      45, 0, 0, 43, 40, 0, 38, 0,
    ],
    lead: [
      74, 0, 76, 0, 79, 0, 81, 0,
      79, 0, 76, 74, 0, 69, 0, 0,
      76, 0, 79, 0, 81, 0, 86, 0,
      81, 0, 79, 0, 76, 0, 74, 0,
    ],
    arp: [
      0, 0, 0, 81, 0, 0, 0, 76,
      0, 0, 0, 74, 0, 0, 81, 0,
      0, 0, 0, 86, 0, 0, 0, 81,
      0, 0, 0, 79, 0, 0, 74, 0,
    ],
    drums: [
      'K', '', '', 'W', '', '', 'H', '',
      'W', '', 'K', '', 'S', '', 'H', '',
      'K', '', '', 'W', '', '', 'H', '',
      'W', '', 'K', 'W', 'S', '', 'O', '',
    ],
  },

  // 4. Grand Broadway / Vaudeville Big Band Swing (Curtain, Vaudeville, Orchestra, Pies, Telethon)
  theater: {
    id: 'theater',
    label: 'Vaudeville Big Band',
    bpm: 132,
    swing: 0.22,
    bassInst: 'upright',
    leadInst: 'brass',
    chordInst: 'organ',
    arpInst: 'marimba',
    bassGain: 0.16,
    leadGain: 0.11,
    chordGain: 0.06,
    drumGain: 0.13,
    chords: {
      0: [58, 62, 65, 68],   // Bb7
      8: [63, 67, 70, 73],   // Eb7
      16: [58, 62, 65, 68],  // Bb7
      24: [53, 57, 60, 63],  // F7
      28: [58, 62, 65],      // Bb turn
    },
    bass: [
      46, 0, 50, 0, 53, 0, 55, 0,
      51, 0, 55, 0, 58, 0, 55, 0,
      46, 0, 50, 0, 53, 0, 52, 0,
      53, 0, 57, 0, 60, 0, 53, 0,
    ],
    lead: [
      70, 0, 74, 0, 77, 79, 77, 0,
      75, 0, 79, 0, 82, 0, 79, 0,
      77, 0, 74, 0, 70, 73, 74, 0,
      72, 0, 75, 77, 79, 0, 82, 0,
    ],
    arp: [
      0, 0, 0, 0, 82, 0, 0, 0,
      0, 0, 0, 0, 87, 0, 0, 0,
      0, 0, 0, 0, 82, 0, 0, 0,
      81, 0, 84, 0, 86, 0, 0, 0,
    ],
    drums: [
      'K', '', 'R', '', 'S', '', 'R', 'R',
      'K', '', 'R', '', 'S', '', 'R', 'R',
      'K', '', 'R', '', 'S', '', 'R', 'R',
      'K', 'T', 'S', 'T', 'X', '', 'R', '',
    ],
  },

  // 5. Dr. Squeaks Theremin Electro-Funk (Tesla, Shrink Ray, Beaker, Space, Alien, Static Antenna)
  lab: {
    id: 'lab',
    label: 'Mad Lab Electro-Theremin',
    bpm: 130,
    swing: 0.0,
    bassInst: 'acid',
    leadInst: 'theremin',
    chordInst: 'clav',
    arpInst: 'chip',
    bassGain: 0.16,
    leadGain: 0.11,
    chordGain: 0.055,
    drumGain: 0.13,
    chords: {
      0: [57, 60, 64],   // Am
      8: [53, 57, 60],   // F
      16: [55, 59, 62],  // G
      24: [52, 56, 59],  // E7
    },
    bass: [
      45, 45, 0, 57, 45, 0, 52, 0,
      41, 41, 0, 53, 41, 0, 48, 0,
      43, 43, 0, 55, 43, 0, 50, 0,
      40, 40, 44, 0, 47, 0, 52, 47,
    ],
    lead: [
      69, 0, 72, 76, 0, 75, 76, 0,
      77, 0, 76, 72, 0, 69, 0, 0,
      71, 0, 74, 79, 0, 77, 74, 0,
      76, 0, 80, 0, 83, 0, 81, 0,
    ],
    arp: [
      81, 84, 88, 84, 81, 84, 88, 84,
      77, 81, 84, 81, 77, 81, 84, 81,
      79, 83, 86, 83, 79, 83, 86, 83,
      76, 80, 83, 88, 83, 80, 76, 0,
    ],
    drums: [
      'K', '', 'H', 'H', 'C', '', 'H', 'K',
      '', 'H', 'K', '', 'C', 'H', 'O', '',
      'K', '', 'H', 'H', 'C', '', 'H', 'K',
      'H', 'K', 'T', '', 'C', 'T', 'O', 'H',
    ],
  },

  // 6. High-Wire Circus Polka-Punk (Stunts, Unicycle, Pinata, Granny Cart, Washer, Traffic, Claw)
  'circus-stunt': {
    id: 'circus-stunt',
    label: 'Stunt Circus Polka-Pop',
    bpm: 146,
    swing: 0.04,
    bassInst: 'tuba',
    leadInst: 'brass',
    chordInst: 'organ',
    arpInst: 'chip',
    bassGain: 0.17,
    leadGain: 0.11,
    chordGain: 0.065,
    drumGain: 0.13,
    chords: {
      2: [62, 66, 69],   // D
      6: [62, 66, 69],
      10: [67, 71, 74],  // G
      14: [67, 71, 74],
      18: [69, 73, 76],  // A
      22: [69, 73, 76],
      26: [62, 66, 69],  // D
      30: [69, 73, 76],  // A
    },
    bass: [
      50, 0, 0, 0, 45, 0, 0, 0,
      43, 0, 0, 0, 50, 0, 0, 0,
      45, 0, 0, 0, 52, 0, 0, 0,
      50, 0, 45, 0, 50, 0, 45, 0,
    ],
    lead: [
      74, 76, 78, 79, 81, 0, 78, 0,
      79, 81, 83, 81, 79, 0, 74, 0,
      76, 78, 79, 81, 83, 0, 81, 79,
      78, 0, 74, 0, 78, 81, 86, 0,
    ],
    arp: [
      0, 0, 86, 0, 0, 0, 81, 0,
      0, 0, 83, 0, 0, 0, 79, 0,
      0, 0, 85, 0, 0, 0, 81, 0,
      86, 0, 81, 0, 86, 0, 0, 0,
    ],
    drums: [
      'K', '', 'H', '', 'S', '', 'H', '',
      'K', '', 'H', '', 'S', '', 'B', '',
      'K', '', 'H', '', 'S', '', 'H', '',
      'K', 'S', 'K', 'S', 'X', '', 'B', '',
    ],
  },

  // 7. Velvet Vault Pizzicato Noir (Laser Limbo, Bear Sneak, Ghost, Camo, Raccoon, Cookie, Look Away, Impostor)
  'spy-stealth': {
    id: 'spy-stealth',
    label: 'Spy Vault Pizzicato',
    bpm: 120,
    swing: 0.16,
    bassInst: 'upright',
    leadInst: 'pizzicato',
    chordInst: 'rhodes',
    arpInst: 'marimba',
    bassGain: 0.16,
    leadGain: 0.125,
    chordGain: 0.055,
    drumGain: 0.11,
    chords: {
      0: [52, 55, 59, 63],   // Em(maj7) James Bond vibe!
      12: [52, 55, 60],      // Em(b6)
      16: [57, 60, 64, 67],  // Am7
      24: [59, 63, 66, 69],  // B7
    },
    bass: [
      40, 0, 41, 0, 42, 0, 41, 0,
      40, 0, 41, 0, 42, 0, 43, 0,
      45, 0, 0, 45, 48, 0, 47, 0,
      47, 0, 46, 0, 45, 0, 43, 42,
    ],
    lead: [
      76, 0, 0, 77, 78, 0, 77, 0,
      76, 0, 79, 0, 78, 0, 75, 0,
      76, 0, 81, 0, 79, 0, 76, 0,
      75, 0, 78, 0, 83, 0, 0, 0,
    ],
    arp: [
      0, 0, 64, 0, 0, 0, 67, 0,
      0, 0, 66, 0, 0, 0, 63, 0,
      0, 0, 69, 0, 0, 0, 72, 0,
      0, 0, 71, 0, 75, 0, 0, 0,
    ],
    drums: [
      'K', '', 'H', '', 'W', '', 'H', '',
      'K', '', 'H', 'W', 'S', '', 'H', '',
      'K', '', 'H', '', 'W', '', 'H', 'K',
      '', '', 'W', 'W', 'S', '', 'O', '',
    ],
  },

  // 8. Channel 88 Turntable Club Funk (DJ Hamster, Animal Drums, Slaparazzi Live)
  'club-beat': {
    id: 'club-beat',
    label: 'Studio Turntable Funk',
    bpm: 134,
    swing: 0.06,
    bassInst: 'slap',
    leadInst: 'brass',
    chordInst: 'clav',
    arpInst: 'chip',
    bassGain: 0.17,
    leadGain: 0.11,
    chordGain: 0.07,
    drumGain: 0.15,
    chords: {
      0: [55, 58, 62, 65],   // Gm7
      6: [55, 58, 62, 65],
      16: [60, 63, 67, 70],  // Cm7
      22: [62, 65, 69, 72],  // Dm7
      28: [62, 66, 69, 72],  // D7
    },
    bass: [
      43, 0, 43, 55, 0, 46, 48, 0,
      43, 0, 50, 0, 53, 55, 0, 46,
      48, 0, 48, 60, 0, 51, 53, 0,
      50, 0, 53, 0, 55, 57, 50, 0,
    ],
    lead: [
      79, 0, 77, 74, 0, 77, 79, 0,
      82, 0, 79, 0, 77, 0, 74, 0,
      75, 0, 79, 82, 0, 79, 75, 0,
      74, 0, 77, 79, 81, 0, 86, 0,
    ],
    arp: [
      0, 0, 74, 0, 0, 79, 0, 0,
      0, 0, 77, 0, 0, 82, 0, 0,
      0, 0, 79, 0, 0, 84, 0, 0,
      0, 0, 81, 0, 86, 0, 0, 0,
    ],
    drums: [
      'K', '', 'H', 'K', 'C', '', 'H', 'O',
      'K', 'H', 'K', '', 'C', '', 'H', 'B',
      'K', '', 'H', 'K', 'C', '', 'H', 'O',
      'K', '', 'S', 'K', 'C', 'T', 'X', '',
    ],
  },

  // 9. Kaiju Boss Showdown Rock-Orchestra (All 8 Boss Stages)
  'boss-kaiju': {
    id: 'boss-kaiju',
    label: 'Kaiju Boss Showdown',
    bpm: 152,
    swing: 0.0,
    bassInst: 'rock',
    leadInst: 'brass',
    chordInst: 'organ',
    arpInst: 'chip',
    bassGain: 0.18,
    leadGain: 0.125,
    chordGain: 0.075,
    drumGain: 0.16,
    chords: {
      0: [50, 57, 62],   // D5
      8: [53, 60, 65],   // F5
      16: [55, 62, 67],  // G5
      24: [51, 58, 63],  // Eb5 (dramatic Neapolitan!)
      28: [57, 64, 69],  // A5
    },
    bass: [
      38, 38, 50, 38, 38, 50, 38, 41,
      41, 41, 53, 41, 41, 53, 41, 43,
      43, 43, 55, 43, 43, 55, 43, 46,
      39, 39, 51, 39, 45, 45, 57, 45,
    ],
    lead: [
      74, 0, 77, 76, 74, 0, 81, 0,
      80, 0, 77, 74, 77, 0, 81, 0,
      82, 0, 81, 79, 77, 0, 74, 0,
      75, 0, 79, 0, 81, 85, 86, 0,
    ],
    arp: [
      86, 81, 77, 74, 86, 81, 77, 74,
      89, 84, 81, 77, 89, 84, 81, 77,
      91, 86, 82, 79, 91, 86, 82, 79,
      87, 82, 79, 75, 88, 85, 81, 76,
    ],
    drums: [
      'K', 'K', 'H', 'K', 'S', '', 'K', 'H',
      'K', 'K', 'H', 'K', 'S', 'K', 'O', '',
      'K', 'K', 'H', 'K', 'S', '', 'K', 'H',
      'K', 'T', 'S', 'T', 'K', 'S', 'X', 'K',
    ],
  },

  // 10. Super Bonk Island Carnival Brass-Disco (Bumper Island, Hex-Stomp, Snowball Bowl, Tanks)
  'party-island': {
    id: 'party-island',
    label: 'Bonk Island Carnival',
    bpm: 140,
    swing: 0.04,
    bassInst: 'slap',
    leadInst: 'brass',
    chordInst: 'organ',
    arpInst: 'marimba',
    bassGain: 0.16,
    leadGain: 0.115,
    chordGain: 0.065,
    drumGain: 0.14,
    chords: {
      0: [60, 64, 67, 71],   // Cmaj7
      8: [69, 72, 76],       // Am
      16: [65, 69, 72, 76],  // Fmaj7
      24: [67, 71, 74, 77],  // G7
    },
    bass: [
      48, 0, 60, 0, 48, 52, 55, 0,
      45, 0, 57, 0, 45, 48, 52, 0,
      41, 0, 53, 0, 41, 45, 48, 0,
      43, 0, 55, 0, 47, 50, 55, 0,
    ],
    lead: [
      79, 0, 84, 0, 83, 81, 79, 0,
      76, 79, 81, 0, 84, 0, 79, 0,
      77, 0, 81, 0, 84, 83, 81, 0,
      79, 81, 83, 0, 86, 0, 84, 0,
    ],
    arp: [
      72, 0, 76, 0, 79, 0, 76, 0,
      72, 0, 76, 0, 81, 0, 76, 0,
      72, 0, 77, 0, 81, 0, 77, 0,
      74, 0, 79, 0, 83, 0, 79, 0,
    ],
    drums: [
      'K', '', 'H', '', 'C', '', 'H', 'B',
      'K', '', 'K', 'H', 'C', '', 'O', '',
      'K', '', 'H', '', 'C', '', 'H', 'B',
      'K', 'H', 'S', 'K', 'C', 'T', 'X', '',
    ],
  },

  // 11. Hot-Potato Fuse Panic (Bomb Roulette, Crown Thief)
  'party-panic': {
    id: 'party-panic',
    label: 'Hot-Bomb Fuse Panic',
    bpm: 148,
    swing: 0.0,
    bassInst: 'acid',
    leadInst: 'chip',
    chordInst: 'clav',
    arpInst: 'marimba',
    bassGain: 0.16,
    leadGain: 0.11,
    chordGain: 0.06,
    drumGain: 0.145,
    chords: {
      0: [60, 63, 67],   // Cm
      8: [60, 63, 68],   // Ab/C
      16: [58, 62, 65],  // Bb
      24: [59, 62, 67],  // G/B
    },
    bass: [
      48, 0, 48, 51, 55, 0, 48, 0,
      44, 0, 44, 48, 51, 0, 44, 0,
      46, 0, 46, 50, 53, 0, 46, 0,
      43, 47, 50, 53, 55, 0, 50, 47,
    ],
    lead: [
      79, 78, 79, 0, 84, 0, 79, 0,
      80, 79, 80, 0, 87, 0, 80, 0,
      77, 76, 77, 0, 82, 0, 77, 0,
      79, 0, 83, 0, 86, 84, 83, 0,
    ],
    arp: [
      0, 84, 0, 87, 0, 84, 0, 79,
      0, 80, 0, 84, 0, 80, 0, 75,
      0, 82, 0, 86, 0, 82, 0, 77,
      0, 83, 0, 86, 0, 91, 0, 0,
    ],
    drums: [
      'K', 'W', 'H', 'W', 'S', 'W', 'H', 'K',
      'K', 'W', 'H', 'W', 'S', 'W', 'O', 'B',
      'K', 'W', 'H', 'W', 'S', 'W', 'H', 'K',
      'K', 'S', 'T', 'S', 'K', 'T', 'X', 'B',
    ],
  },

  // 12. Pirate Vault Bluff Ragtime (Treasure Bluff / Paths of Peril)
  'party-bluff': {
    id: 'party-bluff',
    label: 'Treasure Bluff Ragtime',
    bpm: 126,
    swing: 0.14,
    bassInst: 'upright',
    leadInst: 'harpsichord',
    chordInst: 'marimba',
    arpInst: 'pizzicato',
    bassGain: 0.16,
    leadGain: 0.115,
    chordGain: 0.06,
    drumGain: 0.12,
    chords: {
      0: [57, 60, 64],   // Am
      8: [52, 56, 59],   // E
      16: [53, 57, 60],  // F
      24: [52, 56, 59],  // E7
    },
    bass: [
      45, 0, 52, 0, 45, 0, 48, 0,
      40, 0, 47, 0, 44, 0, 47, 0,
      41, 0, 48, 0, 45, 0, 48, 0,
      40, 0, 44, 0, 47, 0, 52, 0,
    ],
    lead: [
      76, 0, 81, 0, 80, 81, 84, 0,
      83, 0, 80, 0, 76, 0, 71, 0,
      72, 0, 77, 0, 76, 77, 81, 0,
      80, 0, 76, 79, 80, 0, 83, 0,
    ],
    arp: [
      0, 0, 72, 0, 0, 0, 76, 0,
      0, 0, 71, 0, 0, 0, 76, 0,
      0, 0, 72, 0, 0, 0, 77, 0,
      0, 0, 76, 0, 80, 0, 0, 0,
    ],
    drums: [
      'K', '', 'W', '', 'S', '', 'H', 'W',
      'K', '', 'W', '', 'S', '', 'H', '',
      'K', '', 'W', '', 'S', '', 'H', 'W',
      'K', '', 'T', 'W', 'S', '', 'O', '',
    ],
  },

  // 13. Late Night Talk Show Jazz Band (Fake News, Caption Chaos, Pitch Tank, Majority Meltdown)
  'latenight-talk': {
    id: 'latenight-talk',
    label: 'Late Night Jazz Band',
    bpm: 114,
    swing: 0.24,
    bassInst: 'upright',
    leadInst: 'sax',
    chordInst: 'rhodes',
    arpInst: 'rhodes',
    bassGain: 0.16,
    leadGain: 0.095,
    chordGain: 0.075,
    drumGain: 0.11,
    chords: {
      0: [50, 53, 57, 60, 64],   // Dm9
      8: [55, 59, 62, 65, 69],   // G13
      16: [48, 52, 55, 59, 62],  // Cmaj9
      24: [57, 61, 64, 67],      // A7
    },
    bass: [
      38, 0, 41, 0, 45, 0, 44, 0,
      43, 0, 47, 0, 50, 0, 49, 0,
      48, 0, 47, 0, 45, 0, 43, 0,
      45, 0, 49, 0, 52, 0, 50, 0,
    ],
    lead: [
      74, 0, 77, 0, 81, 0, 79, 77,
      76, 0, 74, 0, 71, 0, 0, 0,
      72, 0, 76, 0, 79, 0, 83, 0,
      81, 0, 79, 0, 76, 0, 73, 0,
    ],
    arp: [
      0, 0, 0, 0, 0, 0, 69, 0,
      0, 0, 0, 0, 0, 0, 71, 0,
      0, 0, 0, 0, 0, 0, 74, 0,
      0, 0, 73, 0, 76, 0, 0, 0,
    ],
    drums: [
      'K', '', 'R', '', 'S', '', 'R', 'R',
      'K', '', 'R', '', 'S', '', 'R', '',
      'K', '', 'R', '', 'S', '', 'R', 'R',
      'K', '', 'R', 'S', 'R', '', 'W', '',
    ],
  },

  // 14. Chaotic Game Show Funk-Disco (YDK-Bonk, Dis or Dat, Gibberish TV, Auction of Doom, Bonk Attack)
  'latenight-quiz': {
    id: 'latenight-quiz',
    label: 'Game Show Quiz Funk',
    bpm: 132,
    swing: 0.06,
    bassInst: 'slap',
    leadInst: 'brass',
    chordInst: 'clav',
    arpInst: 'chip',
    bassGain: 0.17,
    leadGain: 0.11,
    chordGain: 0.07,
    drumGain: 0.14,
    chords: {
      0: [52, 56, 59, 62],   // E7
      6: [52, 56, 59, 62],
      16: [57, 61, 64, 67],  // A7
      24: [59, 63, 66, 69],  // B7
      28: [57, 61, 64, 67],  // A7
    },
    bass: [
      40, 0, 40, 52, 0, 43, 44, 0,
      47, 0, 52, 0, 50, 47, 44, 0,
      45, 0, 45, 57, 0, 48, 49, 0,
      47, 0, 51, 54, 45, 0, 50, 47,
    ],
    lead: [
      76, 0, 79, 80, 0, 83, 0, 79,
      76, 0, 74, 71, 76, 0, 0, 0,
      81, 0, 84, 85, 0, 88, 0, 84,
      83, 0, 81, 79, 80, 0, 83, 0,
    ],
    arp: [
      0, 0, 76, 0, 0, 79, 0, 0,
      0, 0, 83, 0, 0, 79, 0, 0,
      0, 0, 81, 0, 0, 85, 0, 0,
      0, 0, 83, 0, 88, 0, 0, 0,
    ],
    drums: [
      'K', '', 'H', 'K', 'S', '', 'H', 'B',
      'K', 'H', 'K', '', 'S', '', 'O', 'B',
      'K', '', 'H', 'K', 'S', '', 'H', 'B',
      'K', 'T', 'S', 'T', 'C', 'K', 'X', '',
    ],
  },
};

/**
 * Exact 80-game ID -> Theme ID mapping.
 * Every single Micro-Blitz (60), Super Bonk Party (10), and Late Night BONK (10) game
 * receives a bespoke musical identity tailored to its comedy premise & venue!
 */
export const GAME_THEME_MAP = {
  // === Kitchen / Food Chaos (10) ===
  'sushi-slap': 'kitchen',
  'sushi-memory': 'kitchen',
  'noodle-tug': 'kitchen',
  'pizza-spin': 'kitchen',
  'flying-meatballs': 'kitchen',
  'soup-season': 'kitchen',
  'burrito-defuse': 'kitchen',
  'toast-catch': 'kitchen',
  'scoop-tower': 'kitchen',
  'boomerang-fish': 'kitchen',

  // === Cozy Onsen / Zen / Pet Care (4) ===
  'capybara-spa': 'spa-zen',
  'alpaca-trim': 'spa-zen',
  'vet-bandaid': 'spa-zen',
  'pigeon-mail': 'spa-zen',

  // === Grand Vaudeville / Broadcast Theater (13) ===
  'curtain-rope': 'theater',
  'vaudeville-hook': 'theater',
  'chorus-line': 'theater',
  'heckler-mute': 'theater',
  'cue-card-flip': 'theater',
  'prop-catch-backstage': 'theater',
  'spotlight-follow': 'theater',
  'dressing-room-knock': 'theater',
  'trapdoor-save': 'theater',
  'pie-catapult': 'theater',
  'orchestra-gong': 'theater',
  'frog-choir': 'theater',
  'telethon-phones': 'theater',

  // === Mad Science Lab & Sci-Fi Spoofs (6) ===
  'beaker-mix': 'lab',
  'tesla-zap': 'lab',
  'shrink-ray': 'lab',
  'static-antenna': 'lab',
  'alien-translator': 'lab',
  'alpacas-in-orbit': 'lab',

  // === High-Wire Circus / Arcade Stunts (11) ===
  'stunt-cannon': 'circus-stunt',
  'plate-spinner': 'circus-stunt',
  'unicycle-wire': 'circus-stunt',
  'spring-shoes': 'circus-stunt',
  'pinata-whack': 'circus-stunt',
  'balloon-popstar': 'circus-stunt',
  'rubber-chicken': 'circus-stunt',
  'granny-cart': 'circus-stunt',
  'octopus-spin': 'circus-stunt',
  'claw-machine': 'circus-stunt',
  'traffic-stop': 'circus-stunt',

  // === Spy Stealth / Noir / Mystery (6 Micro-Blitz) ===
  'laser-limbo': 'spy-stealth',
  'bear-sneak': 'spy-stealth',
  'ghost-flashlight': 'spy-stealth',
  'chameleon-hide': 'spy-stealth',
  'raccoon-magic': 'spy-stealth',
  'photo-bomb': 'spy-stealth',

  // === Club / Rhythm Turntables (2 Micro-Blitz) ===
  'dj-hamster': 'club-beat',
  'animal-drums': 'club-beat',

  // === All 8 Kaiju / Showdown Bosses ===
  'boss-octo-wash': 'boss-kaiju',
  'boss-sneeze-zilla': 'boss-kaiju',
  'boss-ratings-finale': 'boss-kaiju',
  'boss-kaiju-studio': 'boss-kaiju',
  'boss-balcony-roast': 'boss-kaiju',
  'boss-stunt-spectacular': 'boss-kaiju',
  'boss-muppet-labs': 'boss-kaiju',
  'boss-grand-orchestra': 'boss-kaiju',

  // === 10 Super Bonk Party!! Pure-PvP ===
  'slaparazzi-live': 'club-beat',
  'bumper-studio': 'party-island',
  'hex-drop-panic': 'party-island',
  'shell-shocked-studio': 'party-island',
  'snowball-ramen': 'party-island',
  'bomb-roulette': 'party-panic',
  'spotlight-tag-lava': 'party-panic',
  'paths-of-peril-tv': 'party-bluff',
  'look-away-camera': 'spy-stealth',
  'sneak-n-snore-olga': 'spy-stealth',

  // === 10 Late Night BONK!! (Jackbox / YDKJ) ===
  'fake-news': 'latenight-talk',
  'caption-chaos': 'latenight-talk',
  'impostor-star': 'spy-stealth',
  'pitch-tank': 'latenight-talk',
  'majority-meltdown': 'latenight-talk',
  'ydk-bonk': 'latenight-quiz',
  'dis-or-dat': 'latenight-quiz',
  'gibberish-tv': 'latenight-quiz',
  'auction-doom': 'latenight-quiz',
  'bonk-attack': 'latenight-quiz',
};

export function getThemeForGame(gameId, meta = null) {
  if (gameId && GAME_THEME_MAP[gameId]) {
    return MUSIC_THEMES[GAME_THEME_MAP[gameId]];
  }
  if (meta?.isBoss) return MUSIC_THEMES['boss-kaiju'];
  if (meta?.mode === 'latenight') return MUSIC_THEMES['latenight-talk'];
  if (meta?.mode === 'bonkparty') return MUSIC_THEMES['party-island'];
  return MUSIC_THEMES['circus-stunt'];
}
