import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 26: CROSSWALK BOSS! ("STOP OR GO!") — Split-Decision Traffic Reflex
 * Buff Grandma Olga directs wild Tokyo crosswalk traffic!
 * Cute Rubber Duckies 🦆 = tap STOP 🛑! Screaming Ambulance 🚑 = tap GO 🟢!
 */
const scalingSpec = {
  id: 'traffic-stop',
  control: 'decision',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7]),
      flipSides: l >= 9,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.22;
  },
};

export const trafficStop = {
  id: 'traffic-stop',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const goal = pCfg.goal;
    let cleared = 0;
    let done = false;
    let won = false;
    let current = null;
    let exiting = null;
    let itemX = 0;
    let buttonsFlipped = false;
    let tapDebounce = 0;
    let sinceSpawn = 0;
    let flowStreak = 0;
    let lastSignal = null; // 'stop' | 'go'
    const olgaSpring = ctx.spring(1, 320, 12);

    function spawnNext() {
      sinceSpawn = 0;
      const isDuck = rng() > 0.5;
      const dir = pCfg.flipSides ? (rng() > 0.5 ? 1 : -1) : 1;
      buttonsFlipped = false;
      current = {
        type: isDuck ? 'duck' : 'ambulance',
        correct: isDuck ? 'stop' : 'go',
        label: isDuck
          ? (pCfg.flipSides && rng() > 0.5 ? 'DUCKY VIP PARADE!' : 'DUCKIES CROSSING!')
          : (pCfg.flipSides && rng() > 0.5 ? 'TURBO SIREN!!' : 'EMERGENCY SIREN!'),
        dir,
      };
      itemX = dir > 0 ? -90 : ctx.w + 90;
    }
    spawnNext();

    function decide(choice) {
      if (done || !current || tapDebounce > 0) return;
      tapDebounce = 0.06;
      lastSignal = choice;
      olgaSpring.impulse(8);
      if (choice === current.correct) {
        const snappy = sinceSpawn < 0.52;
        cleared++;
        flowStreak++;
        // Snapshot crisp exit zoom (GO) or screech-brake (STOP) animation!
        exiting = {
          type: current.type,
          choice,
          dir: current.dir,
          x: itemX,
          vx: choice === 'go' ? current.dir * Math.max(ctx.w * 2.5, 980) : -current.dir * 70,
          timer: 0.30,
          maxTimer: 0.30,
        };
        ctx.sound.combo(cleared * 2 + (snappy ? 2 : 0));
        ctx.juice.hitstop(0.035);
        ctx.juice.punch(choice === 'go' ? current.dir * 10 : 0, -8, 0.05, 8);
        ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.62, {
          count: snappy ? 18 : 14,
          shape: 'star',
          colors: [choice === 'stop' ? ctx.palette.magenta : ctx.palette.mint, ctx.palette.yellow],
          speed: 260,
          size: 12,
        });
        ctx.juice.popWord(
          flowStreak >= 3 && snappy ? `FLOW ×${flowStreak}!! 🚦` : choice === 'stop' ? 'SCREECH! SAFE!! 🦆' : 'ZOOM THROUGH!! 🚑',
          ctx.w * 0.5,
          ctx.h * 0.48,
          choice === 'stop' ? ctx.palette.yellow : ctx.palette.mint,
          28
        );
        ctx.progress((cleared / goal) * 100);
        if (cleared >= goal) {
          done = true;
          won = true;
          current = null;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.complete(true, flowStreak >= goal ? 160 : 145);
        } else {
          spawnNext();
        }
      } else {
        done = true;
        won = false;
        ctx.sound.bonk();
        ctx.juice.hitstop(0.06);
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.punch(12, 10, 0.1, 16);
        ctx.juice.popWord(current.type === 'duck' ? 'OH NO, DUCKIES!! 🦆' : 'BLOCKED SIREN!! 🚨', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ current, buttonsFlipped, tapDebounce, cleared, goal, done, won }),
      onPointerDown(x) {
        decide(x < ctx.w * 0.5 ? 'stop' : 'go');
      },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') decide('stop');
        else if (code === 'ArrowRight' || code === 'KeyD') decide('go');
      },
      update(dt, _t, w) {
        sinceSpawn += dt;
        olgaSpring.step(dt);
        if (tapDebounce > 0) tapDebounce = Math.max(0, tapDebounce - dt);
        if (exiting) {
          exiting.x += exiting.vx * dt;
          if (exiting.choice === 'stop') exiting.vx *= Math.max(0, 1 - dt * 6);
          exiting.timer -= dt;
          if (exiting.timer <= 0) exiting = null;
        }
        if (done) return;
        itemX += (w * 0.5 - itemX) * Math.min(1, dt * 13);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawCrosswalk(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'TRAFFIC LEGEND!! 🚦' : done ? 'HONK PILEUP!! 💥' : `CALLS: ${cleared} / ${goal}  •  🦆=STOP  🚑=GO`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          13
        );

        // Live Tokyo Traffic Signal Light Pole on upper-right!
        const sigX = w - 42;
        const sigY = h * 0.24;
        g.save();
        g.fillStyle = '#1E1A2E';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(sigX - 20, sigY - 40, 40, 82, 12);
        g.fill();
        g.stroke();
        const redLit = lastSignal === 'stop' || (done && !won);
        const greenLit = lastSignal === 'go' || won;
        g.fillStyle = redLit ? '#FF2E54' : '#4A1828';
        g.beginPath(); g.arc(sigX, sigY - 17, 13, 0, Math.PI * 2); g.fill();
        g.fillStyle = greenLit ? '#2EE89E' : '#163D32';
        g.beginPath(); g.arc(sigX, sigY + 19, 13, 0, Math.PI * 2); g.fill();
        g.restore();

        // Grandma Olga lifted cleanly onto upper sidewalk (0.44h), clear of the ambulance lane!
        const os = olgaSpring.v;
        ctx.drawPuppet(g, 'bear', won ? 'hyped' : done ? 'shocked' : 'smug', w < 480 ? 74 : w * 0.16, h * 0.44, Math.min(126, w * 0.26), {
          sx: 1 + (os - 1) * 0.12,
          sy: 1 - (os - 1) * 0.1,
          armWave: t * 14,
          speech: won ? 'ORDER!!' : lastSignal === 'stop' ? 'HALT!!' : lastSignal === 'go' ? 'GO!!' : undefined,
          speechSide: 'right',
        });

        const laneY = h * 0.64;

        // Crisp Exit Zoom / Screech-Brake Animation!
        if (exiting) {
          const alpha = Math.max(0, Math.min(1, exiting.timer / exiting.maxTimer));
          g.save();
          g.globalAlpha = alpha;
          if (exiting.type === 'ambulance') {
            // Speed streak lines behind zooming ambulance
            g.strokeStyle = ctx.palette.mint;
            g.lineWidth = 5;
            g.lineCap = 'round';
            for (let k = -1; k <= 1; k++) {
              g.beginPath();
              g.moveTo(exiting.x - exiting.dir * 80, laneY + k * 24);
              g.lineTo(exiting.x - exiting.dir * 180, laneY + k * 24);
              g.stroke();
            }
            g.translate(exiting.x, laneY);
            if (exiting.dir < 0) g.scale(-1, 1);
            ctx.drawProp(g, 'ambulance', 0, 0, 198, 134, -0.07);
          } else {
            // Screech-brake dust puffs & tilted safe duckies
            g.fillStyle = 'rgba(255, 246, 229, 0.85)';
            g.beginPath();
            g.arc(exiting.x + exiting.dir * 48, laneY + 26, 16 * alpha + 6, 0, Math.PI * 2);
            g.arc(exiting.x + exiting.dir * 66, laneY + 20, 11 * alpha + 4, 0, Math.PI * 2);
            g.fill();
            ctx.drawProp(g, 'duck', exiting.x - 32, laneY - 6, 88, 80, -exiting.dir * 0.18);
            ctx.drawProp(g, 'duck', exiting.x + 38, laneY + 4, 72, 66, -exiting.dir * 0.16);
          }
          g.restore();
        }

        // Approaching Rubber Ducky Parade OR Turbo Ambulance in center of crosswalk!
        if (current) {
          g.save();
          if (current.type === 'duck') {
            ctx.drawProp(g, 'duck', itemX - 38, laneY + Math.abs(Math.sin(t * 10)) * -10, 90, 82, Math.sin(t * 10) * 0.08);
            ctx.drawProp(g, 'duck', itemX + 42, laneY + 8 + Math.abs(Math.sin(t * 10 + 1)) * -10, 72, 66, Math.sin(t * 10 + 1) * 0.08);
          } else {
            g.translate(itemX, laneY + Math.sin(t * 36) * 2.5);
            if (current.dir < 0) g.scale(-1, 1);
            ctx.drawProp(g, 'ambulance', 0, 0, 190, 132, 0);
          }
          g.restore();
          ctx.scenes.drawComicPill(g, current.label, itemX, h * 0.49, ctx.palette.cream, ctx.palette.ink, 13, -0.02);
        }

        // Giant Split Decision Buttons
        const pad = 16;
        const bh = 68;
        const bw = (w - pad * 3) / 2;
        const by = h - bh - 12;
        const leftSpec = [ctx.palette.magenta, '🛑 STOP (🦆)', ctx.palette.cream];
        const rightSpec = [ctx.palette.mint, '🟢 GO!! (🚑)', ctx.palette.ink];

        for (const [bx, col, txt, tc] of [
          [pad, ...leftSpec],
          [pad * 2 + bw, ...rightSpec],
        ]) {
          g.save();
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(bx + 4, by + 4, bw, bh, 15);
          g.fill();
          g.fillStyle = col;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 4.5;
          g.beginPath();
          g.roundRect(bx, by, bw, bh, 15);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, txt, bx + bw / 2, by + bh / 2 + 1, w < 440 ? 17 : 21, tc);
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(cleared >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
