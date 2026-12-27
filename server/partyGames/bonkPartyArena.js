'use strict';

/**
 * BONK TV!! v4.2 — SUPER BONK PARTY!! Phone-Native Reimagined Games (Part 1: 9 Arena & Survival Bangers)
 * Every game uses true square/portrait phone-native coordinates (0..1) and tactile one-thumb gestures:
 *   1. bumper-studio        — BUMPER SLINGSHOT!! (Pull-back & release slingshot bumper balls, 3 escalating arenas!)
 *   2. shell-shocked-studio — BANK-SHOT TANKS!! (Pull-back ricochet laser aim + tap floor to hop-dodge!)
 *   3. hex-drop-panic       — HEX-HOP PANIC!! (Tap any hex to boing-leap & stomp-bounce rivals off!)
 *   4. safe-zone-stampede   — BOOK-SQUIRM LIVE!! (Tap cutouts to spring-dive + swipe to shove rivals!)
 *   5. mikan-says           — MIKAN SAYS: POSE!! (Giant 4-pose cards + swipe + sneaky slow-lift fake-outs!)
 *   6. pushy-pigeons        — PIGEON DODGEBALL!! (Vertical rooftop thumb-slide + flick-up style hurdles!)
 *   7. hot-rope-laser       — HOT LASER JUMP!! (Tap anywhere to jump sweeping neon laser + reverse feints!)
 *   8. look-away-camera     — DON'T LOOK LIVE!! (Swipe any direction anywhere before 3-2-1 SNAP!!)
 *   9. sneak-n-snore-olga   — COOKIE VAULT!! (Hold anywhere to tiptoe UP toward Olga, lift thumb to snap in TV box!)
 */

const { createBotBrain } = require('../partyBotAI');

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }

const BALL_COLORS = ['#FF5A26', '#1DE9E9', '#FF2E88', '#2EE89E'];

