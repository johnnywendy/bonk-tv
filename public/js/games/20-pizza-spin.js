/**
 * GAME 20: DOUGH TOSS! ("TOSS IT!") — Rhythm Gravity Toss
 * Chef Tako tosses a giant stretchy pepperoni pizza skyward!
 * Tap right when it falls into the glowing catch ring above Tako's hands!
 * Scales from 2 chill tosses (LVL 1) to 4 high-gravity tosses (LVL 4-5).
 */
export const pizzaSpin = {
  id: 'pizza-spin',
  create(ctx) {
    const goal = ctx.difficulty >= 4 ? 4 : ctx.difficulty >= 2 ? 3 : 2;
    let tosses = 0;
    let pizzaY = ctx.h * 0.28;
    let pizzaVy = 0;
    let pizzaRot = 0;
    const gravity = 820 + (ctx.difficulty - 1) * 195;
    let done = false;
    let won = false;
    const takoSpring = ctx.spring(1, 320, 12);

    function catchZoneY(h) { return h * 0.62; }

    function tryToss() {
      if (done) return;
      const zoneY = catchZoneY(ctx.h);
      const dist = Math.abs(pizzaY - zoneY);
      const windowPx = Math.max(54, 92 - (ctx.difficulty - 1) * 9);

      if (dist <= windowPx && pizzaVy > -80) {
        tosses++;
        takoSpring.impulse(10);
        pizzaVy = -(620 + ctx.difficulty * 65);
        ctx.sound.boing();
        ctx.sound.combo(tosses * 2);
        ctx.juice.hitstop(0.045);
        ctx.juice.punch(0, -10, 0.06, 9);
        ctx.juice.ring(ctx.w * 0.5, zoneY, ctx.palette.yellow, 115);
        ctx.juice.burst(ctx.w * 0.5, zoneY, {
          count: 14,
          shape: 'star',
          colors: [ctx.palette.yellow, '#E63946', ctx.palette.cream],
          speed: 260,
          size: 11,
        });
        const words = ['MAMMA MIA!', 'AL DENTE!!', 'SUPREME!!', 'BELLISSIMO!!'];
        ctx.juice.popWord(words[(tosses - 1) % words.length], ctx.w * 0.5, zoneY - 46, ctx.palette.yellow, 30);
        ctx.progress((tosses / goal) * 100);

        if (tosses >= goal) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, 140);
        }
      } else {
        takoSpring.impulse(-4);
        ctx.sound.bonk();
        ctx.juice.popWord(pizzaY < zoneY ? 'TOO HIGH!' : 'WHIFF!', ctx.w * 0.5, zoneY - 30, ctx.palette.magenta, 26);
      }
    }

    return {
      onPointerDown() { tryToss(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') tryToss(); },
      update(dt, _t, _w, h) {
        takoSpring.step(dt);
        if (done) return;
        pizzaVy += gravity * dt;
        pizzaY += pizzaVy * dt;
        pizzaRot += (6 + tosses * 2.5) * dt;

        if (pizzaY > h * 0.84) {
          done = true;
          won = false;
          ctx.sound.bonk();
          ctx.juice.punch(0, 14, 0.1, 16);
          ctx.juice.popWord('FLOOR PIZZA!!', ctx.w * 0.5, h * 0.56, ctx.palette.magenta, 34);
          ctx.complete(false, 0);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawSushiKitchen(g, w, h, t);

        const zoneY = catchZoneY(h);
        const windowPx = Math.max(54, 92 - (ctx.difficulty - 1) * 9);
        const inZone = !done && Math.abs(pizzaY - zoneY) <= windowPx && pizzaVy > -80;

        ctx.scenes.drawComicPill(
          g,
          won ? 'PIZZA MASTER!!' : done ? 'DROPPED THE PIE!' : `TOSSES: ${tosses} / ${goal}`,
          w * 0.5,
          30,
          won ? ctx.palette.mint : inZone ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          15
        );

        // Glowing golden catch ring above Tako!
        g.save();
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = inZone ? 7 : 4;
        g.setLineDash([10, 8]);
        g.beginPath();
        g.ellipse(w * 0.5, zoneY, 92, 26, 0, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        if (inZone) {
          ctx.scenes.drawComicPill(g, 'TAP NOW!!', w * 0.5 + 110, zoneY, ctx.palette.mint, ctx.palette.ink, 14, 0.06);
        }
        g.restore();

        // Chef Tako bouncing below!
        const ts = takoSpring.v;
        ctx.drawPuppet(g, 'octopus', won ? 'hyped' : done ? 'shocked' : inZone ? 'happy' : 'panic', w * 0.5, h * 0.78, Math.min(156, w * 0.34), {
          sx: 1 + (ts - 1) * 0.14,
          sy: 1 - (ts - 1) * 0.12,
          armWave: t * 14,
        });

        // Spinning stretching pepperoni pizza!
        const stretch = 1 + Math.min(0.28, Math.abs(pizzaVy) * 0.0003);
        ctx.drawProp(g, 'pizza', w * 0.5, pizzaY, 134 * stretch, (96 / stretch) + 12, pizzaRot);

        if (!done) {
          ctx.scenes.drawCelText(g, 'TAP WHEN PIZZA ENTERS GOLD RING!', w * 0.5, h * 0.94, 15, ctx.palette.cream);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(tosses >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
