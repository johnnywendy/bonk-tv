import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * BOSS 04 (STAGE 28): KAIJU DIRECTOR!! ("BOSS: CALM MIKAN!")
 * Perspective: 3rd-Person Low-Angle Chase — Looking up a receding soundstage runway
 * at 50-foot Kaiju Director Mikan looming over steel trusses & studio cranes!
 *   Phase 1: Tap / swipe converging perspective lanes to dodge giant studio boom-mics!
 *   Phase 2: Tap incoming Z-scaling spinning Clapperboards to deflect them back!
 *   Phase 3: Mash the riveted brass AWARD LIFT deck to raise the Golden Trophy to Mikan!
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

        const horizonY = h * 0.52;
        // 1. Towering Soundstage Sky/Rigging Backdrop (dramatic Kaiju low-angle look-up!)
        const sky = g.createLinearGradient(0, 0, 0, horizonY);
        sky.addColorStop(0, '#0D0820');
        sky.addColorStop(0.5, phase === 3 ? '#4C1D4F' : '#25124A');
        sky.addColorStop(1, '#581C4F');
        g.fillStyle = sky;
        g.fillRect(0, 0, w, horizonY + 8);

        // Sweeping searchlight cones raking up from studio lot behind Kaiju Mikan
        for (let s = 0; s < 4; s++) {
          const sx = w * (0.12 + s * 0.25);
          const sweep = Math.sin(t * (1.8 + s * 0.35) + s * 1.4) * 68;
          const beam = g.createLinearGradient(sx, horizonY, sx + sweep, 0);
          beam.addColorStop(0, 'rgba(255, 224, 51, 0.24)');
          beam.addColorStop(1, 'rgba(255, 224, 51, 0)');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(sx - 10, horizonY);
          g.lineTo(sx + 10, horizonY);
          g.lineTo(sx + sweep + 52, 0);
          g.lineTo(sx + sweep - 52, 0);
          g.closePath();
          g.fill();
        }

        // Steel overhead soundstage catwalk trusses & studio spotlights framing the top!
        g.save();
        g.strokeStyle = '#334155';
        g.lineWidth = 4;
        g.fillStyle = '#1E293B';
        g.fillRect(0, 48, w, 16);
        g.strokeRect(-4, 48, w + 8, 16);
        for (let tx = 0; tx < w; tx += 30) {
          g.beginPath(); g.moveTo(tx, 48); g.lineTo(tx + 15, 64); g.lineTo(tx + 30, 48); g.stroke();
        }
        // Studio lot miniature camera cranes & stage silhouette ridge along horizon (sells 50-ft Kaiju scale!)
        g.fillStyle = '#140B24';
        g.fillRect(0, horizonY - 38, w * 0.22, 42);
        g.fillRect(w * 0.78, horizonY - 46, w * 0.22, 50);
        // Tiny glowing soundstage windows on flanking studio buildings
        g.fillStyle = '#FFE066';
        for (let wy = horizonY - 30; wy < horizonY - 6; wy += 12) {
          g.fillRect(10, wy, 10, 6);
          g.fillRect(26, wy, 10, 6);
          g.fillRect(w - 22, wy, 10, 6);
          g.fillRect(w - 38, wy, 10, 6);
        }
        g.restore();

        // 2. Colossal 50-Foot Kaiju Director Mikan rising behind horizon ridge (sticker: false!)
        const ks = kaijuSpring.v;
        const kExpr = won ? 'happy' : phase === 3 ? 'hyped' : 'shocked';
        // Dramatic kaiju backlight aura behind Mikan
        const aura = g.createRadialGradient(w * 0.5, h * 0.34, 24, w * 0.5, h * 0.34, Math.min(200, w * 0.48));
        aura.addColorStop(0, won ? 'rgba(46, 232, 158, 0.45)' : 'rgba(255, 46, 136, 0.42)');
        aura.addColorStop(1, 'rgba(255, 46, 136, 0)');
        g.fillStyle = aura;
        g.beginPath(); g.arc(w * 0.5, h * 0.34, Math.min(200, w * 0.48), 0, Math.PI * 2); g.fill();

        ctx.drawPuppet(g, 'calico', kExpr, w * 0.5, h * 0.37, Math.min(238, w * 0.54), {
          sx: 1 + (ks - 1) * 0.14,
          sy: 1 - (ks - 1) * 0.12,
          armWave: t * 14,
          sticker: false,
        });

        // 3. 1-Point Perspective Soundstage Runway Floor receding straight toward Kaiju Mikan (bled edge-to-edge!)
        CINE.drawPerspectiveFloor(g, {
          x0: -68,
          x1: w + 68,
          topY: horizonY,
          botY: h,
          topInset: 68,
          cols: 6,
          rows: 6,
          topColor: '#3B2854',
          botColor: '#1E1530',
          seamColor: 'rgba(29, 233, 233, 0.24)',
          checkerColors: ['#31204A', '#26183C'],
        });

        // Miniature studio camera dollies flanking horizon edge (sells 50-ft Kaiju Mikan scale!)
        g.save();
        for (const side of [-1, 1]) {
          const cx = side < 0 ? 34 : w - 34;
          const cy = horizonY + 8;
          g.fillStyle = '#0F172A';
          g.strokeStyle = '#64748B';
          g.lineWidth = 2;
          g.fillRect(cx - 10, cy - 12, 20, 11);
          g.strokeRect(cx - 10, cy - 12, 20, 11);
          g.fillStyle = '#EF4444';
          g.beginPath(); g.arc(cx + side * 6, cy - 15, 3, 0, Math.PI * 2); g.fill();
          // Glowing red runway edge laser guide
          g.strokeStyle = '#EF4444';
          g.lineWidth = 4;
          const xTop = side < 0 ? 48 : w - 48;
          const xBot = side < 0 ? 6 : w - 6;
          g.beginPath(); g.moveTo(xTop, horizonY + 6); g.lineTo(xBot, h - 10); g.stroke();
        }
        g.restore();

        // 4. Phase-Specific Action!
        if (phase === 1) {
          const dangerLanes = new Set(mics.map((m) => m.lane));
          const padY = h * 0.86;
          const padRx = Math.min(54, w * 0.12);

          // 3 True Converging Perspective Floor Lanes + Danger Spotlights!
          for (let l = 0; l < 3; l++) {
            const lxBot = laneX(l, w);
            const lxTop = w * 0.5 + (lxBot - w * 0.5) * 0.42;
            const isDanger = dangerLanes.has(l);
            const isPlayer = l === lane;

            g.save();
            // Perspective lane strip painted onto runway floor
            g.fillStyle = isDanger
              ? 'rgba(255, 46, 136, 0.28)'
              : isPlayer
              ? 'rgba(46, 232, 158, 0.22)'
              : 'rgba(29, 233, 233, 0.10)';
            g.beginPath();
            g.moveTo(lxTop - 22, horizonY);
            g.lineTo(lxTop + 22, horizonY);
            g.lineTo(lxBot + padRx * 0.92, h);
            g.lineTo(lxBot - padRx * 0.92, h);
            g.closePath();
            g.fill();

            if (isDanger) {
              const pulse = 0.18 + Math.abs(Math.sin(t * 16)) * 0.16;
              const beamGrad = g.createLinearGradient(lxBot, 64, lxBot, padY);
              beamGrad.addColorStop(0, `rgba(255, 46, 136, ${pulse + 0.14})`);
              beamGrad.addColorStop(1, `rgba(255, 224, 51, ${pulse})`);
              g.fillStyle = beamGrad;
              g.fillRect(lxBot - padRx * 0.85, 64, padRx * 1.7, padY - 64);
            }

            // Glowing studio floor pad at foreground runway!
            g.fillStyle = isDanger
              ? 'rgba(255, 46, 136, 0.5)'
              : isPlayer
              ? 'rgba(46, 232, 158, 0.5)'
              : 'rgba(29, 233, 233, 0.22)';
            g.strokeStyle = isDanger ? ctx.palette.magenta : isPlayer ? ctx.palette.mint : ctx.palette.cyan;
            g.lineWidth = isPlayer || isDanger ? 4.5 : 3;
            g.beginPath();
            g.ellipse(lxBot, padY, padRx, 18, 0, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
          }

          // Falling Giant Hazard-Striped Boom-Mics + growing floor contact shadows!
          for (const m of mics) {
            const mx = laneX(m.lane, w);
            const dropFrac = Math.max(0, Math.min(1, (m.y - h * 0.14) / (h * 0.72)));
            CINE.drawGroundedShadow(g, mx, padY, 14 + dropFrac * 34, 5 + dropFrac * 10, 0.2 + dropFrac * 0.32);

            g.save();
            // Striped overhead boom pole extending up to studio gantry
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 12;
            g.beginPath();
            g.moveTo(mx, Math.min(m.y - 90, 62));
            g.lineTo(mx, m.y - 12);
            g.stroke();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 6;
            g.setLineDash([10, 10]);
            g.beginPath();
            g.moveTo(mx, Math.min(m.y - 90, 62));
            g.lineTo(mx, m.y - 12);
            g.stroke();
            g.setLineDash([]);

            const mw = 52;
            const mh = 38;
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

            // Glowing red overhead gantry warning lamp & ⚠ badge cleanly IN FRONT of boom pole!
            g.fillStyle = '#DC2626';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.beginPath(); g.roundRect(mx - 20, 64, 40, 26, 8); g.fill(); g.stroke();
            ctx.scenes.drawCelText(g, '⚠', mx, 78, 16, ctx.palette.yellow);
            g.restore();
          }

          // Player star dodging on foreground runway with grounded shadow (sticker: false!)
          CINE.drawGroundedShadow(g, heroX, padY + 2, 34, 10, 0.42);
          ctx.drawPuppet(g, ctx.myCastId, 'panic', heroX, h * 0.80, 108, { armWave: t * 18, sticker: false });
        } else if (phase === 2) {
          // Z-Scaling Spinning Clapperboards hurled from Kaiju Mikan toward the lens!
          for (const cl of clappers) {
            const zScale = 0.78 + Math.max(0, Math.min(1, (cl.y - h * 0.28) / (h * 0.56))) * 0.42;
            CINE.drawGroundedShadow(g, cl.x, Math.min(h - 24, cl.y + 62 * zScale), 34 * zScale, 10 * zScale, 0.28);
            g.save();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 4.5;
            g.beginPath();
            g.arc(cl.x, cl.y, 56 * zScale, 0, Math.PI * 2);
            g.stroke();
            g.restore();
            ctx.drawProp(g, 'clapperboard', cl.x, cl.y, 102 * zScale, 94 * zScale, cl.rot);
          }
        } else {
          ctx.scenes.drawSpeedlines(g, w, h, 0.24, ctx.palette.yellow);

          // Rising Hydraulic Golden Trophy Pedestal ascending toward Kaiju Mikan!
          const lift = won ? 1 : trophyLift;
          const trophyY = h * (0.70 - lift * 0.24);
          const trophyScale = 0.86 + lift * 0.36;

          // Hydraulic brass column rising beneath trophy
          g.save();
          g.fillStyle = '#B45309';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.fillRect(w * 0.5 - 26, trophyY + 40 * trophyScale, 52, h - trophyY);
          g.strokeRect(w * 0.5 - 26, trophyY + 40 * trophyScale, 52, h - trophyY);
          // Velvet crimson presentation cap
          g.fillStyle = '#DC2626';
          g.beginPath(); g.ellipse(w * 0.5, trophyY + 42 * trophyScale, 54, 16, 0, 0, Math.PI * 2); g.fill(); g.stroke();

          // Golden presentation spotlight aura
          const glowR = 58 + lift * 52 + Math.sin(t * 14) * 6;
          const auraT = g.createRadialGradient(w * 0.5, trophyY, 8, w * 0.5, trophyY, glowR);
          auraT.addColorStop(0, 'rgba(255, 240, 120, 0.82)');
          auraT.addColorStop(0.6, 'rgba(255, 224, 51, 0.34)');
          auraT.addColorStop(1, 'rgba(255, 224, 51, 0)');
          g.fillStyle = auraT;
          g.beginPath(); g.arc(w * 0.5, trophyY, glowR, 0, Math.PI * 2); g.fill();
          g.restore();

          ctx.drawProp(
            g,
            'trophy',
            w * 0.5,
            trophyY,
            124 * trophyScale,
            134 * trophyScale,
            Math.sin(t * 10) * (won ? 0.06 : 0.14)
          );

          // Foreground Riveted Brass AWARD LIFT Deck anchored cleanly to bottom edge!
          if (!won) {
            const deckY = h - 108;
            g.save();
            g.fillStyle = '#1E1633';
            g.strokeStyle = '#F59E0B';
            g.lineWidth = 4.5;
            g.beginPath();
            g.moveTo(0, deckY + 12); g.lineTo(24, deckY); g.lineTo(w - 24, deckY); g.lineTo(w, deckY + 12);
            g.lineTo(w, h + 10); g.lineTo(0, h + 10);
            g.closePath();
            g.fill(); g.stroke();

            const bw = Math.min(310, w - 44);
            const bh = 68;
            const bx = (w - bw) / 2;
            const by = deckY + 20;
            g.fillStyle = ctx.palette.ink;
            g.beginPath(); g.roundRect(bx + 4, by + 5, bw, bh, 16); g.fill();
            g.fillStyle = ctx.palette.yellow;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 5;
            g.beginPath(); g.roundRect(bx, by, bw, bh, 16); g.fill(); g.stroke();
            g.fillStyle = 'rgba(255,255,255,0.42)';
            g.beginPath(); g.roundRect(bx + 12, by + 7, bw - 24, 12, 6); g.fill();
            ctx.scenes.drawCelText(g, `🏆 LIFT TROPHY! (${trophyMashes}/${trophyGoal})`, w * 0.5, by + bh / 2 + 2, 18, ctx.palette.ink);
            g.restore();
          }
        }

        // 5. Integrated Soundstage Gantry Telemetry Header!
        const hpW = Math.min(352, w - 32);
        const hpX = (w - hpW) / 2;
        g.save();
        g.fillStyle = '#120B24';
        g.strokeStyle = '#FFE066';
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(hpX, 10, hpW, 28, 10); g.fill(); g.stroke();
        const pct = overallPct();
        g.fillStyle = won ? ctx.palette.mintDark : phase === 3 ? ctx.palette.tangerine : ctx.palette.magenta;
        if (pct > 0) {
          g.beginPath(); g.roundRect(hpX + 4, 14, Math.max(8, (hpW - 8) * (pct / 100)), 20, 7); g.fill();
        }
        ctx.scenes.drawCelText(g, `KAIJU MIKAN • PHASE ${phase}/3`, w * 0.5, 25, 13, ctx.palette.cream);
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
