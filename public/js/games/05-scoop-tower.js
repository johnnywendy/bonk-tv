import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 05: WOBBLE CONE! ("BALANCE!")
 * Slide Banzai left & right UNDER the leaning sundae to keep it upright through studio fan gusts!
 * Rebalanced v4: Intuitive broom-balance control, viewport-width normalized torque,
 * direct positional assist when holding under the lean, clear lean arrows, and 0.15s collapse grace!
 */
const scalingSpec = {
  id: 'scoop-tower',
  control: 'balance',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      scoopCount: DS.stepLvl(l, [5, 5, 6, 6, 7, 7, 8, 8, 9, 9]),
      gravity: DS.lerpLvl(l, 2.35, 4.65),
      windStrength: DS.lerpLvl(l, 0.75, 2.05),
      gustInterval: DS.lerpLvl(l, 1.55, 0.58),
      damping: DS.lerpLvl(l, 2.7, 1.45),
      maxAngle: DS.lerpLvl(l, 1.12, 0.78),
      controlGain: DS.lerpLvl(l, 6.8, 8.6),
      doubleGust: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return Math.max(2.1, DS.computeDurationSec(6000, lvl) - 0.35);
  },
};

const ALL_SCOOPS = [
  { color: '#FF85B3', shade: '#D9558A' },
  { color: '#7BF1A8', shade: '#42C779' },
  { color: '#FFE066', shade: '#E5B01A' },
  { color: '#72EFDD', shade: '#35C0AD' },
  { color: '#C77DFF', shade: '#9244D4' },
  { color: '#FFB38A', shade: '#E07D4F' },
  { color: '#FFF6E5', shade: '#E3D3B8' },
  { color: '#56C8FF', shade: '#1E88E5' },
  { color: '#FF5A26', shade: '#CC380E' },
];

