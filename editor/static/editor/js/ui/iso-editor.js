import { el, notify } from './util.js';
import { icon } from './icons.js';
import { openDialog } from './dialog.js';
import { field, select, numberInput, textInput, checkbox, button } from './studio-kit.js';
import { isoEngine } from '../core/game/iso.js';
import { isoRenderer } from './iso-render.js';
import { gamePlayer } from './game-player.js';
import { newId } from '../core/document.js';
import { ISO_MODES, ISO_CONTROLS, ISO_VICTORY, ISO_DEFEAT, ISO_MAX_LEVEL, ISO_MAX_SIDE, TEAMS, SCENE_BITS, graphicBits, SCENE_WOBBLE, wobbleLevel } from '../core/game/rpg-data.js';
import { BEHAVIORS, CAMERA_MODES, WEATHER, resizeScene } from '../core/game/project.js';
import { TERRAIN_PRESETS, generateTerrain, autoRamps, smoothHeights, brushCells, floodCells } from '../core/game/iso-gen.js';

const TOOLS = [
  ['raise', 'Elevar terreno', 'up', 'R'],
  ['lower', 'Rebaixar terreno', 'down', 'F'],
  ['level', 'Nivelar na altura escolhida', 'minus', 'N'],
  ['smooth', 'Suavizar alturas', 'blur', 'H'],
  ['paint', 'Pintar terreno', 'pencil', 'B'],
  ['fill', 'Balde de terreno', 'bucket', 'G'],
  ['ramp', 'Rampa (arraste na direção da subida)', 'gradient', 'M'],
  ['pick', 'Conta-gotas (altura e terreno)', 'eyedropper', 'I'],
  ['actor', 'Colocar ator', 'plus', 'A'],
  ['select', 'Selecionar e mover ator', 'move', 'V'],
  ['goal', 'Marcar célula de chegada', 'symmetry', 'K'],
  ['deploy', 'Zona de largada das unidades', 'grid', 'D'],
];
const VIEWS = [
  ['iso', 'Isométrica'],
  ['heat', 'Mapa de altura'],
  ['top', 'Planta (de cima)'],
];
const FACES = [
  ['0', 'Norte (cima)'],
  ['1', 'Leste (direita)'],
  ['2', 'Sul (baixo)'],
  ['3', 'Oeste (esquerda)'],
];
const SLOPE_ARROW = ['', '↑', '→', '↓', '←'];
const ISO = isoEngine();
const R = isoRenderer();
const P = gamePlayer();

export class IsoEditor {
  constructor(studio) {
    this.s = studio;
    this.tool = 'raise';
    this.brush = 1;
    this.shape = 'square';
    this.level = 2;
    this.terrain = 0;
    this.rot = 0;
    this.view = 'iso';
    this.zoom = 2;
    this.showGrid = true;
    this.showHeights = false;
    this.showActors = true;
    this.showRange = true;
    this.cut = ISO_MAX_LEVEL;
    this.selected = null;
    this.hover = null;
    this.drag = null;
  }

  get scene() {
    return this.s.scene;
  }

  get game() {
    return this.s.game;
  }

  terrains() {
    return this.game.rpg?.terrains || [];
  }

  map() {
    const sc = this.scene;
    return ISO.makeMap(sc.iso, sc.cols, sc.rows, this.terrains());
  }

  actorOf(p) {
    return this.game.actors.find((a) => a.id === p.actor) || null;
  }

  pseudo(map, p) {
    const a = this.actorOf(p);
    if (!a) return null;
    const size = a.behavior === 'isoBlock' ? 16 : a.behavior === 'item' || a.behavior === 'zone' ? 12 : 10;
    const off = (16 - size) / 2;
    const c = Math.max(0, Math.min(map.cols - 1, Math.floor((p.x + 8) / 16)));
    const r = Math.max(0, Math.min(map.rows - 1, Math.floor((p.y + 8) / 16)));
    const art = a.sprite ? this.s.spriteArt(a.sprite) : null;
    const anim = art && a.anims?.idle ? art.baked.anims[a.anims.idle] : null;
    const team = p.team || a.props?.team;
    return {
      place: p,
      actor: a,
      behavior: a.behavior,
      x: c * 16 + off,
      y: r * 16 + off,
      w: size,
      h: size,
      c,
      r,
      z: ISO.cellTop(map, c, r) + (Number(p.lift) || 0),
      tall: a.behavior === 'isoBlock' ? Math.max(1, Number(a.props?.tall) || 1) : 2,
      dir: p.flip ? -1 : 1,
      frame: anim?.frames?.[0] ?? 0,
      sprite: a.sprite ? { id: a.sprite } : null,
      unit: a.behavior === 'unit' ? { team, ko: false, move: a.props?.move, leap: a.props?.leap } : null,
      alpha: 1,
      t: 0,
      hurt: 0,
      face: p.face || 0,
    };
  }

