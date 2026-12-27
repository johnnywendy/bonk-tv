'use strict';

/**
 * BONK TV!! v4.2 — SUPER BONK PARTY!! Phone-Native Reimagined Games (Part 3: 8 Race, Catcher & Chaos Bangers)
 *   18. eatsa-ramen-feast    — MEGA-PIZZA FRENZY!! (Tap directly on spinning slices & golden truffles to lunge-chomp!)
 *   19. scoop-island         — SUNDAE SCRAMBLE!! (One-thumb horizontal rail slide + flick-up whipped cream splat!)
 *   20. paths-of-peril-tv    — GLASS BRIDGE BLITZ!! (Tap Left/Right glass panel to leap 10 pairs — fake panes shatter!)
 *   21. platform-drop-run    — STUDIO DROP DASH!! (3-lane swipe-up/down runner + tap anywhere to jump crumbling gaps!)
 *   22. domination-mallet    — WHACK-A-GREMLIN FEVER!! (Shared 3x3 TV wall — tap popping gremlins + final Boss Gremlin!)
 *   23. crowd-counter-hotel  — COUNT THE CAST!! (2 crisp rounds + big +/- dial + animated Truth Parade reveal!)
 *   24. spotlight-tag-lava   — BROTH-HOP CHAOS!! (6x6 ramen-tile grid — tap adjacent/1-gap tiles to vault & trap rivals!)
 *   25. piranha-rhythm-jam   — SLEEPY KAIJU JAM!! (Tap 4 giant neon bongos on canvas to keep Kaiju Mikan snoozing!)
 */

const { createBotBrain } = require('../partyBotAI');

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }

const TEAM_COLORS = ['#FF5A26', '#1DE9E9', '#FF2E88', '#2EE89E'];

