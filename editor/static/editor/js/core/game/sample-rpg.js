import { newGame, newIsoScene, newRpgScene, newActor, newSound } from './project.js';
import { PERSON_ANIMS, PERSON_H, RPG_TILE as T, RPG_SOLID, rpgTileSheet, paintCanopy, person, goblin, imp, slime, bat, chest, crystal, coin, battleBack } from './sample-rpg-art.js';

const SOUNDS = () => [
  { ...newSound('blip'), id: 'som_menu', name: 'Menu' },
  { ...newSound('hurt'), id: 'som_golpe', name: 'Golpe' },
  { ...newSound('powerup'), id: 'som_magia', name: 'Magia' },
  { ...newSound('explosion'), id: 'som_queda', name: 'Queda' },
  { ...newSound('coin'), id: 'som_bau', name: 'Baú' },
  { ...newSound('jump'), id: 'som_pulo', name: 'Pulo' },
];

const STAND = { x: 2, y: PERSON_H - 14, w: 12, h: 13 };
const CRYSTAL = { x: 2, y: 10, w: 12, h: 13 };

function unitActor(id, name, sprite, props, sounds = {}) {
  const a = newActor(name, sprite, 'unit');
  a.id = id;
  a.props = { ...a.props, ...props };
  a.anims = { ...PERSON_ANIMS };
  a.sounds = { attack: 'som_golpe', cast: 'som_magia', hurt: 'som_golpe', die: 'som_queda', ...sounds };
  return a;
}

function plain(id, name, sprite, behavior, props = {}, anims = {}, sounds = {}, hitbox = null) {
  const a = newActor(name, sprite, behavior);
  a.id = id;
  a.props = { ...a.props, ...props };
  a.anims = anims;
  a.sounds = sounds;
  if (hitbox) a.hitbox = { ...hitbox };
  return a;
}

function terrainGrid(scene, fn) {
  const { cols, rows } = scene;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const out = fn(c, r);
    const i = r * cols + c;
    scene.iso.heights[i] = out[0];
    scene.iso.terrain[i] = out[1];
    scene.iso.slopes[i] = out[2] || 0;
  }
}

const TER = { grama: 0, terra: 1, pedra: 2, areia: 3, agua: 4, lava: 5, neve: 6, madeira: 7, telhado: 8, caminho: 9, muro: 10, flores: 11 };

const FFT_TERRAIN = {
  grama: ['#7c963e', '#6c5236'],
  terra: ['#9c7c50', '#6a5034'],
  pedra: ['#a39c88', '#6e695c'],
  areia: ['#cfb784', '#9c8458'],
  caminho: ['#b8a274', '#7e6a4a'],
  madeira: ['#a4784a', '#6a4a2c'],
  flores: ['#86a046', '#6c5236'],
};

const at = (c, r, h = PERSON_H) => ({ x: c * 16, y: r * 16 - (h - 16) });

