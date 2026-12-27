import { PALETTE } from '../art/palette.js';
import { SCENES } from '../art/sceneBackdrops.js';
import { drawCastPuppet } from '../art/castIllustrator.js';
import { drawProp } from '../art/propSprites.js';

const INK = PALETTE.ink;

/**
 * Maps each of the 25 SUPER BONK PARTY!! games to zero-typing tactile touch/keyboard controls.
 */
export function getBonkPartyControlConfig(gameId, snap, myPlayerId) {
  switch (gameId) {
    case 'bumper-studio':
      return { stick: true, actionBtn: { id: 'dash', label: '💥 BONK DASH', color: 'tangerine' } };
    case 'shell-shocked-studio':
      return { stick: true, tapAim: true, actionBtn: { id: 'fire', label: '🎯 FIRE FOAM', color: 'cyan' } };
    case 'hex-drop-panic':
      return { stick: true, actionBtn: { id: 'shove', label: '💥 SHOVE!', color: 'yellow' } };
    case 'safe-zone-stampede':
    case 'pushy-pigeons':
    case 'scoop-island':
    case 'paths-of-peril-tv':
    case 'spotlight-tag-lava':
      return { stick: true };
    case 'trace-star':
      return { stick: true, tapMove: true };
    case 'snowball-ramen':
      return { stick: true, tapAim: true, actionBtn: { id: 'throw', label: '☄️ HURL BALL', color: 'cyan' } };
    case 'slaparazzi-live':
      return { stick: true, actionBtn: { id: 'shove', label: '🥊 SHOVE!', color: 'magenta' } };
    case 'paint-studio-splat':
      return { stick: true, actionBtn: { id: 'splash', label: '🎨 MEGA SPLAT', color: 'mint' } };
    case 'eatsa-ramen-feast':
      return { stick: true, actionBtn: { id: 'chomp', label: '🍕 CHOMP!!', color: 'yellow' } };
    case 'platform-drop-run':
      return { stick: true, actionBtn: { id: 'jump', label: '⬆️ JUMP!', color: 'cyan' } };
    case 'hot-rope-laser':
      return { bigTapBtn: { id: 'jump', label: '⬆️ JUMP LASER!!', color: 'magenta' } };
    case 'domination-mallet':
      return { bigTapBtn: { id: 'whack', label: '🔨 WHACK SWEET SPOT!!', color: 'yellow' } };
    case 'sneak-n-snore-olga':
      return { holdBtn: { label: '✋ HOLD TO SNEAK • LET GO TO HIDE!', color: 'mint' } };
    case 'mikan-says':
      return {
        gridBtns: (snap?.cues || []).map((c) => ({ id: String(c.id), label: `${c.icon} ${c.label}`, bg: c.color })),
      };
    case 'piranha-rhythm-jam':
      return {
        gridBtns: (snap?.pads || []).map((p) => ({ id: String(p.id), label: `${p.icon} ${p.label}`, bg: p.color })),
      };
    case 'look-away-camera':
      return {
        gridBtns: [
          { id: 'up', label: '⬆️ UP', bg: '#1DE9E9' },
          { id: 'down', label: '⬇️ DOWN', bg: '#FF2E88' },
          { id: 'left', label: '⬅️ LEFT', bg: '#FFE033' },
          { id: 'right', label: '➡️ RIGHT', bg: '#2EE89E' },
        ],
      };
    case 'beanstalk-bounce':
      return {
        gridBtns: [
          { id: '0', label: '⬅️ LEFT', bg: '#1DE9E9' },
          { id: '1', label: '⬆️ CENTER', bg: '#FFE033' },
          { id: '2', label: '➡️ RIGHT', bg: '#2EE89E' },
        ],
      };
    case 'conveyor-heist':
      return {
        gridBtns: [
          { id: 'up', label: '⬆️ TOP LANE', bg: '#1DE9E9' },
          { id: 'down', label: '⬇️ BOT LANE', bg: '#FFE033' },
          { id: 'yoink', label: '🧲 YOINK LEADER!', bg: '#FF2E88' },
        ],
        tapMove: true,
      };
    case 'bomb-roulette': {
      const isMyTurn = snap?.turnPlayerId === myPlayerId;
      const me = (snap?.players || []).find((p) => p.id === myPlayerId);
      const live = (snap?.cables || []).filter((c) => !c.pulled);
      if (!isMyTurn) return { statusNote: '👀 Watch who yanks the pepper cable…' };
      const btns = live.map((c) => ({ id: String(c.id), label: `🔌 CABLE #${c.id + 1}`, bg: c.color }));
      if (me?.hasReverse) btns.push({ id: 'reverse', label: '🔁 REVERSE', bg: '#FFF6E5' });
      if (me?.hasSkip) btns.push({ id: 'skip', label: '⏭️ SKIP', bg: '#FFE033' });
      return { gridBtns: btns };
    }
    case 'crowd-counter-hotel': {
      if (snap?.subPhase !== 'guess') return { statusNote: '👀 COUNT CLOSELY! ZERO BLINKING!' };
      const me = (snap?.players || []).find((p) => p.id === myPlayerId);
      if (me?.locked) return { statusNote: `✅ LOCKED IN: ${me.myGuess}` };
      return {
        gridBtns: [
          { id: 'minus', label: '➖ LESS', bg: '#FF2E88' },
          { id: 'plus', label: '➕ MORE', bg: '#2EE89E' },
          { id: 'lock', label: `✅ LOCK (${me?.myGuess ?? 8})`, bg: '#FFE033' },
        ],
      };
    }
    case 'face-warp-live':
      return { faceDrag: true, statusNote: '👆 Drag the 6 glowing pins on Alfonso’s face to match the target!' };
    default:
      return { stick: true };
  }
}