  tab() {
    const s = this.s;
    const g = this.game;
    const scene = this.scene;
    const iso = scene.iso;
    const edit = (fn, render = true) => s.edit(fn, render);
    const sceneList = s.list(g.scenes, scene.id, (id) => {
      s.sceneId = id;
      s.selected = null;
      this.selected = null;
      s.render();
    }, (x) => [el('span', {}, x.name), x.view === 'iso' ? el('small', { class: 'jogo-selo' }, 'iso') : x.view === 'rpg' ? el('small', { class: 'jogo-selo' }, 'rpg') : null, x.id === g.start ? el('small', { class: 'jogo-selo' }, 'início') : null]);
    const props = el(
      'div',
      { class: 'jogo-form' },
      field('Nome da cena', textInput(scene.name, (v) => edit(() => (scene.name = v.trim() || scene.name)))),
      s.viewSelect(),
      el(
        'div',
        { class: 'jogo-linha' },
        field('Colunas', numberInput(scene.cols, (v) => edit(() => resizeScene(scene, v, scene.rows)), { min: 1, max: ISO_MAX_SIDE })),
        field('Linhas', numberInput(scene.rows, (v) => edit(() => resizeScene(scene, scene.cols, v)), { min: 1, max: ISO_MAX_SIDE })),
      ),
      field('Modo', select(ISO_MODES, iso.mode, (v) => edit(() => (iso.mode = v)))),
      el(
        'div',
        { class: 'jogo-linha' },
        field('Largura do losango', select([16, 24, 32, 48, 64].map((n) => [String(n), `${n} px`]), String(iso.tileW), (v) => edit(() => ((iso.tileW = Number(v)), (iso.tileH = Number(v) / 2))))),
        field('Altura de um nível', numberInput(iso.stepH, (v) => edit(() => (iso.stepH = Math.round(v))), { min: 1, max: 64 })),
      ),
      el(
        'div',
        { class: 'jogo-linha' },
        field('Rotação inicial', select([['0', '0°'], ['1', '90°'], ['2', '180°'], ['3', '270°']], String(iso.rotation), (v) => edit(() => (iso.rotation = Number(v)), false))),
        field('Controles', select(ISO_CONTROLS, iso.controls, (v) => edit(() => (iso.controls = v), false))),
      ),
      iso.mode === 'tactics'
        ? el(
            'div',
            { class: 'jogo-form' },
            field('Vitória', select(ISO_VICTORY, iso.victory, (v) => edit(() => (iso.victory = v)))),
            el('div', { class: 'jogo-linha' }, field('Derrota', select(ISO_DEFEAT, iso.defeat, (v) => edit(() => (iso.defeat = v), false))), field('Rodadas', numberInput(iso.turns, (v) => edit(() => (iso.turns = Math.round(v)), false), { min: 1, max: 999 }))),
            iso.victory === 'reach' ? el('p', { class: 'jogo-dica' }, iso.goalC >= 0 ? `Chegada na coluna ${iso.goalC + 1}, linha ${iso.goalR + 1}. Use a ferramenta Marcar chegada (K).` : 'Marque a célula de chegada com a ferramenta K.') : null,
          )
        : null,
      el('h3', {}, 'Visual'),
      el('div', { class: 'jogo-linha' }, field('Céu', s.colorInput(iso.sky, (v) => edit(() => ((iso.sky = v), (scene.background = v))))), field('Escuridão (%)', numberInput(scene.ambient || 0, (v) => edit(() => (scene.ambient = Math.round(v)), false), { min: 0, max: 100 }))),
      field('Gráfico', select(SCENE_BITS, iso.bits === null || iso.bits === undefined ? '' : String(iso.bits), (v) => edit(() => (iso.bits = graphicBits(v, null)), false)), '8, 16, 32 ou 64 bits: cores, resolução e efeitos de cada geração.'),
      checkbox(iso.outline, (v) => edit(() => (iso.outline = v)), 'Contorno nas bordas das células'),
      checkbox(iso.xray, (v) => edit(() => (iso.xray = v), false), 'Raio X: mostra quem fica atrás de paredes'),
      field('Câmera', select(CAMERA_MODES, scene.camera || 'smooth', (v) => edit(() => (scene.camera = v), false))),
      field('Zoom do jogo', select([['1', '100%'], ['1.5', '150%'], ['2', '200%']], String(scene.zoom || 1), (v) => edit(() => (scene.zoom = Number(v)), false))),
      field('Clima', select(WEATHER, scene.weather || '', (v) => edit(() => (scene.weather = v), false))),
      field('Polígonos tremidos', select(SCENE_WOBBLE, scene.wobble === null || scene.wobble === undefined ? '' : String(scene.wobble), (v) => edit(() => (scene.wobble = wobbleLevel(v, null)), false)), 'Malha tremida estilo PS1; "Como o jogo" segue a aba Jogo.'),
      field('Música (notas)', s.musicInput(scene)),
      checkbox(Boolean(scene.persistent), (v) => edit(() => (scene.persistent = v), false), 'Cena persistente (lembra o que mudou ao voltar)'),
      el(
        'div',
        { class: 'jogo-botoes' },
        button('Nova', () => s.addScene(), { iconName: 'plus' }),
        button('Duplicar', () => s.duplicateScene(), { iconName: 'duplicate' }),
        button('Começa aqui', () => edit(() => (g.start = scene.id))),
        button('Subir', () => s.moveScene(-1), { iconName: 'up' }),
        button('Descer', () => s.moveScene(1), { iconName: 'down' }),
        button('Excluir', () => s.deleteScene(), { iconName: 'trash', danger: true }),
      ),
    );
    const tools = el(
      'div',
      { class: 'jogo-ferramentas', role: 'toolbar', 'aria-label': 'Ferramentas isométricas' },
      TOOLS.map(([id, label, ic, key]) =>
        el('button', { type: 'button', class: `tool${this.tool === id ? ' active' : ''}`, title: `${label} (${key})`, 'aria-label': `${label} (${key})`, 'aria-pressed': String(this.tool === id), html: icon(ic, 18), onclick: () => ((this.tool = id), s.render()) }),
      ),
      el('span', { class: 'jogo-sep' }),
      select([1, 2, 3, 4, 5, 7].map((n) => [String(n), `Pincel ${n}`]), String(this.brush), (v) => (this.brush = Number(v)), 'Tamanho do pincel'),
      select([['square', 'Quadrado'], ['diamond', 'Losango'], ['circle', 'Círculo']], this.shape, (v) => (this.shape = v), 'Formato do pincel'),
      el('label', { class: 'jogo-check', title: 'Altura usada por Nivelar' }, el('span', {}, 'Nível'), numberInput(this.level, (v) => (this.level = Math.round(v)), { min: 0, max: ISO_MAX_LEVEL })),
      el('span', { class: 'jogo-sep' }),
      el('button', { type: 'button', class: 'icon-button', title: 'Girar à esquerda (Q)', 'aria-label': 'Girar à esquerda', html: icon('undo', 16), onclick: () => this.rotate(1) }),
      el('span', { class: 'mono jogo-zoom' }, `${this.rot * 90}°`),
      el('button', { type: 'button', class: 'icon-button', title: 'Girar à direita (E)', 'aria-label': 'Girar à direita', html: icon('redo', 16), onclick: () => this.rotate(-1) }),
      el('span', { class: 'jogo-sep' }),
      el('button', { type: 'button', class: 'icon-button', title: 'Diminuir zoom (-)', 'aria-label': 'Diminuir zoom', html: icon('minus', 16), onclick: () => ((this.zoom = Math.max(1, this.zoom - 1)), s.render()) }),
      el('span', { class: 'mono jogo-zoom' }, `${this.zoom * 100}%`),
      el('button', { type: 'button', class: 'icon-button', title: 'Aumentar zoom (+)', 'aria-label': 'Aumentar zoom', html: icon('plus', 16), onclick: () => ((this.zoom = Math.min(6, this.zoom + 1)), s.render()) }),
      el('span', { class: 'jogo-sep' }),
      select(VIEWS, this.view, (v) => ((this.view = v), this.draw()), 'Visualização'),
      button('Gerar terreno…', () => this.generate(), { iconName: 'cloud', title: 'Cria um terreno pronto: colinas, ilha, vale, arena, escadaria e mais' }),
      button('Rampas automáticas', () => this.autoRamps(), { iconName: 'gradient', title: 'Coloca rampas onde o terreno sobe só um nível' }),
      button('Testar daqui', () => s.test(scene.id), { iconName: 'play' }),
    );
    const views = el(
      'div',
      { class: 'jogo-ferramentas jogo-iso-ver' },
      checkbox(this.showGrid, (v) => ((this.showGrid = v), this.draw()), 'Grade'),
      checkbox(this.showHeights, (v) => ((this.showHeights = v), this.draw()), 'Números de altura'),
      checkbox(this.showActors, (v) => ((this.showActors = v), this.draw()), 'Atores'),
      checkbox(this.showRange, (v) => ((this.showRange = v), this.draw()), 'Alcance da unidade escolhida'),
      el('label', { class: 'jogo-check', title: 'Esconde o que estiver acima desta altura, para editar por dentro' }, el('span', {}, 'Corte acima de'), numberInput(this.cut, (v) => ((this.cut = Math.round(v)), this.draw()), { min: 0, max: ISO_MAX_LEVEL })),
    );
    this.canvas = el('canvas', { class: 'jogo-cena jogo-iso-canvas', 'aria-label': 'Mapa isométrico. Clique e arraste para esculpir, pintar e colocar atores.' });
    this.canvas.addEventListener('pointerdown', (e) => this.pointer(e, 'down'));
    this.canvas.addEventListener('pointermove', (e) => this.pointer(e, 'move'));
    this.canvas.addEventListener('pointerup', (e) => this.pointer(e, 'up'));
    this.canvas.addEventListener('pointercancel', () => (this.drag = null));
    this.canvas.addEventListener('pointerleave', () => {
      this.hover = null;
      this.draw();
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      this.zoom = Math.max(1, Math.min(6, this.zoom + (e.deltaY < 0 ? 1 : -1)));
      this.draw();
    }, { passive: false });
    this.profile = el('canvas', { class: 'jogo-iso-perfil', width: 320, height: 64, 'aria-label': 'Perfil de altura da linha sob o mouse' });
    const stage = el('div', { class: 'jogo-palco' }, this.canvas);
    const terrains = el(
      'div',
      { class: 'jogo-terrenos' },
      this.terrains().map((t, i) =>
        el('button', { type: 'button', class: `jogo-terreno${this.terrain === i ? ' ativo' : ''}`, title: `${t.name}${t.cost ? ` · custo ${t.cost}` : ' · bloqueia'}${t.water ? ' · água' : ''}${t.hazard ? ` · dano ${t.hazard}` : ''}`, onclick: () => ((this.terrain = i), ['paint', 'fill'].includes(this.tool) || (this.tool = 'paint'), s.render()) }, el('span', { class: 'jogo-terreno-cor', style: { background: `linear-gradient(${t.top} 0 55%, ${t.side} 55% 100%)` } }), el('span', {}, t.name)),
      ),
    );
    const actors = g.actors.length
      ? el(
          'div',
          { class: 'jogo-atores' },
          g.actors.map((a) =>
            el('button', { type: 'button', class: `jogo-ator${s.brushActor === a.id ? ' ativo' : ''}`, title: `${a.name} · ${BEHAVIORS[a.behavior].label}`, onclick: () => ((s.brushActor = a.id), (this.tool = 'actor'), s.render()) }, s.preview(a.sprite, a.anims.idle || '', 32), el('span', {}, a.name)),
          ),
        )
      : el('p', { class: 'jogo-vazio' }, 'Nenhum ator ainda. Crie na aba Atores.');
    this.minimap = el('canvas', { class: 'jogo-iso-mini', width: 160, height: 160, 'aria-label': 'Planta do mapa' });
    this.minimap.addEventListener('pointerdown', (e) => this.miniPointer(e));
    return el(
      'div',
      { class: 'jogo-cenas jogo-iso' },
      el('aside', { class: 'jogo-lado' }, el('h3', {}, 'Cenas'), sceneList, props, this.inspector()),
      el('section', { class: 'jogo-centro' }, tools, views, stage, this.profile),
      el('aside', { class: 'jogo-lado jogo-direita' }, el('h3', {}, 'Planta'), this.minimap, el('h3', {}, 'Terrenos'), terrains, el('p', { class: 'jogo-dica' }, 'Edite os terrenos (cores, custo, água, dano) na aba RPG.'), button('Importar terrenos desenhados…', () => s.importer.open('terrain'), { iconName: 'photo', title: 'Uma imagem com losangos desenhados vira terrenos' }), el('h3', {}, 'Atores'), actors),
    );
  }

