import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 06 (STAGE 58): ROCCO'S MEGA STUNT!! ("BOSS: MEGA STUNT!")
 *   Phase 1: Tap when aligned to blast Rocco through moving rings of fire! (1 hit per crossing)
 *   Phase 2: Mid-air steer Rocco across 3 lanes past flying rubber chickens!
 *   Phase 3: Tap to nail the precision parachute bullseye into the giant custard pie!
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

    // Phase 1: Single-pass latch prevents triple-tapping one fire-ring crossing!
    let ringsCleared = 0;
    let ringPhase = 0;
    let hitThisCrossing = false;
    let p1LockoutT = 0;
    let launchAnimT = 0;
    const cannonSpring = ctx.spring(1, 340, 12);

    // Phase 2: Viewport-scaled steering + lane rails + touch drag + 2-3 HP
    let lane = 1;
    let roccoX = ctx.w * 0.5;
    let dodged = 0;
    const maxHp = p.twist >= 2 ? 2 : 3;
    let hp = maxHp;
    let invulnT = 0;
    let chickenT = 0.2;
    const chickens = [];

    // Phase 3: Parachute bullseye with 0.28s miss lockout!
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
          if (hitThisCrossing) return; // Max 1 hit per fire-ring crossing!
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
          // 0.28s miss lockout closes spam exploit in Phase 3!
          p3LockoutT = 0.28;
          ctx.sound.bonk();
          ctx.juice.punch(6, 5, 0.04, 8);
          ctx.juice.popWord('WAIT FOR PIE!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.magenta, 26);
        }
      }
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
          // Unlatch once ring clearly sweeps away from center!
          if (Math.abs(Math.sin(ringPhase)) > 0.58) {
            hitThisCrossing = false;
          }
        } else if (phase === 2) {
          // Smooth viewport-scaled horizontal lerp across lanes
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
        ctx.scenes.drawStuntArena(g, w, h, t);

        const hpW = Math.min(360, w - 32);
        const hpX = (w - hpW) / 2;
        g.fillStyle = ctx.palette.plum950; g.strokeStyle = ctx.palette.ink; g.lineWidth = 4;
        g.beginPath(); g.roundRect(hpX, 14, hpW, 28, 12); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mintDark : ctx.palette.tangerine;
        g.beginPath(); g.roundRect(hpX + 4, 18, (hpW - 8) * (overallPct() / 100), 20, 8); g.fill();
        ctx.scenes.drawCelText(g, `ROCCO'S MEGA STUNT • PHASE ${phase}/3`, w * 0.5, 29, 13, ctx.palette.cream);

        if (phase === 1) {
          const rx = w * 0.5 + Math.sin(ringPhase) * w * 0.3;
          const ry = h * 0.45;
          const ringR = Math.min(64, w * 0.15);
          const aligned = Math.abs(Math.sin(ringPhase)) <= 0.45 && !hitThisCrossing && p1LockoutT <= 0;

          // Center cannon aim line
          g.save();
          g.strokeStyle = aligned ? 'rgba(46, 232, 158, 0.55)' : 'rgba(255, 224, 51, 0.25)';
          g.lineWidth = 3;
          g.setLineDash([8, 8]);
          g.beginPath();
          g.moveTo(w * 0.5, h * 0.78);
          g.lineTo(w * 0.5, h * 0.24);
          g.stroke();
          g.setLineDash([]);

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
            g.fill();
            g.stroke();
          }

          // Ring steel hoop
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 15;
          g.beginPath(); g.arc(rx, ry, ringR, 0, Math.PI * 2); g.stroke();
          g.strokeStyle = aligned ? ctx.palette.mint : ctx.palette.tangerine;
          g.lineWidth = 9;
          g.beginPath(); g.arc(rx, ry, ringR, 0, Math.PI * 2); g.stroke();
          g.restore();

          // Cannon Prop + Rocco launching upward on ring clear!
          const cs = cannonSpring.v;
          const launchY = launchAnimT > 0 ? h * 0.74 - Math.sin((1 - launchAnimT / 0.28) * Math.PI) * (h * 0.42) : h * 0.74;
          ctx.drawPuppet(g, 'goat', aligned ? 'hyped' : p1LockoutT > 0 ? 'shocked' : 'smug', w * 0.5, launchY - 26, Math.min(104, w * 0.23), {
            sticker: true,
            armWave: t * 14,
          });
          g.save();
          g.translate(w * 0.5, h * 0.80);
          g.scale(1 + (cs - 1) * 0.14, 1 - (cs - 1) * 0.14);
          ctx.drawProp(g, 'cannon', 0, 0, 124, 92, -Math.PI * 0.5);
          g.restore();

          ctx.scenes.drawComicPill(
            g,
            aligned ? '🔥 BLAST THROUGH RING!! 🔥' : hitThisCrossing ? 'WAIT FOR NEXT PASS!' : `TAP WHEN RING CENTERS (${ringsCleared}/${p.ringGoal})`,
            w * 0.5,
            h - 26,
            aligned ? ctx.palette.mint : ctx.palette.yellow,
            ctx.palette.ink,
            14,
            0
          );
        } else if (phase === 2) {
          // 3 Glowing Lane Rails for Sky Dodge!
          const bandW = w * 0.25;
          for (let l = 0; l < 3; l++) {
            const lx = laneX(l, w);
            const active = l === lane;
            g.save();
            g.fillStyle = active ? 'rgba(29, 233, 233, 0.16)' : 'rgba(255, 255, 255, 0.05)';
            g.strokeStyle = active ? 'rgba(29, 233, 233, 0.65)' : 'rgba(255, 255, 255, 0.16)';
            g.lineWidth = active ? 3 : 1.5;
            g.beginPath();
            g.roundRect(lx - bandW * 0.5, h * 0.14, bandW, h * 0.74, 14);
            g.fill();
            g.stroke();
            g.restore();
          }

          // HP Hearts indicator
          const hearts = '❤️'.repeat(Math.max(0, hp)) + '🖤'.repeat(Math.max(0, maxHp - hp));
          ctx.scenes.drawComicPill(g, hearts, w * 0.5, h * 0.16, ctx.palette.plum950, ctx.palette.cream, 14, 0);

          for (const ch of chickens) {
            const swayX = p.twist >= 1 ? Math.sin(ch.swayPhase) * (w * 0.028) : 0;
            ctx.drawProp(g, 'rubberChicken', laneX(ch.lane, w) + swayX, ch.y, 58, 82, t * 8);
          }

          if (invulnT <= 0 || Math.floor(t * 20) % 2 === 0) {
            ctx.drawPuppet(g, 'goat', invulnT > 0 ? 'shocked' : 'panic', roccoX, h * 0.78, Math.min(104, w * 0.24), {
              sticker: true,
              armWave: t * 20,
            });
          }
          ctx.scenes.drawCelText(g, `PHASE 2: DRAG OR TAP LANES! (${dodged}/${p.dodgeGoal})`, w * 0.5, h * 0.94, 14, ctx.palette.yellow);
        } else {
          const hot = Math.abs(chuteXFrac - 0.5) <= p.chuteTol && p3LockoutT <= 0;
          // Target landing beam over giant pie
          g.save();
          g.fillStyle = hot ? 'rgba(46, 232, 158, 0.22)' : 'rgba(255, 224, 51, 0.12)';
          g.fillRect(w * (0.5 - p.chuteTol), h * 0.20, w * p.chuteTol * 2, h * 0.62);
          g.restore();

          ctx.drawProp(g, 'creamPie', w * 0.5, h * 0.78, Math.min(168, w * 0.42), 112, 0);

          const gx = w * chuteXFrac;
          const canopyY = h * 0.28;
          const roccoY = won ? h * 0.66 : h * 0.45;
          const canopyR = Math.min(54, w * 0.13);

          // Parachute Shroud Cords connecting canopy rim to Rocco!
          g.save();
          g.strokeStyle = ctx.palette.cream;
          g.lineWidth = 2.5;
          for (const frac of [-0.92, -0.42, 0.42, 0.92]) {
            g.beginPath();
            g.moveTo(gx + frac * canopyR, canopyY);
            g.lineTo(gx + frac * 14, roccoY - 14);
            g.stroke();
          }

          // Multi-panel Cel-Shaded Parachute Canopy!
          g.fillStyle = ctx.palette.magenta;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(gx, canopyY, canopyR, Math.PI, 0);
          g.closePath();
          g.fill();
          g.stroke();

          // Center yellow canopy panel stripe
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.moveTo(gx, canopyY - canopyR);
          g.arc(gx, canopyY, canopyR, -Math.PI * 0.68, -Math.PI * 0.32);
          g.lineTo(gx + canopyR * 0.36, canopyY);
          g.lineTo(gx - canopyR * 0.36, canopyY);
          g.closePath();
          g.fill();
          g.stroke();
          g.restore();

          ctx.drawPuppet(g, 'goat', won ? 'hyped' : p3LockoutT > 0 ? 'shocked' : 'happy', gx, roccoY, Math.min(92, w * 0.22), {
            sticker: true,
            rot: Math.cos(chutePhase) * 0.12,
          });
          ctx.scenes.drawComicPill(
            g,
            p3LockoutT > 0 ? 'WAIT FOR BULLSEYE!!' : hot ? '⚡ DROP INTO PIE NOW!! ⚡' : 'TAP WHEN OVER GIANT PIE!',
            w * 0.5,
            h - 30,
            p3LockoutT > 0 ? ctx.palette.magenta : hot ? ctx.palette.mint : ctx.palette.yellow,
            p3LockoutT > 0 ? ctx.palette.cream : ctx.palette.ink,
            15,
            0
          );
        }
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
