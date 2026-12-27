'use strict';

/**
 * SUPER BONK PARTY!! — Games 1–9 (Arena, Survival & Nerve Showdowns)
 * All spatial arenas use normalized [0..1] x [0..1] coordinates for crisp scaling across TV & phones.
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function awardPlacementPoints(ctx, rankedIds, bonusByPlayer = {}) {
  const table = [400, 300, 220, 160, 120, 90, 60, 40];
  rankedIds.forEach((pid, idx) => {
    const pts = table[idx] || 40;
    ctx.addPoints(pid, pts, idx === 0 ? `+${pts} WIN` : `+${pts} #${idx + 1}`);
    if (idx === 0) ctx.recordStat(pid, 'survivals', 1);
  });
  for (const [pid, extra] of Object.entries(bonusByPlayer)) {
    if (extra > 0) ctx.addPoints(pid, extra, `+${extra} BONUS`);
  }
  return rankedIds.slice(0, 1);
}

// 1. BUMPER STUDIO!! (Bumper Balls on shrinking neon turntable)
function createBumperStudio(ctx) {
  const n = ctx.players.length;
  const players = ctx.players.map((p, i) => {
    const a = (i / Math.max(1, n)) * Math.PI * 2;
    return {
      id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
      x: 0.5 + Math.cos(a) * 0.24, y: 0.5 + Math.sin(a) * 0.24,
      vx: 0, vy: 0, dx: 0, dy: 0, alive: true, elimOrder: 0,
      dashCd: 0, dashFlash: 0, kos: 0, lastHitBy: null,
    };
  });
  let elimCounter = 0;
  let radius = 0.43;
  let spinAngle = 0;
  const puddles = [
    { x: 0.38, y: 0.44, r: 0.055 },
    { x: 0.62, y: 0.56, r: 0.055 },
  ];
  const camHazard = { a: 0, r: 0.28, x: 0.78, y: 0.5 };

  function doDash(pl) {
    if (!pl.alive || pl.dashCd > 0) return;
    let len = Math.hypot(pl.dx, pl.dy);
    let nx = len > 0.1 ? pl.dx / len : Math.cos(Math.atan2(0.5 - pl.y, 0.5 - pl.x));
    let ny = len > 0.1 ? pl.dy / len : Math.sin(Math.atan2(0.5 - pl.y, 0.5 - pl.x));
    pl.vx += nx * 0.62;
    pl.vy += ny * 0.62;
    pl.dashCd = 1.6;
    pl.dashFlash = 0.35;
    ctx.emitEvent({ kind: 'dash', playerId: pl.id, x: pl.x, y: pl.y });
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || !pl.alive) return;
      if (act.kind === 'move') {
        pl.dx = clamp(Number(act.dx) || 0, -1, 1);
        pl.dy = clamp(Number(act.dy) || 0, -1, 1);
      } else if (act.kind === 'btn' || act.kind === 'tap') {
        doDash(pl);
      }
    },
    tick(dt, elapsed) {
      radius = Math.max(0.19, 0.43 - elapsed * 0.0065);
      spinAngle += dt * (0.45 + elapsed * 0.015);
      camHazard.a -= dt * 1.4;
      camHazard.r = Math.max(0.12, radius * 0.68);
      camHazard.x = 0.5 + Math.cos(camHazard.a) * camHazard.r;
      camHazard.y = 0.5 + Math.sin(camHazard.a) * camHazard.r;

      for (const pl of players) {
        if (!pl.alive) continue;
        pl.dashCd = Math.max(0, pl.dashCd - dt);
        pl.dashFlash = Math.max(0, pl.dashFlash - dt);

        if (pl.isBot) {
          const dCenter = dist(pl.x, pl.y, 0.5, 0.5);
          const others = players.filter((o) => o.alive && o.id !== pl.id);
          if (dCenter > radius * 0.66) {
            pl.dx = (0.5 - pl.x) * 3;
            pl.dy = (0.5 - pl.y) * 3;
          } else if (others.length > 0) {
            const target = others.sort((a, b) => dist(b.x, b.y, 0.5, 0.5) - dist(a.x, a.y, 0.5, 0.5))[0];
            pl.dx = target.x - pl.x;
            pl.dy = target.y - pl.y;
            if (dist(pl.x, pl.y, target.x, target.y) < 0.22 && pl.dashCd <= 0 && Math.random() < 0.14) {
              doDash(pl);
            }
          }
          const l = Math.hypot(pl.dx, pl.dy) || 1;
          pl.dx /= l;
          pl.dy /= l;
        }

        const inPuddle = puddles.some((pd) => dist(pl.x, pl.y, pd.x, pd.y) < pd.r);
        const accel = inPuddle ? 0.58 : 1.05;
        const drag = inPuddle ? 0.96 : 0.89;
        pl.vx = (pl.vx + pl.dx * accel * dt) * Math.pow(drag, dt * 20);
        pl.vy = (pl.vy + pl.dy * accel * dt) * Math.pow(drag, dt * 20);

        // Gentle turntable rotational drift
        const rx = pl.x - 0.5;
        const ry = pl.y - 0.5;
        pl.x += pl.vx * dt - ry * dt * 0.18;
        pl.y += pl.vy * dt + rx * dt * 0.18;

        // Rolling studio camera bump
        if (dist(pl.x, pl.y, camHazard.x, camHazard.y) < 0.075) {
          const ang = Math.atan2(pl.y - camHazard.y, pl.x - camHazard.x);
          pl.vx += Math.cos(ang) * 0.45;
          pl.vy += Math.sin(ang) * 0.45;
          ctx.emitEvent({ kind: 'bonk', x: pl.x, y: pl.y, word: 'BONK!' });
        }
      }

      // Player-player bumper collisions
      for (let i = 0; i < players.length; i++) {
        const a = players[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < players.length; j++) {
          const b = players[j];
          if (!b.alive) continue;
          const d = dist(a.x, a.y, b.x, b.y);
          if (d < 0.088 && d > 0.0001) {
            const nx = (b.x - a.x) / d;
            const ny = (b.y - a.y) / d;
            const overlap = 0.088 - d;
            a.x -= nx * overlap * 0.5;
            a.y -= ny * overlap * 0.5;
            b.x += nx * overlap * 0.5;
            b.y += ny * overlap * 0.5;

            const aPow = a.dashFlash > 0 ? 0.58 : 0.28;
            const bPow = b.dashFlash > 0 ? 0.58 : 0.28;
            a.vx -= nx * bPow;
            a.vy -= ny * bPow;
            b.vx += nx * aPow;
            b.vy += ny * aPow;
            a.lastHitBy = b.id;
            b.lastHitBy = a.id;
            ctx.emitEvent({ kind: 'bonk', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, word: a.dashFlash > 0 || b.dashFlash > 0 ? 'MEGA BONK!!' : 'BUMP!' });
          }
        }
      }

      // Edge fall check
      for (const pl of players) {
        if (!pl.alive) continue;
        if (dist(pl.x, pl.y, 0.5, 0.5) > radius + 0.025) {
          pl.alive = false;
          pl.elimOrder = ++elimCounter;
          ctx.recordStat(pl.id, 'disasters', 1);
          if (pl.lastHitBy) {
            const killer = players.find((k) => k.id === pl.lastHitBy);
            if (killer) {
              killer.kos++;
              ctx.addPoints(killer.id, 120, '+120 KO');
              ctx.recordStat(killer.id, 'kos', 1);
            }
          }
          ctx.emitEvent({ kind: 'ko', playerId: pl.id, x: pl.x, y: pl.y, word: 'RING OUT!!' });
        }
      }

      const alive = players.filter((p) => p.alive);
      if (players.length > 1 && alive.length <= 1) {
        ctx.finishNow(alive[0] ? `${alive[0].name} OWNS THE TURNTABLE!!` : 'DOUBLE RING OUT!!');
      } else if (players.length === 1 && alive.length === 0) {
        ctx.finishNow('OFF THE TURNTABLE!!');
      }
    },
    getSnapshot() {
      return {
        kind: 'bumper-studio',
        radius,
        spinAngle,
        puddles,
        camHazard,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3),
          alive: p.alive, dashFlash: p.dashFlash > 0, dashReady: p.dashCd <= 0, kos: p.kos,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => {
        if (a.alive !== b.alive) return a.alive ? -1 : 1;
        return b.elimOrder - a.elimOrder || b.kos - a.kos;
      });
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} RULES BUMPER STUDIO!!` };
    },
  };
}

// 2. RICOCHET STUDIO!! (Shell Shocked — foam-cannon tank battle with bouncing shells)
function createShellShocked(ctx) {
  const crates = [
    { x: 0.28, y: 0.28, w: 0.12, h: 0.12 },
    { x: 0.60, y: 0.28, w: 0.12, h: 0.12 },
    { x: 0.28, y: 0.60, w: 0.12, h: 0.12 },
    { x: 0.60, y: 0.60, w: 0.12, h: 0.12 },
  ];
  const spawns = [
    [0.14, 0.14], [0.86, 0.86], [0.86, 0.14], [0.14, 0.86],
    [0.5, 0.12], [0.5, 0.88], [0.12, 0.5], [0.88, 0.5],
  ];
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: spawns[i % spawns.length][0], y: spawns[i % spawns.length][1],
    ang: Math.atan2(0.5 - spawns[i % spawns.length][1], 0.5 - spawns[i % spawns.length][0]),
    dx: 0, dy: 0, hp: 2, alive: true, fireCd: 0.5, elimOrder: 0, hits: 0,
  }));
  const shells = [];
  let elimCounter = 0;

  function fire(pl) {
    if (!pl.alive || pl.fireCd > 0) return;
    pl.fireCd = 0.85;
    shells.push({
      ownerId: pl.id,
      x: pl.x + Math.cos(pl.ang) * 0.055,
      y: pl.y + Math.sin(pl.ang) * 0.055,
      vx: Math.cos(pl.ang) * 0.58,
      vy: Math.sin(pl.ang) * 0.58,
      bounces: 2,
      life: 2.6,
    });
    ctx.emitEvent({ kind: 'cannon', playerId: pl.id, x: pl.x, y: pl.y });
  }

  function hitsCrate(x, y, pad = 0.03) {
    return crates.find((c) => x > c.x - pad && x < c.x + c.w + pad && y > c.y - pad && y < c.y + c.h + pad);
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || !pl.alive) return;
      if (act.kind === 'move') {
        pl.dx = clamp(Number(act.dx) || 0, -1, 1);
        pl.dy = clamp(Number(act.dy) || 0, -1, 1);
        if (Math.hypot(pl.dx, pl.dy) > 0.15) pl.ang = Math.atan2(pl.dy, pl.dx);
      } else if (act.kind === 'tap') {
        if (typeof act.x === 'number' && typeof act.y === 'number') {
          pl.ang = Math.atan2(act.y - pl.y, act.x - pl.x);
        }
        fire(pl);
      } else if (act.kind === 'btn') {
        fire(pl);
      }
    },
    tick(dt) {
      for (const pl of players) {
        if (!pl.alive) continue;
        pl.fireCd = Math.max(0, pl.fireCd - dt);
        if (pl.isBot) {
          const foes = players.filter((o) => o.alive && o.id !== pl.id);
          if (foes.length > 0) {
            const nearest = foes.sort((a, b) => dist(pl.x, pl.y, a.x, a.y) - dist(pl.x, pl.y, b.x, b.y))[0];
            const angTo = Math.atan2(nearest.y - pl.y, nearest.x - pl.x);
            const strafe = angTo + (Math.sin(Date.now() * 0.002 + pl.x * 9) > 0 ? 1.1 : -1.1);
            pl.dx = Math.cos(strafe);
            pl.dy = Math.sin(strafe);
            pl.ang = angTo;
            if (pl.fireCd <= 0 && Math.random() < 0.15) fire(pl);
          }
        }
        const nx = clamp(pl.x + pl.dx * 0.25 * dt, 0.06, 0.94);
        const ny = clamp(pl.y + pl.dy * 0.25 * dt, 0.06, 0.94);
        if (!hitsCrate(nx, pl.y, 0.036)) pl.x = nx;
        if (!hitsCrate(pl.x, ny, 0.036)) pl.y = ny;
      }

      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        s.life -= dt;
        if (s.life <= 0) { shells.splice(i, 1); continue; }
        let nx = s.x + s.vx * dt;
        let ny = s.y + s.vy * dt;
        let bounced = false;
        if (nx < 0.03 || nx > 0.97) { s.vx *= -1; bounced = true; nx = clamp(nx, 0.03, 0.97); }
        if (ny < 0.03 || ny > 0.97) { s.vy *= -1; bounced = true; ny = clamp(ny, 0.03, 0.97); }
        const cr = hitsCrate(nx, ny, 0.018);
        if (cr) {
          const cx = cr.x + cr.w / 2;
          const cy = cr.y + cr.h / 2;
          if (Math.abs(nx - cx) > Math.abs(ny - cy)) s.vx *= -1;
          else s.vy *= -1;
          bounced = true;
        }
        if (bounced) {
          s.bounces--;
          if (s.bounces < 0) { shells.splice(i, 1); continue; }
        }
        s.x = nx;
        s.y = ny;

        for (const pl of players) {
          if (!pl.alive) continue;
          if (pl.id === s.ownerId && s.life > 2.35) continue;
          if (dist(s.x, s.y, pl.x, pl.y) < 0.052) {
            pl.hp -= 1;
            shells.splice(i, 1);
            const shooter = players.find((k) => k.id === s.ownerId);
            if (shooter && shooter.id !== pl.id) {
              shooter.hits++;
              ctx.addPoints(shooter.id, 100, '+100 HIT');
            }
            if (pl.hp <= 0) {
              pl.alive = false;
              pl.elimOrder = ++elimCounter;
              if (shooter && shooter.id !== pl.id) ctx.recordStat(shooter.id, 'kos', 1);
              ctx.recordStat(pl.id, 'disasters', 1);
              ctx.emitEvent({ kind: 'ko', playerId: pl.id, x: pl.x, y: pl.y, word: 'KABOOM!!' });
            } else {
              ctx.emitEvent({ kind: 'bonk', x: pl.x, y: pl.y, word: 'CLANG!' });
            }
            break;
          }
        }
      }

      const alive = players.filter((p) => p.alive);
      if (players.length > 1 && alive.length <= 1) {
        ctx.finishNow(alive[0] ? `${alive[0].name} IS TANK CHAMPION!!` : 'MUTUAL BLAST!!');
      }
    },
    getSnapshot() {
      return {
        kind: 'shell-shocked-studio',
        crates,
        shells: shells.map((s) => ({ x: +s.x.toFixed(3), y: +s.y.toFixed(3) })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3), ang: +p.ang.toFixed(2),
          hp: p.hp, alive: p.alive, hits: p.hits,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.alive - a.alive) || (b.hp - a.hp) || (b.elimOrder - a.elimOrder) || (b.hits - a.hits));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} BLASTED THE WAREHOUSE!!` };
    },
  };
}

// 3. COLOR-DROP STUDIO!! (Hexagon Heat / Mushroom Mix-Up)
function createHexDropPanic(ctx) {
  const hexDefs = [
    { id: 0, icon: '🍊', label: 'YUZU', color: '#FFE033', x: 0.5, y: 0.5 },
    { id: 1, icon: '🍣', label: 'SUSHI', color: '#FF5A26', x: 0.5, y: 0.24 },
    { id: 2, icon: '⭐', label: 'STAR', color: '#1DE9E9', x: 0.72, y: 0.37 },
    { id: 3, icon: '⚡', label: 'BOLT', color: '#2EE89E', x: 0.72, y: 0.63 },
    { id: 4, icon: '🎸', label: 'DIVA', color: '#FF2E88', x: 0.5, y: 0.76 },
    { id: 5, icon: '🍜', label: 'RAMEN', color: '#7C4DFF', x: 0.28, y: 0.63 },
    { id: 6, icon: '💣', label: 'BONK', color: '#FF9F1C', x: 0.28, y: 0.37 },
  ];
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: 0.5 + Math.cos(i * 1.1) * 0.14, y: 0.5 + Math.sin(i * 1.1) * 0.14,
    dx: 0, dy: 0, vx: 0, vy: 0, alive: true, elimOrder: 0, shoveCd: 0,
  }));
  let wave = 0;
  let subPhase = 'announce'; // announce | drop | recover
  let phaseTimer = 2.8;
  let safeHex = 0;
  let elimCounter = 0;

  function pickNextWave() {
    wave++;
    safeHex = Math.floor(Math.random() * hexDefs.length);
    subPhase = 'announce';
    phaseTimer = Math.max(1.35, 3.1 - wave * 0.26);
    ctx.emitEvent({ kind: 'reveal', word: `${hexDefs[safeHex].icon} ${hexDefs[safeHex].label}!!` });
  }
  pickNextWave();

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || !pl.alive) return;
      if (act.kind === 'move') {
        pl.dx = clamp(Number(act.dx) || 0, -1, 1);
        pl.dy = clamp(Number(act.dy) || 0, -1, 1);
      } else if (act.kind === 'btn' || act.kind === 'tap') {
        if (pl.shoveCd <= 0) {
          pl.shoveCd = 1.2;
          for (const o of players) {
            if (!o.alive || o.id === pl.id) continue;
            const d = dist(pl.x, pl.y, o.x, o.y);
            if (d < 0.13 && d > 0.001) {
              o.vx += ((o.x - pl.x) / d) * 0.42;
              o.vy += ((o.y - pl.y) / d) * 0.42;
              ctx.emitEvent({ kind: 'bonk', x: o.x, y: o.y, word: 'SHOVE!' });
            }
          }
        }
      }
    },
    tick(dt) {
      phaseTimer -= dt;
      const target = hexDefs[safeHex];
      for (const pl of players) {
        if (!pl.alive) continue;
        pl.shoveCd = Math.max(0, pl.shoveCd - dt);
        if (pl.isBot) {
          const jitter = Math.sin(Date.now() * 0.004 + pl.x * 12) * 0.04;
          const tx = target.x + jitter;
          const ty = target.y - jitter;
          const d = dist(pl.x, pl.y, tx, ty);
          if (d > 0.04) {
            pl.dx = (tx - pl.x) / d;
            pl.dy = (ty - pl.y) / d;
          } else {
            pl.dx = 0; pl.dy = 0;
          }
        }
        pl.vx *= Math.pow(0.84, dt * 20);
        pl.vy *= Math.pow(0.84, dt * 20);
        pl.x = clamp(pl.x + (pl.dx * 0.34 + pl.vx) * dt, 0.12, 0.88);
        pl.y = clamp(pl.y + (pl.dy * 0.34 + pl.vy) * dt, 0.12, 0.88);
      }

      if (phaseTimer <= 0) {
        if (subPhase === 'announce') {
          subPhase = 'drop';
          phaseTimer = 1.35;
          ctx.emitEvent({ kind: 'splash', word: 'DROP!!' });
          for (const pl of players) {
            if (!pl.alive) continue;
            if (dist(pl.x, pl.y, target.x, target.y) > 0.135) {
              pl.alive = false;
              pl.elimOrder = ++elimCounter;
              ctx.recordStat(pl.id, 'disasters', 1);
              ctx.emitEvent({ kind: 'ko', playerId: pl.id, x: pl.x, y: pl.y, word: 'FOAM PIT!!' });
            } else {
              ctx.addPoints(pl.id, 45, '+45 SAFE');
            }
          }
        } else {
          const alive = players.filter((p) => p.alive);
          if ((players.length > 1 && alive.length <= 1) || alive.length === 0 || wave >= 7) {
            ctx.finishNow(alive.length ? 'SURVIVED THE FOAM PIT!!' : 'EVERYBODY DROPPED!!');
            return;
          }
          pickNextWave();
        }
      }
    },
    getSnapshot() {
      return {
        kind: 'hex-drop-panic',
        hexes: hexDefs,
        safeHex,
        subPhase,
        phaseTimer: +Math.max(0, phaseTimer).toFixed(2),
        wave,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3), alive: p.alive,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.alive - a.alive) || (b.elimOrder - a.elimOrder));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} CONQUERED COLOR-DROP!!` };
    },
  };
}

// 4. BILLBOARD STAMPEDE!! (Booksquirm)
function createSafeZoneStampede(ctx) {
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: 0.25 + (i % 4) * 0.16, y: 0.35 + Math.floor(i / 4) * 0.3,
    dx: 0, dy: 0, alive: true, elimOrder: 0,
  }));
  let wave = 0;
  let holes = [];
  let subPhase = 'warn'; // warn | slam
  let timer = 3.2;
  let elimCounter = 0;

  function spawnWave() {
    wave++;
    const holeCount = wave <= 2 ? 3 : wave <= 4 ? 2 : 1;
    const shapes = ['star', 'alpaca', 'sushi'];
    holes = [];
    for (let i = 0; i < holeCount; i++) {
      holes.push({
        x: 0.22 + Math.random() * 0.56,
        y: 0.24 + Math.random() * 0.52,
        r: Math.max(0.085, 0.135 - wave * 0.008),
        shape: shapes[(wave + i) % shapes.length],
      });
    }
    subPhase = 'warn';
    timer = Math.max(1.5, 3.2 - wave * 0.24);
  }
  spawnWave();

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || !pl.alive) return;
      if (act.kind === 'move') {
        pl.dx = clamp(Number(act.dx) || 0, -1, 1);
        pl.dy = clamp(Number(act.dy) || 0, -1, 1);
      }
    },
    tick(dt) {
      timer -= dt;
      for (const pl of players) {
        if (!pl.alive) continue;
        if (pl.isBot && holes.length) {
          const nearest = [...holes].sort((a, b) => dist(pl.x, pl.y, a.x, a.y) - dist(pl.x, pl.y, b.x, b.y))[0];
          const d = dist(pl.x, pl.y, nearest.x, nearest.y);
          if (d > nearest.r * 0.35) {
            pl.dx = (nearest.x - pl.x) / d;
            pl.dy = (nearest.y - pl.y) / d;
          } else { pl.dx = 0; pl.dy = 0; }
        }
        pl.x = clamp(pl.x + pl.dx * 0.36 * dt, 0.08, 0.92);
        pl.y = clamp(pl.y + pl.dy * 0.36 * dt, 0.12, 0.88);
      }
      if (timer <= 0) {
        if (subPhase === 'warn') {
          subPhase = 'slam';
          timer = 1.1;
          ctx.emitEvent({ kind: 'bonk', word: 'SLAM!!' });
          for (const pl of players) {
            if (!pl.alive) continue;
            const safe = holes.some((h) => dist(pl.x, pl.y, h.x, h.y) <= h.r + 0.015);
            if (!safe) {
              pl.alive = false;
              pl.elimOrder = ++elimCounter;
              ctx.recordStat(pl.id, 'disasters', 1);
              ctx.emitEvent({ kind: 'ko', playerId: pl.id, x: pl.x, y: pl.y, word: 'FLATTENED!!' });
            } else {
              ctx.addPoints(pl.id, 50, '+50 SAFE');
            }
          }
        } else {
          const alive = players.filter((p) => p.alive);
          if (wave >= 6 || (players.length > 1 && alive.length <= 1) || alive.length === 0) {
            ctx.finishNow('BILLBOARD STAMPEDE COMPLETE!!');
            return;
          }
          spawnWave();
        }
      }
    },
    getSnapshot() {
      return {
        kind: 'safe-zone-stampede',
        wave,
        subPhase,
        timer: +Math.max(0, timer).toFixed(2),
        holes,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3), alive: p.alive,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.alive - a.alive) || (b.elimOrder - a.elimOrder));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} DODGED EVERY BILLBOARD!!` };
    },
  };
}

// 5. MIKAN SAYS: POSE!! (Shy Guy Says with fake-outs)
function createMikanSays(ctx) {
  const cues = [
    { id: 0, icon: '🎬', label: 'ACTION', color: '#FF5A26' },
    { id: 1, icon: '✂️', label: 'CUT', color: '#1DE9E9' },
    { id: 2, icon: '🌟', label: 'STAR', color: '#FFE033' },
    { id: 3, icon: '🦆', label: 'QUACK', color: '#2EE89E' },
  ];
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    alive: true, pose: -1, elimOrder: 0, correctCount: 0, botReactAt: 0,
  }));
  let round = 0;
  let subPhase = 'tease'; // tease | locked | judge
  let shownCue = 0;
  let isFake = false;
  let timer = 1.4;
  let elimCounter = 0;

  function startRound() {
    round++;
    for (const p of players) p.pose = -1;
    shownCue = Math.floor(Math.random() * 4);
    isFake = round >= 2 && Math.random() < 0.42;
    subPhase = isFake ? 'tease' : 'locked';
    timer = isFake ? 0.85 : Math.max(1.2, 2.35 - round * 0.16);
    for (const p of players) {
      if (p.isBot && p.alive) {
        p.botReactAt = isFake ? 0.55 + Math.random() * 0.6 : 0.35 + Math.random() * (timer * 0.65);
      }
    }
    ctx.emitEvent({ kind: 'pop', word: isFake ? 'WAIT…' : `${cues[shownCue].icon} POSE!!` });
  }
  startRound();

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || !pl.alive || subPhase === 'judge') return;
      if (act.kind === 'btn') {
        const idx = Number(act.id);
        if (idx >= 0 && idx < 4) {
          pl.pose = idx;
          if (subPhase === 'tease') {
            // Fell for fake-out!
            pl.alive = false;
            pl.elimOrder = ++elimCounter;
            ctx.recordStat(pl.id, 'disasters', 1);
            ctx.emitEvent({ kind: 'ko', playerId: pl.id, word: 'FAKE-OUT!!' });
          } else {
            ctx.emitEvent({ kind: 'pop', playerId: pl.id });
          }
        }
      }
    },
    tick(dt) {
      timer -= dt;
      for (const p of players) {
        if (!p.isBot || !p.alive || p.pose !== -1) continue;
        p.botReactAt -= dt;
        if (p.botReactAt <= 0) {
          if (subPhase === 'tease') {
            if (Math.random() < 0.14) {
              p.pose = shownCue;
              p.alive = false;
              p.elimOrder = ++elimCounter;
              ctx.emitEvent({ kind: 'ko', playerId: p.id, word: 'FOOLED!!' });
            } else {
              p.botReactAt = 99;
            }
          } else if (subPhase === 'locked') {
            p.pose = Math.random() < 0.86 ? shownCue : (shownCue + 1) % 4;
          }
        }
      }

      if (timer <= 0) {
        if (subPhase === 'tease') {
          // Real switch!
          shownCue = (shownCue + 1 + Math.floor(Math.random() * 3)) % 4;
          subPhase = 'locked';
          timer = Math.max(1.15, 2.2 - round * 0.15);
          for (const p of players) {
            if (p.isBot && p.alive) p.botReactAt = 0.35 + Math.random() * (timer * 0.65);
          }
          ctx.emitEvent({ kind: 'reveal', word: `REAL CUE: ${cues[shownCue].icon}!!` });
        } else if (subPhase === 'locked') {
          subPhase = 'judge';
          timer = 1.1;
          for (const p of players) {
            if (!p.alive) continue;
            if (p.pose !== shownCue) {
              p.alive = false;
              p.elimOrder = ++elimCounter;
              ctx.recordStat(p.id, 'disasters', 1);
              ctx.emitEvent({ kind: 'ko', playerId: p.id, word: 'DROPPED!!' });
            } else {
              p.correctCount++;
              ctx.addPoints(p.id, 60, '+60 POSE');
              ctx.recordStat(p.id, 'fastHits', 1);
            }
          }
        } else {
          const alive = players.filter((p) => p.alive);
          if (round >= 7 || (players.length > 1 && alive.length <= 1) || alive.length === 0) {
            ctx.finishNow('MIKAN SAYS: THAT’S A WRAP!!');
            return;
          }
          startRound();
        }
      }
    },
    getSnapshot() {
      return {
        kind: 'mikan-says',
        cues,
        round,
        subPhase,
        shownCue,
        timer: +Math.max(0, timer).toFixed(2),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, alive: p.alive, pose: p.pose, correctCount: p.correctCount,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.alive - a.alive) || (b.correctCount - a.correctCount) || (b.elimOrder - a.elimOrder));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} NAILED EVERY POSE!!` };
    },
  };
}

// 6. PUSHY PIGEONS!! (Pushy Penguins rooftop stampede)
function createPushyPigeons(ctx) {
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: 0.36 + (i % 2) * 0.14, y: 0.16 + (i / Math.max(1, ctx.players.length)) * 0.68,
    dx: 0, dy: 0, alive: true, elimOrder: 0, survivedSec: 0,
  }));
  const pigeons = [];
  let spawnT = 0.5;
  let elimCounter = 0;

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || !pl.alive) return;
      if (act.kind === 'move') {
        pl.dx = clamp(Number(act.dx) || 0, -1, 1);
        pl.dy = clamp(Number(act.dy) || 0, -1, 1);
      }
    },
    tick(dt, elapsed) {
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnT = Math.max(0.24, 0.72 - elapsed * 0.014);
        const chonky = Math.random() < 0.25;
        pigeons.push({
          x: 1.06,
          y: 0.12 + Math.random() * 0.76,
          vx: -(0.32 + Math.random() * 0.22 + elapsed * 0.005),
          r: chonky ? 0.072 : 0.044,
          chonky,
        });
      }

      for (let i = pigeons.length - 1; i >= 0; i--) {
        const g = pigeons[i];
        g.x += g.vx * dt;
        if (g.x < -0.1) pigeons.splice(i, 1);
      }

      for (const pl of players) {
        if (!pl.alive) continue;
        pl.survivedSec += dt;
        if (pl.isBot) {
          let avoidY = 0;
          let avoidX = 0.55 - pl.x;
          for (const pg of pigeons) {
            if (pg.x > pl.x - 0.04 && pg.x - pl.x < 0.32 && Math.abs(pg.y - pl.y) < pg.r + 0.09) {
              avoidY += pl.y >= pg.y ? 1.5 : -1.5;
            }
          }
          pl.dx = clamp(avoidX * 2, -1, 1);
          pl.dy = clamp(avoidY || (0.5 - pl.y) * 0.6, -1, 1);
        }
        pl.x = clamp(pl.x + pl.dx * 0.3 * dt, 0.02, 0.88);
        pl.y = clamp(pl.y + pl.dy * 0.38 * dt, 0.08, 0.92);

        for (const pg of pigeons) {
          if (dist(pl.x, pl.y, pg.x, pg.y) < pg.r + 0.036) {
            pl.x -= (pg.chonky ? 0.45 : 0.3) * dt;
            if (Math.random() < 0.25) ctx.emitEvent({ kind: 'bonk', x: pl.x, y: pl.y, word: 'COO!!' });
          }
        }
        if (pl.x <= 0.045) {
          pl.alive = false;
          pl.elimOrder = ++elimCounter;
          ctx.recordStat(pl.id, 'disasters', 1);
          ctx.emitEvent({ kind: 'ko', playerId: pl.id, x: pl.x, y: pl.y, word: 'SHOVED OFF!!' });
        }
      }

      const alive = players.filter((p) => p.alive);
      if (players.length > 1 && alive.length <= 1) {
        ctx.finishNow(alive[0] ? `${alive[0].name} OUTLASTED THE FLOCK!!` : 'PIGEON APOCALYPSE!!');
      } else if (players.length === 1 && alive.length === 0) {
        ctx.finishNow('SHOVED OFF THE ROOF!!');
      }
    },
    getSnapshot() {
      return {
        kind: 'pushy-pigeons',
        pigeons: pigeons.map((g) => ({ x: +g.x.toFixed(3), y: +g.y.toFixed(3), r: g.r, chonky: g.chonky })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), y: +p.y.toFixed(3), alive: p.alive,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.alive - a.alive) || (b.survivedSec - a.survivedSec));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} SURVIVED THE PIGEONS!!` };
    },
  };
}

// 7. HOT LASER JUMP!! (Hot Rope Jump with tempo feints & REVERSE!!)
function createHotRopeLaser(ctx) {
  const n = ctx.players.length;
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    angle: (i / Math.max(1, n)) * Math.PI * 2,
    z: 0, vz: 0, alive: true, jumps: 0, elimOrder: 0,
  }));
  let beamAngle = -Math.PI / 2;
  let dir = 1;
  let speed = 1.65;
  let reverseFlash = 0;
  let nextTwistAt = 8;
  let elimCounter = 0;

  function doJump(pl) {
    if (!pl.alive || pl.z > 0.02) return;
    pl.vz = 2.6;
    ctx.emitEvent({ kind: 'jump', playerId: pl.id });
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (pl && (act.kind === 'btn' || act.kind === 'tap')) doJump(pl);
    },
    tick(dt, elapsed) {
      reverseFlash = Math.max(0, reverseFlash - dt);
      if (elapsed >= nextTwistAt) {
        nextTwistAt += 6.5 + Math.random() * 4;
        if (Math.random() < 0.55) {
          dir *= -1;
          reverseFlash = 1.2;
          ctx.emitEvent({ kind: 'reveal', word: 'REVERSE!! 🔄' });
        } else {
          speed = Math.min(4.2, speed + 0.55);
          ctx.emitEvent({ kind: 'reveal', word: 'TURBO LASER!! ⚡' });
        }
      }
      const curSpeed = (speed + elapsed * 0.045) * (reverseFlash > 0.6 ? 0.35 : 1);
      const prevAngle = beamAngle;
      beamAngle = (beamAngle + dir * curSpeed * dt + Math.PI * 20) % (Math.PI * 2);

      for (const pl of players) {
        if (!pl.alive) continue;
        // Angular distance to beam
        let diff = ((pl.angle - beamAngle) * dir + Math.PI * 4) % (Math.PI * 2);
        if (pl.isBot && pl.z <= 0.01 && diff < 0.55 && diff > 0.08) {
          if (Math.random() < 0.88 - elapsed * 0.008) doJump(pl);
        }
        if (pl.z > 0 || pl.vz !== 0) {
          pl.z += pl.vz * dt;
          pl.vz -= 8.4 * dt;
          if (pl.z <= 0) { pl.z = 0; pl.vz = 0; }
        }
        // Check sweep crossing
        const dPrev = Math.abs(Math.atan2(Math.sin(pl.angle - prevAngle), Math.cos(pl.angle - prevAngle)));
        const dNow = Math.abs(Math.atan2(Math.sin(pl.angle - beamAngle), Math.cos(pl.angle - beamAngle)));
        if (dNow < 0.14 && dPrev >= 0.06) {
          if (pl.z > 0.16) {
            pl.jumps++;
            ctx.addPoints(pl.id, 30, '+30 LEAP');
          } else {
            pl.alive = false;
            pl.elimOrder = ++elimCounter;
            ctx.recordStat(pl.id, 'disasters', 1);
            ctx.emitEvent({ kind: 'ko', playerId: pl.id, word: 'ZAPPED!!' });
          }
        }
      }

      const alive = players.filter((p) => p.alive);
      if (players.length > 1 && alive.length <= 1) {
        ctx.finishNow(alive[0] ? `${alive[0].name} MASTERED THE LASER!!` : 'LASER WIPEOUT!!');
      } else if (players.length === 1 && alive.length === 0) {
        ctx.finishNow('ZAPPED BY THE LASER!!');
      }
    },
    getSnapshot() {
      return {
        kind: 'hot-rope-laser',
        beamAngle: +beamAngle.toFixed(3),
        dir,
        reverseFlash: reverseFlash > 0,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          angle: +p.angle.toFixed(3), z: +p.z.toFixed(3), alive: p.alive, jumps: p.jumps,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.alive - a.alive) || (b.jumps - a.jumps) || (b.elimOrder - a.elimOrder));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} JUMPED THE FIRE!!` };
    },
  };
}

// 8. DON'T LOOK LIVE!! (Look Away — 1-vs-All camera direction mind-game)
function createLookAwayCamera(ctx) {
  const dirs = ['up', 'down', 'left', 'right'];
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    dir: 'up', caughtCount: 0, catches: 0, alive: true,
  }));
  let round = 0;
  let camIdx = 0;
  let subPhase = 'pick'; // pick | snap
  let timer = 3.2;

  function nextRound() {
    round++;
    camIdx = (round - 1) % players.length;
    subPhase = 'pick';
    timer = 3.2;
    for (const p of players) p.dir = dirs[Math.floor(Math.random() * 4)];
  }
  nextRound();

  return {
    onAction(pid, act) {
      if (subPhase !== 'pick') return;
      const pl = players.find((p) => p.id === pid);
      if (pl && dirs.includes(act.id)) {
        pl.dir = act.id;
        ctx.emitEvent({ kind: 'pop', playerId: pl.id });
      }
    },
    tick(dt) {
      timer -= dt;
      if (timer <= 0) {
        if (subPhase === 'pick') {
          subPhase = 'snap';
          timer = 2.0;
          const cam = players[camIdx];
          ctx.emitEvent({ kind: 'shutter', word: `SNAP!! ${cam.dir.toUpperCase()}!` });
          for (const p of players) {
            if (p.id === cam.id) continue;
            if (p.dir === cam.dir) {
              p.caughtCount++;
              cam.catches++;
              ctx.addPoints(cam.id, 100, '+100 CAUGHT');
              ctx.recordStat(cam.id, 'kos', 1);
              ctx.recordStat(p.id, 'disasters', 1);
            } else {
              ctx.addPoints(p.id, 85, '+85 DODGED');
            }
          }
        } else {
          if (round >= Math.min(6, Math.max(4, players.length))) {
            ctx.finishNow('CAMERAS OFF!!');
            return;
          }
          nextRound();
        }
      }
    },
    getSnapshot(forPlayerId) {
      const cam = players[camIdx];
      return {
        kind: 'look-away-camera',
        round,
        subPhase,
        timer: +Math.max(0, timer).toFixed(2),
        cameraPlayerId: cam?.id,
        cameraDir: subPhase === 'snap' ? cam?.dir : (forPlayerId === cam?.id ? cam?.dir : null),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          dir: subPhase === 'snap' || forPlayerId === p.id ? p.dir : null,
          caught: subPhase === 'snap' && p.id !== cam?.id && p.dir === cam?.dir,
          catches: p.catches,
          caughtCount: p.caughtCount,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.catches - a.catches) - (b.caughtCount - a.caughtCount));
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} DODGED THE SPOTLIGHT!!` };
    },
  };
}

// 9. GRANDMA'S COOKIE VAULT!! (Sneak 'n' Snore)
function createSneakNSnore(ctx) {
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    x: 0.08, lane: i, sneaking: false, caught: false, finished: false, finishOrder: 0,
  }));
  let finishCounter = 0;
  let olgaState = 'sleep'; // sleep | twitch | awake
  let olgaTimer = 2.4;

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || pl.caught || pl.finished) return;
      if (act.kind === 'hold') pl.sneaking = Boolean(act.down);
      else if (act.kind === 'move') pl.sneaking = (Number(act.dx) || 0) > 0.15;
    },
    tick(dt) {
      olgaTimer -= dt;
      if (olgaTimer <= 0) {
        if (olgaState === 'sleep') {
          olgaState = 'twitch';
          olgaTimer = 0.65;
          ctx.emitEvent({ kind: 'pop', word: 'Zzz… HM?!' });
        } else if (olgaState === 'twitch') {
          if (Math.random() < 0.28) {
            olgaState = 'sleep';
            olgaTimer = 1.6 + Math.random() * 1.4;
          } else {
            olgaState = 'awake';
            olgaTimer = 1.35 + Math.random() * 0.7;
            ctx.emitEvent({ kind: 'bonk', word: 'OLGA SEES YOU!! 👀' });
          }
        } else {
          olgaState = 'sleep';
          olgaTimer = 1.8 + Math.random() * 1.8;
        }
      }

      for (const pl of players) {
        if (pl.caught || pl.finished) continue;
        if (pl.isBot) {
          if (olgaState === 'sleep') pl.sneaking = true;
          else if (olgaState === 'twitch') pl.sneaking = Math.random() < 0.15;
          else pl.sneaking = Math.random() < 0.03;
        }
        if (pl.sneaking) {
          if (olgaState === 'awake') {
            pl.caught = true;
            pl.sneaking = false;
            ctx.recordStat(pl.id, 'disasters', 1);
            ctx.emitEvent({ kind: 'ko', playerId: pl.id, word: 'BUSTED!! 🍪' });
          } else {
            pl.x += 0.145 * dt;
            if (pl.x >= 0.86) {
              pl.finished = true;
              pl.sneaking = false;
              pl.finishOrder = ++finishCounter;
              ctx.addPoints(pl.id, 150, '+150 COOKIE!');
              ctx.emitEvent({ kind: 'reveal', playerId: pl.id, word: 'COOKIE SNAGGED!!' });
            }
          }
        }
      }

      const active = players.filter((p) => !p.caught && !p.finished);
      if (active.length === 0) ctx.finishNow('COOKIE VAULT CLOSED!!');
    },
    getSnapshot() {
      return {
        kind: 'sneak-n-snore-olga',
        olgaState,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: +p.x.toFixed(3), lane: p.lane, sneaking: p.sneaking, caught: p.caught, finished: p.finished,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => {
        if (a.finished !== b.finished) return a.finished ? -1 : 1;
        if (a.finished && b.finished) return a.finishOrder - b.finishOrder;
        if (a.caught !== b.caught) return a.caught ? 1 : -1;
        return b.x - a.x;
      });
      return { winners: awardPlacementPoints(ctx, ranked.map((p) => p.id)), headline: `${ranked[0]?.name || 'STAR'} RAIDED THE COOKIE VAULT!!` };
    },
  };
}

module.exports = {
  'bumper-studio': createBumperStudio,
  'shell-shocked-studio': createShellShocked,
  'hex-drop-panic': createHexDropPanic,
  'safe-zone-stampede': createSafeZoneStampede,
  'mikan-says': createMikanSays,
  'pushy-pigeons': createPushyPigeons,
  'hot-rope-laser': createHotRopeLaser,
  'look-away-camera': createLookAwayCamera,
  'sneak-n-snore-olga': createSneakNSnore,
};
