import { newGame, newScene, newActor, newSound } from './project.js';
import { art, sheet, shade } from './sample-art.js';
import { gargoyle as stoneGargoyle } from './sample-rpg-art.js';

const INK = '#120c18';
const C = {
  skin: '#f0c8a0',
  skinD: '#c8946c',
  hair: '#8a3a22',
  hairD: '#5a2216',
  hairL: '#b85a34',
  coat: '#4a2a6a',
  coatD: '#2e1a46',
  coatL: '#6a4a90',
  gold: '#c9a040',
  goldL: '#f0d070',
  scarf: '#9a2030',
  scarfD: '#6a1420',
  pants: '#2a2430',
  boot: '#3a2418',
  bootL: '#5a3a24',
  steel: '#c8d0dc',
  steelD: '#7a8494',
  bone: '#e8e0c8',
  boneD: '#a89c80',
  stone: '#5a5668',
  stoneD: '#3d3a4a',
  stoneL: '#7a7488',
  stoneH: '#9a94a8',
  mortar: '#26232e',
  moss: '#3e5a3a',
  mossL: '#5a7a4a',
  wood: '#5a3a22',
  woodL: '#7a5230',
  woodD: '#3a2414',
  carpet: '#6e1420',
  carpetL: '#9a2030',
  wax: '#e8dcc0',
  waxD: '#b8a888',
  flame: '#ffd27a',
  flameD: '#ff8a3a',
  flameW: '#fff4d0',
  night: '#0d0a1a',
  night2: '#1a1430',
  night3: '#2a2048',
  moon: '#f2ecd0',
  moonD: '#c8c0a0',
  glassR: '#b02838',
  glassB: '#2848a8',
  glassG: '#d8a830',
  water: '#1e3a5a',
  waterL: '#3a6a8a',
  grass: '#2e4a2a',
  grassL: '#4a6a3a',
  earth: '#3a2a22',
  earthL: '#54402e',
  ghost: '#bcd8e8',
  ghostD: '#7aa0b8',
  iron: '#3a3a44',
  ironL: '#6a6a78',
};

function hero(g, f) {
  const by = f.bob || 0;
  const lean = f.lean || 0;
  const leg = (x, lift, dark) => {
    g.rect(x, 21 + by, 3, 8 - lift, dark ? shade(C.pants, -0.35) : C.pants);
    g.rect(x - 1, 28 + by - lift, 4, 3, dark ? C.boot : C.bootL);
    g.set(x + 2, 28 + by - lift, C.boot);
  };
  leg(f.back[0], f.back[1], true);
  g.rect(3 + lean, 17 + by, 3, 7, C.coatD);
  g.set(3 + lean, 23 + by, C.coatD);
  g.set(2 + lean, 22 + by, C.coatD);
  if (!f.armUp) g.rect(5 + lean, 12 + by, 2, 6, C.coatD);
  g.rect(5 + lean, 11 + by, 6, 10, C.coat);
  g.rect(5 + lean, 11 + by, 1, 10, C.coatD);
  g.rect(9 + lean, 12 + by, 1, 8, C.coatL);
  g.rect(5 + lean, 18 + by, 6, 1, C.boot);
  g.set(8 + lean, 18 + by, C.gold);
  g.rect(5 + lean, 20 + by, 6, 1, C.gold);
  g.set(7 + lean, 13 + by, C.goldL);
  g.set(7 + lean, 15 + by, C.gold);
  leg(f.front[0], f.front[1], false);
  g.ellipse(8 + lean, 6 + by, 3.6, 4.2, C.skin, null, C.skinD);
  g.rect(5 + lean, 2 + by, 6, 3, C.hair);
  g.rect(4 + lean, 3 + by, 2, 6, C.hair);
  g.set(6 + lean, 2 + by, C.hairL);
  g.set(7 + lean, 2 + by, C.hairL);
  g.rect(9 + lean, 3 + by, 3, 2, C.hair);
  g.set(11 + lean, 5 + by, C.hair);
  g.set(4 + lean, 8 + by, C.hairD);
  g.set(5 + lean, 9 + by, C.hairD);
  g.set(10 + lean, 6 + by, f.hurt ? C.scarf : INK);
  g.set(10 + lean, 5 + by, C.hairD);
  g.rect(5 + lean, 10 + by, 6, 2, C.scarf);
  g.rect(2 + lean, 10 + by, 3, 1, C.scarf);
  g.set(1 + lean, 11 + by, C.scarfD);
  g.set(2 + lean, 11 + by, C.scarfD);
  if (f.armUp) {
    g.rect(10 + lean, 7 + by, 2, 5, C.coatL);
    g.rect(10 + lean, 5 + by, 2, 2, C.skin);
  } else if (f.attack === 1) {
    g.rect(8 + lean, 6 + by, 2, 6, C.coatL);
    g.rect(7 + lean, 4 + by, 2, 2, C.skin);
    g.rect(6 + lean, 2 + by, 1, 3, C.woodL);
    g.line(6 + lean, 2 + by, 2 + lean, 4 + by, C.iron);
    g.line(2 + lean, 4 + by, 1 + lean, 9 + by, C.ironL);
  } else if (f.attack) {
    g.rect(10 + lean, 12 + by, 4, 2, C.coatL);
    g.rect(14 + lean, 12 + by, 2, 2, C.skin);
    g.rect(14 + lean, 11 + by, 1, 1, C.woodL);
  } else if (f.armOut) {
    g.rect(10 + lean, 12 + by, 4, 2, C.coatL);
    g.rect(14 + lean, 12 + by, 2, 2, C.skin);
  } else {
    g.rect(10 + lean, 12 + by, 2, 6, C.coatL);
    g.rect(10 + lean, 18 + by, 2, 2, C.skin);
  }
  if (!f.attack) {
    g.ellipse(4 + lean, 20 + by, 2, 2, C.iron);
    g.ellipse(4 + lean, 20 + by, 1, 1, C.coatD);
    g.set(3 + lean, 19 + by, C.ironL);
    g.rect(5 + lean, 18 + by, 1, 2, C.woodL);
  }
  g.outline(INK);
}

function skeleton(g, f) {
  const sway = f === 1 ? 1 : 0;
  g.ellipse(8, 5, 3.4, 3.8, C.bone, null, C.boneD);
  g.set(9, 5, INK);
  g.set(10, 5, INK);
  g.set(9, 6, INK);
  g.rect(7, 8, 4, 1, C.boneD);
  g.set(8, 9, INK);
  g.set(10, 9, INK);
  g.rect(8, 10, 1, 9, C.bone);
  for (let y = 11; y <= 16; y += 2) g.rect(6, y, 5, 1, y === 11 ? C.bone : C.boneD);
  g.rect(6, 18, 5, 2, C.bone);
  g.line(10, 11, 12, 17, C.bone);
  g.line(6, 11, 5, 16, C.boneD);
  g.rect(11, 17, 2, 2, C.boneD);
  g.line(7, 20, 6 - sway, 29, C.boneD);
  g.line(10, 20, 11 + sway, 29, C.bone);
  g.rect(4 - sway, 29, 4, 2, C.bone);
  g.rect(10 + sway, 29, 4, 2, C.bone);
  g.line(13, 9, 13, 18, C.steelD);
  g.set(13, 8, C.steel);
  g.outline(INK);
}

