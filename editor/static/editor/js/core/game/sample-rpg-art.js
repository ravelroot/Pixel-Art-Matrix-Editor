import { art, sheet, shade, rng } from './sample-art.js';

export const OUTLINE = '#1d1613';

const wrap = (v) => ((v % 16) + 16) % 16;

function periodic(seed, build) {
  const map = new Array(256).fill(null);
  const put = (x, y, c) => {
    map[wrap(Math.round(y)) * 16 + wrap(Math.round(x))] = c;
  };
  build(put, rng(seed));
  return (x, y) => map[wrap(y) * 16 + wrap(x)];
}

const GRASS = { base: '#6b8a2c', dark: '#58761f', deep: '#466219', light: '#7f9e38', tip: '#93b246' };

const grassTex = periodic(11, (put, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) put(x, y, (x * 2 + y * 3) % 7 === 0 ? GRASS.dark : (x + y * 5) % 11 === 0 ? GRASS.light : GRASS.base);
  for (let k = 0; k < 9; k++) {
    const x = Math.floor(r() * 16);
    const y = Math.floor(r() * 16);
    put(x, y, GRASS.deep);
    put(x + 1, y - 1, GRASS.dark);
    put(x - 1, y - 1, GRASS.tip);
    put(x, y - 2, GRASS.light);
  }
});

function grassAt(x, y, tone = 0) {
  const c = grassTex(x, y);
  return tone ? shade(c, tone) : c;
}

const LEAF = ['#2a0a05', '#5e1709', '#8e260f', '#bc3d18', '#de611c', '#f28d2b', '#fcc45a'];

function lumps(list, period = 16, sx = 1) {
  return (x, y) => {
    let best = 9;
    let second = 9;
    let lit = 0;
    for (const [cx, cy, r] of list) {
      for (const ox of [-period, 0, period]) for (const oy of [-period, 0, period]) {
        const dx = (x - cx - ox) * sx;
        const dy = y - cy - oy;
        const d = Math.hypot(dx, dy) / r;
        if (d < best) {
          second = best;
          best = d;
          lit = -(dx + dy) / (r * 1.5);
        } else if (d < second) second = d;
      }
    }
    return { d: best, gap: second - best, lit };
  };
}

const leafGrain = periodic(23, (put, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) put(x, y, 2);
  const leaf = (cx, cy, v) => {
    for (const [dx, dy] of [[0, -2], [-1, -1], [0, -1], [1, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2], [1, 3]]) put(cx + dx, cy + dy, dy > 0 && dx >= 0 ? v - 1 : v);
    put(cx - 1, cy - 1, v + 1);
  };
  for (let k = 0; k < 16; k++) leaf(Math.floor(r() * 16), Math.floor(r() * 16), 2);
  for (let k = 0; k < 13; k++) leaf(Math.floor(r() * 16), Math.floor(r() * 16), 3);
  for (let k = 0; k < 8; k++) leaf(Math.floor(r() * 16), Math.floor(r() * 16), 4);
});

const leafClumps = lumps([[5, 5, 7], [18, 3, 6.5], [27, 10, 6.5], [11, 15, 7.5], [22, 18, 6.5], [3, 25, 6.5], [14, 28, 6], [28, 27, 7], [5, 16, 5]], 32);

function leafAt(x, y, boost = 0) {
  const k = leafClumps(((x % 32) + 32) % 32, ((y % 32) + 32) % 32);
  let v = leafGrain(x, y) + k.lit * 2.4 + boost;
  if (k.gap < 0.12) v -= 2.2;
  else if (k.gap < 0.25) v -= 1;
  if (k.d > 0.95) v -= 0.8;
  return LEAF[Math.max(0, Math.min(6, Math.round(v)))];
}

function canopyInside(x, y, sides) {
  const bump = (u, v, list) => list.some(([c, d, r]) => [-16, 0, 16].some((o) => Math.hypot(u - c - o, v - d) <= r));
  let ok = true;
  if (sides.n) ok &&= y >= 8 || bump(x, y, [[4, 5.5, 4.4], [12, 6, 4.1]]);
  if (sides.s) ok &&= y <= 6 || bump(x, y, [[3.5, 9.5, 4.3], [11.5, 9, 4.4]]);
  if (sides.w) ok &&= x >= 8 || bump(y, x, [[3.5, 5.5, 4.3], [11.5, 6, 4.2]]);
  if (sides.e) ok &&= x <= 7 || bump(y, x, [[4.5, 9.5, 4.2], [12.5, 9, 4.4]]);
  return ok;
}

function canopy(t, sides, qx = 0, qy = 0) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (canopyInside(x, y, sides)) {
        const up = !canopyInside(x, y - 1, sides) || !canopyInside(x - 1, y, sides);
        const down = !canopyInside(x, y + 1, sides) || !canopyInside(x + 1, y, sides);
        if (y > 0 && x > 0 && x < 15 && y < 15 && down) t.set(x, y, LEAF[0]);
        else if (up && y > 0 && x > 0) t.set(x, y, leafAt(x + qx, y + qy, 1));
        else t.set(x, y, leafAt(x + qx, y + qy));
      } else if (sides.s && y > 6) {
        const shadowed = canopyInside(x, y - 3, sides) || canopyInside(x - 2, y - 2, sides);
        t.set(x, y, grassAt(x, y, shadowed ? -0.42 : -0.12));
      }
    }
  }
}

const ROCK = { light: '#e4dbb0', hi: '#cfc493', base: '#b3a777', mid: '#968a5c', dark: '#6c6241', crack: '#423a24' };
const ROCK_STEPS = [ROCK.crack, ROCK.dark, ROCK.mid, ROCK.base, ROCK.hi, ROCK.light];
const CAVE_STEPS = ['#140f1c', '#2a2234', '#3e3450', '#52476a', '#695e84', '#8a80a6'];
const rockClumps = lumps([[2, 4, 5], [7, 1, 5.5], [11, 8, 6], [15, 3, 5], [4, 13, 5.5], [9, 15, 4.5], [14, 13, 5]], 16, 1.8);
const rockGrain = periodic(41, (put, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) put(x, y, r() < 0.12 ? -1 : r() < 0.1 ? 1 : 0);
});

function rockTex(x, y, steps = ROCK_STEPS) {
  const k = rockClumps(wrap(x), wrap(y));
  let v = 3 + k.lit * 2.2 + rockGrain(x, y) * 0.6;
  if (k.gap < 0.1) v = 0;
  else if (k.gap < 0.22) v -= 1.6;
  return steps[Math.max(0, Math.min(5, Math.round(v)))];
}

