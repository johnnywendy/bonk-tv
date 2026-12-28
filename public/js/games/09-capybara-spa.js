import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 09: YUZU BALANCE! ("STACK YUZU!")
 * PERSPECTIVE: DOLLHOUSE / ARCHITECTURAL CUTAWAY (Hinoki Cypress Onsen Tub Cross-Section!)
 * Upper view shows snow-capped Mt. Fuji, cherry blossoms, steam clouds, and an overhead
 * timber gantry beam with bamboo progress lanterns + swinging bamboo crane claw.
 * Lower architectural cutaway slices open the thick hinoki wooden tub wall to expose
 * translucent hot-spring water, Mochi's floating submerged paws, and rising steam bubbles!
 */
const scalingSpec = {
  id: 'capybara-spa',
  control: 'drop',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 3, 3, 4, 4, 4, 4]),
      swingSpeed: DS.lerpLvl(l, 2.2, 5.4),
      toleranceBase: DS.lerpLvl(l, 72, 46),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.52;
  },
};

export const capybaraSpa = {
  id: 'capybara-spa',
  scalingSpec,
  create(ctx) {
    const pCfg = scalingSpec.params(ctx.difficulty);
    const goal = pCfg.goal;
    let stacked = [];
    let swingPhase = 0;
    const swingSpeed = pCfg.swingSpeed;
    let dropping = null; // { x, y, vy }
    let clawOpen = 0;
    let done = false;
    let won = false;
    let zenStreak = 0;
    const tumbled = [];
    const mochiSpring = ctx.spring(1, 300, 13);

    function getLayout(w, h) {
      const headX = w * 0.5;
      const mochiSize = Math.min(180, w * 0.42);
      const mochiY = h * 0.72;
      const yuzuSize = Math.min(58, mochiSize * 0.34);
      const stackStep = yuzuSize * 0.68;
      const baseStackY = mochiY - mochiSize * 0.38;
      const splashY = mochiY + mochiSize * 0.08;
      return { headX, mochiSize, mochiY, yuzuSize, stackStep, baseStackY, splashY };
    }

    function getTargetX(w) {
      const headX = w * 0.5;
      return stacked.length > 0 ? headX + stacked[stacked.length - 1].dx : headX;
    }

    function getSwingX(w) {
      return w * 0.5 + Math.sin(swingPhase) * Math.min(145, w * 0.34);
    }

    function dropYuzu() {
      if (done || dropping) return;
      dropping = { x: getSwingX(ctx.w), y: ctx.h * 0.19, vy: ctx.h * 0.35 };
      clawOpen = 1;
      ctx.sound.pop(1.0);
    }

    return {
      _debugState: () => ({ swingX: getSwingX(ctx.w), headX: getTargetX(ctx.w), targetX: getTargetX(ctx.w), dropping, stacked: stacked.length, goal, done, won }),
      onPointerDown() { dropYuzu(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') dropYuzu(); },
      update(dt, _t, w, h) {
        mochiSpring.step(dt);
        clawOpen += ((dropping ? 1 : 0) - clawOpen) * Math.min(1, dt * 16);
        for (const tb of tumbled) {
          tb.vy += 820 * dt;
          tb.x += tb.vx * dt;
          tb.y += tb.vy * dt;
          tb.rot += tb.vrot * dt;
        }
        if (done) return;
        swingPhase += swingSpeed * dt;

        if (dropping) {
          dropping.vy += h * 3.6 * dt;
          dropping.y += dropping.vy * dt;

          const { headX, baseStackY, stackStep, splashY } = getLayout(w, h);
          const prevX = getTargetX(w);
          const stackTopY = baseStackY - stacked.length * stackStep;
          if (dropping.y >= stackTopY) {
            const relOffset = dropping.x - prevX;
            const tolerance = Math.max(32, pCfg.toleranceBase - stacked.length * 4);
            if (Math.abs(relOffset) <= tolerance) {
              const perfect = Math.abs(relOffset) <= 15;
              if (perfect) zenStreak++;
              const prevDx = stacked.length > 0 ? stacked[stacked.length - 1].dx : 0;
              const newDx = prevDx + relOffset * 0.65;
              stacked.push({ dx: newDx, rot: relOffset * 0.005, perfect });
              dropping = null;
              mochiSpring.impulse(perfect ? 10 : 7);
              ctx.sound.combo(stacked.length * 2 + (perfect ? 2 : 0));
              ctx.juice.hitstop(perfect ? 0.055 : 0.04);
              ctx.juice.punch(0, perfect ? 10 : 8, 0.05, 8);
              ctx.juice.burst(headX + newDx, stackTopY, {
                count: perfect ? 20 : 14,
                shape: 'star',
                colors: [ctx.palette.yellow, ctx.palette.mint, '#FFFFFF'],
                speed: 250,
                size: 11,
              });
              ctx.juice.popWord(
                perfect ? 'PURE ZEN!! ✨' : stacked.length === 1 ? 'ZEN!' : stacked.length === 2 ? 'CHILL!!' : 'NIRVANA!!',
                headX + newDx,
                stackTopY - 34,
                perfect ? ctx.palette.mint : ctx.palette.yellow,
                perfect ? 32 : 28
              );
              ctx.progress((stacked.length / goal) * 100);

              if (stacked.length >= goal) {
                done = true;
                won = true;
                ctx.sound.airhorn();
                ctx.juice.mangaFlash(3, ctx.palette.yellow);
                ctx.complete(true, zenStreak >= 2 ? 160 : 135);
              }
            } else if (dropping.y >= splashY) {
              done = true;
              won = false;
              for (let i = 0; i < stacked.length; i++) {
                tumbled.push({
                  x: headX + stacked[i].dx,
                  y: baseStackY - i * stackStep,
                  vx: (i % 2 === 0 ? -1 : 1) * (110 + i * 35),
                  vy: -240 - i * 40,
                  rot: 0,
                  vrot: (i % 2 === 0 ? -9 : 9),
                });
              }
              stacked.length = 0;
              ctx.sound.bonk();
              ctx.juice.hitstop(0.05);
              ctx.juice.punch(0, 14, 0.08, 14);
              ctx.juice.burst(dropping.x, splashY, {
                count: 24,
                shape: 'bubble',
                colors: [ctx.palette.cyan, '#FFFFFF', ctx.palette.yellow],
                speed: 300,
                size: 13,
              });
              ctx.juice.popWord('SPLASH!! 💦', dropping.x, splashY - 40, ctx.palette.cyan, 34);
              ctx.complete(false, 0);
            }
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;

        const ms = mochiSpring.v;
        const { headX, mochiSize, mochiY, yuzuSize, stackStep, baseStackY } = getLayout(w, h);
        const waterY = Math.round(h * 0.775);
        const tubWallW = 24;
        const beamH = 44;

        // 1. Sunset Mountain Onsen Backdrop: Warm Dusk Sky, Snow-Capped Mt. Fuji & Sakura Branch!
        g.save();
        const skyGrad = g.createLinearGradient(0, 0, 0, waterY);
        skyGrad.addColorStop(0, '#431C53');
        skyGrad.addColorStop(0.5, '#BE4B6A');
        skyGrad.addColorStop(1, '#FDBA74');
        g.fillStyle = skyGrad;
        g.fillRect(0, 0, w, waterY + 12);

        // Glowing warm sunset sun behind Mt. Fuji
        g.fillStyle = 'rgba(254, 240, 138, 0.72)';
        g.beginPath(); g.arc(w * 0.5, waterY - 145, 68, 0, Math.PI * 2); g.fill();

        // Iconic Snow-Capped Mt. Fuji silhouette!
        g.fillStyle = '#4C3575';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(-20, waterY);
        g.quadraticCurveTo(w * 0.34, waterY - 82, w * 0.44, waterY - 172);
        g.lineTo(w * 0.56, waterY - 172);
        g.quadraticCurveTo(w * 0.66, waterY - 82, w + 20, waterY);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#FFFDF7';
        g.beginPath();
        g.moveTo(w * 0.44, waterY - 172);
        g.lineTo(w * 0.56, waterY - 172);
        g.lineTo(w * 0.61, waterY - 126);
        g.lineTo(w * 0.54, waterY - 136);
        g.lineTo(w * 0.50, waterY - 120);
        g.lineTo(w * 0.45, waterY - 136);
        g.lineTo(w * 0.39, waterY - 126);
        g.closePath();
        g.fill();
        g.stroke();

        // Gnarled dark cherry-blossom branch with fluffy pink sakura clusters sweeping in top-left!
        g.strokeStyle = '#3B1E1A';
        g.lineWidth = 9;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-10, beamH + 46);
        g.quadraticCurveTo(56, beamH + 54, 114, beamH + 92);
        g.stroke();
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(46, beamH + 58); g.lineTo(78, beamH + 34);
        g.stroke();
        const blossoms = [[34, beamH + 46, 18], [62, beamH + 52, 20], [84, beamH + 34, 16], [108, beamH + 86, 17], [86, beamH + 76, 15]];
        g.fillStyle = ctx.palette.ink;
        for (const [bx, by, br] of blossoms) {
          g.beginPath(); g.arc(bx, by, br + 3, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#F9A8D4';
        for (const [bx, by, br] of blossoms) {
          g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#FCE7F3';
        for (const [bx, by, br] of blossoms) {
          g.beginPath(); g.arc(bx - 4, by - 4, br * 0.45, 0, Math.PI * 2); g.fill();
        }

        // Low garden bamboo privacy fence along back of hot spring!
        const fenceY = waterY - 52;
        g.fillStyle = '#8B5A2B';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 2.5;
        for (let bx = 6; bx < w; bx += 18) {
          g.fillRect(bx, fenceY, 14, 58);
          g.strokeRect(bx, fenceY, 14, 58);
        }
        g.fillStyle = '#5B3A1D';
        g.fillRect(0, fenceY + 14, w, 8);
        g.strokeRect(0, fenceY + 14, w, 8);

        // Rising wisps of hot-spring steam & drifting sakura petals
        g.strokeStyle = 'rgba(255, 255, 255, 0.34)';
        g.lineWidth = 4;
        g.lineCap = 'round';
        for (const sx of [w * 0.22, w * 0.78]) {
          g.beginPath();
          g.moveTo(sx, waterY - 22);
          g.quadraticCurveTo(sx + Math.sin(t * 2.5 + sx) * 14, waterY - 82, sx - 6, waterY - 134);
          g.stroke();
        }
        for (let pt = 0; pt < 7; pt++) {
          const px = ((t * 28 + pt * 83) % (w + 40)) - 20;
          const py = 80 + ((pt * 53 + Math.sin(t * 2 + pt) * 20) % (waterY - 110));
          g.fillStyle = '#FBCFE8';
          g.beginPath(); g.ellipse(px, py, 6, 3.5, t + pt, 0, Math.PI * 2); g.fill();
        }
        g.restore();

        // 2. Overhead Timber Onsen Gantry Beam + Gold-Rimmed Yuzu Progress Orbs!
        CINE.drawCutawaySlab(g, -4, 0, w + 8, beamH, {
          fill: '#5B2E16',
          topLip: '#8B4E2A',
          joistCount: 6,
        });
        const orbGap = Math.min(34, (w * 0.55) / Math.max(1, goal));
        const orb0 = w * 0.5 - ((goal - 1) * orbGap) * 0.5;
        for (let i = 0; i < goal; i++) {
          const ox = orb0 + i * orbGap;
          const lit = i < stacked.length;
          g.save();
          g.fillStyle = lit ? '#FFE033' : '#2A1810';
          g.strokeStyle = lit ? '#FFFFFF' : '#F59E0B';
          g.lineWidth = 3;
          g.beginPath(); g.arc(ox, beamH * 0.5, 11, 0, Math.PI * 2); g.fill(); g.stroke();
          if (lit) {
            g.fillStyle = '#22C55E';
            g.beginPath(); g.ellipse(ox + 3, beamH * 0.5 - 11, 5, 2.5, -0.4, 0, Math.PI * 2); g.fill();
          }
          g.restore();
        }

        // 3. Radiant Golden Zen Lotus Halo behind Mochi when streaking/winning!
        const bob = Math.sin(t * 2.8) * 3;
        const expr = won ? 'hyped' : done ? 'shocked' : 'idle';
        if (won || zenStreak > 0) {
          g.save();
          g.translate(headX, mochiY - mochiSize * 0.25);
          g.rotate(t * 0.8);
          g.strokeStyle = won ? ctx.palette.yellow : 'rgba(255, 224, 51, 0.5)';
          g.lineWidth = 4;
          for (let rIdx = 0; rIdx < 8; rIdx++) {
            g.rotate(Math.PI / 4);
            g.beginPath();
            g.moveTo(mochiSize * 0.42, 0); g.lineTo(mochiSize * 0.62, 0);
            g.stroke();
          }
          g.restore();
        }

        // Back rim of hinoki wooden tub (behind Mochi!)
        g.fillStyle = '#C88D55';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(tubWallW, waterY - 14, w - tubWallW * 2, 18);
        g.strokeRect(tubWallW, waterY - 14, w - tubWallW * 2, 18);

        // Sleepy Capybara Mochi soaking blissfully with peaceful smile ABOVE the waterline!
        ctx.drawPuppet(g, 'capybara', expr, headX, mochiY, mochiSize, {
          sx: 1 + (ms - 1) * 0.14,
          sy: 1 - (ms - 1) * 0.12,
          bob,
          sticker: false,
        });

        // 4. ARCHITECTURAL CUTAWAY: Translucent Cross-Section Hot-Spring Water + Submerged Paws!
        g.save();
        const waterGrad = g.createLinearGradient(0, waterY, 0, h);
        waterGrad.addColorStop(0, 'rgba(56, 189, 248, 0.56)');
        waterGrad.addColorStop(0.55, 'rgba(14, 116, 144, 0.72)');
        waterGrad.addColorStop(1, 'rgba(8, 47, 73, 0.86)');
        g.fillStyle = waterGrad;
        g.beginPath();
        g.moveTo(tubWallW, waterY);
        for (let wx = tubWallW; wx <= w - tubWallW; wx += 22) {
          g.lineTo(wx, waterY + Math.sin(t * 4.5 + wx * 0.04) * 3.5);
        }
        g.lineTo(w - tubWallW, h);
        g.lineTo(tubWallW, h);
        g.closePath();
        g.fill();

        // Cute tiny submerged floating capybara paws visible inside the cutaway water!
        g.fillStyle = '#784421';
        g.strokeStyle = 'rgba(18, 16, 26, 0.65)';
        g.lineWidth = 3;
        for (const side of [-1, 1]) {
          const px = headX + side * 46;
          const py = waterY + 34 + Math.sin(t * 3 + side) * 4;
          g.beginPath(); g.ellipse(px, py, 16, 11, side * 0.3, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.fillStyle = 'rgba(255, 255, 255, 0.45)';
        for (let b = 0; b < 8; b++) {
          const bx = tubWallW + 24 + ((b * 79) % Math.max(40, w - tubWallW * 2 - 48));
          const by = h - 22 - ((t * 48 + b * 31) % Math.max(40, h - waterY - 24));
          g.beginPath(); g.arc(bx, by, 3.5 + (b % 3) * 2, 0, Math.PI * 2); g.fill();
        }
        g.strokeStyle = 'rgba(255, 255, 255, 0.82)';
        g.lineWidth = 4;
        g.beginPath();
        for (let wx = tubWallW; wx <= w - tubWallW; wx += 22) {
          const wy = waterY + Math.sin(t * 4.5 + wx * 0.04) * 3.5;
          if (wx === tubWallW) g.moveTo(wx, wy);
          else g.lineTo(wx, wy);
        }
        g.stroke();

        // Floating yellow rubber ducky bobbing on the hot spring surface!
        const duckX = tubWallW + 34;
        const duckY = waterY - 6 + Math.sin(t * 4.5) * 4;
        g.fillStyle = '#FFE033';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.beginPath(); g.ellipse(duckX, duckY, 15, 10, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.arc(duckX + 9, duckY - 10, 8, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#F97316';
        g.beginPath(); g.moveTo(duckX + 16, duckY - 11); g.lineTo(duckX + 23, duckY - 8); g.lineTo(duckX + 16, duckY - 6); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#12101A';
        g.beginPath(); g.arc(duckX + 12, duckY - 12, 2, 0, Math.PI * 2); g.fill();

        // Thick Cutaway Hinoki Cypress Wooden Tub Walls (Left, Right & Floor Slab with Brass Hoops!)
        g.fillStyle = '#A86832';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4;
        g.fillRect(0, waterY - 16, tubWallW, h - waterY + 20);
        g.strokeRect(0, waterY - 16, tubWallW, h - waterY + 20);
        g.fillRect(w - tubWallW, waterY - 16, tubWallW, h - waterY + 20);
        g.strokeRect(w - tubWallW, waterY - 16, tubWallW, h - waterY + 20);
        CINE.drawCutawaySlab(g, -4, h - 24, w + 8, 28, {
          fill: '#8B5022',
          topLip: '#C88D55',
          joistCount: 6,
        });
        g.fillStyle = '#F59E0B';
        for (const hy of [waterY + 22, waterY + 66]) {
          g.fillRect(2, hy, tubWallW - 4, 9);
          g.strokeRect(2, hy, tubWallW - 4, 9);
          g.fillRect(w - tubWallW + 2, hy, tubWallW - 4, 9);
          g.strokeRect(w - tubWallW + 2, hy, tubWallW - 4, 9);
        }
        g.restore();

        // 5. Stacked Gleaming Golden Yuzu Fruits with Gentle Live Tower Sway!
        for (let i = 0; i < stacked.length; i++) {
          const st = stacked[i];
          const swayX = Math.sin(t * 4.2 + i * 0.4) * i * 1.8;
          const sy = baseStackY - i * stackStep + bob;
          ctx.drawProp(g, 'yuzu', headX + st.dx + swayX, sy, yuzuSize, yuzuSize, st.rot + swayX * 0.012);
        }
        for (const tb of tumbled) {
          ctx.drawProp(g, 'yuzu', tb.x, tb.y, yuzuSize, yuzuSize, tb.rot);
        }

        // 6. Articulated Bamboo Crane Claw Hanging from Sliding Brass Gantry Trolley!
        const sx = getSwingX(w);
        const sy = h * 0.19;
        if (!done) {
          const nextStackY = baseStackY - stacked.length * stackStep;
          if (!dropping) {
            g.save();
            g.strokeStyle = 'rgba(255, 224, 51, 0.55)';
            g.lineWidth = 3;
            g.setLineDash([6, 8]);
            g.beginPath(); g.moveTo(sx, sy + 28); g.lineTo(sx, nextStackY); g.stroke();
            g.setLineDash([]);
            g.restore();
            ctx.drawProp(g, 'yuzu', sx, sy, yuzuSize + 4, yuzuSize + 4, Math.sin(swingPhase) * 0.18);
          }

          g.save();
          // Sliding brass gantry carriage bolted to underside of top timber beam!
          g.fillStyle = '#F59E0B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(sx - 20, beamH - 6, 40, 14, 5);
          g.fill();
          g.stroke();

          g.translate(sx, sy - 26);
          const shaftLen = Math.max(12, sy - 26 - (beamH + 6));
          g.fillStyle = '#58B368';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.fillRect(-6, -shaftLen, 12, shaftLen);
          g.strokeRect(-6, -shaftLen, 12, shaftLen);
          g.fillStyle = '#8FE388';
          for (let ny = -18; ny > -shaftLen; ny -= 26) {
            g.beginPath(); g.roundRect(-9, ny, 18, 7, 3); g.fill(); g.stroke();
          }
          g.fillStyle = '#D9A05B';
          g.beginPath(); g.roundRect(-16, -6, 32, 12, 5); g.fill(); g.stroke();
          const spreadAngle = 0.08 + clawOpen * 0.68;
          for (const side of [-1, 1]) {
            g.save();
            g.translate(side * 12, 2);
            g.rotate(-side * spreadAngle);
            g.fillStyle = '#74C67A';
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 3.5;
            g.lineJoin = 'round';
            g.beginPath();
            g.moveTo(0, 0); g.lineTo(side * 16, 16); g.lineTo(side * 8, 34);
            g.lineTo(side * 1, 29); g.lineTo(side * 7, 16); g.lineTo(-side * 4, 4);
            g.closePath();
            g.fill(); g.stroke();
            g.restore();
          }
          g.restore();
        }
        if (dropping) {
          ctx.drawProp(g, 'yuzu', dropping.x, dropping.y, yuzuSize + 4, yuzuSize + 4, t * 8);
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(stacked.length >= goal, 0);
        }
      },
      destroy() {},
    };
  },
};
