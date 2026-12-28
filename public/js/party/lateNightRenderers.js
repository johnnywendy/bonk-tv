import { PALETTE } from '../art/palette.js';
import { SCENES } from '../art/sceneBackdrops.js';
import { drawCastPuppet } from '../art/castIllustrator.js';
import { renderCastSVG } from '../art/castIllustrator.js';
import { soundEngine } from '../audio/soundEngine.js';
import { CINE } from '../art/cinematography.js';

const INK = PALETTE.ink || '#12101A';

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * Renders bespoke, dimensional Channel 88 Late Night studio sets & diegetic hardware worlds
 * onto the stage canvas while the themed Late Night broadcast console docks crisply below.
 */
export function renderLateNightBackdrop(g, w, h, t, snap, meta) {
  const kind = snap?.kind;

  // ===========================================================================
  // 1. FAKE NEWS AT 11!! (Broadcast Newsroom Studio + Alfonso at Curved Anchor Desk + Floor!)
  // ===========================================================================
  if (kind === 'fake-news') {
    const deskY = Math.max(150, Math.min(h * 0.34, 215));
    g.save();
    // Deep broadcast newsroom gradient + backlit studio glass world-map projection
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0B1636');
    bg.addColorStop(0.45, '#172554');
    bg.addColorStop(1, '#090D1F');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 1-Point Perspective Glossy Navy-and-Gold Newsroom Floor beneath the anchor desk!
    CINE.drawPerspectiveFloor(g, {
      x0: -68,
      x1: w + 68,
      topY: deskY + 28,
      botY: h,
      topInset: 48,
      vx: w * 0.5,
      vy: deskY - 60,
      cols: 8,
      rows: 5,
      topColor: '#1E3A8A',
      botColor: '#090F24',
      seamColor: 'rgba(56, 189, 248, 0.24)',
      edgeColor: '#FACC15',
      edgeLipH: 6,
    });

    // Subtle backlit latitude/longitude globe rings behind anchor desk
    g.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    g.lineWidth = 2;
    const gx = w * 0.5;
    const gy = deskY - 56;
    g.beginPath(); g.arc(gx, gy, 74, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(gx, gy, 36, 74, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(gx, gy, 74, 26, 0, 0, Math.PI * 2); g.stroke();
    // Sweeping blue & crimson studio newsroom light beams
    for (const [bx, col, dir] of [[w * 0.14, 'rgba(56, 189, 248, 0.20)', 1], [w * 0.86, 'rgba(239, 68, 68, 0.20)', -1]]) {
      const sway = Math.sin(t * 1.4 + dir) * 24;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(bx - 12, 0); g.lineTo(bx + 12, 0);
      g.lineTo(bx + sway + 56, deskY); g.lineTo(bx + sway - 56, deskY);
      g.closePath();
      g.fill();
    }

    // Glowing overhead "CH 88 ACTION NEWS" glass header sign + ON AIR tally lamp
    g.fillStyle = '#0F172A';
    g.strokeStyle = '#38BDF8';
    g.lineWidth = 3;
    g.beginPath(); g.roundRect(w * 0.5 - 108, 10, 216, 26, 8); g.fill(); g.stroke();
    g.fillStyle = Math.sin(t * 7) > -0.2 ? '#EF4444' : '#7F1D1D';
    g.beginPath(); g.arc(w * 0.5 - 92, 23, 5.5, 0, Math.PI * 2); g.fill();
    SCENES.drawCelText(g, 'CH 88 ACTION NEWS', w * 0.5 + 8, 24, 11.5, '#FEF08A');

    // Alfonso news anchor sitting BEHIND the 3D curved news desk (sticker: false!)
    const isReveal = snap?.subPhase === 'reveal';
    drawCastPuppet(g, 'alpaca', isReveal ? 'shocked' : 'smug', w * 0.5, deskY - 34, Math.min(96, w * 0.25), {
      sticker: false,
      bob: Math.sin(t * 3.5) * 2.5,
      armWave: isReveal ? t * 10 : t * 2.5,
    });

    // Cast drop shadow of the curved anchor desk onto the newsroom floor
    CINE.drawGroundedShadow(g, w * 0.5, deskY + 58, w * 0.44, 14, 0.45);

    // 3D Curved Broadcast News Anchor Desk overlapping Alfonso's waist!
    g.fillStyle = '#1E3A8A';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.05, deskY - 6);
    g.quadraticCurveTo(w * 0.5, deskY + 12, w * 0.95, deskY - 6);
    g.lineTo(w * 0.91, deskY + 46);
    g.quadraticCurveTo(w * 0.5, deskY + 60, w * 0.09, deskY + 46);
    g.closePath();
    g.fill(); g.stroke();

    // Glossy polished walnut/cream top desk lip
    g.fillStyle = '#E2E8F0';
    g.beginPath();
    g.moveTo(w * 0.04, deskY - 12);
    g.quadraticCurveTo(w * 0.5, deskY + 6, w * 0.96, deskY - 12);
    g.lineTo(w * 0.95, deskY - 2);
    g.quadraticCurveTo(w * 0.5, deskY + 16, w * 0.05, deskY - 2);
    g.closePath();
    g.fill(); g.stroke();

    // Newsroom props on the anchor desk: stacked script pages, gooseneck desk mic, CH 88 coffee mug!
    g.fillStyle = '#FFFDF6';
    g.lineWidth = 2.5;
    g.fillRect(w * 0.5 - 38, deskY - 12, 30, 12);
    g.strokeRect(w * 0.5 - 38, deskY - 12, 30, 12);
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(w * 0.5 + 22, deskY - 4); g.quadraticCurveTo(w * 0.5 + 24, deskY - 26, w * 0.5 + 14, deskY - 30); g.stroke();
    g.fillStyle = '#334155';
    g.beginPath(); g.ellipse(w * 0.5 + 12, deskY - 31, 7, 5, -0.3, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#FACC15';
    g.beginPath(); g.roundRect(w * 0.5 + 48, deskY - 20, 16, 16, 3); g.fill(); g.stroke();

    // Scrolling Crimson BREAKING NEWS Lower-Third Ticker Bar integrated into the desk fascia!
    g.fillStyle = '#DC2626';
    g.fillRect(w * 0.11, deskY + 18, w * 0.78, 18);
    g.strokeStyle = '#FACC15';
    g.lineWidth = 2;
    g.strokeRect(w * 0.11, deskY + 18, w * 0.78, 18);
    SCENES.drawCelText(g, isReveal ? '★ TRUTH EXPOSED LIVE ON CH 88 ★' : '★ BREAKING: SPOT THE REAL HEADLINE ★', w * 0.5, deskY + 28, 9.5, '#FEF08A');
    g.restore();
    return;
  }

  // ===========================================================================
  // 2. CAPTION CHAOS!! (Tilted Halftone Sunday-Comic Panel + Banner + VU Applause Meter!)
  // ===========================================================================
  if (kind === 'caption-chaos' && snap.panel) {
    const p = snap.panel;
    const panelW = Math.min(w - 28, 360);
    const panelH = Math.max(182, Math.min(h * 0.40, 236));
    const px = (w - panelW) * 0.5;
    const py = 14;

    g.save();
    // Warm vintage Sunday-comic newsprint backdrop with crisp Ben-Day halftone dots!
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#FEF3C7');
    bg.addColorStop(0.58, '#FDE68A');
    bg.addColorStop(1, '#31124B');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    g.fillStyle = 'rgba(236, 72, 153, 0.16)';
    for (let dy = 12; dy < h * 0.58; dy += 18) {
      for (let dx = 10; dx < w; dx += 18) {
        g.beginPath(); g.arc(dx + (dy % 36 === 0 ? 9 : 0), dy, 3.2, 0, Math.PI * 2); g.fill();
      }
    }

    // Tilted 3D Sunday-Comic Illustrated Panel Frame with heavy offset ink shadow!
    g.save();
    g.translate(px + panelW * 0.5, py + panelH * 0.5);
    g.rotate(-0.018);
    g.translate(-(px + panelW * 0.5), -(py + panelH * 0.5));
    g.fillStyle = INK;
    g.beginPath(); g.roundRect(px + 6, py + 7, panelW, panelH, 12); g.fill();
    g.fillStyle = '#FFFDF6';
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.beginPath(); g.roundRect(px, py, panelW, panelH, 12); g.fill(); g.stroke();

    g.save();
    g.beginPath(); g.roundRect(px + 7, py + 7, panelW - 14, panelH - 14, 7); g.clip();
    g.translate(px + 7, py + 7);
    const iw = panelW - 14;
    const ih = panelH - 14;
    switch (p.scene) {
      case 'newsroom': SCENES.drawNewsroom(g, iw, ih, t); break;
      case 'sushi': SCENES.drawSushiKitchen(g, iw, ih, t); break;
      case 'kitchen': SCENES.drawCozyKitchen(g, iw, ih, t); break;
      case 'redcarpet': SCENES.drawRedCarpet(g, iw, ih, t); break;
      case 'popstage': SCENES.drawPopStage(g, iw, ih, t); break;
      case 'onsen': SCENES.drawOnsen(g, iw, ih, t); break;
      case 'rooftop': SCENES.drawNeonRooftop(g, iw, ih, t); break;
      case 'parlor': SCENES.drawIceCreamParlor(g, iw, ih, t); break;
      case 'laundromat': SCENES.drawLaundromat(g, iw, ih, t); break;
      case 'museum': SCENES.drawMuseumVault(g, iw, ih, t); break;
      case 'crosswalk': SCENES.drawCrosswalk(g, iw, ih, t); break;
      case 'arcade': SCENES.drawArcadeClaw(g, iw, ih, t); break;
      default: SCENES.drawVarietyStudio(g, iw, ih, t, { fever: false }); break;
    }

    const sz = Math.min(iw * 0.34, ih * 0.62, 108);
    CINE.drawGroundedShadow(g, iw * 0.27, ih * 0.84, sz * 0.38, 9, 0.32);
    CINE.drawGroundedShadow(g, iw * 0.73, ih * 0.84, sz * 0.38, 9, 0.32);
    drawCastPuppet(g, p.castA, p.exprA || 'panic', iw * 0.27, ih * 0.56, sz, { sticker: false, armWave: t * 8, rot: -0.06 });
    drawCastPuppet(g, p.castB, p.exprB || 'shocked', iw * 0.73, ih * 0.56, sz, { sticker: false, flipX: true, armWave: t * 6, rot: 0.06 });

    if (snap.subPhase === 'submit') {
      g.fillStyle = '#FFFDF6';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.roundRect(iw * 0.32, 10, iw * 0.42, 34, 14); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(iw * 0.42, 43); g.lineTo(iw * 0.34, 56); g.lineTo(iw * 0.49, 43); g.closePath(); g.fill(); g.stroke();
      SCENES.drawCelText(g, '“ ??? ”', iw * 0.53, 28, 13, PALETTE.magenta);
    }
    g.restore();

    // Analog Studio Applause VU Meter mounted on top-right comic frame corner!
    const vuVal = snap.subPhase === 'reveal' ? 0.84 + Math.sin(t * 14) * 0.1 : 0.32 + Math.sin(t * 3.5) * 0.14;
    CINE.drawAnalogVUMeter(g, px + panelW - 76, py - 4, 72, 34, vuVal, { locked: snap.subPhase === 'reveal' });
    g.restore();

    // Vintage Sunday-Paper Comic Strip Ribbon right below the tilted comic panel!
    const ribY = py + panelH + 22;
    g.save();
    g.translate(w * 0.5, ribY);
    g.rotate(0.015);
    g.fillStyle = '#FF2E88';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(-132, -13, 264, 26, 6); g.fill(); g.stroke();
    SCENES.drawCelText(g, '★ BONK SUNDAY FUNNIES • CH 88 ★', 0, 1, 10.5, '#FEF08A');
    g.restore();
    g.restore();
    return;
  }

  // ===========================================================================
  // 3. SPOT THE CHAMELEON!! (Police Interrogation Lineup Wall + Perspective Floor + Cam HUD!)
  // ===========================================================================
  if (kind === 'impostor-star') {
    const floorY = Math.max(158, Math.min(h * 0.34, 212));
    g.save();
    // Moody teal-slate detective lineup chamber!
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0B1922');
    bg.addColorStop(0.45, '#132A38');
    bg.addColorStop(1, '#091118');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 1-Point Perspective Concrete Detective Observation Room Floor below lineup platform!
    CINE.drawPerspectiveFloor(g, {
      x0: -68,
      x1: w + 68,
      topY: floorY + 22,
      botY: h,
      topInset: 44,
      vx: w * 0.5,
      vy: floorY - 50,
      cols: 8,
      rows: 5,
      topColor: '#1E293B',
      botColor: '#091118',
      seamColor: 'rgba(46, 232, 158, 0.20)',
      edgeColor: '#FACC15',
      edgeLipH: 4,
    });

    // Detective Observation Cam HUD corner telemetry
    g.fillStyle = Math.sin(t * 6) > 0 ? '#EF4444' : '#7F1D1D';
    g.beginPath(); g.arc(20, 18, 4.5, 0, Math.PI * 2); g.fill();
    SCENES.drawCelText(g, 'CAM 02 • LINEUP', 72, 19, 9.5, '#94A3B8');

    // Classic horizontal Police Lineup Height-Chart Ruler Lines (4' to 6')!
    g.strokeStyle = 'rgba(148, 163, 184, 0.30)';
    g.lineWidth = 1.8;
    const marks = [
      { y: floorY - 118, lbl: "6'0\"" },
      { y: floorY - 88, lbl: "5'6\"" },
      { y: floorY - 58, lbl: "5'0\"" },
      { y: floorY - 28, lbl: "4'6\"" },
    ];
    for (const m of marks) {
      g.beginPath(); g.moveTo(14, m.y); g.lineTo(w - 14, m.y); g.stroke();
      SCENES.drawCelText(g, m.lbl, 28, m.y - 6, 8.5, 'rgba(203, 213, 225, 0.72)');
      SCENES.drawCelText(g, m.lbl, w - 28, m.y - 6, 8.5, 'rgba(203, 213, 225, 0.72)');
    }

    // Raised concrete police lineup stage platform with yellow hazard stripe
    g.fillStyle = '#1E293B';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.fillRect(0, floorY, w, 24);
    g.strokeRect(-4, floorY, w + 8, 24);
    g.fillStyle = '#FACC15';
    g.fillRect(0, floorY, w, 5);

    // Overhead swinging industrial cage lamp casting dramatic interrogation spotlight cone!
    const lampSway = Math.sin(t * 1.9) * 14;
    const lampX = w * 0.5 + lampSway;
    const cone = g.createLinearGradient(lampX, 18, lampX, floorY + 20);
    cone.addColorStop(0, snap?.amImpostor ? 'rgba(255, 46, 136, 0.36)' : 'rgba(254, 240, 138, 0.32)');
    cone.addColorStop(1, 'rgba(254, 240, 138, 0.02)');
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(lampX - 18, 24); g.lineTo(lampX + 18, 24);
    g.lineTo(lampX + 130, floorY + 18); g.lineTo(lampX - 130, floorY + 18);
    g.closePath();
    g.fill();
    g.fillStyle = '#334155';
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(lampX - 24, 24); g.lineTo(lampX - 12, 8); g.lineTo(lampX + 12, 8); g.lineTo(lampX + 24, 24);
    g.closePath();
    g.fill(); g.stroke();

    // Live Cast Stars standing in the Police Suspect Lineup holding numbered mugshot placards!
    const suspects = (snap?.players || []).slice(0, 6);
    const spCount = Math.max(1, suspects.length);
    const pSize = Math.min(64, (w - 48) / spCount * 0.92);
    suspects.forEach((p, idx) => {
      const px = w * ((idx + 0.5) / spCount);
      const py = floorY - pSize * 0.42;
      const isRevealedFaker = snap?.subPhase === 'reveal' && p.id === snap.impostorId;
      CINE.drawGroundedShadow(g, px, floorY + 4, pSize * 0.36, 6, 0.45);
      drawCastPuppet(g, p.castId, isRevealedFaker ? 'panic' : p.submitted ? 'smug' : 'idle', px, py, pSize, {
        sticker: false,
        rot: isRevealedFaker ? Math.sin(t * 20) * 0.12 : 0,
      });
      g.fillStyle = isRevealedFaker ? '#EF4444' : '#0F172A';
      g.strokeStyle = '#F8FAFC';
      g.lineWidth = 2;
      g.beginPath(); g.roundRect(px - 18, floorY - 12, 36, 18, 4); g.fill(); g.stroke();
      SCENES.drawCelText(g, isRevealedFaker ? '🦎!' : `#0${idx + 1}`, px, floorY - 2, 9.5, '#FEF08A');
    });
    g.restore();
    return;
  }

  // ===========================================================================
  // 4. STUDIO PITCH TANK!! (3/4 Home-Shopping Infomercial Stage + Blueprint Easel + Turntable!)
  // ===========================================================================
  if (kind === 'pitch-tank') {
    const stageY = Math.max(106, Math.min(h * 0.21, 136));
    g.save();
    // Bright teal-to-indigo Home-Shopping Infomercial TV Soundstage!
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0E7490');
    bg.addColorStop(0.28, '#155E75');
    bg.addColorStop(0.32, '#1E1B4B');
    bg.addColorStop(1, '#0F172A');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Radiating QVC/Infomercial studio sunburst behind the product pedestal
    g.save();
    g.translate(w * 0.5, stageY - 40);
    for (let i = 0; i < 12; i++) {
      const a0 = t * 0.2 + (i * Math.PI * 2) / 12;
      g.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.18)' : 'rgba(56, 189, 248, 0.14)';
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, w * 0.72, a0, a0 + Math.PI / 14); g.closePath(); g.fill();
    }
    g.restore();

    // Glossy circular Home-Shopping studio stage floor ledge
    g.fillStyle = '#312E81';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3.5;
    g.fillRect(0, stageY, w, 18);
    g.strokeRect(-4, stageY, w + 8, 18);

    // 3D Wooden Drafting Blueprint Easel on the left side of the stage!
    const ex = w * 0.20;
    const ey = stageY - 34;
    g.strokeStyle = '#92400E';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(ex, ey - 28); g.lineTo(ex - 18, stageY + 4);
    g.moveTo(ex, ey - 28); g.lineTo(ex + 18, stageY + 4);
    g.stroke();
    g.fillStyle = '#1D4ED8';
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath(); g.roundRect(ex - 26, ey - 24, 52, 36, 5); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(186, 230, 253, 0.45)';
    g.lineWidth = 1.5;
    for (let lx = -18; lx <= 18; lx += 9) {
      g.beginPath(); g.moveTo(ex + lx, ey - 20); g.lineTo(ex + lx, ey + 8); g.stroke();
    }
    SCENES.drawCelText(g, '💡', ex, ey - 5, 16, '#FEF08A');

    // Center Revolving Velvet Product Display Pedestal + Floating Starburst Prototype!
    g.fillStyle = '#0F172A';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(w * 0.5, stageY + 2, 40, 10, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#FACC15';
    g.beginPath(); g.ellipse(w * 0.5, stageY - 4, 40, 9, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    // Dr. Squeaks pitching on the right side of the pedestal!
    drawCastPuppet(g, 'hamster', 'hyped', w * 0.80, stageY - 30, 68, { sticker: false, flipX: true, armWave: t * 6 });

    // Glowing Starburst "AS SEEN ON CH 88!" Infomercial Price Tag Badge!
    const bx = w * 0.5;
    const by = stageY - 46 + Math.sin(t * 4) * 2.5;
    g.fillStyle = '#FF2E88';
    g.strokeStyle = '#FEF08A';
    g.lineWidth = 3;
    g.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = t * 0.5 + (k * Math.PI) / 8;
      const rr = k % 2 === 0 ? 32 : 24;
      if (k === 0) g.moveTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr * 0.72);
      else g.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr * 0.72);
    }
    g.closePath();
    g.fill(); g.stroke();
    SCENES.drawCelText(g, 'AS SEEN', bx, by - 5, 8.5, '#FFFDF6');
    SCENES.drawCelText(g, 'ON CH 88!', bx, by + 6, 9, '#FEF08A');
    g.restore();
    return;
  }

  // ===========================================================================
  // 5. SPLIT THE STUDIO!! (Dual Cyan-vs-Magenta 50/50 Mechanical Studio Balance Seesaw!)
  // ===========================================================================
  if (kind === 'majority-meltdown') {
    const fulcY = Math.max(146, Math.min(h * 0.32, 198));
    g.save();
    // Electric Cyan Left Studio Half vs Hot Magenta Right Studio Half!
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, '#0891B2');
    lg.addColorStop(0.5, '#164E63');
    lg.addColorStop(1, '#0B1626');
    g.fillStyle = lg;
    g.fillRect(0, 0, w * 0.5, h);

    const rg = g.createLinearGradient(0, 0, 0, h);
    rg.addColorStop(0, '#BE185D');
    rg.addColorStop(0.5, '#831843');
    rg.addColorStop(1, '#1F0A24');
    g.fillStyle = rg;
    g.fillRect(w * 0.5, 0, w * 0.5, h);

    // 1-Point Perspective Dual-Tone Studio Floor Grid below the balance fulcrum!
    g.save();
    g.beginPath(); g.rect(0, fulcY + 22, w * 0.5, h - fulcY); g.clip();
    CINE.drawPerspectiveFloor(g, {
      x0: -68, x1: w + 68, topY: fulcY + 22, botY: h, topInset: 44, vx: w * 0.5, vy: fulcY - 50,
      cols: 8, rows: 5, topColor: '#0E7490', botColor: '#082F49', seamColor: 'rgba(103, 232, 249, 0.28)', edgeColor: '#22D3EE', edgeLipH: 4,
    });
    g.restore();
    g.save();
    g.beginPath(); g.rect(w * 0.5, fulcY + 22, w * 0.5, h - fulcY); g.clip();
    CINE.drawPerspectiveFloor(g, {
      x0: -68, x1: w + 68, topY: fulcY + 22, botY: h, topInset: 44, vx: w * 0.5, vy: fulcY - 50,
      cols: 8, rows: 5, topColor: '#9D174D', botColor: '#4A044E', seamColor: 'rgba(249, 168, 212, 0.28)', edgeColor: '#FF2E88', edgeLipH: 4,
    });
    g.restore();

    // Center high-voltage neon studio divider lightning seam
    g.strokeStyle = '#FEF08A';
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.5, h); g.stroke();

    // Glowing overhead "50 / 50 SPLIT STUDIO" Neon Signboard
    g.fillStyle = '#0F172A';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(w * 0.5 - 98, 10, 196, 28, 10); g.fill(); g.stroke();
    SCENES.drawCelText(g, '⚡ 50 / 50 BALANCE ⚡', w * 0.5, 25, 11.5, '#FEF08A');

    // Compute live mechanical seesaw tilt from Act 2 reveal counts (or gentle dramatic oscillation)!
    let tilt = Math.sin(t * 2.2) * 0.14;
    if (snap?.act === 2 && snap?.subPhase === 'reveal') {
      const lC = (snap.players || []).filter((p) => p.splitPick === 0).length;
      const rC = (snap.players || []).filter((p) => p.splitPick === 1).length;
      const diff = (rC - lC) / Math.max(1, lC + rC);
      tilt = diff * 0.32;
    }

    // Brushed-Brass Triangular Studio Fulcrum Base + grounded shadow
    CINE.drawGroundedShadow(g, w * 0.5, fulcY + 28, 42, 8, 0.4);
    g.fillStyle = '#FACC15';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.5, fulcY - 12);
    g.lineTo(w * 0.5 - 32, fulcY + 26);
    g.lineTo(w * 0.5 + 32, fulcY + 26);
    g.closePath();
    g.fill(); g.stroke();

    // Tilting 3D Mechanical Balance Beam + Left Cyan Pan & Right Magenta Pan!
    const beamHalf = Math.min(w * 0.36, 134);
    g.save();
    g.translate(w * 0.5, fulcY - 12);
    g.rotate(tilt);
    g.fillStyle = '#E2E8F0';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath(); g.roundRect(-beamHalf, -9, beamHalf * 2, 18, 6); g.fill(); g.stroke();
    g.fillStyle = '#22D3EE';
    g.beginPath(); g.roundRect(-beamHalf - 16, -24, 54, 16, 6); g.fill(); g.stroke();
    SCENES.drawCelText(g, '50%', -beamHalf + 11, -34, 12, '#A5F3FC');
    g.fillStyle = '#FF2E88';
    g.beginPath(); g.roundRect(beamHalf - 38, -24, 54, 16, 6); g.fill(); g.stroke();
    SCENES.drawCelText(g, '50%', beamHalf - 11, -34, 12, '#FBCFE8');
    g.fillStyle = '#F59E0B';
    g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();

    // Cheering miniature studio audience silhouettes perched on left & right studio rails
    for (let i = 0; i < 6; i++) {
      const ax = i < 3 ? w * (0.09 + i * 0.09) : w * (0.73 + (i - 3) * 0.09);
      const bob = Math.abs(Math.sin(t * 5 + i)) * 5;
      g.fillStyle = 'rgba(15, 23, 42, 0.55)';
      g.beginPath(); g.arc(ax, fulcY + 8 - bob, 11, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.roundRect(ax - 13, fulcY + 18 - bob, 26, 20, 8); g.fill();
    }
    g.restore();
    return;
  }

  // ===========================================================================
  // 6. YOU DON'T KNOW BONK!! (90s Curved CRT Quiz Studio + Cash Odometer + Alfonso!)
  // ===========================================================================
  if (kind === 'ydk-bonk') {
    const tvY = 16;
    const tvH = Math.max(132, Math.min(h * 0.25, 168));
    const tvW = Math.min(w - 34, 344);
    const tvX = (w - tvW) * 0.5;
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#2B1136');
    bg.addColorStop(0.45, '#4A154B');
    bg.addColorStop(1, '#14081E');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Subtle comedy-club brick mortar texture + warm neon sign glow behind CRT
    g.strokeStyle = 'rgba(255, 224, 130, 0.08)';
    g.lineWidth = 2;
    for (let by = 14; by < h * 0.52; by += 20) {
      g.beginPath(); g.moveTo(0, by); g.lineTo(w, by); g.stroke();
    }
    const clubGlow = g.createRadialGradient(w * 0.5, tvY + tvH * 0.5, 20, w * 0.5, tvY + tvH * 0.5, w * 0.56);
    clubGlow.addColorStop(0, 'rgba(250, 204, 21, 0.22)');
    clubGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    g.fillStyle = clubGlow;
    g.fillRect(0, 0, w, tvY + tvH + 30);

    // 1-Point Perspective Comedy Quiz Club Floor below the CRT console
    CINE.drawPerspectiveFloor(g, {
      x0: -68, x1: w + 68, topY: tvY + tvH + 10, botY: h, topInset: 48, vx: w * 0.5, vy: tvY + 20,
      cols: 8, rows: 5, topColor: '#3B0764', botColor: '#12071F', seamColor: 'rgba(250, 204, 21, 0.22)', edgeColor: '#F59E0B', edgeLipH: 6,
    });

    // Chunky 1990s Walnut & Chrome Quiz-Show CRT Monitor Cabinet!
    CINE.drawGroundedShadow(g, w * 0.5, tvY + tvH + 14, tvW * 0.48, 10, 0.42);
    g.fillStyle = '#78350F';
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.beginPath(); g.roundRect(tvX, tvY, tvW, tvH, 16); g.fill(); g.stroke();

    const scrX = tvX + 12;
    const scrY = tvY + 12;
    const scrW = tvW - 76;
    const scrH = tvH - 24;
    g.save();
    CINE.traceCurvedCRTScreen(g, scrX, scrY, scrW, scrH, 12);
    g.fillStyle = snap?.isDouble ? '#4C0519' : '#0F172A';
    g.fill();
    g.clip();
    g.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    g.lineWidth = 1.5;
    for (let gx = scrX; gx < scrX + scrW; gx += 22) {
      g.beginPath(); g.moveTo(gx, scrY); g.lineTo(gx, scrY + scrH); g.stroke();
    }
    const potTxt = `★ ${String(snap?.pot ?? 1000).padStart(4, '0')}`;
    g.fillStyle = '#1E1B4B';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3;
    g.beginPath(); g.roundRect(scrX + 14, scrY + 14, scrW - 28, 42, 8); g.fill(); g.stroke();
    SCENES.drawCelText(g, potTxt, scrX + scrW * 0.5, scrY + 37, 22, '#FEF08A');
    drawCastPuppet(g, 'alpaca', snap?.subPhase === 'reveal' ? 'hyped' : 'smug', scrX + scrW - 44, scrY + scrH - 18, 64, {
      sticker: false,
      bob: Math.sin(t * 4) * 2,
    });
    SCENES.drawCelText(g, snap?.isDouble ? '2× JACKPOT!!' : `Q${(snap?.qIdx || 0) + 1} LIVE!`, scrX + 58, scrY + scrH - 24, 12, '#38BDF8');
    CINE.drawCRTGlassOverlay(g, scrX, scrY, scrW, scrH, t);
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    CINE.traceCurvedCRTScreen(g, scrX, scrY, scrW, scrH, 12);
    g.stroke();

    // Right-hand CRT Hardware Control Panel: Twin Brass Rotary Dials + Pink SCREW Lamp + Speaker Grille!
    const panelX = tvX + tvW - 34;
    CINE.drawRotaryKnob(g, panelX, tvY + 32, 14, t * 0.4, { bodyColor: '#D97706', capColor: '#FEF08A', accentColor: INK });
    CINE.drawRotaryKnob(g, panelX, tvY + 68, 14, -t * 0.3 + 1.1, { bodyColor: '#D97706', capColor: '#FEF08A', accentColor: INK });
    g.fillStyle = Math.sin(t * 7) > 0 ? '#FF2E88' : '#831843';
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(panelX, tvY + 98, 8, 0, Math.PI * 2); g.fill(); g.stroke();
    for (let s = 0; s < 3; s++) {
      g.beginPath(); g.moveTo(panelX - 13, tvY + tvH - 24 + s * 6); g.lineTo(panelX + 13, tvY + tvH - 24 + s * 6); g.stroke();
    }
    g.restore();
    return;
  }

  // ===========================================================================
  // 7. DIS OR DAT: CH 88!! (3/4 Studio Conveyor Belt + Twin Mechanical Cyan/Yellow Chutes!)
  // ===========================================================================
  if (kind === 'dis-or-dat') {
    const beltBot = Math.max(126, Math.min(h * 0.24, 152));
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0F172A');
    bg.addColorStop(0.45, '#1E293B');
    bg.addColorStop(1, '#090F1A');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 1-Point Perspective Industrial Factory Floor beneath sorting chutes!
    CINE.drawPerspectiveFloor(g, {
      x0: -68, x1: w + 68, topY: beltBot + 6, botY: h, topInset: 48, vx: w * 0.5, vy: 14,
      cols: 8, rows: 5, topColor: '#334155', botColor: '#0F172A', seamColor: 'rgba(148, 163, 184, 0.25)', edgeColor: '#FACC15', edgeLipH: 6,
    });

    // Overhead Industrial Gantry Archway Sign
    g.fillStyle = '#1E293B';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3;
    g.beginPath(); g.roundRect(w * 0.5 - 110, 6, 220, 24, 8); g.fill(); g.stroke();
    SCENES.drawCelText(g, '⚡ CH 88 SORT-O-MATIC ⚡', w * 0.5, 19, 10.5, '#FEF08A');

    // Left CYAN Mechanical Chute Funnel & Right YELLOW Mechanical Chute Funnel clearly ABOVE card!
    const flipped = Boolean(snap?.myFlipped);
    const lCol = flipped ? '#FACC15' : '#22D3EE';
    const rCol = flipped ? '#22D3EE' : '#FACC15';
    g.fillStyle = lCol;
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(14, beltBot - 52); g.lineTo(w * 0.34, beltBot - 36);
    g.lineTo(w * 0.30, beltBot + 8); g.lineTo(14, beltBot - 2);
    g.closePath();
    g.fill(); g.stroke();
    SCENES.drawCelText(g, '⬅️', w * 0.16, beltBot - 20, 18, INK);
    g.fillStyle = rCol;
    g.beginPath();
    g.moveTo(w - 14, beltBot - 52); g.lineTo(w * 0.66, beltBot - 36);
    g.lineTo(w * 0.70, beltBot + 8); g.lineTo(w - 14, beltBot - 2);
    g.closePath();
    g.fill(); g.stroke();
    SCENES.drawCelText(g, '➡️', w * 0.84, beltBot - 20, 18, INK);

    // Center 3D Converging Moving Rubber Conveyor Belt carrying a mystery sorting crate!
    g.fillStyle = '#475569';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.38, 34); g.lineTo(w * 0.62, 34);
    g.lineTo(w * 0.68, beltBot + 10); g.lineTo(w * 0.32, beltBot + 10);
    g.closePath();
    g.fill(); g.stroke();
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3;
    const beltSpan = beltBot - 26;
    for (let i = 0; i < 4; i++) {
      const f = ((i / 4) + (t * 0.55) % 1) % 1;
      const cy = 38 + f * beltSpan;
      const hw = w * (0.10 + f * 0.05);
      g.beginPath(); g.moveTo(w * 0.5 - hw, cy); g.lineTo(w * 0.5, cy + 7); g.lineTo(w * 0.5 + hw, cy); g.stroke();
    }
    const crateY = 66 + Math.sin(t * 5) * 5;
    CINE.drawGroundedShadow(g, w * 0.5, crateY + 23, 25, 7, 0.38);
    g.fillStyle = '#FB923C';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(w * 0.5 - 22, crateY - 16, 44, 38, 7); g.fill(); g.stroke();
    SCENES.drawCelText(g, '?', w * 0.5, crateY + 4, 20, '#FFFDF6');

    // Spring-Flipper Bumpers flanking the conveyor bottom clearly ABOVE card!
    CINE.drawCoilSpring(g, w * 0.28, beltBot - 10, w * 0.36, beltBot - 10, 5, 6);
    CINE.drawCoilSpring(g, w * 0.72, beltBot - 10, w * 0.64, beltBot - 10, 5, 6);
    g.restore();
    return;
  }

  // ===========================================================================
  // 8. GIBBERISH BROADCAST!! (Smoking-Antenna Glitch CRT Television + Oscilloscope!)
  // ===========================================================================
  if (kind === 'gibberish-tv') {
    const tvY = 34;
    const tvH = Math.max(114, Math.min(h * 0.21, 134));
    const tvW = Math.min(w - 42, 336);
    const tvX = (w - tvW) * 0.5;
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0F172A');
    bg.addColorStop(0.45, '#1E1B4B');
    bg.addColorStop(1, '#090D16');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // 1-Point Perspective Broadcast Studio Floor below TV table
    CINE.drawPerspectiveFloor(g, {
      x0: -68, x1: w + 68, topY: tvY + tvH + 6, botY: h, topInset: 48, vx: w * 0.5, vy: tvY - 10,
      cols: 8, rows: 5, topColor: '#1E293B', botColor: '#090F1A', seamColor: 'rgba(34, 211, 238, 0.22)', edgeColor: '#22D3EE', edgeLipH: 6,
    });

    // Curling cartoon white smoke puffs rising from the overheated rabbit-ear antennas!
    for (let p = 0; p < 3; p++) {
      const f = ((t * 0.7 + p * 0.33) % 1);
      g.fillStyle = `rgba(226, 232, 240, ${(0.55 * (1 - f)).toFixed(2)})`;
      g.beginPath(); g.arc(w * 0.5 - 58 + Math.sin(t * 4 + p) * 6, tvY - 26 - f * 18, 6 + f * 7, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(w * 0.5 + 60 + Math.cos(t * 4 + p) * 6, tvY - 24 - f * 18, 6 + f * 7, 0, Math.PI * 2); g.fill();
    }

    // Bent Rabbit-Ear V-Antennas atop the CRT shooting electric cyan sparks!
    g.strokeStyle = '#CBD5E1';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.5 - 12, tvY + 2); g.lineTo(w * 0.5 - 62, tvY - 26);
    g.moveTo(w * 0.5 + 12, tvY + 2); g.lineTo(w * 0.5 + 64, tvY - 24);
    g.stroke();
    for (const [ax, ay] of [[w * 0.5 - 62, tvY - 26], [w * 0.5 + 64, tvY - 24]]) {
      g.fillStyle = '#38BDF8';
      g.strokeStyle = INK;
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(ax, ay, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.strokeStyle = Math.sin(t * 24) > 0 ? '#22D3EE' : '#FEF08A';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w * 0.5 - 56, tvY - 26);
    g.lineTo(w * 0.5 - 20, tvY - 30 + Math.sin(t * 32) * 4);
    g.lineTo(w * 0.5 + 16, tvY - 20 + Math.cos(t * 28) * 4);
    g.lineTo(w * 0.5 + 58, tvY - 24);
    g.stroke();

    // Chunky Retro Walnut CRT Television Cabinet seated cleanly above the decoder card!
    CINE.drawGroundedShadow(g, w * 0.5, tvY + tvH + 10, tvW * 0.48, 9, 0.44);
    g.fillStyle = '#522E1A';
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.beginPath(); g.roundRect(tvX, tvY, tvW, tvH, 14); g.fill(); g.stroke();

    const scrX = tvX + 11;
    const scrY = tvY + 10;
    const scrW = tvW - 70;
    const scrH = tvH - 20;
    g.save();
    CINE.traceCurvedCRTScreen(g, scrX, scrY, scrW, scrH, 10);
    g.fillStyle = '#041C24';
    g.fill();
    g.clip();
    const smpte = ['#E2E8F0', '#FACC15', '#22D3EE', '#4ADE80', '#EC4899', '#EF4444', '#3B82F6'];
    const bw = scrW / smpte.length;
    smpte.forEach((col, i) => {
      g.fillStyle = col;
      g.globalAlpha = 0.24;
      g.fillRect(scrX + i * bw, scrY, bw + 1, 18);
    });
    g.globalAlpha = 1;
    g.strokeStyle = snap?.inPanic ? '#FF2E88' : '#2EE89E';
    g.lineWidth = 3.5;
    g.beginPath();
    for (let x = 0; x <= scrW; x += 6) {
      const f = x / scrW;
      const env = Math.sin(f * Math.PI);
      const wy = scrY + scrH * 0.52 + Math.sin(f * 26 + t * 14) * 15 * env + Math.sin(f * 11 - t * 9) * 6 * env;
      if (x === 0) g.moveTo(scrX + x, wy);
      else g.lineTo(scrX + x, wy);
    }
    g.stroke();
    SCENES.drawCelText(g, snap?.inPanic ? '🚨 SIGNAL CRITICAL!' : '📡 CH 88 AUDIO FEED', scrX + scrW * 0.5, scrY + scrH - 13, 10, '#A5F3FC');
    CINE.drawCRTGlassOverlay(g, scrX, scrY, scrW, scrH, t);
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    CINE.traceCurvedCRTScreen(g, scrX, scrY, scrW, scrH, 10);
    g.stroke();

    const panelX = tvX + tvW - 31;
    CINE.drawRotaryKnob(g, panelX, tvY + 28, 12.5, t * 0.8, { bodyColor: '#94A3B8', capColor: '#F8FAFC', accentColor: '#EF4444' });
    CINE.drawRotaryKnob(g, panelX, tvY + 60, 12.5, -t * 0.5, { bodyColor: '#94A3B8', capColor: '#F8FAFC', accentColor: '#22D3EE' });
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    for (let s = 0; s < 3; s++) {
      g.beginPath(); g.moveTo(panelX - 12, tvY + tvH - 24 + s * 6); g.lineTo(panelX + 12, tvY + tvH - 24 + s * 6); g.stroke();
    }
    g.restore();
    return;
  }

  // ===========================================================================
  // 9. AUCTION OF DOOM!! (Velvet Auction House + Chandelier + Mystery Crate Over Trapdoor!)
  // ===========================================================================
  if (kind === 'auction-doom') {
    const stageY = Math.max(154, Math.min(h * 0.32, 198));
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#3B0A1E');
    bg.addColorStop(0.45, '#6B1233');
    bg.addColorStop(1, '#1E0712');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Warm golden auction-house spotlight cones illuminating crate & gavel podium!
    for (const [lx, tx] of [[w * 0.30, w * 0.36], [w * 0.72, w * 0.74]]) {
      const bm = g.createLinearGradient(lx, 0, tx, stageY + 14);
      bm.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
      bm.addColorStop(1, 'rgba(254, 240, 138, 0)');
      g.fillStyle = bm;
      g.beginPath(); g.moveTo(lx - 12, 0); g.lineTo(lx + 12, 0); g.lineTo(tx + 54, stageY + 14); g.lineTo(tx - 54, stageY + 14); g.closePath(); g.fill();
    }

    // 1-Point Perspective Mahogany Auction House Stage Floor!
    CINE.drawPerspectiveFloor(g, {
      x0: -68, x1: w + 68, topY: stageY, botY: h, topInset: 48, vx: w * 0.5, vy: 28,
      cols: 8, rows: 5, topColor: '#78350F', botColor: '#291206', seamColor: 'rgba(250, 204, 21, 0.24)', edgeColor: '#FACC15', edgeLipH: 6,
    });

    // Pleated crimson auction-house side drapes + ornate scalloped top velvet valance!
    for (const sx0 of [0, w - 26]) {
      g.fillStyle = '#9F1239';
      g.fillRect(sx0, 0, 26, stageY + 12);
      g.strokeStyle = '#FACC15';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(sx0 === 0 ? 26 : sx0, 0); g.lineTo(sx0 === 0 ? 26 : sx0, stageY + 12); g.stroke();
    }
    g.fillStyle = '#881337';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3;
    for (let sc = 0; sc < 5; sc++) {
      g.beginPath(); g.arc((sc + 0.5) * (w / 5), 6, w / 9.4, 0, Math.PI); g.fill(); g.stroke();
    }
    // Glowing brass auction-house chandelier on upper-right wall
    const chX = w * 0.68;
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(chX, 0); g.lineTo(chX, 34); g.moveTo(chX - 24, 34); g.lineTo(chX + 24, 34); g.stroke();
    for (const dx of [-22, 0, 22]) {
      g.fillStyle = '#FEF08A';
      g.beginPath(); g.arc(chX + dx, 28, 4.5, 0, Math.PI * 2); g.fill();
    }

    // Dark Floor Trapdoor directly underneath the swinging Mystery Crate!
    const trapX = w * 0.36;
    g.fillStyle = '#090D16';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(trapX, stageY + 16, 46, 12, 0, 0, Math.PI * 2); g.fill(); g.stroke();

    // Overhead Steel Chain & Swinging Iron-Bound Mystery Auction Crate ("?")!
    const swing = Math.sin(t * 2.4) * 10;
    const crateX = trapX + swing;
    const crateY = stageY - 54;
    g.strokeStyle = '#94A3B8';
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(trapX, 0); g.lineTo(crateX, crateY - 26); g.stroke();
    g.save();
    g.translate(crateX, crateY);
    g.rotate(swing * 0.012);
    g.fillStyle = snap?.isFinal ? '#9D174D' : '#B45309';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath(); g.roundRect(-34, -26, 68, 52, 8); g.fill(); g.stroke();
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3.5;
    g.strokeRect(-26, -18, 52, 36);
    SCENES.drawCelText(g, snap?.isFinal ? '1.5×?' : '📦?', 0, 4, 22, '#FEF08A');
    g.restore();

    // Auctioneer Banzai standing behind a 3D Mahogany Gavel Podium on the right!
    const podX = w * 0.74;
    drawCastPuppet(g, 'shiba', 'hyped', podX, stageY - 40, 74, { sticker: false, flipX: true, armWave: t * 7 });
    g.fillStyle = '#451A03';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(podX - 36, stageY - 24, 72, 38, 6); g.fill(); g.stroke();
    SCENES.drawCelText(g, '🔨 SOLD!', podX, stageY - 3, 10.5, '#FEF08A');
    g.restore();
    return;
  }

  // ===========================================================================
  // 10. BONK ATTACK!! (High-Voltage Grand Finale Tesla Coils + Coronas + Split-Flap Marquee!)
  // ===========================================================================
  if (kind === 'bonk-attack') {
    const floorY = Math.max(146, Math.min(h * 0.30, 186));
    g.save();
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#140628');
    bg.addColorStop(0.45, '#3B0764');
    bg.addColorStop(1, '#0B0418');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Sweeping golden grand-finale spotlights across upper arena
    for (let i = 0; i < 3; i++) {
      const lx = w * (0.18 + i * 0.32);
      const sw = Math.sin(t * (2 + i * 0.5) + i) * 44;
      const bm = g.createLinearGradient(lx, 0, lx + sw, floorY + 20);
      bm.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
      bm.addColorStop(1, 'rgba(250, 204, 21, 0)');
      g.fillStyle = bm;
      g.beginPath();
      g.moveTo(lx - 12, 0); g.lineTo(lx + 12, 0);
      g.lineTo(lx + sw + 58, floorY + 20); g.lineTo(lx + sw - 58, floorY + 20);
      g.closePath();
      g.fill();
    }

    // Drifting golden Grand Finale victory confetti sparkles!
    const confCols = ['#FEF08A', '#22D3EE', '#FF2E88', '#4ADE80'];
    for (let c = 0; c < 14; c++) {
      const cxp = ((c * 71 + t * (16 + (c % 3) * 8)) % w);
      const cyp = ((c * 37 + t * (28 + (c % 4) * 7)) % (floorY - 12));
      g.fillStyle = confCols[c % confCols.length];
      g.fillRect(cxp, cyp, 5, 5);
    }

    // 1-Point Perspective Gleaming Black-and-Gold Finale Stage Floor!
    CINE.drawPerspectiveFloor(g, {
      x0: -68, x1: w + 68, topY: floorY, botY: h, topInset: 46, vx: w * 0.5, vy: 24,
      cols: 8, rows: 5, topColor: '#4C1D95', botColor: '#0F0720', seamColor: 'rgba(250, 204, 21, 0.30)', edgeColor: '#FACC15', edgeLipH: 8,
    });

    // Twin Copper High-Voltage Tesla Coils + Radial Plasma Coronas on Left & Right Flanks!
    for (const tx of [w * 0.14, w * 0.86]) {
      const corona = g.createRadialGradient(tx, floorY - 82, 4, tx, floorY - 82, 34);
      corona.addColorStop(0, 'rgba(34, 211, 238, 0.65)');
      corona.addColorStop(1, 'rgba(34, 211, 238, 0)');
      g.fillStyle = corona;
      g.beginPath(); g.arc(tx, floorY - 82, 34, 0, Math.PI * 2); g.fill();

      g.fillStyle = '#475569';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.fillRect(tx - 16, floorY - 12, 32, 16);
      g.strokeRect(tx - 16, floorY - 12, 32, 16);
      g.fillStyle = '#D97706';
      g.fillRect(tx - 10, floorY - 76, 20, 64);
      g.strokeRect(tx - 10, floorY - 76, 20, 64);
      g.strokeStyle = '#FEF08A';
      g.lineWidth = 2;
      for (let ry = floorY - 68; ry < floorY - 16; ry += 10) {
        g.beginPath(); g.moveTo(tx - 10, ry); g.lineTo(tx + 10, ry); g.stroke();
      }
      g.fillStyle = '#38BDF8';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath(); g.ellipse(tx, floorY - 82, 18, 9, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    }

    // Crackling Electric Plasma Arcs linking both Tesla Coils into the center Grand Finale Marquee!
    g.strokeStyle = Math.sin(t * 28) > 0 ? '#22D3EE' : '#FEF08A';
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(w * 0.14 + 16, floorY - 82);
    g.lineTo(w * 0.32, floorY - 94 + Math.sin(t * 36) * 8);
    g.lineTo(w * 0.5, floorY - 78 + Math.cos(t * 32) * 6);
    g.lineTo(w * 0.68, floorY - 92 + Math.sin(t * 30) * 8);
    g.lineTo(w * 0.86 - 16, floorY - 82);
    g.stroke();

    // Central Glowing Brass "⚡ GRAND FINALE ⚡" Split-Flap Marquee!
    const mqW = Math.min(w * 0.58, 218);
    g.fillStyle = '#0F172A';
    g.strokeStyle = '#FACC15';
    g.lineWidth = 4;
    g.beginPath(); g.roundRect(w * 0.5 - mqW * 0.5, floorY - 64, mqW, 50, 10); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(w * 0.5 - mqW * 0.5 + 8, floorY - 39); g.lineTo(w * 0.5 + mqW * 0.5 - 8, floorY - 39); g.stroke();
    SCENES.drawCelText(g, snap?.isLightning ? '🔥 2× LIGHTNING 🔥' : '⚡ GRAND FINALE ⚡', w * 0.5, floorY - 46, 11.5, '#FEF08A');
    SCENES.drawCelText(g, 'MATCH THE CLUE!!', w * 0.5, floorY - 26, 10.5, '#22D3EE');
    g.restore();
    return;
  }

  if (meta?.backdrop === 'newsroom') SCENES.drawNewsroom(g, w, h, t);
  else if (meta?.backdrop === 'popstage') SCENES.drawPopStage(g, w, h, t);
  else SCENES.drawVarietyStudio(g, w, h, t, { fever: false });
}

/**
 * Renders a mini SVG preview of a Pitch Tank doodle strokes array!
 */
function renderDoodleSVG(strokes = []) {
  const paths = (strokes || []).map((st) => {
    if (!st || !Array.isArray(st.pts) || st.pts.length < 2) return '';
    const validPts = st.pts.filter((pt) => Array.isArray(pt) && pt.length >= 2 && Number.isFinite(Number(pt[0])) && Number.isFinite(Number(pt[1])));
    if (validPts.length < 2) return '';
    const d = validPts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(Number(pt[0]) * 160).toFixed(1)} ${(Number(pt[1]) * 110).toFixed(1)}`).join(' ');
    return `<path d="${d}" fill="none" stroke="${esc(st.color || '#FFE033')}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');
  return `<svg viewBox="0 0 160 110" class="pitch-doodle-svg"><rect width="160" height="110" rx="10" fill="#161026" stroke="#12101A" stroke-width="4"/>${paths}</svg>`;
}

/**
 * Renders & wires the interactive Late Night BONK!! Broadcast UI inside `container`
 * for BOTH Big-Screen TV Host Mode (`isTvHost = true`) and Player Devices (`isTvHost = false`).
 * Uses a smart render-key so inputs/drawing canvases never lose focus during 20Hz ticks!
 */
export function updateLateNightUI(container, snap, { myPlayerId, isTvHost, sendAction, uiState }) {
  if (!snap || !container) return;

  // Dynamic timer/status/hints/dots update without wiping active text inputs or doodle canvas!
  const timerEl = container.querySelector('[data-ln-timer]');
  if (timerEl && snap.timer !== undefined) timerEl.textContent = `${snap.timer}s`;
  const potEl = container.querySelector('[data-ln-pot]');
  if (potEl && snap.pot !== undefined) potEl.textContent = `★ ${snap.pot}`;
  const hintsEl = container.querySelector('[data-ln-hints]');
  if (hintsEl && Array.isArray(snap.hints)) {
    hintsEl.textContent = snap.hints.length ? `💡 HINT: ${snap.hints.join(' • ')}` : '';
    hintsEl.style.display = snap.hints.length ? '' : 'none';
  }
  const gibEl = container.querySelector('[data-ln-gib]');
  if (gibEl && snap.gibberish !== undefined) {
    gibEl.textContent = `“${snap.gibberish}”`;
  }
  const dotsEl = container.querySelector('[data-ln-dots]');
  if (dotsEl && Array.isArray(snap.players)) {
    const flagKey = dotsEl.dataset.lnDots;
    if (flagKey) dotsEl.innerHTML = renderPlayerDots(snap.players, flagKey, myPlayerId);
  }
  const baBannerEl = container.querySelector('[data-ba-banner]');
  if (baBannerEl && snap.lastBanner !== undefined) {
    baBannerEl.textContent = snap.lastBanner;
  }
  const baBarEl = container.querySelector('[data-ba-bar]');
  if (baBarEl && typeof snap.pairFrac === 'number') {
    baBarEl.style.width = `${Math.max(0, Math.min(100, Math.round(snap.pairFrac * 100)))}%`;
  }

  // Handle BONK SCREW hazard overlay dynamically (mobile-safe compact copy)!
  const screwEl = container.querySelector('.screw-hazard-overlay');
  if (snap.myScrewed && !isTvHost) {
    if (!screwEl) {
      const ov = document.createElement('div');
      ov.className = 'screw-hazard-overlay';
      ov.innerHTML = `<div class="screw-tape">🔩 BONK-SCREWED!! ANSWER IN <span data-screw-t>${snap.myScrewTimer || ''}s</span>!</div>`;
      container.appendChild(ov);
    } else {
      const st = screwEl.querySelector('[data-screw-t]');
      if (st && snap.myScrewTimer) st.textContent = `${snap.myScrewTimer}s`;
    }
  } else if (screwEl) {
    screwEl.remove();
  }

  // Build structural state key so we only re-render DOM when phase/options/question/pair changes!
  const key = buildRenderKey(snap, myPlayerId, isTvHost);
  if (uiState.lastKey === key) return;
  uiState.lastKey = key;

  const kind = snap.kind;
  const mountCard = () => {

  // 1. FAKE NEWS AT 11!!
  if (kind === 'fake-news') {
    const doneCount = (snap.players || []).filter((p) => (snap.subPhase === 'submit' ? p.submitted : p.voted)).length;
    if (snap.subPhase === 'submit') {
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">📰 BREAKING NEWS • <span data-ln-timer>${snap.timer}s</span> • ${doneCount}/${snap.players.length} READY</div>
          <div class="ln-headline">${esc(snap.headline)}</div>
          ${isTvHost ? `<div class="ln-tv-hint">📱 Stars are secretly typing convincing lies on their devices…</div>` : snap.myLie ? `
            <div class="ln-locked-box">✅ YOUR LIE IS LOCKED: <strong>“${esc(snap.myLie)}”</strong></div>
          ` : `
            <div class="ln-input-row">
              <input id="ln-lie-input" type="text" maxlength="44" placeholder="Type a believable lie…" autocomplete="off" />
              <button id="ln-lie-send" class="btn btn-primary btn-small">SUBMIT LIE</button>
              <button id="ln-lie-help" class="btn btn-yellow btn-small">🎲 ALFONSO HELP!</button>
            </div>
          `}
          <div class="ln-status-row" data-ln-dots="submitted">${renderPlayerDots(snap.players, 'submitted', myPlayerId)}</div>
        </div>`;
      const inp = container.querySelector('#ln-lie-input');
      const submit = () => {
        const v = inp?.value.trim();
        if (v) sendAction({ kind: 'text', value: v });
      };
      container.querySelector('#ln-lie-send')?.addEventListener('click', submit);
      inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
      container.querySelector('#ln-lie-help')?.addEventListener('click', () => sendAction({ kind: 'help' }));
    } else {
      const reveal = snap.subPhase === 'reveal';
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">${reveal ? '📣 TRUTH REVEALED!!' : `🗳️ PICK THE REAL TRUTH • <span data-ln-timer>${snap.timer}s</span>`}</div>
          <div class="ln-headline">${esc(snap.headline)}</div>
          ${!isTvHost && !reveal && snap.myVote >= 0 ? `<div class="ln-locked-box">✅ VOTE LOCKED! Waiting for rivals…</div>` : ''}
          <div class="ln-choice-grid">
            ${(snap.options || []).map((o) => `
              <button class="ln-choice-btn ${reveal && o.isTruth ? 'truth' : reveal && o.voters?.length ? 'fooled' : ''} ${snap.myVote === o.idx ? 'picked' : ''}" data-idx="${o.idx}" ${isTvHost || reveal || o.isMine || snap.myVote >= 0 ? 'disabled' : ''}>
                <div class="ln-choice-txt">${esc(o.text)} ${o.isMine && !reveal ? '(YOUR LIE)' : ''}</div>
                ${reveal ? `<div class="ln-choice-meta">${o.isTruth ? '✅ THE TRUTH (+300)' : `🎭 LIE BY ${esc((o.authors || ['ALFONSO']).join(', '))} (+250/fool)`}${o.voters?.length ? ` • FOOLED: ${esc(o.voters.join(', '))}` : ''}</div>` : ''}
              </button>
            `).join('')}
          </div>
          ${!reveal ? `<div class="ln-status-row" data-ln-dots="voted">${renderPlayerDots(snap.players, 'voted', myPlayerId)}</div>` : ''}
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => {
        b.addEventListener('click', () => sendAction({ kind: 'vote', value: Number(b.dataset.idx) }));
      });
    }
    return;
  }

  // 2. CAPTION CHAOS!!
  if (kind === 'caption-chaos') {
    const reveal = snap.subPhase === 'reveal';
    if (snap.subPhase === 'submit') {
      container.innerHTML = `
        <div class="ln-stage-card ln-bottom-dock">
          <div class="ln-kicker">💬 CAPTION THIS PANEL! • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-sub-headline">${esc(snap.panel?.setup || '')}</div>
          ${isTvHost ? `<div class="ln-tv-hint">✍️ Stars are crafting punchlines for this freeze-frame…</div>` : snap.myCaption ? `
            <div class="ln-locked-box">✅ LOCKED: “${esc(snap.myCaption)}”</div>
          ` : `
            <div class="ln-input-row">
              <input id="ln-cap-input" type="text" maxlength="64" placeholder="Write the funniest speech bubble…" autocomplete="off" />
              <button id="ln-cap-send" class="btn btn-primary btn-small">SEND!</button>
              <button id="ln-cap-help" class="btn btn-yellow btn-small">🎲 QUIP ME!</button>
            </div>
          `}
          <div class="ln-status-row" data-ln-dots="submitted">${renderPlayerDots(snap.players, 'submitted', myPlayerId)}</div>
        </div>`;
      const inp = container.querySelector('#ln-cap-input');
      const submit = () => { if (inp?.value.trim()) sendAction({ kind: 'text', value: inp.value.trim() }); };
      container.querySelector('#ln-cap-send')?.addEventListener('click', submit);
      inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
      container.querySelector('#ln-cap-help')?.addEventListener('click', () => sendAction({ kind: 'help' }));
    } else {
      const maxVotes = reveal ? Math.max(1, ...(snap.entries || []).map((e) => e.votes || 0)) : 0;
      container.innerHTML = `
        <div class="ln-stage-card ln-bottom-dock">
          <div class="ln-kicker">${reveal ? '🎤 APPLAUSE METER RESULTS!!' : `👏 VOTE THE FUNNIEST CAPTION! • <span data-ln-timer>${snap.timer}s</span>`}</div>
          <div class="ln-choice-grid">
            ${(snap.entries || []).map((e) => `
              <button class="ln-choice-btn ${snap.myVote === e.id ? 'picked' : ''} ${reveal && e.votes === maxVotes ? 'truth' : ''}" data-pid="${e.id}" ${isTvHost || reveal || e.isMine || snap.myVote ? 'disabled' : ''}>
                <div class="ln-choice-txt">“${esc(e.caption)}”</div>
                ${reveal ? `<div class="ln-choice-meta">${e.votes === maxVotes ? '🏆 WINNER! ' : ''}— ${esc(e.author)} • 👏 ${e.votes} vote${e.votes === 1 ? '' : 's'}</div>` : e.isMine ? `<div class="ln-choice-meta">⭐ YOUR CAPTION</div>` : ''}
              </button>
            `).join('')}
          </div>
          ${!reveal ? `<div class="ln-status-row" data-ln-dots="voted">${renderPlayerDots(snap.players, 'voted', myPlayerId)}</div>` : ''}
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => {
        b.addEventListener('click', () => sendAction({ kind: 'vote', value: b.dataset.pid }));
      });
    }
    return;
  }

  // 3. SPOT THE CHAMELEON!! (2-Wave Clues + Persistent Role Badge + Vote Tally Reveal)
  if (kind === 'impostor-star') {
    const roleBanner = !isTvHost
      ? (snap.amImpostor
          ? `<div class="ln-quip" style="background:var(--magenta);color:var(--cream)">🦎 YOU ARE THE CHAMELEON — BLEND IN!</div>`
          : `<div class="ln-quip" style="background:#145E4A;color:var(--cream)">🕵️ INNOCENT STAR — SPOT THE FAKER!</div>`)
      : '';
    if (snap.subPhase === 'clue') {
      const promptText = isTvHost ? snap.publicPrompt : (snap.myPrompt || snap.publicPrompt);
      let inputHtml = '';
      if (isTvHost) {
        inputHtml = `<div class="ln-tv-hint">🤫 Everyone is secretly submitting Clue #${snap.waveIdx + 1}…</div>`;
      } else if (snap.myClue) {
        inputHtml = `<div class="ln-locked-box">✅ CLUE LOCKED: <strong>${esc(snap.myClue)}</strong></div>`;
      } else if (snap.clueType === 'dial') {
        inputHtml = `<div class="ln-dial-grid">${Array.from({ length: 10 }, (_, i) => `<button class="btn btn-small btn-cyan ln-clue-btn" data-val="${i + 1}">${i + 1}</button>`).join('')}</div>`;
      } else if (snap.clueType === 'point') {
        inputHtml = `<div class="ln-choice-grid">${snap.players.map((p) => `<button class="btn btn-small btn-yellow ln-clue-btn" data-val="${esc(p.name)}">👉 ${esc(p.name)}</button>`).join('')}</div>`;
      } else {
        inputHtml = `<div class="ln-input-row"><input id="ln-word-in" type="text" maxlength="18" placeholder="Type ONE word…" /><button id="ln-word-send" class="btn btn-small btn-primary">SEND</button></div>`;
      }
      container.innerHTML = `
        <div class="ln-stage-card ${snap.amImpostor ? 'impostor-alert' : ''}">
          <div class="ln-kicker">🦎 CLUE WAVE ${snap.waveIdx + 1}/2 • <span data-ln-timer>${snap.timer}s</span></div>
          ${roleBanner}
          <div class="ln-headline">${esc(promptText)}</div>
          ${inputHtml}
          <div class="ln-status-row" data-ln-dots="submitted">${renderPlayerDots(snap.players, 'submitted', myPlayerId)}</div>
        </div>`;
      container.querySelectorAll('.ln-clue-btn').forEach((b) => {
        b.addEventListener('click', () => sendAction({ kind: 'clue', value: b.dataset.val }));
      });
      const wi = container.querySelector('#ln-word-in');
      const sendW = () => { if (wi?.value.trim()) sendAction({ kind: 'clue', value: wi.value.trim().split(' ')[0] }); };
      container.querySelector('#ln-word-send')?.addEventListener('click', sendW);
      wi?.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendW(); });
    } else {
      const voting = snap.subPhase === 'vote';
      const reveal = snap.subPhase === 'reveal';
      const voteCounts = {};
      if (reveal) {
        for (const p of snap.players || []) {
          if (p.accusedName) voteCounts[p.accusedName] = (voteCounts[p.accusedName] || 0) + 1;
        }
      }
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">${reveal ? (snap.caught ? '🚨 CHAMELEON CAUGHT! (+300)' : '🦎 CHAMELEON ESCAPED! (+400)') : voting ? `🔍 VOTE OUT THE CHAMELEON! • <span data-ln-timer>${snap.timer}s</span>` : `👀 COMPARE CLUES! • <span data-ln-timer>${snap.timer}s</span>`}</div>
          ${!reveal ? roleBanner : ''}
          <div class="ln-sub-headline">${(snap.allPrompts || []).length > 1 ? snap.allPrompts.map((pr, i) => `<div><strong>W${i + 1}:</strong> “${esc(pr)}”</div>`).join('') : `REAL PROMPT: “${esc(snap.publicPrompt)}”`}</div>
          <div class="ln-choice-grid">
            ${snap.players.map((p) => {
              const votesOn = voteCounts[p.name] || 0;
              return `
              <button class="ln-choice-btn ${reveal && p.id === snap.impostorId ? 'fooled' : ''} ${snap.myAccuse === p.id ? 'picked' : ''}" data-pid="${p.id}" ${!voting || isTvHost || p.id === myPlayerId || snap.myAccuse ? 'disabled' : ''}>
                <div class="ln-choice-txt">${esc(p.name)}${p.id === myPlayerId ? ' (YOU)' : ''} ${reveal && p.id === snap.impostorId ? '🦎 IMPOSTOR!!' : ''}</div>
                <div class="ln-choice-meta">${(p.clues || []).map((c, ci) => `W${ci + 1}: ${esc(c)}`).join(' • ')}${reveal && votesOn ? ` • 👉 ${votesOn} vote${votesOn === 1 ? '' : 's'}` : ''}${reveal && p.accusedName ? ` • Voted: ${esc(p.accusedName)}` : ''}</div>
              </button>`;
            }).join('')}
          </div>
          ${voting ? `<div class="ln-status-row" data-ln-dots="voted">${renderPlayerDots(snap.players, 'voted', myPlayerId)}</div>` : ''}
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => {
        b.addEventListener('click', () => sendAction({ kind: 'vote', value: b.dataset.pid }));
      });
    }
    return;
  }

  // 4. STUDIO PITCH TANK!!
  if (kind === 'pitch-tank') {
    if (snap.subPhase === 'create') {
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">💡 STUDIO PITCH TANK • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-sub-headline">CRISIS: ${esc(snap.crisis?.crisis || '')}</div>
          ${isTvHost ? `<div class="ln-tv-hint">🎨 Stars are doodling questionable inventions on their devices…</div>` : snap.mySubmitted ? `
            <div class="ln-locked-box">✅ INVENTION PITCH SUBMITTED! Waiting for investors…</div>
          ` : `
            <div class="pitch-editor">
              <div class="pitch-pad-wrap">
                <canvas id="pitch-draw-canvas" width="240" height="145"></canvas>
                <div class="pitch-tools">
                  <button class="pcol active" data-col="#FF5A26" style="background:#FF5A26"></button>
                  <button class="pcol" data-col="#FFE033" style="background:#FFE033"></button>
                  <button class="pcol" data-col="#1DE9E9" style="background:#1DE9E9"></button>
                  <button class="pcol" data-col="#FF2E88" style="background:#FF2E88"></button>
                  <button class="btn btn-small btn-cyan pitch-stamp" data-st="zap">⚡</button>
                  <button class="btn btn-small btn-yellow pitch-stamp" data-st="crown">👑</button>
                  <button id="pitch-undo" class="btn btn-small btn-dark">↩️</button>
                  <button id="pitch-clear" class="btn btn-small btn-dark">🗑️</button>
                </div>
              </div>
              <div class="pitch-fields">
                <input id="pitch-name" type="text" maxlength="28" placeholder="Invention Name (e.g. BONK-O-MATIC)" />
                <input id="pitch-slogan" type="text" maxlength="56" placeholder="1-Line Infomercial Slogan!" />
                <button id="pitch-submit" class="btn btn-primary">🚀 LAUNCH PITCH!</button>
              </div>
            </div>
          `}
          <div class="ln-status-row" data-ln-dots="submitted">${renderPlayerDots(snap.players, 'submitted', myPlayerId)}</div>
        </div>`;

      const cv = container.querySelector('#pitch-draw-canvas');
      if (cv) {
        const ctx2 = cv.getContext('2d');
        const strokes = [];
        let color = '#FF5A26';
        let drawing = false;
        let cur = null;
        const redraw = () => {
          ctx2.fillStyle = '#161026';
          ctx2.fillRect(0, 0, cv.width, cv.height);
          for (const st of strokes) {
            ctx2.strokeStyle = st.color;
            ctx2.lineWidth = 5;
            ctx2.lineCap = 'round';
            ctx2.lineJoin = 'round';
            ctx2.beginPath();
            st.pts.forEach((pt, i) => (i === 0 ? ctx2.moveTo(pt[0] * cv.width, pt[1] * cv.height) : ctx2.lineTo(pt[0] * cv.width, pt[1] * cv.height)));
            ctx2.stroke();
          }
        };
        redraw();
        const ptFrom = (e) => {
          const r = cv.getBoundingClientRect();
          return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))];
        };
        cv.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          cv.setPointerCapture?.(e.pointerId);
          drawing = true;
          cur = { color, pts: [ptFrom(e)] };
          strokes.push(cur);
          redraw();
        });
        cv.addEventListener('pointermove', (e) => { if (!drawing || !cur) return; e.preventDefault(); cur.pts.push(ptFrom(e)); redraw(); });
        const stop = () => { drawing = false; cur = null; };
        cv.addEventListener('pointerup', stop);
        cv.addEventListener('pointercancel', stop);
        container.querySelectorAll('.pcol').forEach((b) => b.addEventListener('click', () => {
          container.querySelectorAll('.pcol').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          color = b.dataset.col;
        }));
        container.querySelectorAll('.pitch-stamp').forEach((b) => b.addEventListener('click', () => {
          const ox = 0.25 + Math.random() * 0.5;
          const oy = 0.25 + Math.random() * 0.45;
          if (b.dataset.st === 'zap') {
            strokes.push({ color: '#FFE033', pts: [[ox, oy - 0.14], [ox - 0.08, oy], [ox + 0.04, oy], [ox - 0.04, oy + 0.14]] });
          } else {
            strokes.push({ color: '#FFE033', pts: [[ox - 0.12, oy + 0.06], [ox - 0.12, oy - 0.08], [ox - 0.04, oy], [ox, oy - 0.10], [ox + 0.04, oy], [ox + 0.12, oy - 0.08], [ox + 0.12, oy + 0.06], [ox - 0.12, oy + 0.06]] });
          }
          redraw();
        }));
        container.querySelector('#pitch-undo')?.addEventListener('click', () => { strokes.pop(); redraw(); });
        container.querySelector('#pitch-clear')?.addEventListener('click', () => { strokes.length = 0; redraw(); });
        container.querySelector('#pitch-submit')?.addEventListener('click', () => {
          sendAction({
            kind: 'pitch',
            name: container.querySelector('#pitch-name')?.value.trim(),
            slogan: container.querySelector('#pitch-slogan')?.value.trim(),
            strokes,
          });
        });
      }
    } else {
      const reveal = snap.subPhase === 'reveal';
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">${reveal ? '💰 STARTUP FUNDING RESULTS!!' : `💰 INVEST YOUR BONK BUCKS ($${snap.myBucksLeft} LEFT) • <span data-ln-timer>${snap.timer}s</span>`}</div>
          <div class="pitch-showcase-grid">
            ${(snap.pitches || []).map((pt) => `
              <div class="pitch-card ${reveal && pt.funding > 0 ? 'funded' : ''}">
                ${renderDoodleSVG(pt.strokes)}
                <div class="pitch-title">${esc(pt.inventionName)}</div>
                <div class="pitch-slogan">“${esc(pt.slogan)}”</div>
                <div class="pitch-meta">${pt.isMine ? '⭐ YOUR PITCH' : `by ${esc(pt.name)}`} • 💰 $${pt.funding}</div>
                ${!isTvHost && !reveal && !pt.isMine && snap.myBucksLeft >= 100 ? `<button class="btn btn-small btn-yellow pitch-invest-btn" data-tid="${pt.id}">💰 INVEST $100</button>` : ''}
              </div>
            `).join('')}
          </div>
        </div>`;
      container.querySelectorAll('.pitch-invest-btn').forEach((b) => {
        b.addEventListener('click', () => sendAction({ kind: 'invest', targetId: b.dataset.tid }));
      });
    }
    return;
  }

  // 5. SPLIT THE STUDIO!!
  if (kind === 'majority-meltdown') {
    if (snap.act === 1) {
      const reveal = snap.subPhase === 'reveal';
      const counts = reveal ? (snap.herdQ?.opts || []).map((_, i) => snap.players.filter((p) => p.herdPick === i).length) : [];
      const maxC = counts.length ? Math.max(...counts) : 0;
      const isUniqueMaj = maxC >= 2 && counts.filter((c) => c === maxC).length === 1;
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">🧠 ACT 1: MATCH THE MAJORITY! • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-headline">${esc(snap.herdQ?.q || '')}</div>
          ${reveal && !isUniqueMaj ? `<div class="ln-quip">🤝 SPLIT TIE — NO MAJORITY BONUS!</div>` : ''}
          <div class="ln-choice-grid">
            ${(snap.herdQ?.opts || []).map((opt, i) => {
              const voters = reveal ? snap.players.filter((p) => p.herdPick === i).map((p) => p.name) : [];
              const isWin = reveal && isUniqueMaj && voters.length === maxC;
              return `
                <button class="ln-choice-btn ${snap.myPick === i ? 'picked' : ''} ${isWin ? 'truth' : ''}" data-idx="${i}" ${isTvHost || reveal || snap.myPick >= 0 ? 'disabled' : ''}>
                  <div class="ln-choice-txt">${esc(opt)}</div>
                  ${reveal ? `<div class="ln-choice-meta">${isWin ? '🏆 MAJORITY! ' : ''}${voters.length}: ${esc(voters.join(', ') || 'Nobody!')}</div>` : ''}
                </button>`;
            }).join('')}
          </div>
          ${!reveal ? `<div class="ln-status-row" data-ln-dots="voted">${renderPlayerDots(snap.players, 'voted', myPlayerId)}</div>` : ''}
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'vote', value: Number(b.dataset.idx) })));
    } else if (snap.subPhase === 'pickDilemma') {
      const amSplitter = snap.splitterId === myPlayerId;
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">⚡ ACT 2: SPLIT THE STUDIO 50/50! • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-headline">${amSplitter ? 'PICK A DILEMMA TO SPLIT THE ROOM 50/50!!' : `${esc(snap.splitterName)} IS PICKING A DILEMMA…`}</div>
          ${amSplitter
            ? `<div class="ln-choice-grid">${(snap.dilemmaChoices || []).map((d, i) => `<button class="ln-choice-btn" data-idx="${i}"><div class="ln-choice-txt">${esc(d.q)}</div></button>`).join('')}</div>`
            : `<div class="ln-quip">⚡ 50/50 SPLIT = JACKPOT! • 🔥 MINORITY REBELS +250 • 🤝 UNANIMOUS = SABOTAGE!</div>`}
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'vote', value: Number(b.dataset.idx) })));
    } else {
      const reveal = snap.subPhase === 'reveal';
      const d = snap.chosenDilemma || {};
      const lVoters = reveal ? snap.players.filter((p) => p.splitPick === 0).map((p) => p.name) : [];
      const rVoters = reveal ? snap.players.filter((p) => p.splitPick === 1).map((p) => p.name) : [];
      const lCount = lVoters.length;
      const rCount = rVoters.length;
      const outcomeMsg = !reveal ? '' : (lCount === 0 || rCount === 0)
        ? '🤝 UNANIMOUS SABOTAGE (+220)!!'
        : Math.abs(lCount - rCount) <= 1
          ? '⚡ PERFECT 50/50 SPLIT JACKPOT!!'
          : '🔥 MINORITY REBEL BONUS (+250)!!';
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">⚡ ACT 2: SPLIT 50/50! • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-quip" style="font-size:11.5px">${reveal ? outcomeMsg : '⚡ 50/50 JACKPOT • 🔥 MINORITY REBEL +250 • 🤝 UNANIMOUS SABOTAGE'}</div>
          <div class="ln-headline">${esc(d.q || '')}</div>
          <div class="ln-split-grid">
            <button class="btn btn-big btn-cyan ln-split-btn ${snap.myPick === 0 ? 'picked' : ''}" data-idx="0" ${isTvHost || reveal || snap.myPick >= 0 ? 'disabled' : ''}>
              <span>${esc(d.left || 'LEFT')}</span>
              ${reveal ? `<small>${lCount} (${esc(lVoters.join(', ') || 'None')})</small>` : ''}
            </button>
            <button class="btn btn-big btn-magenta ln-split-btn ${snap.myPick === 1 ? 'picked' : ''}" data-idx="1" ${isTvHost || reveal || snap.myPick >= 0 ? 'disabled' : ''}>
              <span>${esc(d.right || 'RIGHT')}</span>
              ${reveal ? `<small>${rCount} (${esc(rVoters.join(', ') || 'None')})</small>` : ''}
            </button>
          </div>
          ${reveal && lCount + rCount > 0 ? `
            <div class="ln-race-bars" style="margin-top:6px">
              <div class="ln-rbar">
                <span>${Math.round((lCount / (lCount + rCount)) * 100)}%</span>
                <div class="ln-rtrack" style="background:var(--magenta)"><div class="ln-rfill" style="width:${(lCount / (lCount + rCount)) * 100}%;background:var(--cyan)"></div></div>
                <span>${Math.round((rCount / (lCount + rCount)) * 100)}%</span>
              </div>
            </div>
          ` : `<div class="ln-status-row" data-ln-dots="voted">${renderPlayerDots(snap.players, 'voted', myPlayerId)}</div>`}
        </div>`;
      container.querySelectorAll('.ln-split-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'vote', value: Number(b.dataset.idx) })));
    }
    return;
  }

  // 6. YOU DON'T KNOW BONK!! (+ BONK SCREW 🔩 + 2× FINAL QUESTION!)
  if (kind === 'ydk-bonk') {
    const reveal = snap.subPhase === 'reveal';
    const letters = ['A', 'B', 'C', 'D'];
    const screwTargets = (snap.players || []).filter((p) => p.id !== myPlayerId && !p.answered && !p.screwed);
    container.innerHTML = `
      <div class="ln-stage-card">
        <div class="ln-kicker" style="${snap.isDouble ? 'background:var(--magenta);color:var(--cream)' : ''}">🎙️ Q${snap.qIdx + 1}/${snap.totalQ}${snap.isDouble ? ' • 🔥 2× FINAL JACKPOT!!' : ''} • <span data-ln-pot>★ ${snap.pot}</span> • <span data-ln-timer>${snap.timer}s</span></div>
        <div class="ln-sub-headline" style="font-size:12px">${esc(snap.category)}</div>
        <div class="ln-headline">${esc(snap.question)}</div>
        <div class="ln-choice-grid">
          ${(snap.opts || []).map((opt, i) => `
            <button class="ln-choice-btn ${reveal && i === snap.correctIdx ? 'truth' : reveal && snap.myPick === i && i !== snap.correctIdx ? 'fooled' : ''} ${snap.myPick === i ? 'picked' : ''}" data-idx="${i}" ${isTvHost || reveal || snap.myPick >= 0 ? 'disabled' : ''}>
              <div class="ln-choice-txt"><span class="ln-letter">${letters[i]}</span> ${esc(opt)}</div>
            </button>
          `).join('')}
        </div>
        ${reveal && snap.quip ? `<div class="ln-quip">🦙 ALFONSO: “${esc(snap.quip)}”</div>` : ''}
        ${!isTvHost && !reveal && snap.myScrewsLeft > 0 && screwTargets.length > 0 ? `
          <div class="ln-screw-bar">
            <span>🔩 BONK SCREW (${snap.myScrewsLeft} LEFT):</span>
            ${screwTargets.map((t) => `<button class="btn btn-small btn-magenta ln-screw-btn" data-tid="${t.id}">🔩 SCREW ${esc(t.name)}</button>`).join('')}
          </div>
        ` : ''}
        <div class="ln-status-row">${reveal
          ? (snap.players || []).map((p) => `<span class="ln-pdot ${p.correct ? 'done' : 'bad'}${p.id === myPlayerId ? ' me' : ''}"><span class="ln-pdot-ava">${renderCastSVG(p.castId, p.correct ? 'hyped' : 'shocked', { badge: false })}</span>${esc(p.name)} ${p.correct ? '✅' : '❌'}</span>`).join('')
          : renderPlayerDots(snap.players, 'answered', myPlayerId)
        }</div>
      </div>`;
    container.querySelectorAll('.ln-choice-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'answer', value: Number(b.dataset.idx) })));
    container.querySelectorAll('.ln-screw-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'screw', targetId: b.dataset.tid })));
    return;
  }

  // 7. DIS OR DAT: CH 88!! (Synchronized Shared-Stage Speed Race + 2× Finale + BONK SCREW!)
  if (kind === 'dis-or-dat') {
    const flipped = Boolean(snap.myFlipped && !isTvHost);
    const screwTargets = (snap.players || []).filter((p) => p.id !== myPlayerId && !p.flipped);
    const leftSide = flipped ? 1 : 0;
    const rightSide = flipped ? 0 : 1;
    const leftText = flipped ? snap.rightLabel : snap.leftLabel;
    const rightText = flipped ? snap.leftLabel : snap.rightLabel;
    const leftCol = flipped ? 'btn-yellow' : 'btn-cyan';
    const rightCol = flipped ? 'btn-cyan' : 'btn-yellow';
    container.innerHTML = `
      <div class="ln-stage-card ${flipped ? 'impostor-alert' : ''}">
        <div class="ln-kicker" style="${snap.isDouble ? 'background:var(--magenta);color:var(--cream)' : ''}">
          ⚡ DIS OR DAT • ITEM ${Math.min(snap.total, (snap.sharedIdx ?? snap.myIdx ?? 0) + 1)}/${snap.total}${snap.isDouble ? ' • 🔥 2× DOUBLE FINALE!!' : ''} • <span data-ln-timer>${snap.timer ?? ''}s</span>${snap.myStreak >= 2 ? ` • 🔥 ${snap.myStreak}x` : ''}
        </div>
        ${flipped ? `<div class="ln-quip" style="background:var(--magenta);color:var(--cream)">🔩 ⇄ SIDES SWAPPED!! READ CAREFULLY!!</div>` : ''}
        <div class="ln-gibberish-big">${esc(snap.currentItem)}</div>
        ${!isTvHost && !snap.myAnswered && !snap.myDone ? `
          <div class="ln-split-grid">
            <button class="btn btn-big ${leftCol} ln-sort-btn" data-side="${leftSide}">⬅️ ${esc(leftText)}</button>
            <button class="btn btn-big ${rightCol} ln-sort-btn" data-side="${rightSide}">${esc(rightText)} ➡️</button>
          </div>
        ` : `<div class="ln-tv-hint">${isTvHost ? `⬅️ ${esc(snap.leftLabel)}  vs  ${esc(snap.rightLabel)} ➡️` : snap.myDone ? '🎉 ALL SORTED!!' : '✅ LOCKED IN! Next item incoming…'}</div>`}
        ${!isTvHost && !snap.myDone && snap.myScrewsLeft > 0 && screwTargets.length > 0 ? `
          <div class="ln-screw-bar">
            <span>🔩 FLIP A RIVAL’S SIDES (${snap.myScrewsLeft} LEFT):</span>
            ${screwTargets.map((t) => `<button class="btn btn-small btn-magenta ln-screw-btn" data-tid="${t.id}">🔩 SCREW ${esc(t.name)}</button>`).join('')}
          </div>
        ` : ''}
        <div class="ln-race-bars">
          ${snap.players.map((p) => `<div class="ln-rbar"><span>${esc(p.name)} ${p.answered ? '✅' : '⏳'}${p.flipped ? ' 🔩' : ''}</span><div class="ln-rtrack"><div class="ln-rfill" style="width:${Math.min(100, (p.pts / Math.max(400, snap.total * 120)) * 100)}%"></div></div><strong>★${p.pts}</strong></div>`).join('')}
        </div>
      </div>`;
    container.querySelectorAll('.ln-sort-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'sort', side: Number(b.dataset.side) })));
    container.querySelectorAll('.ln-screw-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'screw', targetId: b.dataset.tid })));
    return;
  }

  // 8. GIBBERISH BROADCAST!! (2 Brisk Broadcasts + Live Text-Scrambling BONK SCREW!)
  if (kind === 'gibberish-tv') {
    const screwTargets = (snap.players || []).filter((p) => p.id !== myPlayerId && !p.solved && !p.lockedOut && !p.screwed);
    container.innerHTML = `
      <div class="ln-stage-card ${snap.myScrewed && !isTvHost ? 'impostor-alert' : ''}">
        <div class="ln-kicker" style="${snap.isDouble ? 'background:var(--magenta);color:var(--cream)' : ''}">
          🗣️ BROADCAST ${(snap.roundIdx || 0) + 1}/${snap.totalRounds || 2}${snap.isDouble ? ' • 🔥 2× POT!!' : ''} • CLUE: ${esc(snap.clue)} • <span data-ln-pot>★ ${snap.pot}</span> • <span data-ln-timer>${snap.timer}s</span>
        </div>
        ${snap.myScrewed && !isTvHost ? `<div class="ln-quip" style="background:var(--magenta);color:var(--cream)">🔩 SIGNAL SCRAMBLED! Clears in ${snap.myScrewTimer || ''}s!</div>` : ''}
        <div class="ln-gibberish-big" data-ln-gib>“${esc(snap.gibberish)}”</div>
        <div class="ln-quip" data-ln-hints style="${(snap.hints || []).length ? '' : 'display:none'}">${(snap.hints || []).length ? `💡 HINT: ${esc(snap.hints.join(' • '))}` : ''}</div>
        ${isTvHost ? `<div class="ln-tv-hint">📱 Stars are racing to decode Broadcast ${(snap.roundIdx || 0) + 1}!</div>` : snap.mySolved ? `
          <div class="ln-locked-box">✅ DECODED!! Waiting for next broadcast…</div>
        ` : snap.myLockedOut ? `
          <div class="ln-locked-box err">❌ WRONG PANIC PICK — LOCKED OUT!</div>
        ` : snap.inPanic ? `
          <div class="ln-kicker" style="background:var(--magenta);color:var(--cream)">🚨 FINAL PANIC MODE — PICK ONE!</div>
          <div class="ln-choice-grid">${(snap.panicChoices || []).map((c, i) => `<button class="ln-choice-btn ln-panic-btn" data-idx="${i}"><div class="ln-choice-txt">${esc(c)}</div></button>`).join('')}</div>
        ` : `
          <div class="ln-input-row">
            <input id="ln-gib-in" type="text" maxlength="44" placeholder="Say it out loud & type it…" autocomplete="off" />
            <button id="ln-gib-send" class="btn btn-primary btn-small">DECODE!</button>
          </div>
          <div id="ln-gib-msg" class="ln-choice-meta" style="color:var(--magenta);min-height:14px"></div>
        `}
        ${!isTvHost && !snap.mySolved && !snap.myLockedOut && snap.myScrewsLeft > 0 && screwTargets.length > 0 ? `
          <div class="ln-screw-bar">
            <span>🔩 SCRAMBLE A RIVAL (${snap.myScrewsLeft} LEFT):</span>
            ${screwTargets.map((t) => `<button class="btn btn-small btn-magenta ln-screw-btn" data-tid="${t.id}">🔩 SCREW ${esc(t.name)}</button>`).join('')}
          </div>
        ` : ''}
        <div class="ln-status-row" data-ln-dots="solved">${renderPlayerDots(snap.players, 'solved', myPlayerId)}</div>
      </div>`;
    const gi = container.querySelector('#ln-gib-in');
    const gmsg = container.querySelector('#ln-gib-msg');
    const go = () => {
      if (gi?.value.trim()) {
        sendAction({ kind: 'guess', value: gi.value.trim() });
        gi.value = '';
        if (gmsg) gmsg.textContent = 'Sent! Keep guessing if it didn’t lock!';
      }
    };
    container.querySelector('#ln-gib-send')?.addEventListener('click', go);
    gi?.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    container.querySelectorAll('.ln-panic-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'panicPick', value: Number(b.dataset.idx) })));
    container.querySelectorAll('.ln-screw-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'screw', targetId: b.dataset.tid })));
    return;
  }

  // 9. AUCTION OF DOOM!! (+ 1.5× Final Crate & Playable Side-Bets ABOVE Preview Choices!)
  if (kind === 'auction-doom') {
    if (snap.subPhase === 'bid') {
      const amHigh = snap.highBidderId === myPlayerId;
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker" style="${snap.isFinal ? 'background:var(--magenta);color:var(--cream)' : ''}">🔨 CRATE ${snap.crateIdx + 1}/${snap.totalCrates}${snap.isFinal ? ' • 🔥 1.5× FINAL CRATE!!' : ''} • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-headline">${esc(snap.title)}</div>
          <div class="ln-quip">📦 HINT: “${esc(snap.hint)}” • PASS = +BID / FAIL = -BID</div>
          <div class="ln-bid-banner">CURRENT BID: <strong>★ ${snap.highBid}</strong> (${esc(snap.highBidderName)})</div>
          ${!isTvHost ? `
            <div class="ln-split-grid" style="grid-template-columns:repeat(3,1fr)">
              <button class="btn btn-yellow ln-bid-btn" data-amt="50" ${amHigh ? 'disabled' : ''}>+50</button>
              <button class="btn btn-cyan ln-bid-btn" data-amt="100" ${amHigh ? 'disabled' : ''}>+100</button>
              <button class="btn btn-magenta ln-bid-btn" data-amt="allin" ${amHigh ? 'disabled' : ''}>🔥 +200!</button>
            </div>
          ` : ''}
          <div class="ln-status-row">${(snap.players || []).map((p) => `<span class="ln-pdot ${p.id === snap.highBidderId ? 'done' : ''}${p.id === myPlayerId ? ' me' : ''}">${p.id === snap.highBidderId ? '🔨 ' : ''}${esc(p.name)}: ★${p.roundPts}</span>`).join('')}</div>
        </div>`;
      container.querySelectorAll('.ln-bid-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'bid', amount: b.dataset.amt })));
    } else {
      const amWinner = snap.highBidderId === myPlayerId;
      const reveal = snap.subPhase === 'reveal';
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker" style="${snap.isFinal ? 'background:var(--magenta);color:var(--cream)' : ''}">🎯 SPOTLIGHT DARE: ${esc(snap.highBidderName)} (BID ★${snap.highBid}${snap.isFinal ? ' • 1.5×' : ''}) • <span data-ln-timer>${snap.timer}s</span></div>
          ${reveal ? `<div class="ln-quip" style="background:${snap.darePassed ? '#145E4A' : 'var(--magenta)'};color:var(--cream)">${snap.darePassed ? `✅ ${esc(snap.highBidderName)} PASSED THE DARE!!` : `💥 ${esc(snap.highBidderName)} GOT DOOMED (-★${snap.highBid})!!`}</div>` : ''}
          ${!amWinner && !isTvHost && !reveal ? `
            <div class="ln-sub-headline">🎲 SIDE BET (+120): Will ${esc(snap.highBidderName)} PASS or FAIL?</div>
            <div class="ln-split-grid">
              <button class="btn btn-big btn-cyan ln-side-btn ${snap.mySideBet === 'pass' ? 'picked' : ''}" data-v="pass" ${snap.mySideBet ? 'disabled' : ''}>✅ THEY PASS!</button>
              <button class="btn btn-big btn-magenta ln-side-btn ${snap.mySideBet === 'fail' ? 'picked' : ''}" data-v="fail" ${snap.mySideBet ? 'disabled' : ''}>💥 THEY FAIL!</button>
            </div>
          ` : ''}
          <div class="ln-headline">${esc(snap.question)}</div>
          <div class="ln-choice-grid">
            ${(snap.opts || []).map((opt, i) => `
              <button class="ln-choice-btn ${reveal && i === snap.correctIdx ? 'truth' : ''}" data-idx="${i}" ${!amWinner || reveal ? 'disabled' : ''}>
                <div class="ln-choice-txt">${esc(opt)}</div>
              </button>
            `).join('')}
          </div>
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'answer', value: Number(b.dataset.idx) })));
      container.querySelectorAll('.ln-side-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'sideBet', value: b.dataset.v })));
    }
    return;
  }

  // 10. BONK ATTACK!! (GRAND FINALE + Live Pair Countdown Bar + Live Banner + YOU Highlight!)
  if (kind === 'bonk-attack') {
    const podium = [...(snap.players || [])].sort((a, b) => b.pts - a.pts);
    const barPct = typeof snap.pairFrac === 'number' ? Math.max(0, Math.min(100, Math.round(snap.pairFrac * 100))) : 100;
    container.innerHTML = `
      <div class="ln-stage-card finale-card">
        <div class="ln-kicker" style="background:var(--magenta);color:var(--cream)">${snap.isLightning ? '🔥 2× LIGHTNING FINALE' : '⚡ BONK ATTACK FINALE'} • PAIR ${snap.pairIdx + 1}/${snap.totalPairs} ⚡</div>
        <div class="ln-sub-headline" style="color:var(--yellow)">${esc(snap.theme)}</div>
        <div class="ba-pair-box ${snap.claimedBy ? 'claimed' : ''}" style="${snap.myLocked ? 'border-color:var(--magenta);box-shadow:0 0 18px rgba(255,46,136,0.55)' : ''}">
          <div class="ba-word">${esc(snap.left)}</div>
          <div class="ba-plus">⚡</div>
          <div class="ba-word">${esc(snap.right)}</div>
        </div>
        <div class="ba-timer-track"><div class="ba-timer-fill" data-ba-bar style="width:${barPct}%"></div></div>
        <div class="ln-quip" data-ba-banner>${esc(snap.lastBanner)}</div>
        ${!isTvHost ? `
          <button id="ba-buzz-btn" class="btn btn-big btn-magenta ba-buzzer" ${snap.myLocked || snap.claimedBy ? 'disabled' : ''}>
            ${snap.myLocked ? '🔨 DECOY! -150 MALLET!' : '🔴 SLAM BUZZER!!'}
          </button>
        ` : ''}
        <div class="ln-status-row">${podium.map((p, i) => `<span class="ln-pdot ${i === 0 ? 'done' : ''}${p.id === myPlayerId ? ' me' : ''}">${i === 0 ? '👑 ' : ''}${esc(p.name)}: ★${p.pts}</span>`).join('')}</div>
      </div>`;
    container.querySelector('#ba-buzz-btn')?.addEventListener('click', () => {
      soundEngine.ydkjBuzzer();
      sendAction({ kind: 'buzz' });
    });
  }
  };
  mountCard();
  const card = container.querySelector('.ln-stage-card');
  if (card) {
    card.dataset.lnTheme = kind;
    card.classList.add('ln-bottom-dock');
  }
}

