export const TERRAIN_PRESETS = [
  ['hills', 'Colinas suaves'],
  ['island', 'Ilha cercada de água'],
  ['plateau', 'Planalto com escadas'],
  ['valley', 'Vale com rio'],
  ['arena', 'Arena de castelo'],
  ['steps', 'Escadaria em degraus'],
  ['canyon', 'Cânion de pedra'],
  ['flat', 'Plano (zera tudo)'],
];

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise(cols, rows, rand, scale) {
  const gw = Math.ceil(cols / scale) + 2;
  const gh = Math.ceil(rows / scale) + 2;
  const grid = Array.from({ length: gw * gh }, () => rand());
  const smooth = (t) => t * t * (3 - 2 * t);
  return (c, r) => {
    const x = c / scale;
    const y = r / scale;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = smooth(x - x0);
    const fy = smooth(y - y0);
    const at = (i, j) => grid[(j % gh) * gw + (i % gw)];
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return a + (b - a) * fy;
  };
}

export function terrainIndex(terrains, id, fallback = 0) {
  const i = (terrains || []).findIndex((t) => t.id === id);
  return i >= 0 ? i : fallback;
}

export function generateTerrain(kind, cols, rows, terrains, { seed = 1, maxHeight = 6, water = true } = {}) {
  const rand = rng(seed);
  const n = cols * rows;
  const heights = new Array(n).fill(1);
  const terrain = new Array(n).fill(terrainIndex(terrains, 'grama'));
  const slopes = new Array(n).fill(0);
  const T = (id) => terrainIndex(terrains, id);
  const top = Math.max(1, Math.min(31, Math.round(maxHeight)));
  const f1 = noise(cols, rows, rand, Math.max(2, Math.min(cols, rows) / 3));
  const f2 = noise(cols, rows, rand, 2);
  const set = (c, r, h, t, s = 0) => {
    const i = r * cols + c;
    heights[i] = Math.max(0, Math.min(31, Math.round(h)));
    terrain[i] = t;
    slopes[i] = s;
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = f1(c, r) * 0.8 + f2(c, r) * 0.2;
      const nx = c / Math.max(1, cols - 1) - 0.5;
      const ny = r / Math.max(1, rows - 1) - 0.5;
      const d = Math.hypot(nx, ny) * 2;
      if (kind === 'flat') set(c, r, 1, T('grama'));
      else if (kind === 'hills') {
        const h = 1 + v * top;
        set(c, r, h, h > top * 0.75 ? T('pedra') : v < 0.18 && water ? T('agua') : rand() < 0.06 ? T('flores') : T('grama'));
        if (v < 0.18 && water) heights[r * cols + c] = 0;
      } else if (kind === 'island') {
        const h = Math.max(0, (1 - d) * top * (0.7 + v * 0.6));
        if (h < 0.8) set(c, r, 0, T('agua'));
        else set(c, r, h, h < 1.6 ? T('areia') : h > top * 0.7 ? T('pedra') : T('grama'));
      } else if (kind === 'plateau') {
        const inner = Math.abs(nx) < 0.25 && Math.abs(ny) < 0.25;
        set(c, r, inner ? top : 1 + Math.round(v), inner ? T('pedra') : T('grama'));
      } else if (kind === 'valley') {
        const river = Math.abs(nx + Math.sin(ny * 6) * 0.08) < 0.09;
        const h = river ? 0 : 1 + Math.abs(nx) * 2 * top * (0.8 + v * 0.4);
        set(c, r, h, river && water ? T('agua') : h > top * 0.7 ? T('pedra') : T('grama'));
      } else if (kind === 'arena') {
        const edge = c === 0 || r === 0 || c === cols - 1 || r === rows - 1;
        const tower = (c <= 1 || c >= cols - 2) && (r <= 1 || r >= rows - 2);
        set(c, r, tower ? top + 1 : edge ? Math.max(2, top - 1) : 1, edge || tower ? T('muro') : (c + r) % 2 ? T('pedra') : T('caminho'));
        if (edge && !tower) terrain[r * cols + c] = T('pedra');
      } else if (kind === 'steps') {
        const h = Math.floor(((c + r) / (cols + rows)) * (top + 1));
        set(c, r, h, h % 2 ? T('pedra') : T('grama'));
      } else if (kind === 'canyon') {
        const wall = Math.abs(nx) > 0.3 + v * 0.1;
        set(c, r, wall ? top + Math.round(v * 2) : 1, wall ? T('pedra') : rand() < 0.15 ? T('areia') : T('terra'));
      }
    }
  }
  if (kind === 'plateau' || kind === 'steps') autoRamps({ cols, rows, heights, slopes }, 1);
  return { heights, terrain, slopes };
}

export function autoRamps(map, step = 1) {
  const { cols, rows, heights, slopes } = map;
  const DIRS = [
    [1, 0, -1],
    [2, 1, 0],
    [3, 0, 1],
    [4, -1, 0],
  ];
  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (slopes[i]) continue;
      for (const [dir, dx, dy] of DIRS) {
        const nc = c + dx;
        const nr = r + dy;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        if (heights[nr * cols + nc] - heights[i] === step + 0) {
          const back = r - dy >= 0 && r - dy < rows && c - dx >= 0 && c - dx < cols ? heights[(r - dy) * cols + (c - dx)] : heights[i];
          if (back <= heights[i]) {
            slopes[i] = dir;
            count++;
            break;
          }
        }
      }
    }
  }
  return count;
}

export function smoothHeights(map, cells = null) {
  const { cols, rows, heights } = map;
  const src = heights.slice();
  const list = cells || Array.from({ length: cols * rows }, (_, i) => i);
  for (const i of list) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    let sum = 0;
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = c + dx;
      const y = r + dy;
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      sum += src[y * cols + x];
      n++;
    }
    heights[i] = Math.round(sum / n);
  }
  return map;
}

export function brushCells(cols, rows, c, r, size, shape = 'square') {
  const out = [];
  const rad = Math.max(0, size - 1);
  for (let y = r - rad; y <= r + rad; y++) {
    for (let x = c - rad; x <= c + rad; x++) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const dx = Math.abs(x - c);
      const dy = Math.abs(y - r);
      if (shape === 'diamond' && dx + dy > rad) continue;
      if (shape === 'circle' && dx * dx + dy * dy > rad * rad + rad) continue;
      out.push(y * cols + x);
    }
  }
  return out;
}

export function floodCells(map, start, same) {
  const { cols, rows } = map;
  const seen = new Uint8Array(cols * rows);
  const out = [];
  const stack = [start];
  while (stack.length) {
    const i = stack.pop();
    if (seen[i]) continue;
    seen[i] = 1;
    if (!same(i)) continue;
    out.push(i);
    const c = i % cols;
    if (c > 0) stack.push(i - 1);
    if (c < cols - 1) stack.push(i + 1);
    if (i >= cols) stack.push(i - cols);
    if (i < cols * (rows - 1)) stack.push(i + cols);
  }
  return out;
}
