import test from 'node:test';
import assert from 'node:assert/strict';
import { gameEngine } from '../../editor/static/editor/js/core/game/engine.js';
import { isoEngine } from '../../editor/static/editor/js/core/game/iso.js';
import { rpgCore } from '../../editor/static/editor/js/core/game/rpg.js';
import { jrpgEngine } from '../../editor/static/editor/js/core/game/jrpg.js';
import { gameScript } from '../../editor/static/editor/js/core/game/script.js';
import { compileGame, checkGame } from '../../editor/static/editor/js/core/game/compile.js';
import { newGame, newIsoScene, newActor, normalizeGame, resizeScene } from '../../editor/static/editor/js/core/game/project.js';
import { sampleIsoGame } from '../../editor/static/editor/js/core/game/sample-rpg.js';
import { generateTerrain, autoRamps, brushCells, floodCells, smoothHeights } from '../../editor/static/editor/js/core/game/iso-gen.js';
import { PixelDocument } from '../../editor/static/editor/js/core/document.js';
import { serialize } from '../../editor/static/editor/js/core/format.js';

const E = gameEngine();
const ISO = isoEngine();
const RPG = rpgCore();
const EXT = { iso: ISO, rpg: RPG, jrpg: jrpgEngine() };
const STEP = E.STEP;
const press = (k) => ({ [k]: true, [k + 'Pressed']: true });

function box(w, h) {
  const doc = new PixelDocument(w, h, { name: 'b' });
  doc.cell(doc.frames[0].id, doc.layers[0].id).fill(0xff0000ff);
  return serialize(doc);
}

function unit(id, props) {
  const a = newActor(id, 'sp', 'unit');
  a.id = id;
  a.props = { ...a.props, ...props };
  return a;
}

function tactics({ heights = null, entities, actors, victory = 'all', iso = {} } = {}) {
  const g = newGame('Tática');
  g.sprites = [{ id: 'sp', name: 'sp', data: box(8, 16) }];
  g.actors = actors;
  const sc = newIsoScene('Batalha', 8, 8, 'tactics');
  sc.id = 'b1';
  if (heights) heights(sc.iso.heights, 8);
  Object.assign(sc.iso, iso, { victory });
  sc.entities = entities.map(([actor, c, r, face = 2], i) => ({ id: `e${i}`, actor, x: c * 16, y: r * 16, flip: false, face }));
  g.scenes = [sc];
  g.start = 'b1';
  return normalizeGame(JSON.parse(JSON.stringify(g)));
}

function boot(project, seed = 3) {
  const game = E.createGame(compileGame(project), { seed, ext: EXT, script: gameScript() });
  game.restart();
  return game;
}

function playBattle(game, limit = 30000) {
  const w = game.world;
  let f = 0;
  for (; f < limit && !w.iso.battle?.result; f++) {
    const b = w.iso.battle;
    let input = {};
    if (b && b.active && b.active.unit.team === 'player') {
      const me = b.active;
      const foes = w.entities.filter((e) => e.unit?.team === 'enemy' && !e.unit.ko);
      const near = foes.find((x) => Math.abs(x.c - me.c) + Math.abs(x.r - me.r) === 1);
      if (b.phase === 'menu') {
        const want = !b.moved && !near ? 0 : !b.acted && near ? 1 : 2;
        input = b.menu.index !== want ? press('down') : press('jump');
      } else if (b.phase === 'move') {
        let best = null;
        for (const v of b.reach.values()) for (const t of foes) {
          const d = Math.abs(v.c - t.c) + Math.abs(v.r - t.r);
          const free = !w.entities.some((o) => o.unit && !o.unit.ko && o !== me && o.c === v.c && o.r === v.r);
          if (d === 1 && free && (!best || v.cost < best.cost)) best = v;
        }
        if (!best) {
          input = press('action');
          b.moved = true;
        } else {
          b.cursor = { c: best.c, r: best.r };
          input = f % 2 ? press('jump') : {};
        }
      } else if (b.phase === 'skills') {
        b.skillIndex = 0;
        input = press('jump');
      } else if (b.phase === 'target') {
        const t = foes.find((x) => b.targets.has(`${x.c},${x.r}`));
        if (t) {
          b.cursor = { c: t.c, r: t.r };
          input = f % 2 ? press('jump') : {};
        } else input = press('action');
      } else if (b.phase === 'facing') input = press('jump');
    }
    game.step(input, STEP);
  }
  return f;
}

