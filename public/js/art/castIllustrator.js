import { PALETTE } from './palette.js';
import { CAST_ROSTER, getCastMember } from './castData.js';

const INK = PALETTE.ink;

/**
 * Generates high-craft Odd-Taxi × Studio-Trigger cel-shaded anime SVG illustrations
 * for all 16 cast characters across 6 expressive states:
 *   'idle' | 'happy' | 'hyped' | 'shocked' | 'smug' | 'panic'
 */
export function renderCastSVG(id, expr = 'idle', { badge = true, transparent = false, svgSize = '100%' } = {}) {
  const c = getCastMember(id);
  const uid = `c_${id}_${expr}_${Math.random().toString(36).slice(2, 6)}`;

  const bgLayer = transparent
    ? ''
    : `
    <rect x="4" y="4" width="192" height="192" rx="34" fill="${c.bg}" stroke="${INK}" stroke-width="7"/>
    <path d="M 100 100 L 16 14 L 58 10 Z M 100 100 L 146 10 L 188 18 Z M 100 100 L 190 130 L 190 170 Z M 100 100 L 12 162 L 12 122 Z"
          fill="${c.accent}" opacity="0.22"/>
    <circle cx="100" cy="100" r="78" fill="none" stroke="${PALETTE.cream}" stroke-width="3" stroke-dasharray="6 8" opacity="0.55"/>
  `;

  const bodyAndHead = buildCharacterLayers(c, expr, uid);
  const fxOverlay = buildExpressionFX(expr, c);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${svgSize}" height="${svgSize}" style="display:block;width:${svgSize === '100%' ? '100%' : svgSize + 'px'};height:${svgSize === '100%' ? '100%' : svgSize + 'px'}">
    <defs>
      <clipPath id="${uid}_clip">
        <rect x="7" y="7" width="186" height="186" rx="30"/>
      </clipPath>
    </defs>
    ${bgLayer}
    <g ${transparent ? '' : `clip-path="url(#${uid}_clip)"`}>
      ${bodyAndHead}
      ${fxOverlay}
    </g>
    ${badge && !transparent ? `<rect x="4" y="4" width="192" height="192" rx="34" fill="none" stroke="${INK}" stroke-width="7"/>` : ''}
  </svg>`;
}

function buildEyes(expr, lx, rx, y, opts = {}) {
  const scale = opts.scale || 1;
  const eyeColor = opts.eyeColor || INK;
  const r = 11 * scale;

  if (expr === 'happy') {
    return `
      <path d="M ${lx - r} ${y + 2} Q ${lx} ${y - r * 1.25} ${lx + r} ${y + 2}" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M ${rx - r} ${y + 2} Q ${rx} ${y - r * 1.25} ${rx + r} ${y + 2}" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/>
    `;
  }
  if (expr === 'hyped') {
    return `
      ${starPath(lx, y, r * 1.25, r * 0.52, PALETTE.yellow)}
      ${starPath(rx, y, r * 1.25, r * 0.52, PALETTE.yellow)}
      <circle cx="${lx}" cy="${y}" r="${r * 0.25}" fill="${PALETTE.cream}"/>
      <circle cx="${rx}" cy="${y}" r="${r * 0.25}" fill="${PALETTE.cream}"/>
    `;
  }
  if (expr === 'shocked') {
    return `
      <ellipse cx="${lx}" cy="${y}" rx="${r * 1.28}" ry="${r * 1.42}" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
      <ellipse cx="${rx}" cy="${y}" rx="${r * 1.28}" ry="${r * 1.42}" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
      <circle cx="${lx}" cy="${y}" r="${r * 0.34}" fill="${INK}"/>
      <circle cx="${rx}" cy="${y}" r="${r * 0.34}" fill="${INK}"/>
      <circle cx="${lx - 2}" cy="${y - 2}" r="1.8" fill="#FFFFFF"/>
      <circle cx="${rx - 2}" cy="${y - 2}" r="1.8" fill="#FFFFFF"/>
    `;
  }
  if (expr === 'panic') {
    return `
      <circle cx="${lx}" cy="${y}" r="${r * 1.15}" fill="#FFFFFF" stroke="${INK}" stroke-width="4.2"/>
      <circle cx="${rx}" cy="${y}" r="${r * 1.15}" fill="#FFFFFF" stroke="${INK}" stroke-width="4.2"/>
      <path d="M ${lx - 5} ${y} A 5 5 0 1 1 ${lx + 5} ${y} A 3 3 0 1 1 ${lx - 2} ${y}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M ${rx - 5} ${y} A 5 5 0 1 1 ${rx + 5} ${y} A 3 3 0 1 1 ${rx - 2} ${y}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
    `;
  }
  if (expr === 'smug') {
    return `
      <ellipse cx="${lx}" cy="${y + 1}" rx="${r * 1.05}" ry="${r * 0.85}" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="${rx}" cy="${y + 1}" rx="${r * 1.05}" ry="${r * 0.85}" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/>
      <circle cx="${lx + 2}" cy="${y + 2}" r="${r * 0.48}" fill="${eyeColor}"/>
      <circle cx="${rx + 2}" cy="${y + 2}" r="${r * 0.48}" fill="${eyeColor}"/>
      <path d="M ${lx - r * 1.2} ${y - 2} L ${lx + r * 1.2} ${y + 1}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M ${rx - r * 1.2} ${y + 1} L ${rx + r * 1.2} ${y - 2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    `;
  }
  // idle (expressive Odd-Taxi-style anime eyes with upper lid & bright specular)
  const sleepy = opts.sleepy;
  if (sleepy) {
    return `
      <path d="M ${lx - r} ${y + 1} Q ${lx} ${y + 5} ${lx + r} ${y + 1}" fill="none" stroke="${INK}" stroke-width="4.8" stroke-linecap="round"/>
      <path d="M ${rx - r} ${y + 1} Q ${rx} ${y + 5} ${rx + r} ${y + 1}" fill="none" stroke="${INK}" stroke-width="4.8" stroke-linecap="round"/>
    `;
  }
  return `
    <ellipse cx="${lx}" cy="${y}" rx="${r * 0.96}" ry="${r * 1.12}" fill="#FFFFFF" stroke="${INK}" stroke-width="4.2"/>
    <ellipse cx="${rx}" cy="${y}" rx="${r * 0.96}" ry="${r * 1.12}" fill="#FFFFFF" stroke="${INK}" stroke-width="4.2"/>
    <circle cx="${lx + 1.5}" cy="${y + 1}" r="${r * 0.56}" fill="${eyeColor}"/>
    <circle cx="${rx + 1.5}" cy="${y + 1}" r="${r * 0.56}" fill="${eyeColor}"/>
    <circle cx="${lx - 1.5}" cy="${y - 2.5}" r="${r * 0.25}" fill="#FFFFFF"/>
    <circle cx="${rx - 1.5}" cy="${y - 2.5}" r="${r * 0.25}" fill="#FFFFFF"/>
  `;
}