  inspector() {
    const p = this.selected;
    const sc = this.scene;
    if (!p || !sc.entities.includes(p)) return null;
    const a = this.actorOf(p);
    const edit = (fn) => {
      this.s.edit(fn, false);
      this.draw();
    };
    const c = Math.floor((p.x + 8) / 16);
    const r = Math.floor((p.y + 8) / 16);
    return el(
      'div',
      { class: 'jogo-form jogo-inspetor' },
      el('h3', {}, `Instância: ${a?.name || 'ator'}`),
      el('div', { class: 'jogo-linha' }, field('Coluna', numberInput(c + 1, (v) => edit(() => (p.x = (Math.round(v) - 1) * 16)), { min: 1, max: sc.cols })), field('Linha', numberInput(r + 1, (v) => edit(() => (p.y = (Math.round(v) - 1) * 16)), { min: 1, max: sc.rows }))),
      el('div', { class: 'jogo-linha' }, field('Olhando para', select(FACES, String(p.face || 0), (v) => edit(() => (p.face = Number(v))))), field('Flutua (níveis)', numberInput(p.lift || 0, (v) => edit(() => (v > 0 ? (p.lift = Math.round(v)) : delete p.lift)), { min: 0, max: ISO_MAX_LEVEL }))),
      a?.behavior === 'unit' ? field('Equipe nesta cena', select([['', `(do ator: ${TEAMS.find((t) => t[0] === a.props.team)?.[1] || a.props.team})`], ...TEAMS], p.team || '', (v) => edit(() => (v ? (p.team = v) : delete p.team)))) : null,
      checkbox(p.flip, (v) => edit(() => (p.flip = v)), 'Espelhada'),
      field('Código da instância', this.s.codeArea(p.code || '', (v) => this.s.edit(() => (v.trim() ? (p.code = v) : delete p.code), false), 4, p.lang || 'crivo', (l) => this.s.edit(() => (p.lang = l), false))),
      button('Tirar da cena', () => this.s.edit(() => {
        sc.entities = sc.entities.filter((x) => x !== p);
        this.selected = null;
      }), { iconName: 'trash', danger: true }),
    );
  }

