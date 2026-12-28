import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 12: AIR MAIL FLING! ("FLING MAIL!")
 * PERSPECTIVE: FIRST-PERSON POV (Rooftop Airmail Postbox & Z-Depth Sky Fling!)
 * Stand at a high broadcast-tower brick parapet behind an open steel airmail postbox!
 * Your foreground POV gloved hand flicks wax-sealed envelopes that visibly shrink in Z-depth
 * across sunset clouds toward banking Pigeon Pidge! Zero text pills!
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
      pidgeSpeedFrac: DS.lerpLvl(l, 0.28, 0.54),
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
        const vs = DS.viewportScale(w, h).s;
        const hitR = p.hitRadiusRef * Math.max(0.75, vs);
        const ledgeY = Math.round(h * 0.77);

        // 1. SWEEPING HIGH-ALTITUDE SUNSET SKY VISTA LOOKING OUT FROM ROOFTOP PARAPET!
        g.save();
        const skyGrad = g.createLinearGradient(0, 0, 0, ledgeY);
        skyGrad.addColorStop(0, '#1E1B4B');
        skyGrad.addColorStop(0.32, '#7E22CE');
        skyGrad.addColorStop(0.68, '#F43F5E');
        skyGrad.addColorStop(1, '#FDE047');
        g.fillStyle = skyGrad;
        g.fillRect(0, 0, w, ledgeY + 20);

        // Twinkling upper-sky dusk stars
        for (let s = 0; s < 14; s++) {
          const sx = ((s * 83 + 21) % (w - 30)) + 15;
          const sy = ((s * 37 + 14) % Math.round(h * 0.24)) + 10;
          g.fillStyle = `rgba(255, 255, 255, ${(0.35 + Math.abs(Math.sin(t * 3 + s)) * 0.6).toFixed(2)})`;
          g.beginPath(); g.arc(sx, sy, 1.8 + (s % 2), 0, Math.PI * 2); g.fill();
        }

        // Giant glowing twilight sunset disc on the lower horizon
        const sunY = ledgeY - 48;
        const sunHalo = g.createRadialGradient(w * 0.5, sunY, 16, w * 0.5, sunY, w * 0.52);
        sunHalo.addColorStop(0, 'rgba(255, 251, 210, 0.82)');
        sunHalo.addColorStop(0.5, 'rgba(251, 146, 60, 0.35)');
        sunHalo.addColorStop(1, 'rgba(251, 146, 60, 0)');
        g.fillStyle = sunHalo;
        g.beginPath(); g.arc(w * 0.5, sunY, w * 0.52, 0, Math.PI * 2); g.fill();

        // Seamless Single-Path Fluffy Sunset Clouds (zero overlapping Venn-diagram rings!)
        const drift = (t * 14) % (w + 160);
        const cloudDefs = [
          [w * 0.16, h * 0.20, 30],
          [w * 0.74, h * 0.14, 24],
          [w * 0.36, h * 0.44, 34],
          [w * 0.84, h * 0.48, 30],
        ];
        for (const [cx0, cy0, cr] of cloudDefs) {
          const cx = ((cx0 + drift) % (w + 140)) - 70;
          g.save();
          g.fillStyle = 'rgba(255, 237, 213, 0.34)';
          g.beginPath();
          g.moveTo(cx - cr * 1.4, cy0 + cr * 0.36);
          g.quadraticCurveTo(cx - cr * 1.48, cy0 - cr * 0.22, cx - cr * 0.86, cy0 - cr * 0.24);
          g.quadraticCurveTo(cx - cr * 0.45, cy0 - cr * 0.96, cx + cr * 0.12, cy0 - cr * 0.82);
          g.quadraticCurveTo(cx + cr * 0.78, cy0 - cr * 0.72, cx + cr * 0.95, cy0 - cr * 0.16);
          g.quadraticCurveTo(cx + cr * 1.45, cy0 - cr * 0.08, cx + cr * 1.38, cy0 + cr * 0.36);
          g.closePath();
          g.fill();
          g.restore();
        }

        // Far-below Downtown Skyscraper Rooftops & Broadcast Spire showing vertigo altitude!
        g.fillStyle = '#31104C';
        const towers = [[0, 56, 86], [48, 48, 118], [94, 66, 74], [156, 54, 132], [208, 60, 96], [266, 54, 112], [318, 76, 84]];
        for (const [tx, tw, th] of towers) {
          const bx = (tx / 390) * w;
          const bw = (tw / 390) * w + 2;
          g.fillRect(bx, ledgeY - th * 0.72, bw, th);
          g.fillStyle = 'rgba(254, 240, 138, 0.38)';
          for (let wy = ledgeY - th * 0.64; wy < ledgeY - 6; wy += 12) {
            for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
              if (((Math.round(wx) + Math.round(wy)) % 3) !== 0) g.fillRect(wx, wy, 5, 6);
            }
          }
          g.fillStyle = '#31104C';
        }
        // Subtle red blinking rooftop beacon spire on tall downtown tower
        const spireX = (183 / 390) * w;
        const spireTop = ledgeY - 132 * 0.72 - 26;
        g.strokeStyle = '#31104C';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(spireX, ledgeY - 132 * 0.72); g.lineTo(spireX, spireTop); g.stroke();
        g.fillStyle = Math.sin(t * 7) > 0 ? '#FF2E88' : '#7F1D3A';
        g.beginPath(); g.arc(spireX, spireTop, 3.5, 0, Math.PI * 2); g.fill();

        // Fluttering Orange-and-White Rooftop Windsock on left edge selling wind & altitude!
        const poleX = 18;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath(); g.moveTo(poleX, ledgeY + 8); g.lineTo(poleX, h * 0.44); g.stroke();
        g.strokeStyle = '#CBD5E1';
        g.lineWidth = 2.5;
        g.stroke();
        const wave = Math.sin(t * 11) * 5;
        g.fillStyle = '#F97316';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(poleX + 2, h * 0.45);
        g.lineTo(poleX + 44, h * 0.46 + wave);
        g.lineTo(poleX + 44, h * 0.485 + wave);
        g.lineTo(poleX + 2, h * 0.495);
        g.closePath();
        g.fill(); g.stroke();
        g.fillStyle = '#FFFFFF';
        g.fillRect(poleX + 14, h * 0.458 + wave * 0.35, 10, 13);
        g.restore();

        // 2. STORM CLOUD BLOCKERS AT LVL 8–10 (Seamless multi-lobe ink-first silhouette!)
        for (const c of clouds) {
          g.save();
          g.translate(c.x, c.y);
          const lobes = [[-22, 4, 20], [0, -6, 26], [22, 4, 19]];
          g.fillStyle = ctx.palette.ink;
          for (const [lx, ly, lr] of lobes) {
            g.beginPath(); g.arc(lx, ly, lr + 4, 0, Math.PI * 2); g.fill();
          }
          g.fillStyle = '#334155';
          for (const [lx, ly, lr] of lobes) {
            g.beginPath(); g.arc(lx, ly, lr, 0, Math.PI * 2); g.fill();
          }
          ctx.scenes.drawCelText(g, '⚡', 0, 4, 22, ctx.palette.yellow);
          g.restore();
        }

        // 3. BANKING COURIER PIGEON PIDGE SOARING ACROSS THE SUNSET SKY!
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
        g.closePath(); g.fill(); g.stroke();
        g.beginPath();
        g.moveTo(22, 0);
        g.quadraticCurveTo(68, -24 + flap, 80, 6 + flap);
        g.quadraticCurveTo(50, 20, 22, 12);
        g.closePath(); g.fill(); g.stroke();
        g.restore();

        ctx.drawPuppet(g, 'pigeon', done ? 'happy' : 'hyped', pidgeX, pidgeY, Math.min(114, w * 0.25), {
          flipX: pidgeDir < 0,
          rot: pidgeRoll * Math.PI * 2,
          sx: 1 + (ps - 1) * 0.14,
          sy: 1 - (ps - 1) * 0.1,
          sticker: false,
        });

        // Glowing brass/gold courier capture hoop orbiting Pidge!
        if (!done) {
          g.save();
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 4;
          g.setLineDash([9, 7]);
          g.beginPath(); g.arc(pidgeX, pidgeY, hitR, 0, Math.PI * 2); g.stroke();
          g.setLineDash([]);
          g.restore();
        }

        // 4. Z-DEPTH FORESHORTENED AIRMAIL ENVELOPES WITH 3-STREAK WIND WHOOSH!
        for (const m of mailShots) {
          const depthT = Math.max(0, Math.min(1, (h * 0.84 - m.y) / Math.max(120, h * 0.56)));
          const zScale = 1.18 - depthT * 0.52;
          const vMag = Math.max(1, Math.hypot(m.vx, m.vy));
          const ux = m.vx / vMag;
          const uy = m.vy / vMag;
          const px = -uy;
          const py = ux;
          g.save();
          g.lineCap = 'round';
          for (const [off, len, col, lw] of [
            [0, 56, 'rgba(255, 246, 229, 0.72)', 3.5],
            [-12, 38, 'rgba(255, 224, 51, 0.55)', 2.5],
            [12, 38, 'rgba(255, 224, 51, 0.55)', 2.5],
          ]) {
            g.strokeStyle = col;
            g.lineWidth = lw * zScale;
            g.beginPath();
            g.moveTo(m.x + px * off * zScale - ux * 16 * zScale, m.y + py * off * zScale - uy * 16 * zScale);
            g.lineTo(m.x + px * off * zScale - ux * (16 + len) * zScale, m.y + py * off * zScale - uy * (16 + len) * zScale);
            g.stroke();
          }
          g.restore();
          ctx.drawProp(g, 'envelope', m.x, m.y, 76 * zScale, 56 * zScale, m.rot);
        }

        // 5. FOREGROUND POV ROOFTOP BRICK PARAPET, 3D STEEL AIRMAIL POSTBOX & GLOVED FLING HAND!
        g.save();
        CINE.drawCutawaySlab(g, 0, ledgeY, w, 24, {
          topColor: '#CBD5E1',
          faceColor: '#94A3B8',
          trimColor: '#F8FAFC',
          rivets: false,
        });
        g.fillStyle = '#7C2D12';
        g.fillRect(0, ledgeY + 24, w, h - (ledgeY + 24));
        g.strokeStyle = '#431407';
        g.lineWidth = 2.5;
        for (let by = ledgeY + 24; by < h; by += 20) {
          g.beginPath(); g.moveTo(0, by); g.lineTo(w, by); g.stroke();
          const off = ((by - ledgeY) % 40 === 0) ? 0 : 22;
          for (let bx = off; bx < w; bx += 44) {
            g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by + 20); g.stroke();
          }
        }

        // Open Blue Steel Rooftop Airmail Postbox Bin with Recessed Dark 3D Mail Chute!
        const boxW = Math.min(208, w * 0.58);
        const boxX = w * 0.5 - boxW * 0.5;
        const boxY = ledgeY - 14;
        g.fillStyle = '#1D4ED8';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath(); g.roundRect(boxX, boxY, boxW, h - boxY + 12, [18, 18, 0, 0]); g.fill(); g.stroke();
        // Red & white airmail diagonal stripe along postbox collar
        g.fillStyle = '#EFF6FF';
        g.fillRect(boxX + 4, boxY + 8, boxW - 8, 12);
        g.fillStyle = '#EF4444';
        for (let sx = boxX + 8; sx < boxX + boxW - 14; sx += 24) {
          g.fillRect(sx, boxY + 8, 12, 12);
        }
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.strokeRect(boxX + 4, boxY + 8, boxW - 8, 12);
        // Recessed dark steel mail-slot bin interior
        g.fillStyle = '#0F172A';
        g.beginPath(); g.roundRect(boxX + 16, boxY + 26, boxW - 32, 34, 8); g.fill(); g.stroke();

        // Diegetic Wax-Seal Delivery Pips stamped onto the postbox brass plate!
        const pipGap = 28;
        const pipStartX = w * 0.5 - ((p.goal - 1) * pipGap) * 0.5;
        const pipY = h - 22;
        for (let i = 0; i < p.goal; i++) {
          const sent = i < delivered;
          g.fillStyle = sent ? '#EF4444' : '#1E3A8A';
          g.strokeStyle = sent ? '#FEF08A' : '#60A5FA';
          g.lineWidth = 2.8;
          g.beginPath(); g.arc(pipStartX + i * pipGap, pipY, 9.5, 0, Math.PI * 2); g.fill(); g.stroke();
          if (sent) {
            ctx.scenes.drawCelText(g, '★', pipStartX + i * pipGap, pipY + 0.5, 10, '#FEF08A');
          }
        }
        g.restore();

        // Foreground Aiming Vector + Giant Close-Up Envelope Gripped Cleanly at Corner by POV Glove!
        if (!done) {
          const canShoot = reloadLeft <= 0 && mailShots.length < p.maxInFlight;
          const sx = w * 0.5;
          const sy = h * 0.84;
          if (flick.active && canShoot) {
            const fdx = flick.curX - flick.startX;
            const fdy = Math.min(-24, flick.curY - flick.startY);
            g.save();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = 4.5;
            g.setLineDash([9, 8]);
            g.beginPath();
            g.moveTo(sx, sy);
            g.lineTo(sx + fdx * 3, sy + fdy * 3);
            g.stroke();
            g.setLineDash([]);
            g.restore();
          }

          const handY = sy + stackRecoil * 22;
          const recScale = 1 - stackRecoil * 0.20;
          g.save();
          g.globalAlpha = canShoot ? 1 : 0.45;
          ctx.drawProp(g, 'envelope', sx - 8, handY - 12, 94 * recScale, 68 * recScale, -0.08 + Math.sin(t * 4) * 0.04 - stackRecoil * 0.35);
          g.restore();

          CINE.drawPOVGlove(g, sx + 48, handY + 10, {
            scale: 0.84,
            rot: -0.32 - stackRecoil * 0.35,
            flipX: true,
            pose: stackRecoil > 0.2 ? 'point' : 'grip',
          });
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
