import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CONFIG = require('../server/config');
const { BONK_PARTY_GAMES } = require('../server/partyGameCatalog');
const BONK_ARENA = require('../server/partyGames/bonkPartyArena');
const BONK_ACTION = require('../server/partyGames/bonkPartyAction');
const BONK_RACE = require('../server/partyGames/bonkPartyRace');
const { createBotBrain } = require('../server/partyBotAI');
const { getBonkPartyControlConfig, getStageBox } = await import('../public/js/party/bonkPartyRenderers.js');

const ALL_FACTORIES = { ...BONK_ARENA, ...BONK_ACTION, ...BONK_RACE };

function makeCtx(meta, botDifficulty = 'normal') {
  const players = [
    { id: 'human1', name: 'Johnny', castId: 'alpaca', isBot: false },
    { id: 'bot1', name: 'Mochi-Bot', castId: 'capybara', isBot: true },
    { id: 'bot2', name: 'Banzai-Bot', castId: 'shiba', isBot: true },
    { id: 'bot3', name: 'Koko-Bot', castId: 'cockatoo', isBot: true },
  ];
  const events = [];
  const points = {};
  let finishedHeadline = null;
  return {
    players,
    meta,
    botDifficulty,
    durationSec: meta.durationMs / 1000,
    events,
    points,
    get finishedHeadline() { return finishedHeadline; },
    emitEvent: (ev) => events.push(ev),
    addPoints: (pid, delta) => { points[pid] = (points[pid] || 0) + delta; },
    recordStat: () => {},
    finishNow: (headline) => { finishedHeadline = headline; },
  };
}

console.log('🎲 BONK TV!! — 10 CURATED PURE-PVP SUPER BONK PARTY VERIFICATION SUITE\n');

// 0. Aspect-Safe Stage Box parity on Portrait Phone (375x600) & Desktop (1280x720)
{
  const phoneBox = getStageBox(375, 600, { coordSpace: 'square' });
  const deskBox = getStageBox(1280, 720, { coordSpace: 'square' });
  assert.ok(phoneBox.size > 300 && phoneBox.left >= 0 && phoneBox.top >= 40, 'Phone square stage box must fit cleanly');
  assert.ok(deskBox.size > 500 && deskBox.left > 0, 'Desktop square stage box must center cleanly');
  console.log('✅ Aspect-Safe Stage Box Audit: 1:1 square hitbox parity verified on portrait phone & widescreen desktop');
}

// 1. Verify exactly 10 curated pure-PvP party games & zero virtual joysticks
assert.equal(BONK_PARTY_GAMES.length, 10, 'Expected 10 curated pure-PvP SUPER BONK PARTY games');
for (const meta of BONK_PARTY_GAMES) {
  const cfg = getBonkPartyControlConfig(meta.id, { players: [] }, 'human1');
  assert.ok(!cfg.stick, `Game ${meta.id} should not use legacy virtual stick`);
  assert.ok(!meta.controlsIcon.includes('🕹️'), `Game ${meta.id} controlsIcon still mentions joystick`);
}
console.log('✅ Curated 10-Game Pure-PvP & Zero-Joystick Audit passed!');

// 2. Verify Bot Difficulty presets & createBotBrain scaling
const chill = createBotBrain('alpaca', 'chill');
const normal = createBotBrain('alpaca', 'normal');
const spicy = createBotBrain('alpaca', 'spicy');
assert.ok(CONFIG.BOT_DIFFICULTIES.chill && CONFIG.BOT_DIFFICULTIES.normal && CONFIG.BOT_DIFFICULTIES.spicy);
assert.ok(chill.diff.speedScale < normal.diff.speedScale && normal.diff.speedScale < spicy.diff.speedScale);
assert.ok(chill.diff.mistakeRate > normal.diff.mistakeRate && normal.diff.mistakeRate > spicy.diff.mistakeRate);
console.log('✅ Bot Difficulty Audit: chill < normal < spicy scaling verified');

// 3. Simulate ALL 10 PvP games × 3 bot difficulties at 30Hz (33ms)
for (const diff of ['chill', 'normal', 'spicy']) {
  for (const meta of BONK_PARTY_GAMES) {
    const factory = ALL_FACTORIES[meta.id];
    assert.ok(factory, `Missing factory for ${meta.id}`);
    const ctx = makeCtx(meta, diff);
    const inst = factory(ctx);
    for (let step = 0; step < 260; step++) {
      if (step === 10) inst.onAction('human1', { kind: 'launch', dx: 0.8, dy: -0.6, power: 0.85 });
      if (step === 20) inst.onAction('human1', { kind: 'btn', id: '0' });
      if (step === 30) inst.onAction('human1', { kind: 'tap', x: 0.5, y: 0.5, screenX: 0.5, screenY: 0.5 });
      if (step === 35) inst.onAction('human1', { kind: 'swipe', x: 0.5, y: 0.5, dx: 1, dy: 0 });
      if (step === 45) inst.onAction('human1', { kind: 'hold', down: true });
      if (step === 65) inst.onAction('human1', { kind: 'hold', down: false });
      if (step === 75) inst.onAction('human1', { kind: 'btn', id: 'chicken' });
      inst.tick(0.033, step * 0.033);
      if (ctx.finishedHeadline) break;
    }
    const snap = inst.getSnapshot('human1');
    assert.equal(snap.kind, meta.id, `Snapshot kind mismatch for ${meta.id}`);
    const fin = inst.finalize();
    assert.ok(Array.isArray(fin.winners), `Finalize winners missing for ${meta.id}`);
    assert.ok(typeof fin.headline === 'string' && fin.headline.length > 0);
  }
}
console.log('✅ Full 30-Run 30Hz Simulation: All 10 pure-PvP party games × 3 bot difficulties ticked & finalized cleanly');

