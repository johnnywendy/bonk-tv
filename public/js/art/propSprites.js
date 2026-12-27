import { PALETTE } from './palette.js';

const INK = PALETTE.ink;

/**
 * High-Craft Hand-Inked Illustrated SVG Prop Sprite Atlas for BONK TV!!
 * Pre-cached as crisp Canvas bitmaps so every micro-game object is an illustrated
 * cel-shaded prop with shading, highlights, and bold comic ink outlines — ZERO plain circles/boxes.
 */
const PROP_SVGS = {
  clippers: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140">
    <g transform="rotate(-24 70 70)">
      <path d="M 48 124 L 46 62 C 46 48 94 48 94 62 L 92 124 C 92 132 48 132 48 124 Z" fill="#FF5A26" stroke="${INK}" stroke-width="5.5"/>
      <path d="M 56 64 L 84 64 L 82 114 L 58 114 Z" fill="#FF895E" opacity="0.5"/>
      <rect x="61" y="76" width="18" height="26" rx="6" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="4"/>
      <path d="M 40 52 L 100 52 L 94 26 L 46 26 Z" fill="#DDE6F2" stroke="${INK}" stroke-width="5"/>
      <path d="M 46 26 L 46 12 M 54 26 L 54 12 M 62 26 L 62 12 M 70 26 L 70 12 M 78 26 L 78 12 M 86 26 L 86 12 M 94 26 L 94 12" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M 26 24 L 36 16 M 114 24 L 104 16 M 70 4 L 70 10" stroke="${PALETTE.yellow}" stroke-width="4.5" stroke-linecap="round"/>
    </g>
  </svg>`,

  giantSushi: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 130">
    <!-- Sculpted rice pillow -->
    <path d="M 26 84 C 24 54 50 44 90 44 C 130 44 156 54 154 84 C 154 106 132 114 90 114 C 48 114 26 106 26 84 Z" fill="#FFFDF8" stroke="${INK}" stroke-width="5.5"/>
    <path d="M 42 94 Q 50 98 58 94 M 72 98 Q 82 102 90 97 M 114 96 Q 124 100 132 95" stroke="#D7D2C8" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <!-- Gleaming salmon slab draped over rice -->
    <path d="M 14 70 C 18 28 56 16 94 18 C 136 20 166 36 168 68 C 168 82 150 86 132 78 C 108 68 72 68 48 78 C 28 86 12 82 14 70 Z" fill="#FF6B3D" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <!-- Salmon fat marbling stripes -->
    <path d="M 38 38 Q 52 54 44 70 M 64 26 Q 78 48 70 66 M 92 24 Q 104 46 96 66 M 120 28 Q 132 48 124 68 M 146 40 Q 154 54 148 68" stroke="#FFD6C2" stroke-width="5" fill="none" stroke-linecap="round"/>
    <!-- Glossy anime sheen -->
    <ellipse cx="76" cy="32" rx="22" ry="6" fill="#FFFFFF" opacity="0.55" transform="rotate(-6 76 32)"/>
    <!-- Crisp dark nori seaweed strap -->
    <path d="M 76 18 L 104 18 L 106 114 L 74 114 Z" fill="#1C2925" stroke="${INK}" stroke-width="4.5"/>
  </svg>`,

  yuzu: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110">
    <circle cx="55" cy="60" r="38" fill="#FFD426" stroke="${INK}" stroke-width="5.5"/>
    <path d="M 78 34 C 94 50 92 84 62 94 C 76 82 82 54 72 38 Z" fill="#F29F05" opacity="0.7"/>
    <ellipse cx="40" cy="46" rx="11" ry="7" fill="#FFF8B8" transform="rotate(-25 40 46)"/>
    <circle cx="38" cy="70" r="2.5" fill="#E08E00"/><circle cx="48" cy="80" r="2.5" fill="#E08E00"/><circle cx="64" cy="76" r="2.5" fill="#E08E00"/>
    <path d="M 55 24 Q 76 6 92 22 Q 72 34 55 26 Z" fill="#2EE89E" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M 55 24 L 52 14" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
  </svg>`,

  cookie: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <path d="M 22 54 C 20 28 42 16 64 18 C 88 20 104 38 102 64 C 100 90 78 104 54 102 C 30 100 18 80 22 54 Z" fill="#E39E54" stroke="${INK}" stroke-width="5.5"/>
    <path d="M 86 30 C 102 48 96 86 66 98 C 82 84 88 54 80 34 Z" fill="#BA722E" opacity="0.65"/>
    <circle cx="46" cy="44" r="8" fill="#4A2511" stroke="${INK}" stroke-width="3"/>
    <circle cx="74" cy="46" r="7" fill="#4A2511" stroke="${INK}" stroke-width="3"/>
    <circle cx="56" cy="74" r="9" fill="#4A2511" stroke="${INK}" stroke-width="3"/>
    <circle cx="80" cy="74" r="6" fill="#4A2511" stroke="${INK}" stroke-width="3"/>
    <circle cx="38" cy="68" r="6" fill="#4A2511" stroke="${INK}" stroke-width="3"/>
  </svg>`,

  watermelon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <circle cx="60" cy="60" r="46" fill="#24B558" stroke="${INK}" stroke-width="5.5"/>
    <path d="M 38 20 Q 48 60 38 100 M 60 14 Q 68 60 60 106 M 82 20 Q 90 60 82 100" fill="none" stroke="#126932" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="42" cy="40" rx="12" ry="7" fill="#9AF7B8" opacity="0.7" transform="rotate(-30 42 40)"/>
  </svg>`,

  bananaPeel: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 110">
    <path d="M 62 24 C 54 54 22 72 14 90 C 34 94 54 82 64 66 C 72 82 96 96 116 88 C 104 70 76 54 70 24 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M 64 26 C 60 54 54 78 64 96 C 76 80 72 52 68 26 Z" fill="#FFF394" stroke="${INK}" stroke-width="4.5"/>
    <rect x="59" y="12" width="12" height="16" rx="4" fill="#6E4726" stroke="${INK}" stroke-width="4"/>
  </svg>`,

  toast: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 130">
    <path d="M 28 52 C 14 34 32 16 65 16 C 98 16 116 34 102 52 L 100 108 C 100 114 30 114 30 108 Z" fill="#C97B35" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 36 52 C 26 38 40 26 65 26 C 90 26 104 38 94 52 L 92 100 L 38 100 Z" fill="#F8DCA4" stroke="${INK}" stroke-width="3.5"/>
    <!-- Melting golden butter pat -->
    <path d="M 48 56 L 80 50 L 86 78 L 54 84 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 62 82 Q 66 96 72 94 Q 76 88 74 80" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3"/>
  </svg>`,

  envelope: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 100">
    <rect x="12" y="18" width="106" height="68" rx="10" fill="${PALETTE.cream}" stroke="${INK}" stroke-width="5.5"/>
    <path d="M 14 22 L 65 58 L 116 22" fill="#FFE6B8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="65" cy="54" r="14" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="4"/>
    <path d="M 65 46 L 68 52 L 74 52 L 69 56 L 71 62 L 65 58 L 59 62 L 61 56 L 56 52 L 62 52 Z" fill="${PALETTE.yellow}"/>
  </svg>`,

  topHat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 130">
    <ellipse cx="70" cy="102" rx="60" ry="16" fill="#231C38" stroke="${INK}" stroke-width="5.5"/>
    <path d="M 32 98 L 40 22 L 100 22 L 108 98 Z" fill="#2F244D" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 34 80 L 106 80 L 108 96 L 32 96 Z" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="4"/>
    <path d="M 46 30 L 54 30 L 50 72 L 42 72 Z" fill="#FFFFFF" opacity="0.22"/>
    <polygon points="70,40 74,50 84,50 76,56 79,66 70,60 61,66 64,56 56,50 66,50" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3"/>
  </svg>`,

  burrito: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110">
    <g transform="rotate(-8 80 55)">
      <path d="M 22 44 C 22 24 138 24 138 44 L 138 74 C 138 94 22 94 22 74 Z" fill="#F2D091" stroke="${INK}" stroke-width="5.5"/>
      <path d="M 52 28 L 134 32 L 138 76 L 50 86 Z" fill="#D4DFE8" stroke="${INK}" stroke-width="5"/>
      <path d="M 68 34 L 94 78 M 102 32 L 124 72 M 66 68 L 116 44" stroke="#FFFFFF" stroke-width="4" opacity="0.7"/>
      <circle cx="38" cy="54" r="6" fill="#FF3B30"/>
      <circle cx="44" cy="66" r="5" fill="#2EE89E"/>
      <circle cx="34" cy="66" r="5" fill="${PALETTE.yellow}"/>
    </g>
  </svg>`,

  cherry: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110">
    <path d="M 56 46 Q 62 18 86 14" fill="none" stroke="#1E9E5A" stroke-width="6" stroke-linecap="round"/>
    <circle cx="54" cy="68" r="28" fill="#FF2247" stroke="${INK}" stroke-width="5.5"/>
    <ellipse cx="42" cy="56" rx="9" ry="6" fill="#FFFFFF" opacity="0.75" transform="rotate(-30 42 56)"/>
  </svg>`,

  tvGremlin: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <path d="M 36 28 L 24 8 M 84 28 L 96 8" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="24" cy="8" r="6" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3"/>
    <circle cx="96" cy="8" r="6" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="3"/>
    <rect x="18" y="28" width="84" height="72" rx="18" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="5.5"/>
    <rect x="28" y="38" width="64" height="44" rx="10" fill="#18122B" stroke="${INK}" stroke-width="4"/>
    <path d="M 38 56 L 52 50 L 38 66 Z M 82 56 L 68 50 L 82 66 Z" fill="${PALETTE.yellow}"/>
    <path d="M 42 72 L 50 66 L 58 72 L 66 66 L 74 72" fill="none" stroke="${PALETTE.cyan}" stroke-width="4" stroke-linecap="round"/>
  </svg>`,

  pepperShaker: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
    <path d="M 32 46 L 88 46 L 96 122 C 96 130 24 130 24 122 Z" fill="#2A2438" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 34 46 C 34 18 86 18 86 46 Z" fill="#DCE6F2" stroke="${INK}" stroke-width="5.5"/>
    <circle cx="52" cy="30" r="3.5" fill="${INK}"/><circle cx="60" cy="26" r="3.5" fill="${INK}"/><circle cx="68" cy="30" r="3.5" fill="${INK}"/>
    <text x="60" y="96" font-size="36" font-weight="900" fill="${PALETTE.yellow}" text-anchor="middle" font-family="sans-serif">P</text>
  </svg>`,

  pizza: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150">
    <circle cx="75" cy="75" r="64" fill="#E69A3A" stroke="${INK}" stroke-width="6"/>
    <circle cx="75" cy="75" r="52" fill="#FFE066" stroke="${INK}" stroke-width="4"/>
    <circle cx="54" cy="54" r="11" fill="#E63946" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="96" cy="58" r="11" fill="#E63946" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="72" cy="96" r="12" fill="#E63946" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="98" cy="92" r="9" fill="#E63946" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="48" cy="86" r="9" fill="#E63946" stroke="${INK}" stroke-width="3.5"/>
    <ellipse cx="76" cy="64" rx="8" ry="5" fill="#2EE89E" stroke="${INK}" stroke-width="2.5" transform="rotate(-25 76 64)"/>
    <ellipse cx="60" cy="74" rx="7" ry="4" fill="#2EE89E" stroke="${INK}" stroke-width="2.5" transform="rotate(20 60 74)"/>
  </svg>`,

  pinata: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140">
    <path d="M 38 62 L 42 22 L 56 42 L 70 20 L 72 58 L 106 58 C 118 58 122 92 106 96 L 102 126 L 84 126 L 82 98 L 58 98 L 54 126 L 36 126 L 36 92 C 26 88 26 66 38 62 Z" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 34 74 L 114 74" stroke="${PALETTE.yellow}" stroke-width="11"/>
    <path d="M 34 88 L 112 88" stroke="${PALETTE.cyan}" stroke-width="9"/>
    <circle cx="52" cy="48" r="5" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="53" cy="48" r="2.2" fill="${INK}"/>
    <path d="M 110 64 L 130 56 M 112 72 L 132 72" stroke="${PALETTE.yellow}" stroke-width="5" stroke-linecap="round"/>
  </svg>`,

  ghost: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130">
    <path d="M 22 66 C 22 22 98 22 98 66 L 98 112 L 82 98 L 66 114 L 52 98 L 36 114 L 22 102 Z" fill="#E8FFF9" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <ellipse cx="44" cy="60" rx="10" ry="13" fill="${INK}"/>
    <ellipse cx="76" cy="60" rx="10" ry="13" fill="${INK}"/>
    <circle cx="42" cy="56" r="4" fill="${PALETTE.cyan}"/>
    <circle cx="74" cy="56" r="4" fill="${PALETTE.cyan}"/>
    <ellipse cx="60" cy="82" rx="12" ry="9" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="3.5"/>
  </svg>`,

  duck: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 120">
    <path d="M 22 72 C 20 52 46 52 54 58 C 54 32 72 20 90 22 C 106 24 112 42 104 54 C 112 64 110 96 86 102 L 42 102 C 24 102 22 86 22 72 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 102 42 L 122 46 L 104 56 Z" fill="${PALETTE.tangerine}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <circle cx="90" cy="38" r="6" fill="${INK}"/><circle cx="88" cy="36" r="2" fill="#FFFFFF"/>
    <path d="M 46 74 Q 68 62 84 78 Q 64 90 46 74 Z" fill="#F2BE18" stroke="${INK}" stroke-width="3.5"/>
  </svg>`,

  ambulance: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 120">
    <rect x="64" y="10" width="28" height="16" rx="6" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="4"/>
    <path d="M 14 84 L 14 34 C 14 26 22 24 30 24 L 106 24 C 118 24 128 38 134 52 L 154 58 C 160 60 162 72 160 84 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <rect x="14" y="66" width="144" height="14" fill="${PALETTE.tangerine}"/>
    <path d="M 106 32 L 124 32 L 132 52 L 106 52 Z" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="4"/>
    <path d="M 52 36 L 64 36 L 64 46 L 74 46 L 74 58 L 64 58 L 64 68 L 52 68 L 52 58 L 42 58 L 42 46 L 52 46 Z" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="3"/>
    <circle cx="46" cy="92" r="18" fill="#2A2438" stroke="${INK}" stroke-width="5"/><circle cx="46" cy="92" r="7" fill="#DCE6F2"/>
    <circle cx="126" cy="92" r="18" fill="#2A2438" stroke="${INK}" stroke-width="5"/><circle cx="126" cy="92" r="7" fill="#DCE6F2"/>
  </svg>`,

  clapperboard: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 130">
    <rect x="18" y="48" width="104" height="68" rx="8" fill="#221D33" stroke="${INK}" stroke-width="5.5"/>
    <g transform="rotate(-14 22 48)">
      <rect x="18" y="24" width="106" height="22" rx="5" fill="#FFFFFF" stroke="${INK}" stroke-width="5"/>
      <path d="M 34 24 L 48 46 M 60 24 L 74 46 M 86 24 L 100 46" stroke="${INK}" stroke-width="10"/>
    </g>
    <line x1="28" y1="70" x2="112" y2="70" stroke="${PALETTE.yellow}" stroke-width="4"/>
    <line x1="28" y1="92" x2="96" y2="92" stroke="${PALETTE.cyan}" stroke-width="4"/>
  </svg>`,

  trophy: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 140">
    <path d="M 32 24 L 98 24 L 90 76 C 88 94 42 94 40 76 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 34 34 C 10 34 12 68 38 66 M 96 34 C 120 34 118 68 92 66" fill="none" stroke="${PALETTE.yellow}" stroke-width="10" stroke-linecap="round"/>
    <path d="M 34 34 C 10 34 12 68 38 66 M 96 34 C 120 34 118 68 92 66" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <rect x="56" y="88" width="18" height="24" fill="#E5A910" stroke="${INK}" stroke-width="4.5"/>
    <rect x="34" y="108" width="62" height="20" rx="6" fill="#2B213A" stroke="${INK}" stroke-width="5"/>
    <polygon points="65,36 69,48 82,48 72,56 76,68 65,60 54,68 58,56 48,48 61,48" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/>
  </svg>`,

  boot: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <path d="M 36 18 L 76 18 L 74 74 L 102 82 C 110 86 108 104 94 104 L 30 104 L 30 78 Z" fill="#7D5A3C" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <rect x="30" y="96" width="76" height="10" rx="4" fill="#2A2438" stroke="${INK}" stroke-width="4"/>
    <path d="M 48 10 Q 52 2 56 10 M 64 12 Q 68 4 72 12" fill="none" stroke="${PALETTE.lime}" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,

  shrimp: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <path d="M 30 88 C 16 64 30 28 66 28 C 92 28 104 48 92 68 C 82 82 62 78 60 66 C 60 54 74 52 74 52" fill="#FF7F50" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M 30 88 L 14 102 L 38 98 L 46 110 L 44 88 Z" fill="#FF3B30" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 46 42 L 56 54 M 64 32 L 70 46 M 84 40 L 82 54" stroke="#FFF6E5" stroke-width="5" stroke-linecap="round"/>
  </svg>`,

  onigiri: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <path d="M 60 18 C 76 18 106 78 102 96 C 98 106 22 106 18 96 C 14 78 44 18 60 18 Z" fill="#FFFDF8" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <rect x="42" y="72" width="36" height="32" rx="4" fill="#1C2925" stroke="${INK}" stroke-width="4"/>
    <circle cx="46" cy="58" r="3" fill="${INK}"/><circle cx="74" cy="58" r="3" fill="${INK}"/>
  </svg>`,

  teaCup: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <path d="M 28 40 L 92 40 L 86 98 C 84 106 36 106 34 98 Z" fill="#2EE89E" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <ellipse cx="60" cy="40" rx="32" ry="9" fill="#9AF7B8" stroke="${INK}" stroke-width="4.5"/>
    <path d="M 46 24 Q 50 14 46 6 M 62 22 Q 66 12 62 4 M 76 24 Q 80 14 76 6" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
  </svg>`,

  // === v4 MUPPET-CHAOS VARIETY PROPS ===
  tomato: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110">
    <circle cx="55" cy="62" r="36" fill="#FF2E4D" stroke="${INK}" stroke-width="5.5"/>
    <ellipse cx="42" cy="48" rx="10" ry="6" fill="#FF9AA8" transform="rotate(-25 42 48)"/>
    <path d="M 55 28 L 40 20 L 48 32 L 34 36 L 52 36 L 55 18 L 60 36 L 76 34 L 62 32 L 70 20 Z" fill="#2EE89E" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
  </svg>`,

  applauseHeart: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <path d="M 60 102 C 20 74 14 44 34 26 C 46 16 56 26 60 36 C 64 26 74 16 86 26 C 106 44 100 74 60 102 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <polygon points="60,40 65,54 80,54 68,62 72,76 60,67 48,76 52,62 40,54 55,54" fill="${PALETTE.cream}" stroke="${INK}" stroke-width="3"/>
  </svg>`,

  cannon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
    <path d="M 24 44 L 136 28 L 142 74 L 28 76 C 14 76 14 44 24 44 Z" fill="#2B2342" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 124 28 L 140 26 L 146 76 L 130 76 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="4.5"/>
    <polygon points="74,40 78,50 88,50 80,56 83,66 74,60 65,66 68,56 60,50 70,50" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="3"/>
    <circle cx="52" cy="84" r="22" fill="${PALETTE.tangerine}" stroke="${INK}" stroke-width="5"/>
    <circle cx="52" cy="84" r="9" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3.5"/>
  </svg>`,

  plate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 70">
    <ellipse cx="70" cy="36" rx="60" ry="22" fill="#FFFDF8" stroke="${INK}" stroke-width="5.5"/>
    <ellipse cx="70" cy="36" rx="42" ry="13" fill="none" stroke="${PALETTE.cyan}" stroke-width="4.5"/>
    <ellipse cx="52" cy="30" rx="14" ry="4" fill="#FFFFFF" opacity="0.8"/>
  </svg>`,

  beaker: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130">
    <path d="M 44 18 L 76 18 L 76 48 L 102 104 C 106 114 96 120 84 120 L 36 120 C 24 120 14 114 18 104 L 44 48 Z" fill="rgba(255,255,255,0.85)" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 32 82 L 88 82 L 98 106 C 100 112 92 116 82 116 L 38 116 C 28 116 20 112 22 106 Z" fill="${PALETTE.cyan}"/>
    <rect x="38" y="12" width="44" height="10" rx="4" fill="#DCE6F2" stroke="${INK}" stroke-width="4"/>
    <circle cx="50" cy="98" r="6" fill="#FFFFFF" opacity="0.7"/><circle cx="70" cy="104" r="5" fill="#FFFFFF" opacity="0.7"/>
  </svg>`,

  meatball: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <circle cx="60" cy="60" r="40" fill="#8C3B2B" stroke="${INK}" stroke-width="5.5"/>
    <circle cx="44" cy="48" r="7" fill="#5E2318"/><circle cx="74" cy="54" r="6" fill="#5E2318"/><circle cx="58" cy="76" r="8" fill="#5E2318"/>
    <path d="M 30 34 Q 60 18 90 34" fill="none" stroke="#FF4757" stroke-width="8" stroke-linecap="round"/>
    <circle cx="46" cy="56" r="6" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/><circle cx="47" cy="56" r="2.5" fill="${INK}"/>
    <circle cx="74" cy="56" r="6" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/><circle cx="73" cy="56" r="2.5" fill="${INK}"/>
  </svg>`,

  spiceBomb: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 130">
    <path d="M 60 32 Q 74 10 92 16" fill="none" stroke="${PALETTE.yellow}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="94" cy="16" r="8" fill="${PALETTE.tangerine}" stroke="${INK}" stroke-width="3"/>
    <circle cx="60" cy="74" r="40" fill="#231C35" stroke="${INK}" stroke-width="5.5"/>
    <path d="M 44 68 L 56 62 L 46 78 Z M 76 68 L 64 62 L 74 78 Z" fill="${PALETTE.magenta}"/>
    <path d="M 46 92 Q 60 82 74 92" fill="none" stroke="${PALETTE.yellow}" stroke-width="4.5" stroke-linecap="round"/>
  </svg>`,

  gong: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150">
    <circle cx="75" cy="75" r="62" fill="#F5B81D" stroke="${INK}" stroke-width="6"/>
    <circle cx="75" cy="75" r="46" fill="#FFD94A" stroke="${INK}" stroke-width="4"/>
    <circle cx="75" cy="75" r="22" fill="#E0940A" stroke="${INK}" stroke-width="4.5"/>
    <ellipse cx="56" cy="48" rx="16" ry="7" fill="#FFF9D6" opacity="0.7" transform="rotate(-30 56 48)"/>
  </svg>`,

  starship: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110">
    <path d="M 24 68 L 10 42 L 46 46 L 136 54 L 46 74 L 10 78 Z" fill="#DCE6F2" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <ellipse cx="78" cy="56" rx="54" ry="22" fill="#FFFFFF" stroke="${INK}" stroke-width="5.5"/>
    <ellipse cx="96" cy="52" rx="22" ry="11" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="4"/>
    <path d="M 38 46 L 76 46 L 72 66 L 38 66 Z" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="14" cy="58" r="10" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3.5"/>
  </svg>`,

  shepherdHook: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90">
    <path d="M 10 56 L 108 56 C 142 56 146 14 114 14 C 94 14 90 32 102 40" fill="none" stroke="${PALETTE.yellow}" stroke-width="14" stroke-linecap="round"/>
    <path d="M 10 56 L 108 56 C 142 56 146 14 114 14 C 94 14 90 32 102 40" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
  </svg>`,

  retroPhone: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 120">
    <path d="M 22 42 C 24 14 116 14 118 42 C 118 52 100 54 96 42 L 44 42 C 40 54 22 52 22 42 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="5.5"/>
    <path d="M 28 96 L 44 48 L 96 48 L 112 96 C 114 104 26 104 28 96 Z" fill="${PALETTE.tangerine}" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <circle cx="70" cy="76" r="18" fill="${PALETTE.cream}" stroke="${INK}" stroke-width="4"/>
    <circle cx="70" cy="76" r="7" fill="${INK}"/>
  </svg>`,

  bandaid: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 80">
    <g transform="rotate(-12 70 40)">
      <rect x="14" y="18" width="112" height="44" rx="22" fill="#FFC896" stroke="${INK}" stroke-width="5.5"/>
      <rect x="48" y="18" width="44" height="44" fill="#FFF6E5" stroke="${INK}" stroke-width="4"/>
      <circle cx="30" cy="34" r="3" fill="#C97B48"/><circle cx="30" cy="46" r="3" fill="#C97B48"/>
      <circle cx="110" cy="34" r="3" fill="#C97B48"/><circle cx="110" cy="46" r="3" fill="#C97B48"/>
      <path d="M 64 40 L 76 40 M 70 34 L 70 46" stroke="${PALETTE.magenta}" stroke-width="4.5" stroke-linecap="round"/>
    </g>
  </svg>`,

  trout: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 90">
    <path d="M 34 45 L 10 22 L 16 45 L 10 68 Z" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M 28 45 C 48 16 112 16 138 45 C 112 74 48 74 28 45 Z" fill="#56C8FF" stroke="${INK}" stroke-width="5.5"/>
    <path d="M 48 48 Q 88 58 128 46" fill="none" stroke="${PALETTE.cream}" stroke-width="8" opacity="0.7"/>
    <circle cx="112" cy="38" r="6" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/><circle cx="114" cy="38" r="2.8" fill="${INK}"/>
  </svg>`,

  creamPie: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 110">
    <path d="M 22 66 L 118 66 L 106 96 L 34 96 Z" fill="#CBD5E1" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 24 68 C 18 44 40 34 52 40 C 56 18 86 18 90 40 C 104 34 122 46 116 68 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <circle cx="70" cy="24" r="10" fill="#FF2247" stroke="${INK}" stroke-width="4"/>
  </svg>`,

  rubberChicken: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 150">
    <path d="M 46 142 L 42 74 C 32 62 34 32 54 24 C 74 16 86 38 74 60 L 68 142 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M 52 22 C 44 8 64 6 66 20" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="4"/>
    <circle cx="52" cy="40" r="8" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5"/><circle cx="54" cy="40" r="3.5" fill="${INK}"/>
    <path d="M 64 42 L 94 34 L 78 52 L 94 58 L 62 56 Z" fill="${PALETTE.tangerine}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  </svg>`,

  boomMic: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 80">
    <line x1="8" y1="40" x2="96" y2="40" stroke="#94A3B8" stroke-width="9" stroke-linecap="round"/>
    <line x1="8" y1="40" x2="96" y2="40" stroke="${INK}" stroke-width="3"/>
    <rect x="86" y="20" width="64" height="40" rx="20" fill="#475569" stroke="${INK}" stroke-width="5.5"/>
    <path d="M 98 28 L 136 28 M 96 40 L 140 40 M 98 52 L 136 52" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,

  operaGlasses: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 100">
    <rect x="20" y="24" width="38" height="54" rx="14" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="5"/>
    <rect x="82" y="24" width="38" height="54" rx="14" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="5"/>
    <rect x="54" y="42" width="32" height="16" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="4"/>
    <circle cx="39" cy="64" r="14" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="4"/>
    <circle cx="101" cy="64" r="14" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="4"/>
  </svg>`,

  mutantBlob: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 110">
    <path d="M 18 86 C 14 48 36 20 60 22 C 86 24 106 50 102 86 C 100 98 20 98 18 86 Z" fill="${PALETTE.lime}" stroke="${INK}" stroke-width="5.5"/>
    <circle cx="44" cy="58" r="12" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/><circle cx="46" cy="58" r="5" fill="${INK}"/>
    <circle cx="76" cy="54" r="9" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/><circle cx="75" cy="54" r="4" fill="${INK}"/>
    <path d="M 46 78 Q 60 88 74 76" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
  </svg>`,
};

const propCache = new Map();

export function getPropBitmap(name) {
  if (propCache.has(name)) return propCache.get(name);
  const svg = PROP_SVGS[name];
  if (!svg || typeof Image === 'undefined') {
    const stub = { img: null, ready: false };
    propCache.set(name, stub);
    return stub;
  }
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const entry = { img, ready: false };
  img.onload = () => {
    entry.ready = true;
  };
  propCache.set(name, entry);
  return entry;
}

export function prewarmPropBitmaps() {
  if (typeof Image === 'undefined') return;
  for (const key of Object.keys(PROP_SVGS)) {
    getPropBitmap(key);
  }
}

export function drawProp(g, name, x, y, w, h = w, rot = 0, sx = 1, sy = 1) {
  const entry = getPropBitmap(name);
  if (!entry.ready) return;
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (sx !== 1 || sy !== 1) g.scale(sx, sy);
  g.drawImage(entry.img, -w / 2, -h / 2, w, h);
  g.restore();
}
