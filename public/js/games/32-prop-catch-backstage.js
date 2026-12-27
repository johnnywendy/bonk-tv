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
    let duckTimer = 0;
    let jumpY = 0; // 0 = ground, negative = airborne (in normalized height units 0..-0.28)
    let jumpVy = 0;
    let duckBlend = 0;
    let swipeStartY = null;
    let cleared = 0;
    let spawned = 0;
    let spawnT = 0.14;
    let done = false;
    let won = false;
    let crashed = false;
    let poseAge = 0;
    const hazards = [];
    const scatteredProps = [];
    const HERO_X_FRAC = 0.26;
    const JUMP_GRAV = 3.8;
    const JUMP_VEL = -1.04;

    function setPose(next) {
      if (done) return;
      poseAge = 0;
      if (next === 'jump') {
        pose = 'jump';
        duckTimer = 0;
        jumpVy = JUMP_VEL;
        if (jumpY > -0.02) jumpY = -0.02;
        ctx.sound.jump();
        ctx.juice.burst(ctx.w * HERO_X_FRAC, ctx.h * 0.78, { count: 7, shape: 'bubble', colors: ['#FFFFFF', ctx.palette.cyan], speed: 140, size: 8 });
      } else if (next === 'duck') {
        pose = 'duck';
        duckTimer = 0.48;
        // Fast-drop cleanly if ducking mid-air
        jumpY = 0;
        jumpVy = 0;
        ctx.sound.pop(0.82);
      }
    }

    return {
      _debugState: () => ({ hazards, pose, heroX: ctx.w * HERO_X_FRAC, heroXFrac: HERO_X_FRAC, jumpY, cleared, goal: p.goal, done, won }),
      onPointerDown(_x, y) {
        swipeStartY = y;
        setPose(y < ctx.h * 0.52 ? 'jump' : 'duck');
      },
      onPointerMove(_x, y, _dx, _dy, down) {
        if (!down || done || swipeStartY === null) return;
        const dy = y - swipeStartY;
        if (Math.abs(dy) >= 16) {
          setPose(dy < 0 ? 'jump' : 'duck');
          swipeStartY = y;
        }
      },
      onPointerUp() { swipeStartY = null; },
      onKeyDown(code) {
        if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') setPose('jump');
        else if (code === 'ArrowDown' || code === 'KeyS') setPose('duck');
      },
      update(dt, _t, w) {
        poseAge += dt;
        for (const sp of scatteredProps) {
          sp.vy += 860 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.rot += sp.vrot * dt;
        }
        // Parabolic jump arc physics
        if (pose === 'jump' || jumpY < 0) {
          jumpVy += JUMP_GRAV * dt;
          jumpY += jumpVy * dt;
          if (jumpY >= 0) {
            jumpY = 0;
            jumpVy = 0;
            if (pose === 'jump') pose = 'walk';
          }
        }
        if (duckTimer > 0) {
          duckTimer -= dt;
          if (duckTimer <= 0 && pose === 'duck') pose = 'walk';
        }
        const targetDuck = pose === 'duck' ? 1 : 0;
        duckBlend += (targetDuck - duckBlend) * Math.min(1, dt * 18);

        if (done) return;
        spawnT -= dt;
        if (spawnT <= 0 && spawned < p.goal) {
          spawned++;
          const kind = rng() > 0.5 ? 'boom' : 'crate'; // boom = duck, crate = jump
          hazards.push({ xFrac: 1.08, x: w * 1.08, kind, passed: false });
          spawnT = p.spawnInterval;
        }

        const heroX = w * HERO_X_FRAC;
        for (let i = hazards.length - 1; i >= 0; i--) {
          const hz = hazards[i];
          const prevXFrac = hz.xFrac;
          hz.xFrac -= p.speedFrac * dt;
          hz.x = hz.xFrac * w;

          // Normalized xFrac collision check (eliminates desktop tunneling)
          const hitHalf = 0.052;
          const overlaps =
            Math.abs(hz.xFrac - HERO_X_FRAC) < hitHalf ||
            (prevXFrac >= HERO_X_FRAC - hitHalf && hz.xFrac <= HERO_X_FRAC + hitHalf);
          if (!hz.passed && overlaps) {
            const safe =
              (hz.kind === 'boom' && pose === 'duck') ||
              (hz.kind === 'crate' && (pose === 'jump' || jumpY < -0.04));
            if (!safe) {
              done = true;
              crashed = true;
              const baseY = ctx.h * 0.62;
              scatteredProps.push(
                { kind: 'topHat', x: heroX, y: baseY - 40, vx: -160, vy: -360, rot: 0, vrot: -10 },
                { kind: 'rubberChicken', x: heroX + 10, y: baseY - 80, vx: 190, vy: -420, rot: 0, vrot: 13 },
                { kind: 'clapperboard', x: heroX - 10, y: baseY - 110, vx: 60, vy: -470, rot: 0, vrot: -15 }
              );
              ctx.sound.bonk();
              ctx.juice.hitstop(0.06);
              ctx.juice.punch(14, 12, 0.1, 14);
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.burst(heroX, ctx.h * 0.54, { count: 18, shape: 'star', colors: [ctx.palette.magenta, ctx.palette.yellow], speed: 300, size: 12 });
              ctx.juice.popWord('PROP CRASH!! 💥', heroX, ctx.h * 0.46, ctx.palette.magenta, 34);
              ctx.complete(false, 0);
              return;
            }
          }
          if (!hz.passed && hz.xFrac < HERO_X_FRAC - hitHalf) {
            hz.passed = true;
            cleared++;
            const clutch = poseAge < 0.22;
            ctx.sound.combo(cleared * 2 + (clutch ? 2 : 0));
            ctx.juice.burst(heroX, ctx.h * 0.54, { count: clutch ? 14 : 8, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 220, size: 10 });
            ctx.juice.popWord(
              clutch ? 'CLUTCH!! ⚡' : hz.kind === 'boom' ? 'WHOOSH!' : 'HOP!',
              heroX,
              ctx.h * 0.40,
              clutch ? ctx.palette.yellow : ctx.palette.cyan,
              clutch ? 28 : 24
            );
            ctx.progress((cleared / p.goal) * 100);
            if (cleared >= p.goal) {
              done = true;
              won = true;
              ctx.sound.trumpetFanfare();
              ctx.juice.mangaFlash(3, ctx.palette.mint);
              ctx.juice.popWord('SHOW SAVED!! 🎩', w * 0.5, ctx.h * 0.44, ctx.palette.mint, 36);
              ctx.complete(true, 150);
            }
          }
          if (hz.xFrac < -0.14) hazards.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawBackstageHall(g, w, h, t);
        if (won) ctx.scenes.drawSpeedlines(g, w, h, 0.22, ctx.palette.mint);

        ctx.scenes.drawComicPill(
          g,
          won ? 'PROPS DELIVERED!! 🎩' : crashed ? 'BACKSTAGE WRECK!! 💥' : `DODGE: ${cleared} / ${p.goal}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : crashed ? ctx.palette.magenta : ctx.palette.yellow,
          crashed ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const floorY = h * 0.78;
        const heroX = w * HERO_X_FRAC;
        const jumpPx = jumpY * h * 1.15; // smooth parabolic vertical arc
        const heroY = floorY - 62 + jumpPx + duckBlend * 34;

        // Crisp ground contact shadow under Mikan
        const shadowScale = Math.max(0.45, 1 + jumpY * 2.2);
        g.save();
        g.fillStyle = 'rgba(12, 6, 24, 0.42)';
        g.beginPath();
        g.ellipse(heroX, floorY + 2, 42 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();

        const airStretch = jumpY < -0.02 ? Math.min(0.14, Math.abs(jumpVy) * 0.1) : 0;
        ctx.drawPuppet(g, 'calico', crashed ? 'shocked' : won ? 'hyped' : 'panic', heroX, heroY, Math.min(112, w * 0.25), {
          sy: (1 - duckBlend * 0.36) * (1 + airStretch),
          sx: (1 + duckBlend * 0.24) * (1 - airStretch * 0.6),
          rot: duckBlend * 0.16 + jumpVy * 0.08,
          sticker: true,
        });

        if (!crashed) {
          // Wobbling prop stack carried on Mikan's head — grows a 3rd prop as streak climbs!
          const wobble = Math.sin(t * 10) * (0.12 + cleared * 0.025);
          const duckTilt = duckBlend * 0.72;
          const hatX = heroX + Math.sin(t * 9) * 4 + duckBlend * 18;
          const hatY = heroY - 54 + duckBlend * 22;
          const chickX = heroX + Math.sin(t * 9 + 1) * 6 + duckBlend * 42;
          const chickY = heroY - 90 + duckBlend * 44;

          g.save();
          g.shadowColor = 'rgba(10, 6, 22, 0.55)';
          g.shadowBlur = 0;
          g.shadowOffsetX = 4;
          g.shadowOffsetY = 5;
          ctx.drawProp(g, 'topHat', hatX, hatY, 52, 46, wobble + duckTilt);
          ctx.drawProp(g, 'rubberChicken', chickX, chickY, 42, 54, -wobble + duckTilt * 1.15);
          if (cleared >= 2) {
            ctx.drawProp(g, 'trophy', chickX + Math.sin(t * 11) * 5, chickY - 34 + duckBlend * 14, 34, 36, wobble * 1.4 + duckTilt);
          }
          g.restore();
        } else {
          // Comedic flying prop explosion across the hallway!
          for (const sp of scatteredProps) {
            ctx.drawProp(g, sp.kind, sp.x, sp.y, 48, 46, sp.rot);
          }
        }

        for (const hz of hazards) {
          const hx = hz.xFrac * w;
          if (hz.kind === 'boom') {
            // Overhead boom pole + crisp shadowed boom mic
            g.save();
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 7;
            g.beginPath();
            g.moveTo(hx + 24, 0);
            g.lineTo(hx + 8, floorY - 116);
            g.stroke();
            g.strokeStyle = '#94A3B8';
            g.lineWidth = 3;
            g.stroke();
            g.shadowColor = 'rgba(10, 6, 22, 0.55)';
            g.shadowOffsetX = 5;
            g.shadowOffsetY = 6;
            ctx.drawProp(g, 'boomMic', hx, floorY - 104, 126, 62, Math.sin(t * 8) * 0.08);
            g.restore();
            ctx.scenes.drawCelText(g, '▼ DUCK', hx, floorY - 144, 13, ctx.palette.yellow);
          } else {
            // Rolling Studio Equipment Road-Case Crate on spinning caster wheels!
            g.save();
            g.fillStyle = 'rgba(12, 6, 24, 0.45)';
            g.beginPath();
            g.ellipse(hx, floorY + 3, 34, 8, 0, 0, Math.PI * 2);
            g.fill();
            // Wooden road case body with metal corner brackets
            g.fillStyle = '#C98A4B';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.beginPath();
            g.roundRect(hx - 28, floorY - 56, 56, 46, 6);
            g.fill();
            g.stroke();
            g.strokeStyle = '#7C4D1E';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(hx - 24, floorY - 52); g.lineTo(hx + 24, floorY - 14);
            g.moveTo(hx + 24, floorY - 52); g.lineTo(hx - 24, floorY - 14);
            g.stroke();
            ctx.scenes.drawCelText(g, 'PROPS', hx, floorY - 33, 10, '#FFF6E5');
            // Spinning caster wheels
            for (const wx of [hx - 18, hx + 18]) {
              g.fillStyle = '#334155';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 3;
              g.beginPath();
              g.arc(wx, floorY - 5, 7, 0, Math.PI * 2);
              g.fill();
              g.stroke();
            }
            g.restore();
            ctx.scenes.drawCelText(g, '▲ JUMP', hx, floorY - 72, 13, ctx.palette.cyan);
          }
        }

        if (!done) {
          ctx.scenes.drawComicPill(g, '▲ TAP TOP / SWIPE UP: JUMP', w * 0.5, 64, pose === 'jump' ? ctx.palette.mint : ctx.palette.cyan, ctx.palette.ink, 11);
          ctx.scenes.drawComicPill(g, '▼ TAP BOTTOM / SWIPE DN: DUCK', w * 0.5, h - 22, pose === 'duck' ? ctx.palette.mint : ctx.palette.yellow, ctx.palette.ink, 11);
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