function trail(t, r, side) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const n = r();
    t.set(x, y, n < 0.12 ? '#9a8050' : n < 0.24 ? '#cdb47e' : '#b89c68');
  }
  for (let x = 0; x < 16; x++) {
    const depth = 2 + Math.round(Math.sin(x * 1.3 + (side ? 2 : 0)) * 1.4 + Math.sin(x * 0.5) * 0.8);
    for (let k = 0; k < depth; k++) {
      const y = side ? 15 - k : k;
      t.set(x, y, grassAt(x, y, k === depth - 1 ? -0.2 : 0));
    }
  }
  for (let k = 0; k < 3; k++) {
    const x = Math.floor(r() * 14) + 1;
    const y = 5 + Math.floor(r() * 6);
    t.set(x, y, GRASS.base);
    t.set(x + 1, y - 1, GRASS.tip);
  }
}

function water(t, f) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, (y * 2 + x + f * 4) % 9 === 0 ? '#4f8cd2' : (x + y + f) % 13 === 0 ? '#2c5aa0' : '#3870ba');
  for (let k = 0; k < 4; k++) {
    const x = (k * 5 + f * 3) % 13;
    const y = (k * 7 + f * 5) % 14 + 1;
    t.rect(x, y, 3, 1, '#a8d4f6');
    t.set(x + 1, y - 1, '#e2f2ff');
  }
}

function grassTile(t, tone = 0) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, grassAt(x, y, tone));
}

const TILES = [
  ['grama', (t) => grassTile(t)],
  ['caminho', (t, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      t.set(x, y, n < 0.12 ? '#9a8050' : n < 0.24 ? '#cdb47e' : '#b89c68');
    }
    for (let k = 0; k < 5; k++) t.rect(Math.floor(r() * 14), Math.floor(r() * 15), 2, 1, '#8a7046');
  }],
  ['agua', (t) => water(t, 0)],
  ['arvore', (t) => canopy(t, {})],
  ['pedra', (t, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const row = Math.floor(y / 4);
      const bx = (x + (row % 2) * 4) % 8;
      t.set(x, y, y % 4 === 3 || bx === 7 ? '#5e584c' : y % 4 === 0 ? '#cfc7b4' : r() < 0.12 ? '#9a9284' : '#b4ac9a');
    }
  }],
  ['telhado', (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const band = y % 4;
      const off = (Math.floor(y / 4) % 2) * 2;
      t.set(x, y, band === 3 ? '#6e2418' : (x + off) % 4 === 0 ? '#8e3424' : band === 0 ? '#d8684c' : '#b84832');
    }
    t.rect(0, 0, 16, 1, '#ea8c6c');
  }],
  ['madeira', (t) => {
    t.rect(0, 0, 16, 16, '#e6d8b8');
    for (const x of [0, 7, 15]) t.rect(x, 0, 1, 16, '#6a4422');
    t.rect(0, 0, 16, 2, '#6a4422');
    t.line(0, 15, 7, 2, '#6a4422');
    t.line(8, 2, 15, 15, '#6a4422');
    t.rect(0, 14, 16, 2, '#8a5a30');
  }],
  ['porta', (t) => {
    t.rect(0, 0, 16, 16, '#e6d8b8');
    t.rect(0, 0, 16, 2, '#6a4422');
    t.rect(3, 2, 10, 14, '#4e2c14');
    t.rect(4, 3, 8, 13, '#8a5428');
    t.rect(7, 3, 1, 13, '#6a3e1c');
    t.rect(4, 3, 8, 1, '#a8703a');
    t.set(10, 9, '#f6c453');
    t.rect(3, 15, 10, 1, '#3e2414');
  }],
  ['flores', (t, r) => {
    grassTile(t);
    for (const [cx, cy, rx] of [[4.5, 4.5, 3.2], [11.5, 8, 3.6], [5, 12.5, 3]]) {
      t.ellipse(cx + 0.5, cy + 1, rx, 2.4, '#4a6418');
      t.ellipse(cx, cy, rx, 2.4, '#88a432', '#a8c040', '#647e22');
      for (let k = 0; k < 10; k++) {
        const x = cx + Math.round((r() - 0.5) * rx * 1.8);
        const y = cy + Math.round((r() - 0.5) * 3.6);
        t.set(x, y, r() < 0.35 ? '#fff5a0' : '#e6d63a');
      }
    }
  }],
  ['areia', (t, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      t.set(x, y, n < 0.15 ? '#c8ac6a' : n < 0.25 ? '#ecd89c' : '#dcc488');
    }
  }],
  ['ponte', (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, y % 4 === 3 ? '#5a3a1a' : (x + y * 3) % 11 === 0 ? '#c09060' : '#a8784a');
    t.rect(0, 0, 16, 1, '#7a5530');
    t.rect(0, 15, 16, 1, '#7a5530');
    for (const x of [3, 12]) t.set(x, 1, '#e8dcc0');
  }],
  ['agua2', (t) => water(t, 1)],
  ['rocha', (t) => {
    grassTile(t);
    t.ellipse(8, 12.5, 6.5, 2.5, shade(GRASS.base, -0.4));
    t.ellipse(7.5, 8.5, 6, 5.5, ROCK.base, ROCK.light, ROCK.mid);
    t.rect(4, 12, 8, 1, ROCK.dark);
    t.set(5, 5, '#f4eccc');
    t.set(6, 5, ROCK.light);
    t.line(9, 6, 11, 10, ROCK.dark);
    t.outline(ROCK.crack);
  }],
  ['mato', (t) => {
    grassTile(t, -0.22);
    for (let x = 1; x < 16; x += 3) {
      t.set(x, 6 + (x % 5), GRASS.tip);
      t.set(x, 7 + (x % 5), GRASS.light);
    }
  }],
  ['janela', (t) => {
    t.rect(0, 0, 16, 16, '#e6d8b8');
    t.rect(0, 0, 16, 2, '#6a4422');
    t.rect(3, 4, 10, 9, '#4a3022');
    t.rect(4, 5, 8, 7, '#a8d8f0');
    t.rect(7, 5, 2, 7, '#4a3022');
    t.rect(4, 8, 8, 1, '#4a3022');
    t.set(5, 6, '#ffffff');
    t.rect(1, 4, 2, 9, '#3a6a9a');
    t.rect(13, 4, 2, 9, '#3a6a9a');
    t.rect(3, 13, 10, 1, '#8a5a30');
  }],
  ['caverna', (t, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, r() < 0.18 ? '#1e1828' : r() < 0.1 ? '#3a3046' : '#2a2236');
  }],
  ['copa_n', (t) => canopy(t, { n: true })],
  ['copa_s', (t) => canopy(t, { s: true })],
  ['copa_o', (t) => canopy(t, { w: true })],
  ['copa_l', (t) => canopy(t, { e: true })],
  ['copa_no', (t) => canopy(t, { n: true, w: true })],
  ['copa_ne', (t) => canopy(t, { n: true, e: true })],
  ['copa_so', (t) => canopy(t, { s: true, w: true })],
  ['copa_se', (t) => canopy(t, { s: true, e: true })],
  ['penhasco', (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, rockTex(x, y));
  }],
  ['penhasco_topo', (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, rockTex(x, y));
    for (let x = 0; x < 16; x++) {
      const lip = 4 + Math.round(Math.sin(x * 1.7) * 1.2 + Math.sin(x * 0.6));
      for (let y = 0; y < lip; y++) t.set(x, y, grassAt(x, y, y === lip - 1 ? -0.3 : 0.05));
      t.set(x, lip, ROCK.light);
      t.set(x, lip + 1, ROCK.hi);
      if (x % 3 === 0) t.set(x, lip, GRASS.deep);
    }
  }],
  ['penhasco_base', (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, rockTex(x, y));
    for (let x = 0; x < 16; x++) {
      const foot = 10 + Math.round(Math.sin(x * 1.1) * 1.5 + Math.sin(x * 2.3) * 0.7);
      t.set(x, foot - 1, ROCK.crack);
      for (let y = foot; y < 16; y++) t.set(x, y, grassAt(x, y, y - foot < 2 ? -0.45 : -0.25));
    }
  }],
  ['grama_clara', (t) => grassTile(t, 0.12)],
  ['grama_sombra', (t) => grassTile(t, -0.3)],
  ['chao_caverna', (t, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      t.set(x, y, n < 0.12 ? '#4a3e58' : n < 0.22 ? '#6a5e78' : '#5a4e68');
    }
    for (let k = 0; k < 3; k++) t.rect(Math.floor(r() * 13), Math.floor(r() * 14), 3, 1, '#3a3046');
  }],
  ['cerca', (t) => {
    grassTile(t);
    t.rect(0, 6, 16, 2, '#a8784a');
    t.rect(0, 10, 16, 2, '#a8784a');
    t.rect(0, 7, 16, 1, '#6a4422');
    t.rect(0, 11, 16, 1, '#6a4422');
    for (const x of [2, 12]) {
      t.rect(x, 3, 2, 11, '#8a5a30');
      t.set(x, 3, '#c09060');
      t.rect(x, 14, 3, 1, shade(GRASS.base, -0.4));
    }
  }],
  ['fonte', (t) => {
    t.rect(0, 0, 16, 16, '#b4ac9a');
    t.ellipse(7.5, 8, 7.5, 7, '#cfc7b4');
    t.ellipse(7.5, 8, 5.5, 5, '#3870ba', '#a8d4f6');
    t.rect(7, 3, 2, 7, '#cfc7b4');
    t.rect(6, 2, 4, 2, '#e8f4ff');
    t.set(5, 5, '#e8f4ff');
    t.set(10, 5, '#e8f4ff');
  }],
  ['arvore_b', (t) => canopy(t, {}, 16, 0)],
  ['arvore_c', (t) => canopy(t, {}, 0, 16)],
  ['arvore_d', (t) => canopy(t, {}, 16, 16)],
  ['trilha_n', (t, r) => trail(t, r, false)],
  ['trilha_s', (t, r) => trail(t, r, true)],
  ['caverna_face', (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, rockTex(x, y, CAVE_STEPS));
    for (let x = 0; x < 16; x++) t.set(x, 15, '#140f1c');
    for (const [x, y] of [[4, 5], [11, 9]]) {
      t.rect(x, y, 2, 4, '#5aa0e0');
      t.set(x, y, '#c8ecff');
      t.set(x + 1, y + 3, '#2a4a7a');
    }
  }],
  ['grama_meia', (t) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, grassAt(x, y, (x + y) % 2 || (x * 3 + y) % 5 === 0 ? -0.3 : -0.08));
  }],
];

