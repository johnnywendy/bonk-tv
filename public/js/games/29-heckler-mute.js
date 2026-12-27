import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 29: SILENCE THE BALCONY! ("SWAT HECKLES!")
 * Grump & Hoot lean out of Box Seat #88 firing giant comic insults ("BOO!", "BORING!")!
 * Tap/slap the heckle bubbles mid-air (AVOID golden applause hearts!) before they tank ratings!
 * LVL 9-10 Kaizo twist: twin-box crossfire & fake golden-tinted "BOO?" bubbles!
 */
const scalingSpec = {
  id: 'heckler-mute',
  control: 'swat',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 4, 4, 5, 5, 6, 6, 7, 7, 8]),
      spawnInterval: DS.lerpLvl(l, 0.72, 0.25),
      projSpeedFrac: DS.lerpLvl(l, 0.26, 0.56),
      heartChance: l >= 3 ? DS.lerpLvl(l, 0.16, 0.30) : 0,
      twinBox: l >= 9,
      hitRRef: DS.lerpLvl(l, 64, 48),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.2 + p.goal * p.spawnInterval * 0.9;
  },
};

const INSULTS = ['BOO!!', 'BORING!', 'YAWN!', 'HOOK EM!', 'TERRIBLE!', 'SNOOZE!'];

