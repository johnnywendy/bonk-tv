import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 46: SOLO DRUM FURY! ("SMASH DRUMS!")
 * 4 neon studio drumheads light up in wild syncopated beats!
 * Smash the glowing lit drumhead before the runaway drummer eats the cymbals!
 */
const scalingSpec = {
  id: 'animal-drums',
  control: 'drum-solo',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [4, 5, 6, 6, 7, 8, 8, 9, 10, 11]),
      doubleBeat: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.2;
  },
};

const DRUMS = [
  { label: 'BOOM', color: '#FF2E88' },
  { label: 'BAP', color: '#FFE033' },
  { label: 'TOM', color: '#1DE9E9' },
  { label: 'CRASH', color: '#2EE89E' },
];

export const animalDrums = {
  id: 'animal-drums',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let hits = 0;
    let litIdx = Math.floor(rng() * 4);
    let done = false;
    let won = false;
    const springs = DRUMS.map(() => ctx.spring(1, 360, 12));

    function getDrumPos(i, w, h) {
      const span = Math.min(w * 0.78, 460);
      const x = w * 0.5 - span * 0.5 + (i / 3) * span;
      const y = h * (i === 1 || i === 2 ? 0.64 : 0.72);
      return { x, y, r: Math.min(54, w * 0.115) };
    }

    function hitDrum(idx) {
      if (done) return;
      springs[idx].impulse(10);
      if (idx === litIdx) {
        hits++;
        ctx.sound.drumPad(idx);
        const pos = getDrumPos(idx, ctx.w, ctx.h);
        ctx.juice.burst(pos.x, pos.y, { count: 12, shape: 'note', colors: [DRUMS[idx].color, '#FFFFFF'], speed: 240, size: 12 });
        ctx.juice.popWord(DRUMS[idx].label + '!!', pos.x, pos.y - 36, DRUMS[idx].color, 26);
        ctx.progress((hits / p.goal) * 100);
        if (hits >= p.goal) {
          done = true;
          won = true;
          ctx.sound.gong();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.juice.popWord('DRUM GOD!! 🥁', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.yellow, 38);
          ctx.complete(true, 145);
        } else {
          let next = Math.floor(rng() * 4);
          if (!p.doubleBeat && next === litIdx) next = (next + 1) % 4;
          litIdx = next;
        }
      } else {
        ctx.sound.bonk();
        ctx.juice.punch(8, 6, 0.05, 9);
        ctx.juice.popWord('WRONG DRUM!', ctx.w * 0.5, ctx.h * 0.45, ctx.palette.magenta, 26);
      }
    }

    return {
      _debugState: () => ({ litIdx, drums: DRUMS.map((_, i) => getDrumPos(i, ctx.w, ctx.h)), hits, goal: p.goal, done, won }),
      onPointerDown(x, y) {
        if (done) return;
        for (let i = 0; i < 4; i++) {
          const pos = getDrumPos(i, ctx.w, ctx.h);
          if (Math.hypot(x - pos.x, y - pos.y) <= pos.r + 22) {
            hitDrum(i);
            return;
          }
        }
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3 };
        if (code in map) hitDrum(map[code]);
      },
      update(dt) { for (const sp of springs) sp.step(dt); },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawOrchestraPit(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'ENCORE SOLO!!' : `SMASH LIT DRUM: ${hits} / ${p.goal}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Wild Shiba Banzai thrashing behind the drum kit!
        ctx.drawPuppet(g, 'shiba', won ? 'hyped' : 'panic', w * 0.5, h * 0.36, Math.min(138, w * 0.3), {
          armWave: t * 28,
          bob: Math.abs(Math.sin(t * 16)) * -10,
        });

        for (let i = 0; i < 4; i++) {
          const pos = getDrumPos(i, w, h);
          const hot = !done && i === litIdx;
          const sp = springs[i].v;
          g.save();
          g.translate(pos.x, pos.y);
          g.scale(1 + (sp - 1) * 0.14, 1 - (sp - 1) * 0.1);
          if (hot) {
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 6;
            g.beginPath();
            g.arc(0, 0, pos.r + 10 + Math.sin(t * 18) * 4, 0, Math.PI * 2);
            g.stroke();
          }
          g.fillStyle = hot ? DRUMS[i].color : '#2A1D4B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath();
          g.arc(0, 0, pos.r, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, hot ? 'HIT!' : DRUMS[i].label, 0, 1, 15, hot ? ctx.palette.ink : ctx.palette.cream);
          g.restore();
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