export const RPG_TILE = Object.fromEntries(TILES.map(([name], i) => [name, i + 1]));

export const RPG_SOLID = ['caverna_face', 'agua', 'arvore', 'arvore_b', 'arvore_c', 'arvore_d', 'pedra', 'telhado', 'madeira', 'agua2', 'rocha', 'janela', 'caverna', 'copa_n', 'copa_s', 'copa_o', 'copa_l', 'copa_no', 'copa_ne', 'copa_so', 'copa_se', 'penhasco', 'penhasco_topo', 'penhasco_base', 'cerca', 'fonte'];

export function rpgTileSheet() {
  return sheet(16, 4, TILES.map(([, fn]) => fn), 'Tiles do RPG');
}

export function paintCanopy(scene, cells, layer = 'tiles') {
  const key = (c, r) => r * scene.cols + c;
  const set = new Set(cells.map(([c, r]) => key(c, r)));
  const has = (c, r) => c < 0 || r < 0 || c >= scene.cols || r >= scene.rows || set.has(key(c, r));
  const T = RPG_TILE;
  for (const [c, r] of cells) {
    const n = !has(c, r - 1);
    const s = !has(c, r + 1);
    const w = !has(c - 1, r);
    const e = !has(c + 1, r);
    let t = [T.arvore, T.arvore_b, T.arvore_c, T.arvore_d][(c % 2) + (r % 2) * 2];
    if (n && w) t = T.copa_no;
    else if (n && e) t = T.copa_ne;
    else if (s && w) t = T.copa_so;
    else if (s && e) t = T.copa_se;
    else if (n) t = T.copa_n;
    else if (s) t = T.copa_s;
    else if (w) t = T.copa_o;
    else if (e) t = T.copa_l;
    scene[layer][key(c, r)] = t;
  }
}

function tones(c) {
  return { b: c, d: shade(c, -0.32), dd: shade(c, -0.55), l: shade(c, 0.28), ll: shade(c, 0.5) };
}