test('rotation, projection and picking agree for every camera angle', () => {
  const sc = newIsoScene('x', 6, 4);
  sc.iso.heights = sc.iso.heights.map(() => 2);
  const map = ISO.makeMap(sc.iso, 6, 4, null);
  for (let rot = 0; rot < 4; rot++) {
    for (const [gx, gy] of [
      [0.5, 0.5],
      [5.5, 3.5],
      [2.25, 1.75],
    ]) {
      const [u, v] = ISO.rotate(map, gx, gy, rot);
      const [x, y] = ISO.unrotate(map, u, v, rot);
      assert.ok(Math.abs(x - gx) < 1e-9 && Math.abs(y - gy) < 1e-9, `rotation ${rot} round-trips`);
    }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const p = ISO.project(map, c + 0.5, r + 0.5, ISO.cellTop(map, c, r), rot);
      assert.deepEqual(ISO.pick(map, rot, p.x, p.y), { c, r }, `the top of cell ${c},${r} is picked at rotation ${rot}`);
    }
  }
  map.h[ISO.idx(map, 3, 3)] = 9;
  const behind = ISO.project(map, 2.5, 2.5, ISO.cellTop(map, 2, 2), 0);
  assert.deepEqual(ISO.pick(map, 0, behind.x, behind.y + map.tileH / 2 + 2), { c: 3, r: 3 }, 'a tall cell in front hides the one behind');
  const [dx, dy] = ISO.unrotateDir(...ISO.rotateDir(1, 0, 3), 3);
  assert.deepEqual([Math.round(dx), Math.round(dy)], [1, 0]);
});

test('movement range respects move points, jump height, terrain cost and enemies', () => {
  const sc = newIsoScene('x', 7, 7);
  const map = ISO.makeMap(sc.iso, 7, 7, normalizeGame(newGame()).rpg.terrains);
  map.h[3 * 7 + 4] = 6;
  map.t[3 * 7 + 2] = 4;
  const me = { c: 3, r: 3, unit: { move: 3, leap: 2, team: 'player' } };
  const foe = { c: 3, r: 2, unit: { team: 'enemy', ko: false } };
  const pal = { c: 3, r: 4, unit: { team: 'player', ko: false } };
  const reach = ISO.reach(map, me, [me, foe, pal]);
  assert.ok(!reach.has('4,3'), 'a wall 5 levels up is not climbable with jump 2');
  assert.ok(!reach.has('3,2'), 'an enemy blocks its cell');
  assert.ok(reach.has('3,5'), 'allies can be walked through');
  assert.equal(reach.get('2,3').cost, 3, 'water costs 3 move points');
  assert.ok(!reach.has('1,3'), 'water spends the movement');
  const path = ISO.pathTo(reach, 3, 6);
  assert.deepEqual(path[0], [3, 3]);
  assert.deepEqual(path[path.length - 1], [3, 6]);
});

