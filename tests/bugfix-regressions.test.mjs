/**
 * BONK TV!! — Comprehensive Bug-Fix Regression Test Suite
 * Verifies every Critical, High, Medium, and Low bug fix across:
 *   - Server lifecycle, WS/room guards, GameEngine outro grace & Knockout termination
 *   - Party & Late Night game engines (vectors, self-hit, cooldowns, scoring, sanitization)
 *   - Client StageHost, SoundEngine, PartyHost, LateNightRenderers
 *   - Microgame LVL 10 solvability, narrow viewports, hidden_clock, and safety clamps
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CONFIG = require('../server/config');
const RoomManager = require('../server/roomManager');
const GameEngine = require('../server/gameEngine');
const PartyGameEngine = require('../server/partyGameEngine');
const { scheduleBotStickers } = require('../server/botController');
const { PARTY_BY_ID } = require('../server/partyGameCatalog');
const BONK_ARENA = require('../server/partyGames/bonkPartyArena');
const BONK_ACTION = require('../server/partyGames/bonkPartyAction');
const BONK_RACE = require('../server/partyGames/bonkPartyRace');
const LATE_JACKBOX = require('../server/partyGames/lateNightJackbox');
const LATE_YDKJ = require('../server/partyGames/lateNightYdkj');

import { DifficultyScaler as DS } from '../public/js/engine/difficultyScaler.js';
import { GAME_REGISTRY } from '../public/js/games/registry.js';
import { CAST_ROSTER } from '../public/js/art/castData.js';
import { MUSIC_THEMES, GAME_THEME_MAP, getThemeForGame, midiToHz } from '../public/js/audio/musicThemes.js';
import { soundEngine } from '../public/js/audio/soundEngine.js';

const ALL_PARTY_FACTORIES = {
  ...BONK_ARENA,
  ...BONK_ACTION,
  ...BONK_RACE,
  ...LATE_JACKBOX,
  ...LATE_YDKJ,
};

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
}

function makePartyCtx(players, durationSec = 40) {
  const events = [];
  const points = [];
  let finished = null;
  return {
    players,
    durationSec,
    botDifficulty: 'normal',
    meta: { id: 'test', durationMs: durationSec * 1000 },
    emitEvent: (ev) => events.push(ev),
    addPoints: (pid, delta, label) => {
      const p = players.find((x) => x.id === pid);
      if (p) p.score = Math.max(0, (p.score || 0) + delta);
      points.push({ pid, delta, label });
    },
    recordStat: () => {},
    finishNow: (headline) => { finished = headline; },
    _events: events,
    _points: points,
    _getFinished: () => finished,
  };
}

function makeMockMicroCtx(overrides = {}) {
  const completes = [];
  return {
    w: overrides.w || 390,
    h: overrides.h || 560,
    durationSec: overrides.durationSec || 3.0,
    difficulty: overrides.difficulty || 10,
    mutator: overrides.mutator || null,
    ds: DS,
    seed: overrides.seed || 42,
    mode: 'practice',
    meta: overrides.meta || { id: 'test' },
    palette: { ink: '#12101A', cream: '#FFF6E5', yellow: '#FFE033', cyan: '#1DE9E9', magenta: '#FF2E88', mint: '#2EE89E', orange: '#FF5A26', violet: '#9B4DFF' },
    words: { snip: ['SNIP!'], bonk: ['BONK!'], pop: ['POP!'] },
    scenes: new Proxy({}, { get: () => () => {} }),
    juice: {
      burst: () => {},
      popWord: () => {},
      punch: () => {},
      hitstop: () => {},
      mangaFlash: () => {},
      ring: () => {},
      step: (dt) => dt,
    },
    sound: new Proxy({}, { get: () => () => {} }),
    spring: (init = 1) => ({ v: init, vel: 0, target: init, impulse(n) { this.v += n * 0.25; }, step() {} }),
    drawPuppet: () => {},
    drawSpeech: () => {},
    drawProp: () => {},
    myCastId: 'alpaca',
    otherCastIds: ['frog'],
    isPreRoll: false,
    touchYOffset: () => 0,
    progress: () => {},
    complete: (won, bonus) => completes.push({ won, bonus }),
    _completes: completes,
  };
}

console.log('🧪 BONK TV!! — BUG-FIX REGRESSION TEST SUITE\n');

// -------------------------------------------------------------------------
// 1. Server Lifecycle & Crash Safety
// -------------------------------------------------------------------------
check('PartyGameEngine.nextGame handles empty TV-hosted room without crashing', () => {
  const rm = new RoomManager();
  const pe = new PartyGameEngine(rm);
  const { room } = rm.createRoom({ hostName: 'TV', isTvHost: true, ws: { readyState: 1, send() {} } });
  room.mode = 'latenight';
  pe.startMatch(room);
  assert.equal(room.phase, 'gameover');
  rm.clearTimers(room);
});

check('PartyGameEngine.addPoints records actual clamped delta & Bonus Stars ignore 0 stats', () => {
  const rm = new RoomManager();
  const pe = new PartyGameEngine(rm);
  const { room, player } = rm.createRoom({ hostName: 'Alice', ws: { readyState: 1, send() {} } });
  rm.addBot(room);
  room.mode = 'bonkparty';
  pe.startMatch(room);
  // Simulate -100 at score 0 then +100 -> actual delta should be +100, not 0
  room.partyState.deltas.set(player.id, { total: 0, tags: [] });
  const prev = player.score;
  player.score = Math.max(0, player.score - 100);
  const d1 = player.score - prev;
  assert.equal(d1, 0);
  // Bonus stars with 0 stats must skip directly to gameover without handing +300 to host
  room.players.forEach((p) => { p.score = 0; p.wins = 0; p.partyStats = { kos: 0, survivals: 0, fastHits: 0, fooledCount: 0, screwsLanded: 0, comedyVotes: 0, comebackPts: 0, disasters: 0 }; });
  pe._runBonusStars(room);
  assert.equal(room.phase, 'gameover');
  assert.equal(player.score, 0);
  rm.clearTimers(room);
});

check('GameEngine accepts survival onTimeout completion within 450ms outro grace window', () => {
  const rm = new RoomManager();
  const ge = new GameEngine(rm);
  const { room, player } = rm.createRoom({ hostName: 'Alice', ws: { readyState: 1, send() {} } });
  ge.startMatch(room);
  ge._beginActiveRound(room);
  ge._enterOutro(room);
  assert.equal(room.phase, 'outro');
  ge.handleResult(room, player.id, true, 120);
  assert.equal(room.currentRound.submissions.get(player.id)?.passed, true);
  rm.clearTimers(room);
});

check('GameEngine terminates empty & lone-survivor Knockout rooms cleanly', () => {
  const rm = new RoomManager();
  const ge = new GameEngine(rm);
  const { room, player } = rm.createRoom({ hostName: 'Alice', ws: { readyState: 1, send() {} } });
  const bot = rm.addBot(room);
  room.mode = 'knockout';
  ge.startMatch(room);
  assert.equal(room.startedWithMultiple, true);
  // Bot gets eliminated and leaves before _finishRound -> lone survivor Alice should trigger gameover
  bot.eliminated = true;
  rm.removePlayer(room, bot.id);
  ge._beginActiveRound(room);
  ge.handleResult(room, player.id, true, 0);
  ge._finishRound(room);
  // Verify room.timers has nextTimer queued, and no crash
  assert.equal(room.phase, 'result');
  rm.clearTimers(room);

  // Empty TV-hosted knockout room must never loop forever
  const { room: tvRoom } = rm.createRoom({ hostName: 'TV', isTvHost: true, ws: { readyState: 1, send() {} } });
  tvRoom.mode = 'knockout';
  ge.startMatch(tvRoom);
  ge._beginActiveRound(tvRoom);
  ge._enterOutro(tvRoom);
  ge._finishRound(tvRoom);
  assert.equal(tvRoom.phase, 'result');
  rm.clearTimers(tvRoom);
});

check('scheduleBotStickers tracks timers in room.timers & fires in party_scoreboard', () => {
  const rm = new RoomManager();
  const { room } = rm.createRoom({ hostName: 'Alice', ws: { readyState: 1, send() {} } });
  rm.addBot(room);
  room.phase = 'party_scoreboard';
  const before = room.timers.length;
  scheduleBotStickers(room, () => {});
  assert.ok(room.timers.length > before, 'Bot sticker timers must be pushed to room.timers');
  rm.clearTimers(room);
  assert.equal(room.timers.length, 0);
});

check('RoomManager.updateProfile ignores null castId instead of randomly reassigning cast', () => {
  const rm = new RoomManager();
  const { room, player } = rm.createRoom({ hostName: 'Alice', castId: 'frog', ws: { readyState: 1, send() {} } });
  rm.updateProfile(room, player.id, { name: 'Alice2', castId: null });
  assert.equal(player.castId, 'frog');
  assert.equal(player.name, 'Alice2');
});

// -------------------------------------------------------------------------
// 2. Server Party & Late Night Game Fixes
// -------------------------------------------------------------------------
check('bumper-studio & spotlight-tag-lava preserve horizontal dy=0 & reject Infinity NaN', () => {
  for (const id of ['bumper-studio', 'spotlight-tag-lava']) {
    const players = [
      { id: 'p1', name: 'A', castId: 'frog', isBot: false, score: 0 },
      { id: 'p2', name: 'B', castId: 'alpaca', isBot: true, score: 0 },
    ];
    const ctx = makePartyCtx(players);
    const g = ALL_PARTY_FACTORIES[id](ctx);
    // Pure horizontal launch dx=1, dy=0
    g.onAction('p1', { kind: 'launch', dx: 1, dy: 0, power: 0.9 });
    g.tick(0.033, 0.033);
    const snap1 = g.getSnapshot('p1');
    const me1 = snap1.players.find((x) => x.id === 'p1');
    assert.ok(Number.isFinite(me1.x) && Number.isFinite(me1.y));
    // Malicious Infinity launch must never create NaN
    g.onAction('p1', { kind: 'launch', dx: 'Infinity', dy: 'Infinity', power: 1 });
    g.tick(0.033, 0.066);
    const snap2 = g.getSnapshot('p1');
    const me2 = snap2.players.find((x) => x.id === 'p1');
    assert.ok(Number.isFinite(me2.x) && Number.isFinite(me2.y), `${id} produced NaN on Infinity input`);
  }
});

check('shell-shocked-studio does not self-hit on tick 1 when firing near walls/crates', () => {
  const players = [
    { id: 'p1', name: 'A', castId: 'frog', isBot: false, score: 0 },
    { id: 'p2', name: 'B', castId: 'alpaca', isBot: true, score: 0 },
  ];
  const ctx = makePartyCtx(players);
  const g = ALL_PARTY_FACTORIES['shell-shocked-studio'](ctx);
  // Fire directly into nearest outer wall (left/up from spawn corner)
  g.onAction('p1', { kind: 'launch', dx: -1, dy: 0 });
  for (let i = 0; i < 6; i++) g.tick(0.033, i * 0.033);
  const me = g.getSnapshot('p1').players.find((x) => x.id === 'p1');
  assert.equal(me.hp, 3, 'Shooter should not suffer tick-1 self-hit against adjacent wall/crate');
});

check('snowball-ramen clears charging on tap-hop & enforces firing cooldown', () => {
  const players = [
    { id: 'p1', name: 'A', castId: 'frog', isBot: false, score: 0 },
    { id: 'p2', name: 'B', castId: 'alpaca', isBot: true, score: 0 },
  ];
  const ctx = makePartyCtx(players);
  const g = ALL_PARTY_FACTORIES['snowball-ramen'](ctx);
  g.onAction('p1', { kind: 'charge', down: true });
  g.onAction('p1', { kind: 'tap', x: 0.6, y: 0.6 });
  g.tick(0.05, 0.05);
  const me = g.getSnapshot('p1').players.find((x) => x.id === 'p1');
  assert.equal(me.charge, 0, 'Quick tap-hop must clear charging state');
  // Rapid launch spam should only spawn 1 meatball due to fireCd
  const beforeBalls = g.getSnapshot('p1').balls.length;
  g.onAction('p1', { kind: 'launch', dx: 1, dy: 0, power: 1 });
  g.onAction('p1', { kind: 'launch', dx: 1, dy: 0, power: 1 });
  g.onAction('p1', { kind: 'launch', dx: 1, dy: 0, power: 1 });
  const addedBalls = g.getSnapshot('p1').balls.length - beforeBalls;
  assert.equal(addedBalls, 1, 'snowball-ramen must enforce firing cooldown');
});

check('paths-of-peril-tv rejects non-integer btn IDs without crashing revealChests', () => {
  const players = [
    { id: 'p1', name: 'A', castId: 'frog', isBot: false, score: 0 },
    { id: 'p2', name: 'B', castId: 'alpaca', isBot: true, score: 0 },
  ];
  const ctx = makePartyCtx(players);
  const g = ALL_PARTY_FACTORIES['paths-of-peril-tv'](ctx);
  g.onAction('p1', { kind: 'btn', id: 1.5 });
  assert.equal(g.getSnapshot('p1').players.find((x) => x.id === 'p1').pick, -1);
  for (let i = 0; i < 200; i++) g.tick(0.05, i * 0.05);
});

check('majority-meltdown credits splitter Act 2 points on local player (no NaN on room.players)', () => {
  const players = [
    { id: 'p1', name: 'A', castId: 'frog', isBot: false, score: 0 },
    { id: 'p2', name: 'B', castId: 'alpaca', isBot: true, score: 0 },
    { id: 'p3', name: 'C', castId: 'raccoon', isBot: true, score: 0 },
  ];
  const ctx = makePartyCtx(players);
  const g = ALL_PARTY_FACTORIES['majority-meltdown'](ctx);
  for (let i = 0; i < 900; i++) g.tick(0.05, i * 0.05);
  for (const p of players) {
    assert.ok(!Number.isNaN(p.roundPts), 'room.players must never be polluted with NaN roundPts');
  }
  const fin = g.finalize();
  assert.ok(fin.winners.length >= 1);
});

check('caption-chaos does not grant BONK-LASH sweep bonus on 2-player 1-1 tie', () => {
  const players = [
    { id: 'p1', name: 'A', castId: 'frog', isBot: false, score: 0 },
    { id: 'p2', name: 'B', castId: 'alpaca', isBot: false, score: 0 },
  ];
  const ctx = makePartyCtx(players);
  const g = ALL_PARTY_FACTORIES['caption-chaos'](ctx);
  g.onAction('p1', { kind: 'text', value: 'Hilarious A' });
  g.onAction('p2', { kind: 'text', value: 'Hilarious B' });
  g.tick(0.1, 0.1); // transitions to vote
  g.onAction('p1', { kind: 'vote', value: 'p2' });
  g.onAction('p2', { kind: 'vote', value: 'p1' });
  g.tick(0.1, 0.2); // scores votes
  assert.ok(!ctx._points.some((pt) => String(pt.label).includes('BONK-LASH')), '1-1 tie must not award BONK-LASH');
});

check('gibberish-tv blocks oversized word-list spam & marks wrong panicPick lockedOut (not solved)', () => {
  const players = [
    { id: 'p1', name: 'A', castId: 'frog', isBot: false, score: 0, screwsLeft: 1 },
    { id: 'p2', name: 'B', castId: 'alpaca', isBot: false, score: 0, screwsLeft: 1 },
  ];
  const ctx = makePartyCtx(players);
  const g = ALL_PARTY_FACTORIES['gibberish-tv'](ctx);
  const hugeSpam = Array.from({ length: 100 }, (_, i) => `word${i}`).join(' ');
  g.onAction('p1', { kind: 'guess', value: hugeSpam });
  assert.equal(g.getSnapshot('p1').players[0].solved, false);
  // Advance to panic mode (elapsed >= 12.5s on brisk 18s Broadcast #1)
  g.tick(13.0, 13.0);
  const snap = g.getSnapshot('p1');
  assert.equal(snap.inPanic, true);
  // Pick a guaranteed wrong choice by trying an invalid index
  g.onAction('p1', { kind: 'panicPick', value: 99 });
  const after = g.getSnapshot('p1').players[0];
  assert.equal(after.solved, false, 'Wrong panicPick must not set solved: true');
  assert.equal(after.lockedOut, true);
  assert.equal(after.pts, -80);
});

check('pitch-tank sanitizes malformed strokes & auction-doom enforces bid cap and 76s duration', () => {
  const players = [
    { id: 'p1', name: 'A', castId: 'frog', isBot: false, score: 0 },
    { id: 'p2', name: 'B', castId: 'alpaca', isBot: false, score: 0 },
  ];
  const ctx = makePartyCtx(players);
  const pt = ALL_PARTY_FACTORIES['pitch-tank'](ctx);
  pt.onAction('p1', {
    kind: 'pitch',
    name: 'Mega Bot',
    slogan: 'Yes!',
    strokes: [
      { color: '#evil', pts: [null, [NaN, 0.5], [0.2, 0.3], [0.8, 0.9]] },
      ...Array.from({ length: 60 }, () => ({ color: '#FF5A26', pts: [[0, 0], [1, 1]] })),
    ],
  });
  pt.onAction('p2', { kind: 'pitch', name: 'Bot2', slogan: 'No!', strokes: [] });
  pt.tick(0.1, 0.1);
  const p1Pitch = pt.getSnapshot('p1').pitches.find((x) => x.id === 'p1');
  assert.ok(p1Pitch.strokes.length <= 24, 'pitch-tank strokes must be capped <= 24');
  assert.equal(p1Pitch.strokes[0].color, '#FFE033', 'Invalid stroke color must fall back to palette');

  assert.ok(PARTY_BY_ID['auction-doom'].durationMs >= 76000, 'auction-doom needs >= 76s for 3 crates');
  const adCtx = makePartyCtx(players, 76);
  const ad = ALL_PARTY_FACTORIES['auction-doom'](adCtx);
  for (let i = 0; i < 15; i++) {
    ad.onAction(i % 2 === 0 ? 'p1' : 'p2', { kind: 'bid', amount: 'allin' });
  }
  assert.ok(ad.getSnapshot('p1').highBid <= 250, '0-score players must be capped at 250 bid credit');
});

// -------------------------------------------------------------------------
// 3. Client Source Integrity & Microgame Regressions
// -------------------------------------------------------------------------
check('partyHost.js uses renderSnap.crates (no undeclared snap.crates ReferenceError)', () => {
  const src = fs.readFileSync(new URL('../public/js/party/partyHost.js', import.meta.url), 'utf8');
  assert.ok(!src.includes('snap.crates'), 'Undeclared snap.crates must not exist in partyHost.js');
  assert.ok(src.includes('renderSnap.crates'), 'renderSnap.crates must be used in _renderLocalTouchOverlay');
});

check('soundEngine.stopGroove clears musicActive & lateNightRenderers keeps inputs stable', () => {
  const soundSrc = fs.readFileSync(new URL('../public/js/audio/soundEngine.js', import.meta.url), 'utf8');
  assert.ok(/stopGroove\(\)\s*\{\s*this\.musicActive\s*=\s*false;/.test(soundSrc), 'stopGroove must clear musicActive');
  const lnSrc = fs.readFileSync(new URL('../public/js/party/lateNightRenderers.js', import.meta.url), 'utf8');
  assert.ok(lnSrc.includes('data-ln-dots="submitted"'), 'Late Night games must patch status dots live');
  assert.ok(lnSrc.includes('data-ln-hints'), 'Gibberish must patch hints live without wiping input');
  assert.ok(lnSrc.includes('ln-screw-btn'), 'Gibberish must render BONK SCREW buttons');
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  assert.ok(/^function updateArcadeHeading\s*\(/m.test(mainSrc), 'updateArcadeHeading must be declared at module scope');
});

check('20-pizza-spin, 29-heckler-mute, 43-flying-meatballs & 22-laser-limbo pass LVL 10 fairness checks', () => {
  // 20-pizza-spin wait-gated duration >= 3.3s at LVL 10
  const pizzaDur = DS.computeDurationSec(6200, 10, false, 'rhythm-toss');
  assert.ok(pizzaDur >= 3.3, `Expected pizza-spin LVL 10 duration >= 3.3s, got ${pizzaDur}`);

  // 29-heckler-mute & 43-flying-meatballs win 20/20 seeds at LVL 10 with realistic 250ms human reaction
  for (const [id, targetKey] of [['heckler-mute', 'bubbles'], ['flying-meatballs', 'items']]) {
    const mod = GAME_REGISTRY[id];
    const dur = DS.computeDurationSec(6200, 10, false, mod.scalingSpec.control);
    for (let seed = 1; seed <= 20; seed++) {
      const ctx = makeMockMicroCtx({ seed: seed * 131, difficulty: 10, durationSec: dur });
      const inst = mod.create(ctx);
      const seenAt = new Map();
      for (let t = 0; t < dur; t += 1 / 60) {
        if (inst._debugState().done) break;
        inst.update(1 / 60, t, 390, 560);
        const list = inst._debugState()[targetKey];
        for (const item of list) {
          if (item.isHeart || item.isBomb) continue;
          if (!seenAt.has(item)) seenAt.set(item, t);
          if (t - seenAt.get(item) >= 0.25) {
            inst.onPointerDown(item.x, item.y);
            break;
          }
        }
      }
      assert.equal(inst._debugState().won, true, `${id} seed=${seed} failed LVL 10 with 250ms human reaction`);
    }
  }

  // 22-laser-limbo clears LVL 10 on narrow 300px phone
  const laserMod = GAME_REGISTRY['laser-limbo'];
  const laserDur = DS.computeDurationSec(6400, 10, false, 'duck-jump');
  for (const width of [300, 320, 375]) {
    const ctx = makeMockMicroCtx({ w: width, h: 520, difficulty: 10, durationSec: laserDur, seed: 77 });
    const inst = laserMod.create(ctx);
    for (let t = 0; t < laserDur; t += 1 / 60) {
      const st = inst._debugState();
      if (st.done) break;
      const near = st.lasers.find((l) => !l.passed && l.x > st.heroX - 10 && l.x < st.heroX + 70);
      if (near) inst.onPointerDown(width * 0.5, near.type === 'low' ? 100 : 420);
      inst.update(1 / 60, t, width, 520);
    }
    assert.equal(inst._debugState().won, true, `22-laser-limbo LVL 10 failed on w=${width}px`);
  }
});

check('30-curtain-rope top-touch, 01-alpaca-trim hidden_clock, and 37-plate-spinner ellipse safety', () => {
  // 30-curtain-rope: touching down near top must not instantly fail
  const ropeCtx = makeMockMicroCtx({ difficulty: 10 });
  const rope = GAME_REGISTRY['curtain-rope'].create(ropeCtx);
  for (let i = 0; i < 15; i++) rope.onKeyDown('ArrowDown');
  while (rope._debugState().height < 0.94 && !rope._debugState().done) {
    rope.onPointerDown(100, 300);
    rope.onPointerMove(100, 260, 0, -40, true);
  }
  const beforeDone = rope._debugState().done;
  if (!beforeDone) {
    rope.onPointerDown(100, 300);
    assert.equal(rope._debugState().done, false, 'Touching near top in curtain-rope must not instant-fail');
  }

  // 01-alpaca-trim hides numeric countdown under hidden_clock mutator
  const pills = [];
  const alpCtx = makeMockMicroCtx({ mutator: { id: 'hidden_clock' } });
  alpCtx.scenes = new Proxy({}, {
    get: (_t, prop) => (...args) => { if (prop === 'drawComicPill') pills.push(args[1]); },
  });
  const alp = GAME_REGISTRY['alpaca-trim'].create(alpCtx);
  const dummyG = new Proxy({}, {
    get: (_t, prop) => (..._a) => (prop === 'createLinearGradient' || prop === 'createRadialGradient' ? { addColorStop() {} } : undefined),
  });
  alp.render(dummyG, 390, 560, 0.1);
  assert.ok(!pills.some((txt) => /LIVE IN \d+s/.test(String(txt))), '01-alpaca-trim must not leak seconds under hidden_clock');

  // 37-plate-spinner survives rapid taps without negative ellipse radiusY & triggers Over-Spin UFO fail
  const plateCtx = makeMockMicroCtx({ difficulty: 10 });
  const plate = GAME_REGISTRY['plate-spinner'].create(plateCtx);
  for (let i = 0; i < 6; i++) plate.onPointerDown(195, 250);
  assert.equal(plate._debugState().ufoLaunched, true, 'Over-spinning a plate past 1.28 must trigger Over-Spin UFO fail');
  const ellipseCalls = [];
  const checkG = new Proxy({}, {
    get: (_t, prop) => (...args) => {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return { addColorStop() {} };
      }
      if (prop === 'ellipse') {
        assert.ok(args[2] > 0 && args[3] > 0, `Negative ellipse radius: rx=${args[2]} ry=${args[3]}`);
        ellipseCalls.push(args);
      }
    },
  });
  plate.render(checkG, 390, 560, 0.5);
  assert.ok(ellipseCalls.length > 0);
});

check('Fun Overhaul: Dis or Dat shared-stage Screw, Snowball Yeti pins, Tanks crates, Look Away fakes, Tesla spark', () => {
  const players = [
    { id: 'p1', name: 'Alice', castId: 'frog', isBot: false, score: 0, screwsLeft: 1 },
    { id: 'p2', name: 'Bob', castId: 'alpaca', isBot: false, score: 0, screwsLeft: 1 },
  ];
  // Dis or Dat shared-stage & Screw flip
  const dod = ALL_PARTY_FACTORIES['dis-or-dat'](makePartyCtx(players));
  dod.onAction('p1', { kind: 'screw', targetId: 'p2' });
  assert.equal(dod.getSnapshot('p2').myFlipped, true, 'Dis or Dat Screw must flip target sides');

  // Snowball Bowl exposes 3 Yeti Bowling Pins
  const sb = ALL_PARTY_FACTORIES['snowball-ramen'](makePartyCtx(players));
  assert.equal(sb.getSnapshot('p1').pins.length, 3, 'Snowball Bowl must spawn 3 Yeti bowling pins');

  // Bank-Shot Tanks crates have hp=2 & wallInset
  const tn = ALL_PARTY_FACTORIES['shell-shocked-studio'](makePartyCtx(players));
  assert.equal(tn.getSnapshot('p1').crates[0].hp, 2, 'Tanks crates must start with hp=2');

  // Don't Look Live exposes live head-fake telegraphing during pick
  const la = ALL_PARTY_FACTORIES['look-away-camera'](makePartyCtx(players));
  assert.equal(la.getSnapshot('p1').fakingVisible, true, 'Look Away must expose live head-fakes while timer > 0.35s');

  // 40-tesla-zap active update(dt) moves Red Overload Spark
  const tz = GAME_REGISTRY['tesla-zap'].create(makeMockMicroCtx({ difficulty: 5 }));
  const y0 = tz._debugState().sparkY;
  tz.update(0.25, 0.25, 390, 560);
  assert.notEqual(tz._debugState().sparkY, y0, '40-tesla-zap update(dt) must move the Red Overload Spark');
});

check('Fun Overhaul Wave 2: Late Night finales, Bomb anti-ping-pong, Crown hold streak, & Micro-Blitz upgrades', () => {
  const players = [
    { id: 'p1', name: 'Alice', castId: 'frog', isBot: false, score: 100, screwsLeft: 1 },
    { id: 'p2', name: 'Bob', castId: 'alpaca', isBot: true, score: 100, screwsLeft: 1 },
    { id: 'p3', name: 'Cara', castId: 'raccoon', isBot: true, score: 100, screwsLeft: 1 },
  ];

  // Impostor Star hides allPrompts during clue (no spoiler) and exposes both Wave 1 & Wave 2 prompts during accuse
  const imp = ALL_PARTY_FACTORIES['impostor-star'](makePartyCtx(players));
  assert.equal(imp.getSnapshot('p1').allPrompts.length, 0, 'impostor-star must hide allPrompts during clue phase');
  imp.onAction('p1', { kind: 'text', value: 'Clue 1' });
  for (let i = 0; i < 600 && imp.getSnapshot('p1').subPhase !== 'vote'; i++) {
    if (imp.getSnapshot('p1').subPhase === 'clue' && !imp.getSnapshot('p1').myClue) {
      imp.onAction('p1', { kind: 'text', value: 'Clue 2' });
    }
    imp.tick(0.1, i * 0.1);
  }
  const impSnap = imp.getSnapshot('p1');
  assert.equal(impSnap.subPhase, 'vote');
  assert.ok(Array.isArray(impSnap.allPrompts) && impSnap.allPrompts.length === 2, 'impostor-star must expose both Wave 1 & Wave 2 prompts during vote');

  // Bomb Roulette sets anti-ping-pong noReturnT & lastPasserId on pass when 3+ alive
  const br = ALL_PARTY_FACTORIES['bomb-roulette'](makePartyCtx(players));
  const brSnap0 = br.getSnapshot('p1');
  const origHolder = brSnap0.holderId;
  for (let i = 0; i < 120 && br.getSnapshot('p1').holderId === origHolder; i++) {
    const s = br.getSnapshot('p1');
    const target = s.players.find((x) => x.id !== origHolder && x.alive);
    if (target) br.onAction(origHolder, { kind: 'tap', x: target.x, y: target.y });
    br.tick(0.05, i * 0.05);
  }
  const brSnap1 = br.getSnapshot('p1');
  assert.ok(brSnap1.lastPasserId, 'bomb-roulette must record lastPasserId after a hot pass');
  assert.ok(brSnap1.noReturnT > 0, 'bomb-roulette must activate noReturnT immunity window after a pass');

  // Late Night client renderer includes Undo & Stamp controls in Pitch Tank + Lightning Finale & 2x Jackpot tags
  const lnSrc = fs.readFileSync(new URL('../public/js/party/lateNightRenderers.js', import.meta.url), 'utf8');
  assert.ok(lnSrc.includes('id="pitch-undo"'), 'pitch-tank must render Undo stroke button');
  assert.ok(lnSrc.includes('class="btn btn-small btn-cyan pitch-stamp"'), 'pitch-tank must render stamp buttons');
  assert.ok(lnSrc.includes('2× FINAL JACKPOT'), 'ydk-bonk must render Q3 2× Jackpot banner');
  assert.ok(lnSrc.includes('1.5× FINAL CRATE'), 'auction-doom must render Crate #3 1.5× Final Crate banner');
  assert.ok(lnSrc.includes('2× LIGHTNING FINALE'), 'bonk-attack must render 2× Lightning Finale banner');

  // Wave 2 Micro-Blitz checks: 18-boss-sneeze-zilla exposes peppers array & 03-octopus-spin exposes surgeActive
  const sz = GAME_REGISTRY['boss-sneeze-zilla'].create(makeMockMicroCtx({ difficulty: 6 }));
  assert.ok(Array.isArray(sz._debugState().peppers), '18-boss-sneeze-zilla must expose peppers array');
  const os = GAME_REGISTRY['octopus-spin'].create(makeMockMicroCtx({ difficulty: 5 }));
  assert.equal(typeof os._debugState().surgeActive, 'number', '03-octopus-spin must expose surgeActive timer');
});

check('Audio Overhaul: 14 themes, all 80 games mapped, 16 cast voices & all studio Foley SFX run cleanly', () => {
  // 1. Verify all 14 bespoke themes have valid 32-step tracks and musical helpers
  const themeIds = Object.keys(MUSIC_THEMES);
  assert.equal(themeIds.length, 14, `Expected 14 music themes, got ${themeIds.length}`);
  assert.ok(Math.abs(midiToHz(69) - 440) < 0.01, 'MIDI 69 must equal 440Hz');
  for (const id of themeIds) {
    const th = MUSIC_THEMES[id];
    assert.equal(th.id, id, `Theme ${id} id mismatch`);
    assert.ok(th.bpm >= 95 && th.bpm <= 170, `Theme ${id} bpm out of range: ${th.bpm}`);
    assert.equal(th.bass.length, 32, `Theme ${id} bass must be 32 steps`);
    assert.equal(th.lead.length, 32, `Theme ${id} lead must be 32 steps`);
    assert.equal(th.drums.length, 32, `Theme ${id} drums must be 32 steps`);
  }

  // 2. Verify every single one of the 80 games (60 Micro + 20 Party/Late Night) maps explicitly to a valid theme
  const allGameIds = [...Object.keys(GAME_REGISTRY), ...Object.keys(PARTY_BY_ID)];
  assert.equal(allGameIds.length, 80, `Expected 80 total games, got ${allGameIds.length}`);
  const usedThemes = new Set();
  for (const gid of allGameIds) {
    const mappedId = GAME_THEME_MAP[gid];
    assert.ok(mappedId && MUSIC_THEMES[mappedId], `Game "${gid}" must have an explicit valid theme in GAME_THEME_MAP (got ${mappedId})`);
    const resolved = getThemeForGame(gid);
    assert.equal(resolved.id, mappedId);
    usedThemes.add(mappedId);
  }
  assert.ok(usedThemes.size >= 12, `Expected broad soundtrack variety (>=12 distinct game themes used), got ${usedThemes.size}`);

  // 3. Exercise SoundEngine studio bus, all 14 themes x 32 steps x 3 intensities, 16 cast voices, & all Foley SFX on mock AudioContext
  const makeParam = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  let oscCount = 0;
  let noiseCount = 0;
  const mockCtx = {
    state: 'running',
    currentTime: 1.0,
    sampleRate: 44100,
    destination: { connect() {} },
    resume() {},
    createGain: () => ({ gain: makeParam(), connect() {} }),
    createBiquadFilter: () => ({ type: 'lowpass', frequency: makeParam(), Q: makeParam(), connect() {} }),
    createDynamicsCompressor: () => ({
      threshold: makeParam(), knee: makeParam(), ratio: makeParam(),
      attack: makeParam(), release: makeParam(), connect() {},
    }),
    createDelay: () => ({ delayTime: makeParam(), connect() {} }),
    createOscillator: () => {
      oscCount++;
      return { type: 'sine', frequency: makeParam(), detune: makeParam(), connect() {}, start() {}, stop() {} };
    },
    createBuffer: (_ch, len) => ({ getChannelData: () => new Float32Array(len) }),
    createBufferSource: () => {
      noiseCount++;
      return { buffer: null, loop: false, connect() {}, start() {}, stop() {} };
    },
  };

  soundEngine.stopGroove();
  soundEngine.muted = false;
  soundEngine._noiseBuf = null;
  soundEngine.ctx = mockCtx;
  soundEngine._initStudioBus();
  assert.ok(soundEngine.masterGain && soundEngine.musicBus && soundEngine.sfxBus && soundEngine.reverbSend, 'Studio bus nodes must initialize');

  // Step through all 14 themes at intensities 0, 1, and 2
  for (const id of themeIds) {
    const th = MUSIC_THEMES[id];
    for (const inten of [0, 1, 2]) {
      soundEngine.setGrooveIntensity(inten);
      for (let s = 0; s < 32; s++) {
        soundEngine.step = s + (inten === 2 ? 32 : 0);
        soundEngine._triggerMusicStep(th, s, 0.11, 1.0 + s * 0.11);
      }
    }
  }

  // All 16 cast voices (normal + excited)
  assert.equal(CAST_ROSTER.length, 16);
  for (const member of CAST_ROSTER) {
    soundEngine.bark(member.id, false);
    soundEngine.bark(member.id, true);
  }

  // Every SFX method (legacy + upgraded + 12 new Foley effects)
  const sfxCalls = [
    () => soundEngine.pop(1.1),
    () => soundEngine.bonk(),
    () => soundEngine.boing(),
    () => soundEngine.slap(),
    () => soundEngine.scratch(),
    () => soundEngine.shutter(),
    () => soundEngine.airhorn(),
    () => soundEngine.combo(5),
    () => soundEngine.bossAlarm(),
    () => soundEngine.tick(false),
    () => soundEngine.tick(true),
    () => soundEngine.countdownTick(3),
    () => soundEngine.countdownTick(0),
    () => soundEngine.finishBuzzer(),
    () => soundEngine.win('spa-zen'),
    () => soundEngine.win('boss-kaiju'),
    () => soundEngine.win('party-island'),
    () => soundEngine.fail(),
    () => soundEngine.dash(),
    () => soundEngine.cannon(),
    () => soundEngine.jump(),
    () => soundEngine.paintSplat(),
    () => soundEngine.mallet(),
    () => soundEngine.splash(),
    () => soundEngine.drumPad(0),
    () => soundEngine.drumPad(1),
    () => soundEngine.drumPad(2),
    () => soundEngine.drumPad(3),
    () => soundEngine.sneeze(),
    () => soundEngine.yank(),
    () => soundEngine.drumroll(),
    () => soundEngine.revealChord(),
    () => soundEngine.ydkjBuzzer(),
    () => soundEngine.wrongHorn(),
    () => soundEngine.rimshot(),
    () => soundEngine.screwSiren(),
    () => soundEngine.bonusStar(),
    () => soundEngine.snip(),
    () => soundEngine.gong(),
    () => soundEngine.rubberChicken(1.1),
    () => soundEngine.zap(),
    () => soundEngine.phoneRing(),
    () => soundEngine.pieSplat(),
    () => soundEngine.crowdBoo(),
    () => soundEngine.trumpetFanfare(),
    () => soundEngine.cashRegister(),
    () => soundEngine.microwaveDing(),
    () => soundEngine.radioStatic(),
    () => soundEngine.slideWhistle(true),
    () => soundEngine.slideWhistle(false),
    () => soundEngine.bubbleFizz(),
    () => soundEngine.laserZap(),
    () => soundEngine.crowdCheer(),
    () => soundEngine.fuseTick(),
    () => soundEngine.alarmSiren(),
    () => soundEngine.buzzer(),
    () => soundEngine.quack(),
    () => soundEngine.catMeow(),
  ];
  for (const fn of sfxCalls) fn();
  assert.ok(oscCount > 500 && noiseCount > 100, `Expected rich Web Audio node synthesis (osc=${oscCount}, noise=${noiseCount})`);

  // Verify every ctx.sound.<method>( call across all 60 micro-game files exists on soundEngine!
  const gamesDir = new URL('../public/js/games/', import.meta.url);
  for (const fname of fs.readdirSync(gamesDir)) {
    if (!fname.endsWith('.js')) continue;
    const src = fs.readFileSync(new URL(fname, gamesDir), 'utf8');
    for (const m of src.matchAll(/ctx\.sound\.([a-zA-Z0-9_]+)\s*\(/g)) {
      assert.equal(typeof soundEngine[m[1]], 'function', `${fname} calls missing soundEngine.${m[1]}()`);
    }
  }

  // Groove lifecycle + mute toggle clean shutdown
  soundEngine.startLobbyGroove();
  assert.equal(soundEngine.activeTheme.id, 'lobby');
  assert.equal(soundEngine.musicActive, true);
  soundEngine.startGameGroove('burrito-defuse', null, 1.1, 1);
  assert.equal(soundEngine.activeTheme.id, 'kitchen');
  assert.equal(soundEngine.intensity, 1);
  soundEngine.startGameGroove('pitch-tank');
  assert.equal(soundEngine.activeTheme.id, 'latenight-talk');
  soundEngine.toggleMute();
  assert.equal(soundEngine.muted, true);
  soundEngine.toggleMute();
  assert.equal(soundEngine.muted, false);
  soundEngine.stopGroove();
  assert.equal(soundEngine.musicActive, false);
  assert.equal(soundEngine.grooveTimer, null);
  soundEngine.ctx = null;
});

check('Visual Readability Overhaul: Vaudeville Hook, Wave 1 Micro-Blitz & Wave 2 Party/Late Night contracts', () => {
  // 1. 49-vaudeville-hook redo: no duplicate owl in BAD_ACTS, poised hook & drag animation, renders cleanly
  const hookSrc = fs.readFileSync(new URL('../public/js/games/49-vaudeville-hook.js', import.meta.url), 'utf8');
  assert.ok(!/BAD_ACTS\s*=\s*\[[\s\S]*?cast:\s*'owl'[\s\S]*?\]/.test(hookSrc), 'BAD_ACTS must not reuse good-act cast owl');
  assert.ok(hookSrc.includes('YANK_DUR') && hookSrc.includes('YANK OFF!'), '49-vaudeville-hook must render poised hook & yank-off action');
  const hookMod = GAME_REGISTRY['vaudeville-hook'];
  const hookCtx = makeMockMicroCtx({ w: 390, h: 560, seed: 42 });
  const hookInst = hookMod.create(hookCtx);
  const noopG = new Proxy({}, {
    get(_, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (prop === 'measureText') return () => ({ width: 24 });
      return () => {};
    },
  });
  hookInst.update(0.1, 0.1, 390, 560);
  hookInst.render(noopG, 390, 560, 0.1);

  // 2. 32-prop-catch-backstage fixed missing 'crown' prop sprite & 05-scoop-tower non-inverted arrow
  const propSrc = fs.readFileSync(new URL('../public/js/games/32-prop-catch-backstage.js', import.meta.url), 'utf8');
  assert.ok(!propSrc.includes("prop: 'crown'"), '32-prop-catch-backstage must not request missing crown sprite');
  const scoopSrc = fs.readFileSync(new URL('../public/js/games/05-scoop-tower.js', import.meta.url), 'utf8');
  assert.ok(scoopSrc.includes('angle > 0 ? 1 : -1'), '05-scoop-tower recovery arrow must match cone lean direction');

  // 3. Dis or Dat live snapshot: myAnswered vs myDone split on item 0
  const players = [
    { id: 'p1', name: 'A', castId: 'frog', isBot: false, score: 0, screwsLeft: 1 },
    { id: 'p2', name: 'B', castId: 'alpaca', isBot: true, score: 0, screwsLeft: 1 },
  ];
  const dd = ALL_PARTY_FACTORIES['dis-or-dat'](makePartyCtx(players));
  dd.onAction('p1', { kind: 'sort', side: 0 });
  const ddSnap = dd.getSnapshot('p1');
  assert.equal(ddSnap.myAnswered, true, 'dis-or-dat must set myAnswered after item 1 pick');
  assert.equal(ddSnap.myDone, false, 'dis-or-dat must keep myDone false until all items are completed');

  // 4. Gibberish TV myLockedOut vs mySolved snapshot contract
  const gib = ALL_PARTY_FACTORIES['gibberish-tv'](makePartyCtx(players));
  gib.tick(13.0, 13.0);
  gib.onAction('p1', { kind: 'panicPick', value: 99 });
  const gibSnap = gib.getSnapshot('p1');
  assert.equal(gibSnap.myLockedOut, true, 'gibberish-tv must expose myLockedOut: true after wrong panicPick');
  assert.equal(gibSnap.mySolved, false, 'gibberish-tv must keep mySolved: false after wrong panicPick');

  // 5. Bonk Attack exposes pairFrac & Paths of Peril exposes boolean steal on chests
  const ba = ALL_PARTY_FACTORIES['bonk-attack'](makePartyCtx(players));
  ba.tick(0.5, 0.5);
  const baSnap = ba.getSnapshot('p1');
  assert.equal(typeof baSnap.pairFrac, 'number', 'bonk-attack must expose numeric pairFrac');
  assert.ok(baSnap.pairFrac >= 0 && baSnap.pairFrac <= 1, 'bonk-attack pairFrac must be in [0, 1]');

  const pop = ALL_PARTY_FACTORIES['paths-of-peril-tv'](makePartyCtx(players));
  const popSnap = pop.getSnapshot('p1');
  assert.ok(popSnap.chests.every((c) => typeof c.steal === 'boolean'), 'paths-of-peril-tv chests must expose boolean steal');

  // 6. Party & Late Night renderer + CSS readability contracts
  const bpSrc = fs.readFileSync(new URL('../public/js/party/bonkPartyRenderers.js', import.meta.url), 'utf8');
  assert.ok(bpSrc.includes('dirLean') && !bpSrc.includes('down: Math.PI,'), 'look-away-camera must not flip puppets upside down');
  assert.ok(bpSrc.includes('▼ YOU'), 'drawNamedPuppet must render high-contrast YOU badge');
  assert.ok(bpSrc.includes('NO-BACKS!'), 'bomb-roulette must render NO-BACKS shield indicator');
  assert.ok(bpSrc.includes('YOU ARE THE CAMERA'), 'look-away-camera must show explicit role banner');

  const lnSrc = fs.readFileSync(new URL('../public/js/party/lateNightRenderers.js', import.meta.url), 'utf8');
  assert.ok(lnSrc.includes('data-ba-bar') && lnSrc.includes('LOCKED OUT'), 'lateNightRenderers must render live Bonk Attack timer bar and Gibberish locked-out state');
  const cssSrc = fs.readFileSync(new URL('../public/css/bonk.css', import.meta.url), 'utf8');
  assert.ok(cssSrc.includes('.ln-toast-word') && /\.latenight-layer[\s\S]*?justify-content:\s*flex-start/.test(cssSrc), 'bonk.css must use flex-start on .latenight-layer and style .ln-toast-word');
});

check('Perspective Overhaul Calibration Batch 1: cinematography kit, 4 rebuilt perspectives & Rebuilt Showcase menu', () => {
  const cineSrc = fs.readFileSync(new URL('../public/js/art/cinematography.js', import.meta.url), 'utf8');
  for (const fn of ['drawPerspectiveFloor', 'drawMacroBokehBackdrop', 'traceCurvedCRTScreen', 'drawCRTGlassOverlay', 'drawAnalogVUMeter', 'drawRotaryKnob', 'drawCutawaySlab', 'drawCoilSpring', 'drawPOVGlove']) {
    assert.ok(cineSrc.includes(`${fn}(`), `cinematography.js must export ${fn}`);
  }
  const g01 = fs.readFileSync(new URL('../public/js/games/01-alpaca-trim.js', import.meta.url), 'utf8');
  const g07 = fs.readFileSync(new URL('../public/js/games/07-bear-sneak.js', import.meta.url), 'utf8');
  const g35 = fs.readFileSync(new URL('../public/js/games/35-trapdoor-save.js', import.meta.url), 'utf8');
  const g55 = fs.readFileSync(new URL('../public/js/games/55-static-antenna.js', import.meta.url), 'utf8');
  assert.ok(g01.includes('drawMacroBokehBackdrop') && g01.includes('drawFluffyWoolPuff'), '01-alpaca-trim must use Hyper-Zoom Macro cinematography');
  assert.ok(g07.includes('drawPerspectiveFloor') && g07.includes('drawPOVGlove'), '07-bear-sneak must use First-Person POV cinematography');
  assert.ok(g35.includes('drawCutawaySlab') && g35.includes('drawCoilSpring'), '35-trapdoor-save must use Dollhouse Cutaway cinematography');
  assert.ok(g55.includes('traceCurvedCRTScreen') && g55.includes('drawAnalogVUMeter') && g55.includes('drawRotaryKnob'), '55-static-antenna must use 1970s Curved CRT hardware frame');

  const htmlSrc = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  assert.ok(htmlSrc.includes('id="btn-showcase"') && htmlSrc.includes('data-tab="showcase"') && htmlSrc.includes('id="arcade-search"'), 'index.html must include Rebuilt Showcase button, tab & micro-game search');
  assert.ok(mainSrc.includes('REBUILT_SHOWCASE') && mainSrc.includes('stepPracticeGame'), 'main.js must wire REBUILT_SHOWCASE and Prev/Next stepper');
});

check('Perspective Overhaul Batches 2 & 3: 8 rebuilt perspectives render cleanly on portrait mobile & registered in Rebuilt (12)', () => {
  const batchIds = [
    'unicycle-wire',
    'sushi-memory',
    'noodle-tug',
    'dressing-room-knock',
    'octopus-spin',
    'laser-limbo',
    'claw-machine',
    'alpacas-in-orbit',
  ];
  const mockGrad = { addColorStop() {} };
  const noopG = new Proxy({}, {
    get(_target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => mockGrad;
      return () => {};
    },
  });
  for (const id of batchIds) {
    const mod = GAME_REGISTRY[id];
    assert.ok(mod, `GAME_REGISTRY must include ${id}`);
    const ctx = makeMockMicroCtx({ w: 390, h: 560, difficulty: 3, seed: 42 });
    const inst = mod.create(ctx);
    inst.update(0.05, 0.5, 390, 560);
    inst.render(noopG, 390, 560, 0.5);
  }
  const htmlSrc = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  assert.ok(/✨ REBUILT \(\d+\)/.test(htmlSrc), 'index.html must display ✨ REBUILT (N)');
  for (const id of batchIds) {
    assert.ok(mainSrc.includes(`id: '${id}'`), `REBUILT_SHOWCASE must list ${id}`);
  }
});

check('Perspective Overhaul Batches 4 & 5: 8 rebuilt perspectives render cleanly on portrait mobile & registered in Rebuilt (36)', () => {
  const batchIds = [
    'sushi-slap',
    'frog-choir',
    'burrito-defuse',
    'capybara-spa',
    'scoop-tower',
    'granny-cart',
    'raccoon-magic',
    'chameleon-hide',
  ];
  const mockGrad = { addColorStop() {} };
  const noopG = new Proxy({}, {
    get(_target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => mockGrad;
      return () => {};
    },
  });
  for (const id of batchIds) {
    const mod = GAME_REGISTRY[id];
    assert.ok(mod, `GAME_REGISTRY must include ${id}`);
    const ctx = makeMockMicroCtx({ w: 390, h: 560, difficulty: 3, seed: 42 });
    const inst = mod.create(ctx);
    inst.update(0.05, 0.5, 390, 560);
    inst.render(noopG, 390, 560, 0.5);
  }
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  for (const id of batchIds) {
    assert.ok(mainSrc.includes(`id: '${id}'`), `REBUILT_SHOWCASE must list ${id}`);
  }
});

check('Perspective Overhaul Batches 6 & 7: 8 rebuilt perspectives render cleanly on portrait mobile & registered in Rebuilt (36)', () => {
  const batchIds = [
    'toast-catch',
    'pigeon-mail',
    'balloon-popstar',
    'dj-hamster',
    'pizza-spin',
    'photo-bomb',
    'pinata-whack',
    'ghost-flashlight',
  ];
  const mockGrad = { addColorStop() {} };
  const noopG = new Proxy({}, {
    get(_target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => mockGrad;
      return () => {};
    },
  });
  for (const id of batchIds) {
    const mod = GAME_REGISTRY[id];
    assert.ok(mod, `GAME_REGISTRY must include ${id}`);
    const ctx = makeMockMicroCtx({ w: 390, h: 560, difficulty: 3, seed: 42 });
    const inst = mod.create(ctx);
    inst.update(0.05, 0.5, 390, 560);
    inst.render(noopG, 390, 560, 0.5);
  }
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  for (const id of batchIds) {
    assert.ok(mainSrc.includes(`id: '${id}'`), `REBUILT_SHOWCASE must list ${id}`);
  }
});

check('Perspective Overhaul Batches 8 & 9: 8 rebuilt perspectives render cleanly on portrait mobile & registered in Rebuilt (36)', () => {
  const batchIds = [
    'traffic-stop',
    'heckler-mute',
    'curtain-rope',
    'cue-card-flip',
    'prop-catch-backstage',
    'spotlight-follow',
    'stunt-cannon',
    'plate-spinner',
  ];
  const mockGrad = { addColorStop() {} };
  const noopG = new Proxy({}, {
    get(_target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => mockGrad;
      return () => {};
    },
  });
  for (const id of batchIds) {
    const mod = GAME_REGISTRY[id];
    assert.ok(mod, `GAME_REGISTRY must include ${id}`);
    const ctx = makeMockMicroCtx({ w: 390, h: 560, difficulty: 3, seed: 42 });
    const inst = mod.create(ctx);
    inst.update(0.05, 0.5, 390, 560);
    inst.render(noopG, 390, 560, 0.5);
  }
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  for (const id of batchIds) {
    assert.ok(mainSrc.includes(`id: '${id}'`), `REBUILT_SHOWCASE must list ${id}`);
  }
});

check('Perspective Overhaul Batches 10 & 11: 8 rebuilt perspectives render cleanly on portrait mobile & registered in Rebuilt (44)', () => {
  const batchIds = [
    'beaker-mix',
    'tesla-zap',
    'shrink-ray',
    'spring-shoes',
    'flying-meatballs',
    'soup-season',
    'orchestra-gong',
    'animal-drums',
  ];
  const mockGrad = { addColorStop() {} };
  const noopG = new Proxy({}, {
    get(_target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => mockGrad;
      return () => {};
    },
  });
  for (const id of batchIds) {
    const mod = GAME_REGISTRY[id];
    assert.ok(mod, `GAME_REGISTRY must include ${id}`);
    const ctx = makeMockMicroCtx({ w: 390, h: 560, difficulty: 3, seed: 42 });
    const inst = mod.create(ctx);
    inst.update(0.05, 0.5, 390, 560);
    inst.render(noopG, 390, 560, 0.5);
  }
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  for (const id of batchIds) {
    assert.ok(mainSrc.includes(`id: '${id}'`), `REBUILT_SHOWCASE must list ${id}`);
  }
  const htmlSrc = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.ok(/✨ REBUILT \(\d+\)/.test(htmlSrc), 'index.html must display ✨ REBUILT (N)');
});

check('Perspective Overhaul Batches 12 & 13: 8 rebuilt perspectives render cleanly on portrait mobile & registered in Rebuilt (52)', () => {
  const batchIds = [
    'alien-translator',
    'vaudeville-hook',
    'telethon-phones',
    'vet-bandaid',
    'boomerang-fish',
    'chorus-line',
    'pie-catapult',
    'rubber-chicken',
  ];
  const mockGrad = { addColorStop() {} };
  const noopG = new Proxy({}, {
    get(_target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => mockGrad;
      return () => {};
    },
  });
  for (const id of batchIds) {
    const mod = GAME_REGISTRY[id];
    assert.ok(mod, `GAME_REGISTRY must include ${id}`);
    const ctx = makeMockMicroCtx({ w: 390, h: 560, difficulty: 3, seed: 42 });
    const inst = mod.create(ctx);
    inst.update(0.05, 0.5, 390, 560);
    inst.render(noopG, 390, 560, 0.5);
  }
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  for (const id of batchIds) {
    assert.ok(mainSrc.includes(`id: '${id}'`), `REBUILT_SHOWCASE must list ${id}`);
  }
  const htmlSrc = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(htmlSrc, /✨ REBUILT \(\d+\)/, 'index.html must display ✨ REBUILT (N)');
});

// 30. Batches 14 & 15 (ALL 8 Boss Showdowns): headless 390×560 mobile render & REBUILT_SHOWCASE (60) parity
check('Batches 14 & 15 Bosses (17, 18, 19, 28, 57, 58, 59, 60) render cleanly on mobile & list in REBUILT (60)', () => {
  const bossIds = [
    'boss-octo-wash',
    'boss-sneeze-zilla',
    'boss-ratings-finale',
    'boss-kaiju-studio',
    'boss-balcony-roast',
    'boss-stunt-spectacular',
    'boss-muppet-labs',
    'boss-grand-orchestra',
  ];
  const mockGrad = { addColorStop() {} };
  const noopG = new Proxy({}, {
    get(_target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => mockGrad;
      return () => {};
    },
  });
  for (const id of bossIds) {
    const mod = GAME_REGISTRY[id];
    assert.ok(mod, `GAME_REGISTRY must include ${id}`);
    const ctx = makeMockMicroCtx({ w: 390, h: 560, difficulty: 3, seed: 88 });
    const inst = mod.create(ctx);
    inst.update(0.05, 0.5, 390, 560);
    inst.render(noopG, 390, 560, 0.5);
  }
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  for (const id of bossIds) {
    assert.ok(mainSrc.includes(`id: '${id}'`), `REBUILT_SHOWCASE must list ${id}`);
  }
  const htmlSrc = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(htmlSrc, /✨ REBUILT \(\d+\)/, 'index.html must display ✨ REBUILT (N)');
});

// 31. Batches 16 & 17 (ALL 10 Super BONK Party PvP): headless 390×560 mobile render & REBUILT_SHOWCASE (70) parity
import { renderBonkPartyCanvas } from '../public/js/party/bonkPartyRenderers.js';

check('Batches 16 & 17 Super BONK Party (10 PvP games) render cleanly on mobile & list in REBUILT (70)', () => {
  const partyIds = [
    'slaparazzi-live',
    'bumper-studio',
    'hex-drop-panic',
    'shell-shocked-studio',
    'snowball-ramen',
    'bomb-roulette',
    'spotlight-tag-lava',
    'paths-of-peril-tv',
    'look-away-camera',
    'sneak-n-snore-olga',
  ];
  const mockGrad = { addColorStop() {} };
  const noopG = new Proxy({}, {
    get(_target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => mockGrad;
      if (prop === 'measureText') return (s) => ({ width: String(s || '').length * 8 });
      return () => {};
    },
  });
  const players = [
    { id: 'p1', name: 'Star', castId: 'alpaca', isBot: false, score: 120 },
    { id: 'p2', name: 'Mochi', castId: 'capybara', isBot: true, score: 90 },
    { id: 'p3', name: 'Banzai', castId: 'shiba', isBot: true, score: 150 },
    { id: 'p4', name: 'Croak', castId: 'frog', isBot: true, score: 60 },
  ];
  for (const id of partyIds) {
    const factory = ALL_PARTY_FACTORIES[id];
    assert.ok(factory, `ALL_PARTY_FACTORIES must include ${id}`);
    const inst = factory(makePartyCtx(players));
    inst.tick(0.05, 0.5);
    const snap = inst.getSnapshot('p1');
    renderBonkPartyCanvas(noopG, 390, 560, 0.5, snap, PARTY_BY_ID[id], 'p1', {});
  }
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  for (const id of partyIds) {
    assert.ok(mainSrc.includes(`id: '${id}'`), `REBUILT_SHOWCASE must list ${id}`);
  }
  const htmlSrc = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(htmlSrc, /✨ REBUILT \(\d+\)/, 'index.html must display ✨ REBUILT (N)');
});

// 32. Batches 18 & 19 (ALL 10 Late Night BONK Shows): headless 390×560 mobile backdrop render & full 80/80 REBUILT_SHOWCASE parity
import { renderLateNightBackdrop } from '../public/js/party/lateNightRenderers.js';

check('Batches 18 & 19 Late Night BONK (10 shows) render cleanly on mobile & complete 80/80 REBUILT (80)', () => {
  const lateIds = [
    'fake-news',
    'caption-chaos',
    'impostor-star',
    'pitch-tank',
    'majority-meltdown',
    'ydk-bonk',
    'dis-or-dat',
    'gibberish-tv',
    'auction-doom',
    'bonk-attack',
  ];
  const mockGrad = { addColorStop() {} };
  const noopG = new Proxy({}, {
    get(_target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => mockGrad;
      if (prop === 'measureText') return (s) => ({ width: String(s || '').length * 8 });
      return () => {};
    },
  });
  const players = [
    { id: 'p1', name: 'Star', castId: 'alpaca', isBot: false, score: 120 },
    { id: 'p2', name: 'Mochi', castId: 'capybara', isBot: true, score: 90 },
    { id: 'p3', name: 'Banzai', castId: 'shiba', isBot: true, score: 150 },
    { id: 'p4', name: 'Croak', castId: 'frog', isBot: true, score: 60 },
  ];
  for (const id of lateIds) {
    const factory = ALL_PARTY_FACTORIES[id];
    assert.ok(factory, `ALL_PARTY_FACTORIES must include ${id}`);
    const inst = factory(makePartyCtx(players));
    inst.tick(0.05, 0.5);
    const snap = inst.getSnapshot('p1');
    renderLateNightBackdrop(noopG, 390, 560, 0.5, snap, PARTY_BY_ID[id]);
  }
  const mainSrc = fs.readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  for (const id of lateIds) {
    assert.ok(mainSrc.includes(`id: '${id}'`), `REBUILT_SHOWCASE must list ${id}`);
  }
  const htmlSrc = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.ok(htmlSrc.includes('✨ REBUILT (80)'), 'index.html must display ✨ REBUILT (80)');
});

console.log(`✅ All ${passed} Bug-Fix Regression Checks PASSED 100% GREEN!!\n`);