// =============================================================================
// 18. MEGA-PIZZA FRENZY!! (Eatsa Pizza — Direct Tap on Slices & Golden Truffles to Lunge-Chomp!)
// =============================================================================
function createEatsaRamenFeast(ctx) {
  let spinAngle = 0;
  let pieNum = 1;
  let slices = [];

  function spawnPie() {
    slices = [];
    const rings = [
      { r: 0.14, count: 6 },
      { r: 0.28, count: 10 },
      { r: 0.38, count: 12 },
    ];
    let id = 0;
    for (const ring of rings) {
      for (let i = 0; i < ring.count; i++) {
        const baseAng = (i / ring.count) * Math.PI * 2;
        const roll = Math.random();
        slices.push({
          id: id++,
          baseAng,
          ringR: ring.r,
          type: roll < 0.18 ? 'truffle' : roll < 0.30 ? 'jalapeno' : 'pepperoni',
          hp: ring.r > 0.34 ? 2 : 1, // Crust takes 2 chomps!
          maxHp: ring.r > 0.34 ? 2 : 1,
        });
      }
    }
    ctx.emitEvent({ kind: 'pop', word: `🍕 MEGA-PIZZA #${pieNum} SERVED!!` });
  }

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    x: 0.5 + Math.cos(i * 1.57) * 0.2,
    y: 0.5 + Math.sin(i * 1.57) * 0.2,
    chompT: 0,
    combo: 0,
    boostT: 0,
    score: 0,
  }));

  function slicePos(s) {
    const a = s.baseAng + spinAngle;
    return { x: 0.5 + Math.cos(a) * s.ringR, y: 0.5 + Math.sin(a) * s.ringR };
  }

  function chompAt(p, tx, ty) {
    if (!p) return;
    p.x = clamp(tx, 0.12, 0.88);
    p.y = clamp(ty, 0.12, 0.88);
    p.chompT = 0.22;

    let bestIdx = -1;
    let bestD = 0.14;
    for (let i = 0; i < slices.length; i++) {
      const pos = slicePos(slices[i]);
      const d = dist(tx, ty, pos.x, pos.y);
      if (d < bestD) { bestD = d; bestIdx = i; }
    }
    if (bestIdx >= 0) {
      const s = slices[bestIdx];
      const pos = slicePos(s);
      s.hp -= p.boostT > 0 ? 2 : 1;
      if (s.hp <= 0) {
        slices.splice(bestIdx, 1);
        p.combo += 1;
        let pts = s.type === 'truffle' ? 120 : s.type === 'jalapeno' ? 75 : 42;
        pts += Math.min(30, p.combo * 4);
        if (s.type === 'jalapeno') p.boostT = 3.5;
        p.score += pts;
        ctx.addPoints(p.id, pts, s.type === 'truffle' ? '🍄 GOLDEN TRUFFLE!!' : '');
        ctx.recordStat(p.id, 'fastHits', 1);
        ctx.emitEvent({
          kind: 'pop', x: pos.x, y: pos.y,
          word: s.type === 'truffle' ? '🍄 +120!!' : s.type === 'jalapeno' ? '🌶️ TURBO CHOMP!' : `CHOMP +${pts}`,
        });
        if (slices.length === 0) {
          pieNum += 1;
          spawnPie();
        }
      } else {
        ctx.emitEvent({ kind: 'bonk', x: pos.x, y: pos.y, word: 'CRUNCH!' });
      }
    }
  }

  spawnPie();

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'tap') {
        chompAt(p, Number(a.x) || 0.5, Number(a.y) || 0.5);
      } else if (a.kind === 'btn' && a.id === 'chomp') {
        chompAt(p, p.x, p.y);
      } else if (a.kind === 'move' && (a.dx || a.dy)) {
        p.x = clamp(p.x + a.dx * 0.08, 0.12, 0.88);
        p.y = clamp(p.y + a.dy * 0.08, 0.12, 0.88);
      }
    },

    tick(dt) {
      spinAngle += dt * (0.28 + pieNum * 0.06);
      for (const p of players) {
        p.chompT = Math.max(0, p.chompT - dt);
        p.boostT = Math.max(0, p.boostT - dt);
        if (p.isBot && p.brain && p.brain.shouldThink(dt, 1.35) && slices.length) {
          const target = slices.find((s) => s.type === 'truffle') || slices[Math.floor(Math.random() * slices.length)];
          const pos = slicePos(target);
          chompAt(p, pos.x, pos.y);
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'eatsa-ramen-feast',
        pieNum,
        spinAngle,
        slices: slices.map((s) => {
          const pos = slicePos(s);
          return { id: s.id, x: pos.x, y: pos.y, type: s.type, hp: s.hp, maxHp: s.maxHp };
        }),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          x: p.x, y: p.y, chomp: p.chompT > 0, boost: p.boostT > 0, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} DEVOURED THE MEGA-PIZZA!!` : 'PIZZA PARTY!!',
      };
    },
  };
}

// =============================================================================
// 19. SUNDAE SCRAMBLE!! (Phone-Native Horizontal Rail Catcher + Flick-Up Cream Splat!)
// =============================================================================
function createScoopIsland(ctx) {
  const FLAVORS = ['#FF69B4', '#2EE89E', '#FFE033', '#1DE9E9', '#A855F7'];
  let nextScoopId = 1;
  const scoops = [];
  const splats = [];
  let spawnCd = 0.45;

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    x: 0.2 + (i / Math.max(1, ctx.players.length - 1 || 1)) * 0.6,
    targetX: 0.2 + (i / Math.max(1, ctx.players.length - 1 || 1)) * 0.6,
    stack: [], // array of flavor colors!
    wobble: 0,
    splatCd: 0,
    score: 0,
  }));

  function launchCreamSplat(p) {
    if (!p || p.splatCd > 0) return;
    const leader = [...players].filter((o) => o.id !== p.id).sort((a, b) => b.stack.length - a.stack.length || b.score - a.score)[0];
    if (!leader) return;
    p.splatCd = 3.2;
    splats.push({
      id: `sp_${Math.random().toString(36).slice(2, 7)}`,
      ownerId: p.id,
      targetId: leader.id,
      sx: p.x, sy: 0.80,
      tx: leader.x, ty: 0.74,
      x: p.x, y: 0.80,
      t: 0, dur: 0.42,
    });
    ctx.emitEvent({ kind: 'dash', x: p.x, y: 0.78, word: '🍦 CREAM SPLAT!!' });
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'rail') p.targetX = clamp(Number(a.x) || 0.5, 0.08, 0.92);
      else if (a.kind === 'tap') p.targetX = clamp(Number(a.x) || 0.5, 0.08, 0.92);
      else if (a.kind === 'btn' && a.id === 'splat') launchCreamSplat(p);
      else if (a.kind === 'move' && a.dx) p.targetX = clamp(p.targetX + a.dx * 0.07, 0.08, 0.92);
    },

    tick(dt, elapsed) {
      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnCd = Math.max(0.28, 0.54 - elapsed * 0.006);
        const roll = Math.random();
        const type = roll < 0.16 ? 'gold' : roll < 0.34 ? 'chili' : 'scoop';
        scoops.push({
          id: `sc_${nextScoopId++}`,
          type, // scoop | gold (triple!) | chili (drops 2 scoops!)
          color: type === 'gold' ? '#FFE033' : type === 'chili' ? '#FF2E2E' : FLAVORS[Math.floor(Math.random() * FLAVORS.length)],
          x: 0.09 + Math.random() * 0.82,
          y: -0.05,
          vy: type === 'gold' ? 0.38 : 0.30 + Math.random() * 0.14,
        });
      }

      // Flying whipped-cream splats!
      for (let i = splats.length - 1; i >= 0; i--) {
        const sp = splats[i];
        sp.t += dt;
        const k = clamp(sp.t / sp.dur, 0, 1);
        const tgt = players.find((x) => x.id === sp.targetId);
        if (tgt) sp.tx = tgt.x;
        sp.x = sp.sx + (sp.tx - sp.sx) * k;
        sp.y = sp.sy + (sp.ty - sp.sy) * k - Math.sin(k * Math.PI) * 0.28;
        if (k >= 1) {
          if (tgt && tgt.stack.length > 0) {
            tgt.stack.pop();
            tgt.wobble = 1.0;
            ctx.emitEvent({ kind: 'splat', x: tgt.x, y: 0.74, color: '#FFF6E5', word: 'SPLAT!! -1 SCOOP!' });
          }
          splats.splice(i, 1);
        }
      }

      for (const p of players) {
        p.splatCd = Math.max(0, p.splatCd - dt);
        p.wobble = Math.max(0, p.wobble - dt * 1.8);
        if (p.isBot && p.brain && p.brain.shouldThink(dt, 0.72)) {
          const good = scoops.filter((s) => s.type !== 'chili' && s.y < 0.80).sort((a, b) => (b.type === 'gold' ? 2 : 1) * b.y - (a.type === 'gold' ? 2 : 1) * a.y);
          if (good[0]) p.targetX = clamp(good[0].x + (Math.random() - 0.5) * p.brain.aimJitter * 0.25, 0.1, 0.9);
          if (p.splatCd <= 0 && Math.random() < 0.15) launchCreamSplat(p);
        }
        const spd = p.isBot ? 6.5 * p.brain.speedScale : 15;
        p.x += (p.targetX - p.x) * Math.min(1, dt * spd);
      }

      for (let i = scoops.length - 1; i >= 0; i--) {
        const s = scoops[i];
        s.y += s.vy * dt;
        if (s.y > 0.92) { scoops.splice(i, 1); continue; }
        if (s.y >= 0.70 && s.y <= 0.84) {
          for (const p of players) {
            if (Math.abs(p.x - s.x) < 0.08) {
              if (s.type === 'chili') {
                const lost = Math.min(2, p.stack.length);
                for (let k = 0; k < lost; k++) p.stack.pop();
                p.wobble = 1.0;
                p.score = Math.max(0, p.score - 50);
                ctx.addPoints(p.id, -50, 'Spicy Chili!');
                ctx.recordStat(p.id, 'disasters', 1);
                ctx.emitEvent({ kind: 'wrong', x: p.x, y: 0.74, word: '🌶️ SPICY! -2 SCOOPS!' });
              } else if (s.type === 'gold') {
                p.stack.push('#FFE033', '#FF2E88');
                if (p.stack.length > 10) p.stack.splice(0, p.stack.length - 10);
                p.score += 130;
                ctx.addPoints(p.id, 130, '🍒 GOLD SUNDAE!!');
                ctx.recordStat(p.id, 'fastHits', 1);
                ctx.emitEvent({ kind: 'pop', x: p.x, y: 0.72, word: '🍒 GOLD +130!!' });
              } else {
                p.stack.push(s.color);
                if (p.stack.length > 10) p.stack.shift();
                const pts = 45 + p.stack.length * 8;
                p.score += pts;
                ctx.addPoints(p.id, pts);
                ctx.emitEvent({ kind: 'pop', x: p.x, y: 0.74, word: `🍨 +${pts}` });
              }
              scoops.splice(i, 1);
              break;
            }
          }
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'scoop-island',
        scoops: scoops.map((s) => ({ ...s })),
        splats: splats.map((sp) => ({ id: sp.id, x: sp.x, y: sp.y })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          x: p.x, stack: p.stack, coneWobble: p.wobble,
          splatReady: p.splatCd <= 0, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score || b.stack.length - a.stack.length);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} BUILT THE TALLEST SUNDAE!!` : 'ICE CREAM CHAOS!!',
      };
    },
  };
}

