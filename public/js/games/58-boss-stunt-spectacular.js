import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * BOSS 06 (STAGE 58): ROCCO'S MEGA STUNT!! ("BOSS: MEGA STUNT!")
 * Perspective: 3rd-Person Continuous Stunt-Cam!
 *   Phase 1: Low rear-3/4 behind Rocco's circus cannon sighting a flaming fire-hoop under the big top!
 *   Phase 2: High-altitude downward cloud-rush sky-dive dodging rubber chickens across 3 wind-lanes!
 *   Phase 3: Downward parachute-cam descending onto a colossal giant custard pie in the sawdust ring!
 */
const scalingSpec = {
  id: 'boss-stunt-spectacular',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      ringGoal: DS.stepLvl(l, [2, 2, 3, 3, 3, 3, 4, 4, 4, 4]),
      ringSpeed: DS.lerpLvl(l, 2.2, 4.8),
      dodgeGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 4, 5, 5, 5, 5]),
      chickenInterval: DS.lerpLvl(l, 0.82, 0.40),
      chuteSpeed: DS.lerpLvl(l, 2.2, 4.8),
      chuteTol: DS.lerpLvl(l, 0.22, 0.11),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.ringGoal * 0.55 + p.dodgeGoal * p.chickenInterval + 1.1;
  },
};