test('ranges, areas, facing and line of sight follow tactics rules', () => {
  const sc = newIsoScene('x', 9, 9);
  const map = ISO.makeMap(sc.iso, 9, 9, null);
  const bow = { kind: 'physical', target: 'enemy', rangeMin: 2, rangeMax: 4, area: 0, shape: 'single', vertical: 3 };
  const open = ISO.rangeCells(map, { c: 4, r: 4 }, bow);
  assert.ok(open.some((x) => x.c === 4 && x.r === 0), 'four cells away is in range');
  assert.ok(!open.some((x) => x.c === 4 && x.r === 3), 'minimum range excludes adjacent cells');
  map.h[2 * 9 + 4] = 9;
  const blocked = ISO.rangeCells(map, { c: 4, r: 4 }, bow);
  assert.ok(!blocked.some((x) => x.c === 4 && x.r === 0), 'a tall wall blocks the arrow');
  const diamond = ISO.areaCells(map, { c: 4, r: 4 }, { c: 6, r: 6 }, { shape: 'diamond', area: 1, vertical: 3, rangeMax: 3 });
  assert.equal(diamond.length, 5);
  const cross = ISO.areaCells(map, { c: 4, r: 4 }, { c: 6, r: 6 }, { shape: 'cross', area: 2, vertical: 3, rangeMax: 3 });
  assert.equal(cross.length, 9);
  const line = ISO.areaCells(map, { c: 1, r: 1 }, { c: 3, r: 1 }, { shape: 'line', rangeMax: 3 });
  assert.deepEqual(line.map((x) => x.c), [2, 3, 4]);
  assert.equal(ISO.relation({ c: 4, r: 5 }, { c: 4, r: 4, face: 2 }), 'front');
  assert.equal(ISO.relation({ c: 4, r: 3 }, { c: 4, r: 4, face: 2 }), 'back');
  assert.equal(ISO.relation({ c: 5, r: 4 }, { c: 4, r: 4, face: 2 }), 'side');
});

test('damage, hit chance, statuses, CT order and experience in the RPG core', () => {
  const rpg = normalizeGame(newGame()).rpg;
  const a = RPG.makeUnit({ id: 'a', name: 'A', props: { atk: 14, def: 5, mag: 10, hp: 40, spd: 10, crit: 0, skills: 'Fogo, Cura' } }, rpg, { team: 'player' });
  const b = RPG.makeUnit({ id: 'b', name: 'B', props: { atk: 8, def: 6, hp: 30, spd: 5, evade: 10, weak: 'fogo' } }, rpg, { team: 'enemy' });
  assert.equal(a.skills[0].id, 'atacar', 'every unit can attack');
  const hit = RPG.findSkill(rpg, 'atacar');
  const front = RPG.estimate(a, b, hit, { facing: 'front' });
  const back = RPG.estimate(a, b, hit, { facing: 'back' });
  const high = RPG.estimate(a, b, hit, { facing: 'front', height: 2 });
  assert.ok(back.amount > front.amount && back.hit > front.hit, 'attacking from behind hits more and harder');
  assert.ok(high.amount > front.amount, 'height adds damage');
  const fire = RPG.findSkill(rpg, 'Fogo');
  const plain = RPG.estimate(a, { ...b, weak: [] }, fire, {});
  assert.ok(RPG.estimate(a, b, fire, {}).amount >= plain.amount * 1.9, 'weakness doubles damage');
  const sleep = RPG.findSkill(rpg, 'sono');
  b.status = {};
  RPG.addStatus(b, 'sleep', 2);
  assert.equal(RPG.startTurn(b).skip, true, 'sleeping units lose the turn');
  RPG.addStatus(b, 'poison', 3);
  const before = b.hp;
  RPG.startTurn(b);
  assert.ok(b.hp < before, 'poison hurts at turn start');
  assert.ok(sleep);
  const fast = { ...a, status: {}, ko: false, ct: 0, spd: 12 };
  const slow = { ...b, status: {}, ko: false, ct: 0, spd: 4 };
  const order = RPG.predict([fast, slow], 6);
  assert.ok(order.filter((u) => u === fast).length > order.filter((u) => u === slow).length, 'faster units act more often');
  const lv = RPG.makeUnit({ id: 'c', props: { hp: 30, atk: 10 } }, rpg);
  const ups = RPG.gainExp(lv, RPG.expToNext(1) + RPG.expToNext(2));
  assert.equal(ups.length, 2);
  assert.equal(lv.level, 3);
  assert.ok(lv.maxHp > 30 && lv.atk > 10);
  const killer = RPG.scoreOption(a, hit, [{ ...b, hp: 1, ko: false, status: {} }], null);
  const tickle = RPG.scoreOption(a, hit, [{ ...b, hp: 999, maxHp: 999, ko: false, status: {} }], null);
  assert.ok(killer > tickle - 10, 'the AI values finishing blows');
});

