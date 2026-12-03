export function isoEngine() {
  const CELL = 16;
  const GRAVITY = 46;
  const DIRS = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const TEAM_COLORS = { player: '#6bb6ff', enemy: '#ff6b5c', ally: '#7bd88f', neutral: '#f6e4a6' };
  const num = (v, fallback) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : fallback);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function makeMap(iso, cols, rows, terrains) {
    const n = cols * rows;
    const h = new Int16Array(n);
    const t = new Uint8Array(n);
    const s = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      h[i] = clamp(Math.round(num(iso?.heights?.[i], 1)), 0, 31);
      t[i] = clamp(Math.round(num(iso?.terrain?.[i], 0)), 0, 255);
      s[i] = clamp(Math.round(num(iso?.slopes?.[i], 0)), 0, 4);
    }
    const tileW = Math.max(8, num(iso?.tileW, 32));
    return { cols, rows, h, t, s, extra: new Int16Array(n), terrains: terrains && terrains.length ? terrains : [{ id: 'chao', name: 'Chão', top: '#8a9a4a', side: '#6d4c34', cost: 1, defense: 0, water: false, hazard: 0, tile: 0, pattern: 'flat' }], tileW, tileH: Math.max(4, num(iso?.tileH, tileW / 2)), stepH: Math.max(1, num(iso?.stepH, 8)) };
  }

  const inside = (map, c, r) => c >= 0 && r >= 0 && c < map.cols && r < map.rows;
  const idx = (map, c, r) => r * map.cols + c;

  function terrainAt(map, c, r) {
    if (!inside(map, c, r)) return null;
    return map.terrains[map.t[idx(map, c, r)]] || map.terrains[0];
  }

  function cellTop(map, c, r) {
    if (!inside(map, c, r)) return -99;
    const i = idx(map, c, r);
    return map.h[i] + (map.s[i] ? 0.5 : 0) + map.extra[i];
  }

  function slopeLift(slope, fx, fy) {
    if (slope === 1) return 1 - fy;
    if (slope === 2) return fx;
    if (slope === 3) return fy;
    if (slope === 4) return 1 - fx;
    return 0;
  }

  function topAt(map, gx, gy) {
    const c = Math.floor(gx);
    const r = Math.floor(gy);
    if (!inside(map, c, r)) return -99;
    const i = idx(map, c, r);
    return map.h[i] + slopeLift(map.s[i], gx - c, gy - r) + map.extra[i];
  }

  function rotate(map, gx, gy, rot) {
    if (rot === 1) return [map.rows - gy, gx];
    if (rot === 2) return [map.cols - gx, map.rows - gy];
    if (rot === 3) return [gy, map.cols - gx];
    return [gx, gy];
  }

  function unrotate(map, u, v, rot) {
    if (rot === 1) return [v, map.rows - u];
    if (rot === 2) return [map.cols - u, map.rows - v];
    if (rot === 3) return [map.cols - v, u];
    return [u, v];
  }

  function rotateDir(dx, dy, rot) {
    let x = dx;
    let y = dy;
    for (let k = 0; k < rot; k++) [x, y] = [-y, x];
    return [x, y];
  }

  function unrotateDir(du, dv, rot) {
    let x = du;
    let y = dv;
    for (let k = 0; k < rot; k++) [x, y] = [y, -x];
    return [x, y];
  }

  function project(map, gx, gy, z, rot) {
    const [u, v] = rotate(map, gx, gy, rot);
    return { x: ((u - v) * map.tileW) / 2, y: ((u + v) * map.tileH) / 2 - z * map.stepH };
  }

  function bounds(map, rot) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    let top = 0;
    for (let i = 0; i < map.h.length; i++) top = Math.max(top, map.h[i] + map.extra[i] + 1);
    for (const [gx, gy] of [
      [0, 0],
      [map.cols, 0],
      [0, map.rows],
      [map.cols, map.rows],
    ]) {
      for (const z of [-2, top]) {
        const p = project(map, gx, gy, z, rot);
        x0 = Math.min(x0, p.x);
        y0 = Math.min(y0, p.y);
        x1 = Math.max(x1, p.x);
        y1 = Math.max(y1, p.y);
      }
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  function drawOrder(map, rot) {
    const out = [];
    for (let r = 0; r < map.rows; r++) {
      for (let c = 0; c < map.cols; c++) {
        const [u, v] = rotate(map, c + 0.5, r + 0.5, rot);
        out.push({ c, r, u: u - 0.5, v: v - 0.5, d: u + v });
      }
    }
    out.sort((a, b) => a.d - b.d || a.u - b.u);
    return out;
  }

  function insideDiamond(px, py, cx, cy, W, H) {
    return Math.abs(px - cx) / (W / 2) + Math.abs(py - cy) / (H / 2) <= 1;
  }

  function pick(map, rot, px, py) {
    const order = drawOrder(map, rot);
    for (let k = order.length - 1; k >= 0; k--) {
      const { c, r } = order[k];
      const top = cellTop(map, c, r);
      const p = project(map, c + 0.5, r + 0.5, top, rot);
      if (insideDiamond(px, py, p.x, p.y, map.tileW, map.tileH)) return { c, r };
      const h = map.h[idx(map, c, r)] + map.extra[idx(map, c, r)];
      const base = project(map, c + 0.5, r + 0.5, -1, rot);
      if (Math.abs(px - p.x) <= map.tileW / 2 && py >= p.y && py <= base.y + map.tileH / 2 && h > 0) {
        const t = Math.abs(px - p.x) / (map.tileW / 2);
        if (py >= p.y + (map.tileH / 2) * (1 - t) - 1) return { c, r };
      }
    }
    return null;
  }

  function screenFacing(map, rot, dc, dr) {
    const [du, dv] = rotateDir(dc, dr, rot);
    return { x: du - dv, y: du + dv };
  }

  function faceIndex(dc, dr) {
    if (Math.abs(dc) >= Math.abs(dr)) return dc >= 0 ? 1 : 3;
    return dr >= 0 ? 2 : 0;
  }

  function relation(attacker, target) {
    const dc = attacker.c - target.c;
    const dr = attacker.r - target.r;
    const len = Math.hypot(dc, dr) || 1;
    const [fx, fy] = DIRS[target.face || 0];
    const dot = (dc * fx + dr * fy) / len;
    if (dot > 0.5) return 'front';
    if (dot < -0.5) return 'back';
    return 'side';
  }

  function lineOfSight(map, c1, r1, z1, c2, r2, z2) {
    const x1 = c1 + 0.5;
    const y1 = r1 + 0.5;
    const x2 = c2 + 0.5;
    const y2 = r2 + 0.5;
    const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 4));
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      const gx = x1 + (x2 - x1) * t;
      const gy = y1 + (y2 - y1) * t;
      const c = Math.floor(gx);
      const r = Math.floor(gy);
      if ((c === c1 && r === r1) || (c === c2 && r === r2)) continue;
      const line = z1 + (z2 - z1) * t;
      if (cellTop(map, c, r) > line + 0.25) return false;
    }
    return true;
  }

  function occupancy(units, except = null) {
    const m = new Map();
    for (const u of units) if (u !== except && !u.dead && !u.unit?.ko) m.set(`${u.c},${u.r}`, u);
    return m;
  }

  function reach(map, unit, units, blocked = null) {
    const move = Math.max(0, Math.round(num(unit.unit?.move, 4)));
    const leap = Math.max(0, num(unit.unit?.leap, 2));
    const occ = occupancy(units, unit);
    const start = `${unit.c},${unit.r}`;
    const out = new Map([[start, { c: unit.c, r: unit.r, cost: 0, from: null, free: true }]]);
    const open = [[0, unit.c, unit.r]];
    while (open.length) {
      open.sort((a, b) => a[0] - b[0]);
      const [cost, c, r] = open.shift();
      if (cost > out.get(`${c},${r}`).cost) continue;
      const here = cellTop(map, c, r);
      for (const [dx, dy] of DIRS) {
        const nc = c + dx;
        const nr = r + dy;
        if (!inside(map, nc, nr)) continue;
        const key = `${nc},${nr}`;
        if (blocked && blocked.has(key)) continue;
        const ter = terrainAt(map, nc, nr);
        const step = num(ter?.cost, 1);
        if (step <= 0) continue;
        const there = cellTop(map, nc, nr);
        const dz = there - here;
        if (dz > leap + 0.01 || -dz > leap + 2.01) continue;
        const other = occ.get(key);
        if (other && other.unit?.team !== unit.unit?.team && !(unit.unit?.team !== 'enemy' && other.unit?.team !== 'enemy')) continue;
        const nextCost = cost + step;
        if (nextCost > move) continue;
        const prev = out.get(key);
        if (prev && prev.cost <= nextCost) continue;
        out.set(key, { c: nc, r: nr, cost: nextCost, from: `${c},${r}`, free: !other });
        open.push([nextCost, nc, nr]);
      }
    }
    for (const [k, v] of out) if (!v.free && k !== start) v.stop = false;
    return out;
  }

  function pathTo(cells, c, r) {
    const out = [];
    let key = `${c},${r}`;
    for (let guard = 0; key && guard < 400; guard++) {
      const node = cells.get(key);
      if (!node) return [];
      out.push([node.c, node.r]);
      key = node.from;
    }
    return out.reverse();
  }

  function rangeCells(map, from, skill, units = []) {
    const out = [];
    const min = num(skill.rangeMin, 1);
    const max = num(skill.rangeMax, 1);
    const fz = cellTop(map, from.c, from.r);
    if (skill.target === 'self' || (max === 0 && skill.shape !== 'all')) return [{ c: from.c, r: from.r }];
    if (skill.shape === 'all') return units.filter((u) => !u.dead).map((u) => ({ c: u.c, r: u.r }));
    const vertical = num(skill.vertical, 3);
    for (let r = from.r - max; r <= from.r + max; r++) {
      for (let c = from.c - max; c <= from.c + max; c++) {
        if (!inside(map, c, r)) continue;
        const d = Math.abs(c - from.c) + Math.abs(r - from.r);
        if (skill.shape === 'line' && c !== from.c && r !== from.r) continue;
        if (d < min || d > max) continue;
        const dz = cellTop(map, c, r) - fz;
        const reachUp = vertical + (skill.kind === 'physical' && max >= 2 ? Math.max(0, -dz) : 0);
        if (dz > reachUp || -dz > vertical + (max >= 2 ? 6 : 0)) continue;
        if (skill.kind === 'physical' && max >= 2 && !lineOfSight(map, from.c, from.r, fz + 1.2, c, r, cellTop(map, c, r) + 0.8)) continue;
        out.push({ c, r });
      }
    }
    return out;
  }

  function areaCells(map, from, center, skill, units = []) {
    const a = num(skill.area, 0);
    const shape = skill.shape;
    if (shape === 'all') {
      const team = units.find((u) => u.c === center.c && u.r === center.r)?.unit?.team;
      return units.filter((u) => !u.dead && (!team || u.unit?.team === team)).map((u) => ({ c: u.c, r: u.r }));
    }
    if (shape === 'line') {
      const dx = Math.sign(center.c - from.c);
      const dy = Math.sign(center.r - from.r);
      const out = [];
      for (let k = 1; k <= num(skill.rangeMax, 1); k++) {
        const c = from.c + dx * k;
        const r = from.r + dy * k;
        if (!inside(map, c, r)) break;
        out.push({ c, r });
      }
      return out;
    }
    if (shape === 'single' || a <= 0) return [{ c: center.c, r: center.r }];
    const out = [];
    const cz = cellTop(map, center.c, center.r);
    const vertical = Math.max(1, num(skill.vertical, 3));
    for (let r = center.r - a; r <= center.r + a; r++) {
      for (let c = center.c - a; c <= center.c + a; c++) {
        if (!inside(map, c, r)) continue;
        const dx = Math.abs(c - center.c);
        const dy = Math.abs(r - center.r);
        if (shape === 'diamond' && dx + dy > a) continue;
        if (shape === 'cross' && dx && dy) continue;
        if (Math.abs(cellTop(map, c, r) - cz) > vertical) continue;
        out.push({ c, r });
      }
    }
    return out;
  }

  function units(world) {
    return world.entities.filter((e) => e.unit && !e.dead);
  }

  function allies(a, b) {
    if (!a || !b) return false;
    if (a.team === b.team) return true;
    const good = (t) => t === 'player' || t === 'ally';
    return good(a.team) && good(b.team);
  }

  function setup(world, host) {
    const scene = world.scene;
    const iso = scene.iso || {};
    const rpgData = world.game.data.rpg || null;
    const map = makeMap(iso, world.cols, world.rows, rpgData?.terrains);
    world.tw = CELL;
    world.th = CELL;
    world.width = world.cols * CELL;
    world.height = world.rows * CELL;
    world.tiles = new Uint16Array(world.cols * world.rows);
    world.back = null;
    world.iso = {
      map,
      host,
      rot: num(iso.rotation, 0) & 3,
      spin: 0,
      mode: iso.mode === 'explore' ? 'explore' : 'tactics',
      controls: iso.controls || 'screen',
      victory: iso.victory || 'all',
      defeat: iso.defeat || 'all',
      turns: num(iso.turns, 10),
      goal: iso.goalC >= 0 && iso.goalR >= 0 ? { c: iso.goalC, r: iso.goalR } : null,
      sky: iso.sky || '#2b3a52',
      outline: iso.outline !== false,
      xray: iso.xray !== false,
      config: { ...(rpgData?.battle || {}) },
      repeat: { key: '', time: 0 },
      cursor: { c: 0, r: 0 },
      battle: null,
      highlights: null,
      hover: null,
      tick: 0,
    };
    return world.iso;
  }

  function adopt(world, e, place = {}) {
    const S = world.iso;
    const map = S.map;
    const p = e.actor.props || {};
    const size = e.behavior === 'isoBlock' ? CELL : e.behavior === 'item' || e.behavior === 'zone' ? 12 : 10;
    const ox = num(place.x, e.x - e.hx);
    const oy = num(place.y, e.y - e.hy);
    e.w = size;
    e.h = size;
    e.hx = (CELL - size) / 2;
    e.hy = (CELL - size) / 2;
    e.x = ox + e.hx;
    e.y = oy + e.hy;
    e.home = { x: e.x, y: e.y };
    e.c = clamp(Math.floor((e.x + e.w / 2) / CELL), 0, map.cols - 1);
    e.r = clamp(Math.floor((e.y + e.h / 2) / CELL), 0, map.rows - 1);
    e.z = topAt(map, (e.x + e.w / 2) / CELL, (e.y + e.h / 2) / CELL) + num(place.lift, 0);
    e.vz = 0;
    e.grounded = true;
    e.gravity = false;
    e.tall = e.behavior === 'isoBlock' ? Math.max(1, num(p.tall, 1)) : Math.max(1, Math.min(4, Math.ceil((e.sprite?.h || 16) / map.stepH / 1.5)));
    e.face = num(place.face, 2) & 3;
    if (e.behavior === 'chest' && (world.game.cleared[world.scene.id] || []).includes(`aberto:${place.id || ''}`)) {
      e.used = true;
      e.active = true;
      e.animSlot = 'active';
    }
    if (e.behavior === 'isoBlock' && !num(place.lift, 0) && S.mode === 'tactics') {
      map.extra[idx(map, e.c, e.r)] += e.tall;
      e.z = cellTop(map, e.c, e.r) - e.tall;
    }
    if (e.behavior === 'unit') {
      e.unit = host(world).rpg.makeUnit(e.actor, world.game.data.rpg, { team: place.team || p.team });
      e.unit.face = e.face;
      e.z = cellTop(map, e.c, e.r);
      const saved = world.game.rpgState?.members?.find((m) => m.actorId === e.actor.id && m.snap);
      if (saved && e.unit.team === 'player') {
        host(world).rpg.restoreUnit(e.unit, saved.snap);
        e.unit.hp = e.unit.maxHp;
        e.unit.mp = e.unit.maxMp;
        e.unit.ko = false;
        e.unit.status = {};
      }
      e.health = e.unit.hp;
    }
    syncCell(e);
    return e;
  }

  function host(world) {
    return world.iso.host;
  }

  function syncCell(e) {
    if (e.unit) {
      e.unit.c = e.c;
      e.unit.r = e.r;
      e.unit.face = e.face;
    }
  }

  function placeAtCell(world, e, c, r) {
    const map = world.iso.map;
    e.c = c;
    e.r = r;
    e.x = c * CELL + e.hx;
    e.y = r * CELL + e.hy;
    e.z = cellTop(map, c, r);
    syncCell(e);
  }

  function center(e) {
    return { gx: (e.x + e.w / 2) / CELL, gy: (e.y + e.h / 2) / CELL };
  }

  function projected(world, e, lift = 0) {
    const S = world.iso;
    const { gx, gy } = center(e);
    return project(S.map, gx, gy, (e.z || 0) + lift, S.rot);
  }

  function solidBlocks(world, self) {
    return world.entities.filter((b) => b !== self && !b.dead && b.behavior === 'isoBlock');
  }

  function footprintCells(x, y, w, h) {
    const out = [];
    const c0 = Math.floor(x / CELL);
    const c1 = Math.floor((x + w - 0.001) / CELL);
    const r0 = Math.floor(y / CELL);
    const r1 = Math.floor((y + h - 0.001) / CELL);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out.push([c, r]);
    return out;
  }

  function groundUnder(world, e, x, y, z, step) {
    const map = world.iso.map;
    let top = -99;
    for (const [c, r] of footprintCells(x, y, e.w, e.h)) {
      if (!inside(map, c, r)) return 99;
      const gx = clamp((x + e.w / 2) / CELL, c, c + 0.999);
      const gy = clamp((y + e.h / 2) / CELL, r, r + 0.999);
      const t = map.s[idx(map, c, r)] ? topAt(map, gx, gy) : cellTop(map, c, r);
      top = Math.max(top, t);
    }
    for (const b of solidBlocks(world, e)) {
      if (!(x < b.x + b.w && x + e.w > b.x && y < b.y + b.h && y + e.h > b.y)) continue;
      const bt = b.z + b.tall;
      if (bt <= z + step + 0.001) top = Math.max(top, bt);
    }
    return top;
  }

  function blockedAt(world, e, x, y, z, step) {
    const map = world.iso.map;
    for (const [c, r] of footprintCells(x, y, e.w, e.h)) {
      if (!inside(map, c, r)) return true;
      const ter = terrainAt(map, c, r);
      if (ter && num(ter.cost, 1) <= 0 && map.h[idx(map, c, r)] >= z - 0.5) return true;
      const gx = clamp((x + e.w / 2) / CELL, c, c + 0.999);
      const gy = clamp((y + e.h / 2) / CELL, r, r + 0.999);
      const t = map.s[idx(map, c, r)] ? topAt(map, gx, gy) : cellTop(map, c, r);
      if (t > z + step + 0.001) return true;
    }
    for (const b of solidBlocks(world, e)) {
      if (!(x < b.x + b.w && x + e.w > b.x && y < b.y + b.h && y + e.h > b.y)) continue;
      const bt = b.z + b.tall;
      if (b.z < z + e.tall - 0.05 && bt > z + step + 0.001) return true;
    }
    return false;
  }

  function inputVector(S, input) {
    const ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (!ix && !iy) return [0, 0];
    let du;
    let dv;
    if (S.controls === 'grid') {
      du = ix;
      dv = iy;
    } else {
      du = ix + 2 * iy;
      dv = 2 * iy - ix;
    }
    const len = Math.hypot(du, dv) || 1;
    const [gx, gy] = unrotateDir(du / len, dv / len, S.rot);
    return [gx, gy];
  }

  function updateFacingAnim(world, e, moving) {
    const S = world.iso;
    const [dc, dr] = DIRS[e.face || 0];
    const f = e.moveDir ? screenFacing(S.map, S.rot, e.moveDir[0], e.moveDir[1]) : screenFacing(S.map, S.rot, dc, dr);
    e.dir = f.x < -0.01 ? -1 : f.x > 0.01 ? 1 : e.dir || 1;
    const back = f.y < -0.01;
    if (e.unit?.ko) e.animSlot = 'ko';
    else if (e.pose && e.poseT > 0) e.animSlot = e.pose;
    else if (!e.grounded && e.behavior === 'isoHero') e.animSlot = e.vz > 0 ? 'jump' : 'fall';
    else e.animSlot = (moving ? 'run' : 'idle') + (back ? 'Up' : '');
  }

  function moveFree(world, e, dx, dy, step) {
    let hitX = false;
    let hitY = false;
    if (dx) {
      const nx = clamp(e.x + dx, 0, world.width - e.w);
      if (!blockedAt(world, e, nx, e.y, e.z, e.grounded ? step : 0.05)) e.x = nx;
      else hitX = true;
    }
    if (dy) {
      const ny = clamp(e.y + dy, 0, world.height - e.h);
      if (!blockedAt(world, e, e.x, ny, e.z, e.grounded ? step : 0.05)) e.y = ny;
      else hitY = true;
    }
    return hitX || hitY;
  }

  function verticalPhysics(world, e, dt, step) {
    const H = host(world);
    if (e.grounded) {
      const g = groundUnder(world, e, e.x, e.y, e.z, step);
      if (g < e.z - 0.05) {
        e.grounded = false;
        e.vz = 0;
      } else e.z = g;
      return;
    }
    e.vz -= GRAVITY * dt;
    const nz = e.z + e.vz * dt;
    if (e.vz > 0) {
      for (const b of solidBlocks(world, e)) {
        if (!(e.x < b.x + b.w && e.x + e.w > b.x && e.y < b.y + b.h && e.y + e.h > b.y)) continue;
        if (e.z + e.tall <= b.z + 0.01 && nz + e.tall > b.z) {
          e.vz = -2;
          e.z = b.z - e.tall;
          bump(world, e, b);
          return;
        }
      }
    }
    e.z = nz;
    const g = groundUnder(world, e, e.x, e.y, Math.max(e.z, nz), 0.05);
    if (e.z <= g) {
      const speed = -e.vz;
      e.z = g;
      e.vz = 0;
      e.grounded = true;
      H.own(world, e, 'landed');
      if (e === world.player) {
        H.sound(world, e.actor.sounds?.land);
        H.fire(world, 'land', { a: e });
      }
      if (speed > 14) dust(world, e, 6);
    }
    if (e.z < -6) {
      if (e === world.player) H.killPlayer(world);
      else H.destroy(world, e);
    }
  }

  function dust(world, e, n) {
    const p = projected(world, e);
    host(world).effect(world, 'dust', p.x, p.y, n);
  }

  function bump(world, hero, block) {
    const H = host(world);
    const p = block.actor.props || {};
    block.bumpT = 0.18;
    if (block.used && p.once !== false) return;
    block.used = true;
    block.active = true;
    H.sound(world, block.actor.sounds?.activate);
    const pos = projected(world, block, block.tall);
    if (p.surprise) {
      const spawned = H.spawnActor(world, p.surprise, block.x - block.hx, block.y - block.hy);
      if (spawned) {
        spawned.z = block.z + block.tall;
        spawned.grounded = true;
      }
    }
    const points = num(p.points, 0);
    const v = world.game.data.scoreVar;
    if (points && v && v in world.game.vars) {
      world.game.vars[v] += points;
      H.floatText(world, pos.x, pos.y - 6, `+${points}`, '#f6e4a6');
    }
    H.effect(world, 'sparkle', pos.x, pos.y - 4, 8);
    H.own(world, block, 'collision', null, hero);
    H.fire(world, 'touch', { a: hero, b: block });
  }

  function exploreHero(world, e, input, dt) {
    const S = world.iso;
    const H = host(world);
    const p = e.actor.props || {};
    const step = num(p.step, 1);
    const [gx, gy] = inputVector(S, input);
    const ter = terrainAt(S.map, Math.floor(center(e).gx), Math.floor(center(e).gy));
    let speed = num(p.speed, 56) * (input.dash ? 1.6 : 1);
    if (ter?.water && e.grounded) speed *= 0.6;
    if (e.hurt > 0.9) speed = 0;
    const moving = Boolean(gx || gy) && speed > 0;
    e.vx = gx * speed;
    e.vy = gy * speed;
    if (moving) {
      e.moveDir = [gx, gy];
      e.face = faceIndex(gx, gy);
      moveFree(world, e, gx * speed * dt, gy * speed * dt, step);
      if (e.grounded && Math.floor(e.t * 8) !== Math.floor((e.t - dt) * 8) && input.dash) dust(world, e, 1);
    } else e.moveDir = null;
    if (input.jumpPressed && e.grounded && !world.dialog) {
      e.vz = Math.sqrt(2 * GRAVITY * Math.max(0.5, num(p.hop, 2.5)));
      e.grounded = false;
      H.sound(world, e.actor.sounds?.jump);
      H.fire(world, 'jump', { a: e });
    }
    verticalPhysics(world, e, dt, step);
    if (e.grounded && ter?.hazard > 0 && e.hurt <= 0) H.damage(world, e, ter.hazard, null);
    e.c = clamp(Math.floor(center(e).gx), 0, S.map.cols - 1);
    e.r = clamp(Math.floor(center(e).gy), 0, S.map.rows - 1);
    updateFacingAnim(world, e, moving);
  }

  function exploreFoe(world, e, dt) {
    const S = world.iso;
    const p = e.actor.props || {};
    const P = world.player;
    let tx = 0;
    let ty = 0;
    const me = center(e);
    if (P && !P.dead && p.chase !== false) {
      const pc = center(P);
      const d = Math.hypot(pc.gx - me.gx, pc.gy - me.gy) * CELL;
      if (d < num(p.range, 64) && Math.abs(P.z - e.z) < 3) {
        tx = pc.gx - me.gx;
        ty = pc.gy - me.gy;
      }
    }
    if (!tx && !ty) {
      e.wanderT = (e.wanderT || 0) - dt;
      if (e.wanderT <= 0) {
        e.wanderT = 1 + world.game.random() * 2;
        const a = world.game.random() * Math.PI * 2;
        const hx = (e.home.x + e.w / 2) / CELL;
        const hy = (e.home.y + e.h / 2) / CELL;
        const far = Math.hypot(me.gx - hx, me.gy - hy) * CELL > num(p.wander, 32);
        e.wanderDir = far ? [hx - me.gx, hy - me.gy] : world.game.random() < 0.35 ? [0, 0] : [Math.cos(a), Math.sin(a)];
      }
      [tx, ty] = e.wanderDir || [0, 0];
    }
    const len = Math.hypot(tx, ty);
    const moving = len > 0.05;
    if (moving) {
      const sp = num(p.speed, 30) * dt;
      e.moveDir = [tx / len, ty / len];
      e.face = faceIndex(tx, ty);
      if (moveFree(world, e, (tx / len) * sp, (ty / len) * sp, 1)) e.wanderT = 0;
    } else e.moveDir = null;
    verticalPhysics(world, e, dt, 1);
    updateFacingAnim(world, e, moving);
  }

  function touching(world, a, b) {
    const az = num(a.z, 0);
    const bz = num(b.z, 0);
    return az < bz + Math.max(1, num(b.tall, 1)) && bz < az + Math.max(1, num(a.tall, 1));
  }

  function owns() {
    return true;
  }

  function behave(world, e, input, dt) {
    const S = world.iso;
    if (e.poseT > 0) {
      e.poseT -= dt;
      if (e.poseT <= 0) e.pose = '';
    }
    if (e.bumpT > 0) e.bumpT -= dt;
    if (S.mode === 'explore') {
      if (e.behavior === 'isoHero') return exploreHero(world, e, input, dt);
      if (e.behavior === 'foe') return exploreFoe(world, e, dt);
      if (e.behavior === 'npc') {
        const P = world.player;
        if (P && e.near) e.moveDir = [center(P).gx - center(e).gx, center(P).gy - center(e).gy];
        updateFacingAnim(world, e, false);
        return;
      }
    }
    if (e.behavior === 'emitter' || e.behavior === 'spawner') return timedSpawns(world, e, dt);
    if (e.unit) return;
    if (e.behavior !== 'isoBlock' && !e.grounded) verticalPhysics(world, e, dt, 0.05);
    if (e.behavior !== 'isoBlock' && e.behavior !== 'decor') updateFacingAnim(world, e, false);
  }

  function timedSpawns(world, e, dt) {
    const H = host(world);
    const p = e.actor.props || {};
    const P = world.player;
    if (num(p.range, 0) > 0 && P && Math.hypot(P.x - e.x, P.y - e.y) > num(p.range, 0)) return;
    e.cool = (e.cool || 0) - dt;
    if (e.cool > 0) return;
    e.cool = Math.max(0.02, num(p.every, 1));
    if (e.behavior === 'emitter') {
      const pos = projected(world, e, 0.5);
      H.effect(world, p.effect || 'fire', pos.x, pos.y, num(p.amount, 3));
    } else if (p.spawns) {
      const alive = world.entities.filter((x) => !x.dead && x.spawnedBy === e.uid).length;
      if (alive >= num(p.max, 3)) return;
      const s = H.spawnActor(world, p.spawns, e.x - e.hx, e.y - e.hy);
      if (s) {
        s.spawnedBy = e.uid;
        e.active = true;
        e.activeT = 0.3;
        H.sound(world, e.actor.sounds?.spawn);
      }
    }
  }

  function contact(world, a, b) {
    const P = world.player;
    if (!P || P.dead) return false;
    const foe = a === P ? b : b === P ? a : null;
    if (!foe || foe.behavior !== 'foe' || world.pending || world.battle || foe.engaged || world.graceT > 0) return false;
    foe.engaged = true;
    host(world).encounter(world, foe);
    return true;
  }

  function rotateView(world, delta) {
    const S = world.iso;
    if (!S) return;
    S.rot = (((S.rot + delta) % 4) + 4) % 4;
    S.spin = 0.18;
    snapCamera(world);
  }

  function focusPoint(world) {
    const S = world.iso;
    if (S.battle && S.mode === 'tactics') {
      const b = S.battle;
      const c = b.focus || b.cursor || { c: 0, r: 0 };
      if (b.moving && b.active) return projected(world, b.active, 1);
      return project(S.map, c.c + 0.5, c.r + 0.5, cellTop(S.map, c.c, c.r), S.rot);
    }
    const T = world.camera.target || world.player;
    if (T && !T.dead) return projected(world, T, 1);
    const bb = bounds(S.map, S.rot);
    return { x: bb.x + bb.w / 2, y: bb.y + bb.h / 2 };
  }

  function camera(world, snap, dt) {
    const S = world.iso;
    const cam = world.camera;
    if (cam.zoom !== cam.zoomTo) cam.zoom = cam.zoomSpeed > 0 && !snap ? cam.zoom + (cam.zoomTo - cam.zoom) * Math.min(1, (dt * 4) / cam.zoomSpeed) : cam.zoomTo;
    const z = cam.zoom || 1;
    const W = world.view.width / z;
    const H = world.view.height / z;
    const f = focusPoint(world);
    const bb = bounds(S.map, S.rot);
    let tx = f.x - W / 2;
    let ty = f.y - H / 2;
    tx = bb.w <= W ? bb.x + bb.w / 2 - W / 2 : clamp(tx, bb.x - 8, bb.x + bb.w - W + 8);
    ty = bb.h <= H ? bb.y + bb.h / 2 - H / 2 : clamp(ty, bb.y - 8, bb.y + bb.h - H + 8);
    if (snap || cam.mode === 'snap' || cam.mode === 'fixed') {
      cam.x = tx;
      cam.y = ty;
    } else {
      const k = Math.min(1, dt * 6);
      cam.x += (tx - cam.x) * k;
      cam.y += (ty - cam.y) * k;
    }
  }

  function snapCamera(world) {
    camera(world, true, 0);
  }

  function repeatDir(S, input, dt) {
    const keys = ['up', 'down', 'left', 'right'];
    for (const k of keys) {
      if (input[k + 'Pressed']) {
        S.repeat = { key: k, time: 0.28 };
        return k;
      }
    }
    if (S.repeat.key && input[S.repeat.key]) {
      S.repeat.time -= dt;
      if (S.repeat.time <= 0) {
        S.repeat.time = 0.07;
        return S.repeat.key;
      }
    } else S.repeat.key = '';
    return '';
  }

  function cursorStep(S, key) {
    const map = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[key];
    if (!map) return [0, 0];
    return unrotateDir(map[0], map[1], S.rot).map((v) => Math.round(v));
  }

  function liveUnits(world) {
    return units(world).filter((u) => !u.unit.ko);
  }

  function deployParty(world) {
    const S = world.iso;
    const H = host(world);
    const cells = (world.scene.iso?.deploy || []).map((i) => ({ c: i % S.map.cols, r: Math.floor(i / S.map.cols) }));
    if (!cells.length) return false;
    const taken = (c, r) => world.entities.some((e) => !e.dead && e.c === c && e.r === r && (e.unit || e.behavior === 'isoBlock' || e.behavior === 'decor'));
    const present = new Set(units(world).map((u) => u.actor.id));
    for (const m of world.game.rpgState?.members || []) {
      if (present.has(m.actorId)) continue;
      const free = cells.find((x) => !taken(x.c, x.r));
      if (!free) break;
      const e = H.spawnActor(world, m.actorId, free.c * CELL, free.r * CELL);
      if (e && e.unit) {
        e.unit.team = 'player';
        e.face = facingTowardFoes(world, e);
        syncCell(e);
      }
    }
    return true;
  }

  function beginBattle(world) {
    const S = world.iso;
    const H = host(world);
    const deploy = deployParty(world);
    const list = units(world);
    for (const u of list) {
      u.unit.ct = Math.round(world.game.random() * 30);
      u.health = u.unit.hp;
    }
    const first = list.find((u) => u.unit.team === 'player') || list[0];
    S.battle = { phase: deploy ? 'deploy' : 'intro', timer: 1.6, active: null, moved: false, acted: false, cursor: first ? { c: first.c, r: first.r } : { c: 0, r: 0 }, menu: { index: 0 }, reach: null, targets: null, area: null, skill: null, round: 1, acted0: new Set(), turns: 0, banner: deploy ? { text: 'Posicione o grupo', sub: 'Z escolhe e troca  Tab ou Shift: lutar', time: 3 } : { text: 'Batalha!', sub: victoryText(S), time: 1.6 }, log: [], result: '', order: [], queue: [], wait: 0 };
    H.fire(world, 'battleStart', {});
    H.sound(world, '');
  }

  function victoryText(S) {
    if (S.victory === 'leader') return 'Derrote o líder inimigo';
    if (S.victory === 'survive') return `Sobreviva ${S.turns} rodadas`;
    if (S.victory === 'reach') return 'Chegue ao ponto marcado';
    return 'Derrote todos os inimigos';
  }

  function say(world, text) {
    const b = world.iso.battle;
    if (!b) return;
    b.log.push({ text, time: 2.4 });
    if (b.log.length > 4) b.log.shift();
  }

  function unitMenu(b) {
    return [
      { id: 'move', label: 'Mover', off: b.moved },
      { id: 'act', label: 'Agir', off: b.acted },
      { id: 'wait', label: 'Esperar', off: false },
      { id: 'status', label: 'Estado', off: false },
    ];
  }

  function skillMenu(e) {
    return e.unit.skills.map((s) => ({ id: s.id, label: s.mp ? `${s.name} ${s.mp}MP` : s.name, skill: s, off: e.unit.mp < num(s.mp, 0) || (s.combo && !comboReady(e, s)) }));
  }

  function comboReady(e, s) {
    return !s.combo || !String(s.combo).trim();
  }

  function startTurn(world) {
    const S = world.iso;
    const H = host(world);
    const b = S.battle;
    const list = units(world);
    const next = H.rpg.nextTurn(list.map((x) => x.unit));
    if (!next) return finish(world, 'lost');
    const e = list.find((x) => x.unit === next);
    b.active = e;
    b.moved = false;
    b.acted = false;
    b.menu = { index: 0 };
    b.reach = null;
    b.targets = null;
    b.area = null;
    b.skill = null;
    b.start = { c: e.c, r: e.r, face: e.face };
    b.cursor = { c: e.c, r: e.r };
    b.focus = { c: e.c, r: e.r };
    if (e.unit.team === 'player') {
      b.turns++;
      const living = liveUnits(world).filter((u) => u.unit.team === 'player').length || 1;
      b.round = 1 + Math.floor((b.turns - 1) / living);
    }
    const res = H.rpg.startTurn(e.unit);
    const pos = projected(world, e, e.tall + 0.5);
    for (const ev of res.events) {
      if (ev.kind === 'poison') H.floatText(world, pos.x, pos.y, `-${ev.amount}`, '#c9a4ff');
      else if (ev.kind === 'regen') H.floatText(world, pos.x, pos.y, `+${ev.amount}`, '#7bd88f');
    }
    const burn = Math.round(num(terrainAt(S.map, e.c, e.r)?.hazard, 0));
    if (burn > 0 && !e.unit.ko) {
      e.unit.hp = Math.max(0, e.unit.hp - burn);
      if (e.unit.hp <= 0) e.unit.ko = true;
      H.floatText(world, pos.x, pos.y - 7, `-${burn}`, '#e0582c');
    }
    e.health = e.unit.hp;
    if (e.unit.ko) {
      unitFell(world, e);
      b.phase = 'pause';
      b.wait = 0.6;
      b.after = 'check';
      return;
    }
    H.own(world, e, 'turnStart');
    H.fire(world, 'turnStart', { a: e });
    if (res.skip) {
      H.floatText(world, pos.x, pos.y, e.unit.status.sleep ? 'ZZZ' : 'PARADO', '#a3c4d6');
      H.rpg.endTurn(e.unit, false, false);
      b.phase = 'pause';
      b.wait = 0.8;
      b.after = 'next';
      return;
    }
    if (e.unit.team === 'player') {
      b.phase = 'menu';
      say(world, `Vez de ${e.unit.name}`);
    } else {
      b.phase = 'ai';
      b.wait = 0.45;
    }
  }

  function computeReach(world, e) {
    const S = world.iso;
    const blocked = new Set();
    for (const o of world.entities) if (!o.dead && !o.unit && (o.behavior === 'decor' || (o.behavior === 'isoBlock' && o.z > cellTop(S.map, o.c, o.r) - 0.01))) blocked.add(`${o.c},${o.r}`);
    return reach(S.map, e, units(world), blocked);
  }

  function targetCells(world, e, skill, from = e) {
    const S = world.iso;
    return rangeCells(S.map, { c: from.c, r: from.r }, skill, units(world).filter((u) => !u.unit.ko || skill.kind === 'revive'));
  }

  function affected(world, e, skill, center, from = e) {
    const S = world.iso;
    const list = units(world);
    const cells = areaCells(S.map, { c: from.c, r: from.r }, center, skill, list);
    const keys = new Set(cells.map((x) => `${x.c},${x.r}`));
    let hits = list.filter((u) => keys.has(`${u.c},${u.r}`));
    if (skill.kind === 'revive') hits = hits.filter((u) => u.unit.ko);
    else hits = hits.filter((u) => !u.unit.ko);
    if (skill.target === 'ally') hits = hits.filter((u) => allies(u.unit, e.unit));
    if (skill.target === 'enemy' && skill.shape === 'all') hits = hits.filter((u) => !allies(u.unit, e.unit));
    if (skill.target === 'self') hits = hits.filter((u) => u === e);
    return { cells, hits };
  }

  function ctxFor(world, user, target, from = user) {
    const S = world.iso;
    const fu = { c: from.c, r: from.r };
    return { facing: target === user ? 'front' : relation(fu, { c: target.c, r: target.r, face: target.face }), height: cellTop(S.map, from.c, from.r) - cellTop(S.map, target.c, target.r), cover: num(terrainAt(S.map, target.c, target.r)?.defense, 0), config: S.config };
  }

  function preview(world, e, skill, center) {
    const H = host(world);
    const { hits } = affected(world, e, skill, center);
    return hits.map((t) => ({ target: t, ...H.rpg.estimate(e.unit, t.unit, skill, ctxFor(world, e, t)) }));
  }

  function execute(world, e, skill, center) {
    const S = world.iso;
    const H = host(world);
    const b = S.battle;
    e.unit.mp = Math.max(0, e.unit.mp - num(skill.mp, 0));
    if (center.c !== e.c || center.r !== e.r) e.face = faceIndex(center.c - e.c, center.r - e.r);
    syncCell(e);
    e.pose = skill.kind === 'physical' ? 'attack' : 'cast';
    e.poseT = 0.5;
    H.sound(world, skill.sound || (skill.kind === 'physical' ? e.actor.sounds?.attack : e.actor.sounds?.cast));
    const { hits, cells } = affected(world, e, skill, center);
    b.flashCells = cells;
    b.flashT = 0.45;
    say(world, `${e.unit.name}: ${skill.name}`);
    const results = [];
    for (const t of hits) {
      const r = H.rpg.perform(e.unit, t.unit, skill, ctxFor(world, e, t), world.game.random);
      results.push(r);
      const pos = projected(world, t, t.tall + 0.4);
      H.effect(world, skill.effect || 'sparkle', pos.x, pos.y + 4, 10, skill.color);
      if (r.miss) H.floatText(world, pos.x, pos.y, 'ERROU', '#d6bdb8');
      else if (r.revived) H.floatText(world, pos.x, pos.y, 'VIVO!', '#f6e4a6');
      else if (r.kind === 'heal') H.floatText(world, pos.x, pos.y, `+${r.amount}`, '#7bd88f');
      else if (r.kind === 'status') H.floatText(world, pos.x, pos.y, statusName(r.status), '#c9a4ff');
      else if (r.amount < 0) H.floatText(world, pos.x, pos.y, `+${-r.amount}`, '#7bd88f');
      else {
        H.floatText(world, pos.x, pos.y, r.crit ? `${r.amount}!` : String(r.amount), r.crit ? '#ffd27a' : '#faf6ef');
        if (r.status) H.floatText(world, pos.x, pos.y - 7, statusName(r.status), '#c9a4ff');
        t.hurt = 0.3;
        t.pose = 'hurt';
        t.poseT = 0.35;
        H.sound(world, t.actor.sounds?.hurt);
        if (r.drained) {
          const pe = projected(world, e, e.tall + 0.4);
          H.floatText(world, pe.x, pe.y, `+${r.drained}`, '#7bd88f');
        }
      }
      t.health = t.unit.hp;
      if (r.ko) unitFell(world, t, e);
      if (r.revived) {
        t.alpha = 1;
        t.health = t.unit.hp;
      }
    }
    e.health = e.unit.hp;
    if (results.some((r) => r.crit)) world.shake = Math.max(world.shake, 0.15);
    return results;
  }

  function statusName(s) {
    return { poison: 'VENENO', regen: 'REGEN', sleep: 'SONO', haste: 'PRESSA', slow: 'LENTO', protect: 'PROTEGE', shell: 'ESCUDO', stop: 'PARADO', blind: 'CEGO', cure: 'CURADO' }[s] || String(s || '').toUpperCase();
  }

  function unitFell(world, t, by = null) {
    const H = host(world);
    t.unit.ko = true;
    t.unit.hp = 0;
    t.health = 0;
    t.alpha = 0.55;
    H.sound(world, t.actor.sounds?.die);
    const pos = projected(world, t, 1);
    H.effect(world, 'smoke', pos.x, pos.y, 10);
    say(world, `${t.unit.name} caiu!`);
    H.own(world, t, 'destroy');
    H.fire(world, 'unitDefeated', { a: t, b: by });
    const b = world.iso.battle;
    if (b && t.unit.team === 'enemy') {
      b.spoils = b.spoils || { exp: 0, gold: 0, drops: [] };
      b.spoils.exp += t.unit.reward.exp;
      b.spoils.gold += t.unit.reward.gold;
      if (t.unit.reward.drop) b.spoils.drops.push(t.unit.reward.drop);
    }
  }

  function outcome(world) {
    const S = world.iso;
    const b = S.battle;
    const list = units(world);
    const players = list.filter((u) => u.unit.team === 'player');
    const enemies = list.filter((u) => u.unit.team === 'enemy');
    const alive = (arr) => arr.filter((u) => !u.unit.ko);
    if (!alive(players).length) return 'lost';
    if (S.defeat === 'leader' && players.some((u) => u.unit.leader && u.unit.ko)) return 'lost';
    if (S.victory === 'leader') {
      const leaders = enemies.filter((u) => u.unit.leader);
      if ((leaders.length ? leaders : enemies).every((u) => u.unit.ko)) return 'won';
    } else if (S.victory === 'survive') {
      if (b.round > S.turns) return 'won';
    } else if (S.victory === 'reach') {
      if (S.goal && alive(players).some((u) => u.c === S.goal.c && u.r === S.goal.r)) return 'won';
    } else if (!alive(enemies).length) return 'won';
    if (S.victory !== 'all' && enemies.length && !alive(enemies).length) return 'won';
    return '';
  }

  function finish(world, result) {
    const S = world.iso;
    const H = host(world);
    const b = S.battle;
    if (!b || b.result) return;
    b.result = result;
    b.phase = 'end';
    b.wait = 2.4;
    b.banner = { text: result === 'won' ? 'Vitória!' : 'Derrota...', sub: '', time: 2.4 };
    const players = units(world).filter((u) => u.unit.team === 'player');
    if (result === 'won') {
      const sp = b.spoils || { exp: 0, gold: 0, drops: [] };
      const cfg = S.config;
      const living = players.filter((u) => !u.unit.ko);
      const share = living.length ? Math.round((sp.exp * num(cfg.exp, 1)) / living.length) : 0;
      const lines = [];
      for (const u of living) {
        u.pose = 'victory';
        u.poseT = 2.4;
        const ups = H.rpg.gainExp(u.unit, share, num(cfg.maxLevel, 99));
        if (ups.length) {
          lines.push(`${u.unit.name} subiu para o nível ${u.unit.level}!`);
          H.fire(world, 'levelUp', { a: u });
        }
      }
      const gold = Math.round(sp.gold * num(cfg.gold, 1));
      H.party(world).gold += gold;
      for (const d of sp.drops) H.giveItem(world, d, 1);
      b.banner.sub = `${share} EXP  ${gold} ouro${sp.drops.length ? `  ${sp.drops.length} item(ns)` : ''}`;
      for (const l of lines) say(world, l);
      H.fire(world, 'battleWon', {});
    } else H.fire(world, 'battleLost', {});
    for (const u of players) H.saveMember(world, u.actor.id, u.unit);
  }

  function closeBattle(world) {
    const H = host(world);
    const b = world.iso.battle;
    if (world.pending) return;
    if (b.result === 'won') H.afterBattle(world, 'won');
    else H.afterBattle(world, 'lost');
  }

  function face(world, e, dir) {
    e.face = dir & 3;
    syncCell(e);
  }

  function aiPlan(world, e) {
    const S = world.iso;
    const H = host(world);
    const u = e.unit;
    const list = units(world);
    const cells = computeReach(world, e);
    let options = [...cells.values()].filter((c) => c.free !== false && !list.some((o) => o !== e && !o.unit.ko && o.c === c.c && o.r === c.r));
    const foes = list.filter((o) => !o.unit.ko && !allies(o.unit, u));
    if (u.ai === 'still') options = options.filter((c) => c.c === e.c && c.r === e.r);
    let best = null;
    const skills = u.skills.filter((s) => H.rpg.afford(u, s) && comboReady(e, s));
    for (const cell of options) {
      const from = { c: cell.c, r: cell.r };
      for (const s of skills) {
        for (const t of rangeCells(S.map, from, s, list)) {
          const { hits } = affected(world, { ...e, c: from.c, r: from.r, unit: u }, s, t, from);
          if (!hits.length) continue;
          const score = H.rpg.scoreOption(u, s, hits.map((h) => h.unit), (tu) => {
            const ent = hits.find((h) => h.unit === tu);
            return ctxFor(world, { c: from.c, r: from.r, unit: u }, ent, from);
          }, u.ai);
          if (!Number.isFinite(score)) continue;
          const tweak = score - cell.cost * 0.4 + (u.ai === 'defend' && cell.cost ? -3 : 0);
          if (!best || tweak > best.score) best = { score: tweak, cell, skill: s, target: t };
        }
      }
    }
    if (best) return best;
    let move = null;
    if (u.ai !== 'still' && u.ai !== 'defend' && foes.length) {
      for (const cell of options) {
        const d = Math.min(...foes.map((f) => Math.abs(f.c - cell.c) + Math.abs(f.r - cell.r)));
        const score = u.ai === 'flee' ? d : -d;
        if (!move || score > move.score) move = { score, cell };
      }
    }
    return { cell: move ? move.cell : null, skill: null, target: null };
  }

  function facingTowardFoes(world, e) {
    const foes = liveUnits(world).filter((o) => !allies(o.unit, e.unit));
    if (!foes.length) return e.face;
    let best = foes[0];
    let bd = Infinity;
    for (const f of foes) {
      const d = Math.abs(f.c - e.c) + Math.abs(f.r - e.r);
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    return faceIndex(best.c - e.c, best.r - e.r);
  }

  function startMove(world, e, path) {
    const b = world.iso.battle;
    b.moving = { path, i: 0, t: 0 };
    b.moved = true;
    b.phase = 'moving';
  }

  function stepMoving(world, dt) {
    const S = world.iso;
    const b = S.battle;
    const e = b.active;
    const m = b.moving;
    if (!m || !e) return true;
    if (m.i >= m.path.length - 1) {
      const [c, r] = m.path[m.path.length - 1];
      placeAtCell(world, e, c, r);
      b.moving = null;
      return true;
    }
    const [c0, r0] = m.path[m.i];
    const [c1, r1] = m.path[m.i + 1];
    const z0 = cellTop(S.map, c0, r0);
    const z1 = cellTop(S.map, c1, r1);
    const dur = Math.abs(z1 - z0) >= 1 ? 0.24 : 0.14;
    m.t += dt * (world.input?.dash ? 2.5 : 1);
    const k = Math.min(1, m.t / dur);
    e.face = faceIndex(c1 - c0, r1 - r0);
    e.moveDir = [c1 - c0, r1 - r0];
    e.x = (c0 + (c1 - c0) * k) * CELL + e.hx;
    e.y = (r0 + (r1 - r0) * k) * CELL + e.hy;
    const arc = Math.abs(z1 - z0) >= 1 ? Math.sin(k * Math.PI) * (0.6 + Math.abs(z1 - z0) * 0.25) : 0;
    e.z = z0 + (z1 - z0) * k + arc;
    e.c = k < 0.5 ? c0 : c1;
    e.r = k < 0.5 ? r0 : r1;
    updateFacingAnim(world, e, true);
    if (k >= 1) {
      m.i++;
      m.t = 0;
    }
    return false;
  }

  function endTurnNow(world) {
    const S = world.iso;
    const H = host(world);
    const b = S.battle;
    const e = b.active;
    if (!e) return;
    H.rpg.endTurn(e.unit, b.moved, b.acted);
    H.own(world, e, 'turnEnd');
    e.moveDir = null;
    updateFacingAnim(world, e, false);
    b.active = null;
    b.reach = null;
    b.targets = null;
    b.area = null;
    const r = outcome(world);
    if (r) return finish(world, r);
    b.phase = 'pause';
    b.wait = 0.25;
    b.after = 'next';
  }

  function pickCell(world, input) {
    const S = world.iso;
    const m = world.mouse;
    if (!m || !input.mouse || m.gx < 0) return null;
    const hit = pick(S.map, S.rot, m.x, m.y);
    return hit;
  }

  function moveCursor(world, input, dt, allowed) {
    const S = world.iso;
    const b = S.battle;
    const key = repeatDir(S, input, dt);
    if (key) {
      const [dx, dy] = cursorStep(S, key);
      const nc = clamp(b.cursor.c + dx, 0, S.map.cols - 1);
      const nr = clamp(b.cursor.r + dy, 0, S.map.rows - 1);
      b.cursor = { c: nc, r: nr };
    }
    const m = pickCell(world, input);
    if (m && (m.c !== S.hoverCell?.c || m.r !== S.hoverCell?.r)) {
      S.hoverCell = m;
      if (!allowed || allowed(m.c, m.r)) b.cursor = { c: m.c, r: m.r };
    }
    b.focus = b.cursor;
    const click = input.mouse?.leftPressed && m;
    return { confirm: input.jumpPressed || click, cancel: input.actionPressed || input.mouse?.rightPressed };
  }

  function menuNav(world, input, dt, items) {
    const S = world.iso;
    const b = S.battle;
    const key = repeatDir(S, input, dt);
    if (key === 'up') b.menu.index = (b.menu.index + items.length - 1) % items.length;
    if (key === 'down') b.menu.index = (b.menu.index + 1) % items.length;
    return { confirm: input.jumpPressed, cancel: input.actionPressed || input.mouse?.rightPressed };
  }

  function update(world, input, dt) {
    const S = world.iso;
    if (!S) return false;
    S.tick += dt;
    if (world.graceT > 0) world.graceT -= dt;
    if (S.spin > 0) S.spin = Math.max(0, S.spin - dt);
    if (input.turnLeftPressed) rotateView(world, 1);
    if (input.turnRightPressed) rotateView(world, -1);
    if (S.mode !== 'tactics') {
      if (input.actionPressed && world.player && !world.dialog && !world.battle) openChest(world, world.player);
      return false;
    }
    if (!S.battle) beginBattle(world);
    const b = S.battle;
    for (const l of b.log) l.time -= dt;
    b.log = b.log.filter((l) => l.time > 0);
    if (b.banner) {
      b.banner.time -= dt;
      if (b.banner.time <= 0) b.banner = null;
    }
    if (b.flashT > 0) b.flashT -= dt;
    for (const e of units(world)) {
      if (e.poseT > 0) {
        e.poseT -= dt;
        if (e.poseT <= 0) e.pose = '';
      }
      if (e !== b.active || b.phase !== 'moving') updateFacingAnim(world, e, false);
    }
    const H = host(world);
    const e = b.active;
    if (b.phase === 'deploy') {
      const cells = new Set((world.scene.iso?.deploy || []).map((i) => `${i % S.map.cols},${Math.floor(i / S.map.cols)}`));
      b.deployCells = cells;
      const nav = moveCursor(world, input, dt);
      const here = units(world).find((u) => u.c === b.cursor.c && u.r === b.cursor.r && u.unit.team === 'player');
      if (nav.confirm) {
        if (b.picked && cells.has(`${b.cursor.c},${b.cursor.r}`)) {
          const other = here && here !== b.picked ? here : null;
          const from = { c: b.picked.c, r: b.picked.r };
          placeAtCell(world, b.picked, b.cursor.c, b.cursor.r);
          if (other) placeAtCell(world, other, from.c, from.r);
          b.picked = null;
        } else if (here) b.picked = here;
      } else if (nav.cancel) {
        if (b.picked) b.picked = null;
      }
      if (input.menuPressed || (input.dashPressed && !b.picked)) {
        b.phase = 'intro';
        b.deployCells = null;
        b.picked = null;
        b.banner = { text: 'Batalha!', sub: victoryText(S), time: 1.6 };
        b.timer = 1.6;
      }
      return true;
    }
    if (b.phase === 'intro') {
      b.timer -= dt;
      if (b.timer <= 0 || input.jumpPressed) startTurn(world);
      return true;
    }
    if (b.phase === 'pause') {
      b.wait -= dt * (input.dash ? 3 : 1);
      if (b.wait > 0) return true;
      if (b.after === 'next' || b.after === 'check') {
        const r = outcome(world);
        if (r) finish(world, r);
        else startTurn(world);
      } else if (b.after === 'menu') b.phase = 'menu';
      else if (b.after === 'facing') b.phase = 'facing';
      return true;
    }
    if (b.phase === 'end') {
      b.wait -= dt;
      if (b.wait <= 0 || (b.wait < 1.6 && input.jumpPressed)) closeBattle(world);
      return true;
    }
    if (!e) {
      startTurn(world);
      return true;
    }
    if (b.phase === 'moving') {
      if (stepMoving(world, dt)) {
        const r = outcome(world);
        if (r) return finish(world, r), true;
        if (e.unit.team === 'player') b.phase = b.acted ? 'facing' : 'menu';
        else b.phase = 'aiAct';
        b.wait = 0.2;
      }
      return true;
    }
    if (b.phase === 'menu') {
      b.focus = { c: e.c, r: e.r };
      const items = unitMenu(b);
      const nav = menuNav(world, input, dt, items);
      if (nav.confirm) {
        const it = items[b.menu.index];
        if (it.off) return H.sound(world, ''), true;
        if (it.id === 'move') {
          b.reach = computeReach(world, e);
          b.phase = 'move';
          b.cursor = { c: e.c, r: e.r };
        } else if (it.id === 'act') {
          b.phase = 'skills';
          b.skillIndex = 0;
        } else if (it.id === 'wait') {
          b.phase = 'facing';
          b.cursor = { c: e.c, r: e.r };
        } else if (it.id === 'status') {
          b.phase = 'status';
          b.cursor = { c: e.c, r: e.r };
        }
      } else if (nav.cancel && b.moved && !b.acted && b.start) {
        placeAtCell(world, e, b.start.c, b.start.r);
        face(world, e, b.start.face);
        b.moved = false;
      }
      return true;
    }
    if (b.phase === 'status') {
      const nav = moveCursor(world, input, dt);
      if (nav.cancel || nav.confirm) {
        b.phase = 'menu';
        b.cursor = { c: e.c, r: e.r };
      }
      return true;
    }
    if (b.phase === 'move') {
      const nav = moveCursor(world, input, dt, (c, r) => b.reach.has(`${c},${r}`));
      if (nav.cancel) {
        b.phase = 'menu';
        b.reach = null;
        b.cursor = { c: e.c, r: e.r };
        return true;
      }
      if (nav.confirm) {
        const node = b.reach.get(`${b.cursor.c},${b.cursor.r}`);
        const taken = units(world).some((o) => o !== e && !o.unit.ko && o.c === b.cursor.c && o.r === b.cursor.r);
        if (node && !taken) {
          const path = pathTo(b.reach, b.cursor.c, b.cursor.r);
          b.reach = null;
          if (path.length > 1) startMove(world, e, path);
          else b.phase = 'menu';
        } else H.sound(world, '');
      }
      return true;
    }
    if (b.phase === 'skills') {
      const items = skillMenu(e);
      const key = repeatDir(S, input, dt);
      if (key === 'up') b.skillIndex = (b.skillIndex + items.length - 1) % items.length;
      if (key === 'down') b.skillIndex = (b.skillIndex + 1) % items.length;
      if (input.actionPressed || input.mouse?.rightPressed) b.phase = 'menu';
      else if (input.jumpPressed) {
        const it = items[b.skillIndex];
        if (!it || it.off) return true;
        b.skill = it.skill;
        b.targets = new Set(targetCells(world, e, it.skill).map((x) => `${x.c},${x.r}`));
        const firstFoe = units(world).find((o) => !o.unit.ko && !allies(o.unit, e.unit) && b.targets.has(`${o.c},${o.r}`));
        const firstAlly = units(world).find((o) => allies(o.unit, e.unit) && b.targets.has(`${o.c},${o.r}`) && (it.skill.kind === 'revive' ? o.unit.ko : !o.unit.ko));
        const pickFirst = it.skill.target === 'ally' ? firstAlly : it.skill.target === 'self' ? e : firstFoe;
        b.cursor = pickFirst ? { c: pickFirst.c, r: pickFirst.r } : { c: e.c, r: e.r };
        b.phase = 'target';
      }
      return true;
    }
    if (b.phase === 'target') {
      const nav = moveCursor(world, input, dt);
      const ok = b.targets.has(`${b.cursor.c},${b.cursor.r}`);
      b.area = ok ? affected(world, e, b.skill, b.cursor).cells : null;
      b.preview = ok ? preview(world, e, b.skill, b.cursor) : null;
      if (nav.cancel) {
        b.phase = 'skills';
        b.targets = null;
        b.area = null;
        b.preview = null;
        b.cursor = { c: e.c, r: e.r };
        return true;
      }
      if (nav.confirm && ok) {
        execute(world, e, b.skill, b.cursor);
        b.acted = true;
        b.targets = null;
        b.area = null;
        b.preview = null;
        b.phase = 'pause';
        b.wait = 0.7;
        b.after = b.moved ? 'facing' : 'menu';
        const r = outcome(world);
        if (r) {
          b.wait = 0.8;
          b.after = 'check';
        }
      }
      return true;
    }
    if (b.phase === 'facing') {
      b.focus = { c: e.c, r: e.r };
      const key = repeatDir(S, input, dt);
      if (key) {
        const [dx, dy] = cursorStep(S, key);
        face(world, e, faceIndex(dx, dy));
      }
      const m = pickCell(world, input);
      if (m && (m.c !== e.c || m.r !== e.r)) face(world, e, faceIndex(m.c - e.c, m.r - e.r));
      updateFacingAnim(world, e, false);
      if (input.actionPressed && !b.acted && !b.moved) b.phase = 'menu';
      else if (input.jumpPressed || input.mouse?.leftPressed) endTurnNow(world);
      return true;
    }
    if (b.phase === 'ai') {
      b.wait -= dt * (input.dash ? 3 : 1);
      if (b.wait > 0) return true;
      const plan = aiPlan(world, e);
      b.plan = plan;
      if (plan.cell && (plan.cell.c !== e.c || plan.cell.r !== e.r)) {
        const cells = computeReach(world, e);
        const path = pathTo(cells, plan.cell.c, plan.cell.r);
        if (path.length > 1) {
          startMove(world, e, path);
          return true;
        }
      }
      b.phase = 'aiAct';
      b.wait = 0.15;
      return true;
    }
    if (b.phase === 'aiAct') {
      b.wait -= dt * (input.dash ? 3 : 1);
      if (b.wait > 0) return true;
      const plan = b.plan || {};
      if (plan.skill && plan.target && !b.acted) {
        b.cursor = plan.target;
        b.focus = plan.target;
        b.area = affected(world, e, plan.skill, plan.target).cells;
        b.phase = 'aiShow';
        b.wait = 0.5;
        return true;
      }
      if (S.config?.autoFace !== false) face(world, e, facingTowardFoes(world, e));
      endTurnNow(world);
      return true;
    }
    if (b.phase === 'aiShow') {
      b.wait -= dt * (input.dash ? 3 : 1);
      if (b.wait > 0) return true;
      const plan = b.plan;
      b.area = null;
      execute(world, e, plan.skill, plan.target);
      b.acted = true;
      b.phase = 'aiEnd';
      b.wait = 0.75;
      return true;
    }
    if (b.phase === 'aiEnd') {
      b.wait -= dt * (input.dash ? 3 : 1);
      if (b.wait > 0) return true;
      const r = outcome(world);
      if (r) return finish(world, r), true;
      if (S.config?.autoFace !== false) face(world, e, facingTowardFoes(world, e));
      endTurnNow(world);
      return true;
    }
    return true;
  }

  function openChest(world, P) {
    const H = host(world);
    const pc = center(P);
    const chest = world.entities.find((o) => !o.dead && o.behavior === 'chest' && !o.used && Math.hypot(center(o).gx - pc.gx, center(o).gy - pc.gy) < 1.3 && Math.abs((o.z || 0) - (P.z || 0)) < 1.5);
    if (!chest) return false;
    const p = chest.actor.props || {};
    chest.used = true;
    chest.active = true;
    chest.animSlot = 'active';
    if (chest.place) (world.game.cleared[world.scene.id] ||= []).push(`aberto:${chest.place}`);
    const parts = [];
    if (p.item) {
      const item = H.rpg.findItem(world.game.data.rpg, p.item);
      if (item && H.giveItem(world, item.id, num(p.count, 1))) parts.push(item.name);
    }
    if (num(p.coins, 0) > 0) {
      H.party(world).gold += num(p.coins, 0);
      parts.push(`${num(p.coins, 0)} de ouro`);
    }
    H.sound(world, chest.actor.sounds?.open);
    const pos = projected(world, chest, 1);
    H.effect(world, 'sparkle', pos.x, pos.y, 10);
    world.message = { text: parts.length ? `Encontrou ${parts.join(' e ')}!` : 'O baú estava vazio.', time: 2.2 };
    H.fire(world, 'touch', { a: P, b: chest });
    return true;
  }

  function order(world, count = 8) {
    const H = world.iso?.host;
    if (!H) return [];
    const list = units(world);
    const seq = H.rpg.predict(list.map((x) => x.unit), count);
    return seq.map((u) => list.find((x) => x.unit === u)).filter(Boolean);
  }

  function highlights(world) {
    const S = world.iso;
    const b = S?.battle;
    if (!b) return null;
    const out = new Map();
    const put = (c, r, kind) => out.set(`${c},${r}`, kind);
    if (b.deployCells) for (const k of b.deployCells) {
      const [c, r] = k.split(',').map(Number);
      put(c, r, 'deploy');
    }
    if (b.picked) put(b.picked.c, b.picked.r, 'select');
    if (b.reach) for (const v of b.reach.values()) put(v.c, v.r, 'move');
    if (b.targets) for (const k of b.targets) {
      const [c, r] = k.split(',').map(Number);
      put(c, r, b.skill && b.skill.target === 'ally' ? 'ally' : 'range');
    }
    if (b.area) for (const a of b.area) put(a.c, a.r, 'area');
    if (b.flashT > 0 && b.flashCells) for (const a of b.flashCells) put(a.c, a.r, 'flash');
    if (S.goal) put(S.goal.c, S.goal.r, out.get(`${S.goal.c},${S.goal.r}`) || 'goal');
    return out;
  }

  function api(H) {
    const cellOf = (e) => (e && typeof e === 'object' && 'uid' in e ? e : null);
    const S = (w) => {
      if (!w.iso) throw new Error('esta função só funciona em cenas isométricas');
      return w.iso;
    };
    return {
      iso_height: (w, self, other, a) => cellTop(S(w).map, Math.floor(num(a[0], 0)), Math.floor(num(a[1], 0))),
      iso_set_height: (w, self, other, a) => {
        const m = S(w).map;
        const c = Math.floor(num(a[0], 0));
        const r = Math.floor(num(a[1], 0));
        if (inside(m, c, r)) m.h[idx(m, c, r)] = clamp(Math.round(num(a[2], 0)), 0, 31);
        return undefined;
      },
      iso_terrain: (w, self, other, a) => terrainAt(S(w).map, Math.floor(num(a[0], 0)), Math.floor(num(a[1], 0)))?.name || '',
      iso_set_terrain: (w, self, other, a) => {
        const m = S(w).map;
        const c = Math.floor(num(a[0], 0));
        const r = Math.floor(num(a[1], 0));
        const key = String(a[2] ?? '').toLowerCase();
        const t = m.terrains.findIndex((x, i) => x.id === key || x.name.toLowerCase() === key || String(i) === key);
        if (inside(m, c, r) && t >= 0) m.t[idx(m, c, r)] = t;
        return undefined;
      },
      iso_cell_x: (w, self, other, a) => (cellOf(a[0]) || self)?.c ?? -1,
      iso_cell_y: (w, self, other, a) => (cellOf(a[0]) || self)?.r ?? -1,
      iso_z: (w, self, other, a) => (cellOf(a[0]) || self)?.z ?? 0,
      iso_rotation: (w) => S(w).rot,
      iso_rotate: (w, self, other, a) => {
        rotateView(w, Math.round(num(a[0], 1)));
        return S(w).rot;
      },
      iso_jump: (w, self, other, a) => {
        const e = cellOf(a[0]) || self;
        if (!e) return false;
        e.vz = Math.sqrt(2 * GRAVITY * Math.max(0.2, num(a[1], 2)));
        e.grounded = false;
        return true;
      },
      iso_path_length: (w, self, other, a) => {
        const e = cellOf(a[0]) || self;
        if (!e || !e.unit) return -1;
        const cells = computeReach(w, e);
        const node = cells.get(`${Math.floor(num(a[1], 0))},${Math.floor(num(a[2], 0))}`);
        return node ? node.cost : -1;
      },
      iso_line_of_sight: (w, self, other, a) => {
        const m = S(w).map;
        const c1 = Math.floor(num(a[0], 0));
        const r1 = Math.floor(num(a[1], 0));
        const c2 = Math.floor(num(a[2], 0));
        const r2 = Math.floor(num(a[3], 0));
        return lineOfSight(m, c1, r1, cellTop(m, c1, r1) + 1.2, c2, r2, cellTop(m, c2, r2) + 0.8);
      },
      battle_active_unit: (w) => w.iso?.battle?.active || null,
      battle_round: (w) => w.iso?.battle?.round || 0,
      battle_end: (w, self, other, a) => {
        if (w.iso?.battle) finish(w, String(a[0] || 'won') === 'lose' || a[0] === 'lost' ? 'lost' : 'won');
        else if (w.battle) H.endOverlayBattle(w, String(a[0] || 'won'));
        return undefined;
      },
      unit_get: (w, self, other, a) => {
        const e = cellOf(a[0]) || self;
        const k = String(a[1] ?? a[0] ?? '');
        const u = e?.unit || (e && H.memberOf(w, e));
        if (!u) return 0;
        if (k === 'ko') return u.ko;
        if (k === 'team') return u.team;
        return num(u[k === 'maxhp' ? 'maxHp' : k === 'maxmp' ? 'maxMp' : k], 0);
      },
      unit_set: (w, self, other, a) => {
        const e = cellOf(a[0]) || self;
        const u = e?.unit;
        const k = String(a[1] ?? '');
        if (!u || !['hp', 'mp', 'atk', 'def', 'mag', 'res', 'spd', 'move', 'leap', 'evade', 'crit', 'ct'].includes(k)) return undefined;
        u[k] = num(a[2], u[k]);
        if (k === 'hp') {
          u.hp = clamp(u.hp, 0, u.maxHp);
          e.health = u.hp;
          if (u.hp <= 0 && !u.ko) unitFell(w, e);
        }
        if (k === 'mp') u.mp = clamp(u.mp, 0, u.maxMp);
        return undefined;
      },
      unit_status: (w, self, other, a) => {
        const e = cellOf(a[0]) || self;
        if (!e?.unit) return false;
        return H.rpg.addStatus(e.unit, String(a[1] || ''), num(a[2], 3));
      },
      unit_team: (w, self, other, a) => (cellOf(a[0]) || self)?.unit?.team || '',
    };
  }

  return { CELL, DIRS, TEAM_COLORS, makeMap, inside, idx, terrainAt, cellTop, topAt, slopeLift, rotate, unrotate, rotateDir, unrotateDir, project, bounds, drawOrder, pick, screenFacing, faceIndex, relation, lineOfSight, reach, pathTo, rangeCells, areaCells, allies, setup, adopt, owns, behave, update, touching, contact, camera, rotateView, projected, order, highlights, unitMenu, skillMenu, victoryText, statusName, preview, units, api, placeAtCell };
}
