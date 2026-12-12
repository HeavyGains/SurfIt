/* Surfboard designs: each one paints the deck graphic onto a canvas that is used as the board's texture
   and as its swatch on the launcher. The canvas runs tail (left) to nose (right), rail to rail top to bottom. */
import * as THREE from 'three';

export interface BoardLook { id: string; name: string; fin: number; paint: (g: CanvasRenderingContext2D, w: number, h: number) => void; }

const stringer = (g: CanvasRenderingContext2D, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(0, h / 2 - 2, w, 4); };
function flower(g: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, mid: string) {
  g.fillStyle = petal;
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.36, a, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = mid; g.beginPath(); g.arc(x, y, r * 0.22, 0, Math.PI * 2); g.fill();
}

export const BOARDS: BoardLook[] = [
  { id: 'cream', name: 'Classic', fin: 0x18b3b0, paint: (g, w, h) => {
    g.fillStyle = '#fff0dc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#18b3b0'; g.fillRect(w * 0.82, 0, w * 0.035, h); g.fillRect(w * 0.875, 0, w * 0.012, h);
    stringer(g, w, h, '#c7865a');
  } },
  { id: 'sunset', name: 'Sunset', fin: 0x5a2a6a, paint: (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#5a2a6a'); gr.addColorStop(0.45, '#ff6b4a'); gr.addColorStop(1, '#ffc46b');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(w * 0.58, h / 2, h * 0.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff6b4a'; for (let i = 0; i < 4; i++) g.fillRect(w * 0.58 - h * 0.32, h / 2 + i * h * 0.09 - h * 0.02, h * 0.64, h * 0.03);
  } },
  { id: 'reef', name: 'Hibiscus', fin: 0xff4f7a, paint: (g, w, h) => {
    g.fillStyle = '#1aa6a0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#138a86'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(w * (0.08 + i * 0.11), h * (i % 2 ? 0.25 : 0.75), h * 0.28, h * 0.1, i, 0, Math.PI * 2); g.fill(); }
    [[0.2, 0.35, 0.34], [0.45, 0.68, 0.3], [0.7, 0.3, 0.36], [0.9, 0.62, 0.2]].forEach(([x, y, r]) => flower(g, w * x, h * y, h * r, '#ff4f7a', '#ffd23f'));
  } },
  { id: 'night', name: 'Flames', fin: 0xff6b1a, paint: (g, w, h) => {
    g.fillStyle = '#1c1a2a'; g.fillRect(0, 0, w, h);
    const fl = (c: string, s: number) => { g.fillStyle = c; g.beginPath(); g.moveTo(w, 0); g.lineTo(w, h);
      for (let i = 0; i <= 6; i++) { const y = h - i * h / 6, x = w * (1 - s * (0.45 + 0.35 * (i % 2 ? 1 : 0.4) * Math.sin(i * 1.3 + 1) ** 2)); g.quadraticCurveTo(x + w * 0.08, y + h / 12, x, y); }
      g.closePath(); g.fill(); };
    fl('#ff3d1a', 1); fl('#ff9a1a', 0.75); fl('#ffd23f', 0.45);
  } },
  { id: 'checker', name: 'Checker', fin: 0xe8344a, paint: (g, w, h) => {
    g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h);
    const s = h / 6; g.fillStyle = '#1c1a2a';
    for (let x = 0; x < w * 0.34; x += s) for (let y = 0; y < h; y += s) if (((x + y) / s) % 2 < 1) g.fillRect(x, y, s, s);
    g.fillStyle = '#e8344a'; g.fillRect(w * 0.34, 0, w * 0.04, h); g.fillRect(w * 0.4, 0, w * 0.015, h);
  } },
  { id: 'retro', name: 'Retro', fin: 0x2d6b8a, paint: (g, w, h) => {
    g.fillStyle = '#ffe9b8'; g.fillRect(0, 0, w, h);
    ['#2d6b8a', '#2fc7b6', '#ffc46b', '#ff6b4a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, h * (0.2 + i * 0.15), w, h * 0.12); });
    g.fillStyle = '#ffe9b8'; g.beginPath(); g.ellipse(w * 0.62, h / 2, w * 0.12, h * 0.42, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff6b4a'; g.font = `bold ${Math.round(h * 0.34)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SURF', w * 0.62, h / 2);
  } },
];

const cache = new Map<string, HTMLCanvasElement>();
export function boardCanvas(b: BoardLook): HTMLCanvasElement {
  let c = cache.get(b.id);
  if (!c) { c = document.createElement('canvas'); c.width = 512; c.height = 128; b.paint(c.getContext('2d')!, c.width, c.height); cache.set(b.id, c); }
  return c;
}
const texCache = new Map<string, THREE.Texture>();
export function boardTexture(b: BoardLook): THREE.Texture {
  let t = texCache.get(b.id);
  if (!t) { t = new THREE.CanvasTexture(boardCanvas(b)); t.anisotropy = 4; texCache.set(b.id, t); }
  return t;
}
