'use strict';

/**
 * BONK TV!! v4.2 — SUPER BONK PARTY!! Phone-Native Reimagined Games (Part 2: 8 Tactile Action Bangers)
 *   10. snowball-ramen     — MEATBALL BOWL!! (Hold & pull back to grow & bowl giant ramen meatballs!)
 *   11. bomb-roulette      — SNEEZE-CANNON ROULETTE!! (Tap live colored cables directly on Alfonso's cannon!)
 *   12. conveyor-heist     — SUSHI BELT SNATCH!! (Tap any moving dish on 3 belts to extend stretchy grabber arm!)
 *   13. trace-star         — NEON SCRATCH-OFF!! (Direct finger drag through glowing Channel 88 neon sign nodes!)
 *   14. beanstalk-bounce   — TOWER HOP RUSH!! (Tap Left/Mid/Right lanes directly to rocket up spring tower!)
 *   15. face-warp-live     — FACE WARP LIVE!! (Portrait-friendly rubber Alfonso pins + 4-way cursed gallery!)
 *   16. slaparazzi-live    — SLAPARAZZI LIVE!! (Tap-to-zip + swipe/tap rivals to slap + 4 freeze-frame Polaroids!)
 *   17. paint-studio-splat — PAINT BALLOON BLITZ!! (Tap anywhere on floor to lob parabolic paint balloons & pop barrels!)
 */

const { createBotBrain } = require('../partyBotAI');

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }

const TEAM_COLORS = ['#FF5A26', '#1DE9E9', '#FF2E88', '#2EE89E'];

