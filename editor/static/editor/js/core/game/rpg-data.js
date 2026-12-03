export const SCENE_VIEWS = [
  ['side', 'Lateral ou de cima (plataforma, ação)'],
  ['iso', 'Isométrica (tática e exploração em 3D)'],
  ['rpg', 'RPG em terceira pessoa (visão 3/4)'],
];

export const ISO_MODES = [
  ['tactics', 'Batalha tática por turnos (estilo Final Fantasy Tactics)'],
  ['explore', 'Exploração com pulo e alturas (estilo Super Mario RPG)'],
];
export const ISO_CONTROLS = [
  ['screen', 'Relativos à tela (8 direções)'],
  ['grid', 'Diagonais da grade (clássico)'],
];
export const ISO_VICTORY = [
  ['all', 'Derrotar todos os inimigos'],
  ['leader', 'Derrotar o líder inimigo'],
  ['survive', 'Sobreviver por N turnos'],
  ['reach', 'Chegar à célula marcada'],
];
export const ISO_DEFEAT = [
  ['all', 'Perder todas as unidades'],
  ['leader', 'Perder o líder do grupo'],
];
export const SLOPES = [
  [0, 'Plano'],
  [1, 'Rampa subindo para o norte'],
  [2, 'Rampa subindo para o leste'],
  [3, 'Rampa subindo para o sul'],
  [4, 'Rampa subindo para o oeste'],
];
export const GRAPHIC_BITS = [
  ['0', 'Original (sem efeito)'],
  ['8', '8 bits (estilo NES)'],
  ['16', '16 bits (estilo SNES)'],
  ['32', '32 bits (estilo PlayStation)'],
  ['64', '64 bits (estilo Nintendo 64)'],
];
export const SCENE_BITS = [['', 'Como o jogo'], ...GRAPHIC_BITS];
export const WOBBLE_LEVELS = [['0', 'Desligado'], ['1', 'Leve'], ['2', 'Médio'], ['3', 'Forte']];
export const SCENE_WOBBLE = [['', 'Como o jogo'], ...WOBBLE_LEVELS];
export function wobbleLevel(v, fallback = 0) {
  if (v === null || v === undefined || v === '') return fallback;
  const n = Number(v);
  return WOBBLE_LEVELS.some(([k]) => Number(k) === n) ? n : fallback;
}

export function graphicBits(v, fallback = 0) {
  if (v === null || v === undefined || v === '') return fallback;
  const n = Number(v);
  return GRAPHIC_BITS.some(([k]) => Number(k) === n) ? n : fallback;
}
export const ISO_MAX_LEVEL = 31;
export const ISO_MAX_SIDE = 64;

export const RPG_MOVES = [
  ['grid', 'Passo a passo na grade (estilo FF I, II e III)'],
  ['free', 'Livre em 8 direções (estilo Chrono Trigger)'],
];
export const BATTLE_STYLES = [
  ['classic', 'Tela de batalha lateral (estilo FF)'],
  ['seamless', 'No próprio mapa, sem troca de tela (estilo Chrono Trigger)'],
];
export const BATTLE_SYSTEMS = [
  ['atb', 'Barra de tempo ativa (ATB)'],
  ['turn', 'Por turnos, ordem por velocidade'],
];
export const ATB_MODES = [
  ['wait', 'Espera: o tempo para nos menus'],
  ['active', 'Ativa: o tempo corre nos menus'],
];