export function sampleIsoGame() {
  const game = newGame('Crônicas da Colina');
  game.width = 256;
  game.height = 192;
  game.scale = 3;
  game.background = '#2b3a52';
  game.gridSize = 16;
  game.vars = [
    { name: 'pontos', value: 0, hud: true, label: 'Moedas' },
    { name: 'vidas', value: 3, hud: false, label: 'Vidas' },
  ];
  for (const t of game.rpg.terrains) if (FFT_TERRAIN[t.id]) [t.top, t.side] = FFT_TERRAIN[t.id];
  game.sprites = [
    { id: 'sp_cavaleiro', name: 'Cavaleiro', data: person({ name: 'Cavaleiro', hair: '#c9d4e8', shirt: '#3e5f82', pants: '#2c3c52', boots: '#4a4450', armor: '#a8b4c4', cape: '#2a4a8a', hat: 'helm', plume: '#e8b840', shield: '#8a2a22', sword: true }) },
    { id: 'sp_maga', name: 'Maga', data: person({ name: 'Maga', hair: '#e8c86a', shirt: '#5a3a9a', pants: '#3a2a6a', hat: 'mage', hatColor: '#4a2e86', trim: '#e8b840', staff: true, gem: '#ff8a5c', robe: true, style: 'long', eyes: '#7a3a9a' }) },
    { id: 'sp_arqueira', name: 'Arqueira', data: person({ name: 'Arqueira', hair: '#a8542a', shirt: '#55702f', pants: '#3a4a22', hat: 'hood', hatColor: '#3e5a26', bow: true, scarf: '#c8a040', eyes: '#3a7a3a' }) },
    { id: 'sp_cleriga', name: 'Clériga', data: person({ name: 'Clériga', hair: '#8a5a3a', shirt: '#ece4d4', pants: '#c8bca8', hat: 'hood', hatColor: '#f4eee2', trim: '#4a7ac8', staff: true, gem: '#7bd88f', robe: true }) },
    { id: 'sp_heroi_iso', name: 'Herói explorador', data: person({ name: 'Herói', hair: '#5c3a24', shirt: '#b04030', pants: '#2f4a5c', cape: '#d8c8a0', sword: true, style: 'spiky' }) },
    { id: 'sp_goblin', name: 'Goblin', data: goblin('#7bb85a', '#8a5428') },
    { id: 'sp_goblin_chefe', name: 'Chefe goblin', data: goblin('#c0a040', '#6d1c16', 'Chefe goblin') },
    { id: 'sp_gosma', name: 'Gosma', data: slime('#55a3d6') },
    { id: 'sp_moeda', name: 'Moeda', data: coin() },
    { id: 'sp_cristal', name: 'Cristal', data: crystal() },
    { id: 'sp_aldeao', name: 'Aldeão', data: person({ name: 'Aldeão', hair: '#8f8a86', shirt: '#7a6e46', pants: '#5c4034', beard: '#d8d0c4', style: 'bald' }) },
  ];
  game.sounds = SOUNDS();
  game.actors = [
    unitActor('ator_cavaleiro', 'Ramon', 'sp_cavaleiro', { team: 'player', job: 'Cavaleiro', hp: 56, mp: 10, atk: 15, def: 10, mag: 4, res: 5, spd: 7, move: 4, leap: 2, evade: 5, crit: 6, skills: 'Atacar, Golpe giratório, Proteção', leader: true }),
    unitActor('ator_maga', 'Lúmen', 'sp_maga', { team: 'player', job: 'Maga negra', hp: 32, mp: 42, atk: 6, def: 4, mag: 16, res: 10, spd: 8, move: 3, leap: 2, evade: 8, crit: 3, skills: 'Atacar, Fogo, Gelo, Raio' }),
    unitActor('ator_arqueira', 'Brisa', 'sp_arqueira', { team: 'player', job: 'Arqueira', hp: 38, mp: 12, atk: 13, def: 5, mag: 6, res: 6, spd: 10, move: 4, leap: 3, evade: 15, crit: 12, skills: 'Atacar, Flecha, Sono' }),
    unitActor('ator_cleriga', 'Ilsa', 'sp_cleriga', { team: 'player', job: 'Clériga', hp: 34, mp: 38, atk: 6, def: 5, mag: 12, res: 14, spd: 9, move: 3, leap: 2, evade: 6, crit: 2, skills: 'Atacar, Cura, Vida, Proteção, Pressa' }),
    unitActor('ator_goblin', 'Goblin', 'sp_goblin', { team: 'enemy', job: 'Saqueador', hp: 30, mp: 0, atk: 11, def: 5, mag: 2, res: 3, spd: 8, move: 4, leap: 2, evade: 6, crit: 5, skills: 'Atacar', exp: 14, gold: 12, drop: 'Poção' }),
    unitActor('ator_goblin_arqueiro', 'Goblin arqueiro', 'sp_goblin', { team: 'enemy', job: 'Batedor', hp: 24, mp: 0, atk: 10, def: 3, mag: 2, res: 3, spd: 10, move: 4, leap: 3, evade: 10, crit: 8, skills: 'Atacar, Flecha', ai: 'flee', exp: 14, gold: 10 }),
    unitActor('ator_gosma_iso', 'Gosma azul', 'sp_gosma', { team: 'enemy', job: 'Gosma', hp: 22, mp: 10, atk: 8, def: 4, mag: 9, res: 6, spd: 6, move: 3, leap: 1, evade: 0, crit: 0, skills: 'Atacar, Veneno', exp: 10, gold: 6, weak: 'fogo' }),
    unitActor('ator_chefe', 'Gruk', 'sp_goblin_chefe', { team: 'enemy', job: 'Chefe goblin', hp: 74, mp: 20, atk: 15, def: 8, mag: 8, res: 6, spd: 7, move: 3, leap: 2, evade: 5, crit: 8, skills: 'Atacar, Golpe giratório, Drenar', leader: true, ai: 'defend', exp: 40, gold: 60, drop: 'Éter' }),
    plain('ator_explorador', 'Herói explorador', 'sp_heroi_iso', 'isoHero', { speed: 56, hop: 2.5, step: 1, health: 5 }, { ...PERSON_ANIMS, jump: 'frente_parado', fall: 'frente_parado' }, { jump: 'som_pulo', hurt: 'som_golpe' }),
    plain('ator_moeda_iso', 'Moeda', 'sp_moeda', 'item', { points: 1 }, {}, { collect: 'som_bau' }),
    plain('ator_bloco', 'Bloco surpresa', '', 'isoBlock', { tall: 1, surprise: 'ator_moeda_iso', points: 5, once: true }, {}, { activate: 'som_bau' }),
    plain('ator_aldeao', 'Aldeão', 'sp_aldeao', 'npc', { speaker: 'Aldeão', say: 'Os goblins de Gruk tomaram a ponte velha.|Pule com Z, gire a câmera com Q e E.|Na batalha, a altura conta: ataque de cima e pelas costas.', auto: false }, { ...PERSON_ANIMS }, {}),
    plain('ator_goblin_mapa', 'Goblin da ponte', 'sp_goblin', 'foe', { speed: 26, range: 56, wander: 24, troop: '', battle: 'cena_iso_batalha', chase: true }, { idle: 'frente_parado', run: 'frente_andando', idleUp: 'costas_parado', runUp: 'costas_andando' }, {}),
    plain('ator_cristal', 'Cristal da colina', 'sp_cristal', 'goal', { scene: '' }, { idle: 'brilho' }, { collect: 'som_magia' }),
  ];
  game.actors.find((a) => a.id === 'ator_cristal').light = { radius: 24, color: '#8fd0ff', flicker: true };
  game.rpg.party = ['ator_cavaleiro', 'ator_maga', 'ator_arqueira', 'ator_cleriga'];
  game.rpg.battle = { ...game.rpg.battle, music: '150: A3 C4 E4 A4 G4 E4 F4 D4 E4*2 C4 E4 A4 C5 B4 G#4 A4*2 - E4 F4 G4 A4 B4 C5 D5 E5*2' };

  const vila = newIsoScene('Colinas de Varga (exploração)', 14, 14, 'explore');
  vila.id = 'cena_iso_vila';
  vila.iso.sky = '#8fb4d8';
  vila.background = '#8fb4d8';
  vila.iso.outline = true;
  vila.music = '112: E4 G4 A4 B4*2 A4 G4 E4*2 D4 E4 G4 A4*3 - G4 A4 B4 D5 B4 A4 G4*2 E4 D4 E4*3 -';
  terrainGrid(vila, (c, r) => {
    if (c >= 9 && r <= 4) return [5, c === 9 || r === 4 ? TER.pedra : (c + r) % 4 === 0 ? TER.flores : TER.grama, 0];
    if (c === 8 && r === 5) return [2, TER.pedra, 0];
    if (c === 8 && r === 4) return [3, TER.pedra, 0];
    if (c === 8 && r === 3) return [4, TER.pedra, 1];
    if (c === 8 && r <= 2) return [5, TER.pedra, 0];
    if (c >= 2 && c <= 5 && r >= 8 && r <= 11) return [0, TER.agua, 0];
    if ((c === 1 || c === 6) && r >= 8 && r <= 11) return [1, TER.areia, 0];
    if (r === 6 || c === 7) return [1, TER.caminho, 0];
    if (c <= 2 && r <= 2) return [3, TER.flores, 0];
    if (c <= 3 && r <= 3) return [2, TER.grama, 0];
    if (c >= 10 && r >= 10) return [2, (c + r) % 3 ? TER.terra : TER.areia, 0];
    return [1, (c * 7 + r * 3) % 11 === 0 ? TER.flores : (c * 5 + r) % 9 === 0 ? TER.terra : TER.grama, 0];
  });
  vila.entities = [
    { id: 'v_heroi', actor: 'ator_explorador', x: 6 * 16, y: 7 * 16, flip: false, face: 2 },
    { id: 'v_aldeao', actor: 'ator_aldeao', x: 5 * 16, y: 5 * 16, flip: false, face: 2 },
    { id: 'v_moeda1', actor: 'ator_moeda_iso', x: 1 * 16, y: 1 * 16, flip: false },
    { id: 'v_moeda2', actor: 'ator_moeda_iso', x: 11 * 16, y: 2 * 16, flip: false },
    { id: 'v_moeda3', actor: 'ator_moeda_iso', x: 12 * 16, y: 12 * 16, flip: false },
    { id: 'v_bloco', actor: 'ator_bloco', x: 8 * 16, y: 9 * 16, flip: false, lift: 4 },
    { id: 'v_goblin', actor: 'ator_goblin_mapa', x: 11 * 16, y: 8 * 16, flip: false, face: 3 },
    { id: 'v_cristal', actor: 'ator_cristal', x: 12 * 16, y: 1 * 16, flip: false },
  ];
  vila.persistent = true;

  const batalha = newIsoScene('Ponte velha de Varga (tática)', 12, 12, 'tactics');
  batalha.id = 'cena_iso_batalha';
  batalha.iso.sky = '#34405a';
  batalha.background = '#34405a';
  terrainGrid(batalha, (c, r) => {
    if (r >= 5 && r <= 6 && c >= 3 && c <= 8) return [2, TER.madeira, 0];
    if (r >= 4 && r <= 7) return [0, TER.agua, 0];
    if (r <= 3) {
      if (c >= 8 && r <= 1) return [4, TER.pedra, 0];
      if (c >= 8 && r === 2) return [3, TER.pedra, 3];
      if (c <= 1) return [3, TER.flores, 0];
      return [2, (c + r) % 5 === 0 ? TER.terra : TER.grama, 0];
    }
    if (c <= 2 && r >= 10) return [4, TER.pedra, 0];
    if (c <= 2 && r === 9) return [3, TER.terra, 1];
    if (c >= 9 && r >= 10) return [3, TER.grama, 0];
    return [2, (c * 5 + r) % 7 === 0 ? TER.terra : TER.grama, 0];
  });
  for (let c = 0; c < 12; c++) if (c < 3 || c > 8) for (const r of [4, 7]) {
    batalha.iso.heights[r * 12 + c] = 1;
    batalha.iso.terrain[r * 12 + c] = TER.areia;
  }
  batalha.entities = [
    { id: 'b_cav', actor: 'ator_cavaleiro', x: 4 * 16, y: 9 * 16, flip: false, face: 0 },
    { id: 'b_maga', actor: 'ator_maga', x: 2 * 16, y: 10 * 16, flip: false, face: 0 },
    { id: 'b_arq', actor: 'ator_arqueira', x: 6 * 16, y: 10 * 16, flip: false, face: 0 },
    { id: 'b_cle', actor: 'ator_cleriga', x: 4 * 16, y: 11 * 16, flip: false, face: 0 },
    { id: 'b_g1', actor: 'ator_goblin', x: 4 * 16, y: 2 * 16, flip: false, face: 2 },
    { id: 'b_g2', actor: 'ator_goblin', x: 6 * 16, y: 3 * 16, flip: false, face: 2 },
    { id: 'b_ga', actor: 'ator_goblin_arqueiro', x: 9 * 16, y: 0 * 16, flip: false, face: 2 },
    { id: 'b_gs', actor: 'ator_gosma_iso', x: 1 * 16, y: 2 * 16, flip: false, face: 2 },
    { id: 'b_chefe', actor: 'ator_chefe', x: 10 * 16, y: 1 * 16, flip: false, face: 2 },
  ];
  batalha.iso.victory = 'all';
  game.scenes = [vila, batalha];
  game.start = vila.id;
  game.rules = [
    { id: 'regra_iso_1', scene: vila.id, when: { type: 'start' }, then: [{ type: 'message', text: 'Setas andam, Z pula, Q e E giram a câmera.', seconds: 3 }], note: 'Dica inicial' },
    { id: 'regra_iso_2', scene: batalha.id, when: { type: 'battleWon' }, then: [{ type: 'add', name: 'pontos', value: 10 }, { type: 'message', text: 'A ponte de Varga está livre.', seconds: 2.5 }], note: 'Recompensa' },
    { id: 'regra_iso_3', scene: batalha.id, when: { type: 'unitDefeated', actor: 'ator_chefe' }, then: [{ type: 'flash', color: '#f6e4a6', seconds: 0.3 }, { type: 'shake', seconds: 0.3 }, { type: 'message', text: 'Gruk: "Isso não acaba aqui..."', seconds: 2.5 }], note: 'Chefe caiu' },
  ];
  game.scripts = [
    {
      id: 'script_iso',
      name: 'tatica',
      lang: 'crivo',
      code: 'function curar_todos(qtd) {\n  unit_set(player(), "hp", unit_get(player(), "hp") + qtd)\n}\n\nfunction altura_aqui(ator) {\n  return iso_height(iso_cell_x(ator), iso_cell_y(ator))\n}\n',
    },
  ];
  return game;
}