function bat(g, f) {
  const up = f === 0;
  g.ellipse(8, 7, 2.6, 3, '#3a2a4a', null, '#24182e');
  g.set(7, 6, '#ff4a4a');
  g.set(9, 6, '#ff4a4a');
  g.set(6, 3, '#24182e');
  g.set(10, 3, '#24182e');
  for (const s of [-1, 1]) {
    const pts = up ? [[3, 2], [5, 4], [6, 6]] : [[2, 9], [4, 9], [6, 8]];
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      const X = s < 0 ? x : 16 - x;
      g.line(s < 0 ? 6 : 10, 6, X, y, '#4a3a5c');
      g.set(X, y + 1, '#24182e');
    }
    if (up) g.rect(s < 0 ? 1 : 13, 1, 2, 2, '#4a3a5c');
  }
  g.outline(INK);
}

function ghost(g, f) {
  const by = f === 1 ? 1 : 0;
  g.ellipse(8, 7 + by, 5, 6, C.ghost, '#e8f4fc', C.ghostD);
  for (let x = 3; x <= 13; x++) {
    const tail = 13 + by + ((x + f) % 3 === 0 ? 3 : (x + f) % 3 === 1 ? 2 : 1);
    g.rect(x, 9 + by, 1, tail - 9 - by, (x + f) % 2 ? C.ghost : C.ghostD);
  }
  g.rect(5, 6 + by, 2, 3, INK);
  g.rect(10, 6 + by, 2, 3, INK);
  g.set(6, 6 + by, '#4a6a8a');
  g.set(11, 6 + by, '#4a6a8a');
  g.ellipse(8.5, 11 + by, 1.2, 1.5, INK);
  g.outline('#2a3a4a');
}

function armor(g, f) {
  const step = f === 1 ? 1 : 0;
  g.rect(5, 3, 7, 7, C.ironL);
  g.rect(5, 3, 7, 1, C.steel);
  g.rect(6, 6, 6, 1, INK);
  g.set(8, 1, C.scarf);
  g.set(8, 2, C.scarf);
  g.rect(4, 10, 9, 10, C.iron);
  g.rect(5, 11, 3, 8, C.ironL);
  g.rect(4, 15, 9, 1, C.gold);
  g.rect(5, 20, 3, 9, C.iron);
  g.rect(9 + step, 20, 3, 9, C.ironL);
  g.rect(4, 29, 4, 2, C.iron);
  g.rect(9 + step, 29, 4, 2, C.ironL);
  g.rect(1, 10, 3, 12, C.scarfD);
  g.rect(12, 9, 4, 9, C.steelD);
  g.rect(13, 10, 2, 7, C.steel);
  g.set(14, 13, C.gold);
  g.line(15, 2, 15, 9, C.steel);
  g.outline(INK);
}

function knight(g, f) {
  const step = f % 2;
  g.rect(9, 4, 14, 12, C.stoneL);
  g.rect(9, 4, 14, 2, C.stoneH);
  g.rect(11, 9, 10, 2, INK);
  g.set(14, 9, '#ff5a3a');
  g.set(18, 9, '#ff5a3a');
  g.rect(13, 0, 6, 4, C.scarf);
  g.rect(6, 16, 20, 14, C.stone);
  g.rect(8, 18, 6, 10, C.stoneL);
  g.rect(6, 24, 20, 2, C.gold);
  g.rect(14, 18, 4, 4, C.carpetL);
  g.rect(8, 30, 6, 8 - step, C.stoneD);
  g.rect(18, 30 + step, 6, 8 - step, C.stone);
  g.rect(6, 37, 8, 3, C.stoneD);
  g.rect(18, 37, 8, 3, C.stoneD);
  g.rect(0, 14, 6, 18, C.stoneD);
  g.rect(1, 15, 4, 16, C.stone);
  g.set(3, 22, C.gold);
  g.rect(27, 6, 3, 26, C.steelD);
  g.rect(28, 2, 1, 30, C.steel);
  g.rect(25, 26, 7, 2, C.gold);
  g.outline(INK);
}

function candle(g, f) {
  g.rect(3, 6, 2, 8, C.wax);
  g.rect(4, 6, 1, 8, C.waxD);
  g.rect(1, 14, 6, 2, C.gold);
  g.set(4, 5, INK);
  const fl = [[3, 2], [4, 1], [3, 3]][f % 3];
  g.rect(fl[0], fl[1], 2, 5 - fl[1], C.flameD);
  g.set(fl[0] + (f % 2), fl[1] + 1, C.flame);
  g.set(fl[0], fl[1] + 2, C.flameW);
}

function axe(g, f) {
  const rot = [[0, -1], [1, 0], [0, 1], [-1, 0]][f];
  const cx = 5;
  const cy = 5;
  g.line(cx - rot[0] * 4, cy - rot[1] * 4, cx + rot[0] * 3, cy + rot[1] * 3, C.woodL);
  const hx = cx + rot[0] * 3;
  const hy = cy + rot[1] * 3;
  g.ellipse(hx + rot[1] * 1.5, hy - rot[0] * 1.5, 2.4, 2.4, C.steel, '#ffffff', C.steelD);
  g.outline(INK);
}

function soul(g, f) {
  g.ellipse(3.5, 4.5 - f * 0.5, 2.6, 2.8, '#8af0d8', '#e8fff8', '#3aa890');
  g.set(f ? 3 : 4, 0, '#8af0d8');
}

function plank(g) {
  g.rect(0, 0, 32, 6, C.wood);
  g.rect(0, 0, 32, 1, C.woodL);
  g.rect(0, 5, 32, 1, C.woodD);
  for (const x of [0, 10, 21, 31]) g.rect(x, 0, 1, 6, C.woodD);
  for (const x of [3, 14, 25]) g.set(x, 2, C.ironL);
  g.rect(2, 6, 2, 2, C.iron);
  g.rect(28, 6, 2, 2, C.iron);
}

function heart(g, f) {
  const big = f === 0;
  const px = ['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'];
  g.rows(big ? 0 : 1, big ? 0 : 1, big ? px : px.slice(0, 6), { k: INK, r: '#d8243a', w: '#ffd0d0' });
}

function gem(g, f) {
  const c = ['#4ad0e8', '#8af0ff', '#4ad0e8', '#2a90c8'][f];
  g.rows(0, 0, ['..kkk..', '.kcwck.', 'kcccddk', 'kccddk.', '.kcddk.', '..kdk..', '...k...'], { k: INK, c, w: '#ffffff', d: '#1a6a9a' });
}

function whip(g, f) {
  const from = f ? 12 : 22;
  const to = f ? 44 : 34;
  for (let x = from; x < to; x++) {
    const sag = f ? 0 : Math.round(Math.sin(((x - from) / (to - from)) * Math.PI) * 1.5);
    const y = 3 + sag;
    g.set(x, y, x % 3 === 1 ? '#f4f0e8' : '#d8d2c8');
    g.set(x, y + 1, x % 3 === 1 ? '#8a8494' : '#b4aebc');
  }
  const tip = to - 1;
  g.rect(tip - 1, 2, 3, 4, C.ironL);
  g.set(tip, 1, '#ffffff');
  if (f) for (const [x, y] of [[tip + 0, 0], [tip - 3, 6], [tip - 6, 1]]) g.set(Math.min(43, x), y, '#fff4d0');
}

