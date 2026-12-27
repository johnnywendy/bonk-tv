import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 42: BOING-BOOTS TEST! ("BOUNCE & GRAB!")
 * Rocco's prototype spring boots bounce automatically!
 * Steer Rocco left & right mid-air to smash floating golden ratings stars!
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
      g.translate(x, y);
      // Outer gleam halo
      g.fillStyle = 'rgba(255, 224, 51, 0.28)';
      g.beginPath();
      g.arc(0, 0, r * 1.25, 0, Math.PI * 2);
      g.fill();
      // Coin badge disk
      g.fillStyle = '#F59E0B';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      // Crisp 5-point star silhouette inside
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
      // Specular twinkle dot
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
        // Hovering studio boing-bumper hazards at LVL 5+!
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
        ctx.scenes.drawStuntArena(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'SPRING-BOOT CHAMPION!!' : `STEER MID-AIR! STARS: ${collected} / ${p.starGoal}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Gleaming Golden Star Badges!
        for (const st of stars) {
          if (st.got) continue;
          const sx = st.nx * w;
          const sy = st.ny * h + Math.sin(t * 6 + st.id) * 6;
          drawStarBadge(g, sx, sy, 23, Math.sin(t * 4 + st.id) * 0.18);
        }

        // Hovering Studio Boing-Bumper Hazards (LVL 5+)!
        for (const hz of hazards) {
          const hx = hz.nx * w;
          const hy = hz.ny * h + Math.cos(t * 5 + hz.id) * 5;
          g.save();
          g.translate(hx, hy);
          const sc = 1 + hz.hitFlash * 0.22;
          g.scale(sc, sc);
          // Bumper warning ring
          g.fillStyle = hz.hitFlash > 0 ? '#FFFFFF' : ctx.palette.magenta;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(0, 0, 26, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          // Inner studio hazard bullseye
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.arc(0, 0, 15, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '✕', 0, 1, 16, ctx.palette.ink);
          g.restore();
        }

        const rx = rxFrac * w;
        const ry = ryFrac * h;
        const floorY = h * 0.85;
        const heightNorm = Math.max(0, Math.min(1, (0.76 - ryFrac) / 0.58));

        // Responsive floor shadow directly below Rocco!
        g.save();
        const shScale = 1 - heightNorm * 0.55;
        g.fillStyle = 'rgba(10, 6, 22, 0.44)';
        g.beginPath();
        g.ellipse(rx, floorY, 44 * shScale, 10 * shScale, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Animated Spring-Boot Coil Compression!
        const spDelta = bounceSpring.v - 1;
        const nearFloorCompress = ryFrac > 0.66 ? (ryFrac - 0.66) / 0.10 : 0;
        const coilLen = Math.max(12, 34 - nearFloorCompress * 18 + (vyFrac < 0 ? 8 : 0));
        g.save();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 9;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        const drawCoil = () => {
          g.beginPath();
          g.moveTo(rx - 14, ry + 34);
          g.lineTo(rx + 14, ry + 34 + coilLen * 0.33);
          g.lineTo(rx - 14, ry + 34 + coilLen * 0.66);
          g.lineTo(rx + 14, ry + 34 + coilLen);
        };
        drawCoil();
        g.stroke();
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 4.5;
        drawCoil();
        g.stroke();
        // Spring sole pad
        g.fillStyle = ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(rx - 20, ry + 34 + coilLen - 2, 40, 10, 5);
        g.fill();
        g.stroke();
        g.restore();

        // Bouncing Rocco with juicy squash-stretch & crisp white sticker outline!
        const velStretch = Math.max(-0.14, Math.min(0.16, -vyFrac * 0.08));
        const sx = 1 - velStretch * 0.6 + nearFloorCompress * 0.22 - spDelta * 0.08;
        const sy = 1 + velStretch - nearFloorCompress * 0.20 + spDelta * 0.10;
        ctx.drawPuppet(g, 'goat', won ? 'hyped' : bumperCd > 0 ? 'shocked' : 'happy', rx, ry, 96, {
          rot: (targetXFrac - rxFrac) * 1.4,
          sx,
          sy,
          armWave: t * 18,
          sticker: true,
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
