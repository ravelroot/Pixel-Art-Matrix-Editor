import test from 'node:test';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import { gameEngine } from '../../editor/static/editor/js/core/game/engine.js';
import { gameScript } from '../../editor/static/editor/js/core/game/script.js';
import { compileGame, checkGame } from '../../editor/static/editor/js/core/game/compile.js';
import { gameExtensions, runtimeScript, gameHtml } from '../../editor/static/editor/js/core/game/bundle.js';
import { gamePlayer } from '../../editor/static/editor/js/ui/game-player.js';
import { newGame, newRpgScene, newActor, normalizeGame, removeEverywhere, usedBy, serializeGame, parseGame, GAME_VERSION } from '../../editor/static/editor/js/core/game/project.js';
import { sampleRpgGame, sampleIsoGame } from '../../editor/static/editor/js/core/game/sample-rpg.js';
import { encodeGIF } from '../../editor/static/editor/js/core/gif.js';
import { hexToColor } from '../../editor/static/editor/js/core/colors.js';
import { detectMedia, decodeGIF, adaptMedia, quantize, chromaKey, resizeNearest, resizeArea, sliceSheet, opaqueBox, fitSize, estimateBytes } from '../../editor/static/editor/js/core/media.js';

const E = gameEngine();
const EXT = gameExtensions();
const STEP = E.STEP;
const press = (k) => ({ [k]: true, [k + 'Pressed']: true });

function boot(project, seed = 5, storage = null) {
  const game = E.createGame(compileGame(normalizeGame(JSON.parse(JSON.stringify(project)))), { seed, ext: { iso: EXT.iso, jrpg: EXT.jrpg, rpg: EXT.rpg }, script: gameScript(), storage });
  game.restart();
  return game;
}

function finishBattle(game, limit = 30000) {
  const w = game.world;
  let f = 0;
  for (; f < limit && w.battle; f++) game.step(f % 5 === 0 ? press('jump') : {}, STEP);
  return f;
}

test('the RPG sample has a valid party, troops, encounters and passes the checks', () => {
  const g = normalizeGame(sampleRpgGame());
  assert.deepEqual(checkGame(g), []);
  assert.deepEqual(g.rpg.party, ['ator_heroi', 'ator_maga', 'ator_ladino']);
  assert.ok(g.scenes.every((s) => s.view === 'rpg'));
  assert.ok(g.scenes[1].rpg.encounters[0].length && g.scenes[1].rpg.rate > 0);
  assert.deepEqual(checkGame(normalizeGame(sampleIsoGame())), []);
});

test('grid movement walks tile by tile, stops at walls and the party follows', () => {
  const game = boot(sampleRpgGame());
  const w = game.world;
  const P = w.player;
  assert.equal(w.rpg.followers.length, 2, 'two companions follow the leader');
  const x0 = P.x;
  for (let i = 0; i < 20; i++) game.step({ right: true, rightPressed: i === 0 }, STEP);
  for (let i = 0; i < 30; i++) game.step({}, STEP);
  assert.equal((P.x - x0) % 16, 0, 'grid steps land on tiles');
  assert.ok(P.x > x0);
  const before = P.y;
  for (let i = 0; i < 240; i++) game.step({ up: true }, STEP);
  assert.ok(P.y < before && P.y > 0, 'the trees on the border stop the hero');
  assert.ok(game.rpgState.steps > 3, 'steps are counted');
  const f = w.rpg.followers[0];
  assert.ok(Math.hypot(f.x - P.x, f.y - P.y) > 4, 'followers trail behind');
  assert.ok(f.ghost, 'followers never trigger collisions');
});

