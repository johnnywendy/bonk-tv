#!/usr/bin/env node
/**
 * BONK TV!! v4 — Automated 60-Game × 10-Level Scaling, Solvability & Challenge Harness
 * Verifies:
 *  1. Catalog/Registry/Cast/Tier parity (60 games, 52 standard + 8 bosses, 16 cast × 6 expressions, 10 levels)
 *  2. All 600 runs (60 games × LVL 1..10): valid scalingSpec, zero runtime errors in create/update/render/onTimeout
 *  3. Mathematical Solvability: skilled-human simulation CLEARS all 60 games at LVL 1, LVL 5, and LVL 10!
 *  4. Non-Trivial Challenge: zero-input FAILS all 60 games at LVL 5 & LVL 10; mindless spam FAILS exploitable games!
 *  5. Responsive Viewport Parity: mobile (375×520) AND desktop (1280×720) both clear key physics games!
 */
import assert from 'assert';
import { createRequire } from 'module';
import { GAME_REGISTRY } from '../public/js/games/registry.js';
import { CAST_ROSTER } from '../public/js/art/castData.js';
import { renderCastSVG } from '../public/js/art/castIllustrator.js';
import { PALETTE, COMIC_SFX_WORDS } from '../public/js/art/palette.js';
import { SCENES } from '../public/js/art/sceneBackdrops.js';
import { JuiceEngine, createSpring } from '../public/js/engine/juice.js';
import { DifficultyScaler as DS } from '../public/js/engine/difficultyScaler.js';

const require = createRequire(import.meta.url);
const CONFIG = require('../server/config.js');
const { MICROGAMES, STANDARD_GAMES, BOSS_GAMES } = require('../server/microgameCatalog.js');
const { ALL_PARTY_GAMES } = require('../server/partyGameCatalog.js');

// Stub Canvas 2D Context for headless deterministic rendering tests
function createMockCanvas2D(w, h) {
  const noop = () => {};
  const gradStub = { addColorStop: noop };
  return {
    canvas: { width: w, height: h },
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop,
    clearRect: noop, fillRect: noop, strokeRect: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    quadraticCurveTo: noop, bezierCurveTo: noop, arc: noop, ellipse: noop,
    roundRect: noop, rect: noop, clip: noop, fill: noop, stroke: noop,
    setLineDash: noop, drawImage: noop, fillText: noop, strokeText: noop,
    measureText: (txt) => ({ width: String(txt || '').length * 10 }),
    createLinearGradient: () => gradStub,
    createRadialGradient: () => gradStub,
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt',
    lineJoin: 'miter', globalAlpha: 1, font: '16px sans-serif',
    textAlign: 'left', textBaseline: 'alphabetic', lineDashOffset: 0,
  };
}

// Stub SoundEngine (silent in headless Node)
const noopSound = new Proxy({}, { get: () => () => {} });

function createSimEnv(meta, lvl, { w = 760, h = 480, seed = 42 } = {}) {
  const durationSec = DS.computeDurationSec(meta.baseDurationMs, lvl, meta.isBoss, meta.control);
  const juice = new JuiceEngine();
  let completed = false;
  let passed = false;
  let bonusPts = 0;

  const ctx = {
    w, h,
    durationSec,
    difficulty: lvl,
    ds: DS,
    seed,
    mode: 'vs',
    meta,
    palette: PALETTE,
    words: COMIC_SFX_WORDS,
    scenes: SCENES,
    juice,
    sound: noopSound,
    spring: createSpring,
    drawPuppet: () => {},
    drawSpeech: () => {},
    drawProp: () => {},
    myCastId: 'alpaca',
    otherCastIds: ['capybara', 'shiba', 'owl'],
    progress: () => {},
    complete: (won, bonus = 0) => {
      if (completed) return;
      completed = true;
      passed = Boolean(won);
      bonusPts = bonus;
    },
  };

  const mod = GAME_REGISTRY[meta.id];
  const inst = mod.create(ctx);
  const g = createMockCanvas2D(w, h);
  return {
    inst, ctx, g, durationSec,
    get completed() { return completed; },
    get passed() { return passed; },
    get bonus() { return bonusPts; },
  };
}