export const TEAMS = [
  ['player', 'Jogador'],
  ['enemy', 'Inimigo'],
  ['ally', 'Aliado (IA)'],
  ['neutral', 'Neutro'],
];
export const AI_KINDS = [
  ['attack', 'Agressiva: ataca o alvo mais fraco'],
  ['defend', 'Defensiva: espera o inimigo chegar'],
  ['support', 'Suporte: cura e protege aliados'],
  ['still', 'Parada: não sai do lugar'],
  ['flee', 'Fujona: mantém distância'],
];
export const SKILL_KINDS = [
  ['physical', 'Golpe físico (usa Ataque)'],
  ['magic', 'Magia de dano (usa Magia)'],
  ['heal', 'Cura (usa Magia)'],
  ['revive', 'Reviver'],
  ['status', 'Só efeito de estado'],
  ['drain', 'Drenar vida'],
];
export const SKILL_TARGETS = [
  ['enemy', 'Inimigos'],
  ['ally', 'Aliados'],
  ['self', 'Só quem usa'],
  ['any', 'Qualquer um'],
];
export const SKILL_SHAPES = [
  ['single', 'Um alvo'],
  ['diamond', 'Losango (raio)'],
  ['square', 'Quadrado (raio)'],
  ['cross', 'Cruz (raio)'],
  ['line', 'Linha a partir de quem usa'],
  ['all', 'Todos do lado alvo'],
];
export const ELEMENTS = [
  ['', 'Nenhum'],
  ['fogo', 'Fogo'],
  ['gelo', 'Gelo'],
  ['raio', 'Raio'],
  ['agua', 'Água'],
  ['terra', 'Terra'],
  ['vento', 'Vento'],
  ['sagrado', 'Sagrado'],
  ['trevas', 'Trevas'],
];
export const STATUSES = [
  ['', 'Nenhum'],
  ['poison', 'Veneno (perde vida a cada turno)'],
  ['regen', 'Regeneração (ganha vida a cada turno)'],
  ['sleep', 'Sono (perde a vez até levar dano)'],
  ['haste', 'Pressa (mais rápido)'],
  ['slow', 'Lentidão (mais lento)'],
  ['protect', 'Proteção (menos dano físico)'],
  ['shell', 'Escudo mágico (menos dano mágico)'],
  ['stop', 'Parada (perde a vez)'],
  ['blind', 'Cegueira (erra mais golpes)'],
  ['cure', 'Curar estados ruins'],
];
export const ITEM_KINDS = [
  ['heal', 'Recupera vida'],
  ['mp', 'Recupera magia'],
  ['revive', 'Revive'],
  ['cure', 'Cura estados'],
  ['damage', 'Causa dano'],
  ['buff', 'Dá um estado bom'],
  ['key', 'Item-chave (não se usa)'],
];
export const UNIT_STATS = [
  ['hp', 'Vida máxima (HP)'],
  ['mp', 'Magia máxima (MP)'],
  ['atk', 'Ataque'],
  ['def', 'Defesa'],
  ['mag', 'Magia'],
  ['res', 'Resistência mágica'],
  ['spd', 'Velocidade'],
  ['move', 'Movimento (células)'],
  ['leap', 'Salto (níveis de altura)'],
  ['evade', 'Esquiva (%)'],
  ['crit', 'Crítico (%)'],
];

export const DEFAULT_TERRAINS = [
  { id: 'grama', name: 'Grama', top: '#6fa24a', side: '#7a5a3a', cost: 1, defense: 0, water: false, hazard: 0, tile: 0, pattern: 'grass' },
  { id: 'terra', name: 'Terra', top: '#a07850', side: '#6d4c34', cost: 1, defense: 0, water: false, hazard: 0, tile: 0, pattern: 'dirt' },
  { id: 'pedra', name: 'Pedra', top: '#9a9a92', side: '#6b6b66', cost: 1, defense: 10, water: false, hazard: 0, tile: 0, pattern: 'stone' },
  { id: 'areia', name: 'Areia', top: '#dcc48a', side: '#b0925a', cost: 2, defense: 0, water: false, hazard: 0, tile: 0, pattern: 'sand' },
  { id: 'agua', name: 'Água', top: '#4f86c6', side: '#2f5a8c', cost: 3, defense: -10, water: true, hazard: 0, tile: 0, pattern: 'water' },
  { id: 'lava', name: 'Lava', top: '#e0582c', side: '#8a2a1a', cost: 2, defense: 0, water: false, hazard: 2, tile: 0, pattern: 'lava' },
  { id: 'neve', name: 'Neve', top: '#eef2f4', side: '#a9b4bc', cost: 2, defense: 0, water: false, hazard: 0, tile: 0, pattern: 'snow' },
  { id: 'madeira', name: 'Madeira', top: '#b98a52', side: '#7a5530', cost: 1, defense: 5, water: false, hazard: 0, tile: 0, pattern: 'wood' },
  { id: 'telhado', name: 'Telhado', top: '#b04a3a', side: '#7a3026', cost: 1, defense: 0, water: false, hazard: 0, tile: 0, pattern: 'roof' },
  { id: 'caminho', name: 'Caminho', top: '#c8b48a', side: '#8a7552', cost: 1, defense: 0, water: false, hazard: 0, tile: 0, pattern: 'path' },
  { id: 'muro', name: 'Muro (bloqueia)', top: '#7e746a', side: '#544c44', cost: 0, defense: 0, water: false, hazard: 0, tile: 0, pattern: 'brick' },
  { id: 'flores', name: 'Flores', top: '#78ad55', side: '#7a5a3a', cost: 1, defense: 5, water: false, hazard: 0, tile: 0, pattern: 'flowers' },
];
export const TERRAIN_PATTERNS = [
  ['flat', 'Liso'],
  ['grass', 'Grama'],
  ['dirt', 'Terra'],
  ['stone', 'Pedra'],
  ['sand', 'Areia'],
  ['water', 'Água (animada)'],
  ['lava', 'Lava (animada)'],
  ['snow', 'Neve'],
  ['wood', 'Tábuas'],
  ['roof', 'Telhas'],
  ['path', 'Caminho'],
  ['brick', 'Tijolos'],
  ['flowers', 'Flores'],
  ['checker', 'Xadrez'],
];