function spikes(g, list, H, by) {
  for (const [bx, byy, tx, ty, hw] of list) {
    const n = Math.max(Math.abs(tx - bx), Math.abs(ty - byy)) * 2 + 1;
    for (let s = 0; s <= n; s++) {
      const k = s / n;
      const cx = bx + (tx - bx) * k;
      const cy = byy + (ty - byy) * k + by;
      const w = hw * (1 - k);
      for (let x = Math.floor(cx - w); x <= Math.ceil(cx + w); x++) g.set(x, cy, x < cx - w * 0.2 ? H.l : x > cx + w * 0.4 ? H.d : H.b);
    }
  }
}

const HAIR_FRONT = {
  spiky: [[3, 5, 0, 1, 2], [5, 4, 4, 0, 2], [8, 3, 8, 0, 2.2], [11, 4, 12, 0, 2], [13, 6, 15, 3, 1.8], [4, 7, 1, 9, 1.4]],
  side: [[3, 4, 1, 0, 2], [6, 3, 6, 0, 2.2], [9, 3, 11, 0, 2], [11, 5, 15, 3, 1.8], [10, 7, 14, 7, 1.4], [4, 7, 1, 11, 1.5]],
  back: [[3, 5, 0, 2, 2], [6, 3, 5, 0, 2.2], [10, 3, 11, 0, 2.2], [13, 5, 15, 2, 2], [4, 10, 1, 13, 1.6], [11, 10, 14, 13, 1.6]],
};

