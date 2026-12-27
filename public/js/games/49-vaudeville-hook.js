import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 49: HOOK THE BAD ACT! ("YANK OR APPLAUD!")
 * Amateur Hour on Channel 88! Performers take center stage behind the vintage mic:
 *   - Terrible off-key flops (red BOO spotlight, sour notes, tomatoes) -> tap LEFT 🪝 YANK!
 *     A giant golden vaudeville cane shoots from the left curtain and drags them offstage!
 *   - Golden singing stars (gold spotlight, floating ♪ notes, roses) -> tap RIGHT ⭐ APPLAUD!
 */
const scalingSpec = {
  id: 'vaudeville-hook',
  control: 'hook-yank',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7]),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.22;
  },
};

const GOOD_ACTS = [
  { castId: 'cockatoo', caption: '⭐ DIVA SOLO!!', sub: 'PURE GOLD!' },
  { castId: 'hippo', caption: '⭐ OPERA MAESTRA!!', sub: 'STANDING O!' },
  { castId: 'capybara', caption: '⭐ SMOOTH JAZZ!!', sub: 'CROWD LOVES IT!' },
  { castId: 'alpaca', caption: '⭐ GOLDEN TENOR!!', sub: 'ENCORE!!' },
];

const BAD_ACTS = [
  { kind: 'prop', propId: 'tvGremlin', caption: '🍅 OFF-KEY SCREECH!!', sub: 'YANK IT OFF!!' },
  { kind: 'prop', propId: 'rubberChicken', caption: '🍅 SQUAWK OPERA!!', sub: 'MY EARS!!' },
  { kind: 'prop', propId: 'boot', caption: '🍅 STINKY BOOT MIME!!', sub: 'GET THE HOOK!!' },
  { kind: 'puppet', castId: 'raccoon', caption: '🍅 KAZOO DISASTER!!', sub: 'BOO!! YANK!!' },
];