export const bossStuntSpectacular = {
  id: 'boss-stunt-spectacular',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 1; // 1 | 2 | 3
    let done = false;
    let won = false;

    let ringsCleared = 0;
    let ringPhase = 0;
    let hitThisCrossing = false;
    let p1LockoutT = 0;
    let launchAnimT = 0;
    const cannonSpring = ctx.spring(1, 340, 12);

    let lane = 1;
    let roccoX = ctx.w * 0.5;
    let dodged = 0;
    const maxHp = p.twist >= 2 ? 2 : 3;
    let hp = maxHp;
    let invulnT = 0;
    let chickenT = 0.2;
    const chickens = [];

    let chutePhase = 0;
    let chuteXFrac = 0.5;
    let p3LockoutT = 0;

    function laneX(l, w) { return w * (0.22 + l * 0.28); }
    function overallPct() {
      return Math.min(100, Math.round((ringsCleared / p.ringGoal) * 34 + (dodged / p.dodgeGoal) * 33 + (won ? 33 : 0)));
    }

    function setLaneFromX(x) {
      const next = x < ctx.w * 0.36 ? 0 : x > ctx.w * 0.64 ? 2 : 1;
      if (next !== lane) {
        lane = next;
        ctx.sound.pop(1.2);
      }
    }

    function tapAction(x) {
      if (done) return;
      if (phase === 1) {
        if (p1LockoutT > 0) return;
        const offset = Math.abs(Math.sin(ringPhase));
        if (offset <= 0.45) {
          if (hitThisCrossing) return;
          hitThisCrossing = true;
          ringsCleared++;
          launchAnimT = 0.28;
          cannonSpring.impulse(12);
          ctx.sound.cannon();
          ctx.sound.combo(ringsCleared * 2);
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.48, { count: 16, shape: 'star', colors: [ctx.palette.tangerine, ctx.palette.yellow], speed: 280, size: 12 });
          ctx.juice.popWord('RING CLEAR!! 🔥', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 28);
          ctx.progress(overallPct());
          if (ringsCleared >= p.ringGoal) {
            phase = 2;
            roccoX = laneX(lane, ctx.w);
            ctx.sound.bossAlarm();
            ctx.juice.mangaFlash(2, ctx.palette.cyan);
            ctx.juice.popWord('PHASE 2: SKY DODGE!', ctx.w * 0.5, ctx.h * 0.36, ctx.palette.yellow, 30);
          }
        } else {
          p1LockoutT = 0.24;
          ctx.sound.bonk();
          ctx.juice.punch(6, 4, 0.03, 8);
          ctx.juice.popWord('WAIT FOR CENTER!', ctx.w * 0.5, ctx.h * 0.42, ctx.palette.magenta, 24);
        }
      } else if (phase === 2) {
        setLaneFromX(x);
      } else if (phase === 3) {
        if (p3LockoutT > 0) return;
        const err = Math.abs(chuteXFrac - 0.5);
        if (err <= p.chuteTol) {
          done = true;
          won = true;
          ctx.sound.pieSplat();
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(4, ctx.palette.yellow);
          ctx.juice.popWord('BULLSEYE PIE!! 🥧🐐', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.mint, 36);
          ctx.progress(100);
          ctx.complete(true, 260);
        } else {
          p3LockoutT = 0.28;
          ctx.sound.bonk();
          ctx.juice.punch(6, 5, 0.04, 8);
          ctx.juice.popWord('WAIT FOR PIE!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.magenta, 26);
        }
      }
    }

    function drawBigTopBackdrop(g, w, h, t, floorTopY) {
      // Red & cream radiating circus big-top canopy behind ring!
      const apexX = w * 0.5;
      const apexY = 58;
      g.fillStyle = '#1E1138';
      g.fillRect(0, 0, w, floorTopY + 8);
      const stripes = 12;
      for (let i = 0; i < stripes; i++) {
        const a0 = (i / stripes) * Math.PI;
        const a1 = ((i + 1) / stripes) * Math.PI;
        g.fillStyle = i % 2 === 0 ? '#B91C1C' : '#FEF3C7';
        g.beginPath();
        g.moveTo(apexX, apexY);
        g.lineTo(apexX + Math.cos(a0) * Math.max(w, h), apexY + Math.sin(a0) * Math.max(w, h));
        g.lineTo(apexX + Math.cos(a1) * Math.max(w, h), apexY + Math.sin(a1) * Math.max(w, h));
        g.closePath();
        g.fill();
      }
      // Atmospheric shadow glaze so foreground fire ring & puppets pop cleanly!
      const shade = g.createLinearGradient(0, 50, 0, floorTopY);
      shade.addColorStop(0, 'rgba(15, 10, 32, 0.64)');
      shade.addColorStop(0.55, 'rgba(20, 12, 36, 0.42)');
      shade.addColorStop(1, 'rgba(20, 12, 36, 0.72)');
      g.fillStyle = shade;
      g.fillRect(0, 0, w, floorTopY + 8);

      // Draped colorful circus bunting pennants across upper canopy
      g.save();
      const cols = ['#FFE033', '#1DE9E9', '#FF2E88', '#2EE89E'];
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, 82); g.quadraticCurveTo(w * 0.5, 118, w, 82); g.stroke();
      for (let k = 0; k < 9; k++) {
        const u = (k + 0.5) / 9;
        const px = u * w;
        const py = 82 + 4 * u * (1 - u) * 36;
        g.fillStyle = cols[k % cols.length];
        g.beginPath();
        g.moveTo(px - 14, py); g.lineTo(px + 14, py); g.lineTo(px, py + 24 + Math.sin(t * 6 + k) * 2);
        g.closePath();
        g.fill(); g.stroke();
      }
      g.restore();

      // Sweeping golden big-top circus spotlight cones & cheering audience bleacher silhouettes!
      g.save();
      for (const side of [-1, 1]) {
        const bx = side < 0 ? w * 0.2 : w * 0.8;
        const sway = Math.sin(t * 2 + side) * 44;
        const beam = g.createLinearGradient(bx, 58, bx + sway, floorTopY);
        beam.addColorStop(0, 'rgba(255, 224, 102, 0.24)');
        beam.addColorStop(1, 'rgba(255, 224, 102, 0)');
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(bx - 12, 58); g.lineTo(bx + 12, 58);
        g.lineTo(bx + sway + 62, floorTopY); g.lineTo(bx + sway - 62, floorTopY);
        g.closePath();
        g.fill();
      }
      // Silhouette cheering circus bleachers tucked right behind the ring curb!
      g.fillStyle = '#1E102E';
      g.fillRect(0, floorTopY - 34, w, 24);
      for (let hx = 14; hx < w; hx += 22) {
        const bob = Math.abs(Math.sin(t * 7 + hx)) * 3;
        g.beginPath(); g.arc(hx, floorTopY - 28 - bob, 7, 0, Math.PI * 2); g.fill();
      }
      g.restore();

      // 1-Point Perspective Sawdust Circus Arena Floor (bled edge-to-edge!)
      CINE.drawPerspectiveFloor(g, {
        x0: -68,
        x1: w + 68,
        topY: floorTopY,
        botY: h,
        topInset: 62,
        cols: 8,
        rows: 6,
        topColor: '#D97706',
        botColor: '#92400E',
        seamColor: 'rgba(120, 53, 15, 0.24)',
      });
      // Red/white circus curb rail around sawdust horizon
      g.save();
      const segW = w / 10;
      for (let s = 0; s < 10; s++) {
        g.fillStyle = s % 2 === 0 ? '#EF4444' : '#FFFDF7';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.fillRect(s * segW, floorTopY - 12, segW, 14);
        g.strokeRect(s * segW, floorTopY - 12, segW, 14);
      }
      g.restore();
    }

    return {
      _debugState: () => ({
        phase,
        ringOffset: Math.abs(Math.sin(ringPhase)),
        hitThisCrossing,
        lane,
        hp,
        maxHp,
        chickens,
        chuteXFrac,
        chuteTol: p.chuteTol,
        p3LockoutT,
        done,
        won,
      }),
      onPointerDown(x) { tapAction(x); },
      onPointerMove(x, _y, _dx, _dy, down) {
        if (done) return;
        if (phase === 2 && down) setLaneFromX(x);
      },
      onKeyDown(code) {
        if (done) return;
        if (phase === 2) {
          if ((code === 'ArrowLeft' || code === 'KeyA') && lane > 0) { lane--; ctx.sound.pop(1.2); }
          if ((code === 'ArrowRight' || code === 'KeyD') && lane < 2) { lane++; ctx.sound.pop(1.2); }
        } else if (code === 'Space' || code === 'Enter') {
          tapAction(ctx.w * 0.5);
        }
      },
      update(dt, _t, w, h) {
        cannonSpring.step(dt);
        if (p1LockoutT > 0) p1LockoutT = Math.max(0, p1LockoutT - dt);
        if (p3LockoutT > 0) p3LockoutT = Math.max(0, p3LockoutT - dt);
        if (launchAnimT > 0) launchAnimT = Math.max(0, launchAnimT - dt);
        if (invulnT > 0) invulnT = Math.max(0, invulnT - dt);
        if (done) return;

        if (phase === 1) {
          ringPhase += p.ringSpeed * dt;
          if (Math.abs(Math.sin(ringPhase)) > 0.58) {
            hitThisCrossing = false;
          }
        } else if (phase === 2) {
          roccoX += (laneX(lane, w) - roccoX) * Math.min(1, dt * 18);
          chickenT -= dt;
          if (chickenT <= 0 && dodged + chickens.length < p.dodgeGoal) {
            const busy = new Set(chickens.filter((c) => c.y < h * 0.72).map((c) => c.lane));
            const allowed = [0, 1, 2].filter((l) => busy.size < 2 || busy.has(l));
            const tl = rng() < 0.65 && allowed.includes(lane)
              ? lane
              : allowed[Math.floor(rng() * allowed.length)];
            chickens.push({ lane: tl, y: h * 0.16, vy: h * 0.92, swayPhase: rng() * 6.28 });
            chickenT = p.chickenInterval;
          }
          for (let i = chickens.length - 1; i >= 0; i--) {
            const ch = chickens[i];
            ch.y += ch.vy * dt;
            ch.swayPhase += dt * 7;
            const swayX = p.twist >= 1 ? Math.sin(ch.swayPhase) * (w * 0.028) : 0;
            const chX = laneX(ch.lane, w) + swayX;
            if (ch.y >= h * 0.68 && ch.y <= h * 0.86 && Math.abs(roccoX - chX) < w * 0.12) {
              if (invulnT <= 0) {
                hp--;
                invulnT = 0.55;
                chickens.splice(i, 1);
                ctx.sound.rubberChicken(1.0);
                ctx.juice.punch(9, 7, 0.05, 11);
                ctx.juice.mangaFlash(1, ctx.palette.magenta);
                if (hp <= 0) {
                  done = true;
                  ctx.juice.popWord('CHICKEN COLLISION!!', roccoX, h * 0.56, ctx.palette.magenta, 30);
                  ctx.complete(false, 0);
                  return;
                } else {
                  ctx.juice.popWord(`FEATHER BONK! ${hp} ❤️`, roccoX, h * 0.58, ctx.palette.magenta, 24);
                  continue;
                }
              }
            }
            if (ch.y > h + 30) {
              chickens.splice(i, 1);
              dodged++;
              ctx.sound.combo(dodged);
              ctx.progress(overallPct());
              if (dodged >= p.dodgeGoal) {
                chickens.length = 0;
                phase = 3;
                ctx.sound.airhorn();
                ctx.juice.mangaFlash(2, ctx.palette.yellow);
                ctx.juice.popWord('PHASE 3: PARACHUTE PIE!', w * 0.5, h * 0.36, ctx.palette.yellow, 28);
                return;
              }
            }
          }
        } else if (phase === 3) {
          const speedMod = p.twist >= 2 ? 1 + Math.sin(chutePhase * 0.5) * 0.14 : 1;
          chutePhase += p.chuteSpeed * speedMod * dt;
          chuteXFrac = 0.5 + Math.sin(chutePhase) * 0.34;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        if (phase === 1) {
          const floorTopY = h * 0.64;
          drawBigTopBackdrop(g, w, h, t, floorTopY);

          const rx = w * 0.5 + Math.sin(ringPhase) * w * 0.3;
          const ry = h * 0.43;
          const ringR = Math.min(68, w * 0.17);
          const aligned = Math.abs(Math.sin(ringPhase)) <= 0.45 && !hitThisCrossing && p1LockoutT <= 0;

          // Perspective cannon trajectory laser-sight aiming straight down the big-top center!
          g.save();
          const sightGrad = g.createLinearGradient(w * 0.5, h * 0.78, w * 0.5, h * 0.2);
          sightGrad.addColorStop(0, aligned ? 'rgba(46, 232, 158, 0.72)' : 'rgba(255, 224, 51, 0.32)');
          sightGrad.addColorStop(1, 'rgba(255, 224, 51, 0)');
          g.fillStyle = sightGrad;
          g.beginPath();
          g.moveTo(w * 0.5 - 26, h * 0.78);
          g.lineTo(w * 0.5 + 26, h * 0.78);
          g.lineTo(w * 0.5 + 8, h * 0.22);
          g.lineTo(w * 0.5 - 8, h * 0.22);
          g.closePath();
          g.fill();

          // Overhead gantry cable suspending the flaming ring
          g.strokeStyle = '#94A3B8';
          g.lineWidth = 4;
          g.beginPath(); g.moveTo(rx, 54); g.lineTo(rx, ry - ringR - 6); g.stroke();

          // Grounded shadow cast by suspended fire ring onto sawdust floor!
          CINE.drawGroundedShadow(g, rx, floorTopY + 34, ringR * 0.9, 14, 0.34);

          // Animated Licking Flames around the Fire Ring!
          const flameCount = 14;
          for (let f = 0; f < flameCount; f++) {
            const ang = (f / flameCount) * Math.PI * 2 + t * 2.2;
            const flick = 14 + Math.sin(t * 28 + f * 1.7) * 7;
            const fx = rx + Math.cos(ang) * (ringR + 4);
            const fy = ry + Math.sin(ang) * (ringR + 4);
            const tipX = rx + Math.cos(ang) * (ringR + 10 + flick);
            const tipY = ry + Math.sin(ang) * (ringR + 10 + flick) - 8;

            g.fillStyle = f % 2 === 0 ? ctx.palette.tangerine : ctx.palette.yellow;
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath();
            g.moveTo(fx + Math.cos(ang + 1.3) * 8, fy + Math.sin(ang + 1.3) * 8);
            g.lineTo(tipX, tipY);
            g.lineTo(fx + Math.cos(ang - 1.3) * 8, fy + Math.sin(ang - 1.3) * 8);
            g.closePath();
            g.fill(); g.stroke();
          }

          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 15;
          g.beginPath(); g.arc(rx, ry, ringR, 0, Math.PI * 2); g.stroke();
          g.strokeStyle = aligned ? ctx.palette.mint : ctx.palette.tangerine;
          g.lineWidth = 9;
          g.beginPath(); g.arc(rx, ry, ringR, 0, Math.PI * 2); g.stroke();
          g.restore();

          // Foreground 3rd-Person Circus Cannon & Rocco launching through the hoop!
          const cs = cannonSpring.v;
          const launchY = launchAnimT > 0 ? h * 0.72 - Math.sin((1 - launchAnimT / 0.28) * Math.PI) * (h * 0.42) : h * 0.72;
          ctx.drawPuppet(g, 'goat', aligned ? 'hyped' : p1LockoutT > 0 ? 'shocked' : 'smug', w * 0.5, launchY - 22, Math.min(112, w * 0.27), {
            sticker: false,
            armWave: t * 14,
          });

          CINE.drawGroundedShadow(g, w * 0.5, h * 0.93, 94, 20, 0.46);
          g.save();
          g.translate(w * 0.5, h * 0.86);
          g.scale(1 + (cs - 1) * 0.14, 1 - (cs - 1) * 0.14);

          // Twin symmetrical wooden spoked circus cannon carriage wheels flanking the breech!
          for (const side of [-1, 1]) {
            g.fillStyle = '#DC2626';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 4.5;
            g.beginPath(); g.ellipse(side * 66, 20, 18, 40, 0, 0, Math.PI * 2); g.fill(); g.stroke();
            g.fillStyle = '#FACC15';
            g.beginPath(); g.ellipse(side * 66, 20, 7, 15, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          }

          // Heavy riveted oak carriage frame anchored cleanly off bottom edge
          g.fillStyle = '#7C2D12';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath(); g.roundRect(-58, 12, 116, 100, 12); g.fill(); g.stroke();

          // True 3rd-Person Foreshortened Brass-Banded Circus Cannon Barrel aimed downrange!
          const barrelGrad = g.createLinearGradient(-46, 0, 46, 0);
          barrelGrad.addColorStop(0, '#1E1B4B');
          barrelGrad.addColorStop(0.35, '#4338CA');
          barrelGrad.addColorStop(0.65, '#312E81');
          barrelGrad.addColorStop(1, '#1E1B4B');
          g.fillStyle = barrelGrad;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(-46, 24);
          g.lineTo(-30, -64);
          g.lineTo(30, -64);
          g.lineTo(46, 24);
          g.closePath();
          g.fill(); g.stroke();

          // Gleaming golden muzzle crown & breech bands + crimson circus star decal!
          g.fillStyle = '#FACC15';
          g.beginPath(); g.roundRect(-34, -72, 68, 14, 5); g.fill(); g.stroke();
          g.fillRect(-40, -14, 80, 9); g.strokeRect(-40, -14, 80, 9);
          ctx.scenes.drawCelText(g, '★', 0, -34, 24, '#FF2E88');

          // Diegetic glowing FIRE / RING brass ignition lamp bolted on cannon breech!
          g.fillStyle = aligned ? ctx.palette.mint : p1LockoutT > 0 ? ctx.palette.magenta : '#FACC15';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath(); g.roundRect(-50, 26, 100, 28, 10); g.fill(); g.stroke();
          ctx.scenes.drawCelText(g, aligned ? '🔥 FIRE!!' : `RING ${ringsCleared}/${p.ringGoal}`, 0, 41, 13, ctx.palette.ink);
          g.restore();
        } else if (phase === 2) {
          // High-Altitude Sky-Dive Chase! Deep cerulean sky + rushing clouds + tiny distant circus tent!
          const sky = g.createLinearGradient(0, 0, 0, h);
          sky.addColorStop(0, '#0284C7');
          sky.addColorStop(0.55, '#38BDF8');
          sky.addColorStop(1, '#BAE6FD');
          g.fillStyle = sky;
          g.fillRect(0, 0, w, h);

          // Scrolling fluffy sky-dive cloud banks rushing upward past camera!
          g.save();
          for (let c = 0; c < 8; c++) {
            const cy = ((c * 140 - t * 240) % (h + 160) + (h + 160)) % (h + 160) - 80;
            const cx = c % 2 === 0 ? w * 0.08 : w * 0.92;
            g.fillStyle = 'rgba(255, 255, 255, 0.72)';
            g.beginPath();
            g.arc(cx, cy, 48, 0, Math.PI * 2);
            g.arc(cx + (c % 2 === 0 ? 34 : -34), cy + 16, 36, 0, Math.PI * 2);
            g.fill();
          }
          // Vertical wind speedlines selling high-speed terminal velocity!
          g.strokeStyle = 'rgba(255, 255, 255, 0.34)';
          g.lineWidth = 2.5;
          for (let s = 0; s < 10; s++) {
            const sx = ((s * 43 + 17) % 100) * 0.01 * w;
            const sy = ((s * 97 - t * 520) % h + h) % h;
            g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx, sy + 44); g.stroke();
          }
          g.restore();

          // 3 Glowing Cloud-Tunnel Wind-Stream Lanes!
          const bandW = w * 0.25;
          for (let l = 0; l < 3; l++) {
            const lx = laneX(l, w);
            const active = l === lane;
            g.save();
            g.fillStyle = active ? 'rgba(255, 255, 255, 0.24)' : 'rgba(15, 23, 42, 0.08)';
            g.strokeStyle = active ? '#FFE033' : 'rgba(255, 255, 255, 0.35)';
            g.lineWidth = active ? 3.5 : 2;
            g.beginPath(); g.roundRect(lx - bandW * 0.5, 68, bandW, h - 88, 16); g.fill(); g.stroke();
            g.restore();
          }

          for (const ch of chickens) {
            const swayX = p.twist >= 1 ? Math.sin(ch.swayPhase) * (w * 0.028) : 0;
            ctx.drawProp(g, 'rubberChicken', laneX(ch.lane, w) + swayX, ch.y, 60, 84, t * 8);
          }

          if (invulnT <= 0 || Math.floor(t * 20) % 2 === 0) {
            ctx.drawPuppet(g, 'goat', invulnT > 0 ? 'shocked' : 'panic', roccoX, h * 0.78, Math.min(108, w * 0.25), {
              sticker: false,
              armWave: t * 20,
            });
          }
        } else {
          // Phase 3: Downward-Looking Parachute Drop onto Giant Custard Pie in the Big-Top Sawdust Ring!
          const floorTopY = h * 0.62;
          drawBigTopBackdrop(g, w, h, t, floorTopY);

          const hot = Math.abs(chuteXFrac - 0.5) <= p.chuteTol && p3LockoutT <= 0;
          // Target landing beam over giant pie
          g.save();
          g.fillStyle = hot ? 'rgba(46, 232, 158, 0.24)' : 'rgba(255, 224, 51, 0.14)';
          g.fillRect(w * (0.5 - p.chuteTol), 62, w * p.chuteTol * 2, h * 0.74);
          g.restore();

          CINE.drawGroundedShadow(g, w * 0.5, h * 0.84, Math.min(96, w * 0.25), 20, 0.42);
          ctx.drawProp(g, 'creamPie', w * 0.5, h * 0.78, Math.min(182, w * 0.46), 122, 0);

          const gx = w * chuteXFrac;
          const canopyY = h * 0.28;
          const roccoY = won ? h * 0.66 : h * 0.45;
          const canopyR = Math.min(56, w * 0.14);

          // Vertical dotted drop-sight line from Rocco down to pie
          if (!won) {
            g.save();
            g.strokeStyle = hot ? ctx.palette.mint : '#FFE033';
            g.lineWidth = hot ? 4.5 : 3;
            g.setLineDash([8, 6]);
            g.beginPath(); g.moveTo(gx, roccoY + 34); g.lineTo(gx, h * 0.76); g.stroke();
            g.setLineDash([]);
            g.restore();
          }

          g.save();
          g.strokeStyle = ctx.palette.cream;
          g.lineWidth = 2.5;
          for (const frac of [-0.92, -0.42, 0.42, 0.92]) {
            g.beginPath(); g.moveTo(gx + frac * canopyR, canopyY); g.lineTo(gx + frac * 14, roccoY - 14); g.stroke();
          }
          g.fillStyle = ctx.palette.magenta;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath(); g.arc(gx, canopyY, canopyR, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.moveTo(gx, canopyY - canopyR);
          g.arc(gx, canopyY, canopyR, -Math.PI * 0.68, -Math.PI * 0.32);
          g.lineTo(gx + canopyR * 0.36, canopyY);
          g.lineTo(gx - canopyR * 0.36, canopyY);
          g.closePath();
          g.fill(); g.stroke();
          g.restore();

          ctx.drawPuppet(g, 'goat', won ? 'hyped' : p3LockoutT > 0 ? 'shocked' : 'happy', gx, roccoY, Math.min(96, w * 0.23), {
            sticker: false,
            rot: Math.cos(chutePhase) * 0.12,
          });
        }

        // Integrated Circus Stunt Telemetry Header (with Phase 2 hearts built in!)
        g.save();
        g.fillStyle = 'rgba(18, 12, 32, 0.88)';
        g.fillRect(0, 0, w, 52);
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, 52); g.lineTo(w, 52); g.stroke();

        const hpW = phase === 2 ? Math.min(250, w - 110) : Math.min(352, w - 32);
        const hpX = phase === 2 ? 14 : (w - hpW) / 2;
        g.fillStyle = '#0F172A';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(hpX, 11, hpW, 28, 10); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mintDark : ctx.palette.tangerine;
        const pct = overallPct();
        if (pct > 0) {
          g.beginPath(); g.roundRect(hpX + 4, 15, Math.max(8, (hpW - 8) * (pct / 100)), 20, 7); g.fill();
        }
        ctx.scenes.drawCelText(g, `MEGA STUNT • P${phase}/3`, hpX + hpW * 0.5, 26, 12.5, ctx.palette.cream);

        if (phase === 2) {
          const hearts = '❤️'.repeat(Math.max(0, hp)) + '🖤'.repeat(Math.max(0, maxHp - hp));
          ctx.scenes.drawCelText(g, hearts, w - 50, 26, 14, ctx.palette.cream);
        }
        g.restore();
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
