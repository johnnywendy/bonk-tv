import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 42: BOING-BOOTS TEST! ("BOUNCE & GRAB!")
 * Perspective: Dollhouse Multi-Story Soundstage Scaffold Cutaway — steel rigging towers,
 * catwalk lighting trusses, hydraulic floor bounce-pad cutaway & Rocco rocketing on spring boots!
 */
const scalingSpec = {
  id: 'spring-shoes',
  control: 'air-bounce',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      starGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      gravFrac: DS.lerpLvl(l, 2.2, 3.6),
      movingStars: l >= 7,
      hazardCount: l >= 8 ? 2 : l >= 5 ? 1 : 0,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).starGoal * 0.34;
  },
};

export const springShoes = {
  id: 'spring-shoes',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let rxFrac = 0.5;
    let targetXFrac = 0.5;
    let ryFrac = 0.72;
    let vyFrac = -1.25;
    let collected = 0;
    let airStreak = 0;
    let bumperCd = 0;
    let done = false;
    let won = false;
    const keys = { l: false, r: false };
    const bounceSpring = ctx.spring(1, 340, 11);

    const stars = Array.from({ length: p.starGoal }, (_, i) => ({
      id: i,
      nx: 0.16 + ((i + 0.5) / p.starGoal) * 0.68,
      ny: 0.24 + (i % 2) * 0.18,
      vx: (rng() > 0.5 ? 1 : -1) * (p.movingStars ? 0.18 : 0),
      got: false,
    }));

    const hazards = Array.from({ length: p.hazardCount }, (_, i) => ({
      id: i,
      nx: p.hazardCount === 1 ? 0.5 : i === 0 ? 0.34 : 0.66,
      ny: 0.52 + (i % 2) * 0.06,
      vx: (i % 2 === 0 ? 1 : -1) * DS.lerpLvl(ctx.difficulty, 0.16, 0.28),
      hitFlash: 0,
    }));

    function drawStarBadge(g, x, y, r, rot) {
      g.save();
      // Thin steel stage rigging wire suspending the golden star from ceiling truss!
      g.strokeStyle = 'rgba(203, 213, 225, 0.38)';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(x, 46);
      g.lineTo(x, y - r);
      g.stroke();

      g.translate(x, y);
      g.fillStyle = 'rgba(255, 224, 51, 0.28)';
      g.beginPath();
      g.arc(0, 0, r * 1.28, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#F59E0B';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.rotate(rot);
      g.fillStyle = ctx.palette.yellow;
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 2.5;
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k * Math.PI) / 5 - Math.PI / 2;
        const rad = k % 2 === 0 ? r * 0.78 : r * 0.34;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.arc(-r * 0.28, -r * 0.28, r * 0.14, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    return {
      _debugState: () => ({ rx: rxFrac * ctx.w, rxFrac, ryFrac, stars, hazards, collected, starGoal: p.starGoal, done, won }),
      onPointerDown(x) { targetXFrac = Math.max(0.1, Math.min(0.9, x / Math.max(1, ctx.w))); },
      onPointerMove(x, _y, _dx, _dy, down) {
        if (down) targetXFrac = Math.max(0.1, Math.min(0.9, x / Math.max(1, ctx.w)));
      },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
      },
      update(dt, _t, w, h) {
        bounceSpring.step(dt);
        if (bumperCd > 0) bumperCd = Math.max(0, bumperCd - dt);
        if (done) return;
        if (keys.l) targetXFrac -= 0.9 * dt;
        if (keys.r) targetXFrac += 0.9 * dt;
        targetXFrac = Math.max(0.1, Math.min(0.9, targetXFrac));
        rxFrac += (targetXFrac - rxFrac) * Math.min(1, dt * 15);
        const rx = rxFrac * w;

        vyFrac += p.gravFrac * dt;
        ryFrac += vyFrac * dt;
        if (ryFrac >= 0.76) {
          ryFrac = 0.76;
          vyFrac = -Math.sqrt(2 * p.gravFrac * 0.58);
          airStreak = 0;
          bounceSpring.impulse(10);
          ctx.sound.boing();
          ctx.juice.burst(rx, h * 0.79, { count: 6, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 150, size: 8 });
        }

        const scale = Math.max(0.75, DS.viewportScale(w, h).s);
        for (const hz of hazards) {
          if (hz.hitFlash > 0) hz.hitFlash = Math.max(0, hz.hitFlash - dt * 4);
          hz.nx += hz.vx * dt;
          if (hz.nx < 0.18 || hz.nx > 0.82) hz.vx *= -1;
          if (bumperCd <= 0 && Math.hypot(rx - hz.nx * w, ryFrac * h - hz.ny * h) <= 42 * scale) {
            bumperCd = 0.36;
            hz.hitFlash = 1;
            vyFrac = Math.max(0.55, Math.abs(vyFrac) * 0.75);
            const push = rxFrac < hz.nx ? -0.14 : 0.14;
            targetXFrac = Math.max(0.1, Math.min(0.9, rxFrac + push));
            bounceSpring.impulse(-8);
            ctx.sound.bonk();
            ctx.juice.punch(push * 60, 8, 0.06, 10);
            ctx.juice.popWord('BOING BONK!!', hz.nx * w, hz.ny * h - 22, ctx.palette.magenta, 24);
          }
        }

        const hitR = 54 * scale;
        for (const st of stars) {
          if (st.got) continue;
          if (st.vx) {
            st.nx += st.vx * dt;
            if (st.nx < 0.14 || st.nx > 0.86) st.vx *= -1;
          }
          if (Math.hypot(rx - st.nx * w, ryFrac * h - st.ny * h) <= hitR) {
            st.got = true;
            collected++;
            airStreak++;
            bounceSpring.impulse(6);
            ctx.sound.combo(collected * 2);
            ctx.juice.burst(st.nx * w, st.ny * h, { count: 14, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.mint], speed: 260, size: 12 });
            ctx.juice.popWord(airStreak >= 2 ? `COMBO x${airStreak}!! ★` : 'BOING!! ★', st.nx * w, st.ny * h - 18, airStreak >= 2 ? ctx.palette.mint : ctx.palette.yellow, 26);
            ctx.progress((collected / p.starGoal) * 100);
            if (collected >= p.starGoal) {
              done = true;
              won = true;
              ctx.sound.trumpetFanfare();
              ctx.juice.mangaFlash(3, ctx.palette.yellow);
              ctx.complete(true, 145);
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;
        const floorY = h * 0.84;

        // 1. MULTI-STORY SOUNDSTAGE SCAFFOLD CUTAWAY INTERIOR!
        g.save();
        const bgGrad = g.createLinearGradient(0, 0, 0, floorY);
        bgGrad.addColorStop(0, '#0E1328');
        bgGrad.addColorStop(0.5, '#1D2548');
        bgGrad.addColorStop(1, '#161C38');
        g.fillStyle = bgGrad;
        g.fillRect(0, 0, w, h);

        // Two multi-story background catwalk decks spanning the soundstage with smooth fading PAR-can beams!
        for (const deckY of [h * 0.36, h * 0.62]) {
          g.fillStyle = '#1E293B';
          g.fillRect(24, deckY, w - 48, 10);
          g.strokeStyle = 'rgba(148, 163, 184, 0.28)';
          g.lineWidth = 2;
          g.strokeRect(24, deckY - 14, w - 48, 14);
          for (const lx of [w * 0.27, w * 0.73]) {
            const coneGrad = g.createLinearGradient(lx, deckY + 10, lx, deckY + 115);
            coneGrad.addColorStop(0, 'rgba(253, 224, 71, 0.24)');
            coneGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
            g.fillStyle = coneGrad;
            g.beginPath();
            g.moveTo(lx - 11, deckY + 10);
            g.lineTo(lx + 11, deckY + 10);
            g.lineTo(lx + 56, deckY + 115);
            g.lineTo(lx - 56, deckY + 115);
            g.closePath();
            g.fill();
            // PAR-can lamp housing bolted beneath catwalk
            g.fillStyle = '#334155';
            g.strokeStyle = INK;
            g.lineWidth = 2.5;
            g.beginPath();
            g.roundRect(lx - 10, deckY + 6, 20, 11, 3);
            g.fill();
            g.stroke();
            g.fillStyle = '#FEF08A';
            g.beginPath();
            g.arc(lx, deckY + 16, 5, 0, Math.PI);
            g.fill();
          }
        }

        // Left & Right Vertical Steel Soundstage Scaffold Cutaway Columns!
        const colW = 24;
        for (const cx of [0, w - colW]) {
          g.fillStyle = '#334155';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.fillRect(cx, 0, colW, floorY);
          g.strokeRect(cx, -2, colW, floorY + 2);
          g.strokeStyle = '#64748B';
          g.lineWidth = 2;
          for (let sy = 48; sy < floorY - 24; sy += 32) {
            g.beginPath();
            g.moveTo(cx + 3, sy); g.lineTo(cx + colW - 3, sy + 28);
            g.moveTo(cx + colW - 3, sy); g.lineTo(cx + 3, sy + 28);
            g.stroke();
          }
        }

        // Overhead Ceiling Rigging Truss + X-bracing + Embedded Star Scoreboard Header!
        g.fillStyle = '#1E293B';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.fillRect(0, 0, w, 46);
        g.strokeRect(-2, -2, w + 4, 48);
        g.strokeStyle = '#475569';
        g.lineWidth = 2;
        for (let tx = 8; tx < w; tx += 28) {
          g.beginPath();
          g.moveTo(tx, 6); g.lineTo(tx + 16, 40);
          g.moveTo(tx + 16, 6); g.lineTo(tx, 40);
          g.stroke();
        }
        const sbW = Math.min(220, w * 0.62);
        const sbH = 34;
        const sbX = (w - sbW) * 0.5;
        const sbY = 6;
        g.fillStyle = '#0B1120';
        g.strokeStyle = won ? ctx.palette.mint : '#FACC15';
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(sbX, sbY, sbW, sbH, 9);
        g.fill();
        g.stroke();
        const sGap = Math.min(30, (sbW - 28) / Math.max(1, p.starGoal));
        const sStart = w * 0.5 - ((p.starGoal - 1) * sGap) * 0.5;
        for (let i = 0; i < p.starGoal; i++) {
          const got = i < collected;
          ctx.scenes.drawCelText(g, got ? '★' : '☆', sStart + i * sGap, sbY + sbH * 0.5 + 1, 23, got ? '#FDE047' : '#475569', 'center');
        }
        g.restore();

        // 2. BOTTOM ARCHITECTURAL CUTAWAY: HYDRAULIC BOUNCE-PAD DECK, CHROME PISTON & COIL SHOCKS!
        const spDelta = bounceSpring.v - 1;
        const nearFloorCompress = ryFrac > 0.66 ? (ryFrac - 0.66) / 0.10 : 0;
        const padDip = Math.max(0, nearFloorCompress * 8 + Math.max(0, spDelta) * 6);

        g.save();
        g.fillStyle = '#090D16';
        g.fillRect(0, floorY, w, h - floorY);
        CINE.drawCutawaySlab(g, 0, h - 22, w, 22, {
          topColor: '#94A3B8',
          beamColor: '#334155',
          joistColor: '#1E293B',
        });
        // Central Chrome Hydraulic Ram Piston Cylinder inside shock cellar!
        g.fillStyle = '#475569';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.fillRect(w * 0.5 - 24, floorY + 34, 48, Math.max(14, h - 22 - (floorY + 34)));
        g.strokeRect(w * 0.5 - 24, floorY + 34, 48, Math.max(14, h - 22 - (floorY + 34)));
        g.fillStyle = '#E2E8F0';
        g.fillRect(w * 0.5 - 12, floorY + 14 + padDip, 24, 26);
        g.strokeRect(w * 0.5 - 12, floorY + 14 + padDip, 24, 26);
        // Twin heavy hydraulic coil shocks supporting the bounce platform!
        for (const sx of [w * 0.22, w * 0.78]) {
          CINE.drawCoilSpring(g, sx, floorY + 12 + padDip, sx, h - 22, {
            coils: 4,
            width: 11,
            color: '#F59E0B',
            lineWidth: 4,
          });
        }
        // Main yellow & black striped pneumatic stunt bounce deck!
        g.fillStyle = '#FACC15';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(colW - 2, floorY - 2 + padDip, w - colW * 2 + 4, 20, 6);
        g.fill();
        g.stroke();
        g.fillStyle = '#18181B';
        for (let hx = colW + 10; hx < w - colW - 18; hx += 28) {
          g.fillRect(hx, floorY + 2 + padDip, 12, 12);
        }
        g.restore();

        // 3. HANGING GOLDEN STAR MEDALLIONS & HOVERING STUDIO HAZARD BUMPERS!
        for (const st of stars) {
          if (st.got) continue;
          const sx = st.nx * w;
          const sy = st.ny * h + Math.sin(t * 6 + st.id) * 6;
          drawStarBadge(g, sx, sy, 23, Math.sin(t * 4 + st.id) * 0.18);
        }

        for (const hz of hazards) {
          const hx = hz.nx * w;
          const hy = hz.ny * h + Math.cos(t * 5 + hz.id) * 5;
          g.save();
          g.translate(hx, hy);
          const sc = 1 + hz.hitFlash * 0.22;
          g.scale(sc, sc);
          g.fillStyle = hz.hitFlash > 0 ? '#FFFFFF' : ctx.palette.magenta;
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(0, 0, 26, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.arc(0, 0, 15, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '✕', 0, 1, 16, INK, 'center');
          g.restore();
        }

        // 4. ROCCO ROCKET-BOUNCING ON ANIMATED STEEL SPRING BOOTS (sticker: false!)
        const rx = rxFrac * w;
        const ry = ryFrac * h;
        const heightNorm = Math.max(0, Math.min(1, (0.76 - ryFrac) / 0.58));
        const shScale = 1 - heightNorm * 0.55;
        CINE.drawGroundedShadow(g, rx, floorY + 2 + padDip, 42 * shScale, 8 * shScale, 0.45);

        const coilLen = Math.max(12, 34 - nearFloorCompress * 18 + (vyFrac < 0 ? 8 : 0));
        CINE.drawCoilSpring(g, rx, ry + 34, rx, ry + 34 + coilLen, {
          coils: 4,
          width: 13,
          color: ctx.palette.cyan,
          lineWidth: 4.5,
        });
        g.save();
        g.fillStyle = ctx.palette.yellow;
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(rx - 20, ry + 34 + coilLen - 2, 40, 10, 5);
        g.fill();
        g.stroke();
        g.restore();

        const velStretch = Math.max(-0.14, Math.min(0.16, -vyFrac * 0.08));
        const sx = 1 - velStretch * 0.6 + nearFloorCompress * 0.22 - spDelta * 0.08;
        const sy = 1 + velStretch - nearFloorCompress * 0.20 + spDelta * 0.10;
        ctx.drawPuppet(g, 'goat', won ? 'hyped' : bumperCd > 0 ? 'shocked' : 'happy', rx, ry, 96, {
          rot: (targetXFrac - rxFrac) * 1.4,
          sx,
          sy,
          armWave: t * 18,
          sticker: false,
        });
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(collected >= p.starGoal, 0);
        }
      },
      destroy() {},
    };
  },
};
