import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 45: HIT THE GONG! ("WAIT & GONG!")
 * Maestra Bella builds a dramatic orchestral crescendo—wait out her sneaky pauses
 * and SLAM the giant brass gong right on her glowing golden DOWNBEAT!!
 */
const scalingSpec = {
  id: 'orchestra-gong',
  control: 'gong-wait',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      buildupSec: DS.lerpLvl(l, 1.45, 0.72),
      hasFakePause: l >= 3,
      pauseSec: DS.lerpLvl(l, 0.65, 0.36),
      windowSec: DS.lerpLvl(l, 0.92, 0.34),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.buildupSec + (p.hasFakePause ? p.pauseSec : 0) + 0.12;
  },
};

export const orchestraGong = {
  id: 'orchestra-gong',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 'crescendo'; // crescendo | pause | downbeat | done
    let timer = p.buildupSec * (0.85 + rng() * 0.25);
    let drumrollTimer = 0.05;
    let malletSwing = 0; // 0 = poised back, 1 = struck gong!
    let hitRippleT = 0;
    let done = false;
    let won = false;
    let early = false;
    const gongSpring = ctx.spring(1, 320, 10);

    function slamGong() {
      if (done) return;
      done = true;
      malletSwing = 1;
      gongSpring.impulse(14);
      if (phase === 'downbeat') {
        won = true;
        hitRippleT = 0.01;
        ctx.sound.gong();
        ctx.sound.trumpetFanfare();
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.punch(0, 14, 0.14, 18);
        ctx.juice.ring(ctx.w * 0.68, ctx.h * 0.56, ctx.palette.yellow, 150);
        ctx.juice.popWord('FORTE!! 💥🥁', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 40);
        ctx.progress(100);
        ctx.complete(true, Math.round((timer / p.windowSec) * 150));
      } else {
        early = true;
        won = false;
        ctx.sound.bonk();
        ctx.sound.crowdBoo();
        ctx.juice.punch(10, 8, 0.08, 14);
        ctx.juice.popWord(phase === 'pause' ? 'FAKE PAUSE!! 🤣' : 'TOO EARLY!!', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ phase, timer, done, won }),
      onPointerDown() { slamGong(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') slamGong(); },
      update(dt) {
        gongSpring.step(dt);
        if (hitRippleT > 0) hitRippleT += dt;
        if (done) return;

        // Play rhythmic tension drumroll during crescendo buildup!
        if (phase === 'crescendo') {
          drumrollTimer -= dt;
          if (drumrollTimer <= 0) {
            ctx.sound.drumroll();
            drumrollTimer = 0.48;
          }
        }

        timer -= dt;
        if (phase === 'crescendo' && timer <= 0) {
          if (p.hasFakePause && rng() < 0.78) {
            phase = 'pause';
            timer = p.pauseSec;
            ctx.sound.tick(false);
            ctx.juice.popWord('...HOLD IT...', ctx.w * 0.3, ctx.h * 0.34, ctx.palette.cyan, 28);
          } else {
            phase = 'downbeat';
            timer = p.windowSec;
            ctx.sound.revealChord();
          }
        } else if (phase === 'pause' && timer <= 0) {
          phase = 'downbeat';
          timer = p.windowSec;
          ctx.sound.revealChord();
        } else if (phase === 'downbeat') {
          ctx.progress(Math.min(95, 55 + (1 - timer / p.windowSec) * 40));
          if (timer <= 0) {
            done = true;
            won = false;
            ctx.sound.fail();
            ctx.juice.popWord('MISSED FINALE!!', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 32);
            ctx.complete(false, 0);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawOrchestraPit(g, w, h, t);

        const isCue = phase === 'downbeat' && !done;
        ctx.scenes.drawComicPill(
          g,
          won ? 'BRAAVOOO!! ENCORE!!' : done ? (early ? 'RUINED THE SYMPHONY!' : 'TOO SLOW!!') : isCue ? '🥁 SLAM THE GONG NOW!! 🥁' : phase === 'pause' ? '🤫 DRAMATIC PAUSE... WAIT!' : 'WATCH MAESTRA BELLA’S BATON...',
          w * 0.5,
          28,
          isCue || won ? ctx.palette.mint : phase === 'pause' ? ctx.palette.cyan : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Maestra Bella dramatically conducting on left with crisp white sticker outline!
        const bellaX = w * 0.25;
        const bellaY = h * 0.60;
        const bellaSz = Math.min(150, w * 0.33);
        const batonRot = isCue ? 0.58 : won ? -0.35 + Math.sin(t * 14) * 0.25 : phase === 'pause' ? -1.18 : -0.62 + Math.sin(t * 8.5) * 0.45;
        ctx.drawPuppet(g, 'hippo', won ? 'hyped' : done ? 'shocked' : isCue ? 'hyped' : 'smug', bellaX, bellaY, bellaSz, {
          armWave: isCue ? t * 20 : phase === 'pause' ? 0 : t * 8,
          rot: batonRot * 0.12,
          speech: isCue ? 'FORTE!!' : phase === 'pause' ? 'SHHH...' : 'WAIT...',
          sticker: true,
        });

        // Maestra Bella's waving Conductor Baton + golden swoosh trail!
        g.save();
        const handX = bellaX + bellaSz * 0.28;
        const handY = bellaY - bellaSz * 0.14;
        g.translate(handX, handY);
        g.rotate(batonRot);
        // Motion arc trail while waving or slamming downbeat
        if (phase === 'crescendo' || isCue) {
          g.strokeStyle = isCue ? 'rgba(46, 232, 158, 0.72)' : 'rgba(255, 224, 51, 0.45)';
          g.lineWidth = isCue ? 7 : 4;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(0, 0, 62, -0.55, 0.25);
          g.stroke();
        }
        // Cork baton grip
        g.fillStyle = '#D97706';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(-8, -5, 22, 10, 5);
        g.fill();
        g.stroke();
        // Tapered ivory conductor baton shaft
        g.fillStyle = '#FFFBEB';
        g.beginPath();
        g.moveTo(12, -3.5);
        g.lineTo(74, -1.5);
        g.lineTo(74, 1.5);
        g.lineTo(12, 3.5);
        g.closePath();
        g.fill();
        g.stroke();
        // Glowing golden star tip on downbeat!
        if (isCue || won) {
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.arc(76, 0, 8 + Math.sin(t * 24) * 2.5, 0, Math.PI * 2);
          g.fill();
          ctx.scenes.drawCelText(g, '✦', 76, 1, 18, '#FFFFFF');
        }
        g.restore();

        // Ornate Lacquered Wooden & Brass Symphony Gong Frame on right!
        const gs = gongSpring.v;
        const gx = w * 0.67;
        const gy = h * 0.56;
        const frameW = Math.min(184, w * 0.44);
        const frameH = Math.min(186, h * 0.44);
        g.save();
        // Carved base feet
        g.fillStyle = '#5C1F17';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        for (const side of [-1, 1]) {
          const px = gx + side * (frameW * 0.44);
          g.beginPath();
          g.roundRect(px - 18, gy + frameH * 0.44, 36, 14, 6);
          g.fill();
          g.stroke();
        }
        // Tapered wooden side pillars
        const woodGrad = g.createLinearGradient(gx - frameW * 0.5, gy, gx + frameW * 0.5, gy);
        woodGrad.addColorStop(0, '#8C2D19');
        woodGrad.addColorStop(0.5, '#6B1F14');
        woodGrad.addColorStop(1, '#4A140D');
        g.fillStyle = woodGrad;
        for (const side of [-1, 1]) {
          const px = gx + side * (frameW * 0.44);
          g.beginPath();
          g.roundRect(px - 8, gy - frameH * 0.48, 16, frameH * 0.94, 5);
          g.fill();
          g.stroke();
          // Brass pillar rings
          g.fillStyle = ctx.palette.yellow;
          g.fillRect(px - 9, gy - frameH * 0.25, 18, 7);
          g.strokeRect(px - 9, gy - frameH * 0.25, 18, 7);
          g.fillStyle = woodGrad;
        }
        // Ornate upturned pagoda/symphony top crossbeam
        g.fillStyle = '#9A2B1C';
        g.beginPath();
        g.moveTo(gx - frameW * 0.58, gy - frameH * 0.54);
        g.quadraticCurveTo(gx, gy - frameH * 0.42, gx + frameW * 0.58, gy - frameH * 0.54);
        g.lineTo(gx + frameW * 0.54, gy - frameH * 0.40);
        g.quadraticCurveTo(gx, gy - frameH * 0.30, gx - frameW * 0.54, gy - frameH * 0.40);
        g.closePath();
        g.fill();
        g.stroke();
        // Gold ornamental finials on crossbeam tips
        g.fillStyle = ctx.palette.yellow;
        for (const side of [-1, 1]) {
          g.beginPath();
          g.arc(gx + side * frameW * 0.56, gy - frameH * 0.48, 9, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        // Crimson silk suspension cords holding the brass gong
        g.strokeStyle = '#EF4444';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(gx - 28, gy - frameH * 0.38);
        g.lineTo(gx - 20, gy - 44);
        g.moveTo(gx + 28, gy - frameH * 0.38);
        g.lineTo(gx + 20, gy - 44);
        g.stroke();
        g.restore();

        // Glowing acoustic ripple rings (cue pulse & massive golden win shockwaves!)
        if (isCue) {
          g.save();
          for (let r = 0; r < 2; r++) {
            const prog = (t * 2.2 + r * 0.5) % 1;
            g.globalAlpha = (1 - prog) * 0.85;
            g.strokeStyle = ctx.palette.mint;
            g.lineWidth = 6 * (1 - prog) + 2;
            g.beginPath();
            g.arc(gx, gy, 58 + prog * 54, 0, Math.PI * 2);
            g.stroke();
          }
          g.restore();
        }
        if (hitRippleT > 0) {
          g.save();
          for (let r = 0; r < 3; r++) {
            const pR = hitRippleT * 2.4 - r * 0.16;
            if (pR <= 0 || pR > 1.2) continue;
            g.globalAlpha = Math.max(0, 1 - pR / 1.2);
            g.strokeStyle = r % 2 === 0 ? ctx.palette.yellow : ctx.palette.mint;
            g.lineWidth = 8 * (1 - pR / 1.3);
            g.beginPath();
            g.arc(gx, gy, 48 + pR * 135, 0, Math.PI * 2);
            g.stroke();
          }
          g.restore();
        }

        // Giant Brass Gong Disk!
        const gongSz = Math.min(144, frameW * 0.78);
        ctx.drawProp(g, 'gong', gx, gy + 4, gongSz * (1 + (gs - 1) * 0.14), gongSz * (1 - (gs - 1) * 0.12), Math.sin(t * 14) * (won ? 0.16 : 0.02));

        // Swinging Padded Orchestral Gong Mallet!
        g.save();
        const pivotX = gx + frameW * 0.44;
        const pivotY = gy + frameH * 0.38;
        const malletAng = malletSwing > 0
          ? -1.28 + Math.sin(t * 26) * 0.06 // smashed right into gong center!
          : isCue
            ? -0.45 + Math.sin(t * 16) * 0.12 // cocked & trembling ready to slam!
            : -0.22 + Math.sin(t * 4) * 0.06;
        g.translate(pivotX, pivotY);
        g.rotate(malletAng);
        // Wooden handle
        g.fillStyle = '#B45309';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(-5, -104, 10, 108, 5);
        g.fill();
        g.stroke();
        // Plush red velvet padded mallet head + gold band
        g.fillStyle = ctx.palette.yellow;
        g.fillRect(-7, -90, 14, 7);
        g.strokeRect(-7, -90, 14, 7);
        g.fillStyle = '#E11D48';
        g.beginPath();
        g.arc(0, -106, 17, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, 0.35)';
        g.beginPath();
        g.arc(-5, -111, 5, 0, Math.PI * 2);
        g.fill();
        g.restore();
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
