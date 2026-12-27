/**
 * GAME 12: AIR MAIL FLING! ("FLING MAIL!")
 * Tap or flick upward to rocket wax-sealed envelopes straight into swooping Pigeon Pidge's courier ring!
 */
export const pigeonMail = {
  id: 'pigeon-mail',
  create(ctx) {
    const goal = ctx.difficulty >= 4 ? 4 : ctx.difficulty >= 2 ? 3 : 2;
    let delivered = 0;
    let pidgeX = ctx.w * 0.5;
    let pidgeDir = 1;
    let pidgeRoll = 0;
    let done = false;
    let lastFireAt = 0;
    let stackRecoil = 0;
    const mailShots = [];
    const pidgeSpring = ctx.spring(1, 300, 12);

    function fireEnvelope(aimX, aimY) {
      if (done) return;
      const now = performance.now();
      if (now - lastFireAt < 140) return;
      lastFireAt = now;
      stackRecoil = 1;
      const sx = ctx.w * 0.5;
      const sy = ctx.h * 0.82;
      const dx = (aimX ?? sx) - sx;
      const dy = Math.min(-140, (aimY ?? ctx.h * 0.3) - sy);
      const mag = Math.max(1, Math.hypot(dx, dy));
      const speed = 780;
      mailShots.push({
        x: sx,
        y: sy,
        vx: (dx / mag) * speed,
        vy: (dy / mag) * speed,
        rot: Math.atan2(dy, dx) + Math.PI / 2,
      });
      ctx.sound.pop(1.3);
      ctx.juice.burst(sx, sy, {
        count: 6,
        shape: 'star',
        colors: [ctx.palette.yellow, ctx.palette.cyan],
        speed: 140,
        size: 8,
      });
    }

    return {
      onPointerDown(x, y) {
        // Instant zero-latency launch toward tap/aim point!
        fireEnvelope(x, Math.min(y, ctx.h * 0.32));
      },
      onPointerMove(x, y, _dx, dy, down) {
        if (down && dy < -18) {
          fireEnvelope(x, ctx.h * 0.3);
        }
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter' || code === 'ArrowUp') {
          fireEnvelope(ctx.w * 0.5, ctx.h * 0.3);
        }
      },
      update(dt, t, w, h) {
        pidgeSpring.step(dt);
        if (pidgeRoll > 0) pidgeRoll = Math.max(0, pidgeRoll - dt * 3.5);
        if (stackRecoil > 0) stackRecoil = Math.max(0, stackRecoil - dt * 5);
        if (done) return;

        const speed = 195 + ctx.difficulty * 55;
        pidgeX += pidgeDir * speed * dt;
        const margin = Math.min(95, w * 0.18);
        if (pidgeX > w - margin) { pidgeX = w - margin; pidgeDir = -1; }
        if (pidgeX < margin) { pidgeX = margin; pidgeDir = 1; }

        const pidgeY = h * 0.3 + Math.sin(t * 5) * 16;

        for (let i = mailShots.length - 1; i >= 0; i--) {
          const m = mailShots[i];
          // Gentle magnetic homing when close to Pidge's ring for juicy feel!
          const dist = Math.hypot(m.x - pidgeX, m.y - pidgeY);
          if (dist < 150) {
            m.vx += (pidgeX - m.x) * 4.5 * dt;
            m.vy += (pidgeY - m.y) * 4.5 * dt;
          }
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.rot += 5 * dt;

          if (dist < 88) {
            mailShots.splice(i, 1);
            delivered++;
            pidgeRoll = 1;
            pidgeSpring.impulse(9);
            ctx.sound.combo(delivered * 2);
            ctx.sound.bark('pigeon', true);
            ctx.juice.hitstop(0.04);
            ctx.juice.punch(0, -10, 0.06, 9);
            ctx.juice.burst(pidgeX, pidgeY, {
              count: 16,
              shape: 'star',
              colors: [ctx.palette.cyan, ctx.palette.yellow, ctx.palette.cream],
              speed: 280,
              size: 12,
            });
            ctx.juice.popWord(delivered === 3 ? 'EXPRESS!!' : 'COO-GOT IT!', pidgeX, pidgeY - 40, ctx.palette.cyan, 28);
            ctx.progress((delivered / goal) * 100);
            if (delivered >= goal) {
              done = true;
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(3, ctx.palette.cyan);
              ctx.complete(true, 140);
            }
          } else if (m.y < -80 || m.x < -80 || m.x > w + 80) {
            mailShots.splice(i, 1);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawNeonRooftop(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          done ? 'ALL MAIL DELIVERED!!' : `DELIVERIES: ${delivered} / ${goal}`,
          w * 0.5,
          30,
          done ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          15
        );

        const pidgeY = h * 0.3 + Math.sin(t * 5) * 16;
        const ps = pidgeSpring.v;

        // Animated comic flapping wings behind Pidge
        g.save();
        g.translate(pidgeX, pidgeY);
        const flap = Math.sin(t * 28) * 28;
        g.fillStyle = '#B8C5D6';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(-24, 0);
        g.quadraticCurveTo(-74, -26 + flap, -88, 6 + flap);
        g.quadraticCurveTo(-56, 22, -24, 14);
        g.closePath();
        g.fill();
        g.stroke();
        g.beginPath();
        g.moveTo(24, 0);
        g.quadraticCurveTo(74, -26 + flap, 88, 6 + flap);
        g.quadraticCurveTo(56, 22, 24, 14);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();

        ctx.drawPuppet(g, 'pigeon', done ? 'happy' : 'hyped', pidgeX, pidgeY, Math.min(126, w * 0.28), {
          flipX: pidgeDir < 0,
          rot: pidgeRoll * Math.PI * 2,
          sx: 1 + (ps - 1) * 0.14,
          sy: 1 - (ps - 1) * 0.1,
        });

        if (!done) {
          g.save();
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 3.5;
          g.setLineDash([8, 8]);
          g.beginPath();
          g.arc(pidgeX, pidgeY, 68, 0, Math.PI * 2);
          g.stroke();
          g.setLineDash([]);
          g.restore();
        }

        // Airborne wax-sealed envelopes with bright comic motion trails!
        for (const m of mailShots) {
          g.save();
          g.strokeStyle = 'rgba(255, 224, 51, 0.55)';
          g.lineWidth = 8;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(m.x, m.y);
          g.lineTo(m.x - m.vx * 0.06, m.y - m.vy * 0.06);
          g.stroke();
          g.restore();
          ctx.drawProp(g, 'envelope', m.x, m.y, 76, 58, m.rot);
        }

        // Ready mail stack with recoil squash on launch
        if (!done) {
          const recScale = 1 - stackRecoil * 0.22;
          ctx.drawProp(g, 'envelope', w * 0.5, h * 0.83 + stackRecoil * 10, 88 * recScale, 68 * recScale, Math.sin(t * 4) * 0.05);
          ctx.scenes.drawCelText(g, '▲ TAP PIDGE OR FLICK UP! ▲', w * 0.5, h * 0.94, 15, ctx.palette.yellow);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(delivered >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