test('a tactical battle runs from intro to victory with player input and enemy AI', () => {
  const game = boot(
    tactics({
      actors: [unit('hero', { team: 'player', hp: 60, atk: 30, move: 6, leap: 4, spd: 12 }), unit('slime', { team: 'enemy', hp: 25, atk: 5, spd: 6, exp: 30, gold: 15, drop: 'Poção' })],
      entities: [
        ['hero', 1, 1, 1],
        ['slime', 5, 5, 3],
      ],
    }),
  );
  const w = game.world;
  assert.ok(w.iso && w.iso.mode === 'tactics');
  const frames = playBattle(game);
  assert.equal(w.iso.battle.result, 'won');
  assert.ok(frames < 30000);
  const hero = w.entities.find((e) => e.actor.id === 'hero');
  assert.equal(hero.unit.level, 2, 'experience from the fallen enemy levels up the hero');
  assert.equal(game.rpgState.gold, 15);
  assert.ok(game.rpgState.items.some((x) => x.item === 'pocao' && x.count >= 4), 'drops go to the bag');
  for (let i = 0; i < 200; i++) game.step(i % 10 ? {} : press('jump'), STEP);
  assert.equal(game.status, 'won', 'the last battle wins the game');
});

test('enemies win when the party falls and leader victory ends the fight early', () => {
  const lost = boot(
    tactics({
      actors: [unit('hero', { team: 'player', hp: 5, atk: 1, def: 0, move: 1, spd: 1 }), unit('ogre', { team: 'enemy', hp: 300, atk: 40, move: 6, leap: 6, spd: 20 })],
      entities: [
        ['hero', 1, 1],
        ['ogre', 5, 5],
      ],
    }),
  );
  for (let f = 0; f < 20000 && !lost.world.iso.battle?.result; f++) {
    const b = lost.world.iso.battle;
    const mine = b?.active?.unit.team === 'player';
    lost.step(mine ? (b.phase === 'menu' ? (b.menu.index === 2 ? press('jump') : press('down')) : press('jump')) : {}, STEP);
  }
  assert.equal(lost.world.iso.battle.result, 'lost');
  const lead = tactics({
    victory: 'leader',
    actors: [unit('hero', { team: 'player', hp: 80, atk: 60, move: 7, leap: 6, spd: 15 }), unit('boss', { team: 'enemy', hp: 20, leader: true, spd: 1, move: 0 }), unit('guard', { team: 'enemy', hp: 500, def: 99, spd: 1, move: 0, ai: 'still' })],
    entities: [
      ['hero', 1, 1],
      ['boss', 3, 1],
      ['guard', 6, 6],
    ],
  });
  const g = boot(lead);
  playBattle(g);
  assert.equal(g.world.iso.battle.result, 'won');
  assert.ok(!g.world.entities.find((e) => e.actor.id === 'guard').unit.ko, 'the guard is still standing');
});

