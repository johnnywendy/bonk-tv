import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 35: TRAPDOOR TROUBLE! ("SHUT TRAPS!")
 * Stage trapdoors flash open beneath marching cast stars!
 * Tap glowing open trapdoors SHUT to rescue castmates — let TV Gremlins fall right through!
 */
const scalingSpec = {
  id: 'trapdoor-save',
  control: 'trap-close',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 3, 4, 4, 4, 5, 5]),
      walkSpeedFrac: DS.lerpLvl(l, 0.34, 0.80),
      spawnInterval: DS.lerpLvl(l, 0.82, 0.31),
      gremlinChance: l >= 3 ? DS.lerpLvl(l, 0.22, 0.38) : 0,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.2 + p.goal * p.spawnInterval;
  },
};

export const trapdoorSave = {
  id: 'trapdoor-save',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const traps = [
      { id: 0, nx: 0.34, open: true },
      { id: 1, nx: 0.66, open: true },
    ];
    const castPool = ['alpaca', 'capybara', 'shiba', 'cockatoo', 'goat', 'hippo'];
    const walkers = [];
    let saved = 0;
    let spawnT = 0.14;
    let done = false;
    let won = false;

    function spawnWalker() {
      const isGremlin = rng() < p.gremlinChance;
      walkers.push({
        xFrac: -0.06,
        isGremlin,
        castId: castPool[Math.floor(rng() * castPool.length)],
        passedTrap: [false, false],
        fallen: false,
      });
    }

    function toggleTrap(idx) {
      if (done || !traps[idx]) return;
      traps[idx].open = !traps[idx].open;
      ctx.sound.pop(traps[idx].open ? 0.85 : 1.35);
      ctx.juice.punch(0, 5, 0.03, 5);
    }

    return {
      _debugState: () => ({ traps, walkers, saved, goal: p.goal, done, won }),
      onPointerDown(x) {
        if (done) return;
        const idx = x < ctx.w * 0.5 ? 0 : 1;
        toggleTrap(idx);
      },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA' || code === 'Digit1') toggleTrap(0);
        if (code === 'ArrowRight' || code === 'KeyD' || code === 'Digit2') toggleTrap(1);
      },
      update(dt, _t, w) {
        if (done) return;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnWalker();
          spawnT = p.spawnInterval;
        }
        for (let i = walkers.length - 1; i >= 0; i--) {
          const wk = walkers[i];
          wk.xFrac += p.walkSpeedFrac * dt;
          for (let tIdx = 0; tIdx < traps.length; tIdx++) {
            const tr = traps[tIdx];
            if (!wk.passedTrap[tIdx] && Math.abs(wk.xFrac - tr.nx) < 0.045) {
              wk.passedTrap[tIdx] = true;
              if (tr.open) {
                if (wk.isGremlin) {
                  walkers.splice(i, 1);
                  saved++;
                  ctx.sound.combo(saved * 2);
                  ctx.juice.popWord('BYE GREMLIN!!', tr.nx * w, ctx.h * 0.65, ctx.palette.mint, 24);
                  ctx.progress((saved / p.goal) * 100);
                  if (saved >= p.goal) {
                    done = true; won = true;
                    ctx.sound.trumpetFanfare();
                    ctx.juice.mangaFlash(3, ctx.palette.mint);
                    ctx.complete(true, 145);
                  }
                } else {
                  done = true; won = false;
                  ctx.sound.bonk();
                  ctx.juice.mangaFlash(2, ctx.palette.magenta);
                  ctx.juice.popWord('STAR FELL IN!!', tr.nx * w, ctx.h * 0.62, ctx.palette.magenta, 32);
                  ctx.complete(false, 0);
                }
                break;
              } else if (!wk.isGremlin && tIdx === 1) {
                saved++;
                ctx.sound.combo(saved * 2);
                ctx.juice.popWord('SAFE!!', tr.nx * w, ctx.h * 0.56, ctx.palette.mint, 26);
                ctx.progress((saved / p.goal) * 100);
                if (saved >= p.goal) {
                  done = true; won = true;
                  ctx.sound.trumpetFanfare();
                  ctx.juice.mangaFlash(3, ctx.palette.mint);
                  ctx.complete(true, 145);
                }
              }
            }
          }
          if (wk.xFrac > 1.08) {
            if (wk.isGremlin) {
              done = true; won = false;
              ctx.sound.bonk();
              ctx.juice.popWord('GREMLIN ON STAGE!!', w * 0.78, ctx.h * 0.58, ctx.palette.magenta, 28);
              ctx.complete(false, 0);
              return;
            }
            walkers.splice(i, 1);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'STAGE SECURE!!' : done ? 'TRAPDOOR MISHAP!!' : `SAVE STARS / DROP GREMLINS (${saved}/${p.goal})`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          13
        );

        const floorY = h * 0.78;
        // Draw 2 interactive trapdoors in the stage floor!
        for (const tr of traps) {
          const tx = tr.nx * w;
          g.save();
          if (tr.open) {
            g.fillStyle = '#0D0817';
            g.strokeStyle = ctx.palette.magenta;
            g.lineWidth = 4.5;
            g.fillRect(tx - 46, floorY - 6, 92, 24);
            g.strokeRect(tx - 46, floorY - 6, 92, 24);
            ctx.scenes.drawCelText(g, 'OPEN! TAP', tx, floorY + 34, 13, ctx.palette.magenta);
          } else {
            g.fillStyle = ctx.palette.mint;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4.5;
            g.fillRect(tx - 46, floorY - 6, 92, 16);
            g.strokeRect(tx - 46, floorY - 6, 92, 16);
            ctx.scenes.drawCelText(g, 'SHUT ✔', tx, floorY + 34, 13, ctx.palette.mint);
          }
          g.restore();
        }

        // Marching Cast Stars & TV Gremlins!
        for (const wk of walkers) {
          const wx = wk.xFrac * w;
          const wy = floorY - 52 - Math.abs(Math.sin(t * 11 + wx * 0.02)) * 8;
          if (wk.isGremlin) {
            ctx.drawProp(g, 'tvGremlin', wx, wy, 78, 78, Math.sin(t * 12) * 0.14);
          } else {
            ctx.drawPuppet(g, wk.castId, 'happy', wx, wy, 96, { armWave: t * 10 });
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(saved >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
