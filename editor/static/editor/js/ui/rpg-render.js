export function rpgRenderer() {
  function windowBox(ctx, x, y, w, h) {
    x = Math.round(x);
    y = Math.round(y);
    w = Math.round(w);
    h = Math.round(h);
    const steps = Math.max(1, Math.min(6, Math.floor(h / 4)));
    for (let i = 0; i < steps; i++) {
      const k = i / steps;
      ctx.fillStyle = `rgb(${Math.round(36 - 18 * k)},${Math.round(52 - 24 * k)},${Math.round(150 - 60 * k)})`;
      ctx.fillRect(x + 1, y + 1 + Math.floor((i * (h - 2)) / steps), w - 2, Math.ceil((h - 2) / steps) + 1);
    }
    ctx.fillStyle = '#0d0a14';
    ctx.fillRect(x - 1, y - 1, w + 2, 1);
    ctx.fillRect(x - 1, y + h, w + 2, 1);
    ctx.fillRect(x - 1, y, 1, h);
    ctx.fillRect(x + w, y, 1, h);
    ctx.fillStyle = '#e8ecf8';
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);
  }

  function hand(ctx, x, y, t) {
    const dx = Math.floor(t * 4) % 2;
    ctx.fillStyle = '#0d0a14';
    ctx.fillRect(x - 1 + dx, y, 6, 5);
    ctx.fillStyle = '#faf6ef';
    ctx.fillRect(x + dx, y + 1, 4, 3);
    ctx.fillRect(x + 4 + dx, y + 2, 1, 1);
  }

  function gauge(ctx, x, y, w, value, max, color, back = '#1d1613') {
    ctx.fillStyle = back;
    ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.min(w, Math.round((w * Math.max(0, value)) / Math.max(1, max)))), 2);
  }

  function frameOf(sprite, actor, slot, t) {
    if (!sprite) return 0;
    const map = actor?.anims || {};
    const chain = { attack: ['attack', 'idle'], cast: ['cast', 'attack', 'idle'], hurt: ['hurt', 'idle'], ko: ['ko', 'hurt', 'idle'], victory: ['victory', 'idle'], defend: ['defend', 'idle'], idle: ['idle'], run: ['run', 'idle'], idleSide: ['idleSide', 'idle'] }[slot] || ['idle'];
    const name = chain.map((k) => map[k]).find((n) => n && sprite.anims?.[n]);
    const seq = (name && sprite.anims[name]) || sprite.all || { frames: [0], loop: true };
    if (!seq.frames.length) return 0;
    const total = seq.frames.reduce((s, f) => s + (sprite.frames[f]?.d || 0.1), 0) || 1;
    let time = seq.loop ? t % total : Math.min(t, total - 0.001);
    for (const f of seq.frames) {
      const d = sprite.frames[f]?.d || 0.1;
      if (time < d) return f;
      time -= d;
    }
    return seq.frames[seq.frames.length - 1];
  }

  function drawCombatant(ctx, gfx, c, x, y, t, flip) {
    const s = c.sprite ? gfx.sprites.get(c.sprite.id) : null;
    if (!s) {
      ctx.fillStyle = c.kind === 'enemy' ? '#d04a3a' : '#6bb6ff';
      ctx.fillRect(Math.round(x) - 6, Math.round(y) - 14, 12, 14);
      return;
    }
    const f = frameOf(c.sprite, c.actor, c.slot || 'idle', t + c.i * 0.13);
    const cv = s.canvases[f] || s.canvases[0];
    const dx = Math.round(x - s.w / 2);
    const dy = Math.round(y - s.h);
    ctx.globalAlpha = c.alpha ?? 1;
    if (c.unit.ko && c.kind === 'party') ctx.globalAlpha *= 0.7;
    if (flip) {
      ctx.save();
      ctx.scale(-1, 1);
      ctx.drawImage(cv, -dx - s.w, dy);
      ctx.restore();
    } else ctx.drawImage(cv, dx, dy);
    if (c.flash > 0 && Math.floor(t * 24) % 2 === 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6;
      if (flip) {
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(cv, -dx - s.w, dy);
        ctx.restore();
      } else ctx.drawImage(cv, dx, dy);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  function backdrop(ctx, world, gfx, W, H) {
    const s = world.scene.rpg || {};
    const back = s.battleBack ? gfx.sprites.get(s.battleBack) : null;
    if (back) {
      const k = Math.max(1, Math.ceil(Math.max(W / back.w, (H * 0.68) / back.h)));
      for (let x = 0; x < W; x += back.w * k) ctx.drawImage(back.canvases[0], 0, 0, back.w, back.h, x, 0, back.w * k, back.h * k);
      ctx.fillStyle = '#0d0a14';
      ctx.fillRect(0, Math.round(H * 0.68), W, H);
      return;
    }
    const base = s.battleBackColor || world.scene.background || '#2a3b5c';
    const n = parseInt(base.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const horizon = Math.round(H * 0.38);
    for (let y = 0; y < H; y += 2) {
      const k = y < horizon ? 0.55 + (y / horizon) * 0.45 : 1 - ((y - horizon) / (H - horizon)) * 0.45;
      ctx.fillStyle = `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
      ctx.fillRect(0, y, W, 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 6; i++) ctx.fillRect(0, horizon + i * i * 3, W, 1);
  }

  function battleScene(ctx, game, gfx, t, view) {
    const world = game.world;
    const b = world.battle;
    if (!b) return;
    const { W, H, z, cx, cy } = view;
    if (!b.seamless) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      backdrop(ctx, world, gfx, W, H);
      const intro = b.phase === 'intro' ? Math.max(0, b.timer / 0.9) : 0;
      for (const e of b.enemies) if (e.alpha > 0.01) drawCombatant(ctx, gfx, e, e.x - intro * W * 0.5, e.y, b.t, false);
      for (const p of b.party) drawCombatant(ctx, gfx, p, p.x + intro * W * 0.4, p.y, b.t, true);
      ctx.setTransform(z, 0, 0, z, 0, 0);
      return;
    }
    ctx.setTransform(z, 0, 0, z, 0, 0);
    ctx.fillStyle = 'rgba(13,10,20,0.25)';
    ctx.fillRect(0, 0, W / z, H / z);
    const list = [...b.enemies, ...b.party].sort((a, c) => a.y - c.y);
    for (const c of list) if (c.alpha > 0.01) drawCombatant(ctx, gfx, c, c.x - cx, c.y - cy, b.t, c.kind === 'party' ? c.x > (b.enemies[0]?.x ?? 0) : c.x > (b.party[0]?.x ?? 0));
  }

  function screenOf(b, c, view) {
    if (!c.world) return { x: c.x, y: c.y };
    return { x: (c.x - view.cx) * view.z, y: (c.y - view.cy) * view.z };
  }

  function listWindow(ctx, kit, x, y, w, items, index, t, opts = {}) {
    const rows = Math.min(items.length, opts.rows || 6);
    const h = rows * 8 + 6;
    windowBox(ctx, x, y, w, h);
    const first = Math.max(0, Math.min(items.length - rows, index - rows + 1));
    for (let i = 0; i < rows; i++) {
      const it = items[first + i];
      if (!it) continue;
      const yy = y + 4 + i * 8;
      kit.drawText(ctx, it.label, x + 9, yy, it.off ? '#7c7a90' : '#faf6ef');
      if (it.right) kit.drawText(ctx, it.right, x + w - 4 - kit.textWidth(it.right), yy, it.off ? '#7c7a90' : '#f6e4a6');
      if (first + i === index && opts.cursor !== false) hand(ctx, x + 2, yy, t);
    }
    if (items.length > rows) {
      ctx.fillStyle = '#f6e4a6';
      if (first > 0) ctx.fillRect(x + w - 4, y + 2, 1, 1);
      if (first + rows < items.length) ctx.fillRect(x + w - 4, y + h - 3, 1, 1);
    }
    return h;
  }

  function battleUI(ctx, game, gfx, t, view) {
    const world = game.world;
    const b = world.battle;
    if (!b) return;
    const J = gfx.ext.jrpg;
    const kit = view.kit;
    const { W, H } = view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const panelH = Math.max(30, Math.min(Math.round(H * 0.3), b.party.length * 9 + 8));
    const py = H - panelH - 2;
    const leftW = Math.round(W * 0.36);
    windowBox(ctx, 2, py, leftW, panelH);
    const names = [];
    for (const e of b.enemies) {
      if (e.unit.ko) continue;
      const n = names.find((x) => x.name === e.unit.name);
      if (n) n.count++;
      else names.push({ name: e.unit.name, count: 1 });
    }
    names.slice(0, Math.floor((panelH - 6) / 8)).forEach((n, i) => kit.drawText(ctx, `${n.name}${n.count > 1 ? ' x' + n.count : ''}`.slice(0, Math.floor((leftW - 8) / 4)), 6, py + 4 + i * 8, '#faf6ef'));
    const rx = leftW + 5;
    const rw = W - rx - 2;
    windowBox(ctx, rx, py, rw, panelH);
    const atb = b.system === 'atb';
    b.party.forEach((p, i) => {
      const y = py + 4 + i * 9;
      const u = p.unit;
      const active = b.current === p;
      const color = u.ko ? '#d04a3a' : u.hp < u.maxHp * 0.25 ? '#f6e4a6' : active ? '#ffe9a0' : '#faf6ef';
      kit.drawText(ctx, u.name.slice(0, 8), rx + 4, y, color);
      const hpText = `${u.hp}/${u.maxHp}`;
      const col1 = rx + 40;
      kit.drawText(ctx, hpText, col1, y, color);
      if (rw > 120) kit.drawText(ctx, `${u.mp}`, col1 + 44, y, '#a3c4ff');
      if (atb) {
        const gx = rx + rw - 26;
        gauge(ctx, gx, y + 2, 22, Math.max(0, u.atb), 100, u.atb >= 100 ? '#f6e4a6' : '#6bb6ff', '#0d0a14');
      }
    });
    const m = b.menu;
    if (m && m.kind === 'cmd') {
      const items = J.commands(b, m.who);
      const w = 48;
      const y = py - items.length * 8 - 8;
      listWindow(ctx, kit, rx, Math.max(2, y), w, items.map((it) => ({ label: it.label })), m.index, t, { rows: 6 });
    }
    if (m && (m.kind === 'tech' || m.kind === 'item')) {
      const list = m.kind === 'tech' ? J.techList(b, m.who).map((x) => ({ label: x.skill.name, right: x.skill.mp ? `${x.skill.mp}` : '', off: x.off, desc: x.skill.desc })) : J.battleItems(world).map((x) => ({ label: x.item.name, right: `x${x.slot.count}`, desc: x.item.desc }));
      const w = Math.min(W - 8, Math.round(W * 0.62));
      if (!list.length) list.push({ label: m.kind === 'tech' ? 'Nenhuma técnica' : 'Nenhum item', off: true });
      const h = listWindow(ctx, kit, Math.round((W - w) / 2), 14, w, list, m.index, t, { rows: 6 });
      const d = list[m.index]?.desc;
      if (d) {
        windowBox(ctx, Math.round((W - w) / 2), 16 + h, w, 11);
        kit.drawText(ctx, d.slice(0, Math.floor((w - 8) / 4)), Math.round((W - w) / 2) + 4, 19 + h, '#c9d4e8');
      }
    }
    if (m && m.kind === 'target') {
      const side = m.side === 'ally' ? b.party : b.enemies;
      const list = m.all ? side.filter((c) => (m.skill?.kind === 'revive' ? c.unit.ko : !c.unit.ko)) : [side[m.index]].filter(Boolean);
      for (const c of list) {
        const p = screenOf(b, c, view);
        const s = c.sprite ? gfx.sprites.get(c.sprite.id) : null;
        const hy = Math.round(p.y - (s ? s.h * (c.world ? view.z : 1) / 2 : 8));
        const hx = c.kind === 'enemy' ? Math.round(p.x + (s ? s.w / 2 : 6) * (c.world ? view.z : 1)) + 2 : Math.round(p.x - (s ? s.w / 2 : 6) * (c.world ? view.z : 1)) - 8;
        hand(ctx, hx, hy, t);
      }
      const label = m.all ? 'TODOS' : side[m.index]?.unit?.name || '';
      if (label) {
        const tw = kit.textWidth(label) + 8;
        windowBox(ctx, Math.round((W - tw) / 2), 3, tw, 11);
        kit.drawText(ctx, label, Math.round((W - tw) / 2) + 4, 6, '#faf6ef');
      }
    }
    if (b.message && !(m && m.kind === 'target')) {
      const tw = Math.min(W - 8, kit.textWidth(b.message.text) + 10);
      windowBox(ctx, Math.round((W - tw) / 2), 3, tw, 11);
      kit.drawText(ctx, b.message.text.slice(0, Math.floor((tw - 8) / 4)), Math.round((W - tw) / 2) + 5, 6, '#faf6ef');
    }
    for (const f of b.floats) {
      const p = f.world ? { x: (f.x - view.cx) * view.z, y: (f.y - view.cy) * view.z } : f;
      ctx.globalAlpha = Math.max(0, Math.min(1, (f.life / f.max) * 2));
      kit.drawText(ctx, f.text, Math.round(p.x - kit.textWidth(f.text) / 2), Math.round(p.y), f.color);
      ctx.globalAlpha = 1;
    }
    if (b.rewards) {
      const lines = b.rewards;
      const w = Math.min(W - 8, Math.max(...lines.map((l) => kit.textWidth(l))) + 12);
      const h = lines.length * 8 + 14;
      const x = Math.round((W - w) / 2);
      const y = Math.round(H * 0.25);
      windowBox(ctx, x, y, w, h);
      kit.drawText(ctx, 'VITORIA!', x + Math.round((w - kit.textWidth('VITORIA!')) / 2), y + 4, '#f6e4a6');
      lines.forEach((l, i) => kit.drawText(ctx, l.slice(0, Math.floor((w - 8) / 4)), x + 6, y + 13 + i * 8, '#faf6ef'));
    }
  }

  function memberCard(ctx, kit, gfx, p, x, y, w, t, big = false) {
    const u = p.unit;
    const s = p.actor.sprite ? gfx.sprites.get(p.actor.sprite) : null;
    if (s) {
      const k = Math.min(1, 16 / Math.max(s.w, s.h));
      ctx.drawImage(s.canvases[0], 0, 0, s.w, s.h, x, y, Math.max(1, Math.round(s.w * k)), Math.max(1, Math.round(s.h * k)));
    }
    kit.drawText(ctx, u.name, x + 20, y, u.ko ? '#d04a3a' : '#faf6ef');
    kit.drawText(ctx, `NV ${u.level}`, x + w - 4 - kit.textWidth(`NV ${u.level}`), y, '#f6e4a6');
    kit.drawText(ctx, `HP ${u.hp}/${u.maxHp}`, x + 20, y + 7, '#faf6ef');
    if (u.maxMp) kit.drawText(ctx, `MP ${u.mp}/${u.maxMp}`, x + 20 + Math.max(48, Math.round((w - 24) / 2)), y + 7, '#a3c4ff');
    if (big) {
      const R = gfx.ext.rpg;
      const rows = [`ATQ ${u.atk}  DEF ${u.def}  MAG ${u.mag}  RES ${u.res}`, `VEL ${u.spd}  ESQ ${u.evade}%  CRIT ${u.crit}%`, `EXP ${u.exp}  PROX ${R ? R.expToNext(u.level) - u.exp : ''}`, `${(p.unit.skills || []).map((s) => s.name).join(', ')}`.slice(0, Math.floor((w - 4) / 4))];
      rows.forEach((r, i) => kit.drawText(ctx, r, x, y + 17 + i * 8, i === 3 ? '#c9d4e8' : '#faf6ef'));
    }
  }

  function menuUI(ctx, game, gfx, t, view) {
    const world = game.world;
    const m = world.rpg?.menu;
    if (!m) return;
    const J = gfx.ext.jrpg;
    const kit = view.kit;
    const { W, H } = view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const st = game.rpgState;
    if (m.kind === 'msg') {
      const lines = String(m.text).match(new RegExp(`.{1,${Math.max(8, Math.floor((W - 20) / 4))}}(\\s|$)`, 'g')) || [m.text];
      const h = lines.length * 8 + 8;
      windowBox(ctx, 4, H - h - 4, W - 8, h);
      lines.forEach((l, i) => kit.drawText(ctx, l.trim(), 9, H - h + i * 8, '#faf6ef'));
      return;
    }
    if (m.kind === 'yesno') {
      const lines = String(m.text).match(new RegExp(`.{1,${Math.max(8, Math.floor((W - 20) / 4))}}(\\s|$)`, 'g')) || [m.text];
      const h = lines.length * 8 + 8;
      windowBox(ctx, 4, H - h - 4, W - 8, h);
      lines.forEach((l, i) => kit.drawText(ctx, l.trim(), 9, H - h + i * 8, '#faf6ef'));
      listWindow(ctx, kit, W - 44, H - h - 28, 38, J.menuList(world, m), m.index, t);
      return;
    }
    if (m.kind === 'shop') {
      const list = J.menuList(world, m);
      const w = Math.min(W - 8, 150);
      windowBox(ctx, 4, 4, W - 8, 11);
      kit.drawText(ctx, `${m.speaker}: ${m.mode === 'sell' ? 'O que vai vender?' : 'O que vai levar?'}`.slice(0, Math.floor((W - 16) / 4)), 8, 7, '#faf6ef');
      listWindow(ctx, kit, 4, 18, w, list, m.index, t, { rows: 8 });
      const gw = kit.textWidth(`OURO ${st.gold}`) + 10;
      windowBox(ctx, W - gw - 4, 18, gw, 11);
      kit.drawText(ctx, `OURO ${st.gold}`, W - gw + 1, 21, '#f6e4a6');
      const it = list[m.index]?.item;
      if (it) {
        const have = st.items.find((x) => x.item === it.id)?.count || 0;
        windowBox(ctx, W - Math.min(W - w - 12, 110) - 4, 32, Math.min(W - w - 12, 110), 19);
        kit.drawText(ctx, `TEM ${have}`, W - Math.min(W - w - 12, 110), 35, '#faf6ef');
        kit.drawText(ctx, (it.desc || '').slice(0, Math.floor((Math.min(W - w - 12, 110) - 8) / 4)), W - Math.min(W - w - 12, 110), 43, '#c9d4e8');
      }
      return;
    }
    const members = J.party(world);
    const sideW = Math.min(76, Math.round(W * 0.32));
    windowBox(ctx, 4, 4, W - sideW - 12, H - 8);
    members.forEach((p, i) => memberCard(ctx, kit, gfx, p, 10, 9 + i * 22, W - sideW - 24, t));
    windowBox(ctx, W - sideW - 4, H - 30, sideW, 26);
    kit.drawText(ctx, `OURO ${st.gold}`, W - sideW, H - 26, '#f6e4a6');
    kit.drawText(ctx, `PASSOS ${st.steps || 0}`, W - sideW, H - 18, '#c9d4e8');
    const field = m.kind === 'field' ? m : m.back?.kind === 'field' ? m.back : null;
    if (field) listWindow(ctx, kit, W - sideW - 4, 4, sideW, J.menuList(world, field), field.index, t, { cursor: m.kind === 'field' });
    if (m.kind === 'items' || m.kind === 'skills') {
      const list = J.menuList(world, m);
      if (!list.length) list.push({ label: m.kind === 'items' ? 'Mochila vazia' : 'Nenhuma técnica', off: true });
      const w = Math.min(W - 24, 140);
      listWindow(ctx, kit, Math.round((W - w) / 2), Math.round(H * 0.3), w, list, m.index, t, { rows: 7 });
    }
    if (m.kind === 'who' || m.kind === 'caster') {
      const i = m.index;
      hand(ctx, 4, 12 + i * 22, t);
    }
    if (m.kind === 'status') {
      const p = members[m.member];
      if (p) {
        windowBox(ctx, 8, Math.round(H * 0.38), W - 16, 52);
        memberCard(ctx, kit, gfx, p, 12, Math.round(H * 0.38) + 4, W - 24, t, true);
      }
    }
  }

  return { battleScene, battleUI, menuUI, windowBox, hand, gauge, frameOf };
}