function figure(g, o, view, pose = {}) {
  const S = tones(o.skin || '#f2c8a0');
  const H = tones(o.hair);
  const T = tones(o.shirt);
  const L = tones(o.pants);
  const B = tones(o.boots || '#5a3a24');
  const by = pose.bob || 0;
  const step = pose.step || 0;
  const side = view === 'side';
  const front = view === 'front';
  if (pose.ko) {
    g.rect(5, 25, 9, 5, T.b);
    g.rect(5, 25, 9, 1, T.l);
    g.rect(5, 29, 9, 1, T.d);
    g.rect(13, 26, 3, 4, L.b);
    g.ellipse(3, 26.5, 3, 3, H.b, H.l, H.d);
    g.set(5, 28, S.b);
    g.rect(6, 30, 6, 1, S.d);
    g.outline(OUTLINE);
    return;
  }
  const lift = (k) => (!side && step === k ? 1 : 0);
  if (o.robe) {
    for (let y = 21; y <= 30; y++) {
      const w = 5 + Math.floor((y - 21) / 3);
      g.rect(8 - w, y + by, w * 2, 1, T.b);
      g.set(8 - w, y + by, T.l);
      g.set(7 + w, y + by, T.d);
      g.set(6 + w, y + by, T.d);
    }
    if (o.trim) g.rect(3, 29 + by, 10, 1, o.trim);
    g.rect(4 + (step > 0 ? 1 : 0), 31, 3, 1, B.b);
    g.rect(9 - (step < 0 ? 1 : 0), 31, 3, 1, B.d);
  } else if (side) {
    const fx = 8 + step * 2;
    const bx = 7 - step * 2;
    g.rect(bx, 23 + by, 3, 5, L.d);
    g.rect(bx, 28, 3, 3, B.d);
    g.rect(bx + 3, 30, 1, 1, B.d);
    g.rect(fx, 23 + by, 3, 5, L.b);
    g.set(fx, 23 + by, L.l);
    g.rect(fx, 28, 3, 3, B.b);
    g.rect(fx + 3, 30, 1, 1, B.b);
    g.set(fx, 28, B.l);
  } else {
    for (const [x, k, tone] of [[4, 1, L.b], [9, -1, L.d]]) {
      const up = lift(k);
      g.rect(x, 23 + by - up, 3, 5, tone);
      g.set(x, 23 + by - up, L.l);
      g.rect(x, 28 - up, 3, 3, k > 0 ? B.b : B.d);
      g.set(x, 28 - up, B.l);
      g.rect(x - (k > 0 ? 1 : 0), 31 - up, 4, 1, B.dd);
    }
  }
  if (o.cape) {
    const C = tones(o.cape);
    if (view === 'back') {
      g.rect(3, 14 + by, 10, 13, C.b);
      g.rect(3, 14 + by, 2, 13, C.l);
      g.rect(11, 14 + by, 2, 13, C.d);
      g.rect(3, 26 + by, 10, 1, C.dd);
    } else if (side) {
      g.rect(2, 14 + by, 4, 12 - Math.abs(step), C.b);
      g.rect(2, 14 + by, 1, 10, C.d);
      g.set(1, 24 + by, C.d);
    } else {
      g.rect(2, 14 + by, 1, 10, C.d);
      g.rect(13, 14 + by, 1, 10, C.dd);
    }
  }
  const tx = side ? 5 : 3;
  const tw = side ? 7 : 10;
  g.rect(tx, 14 + by, tw, 9, T.b);
  g.rect(tx, 14 + by, 1, 9, T.l);
  g.rect(tx + tw - 2, 14 + by, 2, 9, T.d);
  g.rect(tx + 1, 14 + by, tw - 3, 1, T.l);
  if (o.armor) {
    const A = tones(o.armor);
    g.rect(tx, 14 + by, tw, 4, A.b);
    g.rect(tx, 14 + by, tw, 1, A.ll);
    g.rect(tx + tw - 2, 15 + by, 2, 3, A.d);
    if (front) g.rect(7, 15 + by, 2, 2, A.l);
  }
  if (front) {
    g.rect(6, 14 + by, 4, 1, S.b);
    g.set(7, 15 + by, S.d);
    if (o.trim) {
      g.rect(7, 16 + by, 2, 5, o.trim);
      g.set(7, 16 + by, shade(o.trim, 0.4));
    }
  }
  const belt = o.belt || '#5c4034';
  g.rect(tx, 21 + by, tw, 1, belt);
  if (front) {
    g.rect(7, 21 + by, 2, 1, '#e8b840');
    g.set(7, 22 + by, T.d);
  }
  if (o.scarf) {
    const F = tones(o.scarf);
    g.rect(side ? 6 : 4, 13 + by, side ? 6 : 8, 2, F.b);
    g.rect(side ? 6 : 4, 13 + by, side ? 6 : 8, 1, F.l);
    if (side) g.rect(3, 14 + by, 3, 2, F.d);
    else if (view === 'back') g.rect(10, 15 + by, 2, 4, F.d);
  }
  const hand = (x, y) => {
    g.rect(x, y, 2, 2, S.b);
    g.set(x + 1, y + 1, S.d);
  };
  if (side) {
    const ax = 8 + Math.max(-2, Math.min(2, step * 2));
    g.rect(ax, 15 + by, 2, 6, T.d);
    g.set(ax, 15 + by, T.b);
    hand(ax, 21 + by);
  } else if (pose.arms === 'up') {
    for (const x of [1, 13]) {
      g.rect(x, 9 + by, 2, 7, T.d);
      g.set(x, 9 + by, T.b);
      hand(x, 7 + by);
    }
  } else if (pose.arms === 'strike') {
    g.rect(1, 15 + by, 2, 6, T.d);
    hand(1, 21 + by);
    g.rect(12, 13 + by, 3, 2, T.d);
    hand(14, 11 + by);
  } else {
    for (const [x, k] of [[1, 1], [13, -1]]) {
      const sw = step === k ? 1 : step === -k ? -1 : 0;
      g.rect(x, 15 + by + Math.max(0, sw), 2, 6, x < 8 ? T.b : T.d);
      g.set(x, 15 + by, T.l);
      hand(x, 21 + by + Math.max(0, sw));
    }
  }
  const hx = side ? 8.5 : 7.5;
  g.ellipse(hx, 8.5 + by, 5.6, 5.6, H.b, H.l, H.d);
  if (front) {
    g.rect(4, 7 + by, 8, 6, S.b);
    g.rect(3, 9 + by, 1, 3, S.b);
    g.rect(12, 9 + by, 1, 3, S.d);
    g.rect(4, 12 + by, 8, 1, S.d);
    g.set(4, 7 + by, S.l);
    for (const x of [5, 10]) {
      g.rect(x, 8 + by, 2, 1, H.d);
      g.rect(x, 9 + by, 1, 2, OUTLINE);
      g.set(x + 1, 9 + by, '#faf6ef');
      g.set(x + 1, 10 + by, o.eyes || '#3a5a9a');
    }
    g.set(8, 11 + by, S.d);
    g.rect(7, 12 + by, 2, 1, shade(S.b, -0.35));
    if (o.beard) {
      const D = tones(o.beard);
      g.rect(4, 11 + by, 8, 3, D.b);
      g.rect(6, 14 + by, 4, 1, D.d);
      g.rect(7, 12 + by, 2, 1, D.dd);
    }
  } else if (side) {
    g.rect(8, 7 + by, 6, 6, S.b);
    g.set(14, 10 + by, S.b);
    g.rect(8, 12 + by, 5, 1, S.d);
    g.rect(11, 8 + by, 2, 1, H.d);
    g.rect(12, 9 + by, 1, 2, OUTLINE);
    g.set(11, 9 + by, '#faf6ef');
    g.rect(8, 9 + by, 1, 2, S.d);
    if (o.beard) g.rect(9, 11 + by, 5, 3, tones(o.beard).b);
  }
  const style = o.style || 'short';
  if (style === 'spiky') {
    spikes(g, HAIR_FRONT[side ? 'side' : view === 'back' ? 'back' : 'spiky'], H, by);
    if (front) {
      g.rect(4, 6 + by, 8, 1, H.b);
      for (const [x, y] of [[4, 7], [6, 7], [7, 8], [10, 7], [11, 7]]) g.set(x, y + by, H.b);
      g.set(9, 7 + by, H.d);
    } else if (side) {
      g.rect(7, 6 + by, 6, 1, H.b);
      g.set(12, 7 + by, H.b);
      g.set(10, 7 + by, H.d);
    }
  } else if (style === 'long') {
    if (front) {
      g.rect(3, 3 + by, 10, 4, H.b);
      g.rect(3, 3 + by, 3, 2, H.l);
      g.rect(2, 7 + by, 2, 10, H.b);
      g.rect(12, 7 + by, 2, 10, H.d);
      g.rect(4, 7 + by, 3, 1, H.b);
    } else if (side) {
      g.rect(4, 3 + by, 8, 4, H.b);
      g.rect(3, 6 + by, 5, 11, H.b);
      g.rect(3, 6 + by, 1, 11, H.d);
    } else {
      g.rect(3, 8 + by, 10, 10, H.b);
      g.rect(3, 8 + by, 2, 10, H.l);
      g.rect(11, 8 + by, 2, 10, H.d);
    }
  } else if (style === 'bun') {
    g.ellipse(side ? 4 : 7.5, 2 + by, 2.5, 2, H.b, H.l, H.d);
    if (front) g.rect(4, 5 + by, 8, 2, H.b);
    if (side) g.rect(5, 5 + by, 7, 2, H.b);
  } else if (style === 'bald') {
    if (front) {
      g.ellipse(7.5, 6 + by, 4.5, 3, S.b, S.l, S.d);
      g.rect(3, 8 + by, 1, 3, H.b);
      g.rect(12, 8 + by, 1, 3, H.b);
    } else if (side) g.ellipse(9, 6 + by, 4, 3, S.b, S.l, S.d);
  } else {
    if (front) {
      g.rect(3, 4 + by, 10, 3, H.b);
      g.rect(4, 3 + by, 4, 1, H.l);
      g.set(3, 7 + by, H.b);
      g.set(12, 7 + by, H.b);
      g.set(8, 7 + by, H.b);
    } else if (side) {
      g.rect(5, 3 + by, 7, 3, H.b);
      g.rect(4, 5 + by, 4, 5, H.b);
    }
  }
  const hat = o.hatColor || o.shirt;
  const HT = tones(hat);
  if (o.hat === 'mage') {
    g.rect(1, 5 + by, 14, 2, HT.b);
    g.rect(1, 6 + by, 14, 1, HT.d);
    for (let y = 0; y < 5; y++) g.rect(4 + Math.floor(y / 2), 4 - y + by, 8 - y, 1, y === 4 ? HT.l : HT.b);
    g.rect(9, 0 + by, 3, 1, HT.b);
    g.set(12, 1 + by, HT.d);
    g.rect(4, 4 + by, 8, 1, o.trim || HT.ll);
  } else if (o.hat === 'hood') {
    g.ellipse(side ? 8 : 7.5, 6.5 + by, 6, 5, HT.b, HT.l, HT.d);
    if (front) {
      g.rect(4, 7 + by, 8, 6, S.b);
      for (const x of [5, 10]) {
        g.rect(x, 9 + by, 1, 2, OUTLINE);
        g.set(x + 1, 10 + by, o.eyes || '#3a5a9a');
      }
      g.rect(7, 12 + by, 2, 1, shade(S.b, -0.35));
      g.rect(2, 7 + by, 2, 7, HT.b);
      g.rect(12, 7 + by, 2, 7, HT.d);
      g.rect(4, 6 + by, 8, 1, H.b);
    } else if (side) {
      g.rect(9, 7 + by, 5, 6, S.b);
      g.rect(12, 9 + by, 1, 2, OUTLINE);
      g.rect(3, 6 + by, 6, 9, HT.b);
      g.rect(3, 6 + by, 1, 9, HT.d);
    } else g.rect(3, 6 + by, 10, 9, HT.b);
    if (o.trim) g.rect(side ? 9 : 3, 4 + by, side ? 5 : 10, 1, o.trim);
  } else if (o.hat === 'helm') {
    const M = tones('#b8c4d4');
    g.ellipse(side ? 8.5 : 7.5, 6 + by, 6, 4.5, M.b, M.ll, M.d);
    g.rect(2, 7 + by, 12, 1, M.d);
    if (front) {
      g.rect(7, 7 + by, 2, 4, M.d);
      g.rect(3, 8 + by, 1, 4, M.b);
      g.rect(12, 8 + by, 1, 4, M.d);
    }
    const plume = tones(o.plume || '#d04a3a');
    g.rect(side ? 5 : 7, 0 + by, 2, 3, plume.b);
    g.set(side ? 4 : 6, 1 + by, plume.l);
    g.set(side ? 3 : 8, 0 + by, plume.d);
  } else if (o.hat === 'band') {
    const BD = tones(o.band || '#faf6ef');
    g.rect(3, 5 + by, 10, 1, BD.b);
    if (side) g.rect(2, 6 + by, 2, 3, BD.d);
  }
  if (o.staff && view !== 'back') {
    const sx = side ? 11 : 14;
    g.rect(sx, 9 + by, 1, 22, '#7a5530');
    g.set(sx, 9 + by, '#a87a4a');
    const gem = tones(o.gem || '#8fd0ff');
    g.ellipse(sx, 7 + by, 1.6, 1.8, gem.b, gem.ll, gem.d);
    g.set(sx - 1, 4 + by, '#e8b840');
    g.set(sx + 1, 4 + by, '#e8b840');
  }
  if (o.sword && view !== 'front') {
    const x0 = view === 'back' ? 11 : 4;
    g.line(x0, 14 + by, x0 + (view === 'back' ? 2 : -2), 27 + by, '#d8e0ec');
    g.line(x0 + 1, 14 + by, x0 + 1 + (view === 'back' ? 2 : -2), 27 + by, '#8a94a4');
    g.rect(x0 - 1, 15 + by, 4, 1, '#c9a040');
  }
  if (o.shield && view !== 'back') {
    const SH = tones(o.shield);
    const x = side ? 9 : 0;
    g.rect(x, 15 + by, 5, 7, SH.b);
    g.rect(x, 15 + by, 5, 1, SH.ll);
    g.rect(x + 4, 16 + by, 1, 6, SH.d);
    g.rect(x + 2, 17 + by, 1, 3, '#e8b840');
    g.rect(x + 1, 18 + by, 3, 1, '#e8b840');
  }
  if (o.bow && view !== 'front') {
    const x = view === 'back' ? 4 : 3;
    for (let y = 0; y < 12; y++) g.set(x + Math.round(Math.sin((y / 11) * Math.PI) * 2), 12 + y + by, '#8a5428');
    g.line(x, 12 + by, x, 23 + by, '#e6ddce');
  }
  if (pose.arms === 'strike' && (o.sword || o.weapon)) {
    g.line(15, 11 + by, 15, 1 + by, '#e8f0f8');
    g.line(14, 10 + by, 14, 3 + by, '#a8b4c4');
    g.rect(13, 11 + by, 3, 1, '#c9a040');
  }
  if (pose.arms === 'up' && o.sword) g.line(14, 6 + by, 14, 0 + by, '#e8f0f8');
  g.outline(OUTLINE);
}

