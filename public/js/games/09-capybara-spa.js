/**
 * GAME 09: YUZU BALANCE! ("STACK YUZU!")
 * Drop 3 swinging golden yuzu citrus fruits cleanly onto sleepy Capybara Mochi's head
 * in the steaming Mount Fuji hot spring!
 */
export const capybaraSpa = {
  id: 'capybara-spa',
  create(ctx) {
    const goal = ctx.difficulty >= 4 ? 4 : ctx.difficulty >= 2 ? 3 : 2;
    let stacked = [];
    let swingPhase = 0;
    const swingSpeed = 2.0 + ctx.difficulty * 0.65;
    let dropping = null; // { x, y, vy }
    let done = false;
    let won = false;
    const mochiSpring = ctx.spring(1, 300, 13);

    function getSwingX(w) {
      return w * 0.5 + Math.sin(swingPhase) * Math.min(145, w * 0.34);
    }

    function dropYuzu() {
      if (done || dropping) return;
      dropping = { x: getSwingX(ctx.w), y: ctx.h * 0.19, vy: 120 };
      ctx.sound.pop(1.0);
    }

    return {
      onPointerDown() { dropYuzu(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') dropYuzu(); },
      update(dt, _t, w, h) {
        mochiSpring.step(dt);
        if (done) return;
        swingPhase += swingSpeed * dt;

        if (dropping) {
          dropping.vy += 1500 * dt;
          dropping.y += dropping.vy * dt;

          const headX = w * 0.5;
          const stackTopY = h * 0.57 - stacked.length * 42;
          if (dropping.y >= stackTopY) {
            const offset = dropping.x - headX;
            const tolerance = Math.max(46, 66 - stacked.length * 6);
            if (Math.abs(offset) <= tolerance) {
              stacked.push({ dx: offset * 0.55, rot: offset * 0.005 });
              dropping = null;
              mochiSpring.impulse(7);
              ctx.sound.combo(stacked.length * 2);
              ctx.juice.hitstop(0.04);
              ctx.juice.punch(0, 8, 0.05, 8);
              ctx.juice.burst(headX + offset * 0.5, stackTopY, {
                count: 14,
                shape: 'star',
                colors: [ctx.palette.yellow, ctx.palette.mint, '#FFFFFF'],
                speed: 230,
                size: 11,
              });
              ctx.juice.popWord(stacked.length === 1 ? 'ZEN!' : stacked.length === 2 ? 'CHILL!!' : 'NIRVANA!!', headX, stackTopY - 34, ctx.palette.yellow, 30);
              ctx.progress((stacked.length / goal) * 100);

              if (stacked.length >= goal) {
                done = true;
                won = true;
                ctx.sound.airhorn();
                ctx.juice.mangaFlash(3, ctx.palette.yellow);
                ctx.complete(true, 135);
              }
            } else if (dropping.y >= h * 0.72) {
              done = true;
              won = false;
              ctx.sound.bonk();
              ctx.juice.punch(0, 12, 0.08, 14);
              ctx.juice.burst(dropping.x, h * 0.72, {
                count: 20,
                shape: 'bubble',
                colors: [ctx.palette.cyan, '#FFFFFF', ctx.palette.yellow],
                speed: 280,
                size: 12,
              });
              ctx.juice.popWord('SPLASH!!', dropping.x, h * 0.56, ctx.palette.cyan, 34);
              ctx.complete(false, 0);
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawOnsen(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'ULTIMATE ZEN!!' : done ? 'SOAKED!!' : `STACK YUZU: ${stacked.length} / ${goal}`,
          w * 0.5,
          30,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          15
        );

        // Sleepy Capybara Mochi soaking blissfully in the hot spring!
        const ms = mochiSpring.v;
        const headX = w * 0.5;
        const mochiY = h * 0.73;
        const expr = won ? 'hyped' : done ? 'shocked' : 'idle';
        ctx.drawPuppet(g, 'capybara', expr, headX, mochiY, Math.min(180, w * 0.42), {
          sx: 1 + (ms - 1) * 0.14,
          sy: 1 - (ms - 1) * 0.12,
          bob: Math.sin(t * 2.8) * 3,
        });

        // Water shimmer ripple ring around Mochi's shoulders
        g.save();
        g.strokeStyle = 'rgba(255,255,255,0.6)';
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(headX, h * 0.84, 96 + Math.sin(t * 4) * 8, 16, 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        // Stacked gleaming golden yuzu fruits on Mochi's head!
        for (let i = 0; i < stacked.length; i++) {
          const st = stacked[i];
          const sy = h * 0.57 - i * 42 + Math.sin(t * 2.8) * 3;
          ctx.drawProp(g, 'yuzu', headX + st.dx, sy, 58, 58, st.rot);
        }

        // Swinging bamboo drop-claw & next golden yuzu!
        if (!done && !dropping) {
          const sx = getSwingX(w);
          const sy = h * 0.19;
          g.save();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(sx, 0);
          g.lineTo(sx, sy - 22);
          g.stroke();
          // Vertical dotted aim guide
          g.strokeStyle = 'rgba(255, 224, 51, 0.45)';
          g.lineWidth = 3;
          g.setLineDash([6, 8]);
          g.beginPath();
          g.moveTo(sx, sy + 28);
          g.lineTo(sx, h * 0.58);
          g.stroke();
          g.setLineDash([]);
          g.restore();
          ctx.drawProp(g, 'yuzu', sx, sy, 62, 62, Math.sin(swingPhase) * 0.18);
        } else if (dropping) {
          ctx.drawProp(g, 'yuzu', dropping.x, dropping.y, 62, 62, t * 8);
        }

        if (!done) {
          ctx.scenes.drawCelText(g, 'TAP TO DROP YUZU!', w * 0.5, h * 0.93, 16, ctx.palette.cream);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(stacked.length >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
