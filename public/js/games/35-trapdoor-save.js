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
      gremlinChance: DS.lerpLvl(l, 0.30, 0.44),
      latchHoldSec: DS.lerpLvl(l, 1.55, 0.88),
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
      { id: 0, nx: 0.34, open: true, latchT: 0 },
      { id: 1, nx: 0.66, open: true, latchT: 0 },
    ];
    const castPool = ['alpaca', 'capybara', 'shiba', 'cockatoo', 'goat', 'hippo', 'owl'];
    const walkers = [];
    const falling = [];
    let spawnedCount = 0;
    let gremlinSpawned = false;
    let saved = 0;
    let spawnT = 0.14;
    let done = false;
    let won = false;

    function spawnWalker() {
      spawnedCount++;
      // Ensure gremlins genuinely appear even at LVL 1-2 (no AFK auto-win!)
      let isGremlin = rng() < p.gremlinChance;
      if (spawnedCount === 2 && !gremlinSpawned) isGremlin = true;
      if (isGremlin) gremlinSpawned = true;
      walkers.push({
        xFrac: -0.06,
        isGremlin,
        castId: castPool[Math.floor(rng() * castPool.length)],
        passedTrap: [false, false],
      });
    }

    function toggleTrap(idx) {
      if (done || !traps[idx]) return;
      const tr = traps[idx];
      tr.open = !tr.open;
      tr.latchT = tr.open ? 0 : p.latchHoldSec;
      ctx.sound.pop(tr.open ? 0.85 : 1.35);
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
        // Always animate already-falling stars/gremlins tumbling down into the dark pit!
        for (let i = falling.length - 1; i >= 0; i--) {
          const fl = falling[i];
          fl.fallVy += 980 * dt;
          fl.fallY += fl.fallVy * dt;
          fl.fallRot += fl.fallSpin * dt;
          if (fl.fallY > 260) falling.splice(i, 1);
        }

        if (done) return;

        // Spring-loaded trapdoors auto-reopen after a beat so player must actively time latches!
        for (const tr of traps) {
          if (!tr.open) {
            tr.latchT -= dt;
            if (tr.latchT <= 0) {
              tr.open = true;
              tr.latchT = 0;
              ctx.sound.pop(0.75);
            }
          }
        }

        spawnT -= dt;
        if (spawnT <= 0) {
          spawnWalker();
          spawnT = p.spawnInterval;
        }

        for (let i = walkers.length - 1; i >= 0; i--) {
          const wk = walkers[i];
          wk.xFrac += p.walkSpeedFrac * dt;
          let fell = false;
          for (let tIdx = 0; tIdx < traps.length; tIdx++) {
            const tr = traps[tIdx];
            if (!wk.passedTrap[tIdx] && Math.abs(wk.xFrac - tr.nx) < 0.045) {
              wk.passedTrap[tIdx] = true;
              if (tr.open) {
                fell = true;
                falling.push({
                  xFrac: tr.nx,
                  isGremlin: wk.isGremlin,
                  castId: wk.castId,
                  fallY: 4,
                  fallVy: 110,
                  fallRot: 0,
                  fallSpin: (rng() > 0.5 ? 1 : -1) * 9.5,
                });
                walkers.splice(i, 1);
                if (wk.isGremlin) {
                  saved++;
                  ctx.sound.combo(saved * 2);
                  ctx.juice.popWord('BYE GREMLIN!!', tr.nx * w, ctx.h * 0.65, ctx.palette.mint, 24);
                  ctx.progress((saved / p.goal) * 100);
                  if (saved >= p.goal) {
                    done = true; won = true;
                    ctx.sound.trumpetFanfare();
                    ctx.juice.mangaFlash(3, ctx.palette.mint);
                    ctx.complete(true, 145);
                    return;
                  }
                } else {
                  done = true; won = false;
                  ctx.sound.bonk();
                  ctx.juice.mangaFlash(2, ctx.palette.magenta);
                  ctx.juice.popWord('STAR FELL IN!!', tr.nx * w, ctx.h * 0.62, ctx.palette.magenta, 32);
                  ctx.complete(false, 0);
                  return;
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
                  return;
                }
              }
            }
          }
          if (!fell && wk.xFrac > 1.08) {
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

        const floorY = h * 0.74;
        const halfPit = Math.min(42, Math.max(30, w * 0.098));
        const pitW = halfPit * 2;
        // Draw dark abyss pit openings first so falling characters tumble into them
        for (const tr of traps) {
          const tx = tr.nx * w;
          if (tr.open) {
            g.save();
            const pitGrad = g.createLinearGradient(tx, floorY - 6, tx, h);
            pitGrad.addColorStop(0, '#07040F');
            pitGrad.addColorStop(1, '#1A0F2E');
            g.fillStyle = pitGrad;
            g.fillRect(tx - halfPit, floorY - 6, pitW, h - floorY + 10);
            // Open trapdoor flaps angled down
            g.fillStyle = '#5C3A21';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.fillRect(tx - halfPit - 8, floorY - 4, 10, 32);
            g.strokeRect(tx - halfPit - 8, floorY - 4, 10, 32);
            g.fillRect(tx + halfPit - 2, floorY - 4, 10, 32);
            g.strokeRect(tx + halfPit - 2, floorY - 4, 10, 32);
            g.restore();
          }
        }

        // Falling walkers tumbling visibly into the dark pit with cartoon speedlines!
        for (const fl of falling) {
          const wx = fl.xFrac * w;
          const wy = floorY - 30 + fl.fallY;
          const shrink = Math.max(0.45, 1 - fl.fallY / 260);
          g.save();
          g.strokeStyle = fl.isGremlin ? ctx.palette.mint : ctx.palette.magenta;
          g.lineWidth = 3;
          g.lineCap = 'round';
          for (const ox of [-26, 0, 26]) {
            g.beginPath();
            g.moveTo(wx + ox, wy - 56);
            g.lineTo(wx + ox, wy - 20);
            g.stroke();
          }
          if (fl.isGremlin) {
            ctx.drawProp(g, 'tvGremlin', wx, wy, 74 * shrink, 74 * shrink, fl.fallRot);
          } else {
            ctx.drawPuppet(g, fl.castId, 'shocked', wx, wy, 92 * shrink, {
              rot: fl.fallRot,
              armWave: t * 24,
              sticker: true,
            });
          }
          g.restore();
        }

        // Interactive Trapdoor slats, timer bar & chunky floor stage-switch buttons!
        for (const tr of traps) {
          const tx = tr.nx * w;
          g.save();
          if (tr.open) {
            g.strokeStyle = ctx.palette.magenta;
            g.lineWidth = 4;
            g.strokeRect(tx - halfPit, floorY - 6, pitW, 20);
          } else {
            const frac = Math.max(0, Math.min(1, tr.latchT / p.latchHoldSec));
            const warn = frac < 0.3;
            g.fillStyle = warn ? ctx.palette.yellow : ctx.palette.mint;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.fillRect(tx - halfPit, floorY - 6, pitW, 16);
            g.strokeRect(tx - halfPit, floorY - 6, pitW, 16);
            // Wood slat divider lines on closed door
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(tx, floorY - 6); g.lineTo(tx, floorY + 10);
            g.stroke();
            // Spring latch countdown strip
            g.fillStyle = ctx.palette.plum950;
            g.fillRect(tx - halfPit + 4, floorY + 13, pitW - 8, 7);
            g.fillStyle = warn ? ctx.palette.magenta : ctx.palette.cyan;
            g.fillRect(tx - halfPit + 5, floorY + 14, (pitW - 10) * frac, 5);
          }
          // Chunky tactile stage switch button beneath each trapdoor!
          const bw = Math.min(104, w * 0.28);
          const by = h - 46;
          g.fillStyle = ctx.palette.ink;
          g.beginPath(); g.roundRect(tx - bw / 2 + 3, by + 3, bw, 36, 10); g.fill();
          g.fillStyle = tr.open ? ctx.palette.magenta : ctx.palette.mint;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.roundRect(tx - bw / 2, by, bw, 36, 10); g.fill(); g.stroke();
          ctx.scenes.drawCelText(g, tr.open ? 'TAP: SHUT' : 'SHUT ✔', tx, by + 19, 12, tr.open ? ctx.palette.cream : ctx.palette.ink);
          g.restore();
        }

        // Marching Cast Stars (gold ✔ SAVE halo) vs TV Gremlins (red ▼ DROP! villain aura)!
        for (const wk of walkers) {
          if (wk.fallen) continue;
          const wx = wk.xFrac * w;
          const wy = floorY - 52 - Math.abs(Math.sin(t * 11 + wx * 0.02)) * 8;
          if (wk.isGremlin) {
            g.save();
            g.fillStyle = 'rgba(255, 46, 136, 0.30)';
            g.strokeStyle = '#FF2E88';
            g.lineWidth = 3;
            g.beginPath();
            g.arc(wx, wy, 44 + Math.sin(t * 16) * 3, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
            ctx.drawProp(g, 'tvGremlin', wx, wy, 78, 78, Math.sin(t * 12) * 0.14);
            ctx.scenes.drawCelText(g, '▼ DROP!', wx, wy - 50, 12, '#FF2E88');
          } else {
            g.save();
            g.fillStyle = 'rgba(46, 232, 158, 0.24)';
            g.strokeStyle = '#FFE033';
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(wx, wy, 48, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
            ctx.drawPuppet(g, wk.castId, 'happy', wx, wy, 94, {
              armWave: t * 10,
              sticker: true,
            });
            ctx.scenes.drawCelText(g, '✔ SAVE', wx, wy - 54, 12, '#2EE89E');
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