function fill(scene, c0, r0, c1, r1, t, layer = 'tiles') {
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (c >= 0 && r >= 0 && c < scene.cols && r < scene.rows) scene[layer][r * scene.cols + c] = t;
}

function forest(scene, cells) {
  const list = [];
  const seen = new Set();
  for (const [c, r] of cells) {
    const k = r * scene.cols + c;
    if (c < 0 || r < 0 || c >= scene.cols || r >= scene.rows || seen.has(k)) continue;
    seen.add(k);
    list.push([c, r]);
  }
  paintCanopy(scene, list);
}

function block(c0, r0, c1, r1) {
  const out = [];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out.push([c, r]);
  return out;
}

function shade(scene) {
  const blocked = (c, r) => {
    const t = scene.tiles[r * scene.cols + c];
    return t >= T.copa_n && t <= T.penhasco_base;
  };
  for (let r = 0; r < scene.rows; r++) for (let c = 0; c < scene.cols; c++) {
    const i = r * scene.cols + c;
    if (scene.back[i] !== T.grama || scene.tiles[i]) continue;
    let near = 9;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const cc = c + dc;
      const rr = r + dr;
      if (cc >= 0 && rr >= 0 && cc < scene.cols && rr < scene.rows && blocked(cc, rr)) near = Math.min(near, Math.max(Math.abs(dc), Math.abs(dr)));
    }
    if (near === 1) scene.back[i] = T.grama_meia;
  }
}