  rotate(delta) {
    this.rot = (((this.rot + delta) % 4) + 4) % 4;
    this.s.render();
  }

  key(e) {
    const k = e.key.toLowerCase();
    if (k === 'q') return this.rotate(1), true;
    if (k === 'e' && !e.shiftKey) return this.rotate(-1), true;
    if (k === '+' || k === '=') return (this.zoom = Math.min(6, this.zoom + 1)), this.s.render(), true;
    if (k === '-') return (this.zoom = Math.max(1, this.zoom - 1)), this.s.render(), true;
    if ((e.key === 'Delete' || e.key === 'Backspace') && this.selected) {
      e.preventDefault();
      this.s.edit(() => {
        this.scene.entities = this.scene.entities.filter((x) => x !== this.selected);
        this.selected = null;
      });
      return true;
    }
    if (this.selected && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
      const [du, dv] = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[k];
      const [dc, dr] = ISO.unrotateDir(du, dv, this.rot).map((x) => Math.round(x));
      const p = this.selected;
      this.s.edit(() => {
        p.x = Math.max(0, Math.min(this.scene.cols - 1, Math.floor((p.x + 8) / 16) + dc)) * 16;
        p.y = Math.max(0, Math.min(this.scene.rows - 1, Math.floor((p.y + 8) / 16) + dr)) * 16;
      }, false);
      this.draw();
      return true;
    }
    if (k === 'f' && this.selected && e.shiftKey) {
      this.s.edit(() => (this.selected.flip = !this.selected.flip), false);
      this.draw();
      return true;
    }
    const tool = TOOLS.find((t) => t[3].toLowerCase() === k);
    if (tool) {
      this.tool = tool[0];
      this.s.render();
      return true;
    }
    return false;
  }

  layout(map) {
    if (this.view === 'top') {
      const cell = 14 * this.zoom;
      return { kind: 'top', cell, w: map.cols * cell, h: map.rows * cell };
    }
    const bb = ISO.bounds(map, this.rot);
    const M = 12;
    return { kind: 'iso', bb, M, w: Math.ceil(bb.w + M * 2), h: Math.ceil(bb.h + M * 2) };
  }

