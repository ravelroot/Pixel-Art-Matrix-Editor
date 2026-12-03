export function jrpgEngine() {
  const OWNED = ['rpgHero', 'foe', 'chest', 'shop', 'inn', 'savepoint'];
  const SOLID_ACTORS = ['npc', 'chest', 'shop', 'inn', 'savepoint', 'block'];
  const ATB_RATE = 6;
  const num = (v, fallback) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : fallback);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function setup(world, host) {
    const s = world.scene.rpg || {};
    world.rpg = {
      host,
      settings: s,
      trail: [],
      followers: [],
      counter: 0,
      menu: null,
      queue: [],
      repeat: { key: '', time: 0 },
    };
    world.rpg.counter = nextCounter(world);
    world.graceT = 0.6;
    return world.rpg;
  }

  function H(world) {
    return world.rpg?.host || world.game.host;
  }

  function nextCounter(world) {
    const rate = num(world.rpg?.settings?.rate, 0);
    if (rate <= 0) return Infinity;
    return Math.max(2, Math.round(rate * (0.5 + world.game.random())));
  }

  function feet(world, e) {
    const sw = e.sprite ? e.sprite.w : e.w;
    const sh = e.sprite ? e.sprite.h : e.h;
    const w = Math.max(4, Math.min(sw - 2, world.tw - 4));
    const h = Math.max(4, Math.min(sh - 2, Math.round(world.th * 0.6)));
    return { w, h, hx: Math.round((sw - w) / 2), hy: sh - h - 1 };
  }

  function adopt(world, e, place = {}) {
    const ox = num(place.x, e.x - e.hx);
    const oy = num(place.y, e.y - e.hy);
    if (['rpgHero', 'foe'].includes(e.behavior) || e.follower) {
      const f = feet(world, e);
      e.w = f.w;
      e.h = f.h;
      e.hx = f.hx;
      e.hy = f.hy;
      e.x = ox + e.hx;
      e.y = oy + e.hy;
      e.home = { x: e.x, y: e.y };
      e.gravity = false;
    }
    e.face = num(place.face, 2) & 3;
    e.facing = [[0, -1], [1, 0], [0, 1], [-1, 0]][e.face];
    if (e.behavior === 'chest') {
      const opened = (world.game.cleared[world.scene.id] || []).includes(`aberto:${place.id || ''}`);
      if (opened) {
        e.used = true;
        e.active = true;
      }
    }
    return e;
  }

  function ready(world) {
    if (world.player && world.player.behavior === 'rpgHero') {
      world.player.facing = world.player.facing || [0, 1];
      refreshFollowers(world);
    }
  }

  function refreshFollowers(world) {
    const R = world.rpg;
    if (!R) return;
    for (const f of R.followers) f.dead = true;
    world.entities = world.entities.filter((e) => !e.follower);
    R.followers = [];
    const P = world.player;
    if (!P || P.behavior !== 'rpgHero' || R.settings.followers === false) return;
    const members = world.game.rpgState.members.slice(1, 4);
    for (const m of members) {
      const actor = world.game.refs.actors.get(m.actorId);
      if (!actor || !actor.sprite) continue;
      const e = H(world).spawnActor(world, actor.id, P.x - P.hx, P.y - P.hy);
      if (!e) continue;
      e.follower = true;
      e.ghost = true;
      e.behavior = 'follower';
      e.layer = 1;
      const f = feet(world, e);
      Object.assign(e, { w: f.w, h: f.h, hx: f.hx, hy: f.hy, x: P.x + P.w / 2 - f.w / 2, y: P.y + P.h - f.h });
      R.followers.push(e);
    }
    R.trail = [];
  }

  function owns(world, e) {
    return OWNED.includes(e.behavior) || Boolean(e.follower);
  }

  function dirSlot(e, moving) {
    const [dx, dy] = e.facing || [0, 1];
    let slot;
    if (Math.abs(dy) >= Math.abs(dx)) slot = dy < 0 ? 'Up' : '';
    else {
      slot = 'Side';
      e.dir = dx < 0 ? -1 : 1;
    }
    e.animSlot = (moving ? 'run' : 'idle') + slot;
  }

  function solidEntityAt(world, box, self) {
    for (const o of world.entities) {
      if (o === self || o.dead || o.ghost || !SOLID_ACTORS.includes(o.behavior)) continue;
      if (overlap(box, o)) return o;
    }
    return null;
  }

  function cellFree(world, e, x, y) {
    const box = { x, y, w: e.w, h: e.h };
    const c0 = Math.floor(x / world.tw);
    const c1 = Math.floor((x + e.w - 0.001) / world.tw);
    const r0 = Math.floor(y / world.th);
    const r1 = Math.floor((y + e.h - 0.001) / world.th);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      if (c < 0 || r < 0 || c >= world.cols || r >= world.rows) return false;
      if (H(world).flagAt(world, c, r) & 1) return false;
    }
    return !solidEntityAt(world, box, e);
  }

  function inputDir(input) {
    const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    return [dx, dy];
  }

  function stepTaken(world, e) {
    const R = world.rpg;
    const S = R.settings;
    world.game.rpgState.steps = (world.game.rpgState.steps || 0) + 1;
    if (world.graceT > 0 || world.battle || world.pending) return;
    const c = clamp(Math.floor((e.x + e.w / 2) / world.tw), 0, world.cols - 1);
    const r = clamp(Math.floor((e.y + e.h / 2) / world.th), 0, world.rows - 1);
    const region = num(S.regions?.[r * world.cols + c], 0);
    const list = (S.encounters?.[region] || []).filter(Boolean);
    if (!list.length || !(num(S.rate, 0) > 0)) return;
    R.counter -= 1;
    if (R.counter > 0) return;
    R.counter = nextCounter(world);
    const troop = list[Math.floor(world.game.random() * list.length)];
    H(world).fire(world, 'encounter', { a: e, b: null });
    if (!world.pending && !world.battle) startBattle(world, troop, null);
  }

  function hero(world, e, input, dt) {
    const R = world.rpg;
    const p = e.actor.props || {};
    const walk = p.walk || R.settings.move || 'free';
    const running = input.dash && p.run !== false && R.settings.run !== false;
    const speed = num(p.speed, 60) * (running ? 1.8 : 1);
    const [ix, iy] = inputDir(input);
    const x0 = e.x;
    const y0 = e.y;
    let moving = false;
    if (walk === 'grid') {
      if (e.gridMove) {
        const g = e.gridMove;
        g.t += dt * speed;
        const k = Math.min(1, g.t / g.dist);
        e.x = g.fx + (g.tx - g.fx) * k;
        e.y = g.fy + (g.ty - g.fy) * k;
        moving = true;
        if (k >= 1) {
          e.gridMove = null;
          stepTaken(world, e);
        }
      }
      if (!e.gridMove && (ix || iy) && !world.battle && !world.pending) {
        const dx = ix && !iy ? ix : ix && iy ? (e.facing?.[0] === ix ? 0 : ix) : 0;
        const dy = dx ? 0 : iy;
        if (dx || dy) {
          e.facing = [dx, dy];
          const cx = Math.round((e.x - (world.tw - e.w) / 2) / world.tw);
          const cy = Math.round((e.y + e.h - world.th + 1) / world.th);
          const tx = (cx + dx) * world.tw + (world.tw - e.w) / 2;
          const ty = (cy + dy) * world.th + world.th - e.h - 1;
          if (cellFree(world, e, tx, ty)) {
            e.gridMove = { fx: e.x, fy: e.y, tx, ty, t: 0, dist: world.tw };
            moving = true;
          } else e.bump = 0.2;
        }
      }
    } else if (ix || iy) {
      const len = Math.hypot(ix, iy);
      const vx = (ix / len) * speed * dt;
      const vy = (iy / len) * speed * dt;
      e.facing = Math.abs(ix) > Math.abs(iy) ? [ix, 0] : iy ? [0, iy] : [ix, 0];
      if (ix && iy) e.facing = Math.abs(e.facing[0]) ? [ix, 0] : [0, iy];
      if (vx) {
        H(world).moveX(world, e, vx);
        if (solidEntityAt(world, e, e)) e.x = x0;
      }
      if (vy) {
        H(world).moveY(world, e, vy);
        if (solidEntityAt(world, e, e)) e.y = y0;
      }
      moving = true;
      R.walked = (R.walked || 0) + Math.hypot(e.x - x0, e.y - y0);
      while (R.walked >= world.tw) {
        R.walked -= world.tw;
        stepTaken(world, e);
      }
    }
    const moved = Math.hypot(e.x - x0, e.y - y0);
    e.vx = (e.x - x0) / Math.max(dt, 1e-6);
    e.vy = (e.y - y0) / Math.max(dt, 1e-6);
    if (moved > 0.01) {
      R.trail.unshift({ x: e.x + e.w / 2, y: e.y + e.h, facing: e.facing.slice() });
      if (R.trail.length > 400) R.trail.length = 400;
    }
    dirSlot(e, moving && moved > 0.01);
  }

  function followers(world, dt) {
    const R = world.rpg;
    const P = world.player;
    if (!P || !R.followers.length) return;
    const gap = Math.max(10, world.tw * 0.9);
    let need = gap;
    let acc = 0;
    let k = 0;
    let prev = { x: P.x + P.w / 2, y: P.y + P.h };
    for (const f of R.followers) {
      let target = null;
      for (; k < R.trail.length; k++) {
        const t = R.trail[k];
        acc += Math.hypot(t.x - prev.x, t.y - prev.y);
        prev = t;
        if (acc >= need) {
          target = t;
          break;
        }
      }
      need += gap;
      if (!target) target = R.trail[R.trail.length - 1] || { x: P.x + P.w / 2, y: P.y + P.h, facing: P.facing };
      const nx = target.x - f.w / 2;
      const ny = target.y - f.h;
      const moving = Math.hypot(nx - f.x, ny - f.y) > 0.05;
      f.x = nx;
      f.y = ny;
      f.facing = target.facing || P.facing;
      f.visible = !world.battle;
      dirSlot(f, moving);
    }
  }

  function foe(world, e, dt) {
    const R = world.rpg;
    const p = e.actor.props || {};
    const P = world.player;
    let tx = 0;
    let ty = 0;
    if (P && !P.dead && p.chase !== false && !(world.graceT > 0)) {
      const dx = P.x - e.x;
      const dy = P.y - e.y;
      if (Math.hypot(dx, dy) < num(p.range, 64)) {
        tx = dx;
        ty = dy;
      }
    }
    if (!tx && !ty) {
      e.wanderT = (e.wanderT || 0) - dt;
      if (e.wanderT <= 0) {
        e.wanderT = 0.8 + world.game.random() * 1.8;
        const far = Math.hypot(e.x - e.home.x, e.y - e.home.y) > num(p.wander, 32);
        const a = world.game.random() * Math.PI * 2;
        e.wanderDir = far ? [e.home.x - e.x, e.home.y - e.y] : world.game.random() < 0.35 ? [0, 0] : [Math.cos(a), Math.sin(a)];
      }
      [tx, ty] = e.wanderDir || [0, 0];
    }
    const len = Math.hypot(tx, ty);
    const moving = len > 0.05;
    if (moving) {
      const sp = num(p.speed, 30) * dt;
      const x0 = e.x;
      const y0 = e.y;
      H(world).moveX(world, e, (tx / len) * sp);
      H(world).moveY(world, e, (ty / len) * sp);
      if (solidEntityAt(world, e, e)) {
        e.x = x0;
        e.y = y0;
        e.wanderT = 0;
      }
      e.facing = Math.abs(tx) > Math.abs(ty) ? [Math.sign(tx), 0] : [0, Math.sign(ty)];
    }
    dirSlot(e, moving);
  }

  function behave(world, e, input, dt) {
    if (e.behavior === 'rpgHero') return hero(world, e, input, dt);
    if (e.behavior === 'foe') return foe(world, e, dt);
    if (e.follower) return;
    if (e.behavior === 'chest') e.animSlot = e.used ? 'active' : 'idle';
    if (e.behavior === 'savepoint') e.animSlot = e.near ? 'active' : 'idle';
  }

  function update(world, input, dt) {
    if (world.graceT > 0) world.graceT -= dt;
    followers(world, dt);
    const P = world.player;
    if (!P || P.dead || world.dialog || world.battle) return false;
    for (const o of world.entities) if (o.behavior === 'savepoint') o.near = Math.hypot(o.x + o.w / 2 - P.x - P.w / 2, o.y + o.h / 2 - P.y - P.h / 2) < world.tw * 1.6;
    if (input.menuPressed) {
      openMenu(world, 'field');
      return true;
    }
    if (input.actionPressed) {
      const target = facingThing(world, P);
      if (target) {
        interact(world, P, target);
        world.input = { ...input, actionPressed: false };
      }
    }
    return false;
  }

  function facingThing(world, P) {
    const [fx, fy] = P.facing || [0, 1];
    const reachX = fx * world.tw * 0.75;
    const reachY = fy * world.th * 0.75;
    const box = { x: P.x + reachX - 2, y: P.y + reachY - 2, w: P.w + 4, h: P.h + 4 };
    return world.entities.find((o) => !o.dead && !o.ghost && o !== P && ['chest', 'shop', 'inn', 'savepoint'].includes(o.behavior) && overlap(box, o)) || null;
  }

  function say(world, text, then = null) {
    world.rpg.menu = { kind: 'msg', text: H(world).format(text), then, t: 0 };
  }

  function interact(world, P, o) {
    const p = o.actor.props || {};
    const h = H(world);
    if (o.behavior === 'chest') {
      if (o.used) return say(world, 'Está vazio.');
      o.used = true;
      o.active = true;
      h.sound(world, o.actor.sounds?.open);
      h.effect(world, 'sparkle', o.x + o.w / 2, o.y, 8);
      if (o.place) (world.game.cleared[world.scene.id] ||= []).push(`aberto:${o.place}`);
      const parts = [];
      if (p.item) {
        const item = h.rpg.findItem(world.game.data.rpg, p.item);
        if (item) {
          h.giveItem(world, item.id, num(p.count, 1));
          parts.push(`${num(p.count, 1) > 1 ? `${num(p.count, 1)}x ` : ''}${item.name}`);
        }
      }
      if (num(p.coins, 0) > 0) {
        world.game.rpgState.gold += num(p.coins, 0);
        parts.push(`${num(p.coins, 0)} de ouro`);
      }
      h.own(world, o, 'collision', null, P);
      h.fire(world, 'touch', { a: P, b: o });
      return say(world, parts.length ? `Encontrou ${parts.join(' e ')}!` : 'O baú estava vazio.');
    }
    if (o.behavior === 'shop') {
      h.sound(world, o.actor.sounds?.talk);
      const stock = h.rpg.words(p.stock).map((n) => h.rpg.findItem(world.game.data.rpg, n)).filter(Boolean);
      return openMenu(world, 'shop', { speaker: p.speaker || o.actor.name, stock, mode: 'buy' });
    }
    if (o.behavior === 'inn') {
      h.sound(world, o.actor.sounds?.talk);
      const price = Math.max(0, num(p.price, 20));
      return openMenu(world, 'yesno', { text: `${p.speaker || o.actor.name}: Descansar por ${price} de ouro?`, yes: () => rest(world, price) });
    }
    if (o.behavior === 'savepoint') {
      h.sound(world, o.actor.sounds?.activate);
      if (p.heal !== false) restoreParty(world);
      h.effect(world, 'magic', o.x + o.w / 2, o.y + o.h / 2, 12);
      return openMenu(world, 'yesno', { text: p.heal !== false ? 'Vida e magia recuperadas. Salvar o jogo?' : 'Salvar o jogo?', yes: () => save(world) });
    }
  }

  function save(world) {
    H(world).run(world, [{ type: 'save', slot: 0 }], { a: world.player });
    say(world, 'Jogo salvo.');
  }

  function rest(world, price) {
    const st = world.game.rpgState;
    if (st.gold < price) return say(world, 'Você não tem ouro suficiente.');
    st.gold -= price;
    restoreParty(world);
    world.flash = { color: '#000000', time: 0.8, max: 0.8 };
    say(world, 'Todos descansaram e recuperaram as forças.');
  }

  function party(world) {
    const h = H(world);
    return world.game.rpgState.members.map((m) => ({ id: m.actorId, actor: world.game.refs.actors.get(m.actorId), unit: h.memberUnit(world, m.actorId) })).filter((m) => m.actor && m.unit);
  }

  function restoreParty(world) {
    const h = H(world);
    for (const m of party(world)) {
      m.unit.hp = m.unit.maxHp;
      m.unit.mp = m.unit.maxMp;
      m.unit.ko = false;
      m.unit.status = {};
      h.saveMember(world, m.id, m.unit);
    }
  }

  function openMenu(world, kind, data = {}) {
    world.rpg.menu = { kind, index: 0, member: 0, page: 0, stack: [], t: 0, ...data };
    return world.rpg.menu;
  }

  function repeatKey(R, input, dt) {
    for (const k of ['up', 'down', 'left', 'right']) {
      if (input[k + 'Pressed']) {
        R.repeat = { key: k, time: 0.3 };
        return k;
      }
    }
    if (R.repeat.key && input[R.repeat.key]) {
      R.repeat.time -= dt;
      if (R.repeat.time <= 0) {
        R.repeat.time = 0.08;
        return R.repeat.key;
      }
    } else R.repeat.key = '';
    return '';
  }

  function fieldItems(world) {
    const rpg = world.game.data.rpg;
    return world.game.rpgState.items.map((x) => ({ slot: x, item: (rpg?.items || []).find((i) => i.id === x.item) })).filter((x) => x.item && x.slot.count > 0);
  }

  function fieldSkills(u) {
    return u.skills.filter((s) => ['heal', 'revive'].includes(s.kind) || (s.kind === 'status' && s.target !== 'enemy'));
  }

  function menuList(world, m) {
    if (m.kind === 'field') return ['Itens', 'Técnicas', 'Estado', 'Salvar', 'Fechar'].map((label) => ({ label }));
    if (m.kind === 'items') return fieldItems(world).map((x) => ({ label: `${x.item.name}`, right: `x${x.slot.count}`, item: x.item, off: !['heal', 'mp', 'revive', 'cure', 'buff'].includes(x.item.kind) }));
    if (m.kind === 'skills') {
      const u = party(world)[m.member]?.unit;
      return u ? fieldSkills(u).map((s) => ({ label: s.name, right: `${s.mp}MP`, skill: s, off: u.mp < s.mp || u.ko })) : [];
    }
    if (m.kind === 'who' || m.kind === 'status' || m.kind === 'caster') return party(world).map((p) => ({ label: p.unit.name, unit: p.unit, id: p.id }));
    if (m.kind === 'shop') {
      if (m.mode === 'sell') return fieldItems(world).filter((x) => x.item.price > 0 && x.item.kind !== 'key').map((x) => ({ label: x.item.name, right: `${Math.floor(x.item.price / 2)}`, item: x.item, count: x.slot.count }));
      return [...m.stock.map((i) => ({ label: i.name, right: `${i.price}`, item: i, off: world.game.rpgState.gold < i.price })), { label: 'Vender', sell: true }, { label: 'Sair', leave: true }];
    }
    if (m.kind === 'yesno') return [{ label: 'Sim', yes: true }, { label: 'Não' }];
    return [];
  }

  function applyField(world, m, target) {
    const h = H(world);
    const t = party(world).find((p) => p.id === target.id);
    if (!t) return;
    if (m.useItem) {
      const res = h.rpg.useItem(m.useItem, t.unit);
      if (res.miss) return say(world, 'Não teve efeito.');
      h.giveItem(world, m.useItem.id, -1);
      h.saveMember(world, t.id, t.unit);
      return say(world, res.revived ? `${t.unit.name} voltou!` : res.status ? `${t.unit.name} está bem.` : `${t.unit.name} recuperou ${res.amount}.`);
    }
    if (m.useSkill && m.caster) {
      const c = party(world).find((p) => p.id === m.caster);
      if (!c || c.unit.mp < m.useSkill.mp) return say(world, 'Magia insuficiente.');
      c.unit.mp -= m.useSkill.mp;
      const res = h.rpg.perform(c.unit, t.unit, m.useSkill, {}, world.game.random);
      h.saveMember(world, c.id, c.unit);
      h.saveMember(world, t.id, t.unit);
      if (res.miss) return say(world, 'Não teve efeito.');
      return say(world, res.revived ? `${t.unit.name} voltou!` : res.kind === 'heal' ? `${t.unit.name} recuperou ${res.amount}.` : `${m.useSkill.name} em ${t.unit.name}.`);
    }
  }

  function modal(world, input, dt) {
    const R = world.rpg;
    if (!R || !R.menu) return false;
    const m = R.menu;
    const h = H(world);
    m.t += dt;
    if (m.kind === 'msg') {
      if (m.t > 0.15 && (input.jumpPressed || input.actionPressed || input.menuPressed)) {
        R.menu = null;
        if (m.then) m.then();
      }
      return true;
    }
    const list = menuList(world, m);
    const key = repeatKey(R, input, dt);
    if (m.kind === 'status') {
      if (key === 'left') m.member = (m.member + list.length - 1) % Math.max(1, list.length);
      if (key === 'right' || key === 'down') m.member = (m.member + 1) % Math.max(1, list.length);
      if (key === 'up') m.member = (m.member + list.length - 1) % Math.max(1, list.length);
      if (input.actionPressed || input.jumpPressed || input.menuPressed) R.menu = m.back || null;
      return true;
    }
    if (list.length) {
      if (key === 'up') m.index = (m.index + list.length - 1) % list.length;
      if (key === 'down') m.index = (m.index + 1) % list.length;
      m.index = clamp(m.index, 0, list.length - 1);
    }
    if (input.actionPressed || (input.menuPressed && m.kind === 'field')) {
      R.menu = m.back || null;
      if (m.kind === 'shop' && m.mode === 'sell') R.menu = { ...m, mode: 'buy', index: 0 };
      return true;
    }
    if (!input.jumpPressed) return true;
    const it = list[m.index];
    if (!it) {
      R.menu = m.back || null;
      return true;
    }
    if (it.off) return true;
    if (m.kind === 'field') {
      if (it.label === 'Itens') R.menu = { kind: 'items', index: 0, back: m, t: 0 };
      else if (it.label === 'Técnicas') R.menu = { kind: 'caster', index: 0, back: m, t: 0 };
      else if (it.label === 'Estado') R.menu = { kind: 'status', index: 0, member: 0, back: m, t: 0 };
      else if (it.label === 'Salvar') {
        const can = R.settings.saveAnywhere !== false || world.entities.some((o) => o.behavior === 'savepoint' && o.near);
        if (can) save(world);
        else say(world, 'Só dá para salvar num ponto de salvar.');
      } else R.menu = null;
    } else if (m.kind === 'items') R.menu = { kind: 'who', index: 0, back: m, useItem: it.item, t: 0 };
    else if (m.kind === 'caster') R.menu = { kind: 'skills', index: 0, member: m.index, back: m, caster: it.id, t: 0 };
    else if (m.kind === 'skills') R.menu = { kind: 'who', index: 0, back: m, useSkill: it.skill, caster: m.caster, t: 0 };
    else if (m.kind === 'who') applyField(world, m, it);
    else if (m.kind === 'yesno') {
      R.menu = null;
      if (it.yes && m.yes) m.yes();
    } else if (m.kind === 'shop') {
      const st = world.game.rpgState;
      if (it.leave) R.menu = null;
      else if (it.sell) R.menu = { ...m, mode: 'sell', index: 0 };
      else if (m.mode === 'sell') {
        st.gold += Math.floor(it.item.price / 2);
        h.giveItem(world, it.item.id, -1);
        h.sound(world, '');
      } else if (st.gold >= it.item.price) {
        st.gold -= it.item.price;
        h.giveItem(world, it.item.id, 1);
        h.effect(world, 'sparkle', world.player.x + world.player.w / 2, world.player.y, 4);
      }
    }
    return true;
  }

  function contact(world, a, b) {
    const P = world.player;
    if (!P || P.dead || world.graceT > 0) return false;
    const f = a === P ? b : b === P ? a : null;
    if (!f || f.behavior !== 'foe' || world.battle || world.pending || f.engaged) return false;
    f.engaged = true;
    H(world).encounter(world, f);
    return true;
  }

  function touching() {
    return true;
  }

  function troopOf(world, ref) {
    const list = world.game.data.rpg?.troops || [];
    const key = String(ref || '').toLowerCase();
    return list.find((t) => t.id === ref || t.name.toLowerCase() === key) || null;
  }

  function startBattle(world, troopRef, foeEntity) {
    const h = H(world);
    const troop = troopOf(world, troopRef);
    if (!troop || !troop.members.length) return false;
    const members = party(world);
    if (!members.length) return false;
    const cfg = { ...(world.game.data.rpg?.battle || {}) };
    const scene = world.scene;
    const style = world.iso ? 'classic' : scene.rpg?.battleStyle || 'classic';
    const W = world.view.width;
    const Hh = world.view.height;
    const enemies = troop.members.map((id, i) => {
      const actor = world.game.refs.actors.get(id);
      const unit = h.rpg.makeUnit(actor, world.game.data.rpg, { team: 'enemy' });
      return { kind: 'enemy', actor, unit, sprite: world.game.refs.sprites.get(actor.sprite) || null, x: 0, y: 0, alpha: 1, flash: 0, slot: 'idle', i };
    });
    const allies = members.map((m, i) => ({ kind: 'party', actor: m.actor, id: m.id, unit: m.unit, sprite: world.game.refs.sprites.get(m.actor.sprite) || null, x: 0, y: 0, alpha: 1, flash: 0, slot: m.unit.ko ? 'ko' : 'idle', i }));
    for (const a of allies) {
      a.unit.atb = Math.round(world.game.random() * 40);
      a.unit.defending = false;
    }
    for (const e of enemies) e.unit.atb = Math.round(world.game.random() * 30);
    const b = {
      style,
      system: cfg.system === 'turn' ? 'turn' : 'atb',
      atbMode: cfg.atb === 'active' ? 'active' : 'wait',
      speed: num(cfg.speed, 1),
      escape: cfg.escape !== false,
      cfg,
      party: allies,
      enemies,
      foe: foeEntity || null,
      phase: 'intro',
      t: 0,
      timer: 0.9,
      ready: [],
      menu: null,
      actions: [],
      acting: null,
      order: [],
      orderIndex: 0,
      message: { text: foeEntity ? `${foeEntity.actor.name} atacou!` : `${enemies[0].unit.name} apareceu!`, time: 1.2 },
      floats: [],
      rewards: null,
      seamless: style === 'seamless',
      cam: { x: world.camera.x, y: world.camera.y },
    };
    layout(world, b, W, Hh);
    world.battle = b;
    const P = world.player;
    if (b.seamless) {
      if (P) P.visible = false;
      for (const f of world.rpg?.followers || []) f.visible = false;
      if (foeEntity) foeEntity.visible = false;
    }
    world.flash = { color: '#faf6ef', time: 0.25, max: 0.25 };
    const music = scene.rpg?.battleMusic || cfg.music;
    if (music) world.game.effects.push({ type: 'music', music });
    h.fire(world, 'battleStart', {});
    return true;
  }

  function layout(world, b, W, Hh) {
    if (b.seamless) {
      const P = world.player;
      const px = P ? P.x + P.w / 2 : world.camera.x + W / 2;
      const py = P ? P.y + P.h : world.camera.y + Hh / 2;
      const f = b.foe;
      const fx = f ? f.x + f.w / 2 : px - world.camera.x > W / 2 ? px - 56 : px + 56;
      const fy = f ? f.y + f.h : py;
      const side = fx < px ? 1 : -1;
      b.party.forEach((a, i) => {
        a.x = px + side * (i % 2 ? 10 : 0);
        a.y = py + (i - (b.party.length - 1) / 2) * 18;
      });
      b.enemies.forEach((e, i) => {
        e.x = fx - side * (Math.floor(i / 3) * 22);
        e.y = fy + ((i % 3) - Math.min(2, b.enemies.length - 1) / 2) * 20;
      });
      for (const c of [...b.party, ...b.enemies]) {
        c.home = { x: c.x, y: c.y };
        c.world = true;
      }
      return;
    }
    const top = Math.round(Hh * 0.12);
    const fieldH = Math.round(Hh * 0.62) - top;
    const n = b.enemies.length;
    const cols = n <= 3 ? 1 : n <= 6 ? 2 : 3;
    const perCol = Math.ceil(n / cols);
    b.enemies.forEach((e, i) => {
      const col = Math.floor(i / perCol);
      const row = i % perCol;
      const count = Math.min(perCol, n - col * perCol);
      e.x = Math.round(W * 0.34 - col * W * 0.16);
      e.y = Math.round(top + ((row + 1) * fieldH) / (count + 1) + (e.sprite ? e.sprite.h / 2 : 8));
    });
    b.party.forEach((a, i) => {
      a.x = Math.round(W * 0.74 + i * 5);
      a.y = Math.round(top + ((i + 1) * fieldH) / (b.party.length + 1) + (a.sprite ? a.sprite.h / 2 : 8));
    });
    for (const c of [...b.party, ...b.enemies]) {
      c.home = { x: c.x, y: c.y };
      c.world = false;
    }
  }

  function alive(list) {
    return list.filter((c) => !c.unit.ko);
  }

  function commands(b, c) {
    const out = [{ id: 'attack', label: 'Atacar' }];
    const techs = techList(b, c);
    if (techs.length) out.push({ id: 'tech', label: 'Técnicas' });
    out.push({ id: 'item', label: 'Itens' });
    out.push({ id: 'defend', label: 'Defender' });
    if (b.escape) out.push({ id: 'flee', label: 'Fugir' });
    return out;
  }

  function comboMembers(b, skill) {
    const ids = String(skill.combo || '').split(',').map((x) => x.trim()).filter(Boolean);
    return ids.map((id) => b.party.find((p) => p.id === id || p.actor.name.toLowerCase() === id.toLowerCase()));
  }

  function comboOk(b, c, skill) {
    if (!skill.combo) return true;
    const list = comboMembers(b, skill);
    if (!list.length || list.some((p) => !p || p.unit.ko || p.unit.mp < skill.mp)) return false;
    if (!list.includes(c)) return false;
    if (b.system === 'atb') return list.every((p) => p === c || p.unit.atb >= 100);
    return true;
  }

  function techList(b, c) {
    const rpg = c.unit.skills.filter((s) => !(s.kind === 'physical' && s.mp === 0 && s.id === 'atacar'));
    const combos = (b.allSkills || []).filter((s) => s.combo && comboMembers(b, s).includes(c) && !rpg.includes(s));
    return [...rpg, ...combos].map((s) => ({ skill: s, off: c.unit.mp < s.mp || !comboOk(b, c, s) }));
  }

  function battleItems(world) {
    return fieldItems(world).filter((x) => x.item.kind !== 'key');
  }

  function targetsFor(b, c, kind, shape) {
    const foes = c.kind === 'party' ? b.enemies : b.party;
    const friends = c.kind === 'party' ? b.party : b.enemies;
    if (kind === 'self') return { list: [c], all: false };
    const side = kind === 'ally' ? friends : foes;
    return { list: side, all: shape && shape !== 'single' };
  }

  function pickable(c, skill) {
    if (skill?.kind === 'revive' || skill?.kind === 'reviveItem') return c.unit.ko;
    return !c.unit.ko;
  }

  function openCommand(world, b, c) {
    b.menu = { kind: 'cmd', who: c, index: 0, t: 0 };
    b.current = c;
    c.slot = 'idle';
  }

  function queueAction(world, b, action) {
    b.actions.push(action);
    for (const p of action.users || [action.user]) {
      p.unit.atb = -1;
      b.ready = b.ready.filter((x) => x !== p);
    }
    b.menu = null;
    b.current = null;
  }

  function aiAction(world, b, c) {
    const h = H(world);
    const u = c.unit;
    const foes = alive(c.kind === 'enemy' ? b.party : b.enemies);
    const friends = c.kind === 'enemy' ? b.enemies : b.party;
    if (!foes.length) return null;
    let best = null;
    for (const s of u.skills) {
      if (!h.rpg.afford(u, s) || s.combo) continue;
      const kind = s.target === 'ally' ? 'ally' : s.target === 'self' ? 'self' : 'enemy';
      const side = kind === 'ally' ? friends : kind === 'self' ? [c] : foes;
      const groups = s.shape && s.shape !== 'single' && kind !== 'self' ? [side.filter((x) => pickable(x, s))] : side.filter((x) => pickable(x, s)).map((x) => [x]);
      for (const g of groups) {
        if (!g.length) continue;
        const score = h.rpg.scoreOption(u, s, g.map((x) => x.unit), null, u.ai) + world.game.random() * 6;
        if (Number.isFinite(score) && (!best || score > best.score)) best = { score, skill: s, targets: g };
      }
    }
    if (!best) {
      const target = foes[Math.floor(world.game.random() * foes.length)];
      return { user: c, kind: 'skill', skill: h.rpg.ATTACK, targets: [target] };
    }
    return { user: c, kind: 'skill', skill: best.skill, targets: best.targets };
  }

  function speedOf(world, c) {
    return H(world).rpg.speed(c.unit);
  }

  function beginTurnOf(world, b, c) {
    const h = H(world);
    const res = h.rpg.startTurn(c.unit);
    for (const ev of res.events) {
      if (ev.kind === 'poison') floatAt(b, c, `-${ev.amount}`, '#c9a4ff');
      if (ev.kind === 'regen') floatAt(b, c, `+${ev.amount}`, '#7bd88f');
      if (ev.kind === 'ko') fall(world, b, c);
    }
    return !res.skip && !c.unit.ko;
  }

  function fall(world, b, c) {
    const h = H(world);
    c.unit.ko = true;
    c.slot = 'ko';
    b.ready = b.ready.filter((x) => x !== c);
    if (c.kind === 'enemy') {
      c.fade = 0.6;
      h.sound(world, c.actor.sounds?.die);
    }
  }

  function floatAt(b, c, text, color) {
    b.floats.push({ x: c.x, y: c.y - (c.sprite ? c.sprite.h : 16) - 2, text, color, life: 1, max: 1, world: c.world });
  }

  function tickGauges(world, b, dt) {
    const menuOpen = Boolean(b.menu && b.menu.kind !== 'cmd');
    if (b.acting || (b.atbMode === 'wait' && menuOpen)) return;
    for (const c of [...b.party, ...b.enemies]) {
      if (c.unit.ko || c.unit.atb < 0 || c.unit.atb >= 100) continue;
      if (c.unit.status.stop) continue;
      c.unit.atb = Math.min(100, c.unit.atb + speedOf(world, c) * ATB_RATE * b.speed * dt);
      if (c.unit.atb >= 100) {
        const acts = beginTurnOf(world, b, c);
        if (!acts) {
          c.unit.atb = 0;
          if (!c.unit.ko) floatAt(b, c, c.unit.status.sleep ? 'ZZZ' : 'PARADO', '#a3c4d6');
          continue;
        }
        if (c.kind === 'party') b.ready.push(c);
        else {
          const act = aiAction(world, b, c);
          if (act) queueAction(world, b, act);
          else c.unit.atb = 0;
        }
      }
    }
  }

  function nextInOrder(world, b) {
    for (let guard = 0; guard < 64; guard++) {
      if (b.orderIndex >= b.order.length) {
        b.order = [...b.party, ...b.enemies].filter((c) => !c.unit.ko).sort((x, y) => speedOf(world, y) - speedOf(world, x) || x.i - y.i);
        b.orderIndex = 0;
        b.round = (b.round || 0) + 1;
      }
      const c = b.order[b.orderIndex++];
      if (!c || c.unit.ko) continue;
      if (!beginTurnOf(world, b, c)) {
        if (!c.unit.ko) floatAt(b, c, c.unit.status.sleep ? 'ZZZ' : 'PARADO', '#a3c4d6');
        continue;
      }
      c.unit.atb = 100;
      if (c.kind === 'party') {
        b.ready = [c];
        openCommand(world, b, c);
      } else {
        const act = aiAction(world, b, c);
        if (act) queueAction(world, b, act);
      }
      return;
    }
  }

  function execute(world, b, act) {
    const h = H(world);
    const user = act.user;
    const users = act.users || [user];
    const say = act.kind === 'item' ? act.item.name : act.kind === 'defend' ? 'Defender' : act.kind === 'flee' ? 'Fugir' : act.skill.name;
    b.message = { text: `${user.unit.name}: ${say}`, time: 1.1 };
    if (act.kind === 'defend') {
      user.unit.defending = true;
      user.slot = 'defend';
      return;
    }
    if (act.kind === 'flee') {
      const mine = alive(b.party);
      const theirs = alive(b.enemies);
      const a = mine.reduce((s, c) => s + speedOf(world, c), 0) / Math.max(1, mine.length);
      const d = theirs.reduce((s, c) => s + speedOf(world, c), 0) / Math.max(1, theirs.length);
      const chance = clamp(50 + (a - d) * 5 + (b.fleeTries || 0) * 15, 10, 95);
      b.fleeTries = (b.fleeTries || 0) + 1;
      if (world.game.random() * 100 < chance) {
        b.phase = 'fled';
        b.timer = 1;
        b.message = { text: 'Fugiu!', time: 1 };
      } else b.message = { text: 'Não conseguiu fugir!', time: 1 };
      return;
    }
    if (act.kind === 'item') {
      for (const t of act.targets) {
        const res = h.rpg.useItem(act.item, t.unit);
        show(world, b, t, res, act.item.effect, '#faf6ef');
      }
      h.giveItem(world, act.item.id, -1);
      return;
    }
    const skill = act.skill;
    for (const p of users) {
      p.unit.mp = Math.max(0, p.unit.mp - num(skill.mp, 0));
      p.slot = skill.kind === 'physical' ? 'attack' : 'cast';
      p.flash = 0.2;
    }
    h.sound(world, skill.sound || (skill.kind === 'physical' ? user.actor.sounds?.attack : user.actor.sounds?.cast));
    const targets = act.targets.filter((t) => pickable(t, skill));
    const boost = users.length > 1 ? 1 + users.slice(1).reduce((s, p) => s + p.unit.mag / Math.max(1, user.unit.mag) * 0.35, 0) : 1;
    for (const t of targets.length ? targets : retarget(b, act)) {
      const res = h.rpg.perform(user.unit, t.unit, boost !== 1 ? { ...skill, power: Math.round(skill.power * boost) } : skill, { config: b.cfg }, world.game.random);
      show(world, b, t, res, skill.effect, skill.color);
      if (res.drained) floatAt(b, user, `+${res.drained}`, '#7bd88f');
    }
  }

  function retarget(b, act) {
    const side = act.targets[0]?.kind === 'enemy' ? b.enemies : b.party;
    const first = alive(side)[0];
    return first ? [first] : [];
  }

  function show(world, b, t, res, effect, color) {
    const h = H(world);
    const pos = b.seamless ? { x: t.x, y: t.y - 8 } : { x: world.camera.x + t.x / (world.camera.zoom || 1), y: world.camera.y + (t.y - 8) / (world.camera.zoom || 1) };
    h.effect(world, effect || 'sparkle', pos.x, pos.y, 10, color);
    if (res.miss) return floatAt(b, t, 'ERROU', '#d6bdb8');
    if (res.revived) return floatAt(b, t, 'VIVO!', '#f6e4a6'), (t.slot = 'idle');
    if (res.kind === 'heal' || res.kind === 'mp' || res.amount < 0) return floatAt(b, t, `+${Math.abs(res.amount)}`, res.kind === 'mp' ? '#6bb6ff' : '#7bd88f');
    if (res.kind === 'status' || res.kind === 'cure' || res.kind === 'buff') return floatAt(b, t, (res.status || 'OK').toUpperCase().slice(0, 8), '#c9a4ff');
    floatAt(b, t, res.crit ? `${res.amount}!` : String(res.amount), res.crit ? '#ffd27a' : '#faf6ef');
    t.flash = 0.25;
    t.slot = 'hurt';
    t.hurtT = 0.3;
    h.sound(world, t.actor.sounds?.hurt);
    if (res.crit) world.shake = Math.max(world.shake, 0.18);
    if (res.ko || t.unit.ko) fall(world, b, t);
  }

  function result(b) {
    if (!alive(b.party).length) return 'lost';
    if (!alive(b.enemies).length) return 'won';
    return '';
  }

  function rewards(world, b) {
    const h = H(world);
    const cfg = b.cfg;
    let exp = 0;
    let gold = 0;
    const drops = [];
    for (const e of b.enemies) {
      exp += e.unit.reward.exp;
      gold += e.unit.reward.gold;
      if (e.unit.reward.drop && world.game.random() < 0.5) drops.push(e.unit.reward.drop);
    }
    exp = Math.round(exp * num(cfg.exp, 1));
    gold = Math.round(gold * num(cfg.gold, 1));
    const living = alive(b.party);
    const share = living.length ? Math.round(exp / living.length) : 0;
    const lines = [`Ganhou ${exp} EXP e ${gold} de ouro.`];
    for (const p of living) {
      const ups = h.rpg.gainExp(p.unit, share, num(cfg.maxLevel, 99));
      if (ups.length) {
        lines.push(`${p.unit.name} subiu para o nível ${p.unit.level}!`);
        h.fire(world, 'levelUp', { a: world.player });
      }
      p.slot = 'victory';
    }
    world.game.rpgState.gold += gold;
    for (const d of drops) {
      const item = h.rpg.findItem(world.game.data.rpg, d);
      if (item) {
        h.giveItem(world, item.id, 1);
        lines.push(`Recebeu ${item.name}.`);
      }
    }
    return lines;
  }

  function battleStep(world, input, dt) {
    const b = world.battle;
    if (!b) return;
    const h = H(world);
    if (!b.allSkills) b.allSkills = world.game.data.rpg?.skills || [];
    b.t += dt;
    if (b.message) {
      b.message.time -= dt;
      if (b.message.time <= 0) b.message = null;
    }
    for (const f of b.floats) {
      f.life -= dt;
      f.y -= 14 * dt;
    }
    b.floats = b.floats.filter((f) => f.life > 0);
    for (const c of [...b.party, ...b.enemies]) {
      if (c.flash > 0) c.flash -= dt;
      if (c.hurtT > 0) {
        c.hurtT -= dt;
        if (c.hurtT <= 0 && !c.unit.ko) c.slot = c.unit.defending ? 'defend' : 'idle';
      }
      if (c.fade > 0) {
        c.fade -= dt;
        c.alpha = Math.max(0, c.fade / 0.6);
      }
      if (c.unit.ko && c.kind === 'party') c.slot = 'ko';
      const back = c.kind === 'party' ? 1 : -1;
      const want = b.acting && (b.acting.user === c || (b.acting.users || []).includes(c)) ? -back * 10 : b.current === c ? -back * 6 : 0;
      c.x += (c.home.x + want - c.x) * Math.min(1, dt * 12);
    }
    if (b.phase === 'intro') {
      b.timer -= dt;
      if (b.timer <= 0) {
        b.phase = 'run';
        if (b.system === 'turn') nextInOrder(world, b);
      }
      return;
    }
    if (b.phase === 'won' || b.phase === 'lost' || b.phase === 'fled') {
      b.timer -= dt;
      if (b.phase === 'won' && !b.rewards && b.timer <= 0.6) {
        b.rewards = rewards(world, b);
        if (b.cfg.winMusic) world.game.effects.push({ type: 'music', music: b.cfg.winMusic });
      }
      if (b.timer <= 0 && (b.phase !== 'won' || input.jumpPressed || input.actionPressed || b.timer < -6)) endBattle(world, b.phase);
      return;
    }
    if (b.acting) {
      const a = b.acting;
      a.t += dt * b.speed;
      if (!a.done && a.t >= 0.35) {
        a.done = true;
        execute(world, b, a);
      }
      if (a.t >= 0.95) {
        for (const p of a.users || [a.user]) {
          if (!p.unit.ko && !p.unit.defending) p.slot = 'idle';
          p.unit.atb = 0;
          if (p.kind === 'party') h.saveMember(world, p.id, p.unit);
        }
        b.acting = null;
        const r = result(b);
        if (r) {
          b.phase = r;
          b.timer = r === 'won' ? 1.4 : 1.6;
          b.message = { text: r === 'won' ? 'Vitória!' : 'Todos caíram...', time: 2 };
          if (r === 'lost') world.game.effects.push({ type: 'music', music: null });
          return;
        }
        if (b.phase === 'fled') return;
        if (b.system === 'turn') nextInOrder(world, b);
      }
      return;
    }
    if (b.actions.length) {
      const next = b.actions.shift();
      if (next.user.unit.ko) return;
      next.t = 0;
      next.done = false;
      b.acting = next;
      return;
    }
    if (b.system === 'atb') tickGauges(world, b, dt);
    b.ready = b.ready.filter((c) => !c.unit.ko && c.unit.atb >= 100);
    if (!b.menu && b.ready.length) openCommand(world, b, b.ready[0]);
    if (b.menu) menuStep(world, b, input, dt);
  }

  function menuStep(world, b, input, dt) {
    const h = H(world);
    const R = world.rpg || (world.rpgKeys ||= { repeat: { key: '', time: 0 } });
    const m = b.menu;
    const c = m.who;
    m.t += dt;
    if (c.unit.ko) {
      b.menu = null;
      b.current = null;
      return;
    }
    const key = repeatKey(R, input, dt);
    if (m.kind === 'cmd') {
      const list = commands(b, c);
      if (key === 'up') m.index = (m.index + list.length - 1) % list.length;
      if (key === 'down') m.index = (m.index + 1) % list.length;
      if ((key === 'left' || key === 'right') && b.ready.length > 1) {
        const i = b.ready.indexOf(c);
        const next = b.ready[(i + (key === 'right' ? 1 : b.ready.length - 1)) % b.ready.length];
        return openCommand(world, b, next);
      }
      if (!input.jumpPressed) return;
      const it = list[m.index];
      if (it.id === 'attack') b.menu = { kind: 'target', who: c, skill: h.rpg.findSkill(world.game.data.rpg, 'atacar') || h.rpg.ATTACK, index: firstPick(b.enemies), side: 'enemy', back: m, t: 0 };
      else if (it.id === 'tech') b.menu = { kind: 'tech', who: c, index: 0, back: m, t: 0 };
      else if (it.id === 'item') b.menu = { kind: 'item', who: c, index: 0, back: m, t: 0 };
      else if (it.id === 'defend') queueAction(world, b, { user: c, kind: 'defend', targets: [] });
      else if (it.id === 'flee') queueAction(world, b, { user: c, kind: 'flee', targets: [] });
      return;
    }
    if (input.actionPressed) {
      b.menu = m.back || { kind: 'cmd', who: c, index: 0, t: 0 };
      return;
    }
    if (m.kind === 'tech' || m.kind === 'item') {
      const list = m.kind === 'tech' ? techList(b, c) : battleItems(world).map((x) => ({ item: x.item, count: x.slot.count }));
      if (!list.length) {
        if (input.jumpPressed) b.menu = m.back;
        return;
      }
      if (key === 'up') m.index = (m.index + list.length - 1) % list.length;
      if (key === 'down') m.index = (m.index + 1) % list.length;
      m.index = clamp(m.index, 0, list.length - 1);
      if (!input.jumpPressed) return;
      const it = list[m.index];
      if (it.off) return;
      if (m.kind === 'tech') {
        const s = it.skill;
        const kind = s.target === 'ally' ? 'ally' : s.target === 'self' ? 'self' : 'enemy';
        if (kind === 'self') return queueAction(world, b, { user: c, users: s.combo ? comboMembers(b, s) : [c], kind: 'skill', skill: s, targets: [c] });
        const side = kind === 'ally' ? b.party : b.enemies;
        b.menu = { kind: 'target', who: c, skill: s, side: kind, index: firstPick(side, s), all: s.shape && s.shape !== 'single', back: m, t: 0 };
      } else {
        const item = it.item;
        const kind = item.kind === 'damage' ? 'enemy' : 'ally';
        const side = kind === 'ally' ? b.party : b.enemies;
        b.menu = { kind: 'target', who: c, item, side: kind, index: firstPick(side, item.kind === 'revive' ? { kind: 'revive' } : null), back: m, t: 0 };
      }
      return;
    }
    if (m.kind === 'target') {
      const side = m.side === 'ally' ? b.party : b.enemies;
      const probe = m.item ? (m.item.kind === 'revive' ? { kind: 'revive' } : null) : m.skill;
      const valid = side.map((x, i) => (pickable(x, probe) ? i : -1)).filter((i) => i >= 0);
      if (!valid.length) {
        if (input.jumpPressed) b.menu = m.back;
        return;
      }
      if (!valid.includes(m.index)) m.index = valid[0];
      if (key === 'up' || key === 'left') m.index = valid[(valid.indexOf(m.index) + valid.length - 1) % valid.length];
      if (key === 'down' || key === 'right') m.index = valid[(valid.indexOf(m.index) + 1) % valid.length];
      if (!input.jumpPressed) return;
      const targets = m.all ? valid.map((i) => side[i]) : [side[m.index]];
      if (m.item) queueAction(world, b, { user: c, kind: 'item', item: m.item, targets });
      else queueAction(world, b, { user: c, users: m.skill.combo ? comboMembers(b, m.skill) : [c], kind: 'skill', skill: m.skill, targets });
    }
  }

  function firstPick(side, probe = null) {
    const i = side.findIndex((x) => pickable(x, probe));
    return i < 0 ? 0 : i;
  }

  function endBattle(world, how) {
    const b = world.battle;
    if (!b) return;
    const h = H(world);
    for (const p of b.party) {
      p.unit.defending = false;
      p.unit.atb = 0;
      h.saveMember(world, p.id, p.unit);
    }
    world.battle = null;
    const P = world.player;
    if (P) P.visible = true;
    for (const f of world.rpg?.followers || []) f.visible = true;
    if (b.foe) b.foe.visible = true;
    world.graceT = how === 'fled' ? 2 : 1.2;
    if (world.iso && P) P.hurt = 1.2;
    const music = world.scene.music || null;
    world.game.effects.push({ type: 'music', music });
    if (how === 'won') {
      if (b.foe && !b.foe.dead) {
        h.clear(world, b.foe.place);
        h.destroy(world, b.foe);
      }
      h.fire(world, 'battleWon', {});
    } else if (how === 'fled') {
      if (b.foe) setTimeout0(world, b.foe);
    } else {
      h.fire(world, 'battleLost', {});
      if (!world.pending) h.afterBattle(world, 'lost');
    }
  }

  function setTimeout0(world, foe) {
    foe.engaged = false;
    foe.wanderT = 0;
    const P = world.player;
    if (P) {
      const dx = foe.x - P.x;
      const dy = foe.y - P.y;
      const d = Math.hypot(dx, dy) || 1;
      H(world).moveX(world, foe, (dx / d) * 12);
      H(world).moveY(world, foe, (dy / d) * 12);
    }
  }

  function api(h) {
    const st = (w) => w.game.rpgState;
    const member = (w, ref) => {
      const list = party(w);
      if (typeof ref === 'number') return list[Math.floor(ref)] || null;
      const key = String(ref ?? '').toLowerCase();
      return list.find((p) => p.id === ref || p.actor.name.toLowerCase() === key) || null;
    };
    return {
      gold: (w) => st(w).gold,
      gold_add: (w, self, other, a) => {
        st(w).gold = Math.max(0, st(w).gold + Math.round(num(a[0], 0)));
        return st(w).gold;
      },
      item_add: (w, self, other, a) => h.giveItem(w, a[0], num(a[1], 1)),
      item_remove: (w, self, other, a) => h.giveItem(w, a[0], -Math.abs(num(a[1], 1))),
      item_count: (w, self, other, a) => {
        const item = h.rpg.findItem(w.game.data.rpg, a[0]);
        return item ? st(w).items.find((x) => x.item === item.id)?.count || 0 : 0;
      },
      party_size: (w) => st(w).members.length,
      party_add: (w, self, other, a) => {
        h.run(w, [{ type: 'partyAdd', actor: String(a[0] ?? '') }], { a: self });
        return st(w).members.length;
      },
      party_remove: (w, self, other, a) => {
        h.run(w, [{ type: 'partyRemove', actor: String(a[0] ?? '') }], { a: self });
        return st(w).members.length;
      },
      party_heal: (w) => {
        restoreParty(w);
        return true;
      },
      member_get: (w, self, other, a) => {
        const m = member(w, a[0]);
        const k = String(a[1] ?? 'hp');
        if (!m) return 0;
        if (k === 'name') return m.unit.name;
        if (k === 'ko') return m.unit.ko;
        return num(m.unit[k === 'maxhp' ? 'maxHp' : k === 'maxmp' ? 'maxMp' : k], 0);
      },
      member_set: (w, self, other, a) => {
        const m = member(w, a[0]);
        const k = String(a[1] ?? '');
        if (!m || !['hp', 'mp', 'atk', 'def', 'mag', 'res', 'spd', 'evade', 'crit'].includes(k)) return undefined;
        m.unit[k] = num(a[2], m.unit[k]);
        m.unit.hp = clamp(m.unit.hp, 0, m.unit.maxHp);
        m.unit.mp = clamp(m.unit.mp, 0, m.unit.maxMp);
        m.unit.ko = m.unit.hp <= 0;
        h.saveMember(w, m.id, m.unit);
        return undefined;
      },
      exp_add: (w, self, other, a) => {
        h.run(w, [{ type: 'exp', value: num(a[0], 0) }], { a: self });
        return true;
      },
      battle_start: (w, self, other, a) => startBattle(w, a[0], null),
      battle_active: (w) => Boolean(w.battle || w.iso?.battle),
      encounter_rate: (w, self, other, a) => {
        if (!w.rpg) return 0;
        if (a.length) {
          w.rpg.settings = { ...w.rpg.settings, rate: Math.max(0, Math.round(num(a[0], 0))) };
          w.rpg.counter = nextCounter(w);
        }
        return num(w.rpg.settings.rate, 0);
      },
      menu_open: (w) => {
        if (w.rpg) openMenu(w, 'field');
        return Boolean(w.rpg);
      },
      steps: (w) => st(w).steps || 0,
    };
  }

  return { setup, adopt, ready, owns, behave, update, modal, contact, touching, startBattle, battleStep, endBattle, refreshFollowers, party, menuList, commands, techList, battleItems, alive, api, fieldItems };
}
