import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 31: CUE CARD PANIC! ("PICK CUE CARD!")
 * Alfonso is mid-sentence on live TV! Tap the matching illustrated cue card
 * before he accidentally reads "BANANA PANTS" on Channel 88!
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
      // LVL 7+: Turn one non-target card into a hilarious BANANA PANTS sabotage cue card!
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
      const sideInset = 36;
      const gap = Math.max(8, Math.min(12, w * 0.024));
      const usableW = Math.max(120, w - sideInset * 2);
      const cw = (usableW - gap * (cards.length - 1)) / cards.length;
      const ch = Math.min(124, h * 0.27);
      const cy = h - ch - 14;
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
        ctx.scenes.drawNewsroom(g, w, h, t);

        ctx.scenes.drawComicPill(
          g,
          won ? 'EMMY WINNER!! 🏆' : done ? 'LIVE BLOOPER: "BANANA PANTS"!! 🍌' : `CUE CARD (${cleared}/${p.goal})`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const sideInset = w < 440 ? 14 : 36;
        const alfonsoX = Math.max(sideInset + 46, w * 0.21);
        ctx.drawPuppet(g, 'alpaca', won ? 'smug' : done ? 'shocked' : 'panic', alfonsoX, h * 0.44, Math.min(134, w * 0.27), {
          sx: 1 + (alfonsoSpring.v - 1) * 0.12,
          armWave: t * 8,
          sticker: true,
        });

        const mx = Math.max(w * 0.39, alfonsoX + 52);
        const mw = Math.min(w - sideInset - mx, 340);
        const my = h * 0.15;
        const mh = h * 0.43;
        g.save();
        g.fillStyle = '#12101A';
        g.strokeStyle = done && !won ? ctx.palette.magenta : ctx.palette.cyan;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(mx, my, mw, mh, 16);
        g.fill();
        g.stroke();
        // Blinking red ON-AIR strip at top of teleprompter!
        g.fillStyle = Math.sin(t * 10) > 0 ? '#EF4444' : '#7F1D1D';
        g.fillRect(mx + 8, my + 8, 62, 16);
        ctx.scenes.drawCelText(g, '● ON AIR', mx + 39, my + 16, 9.5, '#FFFFFF');
        if (done && !won) {
          ctx.scenes.drawCelText(g, 'BANANA PANTS!!', mx + mw / 2, my + mh * 0.54, Math.min(17, mw * 0.08), ctx.palette.yellow, ctx.palette.ink, mw - 18);
        } else if (targetCard) {
          ctx.scenes.drawCelText(g, targetCard.line, mx + mw / 2, my + 38, Math.min(13.5, mw * 0.062), ctx.palette.yellow, ctx.palette.ink, mw - 16);
          // Dashed yellow "MATCH THIS CARD" slot frame inside teleprompter!
          const slotSz = Math.min(96, mh * 0.54, mw * 0.64);
          g.strokeStyle = 'rgba(255, 224, 51, 0.55)';
          g.lineWidth = 2.5;
          g.setLineDash([6, 5]);
          g.beginPath();
          g.roundRect(mx + mw / 2 - slotSz / 2, my + mh * 0.66 - slotSz / 2, slotSz, slotSz, 12);
          g.stroke();
          g.setLineDash([]);
          ctx.drawProp(g, targetCard.prop, mx + mw / 2, my + mh * 0.66, slotSz * 0.88, slotSz * 0.88, Math.sin(t * 5) * 0.08);
        }
        g.restore();

        for (const r of getCardRects(w, h)) {
          g.save();
          const cardTilt = p.upsideDown
            ? Math.sin(t * 5.2 + r.card.wobblePhase) * 0.18 * r.card.wobbleDir
            : Math.sin(t * 2.5 + r.card.idx) * 0.02;
          const cardBob = p.upsideDown ? Math.cos(t * 4.4 + r.card.wobblePhase) * 4 : 0;
          g.translate(r.x + r.w / 2, r.y + r.h / 2 + cardBob);
          g.rotate(cardTilt);
          if (lockoutT > 0) g.globalAlpha = 0.85;
          g.fillStyle = ctx.palette.ink;
          g.beginPath();
          g.roundRect(-r.w / 2 + 4, -r.h / 2 + 4, r.w, r.h, 14);
          g.fill();
          g.fillStyle = r.card.isBananaTrap ? '#FEF08A' : ctx.palette.cream;
          g.strokeStyle = r.card.isBananaTrap ? '#EF4444' : p.upsideDown ? ctx.palette.magenta : ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h, 14);
          g.fill();
          g.stroke();
          g.fillStyle = r.card.isBananaTrap ? '#EF4444' : ctx.palette.cyan;
          g.fillRect(-14, -r.h / 2 + 4, 28, 5);
          if (r.card.isBananaTrap) {
            ctx.drawProp(g, 'bananaPeel', 0, -4, Math.min(54, r.w * 0.62), Math.min(48, r.h * 0.56), -0.15);
            // Bold red hazard X over trap card so players spot it in 0.1s!
            g.strokeStyle = 'rgba(239, 68, 68, 0.82)';
            g.lineWidth = 4.5;
            g.beginPath();
            g.moveTo(-r.w * 0.3, -r.h * 0.25); g.lineTo(r.w * 0.3, r.h * 0.22);
            g.moveTo(r.w * 0.3, -r.h * 0.25); g.lineTo(-r.w * 0.3, r.h * 0.22);
            g.stroke();
            ctx.scenes.drawCelText(g, 'TRAP!', 0, r.h * 0.33, 11, '#EF4444');
          } else {
            const iconSz = Math.min(r.w * 0.68, r.h * 0.68, 72);
            const propRot = p.upsideDown
              ? (r.card.flipped ? Math.PI : 0) + Math.sin(t * 6.5 + r.card.wobblePhase) * 0.55 + t * r.card.spinSpeed * 0.35
              : 0;
            ctx.drawProp(g, r.card.prop, 0, 3, iconSz, iconSz, propRot);
          }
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