// =============================================================================
// 1. BUMPER SLINGSHOT!! (Bumper Balls — Pull-Back Slingshot, Best-of-3 Escalating Arenas!)
// =============================================================================
function createBumperStudio(ctx) {
  const ROUND_THEMES = [
    { name: 'SUNNY BOARDWALK', friction: 0.945, spin: 0.34, startR: 0.42, minR: 0.25, centerBumper: false, rimColor: '#FF9F1C', bgTint: '#F4C983' },
    { name: 'GLACIER RINK', friction: 0.972, spin: -0.48, startR: 0.41, minR: 0.23, centerBumper: true,  rimColor: '#00B4D8', bgTint: '#CCF2FF' },
    { name: 'VOLCANO STAR RING', friction: 0.955, spin: 0.68, startR: 0.37, minR: 0.20, centerBumper: true,  rimColor: '#FF2E88', bgTint: '#FFD166' },
  ];

  let roundNum = 1;
  const totalRounds = 3;
  let subPhase = 'play'; // play | round_over
  let subTimer = 0;
  let roundWinnerName = '';
  let radius = ROUND_THEMES[0].startR;
  let spinAngle = 0;
  let centerBumperPulse = 0;
  const impacts = [];

  const players = ctx.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    castId: p.castId,
    isBot: p.isBot,
    ballColor: BALL_COLORS[idx % BALL_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    x: 0.5,
    y: 0.5,
    vx: 0,
    vy: 0,
    dx: 0,
    dy: 0,
    alive: true,
    fallT: 0,
    fallSpin: 0,
    launchCd: 0,
    dashFlash: 0,
    squash: 0,
    stun: 0,
    lastHitBy: null,
    lastHitAt: 0,
    kos: 0,
    roundWins: 0,
    score: 0,
  }));

  function setupRound(num) {
    roundNum = num;
    const theme = ROUND_THEMES[(roundNum - 1) % ROUND_THEMES.length];
    subPhase = 'play';
    subTimer = 0;
    roundWinnerName = '';
    radius = theme.startR;
    impacts.length = 0;
    const spawnR = Math.min(0.22, radius * 0.54);
    players.forEach((p, idx) => {
      const ang = (idx / Math.max(1, players.length)) * Math.PI * 2 + 0.4;
      p.x = 0.5 + Math.cos(ang) * spawnR;
      p.y = 0.5 + Math.sin(ang) * spawnR;
      p.vx = 0;
      p.vy = 0;
      p.dx = 0;
      p.dy = 0;
      p.alive = true;
      p.fallT = 0;
      p.fallSpin = 0;
      p.launchCd = 0.25;
      p.dashFlash = 0;
      p.squash = 0.35;
      p.stun = 0;
      p.lastHitBy = null;
      p.lastHitAt = 0;
    });
    ctx.emitEvent({ kind: 'pop', word: `ROUND ${roundNum}: ${theme.name}!!` });
  }

  setupRound(1);

  function fireSlingshot(p, dx, dy, power = 0.85) {
    if (!p || !p.alive || subPhase !== 'play' || p.launchCd > 0 || p.stun > 0) return;
    const len = Math.hypot(dx, dy);
    if (len < 0.05) return;
    const ux = dx / len;
    const uy = dy / len;
    const pwr = clamp(power, 0.3, 1.0);
    const impulse = 0.56 + pwr * 0.72;
    p.vx = p.vx * 0.35 + ux * impulse;
    p.vy = p.vy * 0.35 + uy * impulse;
    p.launchCd = 0.32 + pwr * 0.22;
    p.dashFlash = 0.26;
    p.squash = 0.55;
    impacts.push({ id: `imp_${Math.random().toString(36).slice(2, 7)}`, x: p.x, y: p.y, t: 0.32, color: p.ballColor });
    ctx.emitEvent({ kind: 'dash', x: p.x, y: p.y, word: pwr > 0.82 ? 'MEGA LAUNCH!!' : '' });
  }

  function finishRound() {
    const alive = players.filter((p) => p.alive);
    subPhase = 'round_over';
    subTimer = 1.75;
    if (alive.length === 1) {
      const w = alive[0];
      w.roundWins += 1;
      w.score += 180;
      roundWinnerName = `${w.name} TAKES ROUND ${roundNum}!!`;
      ctx.addPoints(w.id, 180, `Round ${roundNum} Win`);
      ctx.recordStat(w.id, 'survivals', 1);
      ctx.emitEvent({ kind: 'reveal', x: w.x, y: w.y, word: `👑 ${w.name.slice(0, 8)}!!` });
    } else {
      roundWinnerName = 'DOUBLE RING-OUT!!';
      ctx.emitEvent({ kind: 'bonk', word: 'DRAW ROUND!!' });
    }
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || !p.alive || subPhase !== 'play') return;
      if (a.kind === 'launch') {
        const rawDx = Number(a.dx);
        const rawDy = Number(a.dy);
        const dx = Number.isFinite(rawDx) ? rawDx : 0;
        const dy = Number.isFinite(rawDy) ? rawDy : 0;
        const pwr = Number.isFinite(Number(a.power)) ? Number(a.power) : 0.85;
        fireSlingshot(p, dx === 0 && dy === 0 ? 0 : dx, dx === 0 && dy === 0 ? -1 : dy, pwr);
      } else if (a.kind === 'tap') {
        // Quick tap launches a crisp short hop toward tapped point
        const tx = clamp(Number.isFinite(Number(a.x)) ? Number(a.x) : 0.5, 0, 1);
        const ty = clamp(Number.isFinite(Number(a.y)) ? Number(a.y) : 0.5, 0, 1);
        fireSlingshot(p, tx - p.x, ty - p.y, 0.52);
      } else if (a.kind === 'move') {
        p.dx = clamp(Number.isFinite(Number(a.dx)) ? Number(a.dx) : 0, -1, 1);
        p.dy = clamp(Number.isFinite(Number(a.dy)) ? Number(a.dy) : 0, -1, 1);
      } else if (a.kind === 'btn' && a.id === 'dash') {
        const len = Math.hypot(p.dx, p.dy);
        fireSlingshot(p, len > 0.1 ? p.dx : 0.5 - p.x, len > 0.1 ? p.dy : 0.5 - p.y, 0.9);
      }
    },

    tick(dt, elapsed) {
      const theme = ROUND_THEMES[(roundNum - 1) % ROUND_THEMES.length];
      spinAngle += dt * theme.spin;
      centerBumperPulse = Math.max(0, centerBumperPulse - dt * 3.2);
      for (let i = impacts.length - 1; i >= 0; i--) {
        impacts[i].t -= dt;
        if (impacts[i].t <= 0) impacts.splice(i, 1);
      }

      if (subPhase === 'round_over') {
        subTimer -= dt;
        for (const p of players) {
          if (!p.alive && p.fallT < 1.2) {
            p.fallT += dt * 1.45;
            p.fallSpin += dt * 10;
          }
        }
        if (subTimer <= 0) {
          if (roundNum < totalRounds) setupRound(roundNum + 1);
          else ctx.finishNow('BUMPER CHAMPION CROWNED!!');
        }
        return;
      }

      radius = Math.max(theme.minR, radius - dt * 0.0085);

      for (const p of players) {
        if (!p.alive) {
          if (p.fallT < 1.2) {
            p.fallT += dt * 1.4;
            p.fallSpin += dt * 10;
            p.x += p.vx * dt * 0.45;
            p.y += p.vy * dt * 0.45;
          }
          continue;
        }
        p.launchCd = Math.max(0, p.launchCd - dt);
        p.dashFlash = Math.max(0, p.dashFlash - dt);
        p.squash = Math.max(0, p.squash - dt * 2.8);
        p.stun = Math.max(0, p.stun - dt);

        if (p.isBot && p.brain && p.launchCd <= 0 && p.brain.shouldThink(dt, 1.35)) {
          const fromCenter = dist(p.x, p.y, 0.5, 0.5);
          if (fromCenter > radius * 0.68) {
            // Rescue launch back toward center with human aim jitter
            const a = Math.atan2(0.5 - p.y, 0.5 - p.x) + (Math.random() - 0.5) * p.brain.aimJitter;
            fireSlingshot(p, Math.cos(a), Math.sin(a), 0.72 + Math.random() * 0.25);
          } else {
            const foes = players.filter((o) => o.alive && o.id !== p.id);
            if (foes.length) {
              const tgt = foes[Math.floor(Math.random() * foes.length)];
              const a = Math.atan2(tgt.y - p.y, tgt.x - p.x) + (Math.random() - 0.5) * p.brain.aimJitter * 1.3;
              const pwr = p.brain.wantsBlunder() ? 0.98 : 0.55 + Math.random() * 0.42;
              fireSlingshot(p, Math.cos(a), Math.sin(a), pwr);
            }
          }
        }

        // Gentle desktop keyboard steering support alongside slingshot
        if (!p.isBot && p.stun <= 0 && (p.dx !== 0 || p.dy !== 0)) {
          p.vx += p.dx * 0.85 * dt;
          p.vy += p.dy * 0.85 * dt;
        }

        // Subtle turntable centrifugal swirl
        const rx = p.x - 0.5;
        const ry = p.y - 0.5;
        const spinPush = theme.spin * 0.14;
        p.vx += -ry * spinPush * dt;
        p.vy += rx * spinPush * dt;

        const damp = Math.pow(theme.friction, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Pinball Center Star Bumper (Rounds 2 & 3!)
        if (theme.centerBumper) {
          const dC = dist(p.x, p.y, 0.5, 0.5);
          if (dC < 0.095) {
            const nx = (p.x - 0.5) / (dC || 0.01);
            const ny = (p.y - 0.5) / (dC || 0.01);
            p.x = 0.5 + nx * 0.102;
            p.y = 0.5 + ny * 0.102;
            p.vx = nx * 0.88;
            p.vy = ny * 0.88;
            p.squash = 0.7;
            centerBumperPulse = 1;
            impacts.push({ id: `cb_${Math.random().toString(36).slice(2, 7)}`, x: 0.5, y: 0.5, t: 0.32, color: '#FFE033' });
            ctx.emitEvent({ kind: 'bonk', x: 0.5, y: 0.5, word: 'PINBALL BOING!!' });
          }
        }
      }

      // Elastic inflatable bumper-ball collisions!
      const minSep = 0.11;
      for (let i = 0; i < players.length; i++) {
        const a = players[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < players.length; j++) {
          const b = players[j];
          if (!b.alive) continue;
          const d = dist(a.x, a.y, b.x, b.y);
          if (d < minSep && d > 0.0001) {
            const nx = (b.x - a.x) / d;
            const ny = (b.y - a.y) / d;
            const overlap = (minSep - d) * 0.56;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const spdA = Math.hypot(a.vx, a.vy);
            const spdB = Math.hypot(b.vx, b.vy);
            const boostA = a.dashFlash > 0 ? 1.55 : 1.0;
            const boostB = b.dashFlash > 0 ? 1.55 : 1.0;
            const knockOnB = Math.max(0.45, spdA * 1.18 * boostA);
            const knockOnA = Math.max(0.45, spdB * 1.18 * boostB);

            b.vx = b.vx * 0.25 + nx * knockOnB;
            b.vy = b.vy * 0.25 + ny * knockOnB;
            a.vx = a.vx * 0.25 - nx * knockOnA;
            a.vy = a.vy * 0.25 - ny * knockOnA;

            a.squash = 0.8;
            b.squash = 0.8;
            if (boostA > boostB) b.stun = 0.22;
            else if (boostB > boostA) a.stun = 0.22;

            a.lastHitBy = b.id; a.lastHitAt = elapsed;
            b.lastHitBy = a.id; b.lastHitAt = elapsed;

            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;
            impacts.push({ id: `hit_${Math.random().toString(36).slice(2, 7)}`, x: mx, y: my, t: 0.34, color: '#FFE033' });
            ctx.emitEvent({ kind: 'slap', x: mx, y: my, word: Math.max(knockOnA, knockOnB) > 0.85 ? 'MEGA BOING!!' : 'BOING!!' });
          }
        }
      }

      // Ring-out checks
      let aliveCount = 0;
      for (const p of players) {
        if (!p.alive) continue;
        if (dist(p.x, p.y, 0.5, 0.5) > radius + 0.025) {
          p.alive = false;
          p.fallT = 0.01;
          ctx.recordStat(p.id, 'disasters', 1);
          if (p.lastHitBy && elapsed - p.lastHitAt < 4.5) {
            const killer = players.find((x) => x.id === p.lastHitBy);
            if (killer) {
              killer.kos += 1;
              killer.score += 120;
              ctx.addPoints(killer.id, 120, 'Ring-Out KO!');
              ctx.recordStat(killer.id, 'kos', 1);
            }
          }
          ctx.emitEvent({ kind: 'ko', x: p.x, y: p.y, word: `${p.name.slice(0, 7)} RING OUT!!` });
        } else {
          aliveCount += 1;
        }
      }

      if (aliveCount <= 1 && players.length > 1) {
        finishRound();
      }
    },

    getSnapshot() {
      const theme = ROUND_THEMES[(roundNum - 1) % ROUND_THEMES.length];
      return {
        kind: 'bumper-studio',
        roundNum,
        totalRounds,
        subPhase,
        roundWinnerName,
        themeName: theme.name,
        rimColor: theme.rimColor,
        bgTint: theme.bgTint,
        radius,
        spinAngle,
        centerBumper: { active: theme.centerBumper, pulse: centerBumperPulse },
        impacts: impacts.map((im) => ({ ...im })),
        players: players.map((p) => ({
          id: p.id,
          name: p.name,
          castId: p.castId,
          ballColor: p.ballColor,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          alive: p.alive,
          fallT: p.fallT,
          fallSpin: p.fallSpin,
          dashFlash: p.dashFlash > 0,
          squash: p.squash,
          stun: p.stun > 0,
          edgeWarn: p.alive && dist(p.x, p.y, 0.5, 0.5) > radius * 0.78,
          roundWins: p.roundWins,
          kos: p.kos,
          ready: p.launchCd <= 0,
          launchCdFrac: clamp(p.launchCd / 0.54, 0, 1),
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.roundWins - a.roundWins || b.score - a.score || b.kos - a.kos);
      const top = sorted[0];
      if (top) ctx.addPoints(top.id, 140, 'Bumper King');
      return {
        winners: top ? [top.id] : [],
        headline: top ? `${top.name} RULED THE BUMPER RING!!` : 'BUMPER CHAOS!!',
      };
    },
  };
}

// =============================================================================
// 2. BANK-SHOT TANKS!! (Shell Shocked — Pull-Back Laser Aim + Tap Floor to Hop-Dodge!)
// =============================================================================
function createShellShocked(ctx) {
  const crates = [
    { id: 'c0', x: 0.25, y: 0.25, w: 0.14, h: 0.14, hp: 2 },
    { id: 'c1', x: 0.61, y: 0.25, w: 0.14, h: 0.14, hp: 2 },
    { id: 'c2', x: 0.25, y: 0.61, w: 0.14, h: 0.14, hp: 2 },
    { id: 'c3', x: 0.61, y: 0.61, w: 0.14, h: 0.14, hp: 2 },
    { id: 'c4', x: 0.44, y: 0.44, w: 0.12, h: 0.12, hp: 2 },
  ];
  const spawns = [
    { x: 0.14, y: 0.14 }, { x: 0.86, y: 0.14 },
    { x: 0.14, y: 0.86 }, { x: 0.86, y: 0.86 },
  ];

  let elapsed = 0;
  let wallInset = 0.05;
  let suddenDeathAnnounced = false;
  let megaPickup = null; // { x, y }
  let megaSpawnCd = 9.0;

  const players = ctx.players.map((p, i) => ({
    id: p.id,
    name: p.name,
    castId: p.castId,
    isBot: p.isBot,
    color: BALL_COLORS[i % BALL_COLORS.length],
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    x: spawns[i % spawns.length].x,
    y: spawns[i % spawns.length].y,
    tx: spawns[i % spawns.length].x,
    ty: spawns[i % spawns.length].y,
    hopT: 0,
    hopZ: 0,
    ang: Math.atan2(0.5 - spawns[i % spawns.length].y, 0.5 - spawns[i % spawns.length].x),
    hp: 3,
    alive: true,
    fireCd: 0.5,
    hitFlash: 0,
    megaReady: false,
    dx: 0,
    dy: 0,
    kills: 0,
    score: 0,
  }));

  let nextShellId = 1;
  const shells = [];

  function hitsCrate(x, y, pad = 0.025) {
    return crates.some((c) => c.hp > 0 && x > c.x - pad && x < c.x + c.w + pad && y > c.y - pad && y < c.y + c.h + pad);
  }

  function fireShell(p, dx, dy) {
    if (!p || !p.alive || p.fireCd > 0) return;
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const len = Math.hypot(dx, dy);
    if (!Number.isFinite(len) || len < 0.05) return;
    const ux = dx / len;
    const uy = dy / len;
    p.ang = Math.atan2(uy, ux);
    p.fireCd = 0.68;
    const isMega = Boolean(p.megaReady);
    p.megaReady = false;
    const lo = wallInset + 0.01;
    const hi = 1 - wallInset - 0.01;
    let sx = clamp(p.x + ux * 0.032, lo, hi);
    let sy = clamp(p.y + uy * 0.032, lo, hi);
    if (hitsCrate(sx, sy, 0.02)) {
      sx = p.x;
      sy = p.y;
    }
    const spd = isMega ? 0.92 : 0.72;
    shells.push({
      id: `sh_${nextShellId++}`,
      ownerId: p.id,
      color: p.color,
      x: sx,
      y: sy,
      vx: ux * spd,
      vy: uy * spd,
      bounces: 0,
      mega: isMega,
      safeTimer: 0.14,
      life: 2.8,
    });
    ctx.emitEvent({ kind: 'cannon', x: p.x, y: p.y, word: isMega ? '💥 MEGA SHELL!!' : '' });
  }

  function hopTo(p, tx, ty) {
    if (!p || !p.alive) return;
    const lo = wallInset + 0.04;
    const hi = 1 - wallInset - 0.04;
    const gx = clamp(Number.isFinite(tx) ? tx : 0.5, lo, hi);
    const gy = clamp(Number.isFinite(ty) ? ty : 0.5, lo, hi);
    if (hitsCrate(gx, gy, 0.03)) return;
    const d = dist(p.x, p.y, gx, gy);
    const step = Math.min(d, 0.28);
    if (step < 0.02) return;
    const nx = p.x + ((gx - p.x) / d) * step;
    const ny = p.y + ((gy - p.y) / d) * step;
    if (!hitsCrate(nx, ny, 0.03)) {
      p.tx = nx;
      p.ty = ny;
      p.hopT = 0.24;
      ctx.emitEvent({ kind: 'jump', x: p.x, y: p.y });
    }
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || !p.alive) return;
      if (a.kind === 'aim') {
        const adx = Number.isFinite(Number(a.dx)) ? Number(a.dx) : 0;
        const ady = Number.isFinite(Number(a.dy)) ? Number(a.dy) : 0;
        const len = Math.hypot(adx, ady);
        if (len > 0.1) p.ang = Math.atan2(ady, adx);
      } else if (a.kind === 'launch') {
        const rawDx = Number(a.dx);
        const rawDy = Number(a.dy);
        const hasVec = Number.isFinite(rawDx) && Number.isFinite(rawDy) && (rawDx !== 0 || rawDy !== 0);
        fireShell(p, hasVec ? rawDx : Math.cos(p.ang), hasVec ? rawDy : Math.sin(p.ang));
      } else if (a.kind === 'tap') {
        hopTo(p, Number(a.x), Number(a.y));
      } else if (a.kind === 'move') {
        p.dx = clamp(Number.isFinite(Number(a.dx)) ? Number(a.dx) : 0, -1, 1);
        p.dy = clamp(Number.isFinite(Number(a.dy)) ? Number(a.dy) : 0, -1, 1);
      } else if (a.kind === 'btn' && a.id === 'fire') {
        fireShell(p, Math.cos(p.ang), Math.sin(p.ang));
      }
    },

    tick(dt) {
      elapsed += dt;

      // Final-10s Sudden-Death shrinking laser walls!
      if (elapsed >= 20) {
        if (!suddenDeathAnnounced) {
          suddenDeathAnnounced = true;
          ctx.emitEvent({ kind: 'buzzer', x: 0.5, y: 0.14, word: '⚠️ SUDDEN DEATH WALLS!!' });
        }
        wallInset = Math.min(0.18, wallInset + dt * 0.013);
      }

      // Periodic MEGA SHELL pickup on an open lane spot
      if (!megaPickup) {
        megaSpawnCd -= dt;
        if (megaSpawnCd <= 0) {
          const spots = [{ x: 0.5, y: 0.22 }, { x: 0.5, y: 0.78 }, { x: 0.22, y: 0.5 }, { x: 0.78, y: 0.5 }];
          megaPickup = spots[Math.floor(Math.random() * spots.length)];
          ctx.emitEvent({ kind: 'reveal', x: megaPickup.x, y: megaPickup.y, word: '💥 MEGA SHELL SPAWNED!!' });
        }
      }

      const lo = wallInset + 0.035;
      const hi = 1 - wallInset - 0.035;

      for (const p of players) {
        if (!p.alive) continue;
        p.fireCd = Math.max(0, p.fireCd - dt);
        p.hitFlash = Math.max(0, p.hitFlash - dt);

        if (p.hopT > 0) {
          p.hopT = Math.max(0, p.hopT - dt);
          const k = 1 - p.hopT / 0.24;
          p.x += (p.tx - p.x) * Math.min(1, dt * 15);
          p.y += (p.ty - p.y) * Math.min(1, dt * 15);
          p.hopZ = Math.sin(k * Math.PI) * 0.09;
        } else {
          p.hopZ = 0;
        }

        if (!p.isBot && (p.dx !== 0 || p.dy !== 0)) {
          const nx = clamp(p.x + p.dx * 0.34 * dt, lo, hi);
          const ny = clamp(p.y + p.dy * 0.34 * dt, lo, hi);
          if (!hitsCrate(nx, ny, 0.03)) { p.x = nx; p.y = ny; p.tx = nx; p.ty = ny; }
        }

        // Push inward as Sudden-Death walls close!
        p.x = clamp(p.x, lo, hi);
        p.y = clamp(p.y, lo, hi);

        // Grab MEGA SHELL pickup!
        if (megaPickup && dist(p.x, p.y, megaPickup.x, megaPickup.y) < 0.075) {
          p.megaReady = true;
          p.score += 50;
          ctx.addPoints(p.id, 50, 'Mega Shell!');
          ctx.emitEvent({ kind: 'pop', x: megaPickup.x, y: megaPickup.y, word: `${p.name.slice(0, 7)} MEGA SHELL!! 💥` });
          megaPickup = null;
          megaSpawnCd = 10.0;
        }

        if (p.isBot && p.brain && p.brain.shouldThink(dt, 1.35)) {
          const foes = players.filter((o) => o.alive && o.id !== p.id);
          if (foes.length) {
            const tgt = foes[Math.floor(Math.random() * foes.length)];
            const ang = Math.atan2(tgt.y - p.y, tgt.x - p.x) + (Math.random() - 0.5) * p.brain.aimJitter * 1.4;
            p.ang = ang;
            if (p.fireCd <= 0 && Math.random() < 0.62) {
              fireShell(p, Math.cos(ang), Math.sin(ang));
            } else if (Math.random() < 0.45) {
              hopTo(p, p.x + (Math.random() - 0.5) * 0.36, p.y + (Math.random() - 0.5) * 0.36);
            }
          }
        }
      }

      // Move & bounce foam shells (cracking/shattering destructible crates!)
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        s.life -= dt;
        s.safeTimer = Math.max(0, (s.safeTimer || 0) - dt);
        let nx = s.x + s.vx * dt;
        let ny = s.y + s.vy * dt;

        let bounced = false;
        if (nx < wallInset || nx > 1 - wallInset) {
          s.vx = -s.vx;
          nx = clamp(nx, wallInset + 0.002, 1 - wallInset - 0.002);
          bounced = true;
        }
        if (ny < wallInset || ny > 1 - wallInset) {
          s.vy = -s.vy;
          ny = clamp(ny, wallInset + 0.002, 1 - wallInset - 0.002);
          bounced = true;
        }

        for (const c of crates) {
          if (c.hp <= 0) continue;
          if (nx > c.x - 0.02 && nx < c.x + c.w + 0.02 && ny > c.y - 0.02 && ny < c.y + c.h + 0.02) {
            c.hp -= s.mega ? 2 : 1;
            if (c.hp <= 0) {
              ctx.emitEvent({ kind: 'bonk', x: c.x + c.w * 0.5, y: c.y + c.h * 0.5, word: 'CRATE SHATTER!! 🪵' });
              if (!s.mega) {
                const prevInX = s.x > c.x - 0.02 && s.x < c.x + c.w + 0.02;
                if (prevInX) s.vy = -s.vy;
                else s.vx = -s.vx;
                bounced = true;
              }
            } else {
              const prevInX = s.x > c.x - 0.02 && s.x < c.x + c.w + 0.02;
              if (prevInX) s.vy = -s.vy;
              else s.vx = -s.vx;
              bounced = true;
              ctx.emitEvent({ kind: 'pop', x: c.x + c.w * 0.5, y: c.y + c.h * 0.5, word: 'CRACK!!' });
            }
            break;
          }
        }
        if (bounced) {
          s.bounces += 1;
          ctx.emitEvent({ kind: 'pop', x: s.x, y: s.y });
          if (s.bounces > 3) { shells.splice(i, 1); continue; }
          if (!hitsCrate(nx, ny, 0.02)) { s.x = nx; s.y = ny; }
        } else {
          s.x = nx;
          s.y = ny;
        }

        if (s.life <= 0) { shells.splice(i, 1); continue; }

        let hit = false;
        for (const p of players) {
          if (!p.alive || p.hopZ > 0.045) continue;
          if (p.id === s.ownerId && (s.bounces === 0 || s.safeTimer > 0)) continue;
          if (dist(s.x, s.y, p.x, p.y) < (s.mega ? 0.075 : 0.062)) {
            p.hp -= s.mega ? 2 : 1;
            p.hitFlash = 0.35;
            const shooter = players.find((x) => x.id === s.ownerId);
            const isBank = s.bounces > 0;
            const pts = s.mega ? 180 : isBank ? 160 : 95;
            if (shooter && shooter.id !== p.id) {
              shooter.score += pts;
              ctx.addPoints(shooter.id, pts, s.mega ? 'MEGA BLAST!!' : isBank ? 'BANK SHOT!!' : 'Direct Hit');
              ctx.recordStat(shooter.id, 'fastHits', 1);
            }
            if (p.hp <= 0) {
              p.alive = false;
              if (shooter && shooter.id !== p.id) {
                shooter.kills += 1;
                ctx.recordStat(shooter.id, 'kos', 1);
              }
              ctx.recordStat(p.id, 'disasters', 1);
              ctx.emitEvent({ kind: 'ko', x: p.x, y: p.y, word: s.mega ? 'MEGA TANK KO!! 💥' : isBank ? 'BANK-SHOT KO!!' : 'FOAMED OUT!!' });
            } else {
              ctx.emitEvent({ kind: 'bonk', x: p.x, y: p.y, word: s.mega ? 'MEGA HIT -2❤️!!' : isBank ? 'BANK SHOT +160!!' : 'BONK!!' });
            }
            hit = true;
            break;
          }
        }
        if (hit) shells.splice(i, 1);
      }

      const alive = players.filter((p) => p.alive);
      if (alive.length <= 1 && players.length > 1) {
        if (alive[0]) {
          alive[0].score += 180;
          ctx.addPoints(alive[0].id, 180, 'Last Tank Standing');
          ctx.recordStat(alive[0].id, 'survivals', 1);
        }
        ctx.finishNow(alive[0] ? `${alive[0].name} OWNS THE WAREHOUSE!!` : 'DOUBLE FOAM KO!!');
      }
    },

    getSnapshot() {
      return {
        kind: 'shell-shocked-studio',
        wallInset,
        suddenDeath: suddenDeathAnnounced,
        megaPickup,
        crates: crates.filter((c) => c.hp > 0).map((c) => ({ id: c.id, x: c.x, y: c.y, w: c.w, h: c.h, hp: c.hp })),
        shells: shells.map((s) => ({ id: s.id, x: s.x, y: s.y, bank: s.bounces > 0, mega: s.mega, color: s.color })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, color: p.color,
          x: p.x, y: p.y, hopZ: p.hopZ, ang: p.ang, hp: p.hp, alive: p.alive,
          hitFlash: p.hitFlash > 0, megaReady: p.megaReady, ready: p.fireCd <= 0,
          fireCdFrac: clamp(p.fireCd / 0.68, 0, 1),
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || b.score - a.score || b.hp - a.hp);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} IS BANK-SHOT ACE!!` : 'WAREHOUSE STANDOFF!!',
      };
    },
  };
}

// =============================================================================
// 3. HEX-HOP PANIC!! (Hexagon Heat — Tap Any Hex to Boing-Leap & Stomp-Bounce Rivals!)
// =============================================================================
function createHexDropPanic(ctx) {
  const HEX_SPECS = [
    { id: 0, name: 'GOLD',    color: '#FFE033', emoji: '⭐', x: 0.50, y: 0.52 },
    { id: 1, name: 'MAGENTA', color: '#FF2E88', emoji: '💖', x: 0.50, y: 0.24 },
    { id: 2, name: 'CYAN',    color: '#1DE9E9', emoji: '💎', x: 0.74, y: 0.38 },
    { id: 3, name: 'MINT',    color: '#2EE89E', emoji: '🍀', x: 0.74, y: 0.66 },
    { id: 4, name: 'ORANGE',  color: '#FF5A26', emoji: '🔥', x: 0.50, y: 0.80 },
    { id: 5, name: 'PURPLE',  color: '#A855F7', emoji: '🔮', x: 0.26, y: 0.66 },
    { id: 6, name: 'LIME',    color: '#A8F53B', emoji: '⚡', x: 0.26, y: 0.38 },
  ];
  const HEX_R = 0.135;

  let roundNum = 1;
  let subPhase = 'announce'; // announce | fakeout | shake | drop | rise
  let safeHex = 0;
  let fakeHex = -1;
  let phaseTimer = 2.0;
  let sinkProgress = 0;
  const ripples = [];

  const players = ctx.players.map((p, i) => ({
    id: p.id,
    name: p.name,
    castId: p.castId,
    isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    hexId: 0,
    x: 0.50 + Math.cos(i * 1.57) * 0.055,
    y: 0.52 + Math.sin(i * 1.57) * 0.055,
    sx: 0.50, sy: 0.52,
    tx: 0.50 + Math.cos(i * 1.57) * 0.055,
    ty: 0.52 + Math.sin(i * 1.57) * 0.055,
    hopT: 0,
    hopDur: 0.22,
    hopZ: 0,
    alive: true,
    fallT: 0,
    stun: 0,
    score: 0,
    survivals: 0,
  }));

  function nearestHex(x, y) {
    let best = 0;
    let bestD = 999;
    for (const h of HEX_SPECS) {
      const d = dist(x, y, h.x, h.y);
      if (d < bestD) { bestD = d; best = h.id; }
    }
    return best;
  }

  function leapToHex(p, targetHexId, offsetJitter = 0.045) {
    if (!p || !p.alive || p.stun > 0 || p.hopT > 0.05) return;
    if (subPhase === 'drop' && targetHexId !== safeHex) return;
    const hx = HEX_SPECS[targetHexId];
    if (!hx) return;
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * offsetJitter;
    p.sx = p.x;
    p.sy = p.y;
    p.tx = hx.x + Math.cos(ang) * rad;
    p.ty = hx.y + Math.sin(ang) * rad;
    p.hexId = targetHexId;
    p.hopDur = 0.22;
    p.hopT = p.hopDur;
    ctx.emitEvent({ kind: 'jump', x: p.x, y: p.y });
  }

  function onLandStomp(p) {
    ripples.push({ id: `rp_${Math.random().toString(36).slice(2, 7)}`, x: p.x, y: p.y, t: 0.34, color: HEX_SPECS[p.hexId]?.color || '#FFE033' });
    // Mario Party / Smash Ground-Pound: landing near a rival bounces them hard toward the edge!
    for (const o of players) {
      if (!o.alive || o.id === p.id || o.hopT > 0.06) continue;
      const d = dist(p.x, p.y, o.x, o.y);
      if (d < 0.16) {
        const ang = Math.atan2(o.y - p.y, o.x - p.x);
        const push = d < 0.075 ? 0.175 : 0.135;
        o.x = clamp(o.x + Math.cos(ang) * push, 0.10, 0.90);
        o.y = clamp(o.y + Math.sin(ang) * push, 0.10, 0.90);
        o.tx = o.x; o.ty = o.y;
        o.hexId = nearestHex(o.x, o.y);
        o.stun = 0.34;
        p.score += 35;
        ctx.addPoints(p.id, 35, d < 0.075 ? 'HEAD-BOUNCE!!' : 'Stomp Push!');
        ctx.emitEvent({ kind: 'slap', x: o.x, y: o.y, word: d < 0.075 ? 'HEAD-BOUNCE!! 💥' : 'STOMP BONK!!' });
      }
    }
  }

  function doSwipeShove(p, dx, dy) {
    if (!p || !p.alive || p.stun > 0) return;
    const len = Math.hypot(dx, dy);
    if (!Number.isFinite(len) || len < 0.05) return;
    const ux = dx / len;
    const uy = dy / len;
    let shovedAny = false;
    for (const o of players) {
      if (!o.alive || o.id === p.id) continue;
      const d = dist(p.x, p.y, o.x, o.y);
      if (d < 0.21) {
        o.x = clamp(o.x + ux * 0.165, 0.10, 0.90);
        o.y = clamp(o.y + uy * 0.165, 0.10, 0.90);
        o.tx = o.x; o.ty = o.y;
        o.hexId = nearestHex(o.x, o.y);
        o.stun = 0.36;
        p.score += 45;
        ctx.addPoints(p.id, 45, 'Body Shove! 💨');
        ctx.recordStat(p.id, 'fastHits', 1);
        ctx.emitEvent({ kind: 'slap', x: o.x, y: o.y, word: 'SHOVED!! 💨' });
        shovedAny = true;
      }
    }
    if (!shovedAny) {
      const target = nearestHex(p.x + ux * 0.25, p.y + uy * 0.25);
      leapToHex(p, target);
    }
  }

  function startWave() {
    safeHex = Math.floor(Math.random() * HEX_SPECS.length);
    const doFakeout = roundNum >= 2 && Math.random() < 0.48;
    if (doFakeout) {
      fakeHex = (safeHex + 1 + Math.floor(Math.random() * 6)) % HEX_SPECS.length;
      subPhase = 'fakeout';
      phaseTimer = Math.max(0.82, 1.22 - roundNum * 0.05);
      ctx.emitEvent({ kind: 'pop', word: `${HEX_SPECS[fakeHex].emoji} ${HEX_SPECS[fakeHex].name}?` });
    } else {
      fakeHex = -1;
      subPhase = 'announce';
      phaseTimer = Math.max(1.0, 1.85 - roundNum * 0.11);
      ctx.emitEvent({ kind: 'pop', word: `${HEX_SPECS[safeHex].emoji} HOP TO ${HEX_SPECS[safeHex].name}!!` });
    }
  }

  startWave();

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || !p.alive) return;
      if (a.kind === 'tap') {
        const hid = nearestHex(clamp(Number.isFinite(Number(a.x)) ? Number(a.x) : 0.5, 0, 1), clamp(Number.isFinite(Number(a.y)) ? Number(a.y) : 0.5, 0, 1));
        leapToHex(p, hid);
      } else if (a.kind === 'swipe') {
        doSwipeShove(p, Number.isFinite(Number(a.dx)) ? Number(a.dx) : 0, Number.isFinite(Number(a.dy)) ? Number(a.dy) : 0);
      } else if (a.kind === 'move' && (Math.abs(a.dx || 0) > 0.3 || Math.abs(a.dy || 0) > 0.3)) {
        const target = nearestHex(p.x + (a.dx || 0) * 0.26, p.y + (a.dy || 0) * 0.26);
        if (target !== p.hexId) leapToHex(p, target);
      }
    },

    tick(dt) {
      phaseTimer -= dt;
      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].t -= dt;
        if (ripples[i].t <= 0) ripples.splice(i, 1);
      }

      if (subPhase === 'fakeout' && phaseTimer <= 0) {
        subPhase = 'announce';
        fakeHex = -1;
        phaseTimer = Math.max(0.92, 1.5 - roundNum * 0.1);
        ctx.emitEvent({ kind: 'rimshot', word: `FAKE-OUT!! ${HEX_SPECS[safeHex].emoji} ${HEX_SPECS[safeHex].name}!!` });
      } else if (subPhase === 'announce' && phaseTimer <= 0) {
        subPhase = 'shake';
        phaseTimer = 0.72;
        ctx.emitEvent({ kind: 'drumroll', word: 'HOLD ON!!' });
      } else if (subPhase === 'shake' && phaseTimer <= 0) {
        subPhase = 'drop';
        phaseTimer = 1.35;
        sinkProgress = 0.05;
        ctx.emitEvent({ kind: 'splash', word: 'PLUNGE!! 💦' });
        const safe = HEX_SPECS[safeHex];
        const wavePts = 90 + (roundNum - 1) * 20;
        for (const p of players) {
          if (!p.alive) continue;
          const onSafe = dist(p.x, p.y, safe.x, safe.y) <= HEX_R + 0.025;
          if (!onSafe) {
            p.alive = false;
            p.fallT = 0.01;
            p.score = Math.max(0, p.score - 60);
            ctx.addPoints(p.id, -60, 'Lagoon Splash! 💦');
            ctx.recordStat(p.id, 'disasters', 1);
            ctx.emitEvent({ kind: 'ko', x: p.x, y: p.y, word: `${p.name.slice(0, 7)} SPLASH -60!!` });
          } else {
            p.survivals += 1;
            p.score += wavePts;
            ctx.addPoints(p.id, wavePts, `Wave ${roundNum} Safe!`);
            ctx.recordStat(p.id, 'survivals', 1);
          }
        }
      } else if (subPhase === 'drop') {
        sinkProgress = Math.min(1, sinkProgress + dt * 2.6);
        if (phaseTimer <= 0) {
          if (roundNum >= 5) {
            const top = [...players].sort((a, b) => b.score - a.score)[0];
            if (top) {
              top.score += 120;
              ctx.addPoints(top.id, 120, 'Hex Champion!');
            }
            ctx.finishNow(top ? `${top.name} CONQUERED ALL 5 WAVES!!` : 'LAGOON COMPLETE!!');
            return;
          }
          subPhase = 'rise';
          phaseTimer = 0.55;
        }
      } else if (subPhase === 'rise') {
        sinkProgress = Math.max(0, sinkProgress - dt * 2.6);
        if (phaseTimer <= 0) {
          sinkProgress = 0;
          // Respawn splashed stars wet on center hex so nobody sits out dead for 30s!
          for (let idx = 0; idx < players.length; idx++) {
            const p = players[idx];
            if (!p.alive) {
              const a = (idx / Math.max(1, players.length)) * Math.PI * 2;
              p.alive = true;
              p.fallT = 0;
              p.hexId = 0;
              p.x = 0.5 + Math.cos(a) * 0.05;
              p.y = 0.5 + Math.sin(a) * 0.05;
              p.tx = p.x; p.ty = p.y;
            }
          }
          roundNum += 1;
          startWave();
        }
      }

      // Update player hops & humanized bots
      for (const p of players) {
        if (!p.alive) {
          if (p.fallT < 1.2) p.fallT += dt * 1.5;
          continue;
        }
        p.stun = Math.max(0, p.stun - dt);
        if (p.hopT > 0) {
          p.hopT = Math.max(0, p.hopT - dt);
          const k = 1 - p.hopT / p.hopDur;
          p.x = p.sx + (p.tx - p.sx) * k;
          p.y = p.sy + (p.ty - p.sy) * k;
          p.hopZ = Math.sin(k * Math.PI) * 0.14;
          if (p.hopT <= 0) {
            p.x = p.tx; p.y = p.ty; p.hopZ = 0;
            onLandStomp(p);
          }
        }

        if (p.isBot && p.brain && p.hopT <= 0 && (subPhase === 'announce' || subPhase === 'fakeout' || subPhase === 'shake')) {
          if (p.brain.shouldThink(dt, subPhase === 'shake' ? 0.6 : 1.05)) {
            const shown = subPhase === 'fakeout' ? fakeHex : safeHex;
            const pick = p.brain.wantsBlunder() ? Math.floor(Math.random() * HEX_SPECS.length) : shown;
            if (p.hexId !== pick || Math.random() < 0.18) {
              leapToHex(p, pick);
            }
          }
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'hex-drop-panic',
        roundNum,
        subPhase,
        safeHex: subPhase === 'fakeout' ? fakeHex : safeHex,
        isFakeout: subPhase === 'fakeout',
        sinkProgress,
        hexes: HEX_SPECS,
        ripples: ripples.map((r) => ({ ...r })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: p.x, y: p.y, hopZ: p.hopZ, alive: p.alive, fallT: p.fallT,
          stun: p.stun > 0, survivals: p.survivals,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} STAYED DRY ON THE HEXES!!` : 'FOAM PARTY!!',
      };
    },
  };
}

