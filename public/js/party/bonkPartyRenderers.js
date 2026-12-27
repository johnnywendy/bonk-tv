import { PALETTE } from '../art/palette.js';
import { SCENES } from '../art/sceneBackdrops.js';
import { drawCastPuppet } from '../art/castIllustrator.js';

const INK = PALETTE.ink;

/**
 * Aspect-ratio-safe centered square playfield used by BOTH PartyHost touch mapping
 * AND Canvas rendering so portrait phones & widescreen desktops share 1:1 hitboxes!
 */
export function getStageBox(w, h, cfg) {
  const topPad = 48;
  const botPad = cfg?.gridBtns ? 136 : cfg?.actionBtn || cfg?.powerBtns ? 72 : 44;
  const usableH = Math.max(180, h - topPad - botPad);
  const size = Math.min(w * 0.94, usableH * 0.96);
  const left = (w - size) * 0.5;
  const top = topPad + (usableH - size) * 0.5;
  return { left, top, size, cx: left + size * 0.5, cy: top + size * 0.5 };
}

/**
 * Maps all 10 curated pure-PvP SUPER BONK PARTY!! games to phone-native, zero-joystick touch controls!
 */
export function getBonkPartyControlConfig(gameId, snap, myPlayerId) {
  switch (gameId) {
    case 'slaparazzi-live':
      if (snap?.subPhase === 'freeze') return { statusNote: `📸 SNAPSHOT #${snap.shotNum || 1} — FREEZE FRAME!!` };
      if (snap?.subPhase === 'gallery') return { statusNote: '📰 BONK WEEKLY FRONT PAGE EDITION!!' };
      return {
        coordSpace: 'square',
        tapTarget: true,
        swipeShove: true,
        hintText: '👆 TAP TO ZIP • TAP OR SWIPE RIVALS TO SLAP!',
        actionBtn: { id: 'slap', label: '👋 SLAP!!', color: 'magenta' },
      };
    case 'bumper-studio':
      return {
        coordSpace: 'square',
        slingshot: true,
        slingshotTapHop: true,
        hintText: '🏹 PULL BACK ANYWHERE & RELEASE TO LAUNCH!',
      };
    case 'hex-drop-panic':
      return {
        coordSpace: 'square',
        tapTarget: true,
        swipeShove: true,
        waitSwipeBeforeTap: true,
        hintText: '👆 TAP ANY HEX TO LEAP • SWIPE TO SHOVE RIVALS!',
      };
    case 'shell-shocked-studio':
      return {
        coordSpace: 'square',
        slingshot: true,
        ricochetPreview: true,
        slingshotTapHop: true,
        hintText: '🎯 PULL TO AIM LASER & FIRE • TAP GRASS TO HOP!',
      };
    case 'snowball-ramen':
      return {
        coordSpace: 'square',
        slingshot: true,
        slingshotCharge: true,
        slingshotTapHop: true,
        hintText: '⛄ HOLD & PULL BACK TO GROW & BOWL • TAP TO HOP!',
      };
    case 'bomb-roulette': {
      const hasBomb = snap?.holderId === myPlayerId;
      return {
        coordSpace: 'square',
        tapTarget: true,
        swipeShove: true,
        hintText: hasBomb
          ? '💣 YOU HAVE THE BOMB!! TAP OR SWIPE A RIVAL TO PASS IT!!'
          : '🏃 TAP TO DODGE & STAY AWAY FROM THE HOT BOMB!!',
      };
    }
    case 'spotlight-tag-lava':
      return {
        coordSpace: 'square',
        slingshot: true,
        slingshotTapHop: true,
        hintText: '👑 PULL BACK TO SLINGSHOT-TACKLE & STEAL THE CROWN!',
      };
    case 'paths-of-peril-tv': {
      if (snap?.subPhase === 'reveal') {
        return { coordSpace: 'square', statusNote: '💥 CHEST REVEAL — SOLO WINS, TIES BONK FOR $0!!' };
      }
      const me = (snap?.players || []).find((p) => p.id === myPlayerId);
      return {
        coordSpace: 'square',
        tapTarget: true,
        hintText: me && me.pick >= 0
          ? '✅ SECRET PICK LOCKED! (TAP ANOTHER CHEST TO SWITCH!)'
          : '💰 TAP 1 CHEST SECRETLY — AVOID PICKING THE SAME ONE!',
      };
    }
    case 'look-away-camera':
      return {
        swipeDir: { up: 'up', down: 'down', left: 'left', right: 'right' },
        gridLayout: '2x2',
        gridBtns: [
          { id: 'up', label: '⬆️ UP', bg: '#1DE9E9' },
          { id: 'right', label: '➡️ RIGHT', bg: '#2EE89E' },
          { id: 'left', label: '⬅️ LEFT', bg: '#FFE033' },
          { id: 'down', label: '⬇️ DOWN', bg: '#FF2E88' },
        ],
      };
    case 'sneak-n-snore-olga': {
      const me = (snap?.players || []).find((p) => p.id === myPlayerId);
      return {
        holdAnywhere: true,
        tapRivalOnHold: true,
        hintText: '✋ HOLD TO SNEAK • LIFT TO HIDE • TAP RIVAL TO SQUEAK!',
        actionBtn: me?.chickenReady ? { id: 'chicken', label: '🐔 SQUEAK!', color: 'yellow' } : null,
      };
    }
    default:
      return { coordSpace: 'square', tapTarget: true };
  }
}

