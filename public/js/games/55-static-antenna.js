import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 55: FIX THE SIGNAL! ("TUNE ANTENNA!")
 * PERSPECTIVE: DIEGETIC HARDWARE FRAME (Full-Bleed 1970s Curved CRT TV Cabinet)
 * Walnut wood-grain & brushed-chrome CRT television fills the viewport with curved
 * glass reflections, scanlines, telescopic rabbit ears, live channel-surfing snow,
 * a backlit analog VU signal meter, rotating VHF knob, and illuminated slide-rule tuner!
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
      const padX = Math.max(28, Math.min(44, w * 0.08));
      const barX = padX;
      const barW = Math.max(120, w - padX * 2);
      const barY = h - 38;
      return { barX, barW, barY };
    }

    function setDialFromX(x, w) {
      if (done) return;
      const { barX, barW } = getBar(w, ctx.h);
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
            ctx.juice.popWord('CRISP HD!! 📺', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.mint, 34);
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

        const err = Math.abs(dialPos - targetPos);
        const locked = !done && err <= p.tol;
        const signal01 = won ? 1 : Math.max(0.04, Math.min(1, 1 - err / 0.46));
        const bars = won ? 5 : getSignalBars(err);

        const cabTop = Math.max(58, Math.round(h * 0.13));

        // 1. Cozy Twilight Living-Room Wallpaper Behind Top of TV Set
        g.save();
        const wallGrad = g.createLinearGradient(0, 0, 0, cabTop + 20);
        wallGrad.addColorStop(0, '#1B1130');
        wallGrad.addColorStop(1, '#362152');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, cabTop + 20);
        // Soft warm ambient backlight halo behind the CRT cabinet
        const aura = g.createRadialGradient(w * 0.5, cabTop, 20, w * 0.5, cabTop, w * 0.6);
        aura.addColorStop(0, locked || won ? 'rgba(46, 232, 158, 0.34)' : 'rgba(255, 214, 90, 0.2)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        g.fillStyle = aura;
        g.fillRect(0, 0, w, cabTop + 20);

        // Telescopic Chrome Rabbit-Ear Antennas mounted on central silver turret atop the TV!
        const antBaseX = w * 0.5;
        const antBaseY = cabTop + 2;
        const antAng = (dialPos - 0.5) * 1.5;
        const earLen = Math.min(72, cabTop + 14);
        const leftTipX = antBaseX + Math.sin(antAng - 0.52) * earLen;
        const leftTipY = antBaseY - Math.cos(antAng - 0.52) * earLen;
        const rightTipX = antBaseX + Math.sin(antAng + 0.52) * earLen;
        const rightTipY = antBaseY - Math.cos(antAng + 0.52) * earLen;

        // Antenna chrome swivel dome
        g.fillStyle = '#CBD5E1';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(antBaseX, antBaseY, 18, Math.PI, 0);
        g.fill();
        g.stroke();

        // Twin telescopic rods
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 9.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(antBaseX - 5, antBaseY - 6); g.lineTo(leftTipX, leftTipY);
        g.moveTo(antBaseX + 5, antBaseY - 6); g.lineTo(rightTipX, rightTipY);
        g.stroke();
        g.strokeStyle = '#E2E8F0';
        g.lineWidth = 4.5;
        g.stroke();

        for (const [tx, ty] of [[leftTipX, leftTipY], [rightTipX, rightTipY]]) {
          g.fillStyle = locked || won ? ctx.palette.mint : ctx.palette.yellow;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(tx, ty, 6.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Electric plasma signal arc crackling between rabbit-ear tips when near/locked!
        if (bars >= 4 || won) {
          g.strokeStyle = won || locked ? ctx.palette.mint : ctx.palette.cyan;
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(leftTipX, leftTipY);
          const midX = (leftTipX + rightTipX) * 0.5;
          const midY = (leftTipY + rightTipY) * 0.5 + Math.sin(t * 48) * 9;
          g.lineTo(midX, midY);
          g.lineTo(rightTipX, rightTipY);
          g.stroke();
        }

        // Pidge the Pigeon perched naturally (no white sticker circle!) gripping the top-right walnut cornice!
        ctx.drawPuppet(
          g,
          'pigeon',
          won || locked ? 'hyped' : 'idle',
          w - 50,
          cabTop - 20 + (p.twist >= 1 ? Math.sin(t * 9) * 3 : 0),
          Math.min(66, w * 0.16),
          {
            sticker: false,
            armWave: p.twist >= 1 ? t * 14 : t * 4,
          }
        );
        // Two cute orange pigeon feet gripping the TV roof lip
        g.strokeStyle = '#F97316';
        g.lineWidth = 3.5;
        g.lineCap = 'round';
        for (const fx of [w - 58, w - 42]) {
          g.beginPath();
          g.moveTo(fx, cabTop - 5); g.lineTo(fx, cabTop + 2);
          g.moveTo(fx - 4, cabTop + 2); g.lineTo(fx + 4, cabTop + 2);
          g.stroke();
        }
        g.restore();

        // 2. FULL-BLEED 1970s WALNUT WOOD-GRAIN CRT TELEVISION CABINET
        g.save();
        const woodGrad = g.createLinearGradient(0, cabTop, w, h);
        woodGrad.addColorStop(0, '#854B28');
        woodGrad.addColorStop(0.5, '#68381C');
        woodGrad.addColorStop(1, '#4A2410');
        g.fillStyle = woodGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(4, cabTop, w - 8, h - cabTop - 2, [22, 22, 12, 12]);
        g.fill();
        g.stroke();

        // Horizontal walnut wood-grain streaks along outer casing
        g.save();
        g.beginPath();
        g.roundRect(6, cabTop + 2, w - 12, h - cabTop - 6, [20, 20, 10, 10]);
        g.clip();
        g.strokeStyle = 'rgba(28, 12, 6, 0.25)';
        g.lineWidth = 2.2;
        for (let wy = cabTop + 8; wy < h; wy += 11) {
          g.beginPath();
          g.moveTo(0, wy);
          g.bezierCurveTo(w * 0.35, wy + 3, w * 0.65, wy - 3, w, wy);
          g.stroke();
        }
        g.restore();

        // Brushed-silver aluminum inner front face plate
        const facePad = Math.max(14, Math.round(w * 0.038));
        const deckH = Math.min(138, Math.max(118, h * 0.24));
        const faceX = facePad;
        const faceY = cabTop + facePad;
        const faceW = w - facePad * 2;
        const faceH = h - cabTop - facePad * 1.5;

        const bezelGrad = g.createLinearGradient(faceX, faceY, faceX, faceY + faceH);
        bezelGrad.addColorStop(0, '#2B263B');
        bezelGrad.addColorStop(0.7, '#1B1829');
        bezelGrad.addColorStop(1, '#333042');
        g.fillStyle = bezelGrad;
        g.strokeStyle = '#CBD5E1';
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(faceX, faceY, faceW, faceH, 16);
        g.fill();
        g.stroke();
        g.restore();

        // 3. HUGE CURVED 4:3 CRT GLASS TUBE SCREEN
        const scrMargin = 13;
        const scrX = faceX + scrMargin;
        const scrY = faceY + scrMargin + 4;
        const scrW = faceW - scrMargin * 2;
        const scrH = Math.max(150, faceH - deckH - scrMargin * 1.6);
        const scrCx = scrX + scrW * 0.5;
        const scrCy = scrY + scrH * 0.52;

        g.save();
        CINE.traceCurvedCRTScreen(g, scrX - 4, scrY - 4, scrW + 8, scrH + 8, 14);
        g.fillStyle = '#0D0B14';
        g.fill();

        CINE.traceCurvedCRTScreen(g, scrX, scrY, scrW, scrH, 12);
        const chCode = locked || won
          ? 'CH 88'
          : dialPos < 0.25
          ? 'CH 04'
          : dialPos < 0.5
          ? 'CH 22'
          : dialPos < 0.75
          ? 'CH 57'
          : 'CH 99';
        const chName = locked || won
          ? 'BONK TV HD'
          : dialPos < 0.25
          ? 'SOCK SHOP'
          : dialPos < 0.5
          ? 'CAT YOGA'
          : dialPos < 0.75
          ? 'SOUP NEWS'
          : 'UFO LIVE';
        const showPuppet = locked || won
          ? 'alpaca'
          : dialPos < 0.25
          ? 'octopus'
          : dialPos < 0.5
          ? 'calico'
          : dialPos < 0.75
          ? 'capybara'
          : 'raccoon';

        // Per-Channel Broadcast Studio Backdrop inside the CRT glass!
        const crtBg = g.createLinearGradient(scrX, scrY, scrX, scrY + scrH);
        if (locked || won) {
          crtBg.addColorStop(0, '#1D4ED8');
          crtBg.addColorStop(1, '#312E81');
        } else if (chCode === 'CH 04') {
          crtBg.addColorStop(0, '#9D174D');
          crtBg.addColorStop(1, '#4C1D95');
        } else if (chCode === 'CH 22') {
          crtBg.addColorStop(0, '#FB923C');
          crtBg.addColorStop(1, '#FDE68A');
        } else if (chCode === 'CH 57') {
          crtBg.addColorStop(0, '#1E3A8A');
          crtBg.addColorStop(1, '#172554');
        } else {
          crtBg.addColorStop(0, '#064E3B');
          crtBg.addColorStop(1, '#0F172A');
        }
        g.fillStyle = crtBg;
        g.fill();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.stroke();
        g.clip();

        const staticAmt = won ? 0 : Math.min(0.92, (err / 0.42) * 0.92);
        const jitterX = staticAmt > 0.06 ? Math.sin(t * 70) * staticAmt * 12 : 0;

        // Bespoke Mini TV Studio Sets for EVERY channel (zero floating white sticker circle!)
        if (locked || won) {
          // CH 88 Golden Variety Sunburst Studio!
          g.save();
          g.translate(scrCx, scrCy);
          g.rotate(t * 0.45);
          g.fillStyle = 'rgba(255, 224, 51, 0.2)';
          for (let r = 0; r < 10; r++) {
            g.beginPath();
            g.moveTo(0, 0);
            const a0 = (r / 10) * Math.PI * 2;
            g.arc(0, 0, Math.max(scrW, scrH), a0, a0 + Math.PI / 10);
            g.closePath();
            g.fill();
          }
          g.restore();
        } else if (chCode === 'CH 04') {
          // Home Shopping Starburst Price Tag!
          g.fillStyle = '#FFE033';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(scrX + scrW - 44, scrY + 56, 28, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '$9.99', scrX + scrW - 44, scrY + 58, 12, '#EF4444');
        } else if (chCode === 'CH 22') {
          // Sunrise Cat Yoga Dojo Mat!
          g.fillStyle = '#14B8A6';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(scrCx, scrY + scrH - 22, scrW * 0.42, 18, 0, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        } else if (chCode === 'CH 99') {
          // UFO Live Emerald Tractor Beam!
          const beam = g.createLinearGradient(scrCx, scrY, scrCx, scrY + scrH);
          beam.addColorStop(0, 'rgba(52, 211, 153, 0.52)');
          beam.addColorStop(1, 'rgba(52, 211, 153, 0.04)');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(scrCx - 24, scrY);
          g.lineTo(scrCx + 24, scrY);
          g.lineTo(scrCx + 100, scrY + scrH);
          g.lineTo(scrCx - 100, scrY + scrH);
          g.closePath();
          g.fill();
        }

        if (won) {
          const smpte = ['#FFE033', '#1DE9E9', '#2EE89E', '#FF2E88', '#7B61FF', '#FFFFFF'];
          const bw = (scrW + 24) / smpte.length;
          for (let ci = 0; ci < smpte.length; ci++) {
            g.fillStyle = smpte[ci];
            g.fillRect(scrX - 12 + ci * bw, scrY - 10, bw + 1, 22);
          }
        }

        // Chromatic RGB ghost silhouette offset when detuned
        if (staticAmt > 0.12) {
          g.save();
          g.globalAlpha = staticAmt * 0.32;
          ctx.drawPuppet(g, showPuppet, 'shocked', scrCx + jitterX - staticAmt * 18, scrCy + 14, scrH * 0.72, { sticker: false });
          ctx.drawPuppet(g, showPuppet, 'shocked', scrCx + jitterX + staticAmt * 18, scrCy + 14, scrH * 0.72, { sticker: false });
          g.restore();
        }

        // Broadcast Star live inside the curved CRT studio set (sticker: false!)
        ctx.drawPuppet(g, showPuppet, won || locked ? 'hyped' : 'shocked', scrCx + jitterX, scrCy + 14, scrH * 0.72, {
          sticker: false,
          rot: staticAmt > 0.25 ? Math.sin(t * 32) * staticAmt * 0.14 : Math.sin(t * 6) * 0.04,
          armWave: won || locked ? t * 12 : t * 4,
        });

        // Foreground News / Variety Broadcast Desk + Lower-Third Chyron Ticker inside TV!
        if (locked || won || chCode === 'CH 57') {
          const deskY = scrY + scrH - 36;
          g.fillStyle = locked || won ? '#F59E0B' : '#DC2626';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.fillRect(scrX - 12, deskY, scrW + 24, 48);
          g.strokeRect(scrX - 12, deskY, scrW + 24, 48);
          g.fillStyle = '#12101A';
          g.fillRect(scrX - 12, deskY + 14, scrW + 24, 24);
          g.fillStyle = locked || won ? '#2EE89E' : '#FDE047';
          g.font = '900 11px "Fredoka", monospace';
          g.textAlign = 'center';
          g.fillText(locked || won ? '★ LIVE ON CHANNEL 88 HD ★' : 'BREAKING: BROTH AT 100°C!!', scrCx, deskY + 30);
        }

        // Static snow grain + RGB horizontal sync-tear bands when detuned
        if (staticAmt > 0.05) {
          const bandCount = Math.ceil(staticAmt * 7);
          const rgbCols = ['rgba(29,233,233,0.48)', 'rgba(255,46,136,0.48)', 'rgba(255,224,51,0.4)'];
          for (let b = 0; b < bandCount; b++) {
            const by = scrY + ((b * 43 + Math.floor(t * 220)) % (scrH - 8));
            g.fillStyle = rgbCols[b % 3];
            g.fillRect(scrX - 12, by, scrW + 24, 3 + (b % 3));
          }
          const snowCount = Math.round(24 + staticAmt * 56);
          for (let i = 0; i < snowCount; i++) {
            const sx = scrX + ((i * 53 + Math.floor(t * 290)) % Math.max(8, scrW - 10));
            const sy = scrY + ((i * 31 + Math.floor(t * 210)) % Math.max(8, scrH - 6));
            g.fillStyle = i % 3 === 0 ? `rgba(29,233,233,${staticAmt * 0.55})` : `rgba(255,255,255,${staticAmt * 0.68})`;
            g.fillRect(sx, sy, 8 + (i % 5) * 2, 3);
          }
        }

        // Crisp glowing green Lock-On Hold Ring inside glass when tuned to Channel 88!
        if (locked || won) {
          const lockPct = won ? 1 : Math.min(1, holdT / p.holdSec);
          const lockR = Math.min(scrW, scrH) * 0.35;
          g.strokeStyle = 'rgba(46, 232, 158, 0.3)';
          g.lineWidth = 8;
          g.beginPath();
          g.arc(scrCx, scrCy, lockR, 0, Math.PI * 2);
          g.stroke();

          g.strokeStyle = ctx.palette.mint;
          g.lineWidth = 8;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(scrCx, scrCy, lockR, -Math.PI / 2, -Math.PI / 2 + lockPct * Math.PI * 2);
          g.stroke();
        }

        // Authentic green-phosphor VCR Corner OSD
        g.save();
        g.font = '900 13px "Fredoka", monospace';
        g.textAlign = 'left';
        g.fillStyle = '#0B1215';
        g.fillText(`${chCode} • ${chName}`, scrX + 14, scrY + (won ? 28 : 20));
        g.fillStyle = won || locked ? '#4ADE80' : '#FDE047';
        g.fillText(`${chCode} • ${chName}`, scrX + 12, scrY + (won ? 26 : 18));
        g.restore();

        // Curved Glass Specular Reflection, Scanlines & Tube Vignette!
        CINE.drawCRTGlassOverlay(g, scrX, scrY, scrW, scrH, {
          scanlineAlpha: 0.17 + staticAmt * 0.12,
          glareAlpha: 0.24,
        });
        g.restore(); // end curved CRT screen clip

        // 4. INTEGRATED BRUSHED-ALUMINUM LOWER HARDWARE CONTROL DECK
        const deckY = scrY + scrH + 14;
        const deckW = faceW - 16;
        const deckX = faceX + 8;
        const deckBoxH = faceY + faceH - deckY - 8;

        g.save();
        const metalGrad = g.createLinearGradient(deckX, deckY, deckX, deckY + deckBoxH);
        metalGrad.addColorStop(0, '#94A3B8');
        metalGrad.addColorStop(0.18, '#CBD5E1');
        metalGrad.addColorStop(1, '#64748B');
        g.fillStyle = metalGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(deckX, deckY, deckW, deckBoxH, 11);
        g.fill();
        g.stroke();

        // 4 Brushed-Chrome Corner Panel Screws for authentic retro hardware feel
        for (const [sx, sy] of [
          [deckX + 7, deckY + 7],
          [deckX + deckW - 7, deckY + 7],
          [deckX + 7, deckY + deckBoxH - 7],
          [deckX + deckW - 7, deckY + deckBoxH - 7],
        ]) {
          g.fillStyle = '#475569';
          g.beginPath();
          g.arc(sx, sy, 2.8, 0, Math.PI * 2);
          g.fill();
        }

        // Upper deck row: Analog Backlit VU Signal Meter + Speaker Grille + Rotary VHF Knob
        const rowTop = deckY + 8;
        const meterW = Math.min(138, deckW * 0.42);
        const meterH = Math.min(48, deckBoxH * 0.44);
        CINE.drawAnalogVUMeter(g, deckX + 12, rowTop, meterW, meterH, signal01, { locked: locked || won });

        const spkX = deckX + 20 + meterW;
        const knobR = Math.min(22, meterH * 0.48);
        const knobCx = deckX + deckW - knobR - 14;
        const knobCy = rowTop + meterH * 0.5;
        const spkW = Math.max(24, knobCx - knobR - 14 - spkX);
        if (spkW > 26) {
          g.fillStyle = '#1E293B';
          for (let s = 0; s < 5; s++) {
            const sy = rowTop + 6 + s * ((meterH - 12) / 4);
            g.beginPath();
            g.roundRect(spkX, sy, spkW - 18, 4, 2);
            g.fill();
          }
          const ledX = spkX + spkW - 7;
          const ledY = rowTop + meterH * 0.5;
          g.fillStyle = locked || won ? '#2EE89E' : '#EF4444';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(ledX, ledY, 7, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        CINE.drawRotaryKnob(g, knobCx, knobCy, knobR, (dialPos - 0.5) * 4.2, {
          accentColor: locked || won ? ctx.palette.mint : ctx.palette.yellow,
        });
        g.restore();

        // 5. ILLUMINATED SLIDE-RULE FREQUENCY TUNER BAR (integrated cleanly at bottom of deck!)
        const { barX, barW, barY } = getBar(w, h);
        g.save();
        // Dark backlit tuning glass slot
        g.fillStyle = '#12101A';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(barX - 4, barY - 15, barW + 8, 30, 10);
        g.fill();
        g.stroke();

        // Warm amber frequency ruler ticks along recessed glass
        for (let i = 0; i <= 16; i++) {
          const tx = barX + (barW * i) / 16;
          const major = i % 4 === 0;
          g.strokeStyle = major ? '#FDE047' : 'rgba(255, 246, 229, 0.35)';
          g.lineWidth = major ? 2.2 : 1.3;
          g.beginPath();
          g.moveTo(tx, barY - (major ? 10 : 6));
          g.lineTo(tx, barY + (major ? 10 : 6));
          g.stroke();
        }

        // Glowing signal warmth trail behind thumb-slider
        const kx = barX + dialPos * barW;
        g.fillStyle = locked || won ? 'rgba(46, 232, 158, 0.35)' : 'rgba(255, 224, 51, 0.22)';
        g.beginPath();
        g.roundRect(barX, barY - 11, Math.max(10, kx - barX), 22, 7);
        g.fill();

        // Red analog tuner hairline needle
        g.fillStyle = '#EF4444';
        g.fillRect(kx - 2, barY - 14, 4, 28);

        // Chunky chrome-and-gold thumb slider handle with tactile grip ridges!
        g.fillStyle = locked || won ? ctx.palette.mint : ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(kx - 22, barY - 19, 44, 38, 11);
        g.fill();
        g.stroke();
        // Tactile vertical grip grooves on thumb handle
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.4;
        for (const gx of [-7, 0, 7]) {
          g.beginPath();
          g.moveTo(kx + gx, barY - 9);
          g.lineTo(kx + gx, barY + 9);
          g.stroke();
        }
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
