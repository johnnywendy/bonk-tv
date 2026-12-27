import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 30: RAISE THE CURTAIN! ("PULL & LOCK!")
 * Pull the weighted velvet backstage curtain rope down smoothly into the glowing ON-AIR zone
 * and hold it steady! Don't drop it on Mikan or yank Koko into the rafters!
 * LVL 8-10 Twist: Slipping counterweight pulls back harder!
 */
const scalingSpec = {
  id: 'curtain-rope',
  control: 'rope-pull',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      zoneMin: DS.lerpLvl(l, 0.50, 0.64),
      zoneMax: DS.lerpLvl(l, 0.86, 0.84),
      slipRate: DS.lerpLvl(l, 0.08, 0.30),
      holdSec: DS.lerpLvl(l, 0.62, 0.45),
      counterweightPulse: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.65 + p.holdSec;
  },
};

export const curtainRope = {
  id: 'curtain-rope',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    let height = 0.08; // 0 = closed on floor, 1 = hoisted into rafters (fail if >= 0.99)
    let dragging = false;
    let lastY = 0;
    let holdTimer = 0;
    let done = false;
    let won = false;
    let hoistedFail = false;

    function pullDelta(delta) {
      if (done) return;
      height = Math.max(0.02, Math.min(1.02, height + delta));
      if (height >= 0.99) {
        done = true;
        won = false;
        hoistedFail = true;
        ctx.sound.bonk();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('HOISTED KOKO!!', ctx.w * 0.5, ctx.h * 0.35, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ height, zoneMin: p.zoneMin, zoneMax: p.zoneMax, holdTimer, holdSec: p.holdSec, done, won }),
      onPointerDown(_x, y) {
        dragging = true;
        lastY = y;
        pullDelta(0.05);
        ctx.sound.pop(0.95);
      },
      onPointerMove(_x, y, _dx, dy, down) {
        if (!down || done) return;
        const moveDy = y - lastY;
        lastY = y;
        // Dragging rope DOWN raises the curtain UP!
        if (moveDy !== 0) {
          pullDelta((moveDy / Math.max(240, ctx.h * 0.65)) * 1.15);
        }
      },
      onPointerUp() { dragging = false; },
      onKeyDown(code) {
        if (code === 'ArrowDown' || code === 'Space' || code === 'KeyS') {
          pullDelta(0.09);
          ctx.sound.pop(1.0);
        } else if (code === 'ArrowUp' || code === 'KeyW') {
          pullDelta(-0.07);
        }
      },
      update(dt, t) {
        if (done) return;
        const pulse = p.counterweightPulse ? 1 + 0.45 * Math.sin(t * 7.5) : 1;
        height = Math.max(0.04, height - p.slipRate * pulse * dt);

        const inZone = height >= p.zoneMin && height <= p.zoneMax;
        if (inZone) {
          holdTimer += dt;
          ctx.progress(Math.min(99, 55 + (holdTimer / p.holdSec) * 45));
          if (holdTimer >= p.holdSec) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.juice.popWord('SHOWTIME!! 🎭', ctx.w * 0.5, ctx.h * 0.45, ctx.palette.yellow, 38);
            ctx.complete(true, 145);
          }
        } else {
          holdTimer = Math.max(0, holdTimer - dt * 1.5);
          ctx.progress(Math.min(55, (height / p.zoneMin) * 55));
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        const inZone = !done && height >= p.zoneMin && height <= p.zoneMax;
        ctx.scenes.drawComicPill(
          g,
          hoistedFail ? 'DIVA IN THE RAFTERS!!' : won ? 'CURTAIN LOCKED!!' : inZone ? '⭐ HOLD IT STEADY!! ⭐' : 'DRAG ROPE DOWN TO RAISE CURTAIN!',
          w * 0.5,
          28,
          hoistedFail ? ctx.palette.magenta : inZone || won ? ctx.palette.mint : ctx.palette.yellow,
          hoistedFail ? ctx.palette.cream : ctx.palette.ink,
          13
        );

        // Koko performing behind the velvet curtain!
        const kokoY = hoistedFail ? h * 0.22 : h * 0.68;
        ctx.drawPuppet(g, 'cockatoo', hoistedFail ? 'shocked' : won ? 'hyped' : 'happy', w * 0.42, kokoY, Math.min(140, w * 0.3), {
          armWave: t * 10,
          rot: hoistedFail ? 0.5 : 0,
        });

        // Stage Curtain bottom edge rises with `height`!
        const curtainBottom = h * (0.82 - height * 0.72);
        g.save();
        g.fillStyle = '#B81642';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.fillRect(w * 0.08, 0, w * 0.68, Math.max(24, curtainBottom));
        g.strokeRect(w * 0.08, 0, w * 0.68, Math.max(24, curtainBottom));
        // Golden fringe along bottom of curtain
        g.fillStyle = ctx.palette.yellow;
        g.fillRect(w * 0.08, Math.max(24, curtainBottom) - 12, w * 0.68, 12);
        g.restore();

        // Target ON-AIR height zone band on stage!
        const zTop = h * (0.82 - p.zoneMax * 0.72);
        const zBot = h * (0.82 - p.zoneMin * 0.72);
        g.save();
        g.fillStyle = inZone ? 'rgba(46, 232, 158, 0.26)' : 'rgba(255, 224, 51, 0.2)';
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = 4;
        g.setLineDash([8, 6]);
        g.fillRect(w * 0.08, zTop, w * 0.68, zBot - zTop);
        g.strokeRect(w * 0.08, zTop, w * 0.68, zBot - zTop);
        g.setLineDash([]);
        ctx.scenes.drawCelText(g, 'ON-AIR ZONE', w * 0.42, (zTop + zBot) / 2, 15, inZone ? ctx.palette.mint : ctx.palette.yellow);
        g.restore();

        // Right-side Backstage Rope & Brass Pulley Handle!
        const rx = w * 0.85;
        const handleY = h * (0.22 + height * 0.56);
        g.save();
        g.strokeStyle = '#E6B86A';
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(rx, 0);
        g.lineTo(rx, h * 0.9);
        g.stroke();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.stroke();

        // Glowing Rope Grip Tassel
        g.fillStyle = dragging ? ctx.palette.mint : ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(rx - 26, handleY - 22, 52, 44, 14);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, '▼', rx, handleY + 1, 22, ctx.palette.ink);
        g.restore();

        // Hold lock meter
        if (inZone && !won) {
          const bw = Math.min(240, w * 0.5);
          g.fillStyle = ctx.palette.plum950;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(w * 0.5 - bw / 2, h - 32, bw, 18, 9);
          g.fill();
          g.stroke();
          g.fillStyle = ctx.palette.mint;
          g.beginPath();
          g.roundRect(w * 0.5 - bw / 2 + 3, h - 29, (bw - 6) * (holdTimer / p.holdSec), 12, 6);
          g.fill();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(height >= p.zoneMin && height <= p.zoneMax && !hoistedFail, 0);
        }
      },
      destroy() {},
    };
  },
};
