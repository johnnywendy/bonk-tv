import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * BOSS 05 (STAGE 57): HECKLER MECHA-BOX!! ("BOSS: ROAST BOX!")
 * Perspective: Diegetic Hardware — Low-Angle Ornate Broadway Proscenium Look-Up
 * from the orchestra pit footlights at Rocket-Powered Mecha-Box #88!
 *   Phase 1: Tap/deflect spiked comic insult bombs fired from the flying balcony!
 *   Phase 2: Dodge falling opera glasses & rotten tomatoes across 3 perspective stage lanes!
 *   Phase 3: Mash-fire the foreground bolted Golden Applause Cannon to make them laugh!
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
    const shots = [];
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
          setPhaseBanner(2, 'PHASE 2: DODGE THE DROP!!', ctx.palette.cyan);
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

    function drawInsultRocket(g, ins, t) {
      g.save();
      g.translate(ins.x, ins.y);
      g.rotate(Math.sin(t * 9 + ins.wobblePhase) * 0.14);
      // Pulsing yellow slap reticle halo
      g.strokeStyle = 'rgba(255, 224, 51, 0.85)';
      g.lineWidth = 3.5;
      g.beginPath(); g.arc(0, 0, 44 + Math.sin(t * 14 + ins.wobblePhase) * 3, 0, Math.PI * 2); g.stroke();
      // Rocket exhaust tail fin pointing upward toward Mecha-Box
      g.fillStyle = '#F59E0B';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(-22, -24); g.lineTo(-34, -42); g.lineTo(-8, -32);
      g.moveTo(22, -24); g.lineTo(34, -42); g.lineTo(8, -32);
      g.closePath();
      g.fill(); g.stroke();
      // Spiked speech-bomb chassis
      g.fillStyle = '#E11D48';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 4.5;
      g.beginPath(); g.roundRect(-52, -26, 104, 52, 16); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255, 255, 255, 0.25)';
      g.beginPath(); g.roundRect(-44, -20, 88, 12, 6); g.fill();
      ctx.scenes.drawCelText(g, ins.text, 0, 3, 18, '#FFFDF7');
      g.restore();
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

        const floorTopY = h * 0.64;
        // 1. Grand Low-Angle Broadway Auditorium Dome & Velvet Balcony Tier Backdrop!
        const hallGrad = g.createLinearGradient(0, 0, 0, floorTopY);
        hallGrad.addColorStop(0, '#140821');
        hallGrad.addColorStop(0.45, '#2E0D36');
        hallGrad.addColorStop(1, '#4C1130');
        g.fillStyle = hallGrad;
        g.fillRect(0, 0, w, floorTopY + 8);

        // Sweeping golden opera spotlights crisscrossing behind Rocket Mecha-Box!
        for (let b = 0; b < 3; b++) {
          const sx = w * (0.18 + b * 0.32);
          const sway = Math.sin(t * (2.1 + b * 0.4) + b) * 60;
          const beam = g.createLinearGradient(sx, floorTopY, sx + sway, 40);
          beam.addColorStop(0, 'rgba(255, 224, 102, 0.24)');
          beam.addColorStop(1, 'rgba(255, 224, 102, 0)');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(sx - 12, floorTopY); g.lineTo(sx + 12, floorTopY);
          g.lineTo(sx + sway + 68, 40); g.lineTo(sx + sway - 68, 40);
          g.closePath();
          g.fill();
        }

        // Distant gilded theater loge arches along back wall (sells low-angle cathedral height!)
        g.save();
        g.strokeStyle = 'rgba(250, 204, 21, 0.24)';
        g.lineWidth = 3;
        for (let a = 0; a < 3; a++) {
          const ax = w * (0.18 + a * 0.32);
          g.beginPath();
          g.arc(ax, floorTopY - 46, 44, Math.PI, 0);
          g.lineTo(ax + 44, floorTopY);
          g.moveTo(ax - 44, floorTopY - 46);
          g.lineTo(ax - 44, floorTopY);
          g.stroke();
        }
        g.restore();

        // 2. 1-Point Perspective Polished Broadway Oak Stage Floor (bled edge-to-edge!)
        CINE.drawPerspectiveFloor(g, {
          x0: -68,
          x1: w + 68,
          topY: floorTopY,
          botY: h,
          topInset: 58,
          cols: 8,
          rows: 6,
          topColor: '#A15928',
          botColor: '#5B2D12',
          seamColor: 'rgba(18, 12, 26, 0.34)',
        });

        // 3. Rocket-Powered Mecha Balcony Box #88 hovering high above center stage!
        const bs = boxSpring.v;
        const bx = w * 0.5 + Math.sin(t * 2.5) * Math.min(26, w * 0.06);
        const by = h * 0.28;
        const boxScale = Math.min(1, w / 420);
        // Hover exhaust shadow projected way down on the oak stage floor!
        CINE.drawGroundedShadow(g, bx, floorTopY + 34, 86 * boxScale, 16, 0.32);

        g.save();
        g.translate(bx, by);
        g.scale((1 + (bs - 1) * 0.1) * boxScale, (1 - (bs - 1) * 0.08) * boxScale);

        // Twin Rocket Boosters with roaring flame plumes & billowing exhaust smoke clouds!
        for (const side of [-1, 1]) {
          const rx = side * 98;
          // Billowing exhaust smoke puffs drifting downward
          for (let sm = 0; sm < 3; sm++) {
            const u = (t * 2.4 + sm * 0.33 + (side > 0 ? 0.15 : 0)) % 1;
            const sy = 84 + u * 56;
            const sx = rx + Math.sin(u * 6 + sm) * 10;
            g.fillStyle = `rgba(255, 245, 225, ${((1 - u) * 0.42).toFixed(2)})`;
            g.beginPath(); g.arc(sx, sy, 9 + u * 14, 0, Math.PI * 2); g.fill();
          }
          const flameH = 38 + Math.sin(t * 44 + side) * 12;
          g.fillStyle = ctx.palette.tangerine;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(rx - 15, 56); g.lineTo(rx, 56 + flameH); g.lineTo(rx + 15, 56);
          g.closePath();
          g.fill(); g.stroke();
          g.fillStyle = ctx.palette.yellow;
          g.beginPath();
          g.moveTo(rx - 7, 56); g.lineTo(rx, 56 + flameH * 0.62); g.lineTo(rx + 7, 56);
          g.closePath();
          g.fill();

          g.fillStyle = '#475569';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath(); g.roundRect(rx - 16, 10, 32, 48, 8); g.fill(); g.stroke();
          g.fillStyle = ctx.palette.yellow;
          g.fillRect(rx - 12, 24, 24, 6);
        }

        // Twin Heckler Owls (Grump & Hoot — sticker: false so they sit cleanly behind velvet rail!)
        const owlExpr = won ? 'happy' : phase === 3 ? 'shocked' : 'smug';
        ctx.drawPuppet(g, 'owl', owlExpr, -44, -14, 96, { sticker: false, armWave: t * 14 });
        ctx.drawPuppet(g, 'owl', owlExpr, 44, -14, 96, { sticker: false, flipX: true, armWave: -t * 14 + 1 });

        // Ornate Velvet & Gold Balcony Box #88
        g.fillStyle = '#881337';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath(); g.roundRect(-94, 16, 188, 52, 12); g.fill(); g.stroke();
        g.fillStyle = '#FACC15';
        g.fillRect(-88, 20, 176, 7);
        g.fillRect(-88, 56, 176, 5);
        ctx.scenes.drawCelText(g, 'MECHA BOX #88', 0, 44, 15, ctx.palette.yellow);
        g.restore();

        // 4. Phase Gameplay Action!
        if (phase === 1) {
          for (const ins of insults) {
            drawInsultRocket(g, ins, t);
          }
        } else if (phase === 2) {
          // 3 Converging Perspective Stage Spotlight Lanes!
          for (let l = 0; l < 3; l++) {
            const lxBot = laneX(l, w);
            const lxTop = w * 0.5 + (lxBot - w * 0.5) * 0.52;
            const active = l === lane;
            g.save();
            g.fillStyle = active ? 'rgba(29, 233, 233, 0.22)' : 'rgba(255, 255, 255, 0.06)';
            g.strokeStyle = active ? 'rgba(29, 233, 233, 0.72)' : 'rgba(255, 255, 255, 0.16)';
            g.lineWidth = active ? 3 : 1.5;
            g.beginPath();
            g.moveTo(lxTop - 26, floorTopY);
            g.lineTo(lxTop + 26, floorTopY);
            g.lineTo(lxBot + 48, h);
            g.lineTo(lxBot - 48, h);
            g.closePath();
            g.fill(); g.stroke();
            g.restore();
          }

          for (const dr of drops) {
            const dx = laneX(dr.lane, w);
            const frac = Math.max(0, Math.min(1, (dr.y - h * 0.24) / (h * 0.56)));
            CINE.drawGroundedShadow(g, dx, h * 0.84, 12 + frac * 26, 4 + frac * 8, 0.22 + frac * 0.3);
            ctx.drawProp(g, dr.prop, dx, dr.y, 72, 62, t * 7);
          }

          // Player star dodging on perspective oak stage (sticker: false!)
          CINE.drawGroundedShadow(g, heroX, h * 0.85, 34, 10, 0.42);
          if (invulnT <= 0 || Math.floor(t * 20) % 2 === 0) {
            ctx.drawPuppet(g, ctx.myCastId, invulnT > 0 ? 'shocked' : 'panic', heroX, h * 0.79, Math.min(104, w * 0.25), {
              sticker: false,
              armWave: t * 18,
            });
          }
        } else {
          // Phase 3: Foreground Bolted Golden Applause Cannon extending off bottom stage lip!
          for (const sh of shots) {
            const sx = sh.x + (sh.targetX - sh.x) * sh.p;
            const sy = sh.y + (sh.targetY - sh.y) * sh.p;
            const sz = 78 * (1 - sh.p * 0.35);
            ctx.drawProp(g, 'applauseHeart', sx, sy, sz, sz, sh.p * 4);
          }

          const cs = cannonSpring.v;
          g.save();
          g.translate(w * 0.5, h * 0.82);
          g.scale(1 + (cs - 1) * 0.14, 1 - (cs - 1) * 0.16);
          // Heavy riveted iron carriage mount anchored off bottom edge
          g.fillStyle = '#334155';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath(); g.roundRect(-64, 18, 128, 120, 12); g.fill(); g.stroke();
          ctx.drawProp(g, 'cannon', 0, -10, 148, 112, -Math.PI * 0.5);
          ctx.drawProp(g, 'applauseHeart', 0, -78, 66, 66, Math.sin(t * 10) * 0.14);
          g.restore();

          if (!won) {
            const barW = Math.min(200, w * 0.54);
            const barX = (w - barW) * 0.5;
            g.save();
            g.fillStyle = '#1D1236';
            g.strokeStyle = '#FACC15';
            g.lineWidth = 3.5;
            g.beginPath(); g.roundRect(barX, h - 42, barW, 26, 10); g.fill(); g.stroke();
            g.fillStyle = '#FACC15';
            g.beginPath(); g.roundRect(barX + 3, h - 39, Math.max(8, (barW - 6) * (applause / p.applauseGoal)), 20, 7); g.fill();
            ctx.scenes.drawCelText(g, `❤️ ${applause}/${p.applauseGoal}`, w * 0.5, h - 28, 13, ctx.palette.cream);
            g.restore();
          }
        }

        // 5. Ornate Crimson Velvet Proscenium Side Curtains, Swag Valance & Orchestra Footlights!
        g.save();
        for (const side of [-1, 1]) {
          const cx = side < 0 ? 0 : w - 28;
          g.fillStyle = '#9F1239';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(cx, 52); g.lineTo(cx + 28, 52);
          g.lineTo(cx + 28, h); g.lineTo(cx, h);
          g.closePath();
          g.fill(); g.stroke();
          // Vertical pleated velvet shading folds
          g.fillStyle = 'rgba(20, 6, 18, 0.28)';
          g.fillRect(cx + 6, 54, 6, h - 54);
          g.fillStyle = 'rgba(255, 228, 230, 0.14)';
          g.fillRect(cx + 15, 54, 4, h - 54);
          // Golden rope tie-back tassel
          g.fillStyle = '#FACC15';
          g.beginPath(); g.roundRect(cx + 2, h * 0.44, 24, 12, 4); g.fill(); g.stroke();
        }
        // Scalloped crimson velvet proscenium top swag valance!
        const swagCount = 5;
        const swagW = (w - 56) / swagCount;
        for (let sw = 0; sw < swagCount; sw++) {
          const sx = 28 + sw * swagW;
          g.fillStyle = '#BE123C';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(sx, 54);
          g.lineTo(sx + swagW, 54);
          g.quadraticCurveTo(sx + swagW * 0.5, 86, sx, 54);
          g.closePath();
          g.fill(); g.stroke();
          // Golden bullion fringe trim on swag
          g.strokeStyle = '#FACC15';
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(sx + 2, 56);
          g.quadraticCurveTo(sx + swagW * 0.5, 83, sx + swagW - 2, 56);
          g.stroke();
        }
        // Golden Broadway orchestra pit footlight shells across bottom edge!
        if (phase !== 3) {
          for (let f = 0; f < 6; f++) {
            const fx = 42 + (f / 5) * (w - 84);
            const glow = g.createRadialGradient(fx, h - 4, 2, fx, h - 4, 24);
            glow.addColorStop(0, 'rgba(255, 224, 102, 0.55)');
            glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
            g.fillStyle = glow;
            g.beginPath(); g.arc(fx, h - 4, 24, Math.PI, 0); g.fill();
            g.fillStyle = '#FACC15';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3;
            g.beginPath(); g.arc(fx, h + 2, 11, Math.PI, 0); g.fill(); g.stroke();
          }
        }

        // 6. Top Ornate Gilded Proscenium Marquee Header (with Phase 2 HP hearts integrated!)
        g.fillStyle = '#2B0A1E';
        g.fillRect(0, 0, w, 54);
        g.fillStyle = '#FACC15';
        g.fillRect(0, 50, w, 5);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, 55); g.lineTo(w, 55); g.stroke();

        const hpW = phase === 2 ? Math.min(250, w - 110) : Math.min(352, w - 32);
        const hpX = phase === 2 ? 14 : (w - hpW) / 2;
        g.fillStyle = '#140821';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(hpX, 11, hpW, 28, 10); g.fill(); g.stroke();
        g.fillStyle = won ? ctx.palette.mintDark : ctx.palette.magenta;
        const pct = overallPct();
        if (pct > 0) {
          g.beginPath(); g.roundRect(hpX + 4, 15, Math.max(8, (hpW - 8) * (pct / 100)), 20, 7); g.fill();
        }
        ctx.scenes.drawCelText(g, `MECHA-BOX • P${phase}/3`, hpX + hpW * 0.5, 26, 12.5, ctx.palette.cream);

        if (phase === 2) {
          const hearts = '❤️'.repeat(Math.max(0, hp)) + '🖤'.repeat(Math.max(0, maxHp - hp));
          ctx.scenes.drawCelText(g, hearts, w - 50, 26, 14, ctx.palette.cream);
        }
        g.restore();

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