test('exploration hero walks, climbs low steps, is blocked by cliffs, jumps onto blocks and starts battles', () => {
  const project = normalizeGame(sampleIsoGame());
  const game = boot(project, 9);
  const w = game.world;
  const P = w.player;
  assert.equal(P.actor.behavior, 'isoHero');
  const z0 = P.z;
  game.step(press('jump'), STEP);
  let top = P.z;
  for (let i = 0; i < 40; i++) {
    game.step({}, STEP);
    top = Math.max(top, P.z);
  }
  assert.ok(top > z0 + 2, 'the hero jumps more than two levels');
  for (let i = 0; i < 60; i++) game.step({}, STEP);
  assert.ok(Math.abs(P.z - z0) < 0.01 && P.grounded, 'and lands back');
  const map = w.iso.map;
  w.iso.controls = 'grid';
  P.x = 10 * 16 + 3;
  P.y = 7 * 16 + 3;
  P.z = ISO.cellTop(map, 10, 7);
  P.grounded = true;
  for (let i = 0; i < 90; i++) game.step({ up: true }, STEP);
  assert.ok(P.y + P.h > 5 * 16, 'a four level cliff blocks the walk');
  assert.ok(P.y < 6 * 16, 'after walking up to it');
  P.x = 8 * 16 + 3;
  P.y = 6 * 16 + 3;
  P.z = ISO.cellTop(map, 8, 6);
  for (let i = 0; i < 80; i++) game.step({ up: true }, STEP);
  for (let i = 0; i < 40; i++) game.step({ right: true }, STEP);
  assert.ok(P.z >= 4.9 && P.x > 9 * 16, 'one-level steps and a ramp lead up to the plateau');
  w.iso.controls = 'screen';
  const block = w.entities.find((e) => e.behavior === 'isoBlock');
  assert.ok(block.z > ISO.cellTop(map, block.c, block.r), 'the surprise block floats');
  const coins = game.vars.pontos;
  P.x = block.x + 3;
  P.y = block.y + 3;
  P.z = ISO.cellTop(map, block.c, block.r);
  P.grounded = true;
  game.step(press('jump'), STEP);
  for (let i = 0; i < 50; i++) game.step({}, STEP);
  assert.ok(block.used, 'bumping the block from below triggers it');
  assert.ok(game.vars.pontos > coins);
  const foe = w.entities.find((e) => e.behavior === 'foe');
  P.x = foe.x;
  P.y = foe.y;
  P.z = foe.z;
  for (let i = 0; i < 3; i++) game.step({}, STEP);
  assert.equal(game.world.scene.id, 'cena_iso_batalha', 'touching the goblin opens the tactical battle');
  assert.equal(game.returnTo.foe, 'v_goblin');
  const tw = game.world;
  for (const e of tw.entities) if (e.unit?.team === 'enemy') e.unit.hp = 1;
  for (const e of tw.entities) if (e.unit?.team === 'player') Object.assign(e.unit, { atk: 99, move: 12, leap: 9 });
  playBattle(game);
  for (let i = 0; i < 240; i++) game.step(i % 20 ? {} : press('jump'), STEP);
  assert.equal(game.world.scene.id, 'cena_iso_vila', 'victory returns to the map');
  assert.ok(!game.world.entities.some((e) => e.behavior === 'foe'), 'the defeated goblin is gone');
  assert.equal(game.returnTo, null);
});

test('camera rotation turns the view and the controls with it', () => {
  const game = boot(normalizeGame(sampleIsoGame()), 4);
  const w = game.world;
  game.step(press('turnLeft'), STEP);
  assert.equal(w.iso.rot, 1);
  game.step(press('turnRight'), STEP);
  game.step(press('turnRight'), STEP);
  assert.equal(w.iso.rot, 3);
  const P = w.player;
  const x0 = P.x;
  const y0 = P.y;
  for (let i = 0; i < 10; i++) game.step({ right: true }, STEP);
  const dx = P.x - x0;
  const dy = P.y - y0;
  assert.ok(Math.abs(dx) + Math.abs(dy) > 2, 'the hero moves');
  const screen = ISO.screenFacing(w.iso.map, w.iso.rot, dx, dy);
  assert.ok(screen.x > 0, 'right on the keyboard is right on the screen at any angle');
});

