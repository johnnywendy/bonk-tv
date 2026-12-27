import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 01: ALPACA TRIM! ("SHAVE IT!")
 * Scrub buzzing barber clippers across panicked Alfonso's giant exploding wool afro
 * before the live TV camera switches ON AIR!
 */
const scalingSpec = {
  id: 'alpaca-trim',
  control: 'scrub',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      puffCount: DS.stepLvl(l, [10, 12, 14, 16, 18, 20, 22, 24, 26, 28]),
      brushExtra: DS.lerpLvl(l, 42, 24),
      movingPuffs: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return DS.lerpLvl(lvl, 0.7, 1.35);
  },
};

export const alpacaTrim = {
  id: 'alpaca-trim',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const w0 = ctx.w;
    const h0 = ctx.h;
    const puffCount = pCfg.puffCount;
    const puffs = [];
    function getHeadLayout(w, h) {
      const puppetSize = Math.min(w * 0.56, h * 0.58, 250);
      const puppetY = h * 0.62;
      const headX = w * 0.5;
      const headY = puppetY - puppetSize * 0.27;
      const spreadX = puppetSize * 0.44;
      const spreadY = puppetSize * 0.28;
      return { puppetSize, puppetY, headX, headY, spreadX, spreadY };
    }

    const layout0 = getHeadLayout(w0, h0);
    for (let i = 0; i < puffCount; i++) {
      const ang = (i / puffCount) * Math.PI * 2 + (i % 2) * 0.25;
      const dist = 0.22 + (i % 3) * 0.35;
      const ox = Math.cos(ang) * dist;
      const oy = Math.sin(ang) * dist;
      puffs.push({
        ox,
        oy,
        driftX: 0,
        nx: (layout0.headX + ox * layout0.spreadX) / Math.max(1, w0),
        ny: (layout0.headY + oy * layout0.spreadY) / Math.max(1, h0),
        r: 25 + (i % 4) * 4,
        shaved: false,
        wobble: rng() * 6.28,
      });
    }

    function syncPuffCoords(w, h) {
      const { headX, headY, spreadX, spreadY } = getHeadLayout(w, h);
      for (const p of puffs) {
        p.nx = (headX + (p.ox + p.driftX) * spreadX) / Math.max(1, w);
        p.ny = (headY + p.oy * spreadY) / Math.max(1, h);
      }
    }

    let shavedCount = 0;
    let elapsed = 0;
    let clipperX = w0 * 0.72;
    let clipperY = h0 * 0.52;
    let fingerX = clipperX;
    let fingerY = clipperY;
    let touchOffsetActive = false;
    let buzzing = false;
    let done = false;
    const bounce = ctx.spring(1, 320, 14);
    let lastSnipAt = 0;

    function trimAt(x, y, w, h) {
      if (done) return;
      syncPuffCoords(w, h);
      clipperX = x;
      clipperY = y;
      const hitPad = pCfg.brushExtra * DS.viewportScale(w, h).s;
      for (const p of puffs) {
        if (p.shaved) continue;
        const px = p.nx * w;
        const py = p.ny * h;
        if (Math.hypot(x - px, y - py) < p.r + hitPad) {
          p.shaved = true;
          shavedCount++;
          bounce.impulse(4.8);
          ctx.juice.burst(px, py, {
            count: 7,
            shape: 'wool',
            colors: ['#FFFFFF', '#FFF2D6', '#E8D9C0'],
            speed: 240,
            size: 13,
          });
          if (elapsed - lastSnipAt > 0.075) {
            lastSnipAt = elapsed;
            ctx.sound.snip();
            const word = ctx.words.snip[shavedCount % ctx.words.snip.length];
            ctx.juice.popWord(word, px, py - 14, ctx.palette.yellow, 24);
            ctx.juice.punch((Math.random() - 0.5) * 8, -4, 0.02, 5);
          }
          const pct = (shavedCount / puffCount) * 100;
          ctx.progress(pct);
          if (shavedCount >= puffCount) {
            done = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.yellow);
            ctx.juice.popWord('FABULOUS!!', w * 0.5, h * 0.25, ctx.palette.mint, 38);
            ctx.complete(true, 120);
          }
        }
      }
    }

    return {
      _debugState: () => ({ puffs, shavedCount, puffCount, done }),
      onPointerDown(x, y, e) {
        const yOff = ctx.touchYOffset ? ctx.touchYOffset(e, 40) : 0;
        fingerX = x;
        fingerY = y;
        touchOffsetActive = yOff < 0;
        buzzing = true;
        trimAt(x, y + yOff, ctx.w, ctx.h);
      },
      onPointerMove(x, y, _dx, _dy, down, e) {
        const yOff = ctx.touchYOffset ? ctx.touchYOffset(e, 40) : 0;
        fingerX = x;
        fingerY = y;
        touchOffsetActive = down && yOff < 0;
        clipperX = x;
        clipperY = y + yOff;
        buzzing = down;
        if (down) trimAt(x, y + yOff, ctx.w, ctx.h);
      },
      onPointerUp() {
        buzzing = false;
        touchOffsetActive = false;
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          syncPuffCoords(ctx.w, ctx.h);
          const next = puffs.find((p) => !p.shaved);
          if (next) trimAt(next.nx * ctx.w, next.ny * ctx.h, ctx.w, ctx.h);
        }
      },
      update(dt, t, w, h) {
        elapsed += dt;
        bounce.step(dt);
        if (pCfg.movingPuffs && !done) {
          for (const p of puffs) {
            if (!p.shaved) p.driftX += Math.sin(t * 6 + p.wobble) * 0.16 * dt;
          }
        }
        syncPuffCoords(w || ctx.w, h || ctx.h);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        syncPuffCoords(w, h);
        ctx.scenes.drawNewsroom(g, w, h, t);

        // Flashing REC ● LIVE tally top-left with dynamic remaining time (obscured under hidden_clock!)
        const recBlink = Math.sin(t * 9) > 0;
        const hideClock = ctx.mutator?.id === 'hidden_clock';
        const remainSec = Math.max(1, Math.ceil(Math.max(0, (ctx.durationSec || 5) - elapsed)));
        const liveLabel = done
          ? '● ON AIR!!'
          : ctx.isPreRoll
          ? '○ STAND BY'
          : recBlink
          ? (hideClock ? '● LIVE IN ???' : `● LIVE IN ${remainSec}s!`)
          : '○ SHAVE FAST!';
        ctx.scenes.drawComicPill(
          g,
          liveLabel,
          w < 460 ? 96 : 114,
          30,
          done ? ctx.palette.mint : ctx.palette.magenta,
          done ? ctx.palette.ink : ctx.palette.cream,
          13
        );

        // Progress badge top-right
        const left = puffCount - shavedCount;
        ctx.scenes.drawComicPill(
          g,
          done ? 'SPARKLING!' : `WOOL LEFT: ${left}`,
          w - (w < 460 ? 92 : 108),
          30,
          ctx.palette.yellow,
          ctx.palette.ink,
          13,
          0.03
        );

        // Giant Alfonso the Alpaca starring center stage!
        const b = bounce.v;
        const { puppetSize, puppetY, headY } = getHeadLayout(w, h);
        const expr = done ? 'smug' : left <= 4 ? 'shocked' : 'panic';
        const shakeX = done ? 0 : Math.sin(t * 36) * (buzzing ? 4 : 1.5);
        ctx.drawPuppet(g, 'alpaca', expr, w * 0.5 + shakeX, puppetY, puppetSize, {
          sx: 1 + (b - 1) * 0.14,
          sy: 1 - (b - 1) * 0.12,
          armWave: done ? t * 6 : t * 18,
        });

        // Sculpted cel-shaded wool afro clouds anchored to Alfonso's head!
        const rScale = Math.min(1.08, puppetSize / 215);
        for (const p of puffs) {
          if (p.shaved) continue;
          const px = p.nx * w + Math.sin(t * 5 + p.wobble) * 3;
          const py = p.ny * h + Math.cos(t * 4.2 + p.wobble) * 2.5;
          const pr = p.r * rScale;
          g.save();
          g.translate(px, py);
          g.fillStyle = '#FFFDF7';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.2;
          g.beginPath();
          g.arc(-pr * 0.34, 4, pr * 0.68, 0, Math.PI * 2);
          g.arc(pr * 0.34, 4, pr * 0.66, 0, Math.PI * 2);
          g.arc(0, -pr * 0.25, pr * 0.76, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          // Soft wool cel highlight
          g.fillStyle = '#EDE0CE';
          g.beginPath();
          g.arc(pr * 0.16, pr * 0.14, pr * 0.38, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }

        // Draw Alfonso's speech bubble ON TOP of wool so it's 100% readable & unclipped!
        const speechText = done ? 'LOOKING SHARP!!' : left < puffCount / 2 ? 'MY POMPADOUR!!' : 'BUZZ IT OFF!!';
        ctx.drawSpeech(g, speechText, w * 0.5, h * 0.84, 'center');

        // Sparkle crown when completely shaved!
        if (done) {
          for (let i = 0; i < 4; i++) {
            const sx = w * 0.5 + Math.cos(t * 4 + i * 1.57) * (puppetSize * 0.34);
            const sy = headY + Math.sin(t * 4 + i * 1.57) * 22;
            ctx.scenes.drawCelText(g, '✦', sx, sy, 28, ctx.palette.yellow);
          }
        }

        // Subtle thumb handle & tether when touch offset lifts clippers above finger
        if (touchOffsetActive && buzzing) {
          g.save();
          g.strokeStyle = 'rgba(255, 246, 229, 0.65)';
          g.lineWidth = 3;
          g.setLineDash([5, 5]);
          g.beginPath();
          g.moveTo(fingerX, fingerY);
          g.lineTo(clipperX, clipperY + 18);
          g.stroke();
          g.setLineDash([]);
          g.fillStyle = 'rgba(255, 224, 51, 0.22)';
          g.strokeStyle = 'rgba(255, 246, 229, 0.72)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(fingerX, fingerY, 14, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }

        // Buzzing illustrated chrome barber clippers!
        const jx = buzzing ? (Math.random() - 0.5) * 6 : 0;
        const jy = buzzing ? (Math.random() - 0.5) * 6 : 0;
        ctx.drawProp(g, 'clippers', clipperX + jx, clipperY + jy, 92, 92, buzzing ? -0.22 : 0.08);

        if (!done && shavedCount === 0) {
          ctx.scenes.drawCelText(g, 'RUB / SCRUB THE WOOL!', w * 0.5, h * 0.91, 18, ctx.palette.yellow);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(shavedCount >= Math.ceil(puffCount * 0.85), 0);
        }
      },
      destroy() {},
    };
  },
};
