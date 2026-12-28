import { PALETTE } from '../art/palette.js';
import { SCENES } from '../art/sceneBackdrops.js';
import { drawCastPuppet } from '../art/castIllustrator.js';
import { CINE } from '../art/cinematography.js';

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

function drawNamedPuppet(g, p, x, y, size, t, { expr = 'idle', bob = 0, ringColor = null, subLabel = '', rot = 0, dizzy = false, isMe = false, shadow = true, sticker = false } = {}) {
  if (shadow) {
    CINE.drawGroundedShadow(g, x, y + size * 0.44, size * 0.36, size * 0.13, 0.32);
  }
  const effectiveRing = ringColor || (isMe ? PALETTE.cyan : null);
  if (effectiveRing) {
    g.save();
    g.strokeStyle = INK;
    g.lineWidth = 6.5;
    g.beginPath();
    g.ellipse(x, y + size * 0.42, size * 0.44, size * 0.16, 0, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = effectiveRing;
    g.lineWidth = 3.5;
    g.beginPath();
    g.ellipse(x, y + size * 0.42, size * 0.44, size * 0.16, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  drawCastPuppet(g, p.castId, expr, x, y, size, {
    sticker,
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

function drawHexPath(g, cx, cy, r, syScale = 1) {
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r * syScale;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
}

function drawSkyWithClouds(g, w, h, t, topCol = '#38BDF8', botCol = '#BAE6FD') {
  g.save();
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, topCol);
  sky.addColorStop(0.68, botCol);
  sky.addColorStop(1, '#F0F9FF');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);

  // Seamless fluffy multi-lobe cloud sea drifting beneath floating islands!
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 190 + t * (14 + (i % 3) * 6)) % (w + 180)) - 90;
    const cy = 54 + (i % 4) * (h * 0.22);
    const lobes = [[0, 0, 28], [24, -8, 22], [-22, -4, 20], [10, 10, 18]];
    g.fillStyle = 'rgba(255,255,255,0.82)';
    for (const [lx, ly, lr] of lobes) {
      g.beginPath(); g.arc(cx + lx, cy + ly, lr, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
}

/**
 * Renders ALL 10 curated pure-PvP SUPER BONK PARTY!! games with rich 3D Diorama,
 * Diegetic Hardware, and 3rd-Person Perspective staging (1:1 aspect-safe hitboxes preserved)!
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
  // 1. SLAPARAZZI LIVE!! (Diegetic Hardware: Paparazzi DSLR Viewfinder + Stepped Red Carpet!)
  // ===========================================================================
  if (kind === 'slaparazzi-live') {
    // Rich Hollywood premiere auditorium backdrop + sweeping golden premiere searchlights!
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1B0A24');
    bg.addColorStop(0.38, '#581236');
    bg.addColorStop(1, '#26091A');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Sweeping golden premiere searchlights behind red carpet
    for (let s = 0; s < 3; s++) {
      const lx = w * (0.15 + s * 0.35);
      const sway = Math.sin(t * (1.8 + s * 0.4) + s) * 65;
      const beam = g.createLinearGradient(lx, 0, lx + sway, h * 0.65);
      beam.addColorStop(0, 'rgba(255, 224, 102, 0.24)');
      beam.addColorStop(1, 'rgba(255, 224, 102, 0)');
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(lx - 14, 0); g.lineTo(lx + 14, 0);
      g.lineTo(lx + sway + 72, h * 0.65); g.lineTo(lx + sway - 72, h * 0.65);
      g.closePath();
      g.fill();
    }

    // Glowing Hollywood Premiere Marquee Archway & velvet drape folds behind top of red carpet!
    const mqTop = Math.max(44, box.top - 82);
    const mqH = Math.max(36, box.top - mqTop + 10);
    g.fillStyle = '#3B0764';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(w * 0.14, mqTop, w * 0.72, Math.min(48, mqH), 10); g.fill(); g.stroke();
    // Chasing warm incandescent premiere marquee bulbs
    const bulbCount = 11;
    for (let b = 0; b < bulbCount; b++) {
      const bx = w * 0.17 + (b / (bulbCount - 1)) * (w * 0.66);
      const lit = Math.floor(t * 7 + b) % 2 === 0;
      g.fillStyle = lit ? '#FEF08A' : '#B45309';
      g.beginPath(); g.arc(bx, mqTop + 8, 3.8, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(bx, mqTop + Math.min(48, mqH) - 8, 3.8, 0, Math.PI * 2); g.fill();
    }
    SCENES.drawCelText(g, '★ BONK PREMIERE ★', w * 0.5, mqTop + Math.min(48, mqH) * 0.52, 13, '#FEF08A');

    // Stepped red-carpet approach stairs from marquee down to stage
    for (let st = 0; st < 2; st++) {
      const syStep = box.top - 22 + st * 11;
      const swStep = S * (0.64 + st * 0.14);
      g.fillStyle = st === 0 ? '#9F1239' : '#BE123C';
      g.strokeStyle = '#FACC15';
      g.lineWidth = 2;
      g.fillRect(w * 0.5 - swStep * 0.5, syStep, swStep, 11);
      g.strokeRect(w * 0.5 - swStep * 0.5, syStep, swStep, 11);
    }

    // Popping paparazzi flashbulb starbursts in the distant press crowd!
    for (let i = 0; i < 10; i++) {
      const bx = ((i * 107 + 31) % w);
      const by = 42 + ((i * 67) % Math.max(80, h - 100));
      const pulse = Math.max(0, Math.sin(t * 7 + i * 2.3) - 0.55) * 2.2;
      if (pulse > 0.05) {
        const fl = g.createRadialGradient(bx, by, 2, bx, by, 28 * pulse);
        fl.addColorStop(0, `rgba(255, 253, 235, ${(0.85 * pulse).toFixed(2)})`);
        fl.addColorStop(1, 'rgba(255, 224, 102, 0)');
        g.fillStyle = fl;
        g.beginPath(); g.arc(bx, by, 28 * pulse, 0, Math.PI * 2); g.fill();
      }
    }

    // Foreground Press-Pit Paparazzi Silhouettes + Popping Telephoto Flashes along bottom margin!
    const pitY = Math.min(h - 76, box.top + S + 68);
    const pressSpecs = [
      { x: w * 0.12, s: 1.05, lean: 0.16, ph: 0.4 },
      { x: w * 0.30, s: 0.92, lean: 0.08, ph: 2.1 },
      { x: w * 0.70, s: 0.94, lean: -0.08, ph: 4.0 },
      { x: w * 0.88, s: 1.08, lean: -0.18, ph: 1.2 },
    ];
    for (const pr of pressSpecs) {
      g.save();
      g.translate(pr.x, pitY);
      g.scale(pr.s, pr.s);
      g.rotate(pr.lean);
      // Shoulders + head silhouette
      g.fillStyle = '#0F0718';
      g.strokeStyle = '#3B0764';
      g.lineWidth = 2.5;
      g.beginPath(); g.roundRect(-24, 6, 48, 36, 12); g.fill(); g.stroke();
      g.beginPath(); g.arc(0, -8, 13, 0, Math.PI * 2); g.fill(); g.stroke();
      // Chunky DSLR camera body + lens pointed up toward red carpet
      g.fillStyle = '#1E293B';
      g.strokeStyle = '#94A3B8';
      g.lineWidth = 2;
      g.beginPath(); g.roundRect(-16, -24, 32, 18, 4); g.fill(); g.stroke();
      g.fillStyle = '#38BDF8';
      g.beginPath(); g.arc(0, -15, 6.5, 0, Math.PI * 2); g.fill(); g.stroke();
      // Speedlight flash unit firing periodic starbursts
      const fls = Math.max(0, Math.sin(t * 5.2 + pr.ph) - 0.55) * 2.2;
      if (fls > 0.1) {
        const fg = g.createRadialGradient(8, -28, 2, 8, -28, 26 * fls);
        fg.addColorStop(0, `rgba(255, 255, 240, ${(0.95 * fls).toFixed(2)})`);
        fg.addColorStop(1, 'rgba(255, 224, 102, 0)');
        g.fillStyle = fg;
        g.beginPath(); g.arc(8, -28, 26 * fls, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    g.restore();

    if (snap.subPhase === 'gallery') {
      // Matte darkroom lightbox table with 4 glossy Polaroids pinned at jaunty angles!
      const album = snap.album || [];
      album.forEach((ph, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const pw = Math.min(w * 0.44, 240);
        const phH = Math.min(h * 0.37, 175);
        const px = w * (0.27 + col * 0.46);
        const py = h * (0.31 + row * 0.40);
        const tilt = (idx % 2 === 0 ? -1 : 1) * 0.045;
        g.save();
        g.translate(px, py);
        g.rotate(tilt);
        g.fillStyle = 'rgba(0,0,0,0.42)';
        g.fillRect(-pw * 0.5 + 5, -phH * 0.5 + 7, pw, phH);
        g.fillStyle = '#FFFDF6';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-pw * 0.5, -phH * 0.5, pw, phH);
        g.strokeRect(-pw * 0.5, -phH * 0.5, pw, phH);
        const pGrad = g.createLinearGradient(0, -phH * 0.5 + 8, 0, phH * 0.5 - 26);
        pGrad.addColorStop(0, '#FFE4A3');
        pGrad.addColorStop(1, '#FF85A1');
        g.fillStyle = pGrad;
        g.fillRect(-pw * 0.5 + 8, -phH * 0.5 + 8, pw - 16, phH - 34);
        for (const s of ph.subjects || []) {
          if (!s.visibleInPhoto) continue;
          const ux = s.relX * (pw * 0.36);
          const uy = -12 + s.relY * ((phH - 36) * 0.36);
          drawCastPuppet(g, s.castId, s.stunned ? 'shocked' : 'hyped', ux, uy, Math.min(44, pw * 0.24), { sticker: false });
        }
        SCENES.drawCelText(g, `SHOT #${ph.shotNum}`, 0, phH * 0.5 - 11, 11, INK);
        g.restore();
      });
      // Top darkroom magazine masthead bar
      g.fillStyle = '#0F172A';
      g.fillRect(0, 0, w, 40);
      SCENES.drawCelText(g, '📰 BONK WEEKLY — FRONT PAGE EDITION!!', w * 0.5, 21, 13, PALETTE.yellow);
      return;
    }

    if (snap.subPhase === 'freeze' && snap.frozenPhoto) {
      const ph = snap.frozenPhoto;
      const pw = Math.min(w * 0.86, 420);
      const phH = Math.min(h * 0.70, 340);
      const px = (w - pw) * 0.5;
      const py = (h - phH) * 0.5 - 4;
      g.save();
      g.translate(w * 0.5, h * 0.5);
      g.rotate(-0.025);
      g.translate(-w * 0.5, -h * 0.5);
      g.fillStyle = 'rgba(0,0,0,0.48)';
      g.beginPath(); g.roundRect(px + 8, py + 10, pw, phH, 14); g.fill();
      g.fillStyle = '#FFFDF6';
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.beginPath(); g.roundRect(px, py, pw, phH, 14); g.fill(); g.stroke();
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
          sticker: false,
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

    // 3D Stepped Premiere Red-Carpet Platform with Extruded Marble Step + Brass Stanchions!
    g.save();
    // Extruded marble & crimson step lip underneath carpet stage
    g.fillStyle = '#6B0F26';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath(); g.roundRect(box.left, box.top + 14, S, S, 18); g.fill(); g.stroke();

    // Plush carpet surface with perspective weave highlight
    const carpetGrad = g.createLinearGradient(box.left, box.top, box.left, box.top + S);
    carpetGrad.addColorStop(0, '#BE123C');
    carpetGrad.addColorStop(0.45, '#E11D48');
    carpetGrad.addColorStop(1, '#9F1239');
    g.fillStyle = carpetGrad;
    g.strokeStyle = '#FACC15';
    g.lineWidth = 6;
    g.beginPath(); g.roundRect(box.left, box.top, S, S, 18); g.fill(); g.stroke();

    // Gold inner runner border & star-walk decals
    g.strokeStyle = 'rgba(255, 224, 51, 0.58)';
    g.lineWidth = 3.5;
    g.strokeRect(box.left + 12, box.top + 12, S - 24, S - 24);
    // Velvet rope brass stanchion posts at the 4 corners of the red carpet!
    for (const [cxp, cyp] of [
      [box.left + 10, box.top + 10],
      [box.left + S - 10, box.top + 10],
      [box.left + 10, box.top + S - 10],
      [box.left + S - 10, box.top + S - 10],
    ]) {
      g.fillStyle = '#FACC15';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.arc(cxp, cyp, 8, 0, Math.PI * 2); g.fill(); g.stroke();
    }

    // Active Golden DSLR Focus Zone Box (Rule-of-thirds grid + AF corner brackets!)
    const fx = sx(snap.camX - snap.camW * 0.5);
    const fy = sy(snap.camY - snap.camH * 0.5);
    const fw = snap.camW * S;
    const fh = snap.camH * S;
    const cd = snap.countdown || 3;
    const urgent = cd <= 1.5;
    g.fillStyle = urgent ? 'rgba(255, 244, 180, 0.42)' : 'rgba(255, 244, 180, 0.26)';
    g.fillRect(fx, fy, fw, fh);

    // Rule-of-thirds hairline guides inside focus box
    g.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(fx + fw / 3, fy); g.lineTo(fx + fw / 3, fy + fh);
    g.moveTo(fx + (fw * 2) / 3, fy); g.lineTo(fx + (fw * 2) / 3, fy + fh);
    g.moveTo(fx, fy + fh / 3); g.lineTo(fx + fw, fy + fh / 3);
    g.moveTo(fx, fy + (fh * 2) / 3); g.lineTo(fx + fw, fy + (fh * 2) / 3);
    g.stroke();

    // Bold optical AF brackets around photo zone
    const bl = Math.min(22, fw * 0.2);
    g.strokeStyle = urgent ? PALETTE.yellow : '#FFFFFF';
    g.lineWidth = urgent ? 6 : 5;
    g.beginPath();
    g.moveTo(fx, fy + bl); g.lineTo(fx, fy); g.lineTo(fx + bl, fy);
    g.moveTo(fx + fw - bl, fy); g.lineTo(fx + fw, fy); g.lineTo(fx + fw, fy + bl);
    g.moveTo(fx, fy + fh - bl); g.lineTo(fx, fy + fh); g.lineTo(fx + bl, fy + fh);
    g.moveTo(fx + fw - bl, fy + fh); g.lineTo(fx + fw, fy + fh); g.lineTo(fx + fw, fy + fh - bl);
    g.stroke();

    // Center red AF lock diamond
    g.strokeStyle = urgent ? '#EF4444' : 'rgba(255,255,255,0.8)';
    g.lineWidth = 2.5;
    g.strokeRect(fx + fw * 0.5 - 7, fy + fh * 0.5 - 7, 14, 14);

    if (urgent) {
      const closeFrac = Math.max(0.18, cd / 1.5);
      const apR = Math.min(fw, fh) * 0.48 * closeFrac;
      g.strokeStyle = PALETTE.yellow;
      g.lineWidth = 4.5;
      g.setLineDash([12, 6]);
      g.beginPath(); g.arc(fx + fw * 0.5, fy + fh * 0.5, apR, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      SCENES.drawCelText(g, `📸 ${Math.ceil(cd)}!`, fx + fw * 0.5, fy + fh * 0.5, Math.min(28, S * 0.08), PALETTE.yellow);
    }
    g.restore();

    for (const p of snap.players || []) {
      const px = sx(p.x);
      const py = sy(p.y);
      if (p.slapFlash) {
        g.save();
        g.translate(px, py);
        g.strokeStyle = PALETTE.yellow;
        g.lineWidth = 5;
        g.beginPath(); g.arc(0, 0, S * 0.11, -0.9 + Math.sin(t * 20) * 0.2, 0.9); g.stroke();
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
      drawNamedPuppet(g, p, px, py, Math.min(56, S * 0.14), t, {
        expr: p.stun ? 'shocked' : p.slapFlash ? 'angry' : 'happy',
        dizzy: p.stun,
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        isMe: p.id === myPlayerId,
        subLabel: p.slapFlash ? '👋 SLAP!' : `${p.score}`,
      });
    }

    // Diegetic Paparazzi DSLR Optical Viewfinder Bezel + Top Telemetry Bar!
    g.save();
    g.fillStyle = 'rgba(12, 14, 24, 0.9)';
    g.fillRect(0, 0, w, 40);
    g.strokeStyle = '#334155';
    g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(0, 40); g.lineTo(w, 40); g.stroke();
    // Blinking REC tally lamp
    g.fillStyle = Math.sin(t * 7) > -0.2 ? '#EF4444' : '#7F1D1D';
    g.beginPath(); g.arc(18, 20, 6, 0, Math.PI * 2); g.fill();
    SCENES.drawCelText(g, `SHOT ${snap.shotNum}/${snap.totalShots}`, 66, 21, 11.5, '#F8FAFC');
    SCENES.drawCelText(g, `📸 SNAP IN ${Math.ceil(snap.countdown || 1)}s`, w * 0.56, 21, 12.5, PALETTE.yellow);
    SCENES.drawCelText(g, 'ISO1600', w - 38, 21, 9.5, '#94A3B8');

    // Outer DSLR lens corner frame brackets
    g.strokeStyle = 'rgba(255, 253, 247, 0.65)';
    g.lineWidth = 3;
    const bm = 10;
    const bLen = 18;
    const topY = 48;
    const botY = h - 76;
    g.beginPath();
    g.moveTo(bm, topY + bLen); g.lineTo(bm, topY); g.lineTo(bm + bLen, topY);
    g.moveTo(w - bm - bLen, topY); g.lineTo(w - bm, topY); g.lineTo(w - bm, topY + bLen);
    g.moveTo(bm, botY - bLen); g.lineTo(bm, botY); g.lineTo(bm + bLen, botY);
    g.moveTo(w - bm - bLen, botY); g.lineTo(w - bm, botY); g.lineTo(w - bm, botY - bLen);
    g.stroke();
    g.restore();
    return;
  }

  // ===========================================================================
  // 2. BUMPER ISLAND!! (Isometric Diorama: 3/4 Floating Rocky Sky-Island Mesa Over Clouds!)
  // ===========================================================================
  if (kind === 'bumper-studio') {
    const cx = box.cx;
    const cy = box.cy;
    const r = (snap.radius || 0.4) * S;
    const rd = snap.roundNum || 1;

    drawSkyWithClouds(g, w, h, t, rd === 3 ? '#EA580C' : rd === 2 ? '#0284C7' : '#0284C7', rd === 3 ? '#FDE68A' : '#BAE6FD');

    // Distant grass-capped floating sky-islands selling colossal high-altitude drop!
    g.save();
    for (const [ix, iy, ir] of [
      [w * 0.16, Math.max(82, box.top - 52), 26],
      [w * 0.84, Math.max(96, box.top - 34), 30],
      [w * 0.15, Math.min(h - 108, box.top + S + 68), 24],
      [w * 0.85, Math.min(h - 94, box.top + S + 84), 22],
    ]) {
      const bobY = Math.sin(t * 1.4 + ix * 0.04) * 3.5;
      g.save();
      g.translate(ix, iy + bobY);
      // Tapered rocky spire underside
      g.fillStyle = rd === 3 ? '#7C2D12' : '#92400E';
      g.strokeStyle = INK;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(-ir, 0); g.lineTo(ir, 0); g.lineTo(ir * 0.35, ir * 1.15); g.lineTo(-ir * 0.12, ir * 0.9); g.lineTo(-ir * 0.48, ir * 1.05);
      g.closePath();
      g.fill(); g.stroke();
      // Grassy sunlit top cap
      g.fillStyle = rd === 3 ? '#F97316' : rd === 2 ? '#E0F2FE' : '#22C55E';
      g.beginPath(); g.ellipse(0, -1, ir * 1.04, ir * 0.32, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.restore();
    }
    g.restore();

    // Falling players tumbling down past the cliff rim into the clouds BEHIND the mesa!
    for (const p of snap.players || []) {
      if (p.alive || (p.fallT || 0) >= 1.15) continue;
      const ft = p.fallT || 0;
      const sc = Math.max(0.2, 1 - ft * 0.72);
      const px = sx(p.x);
      const py = sy(p.y) + ft * 74;
      g.save();
      g.globalAlpha = Math.max(0, 1 - ft * 0.85);
      g.translate(px, py);
      g.scale(sc, sc);
      g.rotate(p.fallSpin || 0);
      drawCastPuppet(g, p.castId, 'shocked', 0, 0, S * 0.13, { sticker: false });
      g.restore();
      if (ft < 0.65) SCENES.drawCelText(g, 'WAAAH!!', px, py - 20, 12, PALETTE.magenta);
    }

    // Chunky 3D Extruded Floating Rocky Mesa Underbelly Skirt — visibly hanging BELOW cy + r!
    g.save();
    const cliffH = 30;
    const cliffCol = rd === 2 ? '#0369A1' : rd === 3 ? '#7F1D1D' : '#B45309';
    const cliffDark = rd === 2 ? '#0C4A6E' : rd === 3 ? '#450A0A' : '#78350F';
    const cliffLight = rd === 2 ? '#38BDF8' : rd === 3 ? '#B91C1C' : '#D97706';

    // Faceted rocky stalactite crag base hanging visibly 50–74px BELOW the island rim!
    g.fillStyle = cliffDark;
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(cx - r * 0.90, cy + r * 0.32);
    g.lineTo(cx - r * 0.66, cy + r + 32);
    g.lineTo(cx - r * 0.42, cy + r + 52);
    g.lineTo(cx - r * 0.22, cy + r + 38);
    g.lineTo(cx + r * 0.02, cy + r + 70);
    g.lineTo(cx + r * 0.28, cy + r + 42);
    g.lineTo(cx + r * 0.54, cy + r + 56);
    g.lineTo(cx + r * 0.78, cy + r + 24);
    g.lineTo(cx + r * 0.90, cy + r * 0.32);
    g.closePath();
    g.fill(); g.stroke();

    // Sunlit front rock facet ridge on left-center cliff spire for crisp 3D volume
    g.fillStyle = cliffLight;
    g.beginPath();
    g.moveTo(cx - r * 0.56, cy + r * 0.72);
    g.lineTo(cx - r * 0.42, cy + r + 48);
    g.lineTo(cx - r * 0.22, cy + r + 34);
    g.lineTo(cx + r * 0.02, cy + r + 66);
    g.lineTo(cx - r * 0.06, cy + r * 0.85);
    g.closePath();
    g.fill();

    // Hanging emerald island vines swaying gently in the sky-breeze (round 1)
    if (rd === 1) {
      g.strokeStyle = '#15803D';
      g.lineWidth = 3.5;
      for (const [vx, vh] of [[-r * 0.62, 34], [-r * 0.18, 44], [r * 0.44, 38]]) {
        const sway = Math.sin(t * 2.6 + vx) * 5;
        g.beginPath();
        g.moveTo(cx + vx, cy + r * 0.86);
        g.quadraticCurveTo(cx + vx + sway, cy + r + vh * 0.5, cx + vx + sway * 1.4, cy + r + vh);
        g.stroke();
      }
    }

    // Main 3D extruded cylindrical cliff collar directly under deck
    g.fillStyle = cliffCol;
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.beginPath();
    g.arc(cx, cy + cliffH * 0.62, r, 0, Math.PI * 2);
    g.fill(); g.stroke();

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

    g.save();
    g.beginPath();
    g.arc(0, 0, Math.max(8, r - 4), 0, Math.PI * 2);
    g.clip();
    if (rd === 1) {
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

    // Hazard cliff-edge warning ring
    g.strokeStyle = 'rgba(239, 68, 68, 0.62)';
    g.lineWidth = 4;
    g.setLineDash([10, 8]);
    g.beginPath(); g.arc(0, 0, r * 0.84, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    g.restore();

    if (snap.centerBumper?.active) {
      const br = S * 0.068 + (snap.centerBumper.pulse || 0) * 10;
      CINE.drawGroundedShadow(g, cx, cy + br * 0.72, br * 0.95, br * 0.42, 0.34);
      g.save();
      g.fillStyle = snap.centerBumper.pulse > 0.2 ? '#FFFFFF' : PALETTE.yellow;
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath(); g.arc(cx, cy, br, 0, Math.PI * 2); g.fill(); g.stroke();
      SCENES.drawCelText(g, '⭐', cx, cy + 2, 20, INK);
      g.restore();
    }

    for (const imp of snap.impacts || []) {
      const prog = Math.max(0, 1 - imp.t / 0.34);
      g.save();
      g.strokeStyle = imp.color || '#FFFFFF';
      g.lineWidth = 6 * (1 - prog);
      g.beginPath(); g.arc(sx(imp.x), sy(imp.y), 12 + prog * 46, 0, Math.PI * 2); g.stroke();
      g.restore();
    }

    for (const p of snap.players || []) {
      if (!p.alive) continue;
      const px = sx(p.x);
      const py = sy(p.y);
      const ballR = Math.min(32, S * 0.072);
      const sq = p.squash || 0;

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
      CINE.drawGroundedShadow(g, 0, ballR * 0.72, ballR * 1.0, ballR * 0.42, 0.34);
      g.fillStyle = p.ballColor || PALETTE.tangerine;
      g.strokeStyle = p.id === myPlayerId ? PALETTE.yellow : INK;
      g.lineWidth = p.id === myPlayerId ? 5 : 4;
      g.beginPath(); g.arc(0, 0, ballR, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.44)';
      g.beginPath(); g.ellipse(-ballR * 0.22, -ballR * 0.24, ballR * 0.38, ballR * 0.22, -0.5, 0, Math.PI * 2); g.fill();
      g.restore();

      const wob = p.edgeWarn ? Math.sin(t * 28) * 0.25 : p.stun ? Math.sin(t * 24) * 0.3 : 0;
      drawNamedPuppet(g, p, px, py - 12, Math.min(52, S * 0.125), t, {
        expr: p.stun ? 'shocked' : p.edgeWarn ? 'panic' : p.dashFlash ? 'hyped' : 'happy',
        rot: wob,
        dizzy: p.stun,
        shadow: false,
        ringColor: p.dashFlash ? PALETTE.cyan : null,
        isMe: p.id === myPlayerId,
        subLabel: p.edgeWarn ? '⚠️ EDGE!' : p.roundWins > 0 ? '👑'.repeat(p.roundWins) : '',
      });
    }

    // Timber Island Signpost Header
    g.save();
    g.fillStyle = '#4A240E';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(w * 0.5 - 124, 6, 248, 30, 10); g.fill(); g.stroke();
    SCENES.drawCelText(g, `RD ${snap.roundNum || 1}/${snap.totalRounds || 3} • ${snap.themeName || 'ISLAND'}`, w * 0.5, 22, 12.5, PALETTE.yellow);
    g.restore();

    if (snap.subPhase === 'round_over') {
      g.save();
      g.fillStyle = 'rgba(255,255,255,0.92)';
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
  // 3. HEX-STOMP ISLAND!! (Isometric Diorama: Tall Extruded Lagoon Stone Columns + Pier!)
  // ===========================================================================
  if (kind === 'hex-drop-panic') {
    const safe = snap.hexes?.[snap.safeHex];
    const hexR = S * 0.134;
    const sinkP = snap.sinkProgress || 0;

    // Sparkling sunlit tropical turquoise lagoon with underwater caustic shimmer!
    g.save();
    const water = g.createLinearGradient(0, 0, 0, h);
    water.addColorStop(0, '#0284C7');
    water.addColorStop(0.45, '#06B6D4');
    water.addColorStop(1, '#0891B2');
    g.fillStyle = water;
    g.fillRect(0, 0, w, h);

    // Subtle sunlit underwater sandy reef patches + swimming lagoon fish + animated wave crests!
    g.fillStyle = 'rgba(103, 232, 249, 0.24)';
    g.beginPath(); g.ellipse(w * 0.5, h * 0.52, S * 0.56, S * 0.46, 0, 0, Math.PI * 2); g.fill();
    for (let f = 0; f < 4; f++) {
      const fx = ((f * 135 + t * (26 + f * 5)) % (w + 60)) - 30;
      const fy = (f < 2 ? Math.max(66, box.top - 36 + f * 24) : Math.min(h - 90, box.top + S + 44 + (f - 2) * 28));
      g.save();
      g.translate(fx, fy);
      g.fillStyle = 'rgba(12, 74, 110, 0.32)';
      g.beginPath(); g.ellipse(0, 0, 12, 5, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(-10, 0); g.lineTo(-19, -5); g.lineTo(-19, 5); g.closePath(); g.fill();
      g.restore();
    }
    g.strokeStyle = 'rgba(255,255,255,0.34)';
    g.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const rx = ((i * 113 + t * 18) % (w + 60)) - 30;
      const ry = (i * 73) % h;
      g.beginPath(); g.ellipse(rx, ry, 28 + (i % 3) * 10, 8, 0, 0, Math.PI * 2); g.stroke();
    }

    // Tropical sandy cove corners + swaying palm fronds framing top-right & bottom-left!
    for (const [cxp, cyp, dir] of [[w + 16, Math.max(54, box.top - 48), -1], [-16, Math.min(h - 54, box.top + S + 92), 1]]) {
      g.save();
      g.translate(cxp, cyp);
      // White foaming surf ring around sandbar
      g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      g.lineWidth = 5;
      g.beginPath(); g.ellipse(0, 0, 74 + Math.sin(t * 3 + dir) * 3, 46, 0, 0, Math.PI * 2); g.stroke();
      // Warm golden island sandbar
      g.fillStyle = '#FDE68A';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath(); g.ellipse(0, 0, 62, 36, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      // Swaying lush emerald palm fronds overhanging the lagoon
      for (let lf = 0; lf < 4; lf++) {
        const ang = (dir < 0 ? Math.PI * 0.72 : -Math.PI * 0.22) + (lf - 1.5) * 0.38 + Math.sin(t * 2.4 + lf) * 0.05;
        g.save();
        g.rotate(ang);
        g.fillStyle = lf % 2 === 0 ? '#16A34A' : '#22C55E';
        g.strokeStyle = INK;
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(32, -16, 66, -2);
        g.quadraticCurveTo(34, 12, 0, 0);
        g.closePath();
        g.fill(); g.stroke();
        g.restore();
      }
      g.restore();
    }
    g.restore();

    // Alfonso physically on a 3D wooden lagoon pier/raft waving the semaphore flag!
    if (safe) {
      const compact = w < 460;
      const raftX = compact ? 52 : Math.max(62, box.left - 8);
      const raftY = Math.max(54, box.top - (compact ? 6 : 12)) + Math.sin(t * 3.8) * 2.5;
      const sc = compact ? 0.8 : 0.92;
      g.save();
      g.translate(raftX, raftY);
      g.scale(sc, sc);
      // Water ripple around wooden raft
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.lineWidth = 2.5;
      g.beginPath(); g.ellipse(0, 18, 42 + Math.sin(t * 5) * 3, 12, 0, 0, Math.PI * 2); g.stroke();
      // 3D lashed cedar log raft
      g.fillStyle = '#78350F';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath(); g.roundRect(-36, 12, 72, 14, 7); g.fill(); g.stroke();
      g.fillStyle = '#B45309';
      g.beginPath(); g.roundRect(-36, 6, 72, 12, 6); g.fill(); g.stroke();

      const wave = Math.sin(t * (snap.isFakeout ? 22 : 9)) * 0.16;
      g.save();
      g.translate(18, 8);
      g.rotate(wave);
      g.strokeStyle = INK;
      g.lineWidth = 4.5;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -40); g.stroke();
      g.fillStyle = safe.color;
      g.lineWidth = 3;
      g.beginPath(); g.roundRect(0, -42, 42, 26, 5); g.fill(); g.stroke();
      SCENES.drawCelText(g, safe.emoji, 21, -28, 15, INK);
      g.restore();

      drawCastPuppet(g, 'alpaca', snap.isFakeout ? 'smug' : 'hyped', -6, -6, 44, {
        sticker: false,
        rot: snap.isFakeout ? Math.sin(t * 16) * 0.14 : 0,
      });
      g.restore();
      if (snap.isFakeout) {
        SCENES.drawComicPill(g, '😈 FAKE?!', raftX + 18, raftY - 34, PALETTE.magenta, PALETTE.cream, 9.5, -0.08);
      }
    }

    // Sort hexes back-to-front by Y so tall 3D stone pillars overlap naturally!
    const sortedHexes = [...(snap.hexes || [])].sort((a, b) => a.y - b.y);
    for (const hx of sortedHexes) {
      const isSafe = hx.id === snap.safeHex;
      const isShaking = snap.subPhase === 'shake' && !isSafe;
      const isDropping = (snap.subPhase === 'drop' || snap.subPhase === 'rise') && !isSafe;
      const dropY = isDropping ? sinkP * S * 0.24 : 0;
      const shakeX = isShaking ? Math.sin(t * 58 + hx.id) * 5 : 0;
      const px = sx(hx.x) + shakeX;
      const py = sy(hx.y) + dropY;
      const alpha = isDropping ? Math.max(0.18, 1 - sinkP * 0.8) : 1;
      const pillarH = 32;

      // White foaming water collar around column waterline!
      g.save();
      g.strokeStyle = isDropping ? `rgba(255,255,255,${(1 - sinkP * 0.65).toFixed(2)})` : 'rgba(255,255,255,0.48)';
      g.lineWidth = isDropping ? 5.5 : 3.5;
      g.beginPath();
      g.ellipse(sx(hx.x), sy(hx.y) + pillarH * 0.88, hexR * (isDropping ? 0.96 + sinkP * 0.45 : 0.96), hexR * 0.56, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();

      g.save();
      g.globalAlpha = alpha;
      // Tall 3D Extruded Stone Column Shaft (left, center, right shaded stone faces!)
      const verts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        verts.push([px + Math.cos(a) * hexR, py + Math.sin(a) * hexR]);
      }
      // Front 3 visible stone column faces: (0->1), (1->2), (2->3)
      const faceCols = ['#0E4D64', '#164E63', '#0B3B4C'];
      for (let f = 0; f < 3; f++) {
        const [xA, yA] = verts[f];
        const [xB, yB] = verts[f + 1];
        g.fillStyle = faceCols[f];
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(xA, yA); g.lineTo(xB, yB);
        g.lineTo(xB, yB + pillarH); g.lineTo(xA, yA + pillarH);
        g.closePath();
        g.fill(); g.stroke();
      }

      // Colored Mosaic Hex Pillar Cap!
      g.fillStyle = hx.color;
      g.strokeStyle = isSafe ? '#FFFFFF' : isShaking ? PALETTE.magenta : INK;
      g.lineWidth = isSafe ? 6 : 4;
      drawHexPath(g, px, py, hexR);
      g.fill(); g.stroke();

      // Inner carved stone bevel rim
      g.strokeStyle = 'rgba(255, 255, 255, 0.38)';
      g.lineWidth = 2.5;
      drawHexPath(g, px, py, hexR * 0.78);
      g.stroke();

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
      g.beginPath(); g.arc(sx(rp.x), sy(rp.y), 14 + prog * 48, 0, Math.PI * 2); g.stroke();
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
          g.strokeStyle = `rgba(255,255,255,${Math.max(0, 1 - ft).toFixed(2)})`;
          g.lineWidth = 4.5;
          g.beginPath(); g.ellipse(px, py + 12, 16 + ft * 44, 8 + ft * 18, 0, 0, Math.PI * 2); g.stroke();
          g.globalAlpha = Math.max(0, 1 - ft * 0.85);
          drawCastPuppet(g, p.castId, 'shocked', px, py + ft * 60, S * 0.11, { sticker: false, rot: ft * 6 });
          g.restore();
        }
        continue;
      }
      CINE.drawGroundedShadow(g, px, py + 14, Math.max(10, 20 - lift * 0.18), 8, 0.32);
      drawNamedPuppet(g, p, px, py - lift - 4, Math.min(52, S * 0.13), t, {
        expr: p.stun ? 'shocked' : p.hopZ > 0.04 ? 'hyped' : 'happy',
        dizzy: p.stun,
        shadow: false,
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        isMe: p.id === myPlayerId,
      });
    }

    if (safe) {
      g.save();
      g.fillStyle = '#0F172A';
      g.strokeStyle = safe.color;
      g.lineWidth = 3.5;
      g.beginPath(); g.roundRect(w * 0.5 - 132, 6, 264, 30, 10); g.fill(); g.stroke();
      const label = snap.subPhase === 'shake'
        ? `⚠️ LOCKED: ${safe.emoji} ${safe.name}!!`
        : snap.subPhase === 'drop'
          ? `💦 ${safe.emoji} ${safe.name} SAFE!!`
          : `🚩 STOMP: ${safe.emoji} ${safe.name}!!`;
      SCENES.drawCelText(g, label, w * 0.5, 22, 12.5, safe.color);
      g.restore();
    }
    return;
  }

  // ===========================================================================
  // 4. BANK-SHOT TANKS!! (Isometric Diorama: Wooden-Rimmed Toybox Playmat + 3D Crates!)
  // ===========================================================================
  if (kind === 'shell-shocked-studio') {
    const inset = (snap.wallInset || 0.05) * S;

    // Warm sunlit hardwood playroom floor planks surrounding the wooden toybox arena!
    g.save();
    g.fillStyle = '#A16207';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(69, 26, 3, 0.25)';
    g.lineWidth = 2.5;
    for (let py = 0; py < h; py += 28) {
      g.beginPath(); g.moveTo(0, py); g.lineTo(w, py); g.stroke();
    }

    // Playroom diorama props scattered on the hardwood floor margins above & below the toybox!
    const topBandY = Math.max(76, box.top - 52);
    const botBandY = Math.min(h - 92, box.top + S + 68);
    // Chunky 3D Wooden Alphabet Blocks ("A" top-left, "B" bottom-right)
    for (const [bx, by, rot, col, ch] of [
      [w * 0.14, topBandY, -0.18, '#EF4444', 'A'],
      [w * 0.86, botBandY, 0.22, '#3B82F6', 'B'],
    ]) {
      g.save();
      g.translate(bx, by);
      g.rotate(rot);
      g.fillStyle = 'rgba(20, 12, 6, 0.34)';
      g.beginPath(); g.roundRect(-17, -11, 36, 36, 5); g.fill();
      g.fillStyle = '#B45309';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.roundRect(-18, -14, 36, 36, 5); g.fill(); g.stroke();
      g.fillStyle = '#FEF3C7';
      g.beginPath(); g.roundRect(-18, -18, 36, 34, 5); g.fill(); g.stroke();
      g.strokeStyle = col;
      g.lineWidth = 3;
      g.strokeRect(-13, -13, 26, 24);
      SCENES.drawCelText(g, ch, 0, 1, 16, col);
      g.restore();
    }
    // Bright Magenta Wax Crayon resting on the top-right wood planks!
    g.save();
    g.translate(w * 0.80, topBandY + 6);
    g.rotate(-0.24);
    g.fillStyle = 'rgba(20, 12, 6, 0.30)';
    g.fillRect(-34, 5, 72, 12);
    g.fillStyle = '#EC4899';
    g.strokeStyle = INK;
    g.lineWidth = 2.8;
    g.beginPath(); g.roundRect(-34, -6, 54, 15, 3); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(20, -6); g.lineTo(36, 1.5); g.lineTo(20, 9); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#1E293B';
    g.fillRect(-24, -6, 6, 15);
    g.fillRect(6, -6, 6, 15);
    g.restore();
    // Glossy Glass Marbles along bottom-left hardwood planks!
    for (const [mx, my, mr, mc] of [
      [w * 0.14, botBandY - 4, 11, '#06B6D4'],
      [w * 0.24, botBandY + 10, 9.5, '#FACC15'],
      [w * 0.34, botBandY - 8, 8.5, '#22C55E'],
    ]) {
      CINE.drawGroundedShadow(g, mx + 2, my + mr * 0.8, mr, mr * 0.42, 0.34);
      g.fillStyle = mc;
      g.strokeStyle = INK;
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.72)';
      g.beginPath(); g.arc(mx - mr * 0.3, my - mr * 0.3, mr * 0.3, 0, Math.PI * 2); g.fill();
    }

    // Cast drop shadow of the raised wooden toybox frame onto the playroom floor
    g.fillStyle = 'rgba(20, 12, 6, 0.36)';
    g.beginPath(); g.roundRect(box.left - 10, box.top - 4, S + 20, S + 28, 16); g.fill();

    // Thick 3D Extruded Natural-Wood Toybox Perimeter Wall!
    g.fillStyle = '#78350F';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath(); g.roundRect(box.left - 12, box.top - 12, S + 24, S + 34, 16); g.fill(); g.stroke();
    g.fillStyle = '#D97706';
    g.beginPath(); g.roundRect(box.left - 12, box.top - 12, S + 24, S + 24, 14); g.fill(); g.stroke();

    // Checkered bright toybox grass playmat inside the wooden rim!
    const tiles = 8;
    const cell = S / tiles;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? '#86EFAC' : '#4ADE80';
        g.fillRect(box.left + c * cell, box.top + r * cell, cell + 0.5, cell + 0.5);
      }
    }
    // Inner wall recessed drop shadow along top & left toybox walls (instant 3D depth!)
    g.fillStyle = 'rgba(15, 23, 42, 0.18)';
    g.fillRect(box.left, box.top, S, 10);
    g.fillRect(box.left, box.top, 8, S);

    // Brass corner toybox rivets
    for (const [rx, ry] of [
      [box.left - 6, box.top - 6], [box.left + S + 6, box.top - 6],
      [box.left - 6, box.top + S + 6], [box.left + S + 6, box.top + S + 6],
    ]) {
      g.fillStyle = '#FACC15';
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath(); g.arc(rx, ry, 4.5, 0, Math.PI * 2); g.fill(); g.stroke();
    }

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
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.strokeRect(box.left, box.top, S, S);
    }
    g.restore();

    // 3D Extruded Wooden Toybox Crates with grounded drop shadows & front depth skirts!
    for (const cr of snap.crates || []) {
      const cx = sx(cr.x);
      const cy = sy(cr.y);
      const cw = cr.w * S;
      const ch = cr.h * S;
      const cracked = cr.hp === 1;
      const skirt = 12;
      g.save();
      // Ground shadow
      g.fillStyle = 'rgba(15, 23, 42, 0.28)';
      g.beginPath(); g.roundRect(cx + 5, cy + 8, cw, ch + skirt - 2, 8); g.fill();
      // 3D front dark wood face skirt
      g.fillStyle = '#92400E';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath(); g.roundRect(cx, cy + 4, cw, ch + skirt - 4, 8); g.fill(); g.stroke();
      // Top crate deck lid
      g.fillStyle = cracked ? '#D97706' : '#F59E0B';
      g.beginPath(); g.roundRect(cx, cy, cw, ch, 8); g.fill(); g.stroke();
      g.fillStyle = cracked ? '#FCD34D' : '#FEF3C7';
      g.fillRect(cx + 6, cy + 6, cw - 12, ch - 12);
      g.strokeStyle = '#B45309';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx + 7, cy + 7); g.lineTo(cx + cw - 7, cy + ch - 7);
      g.moveTo(cx + cw - 7, cy + 7); g.lineTo(cx + 7, cy + ch - 7);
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

    if (snap.megaPickup) {
      const mx = sx(snap.megaPickup.x);
      const my = sy(snap.megaPickup.y);
      const pulse = 1 + Math.sin(t * 10) * 0.12;
      CINE.drawGroundedShadow(g, mx, my + 18, 18, 7, 0.3);
      g.save();
      g.fillStyle = 'rgba(255,46,136,0.34)';
      g.beginPath(); g.arc(mx, my, 24 * pulse, 0, Math.PI * 2); g.fill();
      g.fillStyle = PALETTE.yellow;
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath(); g.arc(mx, my, 15, 0, Math.PI * 2); g.fill(); g.stroke();
      SCENES.drawCelText(g, '💥', mx, my + 2, 16, INK);
      SCENES.drawComicPill(g, 'MEGA!', mx, my - 24, PALETTE.magenta, PALETTE.cream, 9.5);
      g.restore();
    }

    for (const s of snap.shells || []) {
      const r = s.mega ? 16 : s.bank ? 12.5 : 10;
      const shX = sx(s.x);
      const shY = sy(s.y);
      CINE.drawGroundedShadow(g, shX, shY + 10, r * 0.9, r * 0.4, 0.26);
      g.save();
      g.fillStyle = s.mega ? '#EF4444' : s.bank ? PALETTE.magenta : PALETTE.yellow;
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath(); g.arc(shX, shY, r, 0, Math.PI * 2); g.fill(); g.stroke();
      if (s.bank || s.mega) {
        g.strokeStyle = s.mega ? PALETTE.yellow : '#FFFFFF';
        g.lineWidth = 2.5;
        g.beginPath(); g.arc(shX, shY, r + 4, 0, Math.PI * 2); g.stroke();
      }
      g.restore();
    }

    for (const p of snap.players || []) {
      const px = sx(p.x);
      const py = sy(p.y);
      if (!p.alive) {
        g.save();
        g.globalAlpha = 0.72;
        g.fillStyle = '#475569';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(px - 18, py - 10, 36, 22, 6); g.fill(); g.stroke();
        const puffY = ((t * 24) % 22);
        g.fillStyle = 'rgba(226,232,240,0.85)';
        g.beginPath(); g.arc(px + Math.sin(t * 5) * 4, py - 14 - puffY, 7 + puffY * 0.2, 0, Math.PI * 2); g.fill();
        SCENES.drawCelText(g, '💨 KO', px, py + 4, 10, '#FFFFFF');
        g.restore();
        continue;
      }
      const lift = (p.hopZ || 0) * S;
      const cdFrac = p.fireCdFrac || 0;
      CINE.drawGroundedShadow(g, px, py + 18, Math.max(14, 26 - lift * 0.22), Math.max(6, 11 - lift * 0.1), 0.34);
      g.save();
      g.translate(px, py - lift + 6);
      g.rotate(p.ang || 0);
      // Heavy chunked rubber toy-tank treads
      g.fillStyle = '#1E293B';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(-23, -20, 44, 11, 4);
      g.roundRect(-23, 9, 44, 11, 4);
      g.fill(); g.stroke();
      // Beveled armored toy hull
      g.fillStyle = p.megaReady ? PALETTE.yellow : (p.color || PALETTE.cyan);
      g.beginPath(); g.roundRect(-18, -13, 34, 26, 7); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.fillRect(-13, -9, 24, 6);
      // Chunky turret cannon barrel
      g.fillStyle = p.megaReady ? PALETTE.magenta : (p.color || PALETTE.cyan);
      g.fillRect(6, -6.5, S * 0.078, 13);
      g.strokeRect(6, -6.5, S * 0.078, 13);
      if (cdFrac > 0.72) {
        const puff = (1 - cdFrac) / 0.28;
        g.globalAlpha = Math.max(0, 1 - puff);
        g.fillStyle = '#FFFFFF';
        g.beginPath(); g.arc(10 + S * 0.078 + puff * 16, 0, 8 + puff * 10, 0, Math.PI * 2); g.fill();
      }
      g.restore();

      drawNamedPuppet(g, p, px, py - lift - 8, Math.min(48, S * 0.12), t, {
        expr: p.hitFlash ? 'shocked' : p.hp === 1 ? 'panic' : p.megaReady ? 'hyped' : 'smug',
        shadow: false,
        ringColor: p.megaReady ? PALETTE.magenta : null,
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

    // Wooden Toybox Plaque Header
    g.save();
    g.fillStyle = snap.suddenDeath ? '#991B1B' : '#451A03';
    g.strokeStyle = snap.suddenDeath ? PALETTE.yellow : '#F59E0B';
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(w * 0.5 - 134, 6, 268, 30, 10); g.fill(); g.stroke();
    SCENES.drawCelText(g, snap.suddenDeath ? '⚠️ SUDDEN DEATH — BANK KO!' : '🎯 TOYBOX TANKS — BANK SHOT!', w * 0.5, 22, 12, PALETTE.yellow);
    g.restore();
    return;
  }

  // ===========================================================================
  // 5. SNOWBALL BOWL!! (Isometric Diorama: 3/4 Alpine Ice-Cap Mesa Over Pine Valleys!)
  // ===========================================================================
  if (kind === 'snowball-ramen') {
    const cx = box.cx;
    const cy = box.cy;
    const r = (snap.radius || 0.42) * S;

    drawSkyWithClouds(g, w, h, t, '#2563EB', '#BAE6FD');

    // Distant jagged snow-capped Alpine peaks + snowy lower foothills!
    g.save();
    g.fillStyle = '#64748B';
    g.beginPath();
    g.moveTo(0, h * 0.42); g.lineTo(w * 0.18, h * 0.16); g.lineTo(w * 0.36, h * 0.38);
    g.lineTo(w * 0.68, h * 0.14); g.lineTo(w * 0.88, h * 0.36); g.lineTo(w, h * 0.24);
    g.lineTo(w, h); g.lineTo(0, h);
    g.closePath();
    g.fill();
    g.fillStyle = '#E0F2FE';
    g.beginPath(); g.moveTo(w * 0.18, h * 0.16); g.lineTo(w * 0.24, h * 0.25); g.lineTo(w * 0.12, h * 0.25); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(w * 0.68, h * 0.14); g.lineTo(w * 0.76, h * 0.24); g.lineTo(w * 0.60, h * 0.24); g.closePath(); g.fill();
    // Rolling snowy alpine valley foothills below the floating glacial mesa
    g.fillStyle = '#94A3B8';
    g.beginPath();
    g.moveTo(0, h * 0.78);
    g.quadraticCurveTo(w * 0.28, h * 0.70, w * 0.56, h * 0.79);
    g.quadraticCurveTo(w * 0.82, h * 0.71, w, h * 0.77);
    g.lineTo(w, h); g.lineTo(0, h);
    g.closePath();
    g.fill();
    g.fillStyle = '#E2E8F0';
    g.beginPath();
    g.moveTo(0, h * 0.86);
    g.quadraticCurveTo(w * 0.34, h * 0.80, w * 0.68, h * 0.88);
    g.quadraticCurveTo(w * 0.88, h * 0.82, w, h * 0.86);
    g.lineTo(w, h); g.lineTo(0, h);
    g.closePath();
    g.fill();
    g.restore();

    // Tumbling cliff-fall stars plunging into the alpine valley BEHIND the summit!
    for (const p of snap.players || []) {
      if (p.alive || (p.fallT || 0) >= 1.2) continue;
      const ft = p.fallT || 0;
      const sc = Math.max(0.2, 1 - ft * 0.72);
      const px = sx(p.x);
      const py = sy(p.y) + ft * 74;
      g.save();
      g.globalAlpha = Math.max(0, 1 - ft * 0.85);
      g.translate(px, py);
      g.scale(sc, sc);
      g.rotate(ft * 7.5);
      drawCastPuppet(g, p.castId, 'shocked', 0, 0, S * 0.13, { sticker: false });
      g.restore();
      if (ft < 0.7) SCENES.drawCelText(g, 'WHOAAA!! 🏔️', px, py - 20, 12, PALETTE.magenta);
    }

    // Sunlit snowy evergreen pine groves perched on ridges flanking the alpine mesa!
    const pineSpots = [
      { x: box.left + 26, y: box.top + 38, s: 0.92 },
      { x: box.left + S - 26, y: box.top + 42, s: 0.98 },
      { x: box.left + 24, y: box.top + S - 22, s: 1.05 },
      { x: box.left + S - 24, y: box.top + S - 18, s: 0.96 },
    ];
    for (const pt of pineSpots) {
      g.save();
      g.translate(pt.x, pt.y);
      g.scale(pt.s, pt.s);
      g.fillStyle = '#047857';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, -24); g.lineTo(16, 4); g.lineTo(-16, 4); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(0, -10); g.lineTo(19, 18); g.lineTo(-19, 18); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.moveTo(0, -24); g.lineTo(7, -11); g.lineTo(-7, -11); g.closePath(); g.fill();
      g.restore();
    }

    // 3D Extruded Glacial Ice-Cap Mesa Cliff Wall + Hanging Icicles visibly BELOW cy + r!
    g.save();
    // Craggy dark-granite glacial mountain underbelly extending 48–72px below the ice rim!
    g.fillStyle = '#1E293B';
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(cx - r * 0.92, cy + r * 0.30);
    g.lineTo(cx - r * 0.68, cy + r + 32);
    g.lineTo(cx - r * 0.38, cy + r + 56);
    g.lineTo(cx - r * 0.14, cy + r + 40);
    g.lineTo(cx + r * 0.08, cy + r + 72);
    g.lineTo(cx + r * 0.36, cy + r + 44);
    g.lineTo(cx + r * 0.64, cy + r + 52);
    g.lineTo(cx + r * 0.82, cy + r + 24);
    g.lineTo(cx + r * 0.92, cy + r * 0.30);
    g.closePath();
    g.fill(); g.stroke();

    // Sunlit slate facet highlight on left glacier rock wall
    g.fillStyle = '#475569';
    g.beginPath();
    g.moveTo(cx - r * 0.54, cy + r * 0.72);
    g.lineTo(cx - r * 0.38, cy + r + 50);
    g.lineTo(cx - r * 0.14, cy + r + 36);
    g.lineTo(cx + r * 0.08, cy + r + 66);
    g.lineTo(cx - r * 0.04, cy + r * 0.86);
    g.closePath();
    g.fill();

    // Thick translucent glacial ice cliff rim
    g.fillStyle = '#38BDF8';
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.beginPath(); g.arc(cx, cy + 20, r, 0, Math.PI * 2); g.fill(); g.stroke();

    // Shimmering crystalline icicles hanging off the lower ice-cap rim!
    g.fillStyle = '#E0F2FE';
    g.strokeStyle = '#0284C7';
    g.lineWidth = 2.5;
    for (const [angDeg, len] of [[42, 22], [68, 30], [92, 26], [116, 32], [138, 22]]) {
      const a = (angDeg * Math.PI) / 180;
      const ix = cx + Math.cos(a) * (r * 0.96);
      const iy = cy + 16 + Math.sin(a) * (r * 0.96);
      g.beginPath();
      g.moveTo(ix - 7, iy); g.lineTo(ix + 7, iy); g.lineTo(ix, iy + len);
      g.closePath();
      g.fill(); g.stroke();
    }

    // Crisp glacial-blue summit rink with concentric inner snow-ring & alpine cliff boundary!
    g.fillStyle = '#BAE6FD';
    g.strokeStyle = '#0284C7';
    g.lineWidth = 7;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.stroke();

    g.fillStyle = '#E0F2FE';
    g.strokeStyle = '#7DD3FC';
    g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, r * 0.56, 0, Math.PI * 2); g.fill(); g.stroke();

    // Subtle groomed alpine bowling lane arcs & red/white ski slalom corner pennants
    g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(cx, cy, r * 0.34, 0, Math.PI * 2); g.stroke();
    for (const flgAng of [-Math.PI * 0.78, -Math.PI * 0.22]) {
      const fx = cx + Math.cos(flgAng) * (r * 0.96);
      const fy = cy + Math.sin(flgAng) * (r * 0.96);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 24); g.stroke();
      g.fillStyle = '#EF4444';
      g.beginPath(); g.moveTo(fx, fy - 24); g.lineTo(fx + 16, fy - 18 + Math.sin(t * 7 + fx) * 2); g.lineTo(fx, fy - 12); g.closePath(); g.fill(); g.stroke();
    }

    g.strokeStyle = 'rgba(239, 68, 68, 0.72)';
    g.lineWidth = 5;
    g.setLineDash([12, 10]);
    g.beginPath(); g.arc(cx, cy, r * 0.86, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    g.restore();

    for (const pin of snap.pins || []) {
      const px = sx(pin.x);
      const py = sy(pin.y);
      const wob = Math.sin(t * 5 + px) * 0.08;
      g.save();
      g.translate(px, py);
      CINE.drawGroundedShadow(g, 0, 17, 13, 5, 0.28);
      g.rotate(wob);
      g.fillStyle = '#FFFFFF';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath(); g.ellipse(0, 6, 11, 14, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#EF4444';
      g.fillRect(-7, -6, 14, 4);
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.arc(0, -11, 8, 0, Math.PI * 2); g.fill(); g.stroke();
      SCENES.drawCelText(g, '+90', 0, -25, 11.5, PALETTE.yellow);
      g.restore();
    }

    if (snap.boulder) {
      const bx = sx(snap.boulder.x);
      const by = sy(snap.boulder.y);
      const br = snap.boulder.r * S;
      CINE.drawGroundedShadow(g, bx, by + br * 0.74, br * 0.98, br * 0.36, 0.38);
      g.save();
      g.translate(bx, by);
      g.rotate(t * 7);
      g.fillStyle = '#475569';
      g.strokeStyle = '#EF4444';
      g.lineWidth = 6;
      g.beginPath(); g.arc(0, 0, br, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.arc(0, 0, br - 3, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#E2E8F0';
      g.beginPath(); g.arc(-br * 0.2, -br * 0.22, br * 0.44, 0, Math.PI * 1.35); g.fill();
      g.fillStyle = '#334155';
      g.beginPath(); g.arc(br * 0.25, br * 0.22, br * 0.24, 0, Math.PI * 2); g.fill();
      g.restore();
      SCENES.drawComicPill(g, '🏔️ AVALANCHE!!', bx, by - br - 14, PALETTE.magenta, PALETTE.cream, 11);
    }

    for (const b of snap.balls || []) {
      const bx = sx(b.x);
      const by = sy(b.y);
      const br = Math.max(12, b.r * S);
      CINE.drawGroundedShadow(g, bx, by + br * 0.75, br * 0.85, br * 0.32, 0.28);
      g.save();
      g.fillStyle = '#FFFFFF';
      g.strokeStyle = INK;
      g.lineWidth = 6.5;
      g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = b.color || '#0284C7';
      g.lineWidth = 3.5;
      g.beginPath(); g.arc(bx, by, br - 1, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#BAE6FD';
      g.beginPath(); g.arc(bx - br * 0.28, by - br * 0.25, br * 0.24, 0, Math.PI * 2); g.fill();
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
        g.beginPath(); g.arc(px, py + 12, 24 + Math.sin(t * 20) * 4, 0, Math.PI * 2); g.stroke();
        g.restore();
      }

      if (ch > 0.06) {
        g.save();
        g.strokeStyle = ch > 0.72 ? PALETTE.magenta : '#0284C7';
        g.lineWidth = 4.5;
        g.beginPath(); g.arc(px, py, 24 + ch * 22, 0, Math.PI * 2); g.stroke();
        const mr = (0.026 + ch * 0.048) * S;
        const mx = px + Math.cos(p.ang || 0) * (24 + mr);
        const my = py + Math.sin(p.ang || 0) * (24 + mr);
        g.fillStyle = '#FFFFFF';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();
      }
      CINE.drawGroundedShadow(g, px, py + 14, Math.max(10, 20 - lift * 0.18), 8, 0.3);
      drawNamedPuppet(g, p, px, py - lift - 4, Math.min(52, S * 0.13), t, {
        expr: p.stun ? 'shocked' : ch > 0.5 ? 'hyped' : 'happy',
        dizzy: p.stun,
        shadow: false,
        ringColor: isMe ? PALETTE.yellow : null,
        isMe,
      });
    }

    // Alpine Chalet Timber Sign Header
    g.save();
    g.fillStyle = snap.avalancheWarn ? '#991B1B' : '#0F172A';
    g.strokeStyle = snap.avalancheWarn ? PALETTE.yellow : '#38BDF8';
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(w * 0.5 - 134, 6, 268, 30, 10); g.fill(); g.stroke();
    SCENES.drawCelText(g, snap.avalancheWarn ? '⚠️ AVALANCHE! HOP TO DODGE!' : '⛄ ALPINE BOWL • +90 PINS!', w * 0.5, 22, 12, PALETTE.yellow);
    g.restore();
    return;
  }

  // ===========================================================================
  // 6. PASS THE HOT BOMB!! (Isometric Diorama: 3D Carnival Plaza + Booth Awnings + 3D Bumpers!)
  // ===========================================================================
  if (kind === 'bomb-roulette') {
    const fuseFrac = Math.max(0, (snap.fuse || 0) / Math.max(1, snap.maxFuse || 7));
    // Warm sunlit Carnival Midway plaza surround + distant tent silhouettes & cobbles!
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#F59E0B');
    bg.addColorStop(0.45, '#FDE68A');
    bg.addColorStop(1, '#FB923C');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Subtle carnival midway cobble arcs on top & bottom margins
    g.strokeStyle = 'rgba(180, 83, 9, 0.22)';
    g.lineWidth = 2;
    for (let cy = 44; cy < h; cy += 26) {
      g.beginPath(); g.moveTo(0, cy); g.lineTo(w, cy); g.stroke();
    }

    // Sunny Carnival Skyline: Distant Ferris Wheel silhouette (left) + Peaked Big-Top Tent (right) above awning!
    const awnY = Math.max(40, box.top - 52);
    const awnH = Math.max(24, box.top - awnY - 6);
    // Ferris wheel silhouette on upper-left skyline
    const fwX = w * 0.18;
    const fwY = awnY - 8;
    const fwR = Math.max(24, Math.min(36, awnY - 40));
    g.save();
    g.strokeStyle = 'rgba(180, 83, 9, 0.45)';
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(fwX, fwY, fwR, 0, Math.PI * 2); g.stroke();
    for (let sp = 0; sp < 8; sp++) {
      const a = t * 0.4 + (sp * Math.PI) / 4;
      g.beginPath(); g.moveTo(fwX, fwY); g.lineTo(fwX + Math.cos(a) * fwR, fwY + Math.sin(a) * fwR); g.stroke();
    }
    // Peaked Striped Big-Top Carnival Tent on upper-right skyline
    const tentX = w * 0.78;
    g.fillStyle = '#EA580C';
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(tentX - 46, awnY + 4); g.quadraticCurveTo(tentX - 14, awnY - 12, tentX, awnY - 38);
    g.quadraticCurveTo(tentX + 14, awnY - 12, tentX + 46, awnY + 4);
    g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = '#FEF3C7';
    g.beginPath(); g.moveTo(tentX - 18, awnY + 4); g.lineTo(tentX, awnY - 38); g.lineTo(tentX + 18, awnY + 4); g.closePath(); g.fill(); g.stroke();
    // Fluttering yellow tent peak pennant
    g.fillStyle = PALETTE.yellow;
    g.beginPath(); g.moveTo(tentX, awnY - 38); g.lineTo(tentX + 16, awnY - 42 + Math.sin(t * 7) * 2); g.lineTo(tentX, awnY - 47); g.closePath(); g.fill(); g.stroke();
    g.restore();

    // Striped Red-and-Cream Carnival Booth Awning across top of plaza!
    const stripeCount = 12;
    const stripeW = w / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      g.fillStyle = i % 2 === 0 ? '#DC2626' : '#FFFBEB';
      g.strokeStyle = INK;
      g.lineWidth = 2.5;
      g.beginPath();
      g.rect(i * stripeW, awnY, stripeW, awnH);
      g.fill(); g.stroke();
      // Scalloped valance fringe along awning hem
      g.beginPath();
      g.arc((i + 0.5) * stripeW, awnY + awnH, stripeW * 0.5, 0, Math.PI);
      g.fill(); g.stroke();
    }

    // Foreground Carnival Midway Festoon String Lights with warm radial glow halos!
    const festY = Math.min(h - 68, box.top + S + 44);
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-6, festY - 12);
    g.quadraticCurveTo(w * 0.5, festY + 18, w + 6, festY - 12);
    g.stroke();
    const festCols = ['#FEF08A', '#38BDF8', '#FF2E88', '#4ADE80', '#FB923C'];
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9;
      const lx = u * w;
      const ly = (1 - u) * (1 - u) * (festY - 12) + 2 * (1 - u) * u * (festY + 18) + u * u * (festY - 12) + 7;
      const glow = g.createRadialGradient(lx, ly, 2, lx, ly, 16);
      glow.addColorStop(0, 'rgba(255, 251, 200, 0.55)');
      glow.addColorStop(1, 'rgba(255, 251, 200, 0)');
      g.fillStyle = glow;
      g.beginPath(); g.arc(lx, ly, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = festCols[i % festCols.length];
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath(); g.arc(lx, ly, 6.5, 0, Math.PI * 2); g.fill(); g.stroke();
    }

    // Cast ground shadow + 3D Extruded Terracotta Stone Courtyard Platform!
    g.fillStyle = 'rgba(69, 26, 3, 0.34)';
    g.beginPath(); g.roundRect(box.left - 8, box.top + 8, S + 16, S + 20, 14); g.fill();
    g.fillStyle = '#9A3412';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath(); g.roundRect(box.left - 8, box.top - 6, S + 16, S + 24, 14); g.fill(); g.stroke();
    g.fillStyle = '#EA580C';
    g.beginPath(); g.roundRect(box.left - 8, box.top - 8, S + 16, S + 16, 12); g.fill(); g.stroke();

    // Warm cream & peach travertine tiled square courtyard!
    const tiles = 6;
    const cell = S / tiles;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? '#FFF7ED' : '#FFEDD5';
        g.fillRect(box.left + c * cell, box.top + r * cell, cell + 0.5, cell + 0.5);
      }
    }
    // Recessed inner curb shadow along top & left of courtyard
    g.fillStyle = 'rgba(124, 45, 18, 0.16)';
    g.fillRect(box.left, box.top, S, 9);
    g.fillRect(box.left, box.top, 7, S);
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.strokeRect(box.left, box.top, S, S);

    // Colorful triangular carnival bunting strung across top of courtyard!
    const bCols = [PALETTE.magenta, PALETTE.cyan, PALETTE.yellow, PALETTE.mint, '#F97316'];
    const segs = 10;
    const segW = S / segs;
    for (let i = 0; i < segs; i++) {
      const bx0 = box.left + i * segW;
      const sway = Math.sin(t * 5 + i * 0.7) * 2.5;
      g.fillStyle = bCols[i % bCols.length];
      g.strokeStyle = INK;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(bx0, box.top);
      g.lineTo(bx0 + segW, box.top);
      g.lineTo(bx0 + segW * 0.5, box.top + 16 + sway);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.restore();

    // 4 Chunky 3D Extruded Cylindrical Red-and-White Carnival Bumpers!
    for (const b of snap.bumpers || []) {
      const bx = sx(b.x);
      const by = sy(b.y);
      const br = b.r * S;
      CINE.drawGroundedShadow(g, bx + 2, by + 13, br * 1.05, br * 0.58, 0.34);
      g.save();
      // 3D cylindrical base skirt
      g.fillStyle = '#991B1B';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath(); g.arc(bx, by + 8, br, 0, Math.PI * 2); g.fill(); g.stroke();
      // Glossy top bullseye cap
      g.fillStyle = '#EF4444';
      g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.arc(bx, by, br * 0.56, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#FACC15';
      g.strokeStyle = INK;
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(bx, by, br * 0.24, 0, Math.PI * 2); g.fill(); g.stroke();
      g.restore();
    }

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
        // Fiery heat-haze warning glow beneath bomb carrier
        const heat = g.createRadialGradient(px, py, 6, px, py, S * 0.14 * pulse);
        heat.addColorStop(0, 'rgba(239, 68, 68, 0.42)');
        heat.addColorStop(1, 'rgba(249, 115, 22, 0)');
        g.fillStyle = heat;
        g.beginPath(); g.arc(px, py, S * 0.14 * pulse, 0, Math.PI * 2); g.fill();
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
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.beginPath();
        g.arc(bx - br * 0.32, by - br * 0.3, br * 0.28, 0, Math.PI * 2);
        g.fill();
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

    // Illuminated Carnival Marquee Plaque Header!
    const holder = (snap.players || []).find((p) => p.id === snap.holderId);
    g.save();
    g.fillStyle = fuseFrac < 0.35 ? '#991B1B' : '#3B0764';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(w * 0.5 - 144, 6, 288, 30, 10); g.fill(); g.stroke();
    SCENES.drawCelText(
      g,
      snap.subPhase === 'boom'
        ? '💥 ACHOO-BOOM!!'
        : `💣 HOT BOMB: ${holder ? holder.name.slice(0, 8) : ''} (${(snap.fuse || 0).toFixed(1)}s)`,
      w * 0.5,
      22,
      12,
      PALETTE.yellow
    );
    g.restore();
    return;
  }

  // ===========================================================================
  // 7. CROWN THIEF!! (Isometric Diorama: 3/4 Royal Castle Courtyard + Battlements + 3D Toadstools!)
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
      g.fillStyle = '#FF2E88';
      g.beginPath(); g.arc(0, 1, 3.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1DE9E9';
      g.beginPath(); g.arc(-10, 2, 2.8, 0, Math.PI * 2); g.arc(10, 2, 2.8, 0, Math.PI * 2); g.fill();
      g.restore();
    };

    // Sunlit Emerald Royal Palace Gardens + Castle Turrets above & Manicured Hedges below!
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0EA5E9');
    bg.addColorStop(0.26, '#7DD3FC');
    bg.addColorStop(0.28, '#16A34A');
    bg.addColorStop(1, '#15803D');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Royal Castle Stone Curtain Wall, Arched Gate & Flanking Blue-Roof Turrets cleanly below score strip!
    const wallBot = box.top - 4;
    const wallTop = Math.max(66, wallBot - 44);
    // Connecting crenellated stone castle wall
    g.fillStyle = '#CBD5E1';
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.fillRect(w * 0.14, wallTop + 12, w * 0.72, wallBot - wallTop - 10);
    g.strokeRect(w * 0.14, wallTop + 12, w * 0.72, wallBot - wallTop - 10);
    for (let mx = w * 0.22; mx < w * 0.78; mx += 22) {
      g.fillRect(mx, wallTop + 4, 13, 10);
      g.strokeRect(mx, wallTop + 4, 13, 10);
    }
    // Royal wooden arched castle gate in center of back wall
    g.fillStyle = '#78350F';
    g.beginPath();
    g.arc(w * 0.5, wallBot - 16, 18, Math.PI, 0);
    g.lineTo(w * 0.5 + 18, wallBot);
    g.lineTo(w * 0.5 - 18, wallBot);
    g.closePath();
    g.fill(); g.stroke();
    // Flanking stone castle turrets with blue roofs & fluttering pennants!
    for (const tx of [w * 0.15, w * 0.85]) {
      g.fillStyle = '#E2E8F0';
      g.fillRect(tx - 20, wallTop - 4, 40, wallBot - wallTop + 6);
      g.strokeRect(tx - 20, wallTop - 4, 40, wallBot - wallTop + 6);
      g.fillStyle = '#0F172A';
      g.beginPath(); g.roundRect(tx - 5, wallTop + 10, 10, 14, [5, 5, 0, 0]); g.fill();
      g.fillStyle = '#2563EB';
      g.beginPath(); g.moveTo(tx - 24, wallTop - 4); g.lineTo(tx, wallTop - 32); g.lineTo(tx + 24, wallTop - 4); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = PALETTE.magenta;
      g.beginPath(); g.moveTo(tx, wallTop - 32); g.lineTo(tx + 19, wallTop - 26 + Math.sin(t * 7 + tx) * 2.5); g.lineTo(tx, wallTop - 20); g.closePath(); g.fill(); g.stroke();
    }

    // Manicured emerald palace rose-hedges with crisp cel-shaded outlines along lower garden margin!
    const hedgeY = Math.min(h - 74, box.top + S + 56);
    g.fillStyle = '#14532D';
    g.strokeStyle = INK;
    g.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const hx = (i + 0.5) * (w / 9);
      g.beginPath(); g.arc(hx, hedgeY + 8, 24, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const hx = (i + 0.5) * (w / 9);
      g.fillStyle = '#22C55E';
      g.strokeStyle = INK;
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(hx, hedgeY, 20, 0, Math.PI * 2); g.fill(); g.stroke();
      if (i % 2 === 0) {
        g.fillStyle = '#F43F5E';
        g.beginPath(); g.arc(hx - 6, hedgeY - 4, 4.2, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(hx + 7, hedgeY + 3, 3.8, 0, Math.PI * 2); g.fill();
      }
    }

    // 3D Extruded Royal Castle Stone Parapet & Crenellated Courtyard Platform!
    g.fillStyle = 'rgba(15, 23, 42, 0.34)';
    g.beginPath(); g.roundRect(box.left - 10, box.top + 8, S + 20, S + 24, 14); g.fill();
    g.fillStyle = '#64748B';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath(); g.roundRect(box.left - 10, box.top - 8, S + 20, S + 28, 14); g.fill(); g.stroke();
    g.fillStyle = '#CBD5E1';
    g.beginPath(); g.roundRect(box.left - 10, box.top - 10, S + 20, S + 20, 12); g.fill(); g.stroke();

    // Bright sunlit buttercream & limestone royal checkerboard courtyard!
    const tiles = 6;
    const cell = S / tiles;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? '#FEF3C7' : '#FDE68A';
        g.fillRect(box.left + c * cell, box.top + r * cell, cell + 0.5, cell + 0.5);
      }
    }
    // Royal gold crest emblem inlaid at center of marble floor
    g.strokeStyle = 'rgba(217, 119, 6, 0.36)';
    g.lineWidth = 4;
    g.beginPath(); g.arc(box.cx, box.cy, S * 0.22, 0, Math.PI * 2); g.stroke();
    // Recessed parapet inner drop shadow
    g.fillStyle = 'rgba(30, 41, 59, 0.16)';
    g.fillRect(box.left, box.top, S, 10);
    g.fillRect(box.left, box.top, 8, S);

    // Raised stone battlement corner pillars!
    for (const [cxp, cyp] of [
      [box.left - 8, box.top - 8], [box.left + S + 8, box.top - 8],
      [box.left - 8, box.top + S + 8], [box.left + S + 8, box.top + S + 8],
    ]) {
      g.fillStyle = '#F8FAFC';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.roundRect(cxp - 9, cyp - 9, 18, 18, 4); g.fill(); g.stroke();
    }

    g.strokeStyle = snap.fever ? PALETTE.magenta : '#D97706';
    g.lineWidth = 6;
    g.strokeRect(box.left, box.top, S, S);
    g.restore();

    // 4 Chunky 3D Stalked Mario-Style Polka-Dot Toadstool Bumpers (clean separate white dots!)
    for (const m of snap.mushrooms || []) {
      const mx = sx(m.x);
      const my = sy(m.y);
      const mr = m.r * S * (1 + (m.pulse || 0) * 0.25);
      CINE.drawGroundedShadow(g, mx, my + mr * 1.15, mr * 0.96, mr * 0.42, 0.34);
      g.save();
      // Cream mushroom stalk visibly supporting the domed cap
      g.fillStyle = '#FEF3C7';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath(); g.roundRect(mx - mr * 0.44, my + mr * 0.28, mr * 0.88, mr * 0.82, 7); g.fill(); g.stroke();
      // Glossy domed magenta/crimson cap
      g.fillStyle = '#FF2E88';
      g.lineWidth = 4;
      g.beginPath(); g.arc(mx, my - 2, mr, 0, Math.PI * 2); g.fill(); g.stroke();
      // Crisp individual white polka-dots (each in its own beginPath!)
      g.fillStyle = '#FFFFFF';
      for (const [dx, dy, dr] of [[-0.36, -0.22, 0.23], [0.36, 0.16, 0.21], [0.22, -0.38, 0.16], [-0.14, 0.34, 0.14]]) {
        g.beginPath(); g.arc(mx + mr * dx, my - 2 + mr * dy, mr * dr, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }

    // Overhead Dramatic Golden Royal Spotlight Cone tracking whoever holds (or drops) the Crown!
    const crownHolder = (snap.players || []).find((p) => p.hasCrown);
    const spotTargetX = crownHolder ? sx(crownHolder.x) : snap.crown ? sx(snap.crown.x) : box.cx;
    const spotTargetY = crownHolder ? sy(crownHolder.y) : snap.crown ? sy(snap.crown.y) : box.cy;
    g.save();
    const coneGrad = g.createLinearGradient(spotTargetX, 0, spotTargetX, spotTargetY + 34);
    coneGrad.addColorStop(0, snap.fever ? 'rgba(255, 46, 136, 0.32)' : 'rgba(255, 232, 92, 0.36)');
    coneGrad.addColorStop(1, 'rgba(255, 232, 92, 0.04)');
    g.fillStyle = coneGrad;
    g.beginPath();
    g.moveTo(w * 0.5 - 24, 0);
    g.lineTo(w * 0.5 + 24, 0);
    g.lineTo(spotTargetX + 46, spotTargetY + 18);
    g.lineTo(spotTargetX - 46, spotTargetY + 18);
    g.closePath();
    g.fill();
    g.restore();

    // Loose bouncing Golden Jeweled Crown with ground shadow!
    if (snap.crown && !snap.crown.holderId) {
      const cx = sx(snap.crown.x);
      const groundY = sy(snap.crown.y);
      const liftY = (snap.crown.z || 0) * S * 0.7 + Math.abs(Math.sin(t * 7)) * 6;
      CINE.drawGroundedShadow(g, cx, groundY + 12, Math.max(10, 20 - liftY * 0.15), 7, 0.3);
      g.save();
      g.fillStyle = 'rgba(255,224,51,0.45)';
      g.beginPath(); g.arc(cx, groundY - liftY, 26, 0, Math.PI * 2); g.fill();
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
        g.beginPath(); g.arc(px, py, S * 0.095 + Math.sin(t * 10) * 3, 0, Math.PI * 2); g.stroke();
        for (let k = 0; k < 4; k++) {
          const ca = t * 5.2 + (k * Math.PI) / 2;
          const cr = S * 0.09 + Math.sin(t * 9 + k) * 6;
          g.fillStyle = PALETTE.yellow;
          g.strokeStyle = INK;
          g.lineWidth = 2;
          g.beginPath(); g.arc(px + Math.cos(ca) * cr, py + Math.sin(ca) * cr, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.restore();
      }
      if (p.dashFlash) {
        g.save();
        g.strokeStyle = PALETTE.cyan;
        g.lineWidth = 4.5;
        g.beginPath(); g.arc(px, py, S * 0.11, 0, Math.PI * 2); g.stroke();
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

    // Royal Velvet Banner Plaque Header + Sleek Leaderboard Score Strip!
    g.save();
    g.fillStyle = snap.fever ? '#9D174D' : '#1E1B4B';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(w * 0.5 - 146, 6, 292, 28, 10); g.fill(); g.stroke();
    const crownBanner = snap.fever
      ? `🔥 2× FEVER! ${crownHolder ? `👑 ${crownHolder.name.slice(0, 7)} (${crownHolder.score})` : 'GRAB CROWN!'}`
      : crownHolder
        ? `👑 ${crownHolder.name.slice(0, 8)} HOLDS CROWN (${crownHolder.score})`
        : '👑 GRAB THE GOLDEN CROWN!';
    SCENES.drawCelText(g, crownBanner, w * 0.5, 21, 11.5, PALETTE.yellow);
    g.restore();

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
  // 8. TREASURE BLUFF!! (Isometric Diorama: Tropical Pirate Sandbar Cove + 3D Hinged Chests!)
  // ===========================================================================
  if (kind === 'paths-of-peril-tv') {
    // Sparkling turquoise tropical ocean + animated surf rings + distant pirate galleon!
    g.save();
    const sea = g.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, '#0284C7');
    sea.addColorStop(0.5, '#06B6D4');
    sea.addColorStop(1, '#0891B2');
    g.fillStyle = sea;
    g.fillRect(0, 0, w, h);

    // Animated white ocean wave arcs
    g.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    g.lineWidth = 2.8;
    for (let i = 0; i < 10; i++) {
      const rx = ((i * 119 + t * 16) % (w + 60)) - 30;
      const ry = (i * 81) % h;
      g.beginPath(); g.ellipse(rx, ry, 26 + (i % 3) * 10, 7, 0, 0, Math.PI * 2); g.stroke();
    }

    // Tiny palm-crowned rocky treasure islet on upper-left ocean balancing the Pirate Galleon!
    const rockX = w * 0.19;
    const rockY = Math.max(82, box.top - 36);
    g.save();
    g.translate(rockX, rockY);
    g.strokeStyle = 'rgba(255,255,255,0.68)';
    g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(0, 10, 32 + Math.sin(t * 2.8) * 2.5, 11, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#475569';
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-24, 10); g.lineTo(-14, -14); g.lineTo(2, -22); g.lineTo(18, -8); g.lineTo(24, 10);
    g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = '#22C55E';
    g.beginPath(); g.ellipse(2, -16, 12, 5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();

    // Distant Pirate Galleon bobbing on the upper-right lagoon horizon with Jolly Roger flag!
    const shipX = w * 0.80 + Math.sin(t * 0.8) * 10;
    const shipY = Math.max(76, box.top - 40) + Math.sin(t * 3.1) * 2.5;
    g.save();
    g.translate(shipX, shipY);
    g.fillStyle = '#78350F';
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-26, 0); g.lineTo(28, 0); g.lineTo(19, 13); g.lineTo(-19, 13); g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = '#FACC15';
    g.fillRect(-16, 4, 32, 3);
    g.fillStyle = '#FFFDF6';
    g.beginPath(); g.moveTo(-2, -2); g.quadraticCurveTo(16, -15, -2, -30); g.lineTo(-4, -2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#EF4444';
    g.fillRect(-2, -18, 10, 5);
    g.fillStyle = '#0F172A';
    g.fillRect(-3, -37, 13, 8);
    g.fillStyle = '#FFFFFF';
    g.beginPath(); g.arc(3.5, -33, 2.2, 0, Math.PI * 2); g.fill();
    g.restore();

    // Foaming white surf halo around the 3D sandbar island!
    const surfExpand = Math.sin(t * 3.2) * 3.5;
    g.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    g.lineWidth = 7;
    g.beginPath(); g.roundRect(box.left - 12 - surfExpand, box.top - 10 - surfExpand, S + 24 + surfExpand * 2, S + 34 + surfExpand * 2, 42); g.stroke();

    // 3D Extruded Wet-Sand Embankment Skirt beneath the golden island!
    g.fillStyle = '#B45309';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath(); g.roundRect(box.left - 4, box.top + 8, S + 8, S + 16, 36); g.fill(); g.stroke();

    // Sunlit Golden Sandy Island Deck + inner compass/map dashed trail!
    g.fillStyle = '#FDE68A';
    g.strokeStyle = '#D97706';
    g.lineWidth = 6;
    g.beginPath(); g.roundRect(box.left, box.top, S, S, 34); g.fill(); g.stroke();

    // Subtle pirate map dashed compass ring & beach starfish accents
    g.strokeStyle = 'rgba(180, 83, 9, 0.24)';
    g.lineWidth = 3;
    g.setLineDash([8, 8]);
    g.beginPath(); g.arc(box.cx, box.cy, S * 0.28, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    SCENES.drawCelText(g, '✖', box.cx, box.cy + 2, 16, 'rgba(180, 83, 9, 0.35)');
    // Cute coral starfish resting on sandbar corners
    for (const [stx, sty] of [[box.left + S - 26, box.top + 22], [box.left + 26, box.top + S - 22]]) {
      g.fillStyle = '#FB7185';
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k * Math.PI) / 5 - Math.PI * 0.5;
        const rr = k % 2 === 0 ? 10 : 4.5;
        if (k === 0) g.moveTo(stx + Math.cos(a) * rr, sty + Math.sin(a) * rr);
        else g.lineTo(stx + Math.cos(a) * rr, sty + Math.sin(a) * rr);
      }
      g.closePath(); g.fill(); g.stroke();
    }

    // Swaying tropical palm fronds framing top-left & bottom-right corners of the sandbar!
    for (const [px, py, baseAng] of [
      [box.left + 8, box.top + 8, 0.6],
      [box.left + S - 8, box.top + S - 8, Math.PI + 0.6],
    ]) {
      g.save();
      g.translate(px, py);
      for (let lf = 0; lf < 4; lf++) {
        g.save();
        g.rotate(baseAng + (lf - 1.5) * 0.45 + Math.sin(t * 2.4 + lf) * 0.05);
        g.fillStyle = lf % 2 === 0 ? '#16A34A' : '#22C55E';
        g.strokeStyle = INK;
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(0, 0); g.quadraticCurveTo(22, -12, 46, -2); g.quadraticCurveTo(24, 9, 0, 0); g.closePath();
        g.fill(); g.stroke();
        g.restore();
      }
      g.restore();
    }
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

      // Grounded sand shadow under every 3D pirate chest!
      CINE.drawGroundedShadow(g, cx + 3, cy + ch * 0.56, cw * 0.52, ch * 0.24, 0.32);

      g.save();
      // Hinged pirate chest arched lid (flips open upward on reveal!)
      const lidH = ch * 0.36;
      const lidY = opened ? cy - ch * 0.52 - lidH * 0.85 : cy - ch * 0.52;
      g.fillStyle = c.bonked ? '#EF4444' : c.steal ? '#A21CAF' : c.mystery ? '#6D28D9' : '#92400E';
      g.strokeStyle = isMyPick ? '#FFFFFF' : INK;
      g.lineWidth = isMyPick ? 5.5 : 4;
      g.beginPath(); g.roundRect(cx - cw * 0.48, lidY, cw * 0.96, lidH, [16, 16, 4, 4]); g.fill(); g.stroke();

      // 3D Extruded dark oak lower chest base skirt
      g.fillStyle = '#451A03';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath(); g.roundRect(cx - cw * 0.5, cy - ch * 0.16, cw, ch * 0.74, [6, 6, 16, 16]); g.fill(); g.stroke();

      // Main chest wooden body with bright accent band!
      g.fillStyle = c.bonked ? '#FCA5A5' : c.color;
      g.strokeStyle = isMyPick ? '#FFFFFF' : INK;
      g.lineWidth = isMyPick ? 6.5 : 4.5;
      g.beginPath(); g.roundRect(cx - cw * 0.5, cy - ch * 0.26, cw, ch * 0.72, [6, 6, 14, 14]); g.fill(); g.stroke();

      // Vertical gleaming brass straps + central keyhole clasp
      g.fillStyle = '#F59E0B';
      g.fillRect(cx - cw * 0.34, cy - ch * 0.25, 8, ch * 0.70);
      g.fillRect(cx + cw * 0.34 - 8, cy - ch * 0.25, 8, ch * 0.70);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.roundRect(cx - 10, cy - ch * 0.3, 20, 16, 4); g.fill(); g.stroke();

      // Coin fountain arc on solo win, or cartoon dust puff on tie bonk!
      if (opened && !c.bonked && c.pts > 0) {
        for (let k = 0; k < 5; k++) {
          const prog = ((t * 2.2 + k * 0.2) % 1);
          const ox = (k - 2) * 14 * prog;
          const oy = -Math.sin(prog * Math.PI) * 34;
          g.fillStyle = PALETTE.yellow;
          g.strokeStyle = INK;
          g.lineWidth = 2;
          g.beginPath(); g.arc(cx + ox, cy - ch * 0.3 + oy, 6, 0, Math.PI * 2); g.fill(); g.stroke();
        }
      } else if (c.bonked) {
        g.fillStyle = 'rgba(255,255,255,0.75)';
        for (let k = 0; k < 4; k++) {
          const a = t * 6 + k * 1.57;
          g.beginPath(); g.arc(cx + Math.cos(a) * 20, cy - 6 + Math.sin(a) * 10, 12, 0, Math.PI * 2); g.fill();
        }
      }

      // Chest label ribbon + icon + crisp point value
      if (c.label) {
        const lblBg = c.steal ? PALETTE.magenta : c.mystery ? '#7C3AED' : '#FFF7ED';
        const lblFg = c.steal || c.mystery ? '#FFFFFF' : INK;
        SCENES.drawComicPill(g, c.steal ? `🏴‍☠️ ${c.label}` : c.label, cx, cy + ch * 0.56, lblBg, lblFg, 9, 0);
      }
      SCENES.drawCelText(g, c.icon, cx, cy - ch * 0.04, Math.min(28, S * 0.075), INK);
      const valLabel = c.pts === null ? '???' : c.pts > 0 ? `+${c.pts}` : `${c.pts}`;
      SCENES.drawCelText(g, valLabel, cx, cy + ch * 0.26, Math.min(18, S * 0.048), c.bonked ? '#991B1B' : INK);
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
    const tokY = Math.min(h - 68, box.top + S + 44);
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

    // Nautical Timber Treasure Plaque Header!
    g.save();
    g.fillStyle = isFinalRound ? '#9D174D' : '#451A03';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(w * 0.5 - 144, 6, 288, 28, 10); g.fill(); g.stroke();
    SCENES.drawCelText(
      g,
      isReveal
        ? `🏝️ ROUND ${snap.roundNum}/${snap.totalRounds} REVEAL!!`
        : isFinalRound
          ? `🔥 FINAL RD • 2× + STEAL! ${Math.ceil(snap.countdown || 1)}s`
          : `💰 RD ${snap.roundNum}/${snap.totalRounds} • PICK IN ${Math.ceil(snap.countdown || 1)}s…`,
      w * 0.5,
      21,
      11.5,
      PALETTE.yellow
    );
    g.restore();
    return;
  }

  // ===========================================================================
  // 9. DON'T LOOK LIVE!! (Studio Proscenium: Elevated Boom Camera Crane + 3 Velvet Podiums!)
  // ===========================================================================
  if (kind === 'look-away-camera') {
    const safeH = Math.max(240, h - 142);
    const camY = Math.max(122, safeH * 0.36);
    const runY = Math.min(safeH - 36, Math.max(camY + 114, safeH * 0.78));

    // Deep plum TV Game-Show Auditorium + Art-Deco Studio Sunburst Wall + Perspective Stage Floor!
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1E1038');
    bg.addColorStop(0.54, '#4C1D95');
    bg.addColorStop(0.56, '#2E1065');
    bg.addColorStop(1, '#1E0A3C');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Radiating Prime-Time Studio Sunburst Beams behind the Camera Platform!
    g.save();
    g.translate(w * 0.5, camY + 6);
    for (let r = 0; r < 12; r++) {
      const a0 = t * 0.14 + (r * Math.PI * 2) / 12;
      g.fillStyle = r % 2 === 0 ? 'rgba(250, 204, 21, 0.11)' : 'rgba(236, 72, 153, 0.08)';
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, Math.max(w, h) * 0.65, a0, a0 + Math.PI / 14);
      g.closePath();
      g.fill();
    }
    // Glowing golden studio concentric marquee rings behind Camera Star
    g.strokeStyle = 'rgba(250, 204, 21, 0.24)';
    g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, 74, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(0, 0, 108, 0, Math.PI * 2); g.stroke();
    g.restore();

    // 1-Point Perspective Glossy Game-Show Stage Floor bled cleanly edge-to-edge!
    CINE.drawPerspectiveFloor(g, {
      x0: -68,
      x1: w + 68,
      topY: runY - 42,
      botY: h,
      topInset: 44,
      vx: w * 0.5,
      vy: camY - 40,
      cols: 8,
      rows: 5,
      topColor: '#581C87',
      botColor: '#2E1065',
      seamColor: 'rgba(250, 204, 21, 0.25)',
      edgeColor: '#FACC15',
      edgeLipH: 8,
    });

    // Overhead Black-Steel Broadcast Lighting Truss + Twin Studio Can-Lights & Boom Arm!
    g.strokeStyle = '#0F172A';
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, 68); g.lineTo(w, 68); g.stroke();
    g.strokeStyle = '#475569';
    g.lineWidth = 2.5;
    for (let tx = 8; tx < w; tx += 22) {
      g.beginPath(); g.moveTo(tx, 62); g.lineTo(tx + 11, 74); g.lineTo(tx + 22, 62); g.stroke();
    }
    // Twin hanging broadcast studio spotlights angled inward from the truss
    for (const [lx, rot] of [[w * 0.20, 0.42], [w * 0.80, -0.42]]) {
      g.save();
      g.translate(lx, 72);
      g.rotate(rot);
      g.fillStyle = '#1E293B';
      g.strokeStyle = INK;
      g.lineWidth = 2.5;
      g.beginPath(); g.roundRect(-9, 0, 18, 16, 3); g.fill(); g.stroke();
      g.fillStyle = '#FEF08A';
      g.beginPath(); g.ellipse(0, 16, 8, 3.5, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    // Vertical steel boom crane column descending to the elevated Camera Star platform
    g.fillStyle = '#334155';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.fillRect(w * 0.5 - 9, 68, 18, Math.max(20, camY - 68));
    g.strokeRect(w * 0.5 - 9, 68, 18, Math.max(20, camY - 68));

    // Pleated Crimson Stage Proscenium Velvet Curtains on Left & Right Edges!
    for (const [sideX, sign] of [[0, 1], [w - w * 0.075, -1]]) {
      const cw = w * 0.075;
      const cg = g.createLinearGradient(sideX, 0, sideX + cw, 0);
      cg.addColorStop(0, sign > 0 ? '#881337' : '#E11D48');
      cg.addColorStop(0.5, '#BE123C');
      cg.addColorStop(1, sign > 0 ? '#E11D48' : '#881337');
      g.fillStyle = cg;
      g.fillRect(sideX, 0, cw, h);
      g.strokeStyle = '#FACC15';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(sign > 0 ? cw : sideX, 0);
      g.lineTo(sign > 0 ? cw : sideX, h);
      g.stroke();
    }

    // Giant Volumetric Studio Broadcast Spotlight Beam locking onto Camera Star's direction on SNAP!!
    const dirAng = { up: -Math.PI * 0.5, down: Math.PI * 0.5, left: Math.PI, right: 0 };
    const beamA = snap.subPhase === 'snap' && snap.camDir ? (dirAng[snap.camDir] ?? 0) : Math.sin(t * 2.5) * 0.72 + Math.PI * 0.5;
    g.save();
    g.translate(w * 0.5, camY);
    g.rotate(beamA);
    const beamGrad = g.createLinearGradient(0, 0, h * 0.56, 0);
    beamGrad.addColorStop(0, snap.subPhase === 'snap' ? 'rgba(255, 46, 136, 0.56)' : 'rgba(254, 240, 138, 0.36)');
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

    // 3D Elevated Circular Broadcast Crane Platform beneath Camera Star!
    g.fillStyle = '#0F172A';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath(); g.ellipse(w * 0.5, camY + 34, 56, 18, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#FACC15';
    g.beginPath(); g.ellipse(w * 0.5, camY + 26, 56, 16, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#E11D48';
    g.beginPath(); g.ellipse(w * 0.5, camY + 25, 44, 11, 0, 0, Math.PI * 2); g.fill();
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
      g.beginPath(); g.arc(bx, by, 16, 0, Math.PI * 2); g.fill(); g.stroke();
      SCENES.drawCelText(g, dirArrow[dir], bx, by + 1, 18, INK);
      g.restore();
    };

    const cam = (snap.players || []).find((p) => p.isCamera);
    const runners = (snap.players || []).filter((p) => !p.isCamera);
    const iAmCam = Boolean(cam && cam.id === myPlayerId);

    // Draw crimson BUSTED laser beams from Camera Star to every busted runner on SNAP!
    if (cam && snap.subPhase === 'snap') {
      runners.forEach((p, i) => {
        if (!p.busted) return;
        const px = w * ((i + 0.5) / Math.max(1, runners.length));
        g.save();
        g.strokeStyle = 'rgba(239, 68, 68, 0.88)';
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
      drawNamedPuppet(g, cam, w * 0.5 + camShift[0] * 6, camY + camShift[1] * 4 - 4, camSize, t, {
        expr: snap.subPhase === 'snap' ? 'hyped' : 'smug',
        rot: cam.dir ? (dirLean[cam.dir] || 0) * (snap.fakingVisible ? 0.65 : 1) : 0,
        shadow: false,
        ringColor: PALETTE.magenta,
        isMe: cam.id === myPlayerId,
        subLabel: `🎥 CAM (${cam.score || 0})`,
      });
      // Chunky Studio Broadcast Camera Rig flanking the left side of the Director Platform!
      g.save();
      g.translate(w * 0.5 - 52, camY + 6);
      g.fillStyle = '#1E293B';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.roundRect(-14, -10, 26, 20, 4); g.fill(); g.stroke();
      g.fillStyle = '#38BDF8';
      g.beginPath(); g.moveTo(12, -7); g.lineTo(22, -11); g.lineTo(22, 11); g.lineTo(12, 7); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = Math.sin(t * 8) > 0 ? '#EF4444' : '#7F1D1D';
      g.beginPath(); g.arc(-2, -13, 4.5, 0, Math.PI * 2); g.fill();
      g.restore();

      if (cam.dir) {
        drawDirBadge(w * 0.5 + camSize * 0.66, camY - 2, cam.dir, snap.subPhase === 'snap');
      } else {
        SCENES.drawComicPill(g, '❓ AIMING…', w * 0.5 + camSize * 0.74, camY, '#FFF7ED', INK, 9.5, 0);
      }
    }

    runners.forEach((p, i) => {
      const px = w * ((i + 0.5) / Math.max(1, runners.length));
      const py = runY;
      const runSize = Math.min(56, w * 0.16, safeH * 0.22);
      const shift = p.dir && dirOffset[p.dir] ? dirOffset[p.dir] : [0, 0];

      // 3D Extruded Velvet-and-Brass Contestant Game-Show Podium!
      CINE.drawGroundedShadow(g, px, py + 66, 46, 12, 0.4);
      g.save();
      // Podium lower brass & plum body column
      g.fillStyle = p.busted ? '#991B1B' : '#3B0764';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath(); g.roundRect(px - 38, py + 18, 76, 48, [6, 6, 10, 10]); g.fill(); g.stroke();
      // Illuminated top brass desk bevel
      g.fillStyle = p.busted ? '#FCA5A5' : '#FACC15';
      g.beginPath(); g.roundRect(px - 42, py + 12, 84, 12, 5); g.fill(); g.stroke();
      // Glowing digital LED score panel clearly below puppet namepill
      g.fillStyle = '#0F172A';
      g.fillRect(px - 28, py + 37, 56, 22);
      g.strokeStyle = p.busted ? '#EF4444' : '#38BDF8';
      g.lineWidth = 2;
      g.strokeRect(px - 28, py + 37, 56, 22);
      SCENES.drawCelText(g, `${p.score || 0} pts`, px, py + 49, 10.5, PALETTE.yellow);

      if (p.dir && snap.subPhase === 'snap') {
        g.fillStyle = p.busted ? 'rgba(239,68,68,0.42)' : 'rgba(46,232,158,0.44)';
        g.beginPath(); g.arc(px, py - 4, 36, 0, Math.PI * 2); g.fill();
      }
      g.restore();

      const streakTxt = (p.streak || 0) >= 2 ? `🔥×${p.streak}` : '';
      drawNamedPuppet(g, p, px + shift[0] * 5, py + shift[1] * 4 - 8, runSize, t, {
        expr: p.busted ? 'shocked' : 'happy',
        rot: p.dir ? (dirLean[p.dir] || 0) * (snap.fakingVisible ? 0.65 : 1) : 0,
        shadow: false,
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        isMe: p.id === myPlayerId,
        subLabel: streakTxt,
      });

      if (p.dir) {
        drawDirBadge(px + runSize * 0.56, py - 12, p.dir, p.busted);
      }

      if (snap.subPhase === 'snap') {
        if (p.busted) {
          SCENES.drawComicPill(g, '📸 BUSTED!!', px, py + 2, '#EF4444', PALETTE.cream, 11, -0.15);
        } else {
          SCENES.drawComicPill(g, '✅ SAFE!', px, py + 4, PALETTE.mint, INK, 10.5, 0);
        }
      }
    });

    // Studio ON-AIR Broadcast Header Bar + Explicit Role Strip!
    g.save();
    g.fillStyle = 'rgba(15, 23, 42, 0.92)';
    g.fillRect(0, 0, w, 34);
    g.fillStyle = snap.subPhase === 'snap' ? '#EF4444' : '#FACC15';
    g.beginPath(); g.arc(16, 17, 5.5, 0, Math.PI * 2); g.fill();
    SCENES.drawCelText(
      g,
      snap.subPhase === 'snap'
        ? `📸 SPOTLIGHT SNAP ${dirArrow[snap.camDir] || ''}!!`
        : snap.shotTag
          ? `RD ${snap.roundNum}/${snap.totalRounds || 6} • ${snap.shotTag} • ${Math.ceil(snap.countdown || 1)}…`
          : `RD ${snap.roundNum}/${snap.totalRounds} • ${snap.fakingVisible ? '👀 FAKE OUT!' : '🔒 LOCK!'} ${Math.ceil(snap.countdown || 1)}…`,
      w * 0.52,
      18,
      11.5,
      snap.subPhase === 'snap' || snap.shotMult >= 1.5 ? PALETTE.magenta : PALETTE.yellow
    );
    g.restore();

    SCENES.drawComicPill(
      g,
      iAmCam ? '🎥 YOU ARE THE CAMERA — MATCH RIVALS!' : '🏃 DODGE THE CAMERA — LOOK AWAY!',
      w * 0.5,
      49,
      iAmCam ? PALETTE.magenta : '#0284C7',
      '#FFFFFF',
      10,
      0
    );
    return;
  }

  // ===========================================================================
  // 10. COOKIE SABOTAGE!! (1-Point Perspective: Bakery Aisle -> Olga's Wooden Counter & Cookie Jar!)
  // ===========================================================================
  if (kind === 'sneak-n-snore-olga') {
    const olgaX = w * 0.5;
    const olgaY = Math.max(94, h * 0.165);
    const vaultY = Math.max(olgaY + 46, h * 0.255);
    const startY = Math.max(vaultY + 120, h - 118);

    // Warm Sunlit Bakery Back-Wall + Scalloped Pink Awning + Pastry Display Shelves!
    g.save();
    const wallGrad = g.createLinearGradient(0, 0, 0, vaultY);
    wallGrad.addColorStop(0, '#FDE68A');
    wallGrad.addColorStop(1, '#FED7AA');
    g.fillStyle = wallGrad;
    g.fillRect(0, 0, w, vaultY);

    // Subtle pastel vertical bakery wallpaper stripes + cute scalloped strawberry bakery awning!
    g.fillStyle = 'rgba(255, 255, 255, 0.30)';
    for (let wx = 0; wx < w; wx += 28) {
      g.fillRect(wx, 0, 12, vaultY);
    }
    const awSegs = 10;
    const awW = w / awSegs;
    for (let i = 0; i < awSegs; i++) {
      g.fillStyle = i % 2 === 0 ? '#FB7185' : '#FFFDF6';
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.fillRect(i * awW, 34, awW, 14);
      g.strokeRect(i * awW, 34, awW, 14);
      g.beginPath(); g.arc((i + 0.5) * awW, 48, awW * 0.5, 0, Math.PI); g.fill(); g.stroke();
    }

    // Wooden Pastry Shelves flanking Grandma Olga on the bakery back-wall!
    for (const [sx0, sw] of [[12, w * 0.28], [w - w * 0.28 - 12, w * 0.28]]) {
      const shY = olgaY - 12;
      g.fillStyle = '#B45309';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.roundRect(sx0, shY, sw, 10, 4); g.fill(); g.stroke();
      for (let k = 0; k < 2; k++) {
        const cxp = sx0 + sw * (0.28 + k * 0.44);
        g.fillStyle = k % 2 === 0 ? '#F472B6' : '#38BDF8';
        g.beginPath(); g.arc(cxp, shY - 10, 9, Math.PI, 0); g.fill(); g.stroke();
        g.fillStyle = '#F59E0B';
        g.fillRect(cxp - 7, shY - 10, 14, 10);
        g.strokeRect(cxp - 7, shY - 10, 14, 10);
      }
    }

    // 1-Point Perspective Checkered Cream-and-Mint Bakery Aisle Floor bled edge-to-edge!
    CINE.drawPerspectiveFloor(g, {
      x0: -72,
      x1: w + 72,
      topY: vaultY,
      botY: h,
      topInset: 58,
      vx: w * 0.5,
      vy: olgaY - 40,
      cols: 8,
      rows: 7,
      topColor: '#FEF9C3',
      botColor: '#FEF3C7',
      checkerColors: ['#FEF9C3', '#CCFBF1'],
      seamColor: 'rgba(13, 148, 136, 0.20)',
      edgeColor: '#92400E',
      edgeLipH: 8,
    });
    g.restore();

    // Grandma Olga behind her wooden bakery counter (drawn BEFORE the counter front lip!)
    const anyBonked = (snap.players || []).some((p) => p.bonk);
    drawCastPuppet(g, 'bear', snap.olgaState === 'awake' ? 'angry' : snap.olgaState === 'twitch' ? 'shocked' : 'idle', olgaX, olgaY, Math.min(72, h * 0.16), {
      sticker: false,
      rot: snap.olgaState === 'twitch' ? Math.sin(t * 42) * 0.18 : anyBonked ? Math.sin(t * 32) * 0.22 : 0,
    });

    // 3D Wooden & Marble Bakery Counter Slab + Giant Glass Cookie Jar at vaultY!
    g.save();
    // Recessed mahogany counter front wall
    g.fillStyle = '#78350F';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.fillRect(0, vaultY - 14, w, 24);
    g.strokeRect(-4, vaultY - 14, w + 8, 24);
    // Warm cream marble counter top lip (Finish Line!)
    g.fillStyle = '#FFFBEB';
    g.fillRect(0, vaultY - 22, w, 12);
    g.strokeRect(-4, vaultY - 22, w + 8, 12);
    // Subtle gold finish ribbon stripe along counter base
    g.strokeStyle = '#F59E0B';
    g.lineWidth = 3;
    g.setLineDash([10, 8]);
    g.beginPath(); g.moveTo(0, vaultY + 12); g.lineTo(w, vaultY + 12); g.stroke();
    g.setLineDash([]);
    SCENES.drawCelText(g, '🍪 COOKIE COUNTER FINISH 🍪', w * 0.5, vaultY - 1, 10, '#FEF08A');

    // Gleaming Glass Cookie Jar sitting on Olga's bakery counter!
    const jarX = olgaX + 54;
    const jarY = vaultY - 34;
    g.fillStyle = 'rgba(186, 230, 253, 0.72)';
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath(); g.roundRect(jarX - 18, jarY - 14, 36, 30, 10); g.fill(); g.stroke();
    SCENES.drawCelText(g, '🍪', jarX, jarY + 2, 18, PALETTE.yellow);
    // Brass jar lid knob
    g.fillStyle = '#EF4444';
    g.beginPath(); g.roundRect(jarX - 14, jarY - 21, 28, 8, 4); g.fill(); g.stroke();
    g.beginPath(); g.arc(jarX, jarY - 24, 4.5, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();

    // Truthful GLOBAL red-alert vignette & sweeping searchlight cone whenever Olga is AWAKE!
    if (snap.olgaState === 'awake') {
      const ang = snap.coneAngle || Math.PI * 0.5;
      const spread = 0.44;
      g.save();
      const pulseA = 0.16 + Math.sin(t * 22) * 0.05;
      g.fillStyle = `rgba(239, 68, 68, ${pulseA})`;
      g.fillRect(0, 0, w, h);
      const cone = g.createLinearGradient(olgaX, olgaY, olgaX, h);
      cone.addColorStop(0, 'rgba(239,68,68,0.52)');
      cone.addColorStop(1, 'rgba(251,191,36,0.12)');
      g.fillStyle = cone;
      g.beginPath();
      g.moveTo(olgaX, olgaY);
      g.lineTo(olgaX + Math.cos(ang - spread) * h, olgaY + Math.sin(ang - spread) * h);
      g.lineTo(olgaX + Math.cos(ang + spread) * h, olgaY + Math.sin(ang + spread) * h);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      g.lineWidth = 10;
      g.strokeRect(5, 5, w - 10, h - 10);
      g.restore();
    }

    // Unmistakable vibrating exclamation marks when Olga's ear twitches!
    if (snap.olgaState === 'twitch') {
      const jit = Math.sin(t * 50) * 4;
      SCENES.drawCelText(g, '❗❗', olgaX - 52 + jit, olgaY - 14, 24, '#EF4444');
      SCENES.drawCelText(g, '❗❗', olgaX + 56 - jit, olgaY - 18, 24, '#EF4444');
    }

    // Grandma Olga swinging a giant wooden rolling pin whenever she wakes or busts someone!
    if (snap.olgaState === 'awake' || anyBonked) {
      g.save();
      g.translate(olgaX - 38, olgaY + 4);
      g.rotate(anyBonked ? -0.9 + Math.sin(t * 36) * 0.9 : -0.4 + Math.sin(t * 10) * 0.25);
      g.fillStyle = '#92400E';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.fillRect(-26, -4, 52, 8);
      g.strokeRect(-26, -4, 52, 8);
      g.fillStyle = '#F59E0B';
      g.beginPath(); g.roundRect(-16, -9, 32, 18, 5); g.fill(); g.stroke();
      g.restore();
    }

    if (snap.olgaState === 'sleep') {
      const br = 12 + (snap.snoreSize || 0.4) * 16;
      g.save();
      g.fillStyle = 'rgba(56,189,248,0.62)';
      g.strokeStyle = '#0284C7';
      g.lineWidth = 3;
      g.beginPath(); g.arc(olgaX - 42, olgaY - 10, br, 0, Math.PI * 2); g.fill(); g.stroke();
      SCENES.drawCelText(g, 'Zzz', olgaX - 42, olgaY - 8, 12, '#FFFFFF');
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

    // Sort sneaking stars back-to-front by progress so closer foreground stars overlap naturally!
    const sortedSneakers = [...(snap.players || [])].sort((a, b) => (b.progress || 0) - (a.progress || 0));
    for (const p of sortedSneakers) {
      const prog = Math.max(0, Math.min(1, p.progress || 0));
      const depthScale = 0.78 + (1 - prog) * 0.26;
      // Gently converge horizontal lane toward Olga's counter for authentic 1-point perspective!
      const rawX = p.laneX * w;
      const px = w * 0.5 + (rawX - w * 0.5) * (0.72 + (1 - prog) * 0.28);
      const py = startY - prog * (startY - (vaultY + 26));
      const isMe = p.id === myPlayerId;
      const localHiding = isMe ? !localState.holdDown && p.hiding : p.hiding;

      // Pulsing 🐔 TARGET! crosshair on leading rival when your Squeaky Chicken is ready!
      if (chickenTarget && p.id === chickenTarget.id) {
        const pulseR = 34 * depthScale + Math.sin(t * 14) * 4;
        g.save();
        g.strokeStyle = PALETTE.yellow;
        g.lineWidth = 3.5;
        g.setLineDash([7, 5]);
        g.beginPath(); g.arc(px, py, pulseR, 0, Math.PI * 2); g.stroke();
        g.setLineDash([]);
        SCENES.drawComicPill(g, '🐔 TARGET!', px, py - 44 * depthScale, PALETTE.yellow, INK, 9.5, 0);
        g.restore();
      }

      if (localHiding && !p.finished) {
        const wob = p.rattled ? Math.sin(t * 52) * 6 : snap.olgaState !== 'sleep' ? Math.sin(t * 32 + px) * 2 : 0;
        const bw = 54 * depthScale;
        const bh = 42 * depthScale;
        CINE.drawGroundedShadow(g, px + wob, py + bh * 0.62, bw * 0.56, bh * 0.24, 0.34);
        g.save();
        // Peeking character head over the 3D cardboard box top!
        drawCastPuppet(g, p.castId, p.rattled ? 'shocked' : 'idle', px + wob, py - bh * 0.56, 28 * depthScale, { sticker: false });
        // 3D Cardboard Box Top Flap (trapezoid top face)
        g.fillStyle = p.rattled ? '#FEF08A' : '#EAB308';
        g.strokeStyle = p.rattled ? '#EF4444' : isMe ? '#0284C7' : INK;
        g.lineWidth = p.rattled || isMe ? 4 : 3;
        g.beginPath();
        g.moveTo(px - bw * 0.44 + wob, py - bh * 0.58);
        g.lineTo(px + bw * 0.44 + wob, py - bh * 0.58);
        g.lineTo(px + bw * 0.5 + wob, py - bh * 0.38);
        g.lineTo(px - bw * 0.5 + wob, py - bh * 0.38);
        g.closePath();
        g.fill(); g.stroke();
        // Front corrugated cardboard face
        g.fillStyle = p.rattled ? '#FDE047' : '#D99B52';
        g.lineWidth = p.rattled || isMe ? 4.5 : 3.5;
        g.beginPath(); g.roundRect(px - bw * 0.5 + wob, py - bh * 0.38, bw, bh, 6); g.fill(); g.stroke();
        // Packaging tape seam across top front
        g.fillStyle = 'rgba(255, 251, 235, 0.55)';
        g.fillRect(px - bw * 0.14 + wob, py - bh * 0.36, bw * 0.28, bh * 0.24);
        SCENES.drawCelText(g, p.rattled ? '🐔 HONK!' : 'CH 88', px + wob, py - bh * 0.02, 10 * depthScale, INK);
        SCENES.drawCelText(g, '👀', px + wob, py + bh * 0.30, 12.5 * depthScale, INK);
        SCENES.drawCelText(g, p.name.slice(0, 7), px, py + bh * 0.80, 10.5, INK);
        g.restore();
        if (p.rattled) {
          SCENES.drawComicPill(g, '⚠️ RATTLED!!', px, py - bh - 12, '#EF4444', '#FFFFFF', 9.5, 0);
        } else if (isMe) {
          SCENES.drawComicPill(g, '▼ YOU', px, py - bh - 10 + Math.sin(t * 9) * 2, '#06B6D4', '#FFFFFF', 9.5, 0);
        }
      } else {
        drawNamedPuppet(g, p, px, py, Math.min(54, w * 0.14) * depthScale, t, {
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
      SCENES.drawComicPill(g, hearts, rawX, h - 78, 'rgba(255,255,255,0.9)', INK, 10.5, 0);
    }

    // Hanging Bakery Chalkboard Sign Header!
    g.save();
    g.fillStyle = snap.olgaState === 'awake' ? '#991B1B' : snap.olgaState === 'twitch' ? '#92400E' : '#1E293B';
    g.strokeStyle = snap.olgaState === 'awake' ? PALETTE.yellow : '#F59E0B';
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(w * 0.5 - 146, 6, 292, 28, 10); g.fill(); g.stroke();
    SCENES.drawCelText(
      g,
      snap.olgaState === 'awake' ? '👀 OLGA IS AWAKE!! FREEZE!!' : snap.olgaState === 'twitch' ? '👂 EAR TWITCH!! LIFT THUMB!!' : '💤 SNOOZING — HOLD TO TIPTOE!!',
      w * 0.5,
      21,
      11.5,
      PALETTE.yellow
    );
    g.restore();
  }
}
