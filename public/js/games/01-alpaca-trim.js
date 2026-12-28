import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 01: ALPACA TRIM! ("SHAVE IT!")
 * PERSPECTIVE: HYPER-ZOOM MACRO (Dressing-Room Barber Close-Up)
 * Alfonso's massive woolly head fills 80% of the frame under warm bokeh vanity bulbs.
 * Buzz giant foreground chrome clippers through his overgrown wool curls while dodging
 * his physically twitching pink ears (and snoozing crown pigeon at LVL 6+)!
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
    const fallingCurls = [];

    // Hyper-Zoom Macro layout: Alfonso's massive face & towering pompadour fill ~85% of the frame!
    function getHeadLayout(w, h) {
      const faceR = Math.min(w * 0.42, h * 0.30, 174);
      const faceX = w * 0.5;
      const faceY = h * 0.58;
      const headX = faceX;
      const headY = faceY - faceR * 0.88;
      const spreadX = faceR * 0.90;
      const spreadY = faceR * 0.62;
      return { faceR, faceX, faceY, headX, headY, spreadX, spreadY };
    }

    const layout0 = getHeadLayout(w0, h0);
    const styles = [
      { id: 'crown', name: 'GOLDEN CROWN', badge: '👑' },
      { id: 'mohawk', name: 'PUNK MOHAWK', badge: '⚡' },
      { id: 'shiny', name: 'CHROME SHINE', badge: '✨' },
    ];
    const revealStyle = styles[Math.floor(rng() * styles.length)];

    // Physical Macro Ear hazards (anchored right to Alfonso's actual ear tips) + LVL 6+ Pigeon!
    const hazards = [
      { kind: 'ear', side: -1, ox: -1.16, oy: 0.48, r: 22, hitFlash: 0, flinch: 0 },
      { kind: 'ear', side: 1, ox: 1.16, oy: 0.48, r: 22, hitFlash: 0, flinch: 0 },
    ];
    if (ctx.difficulty >= 6) {
      hazards.push({ kind: 'pigeon', side: 0, ox: 0.0, oy: -1.14, r: 20, hitFlash: 0, flinch: 0 });
    }

    for (let i = 0; i < puffCount; i++) {
      const ang = (i / puffCount) * Math.PI * 2 + (i % 2) * 0.22;
      const dist = 0.14 + (i % 3) * 0.31;
      const ox = Math.cos(ang) * dist;
      const oy = Math.sin(ang) * dist * 0.95;
      puffs.push({
        ox,
        oy,
        driftX: 0,
        nx: (layout0.headX + ox * layout0.spreadX) / Math.max(1, w0),
        ny: (layout0.headY + oy * layout0.spreadY) / Math.max(1, h0),
        r: 30 + (i % 4) * 5,
        shaved: false,
        wobble: rng() * 6.28,
        curlRot: (rng() - 0.5) * 1.4,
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
    let clipperX = w0 * 0.78;
    let clipperY = h0 * 0.36;
    let buzzing = false;
    let stunT = 0;
    let nicks = 0;
    let done = false;
    let snipFlashT = 0;
    const bounce = ctx.spring(1, 320, 14);
    let lastSnipAt = 0;

    function trimAt(x, y, w, h) {
      if (done || stunT > 0) return;
      syncPuffCoords(w, h);
      clipperX = x;
      clipperY = y;

      const sScale = DS.viewportScale(w, h).s;
      const onPuffCore = puffs.some((p) => !p.shaved && Math.hypot(x - p.nx * w, y - p.ny * h) < p.r * 0.74);
      if (!onPuffCore) {
        for (const hz of hazards) {
          if (Math.hypot(x - hz.x, y - hz.y) < hz.r * sScale + 6) {
            hz.hitFlash = 0.55;
            stunT = 0.34;
            nicks += 1;
            bounce.impulse(-6.5);
            ctx.sound.bonk();
            ctx.juice.punch(10, -6, 0.06, 10);
            ctx.juice.popWord(hz.kind === 'pigeon' ? 'COO!!' : 'OUCH!!', hz.x, hz.y - 26, ctx.palette.magenta, 28);
            const regrow = puffs.find((p) => p.shaved);
            if (regrow) {
              regrow.shaved = false;
              shavedCount = Math.max(0, shavedCount - 1);
              ctx.progress((shavedCount / puffCount) * 100);
            }
            if (ctx.difficulty >= 7 && nicks >= 3) {
              done = true;
              ctx.juice.popWord('BAD CUT!!', w * 0.5, h * 0.45, ctx.palette.magenta, 34);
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
          snipFlashT = 0.14;
          bounce.impulse(4.8);
          fallingCurls.push({
            x: px,
            y: py,
            vx: (rng() - 0.5) * 190 + (px < w * 0.5 ? -50 : 50),
            vy: -90 - rng() * 90,
            rot: rng() * 6.28,
            vrot: (rng() - 0.5) * 11,
            size: p.r * 0.85,
            life: 1,
          });
          ctx.juice.burst(px, py, {
            count: 6,
            shape: 'wool',
            colors: ['#FFFFFF', '#FFF2D6', '#E8D9C0'],
            speed: 230,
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
            ctx.juice.popWord(`${revealStyle.badge} ${revealStyle.name}!!`, w * 0.5, h * 0.22, ctx.palette.mint, 32);
            ctx.complete(true, 120);
          }
        }
      }
    }

    function drawMacroEar(g, hz, faceX, faceY, faceR, t, nearClipper) {
      const side = hz.side;
      const flinchAmt = hz.hitFlash > 0 ? 1 : nearClipper ? 0.65 : 0;
      const baseX = faceX + side * faceR * 0.72;
      const baseY = faceY - faceR * 0.36;
      const earAng = side * (0.48 + flinchAmt * 0.36) + (flinchAmt > 0 ? Math.sin(t * 48) * 0.08 : Math.sin(t * 3.5 + side) * 0.03);
      const earLen = faceR * 0.74;
      const earW = faceR * 0.33;

      g.save();
      g.translate(baseX, baseY);
      g.rotate(earAng);

      g.fillStyle = hz.hitFlash > 0 ? '#FF2E88' : flinchAmt > 0.3 ? '#FFD1DC' : '#F4DFC1';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(0, -earLen * 0.5, earW * 0.68, earLen * 0.56, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = hz.hitFlash > 0 ? '#FFE033' : flinchAmt > 0.3 ? '#FF4D94' : '#FF8FB8';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(0, -earLen * 0.46, earW * 0.38, earLen * 0.37, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      if (!done && (flinchAmt > 0.25 || hz.hitFlash > 0)) {
        g.strokeStyle = hz.hitFlash > 0 ? '#FFFFFF' : '#FF2E88';
        g.lineWidth = 3.5;
        g.setLineDash([6, 5]);
        g.beginPath();
        g.ellipse(0, -earLen * 0.52, earW * 0.92, earLen * 0.66, 0, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }
      g.restore();

      if (hz.hitFlash > 0) {
        g.save();
        g.translate(hz.x, hz.y);
        for (let k = 0; k < 4; k++) {
          const a = t * 14 + k * (Math.PI / 2);
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
          g.lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
          g.stroke();
        }
        g.restore();
      }
    }

    function drawFluffyWoolPuff(g, px, py, pr, rot) {
      g.save();
      g.translate(px, py);
      g.rotate(rot);
      const lobes = [
        [-pr * 0.36, 4, pr * 0.62],
        [pr * 0.36, 4, pr * 0.6],
        [0, -pr * 0.26, pr * 0.72],
        [0, 6, pr * 0.56],
      ];
      // 1. Soft drop shadow underneath
      g.fillStyle = 'rgba(138, 108, 72, 0.25)';
      for (const [lx, ly, lr] of lobes) {
        g.beginPath();
        g.arc(lx + 4, ly + 6, lr, 0, Math.PI * 2);
        g.fill();
      }
      // 2. Outer thick ink contour pass (eliminates ugly internal overlapping circle lines!)
      g.fillStyle = ctx.palette.ink;
      for (const [lx, ly, lr] of lobes) {
        g.beginPath();
        g.arc(lx, ly, lr + 4.4, 0, Math.PI * 2);
        g.fill();
      }
      // 3. Soft warm cream shading pass
      g.fillStyle = '#F3E5D0';
      for (const [lx, ly, lr] of lobes) {
        g.beginPath();
        g.arc(lx, ly, lr, 0, Math.PI * 2);
        g.fill();
      }
      // 4. Bright fluffy top highlight
      g.fillStyle = '#FFFDF7';
      for (const [lx, ly, lr] of lobes) {
        g.beginPath();
        g.arc(lx - 1.5, ly - 3, lr * 0.84, 0, Math.PI * 2);
        g.fill();
      }
      // 5. Single cute curly spiral accent inside puff
      g.strokeStyle = '#C9B290';
      g.lineWidth = 2.6;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(0, 0, pr * 0.28, 0.35, Math.PI * 1.55);
      g.stroke();
      g.restore();
    }

    function drawMacroClippers(g, x, y, w, h, t) {
      const vibX = buzzing && stunT <= 0 ? Math.sin(t * 95) * 2.8 : 0;
      const vibY = buzzing && stunT <= 0 ? Math.cos(t * 88) * 2.2 : 0;
      const ang = stunT > 0 ? -0.65 + Math.sin(t * 40) * 0.25 : -0.32;
      const sc = Math.min(1.16, Math.max(0.88, w / 390));

      g.save();
      // Coiled black salon cord curving cleanly down-right BELOW the barber's hand (never across face!)
      const tailX = x + vibX + Math.sin(-ang) * 96 * sc;
      const tailY = y + vibY + Math.cos(-ang) * 96 * sc;
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 9;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(tailX, tailY);
      g.bezierCurveTo(tailX + 26, tailY + 90, w * 0.96, h * 0.92, w + 28, h + 18);
      g.stroke();
      g.strokeStyle = '#475569';
      g.lineWidth = 3.5;
      g.stroke();

      g.translate(x + vibX, y + vibY);
      g.rotate(ang);
      g.scale(sc, sc);

      // Vibrating buzz arcs around blade tip when active!
      if (buzzing && stunT <= 0) {
        g.strokeStyle = snipFlashT > 0 ? '#FFE033' : 'rgba(29, 233, 233, 0.85)';
        g.lineWidth = 3.5;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.arc(s * 30, -24, 16, s < 0 ? Math.PI * 0.75 : -Math.PI * 0.25, s < 0 ? Math.PI * 1.35 : Math.PI * 0.35);
          g.stroke();
        }
      }

      // Drop shadow cast onto Alfonso's wool
      g.fillStyle = 'rgba(18, 16, 26, 0.26)';
      g.beginPath();
      g.roundRect(-24 + 8, -22 + 10, 48, 110, 18);
      g.fill();

      // Stainless steel clipper comb teeth
      g.fillStyle = '#E2E8F0';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(-28, -32, 56, 24, 5);
      g.fill();
      g.stroke();
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 2.6;
      for (let tx = -22; tx <= 22; tx += 7.3) {
        g.beginPath();
        g.moveTo(tx, -32);
        g.lineTo(tx, -19);
        g.stroke();
      }
      g.fillStyle = '#FFFFFF';
      g.fillRect(-23, -16, 46, 4);

      // Chunky red-and-chrome retro barbershop clipper body
      const bodyGrad = g.createLinearGradient(-24, 0, 26, 0);
      bodyGrad.addColorStop(0, '#FF4D79');
      bodyGrad.addColorStop(0.55, '#E11D48');
      bodyGrad.addColorStop(1, '#9F1239');
      g.fillStyle = stunT > 0 ? '#94A3B8' : bodyGrad;
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4.5;
      g.beginPath();
      g.moveTo(-25, -10);
      g.lineTo(25, -10);
      g.lineTo(20, 84);
      g.quadraticCurveTo(0, 98, -20, 84);
      g.closePath();
      g.fill();
      g.stroke();

      // Chrome racing stripe + thumb toggle + LED progress bar
      g.fillStyle = '#F8FAFC';
      g.fillRect(-5, -6, 10, 82);
      g.fillStyle = buzzing ? ctx.palette.mint : ctx.palette.yellow;
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(-14, 10, 28, 14, 6);
      g.fill();
      g.stroke();

      const pct = shavedCount / Math.max(1, puffCount);
      g.fillStyle = '#12101A';
      g.beginPath();
      g.roundRect(-12, 32, 24, 24, 5);
      g.fill();
      g.fillStyle = done ? ctx.palette.mint : ctx.palette.cyan;
      const fillH = Math.round(18 * pct);
      g.fillRect(-9, 53 - fillH, 18, fillH);

      // Chunky cartoon barber's gloved fingers gripping the lower clipper handle!
      g.fillStyle = '#FFFDF7';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4;
      for (let fi = 0; fi < 3; fi++) {
        g.beginPath();
        g.roundRect(-30, 52 + fi * 13, 24, 12, 6);
        g.fill();
        g.stroke();
      }
      // Wrapping barber thumb on right side of handle
      g.beginPath();
      g.roundRect(10, 48, 22, 16, 7);
      g.fill();
      g.stroke();
      g.restore();
    }

    return {
      _debugState: () => ({ puffs, hazards, shavedCount, puffCount, nicks, stunT, done }),
      onPointerDown(x, y, e) {
        const yOff = ctx.touchYOffset ? ctx.touchYOffset(e, 40) : 0;
        buzzing = true;
        trimAt(x, y + yOff, ctx.w, ctx.h);
      },
      onPointerMove(x, y, _dx, _dy, down, e) {
        const yOff = ctx.touchYOffset ? ctx.touchYOffset(e, 40) : 0;
        clipperX = x;
        clipperY = y + yOff;
        buzzing = down;
        if (down) trimAt(x, y + yOff, ctx.w, ctx.h);
      },
      onPointerUp() {
        buzzing = false;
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
        if (snipFlashT > 0) snipFlashT = Math.max(0, snipFlashT - dt);
        for (const hz of hazards) {
          if (hz.hitFlash > 0) hz.hitFlash = Math.max(0, hz.hitFlash - dt);
        }
        if (pCfg.movingPuffs && !done) {
          for (const p of puffs) {
            if (!p.shaved) p.driftX += Math.sin(t * 6 + p.wobble) * 0.14 * dt;
          }
        }
        for (let i = fallingCurls.length - 1; i >= 0; i--) {
          const fc = fallingCurls[i];
          fc.vy += 680 * dt;
          fc.x += fc.vx * dt;
          fc.y += fc.vy * dt;
          fc.rot += fc.vrot * dt;
          fc.life -= dt * 1.15;
          if (fc.life <= 0) fallingCurls.splice(i, 1);
        }
        syncPuffCoords(w || ctx.w, h || ctx.h);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        syncPuffCoords(w, h);

        // 1. Shallow-DOF Dressing-Room Vanity Mirror Bokeh Backdrop!
        CINE.drawMacroBokehBackdrop(g, w, h, t, {
          topColor: '#2B1545',
          midColor: '#5B236E',
          botColor: '#1F1033',
          orbCount: 16,
        });

        // Physical Hollywood Dressing-Room Vanity Mirror Wood Frame & Mounted Lightbulbs!
        g.save();
        g.fillStyle = '#3B1E12';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(0, 0, 20, h);
        g.fillRect(w - 20, 0, 20, h);
        g.strokeRect(-2, -2, 22, h + 4);
        g.strokeRect(w - 20, -2, 22, h + 4);
        for (const side of [-1, 1]) {
          for (let b = 0; b < 4; b++) {
            const bx = side < 0 ? 12 : w - 12;
            const by = 68 + b * 96;
            const radG = g.createRadialGradient(bx, by, 4, bx, by, 34);
            radG.addColorStop(0, 'rgba(255, 252, 220, 0.96)');
            radG.addColorStop(0.42, 'rgba(255, 214, 90, 0.45)');
            radG.addColorStop(1, 'rgba(255, 214, 90, 0)');
            g.fillStyle = radG;
            g.beginPath();
            g.arc(bx, by, 34, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#FFFBEB';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(bx, by, 8.5, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
        }
        g.restore();

        // 2. Massive Hyper-Zoom Alfonso (fills ~85% of screen!)
        const { faceR, faceX, faceY, headX, headY } = getHeadLayout(w, h);
        const b = bounce.v;
        const left = puffCount - shavedCount;
        const shakeX = done ? 0 : Math.sin(t * 36) * (stunT > 0 ? 8 : buzzing ? 3.5 : 1.2);
        const fx = faceX + shakeX;
        const fy = faceY;

        g.save();
        g.translate(fx, fy);
        g.scale(1 + (b - 1) * 0.08, 1 - (b - 1) * 0.07);
        g.translate(-fx, -fy);

        // Striped Red-and-White Barber Cape draped across lower shoulders!
        g.save();
        g.fillStyle = '#FFFDF7';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(fx - faceR * 1.45, h + 20);
        g.quadraticCurveTo(fx - faceR * 0.95, fy + faceR * 0.72, fx, fy + faceR * 0.62);
        g.quadraticCurveTo(fx + faceR * 0.95, fy + faceR * 0.72, fx + faceR * 1.45, h + 20);
        g.closePath();
        g.fill();
        g.save();
        g.clip();
        g.fillStyle = '#EF4444';
        for (let sx = -6; sx <= 6; sx++) {
          g.beginPath();
          g.moveTo(fx + sx * 36, fy + faceR * 0.5);
          g.lineTo(fx + sx * 36 + 15, fy + faceR * 0.5);
          g.lineTo(fx + sx * 52 + 24, h + 24);
          g.lineTo(fx + sx * 52 + 4, h + 24);
          g.closePath();
          g.fill();
        }
        g.restore();
        g.stroke();

        // Barber cape neck clasp + peeking red news-anchor bowtie!
        g.fillStyle = '#FFE033';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(fx, fy + faceR * 0.74, faceR * 0.42, faceR * 0.16, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Physical macro pink ears behind head contour
        for (const hz of hazards) {
          if (hz.kind !== 'ear') continue;
          const nearClipper = Math.hypot(clipperX - hz.x, clipperY - hz.y) < hz.r * 2.4;
          drawMacroEar(g, hz, fx, fy, faceR, t, nearClipper);
        }

        // Giant Hyper-Zoom Alfonso Head Contour
        const furGrad = g.createRadialGradient(fx - faceR * 0.22, fy - faceR * 0.2, faceR * 0.12, fx, fy, faceR * 1.15);
        furGrad.addColorStop(0, '#FFF8E8');
        furGrad.addColorStop(0.68, '#F4DFC1');
        furGrad.addColorStop(1, '#DFC096');
        g.fillStyle = furGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5.5;
        g.beginPath();
        g.ellipse(fx, fy - faceR * 0.04, faceR * 0.94, faceR * 0.96, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Rosy nervous cheeks
        g.fillStyle = stunT > 0 ? 'rgba(255, 46, 136, 0.52)' : 'rgba(255, 133, 179, 0.36)';
        g.beginPath();
        g.ellipse(fx - faceR * 0.54, fy + faceR * 0.12, faceR * 0.2, faceR * 0.12, 0, 0, Math.PI * 2);
        g.ellipse(fx + faceR * 0.54, fy + faceR * 0.12, faceR * 0.2, faceR * 0.12, 0, 0, Math.PI * 2);
        g.fill();

        // Expressive Macro Eyes tracking the clippers in real time!
        const eyeY = fy - faceR * 0.06;
        const eyeSpacing = faceR * 0.36;
        const eyeR = faceR * 0.22;
        const lookAng = Math.atan2(clipperY - eyeY, clipperX - fx);
        const lookMag = done ? 0 : Math.min(eyeR * 0.44, Math.hypot(clipperX - fx, clipperY - eyeY) * 0.06);

        for (const side of [-1, 1]) {
          const ex = fx + side * eyeSpacing;
          g.fillStyle = '#FFFFFF';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.ellipse(ex, eyeY, eyeR * 0.95, eyeR * (stunT > 0 ? 1.15 : 1.04), 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          if (done) {
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 5.5;
            g.lineCap = 'round';
            g.beginPath();
            g.arc(ex, eyeY + 4, eyeR * 0.55, Math.PI * 1.1, Math.PI * 1.9);
            g.stroke();
          } else if (stunT > 0) {
            g.strokeStyle = ctx.palette.magenta;
            g.lineWidth = 5;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(ex - 11, eyeY - 9); g.lineTo(ex + 11, eyeY + 9);
            g.moveTo(ex + 11, eyeY - 9); g.lineTo(ex - 11, eyeY + 9);
            g.stroke();
          } else {
            const px = ex + Math.cos(lookAng) * lookMag;
            const py = eyeY + Math.sin(lookAng) * lookMag;
            g.fillStyle = ctx.palette.ink;
            g.beginPath();
            g.arc(px, py, eyeR * (left <= 4 ? 0.34 : 0.44), 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(px - 4, py - 5, eyeR * 0.16, 0, Math.PI * 2);
            g.fill();
          }

          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.lineCap = 'round';
          g.beginPath();
          const browY = eyeY - eyeR * 1.18;
          if (done) {
            g.moveTo(ex - 16, browY + 4); g.lineTo(ex + 16, browY - 4);
          } else {
            g.moveTo(ex - side * 18, browY - 4); g.lineTo(ex + side * 16, browY + 8);
          }
          g.stroke();
        }

        // Giant Alpaca Snout & Mouth
        const snoutY = fy + faceR * 0.28;
        g.fillStyle = '#FFFDF7';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(fx, snoutY, faceR * 0.36, faceR * 0.24, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        g.fillStyle = '#FF7CA8';
        g.beginPath();
        g.ellipse(fx, snoutY - faceR * 0.08, faceR * 0.12, faceR * 0.08, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        if (done) {
          g.fillStyle = '#7F1D1D';
          g.beginPath();
          g.arc(fx, snoutY + faceR * 0.03, faceR * 0.19, 0.08, Math.PI - 0.08);
          g.closePath();
          g.fill();
          g.stroke();
          g.fillStyle = '#FFFFFF';
          g.fillRect(fx - faceR * 0.13, snoutY + faceR * 0.04, faceR * 0.26, faceR * 0.06);
        } else {
          g.fillStyle = '#FFFFFF';
          g.beginPath();
          g.roundRect(fx - faceR * 0.22, snoutY + faceR * 0.02, faceR * 0.44, faceR * 0.14, 7);
          g.fill();
          g.stroke();
          g.lineWidth = 2.4;
          for (let tx = -1; tx <= 1; tx++) {
            g.beginPath();
            g.moveTo(fx + tx * faceR * 0.1, snoutY + faceR * 0.02);
            g.lineTo(fx + tx * faceR * 0.1, snoutY + faceR * 0.16);
            g.stroke();
          }
        }

        // Cartoon sweat drop glistening on temple
        if (!done) {
          const dropY = fy - faceR * 0.16 + ((t * 28) % 20);
          g.fillStyle = '#38BDF8';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.8;
          g.beginPath();
          g.moveTo(fx + faceR * 0.68, dropY - 11);
          g.quadraticCurveTo(fx + faceR * 0.77, dropY + 4, fx + faceR * 0.68, dropY + 10);
          g.quadraticCurveTo(fx + faceR * 0.59, dropY + 4, fx + faceR * 0.68, dropY - 11);
          g.fill();
          g.stroke();
        }

        // 3. Soft, Fluffy Sculpted Macro Wool Curls (clean cloud silhouettes, zero Venn-line clutter!)
        const rScale = Math.min(1.22, faceR / 128);
        for (const p of puffs) {
          if (p.shaved) continue;
          const px = p.nx * w + Math.sin(t * 5 + p.wobble) * 2.5;
          const py = p.ny * h + Math.cos(t * 4.2 + p.wobble) * 2;
          drawFluffyWoolPuff(g, px, py, p.r * rScale, p.curlRot);
        }

        // LVL 6+ Snoozing Pigeon perched right on top of the wool afro!
        for (const hz of hazards) {
          if (hz.kind !== 'pigeon' || done) continue;
          const flap = hz.hitFlash > 0 ? Math.sin(t * 40) * 0.3 : Math.sin(t * 4) * 0.05;
          ctx.drawPuppet(g, 'pigeon', hz.hitFlash > 0 ? 'angry' : 'idle', hz.x, hz.y, 64, {
            sticker: false,
            rot: flap,
          });
        }

        // Comedic Haircut Reveal prop gleaming on freshly-shaved crown!
        if (done && shavedCount >= puffCount) {
          g.save();
          if (revealStyle.id === 'crown') {
            ctx.scenes.drawCelText(g, '👑', headX, headY - faceR * 0.05, 64, ctx.palette.yellow);
          } else if (revealStyle.id === 'mohawk') {
            g.fillStyle = ctx.palette.magenta;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4.5;
            g.beginPath();
            g.moveTo(headX - 34, headY + 26);
            g.lineTo(headX - 18, headY - 46);
            g.lineTo(headX, headY - 24);
            g.lineTo(headX + 14, headY - 56);
            g.lineTo(headX + 34, headY + 26);
            g.closePath();
            g.fill();
            g.stroke();
          } else {
            ctx.scenes.drawCelText(g, '✨', headX - 36, headY - 6, 42, ctx.palette.yellow);
            ctx.scenes.drawCelText(g, '✨', headX + 38, headY + 4, 36, ctx.palette.cyan);
          }
          g.restore();
        }
        g.restore(); // end Alfonso bounce transform

        // 4. Foreground Falling Sheared Wool Curls tumbling past camera lens!
        for (const fc of fallingCurls) {
          g.save();
          g.globalAlpha = Math.max(0, Math.min(1, fc.life));
          drawFluffyWoolPuff(g, fc.x, fc.y, fc.size * 0.72, fc.rot);
          g.restore();
        }

        // 5. Minimal Diegetic Studio Tally Light (top-left, zero clock leak under hidden_clock!)
        g.save();
        const recOn = done || Math.sin(t * 8) > 0;
        g.fillStyle = '#181326';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(26, 14, 72, 26, 13);
        g.fill();
        g.stroke();
        g.fillStyle = done ? ctx.palette.mint : recOn ? '#FF2E88' : '#581C37';
        g.beginPath();
        g.arc(40, 27, 6.5, 0, Math.PI * 2);
        g.fill();
        ctx.scenes.drawCelText(g, done ? 'AIR' : 'REC', 68, 28, 12, done ? ctx.palette.mint : ctx.palette.cream);
        g.restore();

        // 6. Peripheral crimson danger flash on ear nick
        if (stunT > 0) {
          CINE.drawDangerVignette(g, w, h, stunT * 2.4);
        }

        // 7. Oversized Foreground Vibrating Chrome Barber Clippers + Barber Glove!
        drawMacroClippers(g, clipperX, clipperY, w, h, t);
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(shavedCount >= puffCount, 0);
        }
      },
      destroy() {},
    };
  },
};