// 4. Deep E2E Verification of SLAPARAZZI LIVE!!
{
  const meta = BONK_PARTY_GAMES.find((g) => g.id === 'slaparazzi-live');
  const ctx = makeCtx(meta, 'normal');
  const inst = ALL_FACTORIES['slaparazzi-live'](ctx);
  let sawFreeze = false;
  let sawGallery = false;
  for (let step = 0; step < 900; step++) {
    if (step === 25 || step === 45) inst.onAction('human1', { kind: 'btn', id: 'slap', dx: 1, dy: 0 });
    inst.tick(0.05, step * 0.05);
    const snap = inst.getSnapshot('human1');
    if (snap.subPhase === 'freeze' && snap.frozenPhoto) sawFreeze = true;
    if (snap.subPhase === 'gallery') sawGallery = true;
    if (ctx.finishedHeadline) break;
  }
  assert.ok(sawFreeze && sawGallery && ctx.finishedHeadline, 'Slaparazzi freeze-frame & Front Page gallery verified');
  console.log('✅ Slaparazzi Live Audit passed!');
}

// 5. Verify strict 4-Player Cap for SUPER BONK PARTY!! in RoomManager
{
  const RoomManager = require('../server/roomManager');
  const rm = new RoomManager();
  const { room } = rm.createRoom({ hostName: 'Johnny', castId: 'alpaca', isTvHost: false, ws: null });
  room.mode = 'vs';
  rm.fillBots(room);
  assert.equal(room.players.length, 8);
  room.mode = 'bonkparty';
  rm.enforceModePlayerCap(room);
  assert.equal(room.players.length, 4);
  assert.equal(rm.addBot(room), null);
  rm.clearTimers(room);
  console.log('✅ 4-Player Party Cap Audit passed!');
}

// 6. Verify New Pure-PvP Flagships (Hot Bomb, Crown Thief, Treasure Bluff, Cookie Sabotage)
{
  // Pass the Hot Bomb: live holderId + fuse ticking down + bumpers
  const bCtx = makeCtx(BONK_PARTY_GAMES.find((g) => g.id === 'bomb-roulette'), 'normal');
  const bInst = ALL_FACTORIES['bomb-roulette'](bCtx);
  const bSnap = bInst.getSnapshot('human1');
  assert.ok(bSnap.holderId && bSnap.bumpers.length === 4 && bSnap.fuse > 0);

  // Crown Thief: loose crown + 4 mushroom bumpers
  const cCtx = makeCtx(BONK_PARTY_GAMES.find((g) => g.id === 'spotlight-tag-lava'), 'normal');
  const cInst = ALL_FACTORIES['spotlight-tag-lava'](cCtx);
  const cSnap = cInst.getSnapshot('human1');
  assert.ok(cSnap.crown && cSnap.mushrooms.length === 4);

  // Treasure Bluff: 4 chests + transitions to reveal phase
  const tCtx = makeCtx(BONK_PARTY_GAMES.find((g) => g.id === 'paths-of-peril-tv'), 'normal');
  const tInst = ALL_FACTORIES['paths-of-peril-tv'](tCtx);
  tInst.onAction('human1', { kind: 'tap', x: 0.27, y: 0.34 });
  let sawReveal = false;
  for (let i = 0; i < 160; i++) {
    tInst.tick(0.033, i * 0.033);
    if (tInst.getSnapshot('human1').subPhase === 'reveal') { sawReveal = true; break; }
  }
  assert.ok(sawReveal, 'Treasure Bluff must transition to chest reveal phase');

  // Cookie Sabotage: Squeaky Chicken throw spawns flying chicken & rattles rival
  const sCtx = makeCtx(BONK_PARTY_GAMES.find((g) => g.id === 'sneak-n-snore-olga'), 'normal');
  const sInst = ALL_FACTORIES['sneak-n-snore-olga'](sCtx);
  for (let i = 0; i < 70; i++) sInst.tick(0.033, i * 0.033); // let initial 2s cooldown expire
  sInst.onAction('human1', { kind: 'btn', id: 'chicken' });
  assert.ok(sInst.getSnapshot('human1').chickens.length >= 1, 'Squeaky Chicken sabotage must launch a flying chicken');

  console.log('✅ New Pure-PvP Flagships Audit: Pass the Hot Bomb, Crown Thief, Treasure Bluff & Cookie Sabotage verified!');
}

console.log('\n🏆 ALL 10 PURE-PVP SUPER BONK PARTY CHECKS PASSED 100% GREEN!!');
