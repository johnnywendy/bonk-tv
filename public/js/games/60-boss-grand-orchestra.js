import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 08 (STAGE 60): MAESTRA BELLA'S FINALE!! ("BOSS: GRAND FINALE!")
 *   Phase 1: Conduct all 4 animal orchestra sections in order (1 -> 2 -> 3 -> 4)!
 *   Phase 2: Calm the runaway drum solo by catching flying drumsticks mid-air!
 *   Phase 3: Nail the dramatic 3-hit Mega Gong Finale to blow the theater roof off in confetti!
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
      gongSpeed: DS.lerpLvl(l, 2.2, 4.4),
      gongTol: DS.lerpLvl(l, 0.28, 0.14),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.sectionCount * 0.25 + p.stickGoal * 0.26 + p.gongHits * 0.45;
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
      nx: 0.16 + i * 0.226,
    }));
    let nextSeq = 1;

    const sticks = Array.from({ length: p.stickGoal }, (_, i) => ({
      id: i,
      x: ctx.w * (0.2 + rng() * 0.6),
      y: ctx.h * (0.3 + rng() * 0.4),
      vx: (rng() > 0.5 ? 1 : -1) * (105 + ctx.difficulty * 22),
      vy: (rng() > 0.5 ? 1 : -1) * (85 + ctx.difficulty * 18),
      caught: false,
    }));
    let sticksCaught = 0;

    let gongHits = 0;
    let gongPhase = 0;
    const gongSpring = ctx.spring(1, 320, 10);

    function overallPct() {
      return Math.min(100, Math.round(((nextSeq - 1) / 4) * 34 + (sticksCaught / p.stickGoal) * 33 + (gongHits / p.gongHits) * 33));
    }

    function tapAt(x, y) {
      if (done) return;
      if (phase === 1) {
        for (const sec of sections) {
          if (sec.done) continue;
          if (Math.hypot(x - sec.nx * ctx.w, y - ctx.h * 0.62) < 72) {
            if (sec.seq === nextSeq) {
              sec.done = true;
              nextSeq++;
              ctx.sound.combo(nextSeq * 2);
              ctx.juice.burst(sec.nx * ctx.w, ctx.h * 0.56, { count: 14, shape: 'note', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 240, size: 12 });
              ctx.progress(overallPct());
              if (nextSeq > 4) {
                phase = 2;
                ctx.sound.bossAlarm();
                ctx.juice.mangaFlash(2, ctx.palette.yellow);
                ctx.juice.popWord('PHASE 2: CATCH STICKS!', ctx.w * 0.5, ctx.h * 0.34, ctx.palette.yellow, 30);
              }
            } else {
              ctx.sound.bonk();
            }
            return;
          }
        }
      } else if (phase === 2) {
        for (const st of sticks) {
          if (st.caught) continue;
          if (Math.hypot(x - st.x, y - st.y) < 78) {
            st.caught = true;
            sticksCaught++;
            ctx.sound.drumPad(sticksCaught);
            ctx.juice.burst(st.x, st.y, { count: 12, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.magenta], speed: 240, size: 11 });
            ctx.progress(overallPct());
            if (sticksCaught >= p.stickGoal) {
              phase = 3;
              ctx.sound.drumroll();
              ctx.juice.mangaFlash(2, ctx.palette.yellow);
              ctx.juice.popWord('PHASE 3: MEGA GONG!!', ctx.w * 0.5, ctx.h * 0.34, ctx.palette.yellow, 32);
            }
            return;
          }
        }
      } else if (phase === 3) {
        const ringPulse = Math.abs(Math.sin(gongPhase));
        if (ringPulse <= p.gongTol) {
          gongHits++;
          gongSpring.impulse(14);
          ctx.sound.gong();
          ctx.juice.hitstop(0.045);
          ctx.juice.punch(0, 12, 0.1, 16);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.54, { count: 24, shape: 'confetti', colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint], speed: 360, size: 14 });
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
          ctx.sound.bonk();
          ctx.juice.popWord('WAIT FOR GOLD RING!', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.magenta, 26);
        }
      }
    }

    return {
      _debugState: () => ({ phase, sections, nextSeq, sticks, gongHits, gongPulse: Math.abs(Math.sin(gongPhase)), gongTol: p.gongTol, done, won }),
      onPointerDown(x, y) { tapAt(x, y); },
      onKeyDown(code) {
        if (done) return;
        if (code === 'Space' || code === 'Enter') {
          if (phase === 1) {
            const sec = sections.find((s) => s.seq === nextSeq);
            if (sec) tapAt(sec.nx * ctx.w, ctx.h * 0.62);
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
        if (done) return;
        if (phase === 2) {
          for (const st of sticks) {
            if (st.caught) continue;
            st.x += st.vx * dt;
            st.y += st.vy * dt;
            if (st.x < 56 || st.x > w - 56) st.vx *= -1;
            if (st.y < h * 0.24 || st.y > h * 0.78) st.vy *= -1;
          }
        } else if (phase === 3) {
          gongPhase += p.gongSpeed * dt;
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

        ctx.drawPuppet(g, 'hippo', won ? 'hyped' : 'happy', w * 0.5, h * 0.25, 118, { armWave: t * 18 });

        if (phase === 1) {
          for (const sec of sections) {
            const sx = sec.nx * w;
            const sy = h * 0.64;
            const hot = sec.seq === nextSeq;
            ctx.drawPuppet(g, sec.castId, sec.done ? 'hyped' : hot ? 'happy' : 'idle', sx, sy, 108, { armWave: sec.done ? t * 14 : 0 });
            ctx.scenes.drawComicPill(g, sec.done ? '♪' : String(sec.seq), sx, sy - 64, sec.done ? ctx.palette.mint : hot ? ctx.palette.yellow : ctx.palette.plum950, sec.done || hot ? ctx.palette.ink : ctx.palette.cream, 18, 0);
          }
          ctx.scenes.drawCelText(g, `PHASE 1: CONDUCT SECTIONS 1 ➔ 4!`, w * 0.5, h * 0.93, 15, ctx.palette.yellow);
        } else if (phase === 2) {
          for (const st of sticks) {
            if (st.caught) continue;
            g.save();
            g.translate(st.x, st.y);
            g.rotate(t * 9 + st.id);
            g.strokeStyle = ctx.palette.ink; g.lineWidth = 14; g.lineCap = 'round';
            g.beginPath(); g.moveTo(-30, 0); g.lineTo(30, 0); g.stroke();
            g.strokeStyle = ctx.palette.yellow; g.lineWidth = 7; g.stroke();
            g.fillStyle = ctx.palette.magenta;
            g.beginPath(); g.arc(30, 0, 10, 0, Math.PI * 2); g.fill(); g.stroke();
            g.restore();
          }
          ctx.scenes.drawCelText(g, `PHASE 2: TAP FLYING DRUMSTICKS! (${sticksCaught}/${p.stickGoal})`, w * 0.5, h * 0.93, 15, ctx.palette.yellow);
        } else {
          const ringPulse = Math.abs(Math.sin(gongPhase));
          const hot = ringPulse <= p.gongTol;
          const gs = gongSpring.v;
          const gx = w * 0.5;
          const gy = h * 0.58;
          ctx.drawProp(g, 'gong', gx, gy, 156 * (1 + (gs - 1) * 0.14), 156 * (1 - (gs - 1) * 0.12), 0);
          g.save();
          g.strokeStyle = hot ? ctx.palette.mint : ctx.palette.yellow;
          g.lineWidth = hot ? 8 : 4.5;
          g.beginPath();
          g.arc(gx, gy, 76 + ringPulse * 68, 0, Math.PI * 2);
          g.stroke();
          g.restore();
          ctx.scenes.drawComicPill(g, hot ? `🥁 SLAM MEGA GONG!! (${gongHits}/3)` : `WAIT FOR RING TO HIT GONG (${gongHits}/3)`, w * 0.5, h - 30, hot ? ctx.palette.mint : ctx.palette.yellow, ctx.palette.ink, 15, 0);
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
