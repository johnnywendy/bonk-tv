import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 55: FIX THE SIGNAL! ("TUNE ANTENNA!")
 * Channel 88 is fuzzing out in snow static!
 * Drag/slide the rooftop rabbit-ear antenna dial until the broadcast locks crisp 100% HD and hold!
 */
const scalingSpec = {
  id: 'static-antenna',
  control: 'antenna-tune',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      tol: DS.lerpLvl(l, 0.15, 0.068),
      driftSpeed: DS.lerpLvl(l, 0.0, 0.24),
      holdSec: DS.lerpLvl(l, 0.58, 0.42),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return 0.55 + scalingSpec.params(lvl).holdSec;
  },
};

export const staticAntenna = {
  id: 'static-antenna',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let targetPos = 0.26 + rng() * 0.48;
    let driftDir = rng() > 0.5 ? 1 : -1;
    let dialPos = targetPos > 0.5 ? 0.08 : 0.92;
    let holdT = 0;
    let lastBars = 0;
    let tickCooldown = 0;
    let done = false;
    let won = false;
    const keys = { l: false, r: false };

    function getBar(w, h) {
      const padX = Math.max(22, Math.min(36, w * 0.055));
      const barX = padX;
      const barW = Math.max(120, w - padX * 2);
      const barY = h - 42;
      return { barX, barW, barY };
    }

    function setDialFromX(x, w) {
      if (done) return;
      const { barX, barW } = getBar(w, ctx.h);
      // Map slider touch input strictly to barX .. barX + barW!
      const norm = (x - barX) / Math.max(1, barW);
      dialPos = Math.max(0.02, Math.min(0.98, norm));
    }

    function getSignalBars(err) {
      if (err <= p.tol) return 5;
      const sig = Math.max(0, 1 - err / 0.46);
      return Math.max(1, Math.min(4, Math.ceil(sig * 4)));
    }

    return {
      _debugState: () => ({ dialPos, targetPos, tol: p.tol, holdT, holdSec: p.holdSec, done, won }),
      onPointerDown(x) { setDialFromX(x, ctx.w); },
      onPointerMove(x, _y, _dx, _dy, down) { if (down) setDialFromX(x, ctx.w); },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.l = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.r = false;
      },
      update(dt) {
        if (tickCooldown > 0) tickCooldown = Math.max(0, tickCooldown - dt);
        if (done) return;
        if (keys.l) dialPos = Math.max(0.02, dialPos - 0.85 * dt);
        if (keys.r) dialPos = Math.min(0.98, dialPos + 0.85 * dt);

        if (p.driftSpeed > 0) {
          const twistBoost = p.twist >= 2 ? 1.12 : 1.0;
          targetPos += driftDir * p.driftSpeed * twistBoost * dt;
          if (targetPos > 0.76) { targetPos = 0.76; driftDir = -1; }
          if (targetPos < 0.24) { targetPos = 0.24; driftDir = 1; }
        }

        const err = Math.abs(dialPos - targetPos);
        const signal = Math.max(0, 1 - err / 0.45);
        const bars = getSignalBars(err);

        // Audio tune ticks & authentic CRT static crackle whenever signal bars shift!
        if (bars !== lastBars && tickCooldown <= 0) {
          if (bars > lastBars) {
            ctx.sound.tick();
            if (bars === 5) ctx.sound.pop(1.35);
            tickCooldown = 0.08;
          } else if (bars <= 2) {
            ctx.sound.radioStatic();
            tickCooldown = 0.14;
          }
          lastBars = bars;
        }

        if (err <= p.tol) {
          holdT += dt;
          ctx.progress(Math.min(99, 60 + (holdT / p.holdSec) * 40));
          if (holdT >= p.holdSec) {
            done = true;
            won = true;
            ctx.sound.revealChord();
            ctx.juice.mangaFlash(3, ctx.palette.cyan);
            ctx.juice.popWord('4K CRYSTAL HD!! 📺', ctx.w * 0.5, ctx.h * 0.45, ctx.palette.mint, 34);
            ctx.complete(true, 145);
          }
        } else {
          holdT = Math.max(0, holdT - dt * 1.4);
          ctx.progress(Math.round(signal * 55));
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawNeonRooftop(g, w, h, t);

        const err = Math.abs(dialPos - targetPos);
        const locked = !done && err <= p.tol;
        const quality = Math.max(0, Math.min(100, Math.round((1 - err / 0.5) * 100)));
        const bars = won ? 5 : getSignalBars(err);

        ctx.scenes.drawComicPill(
          g,
          won ? 'SIGNAL 100% HD!!' : locked ? '📡 LOCKED! HOLD IT! 📡' : `SLIDE TO TUNE SIGNAL: ${quality}%`,
          w * 0.5,
          28,
          won || locked ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Retro Channel 88 CRT TV with rotating Rabbit-Ear Antennas!
        const tvW = Math.min(312, w - 44);
        const tvH = Math.min(194, h * 0.44);
        const tvX = w * 0.5 - tvW / 2;
        const tvY = h * 0.34;
        const antAng = (dialPos - 0.5) * 1.45;

        g.save();
        // Rabbit-ear antenna rods with chrome tip balls
        const baseX = w * 0.5;
        const baseY = tvY + 2;
        const leftTipX = baseX + Math.sin(antAng - 0.45) * 72;
        const leftTipY = baseY - Math.cos(antAng - 0.45) * 72;
        const rightTipX = baseX + Math.sin(antAng + 0.45) * 72;
        const rightTipY = baseY - Math.cos(antAng + 0.45) * 72;

        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(baseX, baseY); g.lineTo(leftTipX, leftTipY);
        g.moveTo(baseX, baseY); g.lineTo(rightTipX, rightTipY);
        g.stroke();

        g.strokeStyle = '#DCE6F2';
        g.lineWidth = 5;
        g.stroke();

        for (const [tx, ty] of [[leftTipX, leftTipY], [rightTipX, rightTipY]]) {
          g.fillStyle = locked || won ? ctx.palette.mint : ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(tx, ty, 7, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Electric signal spark arc crackling between rabbit ears when near/locked!
        if (bars >= 4 || won) {
          g.strokeStyle = won ? ctx.palette.mint : ctx.palette.cyan;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(leftTipX, leftTipY);
          const midX = (leftTipX + rightTipX) * 0.5;
          const midY = (leftTipY + rightTipY) * 0.5 + Math.sin(t * 48) * 9;
          g.lineTo(midX, midY);
          g.lineTo(rightTipX, rightTipY);
          g.stroke();
        }

        // Pigeon perched on top-right of the retro TV (flapping at LVL 7-10 twist!)
        ctx.drawPuppet(
          g,
          'pigeon',
          won || locked ? 'hyped' : 'idle',
          tvX + tvW - 34,
          tvY - 22 + (p.twist >= 1 ? Math.sin(t * 9) * 3 : 0),
          Math.min(68, w * 0.16),
          {
            sticker: true,
            armWave: p.twist >= 1 ? t * 14 : t * 4,
          }
        );

        // Chunky Retro CRT TV Cabinet
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.roundRect(tvX + 6, tvY + 6, tvW, tvH, 20);
        g.fill();

        g.fillStyle = '#332752';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(tvX, tvY, tvW, tvH, 20);
        g.fill();
        g.stroke();

        // Inner CRT screen rect (leave room on right bezel for 5-bar Signal LED + dials)
        const scrX = tvX + 14;
        const scrY = tvY + 14;
        const scrW = tvW - 62;
        const scrH = tvH - 28;
        const scrCx = scrX + scrW * 0.5;
        const scrCy = scrY + scrH * 0.54;

        g.save();
        g.fillStyle = locked || won ? '#1B3E78' : '#1E1B30';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(scrX, scrY, scrW, scrH, 12);
        g.fill();
        g.stroke();
        g.clip();

        // Real RGB chromatic ghost distortion & jitter inversely tied to signal!
        const staticAmt = won ? 0 : Math.min(0.92, (err / 0.42) * 0.92);
        const jitterX = staticAmt > 0.06 ? Math.sin(t * 70) * staticAmt * 10 : 0;
        const rgbSplit = staticAmt * 12;

        // Comedy channel surfing: wrong frequencies flash silly ghost TV shows!
        const chTag = locked || won
          ? 'CH 88 • BONK TV LIVE!!'
          : dialPos < 0.25
          ? 'CH 04 • SOCK SHOPPING'
          : dialPos < 0.5
          ? 'CH 22 • CAT YOGA'
          : dialPos < 0.75
          ? 'CH 57 • SOUP WEATHER'
          : 'CH 99 • UFO TRAFFIC';
        const showPuppet = locked || won ? 'alpaca' : dialPos < 0.25 ? 'octopus' : dialPos < 0.5 ? 'calico' : dialPos < 0.75 ? 'capybara' : 'raccoon';

        // On crystal HD win, flash subtle SMPTE rainbow bar header inside CRT!
        if (won) {
          const smpte = ['#FFE033', '#1DE9E9', '#2EE89E', '#FF2E88', '#7B61FF', '#FFFFFF'];
          const bw = scrW / smpte.length;
          for (let ci = 0; ci < smpte.length; ci++) {
            g.fillStyle = smpte[ci];
            g.fillRect(scrX + ci * bw, scrY, bw + 1, 14);
          }
        }

        if (rgbSplit > 1.5) {
          // Cyan & Magenta RGB ghost silhouettes
          g.save();
          g.globalAlpha = staticAmt * 0.45;
          g.fillStyle = ctx.palette.cyan;
          g.fillRect(scrX, scrY + ((t * 140) % scrH), scrW, 5);
          g.fillStyle = ctx.palette.magenta;
          g.fillRect(scrX, scrY + ((t * 95 + 40) % scrH), scrW, 4);
          g.restore();
        }

        ctx.drawPuppet(g, showPuppet, won || locked ? 'hyped' : 'shocked', scrCx + jitterX, scrCy + 4, scrH * 0.72, {
          sticker: true,
          rot: staticAmt > 0.25 ? Math.sin(t * 32) * staticAmt * 0.14 : 0,
        });

        // Retro CRT green/yellow OSD channel ticker!
        ctx.scenes.drawCelText(g, chTag, scrCx, scrY + (won ? 26 : 16), 11, won || locked ? ctx.palette.mint : ctx.palette.yellow);

        // Horizontal CRT scanlines + RGB glitch bars + static snow inside screen!
        g.fillStyle = 'rgba(18, 16, 26, 0.22)';
        for (let sy = scrY; sy < scrY + scrH; sy += 6) {
          g.fillRect(scrX, sy, scrW, 2);
        }

        if (staticAmt > 0.05) {
          // RGB tearing bands
          const bandCount = Math.ceil(staticAmt * 6);
          const rgbCols = ['rgba(29,233,233,0.45)', 'rgba(255,46,136,0.45)', 'rgba(255,224,51,0.38)'];
          for (let b = 0; b < bandCount; b++) {
            const by = scrY + ((b * 41 + Math.floor(t * 210)) % (scrH - 8));
            g.fillStyle = rgbCols[b % 3];
            g.fillRect(scrX, by, scrW, 3 + (b % 3));
          }
          // Static snow specks
          const snowCount = Math.round(18 + staticAmt * 42);
          for (let i = 0; i < snowCount; i++) {
            const sx = scrX + ((i * 53 + Math.floor(t * 260)) % Math.max(8, scrW - 10));
            const sy = scrY + ((i * 29 + Math.floor(t * 190)) % Math.max(8, scrH - 6));
            g.fillStyle = i % 3 === 0 ? `rgba(29,233,233,${staticAmt * 0.55})` : `rgba(255,255,255,${staticAmt * 0.6})`;
            g.fillRect(sx, sy, 8 + (i % 5) * 2, 3);
          }
        }

        // Crisp Lock-On Progress Ring inside screen when tuned!
        if (locked || won) {
          const lockPct = won ? 1 : Math.min(1, holdT / p.holdSec);
          const lockR = Math.min(scrW, scrH) * 0.38;
          g.strokeStyle = 'rgba(46, 232, 158, 0.35)';
          g.lineWidth = 7;
          g.beginPath();
          g.arc(scrCx, scrCy - 4, lockR, 0, Math.PI * 2);
          g.stroke();

          g.strokeStyle = ctx.palette.mint;
          g.lineWidth = 7;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(scrCx, scrCy - 4, lockR, -Math.PI / 2, -Math.PI / 2 + lockPct * Math.PI * 2);
          g.stroke();
        }
        g.restore();

        // 5-Bar Signal Strength LED Meter on right bezel!
        const ledX = scrX + scrW + 10;
        const ledTop = scrY + 10;
        const ledW = 28;
        g.fillStyle = '#12101A';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(ledX - 3, ledTop - 4, ledW + 6, 76, 6);
        g.fill();
        g.stroke();

        for (let b = 0; b < 5; b++) {
          const levelIdx = 5 - b; // top = bar 5, bottom = bar 1
          const active = bars >= levelIdx;
          const barCol = levelIdx >= 5 ? ctx.palette.mint : levelIdx >= 3 ? ctx.palette.yellow : ctx.palette.magenta;
          g.fillStyle = active ? barCol : '#2A2340';
          const bw = ledW * (0.45 + (levelIdx / 5) * 0.55);
          g.beginPath();
          g.roundRect(ledX + (ledW - bw) * 0.5, ledTop + b * 14, bw, 9, 3);
          g.fill();
        }

        // Cute retro rotary knobs below LED meter
        for (let k = 0; k < 2; k++) {
          const ky = scrY + scrH - 18 - k * 28;
          g.fillStyle = k === 0 ? ctx.palette.yellow : ctx.palette.cyan;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(ledX + ledW * 0.5, ky, 10, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // Bottom Slider Track (strictly aligned with barX .. barX + barW!)
        const { barX, barW, barY } = getBar(w, h);
        g.save();
        g.fillStyle = ctx.palette.plum950;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(barX, barY - 12, barW, 24, 12);
        g.fill();
        g.stroke();

        // Subtle signal warmth gradient along track around knob
        const kx = barX + dialPos * barW;
        g.fillStyle = locked ? 'rgba(46, 232, 158, 0.35)' : 'rgba(255, 224, 51, 0.22)';
        g.beginPath();
        g.roundRect(barX + 3, barY - 9, Math.max(12, kx - barX), 18, 9);
        g.fill();

        // Knob
        g.fillStyle = locked || won ? ctx.palette.mint : ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(kx, barY, 19, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, '📡', kx, barY + 1, 14, ctx.palette.ink);
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(Math.abs(dialPos - targetPos) <= p.tol, 0);
        }
      },
      destroy() {},
    };
  },
};