// =============================================================================
// 20. TREASURE BLUFF!! (4-Chest Island Prisoner's Dilemma — Solo Pick Wins, Ties BONK for ZERO!)
// =============================================================================
function createPathsOfPeril(ctx) {
  const TOTAL_ROUNDS = 5;
  let roundNum = 1;
  let subPhase = 'pick'; // pick | reveal
  let timer = 4.2;
  let chests = [];

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    pick: -1,
    outcome: '', // 'win' | 'bonk' | 'trap'
    lastDelta: 0,
    score: 0,
  }));

  function setupChests() {
    subPhase = 'pick';
    timer = 4.2;
    const mult = roundNum === TOTAL_ROUNDS ? 2 : 1;
    const fourthChest = roundNum >= 3
      ? { label: 'STEAL 120!', icon: '🧲', pts: 120 * mult, steal: true, color: '#9B4DFF', mystery: false }
      : { label: 'MYSTERY?!', icon: '🎲', pts: Math.random() < 0.65 ? 220 * mult : -60, steal: false, color: '#FF2E88', mystery: true };
    const raw = [
      { label: 'ROYAL GOLD', icon: '👑', pts: 260 * mult, steal: false, color: '#FFE033', mystery: false },
      { label: 'GEM STASH',  icon: '💎', pts: 180 * mult, steal: false, color: '#1DE9E9', mystery: false },
      { label: 'COIN BAG',   icon: '🪙', pts: 110 * mult, steal: false, color: '#2EE89E', mystery: false },
      fourthChest,
    ];
    // Shuffle positions so players must read & bluff every round!
    for (let i = raw.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [raw[i], raw[j]] = [raw[j], raw[i]];
    }
    const coords = [
      { x: 0.27, y: 0.34 }, { x: 0.73, y: 0.34 },
      { x: 0.27, y: 0.68 }, { x: 0.73, y: 0.68 },
    ];
    chests = raw.map((c, idx) => ({
      id: idx,
      ...c,
      x: coords[idx].x,
      y: coords[idx].y,
      claimants: [],
      bonked: false,
    }));
    players.forEach((p) => { p.pick = -1; p.outcome = ''; p.lastDelta = 0; });
    ctx.emitEvent({ kind: 'pop', word: roundNum === TOTAL_ROUNDS ? '🔥 FINAL ROUND 2× + STEAL CHEST!!' : roundNum >= 3 ? `🧲 ROUND ${roundNum}: STEAL CHEST LIVE!!` : `🏝️ ROUND ${roundNum}: PICK 1 CHEST!!` });
  }

  function revealChests() {
    subPhase = 'reveal';
    timer = 2.65;
    // Auto-assign anyone who didn't tap in time
    for (const p of players) {
      if (!Number.isInteger(p.pick) || p.pick < 0 || p.pick > 3) p.pick = Math.floor(Math.random() * 4);
      chests[p.pick].claimants.push(p.id);
    }

    let anyBonk = false;
    for (const c of chests) {
      if (c.claimants.length === 1) {
        const winner = players.find((x) => x.id === c.claimants[0]);
        if (winner) {
          if (c.steal) {
            const leader = [...players].filter((x) => x.id !== winner.id).sort((a, b) => b.score - a.score)[0];
            const stealAmt = c.pts;
            winner.outcome = 'win';
            winner.lastDelta = stealAmt;
            winner.score += stealAmt;
            ctx.addPoints(winner.id, stealAmt, `🧲 Stole ${stealAmt}!`);
            ctx.recordStat(winner.id, 'fastHits', 1);
            if (leader) {
              leader.score = Math.max(0, leader.score - 100);
              ctx.addPoints(leader.id, -100, '🧲 ROBBED!');
              ctx.recordStat(leader.id, 'disasters', 1);
            }
            ctx.emitEvent({ kind: 'slap', x: c.x, y: c.y, word: leader ? `🧲 ROBBED ${leader.name.slice(0, 7)}!!` : `🧲 +${stealAmt}!!` });
          } else if (c.pts > 0) {
            winner.outcome = 'win';
            winner.lastDelta = c.pts;
            winner.score += c.pts;
            ctx.addPoints(winner.id, c.pts, `${c.icon} Solo Grab!`);
            ctx.recordStat(winner.id, 'fastHits', 1);
            ctx.emitEvent({ kind: 'pop', x: c.x, y: c.y, word: `${c.icon} +${c.pts}!!` });
          } else {
            winner.outcome = 'trap';
            winner.lastDelta = c.pts;
            winner.score = Math.max(0, winner.score + c.pts);
            ctx.addPoints(winner.id, c.pts, '💣 Booby Trap!');
            ctx.recordStat(winner.id, 'disasters', 1);
            ctx.emitEvent({ kind: 'wrong', x: c.x, y: c.y, word: '💣 TRAP -60!!' });
          }
        }
      } else if (c.claimants.length >= 2) {
        c.bonked = true;
        anyBonk = true;
        for (const pid of c.claimants) {
          const pl = players.find((x) => x.id === pid);
          if (pl) {
            pl.outcome = 'bonk';
            pl.lastDelta = 0;
            ctx.recordStat(pl.id, 'disasters', 1);
          }
        }
        ctx.emitEvent({ kind: 'slap', x: c.x, y: c.y, word: `💥 ${c.claimants.length}-WAY BONK!! $0!` });
      }
    }
    if (!anyBonk) ctx.emitEvent({ kind: 'reveal', word: '✨ ZERO COLLISIONS!!' });
  }

  setupChests();

  return {
    onPlayerLeave(playerId) {
      const idx = players.findIndex((x) => x.id === playerId);
      if (idx !== -1) players.splice(idx, 1);
    },
    onAction(playerId, a) {
      if (subPhase !== 'pick') return;
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'btn') {
        const id = Number(a.id);
        if (Number.isInteger(id) && id >= 0 && id <= 3) p.pick = id;
      } else if (a.kind === 'tap') {
        const tx = clamp(Number.isFinite(Number(a.x)) ? Number(a.x) : 0.5, 0, 1);
        const ty = clamp(Number.isFinite(Number(a.y)) ? Number(a.y) : 0.5, 0, 1);
        let best = 0;
        let bestD = 999;
        for (const c of chests) {
          const d = dist(tx, ty, c.x, c.y);
          if (d < bestD) { bestD = d; best = c.id; }
        }
        p.pick = best;
      }
    },

    tick(dt) {
      timer -= dt;
      if (subPhase === 'pick') {
        for (const p of players) {
          if (p.isBot && p.pick < 0 && p.brain.shouldThink(dt, 1.25)) {
            // Personality-driven bluffing! Risky bots chase top gold; sly bots grab medium!
            const risk = p.brain.profile?.risk ?? 0.5;
            const sortedChests = [...chests].sort((a, b) => b.pts - a.pts);
            const roll = Math.random();
            if (roll < risk * 0.6) p.pick = sortedChests[0].id;
            else if (roll < 0.78) p.pick = sortedChests[1].id;
            else p.pick = sortedChests[2 + Math.floor(Math.random() * 2)].id;
          }
        }
        if (timer <= 0 || players.every((p) => p.pick >= 0)) {
          revealChests();
        }
      } else if (subPhase === 'reveal') {
        if (timer <= 0) {
          if (roundNum >= TOTAL_ROUNDS) {
            ctx.finishNow('TREASURE ISLAND LOOT DIVIDED!!');
            return;
          }
          roundNum += 1;
          setupChests();
        }
      }
    },

    getSnapshot(viewerId) {
      return {
        kind: 'paths-of-peril-tv',
        roundNum,
        totalRounds: TOTAL_ROUNDS,
        subPhase,
        countdown: Math.max(0, timer),
        chests: chests.map((c) => ({
          id: c.id, label: c.label, icon: c.icon,
          pts: c.mystery && subPhase === 'pick' ? null : c.pts,
          mystery: c.mystery, steal: Boolean(c.steal), color: c.color, x: c.x, y: c.y,
          claimants: subPhase === 'reveal' ? c.claimants : [],
          bonked: c.bonked,
        })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          pick: subPhase === 'reveal' || p.id === viewerId ? p.pick : (p.pick >= 0 ? -2 : -1),
          outcome: p.outcome, lastDelta: p.lastDelta, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} OUT-BLUFFED THE WHOLE ISLAND!!` : 'GREEDY BONKS!!',
      };
    },
  };
}

// =============================================================================
// 21. STUDIO DROP DASH!! (Phone-Native 3-Lane Swipe Runner + Tap Anywhere to Jump!)
// =============================================================================
function createPlatformDropRun(ctx) {
  const LANES = 3; // 0 = top, 1 = mid, 2 = bottom
  let scrollX = 0;
  let nextMonId = 1;
  const monitors = [];

  // Build 3 endless scrolling rows of Channel 88 CRT monitors with dramatic gaps & star boosts!
  for (let lane = 0; lane < LANES; lane++) {
    for (let col = 0; col < 10; col++) {
      monitors.push({
        id: `m_${nextMonId++}`,
        lane,
        x: col * 0.20,
        w: 0.17,
        gap: col > 2 && Math.random() < 0.22,
        crumble: 0,
        dropped: false,
        star: col > 2 && Math.random() < 0.18,
      });
    }
  }

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    lane: i % LANES,
    visualLane: i % LANES,
    x: 0.22,
    hopZ: 0,
    vy: 0,
    alive: true,
    fallT: 0,
    score: 0,
  }));

  let scoreAcc = 0;

  function doJump(p) {
    if (!p || !p.alive || p.hopZ > 0.01) return;
    p.vy = 1.65;
    p.hopZ = 0.02;
    ctx.emitEvent({ kind: 'jump', x: p.x, y: 0.26 + p.lane * 0.24 });
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || !p.alive) return;
      if (a.kind === 'lane') {
        p.lane = clamp(p.lane + (Number(a.dir) || 0), 0, LANES - 1);
      } else if (a.kind === 'btn' && a.id === 'jump') {
        doJump(p);
      } else if (a.kind === 'tap') {
        doJump(p);
      }
    },

    tick(dt, elapsed) {
      const speed = 0.30 + Math.min(0.24, elapsed * 0.008);
      scrollX += speed * dt;
      scoreAcc += dt;

      for (const m of monitors) {
        m.x -= speed * dt;
        if (m.crumble > 0 && !m.dropped) {
          m.crumble += dt * 1.85;
          if (m.crumble >= 1) m.dropped = true;
        }
        if (m.x + m.w < -0.1) {
          const maxInLane = Math.max(...monitors.filter((o) => o.lane === m.lane).map((o) => o.x));
          m.x = maxInLane + 0.20;
          m.gap = Math.random() < Math.min(0.36, 0.20 + elapsed * 0.005);
          m.crumble = 0;
          m.dropped = false;
          m.star = !m.gap && Math.random() < 0.22;
        }
      }

      for (const p of players) {
        if (!p.alive) {
          p.fallT = Math.min(1.2, p.fallT + dt * 1.5);
          continue;
        }
        p.visualLane += (p.lane - p.visualLane) * Math.min(1, dt * 14);
        if (p.hopZ > 0 || p.vy > 0) {
          p.hopZ += p.vy * dt;
          p.vy -= 5.0 * dt;
          if (p.hopZ <= 0) { p.hopZ = 0; p.vy = 0; }
        }

        // Check current monitor underfoot
        const under = monitors.find((m) => m.lane === p.lane && p.x >= m.x - 0.02 && p.x <= m.x + m.w + 0.02);
        const ahead = monitors.find((m) => m.lane === p.lane && m.x > p.x && m.x < p.x + 0.19);

        if (p.isBot && p.brain && p.brain.shouldThink(dt, 0.65)) {
          if (ahead && (ahead.gap || ahead.dropped) && p.hopZ <= 0) {
            if (!p.brain.wantsBlunder()) {
              if (Math.random() < 0.6) doJump(p);
              else p.lane = clamp(p.lane + (Math.random() < 0.5 ? -1 : 1), 0, LANES - 1);
            }
          }
        }

        if (p.hopZ <= 0.02) {
          if (!under || under.gap || under.dropped) {
            p.alive = false;
            p.fallT = 0.01;
            ctx.recordStat(p.id, 'disasters', 1);
            ctx.emitEvent({ kind: 'ko', x: p.x, y: 0.26 + p.lane * 0.24, word: `${p.name.slice(0, 7)} DROPPED!!` });
          } else {
            if (under.crumble === 0) under.crumble = 0.05;
            if (under.star) {
              under.star = false;
              p.score += 65;
              ctx.addPoints(p.id, 65, 'Monitor Star!');
              ctx.emitEvent({ kind: 'pop', x: p.x, y: 0.26 + p.lane * 0.24, word: '⭐ +65!' });
            }
          }
        }

        if (scoreAcc >= 0.8 && p.alive) {
          p.score += 18;
          ctx.addPoints(p.id, 18);
        }
      }
      if (scoreAcc >= 0.8) scoreAcc = 0;

      const alive = players.filter((p) => p.alive);
      if (alive.length <= 1 && players.length > 1) {
        if (alive[0]) {
          alive[0].score += 180;
          ctx.addPoints(alive[0].id, 180, 'Drop Dash Survivor');
          ctx.recordStat(alive[0].id, 'survivals', 1);
        }
        ctx.finishNow(alive[0] ? `${alive[0].name} OUTRAN THE CRUMBLING MONITORS!!` : 'SIGNAL LOST!!');
      }
    },

    getSnapshot() {
      return {
        kind: 'platform-drop-run',
        scrollX,
        monitors: monitors.map((m) => ({
          id: m.id, lane: m.lane, x: m.x, w: m.w, gap: m.gap, crumble: m.crumble, dropped: m.dropped, star: m.star,
        })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          x: p.x, visualLane: p.visualLane, hopZ: p.hopZ, alive: p.alive, fallT: p.fallT, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} OWNED THE SIGNAL RUN!!` : 'OFF THE AIR!!',
      };
    },
  };
}