export const DEFAULT_SKILLS = [
  { id: 'atacar', name: 'Atacar', desc: 'Golpe com a arma.', kind: 'physical', element: '', power: 100, mp: 0, target: 'enemy', rangeMin: 1, rangeMax: 1, area: 0, shape: 'single', vertical: 2, status: '', chance: 0, turns: 3, hits: 1, effect: 'dust', color: '#faf6ef', sound: '', combo: '' },
  { id: 'fogo', name: 'Fogo', desc: 'Chamas em losango.', kind: 'magic', element: 'fogo', power: 120, mp: 6, target: 'enemy', rangeMin: 0, rangeMax: 4, area: 1, shape: 'diamond', vertical: 3, status: '', chance: 0, turns: 3, hits: 1, effect: 'fire', color: '#f6c453', sound: '', combo: '' },
  { id: 'gelo', name: 'Gelo', desc: 'Frio que deixa lento.', kind: 'magic', element: 'gelo', power: 110, mp: 6, target: 'enemy', rangeMin: 0, rangeMax: 4, area: 1, shape: 'cross', vertical: 3, status: 'slow', chance: 25, turns: 3, hits: 1, effect: 'sparkle', color: '#a3d6ff', sound: '', combo: '' },
  { id: 'raio', name: 'Raio', desc: 'Descarga em linha.', kind: 'magic', element: 'raio', power: 130, mp: 8, target: 'enemy', rangeMin: 1, rangeMax: 5, area: 0, shape: 'line', vertical: 4, status: '', chance: 0, turns: 3, hits: 1, effect: 'magic', color: '#fff7c2', sound: '', combo: '' },
  { id: 'cura', name: 'Cura', desc: 'Recupera vida.', kind: 'heal', element: 'sagrado', power: 100, mp: 5, target: 'ally', rangeMin: 0, rangeMax: 3, area: 0, shape: 'single', vertical: 3, status: '', chance: 0, turns: 3, hits: 1, effect: 'sparkle', color: '#7bd88f', sound: '', combo: '' },
  { id: 'vida', name: 'Vida', desc: 'Revive um aliado.', kind: 'revive', element: 'sagrado', power: 25, mp: 12, target: 'ally', rangeMin: 0, rangeMax: 3, area: 0, shape: 'single', vertical: 3, status: '', chance: 0, turns: 3, hits: 1, effect: 'magic', color: '#f6e4a6', sound: '', combo: '' },
  { id: 'veneno', name: 'Veneno', desc: 'Envenena o alvo.', kind: 'status', element: 'trevas', power: 0, mp: 4, target: 'enemy', rangeMin: 1, rangeMax: 3, area: 0, shape: 'single', vertical: 3, status: 'poison', chance: 80, turns: 4, hits: 1, effect: 'smoke', color: '#ab5bb4', sound: '', combo: '' },
  { id: 'protecao', name: 'Proteção', desc: 'Menos dano físico.', kind: 'status', element: '', power: 0, mp: 4, target: 'ally', rangeMin: 0, rangeMax: 3, area: 0, shape: 'single', vertical: 3, status: 'protect', chance: 100, turns: 4, hits: 1, effect: 'sparkle', color: '#a3c4d6', sound: '', combo: '' },
  { id: 'pressa', name: 'Pressa', desc: 'Age mais vezes.', kind: 'status', element: '', power: 0, mp: 8, target: 'ally', rangeMin: 0, rangeMax: 3, area: 0, shape: 'single', vertical: 3, status: 'haste', chance: 100, turns: 4, hits: 1, effect: 'magic', color: '#f6e4a6', sound: '', combo: '' },
  { id: 'sono', name: 'Sono', desc: 'Faz o alvo dormir.', kind: 'status', element: '', power: 0, mp: 5, target: 'enemy', rangeMin: 1, rangeMax: 4, area: 1, shape: 'diamond', vertical: 3, status: 'sleep', chance: 60, turns: 3, hits: 1, effect: 'magic', color: '#c9a4ff', sound: '', combo: '' },
  { id: 'flecha', name: 'Flecha', desc: 'Ataque de longe; altura ajuda.', kind: 'physical', element: '', power: 90, mp: 0, target: 'enemy', rangeMin: 2, rangeMax: 5, area: 0, shape: 'single', vertical: 6, status: '', chance: 0, turns: 3, hits: 1, effect: 'dust', color: '#faf6ef', sound: '', combo: '' },
  { id: 'giro', name: 'Golpe giratório', desc: 'Acerta todos em volta.', kind: 'physical', element: 'vento', power: 80, mp: 4, target: 'enemy', rangeMin: 0, rangeMax: 0, area: 1, shape: 'square', vertical: 1, status: '', chance: 0, turns: 3, hits: 1, effect: 'dust', color: '#faf6ef', sound: '', combo: '' },
  { id: 'drenar', name: 'Drenar', desc: 'Rouba vida do alvo.', kind: 'drain', element: 'trevas', power: 90, mp: 6, target: 'enemy', rangeMin: 1, rangeMax: 3, area: 0, shape: 'single', vertical: 3, status: '', chance: 0, turns: 3, hits: 1, effect: 'magic', color: '#ab5bb4', sound: '', combo: '' },
  { id: 'espada_de_fogo', name: 'Espada de fogo', desc: 'Técnica em dupla: guerreiro e maga.', kind: 'physical', element: 'fogo', power: 220, mp: 4, target: 'enemy', rangeMin: 1, rangeMax: 2, area: 1, shape: 'diamond', vertical: 3, status: '', chance: 0, turns: 3, hits: 1, effect: 'explosion', color: '#f6c453', sound: '', combo: 'ator_heroi,ator_maga' },
  { id: 'fogo_total', name: 'Fogo total', desc: 'Chamas em todos os inimigos.', kind: 'magic', element: 'fogo', power: 90, mp: 14, target: 'enemy', rangeMin: 0, rangeMax: 9, area: 0, shape: 'all', vertical: 9, status: '', chance: 0, turns: 3, hits: 1, effect: 'fire', color: '#f6c453', sound: '', combo: '' },
];