export const scoopTower = {
  id: 'scoop-tower',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const scoops = ALL_SCOOPS.slice(0, p.scoopCount);

    let handX = ctx.w * 0.5;
    let targetX = handX;
    let prevHandX = handX;
    let gustDir = rng() > 0.5 ? 1 : -1;
    let angle = gustDir * DS.lerpLvl(ctx.difficulty, 0.16, 0.34);
    let angVel = gustDir * DS.lerpLvl(ctx.difficulty, 0.12, 0.38);
    let overLimitSec = 0;
    let done = false;
    let fallen = false;
    let gustTimer = p.gustInterval;
    let burstTimer = 0;
    let survived = 0;
    const goalSec = Math.max(2.1, (ctx.durationSec || 5.5) - 0.35);
    const keys = { left: false, right: false };

    return {
      _debugState: () => ({ angle, angVel, handX, gustDir, survived, goalSec, done, fallen }),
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
      update(dt, _t, w) {
        if (done) return;
        const moveRange = Math.max(200, w * 0.72);
        const keySpeed = moveRange * 1.15;
        if (keys.left) targetX -= keySpeed * dt;
        if (keys.right) targetX += keySpeed * dt;
        targetX = Math.max(w * 0.12, Math.min(w * 0.88, targetX));

        prevHandX = handX;
        handX += (targetX - handX) * Math.min(1, dt * 16);

        // Screen-width normalized velocity & offset — identical feel on 375px phone and 1920px desktop!
        const velNorm = (handX - prevHandX) / Math.max(0.008, dt * moveRange);
        const posNorm = (handX - w * 0.5) / (moveRange * 0.5); // -1..+1

        gustTimer -= dt;
        if (gustTimer <= 0) {
          gustDir = -gustDir;
          gustTimer = p.gustInterval * (0.85 + rng() * 0.3);
          if (p.doubleGust && rng() < 0.45) burstTimer = 0.25;
          ctx.sound.pop(0.8);
          ctx.juice.popWord(gustDir > 0 ? 'GUST ➔' : '⬅ GUST', w * 0.5, ctx.h * 0.26, ctx.palette.cyan, 24);
        }
        if (burstTimer > 0) burstTimer = Math.max(0, burstTimer - dt);

        const wind = gustDir * p.windStrength * (burstTimer > 0 ? 1.38 : 1.0);
        // Classic broom balance: moving RIGHT under a right-leaning cone pushes angle back LEFT!
        // Positional hold assist ONLY helps recover when leaning toward the held side (fades to 0 near vertical).
        const velocityTorque = -velNorm * p.controlGain;
        const sameSideLean = posNorm * angle > 0 ? Math.min(1, Math.abs(angle) / 0.24) : 0;
        const holdAssistTorque = -posNorm * 3.4 * sameSideLean;
        const centerDamp = Math.abs(angle) < 0.14 ? -angle * 1.1 - angVel * 0.55 : 0;

        angVel += (Math.sin(angle) * p.gravity + wind + velocityTorque + holdAssistTorque + centerDamp) * dt;
        angVel *= Math.exp(-p.damping * dt);
        angle += angVel * dt;

        survived += dt;
        ctx.progress(Math.min(98, (survived / goalSec) * 100));

        if (Math.abs(angle) > p.maxAngle) {
          overLimitSec += dt;
          if (overLimitSec >= 0.15) {
            done = true;
            fallen = true;
            ctx.sound.bonk();
            ctx.juice.punch(angle > 0 ? 16 : -16, 10, 0.09, 16);
            ctx.juice.burst(handX + Math.sin(angle) * 120, ctx.h * 0.45, {
              count: 22,
              shape: 'circle',
              colors: scoops.map((s) => s.color),
              speed: 310,
              size: 14,
            });
            ctx.juice.popWord('SPLAT!!', handX, ctx.h * 0.48, ctx.palette.magenta, 38);
            ctx.complete(false, 0);
            return;
          }
        } else {
          overLimitSec = Math.max(0, overLimitSec - dt * 2);
        }

        if (survived >= goalSec) {
          done = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(2, ctx.palette.mint);
          ctx.juice.popWord('SWEET!!', w * 0.5, ctx.h * 0.45, ctx.palette.yellow, 40);
          ctx.complete(true, Math.round(Math.max(0, 1 - Math.abs(angle) / p.maxAngle) * 140));
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawIceCreamParlor(g, w, h, t);

        // Visible studio wind fan prop on the side blowing the active gust!
        const fanSide = gustDir > 0 ? -1 : 1; // blowing right -> fan on left wall
        const fanX = fanSide < 0 ? 34 : w - 34;
        const fanY = h * 0.36;
        g.save();
        g.translate(fanX, fanY);
        g.scale(-fanSide, 1); // face inward
        // Wall mount bracket
        g.fillStyle = '#334155';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(-30, -12, 20, 24, 6);
        g.fill();
        g.stroke();
        // Chrome fan housing
        g.fillStyle = burstTimer > 0 ? '#FFE0E9' : '#E2EAF4';
        g.beginPath();
        g.roundRect(-14, -36, 32, 72, 12);
        g.fill();
        g.stroke();
        // Spinning fan blades visible in front louver
        const bladeSpin = t * (burstTimer > 0 ? 44 : 26);
        g.fillStyle = burstTimer > 0 ? ctx.palette.magenta : ctx.palette.cyan;
        for (let b = 0; b < 3; b++) {
          const by = Math.sin(bladeSpin + b * 2.09) * 20;
          g.beginPath();
          g.ellipse(16, by, 6, 11, 0, 0, Math.PI * 2);
          g.fill();
        }
        // Protective grille bars + active LED
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        for (let gy = -24; gy <= 24; gy += 12) {
          g.beginPath();
          g.moveTo(10, gy);
          g.lineTo(22, gy);
          g.stroke();
        }
        g.fillStyle = burstTimer > 0 ? ctx.palette.magenta : ctx.palette.mint;
        g.beginPath();
        g.arc(-2, -22, 5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        // Sweeping wind gust ribbons streaming from the studio fan!
        g.save();
        g.strokeStyle = burstTimer > 0 ? 'rgba(255, 46, 136, 0.72)' : 'rgba(29, 233, 233, 0.55)';
        g.lineWidth = burstTimer > 0 ? 6 : 4;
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

        const danger = Math.abs(angle) > p.maxAngle * 0.58;
        const leanHint = Math.abs(angle) > 0.22 ? (angle > 0 ? 'SLIDE RIGHT ➔' : '⬅ SLIDE LEFT') : 'SLIDE UNDER THE LEAN!';
        ctx.scenes.drawComicPill(
          g,
          fallen ? 'MELTDOWN!!' : done ? 'PERFECT CONE!!' : danger ? `⚠️ ${leanHint}` : leanHint,
          w * 0.5,
          30,
          fallen ? ctx.palette.magenta : done ? ctx.palette.mint : danger ? ctx.palette.tangerine : ctx.palette.yellow,
          fallen || danger ? ctx.palette.cream : ctx.palette.ink,
          15
        );

        const baseY = h * 0.8;
        const expr = fallen ? 'shocked' : done ? 'hyped' : danger ? 'panic' : 'smug';
        ctx.drawPuppet(g, 'shiba', expr, handX, baseY + 12, Math.min(120, w * 0.26), {
          rot: angle * 0.18,
          armWave: danger ? t * 18 : 0,
        });

        if (!fallen) {
          g.save();
          g.translate(handX, baseY - 24);
          g.rotate(angle);

          g.fillStyle = '#E6A14C';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.moveTo(-24, -50);
          g.lineTo(24, -50);
          g.lineTo(0, 8);
          g.closePath();
          g.fill();
          g.stroke();

          const vs = DS.viewportScale(w, h).s;
          let curX = 0;
          let curY = -60;
          const stepH = Math.min(26, (h * 0.44) / Math.max(5, scoops.length));
          for (let i = 0; i < scoops.length; i++) {
            const sc = scoops[i];
            curX += Math.sin(angle) * (i * 2.8) + Math.sin(t * 9 + i) * 1.1;
            const r = Math.max(12, (22 - i * 0.85) * Math.min(1.05, vs * 1.15));
            g.save();
            g.translate(curX, curY);
            g.fillStyle = sc.color;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.8;
            g.beginPath();
            g.arc(0, 0, r, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.fillStyle = sc.shade;
            g.beginPath();
            g.arc(-r * 0.42, r * 0.52, r * 0.32, 0, Math.PI * 2);
            g.arc(0, r * 0.58, r * 0.34, 0, Math.PI * 2);
            g.arc(r * 0.42, r * 0.52, r * 0.32, 0, Math.PI * 2);
            g.fill();
            g.restore();
            curY -= stepH;
          }
          ctx.drawProp(g, 'cherry', curX, curY - 2, 38, 38, angle * 0.4);
          g.restore();

          // Curved recovery arrow near top scoop when tilting dangerously!
          if (!done && Math.abs(angle) > p.maxAngle * 0.46) {
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);
            const topWorldX = handX + curX * cosA - (curY - 12) * sinA;
            const topWorldY = baseY - 24 + curX * sinA + (curY - 12) * cosA;
            const dir = angle > 0 ? -1 : 1; // point back toward upright center
            const pulse = 1 + Math.sin(t * 18) * 0.12;
            g.save();
            g.translate(
              Math.max(46, Math.min(w - 46, topWorldX + dir * 34)),
              Math.max(66, topWorldY - 10)
            );
            g.scale(pulse, pulse);
            g.lineCap = 'round';
            g.lineJoin = 'round';
            // Arc curving back toward center
            const drawArc = () => {
              g.beginPath();
              if (dir < 0) {
                g.arc(10, 18, 28, -0.35, -1.95, true);
              } else {
                g.arc(-10, 18, 28, -Math.PI + 0.35, -Math.PI + 1.95, false);
              }
              g.stroke();
              // Arrowhead at upright tip of curve
              const tipX = dir < 0 ? 10 + Math.cos(-1.95) * 28 : -10 + Math.cos(-Math.PI + 1.95) * 28;
              const tipY = 18 + Math.sin(-1.95) * 28;
              g.beginPath();
              g.moveTo(tipX - dir * 10, tipY - 8);
              g.lineTo(tipX, tipY);
              g.lineTo(tipX - dir * 10, tipY + 10);
              g.stroke();
            };
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 10;
            drawArc();
            g.strokeStyle = danger ? ctx.palette.yellow : ctx.palette.mint;
            g.lineWidth = 5;
            drawArc();
            g.restore();
          }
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
