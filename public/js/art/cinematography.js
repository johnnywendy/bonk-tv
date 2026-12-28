import { PALETTE } from './palette.js';

const INK = PALETTE.ink || '#12101A';

/**
 * BONK TV!! Shared Canvas 2D Cinematography & Depth Primitives
 * Unlocks genuine camera diversity (Hyper-Zoom Macro, First-Person POV,
 * Dollhouse Architectural Cutaway, 3/4 Isometric Diorama, Vanishing-Point Chase,
 * and Diegetic Hardware Frames like 1970s Curved CRT TVs) while keeping the
 * chunky cel-shaded BONK TV!! visual identity.
 */
export const CINE = {
  /**
   * 1-Point Perspective Floor / Table / Stage Planks receding toward (vx, vy).
   */
  drawPerspectiveFloor(g, {
    x0 = 0,
    x1 = 400,
    topY = 200,
    botY = 500,
    topInset = 60,
    vx = null,
    vy = null,
    cols = 7,
    rows = 5,
    topColor = '#B6723B',
    botColor = '#7C431C',
    seamColor = 'rgba(18, 16, 26, 0.34)',
    edgeColor = '#4A240E',
    edgeLipH = 0,
    checkerColors = null,
  } = {}) {
    const w = x1 - x0;
    const tx0 = x0 + topInset;
    const tx1 = x1 - topInset;
    const vpX = vx ?? (x0 + w * 0.5);
    const vpY = vy ?? (topY - (botY - topY) * 0.65);

    g.save();
    // Base trapezoid surface
    const grad = g.createLinearGradient(0, topY, 0, botY);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, botColor);
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(tx0, topY);
    g.lineTo(tx1, topY);
    g.lineTo(x1, botY);
    g.lineTo(x0, botY);
    g.closePath();
    g.fill();

    // Optional perspective checkerboard / plank banding
    g.save();
    g.clip();
    if (checkerColors && checkerColors.length >= 2) {
      for (let r = 0; r < rows; r++) {
        const f0 = Math.pow(r / rows, 1.55);
        const f1 = Math.pow((r + 1) / rows, 1.55);
        const yA = topY + (botY - topY) * f0;
        const yB = topY + (botY - topY) * f1;
        const lxA = tx0 + (x0 - tx0) * f0;
        const rxA = tx1 + (x1 - tx1) * f0;
        const lxB = tx0 + (x0 - tx0) * f1;
        const rxB = tx1 + (x1 - tx1) * f1;
        for (let c = 0; c < cols; c++) {
          if ((r + c) % 2 === 1) continue;
          const u0 = c / cols;
          const u1 = (c + 1) / cols;
          g.fillStyle = checkerColors[1];
          g.beginPath();
          g.moveTo(lxA + (rxA - lxA) * u0, yA);
          g.lineTo(lxA + (rxA - lxA) * u1, yA);
          g.lineTo(lxB + (rxB - lxB) * u1, yB);
          g.lineTo(lxB + (rxB - lxB) * u0, yB);
          g.closePath();
          g.fill();
        }
      }
    }

    // Converging perspective plank seams toward vanishing point
    g.strokeStyle = seamColor;
    g.lineWidth = 2.2;
    for (let c = 1; c < cols; c++) {
      const u = c / cols;
      const bx = x0 + w * u;
      // Project line from bottom edge toward vanishing point, clipped to topY
      const denom = Math.max(1, botY - vpY);
      const tTop = (topY - vpY) / denom;
      const topX = vpX + (bx - vpX) * tTop;
      g.beginPath();
      g.moveTo(topX, topY);
      g.lineTo(bx, botY);
      g.stroke();
    }

    // Foreshortened horizontal depth rows (tighter near horizon, wider in foreground)
    for (let r = 1; r < rows; r++) {
      const f = Math.pow(r / rows, 1.6);
      const ry = topY + (botY - topY) * f;
      g.beginPath();
      g.moveTo(x0 - 10, ry);
      g.lineTo(x1 + 10, ry);
      g.stroke();
    }

    // Top-horizon ambient occlusion shade
    const ao = g.createLinearGradient(0, topY, 0, topY + (botY - topY) * 0.28);
    ao.addColorStop(0, 'rgba(18, 12, 30, 0.34)');
    ao.addColorStop(1, 'rgba(18, 12, 30, 0)');
    g.fillStyle = ao;
    g.fillRect(x0, topY, w, (botY - topY) * 0.28);
    g.restore();

    // Crisp outer outline
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(tx0, topY);
    g.lineTo(tx1, topY);
    g.lineTo(x1, botY);
    g.lineTo(x0, botY);
    g.closePath();
    g.stroke();

    // Optional thick foreground lip (table edge / stage apron)
    if (edgeLipH > 0) {
      g.fillStyle = edgeColor;
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.fillRect(x0, botY, w, edgeLipH);
      g.strokeRect(x0, botY, w, edgeLipH);
    }
    g.restore();
  },

  /**
   * Soft-focus macro shallow-DOF studio bokeh backdrop (makes foreground macro subjects pop!).
   */
  drawMacroBokehBackdrop(g, w, h, t, {
    topColor = '#281642',
    midColor = '#46216A',
    botColor = '#1E1132',
    bokehColors = ['rgba(255, 224, 51, 0.22)', 'rgba(255, 130, 180, 0.2)', 'rgba(29, 233, 233, 0.16)', 'rgba(255, 246, 229, 0.18)'],
    orbCount = 14,
  } = {}) {
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, topColor);
    bg.addColorStop(0.52, midColor);
    bg.addColorStop(1, botColor);
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Out-of-focus studio vanity bokeh circles
    for (let i = 0; i < orbCount; i++) {
      const ox = ((i * 89 + 41) % 100) * 0.01 * w + Math.sin(t * (0.6 + (i % 3) * 0.2) + i) * 9;
      const oy = ((i * 57 + 19) % 100) * 0.01 * h + Math.cos(t * 0.5 + i * 1.4) * 7;
      const r = 18 + (i % 5) * 12;
      const col = bokehColors[i % bokehColors.length];
      g.fillStyle = col;
      g.beginPath();
      g.arc(ox, oy, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      g.lineWidth = 2;
      g.stroke();
    }

    // Soft peripheral macro lens vignette
    const vig = g.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(10, 6, 20, 0.48)');
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);
    g.restore();
  },

  /**
   * Builds a subtly bulged 1970s curved CRT cathode-ray glass tube path.
   */
  traceCurvedCRTScreen(g, x, y, w, h, bulge = 12) {
    const r = Math.min(26, w * 0.09, h * 0.12);
    g.beginPath();
    g.moveTo(x + r, y);
    g.quadraticCurveTo(x + w * 0.5, y - bulge, x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.quadraticCurveTo(x + w + bulge * 0.75, y + h * 0.5, x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.quadraticCurveTo(x + w * 0.5, y + h + bulge, x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.quadraticCurveTo(x - bulge * 0.75, y + h * 0.5, x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  },

  /**
   * Curved CRT glass specular sheen, scanlines, and tube-edge shadow rim.
   * Call inside a clipped curved CRT path!
   */
  drawCRTGlassOverlay(g, x, y, w, h, { scanlineAlpha = 0.2, glareAlpha = 0.24 } = {}) {
    g.save();
    // Subtle horizontal phosphor scanlines
    g.fillStyle = `rgba(8, 6, 16, ${scanlineAlpha})`;
    for (let sy = y - 12; sy < y + h + 14; sy += 5) {
      g.fillRect(x - 14, sy, w + 28, 2);
    }

    // Upper-left curved glass specular reflection streak
    g.fillStyle = `rgba(255, 255, 255, ${glareAlpha})`;
    g.beginPath();
    g.moveTo(x + w * 0.08, y + h * 0.06);
    g.quadraticCurveTo(x + w * 0.34, y + h * 0.02, x + w * 0.52, y + h * 0.09);
    g.quadraticCurveTo(x + w * 0.26, y + h * 0.14, x + w * 0.09, y + h * 0.34);
    g.closePath();
    g.fill();

    // Inner tube shadow vignette (sells thick recessed glass curvature!)
    const rim = g.createRadialGradient(
      x + w * 0.5,
      y + h * 0.5,
      Math.min(w, h) * 0.36,
      x + w * 0.5,
      y + h * 0.5,
      Math.max(w, h) * 0.66
    );
    rim.addColorStop(0, 'rgba(0,0,0,0)');
    rim.addColorStop(0.76, 'rgba(10, 6, 22, 0.16)');
    rim.addColorStop(1, 'rgba(6, 4, 16, 0.62)');
    g.fillStyle = rim;
    g.fillRect(x - 16, y - 16, w + 32, h + 32);
    g.restore();
  },

  /**
   * Backlit 1970s Analog VU Signal Strength Meter with real pivoting needle & mint HD zone.
   */
  drawAnalogVUMeter(g, x, y, w, h, value01, { locked = false } = {}) {
    const v = Math.max(0, Math.min(1, value01));
    g.save();
    // Recessed meter housing
    g.fillStyle = '#181424';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath();
    g.roundRect(x, y, w, h, 9);
    g.fill();
    g.stroke();

    // Warm backlit dial face (glows brighter mint-cream when HD-locked!)
    const pad = 4;
    const face = g.createLinearGradient(x, y, x, y + h);
    if (locked) {
      face.addColorStop(0, '#D1FAE5');
      face.addColorStop(1, '#6EE7B7');
    } else {
      face.addColorStop(0, '#FEF3C7');
      face.addColorStop(1, '#FDE68A');
    }
    g.fillStyle = face;
    g.beginPath();
    g.roundRect(x + pad, y + pad, w - pad * 2, h - pad * 2, 6);
    g.fill();

    g.save();
    g.beginPath();
    g.roundRect(x + pad, y + pad, w - pad * 2, h - pad * 2, 6);
    g.clip();

    const pivotX = x + w * 0.5;
    const pivotY = y + h + h * 0.18;
    const arcR = Math.min(w * 0.54, h * 0.92);
    const startA = -Math.PI * 0.82;
    const endA = -Math.PI * 0.18;

    // Red-to-yellow-to-mint scale arc
    g.lineWidth = 5;
    g.strokeStyle = '#EF4444';
    g.beginPath();
    g.arc(pivotX, pivotY, arcR, startA, startA + (endA - startA) * 0.45);
    g.stroke();

    g.strokeStyle = '#F59E0B';
    g.beginPath();
    g.arc(pivotX, pivotY, arcR, startA + (endA - startA) * 0.45, startA + (endA - startA) * 0.78);
    g.stroke();

    g.strokeStyle = '#10B981';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(pivotX, pivotY, arcR, startA + (endA - startA) * 0.78, endA);
    g.stroke();

    // Fine tick marks along scale
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    for (let i = 0; i <= 8; i++) {
      const a = startA + (endA - startA) * (i / 8);
      const r0 = arcR - 6;
      const r1 = arcR + (i % 2 === 0 ? 4 : 1);
      g.beginPath();
      g.moveTo(pivotX + Math.cos(a) * r0, pivotY + Math.sin(a) * r0);
      g.lineTo(pivotX + Math.cos(a) * r1, pivotY + Math.sin(a) * r1);
      g.stroke();
    }

    // Pivoting red analog needle
    const needleA = startA + (endA - startA) * v;
    g.strokeStyle = '#DC2626';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pivotX, pivotY);
    g.lineTo(pivotX + Math.cos(needleA) * (arcR + 4), pivotY + Math.sin(needleA) * (arcR + 4));
    g.stroke();

    // Pivot cap
    g.fillStyle = INK;
    g.beginPath();
    g.arc(pivotX, pivotY - h * 0.16, 7, 0, Math.PI * 2);
    g.fill();

    // Subtle vintage "VU" & "HD" markings etched onto the warm backlit meter face
    g.fillStyle = 'rgba(18, 16, 26, 0.72)';
    g.font = '900 9px "Fredoka", sans-serif';
    g.textAlign = 'left';
    g.fillText('VU', x + pad + 5, y + h - pad - 4);
    g.fillStyle = '#047857';
    g.textAlign = 'right';
    g.fillText('HD', x + w - pad - 5, y + h - pad - 4);

    // Subtle glass glare across upper bezel
    g.fillStyle = 'rgba(255,255,255,0.34)';
    g.fillRect(x + pad, y + pad, w - pad * 2, (h - pad * 2) * 0.34);
    g.restore();
    g.restore();
  },

  /**
   * Chunky 1970s knurled rotary VHF channel knob.
   */
  drawRotaryKnob(g, cx, cy, r, angle = 0, { bodyColor = '#334155', capColor = '#E2E8F0', accentColor = PALETTE.yellow } = {}) {
    g.save();
    g.translate(cx, cy);
    // Cast drop shadow
    g.fillStyle = 'rgba(12, 8, 20, 0.5)';
    g.beginPath();
    g.arc(2, 4, r, 0, Math.PI * 2);
    g.fill();

    // Knurled outer ring
    g.rotate(angle);
    g.fillStyle = bodyColor;
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Grip ridges
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.beginPath();
      g.moveTo(Math.cos(a) * (r * 0.62), Math.sin(a) * (r * 0.62));
      g.lineTo(Math.cos(a) * (r * 0.92), Math.sin(a) * (r * 0.92));
      g.stroke();
    }

    // Brushed metallic center cap
    g.fillStyle = capColor;
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Indicator pointer notch
    g.fillStyle = accentColor;
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(-3, -r * 0.92, 6, r * 0.56, 3);
    g.fill();
    g.stroke();
    g.restore();
  },

  /**
   * Thick Dollhouse / Architectural Cutaway floor beam slab with exposed joists & bolts.
   */
  drawCutawaySlab(g, x, y, w, h, {
    topColor = '#B46930',
    beamColor = '#5B3418',
    joistColor = '#3E210E',
    boltColor = '#CBD5E1',
    cutouts = [], // array of { x0, x1 } gaps for trapdoors/stairs!
  } = {}) {
    g.save();
    // Build solid spans around cutouts
    const sorted = [...cutouts].sort((a, b) => a.x0 - b.x0);
    const spans = [];
    let cur = x;
    for (const gap of sorted) {
      if (gap.x0 > cur) spans.push([cur, gap.x0]);
      cur = Math.max(cur, gap.x1);
    }
    if (cur < x + w) spans.push([cur, x + w]);

    for (const [sx0, sx1] of spans) {
      const sw = sx1 - sx0;
      // Drop shadow cast into cellar below
      g.fillStyle = 'rgba(8, 5, 16, 0.48)';
      g.fillRect(sx0, y + h, sw, 10);

      // Structural timber beam body
      g.fillStyle = beamColor;
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.fillRect(sx0, y, sw, h);
      g.strokeRect(sx0, y, sw, h);

      // Top oak decking veneer strip
      g.fillStyle = topColor;
      g.fillRect(sx0 + 1, y + 1, sw - 2, Math.max(4, h * 0.26));

      // Exposed cross-section floor joists & rivets
      const step = 36;
      for (let jx = sx0 + 14; jx < sx1 - 12; jx += step) {
        g.fillStyle = joistColor;
        g.strokeStyle = INK;
        g.lineWidth = 2;
        g.fillRect(jx - 6, y + h * 0.34, 12, h * 0.52);
        g.strokeRect(jx - 6, y + h * 0.34, 12, h * 0.52);
        g.fillStyle = boltColor;
        g.beginPath();
        g.arc(jx, y + h * 0.6, 2.3, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  },

  /**
   * Mechanical zig-zag brass/steel coil spring between two anchor points.
   */
  drawCoilSpring(g, x1, y1, x2, y2, { coils = 6, width = 10, color = '#F59E0B', lineWidth = 4 } = {}) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';

    const buildPath = () => {
      g.beginPath();
      g.moveTo(x1, y1);
      for (let i = 1; i <= coils; i++) {
        const f = (i - 0.5) / coils;
        const side = i % 2 === 0 ? 1 : -1;
        g.lineTo(x1 + dx * f + nx * width * side, y1 + dy * f + ny * width * side);
      }
      g.lineTo(x2, y2);
    };

    buildPath();
    g.strokeStyle = INK;
    g.lineWidth = lineWidth + 4;
    g.stroke();
    buildPath();
    g.strokeStyle = color;
    g.lineWidth = lineWidth;
    g.stroke();
    g.restore();
  },

  /**
   * Grounding oval contact shadow anchoring puppets/props to perspective planes.
   */
  drawGroundedShadow(g, cx, cy, rx, ry, alpha = 0.28) {
    g.save();
    g.fillStyle = `rgba(14, 10, 26, ${alpha})`;
    g.beginPath();
    g.ellipse(cx, cy, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  },

  /**
   * Expressive First-Person POV foreground cartoon gloved hand/paw entering from frame edge.
   */
  drawPOVGlove(g, x, y, {
    scale = 1,
    rot = 0,
    pose = 'reach', // 'reach' | 'grab' | 'hold'
    gloveColor = '#FFFDF7',
    cuffColor = '#FF2E88',
    sleeveColor = '#3B285E',
  } = {}) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(scale, scale);

    // Long forearm sleeve extending continuously off the bottom frame edge (never floating!)
    g.fillStyle = sleeveColor;
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.roundRect(-25, 34, 50, 280, 12);
    g.fill();
    g.stroke();
    // Subtle sleeve highlight stripe for roundness
    g.fillStyle = 'rgba(255, 255, 255, 0.1)';
    g.fillRect(-16, 42, 10, 250);

    // Bold cartoon wrist cuff
    g.fillStyle = cuffColor;
    g.beginPath();
    g.roundRect(-29, 24, 58, 22, 9);
    g.fill();
    g.stroke();

    // Palm
    g.fillStyle = gloveColor;
    g.beginPath();
    g.ellipse(0, 4, 30, 26, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Fingers (spread for reaching, curled for grabbing/holding)
    const curled = pose === 'grab' || pose === 'hold';
    const fingerLen = curled ? 16 : 30;
    const fingerOffsets = [-21, -8, 6, 19];
    for (let i = 0; i < fingerOffsets.length; i++) {
      const fx = fingerOffsets[i];
      const tilt = (i - 1.5) * (curled ? 0.08 : 0.14);
      g.save();
      g.translate(fx, -12);
      g.rotate(tilt);
      g.fillStyle = gloveColor;
      g.beginPath();
      g.roundRect(-7, -fingerLen, 14, fingerLen + 10, 7);
      g.fill();
      g.stroke();
      g.restore();
    }

    // Thumb on left side
    g.save();
    g.translate(-26, 2);
    g.rotate(curled ? -0.45 : -0.82);
    g.fillStyle = gloveColor;
    g.beginPath();
    g.roundRect(-7, -22, 15, 28, 7);
    g.fill();
    g.stroke();
    g.restore();

    // Classic 3-stripe cartoon glove knuckle stitches
    g.strokeStyle = INK;
    g.lineWidth = 2.6;
    g.lineCap = 'round';
    for (const sx of [-10, 0, 10]) {
      g.beginPath();
      g.moveTo(sx, 2);
      g.lineTo(sx * 0.85, 16);
      g.stroke();
    }

    g.restore();
  },

  /**
   * Diegetic peripheral danger vignette (zero text needed when danger spikes!).
   */
  drawDangerVignette(g, w, h, intensity = 0.5, color = '255, 46, 136') {
    if (intensity <= 0.01) return;
    g.save();
    const grad = g.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.28,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.7
    );
    grad.addColorStop(0, `rgba(${color}, 0)`);
    grad.addColorStop(1, `rgba(${color}, ${Math.min(0.75, intensity * 0.65)})`);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.restore();
  },
};
