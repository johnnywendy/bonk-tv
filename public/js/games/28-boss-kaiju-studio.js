import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 04 (STAGE 28): KAIJU DIRECTOR!! ("BOSS: CALM MIKAN!")
 * 3-Phase Illustrated Channel 88 Kaiju Showdown!
 *   Phase 1: Tap LEFT / RIGHT to dodge falling giant studio boom-mics!
 *   Phase 2: Tap incoming spinning Clapperboards to deflect them back!
 *   Phase 3: Mash the giant GOLDEN TROPHY button to calm Kaiju Mikan into happy tears!
 */
const scalingSpec = {
  id: 'boss-kaiju-studio',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      dodgeGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 4, 5, 5, 5, 5]),
      micSpeedFrac: DS.lerpLvl(l, 0.72, 1.35),
      micInterval: DS.lerpLvl(l, 0.88, 0.42),
      clapGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      clapInterval: DS.lerpLvl(l, 0.72, 0.34),
      trophyGoal: DS.stepLvl(l, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.dodgeGoal * p.micInterval + 0.8 + p.clapGoal * p.clapInterval + p.trophyGoal * 0.14;
  },
};

export const bossKaijuStudio = {
  id: 'boss-kaiju-studio',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 1; // 1 | 2 | 3
    let done = false;
    let won = false;

    let lane = 1;
    let heroX = ctx.w * 0.5;
    let dodged = 0;
    const dodgeGoal = pCfg.dodgeGoal;
    let micTimer = 0.22;
    const mics = [];

    const clapGoal = pCfg.clapGoal;
    let clapped = 0;
    const clappers = [];
    let clapSpawn = 0.14;

    let trophyMashes = 0;
    let trophyLift = 0;
    const trophyGoal = pCfg.trophyGoal;
    const kaijuSpring = ctx.spring(1, 300, 11);

    function overallPct() {
      const p1 = (dodged / dodgeGoal) * 34;
      const p2 = (clapped / clapGoal) * 33;
      const p3 = (trophyMashes / trophyGoal) * 33;
      return Math.min(100, Math.round(p1 + p2 + p3));
    }

    function laneX(l, w) {
      return w * (0.24 + l * 0.26);
    }

    function setLaneFromX(x) {
      const nextLane = x < ctx.w * 0.36 ? 0 : x > ctx.w * 0.64 ? 2 : 1;
      if (nextLane !== lane) {
        lane = nextLane;
        ctx.sound.pop(1.2);
      }
    }

    function handlePhase2Tap(x, y) {
      for (let i = clappers.length - 1; i >= 0; i--) {
        const cl = clappers[i];
        if (Math.hypot(x - cl.x, y - cl.y) < 88) {
          clappers.splice(i, 1);
          clapped++;
          kaijuSpring.impulse(9);
          ctx.sound.slap();
          ctx.sound.combo(clapped * 2);
          ctx.juice.hitstop(0.04);
          ctx.juice.punch(0, -10, 0.06, 10);
          ctx.juice.burst(cl.x, cl.y, { count: 16, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 300, size: 12 });
          ctx.juice.popWord('TAKE TWO!!', cl.x, cl.y - 24, ctx.palette.yellow, 28);
          ctx.progress(overallPct());
          if (clapped >= clapGoal) {
            phase = 3;
            clappers.length = 0;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(2, ctx.palette.yellow);
            ctx.juice.popWord('PHASE 3: TROPHY!!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 32);
          }
          return;
        }
      }
    }

    function mashTrophy() {
      trophyMashes++;
      kaijuSpring.impulse(10);
      ctx.sound.combo(Math.min(12, trophyMashes * 2));
      ctx.juice.punch(0, 8, 0.06, 8);
      ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.54, {
        count: 14,
        shape: 'confetti',
        colors: [ctx.palette.yellow, ctx.palette.mint, ctx.palette.cyan, ctx.palette.magenta],
        speed: 320,
        size: 13,
      });
      ctx.progress(overallPct());

      if (trophyMashes >= trophyGoal) {
        done = true;
        won = true;
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(4, ctx.palette.yellow);
        ctx.juice.popWord('BEST PICTURE!! 🏆', ctx.w * 0.5, ctx.h * 0.56, ctx.palette.yellow, 36);
        ctx.complete(true, 260);
      } else {
        ctx.juice.popWord(`APPLAUSE ${trophyMashes}/${trophyGoal}!`, ctx.w * 0.5 + (Math.random() - 0.5) * 90, ctx.h * 0.44, ctx.palette.yellow, 26);
      }
    }

    return {
      _debugState: () => ({ phase, lane, mics, clappers, dodged, dodgeGoal, clapped, clapGoal, trophyMashes, trophyGoal, done, won }),
      onPointerDown(x, y) {
        if (done) return;
        if (phase === 1) {
          setLaneFromX(x);
        } else if (phase === 2) {
          handlePhase2Tap(x, y);
        } else {
          mashTrophy();
        }
      },
      onPointerMove(x, _y, _dx, _dy, down) {
        if (!down || done || phase !== 1) return;
        setLaneFromX(x);
      },
      onKeyDown(code) {
        if (done) return;
        if (phase === 1) {
          if ((code === 'ArrowLeft' || code === 'KeyA') && lane > 0) lane--;
          if ((code === 'ArrowRight' || code === 'KeyD') && lane < 2) lane++;
        } else if (phase === 2 && (code === 'Space' || code === 'Enter')) {
          if (clappers[0]) handlePhase2Tap(clappers[0].x, clappers[0].y);
        } else if (phase === 3 && (code === 'Space' || code === 'Enter')) {
          mashTrophy();
        }
      },
      update(dt, _t, w, h) {
        kaijuSpring.step(dt);
        if (phase === 3) {
          const targetLift = Math.min(1, trophyMashes / trophyGoal);
          trophyLift += (targetLift - trophyLift) * Math.min(1, dt * 12);
        }
        if (done) return;

        if (phase === 1) {
          heroX += (laneX(lane, w) - heroX) * Math.min(1, dt * 18);
          micTimer -= dt;
          if (micTimer <= 0 && dodged + mics.length < dodgeGoal) {
            const targetLane = rng() < 0.65 ? lane : Math.floor(rng() * 3);
            mics.push({ lane: targetLane, y: h * 0.16, vy: h * pCfg.micSpeedFrac });
            micTimer = pCfg.micInterval;
          }
          for (let i = mics.length - 1; i >= 0; i--) {
            const m = mics[i];
            m.y += m.vy * dt;
            if (m.y >= h * 0.72 && m.y <= h * 0.88 && m.lane === lane) {
              done = true;
              ctx.sound.bonk();
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.popWord('BONKED BY BOOM-MIC!', w * 0.5, h * 0.5, ctx.palette.magenta, 30);
              ctx.complete(false, 0);
              return;
            }
            if (m.y > h + 30) {
              mics.splice(i, 1);
              dodged++;
              ctx.sound.combo(dodged);
              ctx.progress(overallPct());
              if (dodged >= dodgeGoal) {
                phase = 2;
                ctx.sound.bossAlarm();
                ctx.juice.mangaFlash(2, ctx.palette.cyan);
                ctx.juice.popWord('PHASE 2: SLAP BOARDS!', w * 0.5, h * 0.36, ctx.palette.yellow, 30);
              }
            }
          }
        } else if (phase === 2) {
          clapSpawn -= dt;
          if (clapSpawn <= 0 && clapped + clappers.length < clapGoal) {
            const dirX = rng() > 0.5 ? 1 : -1;
            clappers.push({
              x: w * (0.2 + rng() * 0.6),
              y: h * 0.32,
              vx: dirX * (75 + rng() * 90),
              vy: h * 0.34,
              rot: 0,
            });
            clapSpawn = pCfg.clapInterval;
          }
          for (let i = clappers.length - 1; i >= 0; i--) {
            const cl = clappers[i];
            cl.x += cl.vx * dt;
            cl.y += cl.vy * dt;
            cl.rot += 5 * dt;
            // Smooth wall-to-wall bouncing (no jarring teleport resets!)
            if (cl.x < 56) { cl.x = 56; cl.vx = Math.abs(cl.vx); }
            if (cl.x > w - 56) { cl.x = w - 56; cl.vx = -Math.abs(cl.vx); }
            if (cl.y > h * 0.84) { cl.y = h * 0.84; cl.vy = -Math.abs(cl.vy); }
            if (cl.y < h * 0.28) { cl.y = h * 0.28; cl.vy = Math.abs(cl.vy); }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawVarietyStudio(g, w, h, t, { fever: phase >= 2 });

        // Top Kaiju Boss Bar (always crisp cream-outlined text!)
        const hpW = Math.min(360, w - 32);
        const hpX = (w - hpW) / 2;
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(hpX, 14, hpW, 28, 12);
        g.fill();
        g.stroke();
        const pct = overallPct();
        g.fillStyle = won ? ctx.palette.mintDark : phase === 3 ? ctx.palette.tangerine : ctx.palette.magenta;
        g.beginPath();
        g.roundRect(hpX + 4, 18, (hpW - 8) * (pct / 100), 20, 8);
        g.fill();
        ctx.scenes.drawCelText(g, `KAIJU DIRECTOR • PHASE ${phase}/3`, w * 0.5, 29, 13, ctx.palette.cream);

        // Colossal 50-foot Kaiju Director Mikan looming at center-top (with crisp sticker: true!)
        const ks = kaijuSpring.v;
        const kExpr = won ? 'happy' : phase === 3 ? 'hyped' : 'shocked';
        ctx.drawPuppet(g, 'calico', kExpr, w * 0.5, h * 0.36, Math.min(212, w * 0.46), {
          sx: 1 + (ks - 1) * 0.14,
          sy: 1 - (ks - 1) * 0.12,
          armWave: t * 14,
          sticker: true,
          speech: won ? 'MASTERPIECE!! 😭🏆' : phase === 1 ? 'CUT!! DO IT AGAIN!!' : phase === 2 ? 'TAKE TWO!!' : 'GIVE ME MY OSCAR!!',
          speechSide: 'right',
        });

        if (phase === 1) {
          const dangerLanes = new Set(mics.map((m) => m.lane));
          const padY = h * 0.86;
          const padRx = Math.min(54, w * 0.12);

          // 3 Glowing Floor Lane Pads + Overhead Danger Beams!
          for (let l = 0; l < 3; l++) {
            const lx = laneX(l, w);
            const isDanger = dangerLanes.has(l);
            const isPlayer = l === lane;

            g.save();
            if (isDanger) {
              const pulse = 0.18 + Math.abs(Math.sin(t * 16)) * 0.16;
              const beamGrad = g.createLinearGradient(lx, h * 0.08, lx, padY);
              beamGrad.addColorStop(0, `rgba(255, 46, 136, ${pulse + 0.14})`);
              beamGrad.addColorStop(1, `rgba(255, 224, 51, ${pulse})`);
              g.fillStyle = beamGrad;
              g.fillRect(lx - padRx * 0.85, h * 0.08, padRx * 1.7, padY - h * 0.08);

              g.strokeStyle = 'rgba(255, 46, 136, 0.72)';
              g.lineWidth = 3;
              g.setLineDash([8, 6]);
              g.beginPath();
              g.moveTo(lx - padRx * 0.85, h * 0.08);
              g.lineTo(lx - padRx * 0.85, padY);
              g.moveTo(lx + padRx * 0.85, h * 0.08);
              g.lineTo(lx + padRx * 0.85, padY);
              g.stroke();
              g.setLineDash([]);
              ctx.scenes.drawCelText(g, '⚠', lx, h * 0.14, 20, ctx.palette.yellow);
            }

            // Glowing studio floor pad
            g.fillStyle = isDanger
              ? 'rgba(255, 46, 136, 0.45)'
              : isPlayer
              ? 'rgba(46, 232, 158, 0.48)'
              : 'rgba(29, 233, 233, 0.24)';
            g.strokeStyle = isDanger ? ctx.palette.magenta : isPlayer ? ctx.palette.mint : ctx.palette.cyan;
            g.lineWidth = isPlayer || isDanger ? 4.5 : 3;
            g.beginPath();
            g.ellipse(lx, padY, padRx, 18, 0, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
          }

          // Falling Giant Yellow/Black Hazard-Striped Boom-Mics!
          for (const m of mics) {
            const mx = laneX(m.lane, w);
            g.save();
            // Striped boom pole
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 12;
            g.beginPath();
            g.moveTo(mx, m.y - 78);
            g.lineTo(mx, m.y - 12);
            g.stroke();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 6;
            g.setLineDash([9, 9]);
            g.beginPath();
            g.moveTo(mx, m.y - 78);
            g.lineTo(mx, m.y - 12);
            g.stroke();
            g.setLineDash([]);

            // Striped fuzzy hazard boom-mic head
            const mw = 48;
            const mh = 36;
            g.save();
            g.beginPath();
            g.roundRect(mx - mw / 2, m.y - mh / 2, mw, mh, 16);
            g.fillStyle = ctx.palette.yellow;
            g.fill();
            g.clip();
            g.fillStyle = ctx.palette.ink;
            for (let sx = -mw; sx <= mw; sx += 16) {
              g.beginPath();
              g.moveTo(mx + sx, m.y - mh / 2);
              g.lineTo(mx + sx + 8, m.y - mh / 2);
              g.lineTo(mx + sx - 4, m.y + mh / 2);
              g.lineTo(mx + sx - 12, m.y + mh / 2);
              g.closePath();
              g.fill();
            }
            g.restore();
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4.5;
            g.beginPath();
            g.roundRect(mx - mw / 2, m.y - mh / 2, mw, mh, 16);
            g.stroke();
            g.restore();
          }
          // Player star dodging on floor!
          ctx.drawPuppet(g, ctx.myCastId, 'panic', heroX, h * 0.8, 106, { armWave: t * 18 });
          ctx.scenes.drawCelText(g, `PHASE 1: TAP OR SWIPE LANES (${dodged}/${dodgeGoal})`, w * 0.5, h * 0.94, 14, ctx.palette.yellow);
        } else if (phase === 2) {
          for (const cl of clappers) {
            g.save();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(cl.x, cl.y, 58, 0, Math.PI * 2);
            g.stroke();
            g.restore();
            ctx.drawProp(g, 'clapperboard', cl.x, cl.y, 102, 94, cl.rot);
          }
          ctx.scenes.drawCelText(g, `PHASE 2: TAP CLAPPERBOARDS! (${clapped}/${clapGoal})`, w * 0.5, h * 0.93, 16, ctx.palette.yellow);
        } else {
          ctx.scenes.drawSpeedlines(g, w, h, 0.26, ctx.palette.yellow);

          // Rising Golden Trophy Presentation animating upward to Kaiju Mikan!
          const lift = won ? 1 : trophyLift;
          const trophyY = h * (0.74 - lift * 0.25);
          const trophyScale = 0.84 + lift * 0.36;
          g.save();
          // Golden presentation pedestal glow rays
          const glowR = 54 + lift * 52 + Math.sin(t * 14) * 6;
          const aura = g.createRadialGradient(w * 0.5, trophyY, 8, w * 0.5, trophyY, glowR);
          aura.addColorStop(0, 'rgba(255, 240, 120, 0.78)');
          aura.addColorStop(0.6, 'rgba(255, 224, 51, 0.32)');
          aura.addColorStop(1, 'rgba(255, 224, 51, 0)');
          g.fillStyle = aura;
          g.beginPath();
          g.arc(w * 0.5, trophyY, glowR, 0, Math.PI * 2);
          g.fill();
          g.restore();

          ctx.drawProp(
            g,
            'trophy',
            w * 0.5,
            trophyY,
            122 * trophyScale,
            132 * trophyScale,
            Math.sin(t * 10) * (won ? 0.06 : 0.14)
          );

          if (!won) {
            const bw = Math.min(310, w - 36);
            const bh = 74;
            const bx = (w - bw) / 2;
            const by = h - bh - 16;
            g.fillStyle = ctx.palette.ink;
            g.beginPath();
            g.roundRect(bx + 5, by + 5, bw, bh, 18);
            g.fill();
            g.fillStyle = ctx.palette.yellow;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 5;
            g.beginPath();
            g.roundRect(bx, by, bw, bh, 18);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, `🏆 PRESENT TROPHY! (${trophyMashes}/${trophyGoal})`, w * 0.5, by + bh / 2 + 1, 18, ctx.palette.ink);
          }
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