test('field menu: items heal, the shop sells, the inn restores and chests stay open', () => {
  const game = boot(sampleRpgGame());
  const w = game.world;
  const J = EXT.jrpg;
  const party = J.party(w);
  party[0].unit.hp = 10;
  game.step(press('menu'), STEP);
  assert.equal(w.rpg.menu.kind, 'field');
  game.step({}, STEP);
  game.step(press('jump'), STEP);
  assert.equal(w.rpg.menu.kind, 'items');
  game.step({}, STEP);
  game.step(press('jump'), STEP);
  assert.equal(w.rpg.menu.kind, 'who');
  game.step({}, STEP);
  game.step(press('jump'), STEP);
  assert.equal(w.rpg.menu.kind, 'msg');
  assert.equal(party[0].unit.hp, 60, 'a potion heals 50');
  assert.equal(game.rpgState.items.find((x) => x.item === 'pocao').count, 3);
  for (let i = 0; i < 12; i++) game.step(i === 10 ? press('jump') : {}, STEP);
  assert.equal(w.rpg.menu, null);
  const shop = w.entities.find((e) => e.behavior === 'shop');
  const P = w.player;
  P.x = shop.x;
  P.y = shop.y + 16;
  P.facing = [0, -1];
  game.step(press('action'), STEP);
  assert.equal(w.rpg.menu?.kind, 'shop');
  const gold = game.rpgState.gold;
  game.step({}, STEP);
  game.step(press('jump'), STEP);
  assert.equal(game.rpgState.gold, gold - 30, 'a potion costs 30');
  game.step({}, STEP);
  game.step(press('action'), STEP);
  assert.equal(w.rpg.menu, null);
  party[1].unit.hp = 1;
  party[1].unit.status = { poison: 3 };
  const inn = w.entities.find((e) => e.behavior === 'inn');
  P.x = inn.x;
  P.y = inn.y + 16;
  game.step({}, STEP);
  game.step(press('action'), STEP);
  assert.equal(w.rpg.menu?.kind, 'yesno');
  game.step({}, STEP);
  game.step(press('jump'), STEP);
  assert.equal(party[1].unit.hp, party[1].unit.maxHp, 'the inn restores the party');
  assert.deepEqual(party[1].unit.status, {});
  for (let i = 0; i < 12; i++) game.step(i === 10 ? press('jump') : {}, STEP);
  const chest = w.entities.find((e) => e.behavior === 'chest');
  P.x = chest.x;
  P.y = chest.y - 16;
  P.facing = [0, 1];
  const ethers = game.rpgState.items.find((x) => x.item === 'eter')?.count || 0;
  const g0 = game.rpgState.gold;
  game.step(press('action'), STEP);
  assert.ok(chest.used);
  assert.equal(game.rpgState.items.find((x) => x.item === 'eter').count, ethers + 2);
  assert.equal(game.rpgState.gold, g0 + 50);
  game.load(w.scene.id);
  assert.ok(game.world.entities.find((e) => e.behavior === 'chest').used, 'opened chests stay open');
});

test('random encounters start ATB battles that give experience, gold and level ups', () => {
  const project = sampleRpgGame();
  project.start = 'cena_campo';
  project.rpg.battle.system = 'atb';
  const game = boot(project, 11);
  const w = game.world;
  w.graceT = 0;
  let f = 0;
  for (; f < 3000 && !w.battle; f++) game.step({ right: true }, STEP);
  assert.ok(w.battle, 'walking on the field triggers an encounter');
  assert.equal(w.battle.style, 'seamless', 'the field uses Chrono Trigger style battles');
  for (const p of w.battle.party) Object.assign(p.unit, { atk: 99, spd: 30 });
  const gold = game.rpgState.gold;
  finishBattle(game);
  assert.equal(w.battle, null);
  assert.ok(game.rpgState.gold > gold);
  assert.ok(game.rpgState.members.every((m) => m.snap && m.snap.exp > 0));
});

test('turn based battles, combo techs, fleeing and defeat', () => {
  const project = sampleRpgGame();
  project.rpg.battle.system = 'turn';
  const game = boot(project, 3);
  const w = game.world;
  assert.ok(EXT.jrpg.startBattle(w, 'tropa_goblins', null));
  const b = w.battle;
  assert.equal(b.system, 'turn');
  for (let i = 0; i < 80 && !b.menu; i++) game.step({}, STEP);
  assert.ok(b.menu && b.menu.kind === 'cmd', 'a party member is asked for a command');
  const hero = b.party.find((p) => p.id === 'ator_heroi');
  const combo = EXT.jrpg.techList(b, hero).find((t) => t.skill.combo);
  assert.ok(combo && !combo.off, 'Arin and Lúmen share the fire sword tech');
  for (const p of b.party) p.unit.spd = 1;
  for (const e of b.enemies) Object.assign(e.unit, { spd: 50, atk: 400 });
  finishBattle(game);
  assert.equal(game.status, 'lost', 'losing every member ends the game');

  const g2 = boot(sampleRpgGame(), 4);
  EXT.jrpg.startBattle(g2.world, 'tropa_gosmas', null);
  const b2 = g2.world.battle;
  for (const p of b2.party) p.unit.spd = 80;
  for (let i = 0; i < 300 && !b2.menu; i++) g2.step({}, STEP);
  b2.menu.index = EXT.jrpg.commands(b2, b2.menu.who).findIndex((c) => c.id === 'flee');
  g2.step(press('jump'), STEP);
  for (let i = 0; i < 400 && g2.world.battle; i++) g2.step({}, STEP);
  if (g2.world.battle) {
    for (let k = 0; k < 20 && g2.world.battle; k++) {
      for (let i = 0; i < 300 && g2.world.battle && !g2.world.battle.menu; i++) g2.step({}, STEP);
      if (!g2.world.battle) break;
      g2.world.battle.menu.index = EXT.jrpg.commands(g2.world.battle, g2.world.battle.menu.who).findIndex((c) => c.id === 'flee');
      g2.step(press('jump'), STEP);
      for (let i = 0; i < 200 && g2.world.battle; i++) g2.step({}, STEP);
    }
  }
  assert.equal(g2.world.battle, null, 'the party escapes');
  assert.equal(g2.status, 'playing');
});

