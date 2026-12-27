import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 09: YUZU BALANCE! ("STACK YUZU!")
 * Drop swinging golden yuzu citrus fruits cleanly onto sleepy Capybara Mochi's head
 * in the steaming Mount Fuji hot spring!
 */
const scalingSpec = {
  id: 'capybara-spa',
  control: 'drop',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 3, 3, 4, 4, 4, 4]),
      swingSpeed: DS.lerpLvl(l, 2.2, 5.4),
      toleranceBase: DS.lerpLvl(l, 72, 46),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.52;
  },
};

export const capybaraSpa = {
  id: 'capybara-spa',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const goal = pCfg.goal;
    let stacked = [];
    let swingPhase = 0;
    const swingSpeed = pCfg.swingSpeed;
    let dropping = null; // { x, y, vy }
    let clawOpen = 0; // 0 = gripping yuzu, 1 = wide open after drop
    let done = false;
    let won = false;
    let zenStreak = 0;
    const tumbled = [];
    const mochiSpring = ctx.spring(1, 300, 13);

    function getLayout(w, h) {
      const headX = w * 0.5;
      const mochiSize = Math.min(180, w * 0.42);
      const mochiY = h * 0.73;
      const yuzuSize = Math.min(58, mochiSize * 0.34);
      const stackStep = yuzuSize * 0.68;
      // Anchor first yuzu directly atop Mochi's head crown
      const baseStackY = mochiY - mochiSize * 0.38;
      const splashY = mochiY + mochiSize * 0.08;
      return { headX, mochiSize, mochiY, yuzuSize, stackStep, baseStackY, splashY };
    }

    function getTargetX(w) {
      const headX = w * 0.5;
      return stacked.length > 0 ? headX + stacked[stacked.length - 1].dx : headX;
    }

    function getSwingX(w) {
      return w * 0.5 + Math.sin(swingPhase) * Math.min(145, w * 0.34);
    }

    function dropYuzu() {
      if (done || dropping) return;
      dropping = { x: getSwingX(ctx.w), y: ctx.h * 0.19, vy: ctx.h * 0.35 };
      clawOpen = 1;
      ctx.sound.pop(1.0);
    }

    return {
      _debugState: () => ({ swingX: getSwingX(ctx.w), headX: getTargetX(ctx.w), targetX: getTargetX(ctx.w), dropping, stacked: stacked.length, goal, done, won }),
      onPointerDown() { dropYuzu(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') dropYuzu(); },
      update(dt, _t, w, h) {
        mochiSpring.step(dt);
        clawOpen += ((dropping ? 1 : 0) - clawOpen) * Math.min(1, dt * 16);
        for (const tb of tumbled) {
          tb.vy += 820 * dt;
          tb.x += tb.vx * dt;
          tb.y += tb.vy * dt;
          tb.rot += tb.vrot * dt;
        }
        if (done) return;
        swingPhase += swingSpeed * dt;

        if (dropping) {
          dropping.vy += h * 3.6 * dt;
          dropping.y += dropping.vy * dt;

          const { headX, baseStackY, stackStep, splashY } = getLayout(w, h);
          const prevX = getTargetX(w);
          const stackTopY = baseStackY - stacked.length * stackStep;
          if (dropping.y >= stackTopY) {
            const relOffset = dropping.x - prevX;
            const tolerance = Math.max(32, pCfg.toleranceBase - stacked.length * 4);
            if (Math.abs(relOffset) <= tolerance) {
              const perfect = Math.abs(relOffset) <= 15;
              if (perfect) zenStreak++;
              const prevDx = stacked.length > 0 ? stacked[stacked.length - 1].dx : 0;
              const newDx = prevDx + relOffset * 0.65;
              stacked.push({ dx: newDx, rot: relOffset * 0.005, perfect });
              dropping = null;
              mochiSpring.impulse(perfect ? 10 : 7);
              ctx.sound.combo(stacked.length * 2 + (perfect ? 2 : 0));
              ctx.juice.hitstop(perfect ? 0.055 : 0.04);
              ctx.juice.punch(0, perfect ? 10 : 8, 0.05, 8);
              ctx.juice.burst(headX + newDx, stackTopY, {
                count: perfect ? 20 : 14,
                shape: 'star',
                colors: [ctx.palette.yellow, ctx.palette.mint, '#FFFFFF'],
                speed: 250,
                size: 11,
              });
              ctx.juice.popWord(
                perfect ? 'PURE ZEN!! ✨' : stacked.length === 1 ? 'ZEN!' : stacked.length === 2 ? 'CHILL!!' : 'NIRVANA!!',
                headX + newDx,
                stackTopY - 34,
                perfect ? ctx.palette.mint : ctx.palette.yellow,
                perfect ? 32 : 28
              );
              ctx.progress((stacked.length / goal) * 100);

              if (stacked.length >= goal) {
                done = true;
                won = true;
                ctx.sound.airhorn();
                ctx.juice.mangaFlash(3, ctx.palette.yellow);
                ctx.complete(true, zenStreak >= 2 ? 160 : 135);
              }
            } else if (dropping.y >= splashY) {
              done = true;
              won = false;
              // Tumble existing stack comically into the hot spring!
              for (let i = 0; i < stacked.length; i++) {
                tumbled.push({
                  x: headX + stacked[i].dx,
                  y: baseStackY - i * stackStep,
                  vx: (i % 2 === 0 ? -1 : 1) * (110 + i * 35),
                  vy: -240 - i * 40,
                  rot: 0,
                  vrot: (i % 2 === 0 ? -9 : 9),
                });
              }
              stacked.length = 0;
              ctx.sound.bonk();
              ctx.juice.hitstop(0.05);
              ctx.juice.punch(0, 14, 0.08, 14);
              ctx.juice.burst(dropping.x, splashY, {
                count: 24,
                shape: 'bubble',
                colors: [ctx.palette.cyan, '#FFFFFF', ctx.palette.yellow],
                speed: 300,
                size: 13,
              });
              ctx.juice.popWord('SPLASH!! 💦', dropping.x, splashY - 40, ctx.palette.cyan, 34);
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
          won ? 'ULTIMATE ZEN!! ✨' : done ? 'SOAKED!! 💦' : `STACK YUZU: ${stacked.length} / ${goal}`,
          w * 0.5,
          30,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          15
        );

        // Sleepy Capybara Mochi soaking blissfully in the hot spring!
        const ms = mochiSpring.v;
        const { headX, mochiSize, mochiY, yuzuSize, stackStep, baseStackY } = getLayout(w, h);
        const bob = Math.sin(t * 2.8) * 3;
        const expr = won ? 'hyped' : done ? 'shocked' : 'idle';

        // Radiant golden Zen Lotus Halo behind Mochi when winning or streaking!
        if (won || zenStreak > 0) {
          g.save();
          g.translate(headX, mochiY - mochiSize * 0.25);
          g.rotate(t * 0.8);
          g.strokeStyle = won ? ctx.palette.yellow : 'rgba(255, 224, 51, 0.45)';
          g.lineWidth = 4;
          for (let rIdx = 0; rIdx < 8; rIdx++) {
            g.rotate(Math.PI / 4);
            g.beginPath();
            g.moveTo(mochiSize * 0.42, 0);
            g.lineTo(mochiSize * 0.62, 0);
            g.stroke();
          }
          g.restore();
        }

        ctx.drawPuppet(g, 'capybara', expr, headX, mochiY, mochiSize, {
          sx: 1 + (ms - 1) * 0.14,
          sy: 1 - (ms - 1) * 0.12,
          bob,
          speech: won ? 'OMMMM~ 🍊' : done ? 'COLD!!' : undefined,
        });

        // Floating rubber ducky cheering in the corner of the onsen!
        ctx.scenes.drawCelText(g, '🐥', w * 0.14, h * 0.82 + Math.sin(t * 4.5) * 4, 24, ctx.palette.yellow);

        // Water shimmer ripple ring around Mochi's shoulders
        g.save();
        g.strokeStyle = 'rgba(255,255,255,0.6)';
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(headX, h * 0.84, 96 + Math.sin(t * 4) * 8, 16, 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        // Stacked gleaming golden yuzu fruits with gentle live tower sway!
        for (let i = 0; i < stacked.length; i++) {
          const st = stacked[i];
          const swayX = Math.sin(t * 4.2 + i * 0.4) * i * 1.8;
          const sy = baseStackY - i * stackStep + bob;
          ctx.drawProp(g, 'yuzu', headX + st.dx + swayX, sy, yuzuSize, yuzuSize, st.rot + swayX * 0.012);
        }
        // Tumbling yuzus splashing out on fail!
        for (const tb of tumbled) {
          ctx.drawProp(g, 'yuzu', tb.x, tb.y, yuzuSize, yuzuSize, tb.rot);
        }

        // Articulated Bamboo Crane Claw (opens wide on drop!)
        const sx = getSwingX(w);
        const sy = h * 0.19;
        if (!done) {
          const nextStackY = baseStackY - stacked.length * stackStep;
          if (!dropping) {
            // Vertical dotted aim guide down to current top of stack
            g.save();
            g.strokeStyle = 'rgba(255, 224, 51, 0.52)';
            g.lineWidth = 3;
            g.setLineDash([6, 8]);
            g.beginPath();
            g.moveTo(sx, sy + 28);
            g.lineTo(sx, nextStackY);
            g.stroke();
            g.setLineDash([]);
            g.restore();
            ctx.drawProp(g, 'yuzu', sx, sy, yuzuSize + 4, yuzuSize + 4, Math.sin(swingPhase) * 0.18);
          }

          // Bamboo shaft + hinged curved bamboo crane prongs
          g.save();
          g.translate(sx, sy - 26);
          // Segmented green bamboo vertical pole
          g.fillStyle = '#58B368';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.fillRect(-6, -(sy - 20), 12, sy - 20);
          g.strokeRect(-6, -(sy - 20), 12, sy - 20);
          // Bamboo node rings
          g.fillStyle = '#8FE388';
          for (let ny = -24; ny > -(sy - 20); ny -= 34) {
            g.beginPath();
            g.roundRect(-9, ny, 18, 7, 3);
            g.fill();
            g.stroke();
          }
          // Bamboo collar joint
          g.fillStyle = '#D9A05B';
          g.beginPath();
          g.roundRect(-16, -6, 32, 12, 5);
          g.fill();
          g.stroke();
          // Left & right hinged bamboo crane claws (open outward as clawOpen -> 1)
          const spreadAngle = 0.08 + clawOpen * 0.68;
          for (const side of [-1, 1]) {
            g.save();
            g.translate(side * 12, 2);
            g.rotate(-side * spreadAngle);
            g.fillStyle = '#74C67A';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.lineJoin = 'round';
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(side * 16, 16);
            g.lineTo(side * 8, 34);
            g.lineTo(side * 1, 29);
            g.lineTo(side * 7, 16);
            g.lineTo(-side * 4, 4);
            g.closePath();
            g.fill();
            g.stroke();
            g.restore();
          }
          g.restore();
        }
        if (dropping) {
          ctx.drawProp(g, 'yuzu', dropping.x, dropping.y, yuzuSize + 4, yuzuSize + 4, t * 8);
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
