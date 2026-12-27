import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 30: RAISE THE CURTAIN! ("PULL & LOCK!")
 * Pull the weighted velvet backstage curtain rope down smoothly into the glowing ON-AIR zone
 * and hold it steady! Don't drop it on Mikan or yank Koko into the rafters!
 * LVL 8-10 Twist: Slipping counterweight pulls back harder!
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
        ctx.juice.popWord('HOISTED KOKO!!', ctx.w * 0.5, ctx.h * 0.35, ctx.palette.magenta, 34);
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
          // Pulling rope DOWN OR dragging curtain UP both smoothly raise the curtain!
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
        // Damp slipRate while player actively holds/drags so "HOLD IT STEADY" is honest!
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
            ctx.juice.popWord('SHOWTIME!! 🎭', ctx.w * 0.5, ctx.h * 0.45, ctx.palette.yellow, 38);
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
        ctx.scenes.drawTheaterBalcony(g, w, h, t);

        const inZone = !done && height >= p.zoneMin && height <= p.zoneMax;
        const stageX = w * 0.08;
        const stageW = w * 0.68;
        const stageCX = stageX + stageW * 0.5;
        const curtainBottom = h * (0.84 - height * 0.72);

        // Bright Golden Spotlighted Stage revealed behind the rising curtain!
        g.save();
        g.beginPath();
        g.rect(stageX, 0, stageW, h * 0.88);
        g.clip();

        // Warm lit theater stage backdrop
        const bgGrad = g.createLinearGradient(stageCX, 0, stageCX, h * 0.88);
        bgGrad.addColorStop(0, '#3D1E5E');
        bgGrad.addColorStop(0.68, '#6B2F7A');
        bgGrad.addColorStop(1, '#4C2152');
        g.fillStyle = bgGrad;
        g.fillRect(stageX, 0, stageW, h * 0.88);

        // Polished golden stage floorboards
        const floorTop = h * 0.74;
        const floorGrad = g.createLinearGradient(stageCX, floorTop, stageCX, h * 0.88);
        floorGrad.addColorStop(0, '#D48A3B');
        floorGrad.addColorStop(1, '#8C4E1B');
        g.fillStyle = floorGrad;
        g.fillRect(stageX, floorTop, stageW, h * 0.14);
        g.strokeStyle = '#63330E';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(stageX, floorTop);
        g.lineTo(stageX + stageW, floorTop);
        g.stroke();

        // Radiant Golden Spotlight Cone shining down onto Koko!
        const spotAlpha = 0.25 + Math.min(0.45, height * 0.55);
        const spotGrad = g.createLinearGradient(stageCX, h * 0.05, stageCX, h * 0.84);
        spotGrad.addColorStop(0, `rgba(255, 240, 140, ${spotAlpha + 0.15})`);
        spotGrad.addColorStop(0.7, `rgba(255, 224, 51, ${spotAlpha})`);
        spotGrad.addColorStop(1, 'rgba(255, 224, 51, 0.08)');
        g.fillStyle = spotGrad;
        g.beginPath();
        g.moveTo(stageCX - 26, 0);
        g.lineTo(stageCX + 26, 0);
        g.lineTo(stageCX + stageW * 0.38, h * 0.84);
        g.lineTo(stageCX - stageW * 0.38, h * 0.84);
        g.closePath();
        g.fill();

        // Bright golden spotlight floor pool
        g.fillStyle = `rgba(255, 240, 130, ${0.32 + Math.min(0.42, height * 0.48)})`;
        g.beginPath();
        g.ellipse(stageCX, h * 0.80, stageW * 0.34, 18, 0, 0, Math.PI * 2);
        g.fill();

        // Warm glowing footlight bulbs along stage edge
        for (let b = 0; b < 5; b++) {
          const bx = stageX + stageW * (0.12 + b * 0.19);
          g.fillStyle = '#FFF3A8';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(bx, h * 0.86, 6, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Diva Koko sparkling in the golden spotlight behind the rising curtain!
        const kokoY = hoistedFail ? h * 0.22 : h * 0.67;
        ctx.drawPuppet(g, 'cockatoo', hoistedFail ? 'shocked' : won || inZone ? 'hyped' : 'happy', stageCX, kokoY, Math.min(142, w * 0.3), {
          armWave: t * 12,
          rot: hoistedFail ? Math.sin(t * 14) * 0.45 + 0.3 : 0,
          sticker: true,
          speech: hoistedFail ? 'TOO HIGH!!' : won ? 'ENCORE!! 🌹' : undefined,
        });

        // Comedy detail: Stage-Cat Mikan peeking out if the velvet curtain is still squashing the floor!
        if (!done && height < 0.22) {
          ctx.drawPuppet(g, 'calico', 'panic', stageX + stageW * 0.22, h * 0.80, Math.min(72, w * 0.16), {
            bob: Math.sin(t * 14) * 3,
            sticker: true,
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
            g.strokeStyle = ctx.palette.ink;
            g.lineWidth = 2;
            g.beginPath();
            g.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
          }
        }
        g.restore();

        // Stage Curtain bottom edge rises with `height`!
        const cH = Math.max(26, curtainBottom);
        g.save();
        g.fillStyle = '#B81642';
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.fillRect(stageX, 0, stageW, cH);
        // Subtle vertical velvet pleats
        g.strokeStyle = 'rgba(72, 6, 26, 0.45)';
        g.lineWidth = 4;
        for (let pIdx = 1; pIdx < 6; pIdx++) {
          const px = stageX + (stageW / 6) * pIdx;
          g.beginPath();
          g.moveTo(px, 0);
          g.lineTo(px, cH - 12);
          g.stroke();
        }
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 5;
        g.strokeRect(stageX, 0, stageW, cH);
        // Golden fringe along bottom of curtain
        g.fillStyle = ctx.palette.yellow;
        g.fillRect(stageX, cH - 12, stageW, 12);
        g.restore();

        // Target ON-AIR height zone band on stage!
        const zTop = h * (0.84 - p.zoneMax * 0.72);
        const zBot = h * (0.84 - p.zoneMin * 0.72);
        g.save();
        g.fillStyle = inZone ? 'rgba(46, 232, 158, 0.26)' : 'rgba(255, 224, 51, 0.2)';
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = 4;
        g.setLineDash([8, 6]);
        g.fillRect(stageX, zTop, stageW, zBot - zTop);
        g.strokeRect(stageX, zTop, stageW, zBot - zTop);
        g.setLineDash([]);
        ctx.scenes.drawCelText(g, inZone ? '✨ LOCKING ON-AIR ✨' : 'ON-AIR ZONE', stageCX, (zTop + zBot) / 2, 15, inZone ? ctx.palette.mint : ctx.palette.yellow);
        g.restore();

        // Danger rafters warning line when close to hoisting Koko!
        if (!done && height > 0.86) {
          ctx.scenes.drawCelText(g, '⚠️ TOO HIGH! ⚠️', stageCX, Math.max(66, zTop - 16), 14, ctx.palette.magenta);
        }

        // Right-side Backstage Rope, Spinning Brass Pulley, Matching Rope Target Bracket & Sandbag!
        const rx = w * 0.85;
        const handleY = h * (0.22 + height * 0.56);
        const ropeZoneTop = h * (0.22 + p.zoneMin * 0.56);
        const ropeZoneBot = h * (0.22 + p.zoneMax * 0.56);
        g.save();

        // Matching Green/Gold Target Lock Bracket directly on the rope track so pull distance is 100% self-explanatory!
        g.fillStyle = inZone ? 'rgba(46, 232, 158, 0.34)' : 'rgba(255, 224, 51, 0.24)';
        g.strokeStyle = inZone ? ctx.palette.mint : ctx.palette.yellow;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(rx - 30, ropeZoneTop, 60, Math.max(24, ropeZoneBot - ropeZoneTop), 10);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, 'STOP', rx, (ropeZoneTop + ropeZoneBot) / 2, 10, inZone ? ctx.palette.mint : ctx.palette.yellow);

        // Spinning Brass Pulley Wheel with rotating spokes!
        g.save();
        g.translate(rx, 48);
        g.rotate(height * 12);
        g.fillStyle = '#E6B86A';
        g.strokeStyle = ctx.palette.ink;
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
        g.fillStyle = ctx.palette.ink;
        g.beginPath();
        g.arc(0, 0, 4, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Thick braided hemp rope
        g.strokeStyle = '#E6B86A';
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(rx, 64);
        g.lineTo(rx, h * 0.9);
        g.stroke();
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 3;
        g.stroke();

        // Burlap Sandbag Counterweight tucked cleanly left of rope on narrow phones!
        if (p.counterweightPulse) {
          const bagPulse = Math.sin(t * 7.5);
          const bagY = h * (0.72 - height * 0.44);
          const bagX = w < 440 ? rx - 30 : rx + 28;
          g.fillStyle = bagPulse > 0.35 ? ctx.palette.magenta : '#A67B5B';
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(bagX - 15, bagY - 15, 30, 30, [10, 10, 12, 12]);
          g.fill();
          g.stroke();
          ctx.scenes.drawCelText(g, '100', bagX, bagY + 2, 10, ctx.palette.yellow);
        }

        // Animated downward pull chevrons underneath tassel when curtain is still below zone!
        if (!done && height < p.zoneMin) {
          for (let c = 0; c < 2; c++) {
            const cyOff = ((t * 48 + c * 22) % 44) + 28;
            g.globalAlpha = Math.max(0.2, 1 - cyOff / 76);
            ctx.scenes.drawCelText(g, '▼', rx, handleY + cyOff, 16, ctx.palette.yellow);
          }
          g.globalAlpha = 1;
        }

        // Glowing Rope Grip Tassel (with cartoon white stagehand glove gripping when dragged!)
        g.fillStyle = dragging ? ctx.palette.mint : ctx.palette.yellow;
        g.strokeStyle = ctx.palette.ink;
        g.lineWidth = 4.5;
        g.beginPath();
        g.roundRect(rx - 26, handleY - 22, 52, 44, 14);
        g.fill();
        g.stroke();
        ctx.scenes.drawCelText(g, dragging ? '✊' : '▼', rx, handleY + 1, 22, ctx.palette.ink);
        g.restore();

        // Hold lock meter
        if (inZone && !won) {
          const bw = Math.min(240, w * 0.5);
          g.fillStyle = ctx.palette.plum950;
          g.strokeStyle = ctx.palette.ink;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(w * 0.5 - bw / 2, h - 32, bw, 18, 9);
          g.fill();
          g.stroke();
          g.fillStyle = ctx.palette.mint;
          g.beginPath();
          g.roundRect(w * 0.5 - bw / 2 + 3, h - 29, (bw - 6) * (holdTimer / p.holdSec), 12, 6);
          g.fill();
        }

        // Draw top instruction comic pill LAST so the velvet curtain NEVER hides it!
        ctx.scenes.drawComicPill(
          g,
          hoistedFail
            ? 'DIVA IN THE RAFTERS!!'
            : won
            ? 'CURTAIN LOCKED!!'
            : inZone
            ? '⭐ HOLD IT STEADY!! ⭐'
            : 'PULL ROPE DOWN INTO TARGET ▼',
          w * 0.5,
          28,
          hoistedFail ? ctx.palette.magenta : inZone || won ? ctx.palette.mint : ctx.palette.yellow,
          hoistedFail ? ctx.palette.cream : ctx.palette.ink,
          13
        );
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
