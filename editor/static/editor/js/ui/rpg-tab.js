import { el } from './util.js';
import { field, select, numberInput, textInput, checkbox, button } from './studio-kit.js';
import { rpgCore } from '../core/game/rpg.js';
import { isoRenderer } from './iso-render.js';
import { PARTICLE_PRESETS } from '../core/game/project.js';
import { SKILL_KINDS, SKILL_TARGETS, SKILL_SHAPES, ELEMENTS, STATUSES, ITEM_KINDS, TERRAIN_PATTERNS, BATTLE_SYSTEMS, ATB_MODES, normalizeSkill, normalizeItem, normalizeTerrain } from '../core/game/rpg-data.js';

const SECTIONS = [
  ['party', 'Grupo'],
  ['skills', 'Habilidades'],
  ['items', 'Itens'],
  ['troops', 'Tropas'],
  ['terrains', 'Terrenos'],
  ['battle', 'Batalha'],
];
const R = rpgCore();
const ISO_R = isoRenderer();

const uid = (prefix, list) => {
  let n = list.length + 1;
  while (list.some((x) => x.id === `${prefix}_${n}`)) n++;
  return `${prefix}_${n}`;
};

export class RpgTab {
  constructor(studio) {
    this.s = studio;
    this.section = 'party';
    this.pick = { skills: 0, items: 0, troops: 0, terrains: 0 };
    this.calc = { a: '', b: '', skill: 0, facing: 'front', height: 0 };
  }

  get rpg() {
    return this.s.game.rpg;
  }

  edit(fn, render = true) {
    this.s.edit(fn, render);
  }

  tab() {
    const nav = el(
      'nav',
      { class: 'jogo-subabas', role: 'tablist', 'aria-label': 'Partes do RPG' },
      SECTIONS.map(([id, label]) => el('button', { type: 'button', role: 'tab', class: `jogo-subaba${this.section === id ? ' ativa' : ''}`, 'aria-selected': String(this.section === id), onclick: () => ((this.section = id), this.s.render()) }, label)),
    );
    const body = this[this.section]();
    return el('section', { class: 'jogo-painel jogo-rpg' }, nav, el('p', { class: 'jogo-dica' }, 'Dados compartilhados pelas cenas isométricas e de RPG: quem está no grupo, habilidades, itens, tropas de inimigos, terrenos e regras de batalha.'), body);
  }