// Realistic Skilled-Human Bot Policy for all 60 games!
function driveSkilledHuman(id, env, stepIdx, t, dt) {
  const { inst, ctx } = env;
  const s = inst._debugState?.() || {};
  const w = ctx.w;
  const h = ctx.h;

  switch (id) {
    case 'alpaca-trim': {
      const target = (s.puffs || []).find((p) => !p.shaved);
      if (target && stepIdx % 2 === 0) inst.onPointerDown?.(target.nx * w, target.ny * h);
      return;
    }
    case 'sushi-slap': {
      if (s.inZone) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'octopus-spin': {
      const ten = (s.tentacles || []).find((x) => !x.freed);
      if (ten && stepIdx % 5 === 0) inst.onKeyDown?.('Space');
      return;
    }
    case 'frog-choir': {
      const f = (s.frogs || []).find((x) => x.seqNum === s.nextNum);
      if (f && stepIdx % 4 === 0) inst.onKeyDown?.('Space');
      return;
    }
    case 'scoop-tower': {
      // Intuitive broom balance: slide cone UNDER the lean!
      const desiredX = Math.max(w * 0.14, Math.min(w * 0.86, w * 0.5 + (s.angle * 0.85 + s.angVel * 0.25) * w * 0.48));
      inst.onPointerDown?.(desiredX, h * 0.7);
      inst.onPointerMove?.(desiredX, h * 0.7, 0, 0, true);
      return;
    }
    case 'burrito-defuse': {
      if (s.inZone) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'bear-sneak': {
      if (s.bearState === 'sleep' || (s.bearState === 'warn' && stepIdx % 2 === 0)) {
        inst.onPointerDown?.(w * 0.5, h * 0.5);
      } else {
        inst.onPointerUp?.(w * 0.5, h * 0.5);
      }
      return;
    }
    case 'granny-cart': {
      const dangerLanes = new Set((s.hazards || []).filter((hz) => hz.depth > 0.35 && hz.depth < 1.05).map((hz) => hz.lane));
      if (dangerLanes.has(s.lane)) {
        const safe = [0, 1, 2].find((l) => !dangerLanes.has(l));
        if (safe !== undefined) inst.onPointerDown?.(safe === 0 ? w * 0.2 : safe === 2 ? w * 0.8 : w * 0.5, h * 0.7);
      }
      return;
    }
    case 'capybara-spa': {
      if (!s.dropping && Math.abs(s.swingX - s.headX) < 16) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'raccoon-magic': {
      if (s.phase === 'pick') {
        const winner = (s.hats || []).find((ht) => ht.hasBunny);
        if (winner) inst.onPointerDown?.(winner.x, winner.y);
      }
      return;
    }
    case 'toast-catch': {
      const next = (s.toasts || []).find((ts) => !ts.burnt);
      if (next) {
        inst.onPointerDown?.(next.landingX || next.x, h * 0.7);
        inst.onPointerMove?.(next.landingX || next.x, h * 0.7, 0, 0, true);
      }
      return;
    }
    case 'pigeon-mail': {
      if (stepIdx % 2 === 0 && s.mailCount === 0) {
        // Lead Pidge cleanly using flight time (avoiding cloud ray intersection)!
        const sy = h * 0.84;
        const flightT = Math.hypot(s.pidgeX - w * 0.5, s.pidgeY - sy) / Math.max(400, s.shotSpeed || 900);
        const leadX = Math.max(w * 0.16, Math.min(w * 0.84, s.pidgeX + (s.pidgeVx || 0) * flightT));
        const blocked = (s.clouds || []).some((c) => Math.abs(c.x - (w * 0.5 + leadX) * 0.5) < 52);
        if (!blocked) inst.onPointerDown?.(leadX, s.pidgeY);
      }
      return;
    }
    case 'balloon-popstar': {
      if (s.size < s.zoneMin + 0.04 && stepIdx % 4 === 0) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'noodle-tug': {
      if (s.braceState !== 'brace' && stepIdx % 4 === 0) inst.onPointerDown?.(s.nextSide === 'left' ? w * 0.2 : w * 0.8, h * 0.8);
      return;
    }
    case 'chameleon-hide': {
      const target = (s.buckets || []).find((b) => b.idx === s.targetIdx);
      if (target && stepIdx % 4 === 0) inst.onPointerDown?.(target.x + target.w / 2, target.y + target.h / 2);
      return;
    }
    case 'dj-hamster': {
      if (stepIdx % 3 === 0) inst.onKeyDown?.(s.reqDir > 0 ? 'ArrowRight' : 'ArrowLeft');
      return;
    }
    case 'pizza-spin': {
      if (s.inZone) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'photo-bomb': {
      if (s.phase === 'flash') inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'laser-limbo': {
      const near = (s.lasers || []).find((lz) => !lz.passed && lz.x - s.heroX < 95 && lz.x - s.heroX > -10);
      if (near) {
        if (near.type === 'low' && s.stance !== 'jump') inst.onPointerDown?.(w * 0.5, h * 0.2);
        if (near.type === 'high' && s.stance !== 'duck') inst.onPointerDown?.(w * 0.5, h * 0.85);
      }
      return;
    }
    case 'pinata-whack': {
      if (s.inZone && stepIdx % 4 === 0) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'sushi-memory': {
      if (s.phase === 'input' && stepIdx % 4 === 0) {
        const want = s.seq?.[s.inputIdx];
        const tile = (s.tiles || []).find((tl) => tl.idx === want);
        if (tile) inst.onPointerDown?.(tile.x + tile.w / 2, tile.y + tile.h / 2);
      }
      return;
    }
    case 'ghost-flashlight': {
      const gh = (s.ghosts || []).find((g) => !g.zapped);
      if (gh) inst.onPointerMove?.(gh.nx * w, gh.ny * h, 0, 0, true);
      return;
    }
    case 'traffic-stop': {
      if (s.current && stepIdx % 4 === 0) {
        inst.onPointerDown?.(s.current.correct === 'stop' ? w * 0.2 : w * 0.8, h * 0.8);
      }
      return;
    }
    case 'claw-machine': {
      if (s.phase === 'aim') {
        const aimX = s.leadPlushX ?? s.plushX;
        inst.onPointerDown?.(aimX, h * 0.3);
        inst.onPointerMove?.(aimX, h * 0.3, 0, 0, true);
        if (Math.abs(s.clawX - aimX) < 12) {
          inst.onPointerDown?.(s.dropBtn.x + s.dropBtn.w / 2, s.dropBtn.y + s.dropBtn.h / 2);
        }
      }
      return;
    }
    case 'boss-octo-wash': {
      if (stepIdx % 3 === 0) {
        if (s.phase === 1) {
          const su = (s.suds || []).find((x) => !x.popped);
          if (su) inst.onPointerDown?.(su.nx * w, su.ny * h);
        } else if (s.phase === 2) {
          const tn = (s.tentacles || []).find((x) => !x.freed);
          if (tn) inst.onPointerDown?.(tn.tx, tn.ty);
        } else inst.onPointerDown?.(w * 0.5, h * 0.8);
      }
      return;
    }
    case 'boss-sneeze-zilla': {
      if (s.phase === 1) {
        const f = (s.falling || [])[0];
        if (f) { inst.onPointerDown?.(f.x, h * 0.7); inst.onPointerMove?.(f.x, h * 0.7, 0, 0, true); }
      } else if (s.phase === 2 && stepIdx % 3 === 0) {
        inst.onPointerDown?.(w * 0.5, h * 0.5);
      } else if (s.phase === 3 && !s.cherryDrop && Math.abs(s.cherryX - w * 0.5) < 18) {
        inst.onPointerDown?.(w * 0.5, h * 0.5);
      }
      return;
    }
    case 'boss-ratings-finale': {
      if (stepIdx % 3 === 0) {
        if (s.phase === 1) {
          const gr = (s.gremlins || []).find((x) => x.alive);
          if (gr) inst.onPointerDown?.(gr.nx * w, gr.ny * h);
        } else inst.onPointerDown?.(w * 0.5, h * 0.8);
      }
      return;
    }
    case 'boss-kaiju-studio': {
      if (s.phase === 1) {
        const bad = new Set((s.mics || []).filter((m) => m.y > h * 0.35).map((m) => m.lane));
        if (bad.has(s.lane)) {
          const safe = [0, 1, 2].find((l) => !bad.has(l));
          if (safe !== undefined) inst.onPointerDown?.(safe === 0 ? w * 0.2 : safe === 2 ? w * 0.8 : w * 0.5, h * 0.8);
        }
      } else if (s.phase === 2 && stepIdx % 3 === 0) {
        const cl = (s.clappers || [])[0];
        if (cl) inst.onPointerDown?.(cl.x, cl.y);
      } else if (s.phase === 3 && stepIdx % 3 === 0) {
        inst.onPointerDown?.(w * 0.5, h * 0.8);
      }
      return;
    }
    case 'heckler-mute': {
      const target = (s.bubbles || []).find((b) => !b.isHeart);
      if (target && stepIdx % 3 === 0) inst.onPointerDown?.(target.x, target.y);
      return;
    }
    case 'curtain-rope': {
      const targetMid = (s.zoneMin + s.zoneMax) * 0.5;
      if (s.height < targetMid - 0.02 && stepIdx % 3 === 0) inst.onKeyDown?.('ArrowDown');
      return;
    }
    case 'cue-card-flip': {
      const r = (s.rects || []).find((x) => x.card.id === s.targetCard?.id);
      if (r && stepIdx % 4 === 0) inst.onPointerDown?.(r.x + r.w / 2, r.y + r.h / 2);
      return;
    }
    case 'prop-catch-backstage': {
      const near = (s.hazards || []).find((hz) => !hz.passed && hz.x - s.heroX < 95 && hz.x - s.heroX > -10);
      if (near) {
        if (near.kind === 'crate' && s.pose !== 'jump') inst.onPointerDown?.(w * 0.5, h * 0.2);
        if (near.kind === 'boom' && s.pose !== 'duck') inst.onPointerDown?.(w * 0.5, h * 0.85);
      }
      return;
    }
    case 'spotlight-follow': {
      inst.onPointerMove?.(s.divaX, s.divaY, 0, 0, true);
      return;
    }
    case 'dressing-room-knock': {
      const nextIdx = (s.beatStates || []).findIndex((st) => st === 'pending');
      if (nextIdx >= 0 && Math.abs(s.elapsed - s.beatTimes[nextIdx]) < s.windowSec * 0.5) {
        inst.onPointerDown?.(w * 0.5, h * 0.5);
      }
      return;
    }
    case 'trapdoor-save': {
      for (const tr of s.traps || []) {
        const near = (s.walkers || []).find((wk) => tr.nx - wk.xFrac > -0.02 && tr.nx - wk.xFrac < 0.14);
        if (near) {
          const wantOpen = near.isGremlin;
          if (tr.open !== wantOpen) inst.onPointerDown?.(tr.id === 0 ? w * 0.25 : w * 0.75, h * 0.7);
        }
      }
      return;
    }
    case 'stunt-cannon': {
      if (!s.fired && s.aligned) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'plate-spinner': {
      if (stepIdx % 4 === 0 && (s.plates || []).length) {
        let low = s.plates[0];
        for (const pl of s.plates) if (pl.spin < low.spin) low = pl;
        if (low.spin < 0.75) inst.onPointerDown?.(low.nx * w, h * 0.5);
      }
      return;
    }
    case 'unicycle-wire': {
      const wantRight = s.tilt < -0.02;
      inst.onPointerDown?.(wantRight ? w * 0.8 : w * 0.2, h * 0.5);
      return;
    }
    case 'beaker-mix': {
      const want = s.formula?.[s.step];
      const r = (s.rects || []).find((x) => x.cIdx === want);
      if (r && stepIdx % 4 === 0) inst.onPointerDown?.(r.x + r.w / 2, r.y + r.h / 2);
      return;
    }
    case 'tesla-zap': {
      const wire = (s.wires || []).find((x) => !x.connected);
      if (wire && stepIdx % 5 === 0) {
        inst.onPointerDown?.(wire.leftPos.x, wire.leftPos.y);
        inst.onPointerDown?.(wire.rightPos.x, wire.rightPos.y);
      }
      return;
    }
    case 'shrink-ray': {
      if (s.inZone) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'spring-shoes': {
      const st = (s.stars || []).find((x) => !x.got);
      if (st) { inst.onPointerDown?.(st.nx * w, h * 0.5); inst.onPointerMove?.(st.nx * w, h * 0.5, 0, 0, true); }
      return;
    }
    case 'flying-meatballs': {
      const mb = (s.items || []).find((x) => !x.isBomb);
      if (mb && stepIdx % 3 === 0) inst.onPointerDown?.(mb.x, mb.y);
      return;
    }
    case 'soup-season': {
      if (s.flavor < s.zoneMin + 0.04 && stepIdx % 4 === 0) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'orchestra-gong': {
      if (s.phase === 'downbeat') inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'animal-drums': {
      const d = s.drums?.[s.litIdx];
      if (d && stepIdx % 3 === 0) inst.onPointerDown?.(d.x, d.y);
      return;
    }
    case 'alpacas-in-orbit': {
      const bad = new Set((s.hazards || []).filter((hz) => hz.xFrac > 0.14 && hz.xFrac < 0.65).map((hz) => hz.lane));
      if (bad.has(s.lane)) {
        const safe = [0, 1, 2].find((l) => !bad.has(l));
        if (safe !== undefined) inst.onPointerDown?.(w * 0.5, safe === 0 ? h * 0.2 : safe === 2 ? h * 0.85 : h * 0.52);
      }
      return;
    }
    case 'alien-translator': {
      if (s.sneezeActive && s.blessRect && stepIdx % 3 === 0) {
        inst.onPointerDown?.(s.blessRect.x + s.blessRect.w / 2, s.blessRect.y + s.blessRect.h / 2);
        return;
      }
      const want = s.seq?.[s.idx];
      const r = (s.rects || []).find((x) => x.gIdx === want);
      if (r && stepIdx % 4 === 0) inst.onPointerDown?.(r.x + r.w / 2, r.y + r.h / 2);
      return;
    }
    case 'vaudeville-hook': {
      if (s.act && stepIdx % 4 === 0) inst.onPointerDown?.(s.act.isBad ? w * 0.2 : w * 0.8, h * 0.8);
      return;
    }
    case 'telethon-phones': {
      const donor = (s.phones || []).find((ph) => ph.state === 'donor');
      if (donor && stepIdx % 4 === 0) inst.onPointerDown?.(donor.x, donor.y);
      return;
    }
    case 'vet-bandaid': {
      const sp = (s.spots || []).find((x) => !x.fixed);
      if (sp && stepIdx % 4 === 0) inst.onPointerDown?.(sp.x, sp.y);
      return;
    }
    case 'boomerang-fish': {
      if (s.state === 'ready' && stepIdx % 3 === 0) inst.onPointerDown?.(w * 0.5, h * 0.5);
      else if (s.inCatchWindow) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'chorus-line': {
      if (s.isMyTurn && !s.kickedThisPass) inst.onPointerDown?.(w * 0.5, h * 0.5);
      return;
    }
    case 'pie-catapult': {
      const hk = (s.slots || []).find((sl) => sl.kind === 'heckler');
      if (hk && stepIdx % 4 === 0) inst.onPointerDown?.(hk.x, hk.y);
      return;
    }
    case 'static-antenna': {
      inst.onPointerDown?.(s.targetPos * w, h * 0.8);
      inst.onPointerMove?.(s.targetPos * w, h * 0.8, 0, 0, true);
      return;
    }
    case 'rubber-chicken': {
      const nt = (s.notes || []).find((n) => !n.hit && Math.abs(n.yFrac - s.strikeFrac) <= s.hitWindowFrac * 0.7);
      if (nt) inst.onPointerDown?.(w * (0.125 + nt.lane * 0.25), h * 0.8);
      return;
    }
    case 'boss-balcony-roast': {
      if (s.phase === 1 && stepIdx % 3 === 0) {
        const ins = (s.insults || [])[0];
        if (ins) inst.onPointerDown?.(ins.x, ins.y);
      } else if (s.phase === 2) {
        const bad = new Set((s.drops || []).filter((d) => d.y > h * 0.35).map((d) => d.lane));
        if (bad.has(s.lane)) {
          const safe = [0, 1, 2].find((l) => !bad.has(l));
          if (safe !== undefined) inst.onPointerDown?.(safe === 0 ? w * 0.2 : safe === 2 ? w * 0.8 : w * 0.5, h * 0.8);
        }
      } else if (s.phase === 3 && stepIdx % 3 === 0) {
        inst.onPointerDown?.(w * 0.5, h * 0.8);
      }
      return;
    }
    case 'boss-stunt-spectacular': {
      if (s.phase === 1 && s.ringOffset <= 0.35 && stepIdx % 4 === 0) inst.onPointerDown?.(w * 0.5, h * 0.5);
      else if (s.phase === 2) {
        const bad = new Set((s.chickens || []).filter((c) => c.y > h * 0.3).map((c) => c.lane));
        if (bad.has(s.lane)) {
          const safe = [0, 1, 2].find((l) => !bad.has(l));
          if (safe !== undefined) inst.onPointerDown?.(safe === 0 ? w * 0.2 : safe === 2 ? w * 0.8 : w * 0.5, h * 0.8);
        }
      } else if (s.phase === 3 && Math.abs(s.chuteXFrac - 0.5) <= s.chuteTol * 0.8) {
        inst.onPointerDown?.(w * 0.5, h * 0.5);
      }
      return;
    }
    case 'boss-muppet-labs': {
      if (s.phase === 1 && stepIdx % 3 === 0) {
        const c = (s.coils || []).find((x) => !x.fixed);
        if (c) inst.onPointerDown?.(c.nx * w, c.ny * h);
      } else if (s.phase === 2 && stepIdx % 3 === 0) {
        const bl = (s.blobs || []).find((x) => !x.zapped);
        if (bl) inst.onPointerDown?.(bl.x, bl.y);
      } else if (s.phase === 3 && Math.abs(s.dialVal - 0.5) <= s.dialTol * 0.8) {
        inst.onPointerDown?.(w * 0.5, h * 0.5);
      }
      return;
    }
    case 'boss-grand-orchestra': {
      if (s.phase === 1 && stepIdx % 3 === 0) {
        const sec = (s.sections || []).find((x) => x.seq === s.nextSeq);
        if (sec) inst.onPointerDown?.(sec.nx * w, h * 0.62);
      } else if (s.phase === 2 && stepIdx % 3 === 0) {
        const st = (s.sticks || []).find((x) => !x.caught);
        if (st) inst.onPointerDown?.(st.x, st.y);
      } else if (s.phase === 3 && s.gongPulse <= s.gongTol * 0.8 && stepIdx % 4 === 0) {
        inst.onPointerDown?.(w * 0.5, h * 0.5);
      }
      return;
    }
  }
}

function simulateRun(meta, lvl, mode = 'human', opts = {}) {
  const env = createSimEnv(meta, lvl, opts);
  const dt = 1 / 60;
  // Pre-roll render check
  env.inst.render?.(env.g, env.ctx.w, env.ctx.h, 0.25);

  const steps = Math.ceil(env.durationSec / dt);
  for (let i = 0; i < steps; i++) {
    const t = i * dt;
    if (env.completed) break;
    if (mode === 'human') {
      driveSkilledHuman(meta.id, env, i, t, dt);
    } else if (mode === 'spam') {
      if (i % 2 === 0) {
        env.inst.onPointerDown?.(env.ctx.w * 0.5, env.ctx.h * 0.5);
        env.inst.onPointerMove?.(env.ctx.w * 0.5 + (i % 4 === 0 ? 18 : -18), env.ctx.h * 0.5, i % 4 === 0 ? 18 : -18, 0, true);
      }
    }
    env.inst.update?.(dt, t, env.ctx.w, env.ctx.h);
    if (i % 15 === 0) env.inst.render?.(env.g, env.ctx.w, env.ctx.h, t);
  }
  if (!env.completed) env.inst.onTimeout?.();
  env.inst.destroy?.();
  return { passed: env.passed, completed: env.completed, durationSec: env.durationSec };
}

// =========================================================================
// EXECUTE TEST SUITE
// =========================================================================
console.log('🎬 BONK TV!! v4 — MICRO-BLITZ 60 × 10-LEVEL AUTOMATED TEST SUITE\n');

// 1. Structural & Parity Checks
assert.strictEqual(MICROGAMES.length, 60, `Expected 60 Micro-Blitz stages, got ${MICROGAMES.length}`);
assert.strictEqual(STANDARD_GAMES.length, 52, `Expected 52 standard stages, got ${STANDARD_GAMES.length}`);
assert.strictEqual(BOSS_GAMES.length, 8, `Expected 8 boss stages, got ${BOSS_GAMES.length}`);
assert.strictEqual(ALL_PARTY_GAMES.length, 20, `Expected 20 curated party games, got ${ALL_PARTY_GAMES.length}`);
assert.strictEqual(CONFIG.CAST_IDS.length, 16, `Expected 16 cast IDs, got ${CONFIG.CAST_IDS.length}`);
assert.strictEqual(CAST_ROSTER.length, 16, `Expected 16 CAST_ROSTER entries, got ${CAST_ROSTER.length}`);
assert.strictEqual(CONFIG.SPEED_TIERS.length, 10, `Expected 10 SPEED_TIERS, got ${CONFIG.SPEED_TIERS.length}`);

for (let i = 1; i < CONFIG.SPEED_TIERS.length; i++) {
  assert(CONFIG.SPEED_TIERS[i].multiplier > CONFIG.SPEED_TIERS[i - 1].multiplier, 'SPEED_TIERS must increase monotonically');
}

const exprs = ['idle', 'happy', 'hyped', 'shocked', 'smug', 'panic'];
for (const c of CAST_ROSTER) {
  assert(CONFIG.CAST_IDS.includes(c.id), `Missing cast ID in server/config.js: ${c.id}`);
  assert(c.banter.length >= 3, `${c.id} must have >= 3 banter lines`);
  for (const e of exprs) {
    const svg = renderCastSVG(c.id, e);
    assert(svg.startsWith('<svg') && svg.includes('</svg>'), `Invalid SVG for ${c.id}:${e}`);
  }
}
console.log('✅ Parity Check: 60 Micro-Blitz (52 + 8 Bosses) + 20 Curated Party = 80 Total Games | 16 Cast × 6 Expressions | 10 Levels');

// 2. All 600 Runs (60 games × 10 levels): scalingSpec + runtime safety
let total600 = 0;
const failures = [];
for (const meta of MICROGAMES) {
  const mod = GAME_REGISTRY[meta.id];
  if (!mod) { failures.push(`Missing registry entry for ${meta.id}`); continue; }
  if (!mod.scalingSpec || typeof mod.scalingSpec.params !== 'function' || typeof mod.scalingSpec.estimateMinClearTimeSec !== 'function') {
    failures.push(`Missing valid scalingSpec on ${meta.id}`);
    continue;
  }
  for (let lvl = 1; lvl <= 10; lvl++) {
    total600++;
    const p = mod.scalingSpec.params(lvl);
    assert(p && typeof p === 'object', `Invalid params on ${meta.id} LVL ${lvl}`);
    const est = mod.scalingSpec.estimateMinClearTimeSec(lvl);
    const dur = DS.computeDurationSec(meta.baseDurationMs, lvl, meta.isBoss, meta.control);
    if (!Number.isFinite(est) || est > dur * 1.05) {
      failures.push(`[ESTIMATE] ${meta.id} LVL ${lvl}: est=${est.toFixed(2)}s > dur=${dur.toFixed(2)}s`);
    }
    try {
      // Quick zero-crash smoke across all 10 levels
      if (lvl === 1 || lvl === 5 || lvl === 10) {
        const res = simulateRun(meta, lvl, 'human');
        if (!res.passed) {
          failures.push(`[SOLVABILITY] ${meta.id} LVL ${lvl} FAILED with skilled human (dur=${res.durationSec.toFixed(2)}s)`);
        }
      } else {
        simulateRun(meta, lvl, 'human');
      }
    } catch (err) {
      failures.push(`[CRASH] ${meta.id} LVL ${lvl}: ${err.message}`);
    }
  }
}
console.log(`✅ 600-Run Audit Executed (${total600} game×level runs + skilled-human solvability at LVL 1, 5, 10)`);

// 3. Non-Trivial Challenge Guarantee (Zero-input must NEVER win at LVL 5 or LVL 10!)
for (const meta of MICROGAMES) {
  for (const lvl of [5, 10]) {
    const res = simulateRun(meta, lvl, 'idle');
    if (res.passed) {
      failures.push(`[ZERO-INPUT EXPLOIT] ${meta.id} LVL ${lvl} passed with ZERO inputs!`);
    }
  }
}
// Anti-spam check on formerly exploitable games!
const spamGuardIds = ['dj-hamster', 'pigeon-mail', 'burrito-defuse', 'photo-bomb', 'orchestra-gong', 'shrink-ray', 'balloon-popstar', 'soup-season'];
for (const id of spamGuardIds) {
  const meta = MICROGAMES.find((m) => m.id === id);
  for (const lvl of [5, 10]) {
    const res = simulateRun(meta, lvl, 'spam');
    if (res.passed) {
      failures.push(`[SPAM EXPLOIT] ${id} LVL ${lvl} trivially passed with mindless center-spam!`);
    }
  }
}
console.log('✅ Non-Trivial Challenge Audit Executed (0-input & mindless-spam exploit guards)');

// 4. Responsive Viewport Parity (Mobile 375×520 & Desktop 1280×720)
const viewportGames = ['scoop-tower', 'pizza-spin', 'pigeon-mail', 'bear-sneak', 'stunt-cannon', 'unicycle-wire', 'toast-catch', 'boomerang-fish'];
for (const id of viewportGames) {
  const meta = MICROGAMES.find((m) => m.id === id);
  for (const vp of [{ name: 'mobile', w: 375, h: 520 }, { name: 'desktop', w: 1280, h: 720 }]) {
    for (const lvl of [1, 5, 10]) {
      const res = simulateRun(meta, lvl, 'human', { w: vp.w, h: vp.h });
      if (!res.passed) {
        failures.push(`[VIEWPORT ${vp.name}] ${id} LVL ${lvl} (${vp.w}x${vp.h}) failed!`);
      }
    }
  }
}
console.log('✅ Responsive Viewport Parity Executed (375×520 mobile & 1280×720 desktop across LVL 1, 5, 10)');

// 5. Overtime Overclock (LVL 10+ OC+1..+6), Wait-Gated Protection & Broadcast Mutators Audit
const sushiMeta = MICROGAMES.find((m) => m.id === 'sushi-memory');
const alpacaMeta = MICROGAMES.find((m) => m.id === 'alpaca-trim');
assert(DS.isWaitGatedControl(sushiMeta.control), 'sushi-memory must be protected as wait-gated');
assert(!DS.isWaitGatedControl(alpacaMeta.control), 'alpaca-trim should scale as fast action stage');
const sushiLvl10 = DS.computeDurationSec(sushiMeta.baseDurationMs, 10, false, sushiMeta.control);
const alpacaLvl10 = DS.computeDurationSec(alpacaMeta.baseDurationMs, 10, false, alpacaMeta.control);
assert(sushiLvl10 >= 3.2, `sushi-memory LVL 10 duration too short: ${sushiLvl10}`);
assert(alpacaLvl10 >= 2.4 && alpacaLvl10 <= 2.6, `alpaca-trim LVL 10 expected ~2.5s, got ${alpacaLvl10}`);
const memOc3 = DS.computeSimSpeed(3, { control: 'memory', mutatorId: 'turbo' });
const actOc3 = DS.computeSimSpeed(3, { control: 'scrub', mutatorId: 'turbo' });
assert(memOc3 > 1.2 && memOc3 <= 1.36, `memory OC+3+turbo speed out of safe bounds: ${memOc3}`);
assert(actOc3 > memOc3 && actOc3 <= 1.56, `action OC+3+turbo should scale faster than wait-gated: ${actOc3}`);
assert(Object.keys(CONFIG.BROADCAST_MUTATORS || {}).length === 7, 'Expected 7 Broadcast Mutators');

// Simulate 28 rounds of Endless Classic via real GameEngine to verify Overclock + Mutators activate cleanly!
const GameEngine = require('../server/gameEngine.js');
const broadcasted = [];
const fakeRm = {
  clearTimers: (r) => { (r.timers || []).forEach((t) => clearTimeout(t)); r.timers = []; },
  broadcast: (_r, msg) => broadcasted.push(msg),
  serializeRoom: (r) => ({ mode: r.mode, teamLives: r.teamLives, players: r.players }),
};
const ge = new GameEngine(fakeRm);
const simRoom = {
  code: 'TEST', mode: 'endless', ramp: 'classic', botDifficulty: 'normal', timers: [],
  players: [{ id: 'p1', name: 'Tester', castId: 'alpaca', isBot: false }],
};
ge.startMatch(simRoom);
const seenOverclocks = new Set();
const seenMutators = new Set();
for (let r = 1; r <= 28; r++) {
  const cur = simRoom.currentRound;
  seenOverclocks.add(cur.overclock);
  if (cur.mutator) seenMutators.add(cur.mutator.id);
  if (cur.game.control === 'memory') {
    assert(cur.gameDurationMs >= 3200, `Endless memory gameDurationMs cut too short: ${cur.gameDurationMs}`);
  }
  fakeRm.clearTimers(simRoom);
  if (r < 28) ge.nextRound(simRoom);
}
fakeRm.clearTimers(simRoom);
assert(seenOverclocks.has(0) && seenOverclocks.has(1) && seenOverclocks.has(4), `Expected Endless Overclock climb, saw ${[...seenOverclocks]}`);
assert(seenMutators.size >= 3, `Expected varied Broadcast Mutators in Overtime, saw ${[...seenMutators]}`);
console.log(`✅ Overclock & Broadcast Mutators Audit Executed (OC levels: ${[...seenOverclocks].join(',')} | Mutators seen: ${seenMutators.size})`);

if (failures.length > 0) {
  console.error(`\n❌ ${failures.length} FAILURE(S):`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}

console.log('\n🏆 ALL 60 MICRO-BLITZ STAGES × 10 LEVELS + OVERCLOCK & MUTATORS PASSED 100% GREEN!!');