function fireball(g, f) {
  g.ellipse(4, 4, 3, 3, C.flameD, C.flameW, '#c83a1a');
  g.set(f ? 1 : 2, f ? 3 : 5, C.flame);
}

function door(g, f) {
  g.rect(0, 0, 16, 32, C.stoneD);
  g.ellipse(8, 8, 7, 8, C.woodD);
  g.rect(1, 8, 14, 24, C.woodD);
  g.ellipse(8, 9, 6, 7, f ? '#d8b86a' : C.wood);
  g.rect(2, 9, 12, 23, f ? '#d8b86a' : C.wood);
  for (const x of [5, 8, 11]) g.rect(x, 4, 1, 28, f ? C.flame : C.woodL);
  g.rect(2, 14, 12, 1, C.iron);
  g.rect(2, 24, 12, 1, C.iron);
  g.set(11, 19, C.gold);
}

function altar(g, f) {
  g.rect(2, 10, 12, 6, C.stoneL);
  g.rect(2, 10, 12, 1, C.stoneH);
  g.rect(4, 4, 8, 6, C.stone);
  g.rect(7, 0, 2, 6, f ? C.goldL : C.ironL);
  g.rect(5, 2, 6, 2, f ? C.goldL : C.ironL);
  if (f) g.set(8, 1, '#ffffff');
  g.outline(INK);
}

function relic(g, f) {
  g.ellipse(8, 9, 5, 6, '#c02040', '#ff8090', '#701020');
  g.rect(6, 1, 4, 3, C.gold);
  g.set(8, 0, C.goldL);
  if (f) {
    g.set(5, 6, '#ffffff');
    g.set(11, 12, '#ffd0d0');
  }
  g.outline(INK);
}

function bricks(t, base, dark, light, seed, mortar = C.mortar) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const row = Math.floor(y / 4);
      const off = row % 2 ? 4 : 0;
      const bx = (x + off) % 8;
      let c = base;
      if (y % 4 === 3 || bx === 7) c = mortar;
      else if (y % 4 === 0 || bx === 0) c = light;
      else if (y % 4 === 2 && bx > 4) c = dark;
      if (c === base && seed() < 0.08) c = dark;
      t.set(x, y, c);
    }
  }
}

const WALL = ['#0b0906', '#1c180f', '#2a2416', '#3a3220', '#4f452a', '#6a5e36'];
const SAND = ['#4e4220', '#6e5e2e', '#8e7a40', '#ac9654', '#c6b06a', '#ddca8a'];
const FLOOR = ['#14110c', '#3a3428', '#524a38', '#6a6048', '#857a5c', '#a89c78'];

function noise(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) % 100;
}

function speckle(pal, x, y, seed, lift = 0) {
  const n = noise(x, y, seed);
  const v = n < 4 ? 1 : n < 30 ? 2 : n < 74 ? 3 : n < 93 ? 4 : 5;
  return pal[Math.max(1, Math.min(5, v + lift))];
}

const WALL_BLOCKS = [[0, 0, 15, 15], [16, 0, 31, 9], [16, 10, 23, 17], [24, 10, 31, 17], [0, 16, 9, 31], [10, 16, 23, 23], [10, 24, 23, 31], [24, 18, 31, 31]];

function wallBlock(t, qx, qy, pal = WALL, blocks = WALL_BLOCKS, seed = 3) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const X = x + qx;
      const Y = y + qy;
      const b = blocks.findIndex(([x0, y0, x1, y1]) => X >= x0 && X <= x1 && Y >= y0 && Y <= y1);
      const [x0, y0, x1, y1] = blocks[b];
      let c;
      if (X >= x1 - 1 || Y >= y1 - 1) c = pal[0];
      else {
        let lift = b === 5 ? -1 : 0;
        if (X === x0 || Y === y0) lift += 1;
        if (X === x1 - 2 || Y === y1 - 2) lift -= 1;
        c = speckle(pal, X, Y, seed + b, lift);
      }
      t.set(x, y, c);
    }
  }
}

function courses(t, pal, seed, lip = false) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const row = Math.floor(y / 8);
      const bx = (x + (row ? 8 : 0)) % 16;
      let c;
      if (y % 8 === 7 || bx === 15) c = pal[0];
      else {
        let lift = y % 8 === 0 || bx === 0 ? 1 : y % 8 === 6 || bx === 14 ? -1 : 0;
        if (lip && y < 2) lift = 2 - y;
        c = speckle(pal, x, y, seed + row, lift);
      }
      t.set(x, y, c);
    }
  }
}

function sandstone(t, half) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const X = x + half * 16;
      const row = Math.floor(y / 8);
      const bx = (X + (row ? 8 : 0)) % 16;
      const light = X < 4 ? -1 : X < 18 ? 1 : X < 26 ? 0 : X < 30 ? -1 : -2;
      const c = y % 8 === 7 || bx === 15 ? SAND[1] : speckle(SAND, X, y, 9 + row, light + (y % 8 === 0 ? 1 : 0));
      t.set(x, y, X === 31 ? WALL[0] : c);
    }
  }
}

