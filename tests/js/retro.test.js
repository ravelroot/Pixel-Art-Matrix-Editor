import test from 'node:test';
import assert from 'node:assert/strict';
import { retroFilter } from '../../editor/static/editor/js/core/game/retro.js';
import { compileGame } from '../../editor/static/editor/js/core/game/compile.js';
import { runtimeScript } from '../../editor/static/editor/js/core/game/bundle.js';
import { gamePlayer } from '../../editor/static/editor/js/ui/game-player.js';
import { newGame, newRpgScene, newIsoScene, newScene, normalizeGame } from '../../editor/static/editor/js/core/game/project.js';
import { graphicBits, wobbleLevel } from '../../editor/static/editor/js/core/game/rpg-data.js';

const R = retroFilter();
const rgb = (c) => [c & 255, (c >> 8) & 255, (c >> 16) & 255];
const px = (list) => new Uint32Array(list.map(([r, g, b]) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0));
const NES = new Set(R.NES.map((c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255].join(',')));

test('8 bits maps every pixel to the NES palette in 2×2 blocks', () => {
  const W = 4;
  const H = 2;
  const out = R.process(px([[200, 30, 40], [10, 220, 60], [90, 90, 250], [255, 255, 255], [0, 0, 0], [128, 128, 128], [33, 66, 99], [240, 200, 10]]), W, H, 8);
  for (const c of out) assert.ok(NES.has(rgb(c).join(',')), rgb(c).join(','));
  assert.equal(out[0], out[1]);
  assert.equal(out[0], out[4]);
  assert.equal(out[0], out[5]);
  assert.equal(out[2], out[7]);
  assert.deepEqual(rgb(R.toNes(0xff000000)), [0, 0, 0]);
});

test('16 bits keeps 5 bits per channel, 32 bits dithers and 64 bits softens', () => {
  const flat = () => px(Array.from({ length: 16 }, () => [101, 150, 203]));
  const s16 = R.process(flat(), 4, 4, 16);
  for (const c of s16) for (const v of rgb(c)) assert.equal(v & 7, v >> 5, 'the low bits repeat the high bits, as in 15-bit color');
  assert.equal(new Set(s16).size, 1);
  const s32 = R.process(flat(), 4, 4, 32);
  assert.ok(new Set(s32).size > 1, 'ordered dithering spreads a flat color over neighbouring levels');
  const edge = px([[0, 0, 0], [255, 255, 255], [0, 0, 0], [255, 255, 255]]);
  const s64 = R.process(edge, 2, 2, 64);
  assert.ok(rgb(s64[0])[0] > 0 && rgb(s64[0])[0] < 255, 'hard edges are blended');
  const same = px([[12, 34, 56]]);
  assert.deepEqual(R.process(same.slice(), 1, 1, 0), same, 'original leaves the frame alone');
});

test('the scene setting wins over the game setting and bad values fall back', () => {
  assert.equal(R.bitsFor({ bits: 16 }, { iso: { bits: null } }), 16);
  assert.equal(R.bitsFor({ bits: 16 }, { rpg: { bits: 64 } }), 64);
  assert.equal(R.bitsFor({ bits: 16 }, { rpg: { bits: 0 } }), 0);
  assert.equal(R.bitsFor({ bits: 12 }, {}), 0);
  assert.equal(graphicBits('32'), 32);
  assert.equal(graphicBits('7', null), null);
  const g = newGame('Bits');
  const iso = newIsoScene('Iso', 4, 4, 'explore');
  iso.iso.bits = '8';
  const rpg = newRpgScene('Rpg', 4, 4);
  rpg.rpg.bits = 99;
  g.scenes = [iso, rpg];
  g.start = iso.id;
  g.bits = '32';
  const n = normalizeGame(JSON.parse(JSON.stringify({ ...g })));
  assert.equal(n.bits, 32);
  assert.equal(n.scenes[0].iso.bits, 8);
  assert.equal(n.scenes[1].rpg.bits, null);
  const data = compileGame(n);
  assert.equal(data.bits, 32);
  assert.equal(data.scenes[0].iso.bits, 8);
  const script = runtimeScript(data, gamePlayer);
  assert.ok(script.includes('const retroFilter ='), 'the exported game carries the filter');
  assert.ok(!runtimeScript(compileGame(normalizeGame(newGame('Lateral'))), gamePlayer).includes('const retroFilter ='));
});

