import { DifficultyScaler as DS } from '../engine/difficultyScaler.js';

/**
 * GAME 45: HIT THE GONG! ("WAIT & GONG!")
 * Maestra Bella builds a dramatic orchestral crescendo—wait out her sneaky pauses
 * and SLAM the giant brass gong right on her glowing golden DOWNBEAT!!
 */
const scalingSpec = {
  id: 'orchestra-gong',
  control: 'gong-wait',
  params(lvl) {
    const l = DS.clampLvl(lvl);
    return {
      buildupSec: DS.lerpLvl(l, 1.45, 0.72),
      hasFakePause: l >= 3,
      pauseSec: DS.lerpLvl(l, 0.65, 0.36),
      windowSec: DS.lerpLvl(l, 0.92, 0.34),
      twist: DS.hasTwist(l),
    };
  },
  estimateMinClearTimeSec(lvl) {
    const p = this.params(lvl);
    return p.buildupSec + (p.hasFakePause ? p.pauseSec : 0) + 0.12;
  },
};

export const orchestraGong = {
  id: 'orchestra-gong',
  scalingSpec,
  create(ctx) {
    const p = scalingSpec.params(ctx.difficulty);
    const rng = DS.createRng(ctx.seed);
    let phase = 'crescendo'; // crescendo | pause | downbeat | done
    let timer = p.buildupSec * (0.85 + rng() * 0.25);
    let done = false;
    let won = false;
    let early = false;
    const gongSpring = ctx.spring(1, 320, 10);

    function slamGong() {
      if (done) return;
      done = true;
      gongSpring.impulse(14);
      if (phase === 'downbeat') {
        won = true;
        ctx.sound.gong();
        ctx.sound.trumpetFanfare();
        ctx.juice.mangaFlash(3, ctx.palette.yellow);
        ctx.juice.punch(0, 14, 0.14, 18);
        ctx.juice.ring(ctx.w * 0.62, ctx.h * 0.56, ctx.palette.yellow, 150);
        ctx.juice.popWord('FORTE!! 💥🥁', ctx.w * 0.5, ctx.h * 0.44, ctx.palette.yellow, 40);
        ctx.progress(100);
        ctx.complete(true, Math.round((timer / p.windowSec) * 150));
      } else {
        early = true;
        won = false;
        ctx.sound.bonk();
        ctx.sound.crowdBoo();
        ctx.juice.punch(10, 8, 0.08, 14);
        ctx.juice.popWord(phase === 'pause' ? 'FAKE PAUSE!! 🤣' : 'TOO EARLY!!', ctx.w * 0.5, ctx.h * 0.46, ctx.palette.magenta, 34);
        ctx.complete(false, 0);
      }
    }

    return {
      _debugState: () => ({ phase, timer, done, won }),
      onPointerDown() { slamGong(); },
      onKeyDown(code) { if (code === 'Space' || code === 'Enter') slamGong(); },
      update(dt) {
        gongSpring.step(dt);
        if (done) return;
        timer -= dt;
        if (phase === 'crescendo' && timer <= 0) {
          if (p.hasFakePause && rng() < 0.78) {
            phase = 'pause';
            timer = p.pauseSec;
            ctx.sound.tick(false);
            ctx.juice.popWord('...HOLD IT...', ctx.w * 0.3, ctx.h * 0.34, ctx.palette.cyan, 28);
          } else {
            phase = 'downbeat';
            timer = p.windowSec;
            ctx.sound.drumroll();
          }
        } else if (phase === 'pause' && timer <= 0) {
          phase = 'downbeat';
          timer = p.windowSec;
          ctx.sound.pop(1.5);
        } else if (phase === 'downbeat') {
          ctx.progress(Math.min(95, 55 + (1 - timer / p.windowSec) * 40));
          if (timer <= 0) {
            done = true;
            won = false;
            ctx.sound.fail();
            ctx.juice.popWord('MISSED FINALE!!', ctx.w * 0.5, ctx.h * 0.5, ctx.palette.magenta, 32);
            ctx.complete(false, 0);
          }
        }
      },
      render(g, w, h, t) {
        ctx.w = w;
        ctx.h = h;
        ctx.scenes.drawOrchestraPit(g, w, h, t);

        const isCue = phase === 'downbeat' && !done;
        ctx.scenes.drawComicPill(
          g,
          won ? 'BRAAVOOO!! ENCORE!!' : done ? (early ? 'RUINED THE SYMPHONY!' : 'TOO SLOW!!') : isCue ? '🥁 SLAM THE GONG NOW!! 🥁' : phase === 'pause' ? '🤫 DRAMATIC PAUSE... WAIT!' : 'WATCH MAESTRA BELLA’S BATON...',
          w * 0.5,
          28,
          isCue || won ? ctx.palette.mint : phase === 'pause' ? ctx.palette.cyan : ctx.palette.yellow,
          ctx.palette.ink,
          14
        );

        // Maestra Bella dramatically conducting on left!
        const batonRot = isCue ? 0.65 : phase === 'pause' ? -1.1 : -0.6 + Math.sin(t * 7) * 0.4;
        ctx.drawPuppet(g, 'hippo', won ? 'hyped' : done ? 'shocked' : isCue ? 'hyped' : 'smug', w * 0.28, h * 0.58, Math.min(156, w * 0.34), {
          armWave: isCue ? t * 20 : phase === 'pause' ? 0 : t * 8,
          rot: batonRot * 0.14,
          speech: isCue ? 'FORTE!!' : phase === 'pause' ? 'SHHH...' : 'WAIT...',
        });

        // Giant Ornate Brass Symphony Gong on right!
        const gs = gongSpring.v;
        const gx = w * 0.68;
        const gy = h * 0.56;
        g.save();
        g.strokeStyle = '#6B2D20';
        g.lineWidth = 10;
        g.strokeRect(gx - 84, gy - 88, 168, 160);
        g.restore();
        if (isCue) {
          g.save();
          g.strokeStyle = ctx.palette.mint;
          g.lineWidth = 7;
          g.beginPath();
          g.arc(gx, gy, 82 + Math.sin(t * 22) * 8, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
        ctx.drawProp(g, 'gong', gx, gy, 148 * (1 + (gs - 1) * 0.14), 148 * (1 - (gs - 1) * 0.12), Math.sin(t * 12) * (won ? 0.14 : 0.02));
      },
      onTimeout() {
        if (!done) {
          done = true;
          ctx.complete(false, 0);
        }
      },
      destroy() {},
    };
  },
};