test('visible foes start battles and vanish after defeat; save and load keep the party', () => {
  const project = sampleRpgGame();
  project.start = 'cena_campo';
  project.scenes[1].rpg.rate = 0;
  const store = new Map();
  const storage = { get: (k) => (store.has(k) ? store.get(k) : null), set: (k, v) => store.set(k, v), remove: (k) => store.delete(k) };
  const game = boot(project, 2, storage);
  const w = game.world;
  w.graceT = 0;
  const foe = w.entities.find((e) => e.behavior === 'foe');
  w.player.x = foe.x;
  w.player.y = foe.y;
  game.step({}, STEP);
  assert.ok(w.battle && w.battle.foe === foe);
  for (const p of w.battle.party) Object.assign(p.unit, { atk: 99, spd: 40 });
  finishBattle(game);
  assert.ok(foe.dead);
  game.rpgState.gold = 777;
  EXT.jrpg.party(w)[0].unit.hp = 13;
  game.exec('game_save(1)');
  game.rpgState.gold = 0;
  game.exec('game_load(1)');
  assert.equal(game.rpgState.gold, 777);
  assert.equal(EXT.jrpg.party(game.world)[0].unit.hp, 13);
  assert.ok(!game.world.entities.some((e) => e.behavior === 'foe'), 'beaten foes stay beaten after loading');
});

test('rules and scripts drive the party, items, gold and battles', () => {
  const game = boot(sampleRpgGame());
  const w = game.world;
  assert.equal(game.exec('party_size()').value, 3);
  game.exec('gold_add(40)');
  assert.equal(game.exec('gold()').value, 100);
  game.exec('item_add("Éter", 2)');
  assert.equal(game.exec('item_count("eter")').value, 2);
  game.exec('party_remove("Vento")');
  assert.equal(game.exec('party_size()').value, 2);
  assert.equal(w.rpg.followers.length, 1);
  game.exec('member_set(0, "hp", 5)');
  assert.equal(game.exec('member_get(0, "hp")').value, 5);
  game.exec('party_heal()');
  assert.equal(game.exec('member_get(0, "hp")').value, 60);
  game.exec('exp_add(500)');
  assert.ok(game.exec('member_get(0, "level")').value > 1);
  assert.equal(game.exec('battle_start("Gosmas")').value, true);
  assert.equal(game.exec('battle_active()').value, true);
  game.exec('battle_end("won")');
  assert.equal(w.battle, null);
});

test('removing actors cleans the party and troops; cutscenes play and can be skipped', () => {
  const g = normalizeGame(sampleRpgGame());
  assert.ok(usedBy(g, 'actor', 'ator_gosma').some((x) => x.includes('tropa')));
  removeEverywhere(g, 'actor', 'ator_gosma');
  assert.ok(g.rpg.troops.every((t) => !t.members.includes('ator_gosma')));
  removeEverywhere(g, 'actor', 'ator_maga');
  assert.ok(!g.rpg.party.includes('ator_maga'));
  const project = sampleRpgGame();
  project.rules.push({ id: 'r_video', scene: 'cena_vila', when: { type: 'start' }, then: [{ type: 'cutscene', sprite: 'sp_cristal_rpg', text: 'Era uma vez' }, { type: 'set', name: 'pontos', value: 7 }] });
  const game = boot(project);
  assert.ok(game.world.cutscene, 'the cutscene starts with the scene');
  assert.equal(game.vars.pontos, 0, 'actions after it wait');
  for (let i = 0; i < 30; i++) game.step({}, STEP);
  game.step(press('jump'), STEP);
  assert.equal(game.world.cutscene, null);
  assert.equal(game.vars.pontos, 7, 'and run when it ends');
});

