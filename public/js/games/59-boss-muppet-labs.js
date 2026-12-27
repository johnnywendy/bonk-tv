import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 07 (STAGE 59): DR. SQUEAKS' MONSTER RAY!! ("BOSS: LAB MELTDOWN!")
 *   Phase 1: Tap all sparking power coils to discharge the Monster Ray!
 *   Phase 2: Tap bouncing mutant neon lab blobs before they multiply!
 *   Phase 3: Smash the Self-Destruct-Cancel Switch right inside the glowing green sweet spot!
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
      nx: 0.16 + ((i + 0.5) / p.coilCount) * 0.68,
      ny: 0.36 + (i % 2) * 0.26,
      fixed: false,
    }));
    let coilsFixed = 0;

    const blobs = Array.from({ length: p.blobGoal }, (_, i) => ({
      id: i,
      x: ctx.w * (0.2 + rng() * 0.6),
      y: ctx.h * (0.3 + rng() * 0.35),
      vx: (rng() > 0.5 ? 1 : -1) * (110 + ctx.difficulty * 22),
      vy: (rng() > 0.5 ? 1 : -1) * (95 + ctx.difficulty * 18),
      zapped: false,
    }));
    let blobsZapped = 0;

    let dialPhase = 0;
    let dialVal = 0.5;

    function overallPct() {
      return Math.min(100, Math.round((coilsFixed / p.coilCount) * 34 + (blobsZapped / p.blobGoal) * 33 + (won ? 33 : 0)));
    }

    function tapAt(x, y) {
      if (done) return;
      if (phase === 1) {
        for (const c of coils) {
          if (c.fixed) continue;
          if (Math.hypot(x - c.nx * ctx.w, y - c.ny * ctx.h) < 68) {
            c.fixed = true;
            coilsFixed++;
            ctx.sound.zap();
            ctx.sound.combo(coilsFixed * 2);
            ctx.juice.burst(c.nx * ctx.w, c.ny * ctx.h, { count: 14, shape: 'star', colors: [ctx.palette.cyan, ctx.palette.yellow], speed: 240, size: 11 });
            ctx.progress(overallPct());
            if (coilsFixed >= p.coilCount) {
              phase = 2;
              ctx.sound.bossAlarm();
              ctx.juice.mangaFlash(2, ctx.palette.lime);
              ctx.juice.popWord('PHASE 2: ZAP BLOBS!!', ctx.w * 0.5, ctx.h * 0.34, ctx.palette.yellow, 30);
            }
            return;
          }
        }
      } else if (phase === 2) {
        for (const bl of blobs) {
          if (bl.zapped) continue;
          if (Math.hypot(x - bl.x, y - bl.y) < 76) {
            bl.zapped = true;
            blobsZapped++;
            ctx.sound.slap();
            ctx.sound.combo(blobsZapped * 2);
            ctx.juice.burst(bl.x, bl.y, { count: 14, shape: 'bubble', colors: [ctx.palette.lime, ctx.palette.cyan], speed: 250, size: 12 });
            ctx.juice.popWord('SQUISH!! 🧪', bl.x, bl.y - 20, ctx.palette.lime, 26);
            ctx.progress(overallPct());
            if (blobsZapped >= p.blobGoal) {
              phase = 3;
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.popWord('PHASE 3: CANCEL SWITCH!', ctx.w * 0.5, ctx.h * 0.34, ctx.palette.yellow, 28);
            }
            return;
          }
        }
      } else if (phase === 3) {
        if (Math.abs(dialVal - 0.5) <= p.dialTol) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(4, ctx.palette.mint);
          ctx.juice.popWord('LAB SAVED!! 🧪★', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.mint, 38);
          ctx.progress(100);
          ctx.complete(true, 260);
        } else {
          ctx.sound.bonk();
          ctx.juice.popWord('HIT GREEN ZONE!!', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 28);
        }
      }
    }

    return {
      _debugState: () => ({ phase, coils, blobs, dialVal, dialTol: p.dialTol, done, won }),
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
        if (done) return;
        if (phase === 2) {
          for (const bl of blobs) {
            if (bl.zapped) continue;
            bl.x += bl.vx * dt;
            bl.y += bl.vy * dt;
            if (bl.x < 56 || bl.x > w - 56) bl.vx *= -1;
            if (bl.y < h * 0.22 || bl.y > h * 0.78) bl.vy *= -1;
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

        ctx.drawPuppet(g, 'mouse', won ? 'hyped' : 'panic', w * 0.14, h * 0.76, 108, { armWave: t * 18 });

        if (phase === 1) {
          for (const c of coils) {
            const cx = c.nx * w;
            const cy = c.ny * h;
            g.fillStyle = c.fixed ? ctx.palette.mint : ctx.palette.magenta;
            g.strokeStyle = ctx.palette.ink; g.lineWidth = 4.5;
            g.beginPath(); g.arc(cx, cy, 32, 0, Math.PI * 2); g.fill(); g.stroke();
            ctx.scenes.drawCelText(g, c.fixed ? '✔' : '⚡', cx, cy + 1, 24, ctx.palette.yellow);
          }
          ctx.scenes.drawCelText(g, `PHASE 1: TAP SPARKING COILS! (${coilsFixed}/${p.coilCount})`, w * 0.5, h * 0.93, 15, ctx.palette.yellow);
        } else if (phase === 2) {
          for (const bl of blobs) {
            if (bl.zapped) continue;
            ctx.drawProp(g, 'mutantBlob', bl.x, bl.y, 88, 82, Math.sin(t * 10 + bl.id) * 0.16);
          }
          ctx.scenes.drawCelText(g, `PHASE 2: ZAP MUTANT BLOBS! (${blobsZapped}/${p.blobGoal})`, w * 0.5, h * 0.93, 15, ctx.palette.lime);
        } else {
          const hot = Math.abs(dialVal - 0.5) <= p.dialTol;
          const bw = Math.min(340, w - 44);
          const bx = (w - bw) / 2;
          const by = h * 0.52;
          g.fillStyle = ctx.palette.plum950; g.strokeStyle = ctx.palette.ink; g.lineWidth = 5;
          g.beginPath(); g.roundRect(bx, by, bw, 42, 14); g.fill(); g.stroke();
          g.fillStyle = ctx.palette.mint;
          g.fillRect(bx + (0.5 - p.dialTol) * bw, by + 5, p.dialTol * 2 * bw, 32);
          g.fillStyle = ctx.palette.yellow;
          g.fillRect(bx + dialVal * bw - 8, by - 8, 16, 58);
          ctx.scenes.drawComicPill(g, hot ? '🛑 CANCEL SELF-DESTRUCT NOW!! 🛑' : 'TAP IN GREEN ZONE TO CANCEL!', w * 0.5, h * 0.82, hot ? ctx.palette.mint : ctx.palette.yellow, ctx.palette.ink, 15, 0);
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
