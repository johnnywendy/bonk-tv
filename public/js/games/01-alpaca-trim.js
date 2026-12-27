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
    const styles = [
      { id: 'crown', name: 'GOLDEN CROWN', badge: '👑', line: "I'M A KING!!" },
      { id: 'mohawk', name: 'PUNK MOHAWK', badge: '⚡', line: 'ROCK ON!!' },
      { id: 'shiny', name: 'AERODYNAMIC', badge: '✨', line: 'SO SHINY!!' },
    ];
    const revealStyle = styles[Math.floor(rng() * styles.length)];

    // Sensitive Pink Ear & (LVL 6+) Sleeping Pigeon hazards perched just outside Alfonso's wool halo!
    const hazards = [
      { kind: 'ear', ox: -1.08, oy: 0.16, r: 17, hitFlash: 0 },
      { kind: 'ear', ox: 1.08, oy: 0.16, r: 17, hitFlash: 0 },
    ];
    if (ctx.difficulty >= 6) {
      hazards.push({ kind: 'pigeon', ox: 0.0, oy: -1.16, r: 18, hitFlash: 0 });
    }

    for (let i = 0; i < puffCount; i++) {
      const ang = (i / puffCount) * Math.PI * 2 + (i % 2) * 0.25;
      const dist = 0.18 + (i % 3) * 0.23;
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
      for (const hz of hazards) {
        hz.x = headX + hz.ox * spreadX;
        hz.y = headY + hz.oy * spreadY;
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
    let stunT = 0;
    let nicks = 0;
    let done = false;
    const bounce = ctx.spring(1, 320, 14);
    let lastSnipAt = 0;

    function trimAt(x, y, w, h) {
      if (done || stunT > 0) return;
      syncPuffCoords(w, h);
      clipperX = x;
      clipperY = y;

      // Check sensitive pink ear / sleeping pigeon hazards (only if not directly centered on a wool puff)
      const sScale = DS.viewportScale(w, h).s;
      const onPuffCore = puffs.some((p) => !p.shaved && Math.hypot(x - p.nx * w, y - p.ny * h) < p.r * 0.7);
      if (!onPuffCore) {
        for (const hz of hazards) {
          if (Math.hypot(x - hz.x, y - hz.y) < hz.r * sScale + 6) {
            hz.hitFlash = 0.5;
            stunT = 0.34;
            nicks += 1;
            bounce.impulse(-6);
            ctx.sound.bonk();
            ctx.juice.punch(10, -6, 0.06, 10);
            ctx.juice.popWord(hz.kind === 'pigeon' ? 'COO!! ANGRY BIRD!!' : 'OUCH!! MY EAR!!', hz.x, hz.y - 24, ctx.palette.magenta, 26);
            const regrow = puffs.find((p) => p.shaved);
            if (regrow) {
              regrow.shaved = false;
              shavedCount = Math.max(0, shavedCount - 1);
              ctx.progress((shavedCount / puffCount) * 100);
            }
            if (ctx.difficulty >= 7 && nicks >= 3) {
              done = true;
              ctx.juice.popWord('BAD HAIRCUT!!', w * 0.5, h * 0.45, ctx.palette.magenta, 34);
              ctx.complete(false, 0);
            }
            return;
          }
        }
      }

      const hitPad = pCfg.brushExtra * sScale;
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
            ctx.juice.popWord(`${revealStyle.badge} ${revealStyle.name}!!`, w * 0.5, h * 0.25, ctx.palette.mint, 36);
            ctx.complete(true, 120);
          }
        }
      }
    }

    return {
      _debugState: () => ({ puffs, hazards, shavedCount, puffCount, nicks, stunT, done }),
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
        if (stunT > 0) stunT = Math.max(0, stunT - dt);
        for (const hz of hazards) {
          if (hz.hitFlash > 0) hz.hitFlash = Math.max(0, hz.hitFlash - dt);
        }
        if (pCfg.movingPuffs && !done) {
          for (const p of puffs) {
            if (!p.shaved) p.driftX += Math.sin(t * 6 + p.wobble) * 0.14 * dt;
          }
        }
        syncPuffCoords(w || ctx.w, h || ctx.h);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        syncPuffCoords(w, h);
        ctx.scenes.drawNewsroom(g, w, h, t);

        const recBlink = Math.sin(t * 9) > 0;
        const hideClock = ctx.mutator?.id === 'hidden_clock';
        const remainSec = Math.max(1, Math.ceil(Math.max(0, (ctx.durationSec || 5) - elapsed)));
        const liveLabel = done
          ? '● ON AIR!!'
          : ctx.isPreRoll
          ? '○ STAND BY'
          : recBlink
          ? (hideClock ? '● LIVE IN ???' : `● LIVE IN ${remainSec}s!`)
          : '○ DODGE EARS!';
        ctx.scenes.drawComicPill(
          g,
          liveLabel,
          w < 460 ? 96 : 114,
          30,
          done ? ctx.palette.mint : ctx.palette.magenta,
          done ? ctx.palette.ink : ctx.palette.cream,
          13
        );

        const left = puffCount - shavedCount;
        ctx.scenes.drawComicPill(
          g,
          done ? `${revealStyle.badge} ${revealStyle.name}!` : `WOOL LEFT: ${left}`,
          w - (w < 460 ? 92 : 108),
          30,
          ctx.palette.yellow,
          ctx.palette.ink,
          13,
          0.03
        );

        const b = bounce.v;
        const { puppetSize, puppetY, headY } = getHeadLayout(w, h);
        const expr = done ? 'smug' : stunT > 0 ? 'shocked' : left <= 4 ? 'shocked' : 'panic';
        const shakeX = done ? 0 : Math.sin(t * 36) * (stunT > 0 ? 7 : buzzing ? 4 : 1.5);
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
          g.fillStyle = '#EDE0CE';
          g.beginPath();
          g.arc(pr * 0.16, pr * 0.14, pr * 0.38, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }

        // Sensitive Pink Ears & Sleeping Pigeon hazards with pulsing magenta no-nick rings!
        if (!done) {
          for (const hz of hazards) {
            const pulse = 1 + Math.sin(t * 10) * 0.1;
            const hr = hz.r * DS.viewportScale(w, h).s;
            g.save();
            g.translate(hz.x, hz.y);
            g.strokeStyle = hz.hitFlash > 0 ? '#FFFFFF' : ctx.palette.magenta;
            g.lineWidth = 3.5;
            g.setLineDash([5, 4]);
            g.beginPath();
            g.arc(0, 0, hr * 1.25 * pulse, 0, Math.PI * 2);
            g.stroke();
            g.setLineDash([]);
            g.fillStyle = hz.kind === 'pigeon' ? '#94A3B8' : '#FF85B3';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.beginPath();
            g.arc(0, 0, hr * 0.85, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            ctx.scenes.drawCelText(g, hz.kind === 'pigeon' ? '🐦' : '👂', 0, 1, 18, ctx.palette.ink);
            g.restore();
          }
        }

        // Comedic Haircut Reveal prop on Alfonso's head when shaved!
        if (done && shavedCount >= puffCount) {
          g.save();
          if (revealStyle.id === 'crown') {
            ctx.scenes.drawCelText(g, '👑', w * 0.5, headY - puppetSize * 0.22, 48, ctx.palette.yellow);
          } else if (revealStyle.id === 'mohawk') {
            g.fillStyle = ctx.palette.magenta;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(w * 0.5 - 24, headY - 6);
            g.lineTo(w * 0.5 - 12, headY - 56);
            g.lineTo(w * 0.5, headY - 40);
            g.lineTo(w * 0.5 + 10, headY - 62);
            g.lineTo(w * 0.5 + 24, headY - 6);
            g.closePath();
            g.fill();
            g.stroke();
          } else {
            ctx.scenes.drawCelText(g, '✨', w * 0.5 - 22, headY - 26, 32, ctx.palette.yellow);
            ctx.scenes.drawCelText(g, '✨', w * 0.5 + 24, headY - 18, 28, ctx.palette.cyan);
          }
          g.restore();
        }

        const speechText = done
          ? revealStyle.line
          : stunT > 0
          ? 'WATCH THE EARS!!'
          : left < puffCount / 2
          ? 'MY POMPADOUR!!'
          : 'BUZZ WOOL — DODGE 👂!';
        ctx.drawSpeech(g, speechText, w * 0.5, h * 0.84, 'center');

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

        const jx = buzzing ? (Math.random() - 0.5) * 6 : 0;
        const jy = buzzing ? (Math.random() - 0.5) * 6 : 0;
        ctx.drawProp(g, 'clippers', clipperX + jx, clipperY + jy, 92, 92, stunT > 0 ? 0.6 : buzzing ? -0.22 : 0.08);

        if (!done && shavedCount === 0) {
          ctx.scenes.drawCelText(g, 'SCRUB WOOL — AVOID 👂 EARS!', w * 0.5, h * 0.91, 17, ctx.palette.yellow);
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