function drawDizzyStars(g, x, y, size, t) {
  g.save();
  for (let i = 0; i < 3; i++) {
    const a = t * 8 + (i * Math.PI * 2) / 3;
    const sx = x + Math.cos(a) * size * 0.42;
    const sy = y - size * 0.56 + Math.sin(a) * size * 0.14;
    g.fillStyle = i % 2 === 0 ? PALETTE.yellow : PALETTE.cyan;
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(sx, sy, 5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  g.restore();
}

function drawNamedPuppet(g, p, x, y, size, t, { expr = 'idle', bob = 0, ringColor = null, subLabel = '', rot = 0, dizzy = false, isMe = false } = {}) {
  const effectiveRing = ringColor || (isMe ? PALETTE.cyan : null);
  if (effectiveRing) {
    g.save();
    g.strokeStyle = INK;
    g.lineWidth = 7.5;
    g.beginPath();
    g.arc(x, y, size * 0.53, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = effectiveRing;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y, size * 0.53, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  drawCastPuppet(g, p.castId, expr, x, y, size, {
    sticker: true,
    bob,
    rot,
    label: (p.name || '').slice(0, 9),
  });
  if (dizzy) drawDizzyStars(g, x, y, size, t);
  if (subLabel) {
    SCENES.drawCelText(g, subLabel, x, y - size * 0.58, Math.max(11, Math.min(14, size * 0.24)), PALETTE.yellow);
  }
  if (isMe) {
    const tagY = y - size * (subLabel ? 0.86 : 0.66) + Math.sin(t * 9) * 2;
    SCENES.drawComicPill(g, '▼ YOU', x, tagY, '#06B6D4', '#FFFFFF', 9.5, 0);
  }
}

function drawHexPath(g, cx, cy, r) {
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
}

function drawSkyWithClouds(g, w, h, t, topCol = '#38BDF8', botCol = '#BAE6FD') {
  g.save();
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, topCol);
  sky.addColorStop(1, botCol);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.78)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 190 + t * (14 + (i % 3) * 6)) % (w + 160)) - 80;
    const cy = 44 + (i % 4) * (h * 0.22);
    g.beginPath();
    g.arc(cx, cy, 28, 0, Math.PI * 2);
    g.arc(cx + 24, cy - 8, 22, 0, Math.PI * 2);
    g.arc(cx - 22, cy - 4, 20, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/**
 * Renders ALL 10 curated pure-PvP SUPER BONK PARTY!! games with bright, sunlit Nintendo toy-world visuals!
 */
export function renderBonkPartyCanvas(g, w, h, t, snap, meta, myPlayerId, localState = {}) {
  if (!snap) return;

  const kind = snap.kind;
  const cfg = getBonkPartyControlConfig(kind, snap, myPlayerId);
  const box = getStageBox(w, h, cfg);
  const sx = (nx) => box.left + nx * box.size;
  const sy = (ny) => box.top + ny * box.size;
  const S = box.size;

  // ===========================================================================
  // 1. SLAPARAZZI LIVE!! (Warm Red-Carpet Daytime Premiere + Polaroids + Front Page!)
  // ===========================================================================
  if (kind === 'slaparazzi-live') {
    // Rich warm premiere red-carpet backdrop!
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#9E1B4F');
    bg.addColorStop(0.5, '#C8235D');
    bg.addColorStop(1, '#7A123B');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // Warm golden paparazzi flash bokeh lights!
    for (let i = 0; i < 12; i++) {
      const bx = ((i * 107) % w);
      const by = ((i * 79) % h);
      const pulse = 0.14 + 0.14 * Math.sin(t * 5 + i);
      g.fillStyle = `rgba(255,235,140,${pulse.toFixed(2)})`;
      g.beginPath();
      g.arc(bx, by, 18 + (i % 3) * 10, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    if (snap.subPhase === 'gallery') {
      SCENES.drawComicPill(g, '📰 BONK WEEKLY — FRONT PAGE EDITION!!', w * 0.5, 22, PALETTE.yellow, INK, 13);
      const album = snap.album || [];
      album.forEach((ph, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const pw = Math.min(w * 0.44, 240);
        const phH = Math.min(h * 0.38, 175);
        const px = w * (0.27 + col * 0.46) - pw * 0.5;
        const py = h * (0.31 + row * 0.41) - phH * 0.5;
        g.save();
        g.fillStyle = '#FFFDF6';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(px, py, pw, phH);
        g.strokeRect(px, py, pw, phH);
        g.fillStyle = '#FFE4A3';
        g.fillRect(px + 8, py + 8, pw - 16, phH - 34);
        for (const s of ph.subjects || []) {
          if (!s.visibleInPhoto) continue;
          const ux = px + pw * 0.5 + s.relX * (pw * 0.36);
          const uy = py + (phH - 26) * 0.5 + s.relY * ((phH - 36) * 0.36);
          drawCastPuppet(g, s.castId, s.stunned ? 'shocked' : 'hyped', ux, uy, Math.min(44, pw * 0.24), { sticker: true });
        }
        SCENES.drawCelText(g, `SHOT #${ph.shotNum}`, px + pw * 0.5, py + phH - 10, 11, INK);
        g.restore();
      });
      return;
    }

    if (snap.subPhase === 'freeze' && snap.frozenPhoto) {
      const ph = snap.frozenPhoto;
      const pw = Math.min(w * 0.86, 420);
      const phH = Math.min(h * 0.72, 340);
      const px = (w - pw) * 0.5;
      const py = (h - phH) * 0.5 - 6;
      g.save();
      g.fillStyle = '#FFFDF6';
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.beginPath();
      g.roundRect(px, py, pw, phH, 14);
      g.fill();
      g.stroke();
      const grad = g.createLinearGradient(0, py + 14, 0, py + phH - 50);
      grad.addColorStop(0, '#FFE4A3');
      grad.addColorStop(1, '#FF85A1');
      g.fillStyle = grad;
      g.fillRect(px + 14, py + 14, pw - 28, phH - 64);
      for (const s of ph.subjects || []) {
        if (!s.visibleInPhoto) continue;
        const ux = px + pw * 0.5 + s.relX * (pw * 0.36);
        const uy = py + (phH - 50) * 0.5 + s.relY * ((phH - 76) * 0.36);
        drawCastPuppet(g, s.castId, s.stunned ? 'shocked' : 'hyped', ux, uy, Math.min(72, pw * 0.22), {
          sticker: true,
          label: s.name.slice(0, 8),
        });
        const topBadge = s.badge || (s.pts > 0 ? `+${s.pts}` : 'OUT');
        SCENES.drawComicPill(g, topBadge, ux, uy - 38, s.pts >= 200 ? PALETTE.yellow : s.pts > 0 ? PALETTE.cyan : PALETTE.magenta, INK, 10);
        if (s.pose) {
          SCENES.drawComicPill(g, s.pose, ux, uy + 34, PALETTE.cream, INK, 9);
        }
      }
      SCENES.drawCelText(g, ph.headline || 'BONK WEEKLY!!', w * 0.5, py + phH - 24, 15, INK);
      g.restore();
      return;
    }

    // Plush Red Carpet Stage with Gold Velvet Borders!
    g.save();
    g.fillStyle = '#E63950';
    g.strokeStyle = PALETTE.yellow;
    g.lineWidth = 6;
    g.beginPath();
    g.roundRect(box.left, box.top, S, S, 18);
    g.fill();
    g.stroke();
    // Gold carpet trim
    g.strokeStyle = 'rgba(255,224,51,0.55)';
    g.lineWidth = 4;
    g.strokeRect(box.left + 12, box.top + 12, S - 24, S - 24);

    // Golden Camera Viewfinder Frame
    const fx = sx(snap.camX - snap.camW * 0.5);
    const fy = sy(snap.camY - snap.camH * 0.5);
    const fw = snap.camW * S;
    const fh = snap.camH * S;
    const cd = snap.countdown || 3;
    const urgent = cd <= 1.5;
    g.fillStyle = urgent ? 'rgba(255,244,180,0.46)' : 'rgba(255,244,180,0.34)';
    g.fillRect(fx, fy, fw, fh);
    g.strokeStyle = urgent ? PALETTE.yellow : '#FFFFFF';
    g.lineWidth = urgent ? 6 : 5;
    g.strokeRect(fx, fy, fw, fh);

    // Closing 3-2-1 Golden Camera Shutter Aperture Ring on final 1.5s!
    if (urgent) {
      const closeFrac = Math.max(0.18, cd / 1.5);
      const apR = Math.min(fw, fh) * 0.48 * closeFrac;
      g.strokeStyle = PALETTE.yellow;
      g.lineWidth = 4.5;
      g.setLineDash([12, 6]);
      g.beginPath();
      g.arc(fx + fw * 0.5, fy + fh * 0.5, apR, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      SCENES.drawCelText(g, `📸 ${Math.ceil(cd)}!`, fx + fw * 0.5, fy + fh * 0.5, Math.min(28, S * 0.08), PALETTE.yellow);
    }
    SCENES.drawCelText(g, '📸 PHOTO ZONE', fx + fw * 0.5, fy + 16, 12, PALETTE.yellow);
    g.restore();

    for (const p of snap.players || []) {
      const px = sx(p.x);
      const py = sy(p.y);
      // Comic slap-arc smack lines & radial burst on every slap!
      if (p.slapFlash) {
        g.save();
        g.translate(px, py);
        g.strokeStyle = PALETTE.yellow;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(0, 0, S * 0.11, -0.9 + Math.sin(t * 20) * 0.2, 0.9);
        g.stroke();
        g.strokeStyle = '#FFFFFF';
        g.lineWidth = 3;
        for (let k = 0; k < 5; k++) {
          const a = -0.8 + k * 0.4;
          g.beginPath();
          g.moveTo(Math.cos(a) * S * 0.08, Math.sin(a) * S * 0.08);
          g.lineTo(Math.cos(a) * S * 0.145, Math.sin(a) * S * 0.145);
          g.stroke();
        }
        g.restore();
      }
      drawNamedPuppet(g, p, px, py, Math.min(54, S * 0.135), t, {
        expr: p.stun ? 'shocked' : p.slapFlash ? 'angry' : 'happy',
        dizzy: p.stun,
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        isMe: p.id === myPlayerId,
        subLabel: p.slapFlash ? '👋 SLAP!' : `${p.score}`,
      });
    }
    SCENES.drawComicPill(g, `📸 SHOT ${snap.shotNum}/${snap.totalShots} • SNAP IN ${Math.ceil(snap.countdown || 1)}…`, w * 0.5, 22, PALETTE.yellow, INK, 13);
    return;
  }

  // ===========================================================================
  // 2. BUMPER ISLAND!! (Sunlit Sky-Island over Clouds & Sparkling Ocean!)
  // ===========================================================================
  if (kind === 'bumper-studio') {
    const cx = box.cx;
    const cy = box.cy;
    const r = (snap.radius || 0.4) * S;
    const rd = snap.roundNum || 1;

    drawSkyWithClouds(g, w, h, t, rd === 3 ? '#F97316' : rd === 2 ? '#38BDF8' : '#0EA5E9', rd === 3 ? '#FDE68A' : '#E0F2FE');

    // Falling players tumbling into the sunny clouds BEHIND the island!
    for (const p of snap.players || []) {
      if (p.alive || (p.fallT || 0) >= 1.15) continue;
      const ft = p.fallT || 0;
      const sc = Math.max(0.2, 1 - ft * 0.72);
      const px = sx(p.x);
      const py = sy(p.y) + ft * 64;
      g.save();
      g.globalAlpha = Math.max(0, 1 - ft * 0.85);
      g.translate(px, py);
      g.scale(sc, sc);
      g.rotate(p.fallSpin || 0);
      drawCastPuppet(g, p.castId, 'shocked', 0, 0, S * 0.13, { sticker: true });
      g.restore();
      if (ft < 0.65) SCENES.drawCelText(g, 'WAAAH!!', px, py - 20, 12, PALETTE.magenta);
    }

    // 3D Floating Sunny Island Platter thickness!
    g.save();
    g.fillStyle = rd === 2 ? '#0284C7' : rd === 3 ? '#991B1B' : '#B45309';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy + 14, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Spinning bright sunny island top with BESPOKE floor art per arena!
    g.translate(cx, cy);
    g.rotate(snap.spinAngle || 0);
    g.fillStyle = snap.bgTint || '#F4C983';
    g.strokeStyle = snap.rimColor || '#FF9F1C';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Clip to circular arena for bespoke floor art
    g.save();
    g.beginPath();
    g.arc(0, 0, Math.max(8, r - 4), 0, Math.PI * 2);
    g.clip();
    if (rd === 1) {
      // Round 1: Sunny Wooden Boardwalk planks & rivets!
      g.strokeStyle = 'rgba(146, 64, 14, 0.34)';
      g.lineWidth = 3;
      for (let py = -r; py <= r; py += 26) {
        g.beginPath(); g.moveTo(-r, py); g.lineTo(r, py); g.stroke();
        g.fillStyle = 'rgba(120, 53, 15, 0.45)';
        for (let px = -r + 22; px < r; px += 52) {
          g.beginPath(); g.arc(px, py + 13, 2.5, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (rd === 2) {
      // Round 2: Sparkling Glacier Ice sheen & frost crystals!
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.beginPath();
      g.moveTo(-r, -r * 0.4); g.lineTo(r * 0.4, -r); g.lineTo(r, -r * 0.4); g.lineTo(-r * 0.4, r);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(14, 165, 233, 0.35)';
      g.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke();
      }
    } else {
      // Round 3: Glowing Volcano Star Ring lava fissures!
      for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * Math.PI * 2;
        g.fillStyle = i % 2 === 0 ? 'rgba(239,68,68,0.22)' : 'rgba(255,224,51,0.22)';
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r - 4, a0, a0 + Math.PI / 6); g.closePath(); g.fill();
      }
      g.strokeStyle = `rgba(255, 46, 136, ${(0.55 + 0.3 * Math.sin(t * 10)).toFixed(2)})`;
      g.lineWidth = 4;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.beginPath();
        g.moveTo(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25);
        g.lineTo(Math.cos(a + 0.16) * r * 0.62, Math.sin(a + 0.16) * r * 0.62);
        g.lineTo(Math.cos(a - 0.08) * r * 0.94, Math.sin(a - 0.08) * r * 0.94);
        g.stroke();
      }
    }
    g.restore();

    g.strokeStyle = 'rgba(255,255,255,0.65)';
    g.lineWidth = 3.5;
    g.setLineDash([8, 8]);
    g.beginPath();
    g.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.restore();

    if (snap.centerBumper?.active) {
      const br = S * 0.068 + (snap.centerBumper.pulse || 0) * 10;
      g.save();
      g.fillStyle = snap.centerBumper.pulse > 0.2 ? '#FFFFFF' : PALETTE.yellow;
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(cx, cy, br, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      SCENES.drawCelText(g, '⭐', cx, cy + 2, 20, INK);
      g.restore();
    }

    for (const imp of snap.impacts || []) {
      const prog = Math.max(0, 1 - imp.t / 0.34);
      g.save();
      g.strokeStyle = imp.color || '#FFFFFF';
      g.lineWidth = 6 * (1 - prog);
      g.beginPath();
      g.arc(sx(imp.x), sy(imp.y), 12 + prog * 46, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    for (const p of snap.players || []) {
      if (!p.alive) continue;
      const px = sx(p.x);
      const py = sy(p.y);
      const ballR = Math.min(32, S * 0.072);
      const sq = p.squash || 0;

      // High-power launch comet trail!
      const spd = Math.hypot(p.vx || 0, p.vy || 0);
      if (p.dashFlash || spd > 0.45) {
        const nx = spd > 0.01 ? (p.vx || 0) / spd : 0;
        const ny = spd > 0.01 ? (p.vy || 0) / spd : 0;
        g.save();
        for (let k = 1; k <= 3; k++) {
          g.globalAlpha = 0.42 - k * 0.11;
          g.fillStyle = p.dashFlash ? PALETTE.yellow : (p.ballColor || PALETTE.cyan);
          g.beginPath();
          g.arc(px - nx * k * 14, py + 8 - ny * k * 14, ballR * (1 - k * 0.22), 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }

      // Subtle launch-ready cooldown ring around YOUR bumper ball!
      if (p.id === myPlayerId) {
        const cdFrac = p.launchCdFrac || 0;
        g.save();
        g.strokeStyle = cdFrac <= 0.02 ? PALETTE.mint : 'rgba(255,255,255,0.65)';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(px, py + 8, ballR + 8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * (1 - cdFrac));
        g.stroke();
        g.restore();
      }

      g.save();
      g.translate(px, py + 8);
      g.scale(1 + sq * 0.32, 1 - sq * 0.22);
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.beginPath();
      g.ellipse(0, ballR * 0.65, ballR * 0.95, ballR * 0.4, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = p.ballColor || PALETTE.tangerine;
      g.strokeStyle = p.id === myPlayerId ? PALETTE.yellow : INK;
      g.lineWidth = p.id === myPlayerId ? 5 : 4;
      g.beginPath();
      g.arc(0, 0, ballR, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.42)';
      g.beginPath();
      g.ellipse(0, 0, ballR * 0.44, ballR * 0.9, 0.35, 0, Math.PI * 2);
      g.fill();
      g.restore();

      const wob = p.edgeWarn ? Math.sin(t * 28) * 0.25 : p.stun ? Math.sin(t * 24) * 0.3 : 0;
      drawNamedPuppet(g, p, px, py - 10, Math.min(52, S * 0.125), t, {
        expr: p.stun ? 'shocked' : p.edgeWarn ? 'panic' : p.dashFlash ? 'hyped' : 'happy',
        rot: wob,
        dizzy: p.stun,
        ringColor: p.dashFlash ? PALETTE.cyan : p.id === myPlayerId ? PALETTE.yellow : null,
        isMe: p.id === myPlayerId,
        subLabel: p.edgeWarn ? '⚠️ EDGE!' : p.roundWins > 0 ? '👑'.repeat(p.roundWins) : '',
      });
    }

    SCENES.drawComicPill(g, `RD ${snap.roundNum || 1}/${snap.totalRounds || 3} • ${snap.themeName || 'ISLAND'}`, w * 0.5, 22, PALETTE.yellow, INK, 12.5);
    if (snap.subPhase === 'round_over') {
      g.save();
      g.fillStyle = 'rgba(255,255,255,0.88)';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.fillRect(0, h * 0.40, w, h * 0.18);
      g.strokeRect(-4, h * 0.40, w + 8, h * 0.18);
      SCENES.drawCelText(g, snap.roundWinnerName || 'ROUND CLEAR!!', w * 0.5, h * 0.49, Math.min(23, w * 0.055), PALETTE.tangerine);
      g.restore();
    }
    return;
  }

  // ===========================================================================
  // 3. HEX-STOMP ISLAND!! (Sparkling Turquoise Tropical Lagoon + Alfonso Raft + 7 Pillars!)
  // ===========================================================================
  if (kind === 'hex-drop-panic') {
    const safe = snap.hexes?.[snap.safeHex];
    const hexR = S * 0.132;
    const sinkP = snap.sinkProgress || 0;

    // Sparkling sunlit turquoise lagoon!
    g.save();
    const water = g.createLinearGradient(0, 0, 0, h);
    water.addColorStop(0, '#06B6D4');
    water.addColorStop(0.5, '#22D3EE');
    water.addColorStop(1, '#0284C7');
    g.fillStyle = water;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.34)';
    g.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const rx = ((i * 113 + t * 18) % (w + 60)) - 30;
      const ry = (i * 73) % h;
      g.beginPath();
      g.ellipse(rx, ry, 28 + (i % 3) * 10, 9, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();

    // Alfonso physically on a sunny wooden lagoon raft waving the colored flag (tucked clear of Hex #6!)
    if (safe) {
      const compact = w < 460;
      const raftX = compact ? 48 : Math.max(58, box.left - 8);
      const raftY = Math.max(52, box.top - (compact ? 6 : 12)) + Math.sin(t * 3.8) * 2.5;
      const sc = compact ? 0.78 : 0.9;
      g.save();
      g.translate(raftX, raftY);
      g.scale(sc, sc);
      // Wooden logs raft
      g.fillStyle = '#B45309';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath();
      g.roundRect(-34, 8, 68, 16, 8);
      g.fill();
      g.stroke();
      // Flagpole + waving colored pennant!
      const wave = Math.sin(t * (snap.isFakeout ? 22 : 9)) * 0.16;
      g.save();
      g.translate(16, 8);
      g.rotate(wave);
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -38); g.stroke();
      g.fillStyle = safe.color;
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(0, -40, 40, 24, 5);
      g.fill();
      g.stroke();
      SCENES.drawCelText(g, safe.emoji, 20, -27, 15, INK);
      g.restore();
      drawCastPuppet(g, 'alpaca', snap.isFakeout ? 'smug' : 'hyped', -6, -5, 42, {
        sticker: true,
        rot: snap.isFakeout ? Math.sin(t * 16) * 0.14 : 0,
      });
      g.restore();
      if (snap.isFakeout) {
        SCENES.drawComicPill(g, '😈 FAKE?!', raftX + 18, raftY - 34, PALETTE.magenta, PALETTE.cream, 9.5, -0.08);
      }
    }

    for (const hx of snap.hexes || []) {
      const isSafe = hx.id === snap.safeHex;
      const isShaking = snap.subPhase === 'shake' && !isSafe;
      const isDropping = (snap.subPhase === 'drop' || snap.subPhase === 'rise') && !isSafe;
      const dropY = isDropping ? sinkP * S * 0.24 : 0;
      const shakeX = isShaking ? Math.sin(t * 58 + hx.id) * 5 : 0;
      const px = sx(hx.x) + shakeX;
      const py = sy(hx.y) + dropY;
      const alpha = isDropping ? Math.max(0.18, 1 - sinkP * 0.8) : 1;

      // White foaming water splash ring when pillars plunge!
      if (isDropping && sinkP > 0.12 && sinkP < 0.92) {
        g.save();
        g.strokeStyle = `rgba(255,255,255,${(1 - sinkP * 0.7).toFixed(2)})`;
        g.lineWidth = 5;
        g.beginPath();
        g.ellipse(sx(hx.x), sy(hx.y) + 12, hexR * (0.9 + sinkP * 0.55), hexR * (0.55 + sinkP * 0.25), 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }

      g.save();
      g.globalAlpha = alpha;
      // 3D sunlit stone/pillar wall
      g.fillStyle = '#0F4C5C';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      drawHexPath(g, px, py + 15, hexR);
      g.fill();
      g.stroke();

      g.fillStyle = hx.color;
      g.strokeStyle = isSafe ? '#FFFFFF' : isShaking ? PALETTE.magenta : INK;
      g.lineWidth = isSafe ? 6 : 4;
      drawHexPath(g, px, py, hexR);
      g.fill();
      g.stroke();

      // Jagged warning crack lines on shaking doomed pillars!
      if (isShaking) {
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(px - hexR * 0.55, py - hexR * 0.2);
        g.lineTo(px - hexR * 0.12, py + hexR * 0.08);
        g.lineTo(px + hexR * 0.22, py - hexR * 0.22);
        g.lineTo(px + hexR * 0.52, py + hexR * 0.25);
        g.stroke();
      }

      SCENES.drawCelText(g, hx.emoji, px, py + 4, Math.min(26, S * 0.068), INK);
      g.restore();
    }

    for (const rp of snap.ripples || []) {
      const prog = 1 - rp.t / 0.34;
      g.save();
      g.strokeStyle = '#FFFFFF';
      g.lineWidth = 5 * (1 - prog);
      g.beginPath();
      g.arc(sx(rp.x), sy(rp.y), 14 + prog * 48, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    for (const p of snap.players || []) {
      const px = sx(p.x);
      const py = sy(p.y);
      const lift = (p.hopZ || 0) * S;
      if (!p.alive) {
        const ft = p.fallT || 0;
        if (ft < 1.15) {
          g.save();
          // White water splash ring on plunge!
          g.strokeStyle = `rgba(255,255,255,${Math.max(0, 1 - ft).toFixed(2)})`;
          g.lineWidth = 4.5;
          g.beginPath();
          g.ellipse(px, py + 12, 16 + ft * 44, 8 + ft * 18, 0, 0, Math.PI * 2);
          g.stroke();
          g.globalAlpha = Math.max(0, 1 - ft * 0.85);
          drawCastPuppet(g, p.castId, 'shocked', px, py + ft * 60, S * 0.11, { sticker: true, rot: ft * 6 });
          g.restore();
        }
        continue;
      }
      g.save();
      g.fillStyle = 'rgba(0,0,0,0.24)';
      g.beginPath();
      g.ellipse(px, py + 14, 18, 8, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
      drawNamedPuppet(g, p, px, py - lift, Math.min(52, S * 0.13), t, {
        expr: p.stun ? 'shocked' : p.hopZ > 0.04 ? 'hyped' : 'happy',
        dizzy: p.stun,
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        isMe: p.id === myPlayerId,
      });
    }

    if (safe) {
      SCENES.drawComicPill(
        g,
        snap.subPhase === 'shake'
          ? `⚠️ LOCKED: ${safe.emoji} ${safe.name}!!`
          : snap.subPhase === 'drop'
            ? `💦 ${safe.emoji} ${safe.name} STAYS DRY!!`
            : `🚩 STOMP ON: ${safe.emoji} ${safe.name}!!`,
        w * 0.5,
        22,
        safe.color,
        INK,
        13.5
      );
    }
    return;
  }

  // ===========================================================================
  // 4. BANK-SHOT TANKS!! (Sunlit Backyard Toybox Lawn + Destructible Crates + Mega Shell + Sudden Death!)
  // ===========================================================================
  if (kind === 'shell-shocked-studio') {
    const inset = (snap.wallInset || 0.05) * S;
    // Sunny spring-green backyard!
    g.save();
    g.fillStyle = '#4ADE80';
    g.fillRect(0, 0, w, h);
    // Checkered picnic lawn inside the square arena!
    const tiles = 8;
    const cell = S / tiles;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? '#86EFAC' : '#6EE7B7';
        g.fillRect(box.left + c * cell, box.top + r * cell, cell + 0.5, cell + 0.5);
      }
    }
    // Shrinking Sudden-Death crimson laser danger zone outside active inset!
    if (snap.suddenDeath) {
      g.fillStyle = 'rgba(239,68,68,0.28)';
      g.fillRect(box.left, box.top, S, inset);
      g.fillRect(box.left, box.top + S - inset, S, inset);
      g.fillRect(box.left, box.top + inset, inset, S - inset * 2);
      g.fillRect(box.left + S - inset, box.top + inset, inset, S - inset * 2);
      g.strokeStyle = '#EF4444';
      g.lineWidth = 6;
      g.strokeRect(box.left + inset, box.top + inset, S - inset * 2, S - inset * 2);
    } else {
      g.strokeStyle = '#B45309';
      g.lineWidth = 7;
      g.strokeRect(box.left, box.top, S, S);
    }
    g.restore();

    for (const cr of snap.crates || []) {
      const cx = sx(cr.x);
      const cy = sy(cr.y);
      const cw = cr.w * S;
      const ch = cr.h * S;
      const cracked = cr.hp === 1;
      g.save();
      g.fillStyle = cracked ? '#D97706' : '#F59E0B';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(cx, cy, cw, ch, 10);
      g.fill();
      g.stroke();
      g.fillStyle = cracked ? '#FCD34D' : '#FDE68A';
      g.fillRect(cx + 6, cy + 6, cw - 12, ch - 12);
      g.strokeStyle = '#B45309';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx + 8, cy + 8);
      g.lineTo(cx + cw - 8, cy + ch - 8);
      g.stroke();
      if (cracked) {
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(cx + cw * 0.2, cy + ch * 0.8);
        g.lineTo(cx + cw * 0.45, cy + ch * 0.48);
        g.lineTo(cx + cw * 0.62, cy + ch * 0.56);
        g.lineTo(cx + cw * 0.84, cy + ch * 0.18);
        g.stroke();
      }
      g.restore();
    }

    // Center MEGA SHELL glowing power-up pickup!
    if (snap.megaPickup) {
      const mx = sx(snap.megaPickup.x);
      const my = sy(snap.megaPickup.y);
      const pulse = 1 + Math.sin(t * 10) * 0.12;
      g.save();
      g.fillStyle = 'rgba(255,46,136,0.34)';
      g.beginPath();
      g.arc(mx, my, 24 * pulse, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = PALETTE.yellow;
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(mx, my, 15, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      SCENES.drawCelText(g, '💥', mx, my + 2, 16, INK);
      SCENES.drawComicPill(g, 'MEGA!', mx, my - 24, PALETTE.magenta, PALETTE.cream, 9.5);
      g.restore();
    }

    for (const s of snap.shells || []) {
      const r = s.mega ? 16 : s.bank ? 12.5 : 10;
      g.save();
      g.fillStyle = s.mega ? '#EF4444' : s.bank ? PALETTE.magenta : PALETTE.yellow;
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(sx(s.x), sy(s.y), r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      if (s.bank || s.mega) {
        g.strokeStyle = s.mega ? PALETTE.yellow : '#FFFFFF';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(sx(s.x), sy(s.y), r + 4, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }

    for (const p of snap.players || []) {
      const px = sx(p.x);
      const py = sy(p.y);
      if (!p.alive) {
        // Smoking cardboard tank wreck!
        g.save();
        g.globalAlpha = 0.72;
        g.fillStyle = '#475569';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(px - 18, py - 10, 36, 22, 6);
        g.fill();
        g.stroke();
        const puffY = ((t * 24) % 22);
        g.fillStyle = 'rgba(226,232,240,0.85)';
        g.beginPath();
        g.arc(px + Math.sin(t * 5) * 4, py - 14 - puffY, 7 + puffY * 0.2, 0, Math.PI * 2);
        g.fill();
        SCENES.drawCelText(g, '💨 KO', px, py + 4, 10, '#FFFFFF');
        g.restore();
        continue;
      }
      const lift = (p.hopZ || 0) * S;
      const cdFrac = p.fireCdFrac || 0;
      g.save();
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.beginPath();
      g.ellipse(px, py + 14, 24, 10, 0, 0, Math.PI * 2);
      g.fill();
      g.translate(px, py - lift + 6);
      g.rotate(p.ang || 0);
      g.fillStyle = '#334155';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(-22, -19, 42, 10, 4);
      g.roundRect(-22, 9, 42, 10, 4);
      g.fill();
      g.stroke();
      g.fillStyle = p.megaReady ? PALETTE.yellow : (p.color || PALETTE.cyan);
      g.beginPath();
      g.roundRect(-18, -13, 34, 26, 7);
      g.fill();
      g.stroke();
      g.fillStyle = p.megaReady ? PALETTE.magenta : (p.color || PALETTE.cyan);
      g.fillRect(6, -6.5, S * 0.075, 13);
      g.strokeRect(6, -6.5, S * 0.075, 13);
      if (cdFrac > 0.72) {
        const puff = (1 - cdFrac) / 0.28;
        g.globalAlpha = Math.max(0, 1 - puff);
        g.fillStyle = '#FFFFFF';
        g.beginPath();
        g.arc(10 + S * 0.075 + puff * 16, 0, 8 + puff * 10, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();

      drawNamedPuppet(g, p, px, py - lift - 6, Math.min(48, S * 0.12), t, {
        expr: p.hitFlash ? 'shocked' : p.hp === 1 ? 'panic' : p.megaReady ? 'hyped' : 'smug',
        ringColor: p.megaReady ? PALETTE.magenta : p.id === myPlayerId ? PALETTE.yellow : null,
        isMe: p.id === myPlayerId,
        subLabel: `${p.megaReady ? '💥 ' : ''}${'❤️'.repeat(Math.max(0, p.hp || 0))}`,
      });

      if (cdFrac > 0.04) {
        const bw = 38;
        g.save();
        g.fillStyle = 'rgba(18,16,26,0.8)';
        g.fillRect(px - bw / 2, py + 38, bw, 6);
        g.fillStyle = PALETTE.cyan;
        g.fillRect(px - bw / 2 + 1, py + 39, (bw - 2) * (1 - cdFrac), 4);
        g.restore();
      }
    }
    SCENES.drawComicPill(
      g,
      snap.suddenDeath ? '⚠️ SUDDEN DEATH — BANK-SHOT KO!' : '🎯 BANK-SHOT TANKS — PULL TO FIRE!',
      w * 0.5,
      22,
      snap.suddenDeath ? PALETTE.magenta : PALETTE.yellow,
      snap.suddenDeath ? PALETTE.cream : INK,
      12
    );
    return;
  }

  // ===========================================================================
  // 5. SNOWBALL BOWL!! (Bright Sunlit Alpine Peak + Yeti Pins + Avalanche Boulder + Cliff Fall!)
  // ===========================================================================
  if (kind === 'snowball-ramen') {
    const cx = box.cx;
    const cy = box.cy;
    const r = (snap.radius || 0.42) * S;

    drawSkyWithClouds(g, w, h, t, '#60A5FA', '#DBEAFE');

    // Tumbling cliff-fall stars plunging BEHIND the Alpine summit!
    for (const p of snap.players || []) {
      if (p.alive || (p.fallT || 0) >= 1.2) continue;
      const ft = p.fallT || 0;
      const sc = Math.max(0.2, 1 - ft * 0.72);
      const px = sx(p.x);
      const py = sy(p.y) + ft * 68;
      g.save();
      g.globalAlpha = Math.max(0, 1 - ft * 0.85);
      g.translate(px, py);
      g.scale(sc, sc);
      g.rotate(ft * 7.5);
      drawCastPuppet(g, p.castId, 'shocked', 0, 0, S * 0.13, { sticker: true });
      g.restore();
      if (ft < 0.7) SCENES.drawCelText(g, 'WHOAAA!! 🏔️', px, py - 20, 12, PALETTE.magenta);
    }

    // Decorative sunlit snowy alpine pines flanking the mountain peak!
    const pineSpots = [
      { x: box.left + 26, y: box.top + 38, s: 0.9 },
      { x: box.left + S - 26, y: box.top + 42, s: 0.95 },
      { x: box.left + 24, y: box.top + S - 28, s: 1.0 },
      { x: box.left + S - 24, y: box.top + S - 24, s: 0.92 },
    ];
    for (const pt of pineSpots) {
      g.save();
      g.translate(pt.x, pt.y);
      g.scale(pt.s, pt.s);
      g.fillStyle = '#059669';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, -24); g.lineTo(16, 4); g.lineTo(-16, 4); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(0, -10); g.lineTo(19, 18); g.lineTo(-19, 18); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.moveTo(0, -24); g.lineTo(7, -11); g.lineTo(-7, -11); g.closePath(); g.fill();
      g.restore();
    }

    // Floating sunlit snow-cap summit!
    g.save();
    g.fillStyle = '#93C5FD';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy + 14, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Crisp glacial-blue summit rink with concentric target ring & red-and-white cliff edge warning!
    g.fillStyle = '#BAE6FD';
    g.strokeStyle = '#0284C7';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Inner ice ring for instant center vs edge spatial read
    g.fillStyle = '#E0F2FE';
    g.strokeStyle = '#7DD3FC';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Red-and-white alpine cliff hazard ring near drop-off!
    g.strokeStyle = 'rgba(239, 68, 68, 0.72)';
    g.lineWidth = 5;
    g.setLineDash([12, 10]);
    g.beginPath();
    g.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.restore();

    // Yeti Bowling Pins (+90 YETI STRIKE!!)
    for (const pin of snap.pins || []) {
      const px = sx(pin.x);
      const py = sy(pin.y);
      const wob = Math.sin(t * 5 + px) * 0.08;
      g.save();
      g.translate(px, py);
      g.fillStyle = 'rgba(15,23,42,0.22)';
      g.beginPath();
      g.ellipse(0, 17, 13, 5, 0, 0, Math.PI * 2);
      g.fill();
      g.rotate(wob);
      g.fillStyle = '#FFFFFF';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath();
      g.ellipse(0, 6, 11, 14, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#EF4444';
      g.fillRect(-7, -6, 14, 4);
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.arc(0, -11, 8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      SCENES.drawCelText(g, '+90', 0, -25, 11.5, PALETTE.yellow);
      g.restore();
    }

    // Rolling Giant Avalanche Boulder (high-contrast slate rock + snow cap + fiery crimson danger outline!)
    if (snap.boulder) {
      const bx = sx(snap.boulder.x);
      const by = sy(snap.boulder.y);
      const br = snap.boulder.r * S;
      g.save();
      g.fillStyle = 'rgba(15,23,42,0.32)';
      g.beginPath();
      g.ellipse(bx, by + br * 0.72, br * 0.95, br * 0.34, 0, 0, Math.PI * 2);
      g.fill();
      g.translate(bx, by);
      g.rotate(t * 7);
      g.fillStyle = '#475569';
      g.strokeStyle = '#EF4444';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(0, 0, br, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, br - 3, 0, Math.PI * 2);
      g.stroke();
      // Jagged snow-cap wedges so spin is unmistakable
      g.fillStyle = '#E2E8F0';
      g.beginPath();
      g.arc(-br * 0.2, -br * 0.22, br * 0.44, 0, Math.PI * 1.35);
      g.fill();
      g.fillStyle = '#334155';
      g.beginPath();
      g.arc(br * 0.25, br * 0.22, br * 0.24, 0, Math.PI * 2);
      g.fill();
      g.restore();
      SCENES.drawComicPill(g, '🏔️ AVALANCHE!!', bx, by - br - 14, PALETTE.magenta, PALETTE.cream, 11);
    }

    for (const b of snap.balls || []) {
      const bx = sx(b.x);
      const by = sy(b.y);
      const br = Math.max(12, b.r * S);
      g.save();
      g.fillStyle = 'rgba(15,23,42,0.24)';
      g.beginPath();
      g.ellipse(bx, by + br * 0.75, br * 0.85, br * 0.3, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#FFFFFF';
      g.strokeStyle = INK;
      g.lineWidth = 7;
      g.beginPath();
      g.arc(bx, by, br, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = b.color || '#0284C7';
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(bx, by, br - 1, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#BAE6FD';
      g.beginPath();
      g.arc(bx - br * 0.28, by - br * 0.25, br * 0.24, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    for (const p of snap.players || []) {
      if (!p.alive) continue;
      const px = sx(p.x);
      const py = sy(p.y);
      const lift = (p.hopZ || 0) * S;
      const isMe = p.id === myPlayerId;
      const ch = isMe ? Math.max(p.charge || 0, localState.slingshotPower || (localState.slingshotDown ? 0.16 : 0)) : (p.charge || 0);

      if (p.stun) {
        g.save();
        g.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(px, py + 12, 24 + Math.sin(t * 20) * 4, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }

      if (ch > 0.06) {
        g.save();
        g.strokeStyle = ch > 0.72 ? PALETTE.magenta : '#0284C7';
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(px, py, 24 + ch * 22, 0, Math.PI * 2);
        g.stroke();
        for (let s = 0; s < 4; s++) {
          const sa = t * 8 + s * (Math.PI / 2);
          g.fillStyle = '#FFFFFF';
          g.strokeStyle = INK;
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(px + Math.cos(sa) * (24 + ch * 16), py + Math.sin(sa) * (24 + ch * 16), 4 + ch * 3, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        const mr = (0.026 + ch * 0.048) * S;
        const mx = px + Math.cos(p.ang || 0) * (24 + mr);
        const my = py + Math.sin(p.ang || 0) * (24 + mr);
        g.fillStyle = '#FFFFFF';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(mx, my, mr, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = '#0284C7';
        g.lineWidth = 2.5;
        g.stroke();
        g.restore();
      }
      drawNamedPuppet(g, p, px, py - lift, Math.min(52, S * 0.13), t, {
        expr: p.stun ? 'shocked' : ch > 0.5 ? 'hyped' : 'happy',
        dizzy: p.stun,
        ringColor: isMe ? PALETTE.yellow : null,
        isMe,
      });
    }
    SCENES.drawComicPill(
      g,
      snap.avalancheWarn ? '⚠️ AVALANCHE! HOP TO DODGE!' : '⛄ SNOWBALL BOWL — +90 YETI PINS!',
      w * 0.5,
      22,
      snap.avalancheWarn ? PALETTE.magenta : PALETTE.yellow,
      snap.avalancheWarn ? PALETTE.cream : INK,
      12
    );
    return;
  }

  // ===========================================================================
  // 6. PASS THE HOT BOMB!! (Sunny Carnival Plaza + Bunting + Illustrated Sizzling Bomb!)
  // ===========================================================================
  if (kind === 'bomb-roulette') {
    // Warm sunny Carnival Plaza!
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#FDE68A');
    bg.addColorStop(1, '#FCA5A5');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Warm cream & peach tiled square courtyard!
    const tiles = 6;
    const cell = S / tiles;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? '#FFF7ED' : '#FFEDD5';
        g.fillRect(box.left + c * cell, box.top + r * cell, cell + 0.5, cell + 0.5);
      }
    }
    g.strokeStyle = '#EA580C';
    g.lineWidth = 7;
    g.strokeRect(box.left, box.top, S, S);

    // Colorful triangular carnival bunting strung across top of courtyard!
    const bCols = [PALETTE.magenta, PALETTE.cyan, PALETTE.yellow, PALETTE.mint, '#F97316'];
    const segs = 10;
    const segW = S / segs;
    for (let i = 0; i < segs; i++) {
      const bx0 = box.left + i * segW;
      const sway = Math.sin(t * 5 + i * 0.7) * 3;
      g.fillStyle = bCols[i % bCols.length];
      g.strokeStyle = INK;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(bx0, box.top);
      g.lineTo(bx0 + segW, box.top);
      g.lineTo(bx0 + segW * 0.5, box.top + 18 + sway);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.restore();

    // 4 Red-and-White Bouncy Carnival Bumpers!
    for (const b of snap.bumpers || []) {
      const bx = sx(b.x);
      const by = sy(b.y);
      const br = b.r * S;
      g.save();
      g.fillStyle = '#EF4444';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(bx, by, br, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.arc(bx, by, br * 0.52, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    const fuseFrac = Math.max(0, (snap.fuse || 0) / Math.max(1, snap.maxFuse || 7));
    const meHolder = (snap.players || []).find((p) => p.id === myPlayerId && p.hasBomb && p.alive);
    const noBackActive = (snap.noReturnT || 0) > 0 && !!snap.lastPasserId;
    // Bold "PASS IT! 👉" directional arrow toward nearest VALID rival when YOU hold the bomb!
    if (meHolder && snap.subPhase === 'tag') {
      const allFoes = (snap.players || []).filter((o) => o.alive && o.id !== meHolder.id);
      const validFoes = noBackActive ? allFoes.filter((o) => o.id !== snap.lastPasserId) : allFoes;
      const foes = validFoes.length ? validFoes : allFoes;
      if (foes.length) {
        const near = foes.sort((a, b) => Math.hypot(a.x - meHolder.x, a.y - meHolder.y) - Math.hypot(b.x - meHolder.x, b.y - meHolder.y))[0];
        const mx = sx(meHolder.x);
        const my = sy(meHolder.y);
        const ang = Math.atan2(sy(near.y) - my, sx(near.x) - mx);
        const ax = mx + Math.cos(ang) * (S * 0.13);
        const ay = my + Math.sin(ang) * (S * 0.13);
        g.save();
        g.translate(ax, ay);
        g.rotate(ang);
        g.fillStyle = PALETTE.magenta;
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(14, 0);
        g.lineTo(-8, -10);
        g.lineTo(-4, 0);
        g.lineTo(-8, 10);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();
        SCENES.drawComicPill(g, 'PASS IT! 👉', sx(near.x), sy(near.y) - 52, PALETTE.magenta, PALETTE.cream, 10.5, 0);
      }
    }

    for (const p of snap.players || []) {
      if (!p.alive && !p.blownUp) continue;
      const px = sx(p.x);
      const py = sy(p.y);
      const isShielded = snap.subPhase === 'tag' && noBackActive && p.id === snap.lastPasserId && !p.hasBomb;
      if (p.hasBomb && snap.subPhase === 'tag') {
        const pulse = 1 + Math.sin(t * (10 + (1 - fuseFrac) * 26)) * 0.14;
        g.save();
        g.strokeStyle = fuseFrac < 0.35 ? '#EF4444' : '#F97316';
        g.lineWidth = 6;
        g.beginPath();
        g.arc(px, py, S * 0.11 * pulse, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      } else if (isShielded) {
        g.save();
        g.fillStyle = 'rgba(56, 189, 248, 0.22)';
        g.strokeStyle = '#0284C7';
        g.lineWidth = 4;
        g.setLineDash([7, 5]);
        g.beginPath();
        g.arc(px, py, S * 0.105, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.setLineDash([]);
        g.restore();
      }
      drawNamedPuppet(g, p, px, py, Math.min(54, S * 0.135), t, {
        expr: p.blownUp ? 'shocked' : p.hasBomb ? 'panic' : p.stun ? 'shocked' : 'happy',
        dizzy: p.stun || p.blownUp,
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        isMe: p.id === myPlayerId,
        subLabel: p.blownUp ? '💥 BOOM!!' : p.hasBomb ? '' : `${p.score}`,
      });
      if (isShielded) {
        SCENES.drawComicPill(g, '🛡️ NO-BACKS!', px, py - 48, '#0284C7', '#FFFFFF', 9.5, 0);
      }

      // Illustrated cel-shaded cartoon Pepper-Bomb with sizzling sparkling wick fuse overhead!
      if (p.hasBomb && snap.subPhase === 'tag') {
        const bx = px + Math.sin(t * 18) * 3;
        const by = py - Math.min(42, S * 0.105) + Math.cos(t * 14) * 2;
        const br = 15 + (fuseFrac < 0.35 ? Math.sin(t * 32) * 2.5 : 0);
        g.save();
        g.fillStyle = fuseFrac < 0.35 && Math.sin(t * 28) > 0 ? '#EF4444' : '#1E1B2E';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(bx, by, br, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Glossy bomb highlight
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.beginPath();
        g.arc(bx - br * 0.32, by - br * 0.3, br * 0.28, 0, Math.PI * 2);
        g.fill();
        // Fuse cap & burning spark wick!
        g.fillStyle = '#94A3B8';
        g.fillRect(bx - 5, by - br - 4, 10, 6);
        g.strokeRect(bx - 5, by - br - 4, 10, 6);
        const wickLen = 6 + fuseFrac * 14;
        g.strokeStyle = '#F59E0B';
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(bx, by - br - 4);
        g.quadraticCurveTo(bx + 8, by - br - 4 - wickLen * 0.5, bx + 12, by - br - 4 - wickLen);
        g.stroke();
        // Sizzling spark star!
        const spx = bx + 12;
        const spy = by - br - 4 - wickLen;
        g.fillStyle = Math.sin(t * 42) > 0 ? PALETTE.yellow : '#FFFFFF';
        g.beginPath();
        g.arc(spx, spy, 5 + Math.sin(t * 36) * 2, 0, Math.PI * 2);
        g.fill();
        SCENES.drawCelText(g, `${(snap.fuse || 0).toFixed(1)}s`, bx, by + 1, 10.5, PALETTE.yellow);
        g.restore();
      }
    }

    const holder = (snap.players || []).find((p) => p.id === snap.holderId);
    SCENES.drawComicPill(
      g,
      snap.subPhase === 'boom'
        ? '💥 ACHOO-BOOM!!'
        : `💣 HOT BOMB: ${holder ? holder.name.slice(0, 8) : ''} (${(snap.fuse || 0).toFixed(1)}s)`,
      w * 0.5,
      22,
      fuseFrac < 0.35 ? PALETTE.magenta : PALETTE.yellow,
      fuseFrac < 0.35 ? PALETTE.cream : INK,
      13
    );
    return;
  }

  // ===========================================================================
  // 7. CROWN THIEF!! (Sunlit Royal Courtyard + Jeweled Crown + Coin Sparkles!)
  // ===========================================================================
  if (kind === 'spotlight-tag-lava') {
    const drawRoyalCrown = (cx, cy, sc = 1) => {
      g.save();
      g.translate(cx, cy);
      g.scale(sc, sc);
      g.fillStyle = '#FFE033';
      g.strokeStyle = INK;
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(-16, 8);
      g.lineTo(-19, -8);
      g.lineTo(-7, 0);
      g.lineTo(0, -14);
      g.lineTo(7, 0);
      g.lineTo(19, -8);
      g.lineTo(16, 8);
      g.closePath();
      g.fill();
      g.stroke();
      // Royal ruby & sapphire gems!
      g.fillStyle = '#FF2E88';
      g.beginPath(); g.arc(0, 1, 3.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1DE9E9';
      g.beginPath(); g.arc(-10, 2, 2.8, 0, Math.PI * 2); g.arc(10, 2, 2.8, 0, Math.PI * 2); g.fill();
      g.restore();
    };

    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#38BDF8');
    bg.addColorStop(1, '#A7F3D0');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Bright buttercream royal courtyard floor!
    const tiles = 6;
    const cell = S / tiles;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? '#FEF3C7' : '#FDE68A';
        g.fillRect(box.left + c * cell, box.top + r * cell, cell + 0.5, cell + 0.5);
      }
    }
    g.strokeStyle = snap.fever ? PALETTE.magenta : '#D97706';
    g.lineWidth = 7;
    g.strokeRect(box.left, box.top, S, S);
    g.restore();

    // 4 Mario-style Polka-Dot Mushroom Bumpers!
    for (const m of snap.mushrooms || []) {
      const mx = sx(m.x);
      const my = sy(m.y);
      const mr = m.r * S * (1 + (m.pulse || 0) * 0.25);
      g.save();
      g.fillStyle = '#FF2E88';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(mx, my, mr, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.arc(mx - mr * 0.35, my - mr * 0.2, mr * 0.22, 0, Math.PI * 2);
      g.arc(mx + mr * 0.35, my + mr * 0.2, mr * 0.22, 0, Math.PI * 2);
      g.arc(mx + mr * 0.2, my - mr * 0.35, mr * 0.16, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Loose bouncing Golden Jeweled Crown with ground shadow!
    if (snap.crown && !snap.crown.holderId) {
      const cx = sx(snap.crown.x);
      const groundY = sy(snap.crown.y);
      const liftY = (snap.crown.z || 0) * S * 0.7 + Math.abs(Math.sin(t * 7)) * 6;
      g.save();
      g.fillStyle = 'rgba(0,0,0,0.24)';
      g.beginPath();
      g.ellipse(cx, groundY + 12, Math.max(10, 20 - liftY * 0.15), 7, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,224,51,0.45)';
      g.beginPath();
      g.arc(cx, groundY - liftY, 26, 0, Math.PI * 2);
      g.fill();
      g.restore();
      drawRoyalCrown(cx, groundY - liftY, 1.2);
    }

    for (const p of snap.players || []) {
      const px = sx(p.x);
      const py = sy(p.y);
      if (p.hasCrown) {
        g.save();
        g.strokeStyle = PALETTE.yellow;
        g.lineWidth = 6;
        g.beginPath();
        g.arc(px, py, S * 0.095 + Math.sin(t * 10) * 3, 0, Math.PI * 2);
        g.stroke();
        // Spilling golden coin sparkles orbiting the crown wearer!
        for (let k = 0; k < 4; k++) {
          const ca = t * 5.2 + (k * Math.PI) / 2;
          const cr = S * 0.09 + Math.sin(t * 9 + k) * 6;
          g.fillStyle = PALETTE.yellow;
          g.strokeStyle = INK;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(px + Math.cos(ca) * cr, py + Math.sin(ca) * cr, 5.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();
      }
      if (p.dashFlash) {
        g.save();
        g.strokeStyle = PALETTE.cyan;
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(px, py, S * 0.11, 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }
      drawNamedPuppet(g, p, px, py, Math.min(54, S * 0.135), t, {
        expr: p.stun ? 'shocked' : p.hasCrown ? 'hyped' : 'happy',
        dizzy: p.stun,
        ringColor: p.hasCrown ? PALETTE.yellow : p.id === myPlayerId ? PALETTE.cyan : null,
        isMe: p.id === myPlayerId,
        subLabel: p.hasCrown ? '' : `${p.score}`,
      });
      if (p.hasCrown) {
        drawRoyalCrown(px, py - Math.min(32, S * 0.084) + Math.sin(t * 10) * 2, 0.92);
      }
    }

    const crownHolder = (snap.players || []).find((p) => p.hasCrown);
    const crownBanner = snap.fever
      ? `🔥 2× FEVER! ${crownHolder ? `👑 ${crownHolder.name.slice(0, 7)} (${crownHolder.score})` : 'GRAB CROWN!'}`
      : crownHolder
        ? `👑 ${crownHolder.name.slice(0, 8)} HOLDS CROWN (${crownHolder.score})`
        : '👑 GRAB THE GOLDEN CROWN!';
    SCENES.drawComicPill(g, crownBanner, w * 0.5, 22, snap.fever ? PALETTE.magenta : PALETTE.yellow, snap.fever ? PALETTE.cream : INK, 11.5);
    const rankedCrown = [...(snap.players || [])].sort((a, b) => (b.score || 0) - (a.score || 0));
    rankedCrown.forEach((p, idx) => {
      const sxChip = w * ((idx + 0.5) / Math.max(1, rankedCrown.length));
      SCENES.drawComicPill(
        g,
        `${p.hasCrown ? '👑' : idx === 0 ? '★' : ''}${p.name.slice(0, 5)}:${p.score}`,
        sxChip,
        46,
        p.id === myPlayerId ? '#BAE6FD' : '#FFF7ED',
        INK,
        9.5,
        0
      );
    });
    return;
  }

  // ===========================================================================
  // 8. TREASURE BLUFF!! (Sunlit Tropical Island + Hinged Pirate Chests + Lock-In Tokens!)
  // ===========================================================================
  if (kind === 'paths-of-peril-tv') {
    // Sparkling ocean + sunny golden beach island!
    g.save();
    const sea = g.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, '#0EA5E9');
    sea.addColorStop(1, '#22D3EE');
    g.fillStyle = sea;
    g.fillRect(0, 0, w, h);

    // Golden sandy island inside square stage!
    g.fillStyle = '#FDE68A';
    g.strokeStyle = '#F59E0B';
    g.lineWidth = 7;
    g.beginPath();
    g.roundRect(box.left, box.top, S, S, 36);
    g.fill();
    g.stroke();
    g.restore();

    const me = (snap.players || []).find((p) => p.id === myPlayerId);
    const isReveal = snap.subPhase === 'reveal';
    const isFinalRound = (snap.roundNum || 1) >= (snap.totalRounds || 5);
    for (const c of snap.chests || []) {
      const cx = sx(c.x);
      const cy = sy(c.y);
      const cw = S * 0.40;
      const ch = S * 0.28;
      const isMyPick = me && me.pick === c.id;
      const opened = isReveal && (c.claimants || []).length > 0;

      g.save();
      // Hinged pirate chest arched lid (flips open upward on reveal!)
      const lidH = ch * 0.34;
      const lidY = opened ? cy - ch * 0.5 - lidH * 0.85 : cy - ch * 0.5;
      g.fillStyle = c.bonked ? '#EF4444' : c.steal ? '#A21CAF' : c.mystery ? '#6D28D9' : '#92400E';
      g.strokeStyle = isMyPick ? '#FFFFFF' : INK;
      g.lineWidth = isMyPick ? 5.5 : 4;
      g.beginPath();
      g.roundRect(cx - cw * 0.48, lidY, cw * 0.96, lidH, [16, 16, 4, 4]);
      g.fill();
      g.stroke();

      // Main chest wooden body with bright accent band!
      g.fillStyle = c.bonked ? '#FCA5A5' : c.color;
      g.strokeStyle = isMyPick ? '#FFFFFF' : INK;
      g.lineWidth = isMyPick ? 6.5 : 4.5;
      g.beginPath();
      g.roundRect(cx - cw * 0.5, cy - ch * 0.26, cw, ch * 0.76, [6, 6, 16, 16]);
      g.fill();
      g.stroke();

      // Vertical brass straps + central keyhole clasp
      g.fillStyle = '#F59E0B';
      g.fillRect(cx - cw * 0.34, cy - ch * 0.25, 8, ch * 0.74);
      g.fillRect(cx + cw * 0.34 - 8, cy - ch * 0.25, 8, ch * 0.74);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(cx - 10, cy - ch * 0.3, 20, 16, 4);
      g.fill();
      g.stroke();

      // Coin fountain arc on solo win, or cartoon dust puff on tie bonk!
      if (opened && !c.bonked && c.pts > 0) {
        for (let k = 0; k < 5; k++) {
          const prog = ((t * 2.2 + k * 0.2) % 1);
          const ox = (k - 2) * 14 * prog;
          const oy = -Math.sin(prog * Math.PI) * 34;
          g.fillStyle = PALETTE.yellow;
          g.strokeStyle = INK;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(cx + ox, cy - ch * 0.3 + oy, 6, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
      } else if (c.bonked) {
        g.fillStyle = 'rgba(255,255,255,0.75)';
        for (let k = 0; k < 4; k++) {
          const a = t * 6 + k * 1.57;
          g.beginPath();
          g.arc(cx + Math.cos(a) * 20, cy - 6 + Math.sin(a) * 10, 12, 0, Math.PI * 2);
          g.fill();
        }
      }

      // Chest label ribbon + icon + crisp point value
      if (c.label) {
        const lblBg = c.steal ? PALETTE.magenta : c.mystery ? '#7C3AED' : '#FFF7ED';
        const lblFg = c.steal || c.mystery ? '#FFFFFF' : INK;
        SCENES.drawComicPill(g, c.steal ? `🏴‍☠️ ${c.label}` : c.label, cx, cy + ch * 0.56, lblBg, lblFg, 9, 0);
      }
      SCENES.drawCelText(g, c.icon, cx, cy - ch * 0.02, Math.min(28, S * 0.075), INK);
      const valLabel = c.pts === null ? '???' : c.pts > 0 ? `+${c.pts}` : `${c.pts}`;
      SCENES.drawCelText(g, valLabel, cx, cy + ch * 0.28, Math.min(18, S * 0.048), c.bonked ? '#991B1B' : INK);
      if (isMyPick && snap.subPhase === 'pick') {
        SCENES.drawComicPill(g, '✅ YOUR PICK', cx, cy - ch * 0.58, PALETTE.mint, INK, 10);
      }
      if (c.bonked) {
        SCENES.drawComicPill(g, '💥 BONK!! $0', cx, cy + ch * 0.56, PALETTE.magenta, PALETTE.cream, 10.5);
      }
      g.restore();

      // Anchor reveal claimant avatars neatly along the TOP rim so chest point values stay 100% readable!
      if (isReveal && (c.claimants || []).length) {
        const list = c.claimants.map((id) => (snap.players || []).find((p) => p.id === id)).filter(Boolean);
        const stepX = Math.min(34, cw / Math.max(2, list.length + 0.35));
        list.forEach((p, idx) => {
          const offX = (idx - (list.length - 1) * 0.5) * stepX;
          drawNamedPuppet(g, p, cx + offX, cy - ch * 0.44, Math.min(34, S * 0.09), t, {
            expr: c.bonked ? 'shocked' : c.pts > 0 ? 'hyped' : 'shocked',
            dizzy: c.bonked,
            isMe: p.id === myPlayerId,
            rot: c.bonked ? (idx % 2 === 0 ? -0.22 : 0.22) : 0,
          });
        });
      }
    }

    // Compact top mini-scoreboard crowning #1 so players know who to out-bluff or STEAL from!
    const rankedTreasure = [...(snap.players || [])].sort((a, b) => (b.score || 0) - (a.score || 0));
    rankedTreasure.forEach((p, idx) => {
      const sxChip = w * ((idx + 0.5) / Math.max(1, rankedTreasure.length));
      SCENES.drawComicPill(
        g,
        `${idx === 0 ? '👑' : ''}${p.name.slice(0, 5)}:${p.score}`,
        sxChip,
        46,
        idx === 0 ? PALETTE.yellow : p.id === myPlayerId ? '#BAE6FD' : '#FFF7ED',
        INK,
        9.5,
        0
      );
    });

    // Bottom live lock-in status tokens during pick phase!
    const pls = snap.players || [];
    const tokY = Math.min(h - 16, box.top + S - 10);
    pls.forEach((p, idx) => {
      const tx = box.left + S * ((idx + 0.5) / Math.max(1, pls.length));
      const locked = p.pick !== -1;
      SCENES.drawComicPill(
        g,
        `${locked ? '✅' : '⏳'} ${p.name.slice(0, 5)}`,
        tx,
        tokY,
        locked ? PALETTE.mint : '#FFF7ED',
        INK,
        9.5,
        0
      );
    });

    SCENES.drawComicPill(
      g,
      isReveal
        ? `🏝️ ROUND ${snap.roundNum}/${snap.totalRounds} REVEAL!!`
        : isFinalRound
          ? `🔥 FINAL RD • 2× + STEAL! ${Math.ceil(snap.countdown || 1)}s`
          : `💰 RD ${snap.roundNum}/${snap.totalRounds} • PICK IN ${Math.ceil(snap.countdown || 1)}s…`,
      w * 0.5,
      22,
      isFinalRound ? PALETTE.magenta : PALETTE.yellow,
      isFinalRound ? PALETTE.cream : INK,
      12.5
    );
    return;
  }

  // ===========================================================================
  // 9. DON'T LOOK LIVE!! (Golden TV Stage + Role Banner + Control-Safe Framing + Bust Beams!)
  // ===========================================================================
  if (kind === 'look-away-camera') {
    const safeH = Math.max(240, h - 142);
    const camY = Math.max(106, safeH * 0.34);
    const runY = Math.min(safeH - 34, Math.max(camY + 102, safeH * 0.78));

    // Bright sunlit golden game-show stage!
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#FEF08A');
    bg.addColorStop(0.55, '#FDBA74');
    bg.addColorStop(1, '#FB7185');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // Theater velvet curtains on left & right edges
    g.fillStyle = '#BE123C';
    g.fillRect(0, 0, w * 0.055, h);
    g.fillRect(w * 0.945, 0, w * 0.055, h);

    // Giant golden studio spotlight beam locking onto Camera Star's direction on SNAP!!
    const dirAng = { up: -Math.PI * 0.5, down: Math.PI * 0.5, left: Math.PI, right: 0 };
    const beamA = snap.subPhase === 'snap' && snap.camDir ? (dirAng[snap.camDir] ?? 0) : Math.sin(t * 2.5) * 0.8 + Math.PI * 0.5;
    g.save();
    g.translate(w * 0.5, camY);
    g.rotate(beamA);
    const beamGrad = g.createLinearGradient(0, 0, h * 0.55, 0);
    beamGrad.addColorStop(0, snap.subPhase === 'snap' ? 'rgba(255, 46, 136, 0.52)' : 'rgba(255, 255, 255, 0.28)');
    beamGrad.addColorStop(1, 'rgba(255, 224, 51, 0)');
    g.fillStyle = beamGrad;
    g.beginPath();
    g.moveTo(0, -14);
    g.lineTo(h * 0.62, -96);
    g.lineTo(h * 0.62, 96);
    g.lineTo(0, 14);
    g.closePath();
    g.fill();
    g.restore();
    g.restore();

    const dirArrow = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️' };
    // Never flip puppets upside-down! Use subtle expressive lean + big crisp arrow badge!
    const dirLean = { up: 0, down: 0, left: -0.22, right: 0.22 };
    const dirOffset = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0],
    };
    const drawDirBadge = (bx, by, dir, highlight = false) => {
      if (!dir || !dirArrow[dir]) return;
      g.save();
      g.fillStyle = highlight ? PALETTE.magenta : '#FFF7ED';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(bx, by, 16, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      SCENES.drawCelText(g, dirArrow[dir], bx, by + 1, 18, INK);
      g.restore();
    };

    const cam = (snap.players || []).find((p) => p.isCamera);
    const runners = (snap.players || []).filter((p) => !p.isCamera);
    const iAmCam = Boolean(cam && cam.id === myPlayerId);

    SCENES.drawComicPill(
      g,
      snap.subPhase === 'snap'
        ? `📸 SPOTLIGHT SNAP ${dirArrow[snap.camDir] || ''}!!`
        : snap.shotTag
          ? `RD ${snap.roundNum}/${snap.totalRounds || 6} • ${snap.shotTag} • ${Math.ceil(snap.countdown || 1)}…`
          : `RD ${snap.roundNum}/${snap.totalRounds} • ${snap.fakingVisible ? '👀 FAKE OUT!' : '🔒 LOCK!'} ${Math.ceil(snap.countdown || 1)}…`,
      w * 0.5,
      22,
      snap.subPhase === 'snap' || snap.shotMult >= 1.5 ? PALETTE.magenta : PALETTE.yellow,
      snap.subPhase === 'snap' || snap.shotMult >= 1.5 ? PALETTE.cream : INK,
      12
    );

    // Explicit role banner so you know immediately whether to MATCH or DODGE!
    SCENES.drawComicPill(
      g,
      iAmCam ? '🎥 YOU ARE THE CAMERA — MATCH RIVALS!' : '🏃 DODGE THE CAMERA — LOOK AWAY!',
      w * 0.5,
      48,
      iAmCam ? PALETTE.magenta : '#0284C7',
      '#FFFFFF',
      10.5,
      0
    );

    // Draw crimson BUSTED laser beams from Camera Star to every busted runner on SNAP!
    if (cam && snap.subPhase === 'snap') {
      runners.forEach((p, i) => {
        if (!p.busted) return;
        const px = w * ((i + 0.5) / Math.max(1, runners.length));
        g.save();
        g.strokeStyle = 'rgba(239, 68, 68, 0.85)';
        g.lineWidth = 7;
        g.setLineDash([12, 8]);
        g.beginPath();
        g.moveTo(w * 0.5, camY + 12);
        g.lineTo(px, runY - 12);
        g.stroke();
        g.setLineDash([]);
        g.restore();
      });
    }

    if (cam) {
      const camSize = Math.min(68, safeH * 0.24);
      const camShift = cam.dir && dirOffset[cam.dir] ? dirOffset[cam.dir] : [0, 0];
      drawNamedPuppet(g, cam, w * 0.5 + camShift[0] * 6, camY + camShift[1] * 4, camSize, t, {
        expr: snap.subPhase === 'snap' ? 'hyped' : 'smug',
        rot: cam.dir ? (dirLean[cam.dir] || 0) * (snap.fakingVisible ? 0.65 : 1) : 0,
        ringColor: PALETTE.magenta,
        isMe: cam.id === myPlayerId,
        subLabel: `🎥 CAM (${cam.score || 0})`,
      });
      if (cam.dir) {
        drawDirBadge(w * 0.5 + camSize * 0.64, camY - 2, cam.dir, snap.subPhase === 'snap');
      } else {
        SCENES.drawComicPill(g, '❓ AIMING…', w * 0.5 + camSize * 0.72, camY, '#FFF7ED', INK, 9.5, 0);
      }
    }

    runners.forEach((p, i) => {
      const px = w * ((i + 0.5) / Math.max(1, runners.length));
      const py = runY;
      const runSize = Math.min(56, w * 0.16, safeH * 0.22);
      const shift = p.dir && dirOffset[p.dir] ? dirOffset[p.dir] : [0, 0];

      g.save();
      g.fillStyle = p.busted ? '#FEE2E2' : '#FFF7ED';
      g.strokeStyle = p.busted ? '#EF4444' : INK;
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(px - 38, py + 16, 76, 32, 10);
      g.fill();
      g.stroke();
      SCENES.drawCelText(g, `${p.score || 0} pts`, px, py + 34, 10.5, INK);

      if (p.dir && snap.subPhase === 'snap') {
        g.fillStyle = p.busted ? 'rgba(239,68,68,0.38)' : 'rgba(46,232,158,0.42)';
        g.beginPath();
        g.arc(px, py, 36, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();

      const streakTxt = (p.streak || 0) >= 2 ? `🔥×${p.streak}` : '';
      drawNamedPuppet(g, p, px + shift[0] * 5, py + shift[1] * 4, runSize, t, {
        expr: p.busted ? 'shocked' : 'happy',
        rot: p.dir ? (dirLean[p.dir] || 0) * (snap.fakingVisible ? 0.65 : 1) : 0,
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        isMe: p.id === myPlayerId,
        subLabel: streakTxt,
      });

      if (p.dir) {
        drawDirBadge(px + runSize * 0.56, py - 8, p.dir, p.busted);
      }

      if (snap.subPhase === 'snap') {
        if (p.busted) {
          SCENES.drawComicPill(g, '📸 BUSTED!!', px, py + 2, '#EF4444', PALETTE.cream, 11, -0.15);
        } else {
          SCENES.drawComicPill(g, '✅ SAFE!', px, py + 4, PALETTE.mint, INK, 10.5, 0);
        }
      }
    });
    return;
  }

  // ===========================================================================
  // 10. COOKIE SABOTAGE!! (Sunny Bakery + Global Awake Red Alert + Peeking Boxes + Safe Hearts!)
  // ===========================================================================
  if (kind === 'sneak-n-snore-olga') {
    const olgaX = w * 0.5;
    const olgaY = Math.max(76, h * 0.14);
    const vaultY = Math.max(olgaY + 46, h * 0.24);
    const startY = Math.max(vaultY + 120, h - 118);

    // Bright sunlit pastel cream & mint checkered bakery floor!
    const tile = 32;
    g.save();
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const alt = ((Math.floor(x / tile) + Math.floor(y / tile)) % 2) === 0;
        g.fillStyle = alt ? '#FEF9C3' : '#CCFBF1';
        g.fillRect(x, y, tile, tile);
      }
    }

    // Truthful GLOBAL red-alert vignette whenever Olga is AWAKE (she spots ANY mover anywhere!)
    if (snap.olgaState === 'awake') {
      const pulseA = 0.18 + Math.sin(t * 22) * 0.06;
      g.fillStyle = `rgba(239, 68, 68, ${pulseA})`;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      g.lineWidth = 10;
      g.strokeRect(5, 5, w - 10, h - 10);
    }

    // Golden Cookie Vault red-velvet finish banner at top!
    g.fillStyle = 'rgba(255,224,51,0.62)';
    g.fillRect(0, vaultY - 12, w, 24);
    g.strokeStyle = '#D97706';
    g.lineWidth = 4;
    g.setLineDash([10, 8]);
    g.beginPath();
    g.moveTo(0, vaultY);
    g.lineTo(w, vaultY);
    g.stroke();
    g.setLineDash([]);
    SCENES.drawCelText(g, '🍪 FINISH LINE 🍪', w * 0.5, vaultY + 1, 10.5, '#92400E');
    g.restore();

    const anyBonked = (snap.players || []).some((p) => p.bonk);
    if (snap.olgaState === 'awake') {
      const ang = snap.coneAngle || Math.PI * 0.5;
      const spread = 0.44;
      g.save();
      const cone = g.createLinearGradient(olgaX, olgaY, olgaX, h);
      cone.addColorStop(0, 'rgba(239,68,68,0.52)');
      cone.addColorStop(1, 'rgba(251,191,36,0.14)');
      g.fillStyle = cone;
      g.beginPath();
      g.moveTo(olgaX, olgaY);
      g.lineTo(olgaX + Math.cos(ang - spread) * h, olgaY + Math.sin(ang - spread) * h);
      g.lineTo(olgaX + Math.cos(ang + spread) * h, olgaY + Math.sin(ang + spread) * h);
      g.closePath();
      g.fill();
      g.restore();
    }

    drawCastPuppet(g, 'bear', snap.olgaState === 'awake' ? 'angry' : snap.olgaState === 'twitch' ? 'shocked' : 'idle', olgaX, olgaY, Math.min(72, h * 0.16), {
      sticker: true,
      rot: snap.olgaState === 'twitch' ? Math.sin(t * 42) * 0.18 : anyBonked ? Math.sin(t * 32) * 0.22 : 0,
    });
    SCENES.drawCelText(g, '🍪', olgaX + 46, olgaY + 6, 26, PALETTE.yellow);

    // Unmistakable vibrating exclamation marks when Olga's ear twitches!
    if (snap.olgaState === 'twitch') {
      const jit = Math.sin(t * 50) * 4;
      SCENES.drawCelText(g, '❗❗', olgaX - 48 + jit, olgaY - 12, 24, '#EF4444');
      SCENES.drawCelText(g, '❗❗', olgaX + 52 - jit, olgaY - 16, 24, '#EF4444');
    }

    // Grandma Olga swinging a giant wooden rolling pin whenever she wakes or busts someone!
    if (snap.olgaState === 'awake' || anyBonked) {
      g.save();
      g.translate(olgaX - 34, olgaY + 6);
      g.rotate(anyBonked ? -0.9 + Math.sin(t * 36) * 0.9 : -0.4 + Math.sin(t * 10) * 0.25);
      // Wooden handles
      g.fillStyle = '#92400E';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.fillRect(-26, -4, 52, 8);
      g.strokeRect(-26, -4, 52, 8);
      // Chunky roller barrel
      g.fillStyle = '#F59E0B';
      g.beginPath();
      g.roundRect(-16, -9, 32, 18, 5);
      g.fill();
      g.stroke();
      g.restore();
    }

    if (snap.olgaState === 'sleep') {
      const br = 12 + (snap.snoreSize || 0.4) * 16;
      g.save();
      g.fillStyle = 'rgba(56,189,248,0.55)';
      g.strokeStyle = '#0284C7';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(olgaX - 36, olgaY - 8, br, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      SCENES.drawCelText(g, 'Zzz', olgaX - 36, olgaY - 6, 12, '#FFFFFF');
      g.restore();
    }

    // Flying Squeaky Chickens!!
    for (const ch of snap.chickens || []) {
      SCENES.drawCelText(g, '🐔', ch.x * w, ch.y * h, 28, PALETTE.yellow);
    }

    // Identify leading rival for pulsing 🐔 TARGET! crosshair when YOUR chicken is ready!
    const me = (snap.players || []).find((p) => p.id === myPlayerId);
    const chickenTarget = me?.chickenReady && !me?.finished
      ? [...(snap.players || [])].filter((o) => o.id !== myPlayerId && !o.finished).sort((a, b) => (b.progress || 0) - (a.progress || 0))[0]
      : null;

    for (const p of snap.players || []) {
      const px = p.laneX * w;
      const py = startY - (p.progress || 0) * (startY - vaultY);
      const isMe = p.id === myPlayerId;
      const localHiding = isMe ? !localState.holdDown && p.hiding : p.hiding;

      // Pulsing 🐔 TARGET! crosshair on leading rival when your Squeaky Chicken is ready!
      if (chickenTarget && p.id === chickenTarget.id) {
        const pulseR = 34 + Math.sin(t * 14) * 4;
        g.save();
        g.strokeStyle = PALETTE.yellow;
        g.lineWidth = 3.5;
        g.setLineDash([7, 5]);
        g.beginPath();
        g.arc(px, py, pulseR, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        SCENES.drawComicPill(g, '🐔 TARGET!', px, py - 44, PALETTE.yellow, INK, 9.5, 0);
        g.restore();
      }

      if (localHiding && !p.finished) {
        const wob = p.rattled ? Math.sin(t * 52) * 6 : snap.olgaState !== 'sleep' ? Math.sin(t * 32 + px) * 2 : 0;
        g.save();
        // Mini character head peeking slightly over the cardboard box flap!
        drawCastPuppet(g, p.castId, p.rattled ? 'shocked' : 'idle', px + wob, py - 22, 26, { sticker: true });
        g.fillStyle = p.rattled ? '#FDE047' : '#D99B52';
        g.strokeStyle = p.rattled ? '#EF4444' : isMe ? '#0284C7' : INK;
        g.lineWidth = p.rattled || isMe ? 5 : 3.5;
        g.beginPath();
        g.roundRect(px - 26 + wob, py - 18, 52, 42, 8);
        g.fill();
        g.stroke();
        SCENES.drawCelText(g, p.rattled ? '🐔 HONK!' : 'CH 88', px + wob, py - 2, 10, INK);
        SCENES.drawCelText(g, '👀', px + wob, py + 13, 13, INK);
        SCENES.drawCelText(g, p.name.slice(0, 7), px, py + 34, 11, INK);
        g.restore();
        if (p.rattled) {
          SCENES.drawComicPill(g, '⚠️ RATTLED!!', px, py - 42, '#EF4444', '#FFFFFF', 9.5, 0);
        } else if (isMe) {
          SCENES.drawComicPill(g, '▼ YOU', px, py - 42 + Math.sin(t * 9) * 2, '#06B6D4', '#FFFFFF', 9.5, 0);
        }
      } else {
        drawNamedPuppet(g, p, px, py, Math.min(54, w * 0.14), t, {
          expr: p.bonk ? 'shocked' : p.finished ? 'hyped' : 'smug',
          bob: p.holding ? Math.sin(t * 22) * 5 : 0,
          ringColor: isMe ? '#10B981' : null,
          isMe,
          subLabel: p.bonk ? 'BONK!!' : p.rattled ? '🐔 HONK!' : p.finished ? '🍪 WIN!' : '',
        });
      }

      // 3 crisp heart/strike pips pinned cleanly ABOVE the bottom touch controls!
      const maxS = p.maxStrikes || 3;
      const leftH = Math.max(0, maxS - (p.strikes || 0));
      const hearts = '❤️'.repeat(leftH) + '🖤'.repeat(Math.max(0, maxS - leftH));
      SCENES.drawComicPill(g, hearts, px, h - 78, 'rgba(255,255,255,0.88)', INK, 10.5, 0);
    }

    SCENES.drawComicPill(
      g,
      snap.olgaState === 'awake' ? '👀 OLGA IS AWAKE!! FREEZE!!' : snap.olgaState === 'twitch' ? '👂 EAR TWITCH!! LIFT THUMB!!' : '💤 SNOOZING — HOLD TO TIPTOE!!',
      w * 0.5,
      22,
      snap.olgaState === 'awake' ? PALETTE.magenta : snap.olgaState === 'twitch' ? PALETTE.yellow : PALETTE.mint,
      snap.olgaState === 'awake' ? PALETTE.cream : INK,
      12.5
    );
  }
}
