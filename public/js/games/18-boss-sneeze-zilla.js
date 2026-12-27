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
    const falling = [];
    const scoopColors = ['#FF85B3', '#7BF1A8', '#FFE066', '#72EFDD'];
    const keys = { left: false, right: false };

    let plugs = 0;
    const plugGoal = pCfg.plugGoal;
    const shakerSpring = ctx.spring(1, 340, 12);

    let cherryPhase = 0;
    let cherryDrop = null;

    function getP3Layout(h) {
      const sy = h * 0.75;
      const sc = Math.min(1, h / 560);
      const topScoopY = sy - 70 * sc;
      const cherryTargetY = topScoopY - 26 * sc;
      return { sy, sc, topScoopY, cherryTargetY };
    }

    function overallPct() {
      const p1 = (caught / scoopGoal) * 40;
      const p2 = (plugs / plugGoal) * 35;
      const p3 = won ? 25 : 0;
      return Math.min(100, Math.round(p1 + p2 + p3));
    }

    function tapAction(x) {
      if (done) return;
      if (phase === 1) {
        targetX = x;
      } else if (phase === 2) {
        plugs++;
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
      _debugState: () => ({ phase, falling, bowlX, caught, scoopGoal, plugs, plugGoal, cherryX: ctx.w * 0.5 + Math.sin(cherryPhase) * Math.min(140, ctx.w * 0.34), cherryDrop, done, won }),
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
        if (done) return;

        if (phase === 1) {
          if (keys.left) targetX -= 500 * dt;
          if (keys.right) targetX += 500 * dt;
          targetX = Math.max(w * 0.16, Math.min(w * 0.84, targetX));
          bowlX += (targetX - bowlX) * Math.min(1, dt * 18);

          spawnT -= dt;
          if (spawnT <= 0) {
            falling.push({
              x: w * (0.2 + rng() * 0.6),
              y: h * 0.14,
              vy: h * pCfg.scoopSpeedFrac,
              color: scoopColors[(caught + falling.length) % scoopColors.length],
            });
            spawnT = pCfg.spawnInterval;
          }
          const catchY = h * 0.64;
          for (let i = falling.length - 1; i >= 0; i--) {
            const f = falling[i];
            f.y += f.vy * dt;
            if (Math.abs(f.y - catchY) < 42 && Math.abs(f.x - bowlX) < 76) {
              falling.splice(i, 1);
              caught++;
              ctx.sound.combo(caught * 2);
              ctx.juice.burst(bowlX, catchY, { count: 12, shape: 'star', colors: [f.color, ctx.palette.yellow], speed: 230, size: 11 });
              ctx.juice.popWord('SCOOP!!', bowlX, catchY - 40, f.color, 26);
              ctx.progress(overallPct());
              if (caught >= scoopGoal) {
                phase = 2;
                falling.length = 0;
                ctx.sound.sneeze();
                ctx.juice.mangaFlash(2, ctx.palette.magenta);
                ctx.juice.popWord('PHASE 2: PLUG PEPPER!', w * 0.5, h * 0.36, ctx.palette.yellow, 30);
                break;
              }
            } else if (f.y > h + 40) {
              falling.splice(i, 1);
            }
          }
        } else if (phase === 3) {
          cherryPhase += pCfg.cherrySpeed * dt;
          if (cherryDrop) {
            cherryDrop.vy += 1400 * dt;
            cherryDrop.y += cherryDrop.vy * dt;
            const { cherryTargetY } = getP3Layout(h);
            if (cherryDrop.y >= cherryTargetY) {
              if (Math.abs(cherryDrop.x - w * 0.5) < 72) {
                cherryDrop.y = cherryTargetY;
                done = true;
                won = true;
                ctx.sound.airhorn();
                ctx.juice.mangaFlash(4, ctx.palette.yellow);
                ctx.juice.popWord('SUNDAE SUPREME!!', w * 0.5, h * 0.44, ctx.palette.mint, 38);
                ctx.progress(100);
                ctx.complete(true, 220);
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
          for (const f of falling) {
            g.fillStyle = f.color;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(f.x, f.y, 26, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = 'rgba(255,255,255,0.45)';
            g.beginPath();
            g.arc(f.x - 8, f.y - 8, 7, 0, Math.PI * 2);
            g.fill();
          }
          ctx.drawPuppet(g, 'shiba', 'hyped', bowlX, h * 0.81, Math.min(116, w * 0.26), { armWave: t * 12 });
          // Golden Sundae Bowl held cleanly above Banzai's head + caught pyramid scoops
          const bowlY = h * 0.64;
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
            g.arc(bowlX + ox, bowlY + oy, 19, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          g.fillStyle = ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.arc(bowlX, bowlY, 54, 0, Math.PI);
          g.closePath();
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, `PHASE 1: CATCH SCOOPS (${caught}/${scoopGoal})`, w * 0.5, h * 0.93, 16, ctx.palette.ink);
        } else if (phase === 2) {
          // Alfonso holding back a colossal sneeze on left!
          ctx.drawPuppet(g, 'alpaca', 'panic', w * 0.2, h * 0.56, Math.min(134, w * 0.3), {
            rot: Math.sin(t * 34) * 0.08,
            speech: 'AH-CHOOO!!',
            speechSide: 'right',
          });
          // Giant shaking Pepper Shaker + Cork sliding into nozzle!
          const ss = shakerSpring.v;
          const shakerX = w * 0.58 + Math.sin(t * 48) * 5;
          const shakerY = h * 0.58;
          ctx.drawProp(
            g,
            'pepperShaker',
            shakerX,
            shakerY,
            142 * (1 + (ss - 1) * 0.14),
            166 * (1 - (ss - 1) * 0.12),
            Math.sin(t * 28) * 0.14
          );

          // Cork sliding smoothly downward into the shaker cap as plugs progress!
          const plugRatio = Math.min(1, plugs / plugGoal);
          const corkStartY = shakerY - 146;
          const corkEndY = shakerY - 82;
          const corkY = corkStartY + (corkEndY - corkStartY) * plugRatio + (1 - ss) * 14;
          g.save();
          g.translate(shakerX, corkY);
          // Dashed downward push guide arrows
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
          // Tapered wooden cork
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
          // Cork top highlight & grain dots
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
          const { sy, sc, topScoopY, cherryTargetY } = getP3Layout(h);

          // Clean 3-2-1 Sundae Scoop Pyramid!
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

          // Golden Sundae Bowl in front of base scoops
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
            // Target landing halo seated right on top scoop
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