export const DEFAULT_ITEMS = [
  { id: 'pocao', name: 'Poção', desc: 'Recupera 50 de vida.', kind: 'heal', power: 50, status: '', price: 30, effect: 'sparkle' },
  { id: 'hi_pocao', name: 'Super poção', desc: 'Recupera 150 de vida.', kind: 'heal', power: 150, status: '', price: 90, effect: 'sparkle' },
  { id: 'eter', name: 'Éter', desc: 'Recupera 30 de magia.', kind: 'mp', power: 30, status: '', price: 120, effect: 'magic' },
  { id: 'pena', name: 'Pena da fênix', desc: 'Revive com 25% da vida.', kind: 'revive', power: 25, status: '', price: 200, effect: 'magic' },
  { id: 'antidoto', name: 'Antídoto', desc: 'Cura estados ruins.', kind: 'cure', power: 0, status: 'cure', price: 20, effect: 'sparkle' },
  { id: 'bomba', name: 'Bomba', desc: 'Causa 60 de dano.', kind: 'damage', power: 60, status: '', price: 50, effect: 'explosion' },
  { id: 'chave', name: 'Chave velha', desc: 'Abre alguma porta.', kind: 'key', power: 0, status: '', price: 0, effect: 'sparkle' },
];

export const DEFAULT_BATTLE = { system: 'atb', atb: 'wait', speed: 1, escape: true, music: '', winMusic: '', exp: 1, gold: 1, maxLevel: 99, heightBonus: 10, backBonus: 50, sideBonus: 25, showOrder: true, showGrid: true, damagePreview: true, autoFace: true, crit: 1.5, variance: 8 };

