import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';
import { CINE } from '../art/cinematography.js';

/**
 * GAME 31: CUE CARD PANIC! ("PICK CUE CARD!")
 * Perspective: First-Person Cue-Card Assistant POV peering past the Studio Camera #1 matte-box
 * & glowing glass teleprompter hood across the newsroom desk at Alfonso while fanning foam-core cue cards!
 * LVL 8-10 Twist: Cards flip upside-down & rotate wildly!
 */
const scalingSpec = {
  id: 'cue-card-flip',
  control: 'card-pick',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]),
      cardCount: l >= 4 ? 4 : 3,
      upsideDown: l >= 8,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.28;
  },
};

const CUE_POOL = [
  { id: 'pizza', prop: 'pizza', lines: ['TONIGHT: FREE ___!!', 'SCIENTISTS MARRY A ___!!'] },
  { id: 'cookie', prop: 'cookie', lines: ['BREAKING: GIANT ___!!', 'STOCKS PAID IN ___!!'] },
  { id: 'duck', prop: 'duck', lines: ['WEATHER: RAINING ___!!', 'BOSS REPLACED BY ___!!'] },
  { id: 'trophy', prop: 'trophy', lines: ['AWARD FOR BEST ___!!', 'MUSEUM STEALS A ___!!'] },
  { id: 'toast', prop: 'toast', lines: ['MAYOR ELECTS A ___!!', 'ALIENS DEMAND ___!!'] },
  { id: 'tomato', prop: 'tomato', lines: ['CRITICS THROW A ___!!', 'CHEFS FEAR THE ___!!'] },
];

