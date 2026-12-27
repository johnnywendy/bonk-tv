'use strict';

/**
 * SUPER BONK PARTY!! — Games 18–25 (Feast, Catch, Catwalk, Drop Dash, Mallet, Counting, Lava Tiles, Rhythm Jam)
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

// 18. EATSA MEGA-PIZZA!! (Eatsa Pizza)
function createEatsaRamenFeast(ctx) {
  const bites = [];
  for (let ring = 1; ring <= 3; ring++) {
    const count = ring * 8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = ring * 0.115;
      bites.push({
        id: bites.length,
        a, r,
        hp: ring === 3 ? 2 : 1,
        truffle: ring === 2 && i % 4 === 0,
        eaten: false,
      });
    }
  }
  const players = ctx.players.map((p, i) => {
    const a = (i / Math.max(1, ctx.players.length)) * Math.PI * 2;
    return {
      id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
      x: 0.5 + Math.cos(a) * 0.22, y: 0.5 + Math.sin(a) * 0.22,
      dx: 0, dy: 0, chompCd: 0, pts: 0,
    };
  });
  let rot = 0;

  function chomp(pl) {
    if (pl.chompCd > 0) return;
    pl.chompCd = 0.24;
    let best = null;
    let bestD = 0.085;
    for (const b of bites) {
      if (b.eaten) continue;
      const bx = 0.5 + Math.cos(b.a + rot) * b.r;
      const by = 0.5 + Math.sin(b.a + rot) * b.r;
      const d = dist(pl.x, pl.y, bx, by);
      if (d < bestD) { bestD = d; best = { b, bx, by }; }
    }
    if (best) {
      best.b.hp--;
      if (best.b.hp <= 0) {
        best.b.eaten = true;
        const gain = best.b.truffle ? 90 : 30;
        pl.pts += gain;
        ctx.emitEvent({ kind: 'pop', x: best.bx, y: best.by, word: best.b.truffle ? 'TRUFFLE +90!!' : 'CHOMP!' });
      } else {
        ctx.emitEvent({ kind: 'bonk', x: best.bx, y: best.by, word: 'CHEWY!' });
      }
    }
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (act.kind === 'move') { pl.dx = clamp(Number(act.dx) || 0, -1, 1); pl.dy = clamp(Number(act.dy) || 0, -1, 1); }
      else if (act.kind === 'btn' || act.kind === 'tap') chomp(pl);
    },
    tick(dt) {
      rot += dt * 0.22;
      for (const pl of players) {
        pl.chompCd = Math.max(0, pl.chompCd - dt);
        if (pl.isBot) {
          const open = bites.filter((b) => !b.eaten);
          if (open.length) {
            const target = open.sort((a, b) => {
              const da = dist(pl.x, pl.y, 0.5 + Math.cos(a.a + rot) * a.r, 0.5 + Math.sin(a.a + rot) * a.r) - (a.truffle ? 0.08 : 0);
              const db = dist(pl.x, pl.y, 0.5 + Math.cos(b.a + rot) * b.r, 0.5 + Math.sin(b.a + rot) * b.r) - (b.truffle ? 0.08 : 0);
              return da - db;
            })[0];
            const tx = 0.5 + Math.cos(target.a + rot) * target.r;
            const ty = 0.5 + Math.sin(target.a + rot) * target.r;
            const d = dist(pl.x, pl.y, tx, ty) || 1;
            pl.dx = (tx - pl.x) / d; pl.dy = (ty - pl.y) / d;
            if (d < 0.075) chomp(pl);
          }
        }
        pl.x = clamp(pl.x + pl.dx * 0.34 * dt, 0.1, 0.9);
        pl.y = clamp(pl.y + pl.dy * 0.34 * dt, 0.1, 0.9);
      }
      if (bites.every((b) => b.eaten)) ctx.finishNow('PIZZA DEVOURED!! 🍕');
    },
    getSnapshot() {
      return {
        kind: 'eatsa-ramen-feast',
        rot: +rot.toFixed(3),
        bites: bites.filter((b) => !b.eaten).map((b) => ({
          x: +(0.5 + Math.cos(b.a + rot) * b.r).toFixed(3),
          y: +(0.5 + Math.sin(b.a + rot) * b.r).toFixed(3),
          hp: b.hp, truffle: b.truffle,
        })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3), pts: p.pts,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.pts - a.pts);
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} WON THE PIZZA FEAST!!` };
    },
  };
}

// 19. SUNDAE SCRAMBLE!! (Coney Island scoop catch)
function createScoopIsland(ctx) {
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: 0.2 + (i % 4) * 0.2, y: 0.35 + Math.floor(i / 4) * 0.3,
    dx: 0, dy: 0, scoops: 0,
  }));
  const drops = [];
  let spawnT = 0.4;

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (act.kind === 'move') { pl.dx = clamp(Number(act.dx) || 0, -1, 1); pl.dy = clamp(Number(act.dy) || 0, -1, 1); }
    },
    tick(dt) {
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnT = 0.65;
        const r = Math.random();
        const type = r < 0.2 ? 'gold' : r < 0.78 ? 'scoop' : 'chili';
        drops.push({
          x: 0.14 + Math.random() * 0.72,
          y: 0.16 + Math.random() * 0.68,
          z: 1.0,
          type,
          color: type === 'gold' ? '#FFE033' : type === 'chili' ? '#FF2E88' : ['#FF9EB5', '#2EE89E', '#1DE9E9', '#FFF6E5'][Math.floor(Math.random() * 4)],
        });
      }

      for (const pl of players) {
        if (pl.isBot) {
          const good = drops.filter((d) => d.type !== 'chili').sort((a, b) => a.z - b.z)[0];
          if (good) {
            const d = dist(pl.x, pl.y, good.x, good.y) || 1;
            pl.dx = (good.x - pl.x) / d; pl.dy = (good.y - pl.y) / d;
          }
        }
        pl.x = clamp(pl.x + pl.dx * 0.38 * dt, 0.08, 0.92);
        pl.y = clamp(pl.y + pl.dy * 0.38 * dt, 0.12, 0.88);
      }

      for (let i = drops.length - 1; i >= 0; i--) {
        const dr = drops[i];
        dr.z -= dt * 0.42;
        if (dr.z <= 0) {
          const catcher = players.find((p) => dist(p.x, p.y, dr.x, dr.y) < 0.085);
          if (catcher) {
            if (dr.type === 'chili') {
              catcher.scoops = Math.max(0, catcher.scoops - 2);
              ctx.emitEvent({ kind: 'bonk', x: dr.x, y: dr.y, word: 'SPICY -2!! 🌶️' });
            } else {
              const g = dr.type === 'gold' ? 3 : 1;
              catcher.scoops += g;
              ctx.emitEvent({ kind: 'pop', x: dr.x, y: dr.y, word: dr.type === 'gold' ? 'TRIPLE +3!! 🍨' : '+1 SCOOP!' });
            }
          }
          drops.splice(i, 1);
        }
      }
    },
    getSnapshot() {
      return {
        kind: 'scoop-island',
        drops: drops.map((d) => ({ x: +d.x.toFixed(3), y: +d.y.toFixed(3), z: +d.z.toFixed(2), type: d.type, color: d.color })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3), scoops: p.scoops,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.scoops - a.scoops);
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} BUILT A ${ranked[0]?.scoops}-SCOOP SUNDAE!!` };
    },
  };
}

// 20. CATWALK OF PERIL!! (Paths of Peril narrow glass catwalk sprint)
function createPathsOfPeril(ctx) {
  // Series of horizontal/angled walkway rectangles leading from left (x=0.08) to Golden Mic (x=0.92)
  const segs = [
    { x: 0.04, y: 0.36, w: 0.16, h: 0.28 },
    // Fork: narrow top shortcut vs wide bottom path
    { x: 0.20, y: 0.22, w: 0.34, h: 0.09 },
    { x: 0.18, y: 0.22, w: 0.08, h: 0.20 },
    { x: 0.20, y: 0.62, w: 0.24, h: 0.16 },
    { x: 0.18, y: 0.56, w: 0.08, h: 0.22 },
    { x: 0.42, y: 0.46, w: 0.16, h: 0.30 },
    // Middle hub
    { x: 0.52, y: 0.22, w: 0.12, h: 0.52 },
    // Zigzag final stretch
    { x: 0.64, y: 0.30, w: 0.14, h: 0.11 },
    { x: 0.72, y: 0.30, w: 0.08, h: 0.32 },
    { x: 0.72, y: 0.52, w: 0.14, h: 0.11 },
    // Finish platform
    { x: 0.84, y: 0.34, w: 0.14, h: 0.32 },
  ];
  const waypoints = [
    { x: 0.22, y: 0.265 }, { x: 0.56, y: 0.265 }, { x: 0.58, y: 0.35 },
    { x: 0.76, y: 0.355 }, { x: 0.76, y: 0.575 }, { x: 0.90, y: 0.50 },
  ];
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: 0.10, y: 0.42 + (i % 4) * 0.05, dx: 0, dy: 0,
    cpX: 0.10, cpY: 0.50, wpIdx: 0, finished: false, finishOrder: 0, slips: 0,
  }));
  let finishCounter = 0;

  function onWalkway(x, y) {
    return segs.some((s) => x >= s.x - 0.015 && x <= s.x + s.w + 0.015 && y >= s.y - 0.015 && y <= s.y + s.h + 0.015);
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || pl.finished) return;
      if (act.kind === 'move') { pl.dx = clamp(Number(act.dx) || 0, -1, 1); pl.dy = clamp(Number(act.dy) || 0, -1, 1); }
    },
    tick(dt) {
      for (const pl of players) {
        if (pl.finished) continue;
        if (pl.isBot) {
          const wp = waypoints[Math.min(waypoints.length - 1, pl.wpIdx)];
          const d = dist(pl.x, pl.y, wp.x, wp.y);
          if (d < 0.045) pl.wpIdx = Math.min(waypoints.length - 1, pl.wpIdx + 1);
          pl.dx = (wp.x - pl.x) / (d || 1);
          pl.dy = (wp.y - pl.y) / (d || 1);
        }
        pl.x = clamp(pl.x + pl.dx * 0.25 * dt, 0.05, 0.96);
        pl.y = clamp(pl.y + pl.dy * 0.25 * dt, 0.12, 0.88);
        if (pl.x > 0.54 && pl.cpX < 0.54) { pl.cpX = 0.56; pl.cpY = 0.45; }
        if (!onWalkway(pl.x, pl.y)) {
          pl.slips++;
          pl.x = pl.cpX;
          pl.y = pl.cpY;
          pl.wpIdx = pl.cpX > 0.5 ? 2 : 0;
          ctx.recordStat(pl.id, 'disasters', 1);
          ctx.emitEvent({ kind: 'bonk', x: pl.x, y: pl.y, word: 'SLIPPED!!' });
        } else if (pl.x >= 0.88) {
          pl.finished = true;
          pl.finishOrder = ++finishCounter;
          ctx.emitEvent({ kind: 'reveal', playerId: pl.id, word: 'GOLDEN MIC!! 🎤' });
        }
      }
      if (players.every((p) => p.finished)) ctx.finishNow('CATWALK COMPLETE!!');
    },
    getSnapshot() {
      return {
        kind: 'paths-of-peril-tv',
        segs,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3), finished: p.finished, slips: p.slips,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => {
        if (a.finished !== b.finished) return a.finished ? -1 : 1;
        if (a.finished) return a.finishOrder - b.finishOrder;
        return b.x - a.x;
      });
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} CONQUERED THE CATWALK!!` };
    },
  };
}

// 21. STUDIO DROP DASH!! (Platform Peril — crumbling floating TV monitors)
function createPlatformDropRun(ctx) {
  const plats = [];
  for (let i = 0; i < 18; i++) {
    plats.push({
      id: i,
      x: 0.08 + i * 0.16,
      y: 0.35 + ((i * 37) % 30) / 100,
      w: i === 0 || i === 17 ? 0.15 : 0.11,
      h: 0.18,
      boost: i > 1 && i % 5 === 0,
      wobble: 0,
      fallen: false,
    });
  }
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: 0.12, y: 0.44 + (i % 3) * 0.03, dx: 0, dy: 0, z: 0, vz: 0,
    alive: true, finished: false, finishOrder: 0, elimOrder: 0,
  }));
  let finishCounter = 0;
  let elimCounter = 0;

  function jump(pl) {
    if (!pl.alive || pl.finished || pl.z > 0.01) return;
    pl.vz = 2.4;
    ctx.emitEvent({ kind: 'jump', playerId: pl.id });
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || !pl.alive || pl.finished) return;
      if (act.kind === 'move') { pl.dx = clamp(Number(act.dx) || 0, -1, 1); pl.dy = clamp(Number(act.dy) || 0, -1, 1); }
      else if (act.kind === 'btn' || act.kind === 'tap') jump(pl);
    },
    tick(dt) {
      for (const pl of players) {
        if (!pl.alive || pl.finished) continue;
        if (pl.isBot) {
          const ahead = plats.find((pt) => !pt.fallen && pt.x + pt.w > pl.x + 0.03) || plats[plats.length - 1];
          pl.dx = 0.9;
          pl.dy = clamp((ahead.y + ahead.h / 2 - pl.y) * 4, -1, 1);
          const under = plats.some((pt) => !pt.fallen && pl.x >= pt.x && pl.x <= pt.x + pt.w);
          if (!under && pl.z <= 0.01) jump(pl);
        }
        const spd = 0.27;
        pl.x += Math.max(-0.15, pl.dx) * spd * dt;
        pl.y = clamp(pl.y + pl.dy * 0.28 * dt, 0.14, 0.86);
        if (pl.z > 0 || pl.vz !== 0) {
          pl.z += pl.vz * dt;
          pl.vz -= 7.2 * dt;
          if (pl.z <= 0) { pl.z = 0; pl.vz = 0; }
        }
        if (pl.z <= 0.01) {
          const onPlat = plats.find((pt) => !pt.fallen && pl.x >= pt.x - 0.02 && pl.x <= pt.x + pt.w + 0.02 && pl.y >= pt.y - 0.03 && pl.y <= pt.y + pt.h + 0.03);
          if (!onPlat) {
            pl.alive = false;
            pl.elimOrder = ++elimCounter;
            ctx.recordStat(pl.id, 'disasters', 1);
            ctx.emitEvent({ kind: 'ko', playerId: pl.id, word: 'OFF AIR!!' });
          } else {
            if (onPlat.id > 0 && onPlat.id < 17) onPlat.wobble += dt * 1.1;
            if (onPlat.boost) pl.x += 0.14 * dt;
            if (onPlat.id === 17) {
              pl.finished = true;
              pl.finishOrder = ++finishCounter;
              ctx.emitEvent({ kind: 'reveal', playerId: pl.id, word: 'FINISH!! 🏁' });
            }
          }
        }
      }
      for (const pt of plats) {
        if (pt.wobble > 1.4 && !pt.fallen) pt.fallen = true;
      }
      if (players.every((p) => !p.alive || p.finished)) ctx.finishNow('DROP DASH OVER!!');
    },
    getSnapshot() {
      const leadX = Math.max(0.15, ...players.filter((p) => p.alive).map((p) => p.x));
      const camX = Math.max(0, leadX - 0.42);
      return {
        kind: 'platform-drop-run',
        camX: +camX.toFixed(3),
        plats: plats.filter((pt) => !pt.fallen && pt.x + pt.w > camX - 0.1 && pt.x < camX + 1.15).map((pt) => ({
          id: pt.id, x: +(pt.x - camX).toFixed(3), y: +pt.y.toFixed(3), w: pt.w, h: pt.h,
          boost: pt.boost, wobble: +pt.wobble.toFixed(2),
        })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +(p.x - camX).toFixed(3), rawX: +p.x.toFixed(3), y: +p.y.toFixed(3),
          z: +p.z.toFixed(2), alive: p.alive, finished: p.finished,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => {
        if (a.finished !== b.finished) return a.finished ? -1 : 1;
        if (a.finished) return a.finishOrder - b.finishOrder;
        return b.x - a.x;
      });
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} WON DROP DASH!!` };
    },
  };
}

// 22. MEGA MALLET MANIA!! (Domination with Sweet-Spot Rhythm Meter)
function createDominationMallet(ctx) {
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    score: 0, swingFlash: 0, combo: 0,
  }));
  let needle = 0.5;
  let needleDir = 1;

  function whack(pl) {
    pl.swingFlash = 0.25;
    const distCenter = Math.abs(needle - 0.5);
    if (distCenter <= 0.11) {
      pl.combo++;
      const gain = 30 + Math.min(30, pl.combo * 5);
      pl.score += gain;
      ctx.recordStat(pl.id, 'fastHits', 1);
      ctx.emitEvent({ kind: 'mallet', playerId: pl.id, word: `SWEET SPOT +${gain}!! 🔨` });
    } else if (distCenter <= 0.24) {
      pl.combo = 0;
      pl.score += 12;
      ctx.emitEvent({ kind: 'bonk', playerId: pl.id, word: '+12 HIT!' });
    } else {
      pl.combo = 0;
      pl.score += 4;
    }
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (pl && (act.kind === 'btn' || act.kind === 'tap')) whack(pl);
    },
    tick(dt) {
      needle += needleDir * 1.45 * dt;
      if (needle >= 1) { needle = 1; needleDir = -1; }
      if (needle <= 0) { needle = 0; needleDir = 1; }
      for (const pl of players) {
        pl.swingFlash = Math.max(0, pl.swingFlash - dt);
        if (pl.isBot && pl.swingFlash <= 0 && Math.abs(needle - 0.5) < 0.14 && Math.random() < 0.26) {
          whack(pl);
        }
      }
    },
    getSnapshot() {
      return {
        kind: 'domination-mallet',
        needle: +needle.toFixed(3),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, score: p.score, swing: p.swingFlash > 0, combo: p.combo,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.score - a.score);
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} LAUNCHED ${ranked[0]?.score} METERS!!` };
    },
  };
}

// 23. COUNT THE CAST!! (Hotel Goomba visual memory — zero reading!)
function createCrowdCounterHotel(ctx) {
  const targetCast = ['alpaca', 'pigeon', 'capybara', 'shiba'][Math.floor(Math.random() * 4)];
  const decoyCast = targetCast === 'alpaca' ? 'pigeon' : 'alpaca';
  const trueCount = 7 + Math.floor(Math.random() * 8); // 7..14
  const actors = [];
  for (let i = 0; i < trueCount; i++) {
    actors.push({
      castId: targetCast, isTarget: true,
      startAt: 0.6 + (i / trueCount) * 9.6,
      y: 0.26 + (i % 3) * 0.22,
      dir: i % 2 === 0 ? 1 : -1,
      spd: 0.32 + Math.random() * 0.16,
    });
  }
  for (let i = 0; i < 6; i++) {
    actors.push({
      castId: decoyCast, isTarget: false,
      startAt: 1.0 + i * 1.6,
      y: 0.26 + ((i + 1) % 3) * 0.22,
      dir: i % 2 === 0 ? -1 : 1,
      spd: 0.36,
    });
  }
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    guess: 8, locked: false,
  }));
  let subPhase = 'watch'; // watch (12.5s) -> guess (10s) -> reveal
  let phaseElapsed = 0;

  return {
    onAction(pid, act) {
      if (subPhase !== 'guess') return;
      const pl = players.find((p) => p.id === pid);
      if (!pl || pl.locked) return;
      if (act.kind === 'btn') {
        if (act.id === 'plus') pl.guess = Math.min(25, pl.guess + 1);
        else if (act.id === 'minus') pl.guess = Math.max(0, pl.guess - 1);
        else if (act.id === 'lock') { pl.locked = true; ctx.emitEvent({ kind: 'pop', playerId: pl.id }); }
      }
    },
    tick(dt) {
      phaseElapsed += dt;
      if (subPhase === 'watch' && phaseElapsed >= 12.2) {
        subPhase = 'guess';
        phaseElapsed = 0;
        ctx.emitEvent({ kind: 'reveal', word: 'LOCK YOUR COUNT!! 🔢' });
        for (const p of players) {
          if (p.isBot) {
            p.guess = clamp(trueCount + Math.floor(Math.random() * 5) - 2, 1, 22);
          }
        }
      } else if (subPhase === 'guess') {
        for (const p of players) {
          if (p.isBot && !p.locked && phaseElapsed > 2.2 + Math.random() * 3) p.locked = true;
        }
        if (phaseElapsed >= 9.5 || players.every((p) => p.locked)) {
          subPhase = 'reveal';
          ctx.finishNow(`EXACT COUNT WAS ${trueCount}!!`);
        }
      }
    },
    getSnapshot() {
      const visibleActors = subPhase === 'watch'
        ? actors
            .map((a) => {
              const t = phaseElapsed - a.startAt;
              if (t < 0 || t > 3.2) return null;
              const x = a.dir === 1 ? -0.05 + t * a.spd : 1.05 - t * a.spd;
              if (x < -0.06 || x > 1.06) return null;
              return { castId: a.castId, x: +x.toFixed(3), y: a.y, dir: a.dir };
            })
            .filter(Boolean)
        : [];
      return {
        kind: 'crowd-counter-hotel',
        targetCast,
        subPhase,
        phaseTimer: +(subPhase === 'watch' ? Math.max(0, 12.2 - phaseElapsed) : Math.max(0, 9.5 - phaseElapsed)).toFixed(1),
        trueCount: subPhase === 'reveal' ? trueCount : null,
        visibleActors,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          guess: subPhase === 'reveal' ? p.guess : null,
          myGuess: p.guess,
          locked: p.locked,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => Math.abs(a.guess - trueCount) - Math.abs(b.guess - trueCount));
      ranked.forEach((p) => {
        if (p.guess === trueCount) ctx.addPoints(p.id, 150, '+150 EXACT!!');
      });
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `TRUE COUNT: ${trueCount}! ${ranked[0]?.name} NAILED IT!!` };
    },
  };
}

// 24. FLOOR IS BROTH!! (Lava Tile Isle — tiles crack & sink behind you)
function createSpotlightTagLava(ctx) {
  const COLS = 8;
  const ROWS = 6;
  // state: 2 = solid, 1 = cracking, 0 = sunk
  const tiles = new Array(COLS * ROWS).fill(2);
  const tileTimers = new Array(COLS * ROWS).fill(0);
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: 0.18 + (i % 4) * 0.21, y: 0.25 + Math.floor(i / 4) * 0.5,
    dx: 0, dy: 0, alive: true, elimOrder: 0, lastCell: -1,
  }));
  let elimCounter = 0;

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || !pl.alive) return;
      if (act.kind === 'move') { pl.dx = clamp(Number(act.dx) || 0, -1, 1); pl.dy = clamp(Number(act.dy) || 0, -1, 1); }
    },
    tick(dt) {
      for (let i = 0; i < tiles.length; i++) {
        if (tiles[i] === 1) {
          tileTimers[i] -= dt;
          if (tileTimers[i] <= 0) tiles[i] = 0;
        }
      }

      for (const pl of players) {
        if (!pl.alive) continue;
        if (pl.isBot) {
          let best = null;
          let bestD = 9;
          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              if (tiles[r * COLS + c] === 2) {
                const tx = (c + 0.5) / COLS;
                const ty = (r + 0.5) / ROWS;
                const d = dist(pl.x, pl.y, tx, ty);
                if (d > 0.08 && d < bestD) { bestD = d; best = { tx, ty }; }
              }
            }
          }
          if (best) {
            const d = dist(pl.x, pl.y, best.tx, best.ty) || 1;
            pl.dx = (best.tx - pl.x) / d; pl.dy = (best.ty - pl.y) / d;
          }
        }
        pl.x = clamp(pl.x + pl.dx * 0.3 * dt, 0.04, 0.96);
        pl.y = clamp(pl.y + pl.dy * 0.3 * dt, 0.06, 0.94);
        const cx = clamp(Math.floor(pl.x * COLS), 0, COLS - 1);
        const cy = clamp(Math.floor(pl.y * ROWS), 0, ROWS - 1);
        const idx = cy * COLS + cx;
        if (pl.lastCell !== -1 && pl.lastCell !== idx && tiles[pl.lastCell] === 2) {
          tiles[pl.lastCell] = 1;
          tileTimers[pl.lastCell] = 0.55;
        }
        pl.lastCell = idx;
        if (tiles[idx] === 0) {
          pl.alive = false;
          pl.elimOrder = ++elimCounter;
          ctx.recordStat(pl.id, 'disasters', 1);
          ctx.emitEvent({ kind: 'splash', playerId: pl.id, x: pl.x, y: pl.y, word: 'IN THE BROTH!! 🍜' });
        }
      }

      const alive = players.filter((p) => p.alive);
      if (players.length > 1 && alive.length <= 1) ctx.finishNow('BROTH SURVIVOR!!');
      else if (players.length === 1 && alive.length === 0) ctx.finishNow('SOUPED!!');
    },
    getSnapshot() {
      return {
        kind: 'spotlight-tag-lava',
        cols: COLS, rows: ROWS, tiles,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3), alive: p.alive,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.alive - a.alive) || (b.elimOrder - a.elimOrder));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} STAYED OUT OF THE BROTH!!` };
    },
  };
}

// 25. SLEEPY KAIJU JAM!! (Piranha Plant's Lullaby / Beat Goes On color drum pads)
function createPiranhaRhythmJam(ctx) {
  const pads = [
    { id: 0, color: '#FF2E88', icon: '🔴', label: 'BOOM' },
    { id: 1, color: '#FFE033', icon: '🟡', label: 'DING' },
    { id: 2, color: '#1DE9E9', icon: '🔵', label: 'ZAP' },
    { id: 3, color: '#2EE89E', icon: '🟢', label: 'BONK' },
  ];
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    alive: true, stepIdx: 0, waveCleared: 0, elimOrder: 0, botCd: 0.6,
  }));
  let wave = 0;
  let seq = [];
  let subPhase = 'demo'; // demo | input
  let demoIdx = 0;
  let timer = 0.6;
  let litPad = -1;
  let elimCounter = 0;

  function startWave() {
    wave++;
    const len = Math.min(6, 2 + wave);
    seq = Array.from({ length: len }, () => Math.floor(Math.random() * 4));
    subPhase = 'demo';
    demoIdx = 0;
    litPad = -1;
    timer = 0.55;
    for (const p of players) { p.stepIdx = 0; p.botCd = 0.45 + Math.random() * 0.35; }
  }
  startWave();

  function pressPad(pl, padId) {
    if (!pl.alive || subPhase !== 'input' || pl.stepIdx >= seq.length) return;
    if (padId === seq[pl.stepIdx]) {
      pl.stepIdx++;
      ctx.emitEvent({ kind: 'drum', padId, playerId: pl.id });
      if (pl.stepIdx >= seq.length) {
        pl.waveCleared++;
        ctx.addPoints(pl.id, 75, '+75 LULLABY');
        ctx.recordStat(pl.id, 'fastHits', 1);
      }
    } else {
      pl.alive = false;
      pl.elimOrder = ++elimCounter;
      ctx.recordStat(pl.id, 'disasters', 1);
      ctx.emitEvent({ kind: 'ko', playerId: pl.id, word: 'KAIJU WOKE UP!! 🙀' });
    }
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (pl && act.kind === 'btn') pressPad(pl, Number(act.id));
    },
    tick(dt) {
      timer -= dt;
      if (subPhase === 'demo') {
        if (timer <= 0) {
          if (demoIdx < seq.length) {
            litPad = seq[demoIdx];
            ctx.emitEvent({ kind: 'drum', padId: litPad });
            demoIdx++;
            timer = 0.55;
          } else {
            litPad = -1;
            subPhase = 'input';
            timer = Math.max(4.5, seq.length * 1.4);
            ctx.emitEvent({ kind: 'reveal', word: 'YOUR TURN!! 🥁' });
          }
        }
      } else {
        for (const p of players) {
          if (!p.isBot || !p.alive || p.stepIdx >= seq.length) continue;
          p.botCd -= dt;
          if (p.botCd <= 0) {
            p.botCd = 0.42 + Math.random() * 0.3;
            const correct = Math.random() < 0.91 - wave * 0.04;
            pressPad(p, correct ? seq[p.stepIdx] : (seq[p.stepIdx] + 1) % 4);
          }
        }
        const alive = players.filter((p) => p.alive);
        if (timer <= 0 || alive.every((p) => p.stepIdx >= seq.length)) {
          for (const p of alive) {
            if (p.stepIdx < seq.length) {
              p.alive = false;
              p.elimOrder = ++elimCounter;
              ctx.emitEvent({ kind: 'ko', playerId: p.id, word: 'TOO SLOW!!' });
            }
          }
          const left = players.filter((p) => p.alive);
          if (wave >= 4 || (players.length > 1 && left.length <= 1) || left.length === 0) {
            ctx.finishNow('LULLABY JAM COMPLETE!!');
            return;
          }
          startWave();
        }
      }
    },
    getSnapshot() {
      return {
        kind: 'piranha-rhythm-jam',
        pads,
        wave,
        subPhase,
        seqLen: seq.length,
        litPad,
        timer: +Math.max(0, timer).toFixed(1),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          alive: p.alive, stepIdx: p.stepIdx, waveCleared: p.waveCleared,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.alive - a.alive) || (b.waveCleared - a.waveCleared) || (b.elimOrder - a.elimOrder));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} KEPT KAIJU MIKAN SNOOZING!!` };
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