function buildRenderKey(snap, myPlayerId, isTvHost) {
  const k = snap.kind;
  const tv = isTvHost ? 'tv' : 'pl';
  if (k === 'fake-news') return `${k}:${tv}:${snap.subPhase}:${Boolean(snap.myLie)}:${snap.myVote}`;
  if (k === 'caption-chaos') return `${k}:${tv}:${snap.subPhase}:${Boolean(snap.myCaption)}:${snap.myVote}`;
  if (k === 'impostor-star') return `${k}:${tv}:${snap.subPhase}:${snap.waveIdx}:${Boolean(snap.myClue)}:${snap.myAccuse}`;
  if (k === 'pitch-tank') return `${k}:${tv}:${snap.subPhase}:${snap.mySubmitted}:${snap.myBucksLeft}:${(snap.pitches || []).map((p) => p.funding).join(',')}`;
  if (k === 'majority-meltdown') return `${k}:${tv}:${snap.act}:${snap.subPhase}:${snap.myPick}`;
  if (k === 'ydk-bonk') return `${k}:${tv}:${snap.qIdx}:${snap.subPhase}:${snap.myPick}:${snap.myScrewsLeft}:${(snap.players || []).filter((p) => p.answered).length}`;
  if (k === 'dis-or-dat') return `${k}:${tv}:${snap.sharedIdx ?? snap.myIdx}:${snap.myAnswered}:${snap.myFlipped}:${snap.myScrewsLeft}:${snap.myDone}:${(snap.players || []).map((p) => `${p.answered ? 1 : 0}${p.pts}`).join(',')}`;
  if (k === 'gibberish-tv') return `${k}:${tv}:${snap.roundIdx || 0}:${snap.inPanic}:${snap.mySolved}:${snap.myLockedOut}:${snap.myScrewsLeft}`;
  if (k === 'auction-doom') return `${k}:${tv}:${snap.crateIdx}:${snap.subPhase}:${snap.highBid}:${snap.highBidderId}:${snap.mySideBet}`;
  if (k === 'bonk-attack') return `${k}:${tv}:${snap.pairIdx}:${snap.claimedBy}:${snap.myLocked}`;
  return `${k}:${tv}`;
}

function renderPlayerDots(players = [], flagKey, myPlayerId = null) {
  return players
    .map((p) => {
      const done = Boolean(p[flagKey]);
      const bad = flagKey === 'solved' && p.lockedOut && !done;
      const meCls = p.id === myPlayerId ? ' me' : '';
      return `<span class="ln-pdot ${done ? 'done' : bad ? 'bad' : ''}${meCls}"><span class="ln-pdot-ava">${renderCastSVG(p.castId, done ? 'hyped' : bad ? 'shocked' : 'idle', { badge: false })}</span>${esc(p.name)} ${done ? '✅' : bad ? '❌' : '…'}</span>`;
    })
    .join('');
}
