import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * BOSS 08 (STAGE 60): MAESTRA BELLA'S FINALE!! ("BOSS: GRAND FINALE!")
 * Perspective: First-Person Conductor POV — Looking out from behind a foreground
 * velvet-and-brass conductor's music stand (with waving foreground ivory baton!)
 * across tiered mahogany symphony risers & gilded concert-hall organ pipes!
 *   Phase 1: Conduct all 4 spotlighted animal orchestra sections in order (1 -> 2 -> 3 -> 4)!
 *   Phase 2: Snatch runaway Z-scaling drumsticks flying out of Shiba's drum kit!
 *   Phase 3: Slam the colossal foreground MEGA GONG with the foreground brass mallet!
 */
const scalingSpec = {
  id: 'boss-grand-orchestra',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      sectionCount: 4,
      stickGoal: DS.stepLvl(l, [3, 4, 4, 5, 5, 6, 6, 7, 7, 8]),
      gongHits: 3,
      gongSpeed: DS.lerpLvl(l, 2.2, 3.6),
      gongTol: DS.lerpLvl(l, 0.28, 0.17),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.sectionCount * 0.25 + p.stickGoal * 0.26 + p.gongHits * 0.55;
  },
};

export const bossGrandOrchestra = {
  id: 'boss-grand-orchestra',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 1; // 1 | 2 | 3
    let done = false;
    let won = false;

    const sectionCast = ['frog', 'cockatoo', 'hamster', 'alpaca'];
    const order = [0, 1, 2, 3].sort(() => rng() - 0.5);
    const sections = sectionCast.map((cid, i) => ({
      id: i,
      castId: cid,
      seq: order.indexOf(i) + 1,
      done: false,
      nx: 0.15 + i * 0.233,
    }));
    let nextSeq = 1;

    const stickVx = DS.lerpLvl(ctx.difficulty, 0.16, 0.40);
    const stickVy = DS.lerpLvl(ctx.difficulty, 0.19, 0.44);
    const sticks = Array.from({ length: p.stickGoal }, (_, i) => ({
      id: i,
      x: ctx.w * (0.2 + rng() * 0.6),
      y: ctx.h * (0.3 + rng() * 0.36),
      vxFrac: (rng() > 0.5 ? 1 : -1) * stickVx * (0.85 + rng() * 0.3),
      vyFrac: (rng() > 0.5 ? 1 : -1) * stickVy * (0.85 + rng() * 0.3),
      caught: false,
    }));
    let sticksCaught = 0;

    let gongHits = 0;
    let gongCycle = 0.15;
    let gongHitThisCycle = false;
    let gongLockoutT = 0;
    let malletSwingT = 0;
    const gongSpring = ctx.spring(1, 320, 10);

    function overallPct() {
      return Math.min(100, Math.round(((nextSeq - 1) / 4) * 34 + (sticksCaught / p.stickGoal) * 33 + (gongHits / p.gongHits) * 33));
    }

    function getGongPulse() {
      return Math.max(0, 1 - gongCycle);
    }

    function tapAt(x, y) {
      if (done) return;
      if (phase === 1) {
        let bestSec = null;
        let bestD = Infinity;
        const maxHitR = Math.min(68, Math.max(46, ctx.w * 0.145));
        for (const sec of sections) {
          if (sec.done) continue;
          const d = Math.hypot(x - sec.nx * ctx.w, y - ctx.h * 0.63);
          if (d <= maxHitR && d < bestD) {
            bestD = d;
            bestSec = sec;
          }
        }
        if (bestSec) {
          if (bestSec.seq === nextSeq) {
            bestSec.done = true;
            nextSeq++;
            ctx.sound.combo(nextSeq * 2);
            ctx.juice.burst(bestSec.nx * ctx.w, ctx.h * 0.56, { count: 14, shape: 'note', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 240, size: 12 });
            ctx.progress(overallPct());
            if (nextSeq > 4) {
              phase = 2;
              ctx.sound.bossAlarm();
              ctx.juice.mangaFlash(2, ctx.palette.yellow);
              ctx.juice.popWord('PHASE 2: CATCH STICKS!', ctx.w * 0.5, ctx.h * 0.34, ctx.palette.yellow, 30);
            }
          } else {
            ctx.sound.bonk();
            ctx.juice.popWord(`CONDUCT #${nextSeq}!`, bestSec.nx * ctx.w, ctx.h * 0.46, ctx.palette.magenta, 22);
          }
        }
      } else if (phase === 2) {
        let bestSt = null;
        let bestD = Infinity;
        for (const st of sticks) {
          if (st.caught) continue;
          const d = Math.hypot(x - st.x, y - st.y);
          if (d < 78 && d < bestD) {
            bestD = d;
            bestSt = st;
          }
        }
        if (bestSt) {
          bestSt.caught = true;
          sticksCaught++;
          ctx.sound.drumPad(sticksCaught);
          ctx.juice.burst(bestSt.x, bestSt.y, { count: 12, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.magenta], speed: 240, size: 11 });
          ctx.progress(overallPct());
          if (sticksCaught >= p.stickGoal) {
            phase = 3;
            gongCycle = 0.2;
            gongHitThisCycle = false;
            ctx.sound.drumroll();
            ctx.juice.mangaFlash(2, ctx.palette.yellow);
            ctx.juice.popWord('PHASE 3: MEGA GONG!!', ctx.w * 0.5, ctx.h * 0.34, ctx.palette.yellow, 32);
          }
        }
      } else if (phase === 3) {
        if (gongLockoutT > 0) return;
        const ringPulse = getGongPulse();
        if (ringPulse <= p.gongTol) {
          if (gongHitThisCycle) return;
          gongHitThisCycle = true;
          gongHits++;
          malletSwingT = 0.36;
          gongSpring.impulse(15);
          ctx.sound.gong();
          ctx.juice.hitstop(0.045);
          ctx.juice.punch(0, 12, 0.1, 16);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.56, { count: 24, shape: 'confetti', colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint], speed: 360, size: 14 });
          ctx.juice.popWord(gongHits >= p.gongHits ? 'BRAAVOOO!! 🎵🏆' : `FORTE ${gongHits}/3!!`, ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 34);
          ctx.progress(overallPct());
          if (gongHits >= p.gongHits) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(4, ctx.palette.yellow);
            ctx.complete(true, 280);
          }
        } else {
          gongLockoutT = 0.26;
          ctx.sound.bonk();
          ctx.juice.punch(6, 5, 0.04, 8);
          ctx.juice.popWord('WAIT FOR GOLD RING!', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.magenta, 26);
        }
      }
    }

    function drawSymphonyHallBackdrop(g, w, h, t) {
      const floorTopY = h * 0.58;
      // Warm mahogany & deep burgundy grand concert hall wall!
      const wall = g.createLinearGradient(0, 0, 0, floorTopY);
      wall.addColorStop(0, '#1B0B1E');
      wall.addColorStop(0.5, '#3E132C');
      wall.addColorStop(1, '#581C2E');
      g.fillStyle = wall;
      g.fillRect(0, 0, w, floorTopY + 8);

      // Towering Gilded Concert-Hall Pipe Organ flanking the center choir loft!
      g.save();
      const pipeCount = 13;
      const pipeW = Math.min(20, (w - 48) / pipeCount);
      const startX = w * 0.5 - (pipeCount * pipeW) * 0.5;
      for (let i = 0; i < pipeCount; i++) {
        const dist = Math.abs(i - (pipeCount - 1) * 0.5);
        const ph = 130 + (6 - dist) * 14;
        const px = startX + i * pipeW;
        const py = floorTopY - ph;
        const pg = g.createLinearGradient(px, 0, px + pipeW, 0);
        pg.addColorStop(0, '#B45309');
        pg.addColorStop(0.45, '#FDE047');
        pg.addColorStop(1, '#92400E');
        g.fillStyle = pg;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.fillRect(px + 2, py, pipeW - 4, ph);
        g.strokeRect(px + 2, py, pipeW - 4, ph);
      }
      // Warm overhead golden chandelier spotlight cones & hanging crystal concert sconces!
      for (let s = 0; s < 3; s++) {
        const sx = w * (0.2 + s * 0.3);
        const beam = g.createLinearGradient(sx, 50, sx, floorTopY + 60);
        beam.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
        beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(sx - 14, 50); g.lineTo(sx + 14, 50);
        g.lineTo(sx + 70, floorTopY + 60); g.lineTo(sx - 70, floorTopY + 60);
        g.closePath();
        g.fill();
      }
      for (const side of [-1, 1]) {
        const cx = side < 0 ? 44 : w - 44;
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(cx, 40); g.lineTo(cx, 78); g.stroke();
        const glow = g.createRadialGradient(cx, 84, 4, cx, 84, 30);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
        glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        g.fillStyle = glow;
        g.beginPath(); g.arc(cx, 84, 30, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#FACC15';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.beginPath(); g.ellipse(cx, 84, 20, 7, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        for (const ox of [-12, 0, 12]) {
          g.fillStyle = '#FFFBEB';
          g.beginPath(); g.arc(cx + ox, 76, 4.5, 0, Math.PI * 2); g.fill(); g.stroke();
        }
      }
      g.restore();

      // Perspective Mahogany Symphony Stage Floor (bled edge-to-edge!)
      CINE.drawPerspectiveFloor(g, {
        x0: -68,
        x1: w + 68,
        topY: floorTopY,
        botY: h,
        topInset: 58,
        cols: 8,
        rows: 5,
        topColor: '#9A5B2C',
        botColor: '#562912',
        seamColor: 'rgba(18, 12, 26, 0.34)',
      });

      // Curved tiered mahogany choir riser step across mid-stage
      g.save();
      g.fillStyle = '#78350F';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(0, floorTopY + 34);
      g.quadraticCurveTo(w * 0.5, floorTopY + 12, w, floorTopY + 34);
      g.lineTo(w, floorTopY + 50);
      g.quadraticCurveTo(w * 0.5, floorTopY + 28, 0, floorTopY + 50);
      g.closePath();
      g.fill(); g.stroke();
      g.restore();
    }

    function drawForegroundConductorStand(g, w, h, t) {
      // Foreground First-Person POV Mahogany & Crimson Velvet Conductor Music Stand extending cleanly off bottom edge!
      const standTop = h - 98;
      g.save();
      // Mahogany angled lectern lip
      g.fillStyle = '#4A240E';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(w * 0.12, h + 10);
      g.lineTo(w * 0.18, standTop);
      g.lineTo(w * 0.82, standTop);
      g.lineTo(w * 0.88, h + 10);
      g.closePath();
      g.fill(); g.stroke();

      // Open cream orchestral sheet music pages resting on stand!
      g.fillStyle = '#FFFBEB';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(w * 0.22, standTop + 8);
      g.lineTo(w * 0.49, standTop + 14);
      g.lineTo(w * 0.49, h + 4);
      g.lineTo(w * 0.19, h + 4);
      g.closePath();
      g.fill(); g.stroke();

      g.beginPath();
      g.moveTo(w * 0.78, standTop + 8);
      g.lineTo(w * 0.51, standTop + 14);
      g.lineTo(w * 0.51, h + 4);
      g.lineTo(w * 0.81, h + 4);
      g.closePath();
      g.fill(); g.stroke();

      // Crisp musical staff lines & ink notes on open conductor score!
      g.strokeStyle = 'rgba(30, 41, 59, 0.36)';
      g.lineWidth = 1.6;
      for (let ln = 0; ln < 4; ln++) {
        const ly = standTop + 26 + ln * 12;
        g.beginPath(); g.moveTo(w * 0.25, ly); g.lineTo(w * 0.46, ly + 3); g.stroke();
        g.beginPath(); g.moveTo(w * 0.54, ly + 3); g.lineTo(w * 0.75, ly); g.stroke();
      }
      g.fillStyle = '#1E293B';
      for (const [nx, ny] of [[0.30, 34], [0.38, 46], [0.43, 38], [0.58, 36], [0.65, 50]]) {
        g.beginPath(); g.ellipse(w * nx, standTop + ny, 4.5, 3, -0.3, 0, Math.PI * 2); g.fill();
        g.fillRect(w * nx + 3, standTop + ny - 13, 1.8, 13);
      }

      // Brass score-holder rail
      g.fillStyle = '#FACC15';
      g.fillRect(w * 0.16, standTop - 3, w * 0.68, 7);
      g.strokeRect(w * 0.16, standTop - 3, w * 0.68, 7);

      // Foreground POV Tuxedo-Cuffed White-Gloved Conductor Hand gripping the waving ivory baton!
      const sway = Math.sin(t * 7.5) * 0.28;
      g.save();
      g.translate(w * 0.86, h - 18);
      g.rotate(-0.42 + sway);
      // Long ivory conductor baton pointing across the orchestra!
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 10;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(-108, -78); g.stroke();
      g.strokeStyle = '#FFFDF7';
      g.lineWidth = 5;
      g.stroke();
      g.strokeStyle = '#D97706';
      g.lineWidth = 10;
      g.beginPath(); g.moveTo(4, 3); g.lineTo(-16, -12); g.stroke();
      g.restore();

      CINE.drawPOVGlove(g, w * 0.88, h - 14, {
        scale: 0.72,
        rot: -0.62 + sway * 0.7,
        pose: 'hold',
        gloveColor: '#FFFDF7',
        cuffColor: '#FACC15',
        sleeveColor: '#1E1B2E',
      });
      g.restore();
    }

    function drawBrassMallet(g, gx, gy, swingT, w, h) {
      // Foreground POV Brass Mallet extending cleanly off bottom-right frame edge!
      const u = Math.max(0, Math.min(1, swingT / 0.36));
      const angle = u > 0.65 ? -1.15 + ((1 - u) / 0.35) * 1.15 : -(1 - u / 0.65) * 0.55;
      g.save();
      g.translate(Math.min(w - 10, gx + 124), Math.min(h + 20, gy + 112));
      g.rotate(angle);
      // Long hardwood shaft extending off bottom-right edge (never floating!)
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 20;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(80, 72); g.lineTo(-104, -92); g.stroke();
      g.strokeStyle = '#9E5A2B';
      g.lineWidth = 10;
      g.stroke();
      // Giant polished brass mallet head
      g.translate(-104, -92);
      g.rotate(-0.62);
      g.fillStyle = ctx.palette.yellow;
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4.5;
      g.beginPath(); g.roundRect(-24, -34, 48, 68, 12); g.fill(); g.stroke();
      g.fillStyle = '#FFF7C2';
      g.fillRect(-16, -24, 12, 48);
      g.restore();
    }

    return {
      _debugState: () => ({
        phase,
        sections,
        nextSeq,
        sticks,
        gongHits,
        gongPulse: getGongPulse(),
        gongHitThisCycle,
        gongTol: p.gongTol,
        done,
        won,
      }),
      onPointerDown(x, y) { tapAt(x, y); },
      onKeyDown(code) {
        if (done) return;
        if (code === 'Space' || code === 'Enter') {
          if (phase === 1) {
            const sec = sections.find((s) => s.seq === nextSeq);
            if (sec) tapAt(sec.nx * ctx.w, ctx.h * 0.63);
          } else if (phase === 2) {
            const st = sticks.find((s) => !s.caught);
            if (st) tapAt(st.x, st.y);
          } else {
            tapAt(ctx.w * 0.5, ctx.h * 0.5);
          }
        }
      },
      update(dt, _t, w, h) {
        gongSpring.step(dt);
        if (gongLockoutT > 0) gongLockoutT = Math.max(0, gongLockoutT - dt);
        if (malletSwingT > 0) malletSwingT = Math.max(0, malletSwingT - dt);
        if (done) return;

        if (phase === 2) {
          for (const st of sticks) {
            if (st.caught) continue;
            st.x += st.vxFrac * w * dt;
            st.y += st.vyFrac * h * dt;
            if (st.x < 46) { st.x = 46; st.vxFrac = Math.abs(st.vxFrac); }
            if (st.x > w - 46) { st.x = w - 46; st.vxFrac = -Math.abs(st.vxFrac); }
            if (st.y < h * 0.35) { st.y = h * 0.35; st.vyFrac = Math.abs(st.vyFrac); }
            if (st.y > h * 0.72) { st.y = h * 0.72; st.vyFrac = -Math.abs(st.vyFrac); }
          }
        } else if (phase === 3) {
          const finaleBoost = p.twist >= 1 && gongHits === 2 ? 1.15 : 1.0;
          gongCycle += dt * (p.gongSpeed * 0.36 * finaleBoost);
          if (gongCycle >= 1.0) {
            gongCycle -= 1.0;
            gongHitThisCycle = false;
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        drawSymphonyHallBackdrop(g, w, h, t);

        // Maestra Bella cheering from the elevated brass choir-loft balcony!
        g.save();
        ctx.drawPuppet(g, 'hippo', won ? 'hyped' : 'happy', w * 0.5, h * 0.24, Math.min(108, w * 0.26), {
          sticker: false,
          armWave: t * 18,
        });
        // Gilded velvet choir-loft balustrade in front of Maestra Bella
        g.fillStyle = '#881337';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath(); g.roundRect(w * 0.5 - 66, h * 0.28, 132, 24, 8); g.fill(); g.stroke();
        g.fillStyle = '#FACC15';
        g.fillRect(w * 0.5 - 60, h * 0.28 + 3, 120, 5);
        g.restore();

        if (phase === 1) {
          const musSize = Math.min(100, w * 0.22);
          const instIcons = ['🎺', '🎻', '🎷', '🥁'];
          for (let sIdx = 0; sIdx < sections.length; sIdx++) {
            const sec = sections[sIdx];
            const sx = sec.nx * w;
            const sy = h * 0.61;
            const hot = sec.seq === nextSeq;
            if (hot) {
              // Dramatic overhead golden spotlight cone locking onto the next orchestra section!
              const cone = g.createLinearGradient(sx, 50, sx, sy + 70);
              cone.addColorStop(0, 'rgba(255, 224, 51, 0.38)');
              cone.addColorStop(1, 'rgba(255, 224, 51, 0.04)');
              g.fillStyle = cone;
              g.beginPath();
              g.moveTo(sx - 18, 50); g.lineTo(sx + 18, 50);
              g.lineTo(sx + 52, sy + 70); g.lineTo(sx - 52, sy + 70);
              g.closePath();
              g.fill();
            }
            CINE.drawGroundedShadow(g, sx, sy + musSize * 0.56, 30, 9, 0.36);
            ctx.drawPuppet(g, sec.castId, sec.done ? 'hyped' : hot ? 'happy' : 'idle', sx, sy, musSize, {
              sticker: false,
              armWave: sec.done ? t * 14 : 0,
            });
            // Individual musician's brass-trimmed music stand & illuminated cue-lamp plaque!
            g.save();
            g.fillStyle = '#1E1B2E';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.fillRect(sx - 3, sy + musSize * 0.44, 6, 30);
            g.beginPath(); g.roundRect(sx - 25, sy + musSize * 0.28, 50, 28, 6); g.fill(); g.stroke();
            ctx.scenes.drawCelText(g, instIcons[sIdx % instIcons.length], sx, sy + musSize * 0.28 + 15, 16, ctx.palette.yellow);

            // Illuminated brass cue lamp perched right above section!
            const lampY = sy - musSize * 0.66;
            g.fillStyle = sec.done ? ctx.palette.mint : hot ? ctx.palette.yellow : '#1E1B2E';
            g.strokeStyle = hot ? '#FFFDF7' : ctx.palette.ink;
            g.lineWidth = hot ? 4 : 3;
            g.beginPath(); g.arc(sx, lampY, hot ? 22 + Math.sin(t * 14) * 2 : 18, 0, Math.PI * 2); g.fill(); g.stroke();
            ctx.scenes.drawCelText(g, sec.done ? '♪' : String(sec.seq), sx, lampY + 1, 18, sec.done || hot ? ctx.palette.ink : ctx.palette.cream);
            g.restore();
          }
          drawForegroundConductorStand(g, w, h, t);
        } else if (phase === 2) {
          // Shiba flailing behind red-and-chrome symphony drum kit on center riser!
          CINE.drawGroundedShadow(g, w * 0.5, h * 0.80, 68, 16, 0.38);
          ctx.drawPuppet(g, 'shiba', 'panic', w * 0.5, h * 0.72, Math.min(110, w * 0.26), {
            sticker: false,
            armWave: t * 34,
            bob: -Math.abs(Math.sin(t * 18)) * 9,
            rot: Math.sin(t * 24) * 0.12,
          });
          // Gleaming crimson bass drum in front of Shiba
          g.save();
          g.fillStyle = '#DC2626';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath(); g.arc(w * 0.5, h * 0.81, 44, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = '#FEF3C7';
          g.beginPath(); g.arc(w * 0.5, h * 0.81, 34, 0, Math.PI * 2); g.fill(); g.stroke();
          ctx.scenes.drawCelText(g, '88', w * 0.5, h * 0.81 + 2, 22, '#DC2626');
          g.restore();

          for (const st of sticks) {
            if (st.caught) continue;
            const zScale = 0.85 + Math.max(0, Math.min(1, (st.y - h * 0.35) / (h * 0.37))) * 0.35;
            g.save();
            g.translate(st.x, st.y);
            g.scale(zScale, zScale);
            g.rotate(t * (p.twist >= 1 ? 13 : 9) + st.id);
            g.strokeStyle = ctx.palette.ink; g.lineWidth = 14; g.lineCap = 'round';
            g.beginPath(); g.moveTo(-30, 0); g.lineTo(30, 0); g.stroke();
            g.strokeStyle = ctx.palette.yellow; g.lineWidth = 7; g.stroke();
            g.fillStyle = ctx.palette.magenta;
            g.beginPath(); g.arc(30, 0, 10, 0, Math.PI * 2); g.fill(); g.stroke();
            g.restore();
          }
          drawForegroundConductorStand(g, w, h, t);
        } else {
          // Phase 3: Colossal Hammered MEGA GONG framed in a Crimson-Lacquered Arch + Foreground POV Mallet!
          const ringPulse = getGongPulse();
          const hot = ringPulse <= p.gongTol && !gongHitThisCycle && gongLockoutT <= 0;
          const gs = gongSpring.v;
          const gx = w * 0.5;
          const gy = h * 0.59;
          const gongSz = Math.min(164, w * 0.42);

          // Lacquered crimson timber gong suspension frame anchored on stage floor!
          g.save();
          const fw = gongSz * 0.72;
          g.fillStyle = '#991B1B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.fillRect(gx - fw, gy - gongSz * 0.62, 16, gongSz * 1.24);
          g.strokeRect(gx - fw, gy - gongSz * 0.62, 16, gongSz * 1.24);
          g.fillRect(gx + fw - 16, gy - gongSz * 0.62, 16, gongSz * 1.24);
          g.strokeRect(gx + fw - 16, gy - gongSz * 0.62, 16, gongSz * 1.24);
          g.beginPath(); g.roundRect(gx - fw - 14, gy - gongSz * 0.72, fw * 2 + 28, 20, 6); g.fill(); g.stroke();
          // Gold suspension cords
          g.strokeStyle = '#FACC15';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(gx - 28, gy - gongSz * 0.52); g.lineTo(gx - 28, gy - gongSz * 0.36);
          g.moveTo(gx + 28, gy - gongSz * 0.52); g.lineTo(gx + 28, gy - gongSz * 0.36);
          g.stroke();
          g.restore();

          // Target gong rim halo
          g.save();
          g.strokeStyle = 'rgba(46, 232, 158, 0.38)';
          g.lineWidth = 8;
          g.beginPath(); g.arc(gx, gy, gongSz * 0.49, 0, Math.PI * 2); g.stroke();
          g.restore();

          ctx.drawProp(g, 'gong', gx, gy, gongSz * (1 + (gs - 1) * 0.14), gongSz * (1 - (gs - 1) * 0.12), 0);

          // Inward-shrinking golden crescendo timing ring
          g.save();
          g.strokeStyle = gongLockoutT > 0 ? ctx.palette.magenta : gongHitThisCycle ? 'rgba(148, 163, 184, 0.38)' : hot ? ctx.palette.mint : ctx.palette.yellow;
          g.lineWidth = hot ? 9 : 5;
          g.beginPath();
          g.arc(gx, gy, gongSz * 0.48 + ringPulse * Math.min(76, w * 0.18), 0, Math.PI * 2);
          g.stroke();
          g.restore();

          // Foreground POV Brass Mallet extending cleanly off bottom-right edge!
          drawBrassMallet(g, gx, gy, won ? 0.24 : malletSwingT > 0 ? malletSwingT : (hot ? 0.04 : 0.01), w, h);

          // 3 Diegetic brass gong-hit pips on lower-left rim
          g.save();
          for (let k = 0; k < 3; k++) {
            const px = 34 + k * 28;
            const py = h - 32;
            g.fillStyle = k < gongHits ? ctx.palette.mint : '#1E1B2E';
            g.strokeStyle = '#FACC15';
            g.lineWidth = 3;
            g.beginPath(); g.arc(px, py, 10, 0, Math.PI * 2); g.fill(); g.stroke();
          }
          g.restore();
        }

        // Top Gilded Concert Hall Marquee Progress Header!
        const hpW = Math.min(352, w - 32);
        const hpX = (w - hpW) / 2;
        g.save();
        g.fillStyle = '#1B0B1E';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(hpX, 11, hpW, 28, 10); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mintDark : ctx.palette.yellow;
        const pct = overallPct();
        if (pct > 0) {
          g.beginPath(); g.roundRect(hpX + 4, 15, Math.max(8, (hpW - 8) * (pct / 100)), 20, 7); g.fill();
        }
        ctx.scenes.drawCelText(g, `GRAND FINALE • PHASE ${phase}/3`, w * 0.5, 26, 12.5, ctx.palette.cream);
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