// =============================================================================
// 10. SNOWBALL BOWL!! (Alpine Summit — Hold & Pull to Grow & Bowl Giant Snowballs + Yeti Pins + Avalanche!)
// =============================================================================
function createSnowballRamen(ctx) {
  let radius = 0.43;
  let elapsed = 0;
  let nextBallId = 1;
  const balls = [];

  // 3 Cheerful Yeti Bowling Pins on the summit (+90 YETI STRIKE!!, respawn after 7s)
  const pins = [
    { id: 'pin_0', angle: 0.4, dist: 0.14, x: 0.5 + Math.cos(0.4) * 0.14, y: 0.5 + Math.sin(0.4) * 0.14, up: true, respawnT: 0 },
    { id: 'pin_1', angle: 2.5, dist: 0.16, x: 0.5 + Math.cos(2.5) * 0.16, y: 0.5 + Math.sin(2.5) * 0.16, up: true, respawnT: 0 },
    { id: 'pin_2', angle: 4.6, dist: 0.15, x: 0.5 + Math.cos(4.6) * 0.15, y: 0.5 + Math.sin(4.6) * 0.15, up: true, respawnT: 0 },
  ];

  // Final-12s Rolling Avalanche Boulder hazard
  let avalancheCd = 18.0;
  let avalancheWarn = 0;
  let boulder = null; // { x, y, vx, vy, r }

  const players = ctx.players.map((p, i) => {
    const a = (i / Math.max(1, ctx.players.length)) * Math.PI * 2 + 0.35;
    return {
      id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
      color: TEAM_COLORS[i % TEAM_COLORS.length],
      brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
      x: 0.5 + Math.cos(a) * 0.25,
      y: 0.5 + Math.sin(a) * 0.25,
      vx: 0, vy: 0,
      tx: 0.5 + Math.cos(a) * 0.25,
      ty: 0.5 + Math.sin(a) * 0.25,
      hopT: 0, hopZ: 0,
      ang: a + Math.PI,
      charging: false,
      charge: 0, // 0..1 growing snowball size!
      alive: true,
      fallT: 0,
      stun: 0,
      lastHitBy: null,
      score: 0,
      kos: 0,
      fireCd: 0,
    };
  });

  function bowlSnowball(p, dx, dy, power = 0.8) {
    if (!p || !p.alive || p.stun > 0 || p.fireCd > 0) return;
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const len = Math.hypot(dx, dy);
    if (!Number.isFinite(len) || len < 0.05) return;
    const ux = dx / len;
    const uy = dy / len;
    p.ang = Math.atan2(uy, ux);
    const safePower = Number.isFinite(power) ? clamp(power, 0.1, 1.0) : 0.5;
    const sz = clamp(Math.max(p.charge, Math.min(0.45, safePower * 0.45)), 0.25, 1.0);
    p.charging = false;
    p.charge = 0;
    p.fireCd = 0.52;
    const spd = 0.54 + sz * 0.42;
    balls.push({
      id: `sb_${nextBallId++}`,
      ownerId: p.id,
      color: p.color,
      x: p.x + ux * (0.045 + sz * 0.03),
      y: p.y + uy * (0.045 + sz * 0.03),
      vx: ux * spd,
      vy: uy * spd,
      r: 0.034 + sz * 0.044,
      power: sz,
      life: 2.6,
    });
    // Slight comic recoil!
    p.vx -= ux * 0.08 * sz;
    p.vy -= uy * 0.08 * sz;
    ctx.emitEvent({ kind: 'cannon', x: p.x, y: p.y, word: sz > 0.78 ? 'MEGA SNOWBALL!! ⛄' : '' });
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || !p.alive) return;
      if (a.kind === 'charge') {
        p.charging = Boolean(a.down);
        if (!p.charging) p.charge = 0;
      } else if (a.kind === 'aim') {
        const adx = Number.isFinite(Number(a.dx)) ? Number(a.dx) : 0;
        const ady = Number.isFinite(Number(a.dy)) ? Number(a.dy) : 0;
        const len = Math.hypot(adx, ady);
        if (len > 0.1) p.ang = Math.atan2(ady, adx);
        p.charging = true;
      } else if (a.kind === 'launch') {
        const rawDx = Number(a.dx);
        const rawDy = Number(a.dy);
        const hasVec = Number.isFinite(rawDx) && Number.isFinite(rawDy) && (rawDx !== 0 || rawDy !== 0);
        const ldx = hasVec ? rawDx : Math.cos(p.ang);
        const ldy = hasVec ? rawDy : Math.sin(p.ang);
        const pwr = Number.isFinite(Number(a.power)) ? Number(a.power) : 0.8;
        bowlSnowball(p, ldx, ldy, pwr);
      } else if (a.kind === 'tap') {
        p.charging = false;
        p.charge = 0;
        const gx = clamp(Number.isFinite(Number(a.x)) ? Number(a.x) : 0.5, 0.12, 0.88);
        const gy = clamp(Number.isFinite(Number(a.y)) ? Number(a.y) : 0.5, 0.12, 0.88);
        const d = dist(p.x, p.y, gx, gy);
        if (d > 0.02) {
          const step = Math.min(d, 0.24);
          p.tx = p.x + ((gx - p.x) / d) * step;
          p.ty = p.y + ((gy - p.y) / d) * step;
          p.hopT = 0.22;
          ctx.emitEvent({ kind: 'jump', x: p.x, y: p.y });
        }
      } else if (a.kind === 'move' && (a.dx || a.dy)) {
        const mdx = Number.isFinite(Number(a.dx)) ? clamp(Number(a.dx), -1, 1) : 0;
        const mdy = Number.isFinite(Number(a.dy)) ? clamp(Number(a.dy), -1, 1) : 0;
        p.vx += mdx * 0.04;
        p.vy += mdy * 0.04;
      }
    },

    tick(dt) {
      elapsed += dt;
      radius = Math.max(0.26, radius - dt * 0.0045);

      // Respawn knocked Yeti Bowling Pins inside current summit radius
      for (const pin of pins) {
        if (!pin.up) {
          pin.respawnT -= dt;
          if (pin.respawnT <= 0) {
            pin.angle += 1.1;
            const rr = Math.min(pin.dist, radius * 0.58);
            pin.x = 0.5 + Math.cos(pin.angle) * rr;
            pin.y = 0.5 + Math.sin(pin.angle) * rr;
            pin.up = true;
          }
        }
      }

      // Final-12s Rolling Avalanche Boulder!
      if (!boulder) {
        avalancheCd -= dt;
        if (avalancheCd <= 1.2 && avalancheCd > 0 && avalancheWarn <= 0) {
          avalancheWarn = 1.2;
          ctx.emitEvent({ kind: 'buzzer', x: 0.5, y: 0.15, word: '⚠️ AVALANCHE INCOMING!! 🏔️' });
        }
        avalancheWarn = Math.max(0, avalancheWarn - dt);
        if (avalancheCd <= 0) {
          const fromLeft = Math.random() < 0.5;
          const laneY = 0.38 + Math.random() * 0.24;
          boulder = {
            x: fromLeft ? 0.02 : 0.98,
            y: laneY,
            vx: fromLeft ? 0.42 : -0.42,
            vy: (Math.random() - 0.5) * 0.08,
            r: 0.082,
          };
          avalancheCd = 5.5;
        }
      } else {
        boulder.x += boulder.vx * dt;
        boulder.y += boulder.vy * dt;
        for (const p of players) {
          if (!p.alive || p.hopZ > 0.06) continue;
          if (dist(boulder.x, boulder.y, p.x, p.y) < boulder.r + 0.048) {
            const ang = Math.atan2(p.y - boulder.y, p.x - boulder.x);
            p.vx += Math.cos(ang) * 0.78 + boulder.vx * 0.7;
            p.vy += Math.sin(ang) * 0.78 + boulder.vy * 0.7;
            p.stun = 0.38;
            ctx.emitEvent({ kind: 'slap', x: p.x, y: p.y, word: 'AVALANCHE BONK!! 🏔️' });
          }
        }
        if (boulder.x < -0.14 || boulder.x > 1.14 || boulder.y < -0.14 || boulder.y > 1.14) {
          boulder = null;
        }
      }

      for (const p of players) {
        if (!p.alive) {
          if (p.fallT < 1.2) p.fallT += dt * 1.4;
          continue;
        }
        p.fireCd = Math.max(0, (p.fireCd || 0) - dt);
        p.stun = Math.max(0, p.stun - dt);
        if (p.charging) {
          p.charge = Math.min(1, p.charge + dt * 0.92);
        }
        if (p.hopT > 0) {
          p.hopT = Math.max(0, p.hopT - dt);
          p.x += (p.tx - p.x) * Math.min(1, dt * 14);
          p.y += (p.ty - p.y) * Math.min(1, dt * 14);
          p.hopZ = Math.sin((1 - p.hopT / 0.22) * Math.PI) * 0.10;
        } else {
          p.hopZ = 0;
        }

        // Alpine snow-cap slide physics
        const damp = Math.pow(0.955, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Bot brain: roll & bowl snowballs at rivals or Yeti pins
        if (p.isBot && p.brain) {
          const dC = dist(p.x, p.y, 0.5, 0.5);
          if (dC > radius * 0.72) {
            const ang = Math.atan2(0.5 - p.y, 0.5 - p.x);
            p.vx += Math.cos(ang) * 0.45 * dt;
            p.vy += Math.sin(ang) * 0.45 * dt;
          } else if (p.brain.shouldThink(dt, 1.35)) {
            if (!p.charging) {
              p.charging = true;
            } else {
              const foes = players.filter((o) => o.alive && o.id !== p.id);
              const tgt = foes[Math.floor(Math.random() * foes.length)];
              if (tgt) {
                const a = Math.atan2(tgt.y - p.y, tgt.x - p.x) + (Math.random() - 0.5) * p.brain.aimJitter * 1.3;
                bowlSnowball(p, Math.cos(a), Math.sin(a), Math.max(0.45, p.charge));
              }
            }
          }
        }

        // Tumbled off the Alpine cliff!
        if (dist(p.x, p.y, 0.5, 0.5) > radius + 0.03) {
          p.alive = false;
          p.fallT = 0.01;
          ctx.recordStat(p.id, 'disasters', 1);
          if (p.lastHitBy) {
            const k = players.find((x) => x.id === p.lastHitBy);
            if (k) {
              k.kos += 1;
              k.score += 150;
              ctx.addPoints(k.id, 150, 'Snowball Strike!');
              ctx.recordStat(k.id, 'kos', 1);
            }
          }
          ctx.emitEvent({ kind: 'ko', x: p.x, y: p.y, word: `${p.name.slice(0, 7)} CLIFF FALL!! 🏔️` });
        }
      }

      // Move giant rolling snowballs & check Yeti pins + collisions!
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        b.life -= dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.r = Math.min(0.095, b.r + dt * 0.012); // Grows as it rolls!

        if (b.life <= 0 || dist(b.x, b.y, 0.5, 0.5) > 0.65) {
          balls.splice(i, 1);
          continue;
        }

        // Yeti Bowling Pins — snowballs plow right through for +90 YETI STRIKE!!
        for (const pin of pins) {
          if (pin.up && dist(b.x, b.y, pin.x, pin.y) < b.r + 0.038) {
            pin.up = false;
            pin.respawnT = 6.5;
            const shooter = players.find((x) => x.id === b.ownerId);
            if (shooter) {
              shooter.score += 90;
              ctx.addPoints(shooter.id, 90, 'Yeti Pin Strike!');
            }
            ctx.emitEvent({ kind: 'reveal', x: pin.x, y: pin.y, word: 'YETI STRIKE +90!! 🎳' });
          }
        }

        // Snowball vs Snowball: bigger crushes smaller!
        let crushed = false;
        for (let j = i - 1; j >= 0; j--) {
          const o = balls[j];
          if (dist(b.x, b.y, o.x, o.y) < b.r + o.r) {
            if (b.r > o.r + 0.012) {
              balls.splice(j, 1);
              i--;
              ctx.emitEvent({ kind: 'bonk', x: b.x, y: b.y, word: 'CRUSHED!! 💥' });
            } else if (o.r > b.r + 0.012) {
              balls.splice(i, 1);
              crushed = true;
              ctx.emitEvent({ kind: 'bonk', x: o.x, y: o.y, word: 'CRUSHED!! 💥' });
              break;
            } else {
              const tmpX = b.vx; const tmpY = b.vy;
              b.vx = -o.vx; b.vy = -o.vy;
              o.vx = -tmpX; o.vy = -tmpY;
            }
          }
        }
        if (crushed) continue;

        for (const p of players) {
          if (!p.alive || p.id === b.ownerId || p.hopZ > 0.05) continue;
          if (dist(b.x, b.y, p.x, p.y) < b.r + 0.052) {
            const spd = Math.hypot(b.vx, b.vy) || 0.6;
            const knock = 0.58 + b.power * 0.65;
            p.vx += (b.vx / spd) * knock;
            p.vy += (b.vy / spd) * knock;
            p.stun = 0.3;
            p.lastHitBy = b.ownerId;
            const shooter = players.find((x) => x.id === b.ownerId);
            if (shooter) {
              shooter.score += 65;
              ctx.addPoints(shooter.id, 65, 'Snowball Bowl!');
              ctx.recordStat(shooter.id, 'fastHits', 1);
            }
            ctx.emitEvent({ kind: 'slap', x: p.x, y: p.y, word: b.power > 0.72 ? 'STRIKE!! 🎳' : 'SNOW-BONK!! ⛄' });
            balls.splice(i, 1);
            break;
          }
        }
      }

      const alive = players.filter((p) => p.alive);
      if (alive.length <= 1 && players.length > 1) {
        if (alive[0]) {
          alive[0].score += 180;
          ctx.addPoints(alive[0].id, 180, 'Alpine Summit King!');
          ctx.recordStat(alive[0].id, 'survivals', 1);
        }
        ctx.finishNow(alive[0] ? `${alive[0].name} BOWLED EVERYONE OFF THE SUMMIT!!` : 'ALPINE AVALANCHE!!');
      }
    },

    getSnapshot() {
      return {
        kind: 'snowball-ramen',
        radius,
        avalancheWarn: avalancheWarn > 0,
        boulder: boulder ? { x: boulder.x, y: boulder.y, r: boulder.r } : null,
        pins: pins.filter((pn) => pn.up).map((pn) => ({ id: pn.id, x: pn.x, y: pn.y })),
        balls: balls.map((b) => ({ id: b.id, x: b.x, y: b.y, r: b.r, color: b.color })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          x: p.x, y: p.y, hopZ: p.hopZ, ang: p.ang, charge: p.charge,
          alive: p.alive, fallT: p.fallT, stun: p.stun > 0, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} IS THE SNOWBALL BOWL CHAMP!!` : 'ALPINE SUMMIT CHAOS!!',
      };
    },
  };
}

// =============================================================================
// 11. PASS THE HOT BOMB!! (Live 4-Player Hot-Potato Bomb Tag in Sunny Carnival Plaza!)
// =============================================================================
function createBombRoulette(ctx) {
  const BUMPERS = [
    { x: 0.30, y: 0.32, r: 0.065 },
    { x: 0.70, y: 0.32, r: 0.065 },
    { x: 0.30, y: 0.68, r: 0.065 },
    { x: 0.70, y: 0.68, r: 0.065 },
  ];
  const spawns = [
    { x: 0.16, y: 0.18 }, { x: 0.84, y: 0.18 },
    { x: 0.16, y: 0.82 }, { x: 0.84, y: 0.82 },
  ];

  let roundNum = 1;
  let subPhase = 'tag'; // tag | boom
  let fuse = 7.5;
  let maxFuse = 7.5;
  let boomTimer = 0;
  let holderId = null;
  let lastPasserId = null;
  let noReturnT = 0;
  let passImmunity = 0;
  let passCount = 0;
  let fuseTickAcc = 0;

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    x: spawns[i % spawns.length].x,
    y: spawns[i % spawns.length].y,
    tx: spawns[i % spawns.length].x,
    ty: spawns[i % spawns.length].y,
    vx: 0, vy: 0,
    hasTarget: false,
    dx: 0, dy: 0,
    alive: true,
    blownUp: false,
    stun: 0,
    score: 0,
  }));

  function startBombRound() {
    const alive = players.filter((p) => p.alive);
    if (alive.length <= 1 && players.length > 1) {
      if (alive[0]) {
        alive[0].score += 220;
        ctx.addPoints(alive[0].id, 220, 'Bomb Tag Champ!');
        ctx.recordStat(alive[0].id, 'survivals', 1);
      }
      ctx.finishNow(alive[0] ? `${alive[0].name} SURVIVED THE HOT BOMB!!` : 'PEPPER BLAST!!');
      return;
    }
    subPhase = 'tag';
    maxFuse = Math.max(5.5, 8.2 - (roundNum - 1) * 0.9);
    fuse = maxFuse;
    fuseTickAcc = 0;
    passImmunity = 0.6;
    lastPasserId = null;
    noReturnT = 0;
    passCount = 0;
    alive.forEach((p, idx) => {
      p.x = spawns[idx % spawns.length].x;
      p.y = spawns[idx % spawns.length].y;
      p.vx = 0; p.vy = 0;
      p.hasTarget = false;
      p.stun = 0;
      p.blownUp = false;
    });
    holderId = alive[Math.floor(Math.random() * alive.length)].id;
    const h = players.find((x) => x.id === holderId);
    ctx.emitEvent({ kind: 'pop', x: h?.x ?? 0.5, y: h?.y ?? 0.5, word: `💣 ${h?.name.slice(0, 7)} HAS THE BOMB!!` });
  }

  function passBombTo(from, to) {
    if (!from || !to || !to.alive || passImmunity > 0 || holderId !== from.id) return;
    // Prevent instant 1-frame ping-pong back to previous passer when 3+ players are alive!
    const aliveCount = players.filter((x) => x.alive).length;
    if (aliveCount >= 3 && noReturnT > 0 && to.id === lastPasserId) return;
    lastPasserId = from.id;
    noReturnT = 0.95;
    holderId = to.id;
    passImmunity = 0.55;
    passCount += 1;
    const ang = Math.atan2(to.y - from.y, to.x - from.x);
    to.vx += Math.cos(ang) * 0.35;
    to.vy += Math.sin(ang) * 0.35;
    to.stun = 0.22;
    from.score += 35;
    ctx.addPoints(from.id, 35, 'Hot Pass!');
    ctx.recordStat(from.id, 'fastHits', 1);
    ctx.emitEvent({ kind: 'slap', x: to.x, y: to.y, word: '💣 HOT POTATO!!' });
  }

  startBombRound();

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || !p.alive || subPhase !== 'tag') return;
      if (a.kind === 'tap') {
        const tx = clamp(Number(a.x) || 0.5, 0.08, 0.92);
        const ty = clamp(Number(a.y) || 0.5, 0.08, 0.92);
        if (holderId === p.id && passImmunity <= 0) {
          const rival = players.find((o) => o.alive && o.id !== p.id && dist(o.x, o.y, tx, ty) < 0.12 && dist(p.x, p.y, o.x, o.y) < 0.25);
          if (rival) {
            passBombTo(p, rival);
            return;
          }
        }
        p.tx = tx; p.ty = ty; p.hasTarget = true;
      } else if (a.kind === 'swipe') {
        const rawDx = Number(a.dx);
        const rawDy = Number(a.dy);
        let sdx = Number.isFinite(rawDx) ? rawDx : 0;
        let sdy = Number.isFinite(rawDy) ? rawDy : 0;
        const len = Math.hypot(sdx, sdy);
        if (len > 0.01) { sdx /= len; sdy /= len; } else { sdx = 1; sdy = 0; }
        p.vx += sdx * 0.58;
        p.vy += sdy * 0.58;
        if (holderId === p.id && passImmunity <= 0) {
          const rival = players.find((o) => o.alive && o.id !== p.id && dist(p.x, p.y, o.x, o.y) < 0.22);
          if (rival) passBombTo(p, rival);
        }
      } else if (a.kind === 'move') {
        p.dx = clamp(Number.isFinite(Number(a.dx)) ? Number(a.dx) : 0, -1, 1);
        p.dy = clamp(Number.isFinite(Number(a.dy)) ? Number(a.dy) : 0, -1, 1);
        p.hasTarget = false;
      }
    },

    tick(dt) {
      if (subPhase === 'boom') {
        boomTimer -= dt;
        if (boomTimer <= 0) {
          roundNum += 1;
          startBombRound();
        }
        return;
      }

      passImmunity = Math.max(0, passImmunity - dt);
      noReturnT = Math.max(0, noReturnT - dt);
      fuse -= dt * (1 + Math.min(0.45, passCount * 0.05));
      if (fuse > 0 && fuse <= 2.4) {
        fuseTickAcc += dt;
        const interval = fuse <= 1.0 ? 0.22 : 0.42;
        if (fuseTickAcc >= interval) {
          fuseTickAcc = 0;
          ctx.emitEvent({ kind: 'fuse' });
        }
      }

      const holder = players.find((x) => x.id === holderId && x.alive);
      if (!holder) { startBombRound(); return; }

      for (const p of players) {
        if (!p.alive) continue;
        p.stun = Math.max(0, p.stun - dt);
        const isHolder = p.id === holderId;

        if (p.isBot && p.brain && p.stun <= 0 && p.brain.shouldThink(dt, 0.72)) {
          if (isHolder) {
            const foes = players.filter((o) => o.alive && o.id !== p.id);
            const nearest = foes.sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))[0];
            if (nearest) {
              p.tx = clamp(nearest.x + (Math.random() - 0.5) * p.brain.aimJitter * 0.25, 0.1, 0.9);
              p.ty = clamp(nearest.y + (Math.random() - 0.5) * p.brain.aimJitter * 0.25, 0.1, 0.9);
              p.hasTarget = true;
            }
          } else {
            // Run AWAY from the bomb holder!
            const ang = Math.atan2(p.y - holder.y, p.x - holder.x) + (Math.random() - 0.5) * 0.9;
            p.tx = clamp(p.x + Math.cos(ang) * 0.34, 0.1, 0.9);
            p.ty = clamp(p.y + Math.sin(ang) * 0.34, 0.1, 0.9);
            p.hasTarget = true;
          }
        }

        if (p.stun <= 0) {
          const baseSpd = (isHolder ? 0.56 : 0.44) * (p.isBot ? p.brain.speedScale : 1);
          if (p.hasTarget) {
            const d = dist(p.x, p.y, p.tx, p.ty);
            if (d > 0.025) {
              p.vx += ((p.tx - p.x) / d) * baseSpd * dt * 8.5;
              p.vy += ((p.ty - p.y) / d) * baseSpd * dt * 8.5;
            } else {
              p.hasTarget = false;
            }
          } else if (!p.isBot && (p.dx || p.dy)) {
            p.vx += p.dx * baseSpd * dt * 8.5;
            p.vy += p.dy * baseSpd * dt * 8.5;
          }
        }

        const damp = Math.pow(0.84, dt * 60);
        p.vx *= damp; p.vy *= damp;
        p.x = clamp(p.x + p.vx * dt, 0.08, 0.92);
        p.y = clamp(p.y + p.vy * dt, 0.08, 0.92);

        // Bouncy carnival bumpers!
        for (const b of BUMPERS) {
          const d = dist(p.x, p.y, b.x, b.y);
          if (d < b.r + 0.045) {
            const nx = (p.x - b.x) / (d || 0.01);
            const ny = (p.y - b.y) / (d || 0.01);
            p.x = b.x + nx * (b.r + 0.05);
            p.y = b.y + ny * (b.r + 0.05);
            p.vx = nx * 0.62;
            p.vy = ny * 0.62;
            ctx.emitEvent({ kind: 'pop', x: b.x, y: b.y });
          }
        }
      }

      // Direct physical collision bomb pass!
      if (passImmunity <= 0) {
        for (const o of players) {
          if (!o.alive || o.id === holder.id) continue;
          if (dist(holder.x, holder.y, o.x, o.y) < 0.115) {
            passBombTo(holder, o);
            break;
          }
        }
      }

      if (fuse <= 0) {
        subPhase = 'boom';
        boomTimer = 1.65;
        holder.alive = false;
        holder.blownUp = true;
        ctx.recordStat(holder.id, 'disasters', 1);
        for (const s of players) {
          if (s.alive) {
            s.score += 110;
            ctx.addPoints(s.id, 110, `Survived Rd ${roundNum}!`);
          }
        }
        ctx.emitEvent({ kind: 'sneeze', x: holder.x, y: holder.y, word: `💥 BOOM!! ${holder.name.slice(0, 7)} OUT!!` });
      }
    },

    getSnapshot() {
      return {
        kind: 'bomb-roulette',
        roundNum,
        subPhase,
        fuse: Math.max(0, fuse),
        maxFuse,
        inPanic: subPhase === 'tag' && fuse <= 2.4,
        holderId,
        lastPasserId,
        noReturnT: +Math.max(0, noReturnT).toFixed(2),
        bumpers: BUMPERS,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          x: p.x, y: p.y, alive: p.alive, blownUp: p.blownUp,
          stun: p.stun > 0, hasBomb: p.id === holderId, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} PASSED THE HOT BOMB TO VICTORY!!` : 'BOOM CHAOS!!',
      };
    },
  };
}