export const cueCardFlip = {
  id: 'cue-card-flip',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let cleared = 0;
    let done = false;
    let won = false;
    let lockoutT = 0;
    let cards = [];
    let targetCard = null;
    const alfonsoSpring = ctx.spring(1, 320, 12);

    function shufflePool(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function nextRound() {
      const shuffled = shufflePool(CUE_POOL);
      const picked = shuffled.slice(0, p.cardCount).map((item) => ({
        id: item.id,
        prop: item.prop,
        line: item.lines[Math.floor(rng() * item.lines.length)],
        isBananaTrap: false,
      }));
      targetCard = picked[Math.floor(rng() * picked.length)];
      if (ctx.difficulty >= 7) {
        const trap = picked.find((c) => c.id !== targetCard.id);
        if (trap) {
          trap.isBananaTrap = true;
        }
      }
      cards = picked.map((item, idx) => ({
        ...item,
        idx,
        flipped: p.upsideDown && rng() < 0.65,
        wobblePhase: rng() * Math.PI * 2,
        wobbleDir: rng() > 0.5 ? 1 : -1,
        spinSpeed: p.upsideDown ? (1.6 + rng() * 1.6) * (rng() > 0.5 ? 1 : -1) : 0,
      }));
    }
    nextRound();

    function getCardRects(w, h) {
      const sideInset = w < 440 ? 18 : 36;
      const gap = Math.max(8, Math.min(12, w * 0.024));
      const usableW = Math.max(120, w - sideInset * 2);
      const cw = (usableW - gap * (cards.length - 1)) / cards.length;
      const ch = Math.min(128, h * 0.26);
      const cy = h - ch - 24;
      return cards.map((c, i) => ({
        card: c,
        x: sideInset + i * (cw + gap),
        y: cy,
        w: cw,
        h: ch,
      }));
    }

    function pickCard(card) {
      if (done || lockoutT > 0) return;
      alfonsoSpring.impulse(8);
      if (card.id === targetCard.id) {
        cleared++;
        lockoutT = 0.14;
        ctx.sound.combo(cleared * 2);
        ctx.sound.bark('alpaca', true);
        ctx.juice.hitstop(0.03);
        ctx.juice.punch(0, -6, 0.05, 7);
        ctx.juice.popWord(cleared === p.goal ? 'EMMY READ!! 🏆' : 'GREAT READ!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.mint, 28);
        ctx.progress((cleared / p.goal) * 100);
        if (cleared >= p.goal) {
          done = true;
          won = true;
          ctx.sound.airhorn();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, 145);
        } else {
          nextRound();
        }
      } else {
        done = true;
        won = false;
        ctx.sound.bonk();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('🍌👖 "BANANA PANTS?!"', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 32);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ targetCard, rects: getCardRects(ctx.w, ctx.h), cleared, goal: p.goal, lockoutT, done, won }),
      onPointerDown(x, y) {
        if (done || lockoutT > 0) return;
        for (const r of getCardRects(ctx.w, ctx.h)) {
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            pickCard(r.card);
            return;
          }
        }
      },
      onKeyDown(code) {
        if (done || lockoutT > 0) return;
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (code in map && cards[map[code]]) pickCard(cards[map[code]]);
      },
      update(dt) {
        alfonsoSpring.step(dt);
        if (lockoutT > 0) lockoutT = Math.max(0, lockoutT - dt);
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        const INK = ctx.palette.ink;

        // 1. LIVE CHANNEL 88 NEWSROOM STUDIO BACKDROP (SKYLINE WINDOWS + STUDIO LIGHTING TRUSS!)
        g.save();
        const wallGrad = g.createLinearGradient(0, 0, 0, h * 0.65);
        wallGrad.addColorStop(0, '#0F172A');
        wallGrad.addColorStop(0.55, '#1E2952');
        wallGrad.addColorStop(1, '#151B38');
        g.fillStyle = wallGrad;
        g.fillRect(0, 0, w, h);

        // Tall studio backdrop window showing twilight city skyline behind anchor desk
        const winY = 46;
        const winH = h * 0.42;
        const skyGrad = g.createLinearGradient(0, winY, 0, winY + winH);
        skyGrad.addColorStop(0, '#1D184A');
        skyGrad.addColorStop(0.65, '#3B2878');
        skyGrad.addColorStop(1, '#6D2E76');
        g.fillStyle = skyGrad;
        g.fillRect(16, winY, w - 32, winH);
        // Distant lit city towers
        for (let i = 0; i < 9; i++) {
          const bx = 20 + i * ((w - 40) / 9);
          const bh = 38 + ((i * 29) % 66);
          g.fillStyle = '#151332';
          g.fillRect(bx, winY + winH - bh, (w - 40) / 9 - 3, bh);
          g.fillStyle = 'rgba(253, 224, 71, 0.45)';
          for (let wy = winY + winH - bh + 8; wy < winY + winH - 10; wy += 12) {
            g.fillRect(bx + 5, wy, 5, 6);
            g.fillRect(bx + 14, wy, 5, 6);
          }
        }
        // Studio window mullions & backlit CH 88 NEWS globe emblem
        g.strokeStyle = '#0F172A';
        g.lineWidth = 4;
        g.strokeRect(16, winY, w - 32, winH);
        const glX = w * 0.24;
        const glY = winY + winH * 0.40;
        g.fillStyle = 'rgba(30, 58, 138, 0.35)';
        g.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(glX, glY, 42, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.beginPath();
        g.ellipse(glX, glY, 20, 42, 0, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.moveTo(glX - 42, glY);
        g.lineTo(glX + 42, glY);
        g.stroke();
        ctx.scenes.drawCelText(g, '88', glX, glY + 1, 20, 'rgba(253, 224, 71, 0.8)', 'center');

        // Overhead studio catwalk lighting truss + PAR-can fixtures + warm keylight beams
        g.fillStyle = '#1E293B';
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.fillRect(0, 0, w, 34);
        g.strokeRect(-2, -2, w + 4, 36);
        for (let s = 0; s < 3; s++) {
          const lx = w * (0.18 + s * 0.32);
          const beam = g.createLinearGradient(lx, 34, lx, h * 0.65);
          beam.addColorStop(0, 'rgba(255, 248, 200, 0.18)');
          beam.addColorStop(1, 'rgba(255, 248, 200, 0)');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(lx - 14, 34);
          g.lineTo(lx + 14, 34);
          g.lineTo(lx + 72, h * 0.65);
          g.lineTo(lx - 72, h * 0.65);
          g.closePath();
          g.fill();
          // Studio PAR-can housing
          g.fillStyle = '#334155';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(lx - 11, 22, 22, 16, 4);
          g.fill();
          g.stroke();
          g.fillStyle = '#FEF08A';
          g.beginPath();
          g.arc(lx, 37, 6, 0, Math.PI);
          g.fill();
        }
        g.restore();

        // 2. GLOSSY STUDIO FLOOR RECEDING BEHIND FOREGROUND CUE-CARD STATION
        const floorY = h * 0.56;
        g.fillStyle = '#141B30';
        g.fillRect(0, floorY, w, h - floorY);
        CINE.drawPerspectiveFloor(g, {
          x0: -60,
          x1: w + 60,
          topY: floorY,
          botY: h + 10,
          topInset: 48,
          cols: 6,
          rows: 4,
          topColor: '#253256',
          botColor: '#13192D',
          seamColor: 'rgba(56, 189, 248, 0.14)',
        });

        // 3. ALFONSO SEATED BEHIND 3D CURVED NEWSROOM ANCHOR DESK (LEFT MIDGROUND!)
        const alfonsoX = w * 0.24;
        const deskY = h * 0.50;
        ctx.drawPuppet(g, 'alpaca', won ? 'smug' : done ? 'shocked' : 'panic', alfonsoX, deskY - 22, Math.min(126, w * 0.29), {
          sx: 1 + (alfonsoSpring.v - 1) * 0.12,
          armWave: t * 8,
          sticker: false,
        });

        // Curved Glass & Mahogany News Desk layered IN FRONT of Alfonso's waist!
        g.save();
        const deskW = Math.min(200, w * 0.54);
        const deskX0 = Math.max(8, alfonsoX - deskW * 0.44);
        const dGrad = g.createLinearGradient(deskX0, deskY, deskX0 + deskW, deskY + 62);
        dGrad.addColorStop(0, '#1E3A8A');
        dGrad.addColorStop(0.5, '#2563EB');
        dGrad.addColorStop(1, '#1E40AF');
        g.fillStyle = dGrad;
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.roundRect(deskX0, deskY + 8, deskW, 56, [8, 18, 12, 12]);
        g.fill();
        g.stroke();
        g.fillStyle = '#0F172A';
        g.fillRect(deskX0 + 8, deskY + 34, deskW - 16, 18);
        g.fillStyle = '#38BDF8';
        g.fillRect(deskX0 + 8, deskY + 31, deskW - 16, 3);
        ctx.scenes.drawCelText(g, 'CH 88 LIVE', deskX0 + deskW * 0.5, deskY + 43.5, 10, '#FDE047', 'center');
        g.fillStyle = '#93C5FD';
        g.beginPath();
        g.roundRect(deskX0 - 6, deskY, deskW + 12, 12, 6);
        g.fill();
        g.stroke();
        g.fillStyle = '#FFE033';
        g.beginPath();
        g.roundRect(deskX0 + 18, deskY - 12, 14, 14, 3);
        g.fill();
        g.stroke();
        g.strokeStyle = '#E2E8F0';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(alfonsoX + 26, deskY);
        g.lineTo(alfonsoX + 18, deskY - 20);
        g.stroke();
        g.restore();

        // 4. STUDIO CAMERA #1 MATTE-BOX + GLOWING GLASS TELEPROMPTER HOOD (UPPER-RIGHT!)
        const mx = Math.max(w * 0.42, alfonsoX + 54);
        const mw = Math.max(150, w - 14 - mx);
        const my = 56;
        const mh = h * 0.45;
        g.save();
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.fillRect(mx + mw * 0.44, my + mh - 2, 24, h * 0.25);
        g.strokeRect(mx + mw * 0.44, my + mh - 2, 24, h * 0.25);
        g.fillStyle = '#1E293B';
        g.beginPath();
        g.moveTo(mx, my + 8);
        g.lineTo(mx - 12, my + 24);
        g.lineTo(mx - 12, my + mh - 20);
        g.lineTo(mx, my + mh - 8);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#0F1320';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(mx, my, mw, mh, 14);
        g.fill();
        g.stroke();
        g.fillStyle = '#111827';
        g.strokeStyle = done && !won ? ctx.palette.magenta : '#38BDF8';
        g.lineWidth = 3;
        g.beginPath();
        g.roundRect(mx + 8, my + 8, mw - 16, mh - 16, 9);
        g.fill();
        g.stroke();

        // Top-mounted Glowing Red Broadcast Tally Light & Diegetic Progress Pips on Camera Housing!
        const tallyLit = won || Math.sin(t * 10) > -0.2;
        g.fillStyle = '#1E293B';
        g.strokeStyle = INK;
        g.lineWidth = 3.5;
        g.beginPath();
        g.roundRect(mx + 10, my - 26, mw - 20, 26, [8, 8, 2, 2]);
        g.fill();
        g.stroke();
        g.fillStyle = won ? ctx.palette.mint : tallyLit ? '#EF4444' : '#7F1D1D';
        g.beginPath();
        g.arc(mx + 26, my - 13, 6.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        const pipGap = Math.min(18, (mw - 68) / Math.max(1, p.goal));
        for (let i = 0; i < p.goal; i++) {
          const lit = i < cleared;
          g.fillStyle = lit ? ctx.palette.mint : '#0F172A';
          g.strokeStyle = lit ? '#FFFFFF' : '#64748B';
          g.lineWidth = 1.8;
          g.beginPath();
          g.arc(mx + 48 + i * pipGap, my - 13, 5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }

        // Script text + giant dashed target icon inside glass teleprompter (FIXED center align & rot=0!)
        if (done && !won) {
          ctx.scenes.drawCelText(g, 'BANANA PANTS!!', mx + mw * 0.5, my + mh * 0.54, Math.min(15, mw * 0.085), ctx.palette.yellow, 'center', 0, mw - 24);
        } else if (targetCard) {
          // Crisp teleprompter script header bar
          g.fillStyle = 'rgba(56, 189, 248, 0.14)';
          g.fillRect(mx + 12, my + 16, mw - 24, 34);
          ctx.scenes.drawCelText(g, targetCard.line, mx + mw * 0.5, my + 34, Math.min(12.5, mw * 0.068), '#FEF08A', 'center', 0, mw - 26);
          const slotSz = Math.min(104, mh * 0.52, mw * 0.68);
          g.strokeStyle = 'rgba(253, 224, 71, 0.78)';
          g.lineWidth = 2.5;
          g.setLineDash([6, 5]);
          g.beginPath();
          g.roundRect(mx + mw * 0.5 - slotSz * 0.5, my + mh * 0.65 - slotSz * 0.5, slotSz, slotSz, 12);
          g.stroke();
          g.setLineDash([]);
          ctx.drawProp(g, targetCard.prop, mx + mw * 0.5, my + mh * 0.65, slotSz * 0.88, slotSz * 0.88, Math.sin(t * 5) * 0.08);
        }
        // Subtle diagonal beamsplitter glass sheen
        g.fillStyle = 'rgba(255, 255, 255, 0.08)';
        g.beginPath();
        g.moveTo(mx + 12, my + 12);
        g.lineTo(mx + mw * 0.58, my + 12);
        g.lineTo(mx + 12, my + mh * 0.45);
        g.closePath();
        g.fill();
        g.restore();

        // 5. FOREGROUND POV FANNED FOAM-CORE CUE CARDS + GRIPPING ASSISTANT SLEEVES!
        const rects = getCardRects(w, h);
        g.save();
        g.fillStyle = '#334155';
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.fillRect(-4, h - 22, w + 8, 28);
        g.strokeRect(-4, h - 22, w + 8, 28);
        g.restore();

        for (let idx = 0; idx < rects.length; idx++) {
          const r = rects[idx];
          const fanTilt = (idx - (rects.length - 1) * 0.5) * 0.045;
          const cardTilt = p.upsideDown
            ? fanTilt + Math.sin(t * 5.2 + r.card.wobblePhase) * 0.18 * r.card.wobbleDir
            : fanTilt + Math.sin(t * 2.5 + r.card.idx) * 0.015;
          const cardBob = p.upsideDown ? Math.cos(t * 4.4 + r.card.wobblePhase) * 4 : Math.abs(idx - (rects.length - 1) * 0.5) * 4;

          g.save();
          g.translate(r.x + r.w * 0.5, r.y + r.h * 0.5 + cardBob);
          g.rotate(cardTilt);
          if (lockoutT > 0) g.globalAlpha = 0.85;

          g.fillStyle = '#94A3B8';
          g.strokeStyle = INK;
          g.lineWidth = 3.5;
          g.beginPath();
          g.roundRect(-r.w * 0.5 + 4, -r.h * 0.5 + 5, r.w, r.h, 11);
          g.fill();
          g.stroke();

          g.fillStyle = r.card.isBananaTrap ? '#FEF08A' : '#FFFDF5';
          g.strokeStyle = r.card.isBananaTrap ? '#EF4444' : p.upsideDown ? ctx.palette.magenta : INK;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(-r.w * 0.5, -r.h * 0.5, r.w, r.h, 11);
          g.fill();
          g.stroke();

          g.fillStyle = r.card.isBananaTrap ? '#EF4444' : '#334155';
          g.strokeStyle = INK;
          g.lineWidth = 2.5;
          g.beginPath();
          g.roundRect(-14, -r.h * 0.5 - 5, 28, 12, 3);
          g.fill();
          g.stroke();

          g.strokeStyle = r.card.isBananaTrap ? 'rgba(239,68,68,0.4)' : 'rgba(56,189,248,0.45)';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(-r.w * 0.42, -r.h * 0.5 + 16);
          g.lineTo(r.w * 0.42, -r.h * 0.5 + 16);
          g.stroke();

          if (r.card.isBananaTrap) {
            ctx.drawProp(g, 'bananaPeel', 0, -2, Math.min(54, r.w * 0.62), Math.min(48, r.h * 0.54), -0.15);
            g.strokeStyle = 'rgba(239, 68, 68, 0.85)';
            g.lineWidth = 4.5;
            g.beginPath();
            g.moveTo(-r.w * 0.3, -r.h * 0.24); g.lineTo(r.w * 0.3, r.h * 0.20);
            g.moveTo(r.w * 0.3, -r.h * 0.24); g.lineTo(-r.w * 0.3, r.h * 0.20);
            g.stroke();
            ctx.scenes.drawCelText(g, 'TRAP!', 0, r.h * 0.34, 11, '#EF4444', 'center');
          } else {
            const iconSz = Math.min(r.w * 0.68, r.h * 0.64, 72);
            const propRot = p.upsideDown
              ? (r.card.flipped ? Math.PI : 0) + Math.sin(t * 6.5 + r.card.wobblePhase) * 0.55 + t * r.card.spinSpeed * 0.35
              : 0;
            ctx.drawProp(g, r.card.prop, 0, 5, iconSz, iconSz, propRot);
          }
          g.restore();
        }

        // Foreground POV cue-card assistant gloves gripping the bottom corners of the deck!
        CINE.drawPOVGlove(g, 20, h - 10, {
          scale: 0.66,
          rot: 0.42,
          pose: 'grab',
          gloveColor: '#FFFDF7',
          cuffColor: '#38BDF8',
          sleeveColor: '#1E293B',
        });
        CINE.drawPOVGlove(g, w - 20, h - 10, {
          scale: 0.66,
          rot: -0.42,
          pose: 'grab',
          gloveColor: '#FFFDF7',
          cuffColor: '#38BDF8',
          sleeveColor: '#1E293B',
        });

        if (done && !won) {
          CINE.drawDangerVignette(g, w, h, 0.65, '255, 46, 136');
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
