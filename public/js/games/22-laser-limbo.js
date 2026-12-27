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
      speedFrac: DS.lerpLvl(l, 0.50, 1.14), // canvas widths/sec
      spawnInterval: DS.lerpLvl(l, 1.00, 0.34),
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
    const camoSpring = ctx.spring(1, 320, 12);

    const lasers = [];
    let nextSpawn = 0.20;
    let spawned = 0;

    function doStance(next) {
      if (done) return;
      stance = next;
      stanceTimer = pCfg.stanceDur;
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
        if (stanceTimer > 0) {
          stanceTimer -= dt;
          if (stanceTimer <= 0) stance = 'run';
        }
        if (done) return;

        nextSpawn -= dt;
        if (nextSpawn <= 0 && spawned < goal) {
          spawned++;
          const type = rng() > 0.5 ? 'low' : 'high';
          lasers.push({ x: w + 36, type, passed: false });
          nextSpawn = pCfg.spawnInterval;
        }

        const heroX = w * 0.28;
        const speed = w * pCfg.speedFrac;
        for (let i = lasers.length - 1; i >= 0; i--) {
          const lz = lasers[i];
          lz.x -= speed * dt;

          if (!lz.passed && Math.abs(lz.x - heroX) < 30) {
            const safe = (lz.type === 'low' && stance === 'jump') || (lz.type === 'high' && stance === 'duck');
            if (!safe) {
              done = true;
              zapped = true;
              ctx.sound.bonk();
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.punch(-12, 8, 0.1, 18);
              ctx.juice.popWord('ZAPPED!! ⚡', heroX, ctx.h * 0.5, ctx.palette.magenta, 38);
              ctx.complete(false, 0);
              return;
            }
          }

          if (!lz.passed && lz.x < heroX - 32) {
            lz.passed = true;
            cleared++;
            ctx.sound.combo(cleared * 2);
            ctx.juice.popWord(lz.type === 'low' ? 'HOP!!' : 'LIMBO!!', heroX, ctx.h * 0.42, ctx.palette.cyan, 26);
            ctx.progress((cleared / goal) * 100);
            if (cleared >= goal) {
              done = true;
              won = true;
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(3, ctx.palette.mint);
              ctx.juice.popWord('HEIST CLEAR!!', w * 0.5, ctx.h * 0.48, ctx.palette.mint, 38);
              ctx.complete(true, 140);
            }
          }
          if (lz.x < -60) lasers.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawMuseumVault(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'DIAMOND SECURED!!' : zapped ? 'ALARM TRIPPED!!' : `DODGE LASERS: ${cleared} / ${goal}`,
          w * 0.5,
          30,
          won ? ctx.palette.mint : zapped ? ctx.palette.magenta : ctx.palette.yellow,
          zapped ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const floorY = h * 0.76;
        const heroX = w * 0.28;
        const heroY = stance === 'jump' ? floorY - 122 : stance === 'duck' ? floorY - 26 : floorY - 62;
        const cs = camoSpring.v;
        const sy = stance === 'duck' ? 0.58 : 1 - (cs - 1) * 0.08;
        const sx = stance === 'duck' ? 1.32 : 1 + (cs - 1) * 0.1;

        ctx.drawPuppet(g, 'chameleon', zapped ? 'shocked' : won ? 'hyped' : 'smug', heroX, heroY, Math.min(126, w * 0.28), {
          sx,
          sy,
          rot: stance === 'jump' ? -0.18 : 0,
        });

        // Glowing oncoming security laser beams with clear HIGH/LOW labels!
        for (const lz of lasers) {
          const ly = lz.type === 'high' ? floorY - 94 : floorY - 22;
          g.save();
          // Emitter orb
          g.fillStyle = ctx.palette.magenta;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(lz.x, ly, 16, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          // Glowing neon beam streak
          g.strokeStyle = ctx.palette.magenta;
          g.lineWidth = 12;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(lz.x - 10, ly);
          g.lineTo(lz.x + 74, ly);
          g.stroke();
          g.strokeStyle = '#FFFFFF';
          g.lineWidth = 4;
          g.stroke();
          ctx.scenes.drawCelText(g, lz.type === 'high' ? '▼ DUCK' : '▲ JUMP', lz.x + 26, ly - 24, 13, ctx.palette.yellow);
          g.restore();
        }

        // Split-zone visual hint pills on right side
        if (!done) {
          ctx.scenes.drawComicPill(g, '▲ TAP TOP: JUMP', w - 104, h * 0.26, stance === 'jump' ? ctx.palette.mint : ctx.palette.cyan, ctx.palette.ink, 12, 0.02);
          ctx.scenes.drawComicPill(g, '▼ TAP LOW: DUCK', w - 104, h * 0.87, stance === 'duck' ? ctx.palette.mint : ctx.palette.yellow, ctx.palette.ink, 12, -0.02);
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
