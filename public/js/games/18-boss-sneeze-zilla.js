import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * BOSS 02 (STAGE 18): SNEEZE-ZILLA CONE! ("BOSS: SUNDAE!")
 * Perspective: Dollhouse Cutaway — 1950s Retro Soda-Fountain Parlor Cutaway!
 *   Phase 1: Drag Banzai's fluted sundae goblet behind the marble counter to catch scoops & dodge chilis!
 *   Phase 2: Mash-tap to hammer the giant cork into the rattling pepper shaker before Alfonso sneezes!
 *   Phase 3: Drop the swinging cherry from the overhead chrome gantry tongs onto the sundae pyramid!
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
      const sy = h * 0.74;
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
        ctx.juice.burst(ctx.w * 0.64, ctx.h * 0.44, { count: 12, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 250, size: 11 });
        ctx.juice.popWord(plugs >= plugGoal ? 'PLUGGED!!' : `BONK ${plugs}/${plugGoal}!`, ctx.w * 0.64 + (Math.random() - 0.5) * 60, ctx.h * 0.36, ctx.palette.yellow, 26);
        ctx.progress(overallPct());
        if (plugs >= plugGoal) {
          phase = 3;
          ctx.sound.boing();
          ctx.juice.mangaFlash(2, ctx.palette.cyan);
          ctx.juice.popWord('PHASE 3: CHERRY!!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 32);
        }
      } else if (phase === 3 && !cherryDrop) {
        const cx = ctx.w * 0.5 + Math.sin(cherryPhase) * Math.min(140, ctx.w * 0.34);
        cherryDrop = { x: cx, y: ctx.h * 0.25, vy: 120 };
        ctx.sound.pop(1.3);
      }
    }

    function drawParlorCutaway(g, w, h, t) {
      const counterTopY = h * 0.68;
      // Warm pastel vintage ice-cream parlor interior wallpaper
      const bg = g.createLinearGradient(0, 0, 0, counterTopY);
      bg.addColorStop(0, '#FFF1E6');
      bg.addColorStop(0.55, '#FDE2E4');
      bg.addColorStop(1, '#FAD2E1');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, counterTopY + 8);

      // Vertical retro candy-stripe parlor wallpaper bands
      g.fillStyle = 'rgba(255, 133, 179, 0.16)';
      for (let sx = 18; sx < w - 18; sx += 36) {
        g.fillRect(sx, 72, 16, counterTopY - 72);
      }

      // Mint tiled backsplash dado strip behind counter
      const dadoY = counterTopY - 96;
      g.fillStyle = '#D8F3DC';
      g.fillRect(14, dadoY, w - 28, 98);
      g.strokeStyle = 'rgba(45, 106, 79, 0.22)';
      g.lineWidth = 1.8;
      for (let ty = dadoY; ty < counterTopY; ty += 24) {
        g.beginPath(); g.moveTo(14, ty); g.lineTo(w - 14, ty); g.stroke();
      }
      for (let tx = 14; tx < w - 14; tx += 24) {
        g.beginPath(); g.moveTo(tx, dadoY); g.lineTo(tx, counterTopY); g.stroke();
      }
      // Chair-rail trim
      g.fillStyle = '#52B788';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3;
      g.fillRect(14, dadoY - 8, w - 28, 10);
      g.strokeRect(14, dadoY - 8, w - 28, 10);

      // Parlor back-wall hanging soda-fountain shelf with syrup jars & menu board
      const menuW = Math.min(210, w * 0.56);
      const menuX = (w - menuW) * 0.5;
      g.save();
      g.fillStyle = '#241B35';
      g.strokeStyle = '#D99B52';
      g.lineWidth = 5;
      g.beginPath(); g.roundRect(menuX, 114, menuW, 56, 8); g.fill(); g.stroke();
      ctx.scenes.drawCelText(g, '★ BONK PARLOR ★', w * 0.5, 134, 13, '#FFE066');
      ctx.scenes.drawCelText(g, 'TRIPLE SUNDAE • 50¢', w * 0.5, 154, 10, '#A7F3D0');
      // Hanging pendant parlor globes flanking menu board
      for (const px of [w * 0.15, w * 0.85]) {
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(px, 84); g.lineTo(px, 126); g.stroke();
        const glow = g.createRadialGradient(px, 136, 4, px, 136, 32);
        glow.addColorStop(0, 'rgba(255, 240, 170, 0.65)');
        glow.addColorStop(1, 'rgba(255, 240, 170, 0)');
        g.fillStyle = glow;
        g.beginPath(); g.arc(px, 136, 32, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#FFF7D6';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.arc(px, 134, 13, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      g.restore();

      // Wooden parlor wall shelf with syrup bottles & waffle-cone jar above mint tiles!
      const shelfY = dadoY - 12;
      g.fillStyle = '#B46930';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3;
      g.fillRect(14, shelfY, w - 28, 9);
      g.strokeRect(14, shelfY, w - 28, 9);
      const bottleSpecs = [
        [w * 0.14, '#FF5D8F'], [w * 0.23, '#38BDF8'], [w * 0.31, '#FACC15'],
        [w * 0.69, '#A855F7'], [w * 0.78, '#2EE89E'], [w * 0.87, '#FB923C'],
      ];
      for (const [bx, bcol] of bottleSpecs) {
        g.fillStyle = bcol;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.beginPath(); g.roundRect(bx - 8, shelfY - 26, 16, 26, 4); g.fill(); g.stroke();
        g.fillStyle = '#FFFDF7';
        g.fillRect(bx - 4, shelfY - 32, 8, 6);
        g.strokeRect(bx - 4, shelfY - 32, 8, 6);
      }

      // Chrome soda-fountain dispensers on left & right of backsplash
      for (const side of [-1, 1]) {
        const fx = side < 0 ? 44 : w - 44;
        g.save();
        g.fillStyle = '#E2E8F0';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(fx - 12, counterTopY - 58, 24, 58, 6); g.fill(); g.stroke();
        g.fillStyle = side < 0 ? '#FF5D8F' : '#38BDF8';
        g.beginPath(); g.arc(fx, counterTopY - 62, 10, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();
      }

      // Perspective 1950s Marble Soda-Fountain Counter Deck (flush wall-to-wall into cutaway beams!)
      CINE.drawPerspectiveFloor(g, {
        x0: -32,
        x1: w + 32,
        topY: counterTopY,
        botY: h * 0.86,
        topInset: 24,
        cols: 6,
        rows: 3,
        topColor: '#FFFDF7',
        botColor: '#E2D9EC',
        seamColor: 'rgba(139, 92, 246, 0.14)',
        edgeColor: '#FF5D8F',
        edgeLipH: 14,
        checkerColors: ['#FFFDF7', '#F3E8FF'],
      });

      // Lower Parlor Front Apron & Red Vinyl Bar-Stool Tops below counter edge!
      const apronY = h * 0.86 + 14;
      g.fillStyle = '#3B1F47';
      g.fillRect(0, apronY, w, h - apronY);
      // Striped diner paneling lines
      g.strokeStyle = 'rgba(255, 224, 102, 0.22)';
      g.lineWidth = 3;
      for (let lx = 24; lx < w; lx += 44) {
        g.beginPath(); g.moveTo(lx, apronY); g.lineTo(lx, h); g.stroke();
      }
      // Three chrome-rimmed diner bar stools anchored in bottom foreground
      for (const sx of [w * 0.18, w * 0.5, w * 0.82]) {
        g.fillStyle = '#CBD5E1';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(sx - 6, apronY + 34, 12, h - apronY);
        g.strokeRect(sx - 6, apronY + 34, 12, h - apronY);
        g.fillStyle = '#EF4444';
        g.beginPath(); g.ellipse(sx, apronY + 30, 32, 12, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.beginPath(); g.ellipse(sx - 8, apronY + 26, 12, 4, 0, 0, Math.PI * 2); g.fill();
      }

      // Dollhouse Cutaway Side Wall Cross-Section Columns!
      g.fillStyle = '#5B3418';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3.5;
      g.fillRect(0, 44, 14, h);
      g.strokeRect(0, 44, 14, h);
      g.fillRect(w - 14, 44, 14, h);
      g.strokeRect(w - 14, 44, 14, h);

      // Top Cutaway Ceiling Beam + Scalloped Red/Cream Parlor Awning Valance!
      CINE.drawCutawaySlab(g, 0, 0, w, 54, {
        topColor: '#E63946',
        beamColor: '#4A240E',
        joistColor: '#2E1508',
        boltColor: '#FFE066',
      });
      const stripeW = Math.max(24, w / 12);
      for (let i = 0; i < 14; i++) {
        const ax = i * stripeW;
        g.fillStyle = i % 2 === 0 ? '#E63946' : '#FFFDF7';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(ax, 54);
        g.lineTo(ax + stripeW, 54);
        g.lineTo(ax + stripeW, 74);
        g.arc(ax + stripeW * 0.5, 74, stripeW * 0.5, 0, Math.PI);
        g.closePath();
        g.fill();
        g.stroke();
      }

      // Integrated Chrome Parlor Marquee Progress Strip inside top cutaway beam!
      const hpW = Math.min(340, w - 36);
      const hpX = (w - hpW) / 2;
      g.fillStyle = '#1D1236';
      g.strokeStyle = '#FFE066';
      g.lineWidth = 3.5;
      g.beginPath(); g.roundRect(hpX, 11, hpW, 30, 12); g.fill(); g.stroke();
      const pct = overallPct();
      g.fillStyle = won ? ctx.palette.mint : phase === 2 ? '#F59E0B' : '#FF5D8F';
      if (pct > 0) {
        g.beginPath(); g.roundRect(hpX + 4, 15, Math.max(10, (hpW - 8) * (pct / 100)), 22, 8); g.fill();
      }
      ctx.scenes.drawCelText(g, `SNEEZE-ZILLA • PHASE ${phase}/3`, w * 0.5, 27, 13, ctx.palette.cream);
      // Little animated sparkle twinkle on counter
      g.fillStyle = `rgba(255, 255, 255, ${(0.35 + Math.sin(t * 5) * 0.25).toFixed(2)})`;
      g.beginPath(); g.arc(w * 0.22, counterTopY + 18, 4, 0, Math.PI * 2); g.fill();
    }

    function drawSculptedScoop(g, x, y, sr, color, golden) {
      g.save();
      g.translate(x, y);
      const strokeCol = golden ? ctx.palette.magenta : ctx.palette.ink;
      const ruffles = [-sr * 0.56, 0, sr * 0.56];
      // Pass 1: Outer ink contour (seamless ice cream silhouette!)
      g.fillStyle = strokeCol;
      g.beginPath(); g.arc(0, 0, sr + 4, 0, Math.PI * 2); g.fill();
      for (const rx of ruffles) {
        g.beginPath(); g.arc(rx, sr * 0.54, sr * 0.36 + 3.5, 0, Math.PI * 2); g.fill();
      }
      // Pass 2: Seamless creamy fill
      g.fillStyle = color;
      g.beginPath(); g.arc(0, 0, sr, 0, Math.PI * 2); g.fill();
      for (const rx of ruffles) {
        g.beginPath(); g.arc(rx, sr * 0.54, sr * 0.36, 0, Math.PI * 2); g.fill();
      }
      // Glossy highlight & sprinkles
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.beginPath(); g.ellipse(-sr * 0.32, -sr * 0.34, sr * 0.24, sr * 0.14, -0.5, 0, Math.PI * 2); g.fill();
      if (golden) ctx.scenes.drawCelText(g, '×2', 0, 2, 15, ctx.palette.ink);
      g.restore();
    }

    function drawFlutedSundaeBowl(g, cx, cy, r) {
      g.save();
      g.translate(cx, cy);
      // Pedestal stem & base
      g.fillStyle = '#CBD5E1';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-r * 0.22, r * 0.85);
      g.lineTo(r * 0.22, r * 0.85);
      g.lineTo(r * 0.48, r * 1.24);
      g.lineTo(-r * 0.48, r * 1.24);
      g.closePath();
      g.fill();
      g.stroke();

      // Golden fluted sundae cup body
      g.fillStyle = ctx.palette.yellow;
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4.5;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI);
      g.closePath();
      g.fill();
      g.stroke();

      // Fluted vertical glass ribs
      g.strokeStyle = 'rgba(180, 83, 9, 0.38)';
      g.lineWidth = 3;
      for (const fx of [-r * 0.45, 0, r * 0.45]) {
        g.beginPath(); g.moveTo(fx, 4); g.lineTo(fx * 0.55, r * 0.86); g.stroke();
      }
      // Rim specular bar
      g.fillStyle = 'rgba(255, 255, 255, 0.55)';
      g.beginPath(); g.roundRect(-r * 0.84, 4, r * 1.68, 7, 3); g.fill();
      g.restore();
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
        drawParlorCutaway(g, w, h, t);

        if (phase === 1) {
          // Falling spicy chili peppers with glowing hazard aura
          for (const pp of peppers) {
            g.save();
            g.translate(pp.x, pp.y);
            g.fillStyle = 'rgba(255, 46, 84, 0.28)';
            g.beginPath(); g.arc(0, 0, 28, 0, Math.PI * 2); g.fill();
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

          // Falling sculpted scoops with subtle falling streak trails
          for (const f of falling) {
            g.save();
            g.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(f.x - 10, f.y - 34); g.lineTo(f.x - 10, f.y - 54);
            g.moveTo(f.x + 10, f.y - 30); g.lineTo(f.x + 10, f.y - 48);
            g.stroke();
            g.restore();
            drawSculptedScoop(g, f.x, f.y, f.golden ? 27 : 24, f.color, f.golden);
          }

          // Shiba standing cheerfully behind the marble counter sliding the sundae goblet!
          const bowlY = h * 0.715;
          ctx.drawPuppet(g, 'shiba', 'hyped', bowlX, h * 0.625, Math.min(108, w * 0.26), {
            armWave: t * 12,
            sticker: false,
          });

          // Grounded marble counter shadow directly under the fluted sundae goblet pedestal!
          CINE.drawGroundedShadow(g, bowlX, bowlY + 60, 44, 11, 0.36);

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
            drawSculptedScoop(g, ox, oy, 18, scoopColors[i % scoopColors.length], false);
          }
          drawFlutedSundaeBowl(g, 0, 0, 48);
          g.restore();

          // Diegetic brass scoop counter badge mounted on counter apron (zero floating text banner!)
          const badgeY = h * 0.86 + 7;
          g.save();
          g.fillStyle = '#1D1236';
          g.strokeStyle = '#FFE066';
          g.lineWidth = 3;
          g.beginPath(); g.roundRect(w * 0.5 - 56, badgeY - 14, 112, 28, 12); g.fill(); g.stroke();
          ctx.scenes.drawCelText(g, `🍨 ${caught} / ${scoopGoal}`, w * 0.5, badgeY + 1, 15, '#FFE066');
          g.restore();
        } else if (phase === 2) {
          // Alfonso swelling with sneeze pressure on left of counter (sticker: false!)
          const sneezeSwell = 1 + (1 - Math.min(1, plugs / plugGoal)) * 0.18;
          CINE.drawGroundedShadow(g, w * 0.24, h * 0.72, 54, 14, 0.32);
          ctx.drawPuppet(g, 'alpaca', 'panic', w * 0.24, h * 0.58, Math.min(132, w * 0.3) * sneezeSwell, {
            rot: Math.sin(t * 34) * 0.08,
            sticker: false,
          });

          // Giant shaking Pepper Shaker anchored on marble counter!
          const ss = shakerSpring.v;
          const shakerX = w * 0.66 + Math.sin(t * 48) * 5;
          const shakerY = h * 0.60;
          const plugRatio = Math.min(1, plugProgress / plugGoal);
          CINE.drawGroundedShadow(g, shakerX, h * 0.73, 62, 16, 0.36);

          // Billowing pepper-dust puffs drifting from shaker nozzle straight toward Alfonso!
          if (plugRatio < 0.95) {
            g.save();
            for (let k = 0; k < 5; k++) {
              const u = (t * 1.6 + k * 0.2) % 1;
              const px = shakerX - 18 - u * (shakerX - w * 0.3);
              const py = shakerY - 70 + Math.sin(u * 8 + k) * 18;
              g.fillStyle = `rgba(92, 64, 51, ${((1 - u) * 0.62 * (1 - plugRatio)).toFixed(2)})`;
              g.beginPath();
              g.arc(px, py, 7 + u * 11, 0, Math.PI * 2);
              g.fill();
            }
            g.restore();
          }

          ctx.drawProp(
            g,
            'pepperShaker',
            shakerX,
            shakerY,
            140 * (1 + (ss - 1) * 0.14),
            164 * (1 - (ss - 1) * 0.12),
            Math.sin(t * 28) * 0.13
          );

          // Giant tapered wooden cork descending with pulsing downward tap rings!
          const corkStartY = shakerY - 148;
          const corkEndY = shakerY - 80;
          const corkY = corkStartY + (corkEndY - corkStartY) * plugRatio + (1 - ss) * 14;
          g.save();
          g.translate(shakerX, corkY);
          if (plugRatio < 1) {
            // Animated downward impact chevrons above cork (zero-text tap cue!)
            for (let c = 0; c < 2; c++) {
              const cy = -44 - c * 15 + ((t * 36) % 14);
              g.strokeStyle = c === 0 ? ctx.palette.yellow : '#FF5D8F';
              g.lineWidth = 4.5;
              g.lineCap = 'round';
              g.beginPath();
              g.moveTo(-16, cy - 8); g.lineTo(0, cy + 4); g.lineTo(16, cy - 8);
              g.stroke();
            }
          }
          g.fillStyle = '#D99B52';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.moveTo(-28, -20);
          g.lineTo(28, -20);
          g.lineTo(20, 22);
          g.lineTo(-20, 22);
          g.closePath();
          g.fill();
          g.stroke();
          g.fillStyle = '#F0C07C';
          g.beginPath();
          g.ellipse(0, -20, 28, 7.5, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();

          // Diegetic plug meter mounted on counter apron
          const barW = Math.min(220, w * 0.64);
          const barX = (w - barW) * 0.5;
          const barY = h * 0.86 - 2;
          g.save();
          g.fillStyle = '#1D1236';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.roundRect(barX, barY, barW, 24, 10); g.fill(); g.stroke();
          g.fillStyle = '#FFE066';
          if (plugRatio > 0) {
            g.beginPath(); g.roundRect(barX + 3, barY + 3, Math.max(8, (barW - 6) * plugRatio), 18, 7); g.fill();
          }
          ctx.scenes.drawCelText(g, `PLUG ${plugs}/${plugGoal}`, w * 0.5, barY + 13, 12, ctx.palette.cream);
          g.restore();
        } else {
          // Phase 3: Giant Sundae Pyramid anchored on the marble counter under chrome gantry tongs!
          const sx = w * 0.5;
          const { sy, sc, cherryTargetY } = getP3Layout(h);
          CINE.drawGroundedShadow(g, sx, sy + 88 * sc, 78 * sc, 18 * sc, 0.38);

          const towerScoops = [
            { ox: -34 * sc, oy: -12 * sc, r: 27 * sc, col: scoopColors[0] },
            { ox: 34 * sc, oy: -12 * sc, r: 27 * sc, col: scoopColors[1] },
            { ox: 0, oy: -16 * sc, r: 28 * sc, col: scoopColors[2] },
            { ox: -18 * sc, oy: -42 * sc, r: 25 * sc, col: scoopColors[3] },
            { ox: 18 * sc, oy: -42 * sc, r: 25 * sc, col: scoopColors[0] },
            { ox: 0, oy: -70 * sc, r: 25 * sc, col: scoopColors[1] },
          ];
          for (const sp of towerScoops) {
            drawSculptedScoop(g, sx + sp.ox, sy + sp.oy, sp.r, sp.col, false);
          }
          drawFlutedSundaeBowl(g, sx, sy, 70 * sc);

          const swingX = sx + Math.sin(cherryPhase) * Math.min(140, w * 0.34);
          const activeX = cherryDrop ? cherryDrop.x : swingX;
          const aligned = Math.abs(activeX - sx) < 72;

          // Chrome Parlor Overhead Gantry Rail bolted into side cutaway beams!
          g.save();
          const railY = 92;
          g.fillStyle = '#CBD5E1';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.fillRect(14, railY - 5, w - 28, 10);
          g.strokeRect(14, railY - 5, w - 28, 10);

          const craneX = cherryDrop ? cherryDrop.x : swingX;
          const clawSpread = cherryDrop ? 28 : 14;
          const tongsY = h * 0.25 - 22;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 7;
          g.beginPath(); g.moveTo(craneX, railY + 4); g.lineTo(craneX, tongsY); g.stroke();
          g.strokeStyle = '#94A3B8';
          g.lineWidth = 3;
          g.stroke();

          g.fillStyle = aligned ? ctx.palette.mint : '#FFE033';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.roundRect(craneX - 20, railY - 12, 40, 24, 7); g.fill(); g.stroke();

          // Stainless dessert claw prongs
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 7;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(craneX - 4, tongsY); g.lineTo(craneX - clawSpread, tongsY + 20);
          g.moveTo(craneX + 4, tongsY); g.lineTo(craneX + clawSpread, tongsY + 20);
          g.stroke();
          g.strokeStyle = '#E2E8F0';
          g.lineWidth = 3.5;
          g.stroke();
          g.restore();

          // Vertical dotted laser-plumb alignment cue & pulsing bullseye ring on top scoop!
          if (!won) {
            g.save();
            g.strokeStyle = aligned ? ctx.palette.mint : 'rgba(255, 224, 51, 0.85)';
            g.lineWidth = aligned ? 4.5 : 3;
            g.setLineDash([8, 7]);
            g.beginPath();
            g.moveTo(activeX, (cherryDrop ? cherryDrop.y : h * 0.25) + 24);
            g.lineTo(activeX, cherryTargetY);
            g.stroke();
            g.setLineDash([]);
            g.fillStyle = aligned ? 'rgba(46, 232, 158, 0.24)' : 'rgba(255, 224, 51, 0.14)';
            g.strokeStyle = aligned ? ctx.palette.mint : ctx.palette.yellow;
            g.lineWidth = aligned ? 5 : 3.5;
            g.beginPath();
            g.arc(sx, cherryTargetY, 24 * sc + Math.sin(t * 10) * 3, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
          }

          if (won) {
            ctx.drawProp(g, 'cherry', sx, cherryTargetY, 56 * sc, 56 * sc, 0);
            ctx.drawPuppet(g, 'alpaca', 'happy', w * 0.18, h * 0.62, 118, { armWave: t * 14, sticker: false });
          } else if (cherryDrop) {
            ctx.drawProp(g, 'cherry', cherryDrop.x, cherryDrop.y, 56 * sc, 56 * sc, t * 8);
          } else {
            ctx.drawProp(g, 'cherry', swingX, h * 0.25, 56 * sc, 56 * sc, Math.sin(cherryPhase) * 0.2);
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