// =============================================================================
// 12. SUSHI BELT SNATCH!! (Conveyor Heist — Tap Directly on Moving Dishes to Stretchy-Grab!)
// =============================================================================
function createConveyorHeist(ctx) {
  const BELT_Y = [0.27, 0.50, 0.73];
  const BELT_DIR = [1, -1, 1];
  let nextItemId = 1;
  let nextGrabId = 1;
  const items = [];
  const grabs = [];
  let spawnCd = 0.25;

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    homeX: 0.16 + (i / Math.max(1, ctx.players.length - 1 || 1)) * 0.68,
    grabCd: 0,
    yoinkCharge: 0, // 0..100 -> 100 unlocks MAGNET YOINK!
    score: 0,
  }));

  function spawnDish() {
    const lane = Math.floor(Math.random() * 3);
    const dir = BELT_DIR[lane];
    const roll = Math.random();
    let type = 'ramen';
    if (roll < 0.16) type = 'yuzu';
    else if (roll < 0.36) type = 'burrito';
    else if (roll < 0.50) type = 'sushi';
    items.push({
      id: `it_${nextItemId++}`,
      lane,
      type, // yuzu (+140) | ramen (+75) | sushi (+55) | burrito (-90 CURSED!)
      x: dir > 0 ? -0.05 : 1.05,
      y: BELT_Y[lane],
      vx: dir * (0.24 + lane * 0.045 + Math.random() * 0.06),
    });
  }

  for (let k = 0; k < 5; k++) {
    spawnDish();
    items[items.length - 1].x = 0.15 + Math.random() * 0.7;
  }

  function tryGrab(p, tx, ty) {
    if (!p || p.grabCd > 0) return;
    p.grabCd = 0.28;
    // Find nearest dish within generous phone tap radius!
    let bestIdx = -1;
    let bestD = 0.15;
    for (let i = 0; i < items.length; i++) {
      const d = dist(tx, ty, items[i].x, items[i].y);
      if (d < bestD) { bestD = d; bestIdx = i; }
    }
    const targetX = bestIdx >= 0 ? items[bestIdx].x : tx;
    const targetY = bestIdx >= 0 ? items[bestIdx].y : ty;
    grabs.push({
      id: `gr_${nextGrabId++}`,
      playerId: p.id,
      color: p.color,
      fromX: p.homeX,
      fromY: 0.90,
      toX: targetX,
      toY: targetY,
      t: 0.26,
      hit: bestIdx >= 0,
    });

    if (bestIdx >= 0) {
      const it = items.splice(bestIdx, 1)[0];
      if (it.type === 'burrito') {
        p.score = Math.max(0, p.score - 85);
        ctx.addPoints(p.id, -85, 'Cursed Burrito!');
        ctx.recordStat(p.id, 'disasters', 1);
        ctx.emitEvent({ kind: 'wrong', x: it.x, y: it.y, word: '🌯 CURSED -85!!' });
      } else {
        const pts = it.type === 'yuzu' ? 145 : it.type === 'ramen' ? 75 : 55;
        p.score += pts;
        p.yoinkCharge = Math.min(100, p.yoinkCharge + (it.type === 'yuzu' ? 40 : 28));
        ctx.addPoints(p.id, pts, it.type === 'yuzu' ? 'GOLDEN YUZU!!' : 'Tasty Snatch!');
        ctx.recordStat(p.id, 'fastHits', 1);
        ctx.emitEvent({ kind: 'pop', x: it.x, y: it.y, word: it.type === 'yuzu' ? '🍋 +145!!' : `🍜 +${pts}!` });
      }
    }
  }

  function triggerYoink(p) {
    if (!p || p.yoinkCharge < 100) return;
    const leader = [...players].filter((o) => o.id !== p.id).sort((a, b) => b.score - a.score)[0];
    if (!leader) return;
    p.yoinkCharge = 0;
    const steal = Math.min(110, Math.max(50, Math.round(leader.score * 0.25)));
    leader.score = Math.max(0, leader.score - steal);
    p.score += steal;
    ctx.addPoints(leader.id, -steal, 'YOINKED!!');
    ctx.addPoints(p.id, steal, '🧲 MAGNET YOINK!!');
    ctx.recordStat(p.id, 'kos', 1);
    ctx.emitEvent({ kind: 'slap', x: leader.homeX, y: 0.85, word: `🧲 YOINKED +${steal}!!` });
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'tap') {
        tryGrab(p, clamp(Number(a.screenX ?? a.x) || 0.5, 0.05, 0.95), clamp(Number(a.screenY ?? a.y) || 0.5, 0.1, 0.9));
      } else if (a.kind === 'btn' && a.id === 'yoink') {
        triggerYoink(p);
      }
    },

    tick(dt) {
      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnCd = 0.42;
        if (items.length < 14) spawnDish();
      }
      for (let i = items.length - 1; i >= 0; i--) {
        items[i].x += items[i].vx * dt;
        if (items[i].x < -0.12 || items[i].x > 1.12) items.splice(i, 1);
      }
      for (let i = grabs.length - 1; i >= 0; i--) {
        grabs[i].t -= dt;
        if (grabs[i].t <= 0) grabs.splice(i, 1);
      }
      for (const p of players) {
        p.grabCd = Math.max(0, p.grabCd - dt);
        if (p.isBot && p.brain && p.grabCd <= 0 && p.brain.shouldThink(dt, 1.45)) {
          if (p.yoinkCharge >= 100 && Math.random() < 0.7) {
            triggerYoink(p);
          } else {
            const good = items.filter((it) => it.x > 0.1 && it.x < 0.9 && (it.type !== 'burrito' || p.brain.wantsBlunder()));
            const pick = good.sort((a, b) => (b.type === 'yuzu' ? 1 : 0) - (a.type === 'yuzu' ? 1 : 0))[0];
            if (pick) tryGrab(p, pick.x, pick.y);
          }
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'conveyor-heist',
        belts: BELT_Y,
        items: items.map((it) => ({ ...it })),
        grabs: grabs.map((g) => ({ ...g })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          homeX: p.homeX, score: p.score, yoinkCharge: Math.round(p.yoinkCharge),
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} CLEANED OUT THE SUSHI BELT!!` : 'SUSHI FRENZY!!',
      };
    },
  };
}

// =============================================================================
// 13. NEON SCRATCH-OFF!! (Trace Race — Direct Finger-Drag Through 3 Channel 88 Neon Signs!)
// =============================================================================
function createTraceStar(ctx) {
  function buildSignNodes(type) {
    const pts = [];
    if (type === 0) {
      // 5-Point Studio Star (15 checkpoint nodes)
      const verts = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 0.34 : 0.15;
        verts.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r });
      }
      verts.push(verts[0]);
      for (let i = 0; i < 10; i++) {
        pts.push(verts[i]);
        pts.push({ x: (verts[i].x + verts[i + 1].x) * 0.5, y: (verts[i].y + verts[i + 1].y) * 0.5 });
      }
    } else if (type === 1) {
      // Lightning Bolt (14 nodes)
      const raw = [
        [0.58, 0.14], [0.44, 0.32], [0.30, 0.50], [0.44, 0.50], [0.58, 0.50],
        [0.44, 0.68], [0.34, 0.86], [0.50, 0.72], [0.68, 0.54], [0.54, 0.54],
        [0.64, 0.34], [0.72, 0.16], [0.58, 0.14],
      ];
      raw.forEach(([x, y]) => pts.push({ x, y }));
    } else {
      // Royal Crown (14 nodes)
      const raw = [
        [0.20, 0.74], [0.20, 0.44], [0.32, 0.58], [0.42, 0.38], [0.50, 0.24],
        [0.58, 0.38], [0.68, 0.58], [0.80, 0.44], [0.80, 0.74], [0.65, 0.74],
        [0.50, 0.74], [0.35, 0.74], [0.20, 0.74],
      ];
      raw.forEach(([x, y]) => pts.push({ x, y }));
    }
    return pts;
  }

  const SIGN_NAMES = ['⭐ CHANNEL 88 STAR', '⚡ TURBO BOLT', '👑 BONK CROWN'];
  const SIGN_NODES = [buildSignNodes(0), buildSignNodes(1), buildSignNodes(2)];

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    signIdx: 0,
    nodeIdx: 0,
    x: SIGN_NODES[0][0].x,
    y: SIGN_NODES[0][0].y,
    score: 0,
    completedAll: false,
    botStepCd: 0.35,
  }));

  function touchNode(p, tx, ty) {
    if (!p || p.completedAll) return;
    const nodes = SIGN_NODES[p.signIdx];
    const target = nodes[p.nodeIdx];
    p.x = tx; p.y = ty;
    if (target && dist(tx, ty, target.x, target.y) < 0.115) {
      p.nodeIdx += 1;
      p.score += 18;
      ctx.addPoints(p.id, 18);
      ctx.recordStat(p.id, 'fastHits', 1);
      ctx.emitEvent({ kind: 'drum', padId: p.nodeIdx % 4, x: target.x, y: target.y });
      if (p.nodeIdx >= nodes.length) {
        p.score += 140;
        ctx.addPoints(p.id, 140, `${SIGN_NAMES[p.signIdx]} LIT!!`);
        ctx.emitEvent({ kind: 'reveal', x: 0.5, y: 0.45, word: `✨ ${p.name.slice(0, 7)} LIT SIGN #${p.signIdx + 1}!!` });
        p.signIdx += 1;
        p.nodeIdx = 0;
        if (p.signIdx >= SIGN_NODES.length) {
          p.completedAll = true;
          ctx.addPoints(p.id, 180, 'Neon Master!');
          ctx.finishNow(`${p.name} LIT ALL 3 NEON SIGNS FIRST!!`);
        } else {
          p.x = SIGN_NODES[p.signIdx][0].x;
          p.y = SIGN_NODES[p.signIdx][0].y;
        }
      }
    }
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'scratch' || a.kind === 'tap') {
        touchNode(p, clamp(Number(a.x) || 0.5, 0, 1), clamp(Number(a.y) || 0.5, 0, 1));
      } else if (a.kind === 'move' && (a.dx || a.dy)) {
        touchNode(p, clamp(p.x + a.dx * 0.06, 0.05, 0.95), clamp(p.y + a.dy * 0.06, 0.05, 0.95));
      }
    },

    tick(dt) {
      for (const p of players) {
        if (!p.isBot || p.completedAll) continue;
        p.botStepCd -= dt;
        if (p.botStepCd <= 0) {
          const base = 0.24 / (p.brain?.speedScale || 1);
          p.botStepCd = base * (p.brain?.wantsBlunder() ? 2.1 : 0.85 + Math.random() * 0.55);
          const nodes = SIGN_NODES[p.signIdx];
          const tgt = nodes[p.nodeIdx];
          if (tgt) touchNode(p, tgt.x, tgt.y);
        }
      }
    },

    getSnapshot(viewerId) {
      const viewer = players.find((p) => p.id === viewerId) || players[0];
      const sIdx = Math.min(SIGN_NODES.length - 1, viewer?.signIdx || 0);
      return {
        kind: 'trace-star',
        signIdx: sIdx,
        signName: SIGN_NAMES[sIdx],
        nodes: SIGN_NODES[sIdx],
        myNodeIdx: viewer?.nodeIdx || 0,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          x: p.x, y: p.y, signIdx: p.signIdx, nodeIdx: p.nodeIdx,
          totalNodes: SIGN_NODES[Math.min(2, p.signIdx)].length,
          score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} IS THE NEON ARTIST!!` : 'NEON SHOWDOWN!!',
      };
    },
  };
}

// =============================================================================
// 14. TOWER HOP RUSH!! (Beanstalk Bounce — Tap Left/Mid/Right Lanes Directly!)
// =============================================================================
function createBeanstalkBounce(ctx) {
  const GOAL_TIER = 26;
  const rungs = Array.from({ length: GOAL_TIER + 6 }, (_, i) => ({
    tier: i,
    lane: Math.floor(Math.random() * 3),
    golden: i > 2 && i % 6 === 0,
  }));

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    tier: 0,
    lane: 1,
    combo: 0,
    slipT: 0,
    score: 0,
    botCd: 0.45,
  }));

  function hopLane(p, lane) {
    if (!p || p.slipT > 0 || p.tier >= GOAL_TIER) return;
    const nextRung = rungs[p.tier];
    if (!nextRung) return;
    p.lane = lane;
    if (lane === nextRung.lane) {
      const jump = nextRung.golden ? 3 : 1;
      p.tier = Math.min(GOAL_TIER, p.tier + jump);
      p.combo += 1;
      const pts = nextRung.golden ? 85 : 22 + Math.min(20, p.combo * 3);
      p.score += pts;
      ctx.addPoints(p.id, pts, nextRung.golden ? '🌟 TURBO SPRING +3!!' : '');
      ctx.recordStat(p.id, 'fastHits', 1);
      ctx.emitEvent({ kind: 'jump', x: 0.17 + lane * 0.33, y: 0.65, word: nextRung.golden ? '🚀 TURBO +3!!' : '' });
      if (p.tier >= GOAL_TIER) {
        p.score += 200;
        ctx.addPoints(p.id, 200, 'Antenna Summit!');
        ctx.recordStat(p.id, 'survivals', 1);
        ctx.finishNow(`${p.name} REACHED THE CHANNEL 88 ANTENNA!!`);
      }
    } else {
      p.combo = 0;
      p.tier = Math.max(0, p.tier - 1);
      p.slipT = 0.42;
      ctx.recordStat(p.id, 'disasters', 1);
      ctx.emitEvent({ kind: 'wrong', x: 0.17 + lane * 0.33, y: 0.72, word: 'SLIP!! 💫' });
    }
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'btn') {
        const lane = Number(a.id);
        if (lane >= 0 && lane <= 2) hopLane(p, lane);
      }
    },

    tick(dt) {
      for (const p of players) {
        p.slipT = Math.max(0, p.slipT - dt);
        if (p.isBot && p.slipT <= 0 && p.tier < GOAL_TIER) {
          p.botCd -= dt;
          if (p.botCd <= 0) {
            p.botCd = (0.38 / (p.brain?.speedScale || 1)) * (0.75 + Math.random() * 0.6);
            const expected = rungs[p.tier]?.lane ?? 1;
            const pick = p.brain?.wantsBlunder() ? (expected + 1) % 3 : expected;
            hopLane(p, pick);
          }
        }
      }
    },

    getSnapshot(viewerId) {
      const viewer = players.find((p) => p.id === viewerId) || players[0];
      const baseTier = viewer?.tier || 0;
      return {
        kind: 'beanstalk-bounce',
        goalTier: GOAL_TIER,
        baseTier,
        rungs: rungs.slice(Math.max(0, baseTier - 1), baseTier + 7),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          tier: p.tier, lane: p.lane, combo: p.combo, slip: p.slipT > 0, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.tier - a.tier || b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} CONQUERED THE TOWER!!` : 'SPRING CHAOS!!',
      };
    },
  };
}

