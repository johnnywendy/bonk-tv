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
  { id: 'pizza', prop: 'pizza', line: 'TONIGHT: FREE ___!!' },
  { id: 'cookie', prop: 'cookie', line: 'BREAKING: GIANT ___!!' },
  { id: 'duck', prop: 'duck', line: 'WEATHER: RAINING ___!!' },
  { id: 'trophy', prop: 'trophy', line: 'AWARD FOR BEST ___!!' },
  { id: 'toast', prop: 'toast', line: 'MAYOR ELECTS A ___!!' },
  { id: 'tomato', prop: 'tomato', line: 'CRITICS THROW A ___!!' },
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
      const picked = shuffled.slice(0, p.cardCount);
      targetCard = picked[Math.floor(rng() * picked.length)];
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
      const sideInset = 36; // Keep cards cleanly inside drawNewsroom vanity bulbs on 390px phones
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
        ctx.juice.popWord('GREAT READ!!', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.mint, 28);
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
        ctx.juice.popWord('"BANANA PANTS?!"', ctx.w * 0.5, ctx.h * 0.48, ctx.palette.magenta, 32);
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
          won ? 'EMMY WINNER!!' : done ? 'LIVE TV BLOOPER!!' : `HOLD UP MATCHING CUE CARD (${cleared}/${p.goal})`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          14
        );

        const sideInset = 36;
        // Alfonso at news desk squinting at teleprompter!
        const alfonsoX = Math.max(sideInset + 48, w * 0.23);
        ctx.drawPuppet(g, 'alpaca', won ? 'smug' : done ? 'shocked' : 'panic', alfonsoX, h * 0.44, Math.min(138, w * 0.28), {
          sx: 1 + (alfonsoSpring.v - 1) * 0.12,
          armWave: t * 8,
          sticker: true,
        });

        // Teleprompter Monitor showing target icon + headline!
        const mx = Math.max(w * 0.41, alfonsoX + 54);
        const mw = Math.min(w - sideInset - mx, 340);
        const my = h * 0.16;
        const mh = h * 0.42;
        g.save();
        g.fillStyle = '#12101A';
        g.strokeStyle = ctx.palette.cyan;
        g.lineWidth = 5;
        g.beginPath();
        g.roundRect(mx, my, mw, mh, 16);
        g.fill();
        g.stroke();
        // Scanline glare strip on teleprompter
        g.fillStyle = 'rgba(29, 233, 233, 0.08)';
        g.fillRect(mx + 6, my + 6, mw - 12, 10);
        if (targetCard) {
          ctx.scenes.drawCelText(g, targetCard.line, mx + mw / 2, my + 28, Math.min(15, mw * 0.068), ctx.palette.yellow);
          ctx.drawProp(g, targetCard.prop, mx + mw / 2, my + mh * 0.62, Math.min(94, mh * 0.54, mw * 0.64), Math.min(94, mh * 0.54, mw * 0.64), Math.sin(t * 5) * 0.08);
        }
        g.restore();

        // Hand-held Backstage Cue Cards along bottom (inset inside vanity bulbs)!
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
          g.fillStyle = ctx.palette.cream;
          g.strokeStyle = p.upsideDown ? ctx.palette.magenta : ctx.palette.ink;
          g.lineWidth = 4;
          g.beginPath();
          g.roundRect(-r.w / 2, -r.h / 2, r.w, r.h, 14);
          g.fill();
          g.stroke();
          // Cue card top clip notch
          g.fillStyle = ctx.palette.cyan;
          g.fillRect(-14, -r.h / 2 + 4, 28, 5);
          const iconSz = Math.min(r.w * 0.68, r.h * 0.68, 72);
          const propRot = p.upsideDown
            ? (r.card.flipped ? Math.PI : 0) + Math.sin(t * 6.5 + r.card.wobblePhase) * 0.55 + t * r.card.spinSpeed * 0.35
            : 0;
          ctx.drawProp(g, r.card.prop, 0, 3, iconSz, iconSz, propRot);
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
