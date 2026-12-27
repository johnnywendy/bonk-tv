import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 43: BORK! MEATBALL VOLLEY! ("SWAT MEATBALLS!")
 * Chef Tako's rebellious meatballs leap out of the pot!
 * Tap/swat them back into the pasta bowl while avoiding smoking spicy bombs!
 */
const scalingSpec = {
  id: 'flying-meatballs',
  control: 'slice-swat',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 4, 4, 5, 5, 6, 6, 7, 7, 8]),
      spawnInterval: DS.lerpLvl(l, 0.72, 0.25),
      bombChance: l >= 3 ? DS.lerpLvl(l, 0.16, 0.34) : 0,
      gravFrac: DS.lerpLvl(l, 1.35, 2.2),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.15 + p.goal * p.spawnInterval * 0.9;
  },
};

export const flyingMeatballs = {
  id: 'flying-meatballs',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let swatted = 0;
    let spawnCount = 0;
    let spawnT = 0.12;
    let done = false;
    let won = false;
    const items = [];
    const trail = [];

    function pushTrail(x, y) {
      trail.push({ x, y, life: 0.18 });
      if (trail.length > 18) trail.shift();
    }

    function pushItem(w, h, isBomb, avoidX = null) {
      // Scale launch vy cleanly with gravity so apex reliably reaches upper playfield at all levels!
      const apexFrac = 0.50 + rng() * 0.15;
      const launchVy = -h * Math.sqrt(2 * p.gravFrac * apexFrac);
      let sx = w * (0.24 + rng() * 0.52);
      if (avoidX !== null && Math.abs(sx - avoidX) < w * 0.22) {
        sx = avoidX < w * 0.5 ? Math.min(w * 0.80, avoidX + w * 0.28) : Math.max(w * 0.20, avoidX - w * 0.28);
      }
      if (!isBomb) spawnCount++;
      const golden = !isBomb && spawnCount % 4 === 0;
      items.push({
        x: sx,
        y: h * 0.78,
        vx: (rng() - 0.5) * w * 0.42,
        vy: launchVy,
        isBomb,
        golden,
        rot: 0,
      });
      ctx.sound.pop(isBomb ? 0.7 : golden ? 1.45 : 1.2);
      return sx;
    }

    function spawnItem(w, h) {
      // Always spawn a real meatball so bombs never starve LVL 10 goal spawns;
      // spawn spicy bombs as separated parallel hazards!
      const mx = pushItem(w, h, false);
      if (rng() < p.bombChance && items.filter((it) => it.isBomb).length < 2) {
        pushItem(w, h, true, mx);
      }
    }

    function swat(x, y) {
      if (done) return;
      const scale = Math.max(0.75, DS.viewportScale(ctx.w, ctx.h).s);
      const meatballHitR = 64 * scale;
      const bombHitR = 40 * scale; // Slightly tighter bomb hitbox for fairness
      // Pass 1: Prioritize meatballs over overlapping bombs for mobile thumb fairness
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.isBomb) continue;
        if (Math.hypot(x - it.x, y - it.y) <= meatballHitR) {
          items.splice(i, 1);
          swatted = Math.min(p.goal, swatted + (it.golden ? 2 : 1));
          ctx.sound.slap();
          ctx.sound.combo(swatted + (it.golden ? 3 : 0));
          ctx.juice.hitstop(it.golden ? 0.05 : 0.025);
          ctx.juice.punch(0, it.golden ? 10 : 6, 0.05, 8);
          ctx.juice.burst(it.x, it.y, { count: it.golden ? 22 : 12, shape: 'star', colors: [it.golden ? ctx.palette.yellow : '#FF4757', ctx.palette.yellow, '#FFFFFF'], speed: 260, size: 11 });
          ctx.juice.popWord(it.golden ? 'GOLDEN BORK ×2!! 🌟' : 'BORK!! 🍝', it.x, it.y - 16, it.golden ? ctx.palette.mint : ctx.palette.yellow, it.golden ? 30 : 27);
          ctx.progress((swatted / p.goal) * 100);
          if (swatted >= p.goal) {
            done = true;
            won = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.complete(true, 150);
          }
          return;
        }
      }
      // Pass 2: Check bombs only if no meatball was hit
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (!it.isBomb) continue;
        if (Math.hypot(x - it.x, y - it.y) <= bombHitR) {
          items.splice(i, 1);
          done = true;
          won = false;
          ctx.sound.cannon();
          ctx.juice.hitstop(0.06);
          ctx.juice.mangaFlash(2, ctx.palette.magenta);
          ctx.juice.burst(it.x, it.y, { count: 24, shape: 'circle', colors: [ctx.palette.magenta, '#FF6B35', ctx.palette.yellow], speed: 340, size: 13 });
          ctx.juice.popWord('SPICY BOOM!! 🌶️', it.x, it.y, ctx.palette.magenta, 34);
          ctx.complete(false, 0);
          return;
        }
      }
    }

    return {
      _debugState: () => ({ items, swatted, goal: p.goal, done, won }),
      onPointerDown(x, y) {
        pushTrail(x, y);
        swat(x, y);
      },
      onPointerMove(x, y, _dx, _dy, down) {
        if (down) {
          pushTrail(x, y);
          swat(x, y);
        }
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const target = [...items].sort((a, b) => a.y - b.y)[0];
          if (target) {
            pushTrail(target.x - 36, target.y + 24);
            pushTrail(target.x + 36, target.y - 24);
            swat(target.x, target.y);
          }
        }
      },
      update(dt, _t, w, h) {
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= dt;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
        if (done) return;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnItem(w, h);
          spawnT = p.spawnInterval;
        }
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.vy += h * p.gravFrac * dt;
          it.x += it.vx * dt;
          it.y += it.vy * dt;
          it.rot += 5 * dt;
          if (it.x < 40 || it.x > w - 40) it.vx *= -1;
          if (it.y > h + 70) items.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawPizzeria(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'PASTA PERFECTION!!' : done ? 'KITCHEN KABOOM!!' : `SWAT MEATBALLS: ${swatted}/${p.goal} (SKIP 💣)`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        ctx.drawPuppet(g, 'octopus', won ? 'hyped' : done ? 'shocked' : 'panic', w * 0.16, h * 0.72, Math.min(118, w * 0.28), {
          armWave: t * 18,
          sticker: true,
        });

        // Giant steaming pasta cauldron center-bottom (bowl curves DOWNWARD with anticlockwise = false!)
        const cx = w * 0.5;
        const cy = h * 0.79;
        const potR = Math.min(82, w * 0.22);
        g.save();
        // Rising steam curls above cauldron
        g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        for (let s = -1; s <= 1; s++) {
          const sx = cx + s * (potR * 0.45);
          const phase = (t * 0.9 + (s + 1) * 0.33) % 1;
          const sy = cy - 10 - phase * 48;
          g.globalAlpha = (1 - phase) * 0.65;
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo(sx + Math.sin(t * 6 + s) * 10, sy - 14, sx - Math.sin(t * 6 + s) * 8, sy - 26);
          g.stroke();
        }
        g.globalAlpha = 1;

        // Cast-iron side handles
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 7;
        g.beginPath();
        g.arc(cx - potR - 6, cy + 16, 14, Math.PI * 0.5, Math.PI * 1.5);
        g.stroke();
        g.beginPath();
        g.arc(cx + potR + 6, cy + 16, 14, -Math.PI * 0.5, Math.PI * 0.5);
        g.stroke();

        // Downward-curving cauldron bowl (arc(..., false))
        const potGrad = g.createLinearGradient(cx - potR, cy, cx + potR, cy + potR);
        potGrad.addColorStop(0, '#475569');
        potGrad.addColorStop(0.55, '#334155');
        potGrad.addColorStop(1, '#1E293B');
        g.fillStyle = potGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(cx, cy, potR, 0, Math.PI, false);
        g.closePath();
        g.fill();
        g.stroke();

        // Specular cel shine on bowl belly
        g.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(cx, cy, potR - 14, Math.PI * 0.65, Math.PI * 0.88, false);
        g.stroke();

        // Bubbling rich marinara sauce rim at cauldron top!
        g.fillStyle = '#DC2626';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.ellipse(cx, cy, potR + 4, 15, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#F97316';
        for (let b = -2; b <= 2; b++) {
          const br = 4 + Math.abs(Math.sin(t * 7 + b * 1.7)) * 4;
          g.beginPath();
          g.arc(cx + b * (potR * 0.32), cy + Math.sin(b * 2) * 3, br, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();

        for (const it of items) {
          if (it.golden) {
            g.save();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 5;
            g.beginPath();
            g.arc(it.x, it.y, 40 + Math.sin(t * 16) * 3, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }
          ctx.drawProp(g, it.isBomb ? 'spiceBomb' : 'meatball', it.x, it.y, it.golden ? 84 : 76, it.golden ? 84 : 76, it.rot);
          if (it.golden) ctx.scenes.drawCelText(g, '×2🌟', it.x, it.y - 34, 15, ctx.palette.yellow);
        }

        // Glowing comic swipe slash trail!
        if (trail.length >= 2) {
          g.save();
          g.lineCap = 'round';
          g.lineJoin = 'round';
          for (let i = 1; i < trail.length; i++) {
            const p0 = trail[i - 1];
            const p1 = trail[i];
            const frac = Math.max(0, Math.min(1, p1.life / 0.18));
            g.strokeStyle = `rgba(255, 224, 51, ${(frac * 0.85).toFixed(2)})`;
            g.lineWidth = 4 + frac * 14;
            g.beginPath();
            g.moveTo(p0.x, p0.y);
            g.lineTo(p1.x, p1.y);
            g.stroke();
            g.strokeStyle = `rgba(255, 255, 255, ${(frac * 0.95).toFixed(2)})`;
            g.lineWidth = 2 + frac * 5;
            g.beginPath();
            g.moveTo(p0.x, p0.y);
            g.lineTo(p1.x, p1.y);
            g.stroke();
          }
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(swatted >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