const text = (v, fallback = '', max = 80) => (typeof v === 'string' ? v.slice(0, max) : fallback);
const number = (v, fallback, min = -Infinity, max = Infinity) => {
  const n = Number(v);
  return v !== '' && v !== null && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};
const int = (v, fallback, min, max) => Math.round(number(v, fallback, min, max));
const color = (v, fallback) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : fallback);
const choice = (v, list, fallback) => (list.some(([k]) => k === v) ? v : fallback);
const slug = (v, fallback) => {
  const s = typeof v === 'string' ? v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9_-]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 40) : '';
  return s || fallback;
};

export function newRpg() {
  return {
    skills: DEFAULT_SKILLS.map((s) => ({ ...s })),
    items: DEFAULT_ITEMS.map((s) => ({ ...s })),
    terrains: DEFAULT_TERRAINS.map((s) => ({ ...s })),
    troops: [],
    party: [],
    gold: 0,
    inventory: [{ item: 'pocao', count: 3 }],
    battle: { ...DEFAULT_BATTLE },
  };
}

export function newIsoSettings(cols, rows) {
  const n = cols * rows;
  return { mode: 'tactics', tileW: 32, tileH: 16, stepH: 8, rotation: 0, controls: 'screen', victory: 'all', defeat: 'all', turns: 10, goalC: -1, goalR: -1, sky: '#2b3a52', outline: true, xray: true, bits: null, heights: new Array(n).fill(1), terrain: new Array(n).fill(0), slopes: new Array(n).fill(0), deploy: [] };
}

export function newRpgSettings(cols, rows) {
  return { move: 'free', followers: true, run: true, rate: 0, regions: new Array(cols * rows).fill(0), encounters: [[], [], [], [], [], [], [], [], []], battleStyle: 'classic', battleBack: '', battleBackColor: '#2a3b5c', battleMusic: '', saveAnywhere: true, bits: null };
}

export function normalizeSkill(s, i = 0) {
  return {
    id: slug(s?.id, `habilidade_${i + 1}`),
    name: text(s?.name, 'Habilidade', 40) || 'Habilidade',
    desc: text(s?.desc, '', 120),
    kind: choice(s?.kind, SKILL_KINDS, 'physical'),
    element: choice(s?.element ?? '', ELEMENTS, ''),
    power: int(s?.power, 100, 0, 9999),
    mp: int(s?.mp, 0, 0, 999),
    target: choice(s?.target, SKILL_TARGETS, 'enemy'),
    rangeMin: int(s?.rangeMin, 1, 0, 20),
    rangeMax: Math.max(int(s?.rangeMin, 1, 0, 20), int(s?.rangeMax, 1, 0, 20)),
    area: int(s?.area, 0, 0, 6),
    shape: choice(s?.shape, SKILL_SHAPES, 'single'),
    vertical: int(s?.vertical, 3, 0, ISO_MAX_LEVEL),
    status: choice(s?.status ?? '', STATUSES, ''),
    chance: int(s?.chance, 0, 0, 100),
    turns: int(s?.turns, 3, 1, 20),
    hits: int(s?.hits, 1, 1, 8),
    effect: typeof s?.effect === 'string' && /^[a-z]{1,16}$/.test(s.effect) ? s.effect : 'sparkle',
    color: color(s?.color, '#faf6ef'),
    sound: text(s?.sound, '', 40),
    combo: text(s?.combo, '', 200),
  };
}

