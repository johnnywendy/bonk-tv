import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 35: TRAPDOOR TROUBLE! ("SHUT TRAPS!")
 * PERSPECTIVE: DOLLHOUSE / ARCHITECTURAL CUTAWAY (Split-Level Broadway Theater & Under-Stage Rigging Cellar)
 * Upper story: sunlit Broadway stage where Cast Stars and snarling TV Gremlins march toward the VIP wing.
 * Lower story: exposed timber rigging cellar showing hinged trapdoor leaves, unwinding brass coil springs,
 * mechanical pull-rods, dark drop-chutes, and chunky floor levers!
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
      { id: 0, nx: 0.33, open: true, latchT: 0, leafAnim: 1, leverAnim: 0 },
      { id: 1, nx: 0.67, open: true, latchT: 0, leafAnim: 1, leverAnim: 0 },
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
        // Animate mechanical trapdoor leaves & floor levers smoothly
        for (const tr of traps) {
          const targetLeaf = tr.open ? 1 : 0;
          const targetLever = tr.open ? 0 : 1;
          tr.leafAnim += (targetLeaf - tr.leafAnim) * Math.min(1, dt * 22);
          tr.leverAnim += (targetLever - tr.leverAnim) * Math.min(1, dt * 20);
        }

        // Always animate already-falling stars/gremlins tumbling down into the cellar drop-chute!
        for (let i = falling.length - 1; i >= 0; i--) {
          const fl = falling[i];
          fl.fallVy += 980 * dt;
          fl.fallY += fl.fallVy * dt;
          fl.fallRot += fl.fallSpin * dt;
          if (fl.fallY > 340) falling.splice(i, 1);
        }

        if (done) return;

        // Spring-loaded trapdoors auto-reopen after latchHoldSec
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
                  fallY: 6,
                  fallVy: 115,
                  fallRot: 0,
                  fallSpin: (rng() > 0.5 ? 1 : -1) * 9.5,
                });
                walkers.splice(i, 1);
                if (wk.isGremlin) {
                  saved++;
                  ctx.sound.combo(saved * 2);
                  ctx.juice.popWord('DROPPED!!', tr.nx * w, ctx.h * 0.68, ctx.palette.mint, 24);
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
                  ctx.juice.popWord('OH NO!!', tr.nx * w, ctx.h * 0.62, ctx.palette.magenta, 32);
                  ctx.complete(false, 0);
                  return;
                }
                break;
              } else if (!wk.isGremlin && tIdx === 1) {
                saved++;
                ctx.sound.combo(saved * 2);
                ctx.juice.popWord('SAFE!!', tr.nx * w, ctx.h * 0.42, ctx.palette.mint, 26);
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
              ctx.juice.popWord('SABOTAGED!!', w * 0.78, ctx.h * 0.42, ctx.palette.magenta, 28);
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

        const stageY = Math.round(h * 0.52);
        const slabH = 26;
        const cellarY = stageY + slabH;
        const halfPit = Math.min(44, Math.max(30, w * 0.102));

        // =====================================================================
        // UPPER STORY (0 .. stageY): SUNLIT BROADWAY STAGE
        // =====================================================================
        g.save();
        const upGrad = g.createLinearGradient(0, 0, 0, stageY);
        upGrad.addColorStop(0, '#361030');
        upGrad.addColorStop(0.55, '#6F1A48');
        upGrad.addColorStop(1, '#9E2B4E');
        g.fillStyle = upGrad;
        g.fillRect(0, 0, w, stageY);

        // Diamond theater curtain texture
        g.strokeStyle = 'rgba(255, 224, 51, 0.1)';
        g.lineWidth = 2;
        for (let dy = 48; dy < stageY - 28; dy += 40) {
          for (let dx = 18; dx < w; dx += 40) {
            g.beginPath();
            g.moveTo(dx, dy - 13);
            g.lineTo(dx + 13, dy);
            g.lineTo(dx, dy + 13);
            g.lineTo(dx - 13, dy);
            g.closePath();
            g.stroke();
          }
        }

        // Overhead Steel Stage Lighting Truss + 3 Physical Spot Cans casting warm stage beams!
        const trussY = 48;
        for (const sx of [w * 0.24, w * 0.5, w * 0.76]) {
          const beam = g.createLinearGradient(sx, trussY + 10, sx, stageY);
          beam.addColorStop(0, 'rgba(255, 240, 160, 0.24)');
          beam.addColorStop(1, 'rgba(255, 224, 51, 0.03)');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(sx - 12, trussY + 10);
          g.lineTo(sx + 12, trussY + 10);
          g.lineTo(sx + 74, stageY);
          g.lineTo(sx - 74, stageY);
          g.closePath();
          g.fill();
        }
        // Horizontal black steel lighting rig bar
        g.fillStyle = '#1E293B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(0, trussY, w, 9);
        g.strokeRect(-2, trussY, w + 4, 9);
        for (const sx of [w * 0.24, w * 0.5, w * 0.76]) {
          g.fillStyle = '#334155';
          g.beginPath();
          g.roundRect(sx - 11, trussY + 5, 22, 16, 4);
          g.fill();
          g.stroke();
          g.fillStyle = '#FEF08A';
          g.beginPath();
          g.ellipse(sx, trussY + 21, 9, 4, 0, 0, Math.PI * 2);
          g.fill();
        }

        // Warm perspective oak stage back-apron strip right behind the cutaway beam!
        const deckH = 30;
        const deckGrad = g.createLinearGradient(0, stageY - deckH, 0, stageY);
        deckGrad.addColorStop(0, '#9A5726');
        deckGrad.addColorStop(1, '#D48A45');
        g.fillStyle = deckGrad;
        g.fillRect(0, stageY - deckH, w, deckH);
        g.strokeStyle = 'rgba(18, 16, 26, 0.25)';
        g.lineWidth = 2;
        for (let c = 1; c < 8; c++) {
          const bx = (w / 8) * c;
          const tx = w * 0.5 + (bx - w * 0.5) * 0.84;
          g.beginPath();
          g.moveTo(tx, stageY - deckH);
          g.lineTo(bx, stageY);
          g.stroke();
        }

        // Stage-Left Backstage Entrance Doorway (where stars & gremlins emerge!)
        const doorW = 26;
        const doorH = 104;
        g.fillStyle = '#4A2411';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(-4, stageY - doorH, doorW + 4, doorH, [0, 14, 0, 0]);
        g.fill();
        g.stroke();
        g.fillStyle = '#180E24';
        g.beginPath();
        g.roundRect(-2, stageY - doorH + 10, doorW - 4, doorH - 10, [0, 10, 0, 0]);
        g.fill();

        // Stage-Right Golden VIP Star Exit Archway (unmistakable goal destination!)
        const archW = 30;
        const archH = 112;
        g.fillStyle = '#F59E0B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(w - archW, stageY - archH, archW + 8, archH, [18, 0, 0, 0]);
        g.fill();
        g.stroke();
        g.fillStyle = '#FEF08A';
        g.beginPath();
        g.roundRect(w - archW + 7, stageY - archH + 10, archW, archH - 12, [12, 0, 0, 0]);
        g.fill();
        ctx.scenes.drawCelText(g, '★', w - 13, stageY - archH * 0.52, 22, ctx.palette.yellow);

        // Draped Crimson Proscenium Velvet Side Curtains (framing top-left & top-right corners!)
        for (const side of [-1, 1]) {
          g.fillStyle = '#9F1239';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          if (side < 0) {
            g.moveTo(0, 38);
            g.lineTo(36, 38);
            g.quadraticCurveTo(22, stageY * 0.52, 0, stageY * 0.62);
          } else {
            g.moveTo(w, 38);
            g.lineTo(w - 36, 38);
            g.quadraticCurveTo(w - 22, stageY * 0.52, w, stageY * 0.62);
          }
          g.closePath();
          g.fill();
          g.stroke();
        }

        // Glowing Brass Stage Footlight Domes along the upper deck apron (outside trapdoor cutouts)
        for (let fx = 24; fx < w - 20; fx += 44) {
          const inCut = traps.some((tr) => Math.abs(fx - tr.nx * w) < halfPit + 10);
          if (inCut) continue;
          g.fillStyle = '#FEF08A';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(fx, stageY - 1, 5.5, Math.PI, 0);
          g.closePath();
          g.fill();
          g.stroke();
        }

        // Upper Proscenium Crimson Velvet Valence & Diegetic Goal Star Bulbs (zero text!)
        g.fillStyle = '#881337';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(0, 0, w, 40);
        g.strokeRect(-4, -4, w + 8, 44);
        g.fillStyle = '#F59E0B';
        g.fillRect(0, 35, w, 5);

        const bulbSpacing = Math.min(38, (w - 80) / Math.max(1, p.goal));
        const startBx = w * 0.5 - ((p.goal - 1) * bulbSpacing) * 0.5;
        for (let i = 0; i < p.goal; i++) {
          const lit = i < saved;
          const bx = startBx + i * bulbSpacing;
          g.fillStyle = lit ? ctx.palette.mint : '#2B1538';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(bx, 19, 11, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          if (lit) {
            ctx.scenes.drawCelText(g, '★', bx, 20, 14, ctx.palette.yellow);
          }
        }
        g.restore();

        // =====================================================================
        // LOWER STORY (cellarY .. h): EXPOSED UNDER-STAGE TIMBER RIGGING CELLAR
        // =====================================================================
        g.save();
        const cellGrad = g.createLinearGradient(0, cellarY, 0, h);
        cellGrad.addColorStop(0, '#1B1429');
        cellGrad.addColorStop(1, '#0F0B1A');
        g.fillStyle = cellGrad;
        g.fillRect(0, cellarY, w, h - cellarY);

        // Exposed cellar brick masonry courses
        g.fillStyle = 'rgba(120, 68, 56, 0.24)';
        const bwBrick = 36;
        const bhBrick = 16;
        for (let row = 0; row * bhBrick < h - cellarY; row++) {
          const offset = (row % 2) * (bwBrick * 0.5);
          for (let bx = -bwBrick; bx < w + bwBrick; bx += bwBrick) {
            g.fillRect(bx + offset + 2, cellarY + row * bhBrick + 2, bwBrick - 4, bhBrick - 4);
          }
        }

        // Structural Vertical Timber Support Pillars (left wall, center pier, right wall)
        const pillars = [0, w * 0.5 - 11, w - 16];
        for (let pi = 0; pi < pillars.length; pi++) {
          const px = pillars[pi];
          const pw = pi === 1 ? 22 : 16;
          g.fillStyle = '#4A2813';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.fillRect(px, cellarY, pw, h - cellarY);
          g.strokeRect(px, cellarY, pw, h - cellarY);
          if (pi === 1) {
            g.strokeStyle = '#6B3A1E';
            g.lineWidth = 6;
            g.beginPath();
            g.moveTo(px + 2, cellarY + 34); g.lineTo(px - 22, cellarY + 2);
            g.moveTo(px + pw - 2, cellarY + 34); g.lineTo(px + pw + 22, cellarY + 2);
            g.stroke();
          }
        }

        // Dollhouse Cellar Props: Stacked wooden stage crate (far left) & hanging counterweight sandbag (far right)!
        g.fillStyle = '#7C431C';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(18, h - 54, 34, 34);
        g.strokeRect(18, h - 54, 34, 34);
        g.beginPath();
        g.moveTo(18, h - 54); g.lineTo(52, h - 20);
        g.stroke();

        // Hanging burlap counterweight sandbag on right cellar wall
        const bagX = w - 34;
        const bagY = cellarY + 72 + Math.sin(t * 2.5) * 3;
        g.strokeStyle = '#D6B67A';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(bagX, cellarY); g.lineTo(bagX, bagY - 12);
        g.stroke();
        g.fillStyle = '#A8824C';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(bagX - 11, bagY - 12, 22, 28, [6, 6, 10, 10]);
        g.fill();
        g.stroke();

        // Warm cellar work-lantern hanging on center timber pier
        const lanY = cellarY + 52;
        const lanGlow = g.createRadialGradient(w * 0.5, lanY, 4, w * 0.5, lanY, 78);
        lanGlow.addColorStop(0, 'rgba(255, 214, 90, 0.48)');
        lanGlow.addColorStop(1, 'rgba(255, 160, 40, 0)');
        g.fillStyle = lanGlow;
        g.beginPath();
        g.arc(w * 0.5, lanY, 78, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#FDE047';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(w * 0.5 - 7, lanY - 9, 14, 18, 5);
        g.fill();
        g.stroke();

        // Dark Drop-Chute Shafts with yellow/black hazard drop collars!
        for (const tr of traps) {
          const tx = tr.nx * w;
          const chuteGrad = g.createLinearGradient(tx, cellarY, tx, h - 54);
          chuteGrad.addColorStop(0, tr.open ? 'rgba(255, 46, 136, 0.20)' : 'rgba(6, 4, 14, 0.58)');
          chuteGrad.addColorStop(1, 'rgba(5, 3, 12, 0.94)');
          g.fillStyle = chuteGrad;
          g.fillRect(tx - halfPit + 2, cellarY, halfPit * 2 - 4, h - cellarY - 52);

          // Hazard drop-bin bumper rim at bottom of each drop shaft
          const binY = h - 62;
          g.fillStyle = tr.open ? '#F59E0B' : '#334155';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.fillRect(tx - halfPit + 2, binY, halfPit * 2 - 4, 10);
          g.strokeRect(tx - halfPit + 2, binY, halfPit * 2 - 4, 10);

          g.strokeStyle = tr.open ? '#FF2E88' : 'rgba(255, 224, 51, 0.28)';
          g.lineWidth = 3;
          g.setLineDash([8, 6]);
          g.beginPath();
          g.moveTo(tx - halfPit + 2, cellarY + 8); g.lineTo(tx - halfPit + 2, binY);
          g.moveTo(tx + halfPit - 2, cellarY + 8); g.lineTo(tx + halfPit - 2, binY);
          g.stroke();
          g.setLineDash([]);
        }
        g.restore();

        // =====================================================================
        // FALLING WALKERS TUMBLING THROUGH THE EXPOSED CELLAR CUTAWAY!
        // =====================================================================
        for (const fl of falling) {
          const wx = fl.xFrac * w;
          const wy = stageY + fl.fallY;
          const shrink = Math.max(0.55, 1 - fl.fallY / 380);
          g.save();
          g.strokeStyle = fl.isGremlin ? ctx.palette.mint : ctx.palette.magenta;
          g.lineWidth = 3.5;
          g.lineCap = 'round';
          for (const ox of [-22, 0, 22]) {
            g.beginPath();
            g.moveTo(wx + ox, wy - 48);
            g.lineTo(wx + ox, wy - 14);
            g.stroke();
          }
          if (fl.isGremlin) {
            ctx.drawProp(g, 'tvGremlin', wx, wy, 72 * shrink, 72 * shrink, fl.fallRot);
          } else {
            ctx.drawPuppet(g, fl.castId, 'shocked', wx, wy, 86 * shrink, {
              rot: fl.fallRot,
              armWave: t * 24,
              sticker: false,
            });
          }
          g.restore();
        }

        // =====================================================================
        // ARCHITECTURAL CROSS-SECTION FLOOR SLAB + HINGED TRAPDOORS + BOLTED SPRINGS + LEVERS
        // =====================================================================
        const cutouts = traps.map((tr) => ({
          x0: tr.nx * w - halfPit,
          x1: tr.nx * w + halfPit,
        }));
        CINE.drawCutawaySlab(g, 0, stageY, w, slabH, {
          topColor: '#E59A52',
          beamColor: '#5B3418',
          joistColor: '#3B1E0C',
          cutouts,
        });

        for (const tr of traps) {
          const tx = tr.nx * w;
          const leafLen = halfPit;
          const openAng = tr.leafAnim * (Math.PI * 0.48);
          const frac = tr.open ? 0 : Math.max(0, Math.min(1, tr.latchT / p.latchHoldSec));
          const warn = !tr.open && frac < 0.32;

          // Bolted Steel Wall Bracket anchoring each Coiled Brass Tension Spring!
          const springAnchorX = tx - halfPit - 14;
          const springAnchorY = cellarY + 34;
          g.save();
          g.fillStyle = '#475569';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(springAnchorX - 9, springAnchorY - 8, 18, 16, 4);
          g.fill();
          g.stroke();
          g.fillStyle = '#CBD5E1';
          g.beginPath();
          g.arc(springAnchorX, springAnchorY, 3.5, 0, Math.PI * 2);
          g.fill();
          g.restore();

          const leafTipX = (tx - halfPit) + Math.cos(openAng) * (leafLen * 0.72);
          const leafTipY = (stageY + 6) + Math.sin(openAng) * (leafLen * 0.72);
          CINE.drawCoilSpring(g, springAnchorX, springAnchorY, leafTipX, leafTipY, {
            coils: 5,
            width: 7,
            color: tr.open ? '#64748B' : warn ? '#FF2E88' : '#F59E0B',
            lineWidth: 3.5,
          });

          // Twin Hinged Wooden Trapdoor Leaves
          for (const side of [-1, 1]) {
            const pivotX = tx + side * halfPit;
            const pivotY = stageY + 5;
            g.save();
            g.translate(pivotX, pivotY);
            g.rotate(side < 0 ? openAng : -openAng);
            g.fillStyle = tr.open ? '#7C431C' : warn ? ctx.palette.yellow : ctx.palette.mint;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.8;
            const rx = side < 0 ? 0 : -leafLen;
            g.beginPath();
            g.roundRect(rx, -5, leafLen, 14, 4);
            g.fill();
            g.stroke();
            g.fillStyle = '#FDE047';
            g.beginPath();
            g.arc(0, 2, 5.5, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
          }

          if (!tr.open) {
            g.save();
            const gX = tx;
            const gY = cellarY + 14;
            g.fillStyle = '#12101A';
            g.fillRect(gX - halfPit + 6, gY, (halfPit - 6) * 2, 8);
            g.fillStyle = warn ? '#FF2E88' : '#1DE9E9';
            g.fillRect(gX - halfPit + 8, gY + 2, ((halfPit - 8) * 2) * frac, 4);
            g.restore();
          }

          // Mechanical Pull-Rod & Chunky Cellar Rigging Lever
          const leverBaseY = h - 22;
          const leverAngle = -0.68 + tr.leverAnim * 1.36;
          const knobX = tx + Math.sin(leverAngle) * 44;
          const knobY = leverBaseY - 12 - Math.cos(leverAngle) * 44;

          g.save();
          g.strokeStyle = tr.open ? 'rgba(255, 46, 136, 0.52)' : 'rgba(46, 232, 158, 0.78)';
          g.lineWidth = 4;
          g.setLineDash([6, 4]);
          g.beginPath();
          g.moveTo(tx, cellarY + 24);
          g.lineTo(tx, leverBaseY - 24);
          g.stroke();
          g.setLineDash([]);

          const boxW = Math.min(112, w * 0.3);
          g.fillStyle = '#334155';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(tx - boxW * 0.5, leverBaseY - 20, boxW, 26, [12, 12, 4, 4]);
          g.fill();
          g.stroke();

          g.fillStyle = tr.open ? '#FF2E88' : '#3F1D32';
          g.beginPath(); g.arc(tx - boxW * 0.3, leverBaseY - 7, 6.5, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = !tr.open ? '#2EE89E' : '#12382B';
          g.beginPath(); g.arc(tx + boxW * 0.3, leverBaseY - 7, 6.5, 0, Math.PI * 2); g.fill(); g.stroke();

          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 11;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(tx, leverBaseY - 12);
          g.lineTo(knobX, knobY);
          g.stroke();
          g.strokeStyle = '#CBD5E1';
          g.lineWidth = 5;
          g.stroke();

          g.fillStyle = tr.open ? '#FF2E88' : '#2EE89E';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(knobX, knobY, 16, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.5)';
          g.beginPath();
          g.arc(knobX - 5, knobY - 5, 5, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }

        // =====================================================================
        // MARCHING CAST STARS & SNARLING GREMLINS ON UPPER STAGE (Natural, sticker-free!)
        // =====================================================================
        for (const wk of walkers) {
          if (wk.fallen) continue;
          const wx = wk.xFrac * w;
          const hop = Math.abs(Math.sin(t * 11 + wx * 0.02)) * 8;
          const wy = stageY - 46 - hop;

          CINE.drawGroundedShadow(g, wx, stageY - 4, 28 - hop * 0.7, 7, 0.34);

          if (wk.isGremlin) {
            g.save();
            g.translate(wx, wy);
            g.strokeStyle = '#FF2E88';
            g.fillStyle = 'rgba(255, 46, 136, 0.28)';
            g.lineWidth = 3.5;
            g.beginPath();
            const spikes = 10;
            for (let k = 0; k < spikes * 2; k++) {
              const a = (k / (spikes * 2)) * Math.PI * 2 + t * 5;
              const rad = k % 2 === 0 ? 44 : 30;
              const sx = Math.cos(a) * rad;
              const sy = Math.sin(a) * rad;
              if (k === 0) g.moveTo(sx, sy);
              else g.lineTo(sx, sy);
            }
            g.closePath();
            g.fill();
            g.stroke();
            g.restore();
            ctx.drawProp(g, 'tvGremlin', wx, wy, 76, 76, Math.sin(t * 14) * 0.16);
          } else {
            g.save();
            const halo = g.createRadialGradient(wx, wy, 14, wx, wy, 52);
            halo.addColorStop(0, 'rgba(255, 224, 51, 0.38)');
            halo.addColorStop(1, 'rgba(255, 224, 51, 0)');
            g.fillStyle = halo;
            g.beginPath();
            g.arc(wx, wy, 52, 0, Math.PI * 2);
            g.fill();
            g.restore();
            ctx.drawPuppet(g, wk.castId, 'happy', wx, wy, 92, {
              armWave: t * 10,
              sticker: false,
            });
            ctx.scenes.drawCelText(g, '★', wx, wy - 48, 16, ctx.palette.yellow);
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
