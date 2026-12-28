import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 23: PIÑATA BASH! ("SWING IT!")
 * PERSPECTIVE: FIRST-PERSON POV (Fiesta Courtyard & Foreground Slugger Bat!)
 * Peer past a colorful serape fiesta blindfold trim into a sunlit adobe fiesta courtyard
 * strung with papel-picado banners! A 3D-arcing llama piñata looms LARGEST as it sweeps
 * through the center bullseye while your foreground POV slugger bat whips across to smash it!
 */
const scalingSpec = {
  id: 'pinata-whack',
  control: 'pendulum',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 3, 4, 4, 4, 5, 5]),
      swingSpeed: DS.lerpLvl(l, 2.5, 6.0),
      hitTol: DS.lerpLvl(l, 0.44, 0.22),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return (p.goal * Math.PI * 0.5) / p.swingSpeed;
  },
};

export const pinataWhack = {
  id: 'pinata-whack',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const goal = pCfg.goal;
    let hits = 0;
    let swingPhase = Math.PI * 0.5;
    const swingSpeed = pCfg.swingSpeed;
    const hitTol = pCfg.hitTol;
    let hitUsedThisPass = false;
    let whiffLockout = 0;
    let batAnim = 0;
    let done = false;
    let won = false;
    const candies = [];
    const pinataSpring = ctx.spring(1, 320, 10);

    function spawnCandyBurst(x, y, count) {
      const cols = [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan, ctx.palette.mint, '#FF6B3D'];
      for (let i = 0; i < count; i++) {
        const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
        const spd = 140 + Math.random() * 240;
        candies.push({
          x,
          y,
          vx: Math.cos(a) * spd + (Math.random() - 0.5) * 140,
          vy: Math.sin(a) * spd - 60,
          rot: Math.random() * 6.28,
          vrot: (Math.random() - 0.5) * 14,
          col: cols[i % cols.length],
          life: 1.1 + Math.random() * 0.5,
        });
      }
    }

    function swingBat() {
      if (done || whiffLockout > 0) return;
      batAnim = 1;
      const ang = Math.sin(swingPhase) * 0.9;
      const pivotY = 54;
      const ropeLen = Math.min(220, ctx.h * 0.44);
      const targetY = pivotY + ropeLen;

      if (Math.abs(ang) <= hitTol && !hitUsedThisPass) {
        const isCrit = Math.abs(ang) <= hitTol * 0.36;
        const gain = isCrit && goal >= 3 ? 2 : 1;
        hits = Math.min(goal, hits + gain);
        hitUsedThisPass = true;
        pinataSpring.impulse(isCrit ? 16 : 12);
        ctx.sound.slap();
        ctx.sound.combo(hits * 2 + (isCrit ? 3 : 0));
        ctx.juice.hitstop(isCrit ? 0.08 : 0.055);
        ctx.juice.punch(isCrit ? 18 : 14, -8, 0.09, isCrit ? 18 : 14);
        spawnCandyBurst(ctx.w * 0.5, targetY, hits >= goal ? 30 : isCrit ? 18 : 10);
        ctx.juice.burst(ctx.w * 0.5, targetY, {
          count: isCrit ? 26 : 18,
          shape: 'confetti',
          colors: [ctx.palette.magenta, ctx.palette.yellow, ctx.palette.cyan, ctx.palette.mint],
          speed: isCrit ? 380 : 330,
          size: 13,
        });
        ctx.juice.popWord(
          hits >= goal ? 'CANDY JACKPOT!! 🍬' : isCrit ? 'CRIT SMASH ×2!! 💥' : 'WHACK!!',
          ctx.w * 0.5,
          targetY - 64,
          isCrit ? ctx.palette.mint : ctx.palette.yellow,
          isCrit ? 38 : 34
        );
        ctx.progress((hits / goal) * 100);

        if (hits >= goal) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(4, ctx.palette.yellow);
          ctx.complete(true, isCrit ? 165 : 140);
        }
      } else {
        whiffLockout = 0.28;
        ctx.sound.bonk();
        ctx.juice.punch(-6, 4, 0.03, 7);
        ctx.juice.popWord(hitUsedThisPass ? 'NEXT PASS!' : 'SWISH!!', ctx.w * 0.5, targetY - 40, ctx.palette.magenta, 26);
      }
    }

    return {
      _debugState: () => {
        const ang = Math.sin(swingPhase) * 0.9;
        return {
          ang,
          hitTol,
          hitUsedThisPass,
          whiffLockout,
          inZone: !done && !hitUsedThisPass && whiffLockout <= 0 && Math.abs(ang) <= hitTol,
          hits,
          goal,
          done,
          won,
        };
      },
      onPointerDown() { swingBat(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') swingBat(); },
      update(dt) {
        pinataSpring.step(dt);
        if (batAnim > 0) batAnim = Math.max(0, batAnim - dt * 4.5);
        if (whiffLockout > 0) whiffLockout = Math.max(0, whiffLockout - dt);
        for (let i = candies.length - 1; i >= 0; i--) {
          const c = candies[i];
          c.vy += 680 * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.rot += c.vrot * dt;
          c.life -= dt;
          if (c.life <= 0) candies.splice(i, 1);
        }
        if (!done) {
          swingPhase += swingSpeed * dt;
          const ang = Math.sin(swingPhase) * 0.9;
          if (hitUsedThisPass && Math.abs(ang) > hitTol * 1.12) {
            hitUsedThisPass = false;
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const ang = Math.sin(swingPhase) * 0.9;
        const locked = whiffLockout > 0;
        const inZone = !done && !hitUsedThisPass && !locked && Math.abs(ang) <= hitTol;
        const inCrit = inZone && Math.abs(ang) <= hitTol * 0.36;
        const patioY = Math.round(h * 0.68);

        // 1. SUNLIT MEXICAN FIESTA COURTYARD: Adobe Wall, Potted Cacti, Papel-Picado & Terracotta Patio!
        g.save();
        const skyGrad = g.createLinearGradient(0, 0, 0, patioY);
        skyGrad.addColorStop(0, '#312E81');
        skyGrad.addColorStop(0.45, '#DB2777');
        skyGrad.addColorStop(1, '#FB923C');
        g.fillStyle = skyGrad;
        g.fillRect(0, 0, w, patioY);

        // Warm ochre adobe courtyard garden wall + twin arched alcoves!
        const wallTop = Math.round(h * 0.38);
        g.fillStyle = '#F59E0B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(0, wallTop, w, patioY - wallTop);
        g.beginPath(); g.moveTo(0, wallTop); g.lineTo(w, wallTop); g.stroke();
        // Terracotta roof coping tiles along top of adobe wall
        for (let tx = -6; tx < w; tx += 30) {
          g.fillStyle = '#C2410C';
          g.beginPath(); g.roundRect(tx, wallTop - 10, 28, 14, [6, 6, 2, 2]); g.fill(); g.stroke();
        }
        // Recessed arched fiesta wall alcoves flanking the courtyard!
        for (const ax of [w * 0.16, w * 0.84]) {
          g.fillStyle = '#B45309';
          g.beginPath();
          g.arc(ax, wallTop + 56, 36, Math.PI, 0);
          g.lineTo(ax + 36, patioY); g.lineTo(ax - 36, patioY);
          g.closePath();
          g.fill(); g.stroke();
          // Cute potted green saguaro cactus with twin side arms inside alcove!
          g.fillStyle = '#16A34A';
          g.beginPath(); g.roundRect(ax - 22, patioY - 46, 14, 9, 4); g.fill(); g.stroke();
          g.beginPath(); g.roundRect(ax - 22, patioY - 56, 9, 16, 4); g.fill(); g.stroke();
          g.beginPath(); g.roundRect(ax + 8, patioY - 42, 14, 9, 4); g.fill(); g.stroke();
          g.beginPath(); g.roundRect(ax + 13, patioY - 52, 9, 16, 4); g.fill(); g.stroke();
          g.beginPath(); g.roundRect(ax - 9, patioY - 62, 18, 46, 9); g.fill(); g.stroke();
          g.fillStyle = '#EA580C';
          g.beginPath(); g.roundRect(ax - 16, patioY - 22, 32, 22, 4); g.fill(); g.stroke();
        }

        // 1-Point Perspective Sunlit Terracotta Courtyard Patio Tiles (Clean wall-to-wall fill!)
        g.fillStyle = '#9A3412';
        g.fillRect(0, patioY, w, h - patioY);
        CINE.drawPerspectiveFloor(g, {
          x0: -60,
          x1: w + 60,
          topY: patioY,
          botY: h,
          topInset: 48,
          vx: w * 0.5,
          vy: patioY - h * 0.44,
          cols: 6,
          rows: 5,
          topColor: '#EA580C',
          botColor: '#9A3412',
          seamColor: 'rgba(255, 247, 237, 0.25)',
          checkerColors: ['#F97316', '#C2410C'],
        });

        // Layered Overhead Papel-Picado Fiesta Pennant Strings & Wooden Suspension Beam!
        const bannerCols = ['#FF2E88', '#22D3EE', '#FFE033', '#2EE89E', '#A855F7'];
        for (let row = 0; row < 2; row++) {
          const y0 = 32 + row * 28;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(w * 0.5, y0 + 26, w, y0); g.stroke();
          for (let f = 0; f < 7; f++) {
            const u = (f + 0.5) / 7;
            const fx = u * w;
            const fy = y0 + Math.sin(u * Math.PI) * 14;
            g.fillStyle = bannerCols[(f + row * 2) % bannerCols.length];
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2.5;
            g.beginPath();
            g.moveTo(fx - 18, fy); g.lineTo(fx + 18, fy); g.lineTo(fx, fy + 24);
            g.closePath();
            g.fill(); g.stroke();
          }
        }

        // Overhead Timber Suspension Beam + Crisp Dark-Gold Candy-Star Hit Plaque!
        CINE.drawCutawaySlab(g, 0, 0, w, 30, {
          topColor: '#78350F',
          faceColor: '#451A03',
          trimColor: '#F59E0B',
          rivets: false,
        });
        const pipGap = 30;
        const plW = Math.max(88, goal * pipGap + 24);
        g.fillStyle = '#1E1B2E';
        g.strokeStyle = '#FACC15';
        g.lineWidth = 3;
        g.beginPath(); g.roundRect(w * 0.5 - plW * 0.5, 3, plW, 24, 8); g.fill(); g.stroke();
        const pipStartX = w * 0.5 - ((goal - 1) * pipGap) * 0.5;
        for (let i = 0; i < goal; i++) {
          const smashed = i < hits;
          const px = pipStartX + i * pipGap;
          g.fillStyle = smashed ? '#FFE033' : '#3B234A';
          g.strokeStyle = smashed ? ctx.palette.ink : '#FDE68A';
          g.lineWidth = 2.4;
          g.beginPath(); g.arc(px, 15, 8.5, 0, Math.PI * 2); g.fill(); g.stroke();
          if (smashed) ctx.scenes.drawCelText(g, '★', px, 15.5, 11, '#DC2626');
        }
        g.restore();

        // 2. GLOWING CENTER SWEET-SPOT STRIKE BULLSEYE!
        const pivotX = w * 0.5;
        const pivotY = 30;
        const ropeLen = Math.min(230, h * 0.44);
        const targetY = pivotY + ropeLen;
        const reticleR = Math.max(38, Math.min(96, Math.sin(hitTol) * ropeLen));

        g.save();
        g.strokeStyle = locked ? 'rgba(255, 46, 136, 0.72)' : inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = inZone ? 7.5 : 4.5;
        g.setLineDash([10, 8]);
        g.beginPath(); g.arc(pivotX, targetY, reticleR, 0, Math.PI * 2); g.stroke();
        g.setLineDash([]);
        g.strokeStyle = inCrit ? '#FFE033' : 'rgba(255, 224, 51, 0.55)';
        g.lineWidth = inCrit ? 5.5 : 2.8;
        g.beginPath(); g.arc(pivotX, targetY, reticleR * 0.38, 0, Math.PI * 2); g.stroke();
        g.restore();

        // 3. 3D-ARCING FIESTA LLAMA PIÑATA (Scales LARGEST as it looms into center sweet spot!)
        if (!won) {
          const px = pivotX + Math.sin(ang) * ropeLen;
          const py = pivotY + Math.cos(ang) * ropeLen;
          const depthScale = 1.18 - Math.abs(ang) * 0.28;

          CINE.drawGroundedShadow(g, px, patioY + 34, 48 * depthScale, 12 * depthScale, 0.36);

          g.save();
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 8;
          g.beginPath(); g.moveTo(pivotX, pivotY); g.lineTo(px, py - 42 * depthScale); g.stroke();
          g.strokeStyle = '#FDE68A';
          g.lineWidth = 4;
          g.stroke();
          g.restore();

          const ps = pinataSpring.v;
          const pRot = -ang * 0.85;
          const pSz = 136 * depthScale;
          ctx.drawProp(g, 'pinata', px, py, pSz * (1 + (ps - 1) * 0.14), pSz * (1 - (ps - 1) * 0.12), pRot);

          if (hits > 0) {
            g.save();
            g.translate(px, py);
            g.rotate(pRot);
            g.scale(depthScale, depthScale);
            const crackPaths = [
              [[-24, -12], [-8, -2], [-14, 14], [2, 24]],
              [[22, -16], [8, -4], [16, 10], [4, 22]],
              [[-6, -30], [2, -14], [-8, 2], [6, 16]],
              [[-28, 8], [-12, 4], [4, 12], [24, 2]],
            ];
            const showCracks = Math.min(crackPaths.length, Math.ceil((hits / Math.max(1, goal - 1)) * crackPaths.length));
            for (let c = 0; c < showCracks; c++) {
              const pts = crackPaths[c];
              g.lineCap = 'round';
              g.lineJoin = 'round';
              g.strokeStyle = ctx.palette.ink;
              g.lineWidth = 5;
              g.beginPath();
              pts.forEach(([cx, cy], idx) => (idx === 0 ? g.moveTo(cx, cy) : g.lineTo(cx, cy)));
              g.stroke();
              g.strokeStyle = '#FFF6E5';
              g.lineWidth = 2;
              g.stroke();
            }
            g.restore();
          }
        }

        // Wrapped Fiesta Candy Burst Pieces flying toward the camera!
        for (const c of candies) {
          g.save();
          g.translate(c.x, c.y);
          g.rotate(c.rot);
          g.fillStyle = c.col;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(-13, -5); g.lineTo(-7, 0); g.lineTo(-13, 5);
          g.moveTo(13, -5); g.lineTo(7, 0); g.lineTo(13, 5);
          g.stroke();
          g.beginPath(); g.roundRect(-8, -5, 16, 10, 4); g.fill(); g.stroke();
          g.restore();
        }

        // 4. FOREGROUND FIRST-PERSON POV FIESTA SLUGGER BAT & CONNECTED ARMS EXTENDING OFF BOTTOM-RIGHT!
        g.save();
        const batPivotX = w * 0.80;
        const batPivotY = h - 32;
        const swingAng = -2.25 - batAnim * 1.45;
        g.translate(batPivotX, batPivotY);
        g.rotate(swingAng);

        if (batAnim > 0.15) {
          g.strokeStyle = 'rgba(255, 224, 51, 0.55)';
          g.lineWidth = 24;
          g.lineCap = 'round';
          g.beginPath(); g.arc(0, 0, h * 0.34, 0.15, 0.72); g.stroke();
        }

        // Connected Cel-Shaded Forearms extending cleanly OFF the bottom-right edge into gloved fists!
        for (const [hx, offY] of [[8, 155], [34, 155]]) {
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 28;
          g.lineCap = 'round';
          g.beginPath(); g.moveTo(hx - 18, offY); g.lineTo(hx, 8); g.stroke();
          g.strokeStyle = '#7C3AED';
          g.lineWidth = 19;
          g.stroke();
        }

        // Chunky Cel-Shaded Fiesta Wooden Slugger Bat with Vibrant Painted Barrel Stripes!
        const batLen = Math.min(265, h * 0.44);
        const batGrad = g.createLinearGradient(0, -18, 0, 18);
        batGrad.addColorStop(0, '#FDE68A');
        batGrad.addColorStop(0.5, '#D97706');
        batGrad.addColorStop(1, '#92400E');
        g.fillStyle = locked ? '#F43F5E' : batGrad;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(-18, -9);
        g.lineTo(batLen * 0.45, -13);
        g.quadraticCurveTo(batLen, -24, batLen, 0);
        g.quadraticCurveTo(batLen, 24, batLen * 0.45, 13);
        g.lineTo(-18, 9);
        g.closePath();
        g.fill(); g.stroke();

        g.fillStyle = '#22D3EE';
        g.fillRect(batLen * 0.62, -16, 16, 32);
        g.fillStyle = '#FF2E88';
        g.fillRect(batLen * 0.72, -17, 12, 34);
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.strokeRect(batLen * 0.62, -16, 16, 32);
        g.strokeRect(batLen * 0.72, -17, 12, 34);

        // Twin sculpted white gloved fists gripping the bat handle with pink cuffs & knuckle creases!
        g.fillStyle = '#FF2E88';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath(); g.roundRect(-6, 14, 24, 10, 4); g.fill(); g.stroke();
        g.beginPath(); g.roundRect(22, 14, 24, 10, 4); g.fill(); g.stroke();
        g.fillStyle = '#FFFDF7';
        g.lineWidth = 4;
        g.beginPath(); g.roundRect(-6, -18, 26, 34, 10); g.fill(); g.stroke();
        g.beginPath(); g.roundRect(22, -17, 25, 32, 10); g.fill(); g.stroke();
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(-2, -6); g.lineTo(14, -6);
        g.moveTo(-2, 4); g.lineTo(14, 4);
        g.moveTo(26, -5); g.lineTo(42, -5);
        g.moveTo(26, 5); g.lineTo(42, 5);
        g.stroke();
        g.restore();

        // 5. SUBTLE WOVEN SERAPE FIESTA BLINDFOLD CORNER VIGNETTE (Sells POV without blocking sight!)
        g.save();
        for (const side of [-1, 1]) {
          g.fillStyle = side < 0 ? 'rgba(255, 46, 136, 0.22)' : 'rgba(29, 233, 233, 0.20)';
          g.beginPath();
          g.moveTo(side < 0 ? 0 : w, h);
          g.lineTo(side < 0 ? 74 : w - 74, h);
          g.lineTo(side < 0 ? 0 : w, h - 74);
          g.closePath();
          g.fill();
        }
        g.restore();

        if (locked) {
          CINE.drawDangerVignette(g, w, h, 0.35);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(hits >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
