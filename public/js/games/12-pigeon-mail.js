import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 12: AIR MAIL FLING! ("FLING MAIL!")
 * Aim and fling wax-sealed envelopes into swooping Pigeon Pidge's courier ring!
 * Rebalanced v4: Reload cadence + in-flight cap (2 at LVL 1-6, 1 at LVL 7-10),
 * zero homing by LVL 5+, tight viewport-scaled hitbox, figure-8 flight & storm clouds at LVL 8-10!
 */
const scalingSpec = {
  id: 'pigeon-mail',
  control: 'flick',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 4, 4, 4, 4, 4, 4]),
      maxInFlight: l >= 5 ? 1 : 2,
      reloadSec: DS.lerpLvl(l, 0.28, 0.18),
      missPenaltySec: l >= 4 ? DS.lerpLvl(l, 0.42, 0.58) : 0,
      hitRadiusRef: DS.lerpLvl(l, 64, 46),
      homingRangeRef: l <= 2 ? 52 : l <= 3 ? 20 : 0,
      pidgeSpeedFrac: DS.lerpLvl(l, 0.28, 0.54), // fraction of canvas width/sec
      figureEight: l >= 6,
      cloudCount: l >= 8 ? 1 : 0,
      cloudSpeedFrac: DS.lerpLvl(l, 0.22, 0.42),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.goal * 0.42;
  },
};