// =============================================================================
// 22. WHACK-A-GREMLIN FEVER!! (Shared 3x3 TV Wall — Direct Tap Popping Gremlins + Final Boss!)
// =============================================================================
function createDominationMallet(ctx) {
  // 9 studio TV screens in a 3x3 wall!
  const holes = Array.from({ length: 9 }, (_, i) => ({
    id: i,
    col: i % 3,
    row: Math.floor(i / 3),
    x: 0.20 + (i % 3) * 0.30,
    y: 0.24 + Math.floor(i / 3) * 0.27,
    mole: null, // null | { kind: 'gremlin'|'gold'|'bomb', ttl }
    whackFlash: 0,
    whackColor: '#FFE033',
  }));

  let bossActive = false;
  let bossHp = 24;
  const bossMaxHp = 24;
  let spawnCd = 0.4;

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    score: 0,
    hits: 0,
  }));

  function whackAt(p, tx, ty) {
    if (!p) return;
    if (bossActive && bossHp > 0) {
      bossHp = Math.max(0, bossHp - 1);
      p.hits += 1;
      p.score += 24;
      ctx.addPoints(p.id, 24);
      ctx.recordStat(p.id, 'fastHits', 1);
      ctx.emitEvent({ kind: 'mallet', x: 0.5, y: 0.5, word: bossHp === 0 ? '💥 BOSS KO +150!!' : 'BONK!' });
      if (bossHp === 0) {
        p.score += 150;
        ctx.addPoints(p.id, 150, 'MEGA BOSS KO!!');
        ctx.recordStat(p.id, 'kos', 1);
        ctx.finishNow(`${p.name} SMASHED THE MEGA GREMLIN!!`);
      }
      return;
    }

    let best = null;
    let bestD = 0.18;
    for (const h of holes) {
      const d = dist(tx, ty, h.x, h.y);
      if (d < bestD) { bestD = d; best = h; }
    }
    if (!best || !best.mole) return;

    const kind = best.mole.kind;
    best.mole = null;
    best.whackFlash = 0.28;
    best.whackColor = p.color;

    if (kind === 'bomb') {
      p.score = Math.max(0, p.score - 65);
      ctx.addPoints(p.id, -65, 'Bomb Gremlin!');
      ctx.recordStat(p.id, 'disasters', 1);
      ctx.emitEvent({ kind: 'wrong', x: best.x, y: best.y, word: '💣 BOOM -65!!' });
    } else {
      const pts = kind === 'gold' ? 125 : 48;
      p.hits += 1;
      p.score += pts;
      ctx.addPoints(p.id, pts, kind === 'gold' ? '⭐ GOLDEN ALFONSO!!' : 'Gremlin Bonk!');
      ctx.recordStat(p.id, 'fastHits', 1);
      ctx.emitEvent({ kind: 'mallet', x: best.x, y: best.y, word: kind === 'gold' ? '⭐ +125!!' : '🔨 +48!' });
    }
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'tap') {
        whackAt(p, clamp(Number(a.x) || 0.5, 0, 1), clamp(Number(a.y) || 0.5, 0, 1));
      } else if (a.kind === 'btn') {
        const activeHole = holes.find((h) => h.mole && h.mole.kind !== 'bomb') || holes[4];
        whackAt(p, activeHole.x, activeHole.y);
      }
    },

    tick(dt, elapsed) {
      if (!bossActive && elapsed >= ctx.durationSec - 6.5) {
        bossActive = true;
        holes.forEach((h) => { h.mole = null; });
        ctx.emitEvent({ kind: 'reveal', word: '👾 MEGA BOSS GREMLIN!! TAP FAST!!' });
      }

      if (!bossActive) {
        spawnCd -= dt;
        if (spawnCd <= 0) {
          spawnCd = Math.max(0.32, 0.62 - elapsed * 0.012);
          const empty = holes.filter((h) => !h.mole);
          if (empty.length) {
            const pick = empty[Math.floor(Math.random() * empty.length)];
            const roll = Math.random();
            pick.mole = {
              kind: roll < 0.18 ? 'gold' : roll < 0.36 ? 'bomb' : 'gremlin',
              ttl: roll < 0.18 ? 1.15 : 1.55,
            };
          }
        }
        for (const h of holes) {
          h.whackFlash = Math.max(0, h.whackFlash - dt);
          if (h.mole) {
            h.mole.ttl -= dt;
            if (h.mole.ttl <= 0) h.mole = null;
          }
        }
      }

      for (const p of players) {
        if (!p.isBot || !p.brain) continue;
        if (bossActive && bossHp > 0) {
          if (p.brain.shouldThink(dt, 0.85)) whackAt(p, 0.5, 0.5);
        } else if (p.brain.shouldThink(dt, 1.3)) {
          const targets = holes.filter((h) => h.mole && (h.mole.kind !== 'bomb' || p.brain.wantsBlunder()));
          const best = targets.sort((a, b) => (b.mole.kind === 'gold' ? 1 : 0) - (a.mole.kind === 'gold' ? 1 : 0))[0];
          if (best) whackAt(p, best.x, best.y);
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'domination-mallet',
        bossActive,
        bossHp,
        bossMaxHp,
        holes: holes.map((h) => ({
          id: h.id, x: h.x, y: h.y,
          moleKind: h.mole ? h.mole.kind : null,
          whackFlash: h.whackFlash > 0,
          whackColor: h.whackColor,
        })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color, score: p.score, hits: p.hits,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} IS THE MALLET MANIAC!!` : 'GREMLIN SMASH!!',
      };
    },
  };
}

// =============================================================================
// 23. COUNT THE CAST!! (2 Crisp Rounds + Big +/- Dial + Animated Truth Parade!)
// =============================================================================
function createCrowdCounterHotel(ctx) {
  const TARGET_CASTS = ['pigeon', 'hamster', 'frog'];
  let roundNum = 1;
  let subPhase = 'watch'; // watch | guess | reveal
  let timer = 5.2;
  let targetCast = 'pigeon';
  let trueCount = 7;
  let revealedCount = 0;
  const runners = [];

  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    myGuess: 7,
    locked: false,
    score: 0,
  }));

  function startCountRound() {
    subPhase = 'watch';
    timer = 5.4;
    targetCast = TARGET_CASTS[(roundNum - 1) % TARGET_CASTS.length];
    trueCount = 5 + Math.floor(Math.random() * 6); // 5..10
    revealedCount = 0;
    runners.length = 0;

    // Spawn target stars + decoys scurrying across dressing room doors!
    for (let i = 0; i < trueCount; i++) {
      runners.push({
        id: `t_${i}`, castId: targetCast, isTarget: true,
        x: Math.random() < 0.5 ? -0.05 - Math.random() * 0.5 : 1.05 + Math.random() * 0.5,
        y: 0.28 + (i % 4) * 0.13,
        vx: 0, dir: 0,
      });
    }
    const decoys = 4 + Math.floor(Math.random() * 3);
    const otherCasts = ['alpaca', 'shiba', 'calico', 'raccoon', 'capybara'];
    for (let i = 0; i < decoys; i++) {
      runners.push({
        id: `d_${i}`, castId: otherCasts[i % otherCasts.length], isTarget: false,
        x: Math.random() < 0.5 ? -0.05 - Math.random() * 0.5 : 1.05 + Math.random() * 0.5,
        y: 0.28 + (i % 4) * 0.13,
        vx: 0, dir: 0,
      });
    }
    runners.forEach((r) => {
      const fromLeft = r.x < 0.5;
      r.vx = (fromLeft ? 1 : -1) * (0.30 + Math.random() * 0.18);
    });
    players.forEach((p) => { p.myGuess = 7; p.locked = false; });
    ctx.emitEvent({ kind: 'pop', word: `ROUND ${roundNum}: COUNT THE ${targetCast.toUpperCase()}S!!` });
  }

  startCountRound();

  return {
    onAction(playerId, a) {
      if (subPhase !== 'guess') return;
      const p = players.find((x) => x.id === playerId);
      if (!p || p.locked || a.kind !== 'btn') return;
      if (a.id === 'minus') p.myGuess = clamp(p.myGuess - 1, 1, 18);
      else if (a.id === 'plus') p.myGuess = clamp(p.myGuess + 1, 1, 18);
      else if (a.id === 'lock') {
        p.locked = true;
        ctx.emitEvent({ kind: 'pop', word: `${p.name.slice(0, 7)} LOCKED!` });
      }
    },

    tick(dt) {
      timer -= dt;
      if (subPhase === 'watch') {
        for (const r of runners) r.x += r.vx * dt;
        if (timer <= 0) {
          subPhase = 'guess';
          timer = 5.5;
          ctx.emitEvent({ kind: 'drumroll', word: 'LOCK YOUR COUNT!!' });
        }
      } else if (subPhase === 'guess') {
        for (const p of players) {
          if (p.isBot && !p.locked && p.brain.shouldThink(dt, 1.8)) {
            const err = p.brain.wantsBlunder() ? (Math.random() < 0.5 ? -2 : 2) : (Math.random() < 0.55 ? 0 : (Math.random() < 0.5 ? -1 : 1));
            p.myGuess = clamp(trueCount + err, 1, 18);
            p.locked = true;
          }
        }
        if (timer <= 0 || players.every((p) => p.locked)) {
          subPhase = 'reveal';
          timer = 2.8;
          revealedCount = 0;
          ctx.emitEvent({ kind: 'reveal', word: `TRUE COUNT: ${trueCount}!!` });
          for (const p of players) {
            const diff = Math.abs(p.myGuess - trueCount);
            const pts = diff === 0 ? 180 : diff === 1 ? 105 : diff === 2 ? 45 : 0;
            if (pts > 0) {
              p.score += pts;
              ctx.addPoints(p.id, pts, diff === 0 ? '🎯 EXACT COUNT!!' : `Off by ${diff}`);
              ctx.recordStat(p.id, 'fastHits', 1);
            }
          }
        }
      } else if (subPhase === 'reveal') {
        revealedCount = Math.min(trueCount, Math.ceil((1 - timer / 2.8) * (trueCount + 1)));
        if (timer <= 0) {
          if (roundNum >= 2) {
            ctx.finishNow('DETECTIVE CROAK’S COUNT COMPLETE!!');
            return;
          }
          roundNum += 1;
          startCountRound();
        }
      }
    },

    getSnapshot(viewerId) {
      return {
        kind: 'crowd-counter-hotel',
        roundNum,
        subPhase,
        targetCast,
        trueCount: subPhase === 'reveal' ? trueCount : null,
        revealedCount,
        runners: subPhase === 'watch' ? runners.map((r) => ({ id: r.id, castId: r.castId, x: r.x, y: r.y })) : [],
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          myGuess: p.id === viewerId || subPhase === 'reveal' ? p.myGuess : null,
          locked: p.locked, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} HAS EAGLE EYES!!` : 'COUNTING CHAOS!!',
      };
    },
  };
}