export function normalizeItem(s, i = 0) {
  return {
    id: slug(s?.id, `item_${i + 1}`),
    name: text(s?.name, 'Item', 40) || 'Item',
    desc: text(s?.desc, '', 120),
    kind: choice(s?.kind, ITEM_KINDS, 'heal'),
    power: int(s?.power, 0, 0, 9999),
    status: choice(s?.status ?? '', STATUSES, ''),
    price: int(s?.price, 0, 0, 999999),
    effect: typeof s?.effect === 'string' && /^[a-z]{1,16}$/.test(s.effect) ? s.effect : 'sparkle',
  };
}

export function normalizeTerrain(s, i = 0) {
  return {
    id: slug(s?.id, `terreno_${i + 1}`),
    name: text(s?.name, 'Terreno', 40) || 'Terreno',
    top: color(s?.top, '#6fa24a'),
    side: color(s?.side, '#7a5a3a'),
    cost: int(s?.cost, 1, 0, 9),
    defense: int(s?.defense, 0, -50, 50),
    water: Boolean(s?.water),
    hazard: int(s?.hazard, 0, 0, 99),
    tile: int(s?.tile, 0, 0, 65535),
    pattern: choice(s?.pattern, TERRAIN_PATTERNS, 'flat'),
  };
}

function uniqueIds(list, prefix) {
  const seen = new Set();
  for (const [i, x] of list.entries()) {
    let id = x.id;
    let n = 2;
    while (seen.has(id)) id = `${x.id}_${n++}`.slice(0, 40);
    if (!id) id = `${prefix}_${i + 1}`;
    x.id = id;
    seen.add(id);
  }
  return list;
}

export function normalizeRpg(raw, actorIds) {
  const base = newRpg();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const skills = Array.isArray(raw.skills) ? uniqueIds(raw.skills.slice(0, 128).map(normalizeSkill), 'habilidade') : base.skills;
  const items = Array.isArray(raw.items) ? uniqueIds(raw.items.slice(0, 128).map(normalizeItem), 'item') : base.items;
  const terrains = Array.isArray(raw.terrains) && raw.terrains.length ? uniqueIds(raw.terrains.slice(0, 32).map(normalizeTerrain), 'terreno') : base.terrains;
  const itemIds = new Set(items.map((x) => x.id));
  const troops = uniqueIds(
    (Array.isArray(raw.troops) ? raw.troops : []).slice(0, 128).map((t, i) => ({
      id: slug(t?.id, `tropa_${i + 1}`),
      name: text(t?.name, 'Tropa', 40) || 'Tropa',
      members: (Array.isArray(t?.members) ? t.members : []).slice(0, 8).filter((m) => actorIds.has(m)),
    })),
    'tropa',
  );
  const b = raw.battle && typeof raw.battle === 'object' ? raw.battle : {};
  return {
    skills,
    items,
    terrains,
    troops,
    party: (Array.isArray(raw.party) ? raw.party : []).filter((p) => actorIds.has(p)).slice(0, 8),
    gold: int(raw.gold, 0, 0, 9999999),
    inventory: (Array.isArray(raw.inventory) ? raw.inventory : []).slice(0, 128).filter((x) => itemIds.has(x?.item)).map((x) => ({ item: x.item, count: int(x.count, 1, 1, 99) })),
    battle: {
      system: choice(b.system, BATTLE_SYSTEMS, 'atb'),
      atb: choice(b.atb, ATB_MODES, 'wait'),
      speed: number(b.speed, 1, 0.25, 4),
      escape: b.escape === undefined ? true : Boolean(b.escape),
      music: text(b.music, '', 400),
      winMusic: text(b.winMusic, '', 400),
      exp: number(b.exp, 1, 0, 10),
      gold: number(b.gold, 1, 0, 10),
      maxLevel: int(b.maxLevel, 99, 1, 99),
      heightBonus: int(b.heightBonus, 10, 0, 50),
      backBonus: int(b.backBonus, 50, 0, 200),
      sideBonus: int(b.sideBonus, 25, 0, 200),
      showOrder: b.showOrder === undefined ? true : Boolean(b.showOrder),
      showGrid: b.showGrid === undefined ? true : Boolean(b.showGrid),
      damagePreview: b.damagePreview === undefined ? true : Boolean(b.damagePreview),
      autoFace: b.autoFace === undefined ? true : Boolean(b.autoFace),
      crit: number(b.crit, 1.5, 1, 5),
      variance: int(b.variance, 8, 0, 50),
    },
  };
}