test('iso scenes, entities and RPG data are validated when loading', () => {
  const g = newGame('x');
  const sc = newIsoScene('Iso', 200, 3);
  sc.iso.heights = [99, -5, 'a', 4];
  sc.iso.terrain = [500, 2];
  sc.iso.slopes = [9, 2];
  sc.iso.tileW = 33;
  sc.iso.mode = 'hack';
  sc.iso.deploy = [1, 99999, -3];
  sc.entities = [{ id: 'o1', actor: 'u', x: 0, y: 0, face: 7, team: 'pirata', lift: 99 }];
  g.actors = [{ ...newActor('U', '', 'unit'), id: 'u', props: { team: 'alien', ai: 'nope', hp: -5, skills: 'x'.repeat(999) } }];
  g.scenes.push(sc);
  g.rpg.skills = [{ id: '../../etc', name: '<b>x</b>', kind: 'nuke', power: 1e9, color: 'red', effect: 'javascript:alert(1)' }, { id: 'atacar' }, { id: 'atacar' }];
  g.rpg.troops = [{ id: 't', name: 'T', members: ['u', 'ghost'] }];
  g.rpg.party = ['u', 'ghost'];
  g.rpg.inventory = [{ item: 'pocao', count: 500 }, { item: 'nada', count: 1 }];
  const n = normalizeGame(JSON.parse(JSON.stringify(g)));
  const iso = n.scenes[1];
  assert.equal(iso.view, 'iso');
  assert.equal(iso.cols, 64, 'iso maps are at most 64 wide');
  assert.equal(iso.iso.heights[0], 31);
  assert.equal(iso.iso.heights[1], 0);
  assert.equal(iso.iso.terrain[0], n.rpg.terrains.length - 1);
  assert.equal(iso.iso.slopes[0], 4);
  assert.equal(iso.iso.tileW % 2, 0);
  assert.equal(iso.iso.mode, 'tactics');
  assert.deepEqual(iso.iso.deploy, [1]);
  assert.equal(iso.iso.heights.length, 64 * 3);
  assert.equal(iso.entities[0].face, 3);
  assert.equal(iso.entities[0].team, undefined);
  assert.equal(iso.entities[0].lift, 31);
  const a = n.actors[0];
  assert.equal(a.props.team, 'player');
  assert.equal(a.props.ai, 'attack');
  assert.equal(a.props.hp, 1);
  assert.equal(a.props.skills.length, 300);
  const s = n.rpg.skills[0];
  assert.match(s.id, /^[a-z0-9_-]+$/);
  assert.equal(s.kind, 'physical');
  assert.equal(s.power, 9999);
  assert.equal(s.color, '#faf6ef');
  assert.equal(s.effect, 'sparkle');
  assert.equal(new Set(n.rpg.skills.map((x) => x.id)).size, n.rpg.skills.length, 'skill ids are unique');
  assert.deepEqual(n.rpg.troops[0].members, ['u']);
  assert.deepEqual(n.rpg.party, ['u']);
  assert.deepEqual(n.rpg.inventory, [{ item: 'pocao', count: 99 }]);
  resizeScene(iso, 10, 2);
  assert.equal(iso.iso.heights.length, 20);
  assert.equal(n.scenes[0].view, undefined, 'side scenes stay as they were');
});