export const PERSON_TAGS = [
  ['frente_parado', 0, 0],
  ['frente_andando', 0, 3],
  ['costas_parado', 4, 4],
  ['costas_andando', 4, 7],
  ['lado_parado', 8, 8],
  ['lado_andando', 8, 11],
  ['ataque', 12, 12],
  ['caido', 13, 13],
  ['vitoria', 14, 14],
];

export const PERSON_ANIMS = { idle: 'frente_parado', run: 'frente_andando', idleUp: 'costas_parado', runUp: 'costas_andando', idleSide: 'lado_parado', runSide: 'lado_andando', attack: 'ataque', cast: 'ataque', ko: 'caido', victory: 'vitoria', hurt: 'frente_parado' };

export const PERSON_H = 32;

export function person(o, extra = null) {
  const frames = [];
  const draw = (view, pose) => (g) => {
    figure(g, o, view, pose);
    if (extra) extra(g, view, pose);
  };
  for (const view of ['front', 'back', 'side']) for (const [step, bob] of [[0, 0], [1, -1], [0, 0], [-1, -1]]) frames.push(draw(view, { step, bob }));
  frames.push(draw('front', { arms: 'strike' }));
  frames.push(draw('front', { ko: true }));
  frames.push(draw('front', { arms: 'up' }));
  return art(16, PERSON_H, frames, { fps: 6, name: o.name, tags: PERSON_TAGS });
}

export function goblin(skin, cloth, name = 'Goblin') {
  const K = tones(skin);
  return person({ name, hair: K.d, skin, shirt: cloth, pants: shade(cloth, -0.35), boots: '#3a2a22', belt: '#2b1d17', eyes: '#ffd27a', weapon: true, style: 'bald' }, (g, view, pose) => {
    if (pose.ko) return;
    const by = pose.bob || 0;
    if (view === 'side') {
      g.set(6, 8 + by, K.b);
      g.set(5, 7 + by, K.b);
      g.set(4, 6 + by, K.l);
    } else {
      for (const [x, y] of [[2, 9], [1, 8], [0, 7], [13, 9], [14, 8], [15, 7]]) g.set(x, y + by, x < 8 ? K.l : K.d);
    }
    if (view === 'front') {
      g.rect(6, 12 + by, 4, 1, OUTLINE);
      g.set(6, 13 + by, '#faf6ef');
      g.set(9, 13 + by, '#faf6ef');
    }
    g.line(13, 21 + by, 15, 14 + by, '#6d4c34');
    g.rect(14, 12 + by, 2, 3, '#8a8478');
    g.outline(OUTLINE);
  });
}

