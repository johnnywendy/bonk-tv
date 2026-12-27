import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * BOSS 05 (STAGE 57): HECKLER MECHA-BOX!! ("BOSS: ROAST BOX!")
 * Grump & Hoot bolt rocket thrusters onto Box Seat #88!
 *   Phase 1: Tap/deflect giant comic insults back at the flying balcony!
 *   Phase 2: Dodge falling opera glasses & rotten tomatoes across 3 lanes!
 *   Phase 3: Mash-fire the Golden Applause Cannon to make them finally laugh!
 */
const scalingSpec = {
  id: 'boss-balcony-roast',
  control: 'boss',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      insultGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      dodgeGoal: DS.stepLvl(l, [3, 3, 4, 4, 4, 4, 5, 5, 5, 5]),
      dropInterval: DS.lerpLvl(l, 0.85, 0.42),
      dropSpeedFrac: DS.lerpLvl(l, 0.72, 1.32),
      applauseGoal: DS.stepLvl(l, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.insultGoal * 0.35 + p.dodgeGoal * p.dropInterval + 1.6 + p.applauseGoal * 0.14;
  },
};

export const bossBalconyRoast = {
  id: 'boss-balcony-roast',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 1; // 1 | 2 | 3
    let done = false;
    let won = false;

    // 0.45s phase-switch celebration banner pause
    let bannerT = 0;
    let bannerTitle = '';
    let bannerColor = '#FFE033';

    let deflected = 0;
    const insults = [];
    let insSpawn = 0.12;

    let lane = 1;
    let heroX = ctx.w * 0.5;
    let dodged = 0;
    const maxHp = p.twist >= 2 ? 2 : 3;
    let hp = maxHp;
    let invulnT = 0;
    const drops = [];
    let dropSpawn = 0.2;

    let applause = 0;
    const shots = []; // Golden applause hearts flying out of the cannon!
    const boxSpring = ctx.spring(1, 300, 11);
    const cannonSpring = ctx.spring(1, 360, 12);

    function laneX(l, w) { return w * (0.22 + l * 0.28); }
    function overallPct() {
      return Math.min(100, Math.round((deflected / p.insultGoal) * 34 + (dodged / p.dodgeGoal) * 33 + (applause / p.applauseGoal) * 33));
    }

    function setPhaseBanner(nextPhase, title, color) {
      phase = nextPhase;
      bannerT = 0.45;
      bannerTitle = title;
      bannerColor = color;
    }

    function setLaneFromX(x) {
      const next = x < ctx.w * 0.36 ? 0 : x > ctx.w * 0.64 ? 2 : 1;
      if (next !== lane) {
        lane = next;
        ctx.sound.pop(1.2);
      }
    }

    function tapInsult(x, y) {
      let bestIdx = -1;
      let bestD = Infinity;
      for (let i = insults.length - 1; i >= 0; i--) {
        const ins = insults[i];
        const d = Math.hypot(x - ins.x, y - ins.y);
        if (d < 84 && d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        const ins = insults[bestIdx];
        insults.splice(bestIdx, 1);
        deflected++;
        boxSpring.impulse(9);
        ctx.sound.slap();
        ctx.sound.combo(deflected * 2);
        ctx.juice.burst(ins.x, ins.y, { count: 14, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 280, size: 12 });
        ctx.juice.popWord('NO U!!', ins.x, ins.y - 20, ctx.palette.yellow, 28);
        ctx.progress(overallPct());
        if (deflected >= p.insultGoal) {
          insults.length = 0;
          heroX = laneX(lane, ctx.w);
          ctx.sound.bossAlarm();
          ctx.juice.mangaFlash(2, ctx.palette.cyan);
          setPhaseBanner(2, 'PHASE 2: DODGE THE HECKLE DROP!!', ctx.palette.cyan);
        }
      }
    }

    function fireApplause() {
      applause++;
      cannonSpring.impulse(12);
      boxSpring.impulse(10);
      shots.push({
        x: ctx.w * 0.5 + (rng() - 0.5) * 18,
        y: ctx.h * 0.72,
        targetX: ctx.w * 0.5 + (rng() - 0.5) * 56,
        targetY: ctx.h * 0.28,
        p: 0,
      });
      ctx.sound.cannon();
      ctx.sound.combo(Math.min(12, applause * 2));
      ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.34, { count: 14, shape: 'confetti', colors: [ctx.palette.yellow, ctx.palette.mint, ctx.palette.cyan], speed: 300, size: 12 });
      ctx.progress(overallPct());
      if (applause >= p.applauseGoal) {
        done = true;
        won = true;
        ctx.sound.trumpetFanfare();
        ctx.juice.mangaFlash(4, ctx.palette.yellow);
        ctx.juice.popWord('DOHOHOHO!! 🦉★', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.yellow, 38);
        ctx.complete(true, 260);
      } else {
        ctx.juice.popWord(`HA! ${applause}/${p.applauseGoal}`, ctx.w * 0.5 + (rng() - 0.5) * 90, ctx.h * 0.44, ctx.palette.yellow, 26);
      }
    }

    return {
      _debugState: () => ({ phase, bannerT, insults, lane, hp, maxHp, drops, deflected, dodged, applause, p, done, won }),
      onPointerDown(x, y) {
        if (done || bannerT > 0) return;
        if (phase === 1) tapInsult(x, y);
        else if (phase === 2) setLaneFromX(x);
        else fireApplause();
      },
      onPointerMove(x, _y, _dx, _dy, down) {
        if (done || bannerT > 0) return;
        if (phase === 2 && down) setLaneFromX(x);
      },
      onKeyDown(code) {
        if (done || bannerT > 0) return;
        if (phase === 1 && (code === 'Space' || code === 'Enter') && insults[0]) tapInsult(insults[0].x, insults[0].y);
        else if (phase === 2) {
          if ((code === 'ArrowLeft' || code === 'KeyA') && lane > 0) { lane--; ctx.sound.pop(1.2); }
          if ((code === 'ArrowRight' || code === 'KeyD') && lane < 2) { lane++; ctx.sound.pop(1.2); }
        } else if (phase === 3 && (code === 'Space' || code === 'Enter')) fireApplause();
      },
      update(dt, _t, w, h) {
        boxSpring.step(dt);
        cannonSpring.step(dt);
        if (invulnT > 0) invulnT = Math.max(0, invulnT - dt);
        for (let i = shots.length - 1; i >= 0; i--) {
          shots[i].p += dt * 4.5;
          if (shots[i].p >= 1) shots.splice(i, 1);
        }
        if (done) return;

        // Pause gameplay cleanly during 0.45s phase-switch celebration banner!
        if (bannerT > 0) {
          bannerT = Math.max(0, bannerT - dt);
          if (phase === 2) heroX += (laneX(lane, w) - heroX) * Math.min(1, dt * 16);
          return;
        }

        if (phase === 1) {
          insSpawn -= dt;
          if (insSpawn <= 0 && deflected + insults.length < p.insultGoal) {
            const speedNorm = w / 760;
            insults.push({
              x: w * (0.22 + rng() * 0.56),
              y: h * 0.36,
              vx: (rng() - 0.5) * 145 * speedNorm,
              vy: h * 0.34,
              wobblePhase: rng() * 6.28,
              text: rng() > 0.5 ? 'BOO!!' : 'BORING!',
            });
            insSpawn = Math.max(0.28, 0.55 - ctx.difficulty * 0.025);
          }
          for (const ins of insults) {
            ins.wobblePhase += dt * 6;
            ins.x += (ins.vx + (p.twist >= 1 ? Math.sin(ins.wobblePhase) * 65 : 0)) * dt;
            ins.y += ins.vy * dt;
            if (ins.x < 58) { ins.x = 58; ins.vx = Math.abs(ins.vx); }
            if (ins.x > w - 58) { ins.x = w - 58; ins.vx = -Math.abs(ins.vx); }
            if (ins.y > h * 0.86) ins.y = h * 0.36;
          }
        } else if (phase === 2) {
          heroX += (laneX(lane, w) - heroX) * Math.min(1, dt * 18);
          dropSpawn -= dt;
          if (dropSpawn <= 0 && dodged + drops.length < p.dodgeGoal) {
            const busy = new Set(drops.filter((d) => d.y < h * 0.72).map((d) => d.lane));
            const allowed = [0, 1, 2].filter((l) => busy.size < 2 || busy.has(l));
            const targetLane = rng() < 0.65 && allowed.includes(lane)
              ? lane
              : allowed[Math.floor(rng() * allowed.length)];
            drops.push({ lane: targetLane, y: h * 0.24, vy: h * p.dropSpeedFrac, prop: rng() > 0.5 ? 'operaGlasses' : 'tomato' });
            dropSpawn = p.dropInterval;
          }
          for (let i = drops.length - 1; i >= 0; i--) {
            const dr = drops[i];
            dr.y += dr.vy * dt;
            const drX = laneX(dr.lane, w);
            if (dr.y >= h * 0.70 && dr.y <= h * 0.88 && Math.abs(heroX - drX) < w * 0.13) {
              if (invulnT <= 0) {
                hp--;
                invulnT = 0.55;
                drops.splice(i, 1);
                ctx.sound.bonk();
                ctx.juice.punch(9, 7, 0.05, 11);
                ctx.juice.mangaFlash(1, ctx.palette.magenta);
                if (hp <= 0) {
                  done = true;
                  ctx.juice.popWord('TOMATO SPLAT!!', heroX, h * 0.6, ctx.palette.magenta, 32);
                  ctx.complete(false, 0);
                  return;
                } else {
                  ctx.juice.popWord(`OUCH! ${hp} ❤️ LEFT`, heroX, h * 0.62, ctx.palette.magenta, 24);
                  continue;
                }
              }
            }
            if (dr.y > h + 30) {
              drops.splice(i, 1);
              dodged++;
              ctx.sound.combo(dodged);
              ctx.progress(overallPct());
              if (dodged >= p.dodgeGoal) {
                drops.length = 0;
                ctx.sound.airhorn();
                ctx.juice.mangaFlash(2, ctx.palette.yellow);
                setPhaseBanner(3, 'PHASE 3: APPLAUSE CANNON!!', ctx.palette.yellow);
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

        const hpW = Math.min(360, w - 32);
        const hpX = (w - hpW) / 2;
        g.fillStyle = ctx.palette.plum950; g.strokeStyle = ctx.palette.ink; g.lineWidth = 4;
        g.beginPath(); g.roundRect(hpX, 14, hpW, 28, 12); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mintDark : ctx.palette.magenta;
        g.beginPath(); g.roundRect(hpX + 4, 18, (hpW - 8) * (overallPct() / 100), 20, 8); g.fill();
        ctx.scenes.drawCelText(g, `HECKLER MECHA-BOX • PHASE ${phase}/3`, w * 0.5, 29, 13, ctx.palette.cream);

        // Rocket-Powered Mecha Balcony Box #88 with Twin Owls & Rocket Boosters!
        const bs = boxSpring.v;
        const bx = w * 0.5 + Math.sin(t * 2.5) * Math.min(26, w * 0.06);
        const by = h * 0.27;
        const boxScale = Math.min(1, w / 420);
        g.save();
        g.translate(bx, by);
        g.scale((1 + (bs - 1) * 0.1) * boxScale, (1 - (bs - 1) * 0.08) * boxScale);

        // Twin Rocket Boosters with animated thruster flames!
        for (const side of [-1, 1]) {
          const rx = side * 98;
          // Thruster flame cone
          const flameH = 34 + Math.sin(t * 44 + side) * 10;
          g.fillStyle = ctx.palette.tangerine;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(rx - 14, 56);
          g.lineTo(rx, 56 + flameH);
          g.lineTo(rx + 14, 56);
          g.closePath();
          g.fill();
          g.stroke();

          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.moveTo(rx - 7, 56);
          g.lineTo(rx, 56 + flameH * 0.62);
          g.lineTo(rx + 7, 56);
          g.closePath();
          g.fill();

          // Metallic booster cylinder
          g.fillStyle = '#5D6C8A';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(rx - 16, 12, 32, 46, 8);
          g.fill();
          g.stroke();
          g.fillStyle = ctx.palette.yellow;
          g.fillRect(rx - 12, 26, 24, 6);
        }

        // Twin Heckler Owls (Grump & Hoot) with sticker outlines!
        const owlExpr = won ? 'happy' : phase === 3 ? 'shocked' : 'smug';
        ctx.drawPuppet(g, 'owl', owlExpr, -44, -14, 92, { sticker: true, armWave: t * 14 });
        ctx.drawPuppet(g, 'owl', owlExpr, 44, -14, 92, { sticker: true, flipX: true, armWave: -t * 14 + 1 });

        // Ornate Velvet & Gold Balcony Box #88
        g.fillStyle = '#7A1233';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-94, 16, 188, 50, 12);
        g.fill();
        g.stroke();
        g.fillStyle = ctx.palette.yellow;
        g.fillRect(-86, 20, 172, 6);
        ctx.scenes.drawCelText(g, 'MECHA BOX #88', 0, 44, 15, ctx.palette.yellow);
        g.restore();

        if (phase === 1) {
          for (const ins of insults) {
            ctx.scenes.drawComicPill(g, ins.text, ins.x, ins.y, ctx.palette.magenta, ctx.palette.cream, 18, 0.06);
          }
          ctx.scenes.drawCelText(g, `PHASE 1: SLAP HECKLES BACK! (${deflected}/${p.insultGoal})`, w * 0.5, h * 0.93, 14, ctx.palette.yellow);
        } else if (phase === 2) {
          // 3 Glowing Vertical Lane Guides!
          const bandW = w * 0.25;
          for (let l = 0; l < 3; l++) {
            const lx = laneX(l, w);
            const active = l === lane;
            g.save();
            g.fillStyle = active ? 'rgba(29, 233, 233, 0.16)' : 'rgba(255, 255, 255, 0.05)';
            g.strokeStyle = active ? 'rgba(29, 233, 233, 0.6)' : 'rgba(255, 255, 255, 0.16)';
            g.lineWidth = active ? 3 : 1.5;
            g.beginPath();
            g.roundRect(lx - bandW * 0.5, h * 0.42, bandW, h * 0.48, 14);
            g.fill();
            g.stroke();
            g.restore();
          }

          // Phase 2 Player HP Hearts badge
          const hearts = '❤️'.repeat(Math.max(0, hp)) + '🖤'.repeat(Math.max(0, maxHp - hp));
          ctx.scenes.drawComicPill(g, hearts, w * 0.5, h * 0.44, ctx.palette.plum950, ctx.palette.cream, 14, 0);

          for (const dr of drops) {
            ctx.drawProp(g, dr.prop, laneX(dr.lane, w), dr.y, 72, 62, t * 7);
          }

          // Blink briefly during post-hit invulnerability
          if (invulnT <= 0 || Math.floor(t * 20) % 2 === 0) {
            ctx.drawPuppet(g, ctx.myCastId, invulnT > 0 ? 'shocked' : 'panic', heroX, h * 0.8, Math.min(98, w * 0.23), {
              sticker: true,
              armWave: t * 18,
            });
          }
          ctx.scenes.drawCelText(g, `PHASE 2: DRAG OR TAP LANES! (${dodged}/${p.dodgeGoal})`, w * 0.5, h * 0.94, 14, ctx.palette.yellow);
        } else {
          // Phase 3: Golden Applause Cannon firing golden applause hearts up at Mecha-Box!
          for (const sh of shots) {
            const sx = sh.x + (sh.targetX - sh.x) * sh.p;
            const sy = sh.y + (sh.targetY - sh.y) * sh.p;
            const sz = 74 * (1 - sh.p * 0.35);
            ctx.drawProp(g, 'applauseHeart', sx, sy, sz, sz, sh.p * 4);
          }

          const cs = cannonSpring.v;
          g.save();
          g.translate(w * 0.5, h * 0.74);
          g.scale(1 + (cs - 1) * 0.14, 1 - (cs - 1) * 0.16);
          ctx.drawProp(g, 'cannon', 0, 0, 128, 96, -Math.PI * 0.5);
          ctx.drawProp(g, 'applauseHeart', 0, -56, 62, 62, Math.sin(t * 10) * 0.14);
          g.restore();

          if (!won) {
            ctx.scenes.drawComicPill(g, `🔥 MASH APPLAUSE CANNON! (${applause}/${p.applauseGoal})`, w * 0.5, h - 34, ctx.palette.yellow, ctx.palette.ink, 16, 0);
          }
        }

        // 0.45s Phase-Switch Celebration Banner Overlay!
        if (bannerT > 0) {
          g.save();
          g.fillStyle = 'rgba(18, 16, 26, 0.55)';
          g.fillRect(0, h * 0.42, w, h * 0.18);
          ctx.scenes.drawComicPill(g, `⚡ ${bannerTitle} ⚡`, w * 0.5, h * 0.51, bannerColor, ctx.palette.ink, 18, -0.02);
          g.restore();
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