  marks(map, ents) {
    const iso = this.scene.iso;
    const out = new Map();
    for (const i of iso.deploy || []) out.set(`${i % map.cols},${Math.floor(i / map.cols)}`, 'deploy');
    if (iso.goalC >= 0) out.set(`${iso.goalC},${iso.goalR}`, 'goal');
    const sel = this.selected && ents.find((e) => e.place === this.selected);
    if (this.showRange && sel && sel.unit) {
      const units = ents.filter((e) => e.unit);
      const fake = { c: sel.c, r: sel.r, unit: { move: Number(sel.actor.props.move) || 4, leap: Number(sel.actor.props.leap) || 2, team: sel.unit.team } };
      const reach = ISO.reach(map, fake, units.filter((u) => u !== sel).map((u) => ({ c: u.c, r: u.r, unit: { team: u.unit.team, ko: false } })));
      for (const v of reach.values()) out.set(`${v.c},${v.r}`, 'move');
      for (const v of reach.values()) for (const [dx, dy] of ISO.DIRS) {
        const k = `${v.c + dx},${v.r + dy}`;
        if (!out.has(k) && ISO.inside(map, v.c + dx, v.r + dy)) out.set(k, 'range');
      }
      if (this.hover) {
        const fz = ISO.cellTop(map, sel.c, sel.r) + 1.2;
        const ok = ISO.lineOfSight(map, sel.c, sel.r, fz, this.hover.c, this.hover.r, ISO.cellTop(map, this.hover.c, this.hover.r) + 0.8);
        out.set(`${this.hover.c},${this.hover.r}`, ok ? 'ally' : 'range');
      }
    }
    if (sel) out.set(`${sel.c},${sel.r}`, 'select');
    return out;
  }

  heatMap(map) {
    const colors = ['#1d2a5c', '#24508c', '#2f7aa0', '#3a9a8a', '#5ab06a', '#8ac050', '#c8c84a', '#e0a040', '#e07038', '#d04a3a', '#b03050', '#faf6ef'];
    const terrains = colors.map((c, i) => ({ id: `h${i}`, name: '', top: c, side: '#2b1d17', pattern: 'flat', cost: 1 }));
    const t = new Uint8Array(map.h.length);
    for (let i = 0; i < t.length; i++) t[i] = Math.min(colors.length - 1, map.h[i]);
    return { ...map, t, terrains };
  }

