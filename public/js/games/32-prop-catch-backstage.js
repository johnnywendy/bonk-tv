import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 32: BACKSTAGE CRASH! ("DODGE PROPS!")
 * Carry a wobbling tower of stage props across a hectic backstage hallway!
 * Tap TOP to jump over rolling studio crates, BOTTOM to duck under swinging boom-mics!
 */
const scalingSpec = {
  id: 'prop-catch-backstage',
  control: 'lane-duck',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      speedFrac: DS.lerpLvl(l, 0.50, 1.24),
      spawnInterval: DS.lerpLvl(l, 0.96, 0.30),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.22 + (p.goal - 1) * p.spawnInterval + 0.78 / p.speedFrac;
  },
};

export const propCatchBackstage = {
  id: 'prop-catch-backstage',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let pose = 'walk'; // walk | jump | duck
    let poseTimer = 0;
    let cleared = 0;
    let spawned = 0;
    let spawnT = 0.14;
    let done = false;
    let won = false;
    let crashed = false;
    const hazards = [];

    function setPose(next) {
      if (done) return;
      pose = next;
      poseTimer = 0.48;
      ctx.sound.pop(next === 'jump' ? 1.35 : 0.82);
    }

    return {
      _debugState: () => ({ hazards, pose, heroX: ctx.w * 0.26, cleared, goal: p.goal, done, won }),
      onPointerDown(_x, y) { setPose(y < ctx.h * 0.52 ? 'jump' : 'duck'); },
      onKeyDown(code) {
        if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') setPose('jump');
        else if (code === 'ArrowDown' || code === 'KeyS') setPose('duck');
      },
      update(dt, _t, w) {
        if (poseTimer > 0) {
          poseTimer -= dt;
          if (poseTimer <= 0) pose = 'walk';
        }
        if (done) return;
        spawnT -= dt;
        if (spawnT <= 0 && spawned < p.goal) {
          spawned++;
          const kind = rng() > 0.5 ? 'boom' : 'crate'; // boom = duck, crate = jump
          hazards.push({ x: w + 50, kind, passed: false });
          spawnT = p.spawnInterval;
        }

        const heroX = w * 0.26;
        const spd = w * p.speedFrac;
        for (let i = hazards.length - 1; i >= 0; i--) {
          const hz = hazards[i];
          hz.x -= spd * dt;
          if (!hz.passed && Math.abs(hz.x - heroX) < 34) {
            const safe = (hz.kind === 'boom' && pose === 'duck') || (hz.kind === 'crate' && pose === 'jump');
            if (!safe) {
              done = true;
              crashed = true;
              ctx.sound.bonk();
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.popWord('PROP CRASH!! 💥', heroX, ctx.h * 0.48, ctx.palette.magenta, 34);
              ctx.complete(false, 0);
              return;
            }
          }
          if (!hz.passed && hz.x < heroX - 36) {
            hz.passed = true;
            cleared++;
            ctx.sound.combo(cleared * 2);
            ctx.juice.popWord(hz.kind === 'boom' ? 'WHOOSH!' : 'HOP!', heroX, ctx.h * 0.42, ctx.palette.cyan, 24);
            ctx.progress((cleared / p.goal) * 100);
            if (cleared >= p.goal) {
              done = true;
              won = true;
              ctx.sound.trumpetFanfare();
              ctx.juice.mangaFlash(3, ctx.palette.mint);
              ctx.complete(true, 145);
            }
          }
          if (hz.x < -80) hazards.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawBackstageHall(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'PROPS DELIVERED!!' : crashed ? 'BACKSTAGE WRECK!!' : `DODGE: ${cleared} / ${p.goal}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : crashed ? ctx.palette.magenta : ctx.palette.yellow,
          crashed ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const floorY = h * 0.78;
        const heroX = w * 0.26;
        const heroY = pose === 'jump' ? floorY - 120 : pose === 'duck' ? floorY - 26 : floorY - 62;
        ctx.drawPuppet(g, 'calico', crashed ? 'shocked' : won ? 'hyped' : 'panic', heroX, heroY, Math.min(112, w * 0.25), {
          sy: pose === 'duck' ? 0.62 : 1,
          sx: pose === 'duck' ? 1.25 : 1,
        });
        if (!crashed) {
          // Wobbling prop stack carried on Mikan's head!
          const tilt = Math.sin(t * 10) * 0.14;
          ctx.drawProp(g, 'topHat', heroX + Math.sin(t * 9) * 5, heroY - 56, 52, 46, tilt);
          ctx.drawProp(g, 'rubberChicken', heroX + Math.sin(t * 9 + 1) * 7, heroY - 94, 42, 54, -tilt);
        }

        for (const hz of hazards) {
          if (hz.kind === 'boom') {
            ctx.drawProp(g, 'boomMic', hz.x, floorY - 104, 126, 62, Math.sin(t * 8) * 0.08);
            ctx.scenes.drawCelText(g, '▼ DUCK', hz.x, floorY - 144, 13, ctx.palette.yellow);
          } else {
            ctx.drawProp(g, 'clapperboard', hz.x, floorY - 28, 72, 66, -t * 6);
            ctx.scenes.drawCelText(g, '▲ JUMP', hz.x, floorY - 72, 13, ctx.palette.cyan);
          }
        }

        if (!done) {
          ctx.scenes.drawComicPill(g, '▲ TOP: JUMP', w - 90, h * 0.26, pose === 'jump' ? ctx.palette.mint : ctx.palette.cyan, ctx.palette.ink, 12, 0.02);
          ctx.scenes.drawComicPill(g, '▼ LOW: DUCK', w - 90, h * 0.87, pose === 'duck' ? ctx.palette.mint : ctx.palette.yellow, ctx.palette.ink, 12, -0.02);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!crashed && cleared >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