// =============================================================================
// 15. FACE WARP LIVE!! (Face Lift — Portrait-Ready Rubber Pins + 4-Way Cursed Gallery!)
// =============================================================================
function createFaceWarpLive(ctx) {
  const basePins = [
    { name: 'L-BROW',  x: 0.34, y: 0.33 },
    { name: 'R-BROW',  x: 0.66, y: 0.33 },
    { name: 'L-EAR',   x: 0.17, y: 0.49 },
    { name: 'R-EAR',   x: 0.83, y: 0.49 },
    { name: 'SNOUT',   x: 0.50, y: 0.64 },
    { name: 'TUFT',    x: 0.50, y: 0.17 },
  ];

  const targetOffsets = basePins.map(() => ({
    dx: +((Math.random() - 0.5) * 0.24).toFixed(3),
    dy: +((Math.random() - 0.5) * 0.24).toFixed(3),
  }));

  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    offsets: basePins.map(() => ({ dx: 0, dy: 0 })),
    matchPct: 35,
    score: 0,
  }));

  let subPhase = 'warp'; // warp | gallery

  function calcMatch(offsets) {
    let err = 0;
    for (let i = 0; i < basePins.length; i++) {
      err += dist(offsets[i].dx, offsets[i].dy, targetOffsets[i].dx, targetOffsets[i].dy);
    }
    return clamp(Math.round(100 - err * 98), 5, 100);
  }

  return {
    onAction(playerId, a) {
      if (subPhase !== 'warp') return;
      const p = players.find((x) => x.id === playerId);
      if (!p || a.kind !== 'pin') return;
      const idx = Number(a.idx);
      if (idx >= 0 && idx < basePins.length) {
        p.offsets[idx] = {
          dx: clamp(Number(a.dx) || 0, -0.22, 0.22),
          dy: clamp(Number(a.dy) || 0, -0.22, 0.22),
        };
        p.matchPct = calcMatch(p.offsets);
      }
    },

    tick(dt, elapsed) {
      if (elapsed >= ctx.durationSec - 4.2 && subPhase === 'warp') {
        subPhase = 'gallery';
        ctx.emitEvent({ kind: 'reveal', word: '🎨 CURSED ALFONSO GALLERY!!' });
      }
      if (subPhase === 'warp') {
        for (const p of players) {
          if (!p.isBot) continue;
          const spd = 0.52 * (p.brain?.speedScale || 1);
          const errScale = p.brain?.mistakeRate || 0.22;
          for (let i = 0; i < basePins.length; i++) {
            const goalX = targetOffsets[i].dx + Math.sin(i * 3.1 + p.name.length) * errScale * 0.16;
            const goalY = targetOffsets[i].dy + Math.cos(i * 2.7 + p.name.length) * errScale * 0.16;
            p.offsets[i].dx += (goalX - p.offsets[i].dx) * dt * spd;
            p.offsets[i].dy += (goalY - p.offsets[i].dy) * dt * spd;
          }
          p.matchPct = calcMatch(p.offsets);
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'face-warp-live',
        subPhase,
        basePins,
        targetOffsets,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          offsets: p.offsets, matchPct: p.matchPct,
        })),
      };
    },

    finalize() {
      for (const p of players) {
        const pts = Math.round(p.matchPct * 3.2);
        p.score = pts;
        ctx.addPoints(p.id, pts, `${p.matchPct}% Match!`);
      }
      const sorted = [...players].sort((a, b) => b.matchPct - a.matchPct);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} WARPED ALFONSO TO ${sorted[0].matchPct}%!!` : 'CURSED FACES!!',
      };
    },
  };
}

// =============================================================================
// 16. SLAPARAZZI LIVE!! (Gold Standard — Tap to Zip + Tap/Swipe Rival to Slap + 4 Polaroids!)
// =============================================================================
function createSlaparazziLive(ctx) {
  const SHOT_TITLES = [
    'ISSUE #1: RED CARPET CHAOS!',
    'ISSUE #2: BONK WEEKLY COVER!',
    'ISSUE #3: VIP SCANDAL SNAP!',
    'ISSUE #4: COVER STAR FINALE!',
  ];
  const POSES = ['✌️ PEACE!', '😎 GLAM!', '🤪 DERP!', '💪 FLEX!'];

  let shotNum = 1;
  let subPhase = 'brawl'; // brawl | freeze | gallery
  let phaseTimer = 5.2;
  let camX = 0.5;
  let camY = 0.5;
  let camW = 0.36;
  let camH = 0.34;
  let camVx = 0.08;
  let camVy = 0.06;
  let frozenPhoto = null;
  const album = [];

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    x: 0.26 + (i % 2) * 0.48,
    y: 0.30 + Math.floor(i / 2) * 0.40,
    tx: 0.5, ty: 0.5,
    vx: 0, vy: 0,
    hasTarget: false,
    dx: 0, dy: 0,
    stun: 0,
    slapCd: 0,
    slapFlash: 0,
    facingX: 1,
    facingY: 0,
    score: 0,
    slapsLanded: 0,
  }));

  function doSlap(p, sdx, sdy) {
    if (!p || subPhase !== 'brawl' || p.slapCd > 0 || p.stun > 0) return;
    p.slapCd = 0.46;
    p.slapFlash = 0.24;
    const len = Math.hypot(sdx || 0, sdy || 0);
    if (len > 0.1) { p.facingX = sdx / len; p.facingY = sdy / len; }
    // Lunge forward slightly!
    p.vx += p.facingX * 0.24;
    p.vy += p.facingY * 0.24;

    let hitAny = false;
    for (const o of players) {
      if (o.id === p.id) continue;
      const d = dist(p.x, p.y, o.x, o.y);
      if (d < 0.22) {
        const ang = Math.atan2(o.y - p.y, o.x - p.x);
        o.vx = Math.cos(ang) * 0.85;
        o.vy = Math.sin(ang) * 0.85;
        o.stun = 0.72;
        o.hasTarget = false;
        p.slapsLanded += 1;
        p.score += 30;
        ctx.addPoints(p.id, 30, 'Paparazzi Slap!');
        ctx.recordStat(p.id, 'kos', 1);
        ctx.emitEvent({ kind: 'slap', x: o.x, y: o.y, word: 'SLAP!! 👋💥' });
        hitAny = true;
      }
    }
    if (!hitAny) ctx.emitEvent({ kind: 'dash', x: p.x, y: p.y });
  }

  function snapPhoto() {
    subPhase = 'freeze';
    phaseTimer = 2.85;
    ctx.emitEvent({ kind: 'shutter', x: camX, y: camY, word: '📸 CHEESE!!' });

    const subjects = players.map((p, idx) => {
      const rx = (p.x - camX) / (camW * 0.5);
      const ry = (p.y - camY) / (camH * 0.5);
      const inFrame = Math.abs(rx) <= 1.04 && Math.abs(ry) <= 1.04;
      const dNorm = Math.hypot(rx, ry);
      let pts = 0;
      let badge = 'CROPPED OUT!';
      if (inFrame) {
        if (dNorm < 0.36 && p.stun <= 0) { pts = 220; badge = '⭐ COVER STAR +220!'; }
        else if (dNorm < 0.78 && p.stun <= 0) { pts = 140; badge = '📸 IN FRAME +140!'; }
        else if (p.stun > 0) { pts = 65; badge = '😵 SLAPPED +65'; }
        else { pts = 85; badge = '👀 PHOTOBOMB +85'; }
      }
      if (pts > 0) {
        p.score += pts;
        ctx.addPoints(p.id, pts, badge);
        ctx.recordStat(p.id, 'fastHits', 1);
      }
      return {
        id: p.id, name: p.name, castId: p.castId,
        relX: rx, relY: ry,
        visibleInPhoto: Math.abs(rx) <= 1.25 && Math.abs(ry) <= 1.25,
        inFrame,
        stunned: p.stun > 0,
        pose: p.stun > 0 ? '😵 BONKED!' : POSES[(shotNum + idx) % POSES.length],
        pts,
        badge,
      };
    });

    frozenPhoto = {
      shotNum,
      headline: SHOT_TITLES[(shotNum - 1) % SHOT_TITLES.length],
      subjects,
    };
    album.push(frozenPhoto);
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || subPhase !== 'brawl') return;
      if (a.kind === 'tap') {
        const tx = clamp(Number(a.x) || 0.5, 0.08, 0.92);
        const ty = clamp(Number(a.y) || 0.5, 0.10, 0.90);
        // If you tapped RIGHT ON a nearby rival, LUNGE-SLAP them!
        const rival = players.find((o) => o.id !== p.id && dist(o.x, o.y, tx, ty) < 0.11 && dist(p.x, p.y, o.x, o.y) < 0.34);
        if (rival) {
          p.tx = rival.x; p.ty = rival.y; p.hasTarget = true;
          doSlap(p, rival.x - p.x, rival.y - p.y);
        } else {
          p.tx = tx; p.ty = ty; p.hasTarget = true;
        }
      } else if (a.kind === 'swipe') {
        const rawDx = Number(a.dx);
        const rawDy = Number(a.dy);
        const sdx = Number.isFinite(rawDx) ? rawDx : 0;
        const sdy = Number.isFinite(rawDy) ? rawDy : 0;
        doSlap(p, sdx === 0 && sdy === 0 ? 1 : sdx, sdx === 0 && sdy === 0 ? 0 : sdy);
      } else if (a.kind === 'btn' && a.id === 'slap') {
        const rawDx = Number(a.dx);
        const rawDy = Number(a.dy);
        const hasVec = Number.isFinite(rawDx) && Number.isFinite(rawDy) && (rawDx !== 0 || rawDy !== 0);
        doSlap(p, hasVec ? rawDx : p.facingX, hasVec ? rawDy : p.facingY);
      } else if (a.kind === 'move') {
        p.dx = clamp(Number.isFinite(Number(a.dx)) ? Number(a.dx) : 0, -1, 1);
        p.dy = clamp(Number.isFinite(Number(a.dy)) ? Number(a.dy) : 0, -1, 1);
        p.hasTarget = false;
      }
    },

    tick(dt) {
      phaseTimer -= dt;
      if (subPhase === 'brawl') {
        camX += camVx * dt;
        camY += camVy * dt;
        if (camX < 0.28 || camX > 0.72) camVx = -camVx;
        if (camY < 0.28 || camY > 0.72) camVy = -camVy;

        for (const p of players) {
          p.stun = Math.max(0, p.stun - dt);
          p.slapCd = Math.max(0, p.slapCd - dt);
          p.slapFlash = Math.max(0, p.slapFlash - dt);

          if (p.stun <= 0) {
            if (p.isBot && p.brain) {
              if (p.brain.shouldThink(dt, 0.85)) {
                p.tx = camX + (Math.random() - 0.5) * camW * 0.7;
                p.ty = camY + (Math.random() - 0.5) * camH * 0.7;
                p.hasTarget = true;
                const nearFoe = players.find((o) => o.id !== p.id && dist(p.x, p.y, o.x, o.y) < 0.17);
                if (nearFoe && p.slapCd <= 0 && Math.random() < 0.55) {
                  doSlap(p, nearFoe.x - p.x, nearFoe.y - p.y);
                }
              }
            }

            if (p.hasTarget) {
              const d = dist(p.x, p.y, p.tx, p.ty);
              if (d > 0.025) {
                const spd = p.isBot ? 0.34 * p.brain.speedScale : 0.52;
                p.vx += ((p.tx - p.x) / d) * spd * dt * 8;
                p.vy += ((p.ty - p.y) / d) * spd * dt * 8;
                p.facingX = (p.tx - p.x) / d;
                p.facingY = (p.ty - p.y) / d;
              } else {
                p.hasTarget = false;
              }
            } else if (!p.isBot && (p.dx || p.dy)) {
              p.vx += p.dx * 3.8 * dt;
              p.vy += p.dy * 3.8 * dt;
              p.facingX = p.dx; p.facingY = p.dy;
            }
          }

          const damp = Math.pow(0.84, dt * 60);
          p.vx *= damp;
          p.vy *= damp;
          p.x = clamp(p.x + p.vx * dt, 0.08, 0.92);
          p.y = clamp(p.y + p.vy * dt, 0.10, 0.90);
        }

        if (phaseTimer <= 0) snapPhoto();
      } else if (subPhase === 'freeze') {
        if (phaseTimer <= 0) {
          if (shotNum >= 4) {
            subPhase = 'gallery';
            phaseTimer = 3.2;
            ctx.emitEvent({ kind: 'reveal', word: '📰 FRONT PAGE EDITION!!' });
          } else {
            shotNum += 1;
            subPhase = 'brawl';
            phaseTimer = 4.8;
            camX = 0.3 + Math.random() * 0.4;
            camY = 0.3 + Math.random() * 0.4;
            camW = Math.max(0.28, 0.37 - shotNum * 0.02);
            camH = Math.max(0.26, 0.35 - shotNum * 0.02);
            players.forEach((p) => { p.stun = 0; });
          }
        }
      } else if (subPhase === 'gallery') {
        if (phaseTimer <= 0) {
          ctx.finishNow('BONK WEEKLY COVER STAR CROWNED!!');
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'slaparazzi-live',
        shotNum,
        totalShots: 4,
        subPhase,
        countdown: Math.max(0, phaseTimer),
        camX, camY, camW, camH,
        frozenPhoto,
        album,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: p.x, y: p.y, stun: p.stun > 0, slapFlash: p.slapFlash > 0, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} IS BONK WEEKLY’S COVER STAR!!` : 'PAPARAZZI MADNESS!!',
      };
    },
  };
}