// =============================================================================
// 4. BOOK-SQUIRM LIVE!! (Booksquirm — Tap Cutouts to Spring-Dive + Swipe to Shove!)
// =============================================================================
function createSafeZoneStampede(ctx) {
  const PAGE_THEMES = [
    { title: 'BONK WEEKLY', bg: '#FF2E88', accent: '#FFE033', tag: 'COVER STORY!!' },
    { title: 'RAMEN TIMES', bg: '#FF5A26', accent: '#1DE9E9', tag: 'EXTRA SPICY!!' },
    { title: 'STAR GOSSIP', bg: '#7C4DFF', accent: '#2EE89E', tag: 'EXCLUSIVE!!' },
    { title: 'CH 88 SPECIAL', bg: '#00C896', accent: '#FFE033', tag: 'BREAKING!!' },
  ];

  let pageNum = 1;
  let subPhase = 'shadow'; // shadow | slam | flip
  let phaseTimer = 2.6;
  let slamProgress = 0;
  let flipProgress = 0;
  let cutouts = [];
  let pageTheme = PAGE_THEMES[0];

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    x: 0.25 + (i % 2) * 0.5,
    y: 0.32 + Math.floor(i / 2) * 0.36,
    sx: 0.5, sy: 0.5, tx: 0.5, ty: 0.5,
    diveT: 0, diveDur: 0.22, hopZ: 0,
    squished: false,
    squishCount: 0,
    survivals: 0,
    score: 0,
    stun: 0,
  }));

  function spawnPage() {
    pageTheme = PAGE_THEMES[(pageNum - 1) % PAGE_THEMES.length];
    subPhase = 'shadow';
    slamProgress = 0;
    flipProgress = 0;
    phaseTimer = Math.max(1.55, 2.75 - pageNum * 0.16);
    const count = pageNum <= 2 ? 2 : 1;
    const shapes = ['circle', 'star', 'rect'];
    cutouts = [];
    for (let i = 0; i < count; i++) {
      const r = Math.max(0.115, 0.165 - pageNum * 0.008);
      cutouts.push({
        id: i,
        shape: shapes[(pageNum + i) % shapes.length],
        x: count === 2 ? (i === 0 ? 0.28 + Math.random() * 0.12 : 0.60 + Math.random() * 0.12) : 0.25 + Math.random() * 0.5,
        y: 0.26 + Math.random() * 0.48,
        r,
      });
    }
    players.forEach((p) => { p.squished = false; });
    ctx.emitEvent({ kind: 'pop', word: `PAGE #${pageNum}: FIND THE CUTOUT!!` });
  }

  function diveTo(p, tx, ty) {
    if (!p || subPhase !== 'shadow' || p.stun > 0) return;
    p.sx = p.x; p.sy = p.y;
    p.tx = clamp(tx, 0.1, 0.9);
    p.ty = clamp(ty, 0.12, 0.88);
    p.diveDur = Math.max(0.16, Math.min(0.28, dist(p.x, p.y, p.tx, p.ty) * 0.55));
    p.diveT = p.diveDur;
    ctx.emitEvent({ kind: 'jump', x: p.x, y: p.y });
  }

  function shoveDir(p, dx, dy) {
    if (!p || subPhase !== 'shadow' || p.stun > 0) return;
    for (const o of players) {
      if (o.id === p.id) continue;
      if (dist(p.x, p.y, o.x, o.y) < 0.22) {
        o.x = clamp(o.x + dx * 0.16, 0.1, 0.9);
        o.y = clamp(o.y + dy * 0.16, 0.12, 0.88);
        o.tx = o.x; o.ty = o.y;
        o.stun = 0.35;
        ctx.emitEvent({ kind: 'slap', x: o.x, y: o.y, word: 'SHOVED!!' });
      }
    }
  }

  spawnPage();

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if (a.kind === 'tap') diveTo(p, Number(a.x) || 0.5, Number(a.y) || 0.5);
      else if (a.kind === 'swipe') shoveDir(p, Number(a.dx) || 1, Number(a.dy) || 0);
      else if (a.kind === 'move' && (a.dx || a.dy)) {
        diveTo(p, p.x + (a.dx || 0) * 0.18, p.y + (a.dy || 0) * 0.18);
      }
    },

    tick(dt) {
      phaseTimer -= dt;
      if (subPhase === 'shadow') {
        const total = Math.max(1.55, 2.75 - pageNum * 0.16);
        slamProgress = clamp(1 - phaseTimer / total, 0, 1);

        for (const p of players) {
          p.stun = Math.max(0, p.stun - dt);
          if (p.diveT > 0) {
            p.diveT = Math.max(0, p.diveT - dt);
            const k = 1 - p.diveT / p.diveDur;
            p.x = p.sx + (p.tx - p.sx) * k;
            p.y = p.sy + (p.ty - p.sy) * k;
            p.hopZ = Math.sin(k * Math.PI) * 0.11;
          } else {
            p.hopZ = 0;
          }

          if (p.isBot && p.brain && p.diveT <= 0 && p.brain.shouldThink(dt, 1.1)) {
            const c = cutouts[Math.floor(Math.random() * cutouts.length)];
            if (c) {
              const jitter = p.brain.wantsBlunder() ? c.r * 1.45 : c.r * 0.45;
              const a = Math.random() * Math.PI * 2;
              diveTo(p, c.x + Math.cos(a) * jitter, c.y + Math.sin(a) * jitter);
            }
          }
        }

        if (phaseTimer <= 0) {
          subPhase = 'slam';
          slamProgress = 1;
          phaseTimer = 1.65;
          ctx.emitEvent({ kind: 'mallet', word: 'SLAM!! 📖💥' });
          for (const p of players) {
            const safe = cutouts.some((c) => dist(p.x, p.y, c.x, c.y) <= c.r + 0.015);
            if (safe) {
              p.squished = false;
              p.survivals += 1;
              p.score += 110;
              ctx.addPoints(p.id, 110, `Page #${pageNum} Safe!`);
              ctx.recordStat(p.id, 'survivals', 1);
            } else {
              p.squished = true;
              p.squishCount += 1;
              ctx.recordStat(p.id, 'disasters', 1);
              ctx.emitEvent({ kind: 'bonk', x: p.x, y: p.y, word: '🥞 PANCAKED!!' });
            }
          }
        }
      } else if (subPhase === 'slam') {
        if (phaseTimer <= 0) {
          if (pageNum >= 6) {
            ctx.finishNow('BOOK-SQUIRM EDITION PRINTED!!');
            return;
          }
          subPhase = 'flip';
          phaseTimer = 0.52;
          flipProgress = 0;
        }
      } else if (subPhase === 'flip') {
        flipProgress = clamp(1 - phaseTimer / 0.52, 0, 1);
        if (phaseTimer <= 0) {
          pageNum += 1;
          spawnPage();
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'safe-zone-stampede',
        pageNum,
        totalPages: 6,
        subPhase,
        slamProgress,
        flipProgress,
        pageTheme,
        cutouts,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: p.x, y: p.y, hopZ: p.hopZ, squished: p.squished, survivals: p.survivals, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score || a.squishCount - b.squishCount);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} DODGED EVERY PAGE SLAM!!` : 'PANCAKE EDITION!!',
      };
    },
  };
}

// =============================================================================
// 5. MIKAN SAYS: POSE!! (Shy Guy Says — Big 4-Pose Cards + Swipe + Slow-Lift Fake-Outs!)
// =============================================================================
function createMikanSays(ctx) {
  const CUES = [
    { id: 0, icon: '🎬', label: 'ACTION!', color: '#FF2E88' },
    { id: 1, icon: '✂️', label: 'CUT!',    color: '#1DE9E9' },
    { id: 2, icon: '🌟', label: 'STAR!',   color: '#FFE033' },
    { id: 3, icon: '🦆', label: 'QUACK!',  color: '#2EE89E' },
  ];

  let roundNum = 1;
  let subPhase = 'tease'; // tease | lock | result
  let activeCue = 0;
  let fakeCue = -1;
  let liftProgress = 0;
  let timer = 1.1;

  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    pick: -1,
    fell: false,
    score: 0,
    streak: 0,
    botPicked: false,
  }));

  function nextPose() {
    activeCue = Math.floor(Math.random() * 4);
    const isFake = roundNum >= 2 && Math.random() < 0.45;
    fakeCue = isFake ? (activeCue + 1 + Math.floor(Math.random() * 3)) % 4 : -1;
    subPhase = 'tease';
    liftProgress = 0;
    timer = isFake ? 1.15 : 0.65;
    players.forEach((p) => { p.pick = -1; p.fell = false; p.botPicked = false; });
  }

  function submitPose(p, cid) {
    if (!p || p.pick >= 0) return;
    if (subPhase === 'tease') {
      // Fell for Mikan's fake-out or jumped the gun!
      p.pick = cid;
      p.fell = true;
      p.streak = 0;
      ctx.recordStat(p.id, 'disasters', 1);
      ctx.emitEvent({ kind: 'wrong', word: `${p.name.slice(0, 7)} TRICKED!!` });
      return;
    }
    if (subPhase === 'lock') {
      p.pick = cid;
      if (cid === activeCue) {
        p.streak += 1;
        const pts = 95 + Math.min(60, Math.round(timer * 45)) + p.streak * 15;
        p.score += pts;
        ctx.addPoints(p.id, pts, p.streak >= 3 ? 'Pose Streak!' : 'Nailed Pose!');
        ctx.recordStat(p.id, 'fastHits', 1);
        ctx.emitEvent({ kind: 'pop', word: `${CUES[cid].icon} +${pts}!!` });
      } else {
        p.fell = true;
        p.streak = 0;
        ctx.recordStat(p.id, 'disasters', 1);
        ctx.emitEvent({ kind: 'wrong', word: 'TRAPDOOR!! 🕳️' });
      }
    }
  }

  nextPose();

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || a.kind !== 'btn') return;
      const cid = Number(a.id);
      if (cid >= 0 && cid <= 3) submitPose(p, cid);
    },

    tick(dt) {
      timer -= dt;
      if (subPhase === 'tease') {
        liftProgress = clamp(liftProgress + dt * 1.1, 0, 0.72);
        // Clumsy bots sometimes fall for fake-outs!
        for (const p of players) {
          if (p.isBot && !p.botPicked && fakeCue >= 0 && liftProgress > 0.45 && p.brain.shouldThink(dt, 1.8)) {
            if (p.brain.wantsBlunder()) {
              p.botPicked = true;
              submitPose(p, fakeCue);
            }
          }
        }
        if (timer <= 0) {
          subPhase = 'lock';
          liftProgress = 1;
          timer = Math.max(1.25, 2.15 - roundNum * 0.11);
          ctx.emitEvent({ kind: 'pop', word: `MIKAN SAYS: ${CUES[activeCue].icon} ${CUES[activeCue].label}` });
        }
      } else if (subPhase === 'lock') {
        for (const p of players) {
          if (p.isBot && p.pick < 0 && p.brain.shouldThink(dt, 0.95)) {
            const pick = p.brain.wantsBlunder() ? Math.floor(Math.random() * 4) : activeCue;
            submitPose(p, pick);
          }
        }
        if (timer <= 0 || players.every((p) => p.pick >= 0)) {
          for (const p of players) {
            if (p.pick < 0) {
              p.fell = true;
              p.streak = 0;
              ctx.recordStat(p.id, 'disasters', 1);
            }
          }
          subPhase = 'result';
          timer = 1.1;
        }
      } else if (subPhase === 'result') {
        if (timer <= 0) {
          if (roundNum >= 8) {
            ctx.finishNow('MIKAN SAYS: THAT’S A WRAP!!');
            return;
          }
          roundNum += 1;
          nextPose();
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'mikan-says',
        roundNum,
        totalRounds: 8,
        subPhase,
        cues: CUES,
        activeCue: subPhase === 'tease' ? fakeCue : activeCue,
        isFakeout: subPhase === 'tease' && fakeCue >= 0,
        liftProgress,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          pick: p.pick, fell: p.fell, score: p.score, streak: p.streak,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} IS MIKAN’S FAVORITE STAR!!` : 'TRAPDOOR CHAOS!!',
      };
    },
  };
}

