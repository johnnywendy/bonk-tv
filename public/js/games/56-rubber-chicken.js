import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 56: CHICKEN CHOIR! ("SQUEEZE NOTES!")
 * Weird Vaudeville Act! Squeeze the 4 pitched rubber chickens (DO-RE-MI-SOL)
 * matching the glowing falling musical notes right on the choir strike bar!
 */
const scalingSpec = {
  id: 'rubber-chicken',
  control: 'chicken-choir',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 4, 4, 4, 5, 5, 5, 6, 6, 6]),
      fallSpeedFrac: DS.lerpLvl(l, 0.44, 0.96),
      spawnInterval: DS.lerpLvl(l, 0.72, 0.28),
      hitWindowFrac: DS.lerpLvl(l, 0.16, 0.095),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.12 + (p.goal - 1) * p.spawnInterval + 0.58 / p.fallSpeedFrac;
  },
};

const PITCHES = [
  { name: 'DO', pitch: 0.85, col: '#FF2E88', scaleW: 1.12, scaleH: 1.06, darkText: false },
  { name: 'RE', pitch: 1.0, col: '#FFE033', scaleW: 1.02, scaleH: 1.0, darkText: true },
  { name: 'MI', pitch: 1.15, col: '#1DE9E9', scaleW: 0.94, scaleH: 0.96, darkText: true },
  { name: 'SOL', pitch: 1.35, col: '#2EE89E', scaleW: 0.86, scaleH: 0.90, darkText: true },
];