// =============================================================================
// 17. PAINT BALLOON BLITZ!! (Tap Anywhere to Lob Parabolic Neon Paint Balloons & Pop Barrels!)
// =============================================================================
function createPaintStudioSplat(ctx) {
  const GRID = 12;
  const cells = new Array(GRID * GRID).fill(-1);
  let nextBalloonId = 1;
  const balloons = [];
  const barrels = [];
  let barrelCd = 2.4;
  let feverMode = false;

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    idx: i,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    homeX: 0.16 + (i / Math.max(1, ctx.players.length - 1 || 1)) * 0.68,
    tossCd: 0,
    pct: 0,
  }));

  function paintDisk(ownerIdx, cx, cy, rad) {
    const rCells = rad * GRID;
    const gx = cx * GRID;
    const gy = cy * GRID;
    for (let row = 0; row < GRID; row++) {
      for (let col = 0; col < GRID; col++) {
        if (Math.hypot(col + 0.5 - gx, row + 0.5 - gy) <= rCells) {
          cells[row * GRID + col] = ownerIdx;
        }
      }
    }
  }

  function lobBalloon(p, tx, ty) {
    if (!p || p.tossCd > 0) return;
    p.tossCd = feverMode ? 0.18 : 0.25;
    balloons.push({
      id: `bl_${nextBalloonId++}`,
      ownerIdx: p.idx,
      ownerId: p.id,
      color: p.color,
      sx: p.homeX, sy: 0.94,
      tx: clamp(tx, 0.06, 0.94), ty: clamp(ty, 0.08, 0.92),
      x: p.homeX, y: 0.94, z: 0,
      t: 0, dur: 0.28,
      rad: feverMode ? 0.19 : 0.145,
    });
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'tap') {
        lobBalloon(p, clamp(Number(a.x) || 0.5, 0.05, 0.95), clamp(Number(a.y) || 0.5, 0.05, 0.95));
      } else if (a.kind === 'btn') {
        lobBalloon(p, 0.2 + Math.random() * 0.6, 0.2 + Math.random() * 0.6);
      }
    },

    tick(dt, elapsed) {
      if (!feverMode && elapsed >= ctx.durationSec - 8.5) {
        feverMode = true;
        ctx.emitEvent({ kind: 'reveal', word: '🎨 DOUBLE-SPLAT FEVER!! 2×' });
      }

      barrelCd -= dt;
      if (barrelCd <= 0 && barrels.length < 2) {
        barrelCd = 3.8;
        barrels.push({
          id: `br_${Math.random().toString(36).slice(2, 7)}`,
          x: 0.18 + Math.random() * 0.64,
          y: 0.18 + Math.random() * 0.64,
        });
      }

      for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        b.t += dt;
        const k = clamp(b.t / b.dur, 0, 1);
        b.x = b.sx + (b.tx - b.sx) * k;
        b.y = b.sy + (b.ty - b.sy) * k;
        b.z = Math.sin(k * Math.PI) * 0.18;
        if (k >= 1) {
          let rad = b.rad;
          let hitBarrel = false;
          for (let j = barrels.length - 1; j >= 0; j--) {
            if (dist(b.tx, b.ty, barrels[j].x, barrels[j].y) < 0.13) {
              barrels.splice(j, 1);
              rad = 0.30;
              hitBarrel = true;
              break;
            }
          }
          paintDisk(b.ownerIdx, b.tx, b.ty, rad);
          ctx.emitEvent({
            kind: 'splat',
            x: b.tx,
            y: b.ty,
            color: b.color,
            word: hitBarrel ? '💥 MEGA BARREL SPLAT!!' : '',
          });
          balloons.splice(i, 1);
        }
      }

      for (const p of players) {
        p.tossCd = Math.max(0, p.tossCd - dt);
        if (p.isBot && p.brain && p.tossCd <= 0 && p.brain.shouldThink(dt, 1.3)) {
          if (barrels.length && Math.random() < 0.65) {
            lobBalloon(p, barrels[0].x, barrels[0].y);
          } else {
            lobBalloon(p, 0.12 + Math.random() * 0.76, 0.12 + Math.random() * 0.76);
          }
        }
      }

      // Update live coverage %
      const counts = new Array(players.length).fill(0);
      for (let i = 0; i < cells.length; i++) {
        if (cells[i] >= 0 && cells[i] < counts.length) counts[cells[i]] += 1;
      }
      players.forEach((p, idx) => {
        p.pct = Math.round((counts[idx] / cells.length) * 100);
      });
    },

    getSnapshot() {
      return {
        kind: 'paint-studio-splat',
        grid: GRID,
        cells,
        feverMode,
        barrels: barrels.map((b) => ({ ...b })),
        balloons: balloons.map((b) => ({ id: b.id, x: b.x, y: b.y, z: b.z, color: b.color })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color, homeX: p.homeX, pct: p.pct,
        })),
      };
    },

    finalize() {
      for (const p of players) {
        const pts = p.pct * 4 + 40;
        ctx.addPoints(p.id, pts, `${p.pct}% Turf!`);
      }
      const sorted = [...players].sort((a, b) => b.pct - a.pct);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} PAINTED ${sorted[0].pct}% OF THE STUDIO!!` : 'COLOR EXPLOSION!!',
      };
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