export function imp(skin = '#8a6ab8', cloth = '#d8a040') {
  const K = tones(skin);
  const C = tones(cloth);
  const body = (g, hop, view) => {
    const y0 = 3 - hop;
    g.ellipse(9.5, y0 + 7, 6.5, 6, K.b, K.l, K.d);
    for (const s of [-1, 1]) {
      const ex = s < 0 ? 3 : 16;
      g.line(ex, y0 + 6, ex + s * 3, y0 + 1, K.b);
      g.line(ex, y0 + 7, ex + s * 3, y0 + 2, s < 0 ? K.l : K.d);
      g.set(ex + s * 3, y0, K.d);
    }
    if (view !== 'back') {
      for (const x of [6, 12]) {
        g.rect(x, y0 + 6, 2, 3, '#faf6ef');
        g.rect(x + (view === 'side' ? 1 : 0), y0 + 7, 1, 2, OUTLINE);
      }
      g.set(6, y0 + 6, '#ffffff');
      g.rect(8, y0 + 11, 4, 1, OUTLINE);
      g.set(8, y0 + 12, '#faf6ef');
      g.set(11, y0 + 12, '#faf6ef');
      g.set(10, y0 + 9, K.d);
    }
    g.ellipse(9.5, y0 + 15.5, 4.5, 3.5, C.b, C.l, C.d);
    g.rect(6, y0 + 14, 8, 1, C.dd);
    g.rect(5, y0 + 13, 2, 3, K.d);
    g.rect(13, y0 + 13, 2, 3, K.d);
    g.rect(6, 20 - Math.min(hop, 1), 3, 2, K.d);
    g.rect(11, 20 - Math.min(hop, 1), 3, 2, K.d);
    g.rect(5, 21, 4, 1, K.dd);
    g.rect(11, 21, 4, 1, K.dd);
    g.outline(OUTLINE);
  };
  const frames = [];
  for (const view of ['front', 'back', 'side']) for (const hop of [0, 2, 0, 1]) frames.push((g) => body(g, hop, view));
  frames.push((g) => {
    body(g, 3, 'front');
    g.rect(15, 6, 3, 2, K.d);
    g.set(19, 5, '#faf6ef');
  });
  frames.push((g) => {
    g.ellipse(9.5, 18, 8, 3.5, K.b, K.l, K.d);
    g.rect(4, 16, 3, 2, C.b);
    g.outline(OUTLINE);
  });
  frames.push((g) => body(g, 2, 'front'));
  return art(20, 24, frames, { fps: 8, name: 'Diabrete', tags: PERSON_TAGS });
}

export function gargoyle() {
  const R = { dd: '#1e2430', d: '#3a4458', b: '#5a6a84', l: '#7f90aa', ll: '#a8b8cc' };
  return art(36, 32, [0, 1, 2].map((f) => (g) => {
    const up = [0, 1, 2][f];
    const wy = [6, 0, 12][f];
    for (const s of [-1, 1]) {
      const root = s < 0 ? 13 : 22;
      const tip = s < 0 ? 1 : 34;
      const ribs = [[tip, wy], [tip + s * -3, wy + 7], [tip + s * -6, wy + 12]];
      for (const [x, y] of ribs) {
        g.line(root, 10 + up, x, y, R.d);
        g.line(root, 11 + up, x, y + 1, R.dd);
      }
      for (let k = 0; k < 3; k++) {
        const [x1, y1] = ribs[k];
        const [x2, y2] = ribs[Math.min(2, k + 1)];
        for (let t = 0; t <= 1; t += 0.08) {
          const px = x1 + (x2 - x1) * t;
          const py = y1 + (y2 - y1) * t;
          g.line(root, 11 + up, px, py + 1, k % 2 ? R.d : '#465270');
        }
      }
    }
    g.ellipse(17.5, 16 + up, 5.5, 7, R.b, R.l, R.d);
    g.rect(15, 18 + up, 6, 4, R.d);
    g.ellipse(17.5, 7 + up, 4, 3.6, R.b, R.ll, R.d);
    g.set(14, 3 + up, R.l);
    g.set(13, 2 + up, R.ll);
    g.set(21, 3 + up, R.d);
    g.set(22, 2 + up, R.l);
    g.rect(15, 7 + up, 2, 1, '#ffcf5a');
    g.rect(19, 7 + up, 2, 1, '#ffcf5a');
    g.set(15, 7 + up, '#ff7a3a');
    g.set(20, 7 + up, '#ff7a3a');
    g.rect(16, 9 + up, 4, 1, R.dd);
    g.set(16, 10 + up, '#e8e8f0');
    g.set(19, 10 + up, '#e8e8f0');
    for (const s of [-1, 1]) {
      const x = s < 0 ? 12 : 22;
      g.line(x, 14 + up, x + s * 2, 20 + up, R.b);
      g.set(x + s * 3, 21 + up, R.ll);
      g.set(x + s * 2, 22 + up, R.ll);
    }
    for (const x of [14, 20]) {
      g.rect(x, 22 + up, 2, 5, R.d);
      g.rect(x - 1, 27 + up, 4, 1, R.ll);
    }
    g.line(18, 23 + up, 26, 29, R.d);
    g.line(26, 29, 29, 27, R.b);
    g.set(30, 26, R.l);
    g.outline('#0e1018');
  }), { fps: 6, name: 'Gárgula', tags: [['voando', 0, 2]] });
}