function cliff(scene, c0, c1, top) {
  fill(scene, c0, top, c1, top, T.penhasco_topo);
  fill(scene, c0, top + 1, c1, top + 1, T.penhasco);
  fill(scene, c0, top + 2, c1, top + 2, T.penhasco_base);
}

const SPEECH = { talk: 'som_menu' };

export function sampleRpgGame() {
  const game = newGame('Lendas de Aurora');
  game.width = 256;
  game.height = 224;
  game.scale = 3;
  game.background = '#1d2a3a';
  game.gridSize = 16;
  game.vars = [{ name: 'pontos', value: 0, hud: false, label: 'Pontos' }];
  game.sprites = [
    { id: 'sp_heroi', name: 'Herói', data: person({ name: 'Arin', hair: '#3a2c4a', shirt: '#2f5c9e', pants: '#4a3a2c', boots: '#6a3e22', armor: '#b4bcc8', scarf: '#e0a83a', sword: true, style: 'spiky', eyes: '#6a3a2a' }) },
    { id: 'sp_maga_rpg', name: 'Maga', data: person({ name: 'Lúmen', hair: '#e8c86a', shirt: '#5a3a9a', pants: '#3a2a6a', hat: 'mage', hatColor: '#4a2e86', trim: '#e8b840', staff: true, gem: '#ff8a5c', robe: true, style: 'long', eyes: '#7a3a9a' }) },
    { id: 'sp_ladino', name: 'Ladino', data: person({ name: 'Vento', hair: '#2b1d17', shirt: '#4e6a2c', pants: '#3a3a26', hat: 'hood', hatColor: '#3e5a26', bow: true, scarf: '#a8342a', eyes: '#3a6a3a' }) },
    { id: 'sp_vendedor', name: 'Vendedor', data: person({ name: 'Vendedor', hair: '#8f8a86', shirt: '#d8902c', pants: '#5c4034', beard: '#8f8a86', style: 'bald', trim: '#7a2a22' }) },
    { id: 'sp_estalajadeira', name: 'Estalajadeira', data: person({ name: 'Estalajadeira', hair: '#c0482a', shirt: '#faf6ef', pants: '#7a3026', robe: true, trim: '#7a3026', style: 'bun' }) },
    { id: 'sp_velho', name: 'Ancião', data: person({ name: 'Ancião', hair: '#e6ddce', shirt: '#6e6446', pants: '#4a4030', beard: '#f4eee2', robe: true, staff: true, gem: '#7bd88f', style: 'bald' }) },
    { id: 'sp_guarda', name: 'Guarda', data: person({ name: 'Guarda', hair: '#5c4034', shirt: '#7a2a22', pants: '#3a2a22', armor: '#9aa4b0', hat: 'helm', shield: '#2a4a8a', sword: true }) },
    { id: 'sp_menina', name: 'Menina', data: person({ name: 'Menina', hair: '#e8a33c', shirt: '#d86a8a', pants: '#8a3a5a', robe: true, style: 'long' }) },
    { id: 'sp_gosma_rpg', name: 'Gosma', data: slime('#7bd88f') },
    { id: 'sp_gosma_rei', name: 'Rei gosma', data: slime('#d04a3a', '#f6e4a6', true) },
    { id: 'sp_morcego', name: 'Morcego', data: bat() },
    { id: 'sp_goblin_rpg', name: 'Goblin', data: goblin('#7bb85a', '#8a5428') },
    { id: 'sp_diabrete', name: 'Diabrete', data: imp() },
    { id: 'sp_bau', name: 'Baú', data: chest() },
    { id: 'sp_cristal_rpg', name: 'Cristal', data: crystal() },
    { id: 'sp_tiles_rpg', name: 'Tiles do RPG', data: rpgTileSheet() },
    { id: 'sp_fundo_campo', name: 'Fundo do campo', data: battleBack('field') },
    { id: 'sp_fundo_caverna', name: 'Fundo da caverna', data: battleBack('cave') },
  ];
  const flags = {};
  for (const name of RPG_SOLID) flags[T[name]] = 'solid';
  game.tilesets = [{ id: 'tiles_rpg', name: 'Tiles do RPG', sprite: 'sp_tiles_rpg', tileWidth: 16, tileHeight: 16, flags, anims: [{ tile: T.agua, frames: [T.agua, T.agua2], fps: 2 }] }];
  game.sounds = SOUNDS();
  const anims = { ...PERSON_ANIMS };
  game.actors = [
    unitActor('ator_heroi', 'Arin', 'sp_heroi', { team: 'player', job: 'Guerreiro', hp: 60, mp: 8, atk: 14, def: 8, mag: 5, res: 5, spd: 9, skills: 'Atacar, Golpe giratório' }),
    unitActor('ator_maga', 'Lúmen', 'sp_maga_rpg', { team: 'player', job: 'Maga', hp: 38, mp: 36, atk: 6, def: 4, mag: 15, res: 10, spd: 8, skills: 'Atacar, Fogo, Gelo, Cura, Vida' }),
    unitActor('ator_ladino', 'Vento', 'sp_ladino', { team: 'player', job: 'Ladino', hp: 44, mp: 12, atk: 12, def: 5, mag: 6, res: 6, spd: 13, evade: 15, crit: 15, skills: 'Atacar, Flecha, Veneno' }),
    unitActor('ator_gosma', 'Gosma', 'sp_gosma_rpg', { team: 'enemy', hp: 26, atk: 9, def: 3, mag: 4, res: 3, spd: 6, skills: 'Atacar', exp: 8, gold: 6, drop: 'Poção', weak: 'fogo' }, { attack: 'som_golpe' }),
    unitActor('ator_morcego', 'Morcego', 'sp_morcego', { team: 'enemy', hp: 18, atk: 10, def: 2, mag: 3, res: 4, spd: 14, evade: 20, skills: 'Atacar, Drenar', exp: 9, gold: 5, weak: 'raio' }),
    unitActor('ator_goblin_rpg', 'Goblin', 'sp_goblin_rpg', { team: 'enemy', hp: 40, atk: 12, def: 6, mag: 3, res: 3, spd: 9, skills: 'Atacar', exp: 15, gold: 14, drop: 'Antídoto' }),
    unitActor('ator_diabrete', 'Diabrete', 'sp_diabrete', { team: 'enemy', hp: 24, mp: 8, atk: 11, def: 4, mag: 6, res: 5, spd: 12, evade: 10, skills: 'Atacar, Raio', exp: 11, gold: 9, drop: 'Éter', weak: 'gelo' }),
    unitActor('ator_rei_gosma', 'Rei gosma', 'sp_gosma_rei', { team: 'enemy', hp: 180, mp: 40, atk: 16, def: 9, mag: 14, res: 8, spd: 8, skills: 'Atacar, Veneno, Fogo total', exp: 120, gold: 200, drop: 'Pena da fênix', weak: 'gelo' }),
    plain('ator_lider', 'Arin (líder)', 'sp_heroi', 'rpgHero', { speed: 64, walk: '', run: true }, anims, {}),
    plain('ator_vendedor', 'Vendedor', 'sp_vendedor', 'shop', { speaker: 'Vendedor', stock: 'Poção, Super poção, Éter, Antídoto, Pena da fênix, Bomba' }, anims, SPEECH, STAND),
    plain('ator_estalagem', 'Estalajadeira', 'sp_estalajadeira', 'inn', { speaker: 'Estalajadeira', price: 15 }, anims, SPEECH, STAND),
    plain('ator_anciao', 'Ancião', 'sp_velho', 'npc', { speaker: 'Ancião', say: 'O Rei Gosma despertou na caverna ao leste.|Compre poções na loja e descanse na pousada.|Nos Campos do Leste, os monstros atacam ali mesmo, no mapa. Tab abre o menu.', auto: false }, anims, SPEECH, STAND),
    plain('ator_guarda', 'Guarda', 'sp_guarda', 'npc', { speaker: 'Guarda', say: 'A estrada leste atravessa a floresta de outono.|Arin e Lúmen juntos dominam a Espada de fogo.|Com Vento, os três podem lançar o Delta estelar.', auto: false }, anims, SPEECH, STAND),
    plain('ator_menina', 'Menina', 'sp_menina', 'npc', { speaker: 'Menina', say: 'Toque no cristal azul para salvar o jogo!|Ele também cura todo o grupo.', auto: false }, anims, SPEECH, STAND),
    plain('ator_bau', 'Baú', 'sp_bau', 'chest', { item: 'Éter', count: 2, coins: 50 }, { idle: 'fechado', active: 'aberto' }, { open: 'som_bau' }),
    plain('ator_bau2', 'Baú da caverna', 'sp_bau', 'chest', { item: 'Pena da fênix', count: 1, coins: 0 }, { idle: 'fechado', active: 'aberto' }, { open: 'som_bau' }),
    plain('ator_salvar', 'Cristal de salvar', 'sp_cristal_rpg', 'savepoint', { heal: true }, { idle: 'brilho', active: 'brilho' }, { activate: 'som_magia' }, CRYSTAL),
    plain('ator_diabrete_campo', 'Diabretes à espreita', 'sp_diabrete', 'foe', { speed: 38, range: 72, wander: 40, troop: 'tropa_diabretes', battle: '', chase: true }, anims, {}),
    plain('ator_rei_mapa', 'Rei gosma (mapa)', 'sp_gosma_rei', 'foe', { speed: 0, range: 0, wander: 0, troop: 'tropa_rei', battle: '', chase: false }, {}, {}),
    plain('ator_saida', 'Saída', '', 'goal', { scene: '' }, {}, {}),
  ];
  game.actors.find((a) => a.id === 'ator_salvar').light = { radius: 28, color: '#8fd0ff', flicker: true };
  game.rpg.party = ['ator_heroi', 'ator_maga', 'ator_ladino'];
  game.rpg.gold = 60;
  game.rpg.inventory = [{ item: 'pocao', count: 4 }, { item: 'antidoto', count: 1 }];
  game.rpg.troops = [
    { id: 'tropa_gosmas', name: 'Gosmas', members: ['ator_gosma', 'ator_gosma'] },
    { id: 'tropa_morcegos', name: 'Morcegos', members: ['ator_morcego', 'ator_morcego', 'ator_morcego'] },
    { id: 'tropa_mista', name: 'Gosma e morcego', members: ['ator_gosma', 'ator_morcego'] },
    { id: 'tropa_goblins', name: 'Goblins', members: ['ator_goblin_rpg', 'ator_goblin_rpg'] },
    { id: 'tropa_rei', name: 'Rei gosma', members: ['ator_rei_gosma', 'ator_gosma', 'ator_gosma'] },
    { id: 'tropa_diabretes', name: 'Diabretes', members: ['ator_diabrete', 'ator_diabrete', 'ator_diabrete'] },
  ];
  const tech = (id, name, desc, combo, extra) => ({ id, name, desc, kind: 'physical', element: '', power: 200, mp: 4, target: 'enemy', rangeMin: 1, rangeMax: 2, area: 0, shape: 'single', vertical: 3, status: '', chance: 0, turns: 3, hits: 1, effect: 'dust', color: '#faf6ef', sound: '', combo, ...extra });
  game.rpg.skills.push(
    tech('corte_cruzado', 'Corte cruzado', 'Técnica em dupla: guerreiro e ladino.', 'ator_heroi,ator_ladino', { power: 190, hits: 2 }),
    tech('flecha_flamejante', 'Flecha flamejante', 'Técnica em dupla: maga e ladino.', 'ator_maga,ator_ladino', { kind: 'magic', element: 'fogo', power: 170, shape: 'line', rangeMax: 5, effect: 'fire', color: '#f6c453' }),
    tech('delta_estelar', 'Delta estelar', 'Técnica em trio: o grupo inteiro.', 'ator_heroi,ator_maga,ator_ladino', { kind: 'magic', element: 'sagrado', power: 260, mp: 10, shape: 'all', rangeMax: 9, effect: 'magic', color: '#f6e4a6' }),
  );
  game.rpg.battle = { ...game.rpg.battle, system: 'atb', atb: 'wait', music: '168: E4 E4 G4 E4 A4 G4 E4 D4 E4 E4 G4 B4 A4*2 G4 F#4 E4 E4 G4 E4 C5 B4 A4 G4 F#4 G4 A4 B4*2 B3*2', winMusic: '140: C5 E5 G5 C6*2 - A5 B5 C6*3' };

  const vila = newRpgScene('Vila de Aurora', 20, 15);
  vila.id = 'cena_vila';
  vila.tileset = 'tiles_rpg';
  vila.rpg.move = 'grid';
  vila.rpg.rate = 0;
  vila.music = '104: C4 E4 G4 A4*2 G4 E4 F4 A4 C5*2 B4 A4 G4*3 - E4 G4 C5 B4 A4 G4 F4 E4 D4 E4 F4 G4*3 -';
  vila.back = new Array(20 * 15).fill(T.grama);
  fill(vila, 9, 1, 10, 13, T.caminho);
  fill(vila, 1, 8, 19, 8, T.caminho);
  fill(vila, 8, 6, 12, 10, T.caminho);
  fill(vila, 2, 2, 6, 3, T.telhado);
  fill(vila, 2, 4, 6, 5, T.madeira);
  vila.tiles[5 * 20 + 3] = T.janela;
  vila.tiles[5 * 20 + 5] = T.porta;
  fill(vila, 13, 2, 17, 3, T.telhado);
  fill(vila, 13, 4, 17, 5, T.pedra);
  vila.tiles[5 * 20 + 14] = T.porta;
  vila.tiles[5 * 20 + 16] = T.janela;
  fill(vila, 2, 10, 5, 11, T.telhado);
  fill(vila, 2, 12, 5, 12, T.madeira);
  vila.tiles[12 * 20 + 4] = T.porta;
  fill(vila, 13, 10, 17, 12, T.flores);
  vila.tiles[11 * 20 + 15] = T.fonte;
  fill(vila, 13, 13, 17, 13, T.cerca);
  vila.tiles[7 * 20 + 7] = T.flores;
  vila.tiles[9 * 20 + 12] = T.flores;
  forest(vila, [...block(0, 0, 19, 0), ...block(0, 14, 19, 14), ...block(0, 0, 0, 14), ...block(19, 0, 19, 6), ...block(19, 10, 19, 14), ...block(1, 1, 1, 2), ...block(18, 1, 18, 1), ...block(1, 12, 1, 13), ...block(18, 12, 18, 13)]);
  vila.entities = [
    { id: 'vl_heroi', actor: 'ator_lider', ...at(10, 9), flip: false, face: 2 },
    { id: 'vl_vendedor', actor: 'ator_vendedor', ...at(5, 6), flip: false, face: 2 },
    { id: 'vl_estalagem', actor: 'ator_estalagem', ...at(14, 6), flip: false, face: 2 },
    { id: 'vl_anciao', actor: 'ator_anciao', ...at(11, 12), flip: false, face: 2 },
    { id: 'vl_guarda', actor: 'ator_guarda', ...at(18, 7), flip: false, face: 3 },
    { id: 'vl_menina', actor: 'ator_menina', ...at(16, 9), flip: false, face: 2 },
    { id: 'vl_bau', actor: 'ator_bau', x: 7 * 16, y: 12 * 16, flip: false, face: 2 },
    { id: 'vl_salvar', actor: 'ator_salvar', ...at(12, 6, 24), flip: false, face: 2 },
    { id: 'vl_saida', actor: 'ator_saida', x: 19 * 16, y: 8 * 16, flip: false, face: 2 },
  ];
  vila.persistent = true;

  const campo = newRpgScene('Campos do Leste', 28, 20);
  campo.id = 'cena_campo';
  campo.tileset = 'tiles_rpg';
  campo.rpg.move = 'free';
  campo.rpg.rate = 22;
  campo.rpg.battleStyle = 'seamless';
  campo.rpg.battleBack = 'sp_fundo_campo';
  campo.rpg.encounters[0] = ['tropa_diabretes', 'tropa_gosmas', 'tropa_mista'];
  campo.rpg.encounters[1] = ['tropa_morcegos', 'tropa_mista'];
  campo.music = '132: G4 A4 B4 D5*2 B4 A4 G4 E4*2 D4 E4 G4 A4*3 - B4 D5 E5 D5 B4 A4 G4*2 A4 B4 A4 G4 E4*3 -';
  campo.back = new Array(28 * 20).fill(T.grama);
  fill(campo, 0, 9, 27, 9, T.trilha_n, 'back');
  fill(campo, 0, 10, 27, 10, T.trilha_s, 'back');
  fill(campo, 18, 12, 24, 15, T.mato, 'back');
  for (let r = 12; r <= 15; r++) for (let c = 18; c <= 24; c++) campo.rpg.regions[r * 28 + c] = 1;
  fill(campo, 9, 0, 17, 0, T.penhasco_topo);
  fill(campo, 9, 1, 17, 2, T.penhasco);
  fill(campo, 9, 3, 17, 3, T.penhasco_base);
  forest(campo, [
    ...block(0, 0, 8, 3), ...block(0, 4, 6, 5), ...block(0, 6, 3, 7), [4, 6], [7, 4],
    ...block(18, 0, 27, 4), ...block(20, 5, 27, 6), ...block(24, 7, 27, 7), [19, 5],
    ...block(0, 13, 8, 19), ...block(0, 12, 4, 12), [9, 15], ...block(9, 16, 12, 19),
    ...block(25, 12, 27, 19), ...block(13, 18, 24, 19), [26, 11], [27, 11],
  ]);
  cliff(campo, 13, 17, 15);
  shade(campo);
  for (const [c, r] of [[10, 6], [11, 7], [16, 12], [17, 13], [5, 10], [21, 7], [12, 13], [6, 11]]) campo.tiles[r * 28 + c] = T.flores;
  for (const [c, r] of [[13, 5], [7, 11], [22, 9 - 1], [15, 14]]) campo.tiles[r * 28 + c] = T.rocha;
  campo.entities = [
    { id: 'cp_heroi', actor: 'ator_lider', ...at(1, 9), flip: false, face: 1 },
    { id: 'cp_diabretes', actor: 'ator_diabrete_campo', ...at(16, 6, 24), flip: false, face: 3 },
    { id: 'cp_saida', actor: 'ator_saida', x: 27 * 16, y: 9 * 16, flip: false, face: 2 },
  ];
  campo.persistent = true;

  const caverna = newRpgScene('Caverna do Rei Gosma', 16, 14);
  caverna.id = 'cena_caverna';
  caverna.tileset = 'tiles_rpg';
  caverna.background = '#140f1c';
  caverna.rpg.move = 'grid';
  caverna.rpg.rate = 18;
  caverna.rpg.battleStyle = 'classic';
  caverna.rpg.battleBack = 'sp_fundo_caverna';
  caverna.rpg.battleBackColor = '#3a2a4a';
  caverna.rpg.encounters[0] = ['tropa_morcegos', 'tropa_goblins'];
  caverna.ambient = 45;
  caverna.music = '96: triangular: A3 C4 E4 D4*2 C4 B3 A3*2 E3 G3 B3 A3*3 - F3 A3 C4 B3 A3 G#3 A3*4 -';
  caverna.back = new Array(16 * 14).fill(T.chao_caverna);
  fill(caverna, 0, 0, 15, 0, T.caverna);
  fill(caverna, 0, 13, 15, 13, T.caverna);
  fill(caverna, 0, 0, 0, 13, T.caverna);
  fill(caverna, 15, 0, 15, 13, T.caverna);
  fill(caverna, 5, 4, 6, 9, T.caverna);
  fill(caverna, 10, 6, 11, 11, T.caverna);
  fill(caverna, 7, 1, 9, 2, T.caverna);
  for (let r = 0; r < 13; r++) for (let c = 0; c < 16; c++) {
    const i = r * 16 + c;
    if (caverna.tiles[i] === T.caverna && !caverna.tiles[i + 16]) caverna.tiles[i] = T.caverna_face;
  }
  fill(caverna, 12, 8, 13, 9, T.agua);
  caverna.entities = [
    { id: 'cv_heroi', actor: 'ator_lider', ...at(2, 11), flip: false, face: 0 },
    { id: 'cv_salvar', actor: 'ator_salvar', ...at(3, 2, 24), flip: false, face: 2 },
    { id: 'cv_bau', actor: 'ator_bau2', x: 13 * 16, y: 11 * 16, flip: false, face: 2 },
    { id: 'cv_rei', actor: 'ator_rei_mapa', x: 12 * 16 - 4, y: 2 * 16 - 8, flip: false, face: 2 },
  ];
  game.actors.find((a) => a.id === 'ator_lider').light = { radius: 40, color: '#ffd98a', flicker: false };

  game.scenes = [vila, campo, caverna];
  game.start = vila.id;
  game.rules = [
    { id: 'regra_rpg_1', scene: vila.id, when: { type: 'start' }, then: [{ type: 'message', text: 'Setas andam. X fala e abre baús. Tab abre o menu.', seconds: 3 }], note: 'Dica' },
    { id: 'regra_rpg_2', scene: campo.id, when: { type: 'start' }, then: [{ type: 'message', text: 'Campos do Leste: os monstros atacam no próprio mapa.', seconds: 2.5 }], note: '' },
    { id: 'regra_rpg_3', scene: caverna.id, when: { type: 'battleWon' }, then: [{ type: 'code', lang: 'crivo', code: 'if (!instance_exists("Rei gosma (mapa)")) { game_win("O Rei Gosma caiu! Aurora está salva.") }' }], note: 'Fim' },
    { id: 'regra_rpg_4', scene: '', when: { type: 'levelUp' }, then: [{ type: 'flash', color: '#f6e4a6', seconds: 0.25 }], note: '' },
    { id: 'regra_rpg_5', scene: caverna.id, when: { type: 'start' }, then: [{ type: 'message', text: 'Um brilho vermelho pulsa no fundo da caverna...', seconds: 2.5 }], note: 'Clima do chefe' },
  ];
  game.scripts = [
    {
      id: 'script_rpg',
      name: 'grupo',
      lang: 'crivo',
      code: 'function bonus_de_ouro(n) {\n  gold_add(n)\n  return gold()\n}\n\nfunction vida_do_lider() {\n  return member_get(0, "hp")\n}\n',
    },
  ];
  return game;
}
