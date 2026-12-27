import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 46: SOLO DRUM FURY! ("SMASH DRUMS!")
 * 4 neon studio drumheads light up in wild syncopated beats!
 * Smash the glowing lit drumhead before the runaway drummer eats the cymbals!
 */
const scalingSpec = {
  id: 'animal-drums',
  control: 'drum-solo',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [4, 5, 6, 6, 7, 8, 8, 9, 10, 11]),
      doubleBeat: l >= 7,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.2;
  },
};

const DRUMS = [
  { label: 'BOOM', color: '#FF2E88', shell: '#A41354' },
  { label: 'BAP', color: '#FFE033', shell: '#B88306' },
  { label: 'TOM', color: '#1DE9E9', shell: '#0A8794' },
  { label: 'CRASH', color: '#2EE89E', shell: '#0E8F5B' },
];

export const animalDrums = {
  id: 'animal-drums',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let hits = 0;
    let streak = 0;
    let sinceLastHit = 1;
    let litIdx = Math.floor(rng() * 4);
    let isRepeat = false;
    let stunT = 0;
    let wrongIdx = -1;
    let done = false;
    let won = false;
    let snappedStick = null;
    const springs = DRUMS.map(() => ctx.spring(1, 360, 12));
    const stickHitT = [0, 0, 0, 0];

    function getDrumPos(i, w, h) {
      // Cleanly inset inside [0.14w .. 0.86w] even on narrow 390px viewports
      const span = Math.min(w * 0.72, 460);
      const x = w * 0.5 - span * 0.5 + (i / 3) * span;
      const y = h * (i === 1 || i === 2 ? 0.63 : 0.72);
      const r = Math.min(50, Math.max(32, w * 0.095));
      return { x, y, r };
    }

    function hitDrum(idx) {
      if (done || stunT > 0) return;
      springs[idx].impulse(10);
      stickHitT[idx] = 0.22;
      if (idx === litIdx) {
        const fastFill = hits > 0 && sinceLastHit < 0.36;
        sinceLastHit = 0;
        hits++;
        streak++;
        ctx.sound.drumPad(idx);
        const pos = getDrumPos(idx, ctx.w, ctx.h);
        ctx.juice.hitstop(streak >= 4 ? 0.03 : 0.02);
        ctx.juice.burst(pos.x, pos.y, { count: streak >= 4 ? 18 : 12, shape: 'note', colors: [DRUMS[idx].color, ctx.palette.yellow, '#FFFFFF'], speed: 250, size: 12 });
        ctx.juice.popWord(
          streak >= 5 ? `🔥 FEVER ×${streak}!!` : fastFill ? 'SPEED FILL!! ⚡' : DRUMS[idx].label + '!!',
          pos.x,
          pos.y - 40,
          streak >= 5 ? ctx.palette.yellow : DRUMS[idx].color,
          streak >= 5 ? 28 : 25
        );
        ctx.progress((hits / p.goal) * 100);
        if (hits >= p.goal) {
          done = true;
          won = true;
          isRepeat = false;
          ctx.sound.gong();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.juice.popWord('DRUM GOD!! 🥁🔥', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.yellow, 38);
          ctx.complete(true, streak >= p.goal ? 160 : 145);
        } else {
          let next = Math.floor(rng() * 4);
          if (p.twist >= 2 && rng() < 0.34) {
            next = litIdx; // Kaizo double-hit beat!
          } else if (!p.doubleBeat && next === litIdx) {
            next = (next + 1) % 4;
          }
          isRepeat = next === litIdx;
          litIdx = next;
        }
      } else {
        streak = 0;
        stunT = 0.22;
        wrongIdx = idx;
        const pos = getDrumPos(idx, ctx.w, ctx.h);
        snappedStick = { x: pos.x, y: pos.y, vx: (idx < 2 ? -1 : 1) * 180, vy: -320, rot: 0, vrot: 16 };
        ctx.sound.bonk();
        ctx.juice.punch(8, 6, 0.05, 9);
        ctx.juice.popWord('STICK SNAP!! 🥁', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 25);
      }
    }

    return {
      _debugState: () => ({ litIdx, isRepeat, stunT, streak, drums: DRUMS.map((_, i) => getDrumPos(i, ctx.w, ctx.h)), hits, goal: p.goal, done, won }),
      onPointerDown(x, y) {
        if (done || stunT > 0) return;
        let bestIdx = -1;
        let bestD = Infinity;
        for (let i = 0; i < 4; i++) {
          const pos = getDrumPos(i, ctx.w, ctx.h);
          const d = Math.hypot(x - pos.x, y - pos.y);
          if (d <= pos.r + 24 && d < bestD) {
            bestD = d;
            bestIdx = i;
          }
        }
        if (bestIdx >= 0) hitDrum(bestIdx);
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3 };
        if (code in map) hitDrum(map[code]);
      },
      update(dt) {
        sinceLastHit += dt;
        for (const sp of springs) sp.step(dt);
        for (let i = 0; i < 4; i++) {
          if (stickHitT[i] > 0) stickHitT[i] = Math.max(0, stickHitT[i] - dt);
        }
        if (snappedStick) {
          snappedStick.vy += 880 * dt;
          snappedStick.x += snappedStick.vx * dt;
          snappedStick.y += snappedStick.vy * dt;
          snappedStick.rot += snappedStick.vrot * dt;
          if (snappedStick.y > (ctx.h || 600) + 60) snappedStick = null;
        }
        if (stunT > 0) {
          stunT = Math.max(0, stunT - dt);
          if (stunT <= 0) wrongIdx = -1;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawOrchestraPit(g, w, h, t);
        if (streak >= 4 || won) {
          ctx.scenes.drawSpeedlines(g, w, h, won ? 0.24 : 0.16, ctx.palette.yellow);
        }

        ctx.scenes.drawComicPill(
          g,
          won ? 'ENCORE SOLO!! 🔥' : stunT > 0 ? 'STUNNED! WATCH THE BEAT!' : streak >= 4 ? `🔥 FEVER SOLO ×${streak} (${hits}/${p.goal})` : `SMASH LIT DRUM: ${hits} / ${p.goal}`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : stunT > 0 ? ctx.palette.magenta : streak >= 4 ? ctx.palette.cyan : ctx.palette.yellow,
          stunT > 0 ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // Wild Shiba Banzai thrashing behind the drum kit!
        ctx.drawPuppet(g, 'shiba', won || streak >= 4 ? 'hyped' : stunT > 0 ? 'shocked' : 'panic', w * 0.5, h * 0.35, Math.min(136, w * 0.29), {
          sticker: true,
          armWave: t * (won || streak >= 4 ? 32 : 24),
          bob: Math.abs(Math.sin(t * 16)) * -10,
          rot: stunT > 0 ? Math.sin(t * 55) * 0.14 : 0,
        });

        // Snapped drumstick flying comically on miss!
        if (snappedStick) {
          g.save();
          g.translate(snappedStick.x, snappedStick.y);
          g.rotate(snappedStick.rot);
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 9;
          g.lineCap = 'round';
          g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.stroke();
          g.strokeStyle = '#F7C97E';
          g.lineWidth = 4.5;
          g.stroke();
          g.restore();
        }

        for (let i = 0; i < 4; i++) {
          const pos = getDrumPos(i, w, h);
          const hot = !done && i === litIdx;
          const isWrong = stunT > 0 && i === wrongIdx;
          const sp = springs[i].v;
          const shellH = pos.r * 0.58;

          g.save();
          g.translate(pos.x, pos.y);
          g.scale(1 + (sp - 1) * 0.14, 1 - (sp - 1) * 0.1);

          // Ground shadow under drum stand
          g.fillStyle = 'rgba(18, 16, 26, 0.42)';
          g.beginPath();
          g.ellipse(0, pos.r * 0.8 + shellH * 0.55, pos.r * 0.92, pos.r * 0.26, 0, 0, Math.PI * 2);
          g.fill();

          // Cel-shaded drum cylinder shell
          g.fillStyle = hot ? DRUMS[i].shell : '#1E1538';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.moveTo(-pos.r * 0.94, 0);
          g.lineTo(-pos.r * 0.94, shellH);
          g.ellipse(0, shellH, pos.r * 0.94, pos.r * 0.52, 0, Math.PI, 0, true);
          g.lineTo(pos.r * 0.94, 0);
          g.closePath();
          g.fill();
          g.stroke();

          // Metallic tension lugs along the drum shell
          const lugCount = 5;
          for (let l = 0; l < lugCount; l++) {
            const frac = (l + 0.5) / lugCount;
            const ang = Math.PI * (0.14 + frac * 0.72);
            const lx = Math.cos(ang) * pos.r * 0.86;
            const ly = Math.sin(ang) * pos.r * 0.44 + shellH * 0.42;
            g.fillStyle = '#DCE6F2';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2;
            g.beginPath();
            g.roundRect(lx - 3.5, ly - 8, 7, 16, 3);
            g.fill();
            g.stroke();
          }

          // Pulsing target aura when lit
          if (hot) {
            const pulseFreq = p.twist >= 2 ? 24 : 18;
            g.strokeStyle = isRepeat ? ctx.palette.cyan : ctx.palette.yellow;
            g.lineWidth = 6;
            g.beginPath();
            g.arc(0, 0, pos.r + 9 + Math.sin(t * pulseFreq) * 4, 0, Math.PI * 2);
            g.stroke();
          }

          // Chrome outer hoop rim
          g.fillStyle = '#DCE6F2';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.arc(0, 0, pos.r, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          // Inner drumhead skin
          g.fillStyle = isWrong ? ctx.palette.magenta : hot ? DRUMS[i].color : '#2A1D4B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.arc(0, 0, pos.r * 0.86, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          // Specular crescent highlight on drumhead
          g.fillStyle = 'rgba(255, 255, 255, 0.24)';
          g.beginPath();
          g.ellipse(-pos.r * 0.22, -pos.r * 0.26, pos.r * 0.42, pos.r * 0.18, -0.35, 0, Math.PI * 2);
          g.fill();

          const txtCol = hot ? (i === 0 ? ctx.palette.cream : ctx.palette.ink) : ctx.palette.cream;
          ctx.scenes.drawCelText(g, hot ? 'HIT!' : DRUMS[i].label, 0, 1, w < 420 ? 13 : 15, txtCol);

          // Animated slamming drumsticks on strike!
          if (stickHitT[i] > 0) {
            const u = stickHitT[i] / 0.22;
            const swing = (1 - u) * 0.85;
            const side = i < 2 ? -1 : 1;
            // Impact shockwave ring
            g.strokeStyle = '#FFFFFF';
            g.globalAlpha = u * 0.85;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(0, 0, pos.r * (0.35 + (1 - u) * 0.7), 0, Math.PI * 2);
            g.stroke();
            g.globalAlpha = 1;

            // Cel-shaded wooden drumstick
            g.save();
            g.translate(side * pos.r * 0.95, -pos.r * 0.85);
            g.rotate(side * (-0.55 - swing));
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 11;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(-side * pos.r * 1.15, pos.r * 0.72);
            g.stroke();
            g.strokeStyle = '#F7C97E';
            g.lineWidth = 5.5;
            g.stroke();
            g.fillStyle = ctx.palette.cream;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(-side * pos.r * 1.15, pos.r * 0.72, 6, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
          }

          g.restore();

          // Consecutive repeat cue above lit drum!
          if (hot && isRepeat) {
            ctx.scenes.drawComicPill(
              g,
              'x2 AGAIN!',
              pos.x,
              pos.y - pos.r - 22 + Math.sin(t * 20) * 3,
              ctx.palette.cyan,
              ctx.palette.ink,
              12,
              -0.05
            );
          }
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