// =============================================================================
// 6. PIGEON DODGEBALL!! (Pushy Penguins — Vertical Portrait Rooftop Rail Slide + Flick-Up Hurdle!)
// =============================================================================
function createPushyPigeons(ctx) {
  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    x: 0.2 + (i / Math.max(1, ctx.players.length - 1 || 1)) * 0.6,
    targetX: 0.2 + (i / Math.max(1, ctx.players.length - 1 || 1)) * 0.6,
    y: 0.78,
    hopZ: 0,
    hopT: 0,
    alive: true,
    knockT: 0,
    score: 0,
    hurdles: 0,
  }));

  let nextPid = 1;
  const pigeons = [];
  let spawnCd = 0.6;
  let scoreTick = 0;

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || !p.alive) return;
      if (a.kind === 'rail') {
        p.targetX = clamp(Number(a.x) || 0.5, 0.08, 0.92);
      } else if (a.kind === 'tap') {
        p.targetX = clamp(Number(a.x) || 0.5, 0.08, 0.92);
      } else if (a.kind === 'move') {
        p.targetX = clamp(p.targetX + (Number(a.dx) || 0) * 0.07, 0.08, 0.92);
      } else if (a.kind === 'btn' && a.id === 'hop' && p.hopT <= 0) {
        p.hopT = 0.44;
        ctx.emitEvent({ kind: 'jump', x: p.x, y: p.y });
      }
    },

    tick(dt, elapsed) {
      spawnCd -= dt;
      scoreTick += dt;
      if (spawnCd <= 0) {
        spawnCd = Math.max(0.24, 0.56 - elapsed * 0.008);
        const roll = Math.random();
        const type = roll < 0.14 ? 'crumb' : roll < 0.36 ? 'chonker' : 'normal';
        pigeons.push({
          id: `pg_${nextPid++}`,
          type, // normal (can hurdle) | chonker (must weave!) | crumb (golden bonus!)
          x: 0.1 + Math.random() * 0.8,
          y: -0.06,
          vy: type === 'chonker' ? 0.30 + elapsed * 0.004 : 0.42 + elapsed * 0.006,
          r: type === 'chonker' ? 0.082 : type === 'crumb' ? 0.048 : 0.052,
          hurdledBy: {},
        });
      }

      // Move pigeons down the vertical rooftop!
      for (let i = pigeons.length - 1; i >= 0; i--) {
        const g = pigeons[i];
        g.y += g.vy * dt;
        if (g.y > 1.12) pigeons.splice(i, 1);
      }

      for (const p of players) {
        if (!p.alive) {
          p.y += dt * 0.45;
          continue;
        }
        p.knockT = Math.max(0, p.knockT - dt);
        if (p.hopT > 0) {
          p.hopT = Math.max(0, p.hopT - dt);
          p.hopZ = Math.sin((1 - p.hopT / 0.44) * Math.PI) * 0.15;
        } else {
          p.hopZ = 0;
        }

        if (p.isBot && p.brain && p.brain.shouldThink(dt, 0.75)) {
          // Find closest incoming hazard
          const threat = pigeons
            .filter((g) => g.type !== 'crumb' && g.y < p.y + 0.04 && g.y > p.y - 0.38 && Math.abs(g.x - p.x) < g.r + 0.07)
            .sort((a, b) => b.y - a.y)[0];
          if (threat) {
            if (threat.type === 'normal' && p.hopT <= 0 && Math.random() < 0.45 && !p.brain.wantsBlunder()) {
              p.hopT = 0.44;
            } else {
              const dodgeDir = threat.x > 0.5 ? -1 : 1;
              p.targetX = clamp(p.x + dodgeDir * (0.18 + Math.random() * 0.12), 0.1, 0.9);
            }
          } else {
            const crumb = pigeons.find((g) => g.type === 'crumb' && g.y < p.y);
            if (crumb) p.targetX = crumb.x;
          }
        }

        const speed = p.isBot ? 6.5 * p.brain.speedScale : 14;
        p.x += (p.targetX - p.x) * Math.min(1, dt * speed);
        p.y = Math.max(0.76, p.y - dt * 0.06); // Slowly recover if shoved slightly back

        if (scoreTick >= 1.0) {
          p.score += 15;
          ctx.addPoints(p.id, 15);
        }

        for (let i = pigeons.length - 1; i >= 0; i--) {
          const g = pigeons[i];
          const d = dist(p.x, p.y, g.x, g.y);
          if (d < g.r + 0.045) {
            if (g.type === 'crumb') {
              p.score += 80;
              ctx.addPoints(p.id, 80, 'Golden Crumb!');
              ctx.emitEvent({ kind: 'pop', x: g.x, y: g.y, word: '🍞 +80!!' });
              pigeons.splice(i, 1);
            } else if (g.type === 'normal' && p.hopZ > 0.05) {
              if (!g.hurdledBy[p.id]) {
                g.hurdledBy[p.id] = true;
                p.hurdles += 1;
                p.score += 35;
                ctx.addPoints(p.id, 35, 'Style Hurdle!');
                ctx.recordStat(p.id, 'fastHits', 1);
                ctx.emitEvent({ kind: 'pop', x: p.x, y: p.y, word: 'STYLE HOP +35!!' });
              }
            } else if (p.knockT <= 0) {
              p.y += g.type === 'chonker' ? 0.14 : 0.095;
              p.knockT = 0.45;
              ctx.emitEvent({ kind: 'bonk', x: p.x, y: p.y, word: g.type === 'chonker' ? 'CHONK SHOVE!!' : 'COO BONK!!' });
              if (p.y > 0.96) {
                p.alive = false;
                ctx.recordStat(p.id, 'disasters', 1);
                ctx.emitEvent({ kind: 'ko', x: p.x, y: 0.94, word: `${p.name.slice(0, 7)} SWEPT OFF!!` });
              }
            }
          }
        }
      }
      if (scoreTick >= 1.0) scoreTick = 0;

      const alive = players.filter((p) => p.alive);
      if (alive.length <= 1 && players.length > 1) {
        if (alive[0]) {
          alive[0].score += 180;
          ctx.addPoints(alive[0].id, 180, 'Rooftop Survivor');
          ctx.recordStat(alive[0].id, 'survivals', 1);
        }
        ctx.finishNow(alive[0] ? `${alive[0].name} OUT-DODGED THE FLOCK!!` : 'PIGEON STAMPEDE!!');
      }
    },

    getSnapshot() {
      return {
        kind: 'pushy-pigeons',
        pigeons: pigeons.map((g) => ({ id: g.id, type: g.type, x: g.x, y: g.y, r: g.r })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: p.x, y: p.y, hopZ: p.hopZ, alive: p.alive, knock: p.knockT > 0, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} IS ROOFTOP DODGE KING!!` : 'FEATHERS EVERYWHERE!!',
      };
    },
  };
}

// =============================================================================
// 7. HOT LASER JUMP!! (Hot Rope Jump — Tap Anywhere to Jump + Feints + Reverse Flips!)
// =============================================================================
function createHotRopeLaser(ctx) {
  let ropeAngle = -Math.PI * 0.5; // 0 = right, PI/2 = bottom (player line!), PI = left, -PI/2 = top
  let laserDir = 1;
  let laserSpeed = 2.05;
  let reverseCd = 7.5;
  let reverseFlash = 0;
  let feintTimer = 0;
  let totalJumps = 0;

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    slot: i,
    x: 0.20 + (i / Math.max(1, ctx.players.length - 1 || 1)) * 0.60,
    hopZ: 0,
    vy: 0,
    alive: true,
    crispy: false,
    jumps: 0,
    score: 0,
    clearedPass: false,
  }));

  function doJump(p) {
    if (!p || !p.alive || p.hopZ > 0.01) return;
    p.vy = 1.65;
    p.hopZ = 0.02;
    ctx.emitEvent({ kind: 'jump', x: p.x, y: 0.66 });
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p) return;
      if ((a.kind === 'btn' && a.id === 'jump') || a.kind === 'tap') {
        doJump(p);
      }
    },

    tick(dt, elapsed) {
      reverseFlash = Math.max(0, reverseFlash - dt);
      reverseCd -= dt;
      if (reverseCd <= 0 && elapsed > 6) {
        laserDir = -laserDir;
        reverseFlash = 1.1;
        reverseCd = 6.5 + Math.random() * 4.5;
        ctx.emitEvent({ kind: 'rimshot', word: '🔄 REVERSE LASER!!' });
      }

      // Occasional dramatic slow-mo feint
      if (feintTimer > 0) feintTimer -= dt;
      else if (Math.random() < dt * 0.14 && elapsed > 5) feintTimer = 0.9;

      const baseSpd = Math.min(4.4, 2.05 + elapsed * 0.068);
      laserSpeed = feintTimer > 0 ? baseSpd * 0.48 : baseSpd;

      const prevSin = Math.sin(ropeAngle);
      ropeAngle += laserDir * laserSpeed * dt;
      const curSin = Math.sin(ropeAngle);
      const nearGround = curSin > 0.86; // Bottom of swing = right at player feet!

      // Reset pass flag when laser swings overhead
      if (curSin < 0 && prevSin >= 0) {
        players.forEach((p) => { p.clearedPass = false; });
      }

      for (const p of players) {
        if (!p.alive) continue;
        if (p.hopZ > 0 || p.vy > 0) {
          p.hopZ += p.vy * dt;
          p.vy -= 5.2 * dt;
          if (p.hopZ <= 0) { p.hopZ = 0; p.vy = 0; }
        }

        // Humanized bot timing
        if (p.isBot && p.brain && p.hopZ <= 0 && curSin > 0.45 && curSin < 0.88 && !p.clearedPass) {
          if (p.brain.shouldThink(dt, 0.55)) {
            if (!p.brain.wantsBlunder() || elapsed < 5) {
              doJump(p);
            }
          }
        }

        if (nearGround && !p.clearedPass) {
          if (p.hopZ > 0.055) {
            p.clearedPass = true;
            p.jumps += 1;
            totalJumps += 1;
            const perfect = p.hopZ > 0.14;
            const pts = perfect ? 55 : 35;
            p.score += pts;
            ctx.addPoints(p.id, pts, perfect ? 'Perfect Jump!' : 'Cleared!');
            ctx.recordStat(p.id, 'fastHits', 1);
            if (perfect) ctx.emitEvent({ kind: 'pop', x: p.x, y: 0.58, word: '⚡ PERFECT +55!' });
          } else {
            p.alive = false;
            p.crispy = true;
            ctx.recordStat(p.id, 'disasters', 1);
            ctx.emitEvent({ kind: 'ko', x: p.x, y: 0.66, word: `${p.name.slice(0, 7)} CRISPY!! 🔥` });
          }
        }
      }

      const alive = players.filter((p) => p.alive);
      if (alive.length <= 1 && players.length > 1) {
        if (alive[0]) {
          alive[0].score += 180;
          ctx.addPoints(alive[0].id, 180, 'Laser Master!');
          ctx.recordStat(alive[0].id, 'survivals', 1);
        }
        ctx.finishNow(alive[0] ? `${alive[0].name} OUT-JUMPED THE FIRE CABLE!!` : 'EVERYONE GOT TOASTED!!');
      }
    },

    getSnapshot() {
      return {
        kind: 'hot-rope-laser',
        ropeAngle,
        laserDir,
        laserSpeed,
        reverseFlash: reverseFlash > 0,
        feintSlow: feintTimer > 0,
        totalJumps,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          x: p.x, hopZ: p.hopZ, alive: p.alive, crispy: p.crispy, jumps: p.jumps, score: p.score,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} JUMPED TO VICTORY!!` : 'TOASTY STUDIO!!',
      };
    },
  };
}