test('the exported game bundles the isometric and RPG runtimes only when a scene uses them', async () => {
  const data = compileGame(normalizeGame(sampleIsoGame()));
  const player = gamePlayer;
  const script = runtimeScript(data, player);
  assert.doesNotThrow(() => new Script(script));
  for (const name of ['isoEngine', 'jrpgEngine', 'rpgCore', 'isoRenderer', 'rpgRenderer']) assert.ok(script.includes(`const ${name} =`), `${name} is in the export`);
  const html = await gameHtml(data, player);
  assert.match(html, /Content-Security-Policy/);
  const side = runtimeScript(compileGame(normalizeGame(newGame('Só plataforma'))), player);
  assert.doesNotThrow(() => new Script(side));
  for (const name of ['isoEngine', 'jrpgEngine', 'rpgCore', 'isoRenderer', 'rpgRenderer']) assert.ok(!side.includes(`const ${name} =`), `${name} stays out of a side-view game`);
  assert.ok(side.length < script.length - 100000);
  assert.ok(!/<\/script>[\s\S]*<\/script>[\s\S]*<\/script>/.test(html.replace(/<script>[\s\S]*<\/script>/, '')));
});

test('media detection recognises images, animations, videos and project files by content', () => {
  const sig = (...bytes) => new Uint8Array([...bytes, ...new Array(32).fill(0)]);
  const text = (s) => new TextEncoder().encode(s);
  assert.equal(detectMedia(sig(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10), 'x.png').format, 'png');
  assert.equal(detectMedia(sig(0xff, 0xd8, 0xff, 0xe0), 'x.bin').format, 'jpeg');
  assert.equal(detectMedia(text('GIF89a......'), 'x').format, 'gif');
  assert.equal(detectMedia(text('RIFF....WEBPVP8 ........'), 'x').format, 'webp');
  assert.equal(detectMedia(text('RIFF....AVI LIST'), 'x').kind, 'video');
  assert.equal(detectMedia(text('....ftypisom....'), 'clip.mp4').format, 'mp4');
  assert.equal(detectMedia(text('....ftypqt  ....'), 'clip.mov').format, 'mov');
  assert.equal(detectMedia(text('....ftypavif....'), 'x').kind, 'image');
  assert.equal(detectMedia(sig(0x1a, 0x45, 0xdf, 0xa3), 'clip.webm').format, 'webm');
  assert.equal(detectMedia(text('OggS....'), 'x').kind, 'video');
  assert.equal(detectMedia(sig(0, 0, 0, 0, 0xe0, 0xa5), 'x.ase').kind, 'aseprite');
  assert.equal(detectMedia(text('<?xml version="1.0"?><svg></svg>'), 'x').format, 'svg');
  assert.equal(detectMedia(text('{"format":"crivo-jogo","version":2}'), 'x').kind, 'game');
  assert.equal(detectMedia(text('{"version":3,"width":8}'), 'x').kind, 'crivo');
  assert.equal(detectMedia(text('MZ......'), 'virus.exe').kind, 'unknown');
  assert.equal(detectMedia(text('GIF89a'), 'foto.png').format, 'gif', 'content wins over the file name');
});

test('GIF decoding, transparency and the adaptation pipeline', () => {
  const w = 16;
  const h = 10;
  const red = hexToColor('#ff0000');
  const green = hexToColor('#00ff00');
  const frames = [0, 1, 2, 3].map((k) => {
    const p = new Uint32Array(w * h).fill(green);
    for (let y = 2; y < 6; y++) for (let x = 2 + k; x < 6 + k; x++) p[y * w + x] = red;
    if (k === 3) p[0] = 0;
    return p;
  });
  const bytes = encodeGIF(frames, w, h, { delays: [50, 60, 70, 80] });
  const gif = decodeGIF(bytes);
  assert.equal(gif.frames.length, 4);
  assert.deepEqual(gif.frames.map((f) => f.delay), [50, 60, 70, 80]);
  gif.frames.forEach((f, k) => assert.deepEqual([...f.pixels], [...frames[k]], `frame ${k} decodes exactly`));
  const out = adaptMedia(gif, { key: 'auto', trim: true });
  assert.equal(out.width, 7, 'green screen removed and trimmed to the moving square');
  assert.equal(out.height, 4);
  const half = adaptMedia(gif, { every: 2 });
  assert.equal(half.frames.length, 2);
  assert.equal(half.frames[0].delay, 100);
  const small = adaptMedia(gif, { maxW: 8, maxH: 8 });
  assert.deepEqual([small.width, small.height], [8, 5]);
  const slow = adaptMedia(gif, { speed: 0.5 });
  assert.equal(slow.frames[0].delay, 100);
  assert.throws(() => decodeGIF(new Uint8Array([1, 2, 3])));
  const hostile = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 4, 0, 4, 0, 0, 0, 0, 0x2c, 0, 0, 0, 0, 0xff, 0xff, 0xff, 0xff, 0, 2, 1, 0, 0, 0x3b]);
  assert.throws(() => decodeGIF(hostile), /tamanho inválido/);
  assert.ok(estimateBytes(out) > 0);
});