  after() {
    for (const c of this.s.body.querySelectorAll('canvas[data-terreno]')) {
      const t = this.rpg.terrains[Number(c.dataset.terreno)];
      if (!t) continue;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, c.width, c.height);
      const top = ISO_R.topArt(t, 32, 16, 8, '', 0, 0, true);
      const left = ISO_R.sideArt(t, 32, 16, 8, 'left', 0, true);
      const right = ISO_R.sideArt(t, 32, 16, 8, 'right', 0, true);
      const k = Math.floor(c.width / 32);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      for (let l = 0; l < 2; l++) {
        ctx.drawImage(left, 0, 24 - l * 8);
        ctx.drawImage(right, 16, 24 - l * 8);
      }
      ctx.drawImage(top, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  }

  units() {
    return this.s.game.actors.filter((a) => a.behavior === 'unit');
  }

  listColumn(kind, items, label, add) {
    const idx = Math.min(this.pick[kind], Math.max(0, items.length - 1));
    this.pick[kind] = idx;
    const list = this.rpg[kind];
    return el(
      'aside',
      { class: 'jogo-lado' },
      el('h3', {}, label),
      el(
        'ul',
        { class: 'jogo-lista', role: 'listbox' },
        items.map((x, i) => el('li', {}, el('button', { type: 'button', role: 'option', class: `jogo-item${i === idx ? ' ativo' : ''}`, 'aria-selected': String(i === idx), onclick: () => ((this.pick[kind] = i), this.s.render()) }, x))),
      ),
      el(
        'div',
        { class: 'jogo-botoes' },
        button('Nova', () => this.edit(() => {
          list.push(add());
          this.pick[kind] = list.length - 1;
        }), { iconName: 'plus' }),
        list.length ? button('Duplicar', () => this.edit(() => {
          const copy = JSON.parse(JSON.stringify(list[idx]));
          copy.id = uid(copy.id, list);
          copy.name = `${copy.name} (cópia)`.slice(0, 40);
          list.splice(idx + 1, 0, copy);
          this.pick[kind] = idx + 1;
        }), { iconName: 'duplicate' }) : null,
        list.length ? button('Subir', () => idx > 0 && this.edit(() => {
          [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
          this.pick[kind] = idx - 1;
        }), { iconName: 'up' }) : null,
        list.length ? button('Excluir', () => this.edit(() => {
          list.splice(idx, 1);
          this.pick[kind] = Math.max(0, idx - 1);
        }), { iconName: 'trash', danger: true }) : null,
      ),
    );
  }

  party() {
    const rpg = this.rpg;
    const g = this.s.game;
    const units = this.units();
    const members = rpg.party.map((id) => g.actors.find((a) => a.id === id)).filter(Boolean);
    const rows = members.map((a, i) =>
      el(
        'div',
        { class: 'jogo-membro' },
        this.s.preview(a.sprite, a.anims?.idle || '', 40),
        el('div', {}, el('strong', {}, a.name), el('small', { class: 'jogo-dica' }, `${a.props.job || 'sem classe'} · NV ${a.props.level} · HP ${a.props.hp} · MP ${a.props.mp} · ATQ ${a.props.atk} · MAG ${a.props.mag} · VEL ${a.props.spd}`), el('small', { class: 'jogo-dica' }, a.props.skills || '')),
        el(
          'div',
          { class: 'jogo-botoes' },
          i ? button('', () => this.edit(() => ([rpg.party[i - 1], rpg.party[i]] = [rpg.party[i], rpg.party[i - 1]])), { iconName: 'up', title: 'Subir (o primeiro é o líder)' }) : null,
          button('', () => this.edit(() => rpg.party.splice(i, 1)), { iconName: 'trash', danger: true, title: 'Tirar do grupo' }),
          button('Editar ator', () => {
            this.s.actorId = a.id;
            this.s.switchTab('actors');
          }),
        ),
      ),
    );
    const free = units.filter((a) => !rpg.party.includes(a.id) && a.props.team !== 'enemy');
    const addSel = select([['', free.length ? 'Escolha uma unidade…' : '(crie atores do tipo Unidade de RPG)'], ...free.map((a) => [a.id, a.name])], '', (v) => v && rpg.party.length < 8 && this.edit(() => rpg.party.push(v)));
    const inventory = rpg.inventory.map((slot, i) =>
      el(
        'div',
        { class: 'jogo-linha' },
        select(rpg.items.map((it) => [it.id, it.name]), slot.item, (v) => this.edit(() => (slot.item = v), false)),
        numberInput(slot.count, (v) => this.edit(() => (slot.count = Math.round(v)), false), { min: 1, max: 99 }),
        button('', () => this.edit(() => rpg.inventory.splice(i, 1)), { iconName: 'trash', danger: true, title: 'Tirar da mochila' }),
      ),
    );
    const expRows = Array.from({ length: 10 }, (_, i) => el('tr', {}, el('td', {}, `${i + 1} → ${i + 2}`), el('td', { class: 'mono' }, String(R.expToNext(i + 1)))));
    return el(
      'div',
      { class: 'jogo-rpg-grid' },
      el(
        'div',
        { class: 'jogo-form' },
        el('h3', {}, 'Grupo (o primeiro é o líder)'),
        rows.length ? rows : el('p', { class: 'jogo-vazio' }, 'Ninguém no grupo ainda.'),
        field('Acrescentar ao grupo', addSel, 'Até 8 membros. Os 4 primeiros aparecem no mapa seguindo o líder.'),
      ),
      el(
        'div',
        { class: 'jogo-form' },
        el('h3', {}, 'Começo do jogo'),
        field('Ouro inicial', numberInput(rpg.gold, (v) => this.edit(() => (rpg.gold = Math.round(v)), false), { min: 0, max: 9999999 })),
        el('h3', {}, 'Mochila inicial'),
        inventory.length ? inventory : el('p', { class: 'jogo-vazio' }, 'Mochila vazia.'),
        rpg.items.length ? button('Acrescentar item', () => this.edit(() => rpg.inventory.push({ item: rpg.items[0].id, count: 1 })), { iconName: 'plus' }) : null,
        el('h3', {}, 'Experiência por nível'),
        el('table', { class: 'jogo-tabela' }, el('thead', {}, el('tr', {}, el('th', {}, 'Nível'), el('th', {}, 'EXP'))), el('tbody', {}, expRows)),
      ),
    );
  }

  skills() {
    const rpg = this.rpg;
    const list = rpg.skills;
    const col = this.listColumn('skills', list.map((s) => [el('span', {}, s.name), el('small', { class: 'jogo-selo' }, SKILL_KINDS.find((k) => k[0] === s.kind)?.[1].split(' ')[0] || s.kind)]), 'Habilidades', () => normalizeSkill({ id: uid('habilidade', list), name: 'Nova habilidade' }));
    const s = list[this.pick.skills];
    if (!s) return el('div', { class: 'jogo-rpg-duo' }, col, el('p', { class: 'jogo-vazio' }, 'Crie uma habilidade.'));
    const set = (k, cast = (x) => x) => (v) => this.edit(() => (s[k] = cast(v)), false);
    const party = rpg.party.map((id) => this.s.game.actors.find((a) => a.id === id)).filter(Boolean);
    const combo = String(s.combo || '').split(',').map((x) => x.trim()).filter(Boolean);
    const form = el(
      'div',
      { class: 'jogo-form' },
      el('div', { class: 'jogo-linha' }, field('Nome', textInput(s.name, (v) => this.edit(() => (s.name = v.trim().slice(0, 40) || s.name)), 40)), field('Código', el('code', { class: 'mono' }, s.id))),
      field('Descrição', textInput(s.desc, set('desc'), 120)),
      el('div', { class: 'jogo-linha' }, field('Tipo', select(SKILL_KINDS, s.kind, set('kind'))), field('Elemento', select(ELEMENTS, s.element, set('element')))),
      el('div', { class: 'jogo-linha' }, field('Poder (%)', numberInput(s.power, set('power'), { min: 0, max: 9999 })), field('Custo de MP', numberInput(s.mp, set('mp'), { min: 0, max: 999 })), field('Golpes', numberInput(s.hits, set('hits'), { min: 1, max: 8 }))),
      el('div', { class: 'jogo-linha' }, field('Alvo', select(SKILL_TARGETS, s.target, set('target'))), field('Área', select(SKILL_SHAPES, s.shape, set('shape')))),
      el('h3', {}, 'Alcance no mapa isométrico'),
      el('div', { class: 'jogo-linha' }, field('Distância mínima', numberInput(s.rangeMin, set('rangeMin'), { min: 0, max: 20 })), field('Distância máxima', numberInput(s.rangeMax, set('rangeMax'), { min: 0, max: 20 })), field('Raio da área', numberInput(s.area, set('area'), { min: 0, max: 6 })), field('Tolerância de altura', numberInput(s.vertical, set('vertical'), { min: 0, max: 31 }))),
      el('div', { class: 'jogo-rpg-alcance' }, this.rangeDiagram(s)),
      el('h3', {}, 'Efeito de estado'),
      el('div', { class: 'jogo-linha' }, field('Estado', select(STATUSES, s.status, set('status'))), field('Chance (%)', numberInput(s.chance, set('chance'), { min: 0, max: 100 })), field('Duração (turnos)', numberInput(s.turns, set('turns'), { min: 1, max: 20 }))),
      el('h3', {}, 'Aparência'),
      el('div', { class: 'jogo-linha' }, field('Partículas', select(PARTICLE_PRESETS, s.effect, set('effect'))), field('Cor', this.s.colorInput(s.color, set('color'))), field('Som', select(this.s.soundOptions('(o do ator)'), s.sound, set('sound')))),
      el('h3', {}, 'Técnica em grupo (estilo Chrono Trigger)'),
      party.length
        ? el('div', { class: 'jogo-escolhas' }, party.map((a) => checkbox(combo.includes(a.id), (v) => this.edit(() => (s.combo = (v ? [...combo, a.id] : combo.filter((x) => x !== a.id)).join(',')), false), a.name)))
        : el('p', { class: 'jogo-dica' }, 'Monte o grupo para criar técnicas em dupla ou trio.'),
      el('p', { class: 'jogo-dica' }, 'Marque 2 ou 3 membros: a técnica aparece para eles quando todos estiverem prontos, gasta a vez de todos e soma a força.'),
      this.calculator(s),
    );
    return el('div', { class: 'jogo-rpg-duo' }, col, form);
  }

  rangeDiagram(s) {
    const n = Math.min(9, s.rangeMax + s.area + 1);
    const size = n * 2 + 1;
    const cells = [];
    const reach = new Set();
    for (let r = -n; r <= n; r++) for (let c = -n; c <= n; c++) {
      const d = Math.abs(c) + Math.abs(r);
      const inLine = s.shape !== 'line' || c === 0 || r === 0;
      if (d >= s.rangeMin && d <= s.rangeMax && inLine) reach.add(`${c},${r}`);
    }
    const target = s.shape === 'line' ? [s.rangeMax, 0] : [Math.min(s.rangeMax, n), 0];
    const area = new Set();
    if (s.shape === 'line') for (let k = 1; k <= s.rangeMax; k++) area.add(`${k},0`);
    else for (let r = -s.area; r <= s.area; r++) for (let c = -s.area; c <= s.area; c++) {
      if (s.shape === 'diamond' && Math.abs(c) + Math.abs(r) > s.area) continue;
      if (s.shape === 'cross' && c && r) continue;
      if (s.shape === 'single' && (c || r)) continue;
      area.add(`${target[0] + c},${target[1] + r}`);
    }
    for (let r = -n; r <= n; r++) for (let c = -n; c <= n; c++) {
      const k = `${c},${r}`;
      const cls = !c && !r ? 'eu' : area.has(k) ? 'area' : reach.has(k) ? 'alcance' : '';
      cells.push(el('span', { class: `jogo-celula ${cls}` }));
    }
    return el('div', { class: 'jogo-diagrama', style: { gridTemplateColumns: `repeat(${size}, 10px)` }, title: 'Azul: quem usa. Vermelho: alcance. Amarelo: área atingida.' }, cells);
  }

  calculator(skill) {
    const units = this.units();
    if (units.length < 1) return null;
    const c = this.calc;
    if (!units.some((u) => u.id === c.a)) c.a = units[0].id;
    if (!units.some((u) => u.id === c.b)) c.b = (units.find((u) => u.props.team === 'enemy') || units[0]).id;
    const A = units.find((u) => u.id === c.a);
    const B = units.find((u) => u.id === c.b);
    const ua = R.makeUnit(A, this.rpg);
    const ub = R.makeUnit(B, this.rpg);
    const cfg = this.rpg.battle;
    const est = R.estimate(ua, ub, skill, { facing: c.facing, height: c.height, config: cfg });
    const out = est.heal ? `Cura ${est.amount}` : skill.kind === 'status' ? `Acerto ${est.hit}%` : `Dano ${est.amount} (±${cfg.variance}%) · acerto ${est.hit}% · ${est.amount >= ub.hp ? 'derruba' : `${Math.ceil(ub.hp / Math.max(1, est.amount))} golpes para derrubar`}`;
    const rerender = () => this.s.render();
    return el(
      'div',
      { class: 'jogo-form jogo-calculadora' },
      el('h3', {}, 'Calculadora de dano'),
      el(
        'div',
        { class: 'jogo-linha' },
        field('Quem usa', select(units.map((u) => [u.id, u.name]), c.a, (v) => ((c.a = v), rerender()))),
        field('Alvo', select(units.map((u) => [u.id, u.name]), c.b, (v) => ((c.b = v), rerender()))),
        field('Golpe por', select([['front', 'Frente'], ['side', 'Lado'], ['back', 'Costas']], c.facing, (v) => ((c.facing = v), rerender()))),
        field('Diferença de altura', numberInput(c.height, (v) => ((c.height = Math.round(v)), rerender()), { min: -10, max: 10 })),
      ),
      el('p', { class: 'jogo-resultado mono' }, out),
    );
  }

  items() {
    const rpg = this.rpg;
    const list = rpg.items;
    const col = this.listColumn('items', list.map((s) => [el('span', {}, s.name), el('small', { class: 'jogo-selo' }, `${s.price}`)]), 'Itens', () => normalizeItem({ id: uid('item', list), name: 'Novo item', price: 10 }));
    const s = list[this.pick.items];
    if (!s) return el('div', { class: 'jogo-rpg-duo' }, col, el('p', { class: 'jogo-vazio' }, 'Crie um item.'));
    const set = (k) => (v) => this.edit(() => (s[k] = v), false);
    const form = el(
      'div',
      { class: 'jogo-form' },
      el('div', { class: 'jogo-linha' }, field('Nome', textInput(s.name, (v) => this.edit(() => (s.name = v.trim().slice(0, 40) || s.name)), 40)), field('Código', el('code', { class: 'mono' }, s.id))),
      field('Descrição', textInput(s.desc, set('desc'), 120)),
      el('div', { class: 'jogo-linha' }, field('Tipo', select(ITEM_KINDS, s.kind, set('kind'))), field('Poder', numberInput(s.power, set('power'), { min: 0, max: 9999 })), field('Preço', numberInput(s.price, set('price'), { min: 0, max: 999999 }))),
      el('div', { class: 'jogo-linha' }, field('Estado (para Curar ou Dar estado)', select(STATUSES, s.status, set('status'))), field('Partículas', select(PARTICLE_PRESETS, s.effect, set('effect')))),
      el('p', { class: 'jogo-dica' }, 'Recupera vida e magia somam o poder. Reviver usa o poder como % da vida. Causa dano tira o poder do alvo. Itens-chave ficam só na mochila. Vende pela metade do preço.'),
    );
    return el('div', { class: 'jogo-rpg-duo' }, col, form);
  }

  troops() {
    const rpg = this.rpg;
    const g = this.s.game;
    const list = rpg.troops;
    const col = this.listColumn('troops', list.map((t) => [el('span', {}, t.name), el('small', { class: 'jogo-selo' }, String(t.members.length))]), 'Tropas', () => ({ id: uid('tropa', list), name: 'Nova tropa', members: [] }));
    const t = list[this.pick.troops];
    if (!t) return el('div', { class: 'jogo-rpg-duo' }, col, el('p', { class: 'jogo-vazio' }, 'Crie uma tropa de inimigos.'));
    const enemies = this.units();
    const members = t.members.map((id, i) => {
      const a = g.actors.find((x) => x.id === id);
      return el('div', { class: 'jogo-membro' }, this.s.preview(a?.sprite, a?.anims?.idle || '', 40), el('div', {}, el('strong', {}, a?.name || id), el('small', { class: 'jogo-dica' }, a ? `HP ${a.props.hp} · ATQ ${a.props.atk} · EXP ${a.props.exp} · ouro ${a.props.gold}` : '')), button('', () => this.edit(() => t.members.splice(i, 1)), { iconName: 'trash', danger: true, title: 'Tirar da tropa' }));
    });
    const used = g.scenes.filter((sc) => sc.rpg?.encounters?.some((l) => l.includes(t.id))).map((sc) => sc.name);
    const foes = g.actors.filter((a) => a.behavior === 'foe' && a.props.troop === t.id).map((a) => a.name);
    const form = el(
      'div',
      { class: 'jogo-form' },
      el('div', { class: 'jogo-linha' }, field('Nome', textInput(t.name, (v) => this.edit(() => (t.name = v.trim().slice(0, 40) || t.name)), 40)), field('Código', el('code', { class: 'mono' }, t.id))),
      el('h3', {}, 'Inimigos (até 8)'),
      members.length ? members : el('p', { class: 'jogo-vazio' }, 'Tropa vazia.'),
      t.members.length < 8 ? field('Acrescentar', select([['', enemies.length ? 'Escolha uma unidade…' : '(crie atores do tipo Unidade de RPG)'], ...enemies.map((a) => [a.id, a.name])], '', (v) => v && this.edit(() => t.members.push(v)))) : null,
      el('p', { class: 'jogo-dica' }, `Aparece em: ${[...used.map((n) => `encontros de ${n}`), ...foes.map((n) => `inimigo de mapa ${n}`)].join(', ') || 'nenhum lugar ainda'}.`),
    );
    return el('div', { class: 'jogo-rpg-duo' }, col, form);
  }

  terrains() {
    const rpg = this.rpg;
    const list = rpg.terrains;
    const col = this.listColumn('terrains', list.map((t, i) => [el('canvas', { width: 32, height: 40, class: 'jogo-terreno-mini', data: { terreno: String(i) } }), el('span', {}, t.name)]), 'Terrenos', () => normalizeTerrain({ id: uid('terreno', list), name: 'Novo terreno', top: '#8a9a4a', side: '#6d4c34' }));
    const t = list[this.pick.terrains];
    if (!t) return el('div', { class: 'jogo-rpg-duo' }, col, el('p', { class: 'jogo-vazio' }, 'Crie um terreno.'));
    const set = (k) => (v) => this.edit(() => (t[k] = v));
    const form = el(
      'div',
      { class: 'jogo-form' },
      el('div', { class: 'jogo-linha' }, field('Nome', textInput(t.name, (v) => this.edit(() => (t.name = v.trim().slice(0, 40) || t.name)), 40)), el('canvas', { width: 96, height: 120, class: 'jogo-terreno-grande', data: { terreno: String(this.pick.terrains) } })),
      el('div', { class: 'jogo-linha' }, field('Cor de cima', this.s.colorInput(t.top, set('top'))), field('Cor dos lados', this.s.colorInput(t.side, set('side'))), field('Textura', select(TERRAIN_PATTERNS, t.pattern, set('pattern')))),
      el('div', { class: 'jogo-linha' }, field('Custo para andar', numberInput(t.cost, set('cost'), { min: 0, max: 9 }), '0 bloqueia a passagem.'), field('Bônus de esquiva (%)', numberInput(t.defense, set('defense'), { min: -50, max: 50 })), field('Dano (por turno na batalha)', numberInput(t.hazard, set('hazard'), { min: 0, max: 99 }), 'Na exploração, a cada toque.')),
      checkbox(t.water, set('water'), 'É água (deixa mais lento na exploração)'),
      field('Tile desenhado (número no tileset da cena, 0 usa a textura)', numberInput(t.tile, set('tile'), { min: 0, max: 65535 }), 'Desenhe um losango no Crivo, faça um tileset com a largura do losango e use o número do tile aqui.'),
    );
    return el('div', { class: 'jogo-rpg-duo' }, col, form);
  }

  battle() {
    const b = this.rpg.battle;
    const set = (k, cast = (x) => x) => (v) => this.edit(() => (b[k] = cast(v)), false);
    return el(
      'div',
      { class: 'jogo-rpg-grid' },
      el(
        'div',
        { class: 'jogo-form' },
        el('h3', {}, 'Batalha de RPG (menu)'),
        field('Sistema', select(BATTLE_SYSTEMS, b.system, set('system'))),
        field('Barra de tempo', select(ATB_MODES, b.atb, set('atb')), 'Espera é o padrão do FF; Ativa deixa o tempo correr enquanto você escolhe.'),
        el('div', { class: 'jogo-linha' }, field('Velocidade', numberInput(b.speed, set('speed'), { min: 0.25, max: 4, step: 0.25 })), checkbox(b.escape, set('escape'), 'Pode fugir')),
        field('Música da batalha (notas)', textInput(b.music, set('music', (x) => x.trim()), 400)),
        field('Música da vitória (notas)', textInput(b.winMusic, set('winMusic', (x) => x.trim()), 400)),
        el('h3', {}, 'Recompensas e níveis'),
        el('div', { class: 'jogo-linha' }, field('EXP ×', numberInput(b.exp, set('exp'), { min: 0, max: 10, step: 0.1 })), field('Ouro ×', numberInput(b.gold, set('gold'), { min: 0, max: 10, step: 0.1 })), field('Nível máximo', numberInput(b.maxLevel, set('maxLevel'), { min: 1, max: 99 }))),
      ),
      el(
        'div',
        { class: 'jogo-form' },
        el('h3', {}, 'Batalha tática (isométrica)'),
        el('div', { class: 'jogo-linha' }, field('Bônus por nível de altura (%)', numberInput(b.heightBonus, set('heightBonus'), { min: 0, max: 50 })), field('Bônus pelas costas (%)', numberInput(b.backBonus, set('backBonus'), { min: 0, max: 200 })), field('Bônus pelo lado (%)', numberInput(b.sideBonus, set('sideBonus'), { min: 0, max: 200 }))),
        el('div', { class: 'jogo-linha' }, field('Crítico ×', numberInput(b.crit, set('crit'), { min: 1, max: 5, step: 0.1 })), field('Variação do dano (%)', numberInput(b.variance, set('variance'), { min: 0, max: 50 }))),
        checkbox(b.showOrder, set('showOrder'), 'Mostrar a ordem dos turnos'),
        checkbox(b.damagePreview, set('damagePreview'), 'Mostrar previsão de dano e acerto'),
        checkbox(b.showGrid, set('showGrid'), 'Grade nas células'),
        checkbox(b.autoFace, set('autoFace'), 'Inimigos viram para o alvo mais perto'),
        el('p', { class: 'jogo-dica' }, 'Turnos por velocidade (CT): cada unidade acumula a velocidade até 100. Mover e agir zera; só um deles deixa 20; esperar deixa 40.'),
        button('Restaurar padrões', () => this.edit(() => Object.assign(b, { heightBonus: 10, backBonus: 50, sideBonus: 25, crit: 1.5, variance: 8 })), {}),
      ),
    );
  }
}
