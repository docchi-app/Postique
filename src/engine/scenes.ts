import type { Img, SceneName } from './types';

/*
 * Cartoon scenes drawn in code. They are the fallback for sample photos (samples.ts): they show at
 * once, offline, and until a photo has loaded, so no slot is ever blank.
 */

const W = 720;
const H = 960;
/** Scenes are drawn at this multiple of their design size, so they stay sharp in 4K exports. */
const SCALE = 2;
const cache = new Map<string, Img>();

function lin(g: CanvasRenderingContext2D, y0: number, y1: number, stops: [number, string][]) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  return gr;
}
function rad(g: CanvasRenderingContext2D, x: number, y: number, r: number, stops: [number, string][]) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  return gr;
}
function ellipse(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}
function person(g: CanvasRenderingContext2D, x: number, y: number, s: number, skin: string, top: string, hair: string) {
  // Shoulders
  g.fillStyle = top;
  g.beginPath();
  g.moveTo(x - 150 * s, y + 420 * s);
  g.bezierCurveTo(x - 150 * s, y + 210 * s, x - 90 * s, y + 170 * s, x, y + 165 * s);
  g.bezierCurveTo(x + 90 * s, y + 170 * s, x + 150 * s, y + 210 * s, x + 150 * s, y + 420 * s);
  g.closePath();
  g.fill();
  // Neck
  g.fillStyle = skin;
  g.fillRect(x - 26 * s, y + 90 * s, 52 * s, 90 * s);
  // Head
  ellipse(g, x, y + 40 * s, 70 * s, 88 * s, skin);
  // Hair
  g.fillStyle = hair;
  g.beginPath();
  g.ellipse(x, y + 5 * s, 78 * s, 66 * s, 0, Math.PI, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(x - 58 * s, y + 60 * s, 22 * s, 80 * s, 0.1, 0, Math.PI * 2);
  g.ellipse(x + 58 * s, y + 60 * s, 22 * s, 80 * s, -0.1, 0, Math.PI * 2);
  g.fill();
}

const painters: Record<SceneName, (g: CanvasRenderingContext2D) => void> = {
  portrait(g) {
    g.fillStyle = lin(g, 0, H, [[0, '#E9B9A0'], [0.55, '#C9826B'], [1, '#6B3B36']]);
    g.fillRect(0, 0, W, H);
    g.fillStyle = rad(g, 560, 160, 420, [[0, 'rgba(255,226,180,0.9)'], [1, 'rgba(255,226,180,0)']]);
    g.fillRect(0, 0, W, H);
    person(g, 360, 300, 1.45, '#B8735A', '#1F2A3A', '#1A1210');
  },
  beach(g) {
    g.fillStyle = lin(g, 0, 520, [[0, '#7FB8E6'], [0.7, '#F7C9A3'], [1, '#FBE0C2']]);
    g.fillRect(0, 0, W, 520);
    ellipse(g, 500, 430, 70, 70, 'rgba(255,240,210,0.95)');
    g.fillStyle = lin(g, 480, 700, [[0, '#2E7FA6'], [1, '#5FB3C7']]);
    g.fillRect(0, 480, W, 240);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect(40 + i * 75, 520 + (i % 3) * 40, 46, 3);
    }
    g.fillStyle = lin(g, 690, H, [[0, '#F2D7AE'], [1, '#D9B585']]);
    g.beginPath();
    g.moveTo(0, 720);
    g.quadraticCurveTo(360, 670, W, 710);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.fill();
    // Palm
    g.strokeStyle = '#3A2A1E';
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(120, 900);
    g.quadraticCurveTo(150, 600, 90, 300);
    g.stroke();
    g.fillStyle = '#21402E';
    for (let a = 0; a < 7; a++) {
      g.save();
      g.translate(90, 300);
      g.rotate(-2.6 + a * 0.75);
      g.beginPath();
      g.ellipse(110, 0, 120, 22, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  },
  city(g) {
    g.fillStyle = lin(g, 0, H, [[0, '#1B1F4A'], [0.55, '#C4587A'], [1, '#F2A65A']]);
    g.fillRect(0, 0, W, H);
    ellipse(g, 360, 640, 120, 120, 'rgba(255,200,140,0.6)');
    let x = -20;
    let n = 3;
    while (x < W) {
      n = (n * 37 + 11) % 97;
      const bw = 70 + (n % 5) * 22;
      const bh = 260 + (n % 7) * 70;
      g.fillStyle = n % 2 ? '#141632' : '#1D2045';
      g.fillRect(x, H - bh, bw, bh);
      for (let wy = H - bh + 24; wy < H - 20; wy += 34) {
        for (let wx = x + 12; wx < x + bw - 14; wx += 22) {
          if ((wx * 7 + wy * 3 + n) % 5 < 2) {
            g.fillStyle = 'rgba(255,214,140,0.85)';
            g.fillRect(wx, wy, 9, 14);
          }
        }
      }
      x += bw + 6;
    }
  },
  mountain(g) {
    g.fillStyle = lin(g, 0, H, [[0, '#F5D0B0'], [0.5, '#E8A38A'], [1, '#8C5A6E']]);
    g.fillRect(0, 0, W, H);
    ellipse(g, 470, 300, 60, 60, 'rgba(255,245,225,0.95)');
    const layers: [string, number, number][] = [
      ['#B77E8C', 470, 0.9],
      ['#8A5A72', 580, 1.3],
      ['#5A3A55', 700, 1.7],
      ['#2E2034', 820, 2.2],
    ];
    layers.forEach(([c, base, f], i) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, H);
      for (let px = 0; px <= W; px += 20) {
        const py = base - Math.abs(Math.sin(px / (110 * f) + i * 1.7)) * 160 / f - Math.sin(px / 37 + i) * 10;
        g.lineTo(px, py);
      }
      g.lineTo(W, H);
      g.fill();
    });
  },
  cafe(g) {
    g.fillStyle = lin(g, 0, H, [[0, '#3B2A22'], [1, '#1A120E']]);
    g.fillRect(0, 0, W, H);
    g.fillStyle = rad(g, 160, 120, 380, [[0, 'rgba(255,190,120,0.55)'], [1, 'rgba(255,190,120,0)']]);
    g.fillRect(0, 0, W, H);
    // Table
    g.fillStyle = lin(g, 560, H, [[0, '#8A5B3C'], [1, '#5E3B26']]);
    g.fillRect(0, 580, W, H - 580);
    // Cup and saucer
    ellipse(g, 360, 690, 210, 52, '#EDE6DC');
    g.fillStyle = '#F6F1EA';
    g.beginPath();
    g.moveTo(230, 520);
    g.lineTo(490, 520);
    g.quadraticCurveTo(480, 690, 360, 690);
    g.quadraticCurveTo(240, 690, 230, 520);
    g.fill();
    ellipse(g, 360, 522, 130, 30, '#6B3E22');
    ellipse(g, 360, 520, 70, 14, '#C99A6B');
    g.strokeStyle = '#F6F1EA';
    g.lineWidth = 18;
    g.beginPath();
    g.ellipse(500, 590, 42, 50, 0, -1.3, 1.3);
    g.stroke();
    // Steam
    g.strokeStyle = 'rgba(255,255,255,0.18)';
    g.lineWidth = 8;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(320 + i * 40, 470);
      g.bezierCurveTo(290 + i * 40, 410, 350 + i * 40, 380, 320 + i * 40, 320);
      g.stroke();
    }
  },
  product(g) {
    g.fillStyle = lin(g, 0, H, [[0, '#E8E4FF'], [1, '#B9B0F2']]);
    g.fillRect(0, 0, W, H);
    ellipse(g, 360, 820, 200, 34, 'rgba(60,40,120,0.25)');
    // Bottle
    g.fillStyle = lin(g, 0, 0, [[0, '#2B2B2E'], [1, '#2B2B2E']]);
    const bx = 260;
    g.fillStyle = '#1E1E22';
    g.beginPath();
    g.moveTo(bx, 300);
    g.lineTo(bx + 200, 300);
    g.quadraticCurveTo(bx + 210, 300, bx + 210, 330);
    g.lineTo(bx + 210, 790);
    g.quadraticCurveTo(bx + 210, 820, bx + 180, 820);
    g.lineTo(bx + 30, 820);
    g.quadraticCurveTo(bx, 820, bx, 790);
    g.lineTo(bx, 330);
    g.quadraticCurveTo(bx, 300, bx + 10, 300);
    g.fill();
    g.fillStyle = '#D7FF3D';
    g.fillRect(bx + 30, 230, 150, 80);
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.fillRect(bx + 24, 330, 22, 460);
    g.fillStyle = '#F4F1EA';
    g.fillRect(bx + 30, 480, 150, 160);
    g.fillStyle = '#1E1E22';
    g.font = '700 40px Geist, sans-serif';
    g.textAlign = 'center';
    g.fillText('KAYA', bx + 105, 560);
    g.font = '500 18px Geist, sans-serif';
    g.fillText('750 ml', bx + 105, 600);
  },
  friends(g) {
    g.fillStyle = lin(g, 0, H, [[0, '#FFC48A'], [0.6, '#F08A6B'], [1, '#6B2E4A']]);
    g.fillRect(0, 0, W, H);
    g.fillStyle = rad(g, 360, 300, 400, [[0, 'rgba(255,240,200,0.7)'], [1, 'rgba(255,240,200,0)']]);
    g.fillRect(0, 0, W, H);
    person(g, 170, 430, 0.95, '#A86A50', '#2A3F5F', '#140E0C');
    person(g, 550, 420, 1.0, '#C48A6A', '#E0C14A', '#20140F');
    person(g, 360, 380, 1.12, '#8E5A44', '#F3EEE6', '#0F0A08');
  },
  food(g) {
    g.fillStyle = lin(g, 0, H, [[0, '#2C4A3E'], [1, '#1A2E26']]);
    g.fillRect(0, 0, W, H);
    ellipse(g, 360, 480, 300, 300, '#F3EEE6');
    ellipse(g, 360, 480, 250, 250, '#FBF8F3');
    ellipse(g, 300, 430, 120, 110, '#E8A33A');
    ellipse(g, 300, 430, 90, 80, '#F2C267');
    ellipse(g, 440, 540, 90, 80, '#B33A2A');
    ellipse(g, 440, 540, 64, 56, '#D2563E');
    ellipse(g, 430, 380, 60, 50, '#5C8A3A');
    for (let i = 0; i < 8; i++) ellipse(g, 250 + i * 30, 590 + (i % 2) * 16, 10, 7, '#F7F2E6');
    ellipse(g, 120, 150, 70, 70, '#C2803A');
    ellipse(g, 120, 150, 50, 50, '#E9B56A');
  },
};

export function scene(name: SceneName): Img {
  const hit = cache.get(name);
  if (hit) return hit;
  const img = drawScene(name, SCALE);
  cache.set(name, img);
  return img;
}

/** Draws a sample picture at any scale. Not cached: used once per export. */
export function drawScene(name: SceneName, scale: number): Img {
  const c = document.createElement('canvas');
  c.width = W * scale;
  c.height = H * scale;
  const g = c.getContext('2d')!;
  g.scale(scale, scale);
  painters[name](g);
  // Gentle vignette, like a real lens.
  g.fillStyle = rad(g, W / 2, H / 2, H * 0.75, [[0.55, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.35)']]);
  g.fillRect(0, 0, W, H);
  return { el: c, w: W * scale, h: H * scale };
}

/** Fonts change sample text (KAYA on the bottle), so redraw once they load. */
export function clearSceneCache() {
  cache.clear();
}
