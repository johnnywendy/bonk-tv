import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 48: ALIEN INTERVIEW! ("TRANSLATE!")
 * Perspective: Diegetic Hardware — Sound-engineer's glowing translator desk & recessed
 * holographic decoder CRT peering through angled control-room booth glass at Alfonso
 * and the neon Alien guest on the live space-bridge set!
 */
const scalingSpec = {
  id: 'alien-translator',
  control: 'symbol-match',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      len: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      shuffleKeys: l >= 7,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).len * 0.22;
  },
};

const GLYPHS = [
  { sym: '🛸', name: 'ZORG', col: '#1DE9E9', darkText: true },
  { sym: '🪐', name: 'BLIP', col: '#FFE033', darkText: true },
  { sym: '⚡', name: 'ZAP', col: '#FF2E88', darkText: false },
  { sym: '🌟', name: 'BONK', col: '#2EE89E', darkText: true },
];

export const alienTranslator = {
  id: 'alien-translator',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const seq = Array.from({ length: p.len }, () => Math.floor(rng() * 4));
    let keyOrder = [0, 1, 2, 3];
    let idx = 0;
    let done = false;
    let won = false;
    let shuffleT = 0;
    let pendingShuffle = false;
    let sneezeActive = false;
    let sneezeDone = false;
    const btnSprings = GLYPHS.map(() => ctx.spring(1, 360, 12));

    function getBlessRect(w, h) {
      const bw = Math.min(260, w - 48);
      return { gIdx: 99, x: (w - bw) / 2, y: h * 0.44, w: bw, h: 64 };
    }

    function getBtnRects(w, h) {
      const pad = w < 420 ? 8 : 12;
      const bw = (w - pad * 5) / 4;
      const bh = 78;
      const by = h - bh - 12;
      return keyOrder.map((gIdx, slot) => ({
        gIdx,
        glyph: GLYPHS[gIdx],
        x: pad + slot * (bw + pad),
        y: by,
        w: bw,
        h: bh,
      }));
    }

    function performShuffle() {
      const prev = keyOrder.join(',');
      for (let tries = 0; tries < 5; tries++) {
        keyOrder.sort(() => rng() - 0.5);
        if (keyOrder.join(',') !== prev) break;
      }
      for (const sp of btnSprings) sp.impulse(8);
      ctx.sound.pop(1.35);
    }

    function blessAlien() {
      if (!sneezeActive || done) return;
      sneezeActive = false;
      sneezeDone = true;
      ctx.sound.combo(8);
      ctx.juice.popWord('😇 THANK YOU, EARTHLING!!', ctx.w * 0.5, ctx.h * 0.40, ctx.palette.mint, 26);
    }

    function press(gIdx) {
      if (done || shuffleT > 0) return;
      if (sneezeActive) {
        if (gIdx === 99) {
          blessAlien();
          return;
        }
        done = true;
        won = false;
        ctx.sound.wrongHorn();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('SO RUDE!! ABDUCTED!! 🛸', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
        return;
      }
      if (btnSprings[gIdx]) btnSprings[gIdx].impulse(11);
      if (gIdx === seq[idx]) {
        idx++;
        ctx.sound.combo(idx * 2);
        ctx.juice.popWord(GLYPHS[gIdx].name + '!!', ctx.w * 0.5, ctx.h * 0.46, GLYPHS[gIdx].col, 28);
        ctx.progress((idx / p.len) * 100);
        if (idx >= p.len) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.juice.popWord('SPACE TACOS!! 🌮🛸', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 34);
          ctx.complete(true, 145);
        } else if (ctx.difficulty >= 7 && !sneezeDone && idx === 2) {
          sneezeActive = true;
          ctx.sound.boing();
          ctx.juice.popWord('🤧 ACHOO!! SAY BLESS YOU!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 26);
        } else if (p.shuffleKeys) {
          shuffleT = p.twist >= 2 ? 0.22 : 0.26;
          pendingShuffle = true;
          ctx.juice.popWord('🔀 SHUFFLE!', ctx.w * 0.5, ctx.h - 110, ctx.palette.cyan, 24);
        }
      } else {
        done = true;
        won = false;
        ctx.sound.wrongHorn();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('BEAMED UP!! 🛸🐄', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({
        seq,
        idx,
        sneezeActive,
        blessRect: getBlessRect(ctx.w, ctx.h),
        shuffleT,
        rects: getBtnRects(ctx.w, ctx.h),
        done,
        won,
      }),
      onPointerDown(x, y) {
        if (done || shuffleT > 0) return;
        if (sneezeActive) {
          const br = getBlessRect(ctx.w, ctx.h);
          if (x >= br.x && x <= br.x + br.w && y >= br.y && y <= br.y + br.h) {
            blessAlien();
            return;
          }
        }
        for (const r of getBtnRects(ctx.w, ctx.h)) {
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            press(r.gIdx);
            return;
          }
        }
      },
      onKeyDown(code) {
        if (done || shuffleT > 0) return;
        if (sneezeActive && (code === 'Space' || code === 'Enter')) {
          blessAlien();
          return;
        }
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map) press(keyOrder[map[code]]);
      },
      update(dt) {
        for (const sp of btnSprings) sp.step(dt);
        if (shuffleT > 0) {
          shuffleT = Math.max(0, shuffleT - dt);
          if (pendingShuffle && shuffleT <= 0.08) {
            pendingShuffle = false;
            performShuffle();
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;

        // 1. Control-Room Steel Chassis Backdrop
        const chassisGrad = g.createLinearGradient(0, 0, 0, h);
        chassisGrad.addColorStop(0, '#1E293B');
        chassisGrad.addColorStop(0.55, '#172033');
        chassisGrad.addColorStop(1, '#0F172A');
        g.fillStyle = chassisGrad;
        g.fillRect(0, 0, w, h);

        // 2. Angled Broadcast Studio Booth Window (upper-mid 48% showing live space set!)
        const winX = 14;
        const winY = 112;
        const winW = w - 28;
        const winH = h * 0.49;

        g.save();
        g.beginPath();
        g.roundRect(winX, winY, winW, winH, 16);
        g.clip();

        // Deep cosmic space-bridge studio backdrop inside window
        const spaceGrad = g.createLinearGradient(0, winY, 0, winY + winH);
        spaceGrad.addColorStop(0, '#070B1E');
        spaceGrad.addColorStop(0.52, '#1A1344');
        spaceGrad.addColorStop(1, '#2D1A5B');
        g.fillStyle = spaceGrad;
        g.fillRect(winX, winY, winW, winH);

        // Distant twinkling starfield & ringed planet behind studio window
        for (let s = 0; s < 22; s++) {
          const sx = winX + ((s * 67 + 19) % 100) * 0.01 * winW;
          const sy = winY + ((s * 41 + 11) % 58) * 0.01 * winH;
          const sr = s % 4 === 0 ? 2.4 : 1.4;
          g.fillStyle = `rgba(255, 250, 220, ${(0.45 + 0.4 * Math.sin(t * 3 + s)).toFixed(2)})`;
          g.beginPath();
          g.arc(sx, sy, sr, 0, Math.PI * 2);
          g.fill();
        }
        // Glowing ringed planet center-top of studio set
        const plX = w * 0.5;
        const plY = winY + winH * 0.24;
        g.fillStyle = '#38BDF8';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(plX, plY, 24, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = '#FDE047';
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(plX, plY, 42, 10, -0.22, 0, Math.PI * 2);
        g.stroke();

        // Perspective studio set floor behind interview desk
        const setFloorY = winY + winH * 0.68;
        CINE.drawPerspectiveFloor(g, {
          vx: w * 0.5,
          vy: winY + winH * 0.35,
          topY: setFloorY,
          botY: winY + winH + 10,
          topInset: 0,
          x0: winX - 20,
          x1: winX + winW + 20,
          cols: 6,
          rows: 3,
          topColor: '#2E1C5A',
          botColor: '#190F36',
          seamColor: 'rgba(29, 233, 233, 0.22)',
        });

        // UFO Tractor Beam lifting Alfonso on fail!
        if (done && !won) {
          const beam = g.createLinearGradient(0, winY, 0, winY + winH);
          beam.addColorStop(0, 'rgba(46, 232, 158, 0.70)');
          beam.addColorStop(1, 'rgba(46, 232, 158, 0.12)');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(w * 0.26 - 18, winY);
          g.lineTo(w * 0.26 + 18, winY);
          g.lineTo(w * 0.26 + 72, winY + winH);
          g.lineTo(w * 0.26 - 72, winY + winH);
          g.closePath();
          g.fill();
        }

        const pupSize = Math.min(116, w * 0.28);
        const alienSize = Math.min(114, w * 0.28);
        const charY = winY + winH * 0.61;
        const liftY = done && !won ? -30 : 0;

        // Alfonso seated at space talk-show desk (sticker: false!)
        ctx.drawPuppet(g, 'alpaca', won ? 'hyped' : done ? 'shocked' : 'panic', w * 0.25, charY + liftY, pupSize, {
          sticker: false,
          armWave: t * 8,
          rot: done && !won ? Math.sin(t * 20) * 0.2 : 0,
        });

        // Alien Guest with glowing bobbing antennae & space collar!
        const ax = w * 0.76;
        const ay = charY;
        for (const side of [-1, 1]) {
          const tipX = ax + side * 20 + Math.sin(t * 9 + side) * 5;
          const tipY = ay - alienSize * 0.58;
          g.strokeStyle = INK;
          g.lineWidth = 6;
          g.beginPath(); g.moveTo(ax + side * 12, ay - alienSize * 0.30); g.lineTo(tipX, tipY); g.stroke();
          g.strokeStyle = '#2EE89E';
          g.lineWidth = 2.5;
          g.stroke();
          g.fillStyle = sneezeActive ? '#FF2E88' : '#FFE033';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath(); g.arc(tipX, tipY, 6, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        ctx.drawProp(g, 'mutantBlob', ax, ay, alienSize, alienSize * 0.92, sneezeActive ? Math.sin(t * 40) * 0.2 : Math.sin(t * 7) * 0.1);
        g.fillStyle = '#CBD5E1';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(ax, ay + alienSize * 0.32, alienSize * 0.33, 7, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Curved Space Talk-Show Interview Desk layered IN FRONT of seated hosts!
        const deskY = winY + winH * 0.76;
        const deskGrad = g.createLinearGradient(0, deskY, 0, winY + winH);
        deskGrad.addColorStop(0, '#3B2866');
        deskGrad.addColorStop(1, '#1E133B');
        g.fillStyle = deskGrad;
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(winX + 12, deskY, winW - 24, winH * 0.32, [16, 16, 0, 0]);
        g.fill();
        g.stroke();
        // Glowing cyan LED desk edge strip + twin broadcast gooseneck studio mics!
        g.fillStyle = ctx.palette.cyan;
        g.fillRect(winX + 26, deskY + 8, winW - 52, 5);
        for (const [mx, dir] of [[w * 0.36, -1], [w * 0.64, 1]]) {
          g.strokeStyle = INK;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(mx, deskY + 4);
          g.quadraticCurveTo(mx, deskY - 14, mx + dir * 10, deskY - 20);
          g.stroke();
          g.fillStyle = '#CBD5E1';
          g.lineWidth = 2.5;
          g.beginPath();
          g.ellipse(mx + dir * 12, deskY - 21, 7, 5, dir * 0.4, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Live translating neon oscilloscope wave bridging Alien -> Alfonso!
        if (!done && !sneezeActive) {
          g.strokeStyle = 'rgba(29, 233, 233, 0.85)';
          g.lineWidth = 3.5;
          g.beginPath();
          for (let sx = w * 0.36; sx <= w * 0.64; sx += 5) {
            const frac = (sx - w * 0.36) / (w * 0.28);
            const wy = charY - 6 + Math.sin(frac * 15 - t * 14) * (11 * Math.sin(frac * Math.PI));
            if (sx === w * 0.36) g.moveTo(sx, wy);
            else g.lineTo(sx, wy);
          }
          g.stroke();
        }
        if (won) {
          ctx.scenes.drawCelText(g, '🌮', w * 0.5, charY - 12, 46, ctx.palette.yellow, 'center', 0);
        }

        // Angled Booth Glass Diagonal Specular Reflection Streak!
        g.fillStyle = 'rgba(255, 255, 255, 0.08)';
        g.beginPath();
        g.moveTo(winX + winW * 0.08, winY);
        g.lineTo(winX + winW * 0.24, winY);
        g.lineTo(winX + winW * 0.06, winY + winH);
        g.lineTo(winX - winW * 0.08, winY + winH);
        g.closePath();
        g.fill();
        g.restore();

        // Heavy steel window gasket bezel + ON-AIR blinking booth tally!
        g.save();
        g.strokeStyle = '#475569';
        g.lineWidth = 7;
        g.beginPath();
        g.roundRect(winX, winY, winW, winH, 16);
        g.stroke();
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.stroke();
        // Blinking ON AIR indicator on upper-left window corner
        const blink = Math.sin(t * 7) > -0.2;
        g.fillStyle = '#0F172A';
        g.beginPath();
        g.roundRect(winX + 10, winY + 10, 74, 22, 6);
        g.fill();
        g.stroke();
        g.fillStyle = blink ? '#FF2E54' : '#5C1124';
        g.beginPath();
        g.arc(winX + 22, winY + 21, 5, 0, Math.PI * 2);
        g.fill();
        ctx.scenes.drawCelText(g, 'ON AIR', winX + 53, winY + 22, 10, '#FFF8E7', 'center', 0);
        g.restore();

        // 3. Top Recessed Holographic Speech-Decoder CRT (replaces floating top comic pill!)
        const crtX = 16;
        const crtY = 14;
        const crtW = w - 32;
        const crtH = 84;
        g.save();
        // Outer metallic monitor housing
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(crtX - 4, crtY - 4, crtW + 8, crtH + 8, 16);
        g.fill();
        g.stroke();

        // Curved CRT phosphor glass screen
        CINE.traceCurvedCRTScreen(g, crtX + 2, crtY + 2, crtW - 4, crtH - 4, 5);
        g.fillStyle = '#071324';
        g.fill();
        g.save();
        g.clip();
        if (sneezeActive) {
          ctx.scenes.drawCelText(g, '🤧 ACHOOOOO!! 🤧', w * 0.5, crtY + crtH * 0.52, 23, ctx.palette.yellow, 'center', 0);
        } else {
          const stepW = (crtW - 24) / seq.length;
          const badgeR = Math.min(23, stepW * 0.40);
          for (let i = 0; i < seq.length; i++) {
            const cx = crtX + 12 + stepW * (i + 0.5);
            const cy = crtY + crtH * 0.52;
            const gl = GLYPHS[seq[i]];
            if (i === idx && !done) {
              const pulse = badgeR + Math.sin(t * 16) * 2.5;
              g.fillStyle = gl.col;
              g.strokeStyle = ctx.palette.cream;
              g.lineWidth = 3;
              g.beginPath();
              g.arc(cx, cy, pulse, 0, Math.PI * 2);
              g.fill();
              g.stroke();
            } else if (i < idx) {
              g.fillStyle = 'rgba(46, 232, 158, 0.20)';
              g.strokeStyle = ctx.palette.mint;
              g.lineWidth = 2.5;
              g.beginPath();
              g.arc(cx, cy, badgeR * 0.86, 0, Math.PI * 2);
              g.fill();
              g.stroke();
            } else {
              g.fillStyle = 'rgba(255, 255, 255, 0.08)';
              g.beginPath();
              g.arc(cx, cy, badgeR * 0.82, 0, Math.PI * 2);
              g.fill();
            }
            const symSize = i === idx ? Math.min(24, stepW * 0.44) : Math.min(19, stepW * 0.36);
            ctx.scenes.drawCelText(g, i < idx ? '✔' : gl.sym, cx, cy + 1, symSize, i < idx ? ctx.palette.mint : ctx.palette.cream, 'center', 0);
          }
        }
        CINE.drawCRTGlassOverlay(g, crtX + 2, crtY + 2, crtW - 4, crtH - 4, { scanlineAlpha: 0.16, glareAlpha: 0.18 });
        g.restore();
        CINE.traceCurvedCRTScreen(g, crtX + 2, crtY + 2, crtW - 4, crtH - 4, 5);
        g.strokeStyle = sneezeActive ? ctx.palette.mint : shuffleT > 0 ? ctx.palette.yellow : ctx.palette.cyan;
        g.lineWidth = 3.5;
        g.stroke();
        g.restore();

        // 4. Lower Foreground Sound-Engineer's Slanted Translator Console Deck!
        const consoleY = winY + winH + 14;
        g.save();
        const deckGrad = g.createLinearGradient(0, consoleY, 0, h);
        deckGrad.addColorStop(0, '#334155');
        deckGrad.addColorStop(0.25, '#1E293B');
        deckGrad.addColorStop(1, '#0F172A');
        g.fillStyle = deckGrad;
        g.strokeStyle = INK;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(8, consoleY);
        g.lineTo(w - 8, consoleY);
        g.lineTo(w + 6, h + 6);
        g.lineTo(-6, h + 6);
        g.closePath();
        g.fill();
        g.stroke();

        // Upper console hardware strip: VU meter + signal LEDs + rotary dial!
        const stripY = consoleY + 12;
        const meterH = Math.max(30, h - consoleY - 118);
        if (meterH >= 28) {
          CINE.drawAnalogVUMeter(g, 20, stripY, Math.min(112, w * 0.30), Math.min(46, meterH), 0.35 + Math.abs(Math.sin(t * 7)) * 0.5, {
            label: 'ALIEN-DB',
            hot: sneezeActive || (done && !won),
          });
          // Center progress LED status strip
          const ledX = w * 0.5;
          const ledY = stripY + Math.min(24, meterH * 0.5);
          const ledGap = 20;
          const ledStart = ledX - ((p.len - 1) * ledGap) * 0.5;
          for (let k = 0; k < p.len; k++) {
            const on = k < idx;
            g.fillStyle = on ? ctx.palette.mint : k === idx ? ctx.palette.yellow : '#0F172A';
            g.strokeStyle = INK;
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(ledStart + k * ledGap, ledY, 6.5, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
          // Right-side rotary frequency dial
          CINE.drawRotaryKnob(g, w - 46, stripY + Math.min(24, meterH * 0.5), 18, t * 0.6 + idx * 0.9, {
            accent: shuffleT > 0 ? ctx.palette.yellow : ctx.palette.cyan,
          });
        }
        g.restore();

        // Giant spring-loaded BLESS YOU!! emergency tissue button when alien sneezes!
        if (sneezeActive && !done) {
          const br = getBlessRect(w, h);
          const pulse = 1 + Math.sin(t * 18) * 0.04;
          g.save();
          g.translate(br.x + br.w / 2, br.y + br.h / 2);
          g.scale(pulse, pulse);
          g.fillStyle = INK;
          g.beginPath();
          g.roundRect(-br.w / 2 + 4, -br.h / 2 + 4, br.w, br.h, 16);
          g.fill();
          g.fillStyle = ctx.palette.mint;
          g.strokeStyle = INK;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(-br.w / 2, -br.h / 2, br.w, br.h, 16);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '🤧 BLESS YOU!!', 0, 1, 22, INK, 'center', 0);
          g.restore();
        }

        // 5. Four Chunky Backlit Broadcast Translator Push-Switches!
        for (const r of getBtnRects(w, h)) {
          const sp = btnSprings[r.gIdx].v;
          const cx = r.x + r.w / 2;
          const cy = r.y + r.h / 2;
          const textCol = r.glyph.darkText ? INK : ctx.palette.cream;
          g.save();
          g.translate(cx, cy);
          g.scale(1 + (sp - 1) * 0.14, 1 - (sp - 1) * 0.12);
          if (shuffleT > 0) g.rotate(Math.sin(t * 50 + r.gIdx) * 0.08);
          if (sneezeActive) g.globalAlpha = 0.5;
          // Recessed switch socket
          g.fillStyle = '#090D18';
          g.beginPath();
          g.roundRect(-r.w / 2 - 2, -r.h / 2 - 2, r.w + 4, r.h + 6, 15);
          g.fill();
          // Illuminated tactile keycap
          g.fillStyle = r.glyph.col;
          g.strokeStyle = shuffleT > 0 ? ctx.palette.cream : INK;
          g.lineWidth = shuffleT > 0 ? 5 : 4;
          g.beginPath();
          g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h - 4, 13);
          g.fill();
          g.stroke();
          // Top keycap glossy highlight strip
          g.fillStyle = 'rgba(255, 255, 255, 0.30)';
          g.beginPath();
          g.roundRect(-r.w / 2 + 6, -r.h / 2 + 5, r.w - 12, 12, 6);
          g.fill();
          ctx.scenes.drawCelText(g, r.glyph.sym, 0, -r.h * 0.10, 26, textCol, 'center', 0);
          ctx.scenes.drawCelText(g, r.glyph.name, 0, r.h * 0.28, 12, textCol, 'center', 0);
          g.restore();
        }

        if (done && !won) {
          CINE.drawDangerVignette(g, w, h, 0.72, '#FF2E88');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(idx >= p.len, 0);
        }
      },
      destroy() {},
    };
  },
};