export const hecklerMute = {
  id: 'heckler-mute',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let swatted = 0;
    let stars = 3;
    let done = false;
    let won = false;
    let spawnT = 0.12;
    let bubbles = [];
    const owlSpring = ctx.spring(1, 300, 12);

    const BUBBLE_HALF_W = 58;
    const BUBBLE_HALF_H = 26;

    function pushBubble(w, h, isHeart) {
      const fromRight = !p.twinBox || rng() > 0.45;
      const startX = fromRight ? w * 0.84 : w * 0.16;
      const startY = h * 0.28;
      const targetX = w * (0.28 + rng() * 0.44);
      const targetY = h * 0.86;
      const dx = targetX - startX;
      const dy = targetY - startY;
      const mag = Math.max(1, Math.hypot(dx, dy));
      const spd = Math.max(w, h) * p.projSpeedFrac;
      bubbles.push({
        id: Math.floor(rng() * 1e9),
        x: startX,
        y: startY,
        vx: (dx / mag) * spd,
        vy: (dy / mag) * spd,
        fromRight,
        isHeart,
        fakeGold: !isHeart && p.twinBox && rng() < 0.35,
        text: isHeart ? '★ LOVE!' : INSULTS[Math.floor(rng() * INSULTS.length)],
        wobble: rng() * 6.28,
      });
      if (!isHeart) ctx.sound.crowdBoo();
    }

    function spawnBubble(w, h) {
      // Always spawn a real insult so decoys never starve LVL 10 goal spawns;
      // spawn applause hearts as parallel hazards alongside insults!
      pushBubble(w, h, false);
      if (rng() < p.heartChance && bubbles.filter((b) => b.isHeart).length < 2) {
        pushBubble(w, h, true);
      }
    }

    function swatAt(x, y) {
      if (done) return;
      const scale = Math.max(0.78, DS.viewportScale(ctx.w, ctx.h).s);
      const rectPad = 16 * scale;

      // Pass 1: Prioritize insult rectangular bubble hitboxes over any overlapping applause hearts!
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (b.isHeart) continue;
        if (Math.abs(x - b.x) <= BUBBLE_HALF_W + rectPad && Math.abs(y - b.y) <= BUBBLE_HALF_H + rectPad) {
          bubbles.splice(i, 1);
          swatted++;
          owlSpring.impulse(7);
          ctx.sound.slap();
          ctx.sound.combo(swatted);
          ctx.juice.hitstop(0.03);
          ctx.juice.punch(0, -6, 0.04, 7);
          ctx.juice.burst(b.x, b.y, { count: 12, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan, ctx.palette.magenta], speed: 240, size: 11 });
          ctx.juice.popWord('QUIET!!', b.x, b.y - 18, ctx.palette.mint, 26);
          ctx.progress((swatted / p.goal) * 100);
          if (swatted >= p.goal) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.juice.popWord('BALCONY SILENCED!!', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.yellow, 32);
            ctx.complete(true, 145);
          }
          return;
        }
      }

      // Pass 2: Check applause hearts only if no insult bubble was hit!
      const heartR = 34 * scale;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (!b.isHeart) continue;
        if (Math.hypot(x - b.x, y - b.y) <= heartR) {
          bubbles.splice(i, 1);
          done = true;
          won = false;
          ctx.sound.bonk();
          ctx.juice.mangaFlash(2, ctx.palette.magenta);
          ctx.juice.popWord('SLAPPED A FAN!!', b.x, b.y, ctx.palette.magenta, 30);
          ctx.complete(false, 0);
          return;
        }
      }
    }

    return {
      _debugState: () => ({ bubbles, swatted, stars, goal: p.goal, done, won }),
      onPointerDown(x, y) { swatAt(x, y); },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter') {
          const target = [...bubbles].sort((a, b) => b.y - a.y)[0];
          if (target) swatAt(target.x, target.y);
        }
      },
      update(dt, _t, w, h) {
        owlSpring.step(dt);
        if (done) return;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnBubble(w, h);
          spawnT = p.spawnInterval;
        }
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y > h * 0.88) {
            bubbles.splice(i, 1);
            if (!b.isHeart) {
              stars = Math.max(0, stars - 1);
              ctx.sound.bonk();
              ctx.juice.punch(0, 10, 0.06, 10);
              ctx.juice.popWord(stars > 0 ? `★ LOST! (${stars}/3)` : 'RATINGS TANKED!!', w * 0.5, h * 0.70, ctx.palette.magenta, 25);
              if (stars <= 0) {
                done = true;
                won = false;
                ctx.sound.fail();
                ctx.juice.mangaFlash(2, ctx.palette.magenta);
                ctx.juice.popWord('SHOW CANCELLED!!', w * 0.5, h * 0.5, ctx.palette.magenta, 34);
                ctx.complete(false, 0);
                return;
              }
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'STANDING OVATION!!' : done ? 'ROASTED LIVE!!' : `SWAT HECKLES: ${swatted} / ${p.goal} (SKIP ★)`,
          w * 0.5,
          26,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        // 3-Star Ratings HP Meter right beneath top pill!
        const hpPillW = 148;
        const hpPillH = 26;
        const hpX = (w - hpPillW) / 2;
        const hpY = 48;
        g.save();
        g.fillStyle = 'rgba(22, 14, 38, 0.9)';
        g.strokeStyle = stars === 1 ? ctx.palette.magenta : ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(hpX, hpY, hpPillW, hpPillH, 13);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, 'HP', hpX + 22, hpY + 13.5, 11, ctx.palette.cream);
        for (let s = 0; s < 3; s++) {
          const sx = hpX + 58 + s * 34;
          const alive = s < stars;
          ctx.scenes.drawCelText(g, alive ? '★' : '☆', sx, hpY + 13.5, 19, alive ? ctx.palette.yellow : '#5D4C7A');
        }
        g.restore();

        // Golden Box Seat #88 Balcony on right (and left at LVL 9-10!)
        const drawBox = (bx, flip) => {
          g.save();
          g.fillStyle = '#7A1233';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(bx - 56, h * 0.24, 112, 46, 12);
          g.fill();
          g.stroke();
          g.fillStyle = ctx.palette.yellow;
          g.fillRect(bx - 56, h * 0.24, 112, 10);
          ctx.drawPuppet(g, 'owl', won ? 'shocked' : 'smug', bx, h * 0.2, 92, {
            flipX: flip,
            sx: 1 + (owlSpring.v - 1) * 0.1,
            armWave: t * 12,
          });
          ctx.scenes.drawCelText(g, 'BOX #88', bx, h * 0.24 + 28, 12, ctx.palette.yellow);
          g.restore();
        };
        drawBox(w * 0.84, true);
        if (p.twinBox) drawBox(w * 0.16, false);

        // Performing Alfonso down on stage trying to deliver lines
        ctx.drawPuppet(g, 'alpaca', won ? 'hyped' : done ? 'shocked' : 'panic', w * 0.5, h * 0.82, Math.min(114, w * 0.25), { armWave: t * 10 });

        // Crisp White Comic Speech Bubbles & Golden Applause Hearts!
        for (const b of bubbles) {
          if (b.isHeart) {
            ctx.drawProp(g, 'applauseHeart', b.x, b.y, 64, 64, Math.sin(t * 8 + b.wobble) * 0.15);
          } else {
            g.save();
            g.translate(b.x, b.y);
            g.rotate(Math.sin(t * 10 + b.wobble) * 0.08);
            const hw = BUBBLE_HALF_W;
            const hh = BUBBLE_HALF_H;
            const tailSide = b.fromRight ? 1 : -1;

            // Drop shadow
            g.fillStyle = ctx.palette.ink;
            g.beginPath();
            g.roundRect(-hw + 4, -hh + 4, hw * 2, hh * 2, 15);
            g.fill();

            // Comic speech tail pointing toward balcony
            g.fillStyle = b.fakeGold ? '#FFF1B8' : '#FFFFFF';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4.5;
            g.beginPath();
            g.moveTo(tailSide * (hw * 0.35), -hh + 3);
            g.lineTo(tailSide * (hw * 0.68), -hh - 14);
            g.lineTo(tailSide * (hw * 0.62), -hh + 5);
            g.closePath();
            g.fill();
            g.stroke();

            // Crisp white comic speech bubble popping off crimson balcony wall!
            g.fillStyle = b.fakeGold ? '#FFF1B8' : '#FFFFFF';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4.5;
            g.beginPath();
            g.roundRect(-hw, -hh, hw * 2, hh * 2, 15);
            g.fill();
            g.stroke();

            // Subtle red-magenta comic anger border accent inside white bubble
            g.strokeStyle = b.fakeGold ? '#FF9F1C' : '#FF2E88';
            g.lineWidth = 2.5;
            g.beginPath();
            g.roundRect(-hw + 5, -hh + 5, hw * 2 - 10, hh * 2 - 10, 10);
            g.stroke();

            // Crisp high-contrast insult text
            g.fillStyle = b.fakeGold ? '#5A2B00' : '#C90D4A';
            g.font = '900 17px "Fredoka", "Nunito", system-ui, sans-serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(b.text, 0, 1);
            g.restore();
          }
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(swatted >= p.goal && stars > 0, 0);
        }
      },
      destroy() {},
    };
  },
};
