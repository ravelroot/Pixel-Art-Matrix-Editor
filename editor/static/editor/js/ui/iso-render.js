export function isoRenderer() {
  const HIGHLIGHT = { move: [80, 150, 255], range: [255, 90, 70], ally: [110, 220, 140], area: [255, 214, 90], flash: [255, 255, 255], goal: [246, 228, 166], cursor: [250, 246, 239], deploy: [120, 200, 255], hover: [250, 246, 239], select: [255, 214, 90], path: [250, 246, 239] };
  const cache = new Map();

  function rgb(hex) {
    const n = parseInt(String(hex || '#888888').slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function mul(c, k) {
    return [Math.max(0, Math.min(255, Math.round(c[0] * k))), Math.max(0, Math.min(255, Math.round(c[1] * k))), Math.max(0, Math.min(255, Math.round(c[2] * k)))];
  }

  function mix(a, b, k) {
    return [Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k), Math.round(a[2] + (b[2] - a[2]) * k)];
  }

  function hash(a, b, c = 0) {
    let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function texel(pattern, base, u, v, variant, frame, W) {
    const px = Math.floor(u * W);
    const py = Math.floor(v * W);
    const n = hash(px, py, variant * 7 + 1);
    switch (pattern) {
      case 'grass':
        return n > 0.9 ? mul(base, 1.18) : n < 0.12 ? mul(base, 0.84) : base;
      case 'flowers':
        if (n > 0.965) return [[236, 120, 140], [246, 228, 166], [250, 246, 239], [190, 140, 230]][Math.floor(n * 1000) % 4];
        return n < 0.12 ? mul(base, 0.86) : base;
      case 'dirt':
        return n > 0.86 ? mul(base, 0.82) : n < 0.08 ? mul(base, 1.12) : base;
      case 'stone': {
        const edge = (px + (py % 8 < 4 ? 0 : 4)) % 8 === 0 || py % 4 === 0;
        return edge ? mul(base, 0.8) : n > 0.85 ? mul(base, 1.08) : base;
      }
      case 'brick': {
        const row = Math.floor(py / 4);
        const edge = py % 4 === 0 || (px + (row % 2) * 4) % 8 === 0;
        return edge ? mul(base, 0.72) : base;
      }
      case 'sand':
        return n > 0.82 ? mul(base, 1.08) : n < 0.1 ? mul(base, 0.9) : base;
      case 'snow':
        return n > 0.93 ? [250, 252, 255] : n < 0.08 ? mul(base, 0.92) : base;
      case 'wood':
        return px % 6 === 0 ? mul(base, 0.75) : (py + px * 3) % 11 === 0 ? mul(base, 0.88) : base;
      case 'roof':
        return py % 4 === 0 ? mul(base, 0.75) : (px + Math.floor(py / 4) * 3) % 6 === 0 ? mul(base, 0.85) : base;
      case 'path':
        return n > 0.88 ? mul(base, 0.85) : n < 0.06 ? mul(base, 1.1) : base;
      case 'water': {
        const w = Math.sin((px * 0.5 + py * 0.9 + frame * 1.6) * 0.9) + Math.sin((px * 0.3 - py * 0.4 - frame) * 1.3);
        return w > 1.35 ? mix(base, [235, 245, 255], 0.55) : w < -1.2 ? mul(base, 0.85) : base;
      }
      case 'lava': {
        const w = Math.sin((px * 0.4 + py * 0.6 + frame * 1.1) * 0.8) + Math.cos((px * 0.2 - py * 0.5 + frame * 0.7) * 1.2);
        return w > 1.1 ? [255, 220, 120] : w < -1 ? mul(base, 0.7) : base;
      }
      case 'checker':
        return (Math.floor(u * 4) + Math.floor(v * 4)) % 2 ? mul(base, 0.88) : base;
      default:
        return base;
    }
  }

  function makeCanvas(w, h) {
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function finish(img, w, h, outline, edgeDark = 0.62) {
    if (!outline) return;
    const d = img.data;
    const opaque = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
    const marks = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (opaque(x, y) && (!opaque(x - 1, y) || !opaque(x + 1, y) || !opaque(x, y - 1))) marks.push((y * w + x) * 4);
    for (const i of marks) {
      d[i] = Math.round(d[i] * edgeDark);
      d[i + 1] = Math.round(d[i + 1] * edgeDark);
      d[i + 2] = Math.round(d[i + 2] * edgeDark);
    }
  }

  function put(d, w, h, x, y, c, a = 255) {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (y * w + x) * 4;
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = a;
  }

  function rampLift(dir, u, v) {
    if (dir === 'u+') return u;
    if (dir === 'u-') return 1 - u;
    if (dir === 'v+') return v;
    if (dir === 'v-') return 1 - v;
    return 0;
  }

  function topArt(ter, W, H, S, ramp, variant, frame, outline) {
    const key = `top|${ter.id}|${ter.top}|${ter.pattern}|${W}|${H}|${S}|${ramp}|${variant}|${frame}|${outline}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const w = W;
    const h = H + S + 1;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, h);
    const base = rgb(ter.top);
    const side = rgb(ter.side);
    const n = W * 2;
    const tone = ramp === 'u+' || ramp === 'v+' ? 1.08 : ramp ? 0.86 : 1;
    if (ramp) {
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n;
        for (const [edgeU, edgeV, shadeK] of [
          [1, t, 0.66],
          [t, 1, 0.84],
        ]) {
          const lift = rampLift(ramp, edgeU, edgeV);
          if (lift <= 0) continue;
          const px = Math.floor(((edgeU - edgeV) * W) / 2 + W / 2);
          const yTop = Math.floor(((edgeU + edgeV) * H) / 2 + S - lift * S);
          const yBase = Math.floor(((edgeU + edgeV) * H) / 2 + S);
          for (let y = yTop; y < yBase; y++) put(img.data, w, h, Math.min(w - 1, px), y, mul(side, shadeK));
        }
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const u = (i + 0.5) / n;
        const v = (j + 0.5) / n;
        const lift = ramp ? rampLift(ramp, u, v) : 0;
        const px = Math.floor(((u - v) * W) / 2 + W / 2);
        const py = Math.floor(((u + v) * H) / 2 + S - lift * S);
        put(img.data, w, h, px, py, mul(texel(ter.pattern, base, u, v, variant, frame, W), tone));
      }
    }
    finish(img, w, h, outline);
    ctx.putImageData(img, 0, 0);
    cache.set(key, canvas);
    return canvas;
  }

  function sideArt(ter, W, H, S, which, variant, outline) {
    const key = `side|${ter.id}|${ter.side}|${ter.pattern}|${W}|${H}|${S}|${which}|${variant}|${outline}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const w = W / 2;
    const h = Math.ceil(H / 2) + S;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, h);
    const base = mul(rgb(ter.side), which === 'left' ? 0.86 : 0.66);
    for (let x = 0; x < w; x++) {
      const yTop = which === 'left' ? Math.floor((x * H) / W) : Math.floor(((w - 1 - x) * H) / W);
      for (let k = 0; k < S; k++) {
        const y = yTop + k;
        const n = hash(x, k, variant + (which === 'left' ? 3 : 9));
        let c = base;
        if (k === S - 1) c = mul(base, 0.8);
        else if (ter.pattern === 'brick' || ter.pattern === 'stone') c = (k % 4 === 0 || (x + Math.floor(k / 4) * 3) % 6 === 0) ? mul(base, 0.82) : base;
        else if (ter.pattern === 'wood') c = x % 4 === 0 ? mul(base, 0.8) : base;
        else if (k < 2 && ['grass', 'flowers'].includes(ter.pattern)) c = mul(rgb(ter.top), which === 'left' ? 0.8 : 0.62);
        else c = n > 0.88 ? mul(base, 1.1) : n < 0.1 ? mul(base, 0.88) : base;
        put(img.data, w, h, x, y, c);
      }
    }
    finish(img, w, h, outline, 0.75);
    ctx.putImageData(img, 0, 0);
    cache.set(key, canvas);
    return canvas;
  }

  function diamondArt(W, H, color, alpha, outlineOnly = false) {
    const key = `dia|${W}|${H}|${color}|${alpha}|${outlineOnly}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const canvas = makeCanvas(W, H);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(W, H);
    const c = Array.isArray(color) ? color : rgb(color);
    const inside = (x, y) => Math.abs(x + 0.5 - W / 2) / (W / 2) + Math.abs(y + 0.5 - H / 2) / (H / 2) <= 1;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (!inside(x, y)) continue;
        const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        if (outlineOnly && !edge) continue;
        put(img.data, W, H, x, y, edge ? mul(c, 1.15) : c, edge ? 255 : Math.round(alpha * 255));
      }
    }
    ctx.putImageData(img, 0, 0);
    cache.set(key, canvas);
    return canvas;
  }

  function shadowArt(W, H) {
    const key = `sh|${W}|${H}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const w = Math.max(4, Math.round(W * 0.55));
    const h = Math.max(2, Math.round(H * 0.55));
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x + 0.5 - w / 2) / (w / 2);
      const dy = (y + 0.5 - h / 2) / (h / 2);
      if (dx * dx + dy * dy <= 1) put(img.data, w, h, x, y, [20, 14, 12], 110);
    }
    ctx.putImageData(img, 0, 0);
    cache.set(key, canvas);
    return canvas;
  }

  function rampDir(iso, map, slope, rot) {
    if (!slope) return '';
    const grid = [null, [0, -1], [1, 0], [0, 1], [-1, 0]][slope];
    const [du, dv] = iso.rotateDir(grid[0], grid[1], rot);
    if (du > 0.5) return 'u+';
    if (du < -0.5) return 'u-';
    if (dv > 0.5) return 'v+';
    return 'v-';
  }

  function tileImage(ts, k) {
    if (!ts || k <= 0 || k > ts.count) return null;
    return { sheet: ts.sheet, sx: ((k - 1) % ts.columns) * ts.tw, sy: Math.floor((k - 1) / ts.columns) * ts.th, w: ts.tw, h: ts.th };
  }

  function drawCell(ctx, iso, map, c, r, rot, ox, oy, opts) {
    const i = iso.idx(map, c, r);
    const ter = map.terrains[map.t[i]] || map.terrains[0];
    const W = map.tileW;
    const H = map.tileH;
    const S = map.stepH;
    const hBase = map.h[i] + map.extra[i];
    const cut = opts.cut ?? 99;
    if (opts.hide && opts.hide(c, r)) return;
    const variant = Math.floor(hash(c, r) * 4);
    const outline = opts.outline !== false;
    const frame = ter.pattern === 'water' || ter.pattern === 'lava' ? Math.floor((opts.t || 0) * 3) % 6 : 0;
    const [ucell, vcell] = iso.rotate(map, c + 0.5, r + 0.5, rot);
    const u0 = ucell - 0.5;
    const v0 = vcell - 0.5;
    const topX = Math.round(((u0 - v0) * W) / 2) + ox;
    const topY = Math.round(((u0 + v0) * H) / 2) + oy;
    const neighbor = (du, dv) => {
      const [gc, gr] = iso.unrotate(map, ucell + du, vcell + dv, rot).map((x) => Math.floor(x));
      if (!iso.inside(map, gc, gr)) return -1;
      const j = iso.idx(map, gc, gr);
      return map.h[j] + map.extra[j];
    };
    const ghost = hBase > cut;
    if (ghost) ctx.globalAlpha = opts.cutAlpha ?? 0.18;
    const left = sideArt(ter, W, H, S, 'left', variant, outline);
    const right = sideArt(ter, W, H, S, 'right', variant, outline);
    const bottomL = Math.min(hBase, Math.max(neighbor(0, 1), opts.floor ?? -1));
    const bottomR = Math.min(hBase, Math.max(neighbor(1, 0), opts.floor ?? -1));
    for (let lvl = bottomL; lvl < hBase; lvl++) ctx.drawImage(left, topX - W / 2, topY + H / 2 - (lvl + 1) * S);
    for (let lvl = bottomR; lvl < hBase; lvl++) ctx.drawImage(right, topX, topY + H / 2 - (lvl + 1) * S);
    const slope = map.s[i];
    const ramp = rampDir(iso, map, slope, rot);
    const tsTile = ter.tile && opts.tileset ? tileImage(opts.tileset, ter.tile) : null;
    if (tsTile && !ramp) ctx.drawImage(tsTile.sheet, tsTile.sx, tsTile.sy, tsTile.w, tsTile.h, topX - Math.floor(tsTile.w / 2), topY - hBase * S + H - tsTile.h, tsTile.w, tsTile.h);
    else ctx.drawImage(topArt(ter, W, H, S, ramp, variant, frame, outline), topX - W / 2, topY - hBase * S - S);
    const mark = opts.marks && opts.marks.get(`${c},${r}`);
    if (mark) {
      const col = HIGHLIGHT[mark] || HIGHLIGHT.cursor;
      const pulse = mark === 'goal' || mark === 'flash' ? 0.25 + 0.2 * Math.sin((opts.t || 0) * 8) : 0.38;
      const lift = ramp ? S / 2 : 0;
      ctx.drawImage(diamondArt(W, H, col, pulse), topX - W / 2, topY - hBase * S - lift);
    }
    if (opts.cursor && opts.cursor.c === c && opts.cursor.r === r) {
      const lift = ramp ? S / 2 : 0;
      const blink = Math.floor((opts.t || 0) * 4) % 2 === 0;
      ctx.drawImage(diamondArt(W, H, blink ? [250, 246, 239] : [246, 228, 166], 0.18, false), topX - W / 2, topY - hBase * S - lift);
    }
    if (opts.labels) {
      const lift = ramp ? S / 2 : 0;
      opts.labels(c, r, topX, topY - hBase * S - lift + H / 2, hBase + (slope ? 0.5 : 0));
    }
    if (ghost) ctx.globalAlpha = 1;
  }

  function entityPoint(iso, map, e, rot) {
    const gx = (e.x + e.w / 2) / iso.CELL;
    const gy = (e.y + e.h / 2) / iso.CELL;
    const [u, v] = iso.rotate(map, gx, gy, rot);
    return { u, v, gx, gy, p: iso.project(map, gx, gy, e.z || 0, rot) };
  }

  function spriteCanvas(gfx, e) {
    const s = e.sprite ? gfx.sprites.get(e.sprite.id) : null;
    if (!s) return null;
    return { s, c: s.canvases[e.frame] || s.canvases[0] };
  }

  function drawBlock(ctx, iso, map, e, rot, ox, oy, gfx) {
    const W = map.tileW;
    const H = map.tileH;
    const S = map.stepH;
    const pr = iso.project(map, (e.x + e.w / 2) / iso.CELL, (e.y + e.h / 2) / iso.CELL, e.z, rot);
    const bump = e.bumpT > 0 ? Math.round(Math.sin((e.bumpT / 0.18) * Math.PI) * 3) : 0;
    const art = spriteCanvas(gfx, e);
    const x = Math.round(pr.x) + ox;
    const y = Math.round(pr.y) + oy - bump;
    if (art) {
      ctx.drawImage(art.c, x - Math.round(art.s.w / 2), y + Math.round(H / 2) - art.s.h);
      return;
    }
    const ter = { id: `bloco${e.active ? 1 : 0}`, top: e.active ? '#9a8a6a' : '#e8b840', side: e.active ? '#6a5a40' : '#b07820', pattern: 'flat' };
    const tall = Math.max(1, Math.round(e.tall || 1));
    const left = sideArt(ter, W, H, S, 'left', 0, true);
    const right = sideArt(ter, W, H, S, 'right', 0, true);
    for (let k = 0; k < tall; k++) {
      ctx.drawImage(left, x - W / 2, y - (k + 1) * S);
      ctx.drawImage(right, x, y - (k + 1) * S);
    }
    ctx.drawImage(topArt(ter, W, H, S, '', 0, 0, true), x - W / 2, y - H / 2 - tall * S - S);
    if (!e.active) {
      ctx.fillStyle = '#5d3a10';
      const qx = x - 1;
      const qy = y - tall * S - 3;
      ctx.fillRect(qx - 1, qy - 3, 3, 1);
      ctx.fillRect(qx + 1, qy - 2, 1, 1);
      ctx.fillRect(qx, qy - 1, 1, 1);
      ctx.fillRect(qx, qy + 1, 1, 1);
    }
  }

  function drawEntity(ctx, iso, map, e, rot, ox, oy, t, gfx, kit, groundZ) {
    const { gx, gy, p } = entityPoint(iso, map, e, rot);
    const W = map.tileW;
    const H = map.tileH;
    if (e.behavior === 'isoBlock') {
      const top = iso.topAt(map, gx, gy);
      if ((e.z || 0) > top + 0.1) {
        const g = iso.project(map, gx, gy, top, rot);
        ctx.drawImage(shadowArt(W, H), Math.round(g.x - Math.round(W * 0.55) / 2) + ox, Math.round(g.y - Math.round(H * 0.55) / 2) + oy);
      }
      drawBlock(ctx, iso, map, e, rot, ox, oy, gfx);
      return;
    }
    const gz = groundZ ?? iso.topAt(map, gx, gy);
    const ground = iso.project(map, gx, gy, gz, rot);
    if (e.behavior !== 'zone') ctx.drawImage(shadowArt(W, H), Math.round(ground.x - Math.round(W * 0.55) / 2) + ox, Math.round(ground.y - Math.round(H * 0.55) / 2) + oy);
    if (e.unit) {
      const col = iso.TEAM_COLORS[e.unit.team] || '#f6e4a6';
      ctx.globalAlpha = e.unit.ko ? 0.35 : 0.85;
      ctx.drawImage(diamondArt(Math.round(W * 0.7) & ~1, Math.round(H * 0.7) & ~1, col, 0, true), Math.round(ground.x - Math.round(W * 0.35)) + ox, Math.round(ground.y - Math.round(H * 0.35)) + oy);
      ctx.globalAlpha = 1;
    }
    const art = spriteCanvas(gfx, e);
    if (!art) return;
    if (e.hurt > 0 && !e.unit && Math.floor(t * 18) % 2 === 0) return;
    const bob = e.behavior === 'item' ? Math.round(Math.sin(e.t * 4) * 1.5) - 2 : 0;
    const x = Math.round(p.x - art.s.w / 2) + ox;
    const y = Math.round(p.y - art.s.h + Math.round(H * 0.2)) + oy + bob;
    ctx.globalAlpha = e.alpha ?? 1;
    if (e.dir < 0) {
      ctx.save();
      ctx.scale(-1, 1);
      ctx.drawImage(art.c, -x - art.s.w, y);
      ctx.restore();
    } else ctx.drawImage(art.c, x, y);
    if (e.unit && e.hurt > 0 && Math.floor(t * 20) % 2 === 0) {
      ctx.globalAlpha = 0.5;
      ctx.globalCompositeOperation = 'lighter';
      if (e.dir < 0) {
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(art.c, -x - art.s.w, y);
        ctx.restore();
      } else ctx.drawImage(art.c, x, y);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
    return { x, y, w: art.s.w, h: art.s.h, art };
  }

  function drawScene(ctx, iso, map, entities, opts) {
    const rot = opts.rot || 0;
    const ox = opts.ox || 0;
    const oy = opts.oy || 0;
    const order = iso.drawOrder(map, rot);
    const items = order.map((o) => ({ k: Math.round(o.u + o.v) * 2, u: o.u, cell: o }));
    const placed = [];
    for (const e of entities) {
      if (e.dead || e.visible === false || e.follower) continue;
      if (opts.skip && opts.skip(e)) continue;
      const { u, v } = entityPoint(iso, map, e, rot);
      const k = Math.floor(u) + Math.floor(v);
      const z = e.z || 0;
      items.push({ k: k * 2 + 1, u: u + z * 0.001, e });
      placed.push(e);
    }
    items.sort((a, b) => a.k - b.k || a.u - b.u);
    const drawn = new Map();
    for (const it of items) {
      if (it.cell) drawCell(ctx, iso, map, it.cell.c, it.cell.r, rot, ox, oy, opts);
      else {
        const box = drawEntity(ctx, iso, map, it.e, rot, ox, oy, opts.t || 0, opts.gfx, opts.kit);
        if (box) drawn.set(it.e, box);
      }
    }
    if (opts.xray) {
      for (const e of opts.xray) {
        const box = drawn.get(e);
        if (!box || e.dead) continue;
        const { u, v } = entityPoint(iso, map, e, rot);
        let hidden = false;
        for (let du = 0; du <= 3 && !hidden; du++) for (let dv = 0; dv <= 3 && !hidden; dv++) {
          if (!du && !dv) continue;
          const [gc, gr] = iso.unrotate(map, Math.floor(u) + du + 0.5, Math.floor(v) + dv + 0.5, rot).map((q) => Math.floor(q));
          if (!iso.inside(map, gc, gr)) continue;
          const top = iso.cellTop(map, gc, gr);
          if (top <= (e.z || 0) + 0.6) continue;
          const pt = iso.project(map, gc + 0.5, gr + 0.5, top, rot);
          if (pt.y + oy - map.tileH / 2 < box.y + box.h && Math.abs(pt.x + ox - (box.x + box.w / 2)) < map.tileW) hidden = true;
        }
        if (!hidden) continue;
        ctx.globalAlpha = 0.45;
        if (e.dir < 0) {
          ctx.save();
          ctx.scale(-1, 1);
          ctx.drawImage(box.art.c, -box.x - box.art.s.w, box.y);
          ctx.restore();
        } else ctx.drawImage(box.art.c, box.x, box.y);
        ctx.globalAlpha = 1;
      }
    }
    return drawn;
  }

  function sky(ctx, color, W, H) {
    const c = rgb(color);
    const bands = 8;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = `rgb(${mix(c, [10, 8, 14], i / bands * 0.6).join(',')})`;
      ctx.fillRect(0, Math.floor((i * H) / bands), W, Math.ceil(H / bands) + 1);
    }
  }

  function drawWorld(ctx, game, gfx, t, view) {
    const world = game.world;
    const S = world.iso;
    const iso = gfx.ext.iso;
    const { W, H, z, cx, cy } = view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    sky(ctx, S.sky || world.scene.background || '#2b3a52', W, H);
    const back = world.scene.backdrop ? gfx.sprites.get(world.scene.backdrop) : null;
    if (back) {
      const k = Math.max(W / back.w, H / back.h);
      const bw = Math.round(back.w * k);
      const bh = Math.round(back.h * k);
      const par = (world.scene.parallax ?? 50) / 100;
      const ox = Math.round(-(((cx * par) % bw) + bw) % bw);
      for (let x = ox; x < W; x += bw) ctx.drawImage(back.canvases[0], x, Math.round((H - bh) / 2), bw, bh);
    }
    ctx.setTransform(z, 0, 0, z, 0, 0);
    const b = S.battle;
    const marks = iso.highlights(world);
    const active = b?.active;
    const cursorOn = b && ['move', 'target', 'status', 'deploy'].includes(b.phase);
    const ts = gfx.tilesets.get(world.scene.tileset) || null;
    const xray = [];
    if (S.xray) {
      if (world.player && !world.player.dead) xray.push(world.player);
      if (active) xray.push(active);
    }
    drawScene(ctx, iso, S.map, world.entities, { rot: S.rot, ox: -cx, oy: -cy, t, gfx, kit: view.kit, marks, cursor: cursorOn ? b.cursor : null, outline: S.outline || Boolean(b && S.config?.showGrid !== false), tileset: ts, xray });
    if (active && b && !b.result) {
      const p = iso.projected(world, active, active.tall + 0.6);
      const bounce = Math.round(Math.abs(Math.sin(t * 5)) * 3);
      const x = Math.round(p.x - cx);
      const y = Math.round(p.y - cy) - 10 - bounce;
      ctx.fillStyle = '#2b1d17';
      ctx.fillRect(x - 3, y - 1, 7, 1);
      ctx.fillStyle = iso.TEAM_COLORS[active.unit.team] || '#f6e4a6';
      ctx.fillRect(x - 3, y, 7, 1);
      ctx.fillRect(x - 2, y + 1, 5, 1);
      ctx.fillRect(x - 1, y + 2, 3, 1);
      ctx.fillRect(x, y + 3, 1, 1);
    }
    if (cursorOn && b) {
      const c = b.cursor;
      const p = iso.project(S.map, c.c + 0.5, c.r + 0.5, iso.cellTop(S.map, c.c, c.r), S.rot);
      const x = Math.round(p.x - cx);
      const y = Math.round(p.y - cy) - 14 - Math.round(Math.abs(Math.sin(t * 6)) * 2);
      ctx.fillStyle = '#2b1d17';
      ctx.fillRect(x - 2, y - 1, 5, 6);
      ctx.fillStyle = '#faf6ef';
      ctx.fillRect(x - 1, y, 3, 3);
      ctx.fillRect(x, y + 3, 1, 1);
    }
    if (S.spin > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = Math.min(1, S.spin / 0.18) * 0.5;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.setTransform(z, 0, 0, z, 0, 0);
    }
  }

  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(20,24,44,0.88)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#c9d4e8';
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);
  }

  function bar(ctx, x, y, w, value, max, color) {
    ctx.fillStyle = '#1d1613';
    ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.round((w * Math.max(0, value)) / Math.max(1, max))), 2);
  }

  function mini(ctx, gfx, e, x, y, size) {
    const s = e.sprite ? gfx.sprites.get(e.sprite.id) : null;
    const c = s?.canvases[0];
    if (!c) return;
    const k = Math.min(1, size / Math.max(s.w, s.h));
    const w = Math.max(1, Math.round(s.w * k));
    const h = Math.max(1, Math.round(s.h * k));
    ctx.drawImage(c, 0, 0, s.w, s.h, x + Math.round((size - w) / 2), y + Math.round((size - h) / 2), w, h);
  }

  function unitCard(ctx, gfx, kit, e, x, y, w, extra = []) {
    const u = e.unit;
    const h = 27 + extra.length * 7;
    panel(ctx, x, y, w, h);
    mini(ctx, gfx, e, x + 3, y + 3, 14);
    const col = gfx.ext.iso.TEAM_COLORS[u.team] || '#f6e4a6';
    kit.drawText(ctx, u.name, x + 20, y + 3, col);
    kit.drawText(ctx, `${u.job ? u.job + ' ' : ''}NV ${u.level}`, x + 20, y + 10, '#c9d4e8');
    kit.drawText(ctx, `HP ${u.hp}/${u.maxHp}`, x + 3, y + 20, '#faf6ef');
    bar(ctx, x + 3, y + 16, Math.round(w / 2) - 6, u.hp, u.maxHp, u.hp / u.maxHp > 0.5 ? '#7bd88f' : u.hp / u.maxHp > 0.25 ? '#f6e4a6' : '#d04a3a');
    if (u.maxMp > 0) {
      kit.drawText(ctx, `MP ${u.mp}`, x + Math.round(w / 2) + 2, y + 20, '#a3c4ff');
      bar(ctx, x + Math.round(w / 2) + 2, y + 16, Math.round(w / 2) - 6, u.mp, u.maxMp, '#6bb6ff');
    }
    extra.forEach((line, i) => kit.drawText(ctx, line, x + 3, y + 27 + i * 7, '#f6e4a6'));
    const st = Object.keys(u.status || {});
    if (st.length) kit.drawText(ctx, st.map((s) => gfx.ext.iso.statusName(s)).join(' ').slice(0, Math.floor((w - 26) / 4)), x + 20 + Math.max(0, kit.textWidth(u.name) + 4), y + 3, '#c9a4ff');
  }

  function menu(ctx, kit, x, y, items, index, title = '') {
    const w = Math.max(40, ...items.map((it) => kit.textWidth(it.label) + 14), title ? kit.textWidth(title) + 8 : 0);
    const h = items.length * 8 + 6 + (title ? 8 : 0);
    panel(ctx, x, y, w, h);
    let yy = y + 4;
    if (title) {
      kit.drawText(ctx, title, x + 4, yy, '#f6e4a6');
      yy += 8;
    }
    items.forEach((it, i) => {
      if (i === index) {
        ctx.fillStyle = 'rgba(246,228,166,0.18)';
        ctx.fillRect(x + 2, yy - 1, w - 4, 8);
        kit.drawText(ctx, '>', x + 3, yy, '#f6e4a6', 1, null);
      }
      kit.drawText(ctx, it.label, x + 9, yy, it.off ? '#6d6866' : '#faf6ef');
      yy += 8;
    });
    return { w, h };
  }

  function drawUI(ctx, game, gfx, t, view) {
    const world = game.world;
    const S = world.iso;
    const iso = gfx.ext.iso;
    const kit = view.kit;
    const { W, H } = view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const b = S.battle;
    if (!b || S.mode !== 'tactics') {
      if (S.mode === 'explore' && world.player && !world.dialog && !world.battle && t < 4) kit.drawText(ctx, 'Q E: GIRAR  Z: PULAR', W - kit.textWidth('Q E: GIRAR  Z: PULAR') - 3, H - 8, '#c9d4e8');
      return;
    }
    const cfg = S.config || {};
    if (cfg.showOrder !== false) {
      const list = iso.order(world, Math.min(10, Math.floor((W - 8) / 14)));
      list.forEach((e, i) => {
        const x = 3 + i * 14;
        const y = 3;
        ctx.fillStyle = i === 0 ? '#f6e4a6' : iso.TEAM_COLORS[e.unit.team] || '#888';
        ctx.fillRect(x, y, 13, 13);
        ctx.fillStyle = '#1d1613';
        ctx.fillRect(x + 1, y + 1, 11, 11);
        mini(ctx, gfx, e, x + 1, y + 1, 11);
      });
      kit.drawText(ctx, `RODADA ${b.round}`, 3, 18, '#c9d4e8');
    }
    b.log.slice(-2).forEach((l, i) => {
      const tw = kit.textWidth(l.text);
      ctx.globalAlpha = Math.min(1, l.time * 2);
      ctx.fillStyle = 'rgba(20,24,44,0.75)';
      ctx.fillRect(Math.round((W - tw) / 2) - 3, 26 + i * 9, tw + 6, 8);
      kit.drawText(ctx, l.text, Math.round((W - tw) / 2), 27 + i * 9, '#faf6ef');
      ctx.globalAlpha = 1;
    });
    const e = b.active;
    const cardW = Math.min(112, Math.floor(W / 2) - 4);
    if (e && !b.result) unitCard(ctx, gfx, kit, e, 3, H - 31, cardW);
    const cur = b.cursor;
    const hover = cur && iso.units(world).find((u) => u.c === cur.c && u.r === cur.r && u !== e);
    const inspect = (b.phase === 'status' ? iso.units(world).find((u) => u.c === cur.c && u.r === cur.r) : hover) || null;
    if (inspect && ['move', 'target', 'status'].includes(b.phase)) {
      const extra = [];
      if (b.phase === 'target' && b.preview && cfg.damagePreview !== false) {
        const pv = b.preview.find((x) => x.target === inspect);
        if (pv) extra.push(pv.heal ? `CURA ${pv.amount}` : pv.kind === 'status' ? `ACERTO ${pv.hit}%` : `DANO ${pv.amount}  ${pv.hit}%`);
      }
      if (b.phase === 'status') extra.push(`ATQ ${inspect.unit.atk} DEF ${inspect.unit.def} MAG ${inspect.unit.mag}`, `VEL ${inspect.unit.spd} MOV ${inspect.unit.move} SALTO ${inspect.unit.leap}`);
      unitCard(ctx, gfx, kit, inspect, W - cardW - 3, H - 31 - extra.length * 7, cardW, extra);
    }
    if (cur && ['move', 'target', 'status'].includes(b.phase)) {
      const ter = iso.terrainAt(S.map, cur.c, cur.r);
      const info = `${cur.c},${cur.r} ALT ${iso.cellTop(S.map, cur.c, cur.r)} ${ter ? ter.name : ''}`;
      kit.drawText(ctx, info, W - kit.textWidth(info) - 3, 3, '#c9d4e8');
    }
    if (e && b.phase === 'menu') menu(ctx, kit, W - 62, 22, iso.unitMenu(b), b.menu.index, e.unit.name.slice(0, 12));
    if (e && b.phase === 'skills') {
      const items = iso.skillMenu(e);
      const m = menu(ctx, kit, W - 4 - Math.max(40, ...items.map((it) => kit.textWidth(it.label) + 14)), 22, items, b.skillIndex, 'AGIR');
      const s = items[b.skillIndex]?.skill;
      if (s?.desc) {
        const tw = kit.textWidth(s.desc);
        panel(ctx, W - Math.min(W - 6, tw + 8) - 3, 24 + m.h, Math.min(W - 6, tw + 8), 11);
        kit.drawText(ctx, s.desc, W - Math.min(W - 6, tw + 8) + 1, 27 + m.h, '#c9d4e8');
      }
    }
    if (b.phase === 'deploy') {
      const tip = b.picked ? `${b.picked.unit.name}: ESCOLHA O LUGAR` : 'Z: ESCOLHER UNIDADE  TAB OU SHIFT: LUTAR';
      kit.drawText(ctx, tip, Math.round((W - kit.textWidth(tip)) / 2), H - 10, '#f6e4a6');
    }
    const hints = { menu: 'Z: OK  X: DESFAZER MOVIMENTO  Q E: GIRAR', move: 'SETAS OU MOUSE: ESCOLHA  Z: ANDAR  X: VOLTAR', skills: 'Z: ESCOLHER  X: VOLTAR', target: 'Z: EXECUTAR  X: VOLTAR', facing: 'SETAS: DIRECAO  Z: TERMINAR TURNO', status: 'SETAS: OLHAR  X: VOLTAR', ai: 'SHIFT: ACELERAR', aiAct: 'SHIFT: ACELERAR' };
    const hint = hints[b.phase];
    if (hint && W >= 200) kit.drawText(ctx, hint, Math.round((W - kit.textWidth(hint)) / 2), H - 39, '#faf6ef');
    if (b.banner) {
      const size = kit.textWidth(b.banner.text, 2) < W - 8 ? 2 : 1;
      const tw = kit.textWidth(b.banner.text, size);
      const y = Math.round(H * 0.36);
      ctx.fillStyle = 'rgba(20,24,44,0.8)';
      ctx.fillRect(0, y - 6, W, 14 * size + (b.banner.sub ? 10 : 0));
      kit.drawText(ctx, b.banner.text, Math.round((W - tw) / 2), y, b.result === 'lost' ? '#ff8a7a' : '#f6e4a6', size, '#5d1c16');
      if (b.banner.sub) kit.drawText(ctx, b.banner.sub, Math.round((W - kit.textWidth(b.banner.sub)) / 2), y + 6 * size + 4, '#faf6ef');
    }
  }

  function clear() {
    cache.clear();
  }

  return { drawWorld, drawUI, drawScene, drawCell, diamondArt, topArt, sideArt, panel, menu, bar, clear, HIGHLIGHT, rgb };
}