export const rubberChicken = {
  id: 'rubber-chicken',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let hits = 0;
    let spawnT = 0.12;
    let lastLane = -1;
    let lockoutT = 0; // 0.22s empty-squeeze lockout closes spam exploit!
    const missFlashes = [0, 0, 0, 0];
    let done = false;
    let won = false;
    const notes = [];
    const springs = PITCHES.map(() => ctx.spring(1, 340, 12));
    const strikeFrac = 0.71;

    function laneX(i, w) {
      return w * (0.16 + i * 0.226);
    }

    function squeeze(lane) {
      if (done || lockoutT > 0) return;
      springs[lane].impulse(10);
      ctx.sound.rubberChicken(PITCHES[lane].pitch);

      // Match the note closest to the strike bar in this lane
      let bestIdx = -1;
      let bestErr = Infinity;
      for (let i = 0; i < notes.length; i++) {
        const nt = notes[i];
        if (!nt.hit && nt.lane === lane) {
          const err = Math.abs(nt.yFrac - strikeFrac);
          if (err <= p.hitWindowFrac && err < bestErr) {
            bestErr = err;
            bestIdx = i;
          }
        }
      }

      if (bestIdx >= 0) {
        notes[bestIdx].hit = true;
        notes.splice(bestIdx, 1);
        hits++;
        ctx.juice.burst(laneX(lane, ctx.w), ctx.h * strikeFrac, { count: 12, shape: 'note', colors: [PITCHES[lane].col, '#FFFFFF'], speed: 220, size: 12 });
        ctx.juice.popWord('BWAAK!! ♪', laneX(lane, ctx.w), ctx.h * 0.56, PITCHES[lane].col, 26);
        ctx.progress((hits / p.goal) * 100);
        if (hits >= p.goal) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, 145);
        }
        return;
      }

      // Empty squeeze: 0.22s lockout + visual miss feedback!
      lockoutT = 0.22;
      missFlashes[lane] = 0.28;
      ctx.sound.bonk();
      ctx.juice.punch(5, 4, 0.03, 7);
      ctx.juice.popWord('MISS!', laneX(lane, ctx.w), ctx.h * 0.62, ctx.palette.magenta, 22);
    }

    return {
      _debugState: () => ({ notes, strikeFrac, hitWindowFrac: p.hitWindowFrac, lockoutT, hits, goal: p.goal, done, won }),
      onPointerDown(x) {
        if (done || lockoutT > 0) return;
        const lane = Math.max(0, Math.min(3, Math.floor((x / Math.max(1, ctx.w)) * 4)));
        squeeze(lane);
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3 };
        if (code in map) squeeze(map[code]);
      },
      update(dt) {
        for (const s of springs) s.step(dt);
        if (lockoutT > 0) lockoutT = Math.max(0, lockoutT - dt);
        for (let i = 0; i < 4; i++) {
          if (missFlashes[i] > 0) missFlashes[i] = Math.max(0, missFlashes[i] - dt);
        }
        if (done) return;

        // Keep spawning notes cleanly until goal or timeout (NO soft-lock cap!)
        spawnT -= dt;
        if (spawnT <= 0) {
          let lane = Math.floor(rng() * 4);
          if (p.twist >= 1 && lane === lastLane) {
            lane = (lane + 1 + Math.floor(rng() * 3)) % 4;
          }
          lastLane = lane;
          notes.push({ lane, yFrac: 0.16, hit: false, missed: false });
          const syncopate = p.twist >= 2 && rng() < 0.35 ? 0.78 : 1.0;
          spawnT = p.spawnInterval * syncopate;
        }

        for (let i = notes.length - 1; i >= 0; i--) {
          const nt = notes[i];
          nt.yFrac += p.fallSpeedFrac * dt;
          if (!nt.hit && !nt.missed && nt.yFrac > strikeFrac + p.hitWindowFrac) {
            nt.missed = true;
            missFlashes[nt.lane] = 0.25;
            ctx.juice.popWord('OOPS!', laneX(nt.lane, ctx.w), ctx.h * (strikeFrac + 0.04), ctx.palette.magenta, 18);
          }
          if (nt.yFrac > 0.96) notes.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawOrchestraPit(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won
            ? 'STANDING OVATION!! 🐔'
            : lockoutT > 0
              ? 'OFF-KEY! WAIT FOR NOTE!'
              : `SQUEEZE CHICKENS ON NOTES (${hits}/${p.goal})`,
          w * 0.5,
          28,
          lockoutT > 0 ? ctx.palette.magenta : won ? ctx.palette.mint : ctx.palette.yellow,
          lockoutT > 0 ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const strikeY = h * strikeFrac;
        const laneW = Math.min(82, w * 0.205);

        // Maestra Bella conducting the Rubber Chicken Choir up top!
        ctx.drawPuppet(g, 'hippo', won ? 'hyped' : lockoutT > 0 ? 'shocked' : 'happy', w * 0.5, h * 0.17, Math.min(88, w * 0.2), {
          sticker: true,
          armWave: t * 14,
        });

        // 4 Color-Coded Lane Highway Tracks & Glowing Hit Receptors!
        for (let i = 0; i < 4; i++) {
          const cx = laneX(i, w);
          const col = PITCHES[i].col;
          const hasHotNote = notes.some((n) => !n.hit && n.lane === i && Math.abs(n.yFrac - strikeFrac) <= p.hitWindowFrac);
          const missed = missFlashes[i] > 0;

          g.save();
          // Lane vertical track strip
          g.fillStyle = missed ? 'rgba(255, 46, 136, 0.24)' : hasHotNote ? 'rgba(255, 255, 255, 0.16)' : 'rgba(18, 16, 26, 0.34)';
          g.strokeStyle = col;
          g.globalAlpha = 0.7;
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(cx - laneW * 0.45, h * 0.17, laneW * 0.9, h * 0.65, 14);
          g.fill();
          g.stroke();
          g.globalAlpha = 1;

          // Center guide rail
          g.strokeStyle = col;
          g.globalAlpha = 0.26;
          g.lineWidth = 2;
          g.setLineDash([6, 8]);
          g.beginPath();
          g.moveTo(cx, h * 0.19);
          g.lineTo(cx, strikeY);
          g.stroke();
          g.setLineDash([]);
          g.globalAlpha = 1;

          // Glowing Hit Receptor Ring on the strike line!
          const recR = Math.min(26, w * 0.062);
          if (hasHotNote) {
            g.fillStyle = col;
            g.globalAlpha = 0.32;
            g.beginPath();
            g.arc(cx, strikeY, recR + 10 + Math.sin(t * 24) * 3, 0, Math.PI * 2);
            g.fill();
            g.globalAlpha = 1;
          }
          g.fillStyle = missed ? ctx.palette.magenta : hasHotNote ? col : '#1E1633';
          g.strokeStyle = hasHotNote ? '#FFFFFF' : col;
          g.lineWidth = hasHotNote ? 4.5 : 3.5;
          g.beginPath();
          g.arc(cx, strikeY, recR, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, missed ? '✖' : '♪', cx, strikeY + 1, 16, hasHotNote && PITCHES[i].darkText ? ctx.palette.ink : ctx.palette.cream);
          g.restore();
        }

        // Strike bar line across lanes
        g.save();
        g.strokeStyle = ctx.palette.yellow;
        g.lineWidth = 3.5;
        g.setLineDash([10, 8]);
        g.beginPath();
        g.moveTo(w * 0.05, strikeY);
        g.lineTo(w * 0.95, strikeY);
        g.stroke();
        g.setLineDash([]);
        g.restore();

        // Falling glowing musical notes
        for (const nt of notes) {
          const nx = laneX(nt.lane, w);
          const ny = h * nt.yFrac;
          const pitch = PITCHES[nt.lane];
          const inZone = Math.abs(nt.yFrac - strikeFrac) <= p.hitWindowFrac;
          g.save();
          if (inZone) {
            g.strokeStyle = '#FFFFFF';
            g.lineWidth = 4;
            g.beginPath();
            g.arc(nx, ny, 27, 0, Math.PI * 2);
            g.stroke();
          }
          g.fillStyle = nt.missed ? '#6B5A7A' : pitch.col;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(nx, ny, 22, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, nt.lane % 2 === 0 ? '♪' : '♫', nx, ny + 1, 22, pitch.darkText ? ctx.palette.ink : ctx.palette.cream);
          g.restore();
        }

        // 4 Distinct Pitched Squeezable Rubber Chickens along bottom!
        for (let i = 0; i < 4; i++) {
          const cx = laneX(i, w);
          const sp = springs[i].v;
          const pt = PITCHES[i];
          const cw = Math.min(64, w * 0.145) * pt.scaleW * (1 + (sp - 1) * 0.18);
          const ch = Math.min(88, w * 0.2) * pt.scaleH * (1 - (sp - 1) * 0.15);

          // Colored pitch pedestal halo behind each chicken
          g.save();
          g.fillStyle = pt.col;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(cx, h * 0.89, cw * 0.56, 12, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();

          ctx.drawProp(g, 'rubberChicken', cx, h * 0.83, cw, ch, (sp - 1) * 0.12);

          // Distinct pitch collar bow on each chicken
          g.save();
          g.fillStyle = pt.col;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(cx - 14, h * 0.83, 28, 9, 4);
          g.fill();
          g.stroke();
          g.restore();

          ctx.scenes.drawComicPill(g, pt.name, cx, h - 18, pt.col, pt.darkText ? ctx.palette.ink : ctx.palette.cream, 12, 0);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(hits >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