function tiles() {
  const list = [
    (t) => courses(t, FLOOR, 21, true),
    (t) => courses(t, FLOOR, 27),
    (t) => {
      courses(t, FLOOR, 33);
      t.rect(0, 15, 16, 1, FLOOR[0]);
    },
    (t) => {
      t.rect(0, 0, 16, 5, C.wood);
      t.rect(0, 0, 16, 1, C.woodL);
      t.rect(0, 4, 16, 1, C.woodD);
      for (const x of [0, 7, 15]) t.rect(x, 0, 1, 5, C.woodD);
      t.set(3, 2, C.iron);
      t.set(11, 2, C.iron);
      t.rect(2, 5, 1, 4, C.woodD);
      t.rect(13, 5, 1, 4, C.woodD);
    },
    (t) => {
      for (let k = 0; k < 4; k++) {
        const x0 = k * 4;
        for (let y = 6; y < 16; y++) {
          const half = Math.floor((y - 6) / 5);
          for (let x = x0 + 1 - half; x <= x0 + 2 + half; x++) t.set(x, y, y < 8 ? '#e8e8f0' : x <= x0 + 1 ? C.steel : C.steelD);
        }
      }
      t.rect(0, 14, 16, 2, C.stoneD);
    },
    (t, r) => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, r() < 0.12 ? C.earthL : C.earth);
      for (let x = 0; x < 16; x++) {
        const h = 2 + ((x * 5) % 3);
        t.rect(x, 0, 1, h, x % 3 ? C.grass : C.grassL);
      }
      t.rect(0, 0, 16, 1, C.grassL);
    },
    (t, r) => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, r() < 0.14 ? C.earthL : r() < 0.05 ? C.stoneD : C.earth);
    },
    (t) => {
      for (const x of [1, 5, 9, 13]) {
        t.rect(x, 2, 2, 14, C.iron);
        t.set(x, 1, C.ironL);
        t.set(x + 1, 0, C.ironL);
      }
      t.rect(0, 5, 16, 1, C.iron);
      t.rect(0, 12, 16, 1, C.iron);
    },
    (t) => {
      t.rect(2, 0, 2, 16, C.iron);
      t.rect(12, 0, 2, 16, C.iron);
      t.rect(2, 0, 1, 16, C.ironL);
      for (const y of [2, 7, 12]) t.rect(4, y, 8, 2, C.ironL);
    },
    (t, r, f = 0) => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, (x + y * 3 + f * 5) % 11 === 0 ? C.waterL : y === 0 ? '#5a8aaa' : C.water);
    },
    (t, r) => list[9](t, r, 1),
    (t, r) => {
      bricks(t, '#3a4038', '#262a24', '#4e5648', r);
      for (let x = 0; x < 16; x++) if (r() < 0.5) t.rect(x, 0, 1, 1 + Math.floor(r() * 3), x % 2 ? C.moss : C.mossL);
    },
    (t) => wallBlock(t, 0, 0),
    (t) => {
      wallBlock(t, 0, 0);
      t.ellipse(8, 6, 5, 6, '#0e1a30');
      t.rect(3, 6, 10, 10, '#0e1a30');
      t.rect(7, 1, 1, 15, '#15121c');
      t.rect(3, 8, 10, 1, '#15121c');
      t.set(5, 4, '#6a8ab8');
      t.set(10, 11, '#4a6a98');
      t.rect(2, 15, 12, 1, C.stoneL);
    },
    (t) => sandstone(t, 0),
    (t) => {
      t.rect(0, 0, 16, 4, C.carpetL);
      t.rect(0, 0, 16, 1, '#c03040');
      t.rect(0, 3, 16, 1, C.gold);
      for (let y = 4; y < 16; y++) for (let x = 0; x < 16; x++) t.set(x, y, (x + (y >> 2) * 2) % 8 === 7 || y % 4 === 3 ? C.mortar : C.stoneD);
    },
    (t) => {
      t.rect(4, 4, 8, 12, C.stoneL);
      t.ellipse(8, 5, 4, 3, C.stoneL);
      t.rect(4, 4, 1, 12, C.stoneH);
      t.rect(7, 6, 2, 6, C.stoneD);
      t.rect(5, 8, 6, 2, C.stoneD);
      t.rect(3, 15, 10, 1, C.stoneD);
    },
    (t) => {
      for (let y = 0; y < 16; y += 3) {
        t.rect(7, y, 2, 2, C.ironL);
        t.set(8, y + 2, C.iron);
      }
    },
    (t) => {
      wallBlock(t, 0, 0);
      t.ellipse(8, 6, 5, 6, C.glassB);
      t.rect(3, 6, 10, 10, C.glassB);
      for (let y = 2; y < 16; y++) for (let x = 3; x < 13; x++) if (t.has(x, y) && (x + y) % 5 === 0) t.set(x, y, C.glassR);
      for (let y = 2; y < 16; y++) for (let x = 3; x < 13; x++) if (t.has(x, y) && (x * 3 + y) % 7 === 0) t.set(x, y, C.glassG);
      t.rect(7, 1, 1, 15, INK);
      t.rect(3, 9, 10, 1, INK);
      t.rect(2, 15, 12, 1, C.stoneL);
    },
  ];
  list.push((t) => wallBlock(t, 16, 0), (t) => wallBlock(t, 0, 16), (t) => wallBlock(t, 16, 16), (t) => sandstone(t, 1), (t, r) => list[9](t, r, 2));
  return sheet(16, 4, list, 'Tiles do castelo');
}

function nightSky() {
  return art(256, 160, [
    (g) => {
      for (let y = 0; y < 160; y++) {
        const c = y < 50 ? C.night : y < 100 ? C.night2 : C.night3;
        for (let x = 0; x < 256; x++) g.set(x, y, (x * 7 + y * 13) % 97 === 0 && y < 110 ? '#e8e4f0' : c);
      }
      g.ellipse(196, 38, 20, 20, C.moon, '#fffbe8', C.moonD);
      g.ellipse(188, 32, 3, 3, C.moonD);
      g.ellipse(204, 46, 4, 3, C.moonD);
      for (let x = 0; x < 256; x++) {
        const hill = 118 + Math.round(Math.sin(x / 23) * 6 + Math.sin(x / 9) * 2);
        g.rect(x, hill, 1, 160 - hill, '#160f24');
      }
      const tower = (x, w, top, roof) => {
        g.rect(x, top, w, 160 - top, '#0a0612');
        for (let k = 0; k <= roof; k++) g.rect(x + Math.floor(k / 2), top - roof + k, Math.max(1, w - k), 1, '#0a0612');
        for (let k = 0; k < roof; k++) g.rect(x + Math.floor(w / 2) - Math.floor(k / 2), top - roof + k - 1, Math.max(1, k), 1, '#0a0612');
        for (let y = top + 6; y < 140; y += 12) if ((x + y) % 3 === 0) g.rect(x + Math.floor(w / 2), y, 1, 2, '#e8a040');
      };
      g.rect(40, 96, 150, 64, '#0a0612');
      tower(30, 14, 64, 14);
      tower(70, 10, 80, 10);
      tower(104, 20, 44, 18);
      tower(146, 12, 72, 12);
      tower(176, 16, 90, 10);
      for (let x = 40; x < 190; x += 6) g.rect(x, 92, 3, 4, '#0a0612');
    },
  ], { name: 'Céu do castelo' });
}

const sounds = () => {
  const s = (base, id, name, extra = {}) => ({ ...newSound(base), id, name, ...extra });
  return [
    s('jump', 'som_pulo', 'Pulo'),
    s('shoot', 'som_golpe', 'Chicotada', { wave: 'noise', freq: 1400, freqEnd: 260, duration: 0.1 }),
    s('coin', 'som_gema', 'Gema'),
    s('hurt', 'som_dano', 'Dano'),
    s('explosion', 'som_queda', 'Queda'),
    s('powerup', 'som_coracao', 'Coração'),
    s('blip', 'som_vela', 'Vela', { wave: 'square', freq: 700, freqEnd: 300, duration: 0.1 }),
    s('powerup', 'som_vitoria', 'Vitória', { freq: 392, freqEnd: 784, duration: 1, arp: 5, vibrato: 0.2 }),
  ];
};

function paint(scene, layer, c0, r0, c1, r1, tile) {
  const target = layer === 'back' ? (scene.back ||= new Array(scene.cols * scene.rows).fill(0)) : scene.tiles;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (c >= 0 && r >= 0 && c < scene.cols && r < scene.rows) target[r * scene.cols + c] = tile;
}

const T = { piso: 1, pedra: 2, muro: 3, tabua: 4, espinhos: 5, grama: 6, terra: 7, grade: 8, escada: 9, agua: 10, cripta: 12, fundo: 13, janela: 14, coluna: 15, tapete: 16, tumulo: 17, corrente: 18, vitral: 19, fundo_b: 20, fundo_c: 21, fundo_d: 22, coluna_d: 23 };

function wall(scene, c0, r0, c1, r1) {
  const q = [T.fundo, T.fundo_b, T.fundo_c, T.fundo_d];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) paint(scene, 'back', c, r, c, r, q[(c % 2) + (r % 2) * 2]);
}

function pillar(scene, c, r0, r1) {
  paint(scene, 'back', c, r0, c, r1, T.coluna);
  paint(scene, 'back', c + 1, r0, c + 1, r1, T.coluna_d);
}

