import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 07 (STAGE 59): DR. SQUEAKS' MONSTER RAY!! ("BOSS: LAB MELTDOWN!")
 *   Phase 1: Tap all sparking power coils on the Monster Ray Emitter (skip overload decoys at LVL 7+)!
 *   Phase 2: Tap bouncing mutant neon lab blobs before they multiply!
 *   Phase 3: Smash the flashing red Emergency Cancel Switch right inside the glowing green sweet spot!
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

    // Cycling overload decoy coils at LVL 7-10 (positioned safely clear of real coils)
    const decoyCoils = p.twist >= 1
      ? Array.from({ length: p.twist >= 2 ? 2 : 1 }, (_, i) => ({
          id: i,
          nx: i === 0 ? 0.50 : 0.84,
          ny: i === 0 ? 0.72 : 0.72,
          timer: 1.15,
        }))
      : [];
    let p1StunT = 0;

    // Normalize P2 blob velocities to viewport dimensions so 390px and 1280px feel identical!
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
    let p3LockoutT = 0; // Wrong-tap lockout in Phase 3 closes spam exploit!
    let leverPulled = 0;

    function overallPct() {
      return Math.min(100, Math.round((coilsFixed / p.coilCount) * 34 + (blobsZapped / p.blobGoal) * 33 + (won ? 33 : 0)));
    }

    function tapAt(x, y) {
      if (done) return;
      if (phase === 1) {
        if (p1StunT > 0) return;
        // Nearest-coil tap detection across unfixed coils & overload decoys!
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
        // Nearest-blob tap detection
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
          // 0.28s wrong-tap lockout closes spam exploit!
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

    function drawMonsterRayEmitter(g, w, h, t) {
      const cx = w * 0.5;
      const baseY = h * 0.84;
      const topY = h * 0.22;
      const towerW = Math.min(138, w * 0.34);

      g.save();
      // Massive Cel-Shaded Monster Ray Emitter Chassis
      g.fillStyle = '#2B2444';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(cx - towerW * 0.58, baseY);
      g.lineTo(cx - towerW * 0.38, topY + 34);
      g.lineTo(cx + towerW * 0.38, topY + 34);
      g.lineTo(cx + towerW * 0.58, baseY);
      g.closePath();
      g.fill();
      g.stroke();

      // Hazard yellow-black stripes across base
      g.fillStyle = ctx.palette.yellow;
      g.fillRect(cx - towerW * 0.5, baseY - 26, towerW, 18);
      g.fillStyle = ctx.palette.ink;
      for (let s = -2; s <= 2; s++) {
        g.fillRect(cx + s * 22 - 5, baseY - 26, 10, 18);
      }

      // Glowing Neon Plasma Core Chamber in center of emitter!
      const coreR = Math.min(34, towerW * 0.26);
      const coreY = (topY + baseY) * 0.52;
      g.fillStyle = won ? ctx.palette.mint : phase === 3 ? ctx.palette.magenta : ctx.palette.cyan;
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(cx, coreY, coreR + Math.sin(t * 14) * 3, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = '#FFFFFF';
      g.globalAlpha = 0.65;
      g.beginPath();
      g.arc(cx - coreR * 0.25, coreY - coreR * 0.25, coreR * 0.32, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;

      // Top Parabolic Ray Dish + Emitter Tip
      g.fillStyle = '#536287';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4.5;
      g.beginPath();
      g.arc(cx, topY + 34, towerW * 0.44, Math.PI, 0);
      g.closePath();
      g.fill();
      g.stroke();

      // Glowing emitter orb on dish tip
      g.fillStyle = won ? ctx.palette.mint : ctx.palette.yellow;
      g.beginPath();
      g.arc(cx, topY + 6, 14 + Math.sin(t * 20) * 2.5, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Energy beam pulsing upward if ray is still active!
      if (!won) {
        g.fillStyle = phase === 3 ? 'rgba(255, 46, 136, 0.25)' : 'rgba(29, 233, 233, 0.22)';
        g.beginPath();
        g.moveTo(cx - 10, topY);
        g.lineTo(cx - 32, 42);
        g.lineTo(cx + 32, 42);
        g.lineTo(cx + 10, topY);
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
          // Cycle decoy coil positions cleanly along bottom-side slots at LVL 7-10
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
        ctx.scenes.drawChaosLab(g, w, h, t);

        const hpW = Math.min(360, w - 32);
        const hpX = (w - hpW) / 2;
        g.fillStyle = ctx.palette.plum950; g.strokeStyle = ctx.palette.ink; g.lineWidth = 4;
        g.beginPath(); g.roundRect(hpX, 14, hpW, 28, 12); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mintDark : ctx.palette.cyan;
        g.beginPath(); g.roundRect(hpX + 4, 18, (hpW - 8) * (overallPct() / 100), 20, 8); g.fill();
        ctx.scenes.drawCelText(g, `MONSTER RAY • PHASE ${phase}/3`, w * 0.5, 29, 13, ctx.palette.cream);

        // Towering Cel-Shaded Monster Ray Emitter in background!
        const emitter = drawMonsterRayEmitter(g, w, h, t);

        // Dr. Squeaks scaled cleanly clear of left edge with white sticker outline!
        const squeaksSize = Math.min(104, w * 0.24);
        ctx.drawPuppet(g, 'mouse', won ? 'hyped' : p1StunT > 0 || p3LockoutT > 0 ? 'shocked' : 'panic', Math.max(squeaksSize * 0.5 + 8, w * 0.14), h * 0.77, squeaksSize, {
          sticker: true,
          armWave: t * 18,
        });

        if (phase === 1) {
          // Cel-shaded Copper Tesla Coils with glowing glass bulbs & breaker levers!
          for (const c of coils) {
            const cx = c.nx * w;
            const cy = c.ny * h;
            if (!c.fixed) {
              drawCracklingArc(g, emitter.cx, emitter.coreY, cx, cy, t, c.id * 1.9, ctx.palette.cyan);
            }
            g.save();
            g.translate(cx, cy);
            // Copper base pedestal + rings
            g.fillStyle = c.fixed ? '#475569' : '#D97706';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.beginPath(); g.roundRect(-20, 4, 40, 22, 6); g.fill(); g.stroke();
            // Glass Tesla bulb orb (bright sparking yellow when live, dimmed mint when disabled!)
            const r = c.fixed ? 18 : 22 + Math.sin(t * 16 + c.phase) * 2.5;
            g.fillStyle = c.fixed ? ctx.palette.mint : ctx.palette.yellow;
            g.beginPath(); g.arc(0, -10, r, 0, Math.PI * 2); g.fill(); g.stroke();
            ctx.scenes.drawCelText(g, c.fixed ? '✔' : '⚡', 0, -9, 18, ctx.palette.ink);
            g.restore();
          }

          // Spiky Black-and-Crimson Overload Hazard Mines (LVL 7-10 twist — distinct silhouette!)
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
            g.fill();
            g.stroke();
            g.restore();
            ctx.scenes.drawCelText(g, '✕', dx, dy + 1, 20, '#FF1E56');
          }

          ctx.scenes.drawCelText(
            g,
            decoyCoils.length > 0 ? `PHASE 1: TAP ⚡ COILS (SKIP ☠️)! (${coilsFixed}/${p.coilCount})` : `PHASE 1: TAP SPARKING COILS! (${coilsFixed}/${p.coilCount})`,
            w * 0.5,
            h * 0.93,
            14,
            ctx.palette.yellow
          );
        } else if (phase === 2) {
          for (const bl of blobs) {
            if (bl.zapped) continue;
            if (bl.golden) {
              g.save();
              g.strokeStyle = ctx.palette.yellow;
              g.lineWidth = 5;
              g.beginPath();
              g.arc(bl.x, bl.y, 44 + Math.sin(t * 16) * 4, 0, Math.PI * 2);
              g.stroke();
              g.restore();
            }
            ctx.drawProp(g, 'mutantBlob', bl.x, bl.y, bl.golden ? 92 : 84, bl.golden ? 86 : 78, Math.sin(t * 10 + bl.id) * 0.16);
            if (bl.golden) ctx.scenes.drawCelText(g, '×2⚡', bl.x, bl.y - 34, 15, ctx.palette.yellow);
          }
          ctx.scenes.drawCelText(g, `PHASE 2: ZAP MUTANT BLOBS! GOLD = ×2! (${blobsZapped}/${p.blobGoal})`, w * 0.5, h * 0.93, 14, ctx.palette.lime);
        } else {
          const hot = Math.abs(dialVal - 0.5) <= p.dialTol && p3LockoutT <= 0;
          const bw = Math.min(340, w - 44);
          const bx = (w - bw) / 2;
          const by = h * 0.46;

          // Timing Meter Bar
          g.save();
          g.fillStyle = ctx.palette.plum950;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath();
          g.roundRect(bx, by, bw, 42, 14);
          g.fill();
          g.stroke();

          g.fillStyle = ctx.palette.mint;
          g.fillRect(bx + (0.5 - p.dialTol) * bw, by + 5, p.dialTol * 2 * bw, 32);
          g.fillStyle = p3LockoutT > 0 ? ctx.palette.magenta : ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(bx + dialVal * bw - 8, by - 8, 16, 58, 5);
          g.fill();
          g.stroke();

          // Big Flashing Red Emergency Cancel Lever Console!
          const lx = w * 0.5;
          const ly = h * 0.69;
          const flash = Math.sin(t * 18) > 0;
          // Console box
          g.fillStyle = '#3B285A';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(lx - 78, ly - 24, 156, 62, 14);
          g.fill();
          g.stroke();

          // Flashing red emergency dome / lever arm
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 10;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(lx + 46, ly + 8);
          g.lineTo(lx + 46, leverPulled ? ly + 28 : ly - 32);
          g.stroke();
          g.strokeStyle = '#DCE6F2';
          g.lineWidth = 4.5;
          g.stroke();

          // Big red lever knob
          g.fillStyle = won ? ctx.palette.mint : flash ? '#FF2E55' : '#C9143B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(lx + 46, leverPulled ? ly + 28 : ly - 34, 14, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          // Big flashing red STOP button pad
          g.fillStyle = won ? ctx.palette.mint : hot ? '#FF4D6D' : flash ? '#FF1E56' : '#B8143B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(lx - 64, ly - 12, 86, 38, 10);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, won ? 'SAFE!' : 'ABORT!', lx - 21, ly + 8, 15, ctx.palette.cream);
          g.restore();

          ctx.scenes.drawComicPill(
            g,
            p3LockoutT > 0 ? 'LOCKED! WAIT FOR GREEN!' : hot ? '🛑 CANCEL SELF-DESTRUCT NOW!! 🛑' : 'TAP IN GREEN ZONE TO CANCEL!',
            w * 0.5,
            h * 0.87,
            p3LockoutT > 0 ? ctx.palette.magenta : hot ? ctx.palette.mint : ctx.palette.yellow,
            p3LockoutT > 0 ? ctx.palette.cream : ctx.palette.ink,
            15,
            0
          );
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