function cellArray(src, n, min, max, fallback) {
  const out = new Array(n).fill(fallback);
  if (Array.isArray(src)) for (let i = 0; i < n && i < src.length; i++) out[i] = int(src[i], fallback, min, max);
  return out;
}

export function normalizeIso(raw, cols, rows, terrainCount) {
  const n = cols * rows;
  const base = newIsoSettings(cols, rows);
  const s = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const tileW = int(s.tileW, base.tileW, 8, 128) & ~1;
  return {
    mode: choice(s.mode, ISO_MODES, base.mode),
    tileW,
    tileH: Math.max(4, int(s.tileH, tileW / 2, 4, 128) & ~1),
    stepH: int(s.stepH, base.stepH, 1, 64),
    rotation: int(s.rotation, 0, 0, 3),
    controls: choice(s.controls, ISO_CONTROLS, 'screen'),
    victory: choice(s.victory, ISO_VICTORY, 'all'),
    defeat: choice(s.defeat, ISO_DEFEAT, 'all'),
    turns: int(s.turns, 10, 1, 999),
    goalC: int(s.goalC, -1, -1, cols - 1),
    goalR: int(s.goalR, -1, -1, rows - 1),
    sky: color(s.sky, base.sky),
    outline: s.outline === undefined ? true : Boolean(s.outline),
    xray: s.xray === undefined ? true : Boolean(s.xray),
    bits: graphicBits(s.bits, null),
    heights: cellArray(s.heights, n, 0, ISO_MAX_LEVEL, 1),
    terrain: cellArray(s.terrain, n, 0, Math.max(0, terrainCount - 1), 0),
    slopes: cellArray(s.slopes, n, 0, 4, 0),
    deploy: [...new Set((Array.isArray(s.deploy) ? s.deploy : []).slice(0, 64).map(Number).filter((v) => Number.isInteger(v) && v >= 0 && v < n))],
  };
}

export function normalizeRpgScene(raw, cols, rows, troopIds, spriteIds) {
  const s = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const base = newRpgSettings(cols, rows);
  const encounters = base.encounters.map((_, i) => (Array.isArray(s.encounters?.[i]) ? s.encounters[i].filter((t) => troopIds.has(t)).slice(0, 8) : []));
  return {
    move: choice(s.move, RPG_MOVES, 'free'),
    followers: s.followers === undefined ? true : Boolean(s.followers),
    run: s.run === undefined ? true : Boolean(s.run),
    rate: int(s.rate, 0, 0, 255),
    regions: cellArray(s.regions, cols * rows, 0, 8, 0),
    encounters,
    battleStyle: choice(s.battleStyle, BATTLE_STYLES, 'classic'),
    battleBack: spriteIds.has(s.battleBack) ? s.battleBack : '',
    battleBackColor: color(s.battleBackColor, base.battleBackColor),
    battleMusic: text(s.battleMusic, '', 400),
    saveAnywhere: s.saveAnywhere === undefined ? true : Boolean(s.saveAnywhere),
    bits: graphicBits(s.bits, null),
  };
}

export function resizeCells(list, oldCols, oldRows, cols, rows, fill) {
  const out = new Array(cols * rows).fill(fill);
  for (let r = 0; r < Math.min(rows, oldRows); r++) for (let c = 0; c < Math.min(cols, oldCols); c++) out[r * cols + c] = list[r * oldCols + c] ?? fill;
  return out;
}
