/**
 * GAME 16: TURNTABLE SPIN! ("SCRATCH IT!")
 * Spin or scrub DJ Nibbles' giant vinyl turntable at lightspeed to max out the studio Crowd Hype!
 */
export const djHamster = {
  id: 'dj-hamster',
  create(ctx) {
    let vinylAngle = 0;
    let hype = 0; // 0..100
    const needed = 75 + (ctx.difficulty - 1) * 18; // LVL 1: 75 -> LVL 5: 147!
    let lastAngle = null;
    let lastScratchSfx = 0;
    let done = false;
    const deckSpring = ctx.spring(1, 320, 12);

    function addSpin(deltaRad, w, h) {
      if (done) return;
      const amt = Math.min(0.45, Math.abs(deltaRad));
      if (amt < 0.02) return;
      vinylAngle += deltaRad;
      hype = Math.min(needed, hype + amt * 9.2);
      ctx.progress((hype / needed) * 100);
      deckSpring.impulse(2.4);

      const now = performance.now();
      if (now - lastScratchSfx > 95) {
        lastScratchSfx = now;
        ctx.sound.scratch();
        ctx.juice.burst(w * 0.5, h * 0.62, {
          count: 5,
          shape: 'note',
          colors: [ctx.palette.cyan, ctx.palette.magenta, ctx.palette.yellow],
          speed: 220,
          size: 11,
        });
        if (Math.random() < 0.45) {
          ctx.juice.popWord(Math.random() > 0.5 ? 'WIKI-WIKI!' : 'DROP IT!!', w * 0.5 + (Math.random() - 0.5) * 120, h * 0.42, ctx.palette.cyan, 24);
        }
      }

      if (hype >= needed) {
        done = true;
        ctx.sound.airhorn();
        ctx.juice.mangaFlash(3, ctx.palette.cyan);
        ctx.juice.popWord('FULL HOUSE!!', w * 0.5, h * 0.48, ctx.palette.yellow, 40);
        ctx.complete(true, 135);
      }
    }

    return {
      onPointerDown(x, y) {
        lastAngle = Math.atan2(y - ctx.h * 0.63, x - ctx.w * 0.5);
        addSpin(0.26, ctx.w, ctx.h);
      },
      onPointerMove(x, y, dx, dy, down) {
        if (!down || done) return;
        const a = Math.atan2(y - ctx.h * 0.63, x - ctx.w * 0.5);
        if (lastAngle !== null) {
          let da = a - lastAngle;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          // Also reward vigorous linear scrubbing across the vinyl!
          const scrub = Math.hypot(dx, dy) * 0.014;
          addSpin(Math.abs(da) > scrub ? da : scrub * (dx >= 0 ? 1 : -1), ctx.w, ctx.h);
        }
        lastAngle = a;
      },
      onPointerUp() { lastAngle = null; },
      onKeyDown(code) {
        if (['Space', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code)) {
          addSpin(0.42, ctx.w, ctx.h);
        }
      },
      update(dt) {
        deckSpring.step(dt);
        if (!done) vinylAngle += dt * 1.4;
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawPopStage(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          done ? 'ROOF BLOWN OFF!!' : `CROWD HYPE: ${Math.round((hype / needed) * 100)}%`,
          w * 0.5,
          30,
          done ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          15
        );

        // DJ Nibbles bouncing behind the turntable booth!
        const ds = deckSpring.v;
        ctx.drawPuppet(g, 'hamster', done ? 'hyped' : hype > 55 ? 'happy' : 'smug', w * 0.5, h * 0.27, Math.min(132, w * 0.29), {
          bob: -Math.abs(Math.sin(t * 12)) * 10,
          armWave: t * 18,
          speech: done ? '' : 'SCRATCH IT!!',
          speechSide: 'right',
        });

        // Giant Illustrated Vinyl Turntable Deck!
        const cx = w * 0.5;
        const cy = h * 0.64;
        const deckW = Math.min(340, w - 32);
        const deckH = Math.min(250, h * 0.52);
        const vr = Math.min(deckW * 0.36, deckH * 0.44);

        g.save();
        g.translate(cx, cy);
        g.scale(1 + (ds - 1) * 0.06, 1 - (ds - 1) * 0.05);

        // Chassis shadow + metallic purple deck
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.roundRect(-deckW / 2 + 8, -deckH / 2 + 8, deckW, deckH, 20);
        g.fill();
        g.fillStyle = '#2A1D4B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-deckW / 2, -deckH / 2, deckW, deckH, 20);
        g.fill();
        g.stroke();

        // Spinning Vinyl Platter
        g.save();
        g.translate(-14, 0);
        g.rotate(vinylAngle);
        g.fillStyle = '#151320';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(0, 0, vr, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Vinyl grooves
        g.strokeStyle = 'rgba(255,255,255,0.14)';
        g.lineWidth = 2;
        for (let r = vr * 0.45; r < vr * 0.92; r += 9) {
          g.beginPath();
          g.arc(0, 0, r, 0, Math.PI * 2);
          g.stroke();
        }
        // Bright Cyan & Yellow spinning center label!
        g.fillStyle = ctx.palette.cyan;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(0, 0, vr * 0.38, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.yellow;
        g.beginPath();
        g.moveTo(0, -vr * 0.28);
        g.lineTo(vr * 0.24, 0);
        g.lineTo(0, vr * 0.28);
        g.closePath();
        g.fill();
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.arc(0, 0, 7, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Chrome Tonearm on right side of deck
        g.strokeStyle = '#E2EAF4';
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(deckW * 0.36, -deckH * 0.34);
        g.lineTo(deckW * 0.26, deckH * 0.14);
        g.lineTo(vr * 0.5, deckH * 0.24);
        g.stroke();
        g.fillStyle = ctx.palette.magenta;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(deckW * 0.36, -deckH * 0.34, 14, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Circular hype meter glow around vinyl
        g.save();
        g.strokeStyle = hype >= 100 ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = 7;
        g.beginPath();
        g.arc(cx - 14, cy, vr + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (hype / needed));
        g.stroke();
        g.restore();

        if (!done) {
          ctx.scenes.drawCelText(g, 'SPIN / RUB THE RECORD FAST!', w * 0.5, h * 0.94, 15, ctx.palette.yellow);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(hype >= needed, 0);
        }
      },
      destroy() {},
    };
  },
};