test('resizing, color reduction, chroma key and sprite sheet slicing', () => {
  const px = new Uint32Array(16).map((_, i) => hexToColor(['#000000', '#ffffff', '#ff0000', '#0000ff'][i % 4]));
  assert.equal(resizeNearest(px, 4, 4, 8, 8).length, 64);
  assert.equal(resizeArea(px, 4, 4, 2, 2).length, 4);
  const q = quantize([px], 2);
  assert.equal(new Set(q.frames[0]).size <= 2, true);
  assert.equal(q.palette.length, 2);
  const keyed = chromaKey(px, hexToColor('#ffffff'), 10);
  assert.equal(keyed.filter((c) => c === 0).length, 4);
  const sheet = new Uint32Array(8 * 4).fill(hexToColor('#123456'));
  assert.equal(sliceSheet(sheet, 8, 4, 4, 4).length, 2);
  assert.deepEqual(opaqueBox([new Uint32Array(9).map((_, i) => (i === 4 ? 0xff0000ff : 0))], 3, 3), { x: 1, y: 1, w: 1, h: 1 });
  assert.deepEqual(fitSize(320, 240, 160, 160), { width: 160, height: 120 });
  assert.deepEqual(fitSize(10, 10, 100, 100), { width: 10, height: 10 });
  assert.throws(() => adaptMedia({ width: 2048, height: 2048, frames: Array.from({ length: 20 }, () => ({ pixels: new Uint32Array(1), delay: 100 })) }, {}), /Grande demais/);
});

test('RPG scenes validate regions, encounters and the battle backdrop', () => {
  const g = newGame('x');
  const sc = newRpgScene('Mapa', 4, 3);
  sc.rpg.regions = [1, 9, -1, 'x', 3];
  sc.rpg.encounters = [['t1', 'fake'], 'oops'];
  sc.rpg.battleBack = 'nope';
  sc.rpg.move = 'teleport';
  g.actors = [{ ...newActor('Slime', '', 'unit'), id: 'slime' }];
  g.rpg.troops = [{ id: 't1', name: 'T', members: ['slime'] }];
  g.scenes = [sc];
  g.start = sc.id;
  const n = normalizeGame(JSON.parse(JSON.stringify(g)));
  const r = n.scenes[0].rpg;
  assert.deepEqual(r.regions.slice(0, 5), [1, 8, 0, 0, 3]);
  assert.equal(r.regions.length, 12);
  assert.deepEqual(r.encounters[0], ['t1']);
  assert.deepEqual(r.encounters[1], []);
  assert.equal(r.encounters.length, 9);
  assert.equal(r.battleBack, '');
  assert.equal(r.move, 'free');
});

test('version 3 files keep the isometric and RPG data; version 2 files still open and newer ones are refused', () => {
  const iso = sampleIsoGame();
  const back = parseGame(serializeGame(normalizeGame(iso)));
  assert.equal(GAME_VERSION, 3);
  assert.equal(JSON.parse(serializeGame(back)).version, 3);
  const scene = back.scenes.find((s) => s.view === 'iso');
  assert.ok(scene.iso.heights.some((h) => h > 1));
  assert.ok(back.rpg.skills.length >= 10);
  const old = { format: 'crivo-jogo', version: 2, name: 'Antigo', scenes: [{ id: 'cena_1', name: 'Fase', cols: 4, rows: 3 }], start: 'cena_1' };
  const opened = normalizeGame(old);
  assert.equal(opened.scenes[0].view ?? 'side', 'side');
  assert.equal(opened.scenes[0].iso, undefined);
  assert.throws(() => normalizeGame({ ...old, version: 4 }), /mais novo/);
});

test('the isometric and RPG example files open and pass the checks', async () => {
  const { readFileSync } = await import('node:fs');
  for (const name of ['colina', 'aurora']) {
    const game = parseGame(readFileSync(new URL(`../../examples/${name}.crivojogo`, import.meta.url), 'utf8'));
    assert.deepEqual(checkGame(game), []);
    assert.ok(game.scenes.some((s) => s.view === (name === 'colina' ? 'iso' : 'rpg')));
  }
});
