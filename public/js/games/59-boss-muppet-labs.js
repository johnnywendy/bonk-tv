import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * BOSS 07 (STAGE 59): DR. SQUEAKS' MONSTER RAY!! ("BOSS: LAB MELTDOWN!")
 * Perspective: Dollhouse Cutaway — Multi-Tier Subterranean Reactor Silo Cutaway!
 *   Phase 1: Tap sparking copper Tesla coils on the Monster Ray Emitter (skip overload mines at LVL 7+)!
 *   Phase 2: Zap bouncing mutant neon blobs across the shattered containment decks!
 *   Phase 3: Throw the bolted foreground copper EMERGENCY ABORT knife-switch in the green sweet spot!
 */
const scalingSpec = {
  id: 'boss-muppet-labs',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      coilCount: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      blobGoal: DS.stepLvl(l, [3, 4, 4, 5, 5, 6, 6, 7, 7, 8]),
      dialSpeed: DS.lerpLvl(l, 2.2, 4.6),
      dialTol: DS.lerpLvl(l, 0.22, 0.10),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.coilCount * 0.22 + p.blobGoal * 0.24 + 0.9;
  },
};

export const bossMuppetLabs = {
  id: 'boss-muppet-labs',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 1; // 1 | 2 | 3
    let done = false;
    let won = false;

    const coils = Array.from({ length: p.coilCount }, (_, i) => ({
      id: i,
      nx: 0.18 + ((i + 0.5) / p.coilCount) * 0.64,
      ny: 0.34 + (i % 2) * 0.24,
      fixed: false,
      phase: rng() * 6.28,
    }));
    let coilsFixed = 0;

    const decoyCoils = p.twist >= 1
      ? Array.from({ length: p.twist >= 2 ? 2 : 1 }, (_, i) => ({
          id: i,
          nx: i === 0 ? 0.50 : 0.84,
          ny: 0.72,
          timer: 1.15,
        }))
      : [];
    let p1StunT = 0;

    const vxBase = DS.lerpLvl(ctx.difficulty, 0.17, 0.42);
    const vyBase = DS.lerpLvl(ctx.difficulty, 0.21, 0.48);
    const blobs = Array.from({ length: p.blobGoal }, (_, i) => ({
      id: i,
      x: ctx.w * (0.22 + rng() * 0.56),
      y: ctx.h * (0.28 + rng() * 0.38),
      vxFrac: (rng() > 0.5 ? 1 : -1) * (vxBase * (0.85 + rng() * 0.3)),
      vyFrac: (rng() > 0.5 ? 1 : -1) * (vyBase * (0.85 + rng() * 0.3)),
      golden: i === Math.floor(p.blobGoal / 2),
      zapped: false,
    }));
    let blobsZapped = 0;

    let dialPhase = 0;
    let dialVal = 0.5;
    let p3LockoutT = 0;
    let leverPulled = 0;

    function overallPct() {
      return Math.min(100, Math.round((coilsFixed / p.coilCount) * 34 + (blobsZapped / p.blobGoal) * 33 + (won ? 33 : 0)));
    }

    function tapAt(x, y) {
      if (done) return;
      if (phase === 1) {
        if (p1StunT > 0) return;
        let bestTarget = null;
        let bestType = null;
        let bestD = Infinity;
        for (const c of coils) {
          if (c.fixed) continue;
          const d = Math.hypot(x - c.nx * ctx.w, y - c.ny * ctx.h);
          if (d < 70 && d < bestD) {
            bestD = d;
            bestTarget = c;
            bestType = 'coil';
          }
        }
        for (const dc of decoyCoils) {
          const d = Math.hypot(x - dc.nx * ctx.w, y - dc.ny * ctx.h);
          if (d < 52 && d < bestD) {
            bestD = d;
            bestTarget = dc;
            bestType = 'decoy';
          }
        }
        if (bestType === 'decoy') {
          p1StunT = 0.28;
          ctx.sound.bonk();
          ctx.juice.punch(7, 5, 0.04, 9);
          ctx.juice.popWord('DECOY COIL! ⚡', bestTarget.nx * ctx.w, bestTarget.ny * ctx.h - 26, ctx.palette.magenta, 24);
          return;
        }
        if (bestType === 'coil') {
          bestTarget.fixed = true;
          coilsFixed++;
          ctx.sound.zap();
          ctx.sound.combo(coilsFixed * 2);
          ctx.juice.hitstop(0.035);
          ctx.juice.punch(0, 8, 0.05, 8);
          ctx.juice.burst(bestTarget.nx * ctx.w, bestTarget.ny * ctx.h, { count: 16, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow], speed: 260, size: 11 });
          ctx.juice.popWord(`COIL ${coilsFixed}/${p.coilCount} ⚡`, bestTarget.nx * ctx.w, bestTarget.ny * ctx.h - 22, ctx.palette.cyan, 22);
          ctx.progress(overallPct());
          if (coilsFixed >= p.coilCount) {
            phase = 2;
            ctx.sound.bossAlarm();
            ctx.juice.mangaFlash(2, ctx.palette.lime);
            ctx.juice.popWord('PHASE 2: ZAP BLOBS!!', ctx.w * 0.5, ctx.h * 0.34, ctx.palette.yellow, 30);
          }
        }
      } else if (phase === 2) {
        let bestBl = null;
        let bestD = Infinity;
        for (const bl of blobs) {
          if (bl.zapped) continue;
          const d = Math.hypot(x - bl.x, y - bl.y);
          if (d < 78 && d < bestD) {
            bestD = d;
            bestBl = bl;
          }
        }
        if (bestBl) {
          bestBl.zapped = true;
          blobsZapped++;
          if (bestBl.golden) {
            const extra = blobs.find((o) => !o.zapped);
            if (extra) {
              extra.zapped = true;
              blobsZapped++;
              ctx.juice.burst(extra.x, extra.y, { count: 14, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.lime], speed: 240, size: 11 });
            }
          }
          ctx.sound.slap();
          ctx.sound.combo(blobsZapped * 2);
          ctx.juice.hitstop(bestBl.golden ? 0.055 : 0.035);
          ctx.juice.burst(bestBl.x, bestBl.y, { count: bestBl.golden ? 22 : 14, shape: 'bubble', colors: [bestBl.golden ? ctx.palette.yellow : ctx.palette.lime, ctx.palette.cyan], speed: 260, size: 12 });
          ctx.juice.popWord(bestBl.golden ? 'MEGA ZAP ×2!! 🌟' : 'SQUISH!! 🧪', bestBl.x, bestBl.y - 20, bestBl.golden ? ctx.palette.yellow : ctx.palette.lime, bestBl.golden ? 28 : 25);
          ctx.progress(overallPct());
          if (blobsZapped >= p.blobGoal) {
            phase = 3;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(2, ctx.palette.magenta);
            ctx.juice.popWord('PHASE 3: CANCEL SWITCH!', ctx.w * 0.5, ctx.h * 0.34, ctx.palette.yellow, 28);
          }
        }
      } else if (phase === 3) {
        if (p3LockoutT > 0) return;
        const err = Math.abs(dialVal - 0.5);
        if (err <= p.dialTol) {
          const bullseye = err <= p.dialTol * 0.45;
          done = true;
          won = true;
          leverPulled = 1;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(4, bullseye ? ctx.palette.yellow : ctx.palette.mint);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.46, { count: 32, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan, ctx.palette.mint, ctx.palette.magenta], speed: 350, size: 13 });
          ctx.juice.popWord(bullseye ? 'OVERCLOCK SAVE!! 🌟' : 'LAB SAVED!! 🧪★', ctx.w * 0.5, ctx.h * 0.46, bullseye ? ctx.palette.yellow : ctx.palette.mint, 38);
          ctx.progress(100);
          ctx.complete(true, bullseye ? 290 : 260);
        } else {
          p3LockoutT = 0.28;
          ctx.sound.bonk();
          ctx.juice.punch(7, 5, 0.04, 9);
          ctx.juice.popWord('HIT GREEN ZONE!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.magenta, 26);
        }
      }
    }

    function drawCracklingArc(g, x0, y0, x1, y1, t, seed, color) {
      g.save();
      g.strokeStyle = color;
      g.lineWidth = 3.5;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(x0, y0);
      const segs = 5;
      for (let s = 1; s < segs; s++) {
        const u = s / segs;
        const jx = (Math.sin(t * 45 + s * 3.7 + seed) * 14);
        const jy = (Math.cos(t * 38 + s * 2.9 + seed) * 14);
        g.lineTo(x0 + (x1 - x0) * u + jx, y0 + (y1 - y0) * u + jy);
      }
      g.lineTo(x1, y1);
      g.stroke();
      g.strokeStyle = '#FFFFFF';
      g.lineWidth = 1.5;
      g.stroke();
      g.restore();
    }

    function drawReactorSiloCutaway(g, w, h, t) {
      const floorTopY = h * 0.72;
      // Subterranean riveted reactor silo steel interior wall!
      const wallGrad = g.createLinearGradient(0, 0, 0, floorTopY);
      wallGrad.addColorStop(0, '#0F172A');
      wallGrad.addColorStop(0.5, '#1E293B');
      wallGrad.addColorStop(1, '#111827');
      g.fillStyle = wallGrad;
      g.fillRect(0, 0, w, floorTopY + 8);

      // Horizontal steel silo ribbing & vertical conduit pipes
      g.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      g.lineWidth = 3;
      for (let ry = 80; ry < floorTopY; ry += 48) {
        g.beginPath(); g.moveTo(16, ry); g.lineTo(w - 16, ry); g.stroke();
      }

      // Recessed glowing green specimen vats built into left & right bunker bays!
      for (const side of [-1, 1]) {
        const vx = side < 0 ? 44 : w - 44;
        const vy = h * 0.34;
        g.save();
        g.fillStyle = '#064E3B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(vx - 18, vy - 54, 36, 108, 12); g.fill(); g.stroke();
        // Glowing bubbling mutagen liquid inside vat
        g.fillStyle = '#10B981';
        g.beginPath(); g.roundRect(vx - 14, vy - 28, 28, 76, 8); g.fill();
        g.fillStyle = 'rgba(255, 255, 255, 0.5)';
        for (let b = 0; b < 3; b++) {
          const by = vy + 34 - ((t * 32 + b * 28) % 62);
          g.beginPath(); g.arc(vx + (b - 1) * 6, by, 3.5, 0, Math.PI * 2); g.fill();
        }
        // Copper top & bottom vat endcaps
        g.fillStyle = '#D97706';
        g.fillRect(vx - 20, vy - 58, 40, 12); g.strokeRect(vx - 20, vy - 58, 40, 12);
        g.fillRect(vx - 20, vy + 46, 40, 12); g.strokeRect(vx - 20, vy + 46, 40, 12);
        g.restore();
      }

      // Upper steel catwalk mezzanine deck behind the emitter
      CINE.drawCutawaySlab(g, 14, h * 0.52, w - 28, 16, {
        topColor: '#64748B',
        beamColor: '#334155',
        joistColor: '#1E293B',
        boltColor: '#FACC15',
      });

      // Perspective Steel Grated Silo Floor (bled edge-to-edge!)
      CINE.drawPerspectiveFloor(g, {
        x0: -68,
        x1: w + 68,
        topY: floorTopY,
        botY: h,
        topInset: 58,
        cols: 8,
        rows: 5,
        topColor: '#334155',
        botColor: '#1E293B',
        seamColor: 'rgba(56, 189, 248, 0.22)',
      });

      // Thick Concrete & Steel Cutaway Bunker Side Walls!
      g.fillStyle = '#334155';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4;
      g.fillRect(0, 48, 14, h); g.strokeRect(0, 48, 14, h);
      g.fillRect(w - 14, 48, 14, h); g.strokeRect(w - 14, 48, 14, h);

      // Structural Top Reactor Cutaway Roof Slab!
      CINE.drawCutawaySlab(g, 0, 0, w, 54, {
        topColor: '#FACC15',
        beamColor: '#1E293B',
        joistColor: '#0F172A',
        boltColor: '#38BDF8',
      });

      // Twin flashing amber reactor klaxon warning beacons bolted under cutaway roof slab!
      for (const side of [-1, 1]) {
        const bx = side < 0 ? 48 : w - 48;
        const pulse = 0.55 + Math.sin(t * 10 + side) * 0.45;
        g.save();
        g.fillStyle = `rgba(251, 146, 60, ${(pulse * 0.35).toFixed(2)})`;
        g.beginPath(); g.arc(bx, 64, 24, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#475569';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(bx - 12, 54, 24, 7); g.strokeRect(bx - 12, 54, 24, 7);
        g.fillStyle = pulse > 0.5 ? '#FB923C' : '#9A3412';
        g.beginPath(); g.arc(bx, 61, 9, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
        g.restore();
      }
    }

    function drawMonsterRayEmitter(g, w, h, t) {
      const cx = w * 0.5;
      const baseY = h * 0.80;
      const topY = h * 0.21;
      const towerW = Math.min(144, w * 0.36);

      // Grounded shadow beneath emitter reactor pedestal!
      CINE.drawGroundedShadow(g, cx, baseY + 6, towerW * 0.72, 18, 0.44);

      g.save();
      g.fillStyle = '#2B2444';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(cx - towerW * 0.58, baseY);
      g.lineTo(cx - towerW * 0.38, topY + 34);
      g.lineTo(cx + towerW * 0.38, topY + 34);
      g.lineTo(cx + towerW * 0.58, baseY);
      g.closePath();
      g.fill(); g.stroke();

      // Armored vertical panel seams, rivets & glowing cyan cooling-vent slats on emitter chassis!
      g.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(cx - towerW * 0.22, topY + 42); g.lineTo(cx - towerW * 0.32, baseY - 30);
      g.moveTo(cx + towerW * 0.22, topY + 42); g.lineTo(cx + towerW * 0.32, baseY - 30);
      g.stroke();
      // Glowing cyan cooling-fin slits above & below core
      g.fillStyle = won ? '#2EE89E' : '#38BDF8';
      for (let sl = 0; sl < 3; sl++) {
        g.fillRect(cx - 20, topY + 60 + sl * 12, 40, 5);
        g.fillRect(cx - 26, baseY - 76 + sl * 12, 52, 5);
      }

      // Hazard yellow-black stripes across base
      g.fillStyle = ctx.palette.yellow;
      g.fillRect(cx - towerW * 0.5, baseY - 26, towerW, 18);
      g.fillStyle = ctx.palette.ink;
      for (let s = -2; s <= 2; s++) {
        g.fillRect(cx + s * 22 - 5, baseY - 26, 10, 18);
      }

      const coreR = Math.min(34, towerW * 0.26);
      const coreY = (topY + baseY) * 0.52;
      g.fillStyle = won ? ctx.palette.mint : phase === 3 ? ctx.palette.magenta : ctx.palette.cyan;
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4;
      g.beginPath(); g.arc(cx, coreY, coreR + Math.sin(t * 14) * 3, 0, Math.PI * 2); g.fill(); g.stroke();

      g.fillStyle = 'rgba(255,255,255,0.65)';
      g.beginPath(); g.arc(cx - coreR * 0.25, coreY - coreR * 0.25, coreR * 0.32, 0, Math.PI * 2); g.fill();

      // Top Parabolic Ray Dish + Emitter Tip
      g.fillStyle = '#536287';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4.5;
      g.beginPath(); g.arc(cx, topY + 34, towerW * 0.44, Math.PI, 0); g.closePath(); g.fill(); g.stroke();

      g.fillStyle = won ? ctx.palette.mint : ctx.palette.yellow;
      g.beginPath(); g.arc(cx, topY + 6, 14 + Math.sin(t * 20) * 2.5, 0, Math.PI * 2); g.fill(); g.stroke();

      if (!won) {
        g.fillStyle = phase === 3 ? 'rgba(255, 46, 136, 0.28)' : 'rgba(29, 233, 233, 0.24)';
        g.beginPath();
        g.moveTo(cx - 10, topY); g.lineTo(cx - 32, 54); g.lineTo(cx + 32, 54); g.lineTo(cx + 10, topY);
        g.closePath();
        g.fill();
      }
      g.restore();

      return { cx, coreY };
    }

    return {
      _debugState: () => ({ phase, coils, decoyCoils, blobs, dialVal, dialTol: p.dialTol, p3LockoutT, done, won }),
      onPointerDown(x, y) { tapAt(x, y); },
      onKeyDown(code) {
        if (done) return;
        if (code === 'Space' || code === 'Enter') {
          if (phase === 1) {
            const c = coils.find((co) => !co.fixed);
            if (c) tapAt(c.nx * ctx.w, c.ny * ctx.h);
          } else if (phase === 2) {
            const b = blobs.find((bl) => !bl.zapped);
            if (b) tapAt(b.x, b.y);
          } else {
            tapAt(ctx.w * 0.5, ctx.h * 0.5);
          }
        }
      },
      update(dt, _t, w, h) {
        if (p1StunT > 0) p1StunT = Math.max(0, p1StunT - dt);
        if (p3LockoutT > 0) p3LockoutT = Math.max(0, p3LockoutT - dt);
        if (done) return;

        if (phase === 1) {
          for (const dc of decoyCoils) {
            dc.timer -= dt;
            if (dc.timer <= 0) {
              dc.timer = 1.15;
              dc.nx = dc.nx < 0.55 ? 0.78 : 0.34;
            }
          }
        } else if (phase === 2) {
          for (const bl of blobs) {
            if (bl.zapped) continue;
            bl.x += bl.vxFrac * w * dt;
            bl.y += bl.vyFrac * h * dt;
            if (bl.x < 48) { bl.x = 48; bl.vxFrac = Math.abs(bl.vxFrac); }
            if (bl.x > w - 48) { bl.x = w - 48; bl.vxFrac = -Math.abs(bl.vxFrac); }
            if (bl.y < h * 0.22) { bl.y = h * 0.22; bl.vyFrac = Math.abs(bl.vyFrac); }
            if (bl.y > h * 0.78) { bl.y = h * 0.78; bl.vyFrac = -Math.abs(bl.vyFrac); }
          }
        } else if (phase === 3) {
          dialPhase += p.dialSpeed * dt;
          dialVal = 0.5 + Math.sin(dialPhase) * 0.44;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        drawReactorSiloCutaway(g, w, h, t);

        const emitter = drawMonsterRayEmitter(g, w, h, t);

        // Dr. Squeaks standing grounded on the grated silo floor (sticker: false!)
        const squeaksSize = Math.min(106, w * 0.25);
        const squeaksX = Math.max(squeaksSize * 0.5 + 16, w * 0.16);
        CINE.drawGroundedShadow(g, squeaksX, h * 0.85, 34, 10, 0.4);
        ctx.drawPuppet(g, 'mouse', won ? 'hyped' : p1StunT > 0 || p3LockoutT > 0 ? 'shocked' : 'panic', squeaksX, h * 0.78, squeaksSize, {
          sticker: false,
          armWave: t * 18,
        });

        if (phase === 1) {
          for (const c of coils) {
            const cx = c.nx * w;
            const cy = c.ny * h;
            // Cantilevered steel conduit arm bolting each Tesla coil physically into the emitter chassis!
            g.save();
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 12;
            g.lineCap = 'round';
            g.beginPath(); g.moveTo(emitter.cx, cy + 16); g.lineTo(cx, cy + 16); g.stroke();
            g.strokeStyle = '#64748B';
            g.lineWidth = 6;
            g.stroke();
            g.restore();

            if (!c.fixed) {
              drawCracklingArc(g, emitter.cx, emitter.coreY, cx, cy, t, c.id * 1.9, ctx.palette.cyan);
            }
            g.save();
            g.translate(cx, cy);
            // Copper base pedestal + stacked solenoid rings!
            g.fillStyle = c.fixed ? '#475569' : '#D97706';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath(); g.roundRect(-22, 4, 44, 24, 6); g.fill(); g.stroke();
            g.fillStyle = '#F59E0B';
            g.fillRect(-18, 9, 36, 4);
            g.fillRect(-18, 17, 36, 4);
            const r = c.fixed ? 18 : 23 + Math.sin(t * 16 + c.phase) * 2.5;
            if (!c.fixed) {
              g.fillStyle = 'rgba(255, 224, 51, 0.25)';
              g.beginPath(); g.arc(0, -10, r + 9, 0, Math.PI * 2); g.fill();
            }
            g.fillStyle = c.fixed ? ctx.palette.mint : ctx.palette.yellow;
            g.beginPath(); g.arc(0, -10, r, 0, Math.PI * 2); g.fill(); g.stroke();
            ctx.scenes.drawCelText(g, c.fixed ? '✔' : '⚡', 0, -9, 18, ctx.palette.ink);
            g.restore();
          }

          for (const dc of decoyCoils) {
            const dx = dc.nx * w;
            const dy = dc.ny * h;
            drawCracklingArc(g, emitter.cx, emitter.coreY, dx, dy, t, 9 + dc.id, ctx.palette.magenta);
            g.save();
            g.translate(dx, dy);
            g.rotate(t * 3);
            g.fillStyle = '#18181B';
            g.strokeStyle = '#FF1E56';
            g.lineWidth = 3.5;
            g.beginPath();
            for (let s = 0; s < 16; s++) {
              const ang = (s * Math.PI) / 8;
              const rr = s % 2 === 0 ? 30 : 19;
              if (s === 0) g.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
              else g.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
            }
            g.closePath();
            g.fill(); g.stroke();
            g.restore();
            ctx.scenes.drawCelText(g, '✕', dx, dy + 1, 20, '#FF1E56');
          }
        } else if (phase === 2) {
          for (const bl of blobs) {
            if (bl.zapped) continue;
            if (bl.golden) {
              g.save();
              g.strokeStyle = ctx.palette.yellow;
              g.lineWidth = 5;
              g.beginPath(); g.arc(bl.x, bl.y, 44 + Math.sin(t * 16) * 4, 0, Math.PI * 2); g.stroke();
              g.restore();
            }
            ctx.drawProp(g, 'mutantBlob', bl.x, bl.y, bl.golden ? 92 : 84, bl.golden ? 86 : 78, Math.sin(t * 10 + bl.id) * 0.16);
            if (bl.golden) ctx.scenes.drawCelText(g, '×2⚡', bl.x, bl.y - 34, 15, ctx.palette.yellow);
          }
        } else {
          // Phase 3: Foreground Bolted Copper EMERGENCY ABORT Console anchored off bottom edge!
          const hot = Math.abs(dialVal - 0.5) <= p.dialTol && p3LockoutT <= 0;
          const deskTop = h - 186;
          const bw = Math.min(320, w - 48);
          const bx = (w - bw) / 2;
          const by = deskTop + 26;

          g.save();
          // Heavy copper-trimmed reactor abort console extending off bottom edge
          g.fillStyle = '#1E293B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(0, deskTop + 14); g.lineTo(24, deskTop); g.lineTo(w - 24, deskTop); g.lineTo(w, deskTop + 14);
          g.lineTo(w, h + 10); g.lineTo(0, h + 10);
          g.closePath();
          g.fill(); g.stroke();

          // Recessed glowing sweet-spot oscilloscope track
          g.fillStyle = '#090D16';
          g.strokeStyle = '#D97706';
          g.lineWidth = 4;
          g.beginPath(); g.roundRect(bx, by, bw, 42, 12); g.fill(); g.stroke();
          g.fillStyle = ctx.palette.mint;
          g.fillRect(bx + (0.5 - p.dialTol) * bw, by + 5, p.dialTol * 2 * bw, 32);
          g.fillStyle = p3LockoutT > 0 ? ctx.palette.magenta : ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath(); g.roundRect(bx + dialVal * bw - 8, by - 7, 16, 56, 5); g.fill(); g.stroke();

          // Big Flashing Red ABORT Switch + Physical Knife-Switch Lever!
          const lx = w * 0.5;
          const ly = deskTop + 122;
          const flash = Math.sin(t * 18) > 0;

          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 10;
          g.lineCap = 'round';
          g.beginPath(); g.moveTo(lx + 72, ly + 8); g.lineTo(lx + 72, leverPulled ? ly + 28 : ly - 32); g.stroke();
          g.strokeStyle = '#DCE6F2';
          g.lineWidth = 4.5;
          g.stroke();

          g.fillStyle = won ? ctx.palette.mint : flash ? '#FF2E55' : '#C9143B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.arc(lx + 72, leverPulled ? ly + 28 : ly - 34, 14, 0, Math.PI * 2); g.fill(); g.stroke();

          g.fillStyle = won ? ctx.palette.mint : hot ? '#2EE89E' : flash ? '#EF4444' : '#B91C1C';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath(); g.roundRect(lx - 96, ly - 24, 134, 54, 12); g.fill(); g.stroke();
          ctx.scenes.drawCelText(g, won ? 'SAFE!' : hot ? 'ABORT NOW!' : 'ABORT', lx - 29, ly + 4, 16, hot ? ctx.palette.ink : ctx.palette.cream);
          g.restore();
        }

        // Integrated Silo Cutaway Telemetry Header
        const hpW = Math.min(352, w - 32);
        const hpX = (w - hpW) / 2;
        g.save();
        g.fillStyle = '#0B1120';
        g.strokeStyle = '#38BDF8';
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(hpX, 11, hpW, 28, 10); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mintDark : ctx.palette.cyan;
        const pct = overallPct();
        if (pct > 0) {
          g.beginPath(); g.roundRect(hpX + 4, 15, Math.max(8, (hpW - 8) * (pct / 100)), 20, 7); g.fill();
        }
        ctx.scenes.drawCelText(g, `MONSTER RAY • PHASE ${phase}/3`, w * 0.5, 26, 12.5, ctx.palette.cream);
        g.restore();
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
