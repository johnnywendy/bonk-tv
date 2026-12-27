'use strict';

/**
 * SUPER BONK PARTY!! — Games 10–17 (Action, Physics, Tracing, Face-Warp, Turf War)
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function awardPlacementPoints(ctx, rankedIds) {
  const table = [400, 300, 220, 160, 120, 90, 60, 40];
  rankedIds.forEach((pid, idx) => {
    const pts = table[idx] || 40;
    ctx.addPoints(pid, pts, idx === 0 ? `+${pts} WIN` : `+${pts} #${idx + 1}`);
    if (idx === 0) ctx.recordStat(pid, 'survivals', 1);
  });
  return rankedIds.slice(0, 1);
}

// 10. MEATBALL ROLLOUT!! (Snowball Summit)
function createSnowballRamen(ctx) {
  const n = ctx.players.length;
  const players = ctx.players.map((p, i) => {
    const a = (i / Math.max(1, n)) * Math.PI * 2;
    return {
      id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
      x: 0.5 + Math.cos(a) * 0.25, y: 0.5 + Math.sin(a) * 0.25,
      vx: 0, vy: 0, dx: 0, dy: 0, ang: a + Math.PI,
      ballSize: 0.02, alive: true, elimOrder: 0, kos: 0, lastHitBy: null,
    };
  });
  const balls = [];
  let elimCounter = 0;

  function hurl(pl) {
    if (!pl.alive || pl.ballSize < 0.028) return;
    balls.push({
      ownerId: pl.id,
      x: pl.x + Math.cos(pl.ang) * 0.05,
      y: pl.y + Math.sin(pl.ang) * 0.05,
      vx: Math.cos(pl.ang) * 0.65,
      vy: Math.sin(pl.ang) * 0.65,
      r: pl.ballSize,
      life: 2.0,
    });
    pl.ballSize = 0.015;
    ctx.emitEvent({ kind: 'dash', playerId: pl.id, x: pl.x, y: pl.y });
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || !pl.alive) return;
      if (act.kind === 'move') {
        pl.dx = clamp(Number(act.dx) || 0, -1, 1);
        pl.dy = clamp(Number(act.dy) || 0, -1, 1);
        if (Math.hypot(pl.dx, pl.dy) > 0.12) pl.ang = Math.atan2(pl.dy, pl.dx);
      } else if (act.kind === 'btn' || act.kind === 'tap') {
        if (typeof act.x === 'number' && typeof act.y === 'number') {
          pl.ang = Math.atan2(act.y - pl.y, act.x - pl.x);
        }
        hurl(pl);
      }
    },
    tick(dt) {
      for (const pl of players) {
        if (!pl.alive) continue;
        if (pl.isBot) {
          const foes = players.filter((o) => o.alive && o.id !== pl.id);
          if (dist(pl.x, pl.y, 0.5, 0.5) > 0.32) {
            pl.dx = 0.5 - pl.x; pl.dy = 0.5 - pl.y;
          } else if (foes.length) {
            const t = foes[0];
            pl.dx = Math.cos(Date.now() * 0.002 + pl.x * 5);
            pl.dy = Math.sin(Date.now() * 0.002 + pl.y * 5);
            pl.ang = Math.atan2(t.y - pl.y, t.x - pl.x);
            if (pl.ballSize > 0.052 && Math.random() < 0.14) hurl(pl);
          }
          const l = Math.hypot(pl.dx, pl.dy) || 1;
          pl.dx /= l; pl.dy /= l;
        }
        const moving = Math.hypot(pl.dx, pl.dy) > 0.12;
        if (moving) pl.ballSize = Math.min(0.075, pl.ballSize + dt * 0.028);
        const spd = 0.34 - pl.ballSize * 1.4;
        pl.vx = (pl.vx + pl.dx * spd * dt * 2.2) * Math.pow(0.93, dt * 20);
        pl.vy = (pl.vy + pl.dy * spd * dt * 2.2) * Math.pow(0.93, dt * 20);
        pl.x += pl.vx * dt;
        pl.y += pl.vy * dt;

        if (dist(pl.x, pl.y, 0.5, 0.5) > 0.44) {
          pl.alive = false;
          pl.elimOrder = ++elimCounter;
          ctx.recordStat(pl.id, 'disasters', 1);
          if (pl.lastHitBy) {
            const k = players.find((p) => p.id === pl.lastHitBy);
            if (k) { k.kos++; ctx.addPoints(k.id, 130, '+130 BOWLED'); ctx.recordStat(k.id, 'kos', 1); }
          }
          ctx.emitEvent({ kind: 'ko', playerId: pl.id, x: pl.x, y: pl.y, word: 'STRIKE!! 🎳' });
        }
      }

      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        b.life -= dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.life <= 0 || b.x < 0 || b.x > 1 || b.y < 0 || b.y > 1) { balls.splice(i, 1); continue; }
        for (const pl of players) {
          if (!pl.alive || pl.id === b.ownerId) continue;
          if (dist(b.x, b.y, pl.x, pl.y) < b.r + 0.04) {
            const pow = 0.42 + b.r * 5.2;
            const len = Math.hypot(b.vx, b.vy) || 1;
            pl.vx += (b.vx / len) * pow;
            pl.vy += (b.vy / len) * pow;
            pl.lastHitBy = b.ownerId;
            ctx.emitEvent({ kind: 'bonk', x: pl.x, y: pl.y, word: 'MEAT-BONK!!' });
            balls.splice(i, 1);
            break;
          }
        }
      }

      const alive = players.filter((p) => p.alive);
      if (players.length > 1 && alive.length <= 1) ctx.finishNow('RINK CLEARED!!');
    },
    getSnapshot() {
      return {
        kind: 'snowball-ramen',
        balls: balls.map((b) => ({ x: +b.x.toFixed(3), y: +b.y.toFixed(3), r: +b.r.toFixed(3) })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3), ballSize: +p.ballSize.toFixed(3), alive: p.alive, kos: p.kos,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.alive - a.alive) || (b.elimOrder - a.elimOrder) || (b.kos - a.kos));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} IS MEATBALL CHAMPION!!` };
    },
  };
}

// 11. SNEEZE-CANNON ROULETTE!! (Bowser's Big Blast turn-based cable yank)
function createBombRoulette(ctx) {
  const cableColors = ['#FF5A26', '#FFE033', '#1DE9E9', '#FF2E88', '#2EE89E', '#7C4DFF'];
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    alive: true, elimOrder: 0, hasReverse: true, hasSkip: true,
  }));
  let cables = [];
  let badIndex = 0;
  let turnIdx = 0;
  let dir = 1;
  let turnTimer = 5.0;
  let blastFlash = 0;
  let elimCounter = 0;
  let lastAction = 'Pick a cable to yank!';

  function resetCables() {
    const aliveCount = players.filter((p) => p.alive).length;
    const count = Math.max(3, Math.min(6, aliveCount + 2));
    cables = Array.from({ length: count }, (_, i) => ({ id: i, color: cableColors[i % cableColors.length], pulled: false }));
    badIndex = Math.floor(Math.random() * count);
  }
  resetCables();

  function advanceTurn() {
    const alive = players.filter((p) => p.alive);
    if (alive.length <= 1) {
      ctx.finishNow(alive[0] ? `${alive[0].name} SURVIVED THE SNEEZE!!` : 'MEGA ACHOO!!');
      return;
    }
    for (let step = 0; step < players.length; step++) {
      turnIdx = (turnIdx + dir + players.length) % players.length;
      if (players[turnIdx].alive) break;
    }
    turnTimer = 5.0;
  }

  function yankCable(pl, cid) {
    const cab = cables.find((c) => c.id === cid && !c.pulled);
    if (!cab) return;
    cab.pulled = true;
    if (cab.id === badIndex) {
      pl.alive = false;
      pl.elimOrder = ++elimCounter;
      blastFlash = 1.2;
      lastAction = `ACHOO!! ${pl.name} GOT BLASTED!!`;
      ctx.recordStat(pl.id, 'disasters', 1);
      ctx.emitEvent({ kind: 'sneeze', playerId: pl.id, word: 'MEGA ACHOO!! 🤧' });
      resetCables();
      advanceTurn();
    } else {
      lastAction = `${pl.name} yanked safely! Whew!`;
      ctx.addPoints(pl.id, 45, '+45 SAFE');
      ctx.emitEvent({ kind: 'pop', word: 'SAFE!!' });
      if (cables.filter((c) => !c.pulled).length <= 1) resetCables();
      advanceTurn();
    }
  }

  return {
    onAction(pid, act) {
      const cur = players[turnIdx];
      if (!cur || cur.id !== pid || !cur.alive) return;
      if (act.kind === 'btn') {
        if (act.id === 'reverse' && cur.hasReverse) {
          cur.hasReverse = false;
          dir *= -1;
          lastAction = `${cur.name} HIT REVERSE!! 🔁`;
          ctx.emitEvent({ kind: 'reveal', word: 'REVERSE!! 🔁' });
          advanceTurn();
        } else if (act.id === 'skip' && cur.hasSkip) {
          cur.hasSkip = false;
          lastAction = `${cur.name} SKIPPED!! ⏭️`;
          ctx.emitEvent({ kind: 'reveal', word: 'SKIP!! ⏭️' });
          advanceTurn();
        } else {
          yankCable(cur, Number(act.id));
        }
      }
    },
    tick(dt) {
      blastFlash = Math.max(0, blastFlash - dt);
      turnTimer -= dt;
      const cur = players[turnIdx];
      if (!cur || !cur.alive) { advanceTurn(); return; }
      if (cur.isBot && turnTimer < 3.6) {
        const live = cables.filter((c) => !c.pulled);
        if (live.length <= 2 && cur.hasSkip && Math.random() < 0.5) {
          cur.hasSkip = false;
          lastAction = `${cur.name} SKIPPED!! ⏭️`;
          advanceTurn();
        } else {
          const pick = live[Math.floor(Math.random() * live.length)];
          if (pick) yankCable(cur, pick.id);
        }
      } else if (turnTimer <= 0) {
        const live = cables.filter((c) => !c.pulled);
        if (live[0]) yankCable(cur, live[0].id);
      }
    },
    getSnapshot() {
      return {
        kind: 'bomb-roulette',
        cables,
        turnPlayerId: players[turnIdx]?.id,
        dir,
        turnTimer: +Math.max(0, turnTimer).toFixed(1),
        blastFlash: blastFlash > 0,
        lastAction,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, alive: p.alive,
          hasReverse: p.hasReverse, hasSkip: p.hasSkip,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.alive - a.alive) || (b.elimOrder - a.elimOrder));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} DODGED THE SNEEZE CANNON!!` };
    },
  };
}

// 12. RUSH-HOUR CONVEYOR!! (3-lane loot race + YOINK magnet)
function createConveyorHeist(ctx) {
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    lane: i % 3, x: 0.18 + (i % 4) * 0.18, loot: 0, yoinkCd: 0,
  }));
  const items = [];
  let spawnT = 0.25;
  let itemId = 1;

  function doYoink(pl) {
    if (pl.yoinkCd > 0) return;
    pl.yoinkCd = 3.2;
    const leader = [...players].filter((o) => o.id !== pl.id && o.loot >= 60).sort((a, b) => b.loot - a.loot)[0];
    if (leader) {
      leader.loot -= 60;
      pl.loot += 60;
      ctx.emitEvent({ kind: 'yank', playerId: pl.id, word: 'YOINKED +60!! 🧲' });
    } else {
      ctx.emitEvent({ kind: 'pop', playerId: pl.id, word: 'MAGNET!' });
    }
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (act.kind === 'move') {
        if ((Number(act.dy) || 0) < -0.35) pl.lane = 0;
        else if ((Number(act.dy) || 0) > 0.35) pl.lane = 2;
        else if (Math.abs(Number(act.dy) || 0) <= 0.35 && Math.abs(Number(act.dx) || 0) < 0.2) pl.lane = 1;
        pl.x = clamp(pl.x + (Number(act.dx) || 0) * 0.045, 0.1, 0.9);
      } else if (act.kind === 'btn') {
        if (act.id === 'up') pl.lane = Math.max(0, pl.lane - 1);
        else if (act.id === 'down') pl.lane = Math.min(2, pl.lane + 1);
        else if (act.id === 'yoink') doYoink(pl);
      } else if (act.kind === 'tap') {
        if (typeof act.y === 'number') pl.lane = act.y < 0.42 ? 0 : act.y > 0.65 ? 2 : 1;
        if (typeof act.x === 'number') pl.x = clamp(act.x, 0.1, 0.9);
      }
    },
    tick(dt) {
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnT = 0.42;
        const lane = Math.floor(Math.random() * 3);
        const r = Math.random();
        const type = r < 0.22 ? 'yuzu' : r < 0.68 ? 'ramen' : 'burrito';
        items.push({
          id: itemId++,
          lane,
          x: lane === 1 ? -0.05 : 1.05,
          vx: lane === 1 ? 0.34 : -0.34,
          type,
          pts: type === 'yuzu' ? 150 : type === 'ramen' ? 80 : -100,
        });
      }

      for (const pl of players) {
        pl.yoinkCd = Math.max(0, pl.yoinkCd - dt);
        if (pl.isBot) {
          const good = items.filter((it) => it.pts > 0).sort((a, b) => Math.abs(a.x - pl.x) - Math.abs(b.x - pl.x))[0];
          if (good) {
            pl.lane = good.lane;
            pl.x = clamp(pl.x + Math.sign(good.x - pl.x) * 0.35 * dt, 0.12, 0.88);
          }
          if (pl.yoinkCd <= 0 && Math.random() < 0.04) doYoink(pl);
        }
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.x += it.vx * dt;
        if (it.x < -0.1 || it.x > 1.1) { items.splice(i, 1); continue; }
        for (const pl of players) {
          if (pl.lane === it.lane && Math.abs(pl.x - it.x) < 0.065) {
            pl.loot = Math.max(0, pl.loot + it.pts);
            ctx.emitEvent({
              kind: it.pts > 0 ? 'pop' : 'bonk',
              x: it.x,
              y: 0.28 + it.lane * 0.24,
              word: it.pts > 0 ? `+${it.pts}` : 'CURSED -100!',
            });
            items.splice(i, 1);
            break;
          }
        }
      }
    },
    getSnapshot() {
      return {
        kind: 'conveyor-heist',
        items: items.map((it) => ({ x: +it.x.toFixed(3), lane: it.lane, type: it.type })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), lane: p.lane, loot: p.loot, yoinkReady: p.yoinkCd <= 0,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.loot - a.loot);
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} CLEANED OUT THE BELT!!` };
    },
  };
}

// 13. NEON TRACE RACE!! (Trace Race along Channel 88 star/wave path)
function createTraceStar(ctx) {
  const shapeIdx = Math.floor(Math.random() * 3);
  const shapes = ['STAR', 'WAVE', 'LOOP'];
  const path = [];
  const pts = 40;
  for (let i = 0; i <= pts; i++) {
    const f = i / pts;
    let x, y;
    if (shapeIdx === 0) {
      const a = -Math.PI / 2 + f * Math.PI * 2;
      const r = i % 2 === 0 ? 0.34 : 0.16;
      x = 0.5 + Math.cos(a) * r;
      y = 0.5 + Math.sin(a) * r;
    } else if (shapeIdx === 1) {
      x = 0.12 + f * 0.76;
      y = 0.5 + Math.sin(f * Math.PI * 3.5) * 0.24;
    } else {
      const a = f * Math.PI * 2;
      x = 0.5 + Math.sin(a) * 0.34;
      y = 0.5 + Math.sin(a * 2) * 0.22;
    }
    path.push({ x: +x.toFixed(3), y: +y.toFixed(3) });
  }
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: path[0].x, y: path[0].y, dx: 0, dy: 0,
    progressIdx: 0, errorSum: 0, samples: 0, finished: false, accuracy: 100,
    trail: [{ x: path[0].x, y: path[0].y }],
  }));

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || pl.finished) return;
      if (act.kind === 'move') {
        pl.dx = clamp(Number(act.dx) || 0, -1, 1);
        pl.dy = clamp(Number(act.dy) || 0, -1, 1);
      } else if (act.kind === 'tap' && typeof act.x === 'number') {
        const d = dist(pl.x, pl.y, act.x, act.y);
        if (d > 0.01) { pl.dx = (act.x - pl.x) / d; pl.dy = (act.y - pl.y) / d; }
      }
    },
    tick(dt) {
      for (const pl of players) {
        if (pl.finished) continue;
        const target = path[Math.min(path.length - 1, pl.progressIdx + 1)];
        if (pl.isBot) {
          const wob = (Math.sin(Date.now() * 0.006 + pl.progressIdx) * 0.032);
          const tx = target.x + wob;
          const ty = target.y - wob * 0.6;
          const d = dist(pl.x, pl.y, tx, ty) || 1;
          pl.dx = (tx - pl.x) / d;
          pl.dy = (ty - pl.y) / d;
        }
        pl.x = clamp(pl.x + pl.dx * 0.28 * dt, 0.05, 0.95);
        pl.y = clamp(pl.y + pl.dy * 0.28 * dt, 0.08, 0.92);

        if (dist(pl.x, pl.y, target.x, target.y) < 0.075) {
          pl.progressIdx++;
          pl.trail.push({ x: +pl.x.toFixed(3), y: +pl.y.toFixed(3) });
          if (pl.trail.length > 26) pl.trail.shift();
          if (pl.progressIdx >= path.length - 1) {
            pl.finished = true;
            ctx.emitEvent({ kind: 'reveal', playerId: pl.id, word: `${pl.accuracy}% TRACE!!` });
          }
        }
        const err = dist(pl.x, pl.y, target.x, target.y);
        pl.errorSum += err;
        pl.samples++;
        const avgErr = pl.errorSum / Math.max(1, pl.samples);
        pl.accuracy = clamp(Math.round(100 - avgErr * 280), 15, 100);
      }
      if (players.every((p) => p.finished)) ctx.finishNow('ALL STARS TRACED!!');
    },
    getSnapshot() {
      return {
        kind: 'trace-star',
        shapeName: shapes[shapeIdx],
        path,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3),
          pct: Math.round((p.progressIdx / (path.length - 1)) * 100),
          accuracy: p.accuracy, finished: p.finished, trail: p.trail.slice(-14),
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.progressIdx * 2 + b.accuracy) - (a.progressIdx * 2 + a.accuracy));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} TRACED ${ranked[0]?.accuracy}%!!` };
    },
  };
}

// 14. STUDIO TOWER HOP!! (Leaf Leap vertical 3-lane climb)
function createBeanstalkBounce(ctx) {
  const tiers = Array.from({ length: 70 }, (_, i) => ({
    lane: Math.floor(Math.random() * 3),
    golden: i > 2 && i % 6 === 0,
  }));
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    height: 0, lane: 1, stun: 0, botCd: 0.35 + Math.random() * 0.25,
  }));

  function hop(pl, lane) {
    if (pl.stun > 0) return;
    const next = tiers[pl.height % tiers.length];
    pl.lane = lane;
    if (lane === next.lane) {
      const gain = next.golden ? 2 : 1;
      pl.height += gain;
      ctx.recordStat(pl.id, 'fastHits', 1);
      ctx.emitEvent({ kind: 'jump', playerId: pl.id, word: next.golden ? 'TURBO +2!! ⚡' : '' });
    } else {
      pl.height = Math.max(0, pl.height - 2);
      pl.stun = 0.45;
      ctx.emitEvent({ kind: 'bonk', playerId: pl.id, word: 'SLIP -2!' });
    }
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (act.kind === 'btn') {
        const lane = Number(act.id);
        if (lane >= 0 && lane <= 2) hop(pl, lane);
      }
    },
    tick(dt) {
      for (const pl of players) {
        pl.stun = Math.max(0, pl.stun - dt);
        if (pl.isBot && pl.stun <= 0) {
          pl.botCd -= dt;
          if (pl.botCd <= 0) {
            pl.botCd = 0.28 + Math.random() * 0.32;
            const next = tiers[pl.height % tiers.length];
            hop(pl, Math.random() < 0.88 ? next.lane : (next.lane + 1) % 3);
          }
        }
      }
    },
    getSnapshot(forPlayerId) {
      const me = players.find((p) => p.id === forPlayerId) || players[0];
      const baseH = me ? me.height : 0;
      const upcoming = [];
      for (let i = 0; i < 6; i++) upcoming.push({ step: baseH + i, ...tiers[(baseH + i) % tiers.length] });
      return {
        kind: 'beanstalk-bounce',
        upcoming,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, height: p.height, lane: p.lane, stun: p.stun > 0,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.height - a.height);
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} CLIMBED ${ranked[0]?.height} FLOORS!!` };
    },
  };
}

// 15. FACE WARP LIVE!! (Face Lift — stretch Alfonso's 6 puppet pins to match target)
function createFaceWarpLive(ctx) {
  const pinNames = ['L-Ear', 'R-Ear', 'L-Cheek', 'R-Cheek', 'Tuft', 'Jaw'];
  const basePins = [
    { x: 0.28, y: 0.28 }, { x: 0.72, y: 0.28 },
    { x: 0.30, y: 0.60 }, { x: 0.70, y: 0.60 },
    { x: 0.50, y: 0.18 }, { x: 0.50, y: 0.78 },
  ];
  const targetOffsets = basePins.map(() => ({
    dx: +((Math.random() - 0.5) * 0.24).toFixed(3),
    dy: +((Math.random() - 0.5) * 0.22).toFixed(3),
  }));

  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    offsets: basePins.map(() => ({ dx: 0, dy: 0 })),
    scorePct: 50,
  }));

  function computePct(offsets) {
    let err = 0;
    for (let i = 0; i < 6; i++) {
      err += Math.hypot(offsets[i].dx - targetOffsets[i].dx, offsets[i].dy - targetOffsets[i].dy);
    }
    return clamp(Math.round(100 - (err / 6) * 420), 12, 100);
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (act.kind === 'pin') {
        const idx = Number(act.idx);
        if (idx >= 0 && idx < 6) {
          pl.offsets[idx] = {
            dx: clamp(Number(act.dx) || 0, -0.18, 0.18),
            dy: clamp(Number(act.dy) || 0, -0.18, 0.18),
          };
          pl.scorePct = computePct(pl.offsets);
        }
      }
    },
    tick(dt) {
      for (const pl of players) {
        if (!pl.isBot) continue;
        for (let i = 0; i < 6; i++) {
          const noise = Math.sin(i * 3.1 + pl.name.length) * 0.032;
          pl.offsets[i].dx += ((targetOffsets[i].dx + noise) - pl.offsets[i].dx) * dt * 0.14;
          pl.offsets[i].dy += ((targetOffsets[i].dy - noise) - pl.offsets[i].dy) * dt * 0.14;
        }
        pl.scorePct = computePct(pl.offsets);
      }
    },
    getSnapshot() {
      return {
        kind: 'face-warp-live',
        pinNames,
        basePins,
        targetOffsets,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, offsets: p.offsets, scorePct: p.scorePct,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.scorePct - a.scorePct);
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} SCORED ${ranked[0]?.scorePct}% MASTERPIECE!!` };
    },
  };
}

// 16. SLAPARAZZI LIVE!! (Hog Pidge's golden viewfinder across 5 photo flashes!)
function createSlaparazziLive(ctx) {
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: 0.25 + (i % 4) * 0.16, y: 0.35 + Math.floor(i / 4) * 0.28,
    dx: 0, dy: 0, vx: 0, vy: 0, shoveCd: 0, photoPts: 0,
  }));
  let cam = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let snapNum = 0;
  let snapTimer = 5.4;
  let flashAlpha = 0;

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (act.kind === 'move') {
        pl.dx = clamp(Number(act.dx) || 0, -1, 1);
        pl.dy = clamp(Number(act.dy) || 0, -1, 1);
      } else if ((act.kind === 'btn' || act.kind === 'tap') && pl.shoveCd <= 0) {
        pl.shoveCd = 1.0;
        for (const o of players) {
          if (o.id === pl.id) continue;
          const d = dist(pl.x, pl.y, o.x, o.y);
          if (d < 0.15 && d > 0.001) {
            o.vx += ((o.x - pl.x) / d) * 0.55;
            o.vy += ((o.y - pl.y) / d) * 0.55;
            ctx.emitEvent({ kind: 'bonk', x: o.x, y: o.y, word: 'SLAP!!' });
          }
        }
      }
    },
    tick(dt) {
      flashAlpha = Math.max(0, flashAlpha - dt * 2.5);
      cam.x += (cam.tx - cam.x) * dt * 1.4;
      cam.y += (cam.ty - cam.y) * dt * 1.4;
      snapTimer -= dt;

      for (const pl of players) {
        pl.shoveCd = Math.max(0, pl.shoveCd - dt);
        if (pl.isBot) {
          const d = dist(pl.x, pl.y, cam.x, cam.y);
          if (d > 0.03) { pl.dx = (cam.x - pl.x) / d; pl.dy = (cam.y - pl.y) / d; }
          if (pl.shoveCd <= 0 && players.some((o) => o.id !== pl.id && dist(pl.x, pl.y, o.x, o.y) < 0.12) && Math.random() < 0.12) {
            pl.shoveCd = 1.1;
            for (const o of players) {
              if (o.id !== pl.id && dist(pl.x, pl.y, o.x, o.y) < 0.13) {
                o.vx += (o.x - pl.x) * 3.5; o.vy += (o.y - pl.y) * 3.5;
              }
            }
          }
        }
        pl.vx *= Math.pow(0.84, dt * 20);
        pl.vy *= Math.pow(0.84, dt * 20);
        pl.x = clamp(pl.x + (pl.dx * 0.34 + pl.vx) * dt, 0.08, 0.92);
        pl.y = clamp(pl.y + (pl.dy * 0.34 + pl.vy) * dt, 0.12, 0.88);
      }

      if (snapTimer <= 0) {
        snapNum++;
        flashAlpha = 1;
        ctx.emitEvent({ kind: 'shutter', x: cam.x, y: cam.y, word: `SNAPSHOT #${snapNum}!! 📸` });
        const byDist = [...players].sort((a, b) => dist(a.x, a.y, cam.x, cam.y) - dist(b.x, b.y, cam.x, cam.y));
        byDist.forEach((p, idx) => {
          const d = dist(p.x, p.y, cam.x, cam.y);
          if (d < 0.2) {
            const pts = idx === 0 ? 150 : idx === 1 ? 90 : 50;
            p.photoPts += pts;
            ctx.addPoints(p.id, pts, idx === 0 ? '+150 COVER STAR' : `+${pts} IN FRAME`);
            if (idx === 0) ctx.recordStat(p.id, 'kos', 1);
          }
        });
        if (snapNum >= 5) {
          ctx.finishNow('FRONT PAGE PRINTED!!');
          return;
        }
        cam.tx = 0.25 + Math.random() * 0.5;
        cam.ty = 0.25 + Math.random() * 0.5;
        snapTimer = 5.4;
      }
    },
    getSnapshot() {
      return {
        kind: 'slaparazzi-live',
        cam: { x: +cam.x.toFixed(3), y: +cam.y.toFixed(3) },
        snapNum,
        snapTimer: +Math.max(0, snapTimer).toFixed(1),
        flashAlpha: +flashAlpha.toFixed(2),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3), photoPts: p.photoPts,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.photoPts - a.photoPts);
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} STOLE THE FRONT PAGE!!` };
    },
  };
}

// 17. PAINT MISBEHAVIN' CH 88!! (12x8 arena grid paint turf war)
function createPaintStudioSplat(ctx) {
  const COLS = 12;
  const ROWS = 8;
  const palette = ['#FF5A26', '#1DE9E9', '#FFE033', '#FF2E88', '#2EE89E', '#7C4DFF', '#FF9F1C', '#A8F53B'];
  const grid = new Array(COLS * ROWS).fill(-1);
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    idx: i, color: palette[i % palette.length],
    x: 0.15 + (i % 4) * 0.22, y: 0.25 + Math.floor(i / 4) * 0.5,
    dx: 0, dy: 0, splashCd: 0, tiles: 0,
  }));
  let barrel = { x: 0.5, y: 0.5, active: true };

  function paintCell(cx, cy, ownerIdx, rad = 0) {
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
          grid[ny * COLS + nx] = ownerIdx;
        }
      }
    }
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (act.kind === 'move') {
        pl.dx = clamp(Number(act.dx) || 0, -1, 1);
        pl.dy = clamp(Number(act.dy) || 0, -1, 1);
      } else if ((act.kind === 'btn' || act.kind === 'tap') && pl.splashCd <= 0) {
        pl.splashCd = 2.4;
        const cx = clamp(Math.floor(pl.x * COLS), 0, COLS - 1);
        const cy = clamp(Math.floor(pl.y * ROWS), 0, ROWS - 1);
        paintCell(cx, cy, pl.idx, 1);
        ctx.emitEvent({ kind: 'splat', x: pl.x, y: pl.y, color: pl.color, word: 'MEGA SPLAT!!' });
      }
    },
    tick(dt) {
      for (const pl of players) {
        pl.splashCd = Math.max(0, pl.splashCd - dt);
        if (pl.isBot) {
          if (barrel.active && dist(pl.x, pl.y, barrel.x, barrel.y) < 0.35) {
            const d = dist(pl.x, pl.y, barrel.x, barrel.y) || 1;
            pl.dx = (barrel.x - pl.x) / d; pl.dy = (barrel.y - pl.y) / d;
          } else {
            const a = Date.now() * 0.0015 + pl.idx * 1.7;
            pl.dx = Math.cos(a); pl.dy = Math.sin(a * 1.3);
          }
          if (pl.splashCd <= 0 && Math.random() < 0.08) {
            pl.splashCd = 2.6;
            paintCell(clamp(Math.floor(pl.x * COLS), 0, COLS - 1), clamp(Math.floor(pl.y * ROWS), 0, ROWS - 1), pl.idx, 1);
          }
        }
        pl.x = clamp(pl.x + pl.dx * 0.34 * dt, 0.04, 0.96);
        pl.y = clamp(pl.y + pl.dy * 0.34 * dt, 0.05, 0.95);
        const cx = clamp(Math.floor(pl.x * COLS), 0, COLS - 1);
        const cy = clamp(Math.floor(pl.y * ROWS), 0, ROWS - 1);
        grid[cy * COLS + cx] = pl.idx;

        if (barrel.active && dist(pl.x, pl.y, barrel.x, barrel.y) < 0.08) {
          paintCell(cx, cy, pl.idx, 2);
          barrel.active = false;
          ctx.emitEvent({ kind: 'splat', x: barrel.x, y: barrel.y, color: pl.color, word: 'BARREL BOOM!! 🎨' });
          setTimeout(() => {
            barrel = { x: 0.2 + Math.random() * 0.6, y: 0.2 + Math.random() * 0.6, active: true };
          }, 4200);
        }
      }
      for (const pl of players) pl.tiles = 0;
      for (const cell of grid) if (cell >= 0 && players[cell]) players[cell].tiles++;
    },
    getSnapshot() {
      return {
        kind: 'paint-studio-splat',
        cols: COLS, rows: ROWS,
        grid,
        barrel,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3),
          pct: Math.round((p.tiles / (COLS * ROWS)) * 100), splashReady: p.splashCd <= 0,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.tiles - a.tiles);
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} PAINTED THE STUDIO!!` };
    },
  };
}

module.exports = {
  'snowball-ramen': createSnowballRamen,
  'bomb-roulette': createBombRoulette,
  'conveyor-heist': createConveyorHeist,
  'trace-star': createTraceStar,
  'beanstalk-bounce': createBeanstalkBounce,
  'face-warp-live': createFaceWarpLive,
  'slaparazzi-live': createSlaparazziLive,
  'paint-studio-splat': createPaintStudioSplat,
};
