import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 50: RINGING PHONES! ("ANSWER PLEDGES!")
 * 6 retro studio telethon phones ring wildly!
 * Tap ringing GOLD donor phones (📞) to bank pledges — IGNORE buzzing prank callers (😈)!
 */
const scalingSpec = {
  id: 'telethon-phones',
  control: 'phone-pick',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      goal: DS.stepLvl(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7]),
      ringDur: DS.lerpLvl(l, 1.55, 0.72),
      prankCount: l >= 7 ? 2 : l >= 3 ? 1 : 0,
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    return scalingSpec.params(lvl).goal * 0.24;
  },
};

export const telethonPhones = {
  id: 'telethon-phones',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    const phones = Array.from({ length: 6 }, (_, i) => ({
      id: i,
      state: 'idle', // idle | donor | prank
      timer: 0,
      spring: ctx.spring(1, 320, 12),
    }));
    let answered = 0;
    let done = false;
    let won = false;

    function assignRings() {
      phones.forEach((ph) => { ph.state = 'idle'; ph.timer = 0; });
      const idxs = [0, 1, 2, 3, 4, 5].sort(() => rng() - 0.5);
      phones[idxs[0]].state = 'donor';
      phones[idxs[0]].timer = p.ringDur;
      for (let k = 0; k < p.prankCount; k++) {
        phones[idxs[1 + k]].state = 'prank';
        phones[idxs[1 + k]].timer = p.ringDur;
      }
      ctx.sound.phoneRing();
    }
    assignRings();

    function phonePos(i, w, h) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      return {
        x: w * (0.2 + col * 0.3),
        y: h * (row === 0 ? 0.38 : 0.70),
      };
    }

    function tapPhone(idx) {
      if (done || !phones[idx]) return;
      const ph = phones[idx];
      ph.spring.impulse(9);
      if (ph.state === 'donor') {
        answered++;
        ctx.sound.combo(answered * 2);
        const pos = phonePos(idx, ctx.w, ctx.h);
        ctx.juice.burst(pos.x, pos.y, { count: 12, shape: 'star', colors: [ctx.palette.yellow, ctx.palette.mint], speed: 240, size: 11 });
        ctx.juice.popWord('+$1000!! 📞', pos.x, pos.y - 26, ctx.palette.mint, 26);
        ctx.progress((answered / p.goal) * 100);
        if (answered >= p.goal) {
          done = true;
          won = true;
          ctx.sound.trumpetFanfare();
          ctx.juice.mangaFlash(3, ctx.palette.yellow);
          ctx.complete(true, 145);
        } else {
          assignRings();
        }
      } else if (ph.state === 'prank') {
        done = true;
        won = false;
        ctx.sound.wrongHorn();
        ctx.juice.mangaFlash(2, ctx.palette.magenta);
        ctx.juice.popWord('PRANK CALL!! 😈', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      } else {
        ctx.sound.bonk();
      }
    }

    return {
      _debugState: () => ({ phones: phones.map((ph, i) => ({ ...ph, ...phonePos(i, ctx.w, ctx.h) })), answered, goal: p.goal, done, won }),
      onPointerDown(x, y) {
        if (done) return;
        for (let i = 0; i < 6; i++) {
          const pos = phonePos(i, ctx.w, ctx.h);
          if (Math.hypot(x - pos.x, y - pos.y) < 68) {
            tapPhone(i);
            return;
          }
        }
      },
      onKeyDown(code) {
        const map = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 };
        if (code in map) tapPhone(map[code]);
      },
      update(dt) {
        for (const ph of phones) ph.spring.step(dt);
        if (done) return;
        const donor = phones.find((ph) => ph.state === 'donor');
        if (donor) {
          donor.timer -= dt;
          if (donor.timer <= 0) assignRings();
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawVarietyStudio(g, w, h, t, { fever: won });

        ctx.scenes.drawComicPill(
          g,
          won ? 'TELETHON FUNDED!!' : done ? 'PRANKED ON LIVE TV!!' : `PLEDGES: ${answered}/${p.goal} (TAP 📞, SKIP 😈)`,
          w * 0.5,
          28,
          won ? ctx.palette.mint : done ? ctx.palette.magenta : ctx.palette.yellow,
          done && !won ? ctx.palette.cream : ctx.palette.ink,
          13
        );

        for (let i = 0; i < 6; i++) {
          const ph = phones[i];
          const pos = phonePos(i, w, h);
          const ringShake = ph.state !== 'idle' ? Math.sin(t * 48) * 6 : 0;
          const sp = ph.spring.v;

          g.save();
          g.translate(pos.x + ringShake, pos.y);
          g.scale(1 + (sp - 1) * 0.12, 1 - (sp - 1) * 0.1);
          if (ph.state === 'donor') {
            g.fillStyle = 'rgba(255, 224, 51, 0.35)';
            g.beginPath(); g.arc(0, 0, 56 + Math.sin(t * 16) * 5, 0, Math.PI * 2); g.fill();
          } else if (ph.state === 'prank') {
            g.fillStyle = 'rgba(255, 46, 136, 0.38)';
            g.beginPath(); g.arc(0, 0, 54, 0, Math.PI * 2); g.fill();
          }
          ctx.drawProp(g, 'retroPhone', 0, 0, 96, 82, ringShake * 0.02);
          if (ph.state === 'donor') ctx.scenes.drawCelText(g, '📞 RING!!', 0, -48, 15, ctx.palette.yellow);
          if (ph.state === 'prank') ctx.scenes.drawCelText(g, '😈 PRANK!', 0, -48, 15, ctx.palette.magenta);
          g.restore();
        }
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(answered >= p.goal, 0);
        }
      },
      destroy() {},
    };
  },
};