function buildMouth(expr, cx, y, scale = 1) {
  const w = 18 * scale;
  if (expr === 'happy' || expr === 'hyped') {
    return `
      <path d="M ${cx - w} ${y - 3} Q ${cx} ${y + 22 * scale} ${cx + w} ${y - 3} Z" fill="#D92D4E" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/>
      <path d="M ${cx - w * 0.55} ${y + 6 * scale} Q ${cx} ${y + 14 * scale} ${cx + w * 0.55} ${y + 6 * scale}" fill="#FF8DA1"/>
      <path d="M ${cx - w * 0.72} ${y - 1} L ${cx + w * 0.72} ${y - 1}" stroke="#FFFFFF" stroke-width="4.2" stroke-linecap="round"/>
    `;
  }
  if (expr === 'shocked' || expr === 'panic') {
    return `
      <ellipse cx="${cx}" cy="${y + 7 * scale}" rx="${w * 0.72}" ry="${12 * scale}" fill="#9E1B3A" stroke="${INK}" stroke-width="4.4"/>
      <ellipse cx="${cx}" cy="${y + 13 * scale}" rx="${w * 0.42}" ry="${4.5 * scale}" fill="#FF7C94"/>
    `;
  }
  if (expr === 'smug') {
    return `<path d="M ${cx - w * 0.7} ${y + 4} Q ${cx + 2} ${y + 9} ${cx + w * 0.85} ${y - 3}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
  }
  return `<path d="M ${cx - w * 0.65} ${y + 2} Q ${cx} ${y + 11 * scale} ${cx + w * 0.65} ${y + 2}" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>`;
}

function starPath(cx, cy, outerR, innerR, fill) {
  let pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>`;
}

function buildExpressionFX(expr, c) {
  if (expr === 'shocked' || expr === 'panic') {
    return `
      <path d="M 164 40 Q 178 60 165 70 Q 152 60 164 40 Z" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="3.8"/>
      <path d="M 161 52 Q 163 60 161 63" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 28 38 L 42 52 M 22 58 L 38 62 M 176 92 L 160 95" stroke="${PALETTE.magenta}" stroke-width="4.5" stroke-linecap="round"/>
    `;
  }
  if (expr === 'hyped') {
    return `
      ${starPath(34, 42, 13, 5, PALETTE.yellow)}
      ${starPath(168, 46, 11, 4.5, PALETTE.cyan)}
      <path d="M 22 92 L 38 88 M 178 92 L 162 88" stroke="${c.accent}" stroke-width="4.5" stroke-linecap="round"/>
    `;
  }
  if (expr === 'happy') {
    return `
      <path d="M 162 34 L 166 44 L 176 48 L 166 52 L 162 62 L 158 52 L 148 48 L 158 44 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="2.8"/>
    `;
  }
  return '';
}

function buildCharacterLayers(c, expr) {
  switch (c.id) {
    case 'alpaca':
      return `
        <!-- Suit shoulders & tie -->
        <path d="M 30 202 C 34 152 64 140 100 140 C 136 140 166 152 170 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 80 142 L 100 176 L 120 142 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/>
        <path d="M 94 148 L 106 148 L 109 190 L 100 198 L 91 190 Z" fill="${c.tie}" stroke="${INK}" stroke-width="3.8"/>
        <!-- Clip-on broadcast mic -->
        <circle cx="136" cy="172" r="7" fill="${INK}" stroke="${PALETTE.cream}" stroke-width="2.2"/>
        <!-- Long alpaca ears -->
        <path d="M 60 66 C 46 26 68 18 78 54 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5"/>
        <path d="M 61 56 C 55 36 66 32 71 52 Z" fill="#FFB5B5"/>
        <path d="M 140 66 C 154 26 132 18 122 54 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5"/>
        <path d="M 139 56 C 145 36 134 32 129 52 Z" fill="#FFB5B5"/>
        <!-- Sculpted neck & head -->
        <path d="M 74 146 L 74 114 C 54 108 52 64 70 50 C 86 38 114 38 130 50 C 148 64 146 108 126 114 L 126 146 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 122 56 C 140 68 138 106 122 114 L 122 142 L 112 142 L 112 114 C 124 104 128 74 118 60 Z" fill="${c.furShade}" opacity="0.7"/>
        <!-- Giant fluffy wool pompadour -->
        <path d="M 54 64 C 44 46 62 28 78 36 C 86 18 116 18 124 36 C 142 28 156 48 144 66 C 132 72 118 62 100 66 C 82 62 66 72 54 64 Z"
              fill="#FFFFFF" stroke="${INK}" stroke-width="5.2" stroke-linejoin="round"/>
        <!-- Blush & alpaca muzzle -->
        <ellipse cx="66" cy="100" rx="10" ry="6" fill="#FF8C8C" opacity="0.55"/>
        <ellipse cx="134" cy="100" rx="10" ry="6" fill="#FF8C8C" opacity="0.55"/>
        ${buildEyes(expr, 78, 122, 86, { scale: 0.95 })}
        <ellipse cx="100" cy="106" rx="22" ry="15" fill="#FFFDF8" stroke="${INK}" stroke-width="4"/>
        <path d="M 93 99 Q 100 106 107 99" fill="#FF8C8C" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
        ${buildMouth(expr, 100, 112, 0.85)}
      `;

    case 'capybara':
      return `
        <!-- Chef jacket & orange bandana -->
        <path d="M 26 202 C 30 152 60 140 100 140 C 140 140 170 152 174 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 70 142 L 106 198 M 126 142 L 96 186" stroke="${INK}" stroke-width="4.2"/>
        <path d="M 68 144 Q 100 162 132 144 L 124 166 Q 100 178 76 166 Z" fill="${c.tie}" stroke="${INK}" stroke-width="4.2"/>
        <!-- Tiny capybara ears -->
        <ellipse cx="52" cy="64" rx="13" ry="11" fill="${c.furShade}" stroke="${INK}" stroke-width="4.8"/>
        <ellipse cx="148" cy="64" rx="13" ry="11" fill="${c.furShade}" stroke="${INK}" stroke-width="4.8"/>
        <!-- Iconic blocky-cute capybara head -->
        <path d="M 44 100 C 42 54 66 42 100 42 C 134 42 158 54 156 100 C 154 134 134 148 100 148 C 66 148 46 134 44 100 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 134 52 C 152 66 152 126 124 142 C 138 124 140 78 128 56 Z" fill="${c.furShade}" opacity="0.65"/>
        <!-- White hachimaki headband + knotted tail -->
        <path d="M 48 68 Q 100 56 152 68 L 154 81 Q 100 70 46 81 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
        <circle cx="152" cy="74" r="9" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/>
        <path d="M 159 70 L 178 58 L 176 74 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="3.8"/>
        <!-- Golden yuzu perched on head! -->
        <circle cx="100" cy="34" r="15" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="4.2"/>
        <path d="M 100 20 Q 112 10 118 20 Q 108 26 100 22 Z" fill="${PALETTE.mint}" stroke="${INK}" stroke-width="3"/>
        <!-- Eyes + wide dark capybara snout -->
        ${buildEyes(expr, 72, 128, 94, { scale: 0.9, sleepy: expr === 'idle' })}
        <path d="M 74 106 C 74 96 126 96 126 106 C 128 126 116 134 100 134 C 84 134 72 126 74 106 Z" fill="#5D3A24" stroke="${INK}" stroke-width="4.2"/>
        <ellipse cx="90" cy="108" rx="4" ry="3" fill="${INK}"/>
        <ellipse cx="110" cy="108" rx="4" ry="3" fill="${INK}"/>
        ${buildMouth(expr, 100, 122, 0.8)}
      `;

    case 'shiba':
      return `
        <!-- Hot pink hoodie & drawstrings -->
        <path d="M 24 202 C 28 152 60 140 100 140 C 140 140 172 152 176 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 76 146 L 76 186 M 124 146 L 124 186" stroke="${PALETTE.yellow}" stroke-width="5" stroke-linecap="round"/>
        <!-- Pointed Shiba ears -->
        <path d="M 52 72 L 42 22 L 84 52 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.2" stroke-linejoin="round"/>
        <path d="M 54 64 L 50 36 L 74 54 Z" fill="#FFE6C9"/>
        <path d="M 148 72 L 158 22 L 116 52 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.2" stroke-linejoin="round"/>
        <path d="M 146 64 L 150 36 L 126 54 Z" fill="#FFE6C9"/>
        <!-- Backwards cyan skate cap -->
        <path d="M 58 58 C 66 26 134 26 142 58 Z" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="5"/>
        <path d="M 134 44 L 176 48 L 172 60 L 136 58 Z" fill="${PALETTE.cyanDark}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
        <!-- Fluffy cheeked Shiba head -->
        <path d="M 42 98 C 40 62 66 48 100 48 C 134 48 160 62 158 98 C 166 122 140 146 100 146 C 60 146 34 122 42 98 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <!-- Cream shiba cheek mask & eyebrow dots -->
        <path d="M 46 106 C 58 94 82 96 100 104 C 118 96 142 94 154 106 C 154 134 130 144 100 144 C 70 144 46 134 46 106 Z" fill="#FFF4E0"/>
        <ellipse cx="78" cy="70" rx="7" ry="4.5" fill="#FFF4E0"/>
        <ellipse cx="122" cy="70" rx="7" ry="4.5" fill="#FFF4E0"/>
        ${buildEyes(expr, 76, 124, 88, { scale: 0.96 })}
        <path d="M 92 103 L 108 103 L 100 113 Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        ${buildMouth(expr, 100, 118, 1)}
      `;

    case 'frog':
      return `
        <!-- Noir detective trench coat -->
        <path d="M 24 202 C 28 150 60 138 100 138 C 140 138 172 150 176 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 52 142 L 74 186 L 100 156 L 126 186 L 148 142" fill="#A67D4F" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M 94 156 L 106 156 L 108 198 L 92 198 Z" fill="${c.tie}" stroke="${INK}" stroke-width="3.6"/>
        <!-- Wide frog head + eye domes -->
        <circle cx="72" cy="68" r="24" fill="${c.fur}" stroke="${INK}" stroke-width="5.2"/>
        <circle cx="128" cy="68" r="24" fill="${c.fur}" stroke="${INK}" stroke-width="5.2"/>
        <path d="M 38 104 C 38 72 68 62 100 62 C 132 62 162 72 162 104 C 162 138 134 150 100 150 C 66 150 38 138 38 104 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <ellipse cx="100" cy="134" rx="42" ry="14" fill="#B5F09E"/>
        <!-- Detective Fedora -->
        <ellipse cx="100" cy="52" rx="68" ry="14" fill="#6E4E37" stroke="${INK}" stroke-width="4.8"/>
        <path d="M 56 50 L 68 20 Q 100 12 132 20 L 144 50 Z" fill="#8C6549" stroke="${INK}" stroke-width="4.8"/>
        <path d="M 60 40 L 140 40 L 142 49 L 58 49 Z" fill="${INK}"/>
        <!-- Frog eyes & deadpan mouth -->
        ${buildEyes(expr, 72, 128, 76, { scale: 1.02 })}
        <circle cx="52" cy="108" r="7" fill="${PALETTE.coral}" opacity="0.5"/>
        <circle cx="148" cy="108" r="7" fill="${PALETTE.coral}" opacity="0.5"/>
        ${buildMouth(expr, 100, 114, 1.25)}
      `;

    case 'cockatoo':
      return `
        <!-- Glam magenta boa & popstar jacket -->
        <path d="M 26 202 C 30 154 62 142 100 142 C 138 142 170 154 174 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 48 152 Q 66 134 84 150 Q 100 136 116 150 Q 134 134 152 152 Q 136 172 100 170 Q 64 172 48 152 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="4.5"/>
        <!-- Dramatic neon pink fanned crest! -->
        <path d="M 84 56 C 54 14 78 6 94 42 C 98 4 128 8 114 48 C 144 18 164 38 128 64 Z" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <!-- White feathered cockatoo head -->
        <path d="M 48 98 C 48 56 72 46 100 46 C 128 46 152 56 152 98 C 154 128 134 148 100 148 C 66 148 46 128 48 98 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="5.5"/>
        <ellipse cx="62" cy="106" rx="11" ry="8" fill="#FF75B5" opacity="0.7"/>
        <ellipse cx="138" cy="106" rx="11" ry="8" fill="#FF75B5" opacity="0.7"/>
        <!-- Star sunglasses (lifted slightly on shocked/panic) -->
        ${expr === 'shocked' || expr === 'panic'
          ? buildEyes(expr, 76, 124, 86, { scale: 1.05 })
          : `
            ${starPath(75, 86, 22, 11, PALETTE.yellow)}
            ${starPath(125, 86, 22, 11, PALETTE.yellow)}
            <line x1="92" y1="86" x2="108" y2="86" stroke="${INK}" stroke-width="5"/>
            <circle cx="75" cy="86" r="5" fill="${PALETTE.magenta}"/>
            <circle cx="125" cy="86" r="5" fill="${PALETTE.magenta}"/>
          `}
        <!-- Curved cockatoo beak -->
        <path d="M 88 104 Q 100 94 112 104 Q 114 124 100 132 Q 86 124 88 104 Z" fill="#FFB830" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
        ${expr === 'happy' || expr === 'hyped' || expr === 'shocked'
          ? `<path d="M 92 118 Q 100 134 108 118 Z" fill="#D92D4E" stroke="${INK}" stroke-width="3.5"/>`
          : `<path d="M 90 116 Q 100 121 110 116" fill="none" stroke="${INK}" stroke-width="3.5"/>`}
      `;

    case 'bear':
      return `
        <!-- Buff grandma teal knit sweater -->
        <path d="M 16 202 C 20 146 56 134 100 134 C 144 134 180 146 184 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 48 156 L 62 198 M 80 148 L 86 198 M 120 148 L 114 198 M 152 156 L 138 198" stroke="#137A7A" stroke-width="4" stroke-dasharray="6 6"/>
        <path d="M 74 138 Q 100 156 126 138" fill="none" stroke="#FFF6E5" stroke-width="8" stroke-linecap="round"/>
        <!-- Silver grandma bun on top + round bear ears -->
        <circle cx="100" cy="30" r="20" fill="#D9E2EC" stroke="${INK}" stroke-width="4.8"/>
        <path d="M 84 26 Q 100 18 116 26" fill="none" stroke="#9FB3C8" stroke-width="3.5"/>
        <circle cx="52" cy="60" r="18" fill="${c.fur}" stroke="${INK}" stroke-width="5"/>
        <circle cx="52" cy="60" r="9" fill="#C99672"/>
        <circle cx="148" cy="60" r="18" fill="${c.fur}" stroke="${INK}" stroke-width="5"/>
        <circle cx="148" cy="60" r="9" fill="#C99672"/>
        <!-- Broad friendly bear head -->
        <path d="M 42 96 C 42 54 68 44 100 44 C 132 44 158 54 158 96 C 158 134 136 148 100 148 C 64 148 42 134 42 96 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <ellipse cx="100" cy="116" rx="34" ry="24" fill="#E3BC9A" stroke="${INK}" stroke-width="4"/>
        ${buildEyes(expr, 74, 126, 86, { scale: 0.9 })}
        <!-- Round gold granny glasses -->
        <circle cx="74" cy="86" r="17" fill="rgba(255,255,255,0.22)" stroke="${PALETTE.yellow}" stroke-width="4"/>
        <circle cx="126" cy="86" r="17" fill="rgba(255,255,255,0.22)" stroke="${PALETTE.yellow}" stroke-width="4"/>
        <line x1="91" y1="86" x2="109" y2="86" stroke="${PALETTE.yellow}" stroke-width="4"/>
        <ellipse cx="100" cy="105" rx="11" ry="7.5" fill="${INK}"/>
        ${buildMouth(expr, 100, 120, 0.95)}
      `;

    case 'raccoon':
      return `
        <!-- Magician popped cape & bowtie -->
        <path d="M 22 202 L 42 132 L 74 148 L 126 148 L 158 132 L 178 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
        <polygon points="100,158 80,146 80,170" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="3.8"/>
        <polygon points="100,158 120,146 120,170" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="3.8"/>
        <circle cx="100" cy="158" r="6" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3"/>
        <!-- Pointed raccoon ears -->
        <path d="M 56 76 L 44 38 L 82 58 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5"/>
        <path d="M 144 76 L 156 38 L 118 58 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5"/>
        <!-- Cheek-tufted raccoon head -->
        <path d="M 46 96 L 34 110 L 48 118 C 56 140 78 148 100 148 C 122 148 144 140 152 118 L 166 110 L 154 96 C 154 64 132 52 100 52 C 68 52 46 64 46 96 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
        <!-- Classic dark raccoon bandit mask -->
        <path d="M 48 86 Q 74 70 96 90 Q 74 114 48 102 Z" fill="#2A2E3B" stroke="${INK}" stroke-width="3.2"/>
        <path d="M 152 86 Q 126 70 104 90 Q 126 114 152 102 Z" fill="#2A2E3B" stroke="${INK}" stroke-width="3.2"/>
        <ellipse cx="100" cy="118" rx="26" ry="20" fill="#F0F3F8"/>
        <!-- Tall magician top hat -->
        <ellipse cx="100" cy="56" rx="58" ry="11" fill="#1C1929" stroke="${INK}" stroke-width="4.8"/>
        <path d="M 66 54 L 72 10 L 128 10 L 134 54 Z" fill="#252038" stroke="${INK}" stroke-width="4.8"/>
        <rect x="69" y="42" width="62" height="10" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="3"/>
        ${buildEyes(expr, 74, 126, 92, { scale: 0.94, eyeColor: PALETTE.yellow })}
        <ellipse cx="100" cy="110" rx="8" ry="6" fill="${INK}"/>
        ${buildMouth(expr, 100, 122, 0.9)}
      `;

    case 'hamster':
      return `
        <!-- Cyan DJ track jacket -->
        <path d="M 28 202 C 32 154 62 142 100 142 C 138 142 168 154 172 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 100 144 L 100 200" stroke="${INK}" stroke-width="4.5"/>
        <!-- Chunky over-ear headphones -->
        <path d="M 40 94 C 38 24 162 24 160 94" fill="none" stroke="${PALETTE.violet}" stroke-width="14" stroke-linecap="round"/>
        <path d="M 40 94 C 38 24 162 24 160 94" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
        <!-- Round hamster ears -->
        <circle cx="58" cy="58" r="16" fill="${c.fur}" stroke="${INK}" stroke-width="5"/>
        <circle cx="58" cy="58" r="8" fill="#FF9EAB"/>
        <circle cx="142" cy="58" r="16" fill="${c.fur}" stroke="${INK}" stroke-width="5"/>
        <circle cx="142" cy="58" r="8" fill="#FF9EAB"/>
        <!-- Giant puffed chubby cheeks! -->
        <path d="M 46 88 C 46 52 72 44 100 44 C 128 44 154 52 154 88 C 172 102 168 142 132 146 C 118 148 82 148 68 146 C 32 142 28 102 46 88 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <ellipse cx="64" cy="122" rx="22" ry="16" fill="#FFF3D6"/>
        <ellipse cx="136" cy="122" rx="22" ry="16" fill="#FFF3D6"/>
        <ellipse cx="100" cy="122" rx="24" ry="18" fill="#FFF3D6"/>
        <!-- Headphone ear cups -->
        <rect x="26" y="74" width="22" height="44" rx="11" fill="${PALETTE.violet}" stroke="${INK}" stroke-width="4.5"/>
        <rect x="152" y="74" width="22" height="44" rx="11" fill="${PALETTE.violet}" stroke="${INK}" stroke-width="4.5"/>
        <!-- Glowing cyan DJ visor shades (or eyes on shocked) -->
        ${expr === 'shocked' || expr === 'panic'
          ? buildEyes(expr, 76, 124, 88, { scale: 0.98 })
          : `
            <path d="M 52 78 L 148 78 L 142 104 Q 100 94 58 104 Z" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="4.8" stroke-linejoin="round"/>
            <path d="M 64 84 L 84 84 L 74 96 L 62 96 Z" fill="#FFFFFF" opacity="0.65"/>
            <path d="M 110 84 L 122 84 L 114 96 L 104 96 Z" fill="#FFFFFF" opacity="0.65"/>
          `}
        <ellipse cx="100" cy="112" rx="6" ry="4.5" fill="#FF6B81" stroke="${INK}" stroke-width="2.5"/>
        ${buildMouth(expr, 100, 122, 0.85)}
      `;

    case 'octopus':
      return `
        <!-- Curling shoulder tentacles -->
        <path d="M 24 202 C 18 164 42 144 64 152 C 74 156 76 176 58 182" fill="${c.fur}" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M 176 202 C 182 164 158 144 136 152 C 126 156 124 176 142 182" fill="${c.fur}" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/>
        <circle cx="44" cy="172" r="5" fill="#FFD0D6" stroke="${INK}" stroke-width="2.2"/>
        <circle cx="156" cy="172" r="5" fill="#FFD0D6" stroke="${INK}" stroke-width="2.2"/>
        <!-- Chef apron -->
        <path d="M 50 202 L 58 144 L 142 144 L 150 202 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="5"/>
        <path d="M 76 146 L 100 166 L 124 146" fill="none" stroke="${PALETTE.cyan}" stroke-width="6" stroke-linecap="round"/>
        <!-- Bulbous glossy octopus head -->
        <path d="M 46 100 C 42 54 68 42 100 42 C 132 42 158 54 154 100 C 150 136 130 148 100 148 C 70 148 50 136 46 100 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <ellipse cx="70" cy="68" rx="14" ry="8" fill="#FF9AA2" opacity="0.65" transform="rotate(-20 70 68)"/>
        <!-- Tall pleated chef toque hat -->
        <path d="M 64 56 C 48 34 66 12 88 22 C 96 6 116 8 122 24 C 144 14 154 38 136 56 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <rect x="64" y="48" width="72" height="14" rx="4" fill="#FFFFFF" stroke="${INK}" stroke-width="4.5"/>
        ${buildEyes(expr, 75, 125, 92, { scale: 1.05 })}
        <!-- Iconic O-shaped octopus snout mouth -->
        <ellipse cx="100" cy="122" rx="15" ry="12" fill="${c.furShade}" stroke="${INK}" stroke-width="4.2"/>
        <ellipse cx="100" cy="122" rx="7" ry="6" fill="#701122"/>
      `;

    case 'pigeon':
      return `
        <!-- Courier uniform + yellow satchel strap -->
        <path d="M 28 202 C 32 152 62 140 100 140 C 138 140 168 152 172 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 52 148 L 146 202" stroke="${PALETTE.yellow}" stroke-width="14"/>
        <path d="M 52 148 L 146 202" stroke="${INK}" stroke-width="3.5" stroke-dasharray="10 0"/>
        <!-- Iridescent pigeon neck ruff -->
        <path d="M 56 134 Q 100 156 144 134 L 138 118 Q 100 132 62 118 Z" fill="#2EE89E" stroke="${INK}" stroke-width="4.2"/>
        <path d="M 62 124 Q 100 138 138 124" fill="none" stroke="#9B5DE5" stroke-width="7"/>
        <!-- Sleek pigeon head -->
        <path d="M 52 96 C 52 54 74 44 100 44 C 126 44 148 54 148 96 C 148 126 128 136 100 136 C 72 136 52 126 52 96 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <!-- Postal courier cap -->
        <path d="M 58 60 C 62 28 138 28 142 60 Z" fill="#2979FF" stroke="${INK}" stroke-width="4.8"/>
        <path d="M 52 60 L 154 60 L 146 70 L 58 70 Z" fill="#174EB5" stroke="${INK}" stroke-width="4.2"/>
        <circle cx="100" cy="46" r="8" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3"/>
        <!-- Wide caffeinated orange-ringed eyes -->
        ${buildEyes(expr, 74, 126, 86, { scale: 1.12, eyeColor: '#FF5A26' })}
        <!-- Pointed pigeon beak -->
        <path d="M 88 102 L 100 94 L 112 102 L 100 124 Z" fill="#FFAD33" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/>
        <ellipse cx="100" cy="99" rx="7" ry="4" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/>
      `;

    case 'chameleon':
      return `
        <!-- Dark spy turtleneck -->
        <path d="M 28 202 C 32 152 62 138 100 138 C 138 138 168 152 172 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <rect x="74" y="132" width="52" height="24" rx="8" fill="#1B162C" stroke="${INK}" stroke-width="4.5"/>
        <!-- Dramatic curved chameleon casque crest -->
        <path d="M 62 66 C 68 18 122 10 144 38 C 140 52 124 58 118 66 Z" fill="${c.furShade}" stroke="${INK}" stroke-width="5.2" stroke-linejoin="round"/>
        <!-- Angular chameleon head -->
        <path d="M 46 98 C 46 60 72 48 100 48 C 128 48 154 60 154 98 C 154 128 128 144 100 144 C 72 144 46 128 46 98 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <!-- Subtle camo stripes -->
        <path d="M 52 114 Q 100 104 148 114" fill="none" stroke="${PALETTE.yellow}" stroke-width="7" opacity="0.5"/>
        <!-- Iconic chameleon turret eyes -->
        <circle cx="66" cy="84" r="22" fill="#20B866" stroke="${INK}" stroke-width="4.8"/>
        <circle cx="134" cy="84" r="22" fill="#20B866" stroke="${INK}" stroke-width="4.8"/>
        ${buildEyes(expr, 66, 134, 84, { scale: 0.92, eyeColor: PALETTE.ink })}
        ${buildMouth(expr, 100, 120, 1.15)}
      `;

    case 'owl':
      return `
        <!-- Velvet tuxedo jacket & gold bow tie -->
        <path d="M 24 202 C 28 150 60 138 100 138 C 140 138 172 150 176 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 76 142 L 100 182 L 124 142 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="4"/>
        <polygon points="100,158 82,147 82,169" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3.6"/>
        <polygon points="100,158 118,147 118,169" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3.6"/>
        <circle cx="100" cy="158" r="5.5" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="3"/>
        <!-- Dramatic tufted owl ear-horns -->
        <path d="M 56 64 L 26 24 L 82 48 Z" fill="${c.furShade}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M 144 64 L 174 24 L 118 48 Z" fill="${c.furShade}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <!-- Plump feathered owl head -->
        <path d="M 44 96 C 44 50 70 40 100 40 C 130 40 156 50 156 96 C 156 134 134 148 100 148 C 66 148 44 134 44 96 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <!-- Cream facial heart-disc -->
        <path d="M 52 94 C 52 62 76 58 100 72 C 124 58 148 62 148 94 C 148 124 128 138 100 138 C 72 138 52 124 52 94 Z" fill="#F5E6D3" stroke="${INK}" stroke-width="3.6"/>
        <!-- Bushy grumpy theater eyebrows -->
        <path d="M 52 68 L 92 78 M 148 68 L 108 78" stroke="#E8E3DA" stroke-width="9" stroke-linecap="round"/>
        <path d="M 52 68 L 92 78 M 148 68 L 108 78" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
        ${buildEyes(expr, 75, 125, 92, { scale: 1.0, eyeColor: '#D97706' })}
        <!-- Gleaming gold critic monocle + dangling chain -->
        <circle cx="125" cy="92" r="20" fill="rgba(255,224,51,0.18)" stroke="${PALETTE.yellow}" stroke-width="4.5"/>
        <path d="M 145 96 Q 154 126 140 158" fill="none" stroke="${PALETTE.yellow}" stroke-width="3" stroke-dasharray="4 3"/>
        <!-- Hooked owl beak -->
        <path d="M 90 106 L 100 98 L 110 106 L 100 126 Z" fill="#F59E0B" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/>
      `;

    case 'goat':
      return `
        <!-- Red daredevil cape + blue star stunt suit -->
        <path d="M 16 202 L 36 134 L 164 134 L 184 202 Z" fill="${c.tie}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 38 202 C 42 152 68 140 100 140 C 132 140 158 152 162 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        ${starPath(100, 174, 18, 8, PALETTE.yellow)}
        <!-- Swept curved mountain-goat horns poking through helmet! -->
        <path d="M 62 44 C 34 14 20 34 36 58 C 46 50 56 48 66 52 Z" fill="#C4A47C" stroke="${INK}" stroke-width="4.8" stroke-linejoin="round"/>
        <path d="M 138 44 C 166 14 180 34 164 58 C 154 50 144 48 134 52 Z" fill="#C4A47C" stroke="${INK}" stroke-width="4.8" stroke-linejoin="round"/>
        <!-- Floppy goat ears -->
        <ellipse cx="42" cy="88" rx="16" ry="9" fill="${c.fur}" stroke="${INK}" stroke-width="4.5" transform="rotate(-24 42 88)"/>
        <ellipse cx="158" cy="88" rx="16" ry="9" fill="${c.fur}" stroke="${INK}" stroke-width="4.5" transform="rotate(24 158 88)"/>
        <!-- Angular stunt goat head -->
        <path d="M 52 94 C 50 56 72 44 100 44 C 128 44 150 56 148 94 C 146 130 124 146 100 146 C 76 146 54 130 52 94 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <!-- Chrome stunt cannonball helmet with lightning racing stripe! -->
        <path d="M 46 82 C 46 28 154 28 154 82 Q 100 66 46 82 Z" fill="#DCE6F2" stroke="${INK}" stroke-width="5.2"/>
        <path d="M 90 34 L 110 34 L 106 72 L 94 72 Z" fill="${PALETTE.magenta}" stroke="${INK}" stroke-width="3.2"/>
        <path d="M 54 78 L 62 128 M 146 78 L 138 128" stroke="${INK}" stroke-width="4.5"/>
        <!-- Scruffy daredevil goatee -->
        <path d="M 86 142 L 100 162 L 114 142 Z" fill="${c.furShade}" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/>
        ${buildEyes(expr, 76, 124, 92, { scale: 0.96, eyeColor: '#FF5A26' })}
        <path d="M 92 108 L 108 108 L 100 116 Z" fill="#E89A9A" stroke="${INK}" stroke-width="3"/>
        ${buildMouth(expr, 100, 122, 0.9)}
      `;

    case 'mouse':
      return `
        <!-- Singed white lab coat + neon green tie -->
        <path d="M 24 202 C 28 152 60 140 100 140 C 140 140 172 152 176 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 76 142 L 100 184 L 124 142" fill="#1E293B" stroke="${INK}" stroke-width="4"/>
        <path d="M 94 148 L 106 148 L 108 190 L 100 198 L 92 190 Z" fill="${c.tie}" stroke="${INK}" stroke-width="3.5"/>
        <!-- Giant round lab-mouse ears with crackling Tesla sparks! -->
        <circle cx="48" cy="54" r="30" fill="${c.fur}" stroke="${INK}" stroke-width="5.2"/>
        <circle cx="48" cy="54" r="18" fill="#FFB8C6"/>
        <circle cx="152" cy="54" r="30" fill="${c.fur}" stroke="${INK}" stroke-width="5.2"/>
        <circle cx="152" cy="54" r="18" fill="#FFB8C6"/>
        <path d="M 28 24 L 38 14 L 34 28 L 44 20 M 172 24 L 162 14 L 166 28 L 156 20" fill="none" stroke="${PALETTE.cyan}" stroke-width="4" stroke-linecap="round"/>
        <!-- Wild mad-scientist tuft + triangular mouse face -->
        <path d="M 80 46 L 88 20 L 100 40 L 114 18 L 120 46 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M 48 96 C 48 56 72 46 100 46 C 128 46 152 56 152 96 C 152 128 126 146 100 146 C 74 146 48 128 48 96 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <!-- Oversized glowing cyan lab goggles! -->
        <rect x="46" y="76" width="108" height="14" fill="${INK}"/>
        <circle cx="75" cy="86" r="22" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="4.8"/>
        <circle cx="125" cy="86" r="22" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="4.8"/>
        ${buildEyes(expr, 75, 125, 86, { scale: 0.92 })}
        <!-- Cute twitching pink nose & whiskers -->
        <path d="M 38 112 L 66 114 M 38 124 L 66 120 M 162 112 L 134 114 M 162 124 L 134 120" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
        <ellipse cx="100" cy="112" rx="9" ry="7" fill="#FF6B9D" stroke="${INK}" stroke-width="3.5"/>
        ${buildMouth(expr, 100, 124, 0.85)}
      `;

    case 'hippo':
      return `
        <!-- Velvet diva evening gown & pearl necklace -->
        <path d="M 18 202 C 22 150 56 138 100 138 C 144 138 178 150 182 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 56 152 Q 100 174 144 152" fill="none" stroke="#FFFDF8" stroke-width="9" stroke-dasharray="2 12" stroke-linecap="round"/>
        <!-- Towering diva bun updo + golden treble crown! -->
        <circle cx="100" cy="30" r="22" fill="#3B1D5E" stroke="${INK}" stroke-width="4.8"/>
        <path d="M 76 44 L 84 28 L 100 38 L 116 28 L 124 44 Z" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
        <!-- Cute tiny rounded hippo ears -->
        <circle cx="54" cy="56" r="14" fill="${c.fur}" stroke="${INK}" stroke-width="4.8"/>
        <circle cx="54" cy="56" r="7" fill="#FFB5D8"/>
        <circle cx="146" cy="56" r="14" fill="${c.fur}" stroke="${INK}" stroke-width="4.8"/>
        <circle cx="146" cy="56" r="7" fill="#FFB5D8"/>
        <!-- Expressive round hippo upper head + wide velvety snout -->
        <path d="M 42 94 C 42 52 68 42 100 42 C 132 42 158 52 158 94 C 166 124 144 150 100 150 C 56 150 34 124 42 94 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <ellipse cx="100" cy="118" rx="46" ry="26" fill="#B592E6" stroke="${INK}" stroke-width="4.5"/>
        <ellipse cx="82" cy="108" rx="6" ry="4" fill="${INK}"/>
        <ellipse cx="118" cy="108" rx="6" ry="4" fill="${INK}"/>
        <!-- Glowing conductor baton peeking at side -->
        <line x1="158" y1="168" x2="188" y2="112" stroke="${PALETTE.yellow}" stroke-width="6" stroke-linecap="round"/>
        <circle cx="188" cy="112" r="6" fill="${PALETTE.cyan}" stroke="${INK}" stroke-width="2.5"/>
        ${buildEyes(expr, 74, 126, 78, { scale: 0.94 })}
        ${buildMouth(expr, 100, 126, 1.0)}
      `;

    case 'calico':
    default:
      return `
        <!-- Director studio jacket & lanyard -->
        <path d="M 24 202 C 28 152 60 140 100 140 C 140 140 172 152 176 202 Z" fill="${c.outfit}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 80 144 L 100 184 L 120 144" fill="none" stroke="${PALETTE.tangerine}" stroke-width="7" stroke-linecap="round"/>
        <rect x="88" y="176" width="24" height="18" rx="4" fill="${PALETTE.yellow}" stroke="${INK}" stroke-width="3.5"/>
        <!-- Sharp calico cat ears -->
        <path d="M 54 76 L 44 26 L 86 52 Z" fill="#FF8C38" stroke="${INK}" stroke-width="5.2" stroke-linejoin="round"/>
        <path d="M 55 66 L 52 40 L 76 54 Z" fill="#FFB8B8"/>
        <path d="M 146 76 L 156 26 L 114 52 Z" fill="#2D273B" stroke="${INK}" stroke-width="5.2" stroke-linejoin="round"/>
        <path d="M 145 66 L 148 40 L 124 54 Z" fill="#FFB8B8"/>
        <!-- Cat head with asymmetric calico patches -->
        <path d="M 44 96 C 44 56 70 46 100 46 C 130 46 156 56 156 96 C 156 132 134 146 100 146 C 66 146 44 132 44 96 Z" fill="${c.fur}" stroke="${INK}" stroke-width="5.5"/>
        <path d="M 46 88 C 46 58 68 48 92 48 C 88 76 74 92 46 88 Z" fill="#FF8C38"/>
        <path d="M 154 92 C 154 60 134 48 112 48 C 118 76 132 94 154 92 Z" fill="#2D273B"/>
        <!-- Director headset + boom mic -->
        <path d="M 44 82 C 46 34 154 34 156 82" fill="none" stroke="${PALETTE.tangerine}" stroke-width="7"/>
        <rect x="146" y="76" width="16" height="28" rx="7" fill="${PALETTE.tangerine}" stroke="${INK}" stroke-width="4"/>
        <path d="M 152 98 Q 144 128 112 126" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="110" cy="126" r="5.5" fill="${INK}"/>
        <!-- Cat whiskers & eyes -->
        <path d="M 36 102 L 58 106 M 34 114 L 58 114 M 164 102 L 142 106 M 166 114 L 142 114" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
        ${buildEyes(expr, 76, 124, 90, { scale: 0.98, eyeColor: '#2EE89E' })}
        <polygon points="100,104 94,98 106,98" fill="#FF7597" stroke="${INK}" stroke-width="2.5"/>
        ${buildMouth(expr, 100, 114, 0.9)}
      `;
  }
}

/**
 * Offscreen cached Canvas bitmap loader for instant 60fps rendering of all 16 characters × 6 expressions.
 */
const bitmapCache = new Map();

export function getCastBitmap(id, expr = 'idle', transparent = true) {
  const key = `${id}:${expr}:${transparent ? 't' : 'b'}`;
  if (bitmapCache.has(key)) return bitmapCache.get(key);
  if (typeof Image === 'undefined') {
    const stub = { img: null, ready: false };
    bitmapCache.set(key, stub);
    return stub;
  }
  const svg = renderCastSVG(id, expr, { badge: !transparent, transparent, svgSize: 200 });
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const entry = { img, ready: false };
  img.onload = () => {
    entry.ready = true;
  };
  bitmapCache.set(key, entry);
  return entry;
}

export function prewarmCastBitmaps() {
  if (typeof Image === 'undefined') return;
  const exprs = ['idle', 'happy', 'hyped', 'shocked', 'smug', 'panic'];
  for (const c of CAST_ROSTER) {
    for (const e of exprs) {
      getCastBitmap(c.id, e, true);
      getCastBitmap(c.id, e, false);
    }
  }
}

/**
 * Draws an articulated animated character puppet right onto a Canvas 2D stage
 * with squash-and-stretch, waving arms, optional white comic sticker outline, and reaction speech bubble!
 */
export function drawCastPuppet(g, id, expr, x, y, size = 140, opts = {}) {
  const {
    rot = 0,
    sx = 1,
    sy = 1,
    bob = 0,
    flipX = false,
    sticker = false,
    armWave = 0,
    speech = '',
    speechSide = 'right',
    badge = false,
    label = '',
  } = opts;

  const entry = getCastBitmap(id, expr, !badge);
  const c = getCastMember(id);

  g.save();
  g.translate(x, y + bob);
  g.rotate(rot);
  g.scale(flipX ? -sx : sx, sy);

  // Animated cartoon arms peeking out from sides when waving!
  if (armWave !== 0 && !badge) {
    const waveA = Math.sin(armWave) * 0.55;
    g.save();
    g.strokeStyle = INK;
    g.lineWidth = Math.max(4, size * 0.045);
    g.lineCap = 'round';
    // Left arm
    g.save();
    g.translate(-size * 0.36, size * 0.22);
    g.rotate(-0.6 + waveA);
    g.fillStyle = c.fur;
    g.beginPath();
    g.roundRect(-size * 0.14, -size * 0.06, size * 0.24, size * 0.13, size * 0.06);
    g.fill();
    g.stroke();
    g.restore();
    // Right arm
    g.save();
    g.translate(size * 0.36, size * 0.22);
    g.rotate(0.6 - waveA);
    g.fillStyle = c.fur;
    g.beginPath();
    g.roundRect(-size * 0.1, -size * 0.06, size * 0.24, size * 0.13, size * 0.06);
    g.fill();
    g.stroke();
    g.restore();
    g.restore();
  }

  // White sticker aura behind character for pop!
  if (sticker && !badge) {
    g.save();
    g.fillStyle = PALETTE.cream;
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 4, size * 0.48, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
  }

  if (entry.ready) {
    g.drawImage(entry.img, -size / 2, -size / 2, size, size);
  }
  g.restore();

  // Optional crisp nameplate below puppet
  if (label) {
    g.save();
    g.font = `900 12px 'Bungee', 'Space Grotesk', system-ui, sans-serif`;
    const tw = Math.max(54, g.measureText(label).width + 18);
    g.fillStyle = c.accent;
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(x - tw / 2, y + size * 0.42, tw, 22, 8);
    g.fill();
    g.stroke();
    g.fillStyle = PALETTE.ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, x, y + size * 0.42 + 11.5);
    g.restore();
  }

  // Optional comic speech bubble
  if (speech) {
    drawComicSpeech(g, speech, x + (speechSide === 'left' ? -size * 0.56 : size * 0.56), y - size * 0.36, speechSide);
  }
}

