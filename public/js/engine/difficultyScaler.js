/**
 * BONK TV!! v4 — Centralized 10-Level Difficulty Scaler & Viewport Normalizer
 * Used by all 60 Micro-Blitz stages (52 standard + 8 bosses) and audited by
 * the automated 60x10 solvability & scaling test harness.
 *
 * 3-Band Architecture:
 *  - Band 1 (Party Prime-Time, LVL 1-5): Welcoming, readable, family-friendly escalation.
 *  - Band 2 (Sweaty Arcade Overdrive, LVL 6-8): Sharp reflexes, decoys, tight patterns.
 *  - Band 3 (Brutal Kaizo Mastery, LVL 9-10): Full mechanical twists, peak speed — ALWAYS 100% human-beatable.
 */

export const SPEED_TIERS = Object.freeze([
  { level: 1, band: 'party', label: 'LVL 1 • WARM-UP', multiplier: 1.00, introMs: 1550, badge: 'LVL 1 • WARM-UP', note: 'Ultra-welcoming pace — generous windows & chill onboarding!' },
  { level: 2, band: 'party', label: 'LVL 2 • PRIME TIME', multiplier: 1.12, introMs: 1500, badge: 'LVL 2 • PRIME', note: 'Brisker studio pace with mild movement & obstacles.' },
  { level: 3, band: 'party', label: 'LVL 3 • LIVE ACTION', multiplier: 1.25, introMs: 1400, badge: 'LVL 3 • LIVE', note: 'Solid arcade rhythm — real attention required!' },
  { level: 4, band: 'party', label: 'LVL 4 • SPEED UP!!', multiplier: 1.38, introMs: 1300, badge: 'LVL 4 • FASTER!', note: 'Fast timers, tighter targets & moving pieces!' },
  { level: 5, band: 'party', label: 'LVL 5 • PRIME FEVER', multiplier: 1.52, introMs: 1200, badge: 'LVL 5 • FEVER!', note: 'High-energy classic variety-show rush!' },
  { level: 6, band: 'arcade', label: 'LVL 6 • OVERDRIVE!!', multiplier: 1.66, introMs: 1100, badge: 'LVL 6 • OVERDRIVE', note: 'Extra obstacles & decoys activate at faster tempo!' },
  { level: 7, band: 'arcade', label: 'LVL 7 • TURBO PANIC', multiplier: 1.80, introMs: 1050, badge: 'LVL 7 • TURBO', note: 'Tighter timing windows, multi-step patterns & speed pressure!' },
  { level: 8, band: 'arcade', label: 'LVL 8 • HYPER BLITZ', multiplier: 1.94, introMs: 1000, badge: 'LVL 8 • HYPER!', note: 'Relentless arcade speed — mechanical twists kick in!' },
  { level: 9, band: 'kaizo', label: 'LVL 9 • KAIZO STUDIO', multiplier: 2.08, introMs: 950, badge: 'LVL 9 • KAIZO!', note: 'Feints, direction flips, decoys & razor-sharp sweet spots!' },
  { level: 10, band: 'kaizo', label: 'LVL 10 • MAX BONK!!', multiplier: 2.22, introMs: 900, badge: 'LVL 10 • MAX BONK 💀', note: 'Peak Channel 88 Kaizo mastery — red/gold fever & full twists!' },
]);

export function clampLvl(lvl) {
  const n = Math.round(Number(lvl) || 1);
  return Math.max(1, Math.min(10, n));
}

export function getTier(lvl) {
  return SPEED_TIERS[clampLvl(lvl) - 1];
}

export function band(lvl) {
  const l = clampLvl(lvl);
  if (l <= 5) return 'party';
  if (l <= 8) return 'arcade';
  return 'kaizo';
}

/**
 * Normalized 0.0 (LVL 1) -> 1.0 (LVL 10) difficulty factor with optional easing curve.
 */
export function norm(lvl, curve = 'linear') {
  const t = (clampLvl(lvl) - 1) / 9;
  if (curve === 'easeIn' || curve === 'quad') return t * t;
  if (curve === 'easeOut') return 1 - (1 - t) * (1 - t);
  if (curve === 'smooth') return t * t * (3 - 2 * t);
  if (curve === 'band') {
    // Steeper climb in Band 2 & Band 3 while keeping Band 1 gentle
    return t < 0.45 ? t * 0.78 : 0.351 + (t - 0.45) * 1.18;
  }
  return t;
}

/**
 * Linearly (or with easing curve) interpolates between a LVL 1 value and LVL 10 value.
 */
export function lerpLvl(lvl, v1, v10, curve = 'linear') {
  return v1 + (v10 - v1) * norm(lvl, curve);
}

/**
 * Picks an exact per-level value from a 10-element tuning table.
 */
export function stepLvl(lvl, table10) {
  if (!Array.isArray(table10) || table10.length === 0) return 0;
  const idx = Math.min(table10.length - 1, clampLvl(lvl) - 1);
  return table10[idx];
}

/**
 * Returns twist tier:
 *   0 = standard (LVL 1-6)
 *   1 = mild mechanical twist (LVL 7-8)
 *   2 = full Kaizo twist (LVL 9-10)
 */
export function hasTwist(lvl) {
  const l = clampLvl(lvl);
  if (l >= 9) return 2;
  if (l >= 7) return 1;
  return 0;
}

export function mildTwist(lvl) {
  return clampLvl(lvl) >= 7;
}

export function kaizoTwist(lvl) {
  return clampLvl(lvl) >= 9;
}

/**
 * Normalizes distances, speeds, and hitboxes across 375x520 phones and 1920x1080 desktops
 * relative to a 760x480 reference stage.
 */
export function viewportScale(w, h) {
  const refW = 760;
  const refH = 480;
  const safeW = Math.max(300, Number(w) || refW);
  const safeH = Math.max(280, Number(h) || refH);
  const sx = safeW / refW;
  const sy = safeH / refH;
  const s = Math.min(sx, sy);
  return {
    sx,
    sy,
    s: Math.max(0.58, Math.min(1.55, s)),
    minDim: Math.min(safeW, safeH),
    isMobile: safeW < 560,
    refW,
    refH,
  };
}

/**
 * Exact mirror of server duration math so practice mode, live matches, and tests agree.
 */
export function computeDurationMs(baseDurationMs, lvl, isBoss = false) {
  const tier = getTier(lvl);
  const minMs = isBoss ? 8800 : 2700;
  return Math.max(minMs, Math.round((baseDurationMs || 6000) / tier.multiplier));
}

export function computeDurationSec(baseDurationMs, lvl, isBoss = false) {
  return computeDurationMs(baseDurationMs, lvl, isBoss) / 1000;
}

/**
 * Lightweight deterministic PRNG (mulberry32) so seeded stages remain reproducible.
 */
export function createRng(seed = 1) {
  let a = (Math.floor(Number(seed) || 1) >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DifficultyScaler = Object.freeze({
  SPEED_TIERS,
  clampLvl,
  getTier,
  band,
  norm,
  lerpLvl,
  stepLvl,
  hasTwist,
  mildTwist,
  kaizoTwist,
  viewportScale,
  computeDurationMs,
  computeDurationSec,
  createRng,
});

export default DifficultyScaler;
