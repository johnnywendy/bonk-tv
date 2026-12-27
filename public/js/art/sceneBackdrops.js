import { PALETTE } from './palette.js';

const INK = PALETTE.ink;

/**
 * BONK TV!! — Illustrated Anime Scene Backdrops & Comic Framing Toolkit.
 * Every environment uses layered cel-shaded scenery, halftone accents,
 * kinetic lighting beams, and textured anime backgrounds — zero flat boxes.
 */
export const SCENES = {
  /**
   * Iconic BONK TV Channel 88 Variety Show Studio (Title, Lobby, Transitions, Finale)
   */
  drawVarietyStudio(g, w, h, t = 0, { fever = false, quiet = false } = {}) {
    // Deep studio plum-to-violet gradient
    const bg = g.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.45, Math.max(w, h) * 0.78);
    bg.addColorStop(0, fever ? '#FF2E88' : '#5B2E99');
    bg.addColorStop(0.52, fever ? '#68195C' : '#311C59');
    bg.addColorStop(1, '#18102B');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Rotating Studio Trigger starburst rays
    g.save();
    g.translate(w * 0.5, h * 0.44);
    g.rotate(t * (fever ? 0.55 : quiet ? 0.08 : 0.18));
    const rayCount = 16;
    const maxR = Math.hypot(w, h);
    for (let i = 0; i < rayCount; i++) {
      const a0 = (i / rayCount) * Math.PI * 2;
      const a1 = a0 + Math.PI / rayCount;
      g.fillStyle = i % 2 === 0
        ? (fever ? 'rgba(255, 224, 51, 0.16)' : quiet ? 'rgba(255, 246, 229, 0.05)' : 'rgba(255, 90, 38, 0.12)')
        : 'rgba(29, 233, 233, 0.05)';
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, maxR, a0, a1);
      g.closePath();
      g.fill();
    }
    g.restore();

    // Sweeping crossed stage spotlights
    if (!quiet) {
      drawSpotlight(g, w * 0.14, 0, w * 0.5 + Math.sin(t * 1.4) * w * 0.22, h, 'rgba(29, 233, 233, 0.16)');
      drawSpotlight(g, w * 0.86, 0, w * 0.5 - Math.cos(t * 1.1) * w * 0.22, h, 'rgba(255, 224, 51, 0.15)');
    }

    // Overhead studio lighting truss + glowing bulbs
    g.fillStyle = '#1B142E';
    g.fillRect(0, 0, w, 24);
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 24);
    g.lineTo(w, 24);
    g.stroke();
    const bulbStep = Math.max(44, w / 12);
    for (let x = bulbStep * 0.5; x < w; x += bulbStep) {
      const on = Math.floor(t * 5 + x / bulbStep) % 2 === 0;
      g.fillStyle = on ? PALETTE.yellow : PALETTE.tangerine;
      g.beginPath();
      g.arc(x, 22, 6, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }

    // Pleated crimson velvet curtains framing left & right edges
    drawCurtains(g, w, h, '#C41E4E', '#8E1038');

    // Glossy checkerboard studio floor in perspective
    const floorY = h * 0.77;
    const floorGrad = g.createLinearGradient(0, floorY, 0, h);
    floorGrad.addColorStop(0, '#362163');
    floorGrad.addColorStop(1, '#1A0F33');
    g.fillStyle = floorGrad;
    g.fillRect(0, floorY, w, h - floorY);

    // Perspective floor grid lines
    g.strokeStyle = 'rgba(29, 233, 233, 0.22)';
    g.lineWidth = 2;
    for (let i = -6; i <= 6; i++) {
      g.beginPath();
      g.moveTo(w * 0.5 + i * (w * 0.08), floorY);
      g.lineTo(w * 0.5 + i * (w * 0.24), h);
      g.stroke();
    }
    g.strokeStyle = PALETTE.yellow;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, floorY);
    g.lineTo(w, floorY);
    g.stroke();

    // Bouncing silhouetted animal studio audience at very bottom!
    g.fillStyle = '#110B1F';
    const heads = Math.max(8, Math.floor(w / 72));
    for (let i = 0; i < heads; i++) {
      const hx = ((i + 0.5) / heads) * w;
      const bounce = Math.abs(Math.sin(t * 5.2 + i * 1.1)) * 7;
      g.beginPath();
      g.arc(hx, h + 10 - bounce, 28, Math.PI, 0);
      g.fill();
      // Cute animal ears poking up from audience silhouettes!
      if (i % 3 === 0) {
        g.beginPath();
        g.moveTo(hx - 18, h - 10 - bounce);
        g.lineTo(hx - 24, h - 30 - bounce);
        g.lineTo(hx - 6, h - 16 - bounce);
        g.fill();
        g.beginPath();
        g.moveTo(hx + 18, h - 10 - bounce);
        g.lineTo(hx + 24, h - 30 - bounce);
        g.lineTo(hx + 6, h - 16 - bounce);
        g.fill();
      } else if (i % 3 === 1) {
        g.beginPath();
        g.arc(hx - 18, h - 16 - bounce, 9, 0, Math.PI * 2);
        g.arc(hx + 18, h - 16 - bounce, 9, 0, Math.PI * 2);
        g.fill();
      }
    }

    drawHalftoneCorners(g, w, h, 'rgba(255, 246, 229, 0.08)');
  },

  /**
   * TV Newsroom & Hair-Prep Salon (Alpaca Trim!)
   */
  drawNewsroom(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#102C57');
    bg.addColorStop(0.6, '#1D5B9E');
    bg.addColorStop(1, '#10213D');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Spinning retro broadcast globe grid behind news anchor
    g.save();
    g.translate(w * 0.5, h * 0.42);
    const gr = Math.min(w, h) * 0.32;
    g.strokeStyle = 'rgba(29, 233, 233, 0.25)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(0, 0, gr, 0, Math.PI * 2);
    g.stroke();
    for (let i = -2; i <= 2; i++) {
      g.beginPath();
      g.ellipse(0, 0, gr * Math.abs(Math.sin(t * 0.6 + i * 0.5)), gr, 0, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.ellipse(0, i * gr * 0.32, Math.sqrt(Math.max(0, 1 - (i * 0.32) ** 2)) * gr, gr * 0.14, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();

    // Diagonal broadcast ticker stripes
    g.fillStyle = 'rgba(255, 224, 51, 0.08)';
    for (let x = -h; x < w + h; x += 64) {
      g.beginPath();
      g.moveTo(x + ((t * 30) % 64), 0);
      g.lineTo(x + 24 + ((t * 30) % 64), 0);
      g.lineTo(x - 100 + ((t * 30) % 64), h);
      g.lineTo(x - 124 + ((t * 30) % 64), h);
      g.closePath();
      g.fill();
    }

    // Studio dressing-room vanity mirror bulbs framing left & right
    for (let side of [16, w - 16]) {
      g.fillStyle = '#2B213A';
      g.fillRect(side - 14, 0, 28, h);
      for (let y = 36; y < h - 20; y += 56) {
        g.fillStyle = PALETTE.yellow;
        g.strokeStyle = INK;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(side, y, 10, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
    }

    // News desk counter at bottom
    const deskY = h * 0.82;
    g.fillStyle = '#D93829';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.fillRect(0, deskY, w, h - deskY);
    g.beginPath();
    g.moveTo(0, deskY);
    g.lineTo(w, deskY);
    g.stroke();
    g.fillStyle = PALETTE.yellow;
    g.fillRect(0, deskY + 6, w, 12);
  },

  /**
   * Wild Kaiten Sushi Kitchen (Sushi Slap!)
   */
  drawSushiKitchen(g, w, h, t = 0) {
    // Warm cypress wood wall panels
    g.fillStyle = '#F2C98A';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#C99652';
    g.lineWidth = 3;
    for (let x = 0; x < w; x += 48) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h * 0.72);
      g.stroke();
    }

    // Noren fabric shop curtain hanging across top
    const panels = 5;
    const pw = w / panels;
    const norenKanji = ['寿', '司', '魂', '鮮', '旨'];
    for (let i = 0; i < panels; i++) {
      const sway = Math.sin(t * 2.5 + i * 0.8) * 3;
      const px = i * pw + 6;
      g.fillStyle = i % 2 === 0 ? '#1C355E' : '#24457A';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(px, -6, pw - 12, 86 + sway, 10);
      g.fill();
      g.stroke();
      g.fillStyle = PALETTE.cream;
      g.font = `900 28px 'Space Grotesk', sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(norenKanji[i], px + (pw - 12) / 2, 42 + sway * 0.5);
    }

    // Swirling conveyor track surface
    const beltY = h * 0.56;
    const beltH = h * 0.25;
    g.fillStyle = '#2B2F42';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.fillRect(0, beltY, w, beltH);
    g.beginPath();
    g.moveTo(0, beltY);
    g.lineTo(w, beltY);
    g.moveTo(0, beltY + beltH);
    g.lineTo(w, beltY + beltH);
    g.stroke();

    // Scrolling metal conveyor slats
    const slatOff = (t * 240) % 52;
    g.strokeStyle = '#4B5270';
    g.lineWidth = 4;
    for (let x = -52 + slatOff; x < w + 52; x += 52) {
      g.beginPath();
      g.moveTo(x, beltY + 4);
      g.lineTo(x - 16, beltY + beltH - 4);
      g.stroke();
    }

    // Glossy cedar counter lip in foreground
    g.fillStyle = '#C97B3A';
    g.fillRect(0, beltY + beltH, w, h - (beltY + beltH));
    g.fillStyle = '#E69F5C';
    g.fillRect(0, beltY + beltH, w, 12);
  },

  /**
   * Neon Midnight Laundromat (Octopus Spin & Boss Octo-Wash!)
   */
  drawLaundromat(g, w, h, t = 0, danger = false) {
    // Pastel mint-to-sky tiled laundromat wall
    g.fillStyle = danger ? '#3D1538' : '#C8F4EC';
    g.fillRect(0, 0, w, h);

    // Crisp ceramic tiles
    g.strokeStyle = danger ? 'rgba(255,46,136,0.28)' : 'rgba(18, 16, 26, 0.12)';
    g.lineWidth = 2;
    for (let x = 0; x < w; x += 42) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h * 0.78);
      g.stroke();
    }
    for (let y = 0; y < h * 0.78; y += 42) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    // Swaying clothesline with colorful socks/shirts overhead
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(0, 28);
    g.quadraticCurveTo(w * 0.5, 58, w, 28);
    g.stroke();
    const sockColors = [PALETTE.magenta, PALETTE.yellow, PALETTE.cyan, PALETTE.tangerine];
    for (let i = 0; i < 4; i++) {
      const sx = w * (0.16 + i * 0.22);
      const sy = 38 + Math.sin((i / 3) * Math.PI) * 14;
      g.save();
      g.translate(sx, sy);
      g.rotate(Math.sin(t * 3 + i * 1.4) * 0.16);
      g.fillStyle = sockColors[i];
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(-10, 0, 20, 32, 6);
      g.roundRect(-10, 22, 28, 13, 6);
      g.fill();
      g.stroke();
      g.restore();
    }

    // Checkered linoleum laundromat floor
    const fy = h * 0.78;
    g.fillStyle = danger ? '#240E26' : '#52687A';
    g.fillRect(0, fy, w, h - fy);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, fy);
    g.lineTo(w, fy);
    g.stroke();

    // Drifting translucent soap bubbles!
    for (let i = 0; i < 12; i++) {
      const bx = ((i * 113 + t * (28 + (i % 4) * 10)) % (w + 60)) - 30;
      const by = h - ((i * 79 + t * (40 + (i % 3) * 14)) % (h + 60));
      const br = 8 + (i % 4) * 5;
      g.fillStyle = 'rgba(255, 255, 255, 0.35)';
      g.strokeStyle = 'rgba(29, 233, 233, 0.7)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(bx, by, br, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.arc(bx - br * 0.32, by - br * 0.32, br * 0.22, 0, Math.PI * 2);
      g.fill();
    }
  },

  /**
   * Moonlit Theatrical Frog Opera Pond (Frog Choir!)
   */
  drawOperaPond(g, w, h, t = 0) {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#13163A');
    sky.addColorStop(0.55, '#1F4068');
    sky.addColorStop(0.56, '#135D66');
    sky.addColorStop(1, '#0B303D');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // Giant glowing cream opera moon
    g.fillStyle = PALETTE.cream;
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(w * 0.5, h * 0.24, Math.min(w, h) * 0.14, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Shimmering water ripples
    g.strokeStyle = 'rgba(168, 245, 59, 0.26)';
    g.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const rx = w * (0.12 + i * 0.15);
      const ry = h * (0.64 + (i % 3) * 0.11);
      const rw = 28 + Math.sin(t * 3 + i) * 10;
      g.beginPath();
      g.ellipse(rx, ry, rw, 6, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // Golden theatrical curtains on edges
    drawCurtains(g, w, h, '#9E1B42', '#690D2B');

    // Drifting golden fireflies
    for (let i = 0; i < 14; i++) {
      const fx = (w * ((i * 0.19 + Math.sin(t + i) * 0.05) % 1) + w) % w;
      const fy = h * 0.15 + ((i * 47 + Math.cos(t * 1.4 + i) * 20) % (h * 0.45));
      g.fillStyle = PALETTE.yellow;
      g.beginPath();
      g.arc(fx, fy, 3 + Math.sin(t * 5 + i) * 1.5, 0, Math.PI * 2);
      g.fill();
    }
  },

  /**
   * Retro Pastel Ice Cream Parlor (Scoop Tower & Boss Sneeze-Zilla!)
   */
  drawIceCreamParlor(g, w, h, t = 0) {
    // Striped pastel mint/cream parlor wallpaper
    g.fillStyle = '#FFF0F6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#FFE0EC';
    for (let x = 0; x < w; x += 48) {
      g.fillRect(x, 0, 24, h);
    }

    // Scalloped red-and-cream diner awning across top
    const scallops = Math.max(7, Math.ceil(w / 62));
    const sw = w / scallops;
    for (let i = 0; i < scallops; i++) {
      g.fillStyle = i % 2 === 0 ? PALETTE.magenta : PALETTE.cream;
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(i * sw, 0);
      g.lineTo((i + 1) * sw, 0);
      g.lineTo((i + 1) * sw, 42);
      g.arc(i * sw + sw / 2, 42, sw / 2, 0, Math.PI);
      g.closePath();
      g.fill();
      g.stroke();
    }

    // Checkerboard diner counter at bottom
    const fy = h * 0.84;
    g.fillStyle = PALETTE.cyan;
    g.fillRect(0, fy, w, h - fy);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, fy);
    g.lineTo(w, fy);
    g.stroke();

    // Floating pastel confetti sprinkles
    const cols = [PALETTE.magenta, PALETTE.cyan, PALETTE.yellow, PALETTE.mint];
    for (let i = 0; i < 14; i++) {
      const sx = ((i * 97 + t * 18) % (w + 40)) - 20;
      const sy = 74 + ((i * 53) % (h * 0.65));
      g.save();
      g.translate(sx, sy);
      g.rotate(i + t * 0.5);
      g.fillStyle = cols[i % cols.length];
      g.beginPath();
      g.roundRect(-8, -3, 16, 6, 3);
      g.fill();
      g.restore();
    }
  },

  /**
   * Grandma's Cozy Kitchen (Burrito Defuse & Bear Sneak!)
   */
  drawCozyKitchen(g, w, h, t = 0, alert = 0) {
    g.fillStyle = '#FFF1D0';
    g.fillRect(0, 0, w, h);

    // Warm yellow & cream gingham tile pattern
    g.fillStyle = 'rgba(255, 168, 76, 0.22)';
    const ts = 44;
    for (let y = 0; y < h * 0.76; y += ts) {
      for (let x = 0; x < w; x += ts) {
        if (((x / ts) + (y / ts)) % 2 === 0) g.fillRect(x, y, ts, ts);
      }
    }

    // Red emergency strobe overlay when alert > 0
    if (alert > 0) {
      g.fillStyle = `rgba(255, 46, 136, ${(0.12 + Math.abs(Math.sin(t * 14)) * 0.24) * alert})`;
      g.fillRect(0, 0, w, h);
    }

    // Wooden kitchen counter
    const cy = h * 0.74;
    g.fillStyle = '#C98A4B';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.fillRect(0, cy, w, h - cy);
    g.fillStyle = '#E6AE72';
    g.fillRect(0, cy, w, 16);
    g.beginPath();
    g.moveTo(0, cy);
    g.lineTo(w, cy);
    g.stroke();
  },

  /**
   * Steaming Mount Fuji Yuzu Onsen (Capybara Spa!)
   */
  drawOnsen(g, w, h, t = 0) {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#FFB56B');
    sky.addColorStop(0.55, '#FF758F');
    sky.addColorStop(1, '#FFF1D6');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h * 0.62);

    // Classic bathhouse Mount Fuji painted mural!
    g.fillStyle = '#3B6EA5';
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(w * 0.14, h * 0.62);
    g.quadraticCurveTo(w * 0.38, h * 0.44, w * 0.45, h * 0.24);
    g.lineTo(w * 0.55, h * 0.24);
    g.quadraticCurveTo(w * 0.62, h * 0.44, w * 0.86, h * 0.62);
    g.closePath();
    g.fill();
    g.stroke();
    // Snow cap
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.moveTo(w * 0.45, h * 0.24);
    g.lineTo(w * 0.55, h * 0.24);
    g.lineTo(w * 0.60, h * 0.35);
    g.lineTo(w * 0.54, h * 0.33);
    g.lineTo(w * 0.50, h * 0.37);
    g.lineTo(w * 0.46, h * 0.33);
    g.lineTo(w * 0.40, h * 0.35);
    g.closePath();
    g.fill();
    g.stroke();

    // Wooden hinoki bath rim + shimmering turquoise water
    const wy = h * 0.62;
    g.fillStyle = '#25C4C4';
    g.fillRect(0, wy, w, h - wy);
    g.fillStyle = '#B87B43';
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.fillRect(0, wy - 14, w, 24);
    g.strokeRect(-4, wy - 14, w + 8, 24);

    // Rising billowing anime steam puffs
    for (let i = 0; i < 8; i++) {
      const sx = ((i * 145 + Math.sin(t + i) * 20) % (w + 80)) - 40;
      const sy = wy - ((t * 36 + i * 50) % 150);
      g.fillStyle = 'rgba(255, 255, 255, 0.35)';
      g.beginPath();
      g.arc(sx, sy, 24 + (i % 3) * 8, 0, Math.PI * 2);
      g.fill();
    }
  },

  /**
   * Neon Tokyo Rooftop Skyline (Pigeon Mail & Toast Catch!)
   */
  drawNeonRooftop(g, w, h, t = 0) {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1B1145');
    sky.addColorStop(0.5, '#6B1F6E');
    sky.addColorStop(0.82, '#FF6B4A');
    sky.addColorStop(1, '#FFE066');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // Big stylized sunset sun with synthwave slices
    g.fillStyle = PALETTE.yellow;
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(w * 0.74, h * 0.34, Math.min(w, h) * 0.14, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Silhouetted cel-shaded city skyline with glowing windows
    const base = h * 0.84;
    const bCount = Math.ceil(w / 68) + 1;
    for (let i = 0; i < bCount; i++) {
      const bx = i * 68 - 10;
      const bh = 95 + ((i * 53) % 130);
      g.fillStyle = i % 2 === 0 ? '#1C1438' : '#261A4D';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.fillRect(bx, base - bh, 64, bh);
      g.strokeRect(bx, base - bh, 64, bh);
      g.fillStyle = i % 3 === 0 ? PALETTE.cyan : PALETTE.yellow;
      for (let wy = base - bh + 14; wy < base - 14; wy += 20) {
        if ((i + wy) % 2 === 0) {
          g.fillRect(bx + 10, wy, 12, 9);
          g.fillRect(bx + 36, wy, 12, 9);
        }
      }
    }

    // Rooftop ledge foreground
    g.fillStyle = '#2B2342';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.fillRect(0, base, w, h - base);
    g.beginPath();
    g.moveTo(0, base);
    g.lineTo(w, base);
    g.stroke();
  },

  /**
   * High-Speed Supermarket Aisle (Granny Cart!)
   */
  drawSupermarketAisle(g, w, h, t = 0) {
    g.fillStyle = '#FFF5D9';
    g.fillRect(0, 0, w, h);

    const vpX = w * 0.5;
    const vpY = h * 0.24;

    // Left & right perspective store shelves with illustrated shelf tiers & scrolling cereal boxes!
    g.fillStyle = '#E86A33';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(vpX - 95, vpY);
    g.lineTo(vpX - 95, h * 0.42);
    g.lineTo(0, h * 0.86);
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = '#2B9AE8';
    g.beginPath();
    g.moveTo(w, 0);
    g.lineTo(vpX + 95, vpY);
    g.lineTo(vpX + 95, h * 0.42);
    g.lineTo(w, h * 0.86);
    g.closePath();
    g.fill();
    g.stroke();

    // Shelf divider lines & scrolling colorful product boxes
    const boxColors = [PALETTE.yellow, PALETTE.magenta, PALETTE.mint, PALETTE.cream, PALETTE.cyan];
    for (let tier = 0; tier < 3; tier++) {
      const f = 0.25 + tier * 0.28;
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, h * 0.86 * f);
      g.lineTo(vpX - 95, vpY + (h * 0.42 - vpY) * f);
      g.moveTo(w, h * 0.86 * f);
      g.lineTo(vpX + 95, vpY + (h * 0.42 - vpY) * f);
      g.stroke();

      for (let k = 0; k < 4; k++) {
        const p = ((k * 0.25 + t * 0.55) % 1);
        const lx = (vpX - 95) * (1 - p);
        const ly = (vpY + (h * 0.42 - vpY) * f) * (1 - p) + (h * 0.86 * f) * p;
        const bw = 12 + p * 22;
        const bh = 14 + p * 28;
        g.fillStyle = boxColors[(tier + k) % boxColors.length];
        g.fillRect(lx, ly - bh, bw, bh);
        g.strokeRect(lx, ly - bh, bw, bh);

        const rx = (vpX + 95) * (1 - p) + w * p - bw;
        g.fillStyle = boxColors[(tier + k + 2) % boxColors.length];
        g.fillRect(rx, ly - bh, bw, bh);
        g.strokeRect(rx, ly - bh, bw, bh);
      }
    }

    // Shiny rushing grocery floor
    const floor = g.createLinearGradient(0, h * 0.34, 0, h);
    floor.addColorStop(0, '#D9E4F5');
    floor.addColorStop(1, '#FFFFFF');
    g.fillStyle = floor;
    g.beginPath();
    g.moveTo(vpX - 95, h * 0.36);
    g.lineTo(vpX + 95, h * 0.36);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();
    g.fill();
    g.stroke();

    // Animated rushing aisle lane dividers
    const dashOff = (t * 280) % 44;
    g.strokeStyle = 'rgba(255, 90, 38, 0.38)';
    g.lineWidth = 4;
    g.setLineDash([22, 22]);
    g.lineDashOffset = -dashOff;
    for (let lane of [-0.33, 0.33]) {
      g.beginPath();
      g.moveTo(vpX + lane * 95, h * 0.38);
      g.lineTo(vpX + lane * w * 0.5, h);
      g.stroke();
    }
    g.setLineDash([]);
  },

  /**
   * Hyper-Pop DJ Club Stage (DJ Hamster & Balloon Pop-Star!)
   */
  drawPopStage(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#190B36');
    bg.addColorStop(0.65, '#3E146B');
    bg.addColorStop(1, '#1A0A2E');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Towering animated neon EQ bars!
    const bars = 14;
    const bw = w / bars;
    for (let i = 0; i < bars; i++) {
      const level = 0.22 + 0.52 * Math.abs(Math.sin(t * 5.2 + i * 0.72));
      const bh = h * 0.55 * level;
      g.fillStyle = i % 3 === 0 ? 'rgba(255,46,136,0.34)' : i % 3 === 1 ? 'rgba(29,233,233,0.3)' : 'rgba(255,224,51,0.3)';
      g.fillRect(i * bw + 4, h * 0.78 - bh, bw - 8, bh);
    }

    drawSpotlight(g, w * 0.25, 0, w * 0.5 + Math.sin(t * 2.2) * 140, h, 'rgba(255, 46, 136, 0.18)');
    drawSpotlight(g, w * 0.75, 0, w * 0.5 - Math.cos(t * 2.0) * 140, h, 'rgba(29, 233, 233, 0.18)');

    // Stage floor
    g.fillStyle = '#241042';
    g.strokeStyle = PALETTE.magenta;
    g.lineWidth = 4;
    g.fillRect(0, h * 0.78, w, h * 0.22);
    g.beginPath();
    g.moveTo(0, h * 0.78);
    g.lineTo(w, h * 0.78);
    g.stroke();
  },

  /**
   * Jewel-Heist Laser Museum Hallway (Laser Limbo!)
   */
  drawMuseumVault(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0D132B');
    bg.addColorStop(0.7, '#1B284F');
    bg.addColorStop(1, '#10162B');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Classical gallery columns & framed paintings in background
    for (let i = 0; i < 4; i++) {
      const cx = w * (0.14 + i * 0.24);
      g.fillStyle = '#243563';
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.fillRect(cx - 22, 0, 44, h * 0.78);
      g.strokeRect(cx - 22, 0, 44, h * 0.78);
    }

    // Security red ceiling strobes
    g.fillStyle = Math.sin(t * 9) > 0 ? 'rgba(255,46,136,0.22)' : 'rgba(29,233,233,0.14)';
    g.beginPath();
    g.moveTo(w * 0.5, 0);
    g.lineTo(w * 0.15, h);
    g.lineTo(w * 0.85, h);
    g.closePath();
    g.fill();

    // Polished checkered marble floor
    const fy = h * 0.78;
    g.fillStyle = '#2E3B5E';
    g.fillRect(0, fy, w, h - fy);
    g.strokeStyle = PALETTE.cyan;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, fy);
    g.lineTo(w, fy);
    g.stroke();
  },

  /**
   * Red Carpet Paparazzi Premiere (Photo Bomb!)
   */
  drawRedCarpet(g, w, h, t = 0, { quiet = false } = {}) {
    // Golden step-and-repeat studio sponsor backdrop!
    const bg = g.createLinearGradient(0, 0, 0, h * 0.75);
    bg.addColorStop(0, '#361C5E');
    bg.addColorStop(1, '#241242');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255, 224, 51, 0.14)';
    for (let y = 26; y < h * 0.72; y += 48) {
      for (let x = 24; x < w; x += 68) {
        g.beginPath();
        g.arc(x + ((y / 48) % 2) * 34, y, 7, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Sparkly random paparazzi camera pops in background (suppressed during quiet wait states)
    if (!quiet) {
      for (let i = 0; i < 5; i++) {
        const pulse = Math.sin(t * 7 + i * 2.3);
        if (pulse > 0.75) {
          const fx = ((i * 211 + 80) % (w - 80)) + 40;
          const fy = 60 + (i * 53) % (h * 0.4);
          g.fillStyle = 'rgba(255, 255, 255, 0.48)';
          g.beginPath();
          g.arc(fx, fy, 16, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    // Velvet red carpet & brass ropes
    const cy = h * 0.72;
    g.fillStyle = '#C91D48';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.fillRect(0, cy, w, h - cy);
    g.fillStyle = PALETTE.yellow;
    g.fillRect(0, cy, w, 10);
    g.beginPath();
    g.moveTo(0, cy);
    g.lineTo(w, cy);
    g.stroke();
  },

  /**
   * Bright Cartoon Tokyo Crosswalk (Traffic Stop!)
   */
  drawCrosswalk(g, w, h, t = 0) {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, '#56C8FF');
    sky.addColorStop(1, '#FFF1D0');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h * 0.55);

    // Cute pastel cartoon storefronts along sidewalk
    const shops = ['#FF6B57', '#FFE066', '#7BF1A8', '#C77DFF', '#56C8FF'];
    const sw = w / shops.length;
    shops.forEach((col, i) => {
      g.fillStyle = col;
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.fillRect(i * sw + 4, h * 0.24, sw - 8, h * 0.32);
      g.strokeRect(i * sw + 4, h * 0.24, sw - 8, h * 0.32);
      g.fillStyle = '#FFF6E5';
      g.fillRect(i * sw + 14, h * 0.32, sw - 28, h * 0.14);
      g.strokeRect(i * sw + 14, h * 0.32, sw - 28, h * 0.14);
    });

    // Asphalt road + bold white zebra crosswalk stripes!
    const ry = h * 0.54;
    g.fillStyle = '#333B4D';
    g.fillRect(0, ry, w, h - ry);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, ry);
    g.lineTo(w, ry);
    g.stroke();

    g.fillStyle = '#FFF6E5';
    for (let y = ry + 18; y < h - 30; y += 36) {
      g.fillRect(w * 0.36, y, w * 0.28, 18);
    }
  },

  /**
   * Neon Japanese UFO Catcher Arcade Cabinet (Plushie Crane!)
   */
  drawArcadeClaw(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#341C6E');
    bg.addColorStop(1, '#6E2485');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Diagonal glass cabinet sheen
    g.fillStyle = 'rgba(255, 255, 255, 0.08)';
    g.beginPath();
    g.moveTo(w * 0.12, 0);
    g.lineTo(w * 0.28, 0);
    g.lineTo(w * 0.08, h);
    g.lineTo(-w * 0.08, h);
    g.closePath();
    g.fill();

    // Overhead chrome crane gantry rail
    g.fillStyle = '#DCE6F2';
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.fillRect(16, 48, w - 32, 16);
    g.strokeRect(16, 48, w - 32, 16);

    // Glowing neon prize platform at bottom
    const py = h * 0.78;
    g.fillStyle = '#FF2E88';
    g.fillRect(0, py, w, h - py);
    g.fillStyle = PALETTE.cyan;
    g.fillRect(0, py, w, 12);
    g.beginPath();
    g.moveTo(0, py);
    g.lineTo(w, py);
    g.stroke();

    // Decorative floating neon arcade stars
    for (let i = 0; i < 6; i++) {
      const sx = ((i * 187 + t * 20) % w);
      const sy = 96 + (i * 63) % (h * 0.45);
      g.fillStyle = i % 2 === 0 ? 'rgba(255,224,51,0.34)' : 'rgba(29,233,233,0.34)';
      g.beginPath();
      g.arc(sx, sy, 6, 0, Math.PI * 2);
      g.fill();
    }
  },

  /**
   * Grand Muppet-Style Crimson Velvet Theater & Box Seat #88 Balcony
   */
  drawTheaterBalcony(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#581235');
    bg.addColorStop(0.62, '#8C1D4B');
    bg.addColorStop(1, '#420F28');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Golden baroque wallpaper diamonds
    g.strokeStyle = 'rgba(255, 224, 51, 0.18)';
    g.lineWidth = 2;
    for (let y = 24; y < h * 0.78; y += 44) {
      for (let x = 24; x < w; x += 54) {
        g.beginPath();
        g.moveTo(x, y - 14);
        g.lineTo(x + 14, y);
        g.lineTo(x, y + 14);
        g.lineTo(x - 14, y);
        g.closePath();
        g.stroke();
      }
    }

    drawSpotlight(g, w * 0.2, 0, w * 0.5 + Math.sin(t * 1.5) * w * 0.18, h, 'rgba(255, 224, 51, 0.2)');
    drawSpotlight(g, w * 0.8, 0, w * 0.5 - Math.cos(t * 1.3) * w * 0.18, h, 'rgba(255, 46, 136, 0.15)');
    drawCurtains(g, w, h, '#C81E4C', '#8C1134');

    // Warm wooden Broadway stage apron + glowing brass footlights
    const fy = h * 0.8;
    g.fillStyle = '#A66338';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.fillRect(0, fy, w, h - fy);
    g.beginPath();
    g.moveTo(0, fy);
    g.lineTo(w, fy);
    g.stroke();

    const bulbs = Math.max(6, Math.floor(w / 90));
    for (let i = 0; i < bulbs; i++) {
      const bx = ((i + 0.5) / bulbs) * w;
      g.fillStyle = PALETTE.yellow;
      g.beginPath();
      g.arc(bx, fy + 4, 8, Math.PI, 0);
      g.fill();
      g.stroke();
    }
  },

  /**
   * Bustling Channel 88 Backstage Corridor & Rigging
   */
  drawBackstageHall(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h * 0.8);
    bg.addColorStop(0, '#362959');
    bg.addColorStop(1, '#4B3A75');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Brick/cinderblock backstage wall texture
    g.strokeStyle = 'rgba(255, 246, 229, 0.11)';
    g.lineWidth = 2;
    for (let y = 0; y < h * 0.78; y += 34) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
      const off = (y / 34) % 2 === 0 ? 0 : 28;
      for (let x = off; x < w; x += 56) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 34);
        g.stroke();
      }
    }

    // Overhead studio rigging pipes & hanging sandbag ropes
    g.fillStyle = '#1E1733';
    g.fillRect(0, 0, w, 24);
    g.strokeStyle = '#B8C5D9';
    g.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const rx = w * (0.12 + i * 0.25);
      g.beginPath();
      g.moveTo(rx, 24);
      g.lineTo(rx + Math.sin(t * 2 + i) * 5, h * 0.78);
      g.stroke();
    }

    // Warm studio work-light wash
    drawSpotlight(g, w * 0.5, 24, w * 0.5, h * 0.82, 'rgba(255, 246, 229, 0.1)');

    // Taped backstage floor
    const fy = h * 0.78;
    g.fillStyle = '#534478';
    g.fillRect(0, fy, w, h - fy);
    g.strokeStyle = PALETTE.yellow;
    g.lineWidth = 4;
    g.setLineDash([18, 12]);
    g.beginPath();
    g.moveTo(0, fy + 10);
    g.lineTo(w, fy + 10);
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, fy);
    g.lineTo(w, fy);
    g.stroke();

    // Glowing red ON-AIR backstage badge tucked safely on lower-right floor trim (clear of top HUD pills!)
    const onPulse = 0.7 + 0.3 * Math.sin(t * 7);
    g.save();
    g.fillStyle = `rgba(255, 46, 136, ${onPulse})`;
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(w - 94, fy + 22, 82, 24, 7);
    g.fill();
    g.stroke();
    g.fillStyle = PALETTE.cream;
    g.font = `900 11px 'Bungee', sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('● ON AIR', w - 53, fy + 34.5);
    g.restore();
  },

  /**
   * Daredevil Stunt Arena (Rocco's Cannonball & High-Wire!)
   */
  drawStuntArena(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#1E2C7A');
    bg.addColorStop(0.58, '#3B52B8');
    bg.addColorStop(1, '#262E6B');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Circus-style vertical arena stripes
    g.fillStyle = 'rgba(255, 224, 51, 0.1)';
    for (let x = 0; x < w; x += 64) {
      g.fillRect(x, 0, 32, h * 0.8);
    }

    // Overhead stunt bunting pennants
    const flags = Math.max(8, Math.floor(w / 52));
    const fw = w / flags;
    const fCols = [PALETTE.magenta, PALETTE.yellow, PALETTE.cyan, PALETTE.tangerine];
    for (let i = 0; i < flags; i++) {
      g.fillStyle = fCols[i % fCols.length];
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(i * fw, 0);
      g.lineTo((i + 1) * fw, 0);
      g.lineTo((i + 0.5) * fw, 32 + Math.sin(t * 4 + i) * 3);
      g.closePath();
      g.fill();
      g.stroke();
    }

    drawSpotlight(g, w * 0.15, 0, w * 0.65 + Math.sin(t * 2) * 80, h, 'rgba(29, 233, 233, 0.2)');

    // Checkered safety mat floor
    const fy = h * 0.8;
    g.fillStyle = '#E63946';
    g.fillRect(0, fy, w, h - fy);
    g.fillStyle = PALETTE.yellow;
    for (let x = 0; x < w; x += 48) {
      g.fillRect(x, fy, 24, 16);
    }
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, fy);
    g.lineTo(w, fy);
    g.stroke();
  },

  /**
   * Dr. Squeaks' Channel 88 Chaos Labs!
   */
  drawChaosLab(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#143A52');
    bg.addColorStop(0.68, '#1F5B78');
    bg.addColorStop(1, '#123145');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Glowing lab blueprint grid
    g.strokeStyle = 'rgba(29, 233, 233, 0.18)';
    g.lineWidth = 1.5;
    for (let x = 0; x < w; x += 36) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.78); g.stroke();
    }
    for (let y = 0; y < h * 0.78; y += 36) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }

    // Bubbling neon specimen vats in background
    for (const vx of [w * 0.12, w * 0.88]) {
      g.fillStyle = 'rgba(46, 232, 158, 0.28)';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(vx - 26, h * 0.16, 52, h * 0.56, 16);
      g.fill();
      g.stroke();
      for (let b = 0; b < 4; b++) {
        const by = h * 0.68 - ((t * 45 + b * 42) % (h * 0.46));
        g.fillStyle = 'rgba(255, 255, 255, 0.52)';
        g.beginPath();
        g.arc(vx + Math.sin(t * 3 + b) * 10, by, 6 + (b % 2) * 3, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Hazard-striped steel lab bench
    const fy = h * 0.78;
    g.fillStyle = '#475569';
    g.fillRect(0, fy, w, h - fy);
    g.fillStyle = PALETTE.yellow;
    g.fillRect(0, fy, w, 14);
    g.fillStyle = INK;
    for (let x = -20; x < w + 20; x += 36) {
      g.beginPath();
      g.moveTo(x, fy);
      g.lineTo(x + 16, fy);
      g.lineTo(x + 6, fy + 14);
      g.lineTo(x - 10, fy + 14);
      g.closePath();
      g.fill();
    }
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, fy);
    g.lineTo(w, fy);
    g.stroke();
  },

  /**
   * Maestra Bella's Symphony Orchestra Pit!
   */
  drawOrchestraPit(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#3B1A54');
    bg.addColorStop(0.55, '#6B265E');
    bg.addColorStop(1, '#421E24');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Floating golden musical staff ribbons
    g.strokeStyle = 'rgba(255, 224, 51, 0.28)';
    g.lineWidth = 2.5;
    for (let s = 0; s < 5; s++) {
      g.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const y = h * 0.24 + s * 10 + Math.sin(x * 0.014 + t * 2.2) * 14;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }

    drawCurtains(g, w, h, '#9D174D', '#6B0F35');

    // Warm mahogany orchestra pit floor + brass rail
    const fy = h * 0.78;
    g.fillStyle = '#85422B';
    g.fillRect(0, fy, w, h - fy);
    g.strokeStyle = PALETTE.yellow;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, fy);
    g.lineTo(w, fy);
    g.stroke();
  },

  /**
   * Sunny Brick-Oven Italian Pizzeria Kitchen (Pizza Spin & Flying Meatballs!)
   */
  drawPizzeria(g, w, h, t = 0) {
    // Warm cream plaster upper wall
    const wall = g.createLinearGradient(0, 0, 0, h * 0.78);
    wall.addColorStop(0, '#FFF1D0');
    wall.addColorStop(1, '#FAD9A1');
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);

    // Brick wainscot band
    const by0 = h * 0.44;
    g.fillStyle = '#C85A32';
    g.fillRect(0, by0, w, h * 0.36);
    g.strokeStyle = '#9E3E1D';
    g.lineWidth = 2.5;
    for (let y = by0; y < h * 0.8; y += 22) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      const off = Math.floor((y - by0) / 22) % 2 === 0 ? 0 : 24;
      for (let x = off; x < w; x += 48) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 22); g.stroke();
      }
    }

    // Glowing stone pizza oven arch in center-back
    const ox = w * 0.5;
    const oy = h * 0.58;
    g.fillStyle = '#3B1D14';
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(ox, oy, Math.min(72, w * 0.18), Math.PI, 0);
    g.lineTo(ox + Math.min(72, w * 0.18), oy + 40);
    g.lineTo(ox - Math.min(72, w * 0.18), oy + 40);
    g.closePath();
    g.fill();
    g.stroke();
    // Warm dancing oven fire glow
    const glow = 0.65 + 0.25 * Math.sin(t * 9);
    g.fillStyle = `rgba(255, 130, 30, ${glow})`;
    g.beginPath();
    g.arc(ox, oy + 12, Math.min(44, w * 0.11), Math.PI, 0);
    g.fill();

    // Red & white striped pizzeria awning along top
    const stripes = Math.max(8, Math.ceil(w / 46));
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? '#E63946' : '#FFF8EB';
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(i * sw, -6, sw, 46, [0, 0, 14, 14]);
      g.fill();
      g.stroke();
    }

    // Red-and-white checkered flour counter at bottom
    const fy = h * 0.78;
    g.fillStyle = '#FFF8EB';
    g.fillRect(0, fy, w, h - fy);
    g.fillStyle = '#E63946';
    const sq = 26;
    for (let y = fy; y < h; y += sq) {
      for (let x = 0; x < w; x += sq) {
        if ((Math.floor(x / sq) + Math.floor((y - fy) / sq)) % 2 === 0) {
          g.fillRect(x, y, sq, sq);
        }
      }
    }
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, fy); g.lineTo(w, fy); g.stroke();
  },

  /**
   * Bright Pastel Vet Clinic Exam Room (Dr. Olga's Checkup!)
   */
  drawVetClinic(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h * 0.8);
    bg.addColorStop(0, '#E0FBF3');
    bg.addColorStop(1, '#BCEEE0');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Clean pastel clinic tiles
    g.strokeStyle = 'rgba(20, 120, 100, 0.12)';
    g.lineWidth = 2;
    for (let x = 0; x < w; x += 42) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.76); g.stroke();
    }
    for (let y = 0; y < h * 0.76; y += 42) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }

    // Cute heart-monitor chart on upper-right wall
    const cx = w - 92;
    const cy = 62;
    g.fillStyle = '#FFFDF7';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath();
    g.roundRect(cx, cy, 74, 52, 10);
    g.fill();
    g.stroke();
    g.strokeStyle = '#FF2E88';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx + 8, cy + 28);
    g.lineTo(cx + 24, cy + 28);
    g.lineTo(cx + 32, cy + 12 + Math.sin(t * 7) * 4);
    g.lineTo(cx + 42, cy + 40);
    g.lineTo(cx + 50, cy + 28);
    g.lineTo(cx + 66, cy + 28);
    g.stroke();

    // Red-cross clinic banner decal on left wall
    g.fillStyle = '#FFFFFF';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(54, 88, 22, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#FF3B30';
    g.fillRect(48, 76, 12, 24);
    g.fillRect(42, 82, 24, 12);

    // Clean steel & sky-blue exam table at bottom
    const fy = h * 0.76;
    g.fillStyle = '#8AD8F8';
    g.fillRect(0, fy, w, h - fy);
    g.fillStyle = '#E6F7FF';
    g.fillRect(0, fy, w, 14);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, fy); g.lineTo(w, fy); g.stroke();
  },

  /**
   * Retro Chrome Sci-Fi Starship Space Viewport (Alpacas in Orbit & Alien Interview!)
   */
  drawSpaceBridge(g, w, h, t = 0) {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0D1333');
    bg.addColorStop(0.65, '#1B2561');
    bg.addColorStop(1, '#281A52');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Scrolling starfield
    for (let i = 0; i < 28; i++) {
      const sx = (((i * 137 - t * (35 + (i % 4) * 28)) % w) + w) % w;
      const sy = (i * 73) % (h * 0.8);
      const r = 1.5 + (i % 3) * 1.3;
      g.fillStyle = i % 5 === 0 ? PALETTE.cyan : i % 7 === 0 ? PALETTE.yellow : '#FFFFFF';
      g.beginPath();
      g.arc(sx, sy, r, 0, Math.PI * 2);
      g.fill();
    }

    // Ringed retro planet in upper right
    g.save();
    g.translate(w * 0.82, h * 0.22);
    g.fillStyle = PALETTE.magenta;
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(0, 0, 28, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = PALETTE.yellow;
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(0, 0, 48, 12, -0.25, 0, Math.PI * 2);
    g.stroke();
    g.restore();

    // Retro chrome starship console deck at bottom
    const fy = h * 0.82;
    g.fillStyle = '#342B52';
    g.fillRect(0, fy, w, h - fy);
    g.strokeStyle = PALETTE.cyan;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, fy);
    g.lineTo(w, fy);
    g.stroke();
  },

  /**
   * Sharp comic cel-shaded text (automatically omits heavy ink stroke on dark fills!)
   */
  drawCelText(g, text, x, y, size = 26, fill = PALETTE.cream, align = 'center', rot = 0, maxWidth = 0) {
    g.save();
    g.translate(x, y);
    if (rot) g.rotate(rot);
    g.font = `900 ${size}px 'Bungee', 'Space Grotesk', system-ui, sans-serif`;
    if (maxWidth > 0) {
      const mw = g.measureText(text).width;
      if (mw > maxWidth) {
        const s = maxWidth / mw;
        g.scale(s, s);
      }
    }
    g.textAlign = align;
    g.textBaseline = 'middle';
    const isDark =
      fill === INK ||
      fill === '#12101A' ||
      fill === '#000' ||
      fill === '#000000' ||
      fill === PALETTE.plum950;
    if (!isDark) {
      g.lineWidth = Math.max(4.5, size * 0.22);
      g.lineJoin = 'round';
      g.strokeStyle = INK;
      g.strokeText(text, 0, 0);
    }
    g.fillStyle = fill;
    g.fillText(text, 0, 0);
    g.restore();
  },

  /**
   * Tilted Persona-5 / BONK BLITZ comic ribbon badge (auto-fits narrow phone viewports!)
   */
  drawComicPill(g, text, x, y, fill = PALETTE.yellow, textColor = INK, size = 15, rot = -0.03) {
    g.save();
    g.font = `900 ${size}px 'Bungee', 'Space Grotesk', system-ui, sans-serif`;
    const tw = g.measureText(text).width + 26;
    const th = size + 16;
    const tf = g.getTransform ? g.getTransform() : null;
    const scaleX = tf ? Math.max(0.5, Math.hypot(tf.a, tf.b)) : 1;
    const canvasW = (g.canvas?.width || 800) / scaleX;
    const maxW = Math.max(120, canvasW - 18);
    const fit = Math.min(1, maxW / Math.max(1, tw));
    const halfFitW = (tw * fit) / 2;
    const clampedX = canvasW > 0 ? Math.max(halfFitW + 8, Math.min(canvasW - halfFitW - 8, x)) : x;

    g.translate(clampedX, y);
    if (rot) g.rotate(rot);
    if (fit < 1) g.scale(fit, fit);
    g.fillStyle = INK;
    g.beginPath();
    g.roundRect(-tw / 2 + 4, -th / 2 + 4, tw, th, 10);
    g.fill();
    g.fillStyle = fill;
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath();
    g.roundRect(-tw / 2, -th / 2, tw, th, 10);
    g.fill();
    g.stroke();
    g.fillStyle = textColor;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 0, 1);
    g.restore();
  },

  drawSpeedlines(g, w, h, alpha = 0.28, color = PALETTE.yellow) {
    g.save();
    g.strokeStyle = color;
    g.globalAlpha = alpha;
    g.lineWidth = 3;
    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.hypot(w, h) * 0.65;
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const r0 = maxR * (0.48 + (i % 3) * 0.08);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
      g.stroke();
    }
    g.restore();
  },
};

