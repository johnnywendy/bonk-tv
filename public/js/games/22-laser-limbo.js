import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 22: LASER HEIST! ("JUMP OR DUCK!") — Split-Zone Reflex Dodge
 * Spy Chameleon Camo dashes through a laser vault!
 * Tap TOP to jump over LOW lasers; tap BOTTOM to duck under HIGH lasers!
 */
const scalingSpec = {
  id: 'laser-limbo',
  control: 'duck-jump',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      speedFrac: DS.lerpLvl(l, 0.50, 1.16), // canvas widths/sec
      spawnInterval: DS.lerpLvl(l, 1.00, 0.31),
      stanceDur: DS.lerpLvl(l, 0.56, 0.36),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.20 + (p.goal - 1) * p.spawnInterval + 0.78 / p.speedFrac;
  },
};

export const laserLimbo = {
  id: 'laser-limbo',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const goal = pCfg.goal;
    let cleared = 0;
    let stance = 'run'; // run | jump | duck
    let stanceTimer = 0;
    let done = false;
    let won = false;
    let zapped = false;
    let stanceAge = 0;
    let tapFlash = { zone: null, t: 0 };
    const camoSpring = ctx.spring(1, 320, 12);

    const lasers = [];
    let nextSpawn = 0.20;
    let spawned = 0;

    function doStance(next) {
      if (done) return;
      stance = next;
      stanceAge = 0;
      stanceTimer = pCfg.stanceDur;
      tapFlash = { zone: next, t: 0.22 };
      camoSpring.impulse(next === 'jump' ? 8 : -7);
      ctx.sound.pop(next === 'jump' ? 1.4 : 0.8);
    }

    return {
      _debugState: () => ({ lasers, stance, heroX: ctx.w * 0.28, cleared, goal, done, won, zapped }),
      onPointerDown(_x, y) {
        doStance(y < ctx.h * 0.54 ? 'jump' : 'duck');
      },
      onKeyDown(code) {
        if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') doStance('jump');
        else if (code === 'ArrowDown' || code === 'KeyS') doStance('duck');
      },
      update(dt, _t, w) {
        camoSpring.step(dt);
        stanceAge += dt;
        if (tapFlash.t > 0) tapFlash.t = Math.max(0, tapFlash.t - dt);
        if (stanceTimer > 0) {
          stanceTimer -= dt;
          if (stanceTimer <= 0) stance = 'run';
        }
        if (done) return;

        nextSpawn -= dt;
        if (nextSpawn <= 0 && spawned < goal) {
          spawned++;
          const type = rng() > 0.5 ? 'low' : 'high';
          lasers.push({ x: w * 1.04, type, passed: false });
          nextSpawn = pCfg.spawnInterval;
        }

        const heroX = w * 0.28;
        const hitHalfW = Math.max(18, Math.min(34, w * 0.06));
        const clearOff = Math.max(18, Math.min(36, w * 0.062));
        const speed = w * pCfg.speedFrac;
        for (let i = lasers.length - 1; i >= 0; i--) {
          const lz = lasers[i];
          lz.x -= speed * dt;

          if (!lz.passed && Math.abs(lz.x - heroX) < hitHalfW) {
            const safe = (lz.type === 'low' && stance === 'jump') || (lz.type === 'high' && stance === 'duck');
            if (!safe) {
              done = true;
              zapped = true;
              ctx.sound.laserZap();
              ctx.sound.alarmSiren();
              ctx.juice.hitstop(0.06);
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.punch(-12, 8, 0.1, 18);
              ctx.juice.burst(heroX, ctx.h * 0.58, { count: 22, shape: 'star', colors: [ctx.palette.magenta, ctx.palette.yellow, '#FFFFFF'], speed: 300, size: 12 });
              ctx.juice.popWord('ZAPPED!! ⚡', heroX, ctx.h * 0.5, ctx.palette.magenta, 38);
              ctx.complete(false, 0);
              return;
            }
          }

          if (!lz.passed && lz.x < heroX - clearOff) {
            lz.passed = true;
            cleared++;
            const clutch = stanceAge < 0.22;
            ctx.sound.combo(cleared * 2 + (clutch ? 2 : 0));
            ctx.juice.burst(heroX, ctx.h * 0.62, { count: clutch ? 14 : 8, shape: 'star', colors: [lz.type === 'low' ? '#1DE9E9' : '#FF2E88', ctx.palette.yellow], speed: 220, size: 10 });
            ctx.juice.popWord(
              clutch ? 'SPY CLUTCH!! ✨' : lz.type === 'low' ? 'HOP!!' : 'LIMBO!!',
              heroX,
              ctx.h * 0.42,
              clutch ? ctx.palette.yellow : lz.type === 'low' ? '#1DE9E9' : '#FF2E88',
              clutch ? 28 : 26
            );
            ctx.progress((cleared / goal) * 100);
            if (cleared >= goal) {
              done = true;
              won = true;
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(3, ctx.palette.mint);
              ctx.juice.burst(w * 0.8, ctx.h * 0.6, { count: 26, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow, '#FFFFFF'], speed: 320, size: 13 });
              ctx.juice.popWord('DIAMOND STOLEN!! 💎', w * 0.5, ctx.h * 0.48, ctx.palette.mint, 36);
              ctx.complete(true, 150);
            }
          }
          if (lz.x < -70) lasers.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawMuseumVault(g, w, h, t);

        // Rotating red security siren flash on alarm trip!
        if (zapped) {
          g.save();
          g.fillStyle = `rgba(255, 30, 86, ${(0.18 + Math.abs(Math.sin(t * 14)) * 0.22).toFixed(2)})`;
          g.fillRect(0, 0, w, h);
          g.restore();
        }

        const divY = h * 0.54;

        // Quick half-screen tap flash feedback!
        if (tapFlash.t > 0 && tapFlash.zone) {
          const alpha = (tapFlash.t / 0.22) * 0.24;
          g.save();
          if (tapFlash.zone === 'jump') {
            g.fillStyle = `rgba(29, 233, 233, ${alpha})`;
            g.fillRect(0, 0, w, divY);
          } else {
            g.fillStyle = `rgba(255, 46, 136, ${alpha})`;
            g.fillRect(0, divY, w, h - divY);
          }
          g.restore();
        }

        // Dashed horizontal 0.54h touch-zone divider!
        if (!done) {
          g.save();
          g.strokeStyle = 'rgba(255, 246, 229, 0.55)';
          g.lineWidth = 3;
          g.setLineDash([12, 10]);
          g.beginPath();
          g.moveTo(10, divY);
          g.lineTo(w - 10, divY);
          g.stroke();
          g.setLineDash([]);
          g.restore();
        }

        ctx.scenes.drawComicPill(
          g,
          won ? 'DIAMOND SECURED!! 💎' : zapped ? 'ALARM TRIPPED!! 🚨' : `DODGE LASERS: ${cleared} / ${goal}`,
          w * 0.5,
          30,
          won ? ctx.palette.mint : zapped ? ctx.palette.magenta : ctx.palette.yellow,
          zapped ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const floorY = h * 0.78;
        const heroX = w * 0.28;
        const heroY = stance === 'jump' ? floorY - 122 : stance === 'duck' ? floorY - 26 : floorY - 62;
        const cs = camoSpring.v;
        const sy = stance === 'duck' ? 0.58 : 1 - (cs - 1) * 0.08;
        const sx = stance === 'duck' ? 1.32 : 1 + (cs - 1) * 0.1;

        // Vault Diamond Pedestal with drawn faceted diamond inside glass display dome!
        const diaX = w * 0.88;
        g.save();
        g.fillStyle = '#3B2B5C';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(diaX - 22, floorY - 54, 44, 54, 8);
        g.fill();
        g.stroke();
        if (!won) {
          const dy = floorY - 76 + Math.sin(t * 7) * 4;
          // Glass display dome
          g.fillStyle = 'rgba(29, 233, 233, 0.16)';
          g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(diaX, floorY - 54, 24, Math.PI, 0, false);
          g.closePath();
          g.fill();
          g.stroke();
          // Faceted cel-shaded cyan diamond
          g.fillStyle = '#1DE9E9';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(diaX - 10, dy - 10);
          g.lineTo(diaX + 10, dy - 10);
          g.lineTo(diaX + 16, dy);
          g.lineTo(diaX, dy + 16);
          g.lineTo(diaX - 16, dy);
          g.closePath();
          g.fill();
          g.stroke();
          g.fillStyle = '#CFFAFE';
          g.beginPath();
          g.moveTo(diaX - 6, dy - 10);
          g.lineTo(diaX + 4, dy - 10);
          g.lineTo(diaX, dy);
          g.closePath();
          g.fill();
        }
        g.restore();

        // Camo spy afterimage shimmer during jump/duck
        if (stance !== 'run' && !zapped) {
          g.save();
          g.globalAlpha = 0.26;
          ctx.drawPuppet(g, 'chameleon', 'smug', heroX - 18, heroY + 4, Math.min(120, w * 0.27), { sx, sy });
          g.restore();
        }

        ctx.drawPuppet(g, 'chameleon', zapped ? 'shocked' : won ? 'hyped' : 'smug', heroX, heroY, Math.min(126, w * 0.28), {
          sx,
          sy,
          rot: stance === 'jump' ? -0.18 : 0,
        });

        // Color-coded security laser turrets mounted to FLOOR (LOW = JUMP!) or CEILING RAIL (HIGH = DUCK!)
        for (const lz of lasers) {
          const isLow = lz.type === 'low';
          const beamCol = isLow ? '#1DE9E9' : '#FF2E88';
          const ly = isLow ? floorY - 24 : floorY - 96;
          g.save();
          // Silhouette mount: floor rover strut for LOW vs ceiling gantry rail for HIGH!
          g.strokeStyle = '#334155';
          g.lineWidth = 8;
          g.beginPath();
          if (isLow) {
            g.moveTo(lz.x, ly + 8);
            g.lineTo(lz.x, floorY + 2);
          } else {
            g.moveTo(lz.x, ly - 8);
            g.lineTo(lz.x, Math.max(82, ly - 94));
          }
          g.stroke();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.stroke();

          // Outer neon aura
          g.strokeStyle = isLow ? 'rgba(29, 233, 233, 0.36)' : 'rgba(255, 46, 136, 0.36)';
          g.lineWidth = 22;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(lz.x - 36, ly);
          g.lineTo(lz.x + 36, ly);
          g.stroke();
          // Main neon beam span centered on lz.x
          g.strokeStyle = beamCol;
          g.lineWidth = 12;
          g.beginPath();
          g.moveTo(lz.x - 36, ly);
          g.lineTo(lz.x + 36, ly);
          g.stroke();
          // Bright white hot core
          g.strokeStyle = '#FFFFFF';
          g.lineWidth = 4;
          g.stroke();
          // Emitter end-caps
          for (const ex of [lz.x - 36, lz.x + 36]) {
            g.fillStyle = beamCol;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(ex, ly, 10, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          ctx.scenes.drawCelText(g, isLow ? '▲ JUMP' : '▼ DUCK', lz.x, isLow ? ly - 24 : ly + 26, 14, beamCol);
          g.restore();
        }

        // Unobstructed Top & Bottom Split-Zone Touch Banners (100% clear of the laser corridor on 390px!)
        if (!done) {
          ctx.scenes.drawComicPill(
            g,
            '▲ TAP TOP HALF TO JUMP',
            w * 0.5,
            66,
            stance === 'jump' ? ctx.palette.mint : '#1DE9E9',
            ctx.palette.ink,
            12
          );
          ctx.scenes.drawComicPill(
            g,
            '▼ TAP BOTTOM HALF TO DUCK',
            w * 0.5,
            h - 24,
            stance === 'duck' ? ctx.palette.mint : '#FF2E88',
            stance === 'duck' ? ctx.palette.ink : ctx.palette.cream,
            12
          );
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!zapped && cleared >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