// =============================================================================
// 24. CROWN THIEF!! (4-Player Golden Crown Slingshot-Tackle Keep-Away in Sunlit Royal Courtyard!)
// =============================================================================
function createSpotlightTagLava(ctx) {
  const MUSHROOMS = [
    { x: 0.28, y: 0.28, r: 0.065, pulse: 0 },
    { x: 0.72, y: 0.28, r: 0.065, pulse: 0 },
    { x: 0.28, y: 0.72, r: 0.065, pulse: 0 },
    { x: 0.72, y: 0.72, r: 0.065, pulse: 0 },
  ];
  const spawns = [
    { x: 0.16, y: 0.18 }, { x: 0.84, y: 0.18 },
    { x: 0.16, y: 0.82 }, { x: 0.84, y: 0.82 },
  ];

  const crown = {
    holderId: null,
    x: 0.50, y: 0.50,
    vx: 0, vy: 0,
    z: 0, vz: 0,
    stealCd: 0,
  };

  let fever = false;
  let scoreAcc = 0;

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    x: spawns[i % spawns.length].x,
    y: spawns[i % spawns.length].y,
    vx: 0, vy: 0,
    dx: 0, dy: 0,
    launchCd: 0,
    dashFlash: 0,
    stun: 0,
    score: 0,
    steals: 0,
  }));

  function slingshotTackle(p, dx, dy, power = 0.85) {
    if (!p || p.launchCd > 0 || p.stun > 0) return;
    const len = Math.hypot(dx, dy);
    if (len < 0.05) return;
    const ux = dx / len;
    const uy = dy / len;
    const pwr = clamp(power, 0.35, 1.0);
    const isKing = crown.holderId === p.id;
    const impulse = (isKing ? 0.52 : 0.62) + pwr * 0.58;
    p.vx = p.vx * 0.3 + ux * impulse;
    p.vy = p.vy * 0.3 + uy * impulse;
    p.launchCd = 0.30 + pwr * 0.18;
    p.dashFlash = 0.25;
    ctx.emitEvent({ kind: 'dash', x: p.x, y: p.y });
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'launch') {
        const rawDx = Number(a.dx);
        const rawDy = Number(a.dy);
        const dx = Number.isFinite(rawDx) ? rawDx : 0;
        const dy = Number.isFinite(rawDy) ? rawDy : 0;
        const pwr = Number.isFinite(Number(a.power)) ? Number(a.power) : 0.85;
        slingshotTackle(p, dx === 0 && dy === 0 ? 0 : dx, dx === 0 && dy === 0 ? -1 : dy, pwr);
      } else if (a.kind === 'tap') {
        const tx = clamp(Number.isFinite(Number(a.x)) ? Number(a.x) : 0.5, 0, 1);
        const ty = clamp(Number.isFinite(Number(a.y)) ? Number(a.y) : 0.5, 0, 1);
        slingshotTackle(p, tx - p.x, ty - p.y, 0.6);
      } else if (a.kind === 'move') {
        p.dx = clamp(Number.isFinite(Number(a.dx)) ? Number(a.dx) : 0, -1, 1);
        p.dy = clamp(Number.isFinite(Number(a.dy)) ? Number(a.dy) : 0, -1, 1);
      }
    },

    tick(dt, elapsed) {
      if (!fever && elapsed >= ctx.durationSec - 10) {
        fever = true;
        ctx.emitEvent({ kind: 'reveal', word: '👑 2× DOUBLE CROWN FEVER!!' });
      }
      crown.stealCd = Math.max(0, crown.stealCd - dt);
      for (const m of MUSHROOMS) m.pulse = Math.max(0, m.pulse - dt * 3);

      // Loose crown physics
      if (!crown.holderId) {
        crown.x = clamp(crown.x + crown.vx * dt, 0.1, 0.9);
        crown.y = clamp(crown.y + crown.vy * dt, 0.1, 0.9);
        crown.vx *= Math.pow(0.92, dt * 60);
        crown.vy *= Math.pow(0.92, dt * 60);
        if (crown.z > 0 || crown.vz > 0) {
          crown.z += crown.vz * dt;
          crown.vz -= 4.2 * dt;
          if (crown.z <= 0) { crown.z = 0; crown.vz = 0; }
        }
      }

      for (const p of players) {
        p.launchCd = Math.max(0, p.launchCd - dt);
        p.dashFlash = Math.max(0, p.dashFlash - dt);
        p.stun = Math.max(0, p.stun - dt);

        if (p.isBot && p.brain && p.launchCd <= 0 && p.stun <= 0 && p.brain.shouldThink(dt, 0.95)) {
          if (crown.holderId === p.id) {
            // Flee away from nearest hunter!
            const hunters = players.filter((o) => o.id !== p.id);
            const near = hunters.sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))[0];
            if (near) {
              const ang = Math.atan2(p.y - near.y, p.x - near.x) + (Math.random() - 0.5) * 0.9;
              slingshotTackle(p, Math.cos(ang), Math.sin(ang), 0.72);
            }
          } else {
            // Hunt the crown or crown holder!
            const tx = crown.holderId ? (players.find((x) => x.id === crown.holderId)?.x ?? 0.5) : crown.x;
            const ty = crown.holderId ? (players.find((x) => x.id === crown.holderId)?.y ?? 0.5) : crown.y;
            const ang = Math.atan2(ty - p.y, tx - p.x) + (Math.random() - 0.5) * p.brain.aimJitter * 1.1;
            slingshotTackle(p, Math.cos(ang), Math.sin(ang), 0.65 + Math.random() * 0.3);
          }
        }

        if (!p.isBot && p.stun <= 0 && (p.dx || p.dy)) {
          p.vx += p.dx * 1.2 * dt;
          p.vy += p.dy * 1.2 * dt;
        }

        const damp = Math.pow(0.92, dt * 60);
        p.vx *= damp; p.vy *= damp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Bouncy royal courtyard walls
        if (p.x < 0.08) { p.x = 0.08; p.vx = Math.abs(p.vx) * 0.8; }
        if (p.x > 0.92) { p.x = 0.92; p.vx = -Math.abs(p.vx) * 0.8; }
        if (p.y < 0.08) { p.y = 0.08; p.vy = Math.abs(p.vy) * 0.8; }
        if (p.y > 0.92) { p.y = 0.92; p.vy = -Math.abs(p.vy) * 0.8; }

        // Bouncy Mushroom Bumpers!
        for (const m of MUSHROOMS) {
          const d = dist(p.x, p.y, m.x, m.y);
          if (d < m.r + 0.048) {
            const nx = (p.x - m.x) / (d || 0.01);
            const ny = (p.y - m.y) / (d || 0.01);
            p.x = m.x + nx * (m.r + 0.052);
            p.y = m.y + ny * (m.r + 0.052);
            p.vx = nx * 0.78;
            p.vy = ny * 0.78;
            m.pulse = 1;
            ctx.emitEvent({ kind: 'bonk', x: m.x, y: m.y });
          }
        }

        // Pick up loose crown!
        if (!crown.holderId && crown.stealCd <= 0 && crown.z < 0.14 && p.stun <= 0 && dist(p.x, p.y, crown.x, crown.y) < 0.10) {
          crown.holderId = p.id;
          crown.stealCd = 0.65;
          crown.z = 0;
          crown.vz = 0;
          p.score += 35;
          ctx.addPoints(p.id, 35, '👑 Crown Grab!');
          ctx.emitEvent({ kind: 'pop', x: p.x, y: p.y, word: `👑 ${p.name.slice(0, 7)} GOT IT!!` });
        }
      }

      // Player-vs-Player tackle & LOOSE CROWN BOUNCE SCRAMBLE!!
      for (let i = 0; i < players.length; i++) {
        for (let j = i + 1; j < players.length; j++) {
          const a = players[i];
          const b = players[j];
          const d = dist(a.x, a.y, b.x, b.y);
          if (d < 0.105 && d > 0.001) {
            const nx = (b.x - a.x) / d;
            const ny = (b.y - a.y) / d;
            const sep = (0.105 - d) * 0.55;
            a.x -= nx * sep; a.y -= ny * sep;
            b.x += nx * sep; b.y += ny * sep;
            a.vx -= nx * 0.45; a.vy -= ny * 0.45;
            b.vx += nx * 0.45; b.vy += ny * 0.45;

            if (crown.stealCd <= 0 && (crown.holderId === a.id || crown.holderId === b.id)) {
              const victim = crown.holderId === a.id ? a : b;
              const thief = victim === a ? b : a;
              const popAng = Math.atan2(0.5 - victim.y, 0.5 - victim.x) + (Math.random() - 0.5) * 1.1;
              crown.holderId = null;
              crown.x = victim.x;
              crown.y = victim.y;
              crown.vx = Math.cos(popAng) * 0.44;
              crown.vy = Math.sin(popAng) * 0.44;
              crown.z = 0.05;
              crown.vz = 1.55;
              crown.stealCd = 0.35;
              victim.stun = 0.52;
              victim.holdStreak = 0;
              thief.steals += 1;
              thief.score += 35;
              ctx.addPoints(thief.id, 35, '👑 CROWN KNOCK!!');
              ctx.recordStat(thief.id, 'kos', 1);
              ctx.emitEvent({ kind: 'slap', x: victim.x, y: victim.y, word: '👑 LOOSE CROWN!!' });
            } else {
              ctx.emitEvent({ kind: 'bonk', x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 });
            }
          }
        }
      }

      // Award points + escalating Royal Keep-Away Streak while wearing the Golden Crown!
      scoreAcc += dt;
      if (crown.holderId) {
        const king = players.find((x) => x.id === crown.holderId);
        if (king) {
          crown.x = king.x;
          crown.y = king.y;
          king.holdStreak = (king.holdStreak || 0) + dt;
          if (king.holdStreak >= 2.2) {
            king.holdStreak = 0;
            const bonus = fever ? 60 : 35;
            king.score += bonus;
            ctx.addPoints(king.id, bonus, '👑 ROYAL KEEP-AWAY!!');
            ctx.emitEvent({ kind: 'reveal', x: king.x, y: king.y, word: `👑 STREAK +${bonus}!!` });
          }
          if (scoreAcc >= 0.4) {
            scoreAcc = 0;
            const pts = fever ? 24 : 14;
            king.score += pts;
            ctx.addPoints(king.id, pts);
          }
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'spotlight-tag-lava',
        fever,
        crown: { holderId: crown.holderId, x: crown.x, y: crown.y, z: crown.z },
        mushrooms: MUSHROOMS.map((m) => ({ ...m })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          x: p.x, y: p.y, hasCrown: p.id === crown.holderId,
          stun: p.stun > 0, dashFlash: p.dashFlash > 0, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score || b.steals - a.steals);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} IS THE CROWN THIEF MONARCH!!` : 'ROYAL CHAOS!!',
      };
    },
  };
}

// =============================================================================
// 25. SLEEPY KAIJU JAM!! (Tap 4 Giant Neon Bongo Drums Directly on Canvas!)
// =============================================================================
function createPiranhaRhythmJam(ctx) {
  const PADS = [
    { id: 0, icon: '🔴', label: 'BOOM',  color: '#FF2E88' },
    { id: 1, icon: '🟡', label: 'CLAP',  color: '#FFE033' },
    { id: 2, icon: '🔵', label: 'PING',  color: '#1DE9E9' },
    { id: 3, icon: '🟢', label: 'BONK',  color: '#2EE89E' },
  ];

  let roundNum = 1;
  let subPhase = 'demo'; // demo | input | roar
  let pattern = [];
  let demoIdx = 0;
  let demoTimer = 0.65;
  let litPad = -1;
  let phaseTimer = 0;
  let kaijuAwake = false;

  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    step: 0,
    done: false,
    failed: false,
    score: 0,
    botCd: 0.4,
  }));

  function startBeatRound() {
    const len = Math.min(6, 2 + roundNum);
    pattern = Array.from({ length: len }, () => Math.floor(Math.random() * 4));
    subPhase = 'demo';
    demoIdx = 0;
    demoTimer = 0.55;
    litPad = -1;
    kaijuAwake = false;
    players.forEach((p) => { p.step = 0; p.done = false; p.failed = false; p.botCd = 0.45; });
    ctx.emitEvent({ kind: 'pop', word: `BEAT #${roundNum}: LISTEN TO DJ NIBBLES!!` });
  }

  function pressPad(p, padId) {
    if (!p || subPhase !== 'input' || p.done || p.failed) return;
    litPad = padId;
    ctx.emitEvent({ kind: 'drum', padId });
    if (padId === pattern[p.step]) {
      p.step += 1;
      p.score += 35;
      ctx.addPoints(p.id, 35);
      if (p.step >= pattern.length) {
        p.done = true;
        const pts = 95 + roundNum * 20;
        p.score += pts;
        ctx.addPoints(p.id, pts, `Beat #${roundNum} Clean!`);
        ctx.recordStat(p.id, 'fastHits', 1);
        ctx.emitEvent({ kind: 'pop', word: `🎵 ${p.name.slice(0, 7)} NAILED IT!!` });
      }
    } else {
      p.failed = true;
      kaijuAwake = true;
      ctx.recordStat(p.id, 'disasters', 1);
      ctx.emitEvent({ kind: 'wrong', word: '🐱 KAIJU ROAAAR!!' });
    }
  }

  startBeatRound();

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'btn') {
        const id = Number(a.id);
        if (id >= 0 && id <= 3) pressPad(p, id);
      } else if (a.kind === 'tap') {
        // Direct tap on 4 big bongo drums along bottom half of canvas!
        const sx = clamp(Number(a.screenX ?? a.x) || 0.5, 0, 1);
        const padId = clamp(Math.floor(sx * 4), 0, 3);
        pressPad(p, padId);
      }
    },

    tick(dt) {
      if (subPhase === 'demo') {
        demoTimer -= dt;
        if (demoTimer <= 0) {
          if (demoIdx < pattern.length) {
            litPad = pattern[demoIdx];
            ctx.emitEvent({ kind: 'drum', padId: litPad });
            demoIdx += 1;
            demoTimer = Math.max(0.40, 0.58 - roundNum * 0.03);
          } else {
            litPad = -1;
            subPhase = 'input';
            phaseTimer = 4.2 + pattern.length * 0.65;
            ctx.emitEvent({ kind: 'pop', word: '🥁 YOUR TURN!! TAP THE BONGOS!!' });
          }
        }
      } else if (subPhase === 'input') {
        phaseTimer -= dt;
        for (const p of players) {
          if (p.isBot && !p.done && !p.failed) {
            p.botCd -= dt;
            if (p.botCd <= 0) {
              p.botCd = (0.48 / (p.brain?.speedScale || 1)) * (0.75 + Math.random() * 0.5);
              const want = pattern[p.step];
              const pick = p.brain?.wantsBlunder() ? (want + 1) % 4 : want;
              pressPad(p, pick);
            }
          }
        }
        if (phaseTimer <= 0 || players.every((p) => p.done || p.failed)) {
          subPhase = 'roar';
          phaseTimer = 1.25;
          litPad = -1;
        }
      } else if (subPhase === 'roar') {
        phaseTimer -= dt;
        if (phaseTimer <= 0) {
          if (roundNum >= 5) {
            ctx.finishNow('KAIJU MIKAN SLEPT LIKE A BABY!!');
            return;
          }
          roundNum += 1;
          startBeatRound();
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'piranha-rhythm-jam',
        roundNum,
        subPhase,
        pads: PADS,
        litPad,
        kaijuAwake,
        patternLen: pattern.length,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          step: p.step, done: p.done, failed: p.failed, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} ROCKED THE KAIJU LULLABY!!` : 'MEOW-ZILLA!!',
      };
    },
  };
}

module.exports = {
  'eatsa-ramen-feast': createEatsaRamenFeast,
  'scoop-island': createScoopIsland,
  'paths-of-peril-tv': createPathsOfPeril,
  'platform-drop-run': createPlatformDropRun,
  'domination-mallet': createDominationMallet,
  'crowd-counter-hotel': createCrowdCounterHotel,
  'spotlight-tag-lava': createSpotlightTagLava,
  'piranha-rhythm-jam': createPiranhaRhythmJam,
};