function drawSpotlight(g, x0, y0, x1, y1, color) {
  g.save();
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x0 - 14, y0);
  g.lineTo(x0 + 14, y0);
  g.lineTo(x1 + 95, y1);
  g.lineTo(x1 - 95, y1);
  g.closePath();
  g.fill();
  g.restore();
}

function drawCurtains(g, w, h, mainColor, shadeColor) {
  const cw = Math.min(72, w * 0.1);
  for (const side of [-1, 1]) {
    g.save();
    const xEdge = side === -1 ? 0 : w;
    g.fillStyle = mainColor;
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(xEdge, 0);
    g.lineTo(xEdge - side * cw * 1.15, 0);
    g.quadraticCurveTo(xEdge - side * cw * 0.55, h * 0.45, xEdge - side * cw * 0.95, h);
    g.lineTo(xEdge, h);
    g.closePath();
    g.fill();
    g.stroke();

    // Curtain fold shadow
    g.fillStyle = shadeColor;
    g.beginPath();
    g.moveTo(xEdge, 0);
    g.lineTo(xEdge - side * cw * 0.5, 0);
    g.quadraticCurveTo(xEdge - side * cw * 0.25, h * 0.45, xEdge - side * cw * 0.42, h);
    g.lineTo(xEdge, h);
    g.closePath();
    g.fill();
    g.restore();
  }
}

function drawHalftoneCorners(g, w, h, color) {
  g.save();
  g.fillStyle = color;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5 - row; col++) {
      const r = 4.2 - row * 0.7;
      g.beginPath();
      g.arc(14 + col * 14, 34 + row * 14, r, 0, Math.PI * 2);
      g.arc(w - 14 - col * 14, 34 + row * 14, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}
