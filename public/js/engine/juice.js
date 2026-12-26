import { PALETTE } from '../art/palette.js';

const INK = PALETTE.ink;

/**
 * Damped harmonic spring for juicy squash-and-stretch, bouncing limbs & snapping UI.
 */
export function createSpring(initial = 0, stiffness = 260, damping = 18) {
  let value = initial;
  let target = initial;
  let vel = 0;
  return {
    get v() { return value; },
    set(t) { target = t; },
    impulse(dv) { vel += dv; },
    snap(v) { value = v; target = v; vel = 0; },
    step(dt) {
      const f = (target - value) * stiffness;
      vel = (vel + f * dt) * Math.max(0, 1 - damping * dt);
      value += vel * dt;
      return value;
    },
  };
}

/**
 * BONK TV!! Tactile Juice & Comic FX Engine:
 * - Hitstop (impact freeze frames)
 * - 2-Frame Studio Trigger Manga Impact Flash
 * - Directional camera punch, spring zoom kick & screen shake
 * - Flying hand-lettered comic onomatopoeia popups ("BONK!", "バシッ!")
 * - Shaped cartoon particles (stars, wool puffs, bubbles, confetti, rings, notes)
 */
export class JuiceEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.hitstopTimer = 0;
    this.mangaFlashFrames = 0;
    this.mangaFlashColor = PALETTE.yellow;
    this.shake = 0;
    this.punchX = 0;
    this.punchY = 0;
    this.zoomKick = 0;
    this.flashAlpha = 0;
    this.flashColor = '#FFFFFF';
    this.particles = [];
    this.words = [];
    this.rings = [];
  }

  hitstop(sec = 0.055) {
    this.hitstopTimer = Math.max(this.hitstopTimer, sec);
  }

  mangaFlash(frames = 3, color = PALETTE.yellow) {
    this.mangaFlashFrames = Math.max(this.mangaFlashFrames, frames);
    this.mangaFlashColor = color;
    this.hitstop(0.065);
  }

  punch(dx = 0, dy = 0, zoom = 0.065, shakeAmt = 10) {
    this.punchX += dx;
    this.punchY += dy;
    this.zoomKick = Math.min(0.22, this.zoomKick + zoom);
    this.shake = Math.max(this.shake, shakeAmt);
  }

  flash(color = '#FFFFFF', alpha = 0.45) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  popWord(text, x, y, color = PALETTE.yellow, size = 30) {
    this.words.push({
      text,
      x,
      y,
      vy: -95 - Math.random() * 40,
      rot: (Math.random() - 0.5) * 0.36,
      color,
      size,
      life: 0,
      maxLife: 0.78,
    });
  }

  ring(x, y, color = PALETTE.cyan, maxR = 90) {
    this.rings.push({ x, y, color, r: 10, maxR, life: 0, maxLife: 0.34 });
  }

  burst(x, y, opts = {}) {
    const {
      count = 14,
      colors = [PALETTE.yellow, PALETTE.magenta, PALETTE.cyan, PALETTE.cream],
      shape = 'star', // star | circle | wool | bubble | confetti | note | spark
      speed = 240,
      size = 10,
      gravity = 420,
      life = 0.65,
    } = opts;

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (shape === 'bubble' ? 90 : 50),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        size: size * (0.65 + Math.random() * 0.7),
        color: colors[i % colors.length],
        shape,
        gravity: shape === 'bubble' ? -110 : gravity,
        life: 0,
        maxLife: life * (0.7 + Math.random() * 0.5),
      });
    }
  }

  /**
   * Advances juice FX; returns effective game-sim dt (0 during hitstop freeze!)
   */
  step(dt) {
    // Camera recoil decays smoothly even during hitstop
    const decay = Math.exp(-18 * dt);
    this.punchX *= decay;
    this.punchY *= decay;
    this.zoomKick *= Math.exp(-14 * dt);
    this.shake = Math.max(0, this.shake - dt * 52);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.8);

    // Particles & words keep popping cleanly
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.rot += p.vrot * dt;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.life / r.maxLife;
      r.r = 10 + (r.maxR - 10) * (1 - (1 - p) ** 3);
    }

    for (let i = this.words.length - 1; i >= 0; i--) {
      const w = this.words[i];
      w.life += dt;
      if (w.life >= w.maxLife) {
        this.words.splice(i, 1);
        continue;
      }
      w.y += w.vy * dt;
      w.vy *= 0.92;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return 0;
    }
    return dt;
  }

  applyCamera(g, w, h) {
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    const scale = 1 + this.zoomKick;
    g.translate(w / 2 + this.punchX + sx, h / 2 + this.punchY + sy);
    g.scale(scale, scale);
    g.translate(-w / 2, -h / 2);
  }

  renderOverlay(g, w, h) {
    // 2-Frame Studio Trigger Manga Impact Frame!
    if (this.mangaFlashFrames > 0) {
      this.mangaFlashFrames--;
      g.save();
      g.fillStyle = this.mangaFlashFrames % 2 === 0 ? INK : this.mangaFlashColor;
      g.fillRect(0, 0, w, h);
      // Giant jagged comic impact rays
      g.translate(w / 2, h / 2);
      g.fillStyle = this.mangaFlashFrames % 2 === 0 ? PALETTE.cream : INK;
      const spikes = 20;
      const maxR = Math.hypot(w, h) * 0.7;
      g.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? maxR : maxR * 0.24;
        if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
      g.restore();
    }

    // Expanding shockwave rings
    for (const r of this.rings) {
      const a = 1 - r.life / r.maxLife;
      g.save();
      g.globalAlpha = a;
      g.strokeStyle = r.color;
      g.lineWidth = 6 * a + 2;
      g.beginPath();
      g.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // Shaped cartoon particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      g.save();
      g.globalAlpha = alpha;
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.color;
      g.strokeStyle = INK;
      g.lineWidth = 2.4;

      if (p.shape === 'star') {
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? p.size : p.size * 0.44;
          const ang = (i * Math.PI) / 5;
          if (i === 0) g.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        g.closePath();
        g.fill();
        g.stroke();
      } else if (p.shape === 'wool') {
        g.beginPath();
        g.arc(-p.size * 0.35, 0, p.size * 0.65, 0, Math.PI * 2);
        g.arc(p.size * 0.35, 0, p.size * 0.6, 0, Math.PI * 2);
        g.arc(0, -p.size * 0.3, p.size * 0.65, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else if (p.shape === 'bubble') {
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.strokeStyle = PALETTE.cyan;
        g.beginPath();
        g.arc(0, 0, p.size, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      } else if (p.shape === 'confetti') {
        g.fillRect(-p.size, -p.size * 0.42, p.size * 2, p.size * 0.84);
        g.strokeRect(-p.size, -p.size * 0.42, p.size * 2, p.size * 0.84);
      } else if (p.shape === 'note') {
        g.font = `900 ${Math.round(p.size * 2)}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.strokeText('♪', 0, 0);
        g.fillText('♪', 0, 0);
      } else {
        g.beginPath();
        g.arc(0, 0, p.size * 0.7, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.restore();
    }

    // Comic onomatopoeia popups with spring pop-in!
    for (const wd of this.words) {
      const t = wd.life / wd.maxLife;
      const popScale = t < 0.16 ? 0.4 + (t / 0.16) * 0.92 : 1.32 - (t - 0.16) * 0.42;
      const alpha = t > 0.7 ? (1 - t) / 0.3 : 1;
      g.save();
      g.globalAlpha = Math.max(0, alpha);
      g.translate(wd.x, wd.y);
      g.rotate(wd.rot);
      g.scale(popScale, popScale);
      g.font = `900 ${wd.size}px 'Bungee', 'Space Grotesk', system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = Math.max(6, wd.size * 0.26);
      g.lineJoin = 'round';
      g.strokeStyle = INK;
      g.strokeText(wd.text, 0, 0);
      g.fillStyle = wd.color;
      g.fillText(wd.text, 0, 0);
      g.restore();
    }

    // Full-screen impact color flash
    if (this.flashAlpha > 0.01) {
      g.save();
      g.globalAlpha = this.flashAlpha;
      g.fillStyle = this.flashColor;
      g.fillRect(0, 0, w, h);
      g.restore();
    }
  }
}