function drawBackdrop(g, w, h, t, backdrop) {
  switch (backdrop) {
    case 'newsroom': SCENES.drawNewsroom(g, w, h, t); break;
    case 'sushi': SCENES.drawSushiKitchen(g, w, h, t); break;
    case 'onsen': SCENES.drawOnsen(g, w, h, t); break;
    case 'rooftop': SCENES.drawNeonRooftop(g, w, h, t); break;
    case 'popstage': SCENES.drawPopStage(g, w, h, t); break;
    case 'redcarpet': SCENES.drawRedCarpet(g, w, h, t); break;
    case 'kitchen': SCENES.drawCozyKitchen(g, w, h, t); break;
    case 'parlor': SCENES.drawIceCreamParlor(g, w, h, t); break;
    default: SCENES.drawVarietyStudio(g, w, h, t, { fever: false }); break;
  }
}

function drawNamedPuppet(g, p, x, y, size, t, { expr = 'idle', bob = 0, ringColor = null, subLabel = '', rot = 0 } = {}) {
  if (ringColor) {
    g.save();
    g.strokeStyle = ringColor;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y, size * 0.52, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  drawCastPuppet(g, p.castId, expr, x, y, size, {
    sticker: true,
    bob,
    rot,
    label: p.name.slice(0, 10),
  });
  if (subLabel) {
    SCENES.drawCelText(g, subLabel, x, y - size * 0.56, 13, PALETTE.yellow);
  }
}

/**
 * Renders any of the 25 SUPER BONK PARTY!! games cleanly on Canvas 2D.
 */
export function renderBonkPartyCanvas(g, w, h, t, snap, meta, myPlayerId, faceDragState) {
  drawBackdrop(g, w, h, t, meta?.backdrop || 'studio');
  if (!snap) return;

  const minDim = Math.min(w, h);
  const kind = snap.kind;

  if (kind === 'bumper-studio') {
    const cx = w * 0.5;
    const cy = h * 0.52;
    const r = snap.radius * minDim;
    // Turntable platter
    g.save();
    g.translate(cx, cy);
    g.rotate(snap.spinAngle || 0);
    g.fillStyle = '#2A1D4B';
    g.strokeStyle = PALETTE.yellow;
    g.lineWidth = 7;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    // Vinyl grooves + neon wedges
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2;
      g.fillStyle = i % 2 === 0 ? 'rgba(29,233,233,0.16)' : 'rgba(255,46,136,0.12)';
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r - 6, a0, a0 + Math.PI / 4);
      g.closePath();
      g.fill();
    }
    g.fillStyle = PALETTE.tangerine;
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();

    // Ramen puddles
    for (const pd of snap.puddles || []) {
      const px = cx + (pd.x - 0.5) * minDim;
      const py = cy + (pd.y - 0.5) * minDim;
      g.fillStyle = 'rgba(255, 224, 51, 0.52)';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(px, py, pd.r * minDim, pd.r * minDim * 0.72, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }

    // Rolling studio camera hazard
    if (snap.camHazard) {
      const hx = cx + (snap.camHazard.x - 0.5) * minDim;
      const hy = cy + (snap.camHazard.y - 0.5) * minDim;
      drawProp(g, 'tvGremlin', hx, hy, 54, 54, t * 4);
    }

    for (const p of snap.players || []) {
      if (!p.alive) continue;
      const px = cx + (p.x - 0.5) * minDim;
      const py = cy + (p.y - 0.5) * minDim;
      drawNamedPuppet(g, p, px, py, Math.min(66, minDim * 0.14), t, {
        expr: p.dashFlash ? 'hyped' : 'happy',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : p.dashFlash ? PALETTE.cyan : null,
        subLabel: p.kos > 0 ? `🥊${p.kos}` : '',
      });
    }
    return;
  }

  if (kind === 'shell-shocked-studio') {
    // Warehouse floor grid
    g.save();
    g.fillStyle = 'rgba(22, 16, 38, 0.72)';
    g.fillRect(w * 0.04, h * 0.06, w * 0.92, h * 0.88);
    g.strokeStyle = PALETTE.cyan;
    g.lineWidth = 5;
    g.strokeRect(w * 0.04, h * 0.06, w * 0.92, h * 0.88);
    g.restore();

    for (const cr of snap.crates || []) {
      g.save();
      g.fillStyle = '#D97B29';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(cr.x * w, cr.y * h, cr.w * w, cr.h * h, 10);
      g.fill();
      g.stroke();
      g.strokeStyle = '#9E4D14';
      g.beginPath();
      g.moveTo(cr.x * w + 6, cr.y * h + 6);
      g.lineTo((cr.x + cr.w) * w - 6, (cr.y + cr.h) * h - 6);
      g.stroke();
      g.restore();
    }

    for (const s of snap.shells || []) {
      g.save();
      g.fillStyle = PALETTE.yellow;
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(s.x * w, s.y * h, 11, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
    }

    for (const p of snap.players || []) {
      if (!p.alive) continue;
      const px = p.x * w;
      const py = p.y * h;
      // Cannon barrel
      g.save();
      g.translate(px, py);
      g.rotate(p.ang || 0);
      g.fillStyle = PALETTE.cyan;
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.fillRect(0, -7, 36, 14);
      g.strokeRect(0, -7, 36, 14);
      g.restore();
      drawNamedPuppet(g, p, px, py, Math.min(62, minDim * 0.13), t, {
        expr: p.hp === 1 ? 'panic' : 'smug',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        subLabel: '❤️'.repeat(p.hp),
      });
    }
    return;
  }

  if (kind === 'hex-drop-panic') {
    const safe = snap.hexes?.[snap.safeHex];
    const hexR = Math.min(w, h) * 0.125;
    for (const hx of snap.hexes || []) {
      const dropped = snap.subPhase === 'drop' && hx.id !== snap.safeHex;
      if (dropped) continue;
      const cx = hx.x * w;
      const cy = hx.y * h;
      g.save();
      g.translate(cx, cy);
      g.fillStyle = hx.color;
      g.strokeStyle = hx.id === snap.safeHex && snap.subPhase === 'drop' ? '#FFFFFF' : INK;
      g.lineWidth = hx.id === snap.safeHex ? 6 : 4.5;
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        if (i === 0) g.moveTo(Math.cos(a) * hexR, Math.sin(a) * hexR);
        else g.lineTo(Math.cos(a) * hexR, Math.sin(a) * hexR);
      }
      g.closePath();
      g.fill();
      g.stroke();
      SCENES.drawCelText(g, hx.icon, 0, -4, 30, PALETTE.cream);
      SCENES.drawCelText(g, hx.label, 0, 22, 11, INK);
      g.restore();
    }

    if (safe) {
      SCENES.drawComicPill(
        g,
        `ALFONSO’S FLAG: ${safe.icon} ${safe.label} (${snap.phaseTimer}s)`,
        w * 0.5,
        28,
        safe.color,
        INK,
        15
      );
    }

    for (const p of snap.players || []) {
      if (!p.alive) continue;
      drawNamedPuppet(g, p, p.x * w, p.y * h, Math.min(58, minDim * 0.12), t, {
        expr: snap.subPhase === 'drop' ? 'hyped' : 'panic',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
      });
    }
    return;
  }

  if (kind === 'safe-zone-stampede') {
    const slamming = snap.subPhase === 'slam';
    g.save();
    g.fillStyle = slamming ? 'rgba(255, 46, 136, 0.85)' : 'rgba(22, 16, 38, 0.58)';
    g.fillRect(0, 0, w, h);
    g.restore();

    for (const hole of snap.holes || []) {
      g.save();
      g.fillStyle = PALETTE.mint;
      g.strokeStyle = PALETTE.yellow;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(hole.x * w, hole.y * h, hole.r * minDim, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      SCENES.drawCelText(g, 'SAFE!', hole.x * w, hole.y * h, 16, INK);
      g.restore();
    }

    SCENES.drawComicPill(g, slamming ? '💥 BILLBOARD SLAM!!' : `WAVE ${snap.wave}/6 • DROP IN ${snap.timer}s!`, w * 0.5, 28, slamming ? PALETTE.magenta : PALETTE.yellow, slamming ? PALETTE.cream : INK, 15);

    for (const p of snap.players || []) {
      if (!p.alive) continue;
      drawNamedPuppet(g, p, p.x * w, p.y * h, Math.min(58, minDim * 0.12), t, {
        expr: slamming ? 'hyped' : 'panic',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
      });
    }
    return;
  }

  if (kind === 'mikan-says') {
    const cue = snap.cues?.[snap.shownCue];
    drawCastPuppet(g, 'calico', snap.subPhase === 'tease' ? 'smug' : 'hyped', w * 0.5, h * 0.3, Math.min(130, minDim * 0.28), {
      sticker: true,
      armWave: t * 8,
    });
    if (cue) {
      SCENES.drawComicPill(
        g,
        snap.subPhase === 'tease' ? `HOLD ON… ${cue.icon}?` : `MIKAN SAYS: ${cue.icon} ${cue.label}!!`,
        w * 0.5,
        h * 0.52,
        snap.subPhase === 'tease' ? PALETTE.plum800 : cue.color,
        snap.subPhase === 'tease' ? PALETTE.cream : INK,
        20
      );
    }
    const list = snap.players || [];
    list.forEach((p, i) => {
      const px = w * ((i + 0.5) / Math.max(1, list.length));
      const py = p.alive ? h * 0.78 : h * 0.94;
      const myCue = p.pose >= 0 ? snap.cues?.[p.pose] : null;
      drawNamedPuppet(g, p, px, py, Math.min(68, w / Math.max(4, list.length) * 0.65), t, {
        expr: !p.alive ? 'shocked' : p.pose >= 0 ? 'happy' : 'idle',
        subLabel: myCue ? myCue.icon : p.alive ? '…' : '💀',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
      });
    });
    return;
  }

  if (kind === 'pushy-pigeons') {
    // Danger drop edge on left
    g.fillStyle = 'rgba(255, 46, 136, 0.35)';
    g.fillRect(0, 0, w * 0.06, h);
    SCENES.drawComicPill(g, '⚠️ DON’T GET PUSHED OFF THE LEFT EDGE!!', w * 0.52, 26, PALETTE.cyan, INK, 13);

    for (const pg of snap.pigeons || []) {
      drawCastPuppet(g, 'pigeon', pg.chonky ? 'smug' : 'hyped', pg.x * w, pg.y * h, pg.r * minDim * 2.1, {
        flipX: true,
        bob: Math.sin(t * 16 + pg.x * 8) * 4,
      });
    }
    for (const p of snap.players || []) {
      if (!p.alive) continue;
      drawNamedPuppet(g, p, p.x * w, p.y * h, Math.min(58, minDim * 0.12), t, {
        expr: 'panic',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
      });
    }
    return;
  }

  if (kind === 'hot-rope-laser') {
    const cx = w * 0.5;
    const cy = h * 0.54;
    const ringR = minDim * 0.34;
    g.save();
    g.strokeStyle = PALETTE.cyan;
    g.lineWidth = 6;
    g.beginPath();
    g.arc(cx, cy, ringR, 0, Math.PI * 2);
    g.stroke();
    // Center Nibbles DJ turret
    drawCastPuppet(g, 'hamster', 'hyped', cx, cy, 74, { sticker: true, armWave: t * 10 });
    // Sweeping laser beam!
    g.strokeStyle = snap.reverseFlash ? PALETTE.yellow : PALETTE.magenta;
    g.lineWidth = 12;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(snap.beamAngle) * (ringR + 36), cy + Math.sin(snap.beamAngle) * (ringR + 36));
    g.stroke();
    g.strokeStyle = '#FFFFFF';
    g.lineWidth = 4;
    g.stroke();
    g.restore();

    if (snap.reverseFlash) {
      SCENES.drawComicPill(g, '🔄 REVERSE!! 🔄', w * 0.5, 32, PALETTE.yellow, INK, 20);
    }

    for (const p of snap.players || []) {
      if (!p.alive) continue;
      const px = cx + Math.cos(p.angle) * ringR;
      const py = cy + Math.sin(p.angle) * ringR - p.z * 78;
      drawNamedPuppet(g, p, px, py, Math.min(60, minDim * 0.13), t, {
        expr: p.z > 0.1 ? 'hyped' : 'idle',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        subLabel: `⚡${p.jumps}`,
      });
    }
    return;
  }

  if (kind === 'look-away-camera') {
    const arrowMap = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️' };
    const camP = (snap.players || []).find((p) => p.id === snap.cameraPlayerId);
    SCENES.drawComicPill(
      g,
      snap.subPhase === 'snap'
        ? `📸 SNAP!! CAMERA AIMED ${arrowMap[snap.cameraDir] || ''}`
        : `🎥 CAMERA STAR: ${camP?.name || ''} • SNAP IN ${snap.timer}s`,
      w * 0.5,
      30,
      snap.subPhase === 'snap' ? PALETTE.magenta : PALETTE.yellow,
      snap.subPhase === 'snap' ? PALETTE.cream : INK,
      15
    );
    if (camP) {
      drawNamedPuppet(g, camP, w * 0.5, h * 0.34, 96, t, {
        expr: 'smug',
        subLabel: snap.cameraDir ? `📸 ${arrowMap[snap.cameraDir]}` : '🎥 AIMING…',
      });
    }
    const runners = (snap.players || []).filter((p) => p.id !== snap.cameraPlayerId);
    runners.forEach((p, i) => {
      const px = w * ((i + 0.5) / Math.max(1, runners.length));
      drawNamedPuppet(g, p, px, h * 0.75, Math.min(72, w / Math.max(4, runners.length) * 0.65), t, {
        expr: p.caught ? 'shocked' : 'happy',
        subLabel: p.dir ? arrowMap[p.dir] : '❓',
        ringColor: p.caught ? PALETTE.magenta : p.id === myPlayerId ? PALETTE.yellow : null,
      });
    });
    return;
  }

  if (kind === 'sneak-n-snore-olga') {
    // Golden cookie vault on right
    drawProp(g, 'cookie', w * 0.9, h * 0.5, 84, 84, Math.sin(t * 3) * 0.1);
    drawCastPuppet(g, 'bear', snap.olgaState === 'awake' ? 'shocked' : snap.olgaState === 'twitch' ? 'smug' : 'idle', w * 0.84, h * 0.22, 110, {
      sticker: true,
      speech: snap.olgaState === 'awake' ? 'AHA!! 👀' : snap.olgaState === 'twitch' ? 'Hm?!' : 'Zzz…',
      speechSide: 'left',
    });
    const list = snap.players || [];
    list.forEach((p, i) => {
      const py = h * (0.28 + (i / Math.max(1, list.length)) * 0.62);
      const px = p.x * w;
      if (!p.sneaking && !p.caught && !p.finished) {
        // Hiding inside cardboard Channel 88 TV box!
        g.save();
        g.fillStyle = '#C99652';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(px - 26, py - 24, 52, 48);
        g.strokeRect(px - 26, py - 24, 52, 48);
        SCENES.drawCelText(g, 'CH88', px, py, 12, INK);
        g.restore();
      } else {
        drawNamedPuppet(g, p, px, py, 54, t, {
          expr: p.caught ? 'shocked' : p.finished ? 'hyped' : 'panic',
          ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        });
      }
    });
    return;
  }

  if (kind === 'snowball-ramen') {
    const cx = w * 0.5;
    const cy = h * 0.52;
    const r = 0.44 * minDim;
    g.save();
    g.fillStyle = 'rgba(200, 244, 247, 0.86)';
    g.strokeStyle = PALETTE.cyan;
    g.lineWidth = 7;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();

    for (const b of snap.balls || []) {
      g.save();
      g.fillStyle = '#C97B3A';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(cx + (b.x - 0.5) * minDim, cy + (b.y - 0.5) * minDim, b.r * minDim, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
    }
    for (const p of snap.players || []) {
      if (!p.alive) continue;
      const px = cx + (p.x - 0.5) * minDim;
      const py = cy + (p.y - 0.5) * minDim;
      if (p.ballSize > 0.02) {
        g.save();
        g.fillStyle = '#D9823B';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(px + 20, py + 12, p.ballSize * minDim * 0.75, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
      }
      drawNamedPuppet(g, p, px, py, 58, t, {
        expr: 'hyped',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
      });
    }
    return;
  }

  if (kind === 'bomb-roulette') {
    drawCastPuppet(g, 'alpaca', snap.blastFlash ? 'shocked' : 'panic', w * 0.5, h * 0.34, 146, {
      sticker: true,
      rot: snap.blastFlash ? Math.sin(t * 40) * 0.25 : Math.sin(t * 10) * 0.05,
    });
    drawProp(g, 'pepperShaker', w * 0.68, h * 0.3, 66, 76, -0.35);
    SCENES.drawComicPill(g, snap.lastAction || 'PICK A CABLE!', w * 0.5, 28, snap.blastFlash ? PALETTE.magenta : PALETTE.yellow, snap.blastFlash ? PALETTE.cream : INK, 14);
    const list = snap.players || [];
    list.forEach((p, i) => {
      const px = w * ((i + 0.5) / Math.max(1, list.length));
      const isTurn = p.id === snap.turnPlayerId;
      drawNamedPuppet(g, p, px, h * 0.76, Math.min(68, w / Math.max(4, list.length) * 0.65), t, {
        expr: !p.alive ? 'shocked' : isTurn ? 'panic' : 'idle',
        ringColor: isTurn ? PALETTE.yellow : null,
        subLabel: !p.alive ? '🤧 OUT' : isTurn ? `YOUR TURN (${snap.turnTimer}s)` : '',
      });
    });
    return;
  }

  if (kind === 'conveyor-heist') {
    for (let lane = 0; lane < 3; lane++) {
      const ly = h * (0.24 + lane * 0.24);
      g.fillStyle = '#2B2F42';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.fillRect(0, ly - 26, w, 52);
      g.strokeRect(0, ly - 26, w, 52);
    }
    for (const it of snap.items || []) {
      const ly = h * (0.24 + it.lane * 0.24);
      const prop = it.type === 'yuzu' ? 'yuzu' : it.type === 'ramen' ? 'giantSushi' : 'burrito';
      drawProp(g, prop, it.x * w, ly, 56, 48, 0);
    }
    for (const p of snap.players || []) {
      const ly = h * (0.24 + p.lane * 0.24);
      drawNamedPuppet(g, p, p.x * w, ly, 56, t, {
        expr: 'happy',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        subLabel: `★${p.loot}`,
      });
    }
    return;
  }

  if (kind === 'trace-star') {
    SCENES.drawComicPill(g, `TRACE THE NEON ${snap.shapeName || 'PATH'}!!`, w * 0.5, 28, PALETTE.cyan, INK, 15);
    const path = snap.path || [];
    if (path.length > 1) {
      g.save();
      g.strokeStyle = 'rgba(255,224,51,0.35)';
      g.lineWidth = 18;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      path.forEach((pt, i) => (i === 0 ? g.moveTo(pt.x * w, pt.y * h) : g.lineTo(pt.x * w, pt.y * h)));
      g.stroke();
      g.strokeStyle = PALETTE.yellow;
      g.lineWidth = 4;
      g.setLineDash([10, 8]);
      g.stroke();
      g.restore();
    }
    for (const p of snap.players || []) {
      drawNamedPuppet(g, p, p.x * w, p.y * h, 52, t, {
        expr: p.finished ? 'hyped' : 'idle',
        ringColor: p.id === myPlayerId ? PALETTE.mint : null,
        subLabel: `${p.accuracy}%`,
      });
    }
    return;
  }

  if (kind === 'beanstalk-bounce') {
    const laneXs = [w * 0.24, w * 0.5, w * 0.76];
    const upcoming = snap.upcoming || [];
    upcoming.forEach((tier, idx) => {
      const ty = h * (0.76 - idx * 0.12);
      for (let l = 0; l < 3; l++) {
        const active = l === tier.lane;
        g.save();
        g.fillStyle = active ? (tier.golden ? PALETTE.yellow : PALETTE.mint) : 'rgba(34,22,62,0.55)';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(laneXs[l] - 46, ty - 14, 92, 28, 12);
        g.fill();
        g.stroke();
        if (active) SCENES.drawCelText(g, tier.golden ? '⚡+2' : 'SPRING', laneXs[l], ty + 1, 12, INK);
        g.restore();
      }
    });
    const sorted = [...(snap.players || [])].sort((a, b) => b.height - a.height);
    sorted.forEach((p, idx) => {
      const px = p.id === myPlayerId ? laneXs[p.lane] : w * (0.1 + idx * 0.11);
      const py = p.id === myPlayerId ? h * 0.86 : h * 0.16;
      drawNamedPuppet(g, p, px, py, p.id === myPlayerId ? 64 : 44, t, {
        expr: p.stun ? 'shocked' : 'hyped',
        subLabel: `FL ${p.height}`,
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
      });
    });
    return;
  }

  if (kind === 'face-warp-live') {
    // Left half: Target Alfonso; Right half: Your live draggable Alfonso!
    const drawWarpedAlfonso = (cx, cy, rad, offsets, interactive) => {
      g.save();
      g.fillStyle = '#FFF6E8';
      g.strokeStyle = INK;
      g.lineWidth = 5;
      const pts = (snap.basePins || []).map((bp, i) => ({
        x: cx + (bp.x - 0.5 + (offsets[i]?.dx || 0)) * rad * 2,
        y: cy + (bp.y - 0.5 + (offsets[i]?.dy || 0)) * rad * 2,
      }));
      // Draw stretchy alpaca head polygon around pins!
      g.beginPath();
      const order = [4, 1, 3, 5, 2, 0];
      order.forEach((idx, k) => {
        const pt = pts[idx];
        if (!pt) return;
        if (k === 0) g.moveTo(pt.x, pt.y);
        else g.lineTo(pt.x, pt.y);
      });
      g.closePath();
      g.fill();
      g.stroke();
      // Eyes & snout inside warped face
      g.fillStyle = INK;
      g.beginPath();
      g.arc(cx - rad * 0.22, cy - rad * 0.06, 8, 0, Math.PI * 2);
      g.arc(cx + rad * 0.22, cy - rad * 0.06, 8, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#FF8C8C';
      g.beginPath();
      g.ellipse(cx, cy + rad * 0.16, 20, 12, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      if (interactive) {
        pts.forEach((pt, idx) => {
          g.fillStyle = faceDragState?.activePin === idx ? PALETTE.magenta : PALETTE.yellow;
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        });
      }
      g.restore();
    };

    const rad = Math.min(w * 0.22, h * 0.34);
    SCENES.drawComicPill(g, 'TARGET PHOTO', w * 0.26, 30, PALETTE.cyan, INK, 14);
    drawWarpedAlfonso(w * 0.26, h * 0.52, rad, snap.targetOffsets || [], false);

    const me = (snap.players || []).find((p) => p.id === myPlayerId) || snap.players?.[0];
    SCENES.drawComicPill(g, `YOUR WARP: ${me?.scorePct || 50}%`, w * 0.74, 30, PALETTE.yellow, INK, 14);
    if (me) drawWarpedAlfonso(w * 0.74, h * 0.52, rad, me.offsets || [], true);
    return;
  }

  if (kind === 'slaparazzi-live') {
    const cx = (snap.cam?.x || 0.5) * w;
    const cy = (snap.cam?.y || 0.5) * h;
    const box = minDim * 0.32;
    g.save();
    g.strokeStyle = PALETTE.yellow;
    g.lineWidth = 6;
    g.strokeRect(cx - box / 2, cy - box / 2, box, box);
    SCENES.drawCelText(g, `📸 ${snap.snapTimer}s`, cx, cy - box / 2 - 16, 16, PALETTE.yellow);
    g.restore();
    for (const p of snap.players || []) {
      drawNamedPuppet(g, p, p.x * w, p.y * h, 60, t, {
        expr: 'hyped',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        subLabel: `★${p.photoPts}`,
      });
    }
    if (snap.flashAlpha > 0.05) {
      g.fillStyle = `rgba(255,255,255,${snap.flashAlpha * 0.75})`;
      g.fillRect(0, 0, w, h);
    }
    return;
  }

  if (kind === 'paint-studio-splat') {
    const cols = snap.cols || 12;
    const rows = snap.rows || 8;
    const cw = w / cols;
    const ch = h / rows;
    const grid = snap.grid || [];
    const pls = snap.players || [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const owner = grid[r * cols + c];
        if (owner >= 0 && pls[owner]) {
          g.fillStyle = pls[owner].color;
          g.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
        }
      }
    }
    if (snap.barrel?.active) {
      drawProp(g, 'tvGremlin', snap.barrel.x * w, snap.barrel.y * h, 56, 56, Math.sin(t * 6) * 0.15);
      SCENES.drawCelText(g, '🎨 BOOM!', snap.barrel.x * w, snap.barrel.y * h - 34, 13, PALETTE.yellow);
    }
    for (const p of pls) {
      drawNamedPuppet(g, p, p.x * w, p.y * h, 56, t, {
        expr: 'hyped',
        ringColor: p.color,
        subLabel: `${p.pct}%`,
      });
    }
    return;
  }

  if (kind === 'eatsa-ramen-feast') {
    const cx = w * 0.5;
    const cy = h * 0.52;
    const r = minDim * 0.42;
    g.save();
    g.fillStyle = '#E8A849';
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#D93829';
    g.beginPath();
    g.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
    g.fill();
    g.restore();

    for (const b of snap.bites || []) {
      const bx = cx + (b.x - 0.5) * minDim;
      const by = cy + (b.y - 0.5) * minDim;
      g.fillStyle = b.truffle ? PALETTE.yellow : b.hp > 1 ? '#C97B35' : '#FFF1A8';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(bx, by, b.truffle ? 15 : 12, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    for (const p of snap.players || []) {
      drawNamedPuppet(g, p, cx + (p.x - 0.5) * minDim, cy + (p.y - 0.5) * minDim, 56, t, {
        expr: 'happy',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        subLabel: `🍕${p.pts}`,
      });
    }
    return;
  }

  if (kind === 'scoop-island') {
    for (const dr of snap.drops || []) {
      const sx = dr.x * w;
      const sy = dr.y * h;
      g.save();
      g.fillStyle = 'rgba(18,16,26,0.35)';
      g.beginPath();
      g.ellipse(sx, sy + 12, 22 * (1.2 - dr.z * 0.5), 10, 0, 0, Math.PI * 2);
      g.fill();
      const fallY = sy - dr.z * 140;
      g.fillStyle = dr.color;
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(sx, fallY, dr.type === 'gold' ? 20 : 16, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      if (dr.type === 'chili') SCENES.drawCelText(g, '🌶️', sx, fallY, 18, PALETTE.cream);
      else if (dr.type === 'gold') SCENES.drawCelText(g, '★3', sx, fallY, 13, INK);
      g.restore();
    }
    for (const p of snap.players || []) {
      drawNamedPuppet(g, p, p.x * w, p.y * h, 58, t, {
        expr: 'happy',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        subLabel: `🍨${p.scoops}`,
      });
    }
    return;
  }

  if (kind === 'paths-of-peril-tv') {
    for (const s of snap.segs || []) {
      g.save();
      g.fillStyle = 'rgba(29, 233, 233, 0.34)';
      g.strokeStyle = PALETTE.cyan;
      g.lineWidth = 4;
      g.fillRect(s.x * w, s.y * h, s.w * w, s.h * h);
      g.strokeRect(s.x * w, s.y * h, s.w * w, s.h * h);
      g.restore();
    }
    SCENES.drawCelText(g, '🎤 GOAL', w * 0.91, h * 0.5, 18, PALETTE.yellow);
    for (const p of snap.players || []) {
      drawNamedPuppet(g, p, p.x * w, p.y * h, 50, t, {
        expr: p.finished ? 'hyped' : 'panic',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
      });
    }
    return;
  }

  if (kind === 'platform-drop-run') {
    for (const pt of snap.plats || []) {
      const wobX = pt.wobble > 0 ? Math.sin(t * 45) * 4 : 0;
      g.save();
      g.fillStyle = pt.boost ? PALETTE.yellow : pt.wobble > 0.6 ? PALETTE.magenta : '#2A1D4B';
      g.strokeStyle = PALETTE.cyan;
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(pt.x * w + wobX, pt.y * h, pt.w * w, pt.h * h, 10);
      g.fill();
      g.stroke();
      if (pt.boost) SCENES.drawCelText(g, '⚡⚡', (pt.x + pt.w / 2) * w, (pt.y + pt.h / 2) * h, 16, INK);
      g.restore();
    }
    for (const p of snap.players || []) {
      if (!p.alive) continue;
      drawNamedPuppet(g, p, p.x * w, p.y * h - p.z * 70, 52, t, {
        expr: p.finished ? 'hyped' : 'panic',
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
      });
    }
    return;
  }

  if (kind === 'domination-mallet') {
    // Glowing Sweet-Spot Rhythm Bar across top!
    const bw = Math.min(w * 0.82, 480);
    const bx = (w - bw) / 2;
    const by = h * 0.16;
    g.save();
    g.fillStyle = PALETTE.plum950;
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.roundRect(bx, by, bw, 36, 16);
    g.fill();
    g.stroke();
    // Gold sweet spot center
    g.fillStyle = PALETTE.yellow;
    g.fillRect(bx + bw * 0.39, by + 3, bw * 0.22, 30);
    // Moving needle
    const nx = bx + (snap.needle || 0.5) * bw;
    g.fillStyle = PALETTE.magenta;
    g.fillRect(nx - 6, by - 6, 12, 48);
    g.strokeRect(nx - 6, by - 6, 12, 48);
    g.restore();

    const list = snap.players || [];
    list.forEach((p, i) => {
      const px = w * ((i + 0.5) / Math.max(1, list.length));
      drawNamedPuppet(g, p, px, h * 0.64, Math.min(76, w / Math.max(4, list.length) * 0.65), t, {
        expr: p.swing ? 'hyped' : 'happy',
        rot: p.swing ? 0.22 : 0,
        ringColor: p.id === myPlayerId ? PALETTE.yellow : null,
        subLabel: `🔨 ${p.score}`,
      });
    });
    return;
  }

  if (kind === 'crowd-counter-hotel') {
    SCENES.drawComicPill(
      g,
      snap.subPhase === 'watch'
        ? `COUNT ALL OF THIS STAR! (${snap.phaseTimer}s)`
        : snap.subPhase === 'guess'
        ? `LOCK YOUR COUNT!! (${snap.phaseTimer}s)`
        : `TRUE COUNT WAS ${snap.trueCount}!!`,
      w * 0.5,
      28,
      PALETTE.yellow,
      INK,
      15
    );
    drawCastPuppet(g, snap.targetCast || 'alpaca', 'hyped', 62, 62, 68, { sticker: true });
    // Dressing room doors
    for (let row = 0; row < 3; row++) {
      const dy = h * (0.26 + row * 0.22);
      g.fillStyle = '#3F2D6B';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.fillRect(10, dy - 30, 32, 60);
      g.strokeRect(10, dy - 30, 32, 60);
      g.fillRect(w - 42, dy - 30, 32, 60);
      g.strokeRect(w - 42, dy - 30, 32, 60);
    }
    for (const a of snap.visibleActors || []) {
      drawCastPuppet(g, a.castId, 'happy', a.x * w, a.y * h, 64, { flipX: a.dir < 0, bob: Math.sin(t * 14) * 5 });
    }
    return;
  }

  if (kind === 'spotlight-tag-lava') {
    const cols = snap.cols || 8;
    const rows = snap.rows || 6;
    const cw = w / cols;
    const ch = h / rows;
    // Bubbling ramen broth background!
    g.fillStyle = '#E86A33';
    g.fillRect(0, 0, w, h);
    const tiles = snap.tiles || [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const st = tiles[r * cols + c];
        if (st === 0) continue;
        g.fillStyle = st === 2 ? '#FFE8A3' : '#FF5A26';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(c * cw + 4, r * ch + 4, cw - 8, ch - 8, 8);
        g.fill();
        g.stroke();
      }
    }
    for (const p of snap.players || []) {
      if (!p.alive) continue;
      drawNamedPuppet(g, p, p.x * w, p.y * h, 54, t, {
        expr: 'panic',
        ringColor: p.id === myPlayerId ? PALETTE.cyan : null,
      });
    }
    return;
  }

  if (kind === 'piranha-rhythm-jam') {
    // Giant sleepy Kaiju Mikan at top!
    const woke = (snap.players || []).some((p) => !p.alive);
    drawCastPuppet(g, 'calico', woke ? 'shocked' : 'idle', w * 0.5, h * 0.28, Math.min(156, minDim * 0.34), {
      sticker: true,
      bob: Math.sin(t * 2.5) * 6,
      speech: snap.subPhase === 'demo' ? 'Zzz… listen!' : 'Repeat it!!',
    });
    // 4 Glowing Color Drum Pads!
    const pads = snap.pads || [];
    pads.forEach((pd, i) => {
      const px = w * (0.2 + i * 0.2);
      const py = h * 0.64;
      const lit = snap.litPad === pd.id;
      g.save();
      g.fillStyle = pd.color;
      g.strokeStyle = lit ? '#FFFFFF' : INK;
      g.lineWidth = lit ? 7 : 4.5;
      g.beginPath();
      g.arc(px, py, lit ? 44 : 34, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      SCENES.drawCelText(g, pd.icon, px, py, 26, PALETTE.cream);
      g.restore();
    });
    const list = snap.players || [];
    list.forEach((p, i) => {
      const px = w * ((i + 0.5) / Math.max(1, list.length));
      drawNamedPuppet(g, p, px, h * 0.87, 46, t, {
        expr: !p.alive ? 'shocked' : p.stepIdx >= snap.seqLen ? 'hyped' : 'happy',
        subLabel: p.alive ? `${p.stepIdx}/${snap.seqLen}` : '🙀',
      });
    });
  }
}