  draw() {
    const canvas = this.canvas;
    if (!canvas || !canvas.isConnected) return;
    const sc = this.scene;
    let map = this.map();
    const ents = sc.entities.map((p) => this.pseudo(map, p)).filter(Boolean);
    const L = this.layout(map);
    this.L = L;
    const z = this.zoom;
    canvas.width = L.w * (L.kind === 'top' ? 1 : z);
    canvas.height = L.h * (L.kind === 'top' ? 1 : z);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = sc.iso.sky || '#2b3a52';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const marks = this.marks(map, ents);
    if (L.kind === 'top') this.drawTop(ctx, map, ents, marks, L);
    else {
      if (this.view === 'heat') map = this.heatMap(map);
      ctx.setTransform(z, 0, 0, z, 0, 0);
      const gfx = { sprites: { get: (id) => this.s.spriteArt(id) } };
      const ts = this.s.tilesetArt(sc.tileset);
      const tileset = ts?.sheet ? { sheet: ts.sheet, columns: ts.columns, count: ts.count, tw: ts.tw, th: ts.th } : null;
      const labels = this.showHeights
        ? (c, r, x, y, h) => {
            const text = String(h % 1 ? h.toFixed(1) : h);
            P.drawText(ctx, text, Math.round(x - P.textWidth(text) / 2), Math.round(y - 3), '#faf6ef', 1, '#1d1613');
          }
        : null;
      R.drawScene(ctx, ISO, map, this.showActors ? ents : [], { rot: this.rot, ox: -L.bb.x + L.M, oy: -L.bb.y + L.M, t: 0, gfx, marks, cursor: this.hover, outline: this.showGrid && sc.iso.outline !== false, tileset, cut: this.cut, cutAlpha: 0.12, labels, floor: -1 });
      if (this.showActors) {
        for (const e of ents) {
          if (e.place === this.selected) {
            const p = ISO.project(map, e.c + 0.5, e.r + 0.5, e.z + e.tall + 0.6, this.rot);
            const x = Math.round(p.x - L.bb.x + L.M);
            const y = Math.round(p.y - L.bb.y + L.M);
            ctx.fillStyle = '#f6e4a6';
            ctx.fillRect(x - 2, y - 3, 5, 1);
            ctx.fillRect(x - 1, y - 2, 3, 1);
            ctx.fillRect(x, y - 1, 1, 1);
          }
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    this.drawMini(map);
    this.drawProfile(map);
    if (!this.hover) this.status(null);
  }

  drawTop(ctx, map, ents, marks, L) {
    const cell = L.cell;
    const max = Math.max(1, ...map.h);
    for (let r = 0; r < map.rows; r++) {
      for (let c = 0; c < map.cols; c++) {
        const i = ISO.idx(map, c, r);
        const ter = map.terrains[map.t[i]] || map.terrains[0];
        const h = map.h[i];
        const k = 0.55 + (h / max) * 0.6;
        const base = R.rgb(ter.top).map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
        ctx.fillStyle = `rgb(${base.join(',')})`;
        ctx.fillRect(c * cell, r * cell, cell, cell);
        const mark = marks.get(`${c},${r}`);
        if (mark) {
          const col = R.HIGHLIGHT[mark] || [255, 255, 255];
          ctx.fillStyle = `rgba(${col.join(',')},0.4)`;
          ctx.fillRect(c * cell, r * cell, cell, cell);
        }
        if (this.showHeights && cell >= 12) P.drawText(ctx, String(h), c * cell + 2, r * cell + 2, '#faf6ef', 1, '#1d1613');
        if (map.s[i]) {
          const cx = c * cell + cell / 2;
          const cy = r * cell + cell / 2;
          const q = Math.max(2, Math.floor(cell / 5));
          const [dx, dy] = [null, [0, -1], [1, 0], [0, 1], [-1, 0]][map.s[i]];
          ctx.fillStyle = '#f6e4a6';
          ctx.beginPath();
          ctx.moveTo(cx + dx * q * 1.5, cy + dy * q * 1.5);
          ctx.lineTo(cx - dy * q - dx * q, cy + dx * q - dy * q);
          ctx.lineTo(cx + dy * q - dx * q, cy - dx * q - dy * q);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    if (this.showGrid) {
      ctx.strokeStyle = 'rgba(29,22,19,0.35)';
      ctx.beginPath();
      for (let c = 1; c < map.cols; c++) {
        ctx.moveTo(c * cell + 0.5, 0);
        ctx.lineTo(c * cell + 0.5, map.rows * cell);
      }
      for (let r = 1; r < map.rows; r++) {
        ctx.moveTo(0, r * cell + 0.5);
        ctx.lineTo(map.cols * cell, r * cell + 0.5);
      }
      ctx.stroke();
    }
    if (this.showActors) {
      for (const e of ents) {
        const art = e.sprite ? this.s.spriteArt(e.sprite.id) : null;
        if (art) {
          const k = Math.min(cell / art.w, cell / art.h);
          ctx.drawImage(art.canvases[e.frame] || art.canvases[0], e.c * cell + (cell - art.w * k) / 2, e.r * cell + (cell - art.h * k) / 2, art.w * k, art.h * k);
        } else {
          ctx.fillStyle = '#e8b840';
          ctx.fillRect(e.c * cell + 2, e.r * cell + 2, cell - 4, cell - 4);
        }
        if (e.unit) {
          ctx.strokeStyle = ISO.TEAM_COLORS[e.unit.team] || '#fff';
          ctx.strokeRect(e.c * cell + 1.5, e.r * cell + 1.5, cell - 3, cell - 3);
        }
      }
    }
    if (this.hover) {
      ctx.strokeStyle = '#faf6ef';
      ctx.lineWidth = 2;
      const rad = ['raise', 'lower', 'level', 'smooth', 'paint'].includes(this.tool) ? this.brush - 1 : 0;
      ctx.strokeRect((this.hover.c - rad) * cell + 1, (this.hover.r - rad) * cell + 1, (rad * 2 + 1) * cell - 2, (rad * 2 + 1) * cell - 2);
      ctx.lineWidth = 1;
    }
  }

  drawMini(map) {
    const c = this.minimap;
    if (!c || !c.isConnected) return;
    const ctx = c.getContext('2d');
    const k = Math.max(1, Math.floor(Math.min(c.width / map.cols, c.height / map.rows)));
    ctx.clearRect(0, 0, c.width, c.height);
    const max = Math.max(1, ...map.h);
    for (let r = 0; r < map.rows; r++) for (let q = 0; q < map.cols; q++) {
      const i = ISO.idx(map, q, r);
      const ter = map.terrains[map.t[i]] || map.terrains[0];
      const s = 0.55 + (map.h[i] / max) * 0.6;
      ctx.fillStyle = `rgb(${R.rgb(ter.top).map((v) => Math.min(255, Math.round(v * s))).join(',')})`;
      ctx.fillRect(q * k, r * k, k, k);
    }
    for (const p of this.scene.entities) {
      const a = this.actorOf(p);
      ctx.fillStyle = a?.behavior === 'unit' ? ISO.TEAM_COLORS[p.team || a.props.team] || '#fff' : '#faf6ef';
      ctx.fillRect(Math.floor((p.x + 8) / 16) * k, Math.floor((p.y + 8) / 16) * k, k, k);
    }
    if (this.hover) {
      ctx.strokeStyle = '#f6e4a6';
      ctx.strokeRect(this.hover.c * k + 0.5, this.hover.r * k + 0.5, k, k);
    }
    this.miniK = k;
  }

  drawProfile(map) {
    const c = this.profile;
    if (!c || !c.isConnected) return;
    const wanted = Math.max(160, Math.floor(c.clientWidth || 320));
    if (c.width !== wanted) c.width = wanted;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1d1613';
    ctx.fillRect(0, 0, c.width, c.height);
    const row = this.hover ? this.hover.r : Math.floor(map.rows / 2);
    const w = c.width / map.cols;
    const max = Math.max(4, ...map.h);
    for (let q = 0; q < map.cols; q++) {
      const i = ISO.idx(map, q, row);
      const ter = map.terrains[map.t[i]] || map.terrains[0];
      const h = ((map.h[i] + (map.s[i] ? 0.5 : 0)) / (max + 1)) * (c.height - 12);
      ctx.fillStyle = ter.side;
      ctx.fillRect(Math.floor(q * w), c.height - h, Math.ceil(w) - 1, h);
      ctx.fillStyle = ter.top;
      ctx.fillRect(Math.floor(q * w), c.height - h, Math.ceil(w) - 1, 3);
      if (this.hover && q === this.hover.c) {
        ctx.strokeStyle = '#f6e4a6';
        ctx.strokeRect(Math.floor(q * w) + 0.5, 0.5, Math.ceil(w) - 2, c.height - 1);
      }
    }
    P.drawText(ctx, `PERFIL DA LINHA ${row + 1}`, 4, 3, '#c9d4e8');
  }

  cellFrom(e) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = this.canvas.width / rect.width;
    const sy = this.canvas.height / rect.height;
    const px = (e.clientX - rect.left) * sx;
    const py = (e.clientY - rect.top) * sy;
    const map = this.map();
    const L = this.L || this.layout(map);
    if (L.kind === 'top') {
      const c = Math.floor(px / L.cell);
      const r = Math.floor(py / L.cell);
      return ISO.inside(map, c, r) ? { c, r, px, py } : null;
    }
    const x = px / this.zoom + L.bb.x - L.M;
    const y = py / this.zoom + L.bb.y - L.M;
    const hit = ISO.pick(map, this.rot, x, y);
    return hit ? { ...hit, px: x, py: y } : null;
  }

  miniPointer(e) {
    const rect = this.minimap.getBoundingClientRect();
    const k = this.miniK || 1;
    const c = Math.floor(((e.clientX - rect.left) * (this.minimap.width / rect.width)) / k);
    const r = Math.floor(((e.clientY - rect.top) * (this.minimap.height / rect.height)) / k);
    const sc = this.scene;
    if (c < 0 || r < 0 || c >= sc.cols || r >= sc.rows) return;
    this.hover = { c, r };
    this.draw();
  }

  entityAtCell(c, r) {
    const list = this.scene.entities;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      if (Math.floor((p.x + 8) / 16) === c && Math.floor((p.y + 8) / 16) === r) return p;
    }
    return null;
  }

  sculpt(cells, mode) {
    const iso = this.scene.iso;
    let changed = false;
    for (const i of cells) {
      const before = iso.heights[i];
      if (mode === 'raise') iso.heights[i] = Math.min(ISO_MAX_LEVEL, before + 1);
      else if (mode === 'lower') iso.heights[i] = Math.max(0, before - 1);
      else if (mode === 'level') iso.heights[i] = Math.max(0, Math.min(ISO_MAX_LEVEL, this.level));
      if (iso.heights[i] !== before) changed = true;
    }
    if (mode === 'smooth') {
      const before = iso.heights.join();
      smoothHeights({ cols: this.scene.cols, rows: this.scene.rows, heights: iso.heights }, cells);
      changed = before !== iso.heights.join();
    }
    return changed;
  }

  apply(cell, right, first) {
    const sc = this.scene;
    const iso = sc.iso;
    const i = cell.r * sc.cols + cell.c;
    const cells = brushCells(sc.cols, sc.rows, cell.c, cell.r, this.brush, this.shape);
    const key = `${cell.c},${cell.r}`;
    if (!first && this.drag?.last === key) return false;
    if (this.drag) this.drag.last = key;
    if (this.tool === 'raise' || this.tool === 'lower') return this.sculpt(cells, right ? (this.tool === 'raise' ? 'lower' : 'raise') : this.tool);
    if (this.tool === 'level') return this.sculpt(cells, 'level');
    if (this.tool === 'smooth') return this.sculpt(cells, 'smooth');
    if (this.tool === 'paint') {
      let changed = false;
      for (const j of cells) if (iso.terrain[j] !== this.terrain) {
        iso.terrain[j] = this.terrain;
        changed = true;
      }
      return changed;
    }
    if (this.tool === 'fill' && first) {
      const from = iso.terrain[i];
      const h = iso.heights[i];
      const list = floodCells({ cols: sc.cols, rows: sc.rows }, i, (j) => iso.terrain[j] === from && (!right || iso.heights[j] === h));
      for (const j of list) iso.terrain[j] = this.terrain;
      return list.length > 0;
    }
    if (this.tool === 'pick' && first) {
      this.level = iso.heights[i];
      this.terrain = iso.terrain[i];
      notify(`Altura ${this.level} e terreno ${this.terrains()[this.terrain]?.name || ''} escolhidos.`, 'info', 1600);
      this.tool = 'paint';
      this.s.render();
      return false;
    }
    if (this.tool === 'goal' && first) {
      if (right || (iso.goalC === cell.c && iso.goalR === cell.r)) iso.goalC = iso.goalR = -1;
      else {
        iso.goalC = cell.c;
        iso.goalR = cell.r;
      }
      return true;
    }
    if (this.tool === 'deploy') {
      const has = iso.deploy.includes(i);
      if (right || (first && has)) {
        if (!has) return false;
        iso.deploy = iso.deploy.filter((x) => x !== i);
        this.drag.mode = 'remove';
      } else if (!has && this.drag?.mode !== 'remove') iso.deploy.push(i);
      else return false;
      return true;
    }
    if (this.tool === 'ramp') {
      if (right) {
        let changed = false;
        for (const j of cells) if (iso.slopes[j]) {
          iso.slopes[j] = 0;
          changed = true;
        }
        return changed;
      }
      if (first) {
        this.drag.rampFrom = cell;
        return false;
      }
      const from = this.drag.rampFrom;
      if (!from || (from.c === cell.c && from.r === cell.r)) return false;
      const dc = cell.c - from.c;
      const dr = cell.r - from.r;
      const dir = Math.abs(dc) >= Math.abs(dr) ? (dc > 0 ? 2 : 4) : dr > 0 ? 3 : 1;
      iso.slopes[from.r * sc.cols + from.c] = dir;
      this.drag.rampFrom = cell;
      return true;
    }
    if (this.tool === 'actor' && first) {
      const hit = this.entityAtCell(cell.c, cell.r);
      if (right) {
        if (hit) sc.entities = sc.entities.filter((x) => x !== hit);
        if (this.selected === hit) this.selected = null;
        return Boolean(hit);
      }
      if (!this.s.brushActor) {
        notify('Escolha um ator na lista da direita.', 'warning');
        return false;
      }
      const item = { id: newId('obj'), actor: this.s.brushActor, x: cell.c * 16, y: cell.r * 16, flip: false, face: 2 };
      sc.entities.push(item);
      this.selected = item;
      return true;
    }
    if (this.tool === 'select') {
      if (first) {
        const hit = this.entityAtCell(cell.c, cell.r);
        if (right && hit) {
          sc.entities = sc.entities.filter((x) => x !== hit);
          this.selected = null;
          return true;
        }
        this.selected = hit;
        this.drag.moving = Boolean(hit);
        return false;
      }
      if (this.drag.moving && this.selected) {
        const nx = cell.c * 16;
        const ny = cell.r * 16;
        if (this.selected.x === nx && this.selected.y === ny) return false;
        this.selected.x = nx;
        this.selected.y = ny;
        return true;
      }
    }
    return false;
  }

  pointer(e, phase) {
    const cell = this.cellFrom(e);
    const right = e.button === 2 || (e.buttons & 2) === 2;
    if (phase === 'down') {
      this.canvas.setPointerCapture(e.pointerId);
      this.s.remember();
      this.drag = { right, last: '', changed: false };
      if (cell) this.drag.changed = this.apply(cell, right, true) || this.drag.changed;
      this.hover = cell;
      this.status(cell);
      this.draw();
      return;
    }
    if (phase === 'move') {
      const moved = (cell?.c !== this.hover?.c || cell?.r !== this.hover?.r);
      this.hover = cell;
      if (this.drag && cell && moved) this.drag.changed = this.apply(cell, this.drag.right, false) || this.drag.changed;
      if (moved) {
        this.status(cell);
        this.draw();
      }
      return;
    }
    if (phase === 'up') {
      const changed = this.drag?.changed;
      this.drag = null;
      if (!changed) this.s.undoStack.pop();
      this.s.changed(false);
      const keep = this.s.body.querySelector('.jogo-iso .jogo-lado');
      if (keep) {
        const insp = keep.querySelector('.jogo-inspetor');
        const next = this.inspector();
        if (insp && next) insp.replaceWith(next);
        else if (insp) insp.remove();
        else if (next) keep.append(next);
      }
      this.draw();
    }
  }

  status(cell) {
    const sc = this.scene;
    const line = this.s.statusLine;
    if (!line) return;
    if (!cell) {
      line.textContent = `${sc.cols}×${sc.rows} células · ${sc.entities.length} atores · girado ${this.rot * 90}°`;
      return;
    }
    const i = cell.r * sc.cols + cell.c;
    const ter = this.terrains()[sc.iso.terrain[i]];
    const hit = this.entityAtCell(cell.c, cell.r);
    line.textContent = `coluna ${cell.c + 1}, linha ${cell.r + 1} · altura ${sc.iso.heights[i]}${sc.iso.slopes[i] ? ` · rampa ${SLOPE_ARROW[sc.iso.slopes[i]]}` : ''} · ${ter?.name || ''}${hit ? ` · ${this.actorOf(hit)?.name || ''}` : ''} · girado ${this.rot * 90}°`;
  }

  async generate() {
    const sc = this.scene;
    const kind = select(TERRAIN_PRESETS, 'hills', () => {});
    const height = numberInput(6, () => {}, { min: 1, max: ISO_MAX_LEVEL });
    const seed = numberInput(Math.floor(Math.random() * 9999), () => {}, { min: 0, max: 999999 });
    const water = el('input', { type: 'checkbox', checked: true });
    const r = await openDialog({
      title: 'Gerar terreno',
      body: el('div', { class: 'jogo-form' }, field('Tipo', kind), el('div', { class: 'jogo-linha' }, field('Altura máxima', height), field('Semente', seed)), el('label', { class: 'jogo-check' }, water, el('span', {}, 'Com água')), el('p', { class: 'jogo-dica' }, 'Substitui alturas, terrenos e rampas da cena. Dá para desfazer com Ctrl+Z.')),
      actions: [
        { label: 'Cancelar', value: null },
        { label: 'Gerar', primary: true, send: true, action: () => ({ kind: kind.value, maxHeight: Number(height.value) || 6, seed: Number(seed.value) || 1, water: water.checked }) },
      ],
    });
    if (!r) return;
    this.s.edit(() => {
      const out = generateTerrain(r.kind, sc.cols, sc.rows, this.terrains(), r);
      sc.iso.heights = out.heights;
      sc.iso.terrain = out.terrain;
      sc.iso.slopes = out.slopes;
    });
  }

  autoRamps() {
    const sc = this.scene;
    let n = 0;
    this.s.edit(() => {
      n = autoRamps({ cols: sc.cols, rows: sc.rows, heights: sc.iso.heights, slopes: sc.iso.slopes }, 1);
    });
    notify(n ? `${n} rampas colocadas.` : 'Nenhum degrau de um nível para virar rampa.', 'info');
  }
}