export const pigeonMail = {
  id: 'pigeon-mail',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);

    let delivered = 0;
    let pidgeDir = rng() > 0.5 ? 1 : -1;
    let pidgeX = ctx.w * (pidgeDir > 0 ? 0.22 : 0.78);
    let pidgeY = ctx.h * 0.28;
    let pidgeRoll = 0;
    let done = false;
    let reloadLeft = 0;
    let stackRecoil = 0;
    let flick = { active: false, startX: 0, startY: 0, curX: 0, curY: 0 };
    const mailShots = [];
    const pidgeSpring = ctx.spring(1, 300, 12);

    function distToSegment(px, py, x1, y1, x2, y2) {
      const vx = x2 - x1;
      const vy = y2 - y1;
      const lenSq = vx * vx + vy * vy;
      const u = lenSq > 0.0001 ? Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq)) : 0;
      return Math.hypot(px - (x1 + vx * u), py - (y1 + vy * u));
    }

    const clouds = Array.from({ length: p.cloudCount }, (_, i) => ({
      x: ctx.w * (i === 0 ? 0.32 : 0.72),
      y: ctx.h * (0.50 + i * 0.08),
      dir: i % 2 === 0 ? 1 : -1,
      speedFrac: 0.26 + i * 0.08,
    }));

    function fireEnvelope(aimX, aimY) {
      if (done) return;
      if (reloadLeft > 0 || mailShots.length >= p.maxInFlight) return;
      reloadLeft = p.reloadSec;
      stackRecoil = 1;
      const sx = ctx.w * 0.5;
      const sy = ctx.h * 0.84;
      const tx = aimX ?? sx;
      const ty = Math.min(ctx.h * 0.42, aimY ?? ctx.h * 0.28);
      const dx = tx - sx;
      const dy = Math.min(-120, ty - sy);
      const mag = Math.max(1, Math.hypot(dx, dy));
      const speed = Math.max(680, ctx.h * 2.35);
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

    function fireFromFlick(endX, endY) {
      const sx = ctx.w * 0.5;
      const sy = ctx.h * 0.84;
      const fdx = endX - flick.startX;
      const fdy = endY - flick.startY;
      if (fdy < -12) {
        // Extrapolate upward flick vector to Pidge's altitude
        const targetY = ctx.h * 0.28;
        const scale = (sy - targetY) / Math.max(24, -fdy);
        const aimX = Math.max(ctx.w * 0.05, Math.min(ctx.w * 0.95, sx + fdx * scale));
        fireEnvelope(aimX, targetY);
      } else {
        fireEnvelope(sx, ctx.h * 0.28);
      }
    }

    return {
      _debugState: () => ({
        pidgeX,
        pidgeY,
        pidgeVx: pidgeDir * (ctx.w * p.pidgeSpeedFrac),
        shotSpeed: Math.max(680, ctx.h * 2.35),
        delivered,
        goal: p.goal,
        mailCount: mailShots.length,
        clouds,
        done,
      }),
      onPointerDown(x, y) {
        if (done) return;
        // Lower envelope zone starts flick-drag mode; tapping above fires instant tap-aim!
        if (y >= ctx.h * 0.66) {
          flick = { active: true, startX: x, startY: y, curX: x, curY: y };
        } else {
          flick.active = false;
          fireEnvelope(x, y);
        }
      },
      onPointerMove(x, y, _dx, _dy, down) {
        if (!down || !flick.active || done) return;
        flick.curX = x;
        flick.curY = y;
        if (flick.startY - y >= 42) {
          fireFromFlick(x, y);
          flick.active = false;
        }
      },
      onPointerUp(x, y) {
        if (!flick.active || done) return;
        fireFromFlick(x, y);
        flick.active = false;
      },
      onKeyDown(code) {
        if (code === 'Space' || code === 'Enter' || code === 'ArrowUp') {
          fireEnvelope(ctx.w * 0.5, ctx.h * 0.28);
        }
      },
      update(dt, t, w, h) {
        pidgeSpring.step(dt);
        if (pidgeRoll > 0) pidgeRoll = Math.max(0, pidgeRoll - dt * 3.5);
        if (stackRecoil > 0) stackRecoil = Math.max(0, stackRecoil - dt * 5);
        if (reloadLeft > 0) reloadLeft = Math.max(0, reloadLeft - dt);
        if (done) return;

        const vs = DS.viewportScale(w, h).s;
        const speedBoost = p.figureEight ? 1 + 0.25 * Math.sin(t * 4.5) : 1;
        pidgeX += pidgeDir * (w * p.pidgeSpeedFrac) * speedBoost * dt;
        const margin = Math.min(95, w * 0.16);
        if (pidgeX > w - margin) { pidgeX = w - margin; pidgeDir = -1; }
        if (pidgeX < margin) { pidgeX = margin; pidgeDir = 1; }

        pidgeY = h * 0.28 + Math.sin(t * (p.figureEight ? 6.4 : 4.2)) * (h * (p.figureEight ? 0.065 : 0.03));

        // Update patrolling storm clouds at LVL 8-10!
        for (const c of clouds) {
          c.x += c.dir * w * c.speedFrac * dt;
          if (c.x > w * 0.82) { c.x = w * 0.82; c.dir = -1; }
          if (c.x < w * 0.18) { c.x = w * 0.18; c.dir = 1; }
        }

        const hitR = p.hitRadiusRef * Math.max(0.75, vs);
        const homeR = p.homingRangeRef * Math.max(0.75, vs);
        const cloudR = 38 * Math.max(0.75, vs);

        for (let i = mailShots.length - 1; i >= 0; i--) {
          const m = mailShots[i];
          const prevX = m.x;
          const prevY = m.y;
          const preDist = Math.hypot(m.x - pidgeX, m.y - pidgeY);
          if (homeR > 0 && preDist < homeR) {
            m.vx += (pidgeX - m.x) * 3.2 * dt;
            m.vy += (pidgeY - m.y) * 3.2 * dt;
          }
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.rot += 5 * dt;

          // Segment-vs-circle anti-tunneling check for storm cloud intercept!
          let blocked = false;
          for (const c of clouds) {
            if (distToSegment(c.x, c.y, prevX, prevY, m.x, m.y) < cloudR) {
              mailShots.splice(i, 1);
              blocked = true;
              ctx.sound.bonk();
              ctx.juice.popWord('BLOCKED!!', c.x, c.y - 24, ctx.palette.magenta, 22);
              break;
            }
          }
          if (blocked) continue;

          // Segment-vs-circle anti-tunneling check so fast envelopes never skip past Pidge!
          if (distToSegment(pidgeX, pidgeY, prevX, prevY, m.x, m.y) < hitR) {
            mailShots.splice(i, 1);
            delivered++;
            pidgeRoll = 1;
            pidgeSpring.impulse(9);
            ctx.sound.combo(delivered * 2);
            ctx.sound.bark('pigeon', true);
            ctx.juice.hitstop(0.035);
            ctx.juice.punch(0, -10, 0.06, 9);
            ctx.juice.burst(pidgeX, pidgeY, {
              count: 14,
              shape: 'star',
              colors: [ctx.palette.cyan, ctx.palette.yellow, ctx.palette.cream],
              speed: 260,
              size: 11,
            });
            ctx.juice.popWord(delivered === p.goal ? 'EXPRESS!!' : 'COO-GOT IT!', pidgeX, pidgeY - 36, ctx.palette.cyan, 26);
            ctx.progress((delivered / p.goal) * 100);
            if (delivered >= p.goal) {
              done = true;
              ctx.sound.airhorn();
              ctx.juice.mangaFlash(3, ctx.palette.cyan);
              ctx.complete(true, 140);
              break;
            }
          } else if (m.y < -60 || m.x < -60 || m.x > w + 60) {
            mailShots.splice(i, 1);
            if (p.missPenaltySec > 0) {
              reloadLeft = Math.max(reloadLeft, p.missPenaltySec);
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawNeonRooftop(g, w, h, t);
        const vs = DS.viewportScale(w, h).s;
        const hitR = p.hitRadiusRef * Math.max(0.75, vs);

        ctx.scenes.drawComicPill(
          g,
          done ? 'ALL MAIL DELIVERED!!' : `DELIVERIES: ${delivered} / ${p.goal}`,
          w * 0.5,
          30,
          done ? ctx.palette.mint : ctx.palette.yellow,
          ctx.palette.ink,
          15
        );

        // Storm cloud blockers at LVL 8-10
        for (const c of clouds) {
          g.save();
          g.translate(c.x, c.y);
          g.fillStyle = '#334155';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(-20, 4, 20, 0, Math.PI * 2);
          g.arc(0, -6, 26, 0, Math.PI * 2);
          g.arc(22, 4, 18, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '⚡', 0, 4, 22, ctx.palette.yellow);
          g.restore();
        }

        const ps = pidgeSpring.v;
        g.save();
        g.translate(pidgeX, pidgeY);
        const flap = Math.sin(t * 28) * 26;
        g.fillStyle = '#B8C5D6';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(-22, 0);
        g.quadraticCurveTo(-68, -24 + flap, -80, 6 + flap);
        g.quadraticCurveTo(-50, 20, -22, 12);
        g.closePath();
        g.fill();
        g.stroke();
        g.beginPath();
        g.moveTo(22, 0);
        g.quadraticCurveTo(68, -24 + flap, 80, 6 + flap);
        g.quadraticCurveTo(50, 20, 22, 12);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();

        ctx.drawPuppet(g, 'pigeon', done ? 'happy' : 'hyped', pidgeX, pidgeY, Math.min(118, w * 0.25), {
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
          g.arc(pidgeX, pidgeY, hitR, 0, Math.PI * 2);
          g.stroke();
          g.setLineDash([]);
          g.restore();
        }

        for (const m of mailShots) {
          g.save();
          g.strokeStyle = 'rgba(255, 224, 51, 0.55)';
          g.lineWidth = 8;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(m.x, m.y);
          g.lineTo(m.x - m.vx * 0.05, m.y - m.vy * 0.05);
          g.stroke();
          g.restore();
          ctx.drawProp(g, 'envelope', m.x, m.y, 70, 52, m.rot);
        }

        if (!done) {
          const canShoot = reloadLeft <= 0 && mailShots.length < p.maxInFlight;
          // Show subtle aiming line while dragging upward from envelope zone
          if (flick.active && canShoot) {
            const sx = w * 0.5;
            const sy = h * 0.84;
            const fdx = flick.curX - flick.startX;
            const fdy = Math.min(-24, flick.curY - flick.startY);
            g.save();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 4;
            g.setLineDash([8, 8]);
            g.beginPath();
            g.moveTo(sx, sy);
            g.lineTo(sx + fdx * 3, sy + fdy * 3);
            g.stroke();
            g.setLineDash([]);
            g.restore();
          }
          const recScale = 1 - stackRecoil * 0.22;
          g.save();
          g.globalAlpha = canShoot ? 1 : 0.45;
          ctx.drawProp(g, 'envelope', w * 0.5, h * 0.84 + stackRecoil * 10, 82 * recScale, 62 * recScale, Math.sin(t * 4) * 0.05);
          g.restore();
          ctx.scenes.drawCelText(g, canShoot ? '▲ FLICK UP OR TAP TO AIM! ▲' : 'RELOADING…', w * 0.5, h * 0.94, 15, canShoot ? ctx.palette.yellow : ctx.palette.cream);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(delivered >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