export function sampleGame() {
  const game = newGame('A Noite do Castelo');
  game.width = 256;
  game.height = 224;
  game.scale = 3;
  game.gridSize = 16;
  game.gravity = 980;
  game.maxFall = 420;
  game.background = C.night;
  game.filter = '';
  game.transition = 'iris';
  game.hpBars = true;
  game.damageNumbers = true;
  game.winText = 'A relíquia voltou à luz! {pontos} pontos';
  game.loseText = 'A noite venceu...';
  game.vars = [
    { name: 'pontos', value: 0, hud: true, label: 'Pontos' },
    { name: 'almas', value: 5, hud: true, label: 'Almas' },
    { name: 'tempo', value: 300, hud: true, label: 'Tempo' },
    { name: 'vidas', value: 3, hud: true, label: 'P' },
  ];
  game.sprites = [
    { id: 'sprite_heroi', name: 'Elisa', data: art(16, 32, [
      (g) => hero(g, { back: [6, 0], front: [9, 0] }),
      (g) => hero(g, { back: [6, 0], front: [9, 0], bob: 1 }),
      (g) => hero(g, { back: [4, 0], front: [10, 2] }),
      (g) => hero(g, { back: [6, 1], front: [8, 0] }),
      (g) => hero(g, { back: [9, 2], front: [5, 0] }),
      (g) => hero(g, { back: [7, 0], front: [7, 1] }),
      (g) => hero(g, { back: [5, 3], front: [9, 2], armUp: true }),
      (g) => hero(g, { back: [5, 1], front: [10, 0], armOut: true }),
      (g) => hero(g, { back: [6, 0], front: [9, 1], lean: -1, hurt: true, armOut: true }),
      (g) => hero(g, { back: [6, 2], front: [9, 0], armUp: true }),
      (g) => hero(g, { back: [6, 0], front: [9, 2], armUp: true, bob: 1 }),
      (g) => hero(g, { back: [5, 0], front: [10, 0], attack: 1, lean: 1 }),
      (g) => hero(g, { back: [5, 0], front: [10, 0], attack: 2, lean: 1 }),
    ], { tags: [['parado', 0, 1], ['andando', 2, 5], ['pulando', 6, 6], ['caindo', 7, 7], ['ferido', 8, 8], ['subindo', 9, 10], ['atacando', 11, 12]], duration: 120, name: 'Elisa' }) },
    { id: 'sprite_machado', name: 'Machado', data: art(10, 10, [0, 1, 2, 3].map((f) => (g) => axe(g, f)), { duration: 70, name: 'Machado' }) },
    { id: 'sprite_alma', name: 'Alma', data: art(8, 8, [0, 1].map((f) => (g) => soul(g, f)), { duration: 160, name: 'Alma' }) },
    { id: 'sprite_esqueleto', name: 'Esqueleto', data: art(16, 32, [0, 1].map((f) => (g) => skeleton(g, f)), { duration: 260, name: 'Esqueleto' }) },
    { id: 'sprite_morcego', name: 'Morcego', data: art(16, 12, [0, 1].map((f) => (g) => bat(g, f)), { duration: 120, name: 'Morcego' }) },
    { id: 'sprite_fantasma', name: 'Fantasma', data: art(16, 18, [0, 1].map((f) => (g) => ghost(g, f)), { duration: 300, name: 'Fantasma' }) },
    { id: 'sprite_armadura', name: 'Armadura viva', data: art(16, 32, [0, 1].map((f) => (g) => armor(g, f)), { duration: 360, name: 'Armadura viva' }) },
    { id: 'sprite_cavaleiro', name: 'Cavaleiro de pedra', data: art(32, 40, [0, 1].map((f) => (g) => knight(g, f)), { duration: 320, name: 'Cavaleiro de pedra' }) },
    { id: 'sprite_gargula', name: 'Gárgula', data: stoneGargoyle() },
    { id: 'sprite_chama', name: 'Chama', data: art(8, 8, [0, 1].map((f) => (g) => fireball(g, f)), { duration: 80, name: 'Chama' }) },
    { id: 'sprite_golpe', name: 'Chicote', data: art(44, 8, [0, 1].map((f) => (g) => whip(g, f)), { duration: 70, name: 'Chicote' }) },
    { id: 'sprite_vela', name: 'Vela', data: art(8, 16, [0, 1, 2].map((f) => (g) => candle(g, f)), { duration: 110, name: 'Vela' }) },
    { id: 'sprite_coracao', name: 'Coração', data: art(7, 7, [0, 1].map((f) => (g) => heart(g, f)), { duration: 300, name: 'Coração' }) },
    { id: 'sprite_gema', name: 'Gema', data: art(7, 7, [0, 1, 2, 3].map((f) => (g) => gem(g, f)), { duration: 130, name: 'Gema' }) },
    { id: 'sprite_porta', name: 'Porta', data: art(16, 32, [0, 1].map((f) => (g) => door(g, f)), { tags: [['fechada', 0, 0], ['aberta', 1, 1]], duration: 400, name: 'Porta' }) },
    { id: 'sprite_altar', name: 'Altar de prata', data: art(16, 16, [0, 1].map((f) => (g) => altar(g, f)), { tags: [['apagado', 0, 0], ['aceso', 1, 1]], name: 'Altar de prata' }) },
    { id: 'sprite_reliquia', name: 'Relíquia', data: art(16, 16, [0, 1].map((f) => (g) => relic(g, f)), { duration: 250, name: 'Relíquia' }) },
    { id: 'sprite_plataforma', name: 'Plataforma', data: art(32, 8, [(g) => plank(g)], { name: 'Plataforma' }) },
    { id: 'sprite_tiles', name: 'Tiles do castelo', data: tiles() },
    { id: 'sprite_ceu', name: 'Céu do castelo', data: nightSky() },
  ];
  game.tilesets = [
    {
      id: 'tiles_castelo',
      name: 'Castelo',
      sprite: 'sprite_tiles',
      tileWidth: 16,
      tileHeight: 16,
      flags: { 1: 'solid', 2: 'solid', 3: 'solid', 4: 'platform', 5: 'hazard', 6: 'solid', 7: 'solid', 9: 'ladder', 10: 'water', 11: 'water', 12: 'solid', 16: 'solid', 24: 'water' },
      anims: [{ tile: 10, frames: [10, 11, 24], fps: 3 }],
    },
  ];
  game.sounds = sounds();
  game.winSound = 'som_vitoria';
  game.loseSound = 'som_queda';
  const make = (id, name, spriteId, behavior, extra = {}) => {
    const a = newActor(name, spriteId, behavior);
    a.id = id;
    Object.assign(a.props, extra.props || {});
    Object.assign(a.anims, extra.anims || {});
    Object.assign(a.sounds, extra.sounds || {});
    if (extra.hitbox) a.hitbox = extra.hitbox;
    if (extra.light) a.light = extra.light;
    if (extra.depth !== undefined) a.depth = extra.depth;
    return a;
  };
  game.actors = [
    make('ator_heroi', 'Elisa', 'sprite_heroi', 'platformer', {
      props: { speed: 92, jump: 330, health: 8, shoot: 'ator_golpe', cooldown: 0.32, dash: false, climb: true },
      anims: { idle: 'parado', run: 'andando', jump: 'pulando', fall: 'caindo', hurt: 'ferido', climb: 'subindo', swim: 'pulando', attack: 'atacando' },
      sounds: { jump: 'som_pulo', hurt: 'som_dano', die: 'som_queda', shoot: 'som_golpe' },
      hitbox: { x: 4, y: 3, w: 8, h: 28 },
      light: { radius: 44, color: '#ffe0b0', flicker: false },
    }),
    make('ator_golpe', 'Chicote', 'sprite_golpe', 'projectile', { props: { speed: 140, life: 0.15, damage: 1 }, hitbox: { x: 2, y: 1, w: 40, h: 6 } }),
    make('ator_esqueleto', 'Esqueleto', 'sprite_esqueleto', 'patrol', { props: { speed: 34, health: 2, damage: 1, stompable: false }, sounds: { die: 'som_queda' }, hitbox: { x: 4, y: 2, w: 9, h: 29 } }),
    make('ator_morcego', 'Morcego', 'sprite_morcego', 'flyer', { props: { speed: 52, range: 70, wave: 14, health: 1, stompable: true }, sounds: { die: 'som_queda' }, hitbox: { x: 3, y: 2, w: 10, h: 8 } }),
    make('ator_fantasma', 'Fantasma', 'sprite_fantasma', 'pathfinder', { props: { speed: 34, range: 140, health: 2, stompable: false }, sounds: { die: 'som_queda' }, hitbox: { x: 3, y: 2, w: 10, h: 14 }, light: { radius: 22, color: '#a8d8f0', flicker: true } }),
    make('ator_armadura', 'Armadura viva', 'sprite_armadura', 'patrol', { props: { speed: 20, health: 4, damage: 2, stompable: false }, sounds: { die: 'som_queda' }, hitbox: { x: 3, y: 1, w: 12, h: 30 } }),
    make('ator_chama', 'Chama', 'sprite_chama', 'projectile', { props: { speed: 110, life: 2.4, damage: 1 }, light: { radius: 14, color: '#ff9a4a', flicker: true } }),
    make('ator_gargula', 'Gárgula', 'sprite_gargula', 'flyer', { props: { speed: 40, range: 110, wave: 22, health: 4, damage: 2, stompable: false }, anims: { idle: 'voando', run: 'voando' }, sounds: { die: 'som_queda' }, hitbox: { x: 10, y: 4, w: 16, h: 24 } }),
    make('ator_vela', 'Vela', 'sprite_vela', 'custom', { props: { collide: false, gravity: false }, light: { radius: 26, color: '#ffb35c', flicker: true }, depth: 2 }),
    make('ator_coracao', 'Coração', 'sprite_coracao', 'custom', { props: { gravity: true, collide: true, friction: 2, health: 1 }, light: { radius: 10, color: '#ff6a7a', flicker: false } }),
    make('ator_gema', 'Gema', 'sprite_gema', 'custom', { props: { gravity: true, collide: true, friction: 2, health: 1 }, light: { radius: 10, color: '#6ad8f0', flicker: false } }),
    make('ator_alma', 'Alma', 'sprite_alma', 'custom', { props: { gravity: true, collide: true, friction: 2, health: 1 }, light: { radius: 12, color: '#8af0d8', flicker: true } }),
    make('ator_machado', 'Machado', 'sprite_machado', 'projectile', { props: { speed: 0, life: 2, damage: 2, gravity: true } }),
    make('ator_porta', 'Porta do castelo', 'sprite_porta', 'goal', { props: { scene: '' }, anims: { idle: 'fechada' }, sounds: { collect: 'som_coracao' }, depth: 3 }),
    make('ator_altar', 'Altar de prata', 'sprite_altar', 'checkpoint', { props: { heal: true }, anims: { idle: 'apagado', active: 'aceso' }, sounds: { activate: 'som_coracao' }, light: { radius: 30, color: '#e8f0ff', flicker: false } }),
    make('ator_plataforma', 'Plataforma de madeira', 'sprite_plataforma', 'mover', { props: { speed: 30, range: 64, wait: 0.6, oneway: true } }),
    make('ator_cavaleiro', 'Cavaleiro de pedra', 'sprite_cavaleiro', 'custom', { props: { gravity: true, collide: true, friction: 0, health: 12 }, sounds: { die: 'som_queda' }, hitbox: { x: 4, y: 0, w: 24, h: 40 }, light: { radius: 30, color: '#ff7a4a', flicker: true } }),
    make('ator_reliquia', 'Relíquia', 'sprite_reliquia', 'goal', { props: { scene: '' }, sounds: { collect: 'som_vitoria' }, light: { radius: 34, color: '#ff8a9a', flicker: true } }),
    make('ator_aviso', 'Aviso do chefe', 'sprite_vela', 'zone', { props: { signal: 'chefe' }, hitbox: { x: 0, y: 0, w: 8, h: 224 } }),
  ];
  const pickup = (id, then) => {
    game.actors.find((a) => a.id === id).events = [{ id: `ev_${id}`, type: 'collision', other: 'ator_heroi', then: [...then, { type: 'destroy', target: 'self' }] }];
  };
  pickup('ator_coracao', [{ type: 'heal', target: 'other', value: 2 }, { type: 'sound', sound: 'som_coracao' }, { type: 'float', target: 'other', text: '+2', color: '#ff8a9a' }]);
  pickup('ator_gema', [{ type: 'add', name: 'pontos', value: 50 }, { type: 'sound', sound: 'som_gema' }, { type: 'float', target: 'self', text: '50', color: '#8af0ff' }]);
  pickup('ator_alma', [{ type: 'add', name: 'almas', value: 1 }, { type: 'sound', sound: 'som_gema' }]);
  game.actors.find((a) => a.id === 'ator_heroi').events = [{ id: 'ev_machado', type: 'keyPress', key: 'dash', then: [{ type: 'code', code: 'lancar_machado(self)' }] }];
  const candleActor = game.actors.find((a) => a.id === 'ator_vela');
  candleActor.events = [
    {
      id: 'ev_vela',
      type: 'collision',
      other: 'ator_golpe',
      then: [{ type: 'effect', target: 'self', preset: 'fire', count: 10, color: '' }, { type: 'sound', sound: 'som_vela' }, { type: 'code', code: 'soltar_premio(self)' }, { type: 'destroy', target: 'self' }],
    },
    {
      id: 'ev_vela_machado',
      type: 'collision',
      other: 'ator_machado',
      then: [{ type: 'effect', target: 'self', preset: 'fire', count: 10, color: '' }, { type: 'sound', sound: 'som_vela' }, { type: 'code', code: 'soltar_premio(self)' }, { type: 'destroy', target: 'self' }],
    },
  ];
  const boss = game.actors.find((a) => a.id === 'ator_cavaleiro');
  boss.events = [
    { id: 'ev_c_criar', type: 'create', then: [{ type: 'setLocal', target: 'self', local: 'fase', value: 0 }, { type: 'setAlarm', target: 'self', alarm: 0, seconds: 1.5 }] },
    { id: 'ev_c_passo', type: 'step', then: [{ type: 'code', code: 'cavaleiro_passo(self)' }] },
    { id: 'ev_c_alarme', type: 'alarm', alarm: 0, then: [{ type: 'code', code: 'cavaleiro_ataque(self)' }, { type: 'setAlarm', target: 'self', alarm: 0, seconds: 2 }] },
    { id: 'ev_c_golpe', type: 'collision', other: 'ator_golpe', then: [{ type: 'destroy', target: 'other' }, { type: 'damage', target: 'self', value: 1 }, { type: 'hitstop', seconds: 0.06 }, { type: 'float', target: 'self', text: '-1', color: '#f6e4a6' }] },
    { id: 'ev_c_machado', type: 'collision', other: 'ator_machado', then: [{ type: 'destroy', target: 'other' }, { type: 'damage', target: 'self', value: 2 }, { type: 'hitstop', seconds: 0.08 }, { type: 'float', target: 'self', text: '-2', color: '#f6e4a6' }] },
    { id: 'ev_c_heroi', type: 'collision', other: 'ator_heroi', then: [{ type: 'damage', target: 'other', value: 2 }] },
  ];
  game.scripts = [
    {
      id: 'script_castelo',
      name: 'castelo',
      lang: 'crivo',
      code: [
        'global.velas = 0',
        '',
        'function soltar_premio(vela) {',
        '  global.velas += 1',
        '  var premio = "Alma"',
        '  if (global.velas mod 4 == 0) { premio = "Coração" }',
        '  if (global.velas mod 5 == 0) { premio = "Gema" }',
        '  var p = instance_create(premio, vela.x, vela.y + 2)',
        '  p.vspeed = -120',
        '}',
        '',
        'function lancar_machado(h) {',
        '  if (global.almas <= 0) {',
        '    floating_text(h.x + 8, h.y - 4, "sem almas", "#8a7f78")',
        '    return',
        '  }',
        '  global.almas -= 1',
        '  var m = instance_create("Machado", h.x + 4, h.y + 6)',
        '  m.hspeed = h.facing * 120',
        '  m.vspeed = -300',
        '  sound_play("Chicotada")',
        '}',
        '',
        'function cavaleiro_passo(c) {',
        '  var alvo = player()',
        '  if (alvo == noone) { return }',
        '  var dx = alvo.x - c.x',
        '  c.hspeed = sign(dx) * (c.health <= 6 ? 34 : 22)',
        '  c.xscale = dx < 0 ? -1 : 1',
        '}',
        '',
        'function cavaleiro_ataque(c) {',
        '  if (c.on_ground) { c.vspeed = -260 }',
        '  var lado = c.xscale',
        '  var chama = instance_create("Chama", c.x + 12 + lado * 14, c.y + 14)',
        '  chama.hspeed = lado * 120',
        '  if (c.health <= 6) {',
        '    var outra = instance_create("Chama", c.x + 12, c.y + 4)',
        '    outra.hspeed = -lado * 120',
        '  }',
        '  shake(0.15)',
        '}',
        '',
      ].join('\n'),
    },
    {
      id: 'script_lua',
      name: 'relatorio_lua',
      lang: 'lua',
      code: 'function relatorio()\n  print("Velas apagadas: " .. global.velas .. " | pontos: " .. global.pontos)\nend\n',
    },
    {
      id: 'script_cpp',
      name: 'bonus_cpp',
      lang: 'cpp',
      code: 'int bonus_por_alma(int almas) {\n  return almas * 10;\n}\n',
    },
  ];

  const one = newScene('Fase 1: os portões', 64, 14);
  one.id = 'cena_1';
  one.tileset = 'tiles_castelo';
  one.backdrop = 'sprite_ceu';
  one.parallax = 20;
  one.background = C.night;
  one.ambient = 30;
  one.ambientColor = '#0a0618';
  one.weather = 'rain';
  one.camera = 'smooth';
  one.music = '168: E4 B4 C5 B4 A4 G4 A4 B4*2 E4 B4 C5 D5 E5*2 D5 C5 B4 A4 G4 F#4 G4 A4*2 B4 - E5 D5 C5 B4*2 - -';
  paint(one, 'tiles', 0, 12, 63, 12, T.grama);
  paint(one, 'tiles', 0, 13, 63, 13, T.terra);
  paint(one, 'tiles', 22, 12, 24, 13, T.agua);
  paint(one, 'tiles', 22, 13, 24, 13, T.agua);
  paint(one, 'tiles', 20, 9, 21, 9, T.tabua);
  paint(one, 'tiles', 25, 9, 26, 9, T.tabua);
  paint(one, 'tiles', 40, 10, 63, 13, T.pedra);
  paint(one, 'tiles', 40, 10, 63, 10, T.piso);
  paint(one, 'tiles', 34, 11, 39, 11, T.piso);
  paint(one, 'tiles', 34, 12, 39, 13, T.pedra);
  for (const c of [4, 9, 14, 30]) paint(one, 'back', c, 11, c, 11, T.tumulo);
  paint(one, 'back', 0, 9, 18, 11, T.grade);
  paint(one, 'back', 27, 9, 33, 11, T.grade);
  wall(one, 44, 0, 63, 9);
  for (const c of [47, 53, 59]) paint(one, 'back', c, 4, c, 6, T.janela);
  for (const c of [44, 50, 56, 62]) pillar(one, c, 0, 9);
  paint(one, 'tiles', 44, 0, 63, 0, T.muro);
  one.entities = [
    { id: 'o_heroi', actor: 'ator_heroi', x: 24, y: 160, flip: false },
    ...[[64, 160], [128, 160], [176, 160], [288, 128], [440, 128], [520, 128], [600, 128], [680, 128], [760, 128], [840, 128]].map(([x, y], i) => ({ id: `o_vela${i}`, actor: 'ator_vela', x, y, flip: false })),
    { id: 'o_esq1', actor: 'ator_esqueleto', x: 240, y: 160, flip: true },
    { id: 'o_esq2', actor: 'ator_esqueleto', x: 488, y: 160, flip: true },
    { id: 'o_mor1', actor: 'ator_morcego', x: 360, y: 88, flip: true },
    { id: 'o_mor2', actor: 'ator_morcego', x: 620, y: 72, flip: true },
    { id: 'o_esq3', actor: 'ator_esqueleto', x: 720, y: 128, flip: true },
    { id: 'o_altar', actor: 'ator_altar', x: 560, y: 144, flip: false },
    { id: 'o_porta', actor: 'ator_porta', x: 984, y: 128, flip: false },
  ];

  const two = newScene('Fase 2: o salão das velas', 72, 14);
  two.id = 'cena_2';
  two.tileset = 'tiles_castelo';
  two.background = '#15121c';
  two.ambient = 55;
  two.ambientColor = '#08040e';
  two.camera = 'smooth';
  two.music = '150: A3 E4 A4 C5 B4 A4 G#4 A4*2 F4 A4 D5 C5 B4 A4 G#4*2 E4 A4 C5 E5 D5 C5 B4 A4*2 G#4 E4 A4*3 -';
  wall(two, 0, 0, 71, 13);
  for (const c of [4, 14, 24, 34, 44, 54, 64]) paint(two, 'back', c, 3, c, 5, T.vitral);
  for (const c of [0, 8, 18, 28, 38, 48, 58, 68]) pillar(two, c, 0, 11);
  for (const c of [10, 30, 50]) paint(two, 'back', c, 0, c, 4, T.corrente);
  paint(two, 'tiles', 0, 0, 71, 0, T.muro);
  paint(two, 'tiles', 0, 12, 71, 12, T.tapete);
  paint(two, 'tiles', 0, 13, 71, 13, T.pedra);
  paint(two, 'tiles', 16, 12, 21, 13, 0);
  paint(two, 'tiles', 16, 13, 21, 13, T.espinhos);
  paint(two, 'tiles', 26, 8, 33, 8, T.piso);
  for (let r = 8; r <= 11; r++) paint(two, 'tiles', 25, r, 25, r, T.escada);
  paint(two, 'tiles', 38, 6, 44, 6, T.piso);
  for (let r = 6; r <= 11; r++) paint(two, 'tiles', 45, r, 45, r, T.escada);
  paint(two, 'tiles', 50, 12, 55, 13, 0);
  paint(two, 'tiles', 50, 13, 55, 13, T.espinhos);
  paint(two, 'tiles', 60, 9, 64, 9, T.tabua);
  two.entities = [
    { id: 'd_heroi', actor: 'ator_heroi', x: 24, y: 160, flip: false },
    ...[[56, 136], [120, 136], [216, 104], [296, 88], [376, 136], [440, 72], [600, 136], [680, 136], [1000, 136]].map(([x, y], i) => ({ id: `d_vela${i}`, actor: 'ator_vela', x, y, flip: false })),
    { id: 'd_plat1', actor: 'ator_plataforma', x: 240, y: 168, flip: false },
    { id: 'd_plat2', actor: 'ator_plataforma', x: 784, y: 168, flip: false },
    { id: 'd_arm1', actor: 'ator_armadura', x: 160, y: 160, flip: true },
    { id: 'd_esq1', actor: 'ator_esqueleto', x: 450, y: 64, flip: true },
    { id: 'd_garg1', actor: 'ator_gargula', x: 528, y: 80, flip: true },
    { id: 'd_mor1', actor: 'ator_morcego', x: 560, y: 64, flip: true },
    { id: 'd_altar', actor: 'ator_altar', x: 640, y: 176, flip: false },
    { id: 'd_arm2', actor: 'ator_armadura', x: 920, y: 160, flip: true },
    { id: 'd_porta', actor: 'ator_porta', x: 1112, y: 160, flip: false },
  ];

  const three = newScene('Fase 3: a cripta', 48, 14);
  three.id = 'cena_3';
  three.tileset = 'tiles_castelo';
  three.background = '#0c0a12';
  three.ambient = 72;
  three.ambientColor = '#05030a';
  three.weather = 'embers';
  three.camera = 'smooth';
  three.persistent = false;
  three.music = '132: triangular: D4 F4 A4 D5 C#5 A4 E4 G4 A4*2 - F4 A4 D5 F5 E5 D5 C#5*2 A4 G4 F4 E4 D4*2 - -';
  wall(three, 0, 0, 47, 13);
  for (const c of [11, 35]) pillar(three, c, 1, 11);
  paint(three, 'tiles', 0, 0, 47, 0, T.cripta);
  paint(three, 'tiles', 0, 12, 47, 13, T.cripta);
  paint(three, 'tiles', 9, 12, 15, 12, T.agua);
  paint(three, 'tiles', 9, 13, 15, 13, T.agua);
  paint(three, 'tiles', 18, 9, 21, 9, T.tabua);
  paint(three, 'tiles', 24, 7, 27, 7, T.tabua);
  paint(three, 'tiles', 0, 1, 0, 11, T.cripta);
  paint(three, 'tiles', 47, 1, 47, 11, T.cripta);
  for (const c of [6, 18, 30, 42]) paint(three, 'back', c, 1, c, 3, T.corrente);
  three.entities = [
    { id: 'c_heroi', actor: 'ator_heroi', x: 24, y: 160, flip: false },
    ...[[72, 168], [264, 120], [312, 88], [400, 168], [560, 168], [680, 168]].map(([x, y], i) => ({ id: `c_vela${i}`, actor: 'ator_vela', x, y, flip: false })),
    { id: 'c_fan1', actor: 'ator_fantasma', x: 200, y: 64, flip: true },
    { id: 'c_fan2', actor: 'ator_fantasma', x: 360, y: 48, flip: true },
    { id: 'c_altar', actor: 'ator_altar', x: 432, y: 176, flip: false },
    { id: 'c_aviso', actor: 'ator_aviso', x: 488, y: 0, flip: false },
    { id: 'c_chefe', actor: 'ator_cavaleiro', x: 640, y: 152, flip: true },
  ];
  game.scenes = [one, two, three];
  game.start = one.id;
  game.rules = [
    { id: 'regra_1', scene: 'cena_1', when: { type: 'start' }, then: [{ type: 'message', text: 'Elisa chega ao castelo. X ataca com o chicote, Z pula, Shift lança o machado (gasta almas).', seconds: 3.5 }], note: 'Abertura' },
    { id: 'regra_2', scene: 'cena_2', when: { type: 'start' }, then: [{ type: 'message', text: 'O salão das velas. Suba as escadas com Cima.', seconds: 3 }], note: '' },
    { id: 'regra_3', scene: 'cena_3', when: { type: 'start' }, then: [{ type: 'message', text: 'A cripta. Algo pesado se move no escuro...', seconds: 3 }], note: '' },
    { id: 'regra_tempo_inicio', scene: '', when: { type: 'start' }, then: [{ type: 'set', name: 'tempo', value: 300 }], note: 'Relógio da fase' },
    { id: 'regra_tempo', scene: '', when: { type: 'every', seconds: 1 }, then: [{ type: 'add', name: 'tempo', value: -1 }], note: 'Contagem' },
    { id: 'regra_tempo_fim', scene: '', when: { type: 'var', name: 'tempo', op: '<=', value: 0 }, then: [{ type: 'set', name: 'tempo', value: 300 }, { type: 'message', text: 'O tempo acabou!', seconds: 1.5 }, { type: 'damage', target: 'player', value: 99 }], note: 'Tempo esgotado' },
    { id: 'regra_4', scene: '', when: { type: 'destroyed', actor: 'ator_esqueleto' }, then: [{ type: 'add', name: 'pontos', value: 10 }, { type: 'effect', target: 'self', preset: 'dust', count: 14, color: '#e8e0c8' }], note: 'Esqueleto' },
    { id: 'regra_5', scene: '', when: { type: 'destroyed', actor: 'ator_armadura' }, then: [{ type: 'add', name: 'pontos', value: 25 }, { type: 'effect', target: 'self', preset: 'explosion', count: 16, color: '' }], note: 'Armadura' },
    { id: 'regra_6', scene: 'cena_3', when: { type: 'signal', signal: 'chefe' }, then: [{ type: 'cameraZoom', zoom: 1.15, seconds: 0.6 }, { type: 'dialog', speaker: 'Cavaleiro de pedra', text: 'Ninguém leva a relíquia desta cripta.|Erga o chicote, caçadora.', signal: '' }, { type: 'music', text: '176: D3 D4 D3 C4 D3 A#3 D3 A3 D3 D4 D3 C4 F4*2 E4*2' }], note: 'Chefe' },
    { id: 'regra_7', scene: 'cena_3', when: { type: 'destroyed', actor: 'ator_cavaleiro' }, then: [{ type: 'add', name: 'pontos', value: 100 }, { type: 'shake', seconds: 0.6 }, { type: 'flash', color: '#ffffff', seconds: 0.4 }, { type: 'spawn', actor: 'ator_reliquia', at: 'self', dx: 8, dy: 12, vx: 0, vy: 0 }, { type: 'cameraZoom', zoom: 1, seconds: 0.6 }, { type: 'stopMusic' }], note: 'Vitória' },
  ];
  return game;
}