export function drawComicSpeech(g, text, x, y, side = 'right') {
  g.save();
  g.font = `900 13.5px 'Space Grotesk', system-ui, sans-serif`;
  const padX = 11;
  const rawTw = g.measureText(text).width + padX * 2;
  const bh = 28;
  const tf = g.getTransform ? g.getTransform() : null;
  const scaleX = tf ? Math.max(0.5, Math.hypot(tf.a, tf.b)) : Math.min(2, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1);
  const canvasW = (g.canvas?.width || 800) / scaleX;
  const fit = Math.min(1, (canvasW - 20) / Math.max(1, rawTw));
  const tw = rawTw * fit;
  let bx = side === 'left' ? x - tw : side === 'center' ? x - tw / 2 : x;
  bx = Math.max(10, Math.min(canvasW - tw - 10, bx));
  const by = Math.max(48, y - bh / 2);

  // Hard comic drop shadow
  g.fillStyle = INK;
  g.beginPath();
  g.roundRect(bx + 3, by + 3, tw, bh, 11);
  g.fill();

  g.fillStyle = PALETTE.cream;
  g.strokeStyle = INK;
  g.lineWidth = 3.2;
  g.beginPath();
  g.roundRect(bx, by, tw, bh, 11);
  g.fill();
  g.stroke();

  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, bx + tw / 2, by + bh / 2 + 1, Math.max(40, tw - padX * 1.5));
  g.restore();
}
