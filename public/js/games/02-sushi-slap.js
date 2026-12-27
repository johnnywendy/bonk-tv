/**
 * GAME 02: RUNAWAY SUSHI! ("SLAP IT!")
 * A colossal gleaming salmon nigiri hurtles down the sushi conveyor belt!
 * Tap / Space right on the glowing target platter for a manga-impact SMACK!
 */
export const sushiSlap = {
  id: 'sushi-slap',
  create(ctx) {
    let sushiX = -110;
    const speed = 320 + ctx.difficulty * 125; // LVL 1: 445 -> LVL 5: 945 px/s!
    const hitWindow = Math.max(46, 108 - ctx.difficulty * 12);
    let slapped = false;
    let won = false;
    let slapAnim = 0;
    let slapHandX = ctx.w * 0.5;
    let slapHandY = ctx.h * 0.58;
    let sushiY = 0;
    let sushiVy = 0;
    let sushiRot = 0;
    const platterSpring = ctx.spring(1, 340, 13);

    function triggerSlap() {
      if (slapped) return;
      slapped = true;
      slapAnim = 1;
      const targetX = ctx.w * 0.54;
      const dist = Math.abs(sushiX - targetX);
      slapHandX = sushiX;
      slapHandY = ctx.h * 0.63;

      if (dist <= hitWindow) {
        won = true;
        sushiX = targetX;
        platterSpring.impulse(8);
        ctx.sound.slap();
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.punch(0, 14, 0.14, 16);
        ctx.juice.ring(targetX, ctx.h * 0.64, ctx.palette.yellow, 140);
        ctx.juice.burst(targetX, ctx.h * 0.62, {
          count: 24,
          shape: 'star',
          colors: [ctx.palette.yellow, ctx.palette.tangerine, ctx.palette.cyan, ctx.palette.cream],
          speed: 360,
          size: 13,
        });
        ctx.juice.popWord('バシッ!!', targetX, ctx.h * 0.44, ctx.palette.yellow, 42);
        ctx.progress(100);
        ctx.complete(true, Math.round((1 - dist / hitWindow) * 140));
      } else {
        won = false;
        sushiVy = -380;
        ctx.sound.bonk();
        ctx.juice.punch(12, 8, 0.08, 14);
        ctx.juice.popWord(sushiX < targetX ? 'TOO EARLY!' : 'TOO LATE!', ctx.w * 0.5, ctx.h * 0.54, ctx.palette.yellow, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      onPointerDown() { triggerSlap(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') triggerSlap(); },
      update(dt, _t, w) {
        platterSpring.step(dt);
        if (slapAnim > 0) slapAnim = Math.max(0, slapAnim - dt * 3.2);
        if (!slapped) {
          sushiX += speed * dt;
          ctx.progress(Math.min(90, (sushiX / (w * 0.54)) * 75));
          if (sushiX > w + 120) {
            sushiX = -110; // Loop around if player waited, keeping tension alive!
          }
        } else if (!won) {
          sushiX += speed * 0.5 * dt;
          sushiVy += 1100 * dt;
          sushiY += sushiVy * dt;
          sushiRot += 9 * dt;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSushiKitchen(g, w, h, t);

        // Panicking Chef Tako on left & your own star watching eagerly on right!
        const pSize = Math.min(130, w * 0.25);
        ctx.drawPuppet(g, 'octopus', slapped ? (won ? 'hyped' : 'shocked') : 'panic', w * 0.16, h * 0.4, pSize, {
          armWave: t * 14,
          speech: slapped ? (won ? 'ORDER UP!!' : 'MY SALMON!!') : 'SLAP IT!!',
          speechSide: 'right',
        });

        ctx.drawPuppet(g, ctx.myCastId, slapped ? (won ? 'happy' : 'panic') : 'smug', w * 0.86, h * 0.4, pSize * 0.9, {
          flipX: true,
          bob: Math.sin(t * 7) * 5,
        });

        // Glowing ceramic target platter on conveyor belt!
        const targetX = w * 0.54;
        const beltMidY = h * 0.68;
        const ps = platterSpring.v;
        const dist = Math.abs(sushiX - targetX);
        const inZone = !slapped && dist < Math.max(66, 98 - ctx.difficulty * 10);

        g.save();
        g.translate(targetX, beltMidY + 18);
        g.scale(1 + (ps - 1) * 0.12, 1 - (ps - 1) * 0.1);
        g.fillStyle = inZone ? ctx.palette.yellow : '#1E2D4A';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.ellipse(0, 0, 82, 26, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = inZone ? ctx.palette.magenta : ctx.palette.cyan;
        g.lineWidth = 3.5;
        g.beginPath();
        g.ellipse(0, 0, 62, 16, 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        // Pulsing "HERE!" reticle above platter when sushi enters sweet spot
        if (inZone) {
          ctx.scenes.drawComicPill(g, 'NOW!! SLAP!!', targetX, h * 0.44, ctx.palette.yellow, ctx.palette.ink, 18, -0.05);
        }

        // Giant illustrated runaway salmon nigiri!
        const hop = slapped ? 0 : Math.abs(Math.sin(t * 14)) * 12;
        const squish = slapped && won ? 1.24 - (1 - ps) * 0.1 : 1;
        // Speed trail ghosts
        if (!slapped) {
          g.save();
          g.globalAlpha = 0.25;
          ctx.drawProp(g, 'giantSushi', sushiX - 38, beltMidY - hop, 152, 110, -0.05);
          g.restore();
        }
        ctx.drawProp(
          g,
          'giantSushi',
          sushiX,
          beltMidY - hop + sushiY,
          156 * squish,
          112 / squish,
          slapped ? sushiRot : Math.sin(t * 14) * 0.08
        );

        // Giant comic cartoon slap hand impact!
        if (slapAnim > 0) {
          g.save();
          g.globalAlpha = slapAnim;
          g.translate(slapHandX, slapHandY - (1 - slapAnim) * 20);
          g.scale(1.2 - slapAnim * 0.2, 1.2 - slapAnim * 0.2);
          ctx.scenes.drawCelText(g, '🖐️', 0, 0, 64, ctx.palette.cream);
          g.restore();
        }

        if (!slapped) {
          ctx.scenes.drawCelText(g, 'TAP ANYWHERE WHEN OVER PLATE!', w * 0.5, h * 0.91, 16, ctx.palette.cream);
        }
      },
      onTimeout() {
        if (!slapped) {
          slapped = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
