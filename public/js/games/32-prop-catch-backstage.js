import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 32: BACKSTAGE CRASH! ("DODGE PROPS!")
 * Perspective: 3rd-Person Converging Backstage Soundstage Corridor with overhead lighting trusses,
 * rolling road-case crates & descending boom-mics.
 * Tap TOP / swipe UP to jump over rolling crates, BOTTOM / swipe DOWN to duck under boom-mics!
 */
const scalingSpec = {
  id: 'prop-catch-backstage',
  control: 'lane-duck',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]),
      speedFrac: DS.lerpLvl(l, 0.50, 1.24),
      spawnInterval: DS.lerpLvl(l, 0.96, 0.30),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.22 + (p.goal - 1) * p.spawnInterval + 0.78 / p.speedFrac;
  },
};

export const propCatchBackstage = {
  id: 'prop-catch-backstage',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let pose = 'walk'; // walk | jump | duck
    let duckTimer = 0;
    let jumpY = 0; // 0 = ground, negative = airborne
    let jumpVy = 0;
    let duckBlend = 0;
    let swipeStartY = null;
    let cleared = 0;
    let spawned = 0;
    let spawnT = 0.14;
    let done = false;
    let won = false;
    let crashed = false;
    let poseAge = 0;
    const hazards = [];
    const scatteredProps = [];
    const HERO_X_FRAC = 0.26;
    const JUMP_GRAV = 3.8;
    const JUMP_VEL = -1.04;

    function setPose(next) {
      if (done) return;
      poseAge = 0;
      if (next === 'jump') {
        pose = 'jump';
        duckTimer = 0;
        jumpVy = JUMP_VEL;
        if (jumpY > -0.02) jumpY = -0.02;
        ctx.sound.jump();
        ctx.juice.burst(ctx.w * HERO_X_FRAC, ctx.h * 0.78, { count: 7, shape: 'bubble', colors: ['#FFFFFF', ctx.palette.cyan], speed: 140, size: 8 });
      } else if (next === 'duck') {
        pose = 'duck';
        duckTimer = 0.48;
        jumpY = 0;
        jumpVy = 0;
        ctx.sound.pop(0.82);
      }
    }

    return {
      _debugState: () => ({ hazards, pose, heroX: ctx.w * HERO_X_FRAC, heroXFrac: HERO_X_FRAC, jumpY, cleared, goal: p.goal, done, won }),
      onPointerDown(_x, y) {
        swipeStartY = y;
        setPose(y < ctx.h * 0.52 ? 'jump' : 'duck');
      },
      onPointerMove(_x, y, _dx, _dy, down) {
        if (!down || done || swipeStartY === null) return;
        const dy = y - swipeStartY;
        if (Math.abs(dy) >= 16) {
          setPose(dy < 0 ? 'jump' : 'duck');
          swipeStartY = y;
        }
      },
      onPointerUp() { swipeStartY = null; },
      onKeyDown(code) {
        if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') setPose('jump');
        else if (code === 'ArrowDown' || code === 'KeyS') setPose('duck');
      },
      update(dt, _t, w) {
        poseAge += dt;
        for (const sp of scatteredProps) {
          sp.vy += 860 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.rot += sp.vrot * dt;
        }
        if (pose === 'jump' || jumpY < 0) {
          jumpVy += JUMP_GRAV * dt;
          jumpY += jumpVy * dt;
          if (jumpY >= 0) {
            jumpY = 0;
            jumpVy = 0;
            if (pose === 'jump') pose = 'walk';
          }
        }
        if (duckTimer > 0) {
          duckTimer -= dt;
          if (duckTimer <= 0 && pose === 'duck') pose = 'walk';
        }
        const targetDuck = pose === 'duck' ? 1 : 0;
        duckBlend += (targetDuck - duckBlend) * Math.min(1, dt * 18);

        if (done) return;
        spawnT -= dt;
        if (spawnT <= 0 && spawned < p.goal) {
          spawned++;
          const kind = rng() > 0.5 ? 'boom' : 'crate';
          hazards.push({ xFrac: 1.08, x: w * 1.08, kind, passed: false });
          spawnT = p.spawnInterval;
        }

        const heroX = w * HERO_X_FRAC;
        for (let i = hazards.length - 1; i >= 0; i--) {
          const hz = hazards[i];
          const prevXFrac = hz.xFrac;
          hz.xFrac -= p.speedFrac * dt;
          hz.x = hz.xFrac * w;

          const hitHalf = 0.052;
          const overlaps =
            Math.abs(hz.xFrac - HERO_X_FRAC) < hitHalf ||
            (prevXFrac >= HERO_X_FRAC - hitHalf && hz.xFrac <= HERO_X_FRAC + hitHalf);
          if (!hz.passed && overlaps) {
            const safe =
              (hz.kind === 'boom' && pose === 'duck') ||
              (hz.kind === 'crate' && (pose === 'jump' || jumpY < -0.04));
            if (!safe) {
              done = true;
              crashed = true;
              const baseY = ctx.h * 0.62;
              scatteredProps.push(
                { kind: 'topHat', x: heroX, y: baseY - 40, vx: -160, vy: -360, rot: 0, vrot: -10 },
                { kind: 'rubberChicken', x: heroX + 10, y: baseY - 80, vx: 190, vy: -420, rot: 0, vrot: 13 },
                { kind: 'clapperboard', x: heroX - 10, y: baseY - 110, vx: 60, vy: -470, rot: 0, vrot: -15 }
              );
              ctx.sound.bonk();
              ctx.juice.hitstop(0.06);
              ctx.juice.punch(14, 12, 0.1, 14);
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.burst(heroX, ctx.h * 0.54, { count: 18, shape: 'star', colors: [ctx.palette.magenta, ctx.palette.yellow], speed: 300, size: 12 });
              ctx.juice.popWord('PROP CRASH!! 💥', heroX, ctx.h * 0.46, ctx.palette.magenta, 34);
              ctx.complete(false, 0);
              return;
            }
          }
          if (!hz.passed && hz.xFrac < HERO_X_FRAC - hitHalf) {
            hz.passed = true;
            cleared++;
            const clutch = poseAge < 0.22;
            ctx.sound.combo(cleared * 2 + (clutch ? 2 : 0));
            ctx.juice.burst(heroX, ctx.h * 0.54, { count: clutch ? 14 : 8, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.cyan], speed: 220, size: 10 });
            ctx.juice.popWord(
              clutch ? 'CLUTCH!! ⚡' : hz.kind === 'boom' ? 'WHOOSH!' : 'HOP!',
              heroX,
              ctx.h * 0.40,
              clutch ? ctx.palette.yellow : ctx.palette.cyan,
              clutch ? 28 : 24
            );
            ctx.progress((cleared / p.goal) * 100);
            if (cleared >= p.goal) {
              done = true;
              won = true;
              ctx.sound.trumpetFanfare();
              ctx.juice.mangaFlash(3, ctx.palette.mint);
              ctx.juice.popWord('SHOW SAVED!! 🎩', w * 0.5, ctx.h * 0.44, ctx.palette.mint, 36);
              ctx.complete(true, 150);
            }
          }
          if (hz.xFrac < -0.14) hazards.splice(i, 1);
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;
        const floorTop = h * 0.66;
        const floorY = h * 0.78;
        const scroll = done ? 0 : (t * w * p.speedFrac * 0.65);

        // 1. DEEP BACKSTAGE SOUNDSTAGE CORRIDOR WALLS (PARALLAX DOORS, CABLES & STAGE LIGHTS!)
        g.save();
        const wallGrad = g.createLinearGradient(0, 0, 0, floorTop);
        wallGrad.addColorStop(0, '#141126');
        wallGrad.addColorStop(0.55, '#251D3D');
        wallGrad.addColorStop(1, '#1A142D');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, h);

        // Horizontal silver soundstage ventilation ductwork spanning upper wall!
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.fillRect(0, 62, w, 24);
        g.strokeRect(-2, 62, w + 4, 24);
        g.fillStyle = '#475569';
        g.fillRect(0, 65, w, 7);

        // Acoustic brick/block backstage wall paneling scrolling past for kinetic chase speed!
        const baySpacing = 170;
        const bayOff = scroll % baySpacing;
        for (let bx = -bayOff; bx < w + baySpacing; bx += baySpacing) {
          // Vertical steel soundstage structural column
          g.fillStyle = '#334155';
          g.strokeStyle = INK;
          g.lineWidth = 3;
          g.fillRect(bx - 10, 48, 20, floorTop - 48);
          g.strokeRect(bx - 10, 48, 20, floorTop - 48);

          // Hanging industrial soundstage pendant lamp + warm volumetric light cone!
          const lampX = bx + baySpacing * 0.5;
          const lampY = 128;
          g.strokeStyle = '#64748B';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(lampX, 86);
          g.lineTo(lampX, lampY);
          g.stroke();
          const cone = g.createLinearGradient(lampX, lampY, lampX, floorTop + 50);
          cone.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
          cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
          g.fillStyle = cone;
          g.beginPath();
          g.moveTo(lampX - 18, lampY + 12);
          g.lineTo(lampX + 18, lampY + 12);
          g.lineTo(lampX + 76, floorTop + 50);
          g.lineTo(lampX - 76, floorTop + 50);
          g.closePath();
          g.fill();
          // Green enamel industrial lampshade
          g.fillStyle = '#15803D';
          g.strokeStyle = INK;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(lampX, lampY + 12, 20, Math.PI, 0);
          g.closePath();
          g.fill();
          g.stroke();
          g.fillStyle = '#FEF08A';
          g.beginPath();
          g.arc(lampX, lampY + 13, 6, 0, Math.PI);
          g.fill();

          // Recessed Backstage Dressing Room / Stage Door between columns!
          const dx = bx + 44;
          const dw = 78;
          const dy = floorTop - 156;
          g.fillStyle = '#3B234A';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(dx, dy, dw, 156, [6, 6, 0, 0]);
          g.fill();
          g.stroke();
          // Warm backlit door window & yellow STAGE 88 plate
          g.fillStyle = '#2A3B5E';
          g.fillRect(dx + 14, dy + 16, dw - 28, 34);
          g.strokeRect(dx + 14, dy + 16, dw - 28, 34);
          g.fillStyle = '#FACC15';
          g.fillRect(dx + 16, dy + 60, dw - 32, 16);
          ctx.scenes.drawCelText(g, 'STAGE 88', dx + dw * 0.5, dy + 68.5, 8.5, INK, 'center');
          // Glowing red ON-AIR corridor warning lamp with halo above door!
          const lampOn = Math.sin(t * 7 + bx) > -0.35;
          if (lampOn) {
            g.fillStyle = 'rgba(239, 68, 68, 0.32)';
            g.beginPath();
            g.ellipse(dx + dw * 0.5, dy - 10, 28, 13, 0, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = lampOn ? '#EF4444' : '#7F1D1D';
          g.beginPath();
          g.roundRect(dx + 22, dy - 16, dw - 44, 12, 4);
          g.fill();
          g.stroke();

          // Draped backstage catenary power cables along upper wall
          g.strokeStyle = '#0F172A';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(bx + 10, 102);
          g.quadraticCurveTo(bx + baySpacing * 0.5, 146, bx + baySpacing - 10, 102);
          g.stroke();
        }
        g.restore();

        // 2. OVERHEAD STEEL LIGHTING CATWALK TRUSS + DIEGETIC DODGE PROGRESS CALL-BOARD!
        g.save();
        g.fillStyle = '#1E293B';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.fillRect(-2, 0, w + 4, 48);
        g.strokeRect(-2, 0, w + 4, 48);
        g.strokeStyle = '#475569';
        g.lineWidth = 2.5;
        for (let tx = 8; tx < w; tx += 30) {
          g.beginPath();
          g.moveTo(tx, 6); g.lineTo(tx + 18, 42);
          g.moveTo(tx + 18, 6); g.lineTo(tx, 42);
          g.stroke();
        }
        const cbW = Math.min(210, w * 0.58);
        const cbH = 34;
        const cbX = (w - cbW) * 0.5;
        const cbY = 7;
        g.fillStyle = '#0F172A';
        g.strokeStyle = won ? ctx.palette.mint : crashed ? ctx.palette.magenta : '#FACC15';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(cbX, cbY, cbW, cbH, 8);
        g.fill();
        g.stroke();
        const pipGap = Math.min(26, (cbW - 36) / Math.max(1, p.goal));
        const pipStart = w * 0.5 - ((p.goal - 1) * pipGap) * 0.5;
        for (let i = 0; i < p.goal; i++) {
          const lit = i < cleared;
          const activeNext = i === cleared && !done;
          g.fillStyle = lit ? ctx.palette.mint : activeNext ? '#FDE047' : crashed ? '#7F1D1D' : '#1E293B';
          g.strokeStyle = lit || activeNext ? '#FFFFFF' : '#64748B';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(pipStart + i * pipGap, cbY + cbH * 0.5, activeNext ? 7.5 : 6.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        // 3. RECEDING PERSPECTIVE SOUNDSTAGE HALLWAY FLOOR + YELLOW GAFFER-TAPE RUNWAY!
        g.fillStyle = '#3A2315';
        g.fillRect(0, floorTop, w, h - floorTop);
        CINE.drawPerspectiveFloor(g, {
          x0: -60,
          x1: w + 60,
          topY: floorTop,
          botY: h + 10,
          topInset: 42,
          cols: 7,
          rows: 4,
          topColor: '#8A5A32',
          botColor: '#4A2B16',
          seamColor: 'rgba(18, 12, 24, 0.34)',
        });
        g.save();
        g.fillStyle = 'rgba(250, 204, 21, 0.85)';
        g.fillRect(0, floorY + 12, w, 6);
        g.fillStyle = '#1E1B2E';
        const stripeOff = scroll % 28;
        for (let sx = -stripeOff; sx < w + 28; sx += 28) {
          g.fillRect(sx, floorY + 12, 12, 6);
        }
        g.restore();

        if (won) ctx.scenes.drawSpeedlines(g, w, h, 0.22, ctx.palette.mint);

        // 4. MIKAN SPRINTING WITH WOBBLING PROP STACK (firmly planted on floor, sticker: false!)
        const heroX = w * HERO_X_FRAC;
        const jumpPx = jumpY * h * 1.15;
        const heroY = floorY - 40 + jumpPx + duckBlend * 24;
        const shadowScale = Math.max(0.45, 1 + jumpY * 2.2);
        CINE.drawGroundedShadow(g, heroX, floorY + 2, 42 * shadowScale, 10 * shadowScale, 0.44);

        const airStretch = jumpY < -0.02 ? Math.min(0.14, Math.abs(jumpVy) * 0.1) : 0;
        ctx.drawPuppet(g, 'calico', crashed ? 'shocked' : won ? 'hyped' : 'panic', heroX, heroY, Math.min(108, w * 0.25), {
          sy: (1 - duckBlend * 0.36) * (1 + airStretch),
          sx: (1 + duckBlend * 0.24) * (1 - airStretch * 0.6),
          rot: duckBlend * 0.16 + jumpVy * 0.08,
          sticker: false,
        });

        if (!crashed) {
          const wobble = Math.sin(t * 10) * (0.12 + cleared * 0.025);
          const duckTilt = duckBlend * 0.72;
          const hatX = heroX + Math.sin(t * 9) * 4 + duckBlend * 18;
          const hatY = heroY - 52 + duckBlend * 22;
          const chickX = heroX + Math.sin(t * 9 + 1) * 6 + duckBlend * 42;
          const chickY = heroY - 88 + duckBlend * 44;

          g.save();
          g.shadowColor = 'rgba(10, 6, 22, 0.55)';
          g.shadowBlur = 0;
          g.shadowOffsetX = 4;
          g.shadowOffsetY = 5;
          ctx.drawProp(g, 'topHat', hatX, hatY, 52, 46, wobble + duckTilt);
          ctx.drawProp(g, 'rubberChicken', chickX, chickY, 42, 54, -wobble + duckTilt * 1.15);
          if (cleared >= 2) {
            ctx.drawProp(g, 'trophy', chickX + Math.sin(t * 11) * 5, chickY - 34 + duckBlend * 14, 34, 36, wobble * 1.4 + duckTilt);
          }
          g.restore();
        } else {
          for (const sp of scatteredProps) {
            ctx.drawProp(g, sp.kind, sp.x, sp.y, 48, 46, sp.rot);
          }
        }

        // 5. INCOMING BACKSTAGE HAZARDS: SWINGING BOOM-MICS (DUCK!) & ROLLING ROAD-CASES (JUMP!)
        for (const hz of hazards) {
          const hx = hz.xFrac * w;
          if (hz.kind === 'boom') {
            g.save();
            // Overhead steel scissor-rig & coiled XLR cable dropping from catwalk truss
            g.strokeStyle = INK;
            g.lineWidth = 8;
            g.beginPath();
            g.moveTo(hx + 22, 46);
            g.lineTo(hx + 8, floorY - 116);
            g.stroke();
            g.strokeStyle = '#94A3B8';
            g.lineWidth = 3.5;
            g.stroke();
            g.shadowColor = 'rgba(10, 6, 22, 0.55)';
            g.shadowOffsetX = 5;
            g.shadowOffsetY = 6;
            ctx.drawProp(g, 'boomMic', hx, floorY - 104, 128, 64, Math.sin(t * 8) * 0.08);
            g.restore();
            // Crisp downward danger chevron directly under boom-mic!
            ctx.scenes.drawCelText(g, '▼', hx, floorY - 56 + Math.sin(t * 14) * 3, 20, '#FDE047', 'center');
          } else {
            // 3D Angled Rolling Studio Equipment Road-Case on spinning caster wheels!
            g.save();
            CINE.drawGroundedShadow(g, hx, floorY + 3, 38, 9, 0.45);
            // 3D top face of road-case
            g.fillStyle = '#E0A463';
            g.strokeStyle = INK;
            g.lineWidth = 3.5;
            g.beginPath();
            g.moveTo(hx - 24, floorY - 64);
            g.lineTo(hx + 30, floorY - 64);
            g.lineTo(hx + 26, floorY - 56);
            g.lineTo(hx - 28, floorY - 56);
            g.closePath();
            g.fill();
            g.stroke();
            // Main reinforced wooden front crate panel
            g.fillStyle = '#B87436';
            g.beginPath();
            g.roundRect(hx - 28, floorY - 56, 56, 46, 5);
            g.fill();
            g.stroke();
            // Aluminum flight-case edge brackets & diagonal cross-brace
            g.strokeStyle = '#7C4D1E';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(hx - 24, floorY - 52); g.lineTo(hx + 24, floorY - 14);
            g.moveTo(hx + 24, floorY - 52); g.lineTo(hx - 24, floorY - 14);
            g.stroke();
            ctx.scenes.drawCelText(g, 'PROPS', hx, floorY - 33, 10, '#FFF6E5', 'center');
            for (const wx of [hx - 18, hx + 18]) {
              g.fillStyle = '#334155';
              g.strokeStyle = INK;
              g.lineWidth = 3;
              g.beginPath();
              g.arc(wx, floorY - 5, 7, 0, Math.PI * 2);
              g.fill();
              g.stroke();
            }
            g.restore();
            // Crisp upward jump chevron floating above crate!
            ctx.scenes.drawCelText(g, '▲', hx, floorY - 82 - Math.abs(Math.sin(t * 14)) * 5, 20, '#38BDF8', 'center');
          }
        }

        // 6. DIEGETIC FOREGROUND TOUCH-ZONE SIGNIFIERS (SUBTLE EMBEDDED FLOOR/TRUSS CHEVRONS, ZERO FLOATING PILLS!)
        if (!done) {
          g.save();
          // Subtle lit ceiling JUMP indicator plate on right side of truss
          g.fillStyle = pose === 'jump' ? 'rgba(46, 232, 158, 0.28)' : 'rgba(56, 189, 248, 0.16)';
          g.strokeStyle = pose === 'jump' ? ctx.palette.mint : '#38BDF8';
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(w * 0.5 - 58, 56, 116, 24, 12);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '▲ JUMP', w * 0.5, 68.5, 11.5, pose === 'jump' ? '#6EE7B7' : '#7DD3FC', 'center');

          // Subtle lit gaffer-tape DUCK pad along bottom foreground floor edge
          g.fillStyle = pose === 'duck' ? 'rgba(46, 232, 158, 0.28)' : 'rgba(250, 204, 21, 0.18)';
          g.strokeStyle = pose === 'duck' ? ctx.palette.mint : '#FACC15';
          g.beginPath();
          g.roundRect(w * 0.5 - 58, h - 34, 116, 24, 12);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '▼ DUCK', w * 0.5, h - 21.5, 11.5, pose === 'duck' ? '#6EE7B7' : '#FDE047', 'center');
          g.restore();
        }

        if (crashed) {
          CINE.drawDangerVignette(g, w, h, 0.65, '255, 46, 136');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(!crashed && cleared >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
