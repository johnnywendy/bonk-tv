import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 02 (STAGE 18): SNEEZE-ZILLA CONE! ("BOSS: SUNDAE!")
 * 3-Phase Illustrated Boss Showdown:
 *   Phase 1: Drag Banzai's sundae bowl to catch falling mega-scoops!
 *   Phase 2: Mash-tap the shaking Giant Pepper Shaker before Alfonso sneezes!
 *   Phase 3: Tap to drop the swinging Cherry right on top of the sundae!
 */
const scalingSpec = {
  id: 'boss-sneeze-zilla',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      scoopGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 5, 6]),
      spawnInterval: DS.lerpLvl(l, 0.64, 0.34),
      scoopSpeedFrac: DS.lerpLvl(l, 0.56, 0.98),
      plugGoal: DS.stepLvl(l, [4, 5, 6, 6, 7, 8, 8, 9, 10, 11]),
      cherrySpeed: DS.lerpLvl(l, 2.6, 5.4),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.scoopGoal * p.spawnInterval + 1.0 + p.plugGoal * 0.14 + 0.9;
  },
};

export const bossSneezeZilla = {
  id: 'boss-sneeze-zilla',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 1; // 1 | 2 | 3
    let done = false;
    let won = false;

    let bowlX = ctx.w * 0.5;
    let targetX = bowlX;
    let caught = 0;
    const scoopGoal = pCfg.scoopGoal;
    let spawnT = 0.18;
    let spawnIdx = 0;
    const falling = [];
    const peppers = [];
    const scoopColors = ['#FF85B3', '#7BF1A8', '#FFE066', '#72EFDD'];
    const keys = { left: false, right: false };
    const bowlSpring = ctx.spring(1, 340, 11);

    let plugs = 0;
    let plugProgress = 0;
    const plugGoal = pCfg.plugGoal;
    const shakerSpring = ctx.spring(1, 340, 12);

    let cherryPhase = 0;
    let cherryDrop = null;
    let perfectCherry = false;

    function getP3Layout(h) {
      const sy = h * 0.75;
      const sc = Math.min(1, h / 560);
      const topScoopY = sy - 70 * sc;
      const cherryTargetY = topScoopY - 26 * sc;
      return { sy, sc, topScoopY, cherryTargetY };
    }

    function overallPct() {
      const p1 = (caught / scoopGoal) * 40;
      const p2 = (Math.min(plugGoal, plugs) / plugGoal) * 35;
      const p3 = won ? 25 : 0;
      return Math.min(100, Math.round(p1 + p2 + p3));
    }

    function tapAction(x) {
      if (done) return;
      if (phase === 1) {
        targetX = x;
      } else if (phase === 2) {
        plugProgress = Math.min(plugGoal, plugProgress + 1);
        plugs = Math.ceil(plugProgress);
        shakerSpring.impulse(9);
        ctx.sound.slap();
        ctx.juice.hitstop(0.035);
        ctx.juice.punch(0, 8, 0.06, 10);
        ctx.juice.burst(ctx.w * 0.56, ctx.h * 0.44, { count: 12, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 250, size: 11 });
        ctx.juice.popWord(plugs >= plugGoal ? 'PLUGGED!!' : `BONK ${plugs}/${plugGoal}!`, ctx.w * 0.56 + (Math.random() - 0.5) * 70, ctx.h * 0.38, ctx.palette.yellow, 28);
        ctx.progress(overallPct());
        if (plugs >= plugGoal) {
          phase = 3;
          ctx.sound.boing();
          ctx.juice.mangaFlash(2, ctx.palette.cyan);
          ctx.juice.popWord('PHASE 3: CHERRY!!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 32);
        }
      } else if (phase === 3 && !cherryDrop) {
        const cx = ctx.w * 0.5 + Math.sin(cherryPhase) * Math.min(140, ctx.w * 0.34);
        cherryDrop = { x: cx, y: ctx.h * 0.24, vy: 120 };
        ctx.sound.pop(1.3);
      }
    }

    return {
      _debugState: () => ({ phase, falling, peppers, bowlX, caught, scoopGoal, plugs, plugGoal, cherryX: ctx.w * 0.5 + Math.sin(cherryPhase) * Math.min(140, ctx.w * 0.34), cherryDrop, done, won }),
      onPointerDown(x) { tapAction(x); },
      onPointerMove(x, _y, _dx, _dy, down) { if (down && phase === 1) targetX = x; },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
        if (code === 'Space' || code === 'Enter') tapAction(ctx.w * 0.5);
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
      },
      update(dt, _t, w, h) {
        shakerSpring.step(dt);
        bowlSpring.step(dt);
        if (done) return;

        if (phase === 1) {
          if (keys.left) targetX -= 500 * dt;
          if (keys.right) targetX += 500 * dt;
          targetX = Math.max(w * 0.16, Math.min(w * 0.84, targetX));
          bowlX += (targetX - bowlX) * Math.min(1, dt * 18);

          spawnT -= dt;
          if (spawnT <= 0) {
            spawnIdx++;
            const sx = w * (0.2 + rng() * 0.6);
            const golden = spawnIdx % 3 === 0;
            falling.push({
              x: sx,
              y: h * 0.14,
              vy: h * pCfg.scoopSpeedFrac * (golden ? 1.08 : 1),
              color: golden ? '#FFE033' : scoopColors[(caught + falling.length) % scoopColors.length],
              golden,
            });
            // LVL 5+: spawn an offset Spicy Peppercorn so players actively weave!
            if (ctx.difficulty >= 5 && spawnIdx % 2 === 0) {
              const px = sx > w * 0.5 ? Math.max(w * 0.18, sx - w * 0.32) : Math.min(w * 0.82, sx + w * 0.32);
              peppers.push({ x: px, y: h * 0.1, vy: h * pCfg.scoopSpeedFrac * 1.05 });
            }
            spawnT = pCfg.spawnInterval;
          }
          const catchY = h * 0.64;
          for (let i = peppers.length - 1; i >= 0; i--) {
            const pp = peppers[i];
            pp.y += pp.vy * dt;
            if (Math.abs(pp.y - catchY) < 34 && Math.abs(pp.x - bowlX) < 52) {
              peppers.splice(i, 1);
              caught = Math.max(0, caught - 1);
              bowlSpring.impulse(-8);
              ctx.sound.sneeze();
              ctx.juice.punch(0, 12, 0.08, 12);
              ctx.juice.burst(bowlX, catchY, { count: 14, shape: 'star', colors: [ctx.palette.magenta, '#FF6B35'], speed: 240, size: 11 });
              ctx.juice.popWord('SPICY!! 🌶️ -1', bowlX, catchY - 40, ctx.palette.magenta, 26);
              ctx.progress(overallPct());
            } else if (pp.y > h + 40) {
              peppers.splice(i, 1);
            }
          }
          for (let i = falling.length - 1; i >= 0; i--) {
            const f = falling[i];
            f.y += f.vy * dt;
            if (Math.abs(f.y - catchY) < 42 && Math.abs(f.x - bowlX) < 76) {
              falling.splice(i, 1);
              caught = Math.min(scoopGoal, caught + (f.golden ? 2 : 1));
              bowlSpring.impulse(f.golden ? 11 : 7);
              ctx.sound.combo(caught * 2);
              ctx.juice.burst(bowlX, catchY, { count: f.golden ? 18 : 12, shape: 'star', colors: [f.color, ctx.palette.yellow, '#FFFFFF'], speed: 250, size: 11 });
              ctx.juice.popWord(f.golden ? 'GOLDEN +2!! 🌟' : 'SCOOP!!', bowlX, catchY - 40, f.golden ? ctx.palette.yellow : f.color, f.golden ? 28 : 25);
              ctx.progress(overallPct());
              if (caught >= scoopGoal) {
                phase = 2;
                falling.length = 0;
                peppers.length = 0;
                ctx.sound.sneeze();
                ctx.juice.mangaFlash(2, ctx.palette.magenta);
                ctx.juice.popWord('PHASE 2: PLUG PEPPER!', w * 0.5, h * 0.36, ctx.palette.yellow, 30);
                break;
              }
            } else if (f.y > h + 40) {
              falling.splice(i, 1);
            }
          }
        } else if (phase === 2) {
          // Sneeze pressure pushes the cork back gently if player hesitates at LVL 6+!
          if (ctx.difficulty >= 6 && plugProgress > 0.25 && plugProgress < plugGoal) {
            plugProgress = Math.max(0.25, plugProgress - dt * 0.55);
            plugs = Math.floor(plugProgress);
          }
        } else if (phase === 3) {
          cherryPhase += pCfg.cherrySpeed * dt;
          if (cherryDrop) {
            cherryDrop.vy += 1400 * dt;
            cherryDrop.y += cherryDrop.vy * dt;
            const { cherryTargetY } = getP3Layout(h);
            if (cherryDrop.y >= cherryTargetY) {
              const dist = Math.abs(cherryDrop.x - w * 0.5);
              if (dist < 72) {
                cherryDrop.y = cherryTargetY;
                perfectCherry = dist < 26;
                done = true;
                won = true;
                ctx.sound.airhorn();
                ctx.juice.mangaFlash(4, perfectCherry ? ctx.palette.mint : ctx.palette.yellow);
                ctx.juice.burst(w * 0.5, cherryTargetY, { count: 28, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.magenta, ctx.palette.cyan, ctx.palette.mint], speed: 340, size: 13 });
                ctx.juice.popWord(perfectCherry ? 'BULLSEYE SUNDAE!! 🌟' : 'SUNDAE SUPREME!!', w * 0.5, h * 0.44, ctx.palette.mint, 36);
                ctx.progress(100);
                ctx.complete(true, perfectCherry ? 250 : 220);
              } else {
                // Bounce cherry back up so player gets another quick try if time permits!
                cherryDrop = null;
                ctx.sound.bonk();
                ctx.juice.popWord('RETRY!!', w * 0.5, h * 0.46, ctx.palette.magenta, 28);
              }
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawIceCreamParlor(g, w, h, t);

        // Boss Progress Bar
        const hpW = Math.min(340, w - 36);
        const hpX = (w - hpW) / 2;
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(hpX, 14, hpW, 28, 12);
        g.fill();
        g.stroke();
        const pct = overallPct();
        g.fillStyle = won ? ctx.palette.mint : ctx.palette.cyan;
        g.beginPath();
        g.roundRect(hpX + 4, 18, (hpW - 8) * (pct / 100), 20, 8);
        g.fill();
        ctx.scenes.drawCelText(g, `SNEEZE-ZILLA • PHASE ${phase}/3`, w * 0.5, 29, 13, ctx.palette.cream);

        if (phase === 1) {
          for (const pp of peppers) {
            // Spiky flame hazard halo + drawn curved red chili pepper!
            g.save();
            g.translate(pp.x, pp.y);
            g.fillStyle = 'rgba(255, 46, 84, 0.28)';
            g.beginPath(); g.arc(0, 0, 26, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#EF4444';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath();
            g.moveTo(-12, -8);
            g.quadraticCurveTo(10, -14, 16, 12);
            g.quadraticCurveTo(-2, 16, -12, -8);
            g.closePath();
            g.fill(); g.stroke();
            g.strokeStyle = '#22C55E';
            g.lineWidth = 4;
            g.beginPath(); g.moveTo(-12, -8); g.lineTo(-17, -15); g.stroke();
            ctx.scenes.drawCelText(g, '✕', 2, 2, 13, '#FFE033');
            g.restore();
          }
          for (const f of falling) {
            const sr = f.golden ? 28 : 25;
            g.save();
            g.translate(f.x, f.y);
            g.fillStyle = f.color;
            g.strokeStyle = f.golden ? ctx.palette.magenta : ctx.palette.ink;
            g.lineWidth = f.golden ? 4.5 : 4;
            g.beginPath();
            g.arc(0, 0, sr, 0, Math.PI * 2);
            g.fill(); g.stroke();
            // Scalloped ice-cream ruffle rim at base of scoop!
            g.fillStyle = f.color;
            for (const rx of [-sr * 0.55, 0, sr * 0.55]) {
              g.beginPath(); g.arc(rx, sr * 0.55, sr * 0.34, 0, Math.PI * 2); g.fill();
            }
            g.fillStyle = 'rgba(255,255,255,0.45)';
            g.beginPath(); g.arc(-8, -8, 7, 0, Math.PI * 2); g.fill();
            if (f.golden) ctx.scenes.drawCelText(g, '×2', 0, 2, 15, ctx.palette.ink);
            g.restore();
          }
          ctx.drawPuppet(g, 'shiba', 'hyped', bowlX, h * 0.81, Math.min(116, w * 0.26), { armWave: t * 12 });
          const bowlY = h * 0.64;
          const bs = bowlSpring.v;
          g.save();
          g.translate(bowlX, bowlY);
          g.scale(1 + (bs - 1) * 0.14, 1 - (bs - 1) * 0.12);
          const pyramidSlots = [
            [-24, -10], [0, -12], [24, -10],
            [-13, -32], [13, -32],
            [0, -52],
          ];
          for (let i = 0; i < Math.min(caught, pyramidSlots.length); i++) {
            const [ox, oy] = pyramidSlots[i];
            g.fillStyle = scoopColors[i % scoopColors.length];
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(ox, oy, 19, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.arc(0, 0, 54, 0, Math.PI);
          g.closePath();
          g.fill();
          g.stroke();
          g.restore();
          ctx.scenes.drawCelText(
            g,
            ctx.difficulty >= 5 ? `CATCH SCOOPS (${caught}/${scoopGoal}) • DODGE CHILIS!` : `PHASE 1: CATCH SCOOPS (${caught}/${scoopGoal})`,
            w * 0.5,
            h * 0.93,
            15,
            ctx.palette.ink
          );
        } else if (phase === 2) {
          // Alfonso holding back a colossal sneeze on left (speech cleanly above head so it never overlaps cork!)
          const sneezeSwell = 1 + (1 - Math.min(1, plugs / plugGoal)) * 0.16;
          ctx.drawPuppet(g, 'alpaca', 'panic', w * 0.22, h * 0.58, Math.min(126, w * 0.28) * sneezeSwell, {
            rot: Math.sin(t * 34) * 0.08,
          });
          ctx.scenes.drawComicPill(g, ctx.difficulty >= 6 ? 'HOLDING IT!!' : 'AH-CHOOO!!', w * 0.24, h * 0.34, ctx.palette.cream, ctx.palette.ink, 12);

          // Giant shaking Pepper Shaker + drifting pepper cloud + Cork sliding into nozzle!
          const ss = shakerSpring.v;
          const shakerX = w * 0.64 + Math.sin(t * 48) * 5;
          const shakerY = h * 0.58;
          const plugRatio = Math.min(1, plugProgress / plugGoal);
          // Visible sneezing pepper-dust puffs drifting from shaker toward Alfonso!
          if (plugRatio < 0.95) {
            g.save();
            for (let k = 0; k < 4; k++) {
              const u = (t * 1.6 + k * 0.25) % 1;
              const px = shakerX - 18 - u * (shakerX - w * 0.3);
              const py = shakerY - 70 + Math.sin(u * 8 + k) * 16;
              g.fillStyle = `rgba(92, 64, 51, ${((1 - u) * 0.55 * (1 - plugRatio)).toFixed(2)})`;
              g.beginPath();
              g.arc(px, py, 6 + u * 10, 0, Math.PI * 2);
              g.fill();
            }
            g.restore();
          }

          ctx.drawProp(
            g,
            'pepperShaker',
            shakerX,
            shakerY,
            136 * (1 + (ss - 1) * 0.14),
            160 * (1 - (ss - 1) * 0.12),
            Math.sin(t * 28) * 0.14
          );

          const corkStartY = shakerY - 142;
          const corkEndY = shakerY - 78;
          const corkY = corkStartY + (corkEndY - corkStartY) * plugRatio + (1 - ss) * 14;
          g.save();
          g.translate(shakerX, corkY);
          if (plugRatio < 1) {
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 3.5;
            g.setLineDash([6, 6]);
            g.beginPath();
            g.moveTo(0, 22);
            g.lineTo(0, Math.max(24, corkEndY - corkY + 8));
            g.stroke();
            g.setLineDash([]);
          }
          g.fillStyle = '#D99B52';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.moveTo(-26, -20);
          g.lineTo(26, -20);
          g.lineTo(19, 20);
          g.lineTo(-19, 20);
          g.closePath();
          g.fill();
          g.stroke();
          g.fillStyle = '#F0C07C';
          g.beginPath();
          g.ellipse(0, -20, 26, 7, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '⬇ PLUG!', 0, -38, 13, ctx.palette.yellow);
          g.restore();

          ctx.scenes.drawComicPill(g, `TAP TO PLUG PEPPER! (${plugs}/${plugGoal})`, w * 0.5, h * 0.88, ctx.palette.yellow, ctx.palette.ink, 16);
        } else {
          // Giant Completed Sundae Pyramid waiting for the Cherry!
          const sx = w * 0.5;
          const { sy, sc, cherryTargetY } = getP3Layout(h);

          const towerScoops = [
            { ox: -34 * sc, oy: -12 * sc, r: 27 * sc, col: scoopColors[0] },
            { ox: 34 * sc, oy: -12 * sc, r: 27 * sc, col: scoopColors[1] },
            { ox: 0, oy: -16 * sc, r: 28 * sc, col: scoopColors[2] },
            { ox: -18 * sc, oy: -42 * sc, r: 25 * sc, col: scoopColors[3] },
            { ox: 18 * sc, oy: -42 * sc, r: 25 * sc, col: scoopColors[0] },
            { ox: 0, oy: -70 * sc, r: 25 * sc, col: scoopColors[1] },
          ];
          for (const sp of towerScoops) {
            g.fillStyle = sp.col;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4.5;
            g.beginPath();
            g.arc(sx + sp.ox, sy + sp.oy, sp.r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = 'rgba(255,255,255,0.4)';
            g.beginPath();
            g.arc(sx + sp.ox - sp.r * 0.3, sy + sp.oy - sp.r * 0.3, sp.r * 0.24, 0, Math.PI * 2);
            g.fill();
          }

          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath();
          g.arc(sx, sy, 74 * sc, 0, Math.PI);
          g.closePath();
          g.fill();
          g.stroke();

          const swingX = sx + Math.sin(cherryPhase) * Math.min(140, w * 0.34);
          const activeX = cherryDrop ? cherryDrop.x : swingX;
          const aligned = Math.abs(activeX - sx) < 72;

          // Chrome Parlor Sliding Rail + Dessert Tongs holding the cherry (so it never floats in empty air!)
          g.save();
          const railY = 58;
          g.strokeStyle = '#94A3B8';
          g.lineWidth = 6;
          g.beginPath(); g.moveTo(24, railY); g.lineTo(w - 24, railY); g.stroke();
          // Sliding trolley & dessert claw prongs
          const craneX = cherryDrop ? cherryDrop.x : swingX;
          const clawSpread = cherryDrop ? 28 : 14;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 6;
          g.beginPath(); g.moveTo(craneX, railY); g.lineTo(craneX, h * 0.24 - 22); g.stroke();
          g.fillStyle = aligned ? ctx.palette.mint : '#FFE033';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.roundRect(craneX - 18, railY - 10, 36, 20, 6); g.fill(); g.stroke();
          // Curved claw tongs
          g.strokeStyle = '#E2E8F0';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(craneX - 4, h * 0.24 - 22); g.lineTo(craneX - clawSpread, h * 0.24 - 4);
          g.moveTo(craneX + 4, h * 0.24 - 22); g.lineTo(craneX + clawSpread, h * 0.24 - 4);
          g.stroke();
          g.restore();

          // Dashed vertical cherry aim guide + target bullseye right above top scoop!
          if (!won) {
            g.save();
            g.strokeStyle = aligned ? ctx.palette.mint : 'rgba(255, 224, 51, 0.85)';
            g.lineWidth = aligned ? 4.5 : 3;
            g.setLineDash([8, 7]);
            g.beginPath();
            g.moveTo(activeX, (cherryDrop ? cherryDrop.y : h * 0.24) + 24);
            g.lineTo(activeX, cherryTargetY);
            g.stroke();
            g.setLineDash([]);
            g.strokeStyle = aligned ? ctx.palette.mint : ctx.palette.yellow;
            g.lineWidth = aligned ? 5 : 3.5;
            g.beginPath();
            g.arc(sx, cherryTargetY, 24 * sc + Math.sin(t * 10) * 3, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }

          if (won) {
            ctx.drawProp(g, 'cherry', sx, cherryTargetY, 56 * sc, 56 * sc, 0);
            ctx.drawPuppet(g, 'alpaca', 'happy', w * 0.18, h * 0.64, 120, { armWave: t * 14 });
          } else if (cherryDrop) {
            ctx.drawProp(g, 'cherry', cherryDrop.x, cherryDrop.y, 56 * sc, 56 * sc, t * 8);
          } else {
            ctx.drawProp(g, 'cherry', swingX, h * 0.24, 56 * sc, 56 * sc, Math.sin(cherryPhase) * 0.2);
          }
          if (!won) {
            ctx.scenes.drawComicPill(
              g,
              aligned ? '🍒 DROP NOW!! 🍒' : 'TAP TO LAND THE CHERRY!!',
              w * 0.5,
              h * 0.9,
              aligned ? ctx.palette.mint : ctx.palette.yellow,
              ctx.palette.ink,
              16
            );
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
