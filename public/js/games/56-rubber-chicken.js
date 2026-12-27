import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 56: CHICKEN CHOIR! ("SQUEEZE NOTES!")
 * Weird Vaudeville Act! Squeeze the 4 pitched rubber chickens (DO-RE-MI-SOL)
 * matching the glowing falling musical notes before they miss the choir bar!
 */
const scalingSpec = {
  id: 'rubber-chicken',
  control: 'chicken-choir',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 4, 4, 4, 5, 5, 5, 6, 6, 6]),
      fallSpeedFrac: DS.lerpLvl(l, 0.44, 0.96),
      spawnInterval: DS.lerpLvl(l, 0.72, 0.28),
      hitWindowFrac: DS.lerpLvl(l, 0.16, 0.095),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.12 + (p.goal - 1) * p.spawnInterval + 0.58 / p.fallSpeedFrac;
  },
};

const PITCHES = [
  { name: 'DO', pitch: 0.85, col: '#FF2E88' },
  { name: 'RE', pitch: 1.0, col: '#FFE033' },
  { name: 'MI', pitch: 1.15, col: '#1DE9E9' },
  { name: 'SOL', pitch: 1.35, col: '#2EE89E' },
];

export const rubberChicken = {
  id: 'rubber-chicken',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let hits = 0;
    let spawned = 0;
    let spawnT = 0.12;
    let done = false;
    let won = false;
    const notes = [];
    const springs = PITCHES.map(() => ctx.spring(1, 340, 12));

    function laneX(i, w) {
      return w * (0.16 + i * 0.226);
    }

    function squeeze(lane) {
      if (done) return;
      springs[lane].impulse(10);
      ctx.sound.rubberChicken(PITCHES[lane].pitch);
      const strikeFrac = 0.72;
      for (let i = 0; i < notes.length; i++) {
        const nt = notes[i];
        if (!nt.hit && nt.lane === lane && Math.abs(nt.yFrac - strikeFrac) <= p.hitWindowFrac) {
          nt.hit = true;
          notes.splice(i, 1);
          hits++;
          ctx.juice.burst(laneX(lane, ctx.w), ctx.h * strikeFrac, { count: 12, shape: 'note', colors: [PITCHES[lane].col, '#FFFFFF'], speed: 220, size: 12 });
          ctx.juice.popWord('BWAAK!! ♪', laneX(lane, ctx.w), ctx.h * 0.56, PITCHES[lane].col, 26);
          ctx.progress((hits / p.goal) * 100);
          if (hits >= p.goal) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(3, ctx.palette.yellow);
            ctx.complete(true, 145);
          }
          return;
        }
      }
    }

    return {
      _debugState: () => ({ notes, strikeFrac: 0.72, hitWindowFrac: p.hitWindowFrac, hits, goal: p.goal, done, won }),
      onPointerDown(x) {
        if (done) return;
        const lane = Math.max(0, Math.min(3, Math.floor((x / Math.max(1, ctx.w)) * 4)));
        squeeze(lane);
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3 };
        if (code in map) squeeze(map[code]);
      },
      update(dt) {
        for (const s of springs) s.step(dt);
        if (done) return;
        spawnT -= dt;
        if (spawnT <= 0 && spawned < p.goal + 2) {
          spawned++;
          notes.push({ lane: Math.floor(rng() * 4), yFrac: 0.14, hit: false });
          spawnT = p.spawnInterval;
        }
        for (let i = notes.length - 1; i >= 0; i--) {
          notes[i].yFrac += p.fallSpeedFrac * dt;
          if (notes[i].yFrac > 0.96) notes.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawOrchestraPit(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'STANDING OVATION!! 🐔' : `SQUEEZE CHICKENS ON NOTES (${hits}/${p.goal})`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        const strikeY = h * 0.72;
        g.save();
        g.strokeStyle = ctx.palette.yellow;
        g.lineWidth = 4;
        g.setLineDash([10, 8]);
        g.beginPath(); g.moveTo(w * 0.06, strikeY); g.lineTo(w * 0.94, strikeY); g.stroke();
        g.setLineDash([]);
        g.restore();

        // Falling glowing music notes
        for (const nt of notes) {
          const nx = laneX(nt.lane, w);
          const ny = h * nt.yFrac;
          g.fillStyle = PITCHES[nt.lane].col;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(nx, ny, 22, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '♪', nx, ny + 1, 22, ctx.palette.ink);
        }

        // 4 Squeezable Rubber Chickens along bottom!
        for (let i = 0; i < 4; i++) {
          const cx = laneX(i, w);
          const sp = springs[i].v;
          ctx.drawProp(g, 'rubberChicken', cx, h * 0.82, 66 * (1 + (sp - 1) * 0.16), 92 * (1 - (sp - 1) * 0.14), 0);
          ctx.scenes.drawComicPill(g, PITCHES[i].name, cx, h - 18, PITCHES[i].col, ctx.palette.ink, 12, 0);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(hits >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
