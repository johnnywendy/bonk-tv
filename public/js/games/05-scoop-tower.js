/**
 * GAME 05: WOBBLE CONE! ("BALANCE!")
 * Slide Banzai the Shiba left & right to keep a towering 7-scoop pastel sundae
 * balanced under crazy studio fan gusts!
 */
export const scoopTower = {
  id: 'scoop-tower',
  create(ctx) {
    let handX = ctx.w * 0.5;
    let targetX = handX;
    let prevHandX = handX;
    let angle = 0.08 * (ctx.seed % 2 === 0 ? 1 : -1);
    let angVel = 0;
    let done = false;
    let fallen = false;
    let gustDir = ctx.seed % 2 === 0 ? 1 : -1;
    let gustTimer = 1.4;
    let survived = 0;
    const goalSec = Math.max(2.3, (ctx.durationSec || 5.5) - 0.4);
    const keys = { left: false, right: false };

    const scoops = [
      { color: '#FF85B3', shade: '#D9558A' },
      { color: '#7BF1A8', shade: '#42C779' },
      { color: '#FFE066', shade: '#E5B01A' },
      { color: '#72EFDD', shade: '#35C0AD' },
      { color: '#C77DFF', shade: '#9244D4' },
      { color: '#FFB38A', shade: '#E07D4F' },
      { color: '#FFF6E5', shade: '#E3D3B8' },
    ];

    return {
      onPointerDown(x) { targetX = x; },
      onPointerMove(x, _y, _dx, _dy, down) { if (down) targetX = x; },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
        if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
      },
      onKeyUp(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
        if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
      },
      update(dt, t, w) {
        if (done) return;
        if (keys.left) targetX -= 460 * dt;
        if (keys.right) targetX += 460 * dt;
        targetX = Math.max(w * 0.16, Math.min(w * 0.84, targetX));

        prevHandX = handX;
        handX += (targetX - handX) * Math.min(1, dt * 15);
        const handAccel = (handX - prevHandX) / Math.max(0.008, dt);

        // Periodic studio fan gusts — faster & wilder at higher levels!
        gustTimer -= dt;
        if (gustTimer <= 0) {
          gustDir = -gustDir;
          gustTimer = Math.max(0.65, 1.5 - ctx.difficulty * 0.18) + Math.random() * 0.35;
          ctx.sound.pop(0.8);
          ctx.juice.popWord(gustDir > 0 ? 'GUST ➔' : '⬅ GUST', w * 0.5, ctx.h * 0.28, ctx.palette.cyan, 26);
        }

        const gravity = 2.6 + ctx.difficulty * 0.72;
        const wind = gustDir * (0.58 + ctx.difficulty * 0.26);
        const control = -handAccel * 0.0046;
        angVel += (Math.sin(angle) * gravity + wind + control) * dt;
        angVel *= Math.exp(-1.5 * dt);
        angle += angVel * dt;

        survived += dt;
        ctx.progress(Math.min(98, (survived / goalSec) * 100));

        if (Math.abs(angle) > 1.02) {
          done = true;
          fallen = true;
          ctx.sound.bonk();
          ctx.juice.punch(angle > 0 ? 16 : -16, 10, 0.09, 16);
          ctx.juice.burst(handX + Math.sin(angle) * 140, ctx.h * 0.45, {
            count: 22,
            shape: 'circle',
            colors: scoops.map((s) => s.color),
            speed: 310,
            size: 14,
          });
          ctx.juice.popWord('SPLAT!!', handX, ctx.h * 0.48, ctx.palette.magenta, 38);
          ctx.complete(false, 0);
        } else if (survived >= goalSec) {
          done = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(2, ctx.palette.mint);
          ctx.juice.popWord('SWEET!!', w * 0.5, ctx.h * 0.45, ctx.palette.yellow, 40);
          ctx.complete(true, Math.round((1 - Math.abs(angle)) * 140));
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawIceCreamParlor(g, w, h, t);

        // Wind gust comic ribbons across sky!
        g.save();
        g.strokeStyle = 'rgba(29, 233, 233, 0.55)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          const wy = h * (0.24 + i * 0.13);
          const wx = (((t * 320 * gustDir + i * 190) % (w + 160)) + (w + 160)) % (w + 160) - 80;
          g.beginPath();
          g.moveTo(wx - gustDir * 56, wy);
          g.quadraticCurveTo(wx - gustDir * 24, wy - 10, wx, wy);
          g.stroke();
        }
        g.restore();

        // Status pill
        const danger = Math.abs(angle) > 0.58;
        ctx.scenes.drawComicPill(
          g,
          fallen ? 'MELTDOWN!!' : done ? 'PERFECT CONE!!' : danger ? 'HOLD IT!!' : 'SLIDE TO BALANCE!',
          w * 0.5,
          30,
          fallen ? ctx.palette.magenta : done ? ctx.palette.mint : danger ? ctx.palette.tangerine : ctx.palette.yellow,
          fallen || danger ? ctx.palette.cream : ctx.palette.ink,
          15
        );

        const baseY = h * 0.8;
        // Banzai the Shiba holding the cone!
        const expr = fallen ? 'shocked' : done ? 'hyped' : danger ? 'panic' : 'smug';
        ctx.drawPuppet(g, 'shiba', expr, handX, baseY + 12, Math.min(126, w * 0.28), {
          rot: angle * 0.2,
          armWave: danger ? t * 18 : 0,
        });

        // Waffle Cone + 7 Wobbling Pastel Scoops + Cherry on Top!
        if (!fallen) {
          g.save();
          g.translate(handX, baseY - 26);
          g.rotate(angle);

          // Crisp cel-shaded waffle cone
          g.fillStyle = '#E6A14C';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.moveTo(-26, -54);
          g.lineTo(26, -54);
          g.lineTo(0, 8);
          g.closePath();
          g.fill();
          g.stroke();
          // Waffle crosshatch
          g.strokeStyle = '#B87224';
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(-16, -42); g.lineTo(12, -26);
          g.moveTo(16, -42); g.lineTo(-12, -26);
          g.stroke();

          // 7 stacked illustrated ice-cream scoops swaying progressively!
          let curX = 0;
          let curY = -66;
          for (let i = 0; i < scoops.length; i++) {
            const sc = scoops[i];
            curX += Math.sin(angle) * (i * 4.5) + Math.sin(t * 9 + i) * 1.4;
            const r = 24 - i * 1.1;
            g.save();
            g.translate(curX, curY);
            g.fillStyle = sc.color;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(0, 0, r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            // Scalloped melting base rim
            g.fillStyle = sc.shade;
            g.beginPath();
            g.arc(-r * 0.45, r * 0.55, r * 0.34, 0, Math.PI * 2);
            g.arc(0, r * 0.62, r * 0.36, 0, Math.PI * 2);
            g.arc(r * 0.45, r * 0.55, r * 0.34, 0, Math.PI * 2);
            g.fill();
            // Glossy cel sheen
            g.fillStyle = 'rgba(255,255,255,0.6)';
            g.beginPath();
            g.ellipse(-r * 0.35, -r * 0.35, r * 0.28, r * 0.16, -0.5, 0, Math.PI * 2);
            g.fill();
            g.restore();
            curY -= r * 1.24;
          }

          // Illustrated cherry on top!
          ctx.drawProp(g, 'cherry', curX, curY - 4, 42, 42, angle * 0.4);
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!fallen, 80);
        }
      },
      destroy() {},
    };
  },
};