export const vaudevilleHook = {
  id: 'vaudeville-hook',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let cleared = 0;
    let act = null;
    let yankedAct = null;
    let yankT = 0;
    const YANK_DUR = 0.42;
    let keptAct = null;
    let keepT = 0;
    const KEEP_DUR = 0.36;
    let enterT = 0;
    let enterSpring = ctx.spring(1, 340, 12);
    const btnSprings = [ctx.spring(1, 360, 12), ctx.spring(1, 360, 12)];
    let sinceAct = 0;
    let streak = 0;
    let audienceProps = [];
    let done = false;
    let won = false;

    function nextAct() {
      sinceAct = 0;
      enterT = 0;
      const badBias = p.twist >= 1 ? 0.52 : 0.46;
      const isBad = rng() > (1 - badBias);
      if (isBad) {
        const pick = BAD_ACTS[Math.floor(rng() * BAD_ACTS.length)];
        act = { isBad: true, ...pick };
      } else {
        const pick = GOOD_ACTS[Math.floor(rng() * GOOD_ACTS.length)];
        act = { isBad: false, kind: 'puppet', ...pick };
      }
      enterSpring.impulse(11);
    }
    nextAct();

    function spawnAudienceToss(isRose) {
      for (let k = 0; k < 5; k++) {
        const sx = ctx.w * (0.2 + k * 0.15);
        audienceProps.push({
          x: sx,
          y: ctx.h * 0.84,
          vx: (ctx.w * 0.5 - sx) * 1.15 + (Math.random() - 0.5) * 90,
          vy: -430 - Math.random() * 140,
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 14,
          emoji: isRose ? '🌹' : '🍅',
        });
      }
    }

    function decide(action) { // 'hook' | 'keep'
      if (done || !act) return;
      btnSprings[action === 'hook' ? 0 : 1].impulse(10);
      const correct = act.isBad ? 'hook' : 'keep';
      if (action === correct) {
        const snappy = sinceAct < 0.55;
        cleared++;
        streak++;
        spawnAudienceToss(action === 'keep');
        if (action === 'hook') {
          yankedAct = { ...act };
          yankT = YANK_DUR;
          ctx.sound.yank();
          ctx.sound.slideWhistle(true);
          ctx.juice.burst(ctx.w * 0.45, ctx.h * 0.52, {
            count: 18,
            shape: 'star',
            colors: [ctx.palette.yellow, ctx.palette.magenta, '#FFFFFF'],
            speed: 290,
            size: 12,
          });
        } else {
          keptAct = { ...act };
          keepT = KEEP_DUR;
          ctx.sound.combo(cleared * 2 + (snappy ? 2 : 0));
          ctx.juice.burst(ctx.w * 0.5, ctx.h * 0.48, {
            count: 18,
            shape: 'star',
            colors: [ctx.palette.mint, ctx.palette.yellow, '#FFFFFF'],
            speed: 280,
            size: 12,
          });
        }
        ctx.juice.hitstop(0.035);
        ctx.juice.popWord(
          streak >= 3 && snappy ? `CRITIC PRO ×${streak}!! 🌟` : action === 'hook' ? 'YOINKED OFF!! 🪝' : 'ENCORE!! 🌹',
          ctx.w * 0.5,
          ctx.h * 0.34,
          action === 'hook' ? ctx.palette.yellow : ctx.palette.mint,
          29
        );
        ctx.progress((cleared / p.goal) * 100);
        if (cleared >= p.goal) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.sound.crowdCheer();
          ctx.juice.mangaFlash(3, ctx.palette.mint);
          ctx.complete(true, streak >= p.goal ? 160 : 145);
        } else {
          nextAct();
        }
      } else {
        if (action === 'hook') {
          yankedAct = { ...act };
          yankT = YANK_DUR;
        }
        spawnAudienceToss(false);
        done = true;
        won = false;
        ctx.sound.crowdBoo();
        ctx.sound.bonk();
        ctx.juice.hitstop(0.06);
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord(act.isBad ? 'KEPT A FLOP!! 🍅' : 'YANKED A STAR!! 😱', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
      }
    }

    // Draws a classic Vaudeville Wooden Stage, Footlights, Velvet Curtain Wings & Vintage Mic
    function drawVaudevilleStage(g, w, h, t, isBadAct, isGoodAct) {
      const stageTopY = h * 0.65;
      const stageBotY = h * 0.80;

      // Overhead Spotlight Cone focused on center stage!
      g.save();
      const coneGrad = g.createLinearGradient(w * 0.5, 0, w * 0.5, stageBotY);
      if (isBadAct) {
        const pulse = 0.24 + Math.sin(t * 14) * 0.08;
        coneGrad.addColorStop(0, `rgba(255, 46, 136, ${pulse + 0.14})`);
        coneGrad.addColorStop(0.65, `rgba(255, 46, 136, ${pulse})`);
        coneGrad.addColorStop(1, 'rgba(255, 46, 136, 0.04)');
      } else if (isGoodAct) {
        coneGrad.addColorStop(0, 'rgba(255, 232, 92, 0.36)');
        coneGrad.addColorStop(0.65, 'rgba(255, 224, 51, 0.20)');
        coneGrad.addColorStop(1, 'rgba(255, 224, 51, 0.04)');
      } else {
        coneGrad.addColorStop(0, 'rgba(255, 246, 229, 0.22)');
        coneGrad.addColorStop(1, 'rgba(255, 246, 229, 0.02)');
      }
      g.fillStyle = coneGrad;
      g.beginPath();
      g.moveTo(w * 0.36, 0);
      g.lineTo(w * 0.64, 0);
      g.lineTo(w * 0.84, stageBotY);
      g.lineTo(w * 0.16, stageBotY);
      g.closePath();
      g.fill();
      g.restore();

      // Polished Golden-Oak Stage Floorboards
      const floorGrad = g.createLinearGradient(0, stageTopY, 0, stageBotY);
      floorGrad.addColorStop(0, '#B56326');
      floorGrad.addColorStop(0.5, '#8F4615');
      floorGrad.addColorStop(1, '#5D2A0C');
      g.fillStyle = floorGrad;
      g.fillRect(0, stageTopY, w, stageBotY - stageTopY);

      // Perspective plank lines
      g.strokeStyle = 'rgba(22, 16, 36, 0.32)';
      g.lineWidth = 2;
      for (let i = 1; i <= 7; i++) {
        const bx = (w / 8) * i;
        g.beginPath();
        g.moveTo(w * 0.5 + (bx - w * 0.5) * 0.72, stageTopY);
        g.lineTo(bx, stageBotY);
        g.stroke();
      }

      // Spotlight oval pool on the stage floor
      g.save();
      g.fillStyle = isBadAct
        ? 'rgba(255, 46, 136, 0.38)'
        : isGoodAct
          ? 'rgba(255, 232, 102, 0.42)'
          : 'rgba(255, 255, 255, 0.18)';
      g.beginPath();
      g.ellipse(w * 0.5, stageTopY + (stageBotY - stageTopY) * 0.46, Math.min(132, w * 0.33), 24, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // Heavy stage apron border + warm glowing footlights
      g.fillStyle = '#3B180A';
      g.fillRect(0, stageBotY - 6, w, 14);
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(0, stageTopY); g.lineTo(w, stageTopY);
      g.moveTo(0, stageBotY - 6); g.lineTo(w, stageBotY - 6);
      g.stroke();

      const bulbCount = 7;
      for (let i = 0; i < bulbCount; i++) {
        const bx = w * (0.12 + (i / (bulbCount - 1)) * 0.76);
        const by = stageBotY - 1;
        const glow = isBadAct ? '#FF4D6D' : '#FFE866';
        g.fillStyle = glow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(bx, by, 7, Math.PI, 0, false);
        g.closePath();
        g.fill();
        g.stroke();
      }
    }

    function drawVintageMic(g, mx, stageFloorY) {
      g.save();
      // Weighted base
      g.fillStyle = '#2B243F';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(mx, stageFloorY, 18, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      // Chrome stand pole
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(mx, stageFloorY - 2);
      g.lineTo(mx, stageFloorY - 76);
      g.stroke();
      g.strokeStyle = '#DCE4F2';
      g.lineWidth = 3;
      g.stroke();
      // Retro chrome capsule head
      g.fillStyle = '#EBF2FF';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(mx - 9, stageFloorY - 96, 18, 24, 8);
      g.fill();
      g.stroke();
      // Grille lines
      g.strokeStyle = '#52607A';
      g.lineWidth = 1.6;
      for (let gy = stageFloorY - 90; gy <= stageFloorY - 78; gy += 4) {
        g.beginPath();
        g.moveTo(mx - 6, gy);
        g.lineTo(mx + 6, gy);
        g.stroke();
      }
      g.restore();
    }

    function drawVelvetCurtainWings(g, w, h) {
      const wingW = Math.max(26, Math.min(48, w * 0.1));
      const botY = h * 0.80;
      for (const side of [-1, 1]) {
        g.save();
        const x0 = side < 0 ? 0 : w - wingW;
        const grad = g.createLinearGradient(x0, 0, x0 + wingW, 0);
        if (side < 0) {
          grad.addColorStop(0, '#5E0922');
          grad.addColorStop(0.65, '#A9113B');
          grad.addColorStop(1, '#7A0B2B');
        } else {
          grad.addColorStop(0, '#7A0B2B');
          grad.addColorStop(0.35, '#A9113B');
          grad.addColorStop(1, '#5E0922');
        }
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(side < 0 ? 0 : w, 0);
        g.lineTo(side < 0 ? wingW * 1.15 : w - wingW * 1.15, 0);
        g.quadraticCurveTo(
          side < 0 ? wingW * 0.72 : w - wingW * 0.72,
          botY * 0.55,
          side < 0 ? wingW * 0.92 : w - wingW * 0.92,
          botY
        );
        g.lineTo(side < 0 ? 0 : w, botY);
        g.closePath();
        g.fill();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.stroke();

        // Gold curtain tieback sash
        g.strokeStyle = '#FFE033';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(side < 0 ? 0 : w, botY * 0.55);
        g.lineTo(side < 0 ? wingW * 0.88 : w - wingW * 0.88, botY * 0.59);
        g.stroke();
        g.restore();
      }
    }

    // Giant unmistakable Golden Vaudeville Shepherd's Cane Hook reaching IN from the LEFT curtain!
    function drawLeftVaudevilleHook(g, tipX, tipY, w, t, grabbing = false) {
      g.save();
      g.translate(tipX, tipY);
      const shaftLen = Math.max(260, w * 0.78);
      g.lineCap = 'round';
      g.lineJoin = 'round';

      // Motion speed lines when yanking!
      if (grabbing) {
        g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        g.lineWidth = 3;
        for (const dy of [-28, 0, 26]) {
          g.beginPath();
          g.moveTo(46, dy);
          g.lineTo(106, dy);
          g.stroke();
        }
      }

      // Hook geometry: long shaft going LEFT (-shaftLen), curving into a big C-crook wrapping around the target!
      const traceCane = () => {
        g.beginPath();
        g.moveTo(-shaftLen, 8);
        g.lineTo(-10, 8);
        // Classic curved shepherd's hook curling up & around to the right to lasso the performer's waist/neck!
        g.arc(16, -24, 34, Math.PI * 0.55, -Math.PI * 0.72, true);
      };

      // Heavy comic ink outline
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 22;
      traceCane();
      g.stroke();

      // Polished brass-gold gradient fill
      const brassGrad = g.createLinearGradient(-50, -60, 50, 20);
      brassGrad.addColorStop(0, '#FFF5B8');
      brassGrad.addColorStop(0.45, '#FFE033');
      brassGrad.addColorStop(1, '#B87408');
      g.strokeStyle = brassGrad;
      g.lineWidth = 12;
      traceCane();
      g.stroke();

      // Bright specular shine stripe
      g.strokeStyle = '#FFFDF2';
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(-shaftLen * 0.65, 4);
      g.lineTo(-12, 4);
      g.stroke();

      // Brass ball tip at the end of the hook curl
      const endAng = -Math.PI * 0.72;
      const bx = 16 + Math.cos(endAng) * 34;
      const by = -24 + Math.sin(endAng) * 34;
      g.fillStyle = '#FFE033';
      g.strokeStyle = ctx.palette.ink;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(bx, by, 8, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Subtle gleaming sparkle star on the idle hook so players notice it immediately!
      if (!grabbing) {
        const sp = 0.6 + 0.4 * Math.sin(t * 7);
        g.fillStyle = `rgba(255, 255, 255, ${sp.toFixed(2)})`;
        ctx.scenes.drawCelText(g, '✦', 44, -28, 16, '#FFF7CC');
      }
      g.restore();
    }

    function drawActGraphic(g, target, cx, cy, w, t, { alpha = 1, grabbed = false, cheered = false } = {}) {
      g.save();
      g.globalAlpha = alpha;
      const sz = Math.min(134, w * 0.31);

      if (target.isBad) {
        // Sour jagged comic zig-zag burst + stink lines + flying tomatoes so BAD acts read in 0.1s!
        g.save();
        g.translate(cx, cy - 8);
        g.fillStyle = 'rgba(255, 46, 136, 0.28)';
        g.strokeStyle = '#FF2E88';
        g.lineWidth = 3;
        g.beginPath();
        const spikes = 12;
        for (let i = 0; i < spikes * 2; i++) {
          const ang = (i * Math.PI) / spikes + t * 1.4;
          const r = i % 2 === 0 ? sz * 0.68 : sz * 0.52;
          const px = Math.cos(ang) * r;
          const py = Math.sin(ang) * r;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();

        // Sickly green sour-note squiggles floating upward!
        const notes = ['♯', '✕', '💢'];
        for (let i = 0; i < 3; i++) {
          const ph = (t * 1.6 + i * 0.33) % 1;
          const nx = cx + (i - 1) * (sz * 0.56) + Math.sin(t * 9 + i) * 7;
          const ny = cy - 26 - ph * 54;
          g.save();
          g.globalAlpha = alpha * (1 - ph * 0.8);
          ctx.scenes.drawCelText(g, notes[i], nx, ny, 20, i === 1 ? '#FF2E88' : '#A8FF35');
          g.restore();
        }

        const wobble = grabbed ? -0.35 : Math.sin(t * 22) * 0.16;
        if (target.kind === 'puppet') {
          ctx.drawPuppet(g, target.castId, grabbed ? 'shocked' : 'panic', cx, cy, sz, {
            sticker: true,
            armWave: t * 24,
            rot: wobble,
          });
        } else {
          ctx.drawProp(g, target.propId, cx, cy, sz * 0.92, sz * 0.94, wobble);
        }

        // Flanking tomatoes being lobbed from the crowd!
        if (!grabbed) {
          const tomOff = Math.min(82, w * 0.22);
          ctx.drawProp(g, 'tomato', cx - tomOff, cy - 12 + Math.sin(t * 8) * 8, 38, 38, t * 4.5);
          ctx.drawProp(g, 'tomato', cx + tomOff, cy - 12 - Math.sin(t * 8) * 8, 38, 38, -t * 4.5);
        }
      } else {
        // Golden starburst aura + musical notes ♪♫ + sparkles so GOOD acts read in 0.1s!
        g.save();
        g.translate(cx, cy - 8);
        g.fillStyle = 'rgba(255, 224, 51, 0.28)';
        g.strokeStyle = '#FFE033';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, sz * 0.62 + Math.sin(t * 6) * 4, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        const notes = ['♪', '★', '♫'];
        for (let i = 0; i < 3; i++) {
          const ph = (t * 1.3 + i * 0.33) % 1;
          const nx = cx + (i - 1) * (sz * 0.56) + Math.sin(t * 5 + i) * 6;
          const ny = cy - 26 - ph * 56;
          g.save();
          g.globalAlpha = alpha * (1 - ph * 0.75);
          ctx.scenes.drawCelText(g, notes[i], nx, ny, 22, i === 1 ? '#2EE89E' : '#FFE033');
          g.restore();
        }

        ctx.drawPuppet(g, target.castId, grabbed ? 'shocked' : 'hyped', cx, cy, sz * 1.02, {
          sticker: true,
          armWave: t * 14,
          bob: cheered ? -18 : -Math.abs(Math.sin(t * 8)) * 9,
          rot: grabbed ? -0.32 : 0,
        });
      }
      g.restore();
    }

    return {
      _debugState: () => ({ act, yankedAct, yankT, cleared, goal: p.goal, done, won }),
      onPointerDown(x) { decide(x < ctx.w * 0.5 ? 'hook' : 'keep'); },
      onKeyDown(code) {
        if (code === 'ArrowLeft' || code === 'KeyA') decide('hook');
        if (code === 'ArrowRight' || code === 'KeyD') decide('keep');
      },
      update(dt) {
        sinceAct += dt;
        enterT += dt;
        enterSpring.step(dt);
        btnSprings[0].step(dt);
        btnSprings[1].step(dt);
        for (let i = audienceProps.length - 1; i >= 0; i--) {
          const ap = audienceProps[i];
          ap.vy += 860 * dt;
          ap.x += ap.vx * dt;
          ap.y += ap.vy * dt;
          ap.rot += ap.vrot * dt;
          if (ap.y > (ctx.h || 600) + 60) audienceProps.splice(i, 1);
        }
        if (yankT > 0) {
          yankT = Math.max(0, yankT - dt);
          if (yankT <= 0) yankedAct = null;
        }
        if (keepT > 0) {
          keepT = Math.max(0, keepT - dt);
          if (keepT <= 0) keptAct = null;
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        const activeBad = Boolean(act && act.isBad && !done);
        const activeGood = Boolean(act && !act.isBad && !done);

        // 1. Real Wooden Vaudeville Stage, Spotlight Cone & Glowing Footlights
        drawVaudevilleStage(g, w, h, t, activeBad, activeGood);

        // 2. Top Progress Pill
        ctx.scenes.drawComicPill(
          g,
          won ? 'AMATEUR HOUR HIT!! 🌹' : done ? 'SHOW CANCELED!! 🍅' : `YANK FLOPS • APPLAUD STARS (${cleared}/${p.goal})`,
          w * 0.5,
          26,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          w < 400 ? 12 : 14
        );

        const cx = w * 0.5;
        const stageFloorY = h * 0.71;
        const cy = h * 0.54;

        // 3. Previously applauded star bowing off-stage RIGHT!
        if (keepT > 0 && keptAct) {
          const kp = 1 - keepT / KEEP_DUR;
          const kx = cx + kp * (w * 0.55);
          drawActGraphic(g, keptAct, kx, cy - Math.sin(kp * Math.PI) * 26, w, t, {
            alpha: Math.max(0.2, 1 - kp * 0.85),
            cheered: true,
          });
        }

        // 4. Current Performer at the Center Stage Microphone (hops in from right wing!)
        if (act && !(done && !won && yankedAct)) {
          const slideIn = Math.max(0, 1 - enterT / 0.16);
          const curX = cx + slideIn * (w * 0.34);
          const sp = enterSpring.v;
          g.save();
          g.translate(curX, cy);
          g.scale(1 + (sp - 1) * 0.1, 1 - (sp - 1) * 0.08);
          drawActGraphic(g, act, 0, 0, w, t);
          g.restore();

          // Big clear BAD / GOOD verdict banner directly above spotlight!
          ctx.scenes.drawComicPill(
            g,
            act.caption,
            cx,
            h * 0.21,
            act.isBad ? ctx.palette.magenta : ctx.palette.mint,
            act.isBad ? ctx.palette.cream : ctx.palette.ink,
            14,
            0
          );
        }

        // 5. Classic Chrome Stand Microphone right in front of center stage!
        drawVintageMic(g, cx + Math.min(54, w * 0.14), stageFloorY);

        // 6. THE GIANT GOLDEN VAUDEVILLE HOOK — ALWAYS VISIBLE peeking from LEFT stage wing,
        //    and physically shooting out to lasso & drag yanked flops off-stage LEFT!
        if (yankT > 0 && yankedAct) {
          const prog = 1 - yankT / YANK_DUR;
          // Phase A (0 -> 0.25): Hook shoots fast to center stage & grabs!
          // Phase B (0.25 -> 1.0): Hook drags the flailing act straight off-stage LEFT behind the curtain!
          let hookTipX;
          let actX;
          if (prog < 0.24) {
            const pA = prog / 0.24;
            hookTipX = w * 0.14 + (cx - w * 0.14) * pA;
            actX = cx;
          } else {
            const pB = (prog - 0.24) / 0.76;
            const eased = pB * pB;
            hookTipX = cx - eased * (w * 0.68);
            actX = hookTipX + 16;
          }
          drawActGraphic(g, yankedAct, actX, cy - Math.sin(prog * Math.PI) * 14, w, t, {
            alpha: Math.max(0.25, 1 - prog * 0.45),
            grabbed: true,
          });
          drawLeftVaudevilleHook(g, hookTipX, cy + 12, w, t, true);
        } else {
          // Idle poised hook peeking from left curtain — visibly nudges inward when a BAD act is on stage!
          const readyNudge = activeBad ? 22 + Math.sin(t * 14) * 8 : Math.sin(t * 3.5) * 4;
          const idleTipX = Math.max(44, w * 0.13) + readyNudge;
          drawLeftVaudevilleHook(g, idleTipX, cy + 16, w, t, false);
        }

        // 7. Red Velvet Stage Curtain Wings framing left & right edges (hook slides seamlessly behind left curtain!)
        drawVelvetCurtainWings(g, w, h);

        // 8. Flying audience roses & tomatoes arcing onto stage!
        for (const ap of audienceProps) {
          g.save();
          g.translate(ap.x, ap.y);
          g.rotate(ap.rot);
          ctx.scenes.drawCelText(g, ap.emoji, 0, 0, 24, ctx.palette.yellow);
          g.restore();
        }

        // 9. Bold Left (HOOK) & Right (APPLAUD) Touch Buttons aligned directly under Hook Wing & Encore Side!
        const pad = 12;
        const bh = 72;
        const bw = (w - pad * 3) / 2;
        const by = h - bh - 10;
        const buttons = [
          [pad, ctx.palette.magenta, '🪝 YANK OFF!', 'BAD ACT (🍅)', ctx.palette.cream, btnSprings[0].v, activeBad],
          [pad * 2 + bw, ctx.palette.mint, '⭐ APPLAUD!', 'GOOD ACT (♪)', ctx.palette.ink, btnSprings[1].v, activeGood],
        ];
        for (const [bx, col, txt, sub, tc, sp, pulse] of buttons) {
          g.save();
          g.translate(bx + bw / 2, by + bh / 2);
          const sc = (1 + (sp - 1) * 0.1) * (pulse ? 1 + Math.sin(t * 10) * 0.025 : 1);
          g.scale(sc, sc);
          g.fillStyle = ctx.palette.ink;
          g.beginPath(); g.roundRect(-bw / 2 + 4, -bh / 2 + 4, bw, bh, 14); g.fill();
          g.fillStyle = col; g.strokeStyle = ctx.palette.ink; g.lineWidth = 4.5;
          g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 14); g.fill(); g.stroke();
          ctx.scenes.drawCelText(g, txt, 0, -9, w < 420 ? 17 : 20, tc);
          ctx.scenes.drawCelText(g, sub, 0, 14, 11, tc === ctx.palette.ink ? '#1B3A2E' : '#FFE8F2');
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(cleared >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
