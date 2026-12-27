import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 08 (STAGE 60): MAESTRA BELLA'S FINALE!! ("BOSS: GRAND FINALE!")
 *   Phase 1: Conduct all 4 animal orchestra sections in order (1 -> 2 -> 3 -> 4)!
 *   Phase 2: Calm the runaway drum solo by catching flying drumsticks mid-air!
 *   Phase 3: Nail the dramatic 3-hit Mega Gong Finale on the inward-shrinking sawtooth ring!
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

    // Normalize P2 drumstick speeds to viewport dimensions!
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

    // Phase 3: Inward-shrinking sawtooth timing ring (gongCycle: 0 -> 1, ringPulse = 1 - gongCycle)
    // + 1-hit per-cycle latch prevents single-pass triple-tap exploit!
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
        // Nearest-musician hit detection fixes 144px overlap on 88px spacing!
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
        // Nearest-drumstick hit detection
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
          if (gongHitThisCycle) return; // Max 1 hit per inward-shrinking cycle!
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

    function drawBrassMallet(g, gx, gy, swingT) {
      // Giant cel-shaded brass mallet slamming into the Mega Gong!
      const u = Math.max(0, Math.min(1, swingT / 0.36));
      // Quick strike down then rebound
      const angle = u > 0.65 ? -1.15 + ((1 - u) / 0.35) * 1.15 : -(1 - u / 0.65) * 0.55;
      g.save();
      g.translate(gx + 108, gy + 58);
      g.rotate(angle);
      // Long wooden handle
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 18;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-96, -54);
      g.stroke();
      g.strokeStyle = '#9E5A2B';
      g.lineWidth = 9;
      g.stroke();
      // Giant polished brass mallet head
      g.translate(-96, -54);
      g.rotate(-0.52);
      g.fillStyle = ctx.palette.yellow;
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4.5;
      g.beginPath();
      g.roundRect(-24, -34, 48, 68, 12);
      g.fill();
      g.stroke();
      // Brass shine band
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
        ctx.scenes.drawOrchestraPit(g, w, h, t);

        const hpW = Math.min(360, w - 32);
        const hpX = (w - hpW) / 2;
        g.fillStyle = ctx.palette.plum950; g.strokeStyle = ctx.palette.ink; g.lineWidth = 4;
        g.beginPath(); g.roundRect(hpX, 14, hpW, 28, 12); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mintDark : ctx.palette.yellow;
        g.beginPath(); g.roundRect(hpX + 4, 18, (hpW - 8) * (overallPct() / 100), 20, 8); g.fill();
        ctx.scenes.drawCelText(g, `GRAND ORCHESTRA FINALE • PHASE ${phase}/3`, w * 0.5, 29, 13, ctx.palette.cream);

        // Maestra Bella with waving conductor baton!
        ctx.drawPuppet(g, 'hippo', won ? 'hyped' : 'happy', w * 0.5, h * 0.23, Math.min(106, w * 0.25), {
          sticker: true,
          armWave: t * 18,
        });
        g.save();
        g.translate(w * 0.5 + 38, h * 0.23 - 6);
        g.rotate(-0.4 + Math.sin(t * 14) * 0.45);
        g.strokeStyle = ctx.palette.ink; g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, 0); g.lineTo(44, -22); g.stroke();
        g.strokeStyle = '#FFFDF5'; g.lineWidth = 3.5; g.stroke();
        g.restore();

        if (phase === 1) {
          const musSize = Math.min(100, w * 0.21);
          const instIcons = ['🎺', '🎻', '🎷', '🥁'];
          for (let sIdx = 0; sIdx < sections.length; sIdx++) {
            const sec = sections[sIdx];
            const sx = sec.nx * w;
            const sy = h * 0.62;
            const hot = sec.seq === nextSeq;
            if (hot) {
              g.save();
              g.fillStyle = 'rgba(255, 224, 51, 0.24)';
              g.beginPath();
              g.arc(sx, sy, musSize * 0.55 + Math.sin(t * 16) * 5, 0, Math.PI * 2);
              g.fill();
              g.restore();
            }
            ctx.drawPuppet(g, sec.castId, sec.done ? 'hyped' : hot ? 'happy' : 'idle', sx, sy, musSize, {
              sticker: true,
              armWave: sec.done ? t * 14 : 0,
            });
            // Orchestra Music Stand + Instrument Badge in front of each section!
            g.save();
            g.fillStyle = '#1E1B2E';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.fillRect(sx - 3, sy + musSize * 0.46, 6, 30);
            g.beginPath(); g.roundRect(sx - 24, sy + musSize * 0.30, 48, 28, 6); g.fill(); g.stroke();
            ctx.scenes.drawCelText(g, instIcons[sIdx % instIcons.length], sx, sy + musSize * 0.30 + 15, 16, ctx.palette.yellow);
            g.restore();
            ctx.scenes.drawComicPill(
              g,
              sec.done ? '♪' : String(sec.seq),
              sx,
              sy - musSize * 0.64,
              sec.done ? ctx.palette.mint : hot ? ctx.palette.yellow : ctx.palette.plum950,
              sec.done || hot ? ctx.palette.ink : ctx.palette.cream,
              18,
              0
            );
          }
          ctx.scenes.drawCelText(g, `PHASE 1: CONDUCT SECTIONS 1 ➔ 4!`, w * 0.5, h * 0.93, 15, ctx.palette.yellow);
        } else if (phase === 2) {
          ctx.drawPuppet(g, 'shiba', 'panic', w * 0.5, h * 0.80, Math.min(108, w * 0.25), {
            sticker: true,
            armWave: t * 34,
            bob: -Math.abs(Math.sin(t * 18)) * 9,
            rot: Math.sin(t * 24) * 0.12,
          });

          for (const st of sticks) {
            if (st.caught) continue;
            g.save();
            g.translate(st.x, st.y);
            g.rotate(t * (p.twist >= 1 ? 13 : 9) + st.id);
            g.strokeStyle = ctx.palette.ink; g.lineWidth = 14; g.lineCap = 'round';
            g.beginPath(); g.moveTo(-30, 0); g.lineTo(30, 0); g.stroke();
            g.strokeStyle = ctx.palette.yellow; g.lineWidth = 7; g.stroke();
            g.fillStyle = ctx.palette.magenta;
            g.beginPath(); g.arc(30, 0, 10, 0, Math.PI * 2); g.fill(); g.stroke();
            g.restore();
          }
          ctx.scenes.drawCelText(g, `PHASE 2: TAP FLYING DRUMSTICKS! (${sticksCaught}/${p.stickGoal})`, w * 0.5, h * 0.94, 14, ctx.palette.yellow);
        } else {
          const ringPulse = getGongPulse();
          const hot = ringPulse <= p.gongTol && !gongHitThisCycle && gongLockoutT <= 0;
          const gs = gongSpring.v;
          const gx = w * 0.5;
          const gy = h * 0.58;
          const gongSz = Math.min(156, w * 0.38);

          // Target gong rim zone halo
          g.save();
          g.strokeStyle = 'rgba(46, 232, 158, 0.35)';
          g.lineWidth = 8;
          g.beginPath();
          g.arc(gx, gy, gongSz * 0.49, 0, Math.PI * 2);
          g.stroke();
          g.restore();

          ctx.drawProp(g, 'gong', gx, gy, gongSz * (1 + (gs - 1) * 0.14), gongSz * (1 - (gs - 1) * 0.12), 0);

          // Inward-shrinking sawtooth timing ring (dims cleanly when cycle already hit!)
          g.save();
          g.strokeStyle = gongLockoutT > 0 ? ctx.palette.magenta : gongHitThisCycle ? 'rgba(148, 163, 184, 0.38)' : hot ? ctx.palette.mint : ctx.palette.yellow;
          g.lineWidth = hot ? 9 : 5;
          g.beginPath();
          g.arc(gx, gy, gongSz * 0.48 + ringPulse * Math.min(76, w * 0.18), 0, Math.PI * 2);
          g.stroke();
          g.restore();

          // Giant Brass Mallet ALWAYS visibly poised & cocked back ready to strike (slams home on hit)!
          drawBrassMallet(g, gx, gy, won ? 0.24 : malletSwingT > 0 ? malletSwingT : (hot ? 0.04 : 0.01));

          ctx.scenes.drawComicPill(
            g,
            gongLockoutT > 0
              ? 'WAIT FOR RING TO SHRINK!'
              : hot
                ? `🥁 SLAM MEGA GONG!! (${gongHits}/3)`
                : gongHitThisCycle
                  ? `NEXT CRESCENDO! (${gongHits}/3)`
                  : `WAIT FOR RING TO HIT GONG (${gongHits}/3)`,
            w * 0.5,
            h - 30,
            gongLockoutT > 0 ? ctx.palette.magenta : hot ? ctx.palette.mint : ctx.palette.yellow,
            gongLockoutT > 0 ? ctx.palette.cream : ctx.palette.ink,
            14,
            0
          );
        }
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