// =============================================================================
// 8. DON'T LOOK LIVE!! (Look Away — Swipe Any Direction Before 3-2-1 SNAP!!)
// =============================================================================
function createLookAwayCamera(ctx) {
  const DIRS = ['up', 'down', 'left', 'right'];
  let roundNum = 1;
  let subPhase = 'pick'; // pick | snap
  let timer = 2.4;
  let cameraIdx = 0;
  let shotTag = '';
  let shotMult = 1;

  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    dir: 'up',
    busted: false,
    score: 0,
    streak: 0,
    picked: false,
    fakedOnce: false,
  }));

  function nextRound() {
    subPhase = 'pick';
    if (roundNum <= 2) {
      timer = 2.4;
      shotMult = 1;
      shotTag = '';
    } else if (roundNum <= 4) {
      timer = 1.85;
      shotMult = 1.25;
      shotTag = '⚡ SPEED SNAP 1.25×';
    } else if (roundNum === 5) {
      timer = 1.75;
      shotMult = 1.5;
      shotTag = '🔥 HOT STREAK 1.5×';
    } else {
      timer = 1.9;
      shotMult = 2.0;
      shotTag = '👑 2× DOUBLE JACKPOT!!';
    }
    cameraIdx = (roundNum - 1) % players.length;
    players.forEach((p) => {
      p.dir = DIRS[Math.floor(Math.random() * 4)];
      p.busted = false;
      p.picked = false;
      p.fakedOnce = false;
    });
    ctx.emitEvent({
      kind: 'pop',
      word: shotTag ? `SHOT #${roundNum}: ${shotTag}` : `SHOT #${roundNum}: FAKE OUT & SWIPE!!`,
    });
  }

  nextRound();

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || subPhase !== 'pick') return;
      if (a.kind === 'btn' && DIRS.includes(a.id)) {
        p.dir = a.id;
        p.picked = true;
      }
    },

    tick(dt) {
      timer -= dt;
      if (subPhase === 'pick') {
        for (const p of players) {
          if (p.isBot) {
            // Bots do an early visible head-fake and sometimes switch right before lock!
            if (!p.fakedOnce && timer > 0.7 && p.brain.shouldThink(dt, 0.9)) {
              p.dir = DIRS[Math.floor(Math.random() * 4)];
              p.fakedOnce = true;
            } else if (!p.picked && timer <= 0.85 && p.brain.shouldThink(dt, 0.45)) {
              p.dir = DIRS[Math.floor(Math.random() * 4)];
              p.picked = true;
            }
          }
        }
        if (timer <= 0) {
          subPhase = 'snap';
          timer = 1.85;
          const cam = players[cameraIdx];
          let caught = 0;
          ctx.emitEvent({ kind: 'shutter', word: roundNum === 6 ? '👑 2× FINAL SNAP!!' : '📸 SNAP!!' });
          for (const p of players) {
            if (p.id === cam.id) continue;
            if (p.dir === cam.dir) {
              p.busted = true;
              p.streak = 0;
              caught += 1;
              ctx.recordStat(p.id, 'disasters', 1);
              ctx.emitEvent({ kind: 'wrong', word: `${p.name.slice(0, 7)} BUSTED!! 📸` });
            } else {
              p.streak += 1;
              const streakBonus = p.streak >= 2 ? (p.streak - 1) * 35 : 0;
              const pts = Math.round(90 * shotMult) + streakBonus;
              p.score += pts;
              ctx.addPoints(p.id, pts, p.streak >= 2 ? `🔥 ${p.streak}× Dodge Streak!` : 'Looked Away!');
              ctx.recordStat(p.id, 'survivals', 1);
            }
          }
          if (caught > 0) {
            const pts = Math.round(caught * 110 * shotMult);
            cam.score += pts;
            ctx.addPoints(cam.id, pts, caught >= 2 ? `📸 MULTI-BUST ×${caught}!!` : `Caught ${caught}!`);
            ctx.recordStat(cam.id, 'kos', caught);
          }
        }
      } else if (subPhase === 'snap') {
        if (timer <= 0) {
          if (roundNum >= 6) {
            ctx.finishNow('PAPARAZZI SHOOT COMPLETE!!');
            return;
          }
          roundNum += 1;
          nextRound();
        }
      }
    },

    getSnapshot(viewerId) {
      const cam = players[cameraIdx];
      // Show everyone's live head-fakes while timer > 0.35s, then hide for final clutch lock!
      const fakingVisible = subPhase === 'pick' && timer > 0.35;
      return {
        kind: 'look-away-camera',
        roundNum,
        totalRounds: 6,
        subPhase,
        shotTag,
        shotMult,
        fakingVisible,
        countdown: Math.max(0, timer),
        cameraPlayerId: cam?.id,
        camDir: subPhase === 'snap' || fakingVisible ? cam?.dir : null,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          dir: subPhase === 'snap' || fakingVisible || p.id === viewerId ? p.dir : null,
          busted: p.busted,
          streak: p.streak,
          score: p.score,
          isCamera: p.id === cam?.id,
        })),
      };
    },

    finalize() {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} OUTSMARTED THE LENS!!` : 'CAMERA CHAOS!!',
      };
    },
  };
}

// =============================================================================
// 9. COOKIE SABOTAGE!! (Hold to Tiptoe UP Olga's Sunny Bakery + Tap Rival to Toss Squeaky Chicken!)
// =============================================================================
function createSneakNSnore(ctx) {
  let olgaState = 'sleep'; // sleep | twitch | awake
  let stateTimer = 2.4;
  let snoreSize = 0;
  let coneAngle = Math.PI * 0.5;
  let fakeoutSnort = false;
  let nextChickenId = 1;
  const chickens = []; // flying rubber chickens!

  const players = ctx.players.map((p, i) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    brain: p.isBot ? createBotBrain(p.castId, ctx.botDifficulty) : null,
    laneX: 0.16 + (i / Math.max(1, ctx.players.length - 1 || 1)) * 0.68,
    progress: 0, // 0 = bottom start, 1 = Golden Cookie Vault at top!
    holding: false,
    hiding: true,
    boxDropT: 0,
    rattledT: 0, // >0 means hit by a Squeaky Chicken -> noisy box attracts Olga!
    chickenCd: 2.0,
    strikes: 0,
    maxStrikes: 3,
    bonkT: 0,
    finished: false,
    finishRank: 99,
    score: 0,
    clutchBonusGiven: false,
  }));

  let finishCount = 0;

  function throwSqueakyChicken(thrower, targetId = null) {
    if (!thrower || thrower.finished || thrower.chickenCd > 0) return;
    let target = targetId ? players.find((x) => x.id === targetId && x.id !== thrower.id && !x.finished) : null;
    if (!target) {
      target = [...players]
        .filter((x) => x.id !== thrower.id && !x.finished)
        .sort((a, b) => b.progress - a.progress)[0];
    }
    if (!target) return;
    thrower.chickenCd = 4.6;
    const sy = 0.85 - thrower.progress * 0.62;
    const ty = 0.85 - target.progress * 0.62;
    chickens.push({
      id: `ch_${nextChickenId++}`,
      ownerId: thrower.id,
      targetId: target.id,
      sx: thrower.laneX, sy,
      tx: target.laneX, ty,
      x: thrower.laneX, y: sy,
      t: 0, dur: 0.36,
    });
    ctx.emitEvent({ kind: 'pop', x: thrower.laneX, y: sy, word: '🐔 SQUEAK TOSS!!' });
  }

  return {
    onAction(playerId, a) {
      const p = players.find((x) => x.id === playerId);
      if (!p || p.finished) return;
      if (a.kind === 'hold') {
        const wasHolding = p.holding;
        p.holding = Boolean(a.down);
        p.hiding = !p.holding;
        if (wasHolding && !p.holding) {
          p.boxDropT = 0.25;
          if (olgaState === 'twitch' && !p.clutchBonusGiven) {
            p.clutchBonusGiven = true;
            p.score += 40;
            ctx.addPoints(p.id, 40, 'Clutch Hide!');
            ctx.emitEvent({ kind: 'pop', x: p.laneX, y: 0.85 - p.progress * 0.62, word: '📦 CLUTCH +40!' });
          }
        }
      } else if (a.kind === 'btn' && a.id === 'chicken') {
        throwSqueakyChicken(p);
      } else if (a.kind === 'tap') {
        // Tapping directly on a rival's lane chucks a Squeaky Chicken at them!
        const tx = clamp(Number(a.screenX ?? a.x) || 0.5, 0, 1);
        const rival = players.find((o) => o.id !== p.id && !o.finished && Math.abs(o.laneX - tx) < 0.14);
        if (rival) throwSqueakyChicken(p, rival.id);
      }
    },

    tick(dt) {
      stateTimer -= dt;
      if (olgaState === 'sleep') {
        snoreSize = 0.35 + Math.abs(Math.sin(stateTimer * 2.6)) * 0.65;
        if (stateTimer <= 0) {
          olgaState = 'twitch';
          fakeoutSnort = Math.random() < 0.28;
          stateTimer = 0.62 + Math.random() * 0.22;
          players.forEach((p) => { p.clutchBonusGiven = false; });
          ctx.emitEvent({ kind: 'pop', x: 0.5, y: 0.16, word: '👂 OLGA TWITCHED!!' });
        }
      } else if (olgaState === 'twitch') {
        snoreSize = Math.max(0, snoreSize - dt * 2.5);
        if (stateTimer <= 0) {
          if (fakeoutSnort) {
            olgaState = 'sleep';
            stateTimer = 1.6 + Math.random() * 1.4;
            ctx.emitEvent({ kind: 'rimshot', x: 0.5, y: 0.16, word: 'SNORT… FALSE ALARM!!' });
          } else {
            olgaState = 'awake';
            stateTimer = 1.45 + Math.random() * 0.55;
            coneAngle = Math.PI * 0.5;
            ctx.emitEvent({ kind: 'buzzer', x: 0.5, y: 0.16, word: '👀 WHO’S THERE?!' });
          }
        }
      } else if (olgaState === 'awake') {
        coneAngle = Math.PI * 0.5 + Math.sin(stateTimer * 6.5) * 0.52;
        if (stateTimer <= 0) {
          olgaState = 'sleep';
          stateTimer = 1.85 + Math.random() * 1.55;
        }
      }

      // Update flying rubber chickens!
      for (let i = chickens.length - 1; i >= 0; i--) {
        const ch = chickens[i];
        ch.t += dt;
        const k = clamp(ch.t / ch.dur, 0, 1);
        const tgt = players.find((x) => x.id === ch.targetId);
        if (tgt) ch.ty = 0.85 - tgt.progress * 0.62;
        ch.x = ch.sx + (ch.tx - ch.sx) * k;
        ch.y = ch.sy + (ch.ty - ch.sy) * k - Math.sin(k * Math.PI) * 0.18;
        if (k >= 1) {
          if (tgt && !tgt.finished) {
            tgt.rattledT = 1.65;
            const owner = players.find((x) => x.id === ch.ownerId);
            if (owner) {
              owner.score += 35;
              ctx.addPoints(owner.id, 35, '🐔 Squeak Sabotage!');
              ctx.recordStat(owner.id, 'kos', 1);
            }
            ctx.emitEvent({ kind: 'rimshot', x: tgt.laneX, y: ch.ty, word: '🐔 HONK!! BOX RATTLED!' });
          }
          chickens.splice(i, 1);
        }
      }

      for (const p of players) {
        if (p.finished) continue;
        p.bonkT = Math.max(0, p.bonkT - dt);
        p.boxDropT = Math.max(0, p.boxDropT - dt);
        p.rattledT = Math.max(0, p.rattledT - dt);
        p.chickenCd = Math.max(0, p.chickenCd - dt);

        if (p.isBot && p.brain) {
          if (olgaState === 'sleep') {
            if (!p.holding && p.brain.shouldThink(dt, 0.85)) {
              p.holding = true; p.hiding = false;
            }
          } else if (olgaState === 'twitch' || olgaState === 'awake') {
            if (p.holding && p.brain.shouldThink(dt, 0.65)) {
              if (!p.brain.wantsBlunder() || olgaState === 'awake') {
                p.holding = false; p.hiding = true; p.boxDropT = 0.22;
              }
            }
            // Cheeky bots toss Squeaky Chickens right as Olga twitches!
            if (olgaState === 'twitch' && p.chickenCd <= 0 && Math.random() < dt * 0.55) {
              throwSqueakyChicken(p);
            }
          }
        }

        // Caught by Grandma Olga: EITHER moving while awake OR rattling from a Squeaky Chicken!
        if (olgaState === 'awake' && p.bonkT <= 0 && (p.holding || p.rattledT > 0)) {
          const wasSabotaged = p.rattledT > 0 && !p.holding;
          p.strikes += 1;
          p.bonkT = 0.9;
          p.rattledT = 0;
          p.holding = false;
          p.hiding = true;
          p.progress = Math.max(0, p.progress - (p.strikes >= p.maxStrikes ? 0.32 : 0.22));
          ctx.recordStat(p.id, 'disasters', 1);
          ctx.emitEvent({
            kind: 'mallet',
            x: p.laneX,
            y: 0.84 - p.progress * 0.60,
            word: wasSabotaged ? '🐔 RATTED OUT!! BONK!' : 'BUSTED!! BACK UP!!',
          });
          continue;
        }

        if (p.holding && p.bonkT <= 0) {
          const spd = p.isBot ? 0.145 * p.brain.speedScale : 0.165;
          p.progress = Math.min(1, p.progress + spd * dt);
          if (p.progress >= 1) {
            p.finished = true;
            finishCount += 1;
            p.finishRank = finishCount;
            const pts = Math.max(120, 320 - (finishCount - 1) * 75);
            p.score += pts;
            ctx.addPoints(p.id, pts, finishCount === 1 ? '🍪 COOKIE THIEF #1!!' : `Finished #${finishCount}`);
            ctx.recordStat(p.id, 'survivals', 1);
            ctx.emitEvent({ kind: 'reveal', x: p.laneX, y: 0.22, word: `🍪 ${p.name.slice(0, 7)} GOT THE COOKIE!!` });
            if (finishCount >= Math.min(2, players.length)) {
              ctx.finishNow(`${players.find((x) => x.finishRank === 1)?.name || p.name} RAIDED THE COOKIE VAULT!!`);
              return;
            }
          }
        }
      }
    },

    getSnapshot() {
      return {
        kind: 'sneak-n-snore-olga',
        olgaState,
        snoreSize,
        coneAngle,
        chickens: chickens.map((c) => ({ id: c.id, x: c.x, y: c.y })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          laneX: p.laneX, progress: p.progress,
          holding: p.holding, hiding: p.hiding, boxDropT: p.boxDropT,
          rattled: p.rattledT > 0, chickenReady: p.chickenCd <= 0,
          bonk: p.bonkT > 0, strikes: p.strikes, maxStrikes: p.maxStrikes,
          finished: p.finished, score: p.score,
        })),
      };
    },

    finalize() {
      for (const p of players) {
        if (!p.finished) {
          const pts = Math.round(p.progress * 150);
          p.score += pts;
          ctx.addPoints(p.id, pts, 'Sneak Distance');
        }
      }
      const sorted = [...players].sort((a, b) => a.finishRank - b.finishRank || b.progress - a.progress);
      return {
        winners: sorted[0] ? [sorted[0].id] : [],
        headline: sorted[0] ? `${sorted[0].name} STOLE GRANDMA’S GOLDEN COOKIE!!` : 'COOKIE SABOTAGE!!',
      };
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