test('the wobble mesh covers the screen, follows the world and jitters more when the camera moves', () => {
  const W = 768;
  const H = 672;
  const still = R.mesh(W, H, 2, { camX: 100, camY: 40, z: 3, t: 1, motion: 0 });
  const xs = [];
  const ys = [];
  for (let k = 0; k < still.dst.length; k += 2) {
    xs.push(still.dst[k]);
    ys.push(still.dst[k + 1]);
  }
  assert.ok(Math.min(...xs) <= 0 && Math.max(...xs) >= W, 'no gaps on the sides');
  assert.ok(Math.min(...ys) <= 0 && Math.max(...ys) >= H, 'no gaps on top or bottom');
  assert.ok([...still.dst].every((v) => Number.isInteger(v / 3)), 'vertices snap to the game pixel grid');
  assert.deepEqual(R.mesh(W, H, 2, { camX: 100, camY: 40, z: 3, t: 1 }).dst, R.mesh(W, H, 2, { camX: 100, camY: 40, z: 3, t: 1 }).dst, 'the same frame gives the same mesh');
  const moved = R.mesh(W, H, 2, { camX: 101, camY: 40, z: 3, t: 1 });
  assert.equal(moved.src[0], still.src[0] - 3, 'the grid scrolls with the camera');
  const spread = (m) => {
    let sum = 0;
    for (let k = 0; k < m.src.length; k++) sum += Math.abs(m.dst[k] - m.src[k]);
    return sum / m.src.length;
  };
  assert.ok(spread(R.mesh(W, H, 3, { camX: 100, camY: 40, z: 3, t: 1, motion: 1.5 })) > spread(R.mesh(W, H, 3, { camX: 100, camY: 40, z: 3, t: 1, motion: 0 })));
  assert.equal(R.mesh(W, H, 0, {}), null);
  const m = R.affine([0, 0, 10, 0, 0, 10], [5, 5, 25, 7, 3, 15]);
  const map = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  assert.deepEqual(map(10, 0).map((v) => Math.round(v * 1000) / 1000), [25, 7]);
  assert.deepEqual(map(0, 10).map((v) => Math.round(v * 1000) / 1000), [3, 15]);
});

test('wobble is set per game or per scene, survives loading and ships only when used', () => {
  assert.equal(wobbleLevel('3', 0), 3);
  assert.equal(wobbleLevel(9, 0), 0);
  assert.equal(wobbleLevel('', null), null);
  const game = newGame('Tremido');
  const side = newScene('Fase', 8, 4);
  game.scenes.push(side);
  game.wobble = 2;
  side.wobble = 'x';
  const n = normalizeGame(JSON.parse(JSON.stringify(game)));
  assert.equal(n.wobble, 2);
  assert.equal(n.scenes.at(-1).wobble, null);
  assert.equal(R.wobbleFor(n, n.scenes.at(-1)), 2);
  assert.equal(R.wobbleFor(n, { wobble: 0 }), 0, 'a scene can turn it off');
  assert.equal(R.wobbleFor({ wobble: 0 }, { wobble: 3 }), 3);
  const data = compileGame(n);
  assert.equal(data.wobble, 2);
  const script = runtimeScript(data, gamePlayer);
  assert.ok(script.includes('const retroFilter ='), 'a side game with wobble carries the filter');
  assert.ok(script.includes('retro: retroFilter()'));
  const plain = runtimeScript(compileGame(normalizeGame(newGame('Liso'))), gamePlayer);
  assert.ok(!plain.includes('const retroFilter ='), 'and a game without it stays small');
});
