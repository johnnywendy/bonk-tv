import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 07: COOKIE HEIST! ("HOLD & FREEZE!")
 * PERSPECTIVE: FIRST-PERSON POV (Crouched Behind Midnight Kitchen Table)
 * You peer across a deep perspective kitchen table at Grandma Olga snoozing in her
 * rocking chair while a giant glass cookie jar gleams right in front of you.
 * HOLD to reach your foreground gloved paw into the jar; RELEASE to yank it back before she wakes!
 */
const scalingSpec = {
  id: 'bear-sneak',
  control: 'hold-freeze',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      fillRate: Math.round(DS.lerpLvl(l, 56, 78)),
      sleepDur: DS.lerpLvl(l, 1.42, 0.64),
      warnDur: DS.lerpLvl(l, 0.72, 0.28),
      awakeDur: DS.lerpLvl(l, 0.68, 0.44),
      graceSec: DS.lerpLvl(l, 0.18, 0.075),
      fakeTwitchChance: l >= 8 ? DS.lerpLvl(l, 0, 0.42) : 0,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 100 / p.fillRate;
  },
};

export const bearSneak = {
  id: 'bear-sneak',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);

    let holding = false;
    let progress = 0; // 0..100
    let done = false;
    let busted = false;
    let bearState = 'sleep'; // sleep | warn | awake
    let stateTimer = p.sleepDur;
    let awakeElapsed = 0;
    let fakeTwitchTimer = 0;
    let nextFakeAt = p.fakeTwitchChance > 0 ? p.sleepDur * 0.45 : 99;
    let lastCookieMilestone = 0;
    let reachAmt = 0; // 0 = hidden behind table lip, 1 = deep inside cookie jar!
    let popBubbleT = 0;
    const flyingCookies = [];
    const thiefSpring = ctx.spring(1, 300, 14);

    return {
      _debugState: () => ({ bearState, awakeElapsed, graceSec: p.graceSec, progress, done, busted, holding }),
      onPointerDown() { holding = true; },
      onPointerUp() { holding = false; },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') holding = true; },
      onKeyUp(code) { if (code === 'Space' || code === 'Enter') holding = false; },
      update(dt) {
        thiefSpring.step(dt);
        if (popBubbleT > 0) popBubbleT = Math.max(0, popBubbleT - dt);

        // Smooth physical POV hand lunge / snap-back!
        const targetReach = busted ? 0.92 : done ? 0.2 : holding ? 1 : 0;
        const reachSpd = targetReach > reachAmt ? 11 : 18; // snap back super fast on release!
        reachAmt += (targetReach - reachAmt) * Math.min(1, dt * reachSpd);

        for (let i = flyingCookies.length - 1; i >= 0; i--) {
          const fc = flyingCookies[i];
          fc.p += dt * 3.2;
          if (fc.p >= 1) flyingCookies.splice(i, 1);
        }

        if (done) return;

        if (fakeTwitchTimer > 0) fakeTwitchTimer = Math.max(0, fakeTwitchTimer - dt);

        stateTimer -= dt;
        if (bearState === 'sleep' && nextFakeAt > 0) {
          nextFakeAt -= dt;
          if (nextFakeAt <= 0) {
            nextFakeAt = 99;
            if (rng() < p.fakeTwitchChance) {
              fakeTwitchTimer = 0.24;
              ctx.sound.pop(0.75);
            }
          }
        }

        if (stateTimer <= 0) {
          if (bearState === 'sleep') {
            bearState = 'warn';
            stateTimer = p.warnDur;
            popBubbleT = 0.35;
            ctx.sound.tick(true);
          } else if (bearState === 'warn') {
            bearState = 'awake';
            awakeElapsed = 0;
            stateTimer = p.awakeDur * (0.92 + rng() * 0.16);
            ctx.sound.bark('bear', true);
          } else {
            bearState = 'sleep';
            stateTimer = p.sleepDur * (0.94 + rng() * 0.14);
            nextFakeAt = p.fakeTwitchChance > 0 ? stateTimer * 0.42 : 99;
          }
        }

        if (bearState === 'awake') {
          awakeElapsed += dt;
        }

        if (holding) {
          if (bearState === 'awake') {
            if (awakeElapsed >= p.graceSec) {
              done = true;
              busted = true;
              ctx.sound.bonk();
              ctx.juice.mangaFlash(2, ctx.palette.magenta);
              ctx.juice.punch(0, 14, 0.12, 18);
              ctx.juice.popWord('BUSTED!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.magenta, 40);
              ctx.complete(false, 0);
              return;
            }
            return;
          }

          progress = Math.min(100, progress + p.fillRate * dt);
          ctx.progress(progress);

          const milestone = Math.floor(progress / 33);
          if (milestone > lastCookieMilestone) {
            lastCookieMilestone = milestone;
            thiefSpring.impulse(6);
            flyingCookies.push({ p: 0, slot: Math.min(2, milestone - 1) });
            ctx.sound.pop(1 + milestone * 0.18);
            ctx.juice.burst(ctx.w * 0.52, ctx.h * 0.62, {
              count: 10,
              shape: 'circle',
              colors: ['#E39E54', '#4A2511', ctx.palette.yellow],
              speed: 220,
              size: 9,
            });
            ctx.juice.popWord('CRUNCH!!', ctx.w * 0.52, ctx.h * 0.52, ctx.palette.yellow, 26);
          }

          if (progress >= 100) {
            done = true;
            ctx.sound.airhorn();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.juice.popWord('HEIST!!', ctx.w * 0.5, ctx.h * 0.45, ctx.palette.mint, 36);
            ctx.complete(true, 130);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const isAwake = bearState === 'awake';
        const isWarn = bearState === 'warn';
        const horizonY = h * 0.52;

        // 1. Cozy Lamp-Lit Midnight Kitchen Wall (far depth layer)
        g.save();
        const wallGrad = g.createLinearGradient(0, 0, 0, horizonY);
        wallGrad.addColorStop(0, isAwake ? '#3B0D26' : '#1A1332');
        wallGrad.addColorStop(1, isAwake ? '#5C1436' : '#352254');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, horizonY + 12);

        // Subtle vintage vertical kitchen wallpaper stripes
        g.fillStyle = 'rgba(255, 240, 210, 0.045)';
        for (let sx = 0; sx < w; sx += 28) {
          g.fillRect(sx, 0, 12, horizonY);
        }

        // Moonlit kitchen window on upper-left wall for deep room atmosphere
        const winX = Math.max(16, w * 0.05);
        const winY = h * 0.08;
        const winW = Math.min(82, w * 0.21);
        const winH = Math.min(96, h * 0.19);
        g.fillStyle = '#0F1B3D';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(winX, winY, winW, winH, 8);
        g.fill();
        g.stroke();
        // Crescent moon & stars inside window
        g.fillStyle = '#FEF08A';
        g.beginPath();
        g.arc(winX + winW * 0.62, winY + winH * 0.34, 13, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#0F1B3D';
        g.beginPath();
        g.arc(winX + winW * 0.69, winY + winH * 0.3, 11, 0, Math.PI * 2);
        g.fill();
        // Window muntins
        g.strokeStyle = '#6B4423';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(winX + winW * 0.5, winY); g.lineTo(winX + winW * 0.5, winY + winH);
        g.moveTo(winX, winY + winH * 0.5); g.lineTo(winX + winW, winY + winH * 0.5);
        g.stroke();

        // Hanging Brass Kitchen Pendant Lamp casting warm (or crimson-alert!) cone over Olga!
        const lampX = w * 0.5;
        const lampY = h * 0.075;
        const coneGrad = g.createLinearGradient(lampX, lampY, lampX, horizonY + 40);
        if (isAwake) {
          coneGrad.addColorStop(0, 'rgba(255, 46, 136, 0.58)');
          coneGrad.addColorStop(1, 'rgba(255, 46, 136, 0.06)');
        } else if (isWarn) {
          coneGrad.addColorStop(0, 'rgba(255, 190, 60, 0.52)');
          coneGrad.addColorStop(1, 'rgba(255, 140, 30, 0.06)');
        } else {
          coneGrad.addColorStop(0, 'rgba(255, 232, 140, 0.36)');
          coneGrad.addColorStop(1, 'rgba(255, 210, 100, 0.03)');
        }
        g.fillStyle = coneGrad;
        g.beginPath();
        g.moveTo(lampX - 24, lampY + 14);
        g.lineTo(lampX + 24, lampY + 14);
        g.lineTo(w * 0.92, horizonY + 30);
        g.lineTo(w * 0.08, horizonY + 30);
        g.closePath();
        g.fill();

        // Pendant lamp cord & brass dome shade
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(lampX, 0); g.lineTo(lampX, lampY);
        g.stroke();
        g.fillStyle = isAwake ? '#FF2E88' : '#F59E0B';
        g.beginPath();
        g.arc(lampX, lampY + 14, 28, Math.PI, 0);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#FFFBEB';
        g.beginPath();
        g.ellipse(lampX, lampY + 14, 18, 5, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // 2. Midground: Grandma Olga Seated Naturally Behind the Kitchen Table in Her Rocking Chair!
        const bearX = w * 0.5;
        const bearY = horizonY - Math.min(68, h * 0.115);
        const bearSize = Math.min(186, w * 0.44, h * 0.36);
        const rockAng = bearState === 'sleep'
          ? Math.sin(t * 2.2) * 0.055
          : isWarn
          ? Math.sin(t * 42) * 0.07
          : fakeTwitchTimer > 0
          ? Math.sin(t * 50) * 0.06
          : 0;
        const bearBob = bearState === 'sleep' ? Math.sin(t * 2.2) * 4 : 0;

        g.save();
        g.translate(bearX, horizonY + 12);
        g.rotate(rockAng);
        // High-backed wooden spindle rocking-chair seated solidly behind the table!
        const chW = bearSize * 0.96;
        const chH = bearSize * 0.96;
        g.fillStyle = '#6B3A1E';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(-chW * 0.5, -chH, chW, chH + 14, [24, 24, 4, 4]);
        g.fill();
        g.stroke();
        g.fillStyle = '#4B2611';
        for (let s = -2; s <= 2; s++) {
          g.fillRect(s * (chW * 0.16) - 4, -chH + 20, 8, chH * 0.65);
        }
        g.fillStyle = '#7C3AED';
        g.beginPath();
        g.roundRect(-chW * 0.38, -chH + 14, chW * 0.76, 38, 12);
        g.fill();
        g.stroke();
        g.restore();

        const bearExpr = busted || isAwake ? 'shocked' : isWarn ? 'smug' : 'idle';
        ctx.drawPuppet(g, 'bear', bearExpr, bearX, bearY + (isAwake ? -8 : 0), bearSize * (isAwake ? 1.07 : 1), {
          bob: bearBob,
          rot: rockAng,
          armWave: isAwake ? t * 18 : 0,
        });

        // Unmistakable closed sleeping eyelids + puffing snore bubble vs sharp wake-up tells!
        const sc = bearSize / 200;
        if (bearState === 'sleep') {
          g.save();
          g.translate(bearX, bearY + bearBob);
          g.rotate(rockAng);
          const eyeY = -14 * sc;
          const eyeSpan = 26 * sc;
          const lidR = 14.5 * sc;
          for (const ex of [-eyeSpan, eyeSpan]) {
            g.fillStyle = '#9C6644';
            g.beginPath();
            g.arc(ex, eyeY, lidR, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = Math.max(3, 4.6 * sc);
            g.lineCap = 'round';
            g.beginPath();
            g.arc(ex, eyeY - 2 * sc, lidR * 0.78, 0.22, Math.PI - 0.22);
            g.stroke();
            g.strokeStyle = ctx.palette.yellow;
            g.lineWidth = Math.max(2.5, 3.8 * sc);
            g.beginPath();
            g.arc(ex, eyeY, 17 * sc, 0, Math.PI * 2);
            g.stroke();
          }
          const bubbleR = (11 + Math.sin(t * 2.6) * 6) * sc;
          const bbx = 16 * sc;
          const bby = 15 * sc;
          g.fillStyle = 'rgba(186, 244, 255, 0.68)';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = Math.max(2.2, 3 * sc);
          g.beginPath();
          g.arc(bbx, bby, Math.max(5, bubbleR), 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.fillStyle = 'rgba(255, 255, 255, 0.9)';
          g.beginPath();
          g.arc(bbx - bubbleR * 0.3, bby - bubbleR * 0.3, Math.max(2, bubbleR * 0.28), 0, Math.PI * 2);
          g.fill();
          g.restore();

          if (fakeTwitchTimer > 0) {
            ctx.scenes.drawCelText(g, '?!', bearX + bearSize * 0.44, bearY - bearSize * 0.24, 28, ctx.palette.yellow);
          } else {
            const zChars = ['z', 'z', 'Z'];
            for (let i = 0; i < 3; i++) {
              const phase = (t * 0.72 + i * 0.33) % 1;
              const zx = bearX + bearSize * 0.34 + phase * 36 + Math.sin(t * 3 + i) * 5;
              const zy = bearY - bearSize * 0.14 - phase * 46;
              g.save();
              g.globalAlpha = Math.sin(phase * Math.PI);
              ctx.scenes.drawCelText(g, zChars[i], zx, zy, 16 + i * 5, ctx.palette.cyan);
              g.restore();
            }
          }
        } else if (isWarn) {
          g.save();
          for (const side of [-1, 1]) {
            const gx = bearX + side * 26 * sc;
            const gy = bearY - 14 * sc;
            const fl = 12 + Math.sin(t * 40) * 5;
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.moveTo(gx, gy - fl);
            g.lineTo(gx + 4, gy - 4);
            g.lineTo(gx + fl, gy);
            g.lineTo(gx + 4, gy + 4);
            g.lineTo(gx, gy + fl);
            g.lineTo(gx - 4, gy + 4);
            g.lineTo(gx - fl, gy);
            g.lineTo(gx - 4, gy - 4);
            g.closePath();
            g.fill();
          }
          g.restore();
          const jit = Math.sin(t * 50) * 4;
          ctx.scenes.drawCelText(g, '❗', bearX - bearSize * 0.48 + jit, bearY - bearSize * 0.26, 38, ctx.palette.yellow);
          ctx.scenes.drawCelText(g, '❗', bearX + bearSize * 0.48 - jit, bearY - bearSize * 0.26, 38, ctx.palette.yellow);
        }

        // 3. Deep 1-Point Perspective Wooden Kitchen Table (drawn IN FRONT of Olga's torso so she's truly seated behind it!)
        CINE.drawPerspectiveFloor(g, {
          x0: -26,
          x1: w + 26,
          topY: horizonY,
          botY: h - 18,
          topInset: w * 0.16,
          vx: w * 0.5,
          vy: horizonY - h * 0.28,
          cols: 6,
          rows: 5,
          topColor: isAwake ? '#A8564B' : '#BA7642',
          botColor: isAwake ? '#6E2B2A' : '#7B421E',
          seamColor: 'rgba(24, 14, 10, 0.34)',
          edgeColor: '#48220D',
          edgeLipH: 22,
        });

        // Perspective table runner & cozy far-table steaming teacup prop for extra depth!
        g.save();
        g.fillStyle = 'rgba(255, 246, 229, 0.22)';
        g.beginPath();
        g.moveTo(w * 0.42, horizonY);
        g.lineTo(w * 0.58, horizonY);
        g.lineTo(w * 0.74, h - 18);
        g.lineTo(w * 0.26, h - 18);
        g.closePath();
        g.fill();

        // Small steaming chamomile mug sitting far back near Olga (depth scale reference!)
        const mugX = w * 0.24;
        const mugY = horizonY + 22;
        CINE.drawGroundedShadow(g, mugX, mugY + 14, 16, 5, 0.28);
        g.fillStyle = '#38BDF8';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(mugX - 12, mugY - 12, 24, 24, [3, 3, 7, 7]);
        g.fill();
        g.stroke();
        g.beginPath();
        g.arc(mugX + 12, mugY, 6, -Math.PI * 0.5, Math.PI * 0.5);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.45)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(mugX - 3, mugY - 16);
        g.quadraticCurveTo(mugX + Math.sin(t * 3) * 4, mugY - 26, mugX + 2, mugY - 34);
        g.stroke();
        g.restore();

        // Piercing red glare beams sweeping OVER the table when Olga wakes!
        if (isAwake) {
          g.save();
          const gazeGrad = g.createLinearGradient(bearX, bearY, bearX, h);
          gazeGrad.addColorStop(0, 'rgba(255, 46, 136, 0.54)');
          gazeGrad.addColorStop(1, 'rgba(255, 46, 136, 0.12)');
          g.fillStyle = gazeGrad;
          g.beginPath();
          g.moveTo(bearX - 38 * sc, bearY - 10 * sc);
          g.lineTo(bearX + 38 * sc, bearY - 10 * sc);
          g.lineTo(w * 0.94, h);
          g.lineTo(w * 0.06, h);
          g.closePath();
          g.fill();
          g.restore();
        }

        // 4. Foreground Focal Prop: Giant Glass Cookie Jar (Back Wall + Cookies -> Reaching Paw -> Front Glass!)
        const jarX = w * 0.5;
        const jarY = h * 0.72;
        const jarW = Math.min(170, w * 0.44);
        const jarH = Math.min(156, h * 0.28);
        const ts = thiefSpring.v;
        const lidLift = reachAmt * 44 + (done && !busted ? 50 : 0);

        // Lace doily + grounded shadow anchoring jar onto perspective tabletop
        g.save();
        g.fillStyle = 'rgba(255, 248, 235, 0.72)';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(jarX, jarY + jarH * 0.46, jarW * 0.66, 22, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        CINE.drawGroundedShadow(g, jarX, jarY + jarH * 0.46, jarW * 0.52, 16, 0.34);

        g.save();
        g.translate(jarX, jarY);
        g.scale(1 + (ts - 1) * 0.08, 1 - (ts - 1) * 0.07);

        if (reachAmt > 0.15 && !isAwake) {
          const glow = g.createRadialGradient(0, -jarH * 0.45, 8, 0, -jarH * 0.45, jarW * 0.62);
          glow.addColorStop(0, `rgba(255, 224, 51, ${reachAmt * 0.54})`);
          glow.addColorStop(1, 'rgba(255, 224, 51, 0)');
          g.fillStyle = glow;
          g.beginPath();
          g.arc(0, -jarH * 0.45, jarW * 0.62, 0, Math.PI * 2);
          g.fill();
        }

        // Back glass wall + rear mouth ellipse
        g.fillStyle = 'rgba(224, 242, 254, 0.34)';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(-jarW * 0.5, -jarH * 0.46, jarW, jarH * 0.94, [24, 24, 34, 34]);
        g.fill();
        g.stroke();

        g.fillStyle = 'rgba(186, 230, 253, 0.55)';
        g.beginPath();
        g.ellipse(0, -jarH * 0.44, jarW * 0.4, 13, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Stacked giant chocolate chip cookies inside jar
        const cookieLayout = [
          { ox: -jarW * 0.21, oy: jarH * 0.25, rot: -0.22, threshold: 96 },
          { ox: jarW * 0.20, oy: jarH * 0.24, rot: 0.28, threshold: 82 },
          { ox: 0, oy: jarH * 0.14, rot: 0.08, threshold: 66 },
          { ox: -jarW * 0.18, oy: -jarH * 0.02, rot: -0.34, threshold: 48 },
          { ox: jarW * 0.17, oy: -jarH * 0.04, rot: 0.24, threshold: 30 },
          { ox: 0, oy: -jarH * 0.16, rot: -0.08, threshold: 14 },
        ];
        for (const ck of cookieLayout) {
          if (progress < ck.threshold) {
            ctx.drawProp(g, 'cookie', ck.ox, ck.oy, jarW * 0.36, jarW * 0.36, ck.rot);
          }
        }

        // Lifting Brass Lid (behind paw when paw plunges in!)
        g.save();
        g.translate(-jarW * 0.28 * Math.min(1, lidLift / 40), -jarH * 0.48 - lidLift);
        g.rotate(-Math.min(0.48, lidLift * 0.009));
        g.fillStyle = '#F59E0B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(0, 0, jarW * 0.43, 14, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#FDE047';
        g.beginPath();
        g.arc(0, -14, 12, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        g.restore(); // end jar back layer

        // 5. EXTREME FOREGROUND: YOUR Sneaky Gloved Cartoon Paw reaching continuously from off bottom edge!
        const idlePeekBob = !holding && !done && bearState === 'sleep' ? Math.sin(t * 7) * 7 : 0;
        const handStartX = w * 0.74;
        const handStartY = h + 18 + idlePeekBob;
        const handEndX = jarX + jarW * 0.12;
        const handEndY = jarY - jarH * 0.38;
        const hx = handStartX + (handEndX - handStartX) * reachAmt + (holding ? Math.sin(t * 24) * 3 : 0);
        const hy = handStartY + (handEndY - handStartY) * reachAmt;
        const hScale = 1.18 - reachAmt * 0.22;
        const hRot = -0.34 + reachAmt * 0.12;

        CINE.drawPOVGlove(g, hx, hy, {
          scale: hScale,
          rot: hRot,
          pose: reachAmt > 0.65 ? 'grab' : 'reach',
          cuffColor: isAwake ? '#EF4444' : holding ? '#10B981' : '#FFE033',
          sleeveColor: '#2E1E4A',
        });

        // Front translucent glass sheen + jar lip medallion drawn subtly for physical glass depth
        g.save();
        g.translate(jarX, jarY);
        g.scale(1 + (ts - 1) * 0.08, 1 - (ts - 1) * 0.07);
        g.fillStyle = 'rgba(255, 255, 255, 0.28)';
        g.beginPath();
        g.roundRect(-jarW * 0.4, -jarH * 0.32, jarW * 0.13, jarH * 0.64, 10);
        g.fill();

        const medR = Math.min(25, jarW * 0.16);
        g.fillStyle = 'rgba(18, 16, 26, 0.68)';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(-jarW * 0.14, jarH * 0.2, medR, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = isAwake ? ctx.palette.magenta : ctx.palette.mint;
        g.lineWidth = 5.5;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(-jarW * 0.14, jarH * 0.2, medR - 5, -Math.PI * 0.5, -Math.PI * 0.5 + (progress / 100) * Math.PI * 2);
        g.stroke();
        ctx.scenes.drawCelText(g, '🍪', -jarW * 0.14, jarH * 0.21, 16, ctx.palette.yellow);
        g.restore();

        // 6. Foreground Stolen-Cookie Napkin Stash (bottom-left table edge!)
        const napX = Math.max(58, w * 0.17);
        const napY = h - 54;
        g.save();
        g.fillStyle = '#FFFDF7';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.ellipse(napX, napY, 48, 22, -0.1, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        const stolenCount = Math.min(3, Math.floor(progress / 33));
        for (let s = 0; s < 3; s++) {
          const sx = napX - 22 + s * 22;
          const sy = napY - (s === 1 ? 5 : 0);
          if (s < stolenCount) {
            ctx.drawProp(g, 'cookie', sx, sy, 30, 30, s * 0.25);
          } else {
            g.strokeStyle = 'rgba(18, 16, 26, 0.24)';
            g.lineWidth = 2;
            g.setLineDash([4, 3]);
            g.beginPath();
            g.arc(sx, sy, 11, 0, Math.PI * 2);
            g.stroke();
            g.setLineDash([]);
          }
        }
        g.restore();

        for (const fc of flyingCookies) {
          const u = fc.p;
          const fx = jarX + (napX - jarX) * u;
          const fy = (jarY - jarH * 0.45) + (napY - (jarY - jarH * 0.45)) * u - Math.sin(u * Math.PI) * 70;
          ctx.drawProp(g, 'cookie', fx, fy, 38 * (1 - u * 0.2), 38 * (1 - u * 0.2), u * 6);
        }

        if (!holding && !done && bearState === 'sleep') {
          const rp = (t * 1.4) % 1;
          g.save();
          g.globalAlpha = (1 - rp) * 0.75;
          g.strokeStyle = ctx.palette.yellow;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(jarX, jarY - jarH * 0.44, 18 + rp * 34, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        if (isAwake || busted) {
          CINE.drawDangerVignette(g, w, h, 0.78 + Math.sin(t * 22) * 0.14);
        } else if (isWarn) {
          CINE.drawDangerVignette(g, w, h, 0.36 + Math.sin(t * 18) * 0.1, '255, 165, 30');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(progress >= 100, 0);
        }
      },
      destroy() {},
    };
  },
};
