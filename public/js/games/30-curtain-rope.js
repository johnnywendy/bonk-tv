import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 30: RAISE THE CURTAIN! ("PULL & LOCK!")
 * Perspective: Dollhouse Proscenium Wall Cutaway — Thick masonry/timber theater wall splitting
 * the spotlighted Broadway stage (left 72%) from the dim backstage rigging fly-gallery (right 28%).
 * Pull the weighted velvet curtain rope down into the glowing ON-AIR zone & hold steady!
 */
const scalingSpec = {
  id: 'curtain-rope',
  control: 'rope-pull',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      zoneMin: DS.lerpLvl(l, 0.50, 0.64),
      zoneMax: DS.lerpLvl(l, 0.86, 0.84),
      slipRate: DS.lerpLvl(l, 0.08, 0.30),
      holdSec: DS.lerpLvl(l, 0.62, 0.45),
      counterweightPulse: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return 0.65 + p.holdSec;
  },
};

export const curtainRope = {
  id: 'curtain-rope',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    let height = 0.08; // 0 = closed on floor, 1 = hoisted into rafters (fail if >= 0.99)
    let dragging = false;
    let dragMode = 'rope'; // 'rope' (drag down) | 'curtain' (drag up)
    let lastY = 0;
    let holdTimer = 0;
    let done = false;
    let won = false;
    let hoistedFail = false;

    function pullDelta(delta) {
      if (done) return;
      height = Math.max(0.02, Math.min(1.02, height + delta));
      if (height >= 0.99) {
        done = true;
        won = false;
        hoistedFail = true;
        ctx.sound.slideWhistle(true);
        ctx.sound.bonk();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('HOISTED KOKO!!', ctx.w * 0.42, ctx.h * 0.35, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ height, dragging, dragMode, zoneMin: p.zoneMin, zoneMax: p.zoneMax, holdTimer, holdSec: p.holdSec, done, won }),
      onPointerDown(x, y) {
        dragging = true;
        dragMode = x >= ctx.w * 0.72 ? 'rope' : 'curtain';
        lastY = y;
        if (height < p.zoneMax - 0.04) pullDelta(0.04);
        ctx.sound.pop(0.95);
      },
      onPointerMove(_x, y, _dx, _dy, down) {
        if (!down || done) return;
        const moveDy = y - lastY;
        lastY = y;
        if (moveDy !== 0) {
          const signedDy = dragMode === 'curtain' ? -moveDy : moveDy;
          pullDelta((signedDy / Math.max(240, ctx.h * 0.65)) * 1.15);
        }
      },
      onPointerUp() { dragging = false; },
      onKeyDown(code) {
        if (code === 'ArrowDown' || code === 'Space' || code === 'KeyS') {
          pullDelta(0.09);
          ctx.sound.pop(1.0);
        } else if (code === 'ArrowUp' || code === 'KeyW') {
          pullDelta(-0.07);
        }
      },
      update(dt, t) {
        if (done) return;
        const pulse = p.counterweightPulse ? 1 + 0.45 * Math.sin(t * 7.5) : 1;
        const holdDamp = dragging ? (p.counterweightPulse ? 0.22 : 0.14) : 1.0;
        height = Math.max(0.04, height - p.slipRate * pulse * holdDamp * dt);

        const inZone = height >= p.zoneMin && height <= p.zoneMax;
        if (inZone) {
          holdTimer += dt;
          ctx.progress(Math.min(99, 55 + (holdTimer / p.holdSec) * 45));
          if (holdTimer >= p.holdSec) {
            done = true;
            won = true;
            ctx.sound.trumpetFanfare();
            ctx.sound.crowdCheer();
            ctx.juice.mangaFlash(3, ctx.palette.mint);
            ctx.juice.popWord('SHOWTIME!! 🎭', ctx.w * 0.4, ctx.h * 0.45, ctx.palette.yellow, 36);
            ctx.complete(true, 145);
          }
        } else {
          holdTimer = Math.max(0, holdTimer - dt * 1.5);
          ctx.progress(Math.min(55, (height / p.zoneMin) * 55));
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;

        const inZone = !done && height >= p.zoneMin && height <= p.zoneMax;
        const splitX = Math.round(w * 0.72);
        const wallThick = 16;
        const stageX = 12;
        const stageW = splitX - wallThick * 0.5 - stageX;
        const stageCX = stageX + stageW * 0.5;
        const stageFloorTop = h * 0.72;
        const stageApronY = h * 0.88;
        const curtainBottom = h * (0.84 - height * 0.72);

        // 1. FULL CANVAS BASE: DARK BACKSTAGE RIGGING BAY ON RIGHT + THEATER HOUSE SHELL ON LEFT
        g.fillStyle = '#181122';
        g.fillRect(0, 0, w, h);

        // 2. RIGHT 28% — DIM BACKSTAGE TIMBER FLY-GALLERY CUTAWAY!
        const bayX = splitX + wallThick * 0.5;
        const bayW = w - bayX;
        g.save();
        const bayGrad = g.createLinearGradient(bayX, 0, w, h);
        bayGrad.addColorStop(0, '#1B1424');
        bayGrad.addColorStop(0.6, '#261C2E');
        bayGrad.addColorStop(1, '#140F1C');
        g.fillStyle = bayGrad;
        g.fillRect(bayX, 0, bayW, h);

        // Exposed backstage brick & timber stud wall texture
        g.strokeStyle = 'rgba(255, 224, 160, 0.08)';
        g.lineWidth = 2;
        for (let by = 24; by < h; by += 26) {
          g.beginPath();
          g.moveTo(bayX, by);
          g.lineTo(w, by);
          g.stroke();
        }
        // Overhead steel fly-loft I-beam truss
        CINE.drawCutawaySlab(g, bayX, 16, bayW, 20, {
          topColor: '#94A3B8',
          beamColor: '#475569',
          joistColor: '#1E293B',
        });
        // Vertical steel counterweight T-track guide rail
        const rx = bayX + bayW * 0.52;
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 2.5;
        g.fillRect(rx - 6, 36, 12, h - 66);
        g.strokeRect(rx - 6, 36, 12, h - 66);
        // Bottom wooden pin-rail floor deck
        CINE.drawCutawaySlab(g, bayX, h - 30, bayW, 30, {
          topColor: '#9A6338',
          beamColor: '#5B3418',
          joistColor: '#3B1E0C',
        });
        g.restore();

        // 3. LEFT 72% — DEEP SPOTLIGHTED BROADWAY STAGE INTERIOR!
        g.save();
        g.beginPath();
        g.rect(stageX, 0, stageW, stageApronY);
        g.clip();

        // Starry velvet cyclorama backdrop
        const bgGrad = g.createLinearGradient(stageCX, 0, stageCX, stageApronY);
        bgGrad.addColorStop(0, '#231144');
        bgGrad.addColorStop(0.55, '#581E6E');
        bgGrad.addColorStop(1, '#321445');
        g.fillStyle = bgGrad;
        g.fillRect(stageX, 0, stageW, stageApronY);

        // Twinkling stage backdrop stars
        for (let st = 0; st < 14; st++) {
          const sx = stageX + ((st * 67 + 19) % Math.max(1, Math.floor(stageW)));
          const sy = 56 + ((st * 43 + 17) % Math.max(1, Math.floor(h * 0.52)));
          const twinkle = 0.45 + 0.55 * Math.sin(t * 4 + st * 1.7);
          g.fillStyle = `rgba(255, 240, 170, ${twinkle})`;
          g.beginPath();
          g.arc(sx, sy, st % 3 === 0 ? 2.6 : 1.7, 0, Math.PI * 2);
          g.fill();
        }

        // Overhead stage lighting batten bar with glowing PAR cans
        g.fillStyle = '#1E293B';
        g.fillRect(stageX, 46, stageW, 7);
        for (let l = 0; l < 3; l++) {
          const lx = stageX + stageW * (0.22 + l * 0.28);
          g.fillStyle = '#334155';
          g.strokeStyle = INK;
          g.lineWidth = 2;
          g.beginPath();
          g.roundRect(lx - 8, 50, 16, 12, 3);
          g.fill();
          g.stroke();
          g.fillStyle = '#FEF08A';
          g.beginPath();
          g.arc(lx, 62, 5, 0, Math.PI);
          g.fill();
        }

        // Converging 1-point perspective oak stage floorboards!
        CINE.drawPerspectiveFloor(g, {
          x0: stageX - 24,
          x1: stageX + stageW + 24,
          topY: stageFloorTop,
          botY: stageApronY,
          topInset: 26,
          cols: 6,
          rows: 4,
          topColor: '#D48A3B',
          botColor: '#8C4E1B',
          seamColor: 'rgba(28, 14, 8, 0.35)',
        });

        // Radiant Golden Spotlight Cone shining down onto Koko!
        const spotAlpha = 0.24 + Math.min(0.42, height * 0.5);
        const spotGrad = g.createLinearGradient(stageCX, 56, stageCX, stageApronY);
        spotGrad.addColorStop(0, `rgba(255, 245, 165, ${spotAlpha + 0.14})`);
        spotGrad.addColorStop(0.7, `rgba(255, 224, 51, ${spotAlpha})`);
        spotGrad.addColorStop(1, 'rgba(255, 224, 51, 0.06)');
        g.fillStyle = spotGrad;
        g.beginPath();
        g.moveTo(stageCX - 18, 58);
        g.lineTo(stageCX + 18, 58);
        g.lineTo(stageCX + stageW * 0.40, stageApronY);
        g.lineTo(stageCX - stageW * 0.40, stageApronY);
        g.closePath();
        g.fill();

        // Warm glowing spotlight pool on wooden stage
        g.fillStyle = `rgba(255, 240, 130, ${0.30 + Math.min(0.40, height * 0.45)})`;
        g.beginPath();
        g.ellipse(stageCX, h * 0.80, stageW * 0.34, 16, 0, 0, Math.PI * 2);
        g.fill();

        // Diva Koko sparkling in spotlight (firmly planted on stage planks, sticker: false!)
        const kokoY = hoistedFail ? h * 0.22 : h * 0.73;
        if (!hoistedFail) {
          CINE.drawGroundedShadow(g, stageCX, h * 0.81, 44, 10, 0.42);
        }
        ctx.drawPuppet(g, 'cockatoo', hoistedFail ? 'shocked' : won || inZone ? 'hyped' : 'happy', stageCX, kokoY, Math.min(134, w * 0.29), {
          armWave: t * 12,
          rot: hoistedFail ? Math.sin(t * 14) * 0.45 + 0.3 : 0,
          sticker: false,
          speech: hoistedFail ? 'TOO HIGH!!' : won ? 'ENCORE!! 🌹' : undefined,
        });

        // Comedy detail: Stage-Cat Mikan peeking out beneath low velvet curtain!
        if (!done && height < 0.22) {
          CINE.drawGroundedShadow(g, stageX + stageW * 0.22, h * 0.84, 24, 6, 0.35);
          ctx.drawPuppet(g, 'calico', 'panic', stageX + stageW * 0.22, h * 0.79, Math.min(68, w * 0.16), {
            bob: Math.sin(t * 14) * 3,
            sticker: false,
            speech: 'HEAVY!!',
            speechSide: 'right',
          });
        }

        // Rose-petal applause shower on win!
        if (won) {
          for (let rp = 0; rp < 12; rp++) {
            const rxp = stageX + ((rp * 57 + Math.sin(t * 3 + rp) * 18) % stageW);
            const ryp = ((t * 110 + rp * 43) % (h * 0.86));
            g.save();
            g.translate(rxp, ryp);
            g.rotate(t * 4 + rp);
            g.fillStyle = rp % 2 === 0 ? '#FF2E88' : '#FFE033';
            g.strokeStyle = INK;
            g.lineWidth = 2;
            g.beginPath();
            g.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
          }
        }

        // Heavy Pleated Crimson Velvet Grand Curtain rising smoothly with `height`!
        const cH = Math.max(46, curtainBottom);
        g.save();
        const curtGrad = g.createLinearGradient(stageX, 0, stageX + stageW, 0);
        curtGrad.addColorStop(0, '#880E32');
        curtGrad.addColorStop(0.5, '#C81748');
        curtGrad.addColorStop(1, '#7A0D2E');
        g.fillStyle = curtGrad;
        g.fillRect(stageX, 0, stageW, cH);
        // Sculpted velvet drape folds & highlights
        for (let pIdx = 0; pIdx < 6; pIdx++) {
          const px = stageX + (stageW / 6) * pIdx;
          const pw = stageW / 6;
          g.fillStyle = 'rgba(255, 110, 150, 0.16)';
          g.fillRect(px + pw * 0.25, 0, pw * 0.28, cH - 14);
          g.strokeStyle = 'rgba(54, 4, 20, 0.55)';
          g.lineWidth = 3.5;
          g.beginPath();
          g.moveTo(px, 0);
          g.lineTo(px, cH - 12);
          g.stroke();
        }
        // Bottom ornate golden scalloped tassel fringe!
        g.fillStyle = '#FACC15';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.fillRect(stageX, cH - 14, stageW, 14);
        g.strokeRect(stageX, cH - 14, stageW, 14);
        for (let tx = stageX + 8; tx < stageX + stageW - 4; tx += 14) {
          g.beginPath();
          g.moveTo(tx, cH - 14);
          g.lineTo(tx, cH);
          g.stroke();
        }
        g.restore();

        // Diegetic glowing ON-AIR height laser sightline band on stage proscenium!
        const zTop = h * (0.84 - p.zoneMax * 0.72);
        const zBot = h * (0.84 - p.zoneMin * 0.72);
        g.save();
        g.fillStyle = inZone ? 'rgba(46, 232, 158, 0.22)' : 'rgba(255, 224, 51, 0.15)';
        g.fillRect(stageX, zTop, stageW, zBot - zTop);
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = 3.5;
        g.setLineDash([8, 6]);
        g.strokeRect(stageX + 2, zTop, stageW - 4, zBot - zTop);
        g.setLineDash([]);
        // Small brass stage-height markers on left/right inside proscenium
        ctx.scenes.drawCelText(g, inZone ? '★ LOCKING ★' : 'ON-AIR', stageCX, (zTop + zBot) * 0.5, 13, inZone ? ctx.palette.mint : ctx.palette.yellow);
        g.restore();

        if (!done && height > 0.86) {
          ctx.scenes.drawCelText(g, '⚠️ RAFTERS!', stageCX, Math.max(72, zTop - 16), 13, ctx.palette.magenta);
        }
        g.restore();

        // 4. FRONT STAGE APRON + GLOWING FOOTLIGHTS + INTEGRATED HOLD-LOCK PROGRESS RAIL!
        CINE.drawCutawaySlab(g, 0, stageApronY, splitX, h - stageApronY, {
          topColor: '#B46930',
          beamColor: '#4A2410',
          joistColor: '#2B1308',
        });
        g.save();
        for (let b = 0; b < 5; b++) {
          const bx = stageX + stageW * (0.12 + b * 0.19);
          g.fillStyle = '#334155';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(bx, stageApronY + 2, 10, Math.PI, 0);
          g.fill();
          g.stroke();
          g.fillStyle = inZone || won ? '#6EE7B7' : '#FEF08A';
          g.beginPath();
          g.arc(bx, stageApronY - 1, 5, 0, Math.PI * 2);
          g.fill();
        }
        // Diegetic Hold-Lock brass gauge built directly into lower apron front!
        const barW = stageW - 28;
        const barX = stageX + 14;
        const barY = stageApronY + 20;
        g.fillStyle = '#140C1E';
        g.strokeStyle = inZone ? ctx.palette.mint : '#D4AF37';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(barX, barY, barW, 18, 9);
        g.fill();
        g.stroke();
        const lockFrac = won ? 1 : Math.min(1, holdTimer / p.holdSec);
        if (lockFrac > 0.01) {
          g.fillStyle = ctx.palette.mint;
          g.beginPath();
          g.roundRect(barX + 3, barY + 3, (barW - 6) * lockFrac, 12, 6);
          g.fill();
        }
        g.restore();

        // 5. THICK ARCHITECTURAL CUTAWAY PROSCENIUM WALL (LEFT BORDER + CENTER DIVIDER + HEADER ARCH!)
        g.save();
        // Left stage wall frame
        g.fillStyle = '#5B1A2F';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.fillRect(0, 0, stageX, stageApronY);
        g.strokeRect(-2, 0, stageX + 2, stageApronY);
        // Thick center cutaway proscenium pillar splitting Stage & Backstage!
        const wallX = splitX - wallThick * 0.5;
        g.fillStyle = '#47251A';
        g.fillRect(wallX, 0, wallThick, h);
        // Exposed cross-section red bricks & steel tie-bolts inside wall!
        for (let by = 8; by < h; by += 18) {
          g.fillStyle = (Math.floor(by / 18) % 2 === 0) ? '#7C2D12' : '#9A3412';
          g.fillRect(wallX + 2, by, wallThick - 4, 14);
        }
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.strokeRect(wallX, -2, wallThick, h + 4);
        // Brass guide pulley roller bolted right through the proscenium top wall!
        g.fillStyle = '#FACC15';
        g.beginPath();
        g.arc(splitX, 46, 9, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Ornate Gilded Proscenium Header Beam with Physical ON-AIR Marquee Box!
        g.fillStyle = '#6B122E';
        g.fillRect(0, 0, splitX - wallThick * 0.5, 44);
        g.strokeRect(-2, -2, splitX - wallThick * 0.5 + 2, 46);
        g.fillStyle = '#FACC15';
        g.fillRect(0, 38, splitX - wallThick * 0.5, 6);
        // Backlit ON-AIR Studio Sign mounted in proscenium header
        const signW = Math.min(182, stageW * 0.72);
        const signX = stageCX - signW * 0.5;
        const signCol = hoistedFail ? '#EF233C' : inZone || won ? '#10B981' : '#1E1128';
        g.fillStyle = signCol;
        g.strokeStyle = hoistedFail ? '#FCA5A5' : inZone || won ? '#D1FAE5' : '#FACC15';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(signX, 7, signW, 26, 7);
        g.fill();
        g.stroke();
        const signTxt = hoistedFail ? 'TOO HIGH!!' : won ? '★ ON AIR ★' : inZone ? 'HOLD STEADY!' : '● STANDBY';
        ctx.scenes.drawCelText(g, signTxt, stageCX, 20.5, 12.5, hoistedFail || inZone || won ? '#FFFFFF' : '#FDE047');
        g.restore();

        // 6. BACKSTAGE FLY-ROPE, SPOKED BRASS PULLEY, LOCK CLEAT ZONE, SANDBAG & POV GRIP!
        const handleY = h * (0.22 + height * 0.56);
        const ropeZoneTop = h * (0.22 + p.zoneMin * 0.56);
        const ropeZoneBot = h * (0.22 + p.zoneMax * 0.56);
        g.save();
        // Horizontal overhead cable linking stage curtain through wall roller to backstage pulley
        g.strokeStyle = '#E6B86A';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(splitX, 46);
        g.lineTo(rx, 46);
        g.stroke();

        // Glowing Brass Target Lock Cleat Bracket on backstage wall
        const lockH = Math.max(26, ropeZoneBot - ropeZoneTop);
        g.fillStyle = inZone ? 'rgba(46, 232, 158, 0.36)' : 'rgba(255, 224, 51, 0.22)';
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(rx - 30, ropeZoneTop, 60, lockH, 10);
        g.fill();
        g.stroke();

        // Spinning Brass Pulley Wheel!
        g.save();
        g.translate(rx, 48);
        g.rotate(height * 12);
        g.fillStyle = '#E6B86A';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(0, 0, 17, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.lineWidth = 2.5;
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
          g.stroke();
        }
        g.fillStyle = INK;
        g.beginPath();
        g.arc(0, 0, 4, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Thick braided hemp fly-rope with diagonal twist stripes
        g.strokeStyle = INK;
        g.lineWidth = 14;
        g.beginPath();
        g.moveTo(rx, 64);
        g.lineTo(rx, h - 24);
        g.stroke();
        g.strokeStyle = '#E6B86A';
        g.lineWidth = 9;
        g.stroke();
        g.strokeStyle = '#A67232';
        g.lineWidth = 2.5;
        const twistOff = (height * 180) % 14;
        for (let ry = 66 + twistOff; ry < h - 26; ry += 14) {
          g.beginPath();
          g.moveTo(rx - 4, ry - 3);
          g.lineTo(rx + 4, ry + 3);
          g.stroke();
        }

        // Crisp Brass LOCK Cleat Plaque layered cleanly ABOVE rope at top of target bracket!
        g.fillStyle = inZone ? '#065F46' : '#1E1128';
        g.strokeStyle = inZone ? ctx.palette.mint : '#FACC15';
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(rx - 26, ropeZoneTop - 11, 52, 20, 6);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, 'LOCK', rx, ropeZoneTop - 0.5, 10, inZone ? '#6EE7B7' : '#FDE047', 'center');

        // Burlap Sandbag Counterweight (LVL 8+)
        if (p.counterweightPulse) {
          const bagPulse = Math.sin(t * 7.5);
          const bagY = h * (0.72 - height * 0.44);
          const bagX = rx - 24;
          g.fillStyle = bagPulse > 0.35 ? ctx.palette.magenta : '#A67B5B';
          g.strokeStyle = INK;
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(bagX - 13, bagY - 14, 26, 28, [8, 8, 10, 10]);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '100', bagX, bagY + 1, 9.5, ctx.palette.yellow, 'center');
        }

        // Animated downward pull chevrons beneath tassel when below target zone
        if (!done && height < p.zoneMin) {
          for (let c = 0; c < 2; c++) {
            const cyOff = ((t * 48 + c * 22) % 44) + 32;
            g.globalAlpha = Math.max(0.2, 1 - cyOff / 78);
            ctx.scenes.drawCelText(g, '▼', rx, handleY + cyOff, 16, ctx.palette.yellow, 'center');
          }
          g.globalAlpha = 1;
        }

        // Sculpted Velvet & Brass Rope Pull Tassel Grip (zero flat emoji!)
        g.fillStyle = dragging ? ctx.palette.mint : '#FACC15';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(rx - 22, handleY - 22, 44, 44, 13);
        g.fill();
        g.stroke();
        // Ribbed brass grip grooves + bold downward pull chevron
        g.strokeStyle = 'rgba(18, 16, 26, 0.25)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(rx - 12, handleY - 12); g.lineTo(rx + 12, handleY - 12);
        g.moveTo(rx - 12, handleY + 12); g.lineTo(rx + 12, handleY + 12);
        g.stroke();
        g.fillStyle = INK;
        g.beginPath();
        g.moveTo(rx - 10, handleY - 5);
        g.lineTo(rx + 10, handleY - 5);
        g.lineTo(rx, handleY + 9);
        g.closePath();
        g.fill();
        g.restore();

        if (hoistedFail) {
          CINE.drawDangerVignette(g, w, h, 0.65, '255, 46, 136');
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(height >= p.zoneMin && height <= p.zoneMax && !hoistedFail, 0);
        }
      },
      destroy() {},
    };
  },
};