export function slime(body, eye = '#faf6ef', big = false) {
  const w = big ? 40 : 24;
  const h = big ? 32 : 18;
  const light = shade(body, 0.4);
  const dark = shade(body, -0.4);
  return art(w, h, [0, 1].map((f) => (g) => {
    const top = f ? 4 : 2;
    const cx = w / 2 - 0.5;
    for (let y = top; y < h - 1; y++) {
      const k = (y - top) / (h - 1 - top);
      const half = (w / 2 - 1.5) * Math.min(1, 0.45 + k * 0.9) * (f ? 1.06 : 1);
      for (let x = 0; x < w; x++) {
        const d = Math.abs(x - cx);
        if (d > half) continue;
        let c = body;
        if (y > h - 5 || d > half - 2) c = dark;
        if (y - top < (h - top) * 0.35 && x < cx - half * 0.2 && d < half * 0.75) c = light;
        g.set(x, y, c);
      }
    }
    const ey = top + Math.round((h - top) * 0.45);
    const ew = big ? 3 : 2;
    for (const ex of [Math.round(cx - w * 0.16), Math.round(cx + w * 0.12)]) {
      g.rect(ex, ey, ew, ew + 1, eye);
      g.rect(ex + (ew > 2 ? 1 : 0), ey + 1, ew - 1, ew, OUTLINE);
    }
    g.rect(Math.round(cx - 1), ey + (big ? 6 : 4), big ? 4 : 2, 1, dark);
    g.set(Math.round(cx - w * 0.28), top + 2, '#ffffff');
    if (big) {
      g.rect(Math.round(cx) - 7, top - 2, 14, 4, '#e8b840');
      for (const x of [-7, -2, 3]) g.rect(Math.round(cx) + x, top - 4, 4, 2, '#f6d870');
      g.set(Math.round(cx), top - 1, '#d04a3a');
    }
    g.outline(OUTLINE);
  }), { fps: 4, name: big ? 'Rei gosma' : 'Gosma', tags: [['parado', 0, 1]] });
}

export function bat() {
  return art(24, 16, [0, 1].map((f) => (g) => {
    const wing = '#5a4470';
    const wingD = '#3a2a4a';
    for (const s of [-1, 1]) {
      const tips = f ? [[1, 2], [3, 1], [6, 3]] : [[0, 11], [3, 12], [6, 10]];
      for (const [x, y] of tips) {
        const X = s < 0 ? x : 23 - x;
        g.line(s < 0 ? 9 : 14, 7, X, y, wing);
        g.line(s < 0 ? 9 : 14, 8, X, y + 1, wingD);
      }
    }
    g.ellipse(11.5, 8, 3.5, 4, '#6d5a80', '#8d7aa0', '#4a3a5c');
    g.rect(9, 3, 1, 2, '#4a3a5c');
    g.rect(14, 3, 1, 2, '#4a3a5c');
    g.set(10, 7, '#ff6b5c');
    g.set(13, 7, '#ff6b5c');
    g.set(11, 10, '#faf6ef');
    g.set(12, 10, '#faf6ef');
    g.outline(OUTLINE);
  }), { fps: 8, name: 'Morcego', tags: [['parado', 0, 1]] });
}

export function chest() {
  return art(16, 16, [0, 1].map((open) => (g) => {
    g.rect(1, 7, 14, 8, '#8a5428');
    g.rect(1, 7, 14, 1, '#b0703a');
    g.rect(1, 14, 14, 1, '#5a3418');
    for (const x of [1, 7, 14]) g.rect(x, 7, 1, 8, '#e8b840');
    if (open) {
      g.rect(1, 2, 14, 5, '#5a3418');
      g.rect(2, 3, 12, 3, '#2b1d17');
      g.rect(3, 6, 10, 1, '#f6e4a6');
      g.set(5, 5, '#ffffff');
      g.set(10, 5, '#f6c453');
    } else {
      g.rect(1, 3, 14, 4, '#b0703a');
      g.rect(1, 3, 14, 1, '#d8985a');
      for (const x of [1, 7, 14]) g.rect(x, 3, 1, 4, '#e8b840');
      g.rect(7, 8, 2, 3, '#f6e4a6');
    }
    g.outline(OUTLINE);
  }), { name: 'Baú', tags: [['fechado', 0, 0], ['aberto', 1, 1]] });
}

export function crystal() {
  return art(16, 24, [0, 1, 2].map((f) => (g) => {
    for (let y = 1; y < 20; y++) {
      const half = y < 8 ? Math.floor((y * 6) / 7) : Math.floor(((20 - y) * 6) / 12);
      for (let x = 8 - half; x <= 7 + half; x++) g.set(x, y + (f % 2), x < 8 ? ((y + f) % 6 === 0 ? '#ffffff' : '#a8e0ff') : '#5aa0e0');
    }
    g.ellipse(7.5, 22, 5, 1.5, '#2a4a7a');
    g.outline('#1a2a5a');
  }), { fps: 5, name: 'Cristal', tags: [['brilho', 0, 2]] });
}

export function coin() {
  return art(8, 8, [0, 1, 2, 1].map((f) => (g) => {
    const half = [3, 2, 1][f];
    for (let y = 1; y < 7; y++) for (let x = 4 - half; x < 4 + half; x++) g.set(x, y, x === 4 - half || x === 3 + half || y === 1 || y === 6 ? '#b07820' : x === 4 - half + 1 && y < 4 ? '#fff0a0' : '#f6c453');
  }), { fps: 8, name: 'Moeda' });
}

export function battleBack(kind) {
  return art(256, 156, [
    (g) => {
      if (kind === 'cave') {
        for (let y = 0; y < 156; y++) for (let x = 0; x < 256; x++) g.set(x, y, (x * 13 + y * 7) % 23 === 0 ? '#3a2a4a' : y < 90 ? '#1a1424' : '#2a2034');
        for (let x = 0; x < 256; x += 2) {
          const top = 18 + Math.round(Math.abs(Math.sin(x / 11)) * 26 + Math.sin(x / 5) * 3);
          g.rect(x, 0, 2, top, '#0e0a16');
          g.rect(x, top, 2, 1, '#3a2e48');
          const bottom = 110 + Math.round(Math.sin(x / 17) * 8);
          g.rect(x, bottom, 2, 156 - bottom, '#3a2e48');
          g.rect(x, bottom, 2, 1, '#5a4a6a');
        }
        for (const [cx, cy] of [[40, 80], [120, 64], [210, 84], [168, 100]]) g.ellipse(cx, cy, 4, 8, '#5aa0e0', '#a8e0ff', '#2a4a7a');
      } else {
        for (let y = 0; y < 156; y++) for (let x = 0; x < 256; x++) g.set(x, y, grassAt(x, y, y < 60 ? -0.35 : -0.1 + (y - 60) / 600));
        for (let x = 0; x < 256; x++) {
          const edge = 46 + Math.round(Math.sin(x / 9) * 5 + Math.sin(x / 3.7) * 3);
          for (let y = 0; y < edge; y++) g.set(x, y, leafAt(x, y));
          for (let y = edge; y < edge + 4; y++) g.set(x, y, grassAt(x, y, -0.45));
        }
      }
    },
  ], { name: kind === 'cave' ? 'Fundo da caverna' : 'Fundo do campo' });
}
