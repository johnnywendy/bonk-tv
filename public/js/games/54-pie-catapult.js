import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 54: PIE IN THE FACE! ("SLING PIES!")
 * Tap popping smug hecklers to catapult whipped-cream pies right in their faces —
 * DON'T pie innocent studio cameramen!
 */
const scalingSpec = {
  id: 'pie-catapult',
  control: 'pie-aim',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7]),
      popDur: DS.lerpLvl(l, 1.5, 0.68),
      crewChance: l >= 3 ? DS.lerpLvl(l, 0.2, 0.36) : 0,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.24;
  },
};

export const pieCatapult = {
  id: 'pie-catapult',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const slots = [0, 1, 2, 3].map((i) => ({
      id: i,
      nx: 0.18 + i * 0.213,
      kind: 'none', // none | heckler | crew
      timer: 0,
    }));
    let pied = 0;
    let done = false;
    let won = false;
    const pies = [];

    function refreshPopups() {
      slots.forEach((s) => { s.kind = 'none'; s.timer = 0; });
      const idxs = [0, 1, 2, 3].sort(() => rng() - 0.5);
      slots[idxs[0]].kind = 'heckler';
      slots[idxs[0]].timer = p.popDur;
      if (rng() < p.crewChance) {
        slots[idxs[1]].kind = 'crew';
        slots[idxs[1]].timer = p.popDur;
      }
    }
    refreshPopups();

    function slingAt(slotIdx) {
      if (done || !slots[slotIdx]) return;
      const sl = slots[slotIdx];
      const tx = sl.nx * ctx.w;
      const ty = ctx.h * 0.48;
      pies.push({ x: tx, y: ty, life: 0.35 });
      if (sl.kind === 'heckler') {
        pied++;
        ctx.sound.pieSplat();
        ctx.sound.combo(pied * 2);
        ctx.juice.burst(tx, ty, { count: 16, shape: 'circle', colors: ['#FFFFFF', ctx.palette.cream, ctx.palette.yellow], speed: 260, size: 12 });
        ctx.juice.popWord('SPLAT!! 🥧', tx, ty - 34, ctx.palette.yellow, 30);
        ctx.progress((pied / p.goal) * 100);
        if (pied >= p.goal) {
          done = true;
          won = true;
          ctx.sound.rimshot();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.complete(true, 145);
        } else {
          refreshPopups();
        }
      } else if (sl.kind === 'crew') {
        done = true;
        won = false;
        ctx.sound.pieSplat();
        ctx.sound.bonk();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('PIED THE CREW!! 🎥', tx, ty - 24, ctx.palette.magenta, 30);
        ctx.complete(false, 0);
      } else {
        ctx.sound.pop(0.75);
      }
    }

    return {
      _debugState: () => ({ slots: slots.map((s) => ({ ...s, x: s.nx * ctx.w, y: ctx.h * 0.48 })), pied, goal: p.goal, done, won }),
      onPointerDown(x) {
        if (done) return;
        let best = 0;
        let bestD = Infinity;
        for (let i = 0; i < 4; i++) {
          const d = Math.abs(x - slots[i].nx * ctx.w);
          if (d < bestD) { bestD = d; best = i; }
        }
        slingAt(best);
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map) slingAt(map[code]);
      },
      update(dt) {
        for (let i = pies.length - 1; i >= 0; i--) {
          pies[i].life -= dt;
          if (pies[i].life <= 0) pies.splice(i, 1);
        }
        if (done) return;
        const hk = slots.find((s) => s.kind === 'heckler');
        if (hk) {
          hk.timer -= dt;
          if (hk.timer <= 0) refreshPopups();
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'SLAPSTICK GOLD!!' : done ? 'CAMERA COVERED IN CREAM!!' : `PIE HECKLERS: ${pied}/${p.goal} (SKIP CREW!)`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          13
        );

        // 4 Pop-up Comedy Booths!
        for (const sl of slots) {
          const sx = sl.nx * w;
          const sy = h * 0.52;
          if (sl.kind === 'heckler') {
            ctx.drawPuppet(g, 'owl', 'smug', sx, sy - 10, 108, { armWave: t * 14, label: 'PIE ME! 🥧' });
          } else if (sl.kind === 'crew') {
            ctx.drawPuppet(g, 'calico', 'happy', sx, sy - 10, 104, { label: '🎥 CREW!' });
          }
          g.fillStyle = '#3B185F';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(sx - 44, sy + 32, 88, 44, 10);
          g.fill();
          g.stroke();
        }

        for (const pi of pies) {
          ctx.drawProp(g, 'creamPie', pi.x, pi.y, 110, 88, pi.life * 4);
        }

        ctx.drawProp(g, 'creamPie', w * 0.5, h * 0.86, 86, 68, Math.sin(t * 6) * 0.08);
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(pied >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
