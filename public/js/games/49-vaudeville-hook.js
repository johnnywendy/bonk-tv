import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 49: HOOK THE BAD ACT! ("YANK OR APPLAUD!")
 * Perspective: Diegetic Hardware — Ornate crimson Broadway proscenium arch & glowing
 * marquee bulb crest framing a deep perspective oak vaudeville stage, giant brass
 * shepherd's hook shooting from the left wing, and a foreground mahogany stage-manager
 * control console with tactile LEFT YANK lever & RIGHT APPLAUD button!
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

    function decide(action) {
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

    function drawVintageMic(g, mx, stageFloorY) {
      const INK = ctx.palette.ink;
      g.save();
      CINE.drawGroundedShadow(g, mx, stageFloorY + 2, 20, 6, 0.45);
      g.fillStyle = '#2B243F';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(mx, stageFloorY, 18, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = INK;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(mx, stageFloorY - 2);
      g.lineTo(mx, stageFloorY - 82);
      g.stroke();
      g.strokeStyle = '#DCE4F2';
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = '#EBF2FF';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(mx - 10, stageFloorY - 104, 20, 26, 9);
      g.fill();
      g.stroke();
      g.strokeStyle = '#52607A';
      g.lineWidth = 1.6;
      for (let gy = stageFloorY - 98; gy <= stageFloorY - 84; gy += 4) {
        g.beginPath();
        g.moveTo(mx - 7, gy);
        g.lineTo(mx + 7, gy);
        g.stroke();
      }
      g.restore();
    }

    function drawLeftVaudevilleHook(g, tipX, tipY, w, t, grabbing = false) {
      const INK = ctx.palette.ink;
      g.save();
      g.translate(tipX, tipY);
      const shaftLen = Math.max(260, w * 0.78);
      g.lineCap = 'round';
      g.lineJoin = 'round';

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

      const traceCane = () => {
        g.beginPath();
        g.moveTo(-shaftLen, 8);
        g.lineTo(-10, 8);
        g.arc(16, -24, 34, Math.PI * 0.55, -Math.PI * 0.72, true);
      };

      g.strokeStyle = INK;
      g.lineWidth = 22;
      traceCane();
      g.stroke();

      const brassGrad = g.createLinearGradient(-50, -60, 50, 20);
      brassGrad.addColorStop(0, '#FFF5B8');
      brassGrad.addColorStop(0.45, '#FFE033');
      brassGrad.addColorStop(1, '#B87408');
      g.strokeStyle = brassGrad;
      g.lineWidth = 12;
      traceCane();
      g.stroke();

      g.strokeStyle = '#FFFDF2';
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(-shaftLen * 0.65, 4);
      g.lineTo(-12, 4);
      g.stroke();

      const endAng = -Math.PI * 0.72;
      const bx = 16 + Math.cos(endAng) * 34;
      const by = -24 + Math.sin(endAng) * 34;
      g.fillStyle = '#FFE033';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(bx, by, 8, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      if (!grabbing) {
        ctx.scenes.drawCelText(g, '✦', 44, -28, 16, '#FFF7CC', 'center', 0);
      }
      g.restore();
    }

    function drawActGraphic(g, target, cx, cy, w, t, { alpha = 1, grabbed = false, cheered = false } = {}) {
      g.save();
      g.globalAlpha = alpha;
      const sz = Math.min(138, w * 0.34);

      if (target.isBad) {
        // Jagged neon-red sour aura + stink notes + flying crowd tomatoes!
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

        const notes = ['♯', '✕', '💢'];
        for (let i = 0; i < 3; i++) {
          const ph = (t * 1.6 + i * 0.33) % 1;
          const nx = cx + (i - 1) * (sz * 0.54) + Math.sin(t * 9 + i) * 7;
          const ny = cy - 28 - ph * 56;
          g.save();
          g.globalAlpha = alpha * (1 - ph * 0.8);
          ctx.scenes.drawCelText(g, notes[i], nx, ny, 21, i === 1 ? '#FF2E88' : '#A8FF35', 'center', 0);
          g.restore();
        }

        const wobble = grabbed ? -0.35 : Math.sin(t * 22) * 0.16;
        if (target.kind === 'puppet') {
          ctx.drawPuppet(g, target.castId, grabbed ? 'shocked' : 'panic', cx, cy, sz, {
            sticker: false,
            armWave: t * 24,
            rot: wobble,
          });
        } else {
          ctx.drawProp(g, target.propId, cx, cy, sz * 0.94, sz * 0.96, wobble);
        }

        if (!grabbed) {
          const tomOff = Math.min(84, w * 0.23);
          ctx.drawProp(g, 'tomato', cx - tomOff, cy - 12 + Math.sin(t * 8) * 8, 38, 38, t * 4.5);
          ctx.drawProp(g, 'tomato', cx + tomOff, cy - 12 - Math.sin(t * 8) * 8, 38, 38, -t * 4.5);
        }
      } else {
        // Golden Broadway stardust halo + floating music notes!
        g.save();
        g.translate(cx, cy - 8);
        g.fillStyle = 'rgba(255, 224, 51, 0.28)';
        g.strokeStyle = '#FFE033';
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(0, 0, sz * 0.62 + Math.sin(t * 6) * 4, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();

        const notes = ['♪', '★', '♫'];
        for (let i = 0; i < 3; i++) {
          const ph = (t * 1.3 + i * 0.33) % 1;
          const nx = cx + (i - 1) * (sz * 0.54) + Math.sin(t * 5 + i) * 6;
          const ny = cy - 28 - ph * 58;
          g.save();
          g.globalAlpha = alpha * (1 - ph * 0.75);
          ctx.scenes.drawCelText(g, notes[i], nx, ny, 22, i === 1 ? '#2EE89E' : '#FFE033', 'center', 0);
          g.restore();
        }

        ctx.drawPuppet(g, target.castId, grabbed ? 'shocked' : 'hyped', cx, cy, sz * 1.02, {
          sticker: false,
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
        const INK = ctx.palette.ink;
        const activeBad = Boolean(act && act.isBad && !done);
        const activeGood = Boolean(act && !act.isBad && !done);

        // 1. Deep Velvet Vaudeville Backstage Backdrop
        const backGrad = g.createLinearGradient(0, 0, 0, h * 0.72);
        backGrad.addColorStop(0, '#1B0718');
        backGrad.addColorStop(0.55, '#3E0D25');
        backGrad.addColorStop(1, '#260815');
        g.fillStyle = backGrad;
        g.fillRect(0, 0, w, h);

        // Vertical velvet pleated backdrop folds
        g.save();
        for (let sx = 0; sx < w; sx += 32) {
          g.fillStyle = (Math.floor(sx / 32) % 2 === 0) ? 'rgba(0,0,0,0.16)' : 'rgba(255, 80, 120, 0.06)';
          g.fillRect(sx, 0, 18, h * 0.65);
        }
        g.restore();

        // 2. Perspective Golden-Oak Vaudeville Stage Floorboards (using CINE.drawPerspectiveFloor!)
        const stageTopY = h * 0.61;
        const stageBotY = h * 0.77;
        CINE.drawPerspectiveFloor(g, {
          vx: w * 0.5,
          vy: h * 0.25,
          topY: stageTopY,
          botY: stageBotY,
          topInset: 0,
          x0: -40,
          x1: w + 40,
          cols: 8,
          rows: 4,
          topColor: '#B86628',
          botColor: '#693210',
          seamColor: 'rgba(22, 12, 8, 0.42)',
        });

        // Overhead Volumetric Spotlight Cone + Floor Pool!
        g.save();
        const coneGrad = g.createLinearGradient(w * 0.5, 48, w * 0.5, stageBotY);
        if (activeBad) {
          const pulse = 0.28 + Math.sin(t * 14) * 0.08;
          coneGrad.addColorStop(0, `rgba(255, 46, 136, ${pulse + 0.16})`);
          coneGrad.addColorStop(0.65, `rgba(255, 46, 136, ${pulse})`);
          coneGrad.addColorStop(1, 'rgba(255, 46, 136, 0.04)');
        } else if (activeGood) {
          coneGrad.addColorStop(0, 'rgba(255, 232, 92, 0.42)');
          coneGrad.addColorStop(0.65, 'rgba(255, 224, 51, 0.20)');
          coneGrad.addColorStop(1, 'rgba(255, 224, 51, 0.04)');
        } else {
          coneGrad.addColorStop(0, 'rgba(255, 246, 229, 0.22)');
          coneGrad.addColorStop(1, 'rgba(255, 246, 229, 0.02)');
        }
        g.fillStyle = coneGrad;
        g.beginPath();
        g.moveTo(w * 0.38, 48);
        g.lineTo(w * 0.62, 48);
        g.lineTo(w * 0.86, stageBotY);
        g.lineTo(w * 0.14, stageBotY);
        g.closePath();
        g.fill();

        // Spotlight oval pool on oak floor
        g.fillStyle = activeBad ? 'rgba(255, 46, 136, 0.40)' : activeGood ? 'rgba(255, 232, 102, 0.44)' : 'rgba(255, 255, 255, 0.18)';
        g.beginPath();
        g.ellipse(w * 0.5, stageTopY + (stageBotY - stageTopY) * 0.48, Math.min(132, w * 0.34), 22, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();

        const cx = w * 0.5;
        const stageFloorY = stageTopY + (stageBotY - stageTopY) * 0.56;
        const cy = h * 0.51;

        // 3. Previously applauded star bowing off-stage RIGHT!
        if (keepT > 0 && keptAct) {
          const kp = 1 - keepT / KEEP_DUR;
          const kx = cx + kp * (w * 0.55);
          drawActGraphic(g, keptAct, kx, cy - Math.sin(kp * Math.PI) * 26, w, t, {
            alpha: Math.max(0.2, 1 - kp * 0.85),
            cheered: true,
          });
        }

        // 4. Current Performer at Center Stage Mic!
        if (act && !(done && !won && yankedAct)) {
          const slideIn = Math.max(0, 1 - enterT / 0.16);
          const curX = cx + slideIn * (w * 0.34);
          const sp = enterSpring.v;
          CINE.drawGroundedShadow(g, curX, stageFloorY + 4, 52, 12, 0.46);
          g.save();
          g.translate(curX, cy);
          g.scale(1 + (sp - 1) * 0.1, 1 - (sp - 1) * 0.08);
          drawActGraphic(g, act, 0, 0, w, t);
          g.restore();
        }

        // 5. Chrome Vintage Ribbon Mic right in front of performer
        drawVintageMic(g, cx + Math.min(58, w * 0.15), stageFloorY + 2);

        // 6. Giant Golden Vaudeville Shepherd's Hook peeking/shooting from LEFT wing!
        if (yankT > 0 && yankedAct) {
          const prog = 1 - yankT / YANK_DUR;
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
          const readyNudge = activeBad ? 24 + Math.sin(t * 14) * 8 : Math.sin(t * 3.5) * 4;
          const idleTipX = Math.max(44, w * 0.13) + readyNudge;
          drawLeftVaudevilleHook(g, idleTipX, cy + 16, w, t, false);
        }

        // 7. Bold Foreground Crimson Velvet Proscenium Wings & Ornate Golden Valance Arch!
        const wingW = Math.max(28, Math.min(50, w * 0.11));
        for (const side of [-1, 1]) {
          g.save();
          const x0 = side < 0 ? 0 : w - wingW;
          const grad = g.createLinearGradient(x0, 0, x0 + wingW, 0);
          grad.addColorStop(0, side < 0 ? '#5E0922' : '#7A0B2B');
          grad.addColorStop(0.5, '#A9113B');
          grad.addColorStop(1, side < 0 ? '#7A0B2B' : '#5E0922');
          g.fillStyle = grad;
          g.beginPath();
          g.moveTo(side < 0 ? 0 : w, 0);
          g.lineTo(side < 0 ? wingW * 1.15 : w - wingW * 1.15, 0);
          g.quadraticCurveTo(
            side < 0 ? wingW * 0.68 : w - wingW * 0.68,
            stageBotY * 0.55,
            side < 0 ? wingW * 0.92 : w - wingW * 0.92,
            stageBotY
          );
          g.lineTo(side < 0 ? 0 : w, stageBotY);
          g.closePath();
          g.fill();
          g.strokeStyle = INK;
          g.lineWidth = 4;
          g.stroke();
          // Gold curtain tieback tassel
          g.strokeStyle = '#FFE033';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(side < 0 ? 0 : w, stageBotY * 0.56);
          g.lineTo(side < 0 ? wingW * 0.88 : w - wingW * 0.88, stageBotY * 0.60);
          g.stroke();
          g.restore();
        }

        // Top Crimson Scalloped Valance + Diegetic Golden Proscenium Marquee Bulb Crest!
        g.save();
        g.fillStyle = '#880D2F';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-4, -4, w + 8, 56);
        g.strokeRect(-4, -4, w + 8, 56);
        // Gold scalloped trim bar
        g.fillStyle = '#F59E0B';
        g.fillRect(0, 48, w, 7);
        g.strokeRect(-2, 48, w + 4, 7);

        // Recessed Theater Marquee Plaque displaying cleared acts as glowing bulbs!
        const mqW = Math.min(w * 0.66, 250);
        const mqX = w * 0.5 - mqW * 0.5;
        g.fillStyle = '#1E0D1B';
        g.beginPath();
        g.roundRect(mqX, 8, mqW, 36, 12);
        g.fill();
        g.stroke();
        g.strokeStyle = '#FBBF24';
        g.lineWidth = 2.5;
        g.stroke();
        const bulbGap = Math.min(28, (mqW - 34) / Math.max(1, p.goal));
        const bStart = w * 0.5 - ((p.goal - 1) * bulbGap) * 0.5;
        for (let k = 0; k < p.goal; k++) {
          const bx = bStart + k * bulbGap;
          const lit = k < cleared;
          g.fillStyle = lit ? (won ? ctx.palette.mint : '#FFE033') : '#3B182E';
          g.strokeStyle = lit ? INK : 'rgba(255, 224, 150, 0.30)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(bx, 26, lit ? 9 : 7, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          if (lit) {
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(bx - 2.5, 23.5, 2.5, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.restore();

        // Warm Brass Shell Footlights along Stage Apron Edge!
        g.save();
        g.fillStyle = '#3B180A';
        g.fillRect(0, stageBotY - 6, w, 14);
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(0, stageBotY - 6);
        g.lineTo(w, stageBotY - 6);
        g.stroke();
        for (let i = 0; i < 7; i++) {
          const bx = w * (0.12 + (i / 6) * 0.76);
          const halo = g.createRadialGradient(bx, stageBotY - 4, 2, bx, stageBotY - 12, 26);
          halo.addColorStop(0, activeBad ? 'rgba(255, 77, 109, 0.45)' : 'rgba(255, 232, 102, 0.45)');
          halo.addColorStop(1, 'rgba(255, 232, 102, 0)');
          g.fillStyle = halo;
          g.beginPath();
          g.arc(bx, stageBotY - 10, 26, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = activeBad ? '#FF4D6D' : '#FFE866';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(bx, stageBotY, 8, Math.PI, 0, false);
          g.closePath();
          g.fill();
          g.stroke();
        }
        g.restore();

        // 8. Flying audience roses & tomatoes arcing onto stage!
        for (const ap of audienceProps) {
          g.save();
          g.translate(ap.x, ap.y);
          g.rotate(ap.rot);
          ctx.scenes.drawCelText(g, ap.emoji, 0, 0, 24, ctx.palette.yellow, 'center', 0);
          g.restore();
        }

        // 9. Foreground Mahogany Stage-Manager Control Deck (Tactile Left YANK & Right APPLAUD switches!)
        const deckY = stageBotY + 8;
        g.save();
        const deckGrad = g.createLinearGradient(0, deckY, 0, h);
        deckGrad.addColorStop(0, '#3D1712');
        deckGrad.addColorStop(0.3, '#250D0B');
        deckGrad.addColorStop(1, '#140706');
        g.fillStyle = deckGrad;
        g.fillRect(0, deckY, w, h - deckY);
        g.strokeStyle = '#F59E0B';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, deckY + 2);
        g.lineTo(w, deckY + 2);
        g.stroke();
        // Brass console corner studs
        g.fillStyle = '#FBBF24';
        g.strokeStyle = INK;
        g.lineWidth = 2;
        for (const [rx, ry] of [[10, deckY + 12], [w - 10, deckY + 12], [10, h - 10], [w - 10, h - 10]]) {
          g.beginPath();
          g.arc(rx, ry, 3.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.restore();

        const pad = 12;
        const bh = Math.min(82, Math.max(66, h - deckY - 22));
        const bw = (w - pad * 3) / 2;
        const by = deckY + (h - deckY - bh) * 0.5;
        const buttons = [
          [pad, '#E11D48', '#FB7185', '🪝 YANK OFF!', '🍅 FLOP', ctx.palette.cream, btnSprings[0].v, activeBad],
          [pad * 2 + bw, '#059669', '#34D399', '⭐ APPLAUD!', '♪ STAR', ctx.palette.cream, btnSprings[1].v, activeGood],
        ];
        for (const [bx, col, topHi, txt, sub, tc, sp, pulse] of buttons) {
          g.save();
          g.translate(bx + bw / 2, by + bh / 2);
          const sc = (1 + (sp - 1) * 0.1) * (pulse ? 1 + Math.sin(t * 10) * 0.028 : 1);
          g.scale(sc, sc);
          // Recessed brass bezel socket
          g.fillStyle = '#0F080A';
          g.beginPath(); g.roundRect(-bw / 2 - 2, -bh / 2 - 2, bw + 4, bh + 6, 15); g.fill();
          g.fillStyle = col;
          g.strokeStyle = pulse ? '#FFE033' : INK;
          g.lineWidth = pulse ? 5 : 4;
          g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh - 2, 13); g.fill(); g.stroke();
          // Glossy top bevel highlight
          g.fillStyle = topHi;
          g.globalAlpha = 0.4;
          g.beginPath(); g.roundRect(-bw / 2 + 8, -bh / 2 + 5, bw - 16, 12, 6); g.fill();
          g.globalAlpha = 1;
          ctx.scenes.drawCelText(g, txt, 0, -9, w < 420 ? 17 : 20, tc, 'center', 0);
          ctx.scenes.drawCelText(g, sub, 0, 15, 12, '#FFFBEB', 'center', 0);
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
