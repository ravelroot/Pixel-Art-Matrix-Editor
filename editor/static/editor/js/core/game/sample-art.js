import { PixelDocument } from '../document.js';
import { serialize } from '../format.js';
import { hexToColor } from '../colors.js';

export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [n >> 16, (n >> 8) & 255, n & 255].map((v) => (k < 0 ? v * (1 + k) : v + (255 - v) * k));
  return '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}

export function rng(seed) {
  let s = (seed * 16807 + 11) % 2147483647 || 7;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function makePen(cell, stride, ox, oy, w, h) {
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const g = {
    w,
    h,
    set(x, y, c) {
      x = Math.round(x);
      y = Math.round(y);
      if (c && inside(x, y)) cell[(oy + y) * stride + ox + x] = hexToColor(c);
    },
    has(x, y) {
      x = Math.round(x);
      y = Math.round(y);
      return inside(x, y) && cell[(oy + y) * stride + ox + x] >>> 24 > 0;
    },
    rect(x, y, rw, rh, c) {
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) g.set(x + i, y + j, c);
    },
    line(x0, y0, x1, y1, c) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let s = 0; s <= n; s++) g.set(x0 + ((x1 - x0) * s) / n, y0 + ((y1 - y0) * s) / n, c);
    },
    ellipse(cx, cy, rx, ry, c, light = null, dark = null) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const d = ((x - cx) / (rx || 0.5)) ** 2 + ((y - cy) / (ry || 0.5)) ** 2;
          if (d > 1) continue;
          let col = c;
          if (light && x - cx < -rx * 0.15 && y - cy < -ry * 0.15 && d < 0.55) col = light;
          if (dark && (x - cx > rx * 0.3 || y - cy > ry * 0.4) && d > 0.3) col = dark;
          g.set(x, y, col);
        }
      }
    },
    rows(x, y, lines, pal) {
      lines.forEach((line, j) => {
        for (let i = 0; i < line.length; i++) if (pal[line[i]]) g.set(x + i, y + j, pal[line[i]]);
      });
    },
    outline(c) {
      const marks = [];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (g.has(x, y)) continue;
          if (g.has(x - 1, y) || g.has(x + 1, y) || g.has(x, y - 1) || g.has(x, y + 1)) marks.push([x, y]);
        }
      }
      for (const [x, y] of marks) g.set(x, y, c);
    },
  };
  return g;
}

export function art(w, h, frames, { tags = [], fps = 8, name = 'Arte', duration = null } = {}) {
  const doc = new PixelDocument(w, h, { name, fps, empty: true });
  const layer = doc.addLayer('Arte');
  frames.forEach((fn, i) => {
    const frame = doc.addFrame(i, duration);
    fn(makePen(doc.cell(frame.id, layer.id), w, 0, 0, w, h), i);
  });
  for (const [tag, a, b] of tags) doc.addTag({ name: tag, from: doc.frames[a].id, to: doc.frames[b].id, color: '#7a6e46' });
  return serialize(doc);
}

export function sheet(size, columns, tiles, name) {
  const rows = Math.ceil(tiles.length / columns);
  const W = columns * size;
  const doc = new PixelDocument(W, rows * size, { name, fps: 8, empty: true });
  const layer = doc.addLayer('Arte');
  const frame = doc.addFrame(0, null);
  const cell = doc.cell(frame.id, layer.id);
  tiles.forEach((fn, i) => fn(makePen(cell, W, (i % columns) * size, Math.floor(i / columns) * size, size, size), rng(i * 977 + 31)));
  return serialize(doc);
}