test('the terrain generator, brushes, flood fill and automatic ramps', () => {
  const terrains = normalizeGame(newGame()).rpg.terrains;
  for (const kind of ['hills', 'island', 'plateau', 'valley', 'arena', 'steps', 'canyon', 'flat']) {
    const out = generateTerrain(kind, 12, 10, terrains, { seed: 5, maxHeight: 7 });
    assert.equal(out.heights.length, 120);
    assert.ok(out.heights.every((h) => h >= 0 && h <= 31), `${kind} heights are valid`);
    assert.ok(out.terrain.every((t) => t >= 0 && t < terrains.length));
  }
  const a = generateTerrain('hills', 8, 8, terrains, { seed: 7 });
  const b = generateTerrain('hills', 8, 8, terrains, { seed: 7 });
  assert.deepEqual(a, b, 'the same seed makes the same map');
  assert.equal(brushCells(10, 10, 5, 5, 2, 'square').length, 9);
  assert.equal(brushCells(10, 10, 5, 5, 3, 'diamond').length, 13);
  assert.equal(brushCells(10, 10, 0, 0, 2, 'square').length, 4);
  const map = { cols: 4, rows: 1, heights: [1, 2, 3, 3], slopes: [0, 0, 0, 0] };
  assert.equal(autoRamps(map, 1), 2);
  assert.deepEqual(map.slopes, [2, 2, 0, 0]);
  const flood = floodCells({ cols: 3, rows: 3 }, 0, (i) => i !== 4);
  assert.equal(flood.length, 8);
  const sm = { cols: 3, rows: 1, heights: [0, 9, 0] };
  smoothHeights(sm);
  assert.deepEqual(sm.heights, [5, 3, 5]);
});

test('script API reads and changes the iso world and the battle', () => {
  const project = tactics({
    actors: [unit('hero', { team: 'player', hp: 50 }), unit('slime', { team: 'enemy', hp: 20 })],
    entities: [
      ['hero', 1, 1],
      ['slime', 6, 6],
    ],
  });
  const game = boot(project);
  for (let i = 0; i < 3; i++) game.step({}, STEP);
  const hero = game.world.entities.find((e) => e.actor.id === 'hero');
  assert.equal(game.exec('iso_height(2, 2)', { self: hero }).value, 1);
  game.exec('iso_set_height(2, 2, 7)', { self: hero });
  assert.equal(game.exec('iso_height(2, 2)', { self: hero }).value, 7);
  assert.equal(game.exec('iso_cell_x()', { self: hero }).value, 1);
  assert.equal(game.exec('unit_get(self, "hp")', { self: hero }).value, 50);
  game.exec('unit_set(self, "hp", 12)', { self: hero });
  assert.equal(hero.unit.hp, 12);
  assert.equal(game.exec('unit_status(self, "haste", 3)', { self: hero }).value, true);
  assert.equal(game.exec('iso_rotate(1)', { self: hero }).value, 1);
  assert.equal(game.exec('iso_line_of_sight(1, 1, 3, 1)', { self: hero }).value, true);
  game.exec('battle_end("won")', { self: hero });
  assert.equal(game.world.iso.battle.result, 'won');
  assert.deepEqual(checkGame(project).filter((p) => /batalha/i.test(p)), []);
});

test('hazard terrain burns units at the start of their turn and auto facing can be turned off', () => {
  const project = tactics({
    actors: [unit('hero', { team: 'player', hp: 60, spd: 4 }), unit('slime', { team: 'enemy', hp: 25, spd: 20, ai: 'still' })],
    entities: [
      ['hero', 1, 1, 1],
      ['slime', 6, 6, 0],
    ],
  });
  const lava = project.rpg.terrains.findIndex((t) => t.hazard > 0);
  project.scenes[0].iso.terrain[6 * 8 + 6] = lava;
  project.rpg.battle.autoFace = false;
  const game = boot(project);
  const w = game.world;
  const slime = w.entities.find((e) => e.actor.id === 'slime');
  let f = 0;
  while (f++ < 3000 && w.iso.battle?.active !== slime) game.step(w.iso.battle?.phase === 'deploy' ? press('menu') : {}, STEP);
  assert.equal(w.iso.battle.active, slime);
  assert.equal(slime.unit.hp, 25 - project.rpg.terrains[lava].hazard);
  while (f++ < 6000 && w.iso.battle?.active === slime) game.step({}, STEP);
  assert.equal(slime.face, 0, 'without auto facing the enemy keeps looking the same way');
});
