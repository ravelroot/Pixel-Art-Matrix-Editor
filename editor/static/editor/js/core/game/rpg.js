export function rpgCore() {
  const STATS = ['hp', 'mp', 'atk', 'def', 'mag', 'res', 'spd', 'move', 'leap', 'evade', 'crit'];
  const DEFAULTS = { hp: 30, mp: 0, atk: 8, def: 4, mag: 4, res: 4, spd: 8, move: 4, leap: 2, evade: 5, crit: 5 };
  const BAD = ['poison', 'sleep', 'slow', 'stop', 'blind'];
  const GOOD = ['regen', 'haste', 'protect', 'shell'];
  const ATTACK = { id: 'atacar', name: 'Atacar', desc: '', kind: 'physical', element: '', power: 100, mp: 0, target: 'enemy', rangeMin: 1, rangeMax: 1, area: 0, shape: 'single', vertical: 2, status: '', chance: 0, turns: 3, hits: 1, effect: 'dust', color: '#faf6ef', sound: '', combo: '' };
  const CONFIG = { heightBonus: 10, backBonus: 50, sideBonus: 25, crit: 1.5, variance: 8, exp: 1, gold: 1, maxLevel: 99 };
  const num = (v, fallback) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : fallback);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const words = (text) => String(text || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
  const plain = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

  function findSkill(rpg, ref) {
    const key = plain(ref);
    if (!key) return null;
    return (rpg?.skills || []).find((s) => s.id === key || plain(s.name) === key) || (key === 'atacar' ? ATTACK : null);
  }

  function findItem(rpg, ref) {
    const key = plain(ref);
    if (!key) return null;
    return (rpg?.items || []).find((s) => s.id === key || plain(s.name) === key) || null;
  }

  function makeUnit(actor, rpg, options = {}) {
    const p = actor?.props || {};
    const base = {};
    for (const s of STATS) base[s] = Math.max(0, num(p[s], DEFAULTS[s]));
    base.hp = Math.max(1, base.hp);
    base.spd = Math.max(1, base.spd);
    const skills = [];
    for (const name of words(p.skills)) {
      const s = findSkill(rpg, name);
      if (s && !skills.includes(s)) skills.push(s);
    }
    if (!skills.some((s) => s.kind === 'physical' && s.mp === 0 && !s.combo)) skills.unshift(findSkill(rpg, 'atacar') || ATTACK);
    const u = {
      actorId: actor?.id || '',
      name: options.name || actor?.name || 'Unidade',
      job: String(p.job || ''),
      team: options.team || p.team || 'enemy',
      level: clamp(Math.round(num(options.level ?? p.level, 1)), 1, 99),
      exp: Math.max(0, num(options.exp, 0)),
      base: { ...base },
      ...base,
      maxHp: base.hp,
      maxMp: base.mp,
      hp: base.hp,
      mp: base.mp,
      status: {},
      ct: 0,
      atb: 0,
      skills,
      ai: p.ai || 'attack',
      leader: Boolean(p.leader),
      reward: { exp: Math.max(0, num(p.exp, 0)), gold: Math.max(0, num(p.gold, 0)), drop: String(p.drop || '') },
      weak: words(p.weak),
      resist: words(p.resist),
      ko: false,
      defending: false,
    };
    return u;
  }

  function snapshot(u) {
    return { actorId: u.actorId, name: u.name, level: u.level, exp: u.exp, hp: u.hp, mp: u.mp, maxHp: u.maxHp, maxMp: u.maxMp, atk: u.atk, def: u.def, mag: u.mag, res: u.res, spd: u.spd, move: u.move, leap: u.leap, evade: u.evade, crit: u.crit, status: { ...u.status }, ko: u.ko };
  }

  function restoreUnit(u, s) {
    if (!s) return u;
    for (const k of ['level', 'exp', 'maxHp', 'maxMp', 'atk', 'def', 'mag', 'res', 'spd', 'move', 'leap', 'evade', 'crit']) if (Number.isFinite(Number(s[k]))) u[k] = Number(s[k]);
    u.hp = clamp(num(s.hp, u.maxHp), 0, u.maxHp);
    u.mp = clamp(num(s.mp, u.maxMp), 0, u.maxMp);
    u.status = {};
    for (const [k, v] of Object.entries(s.status || {})) if (BAD.includes(k) || GOOD.includes(k)) u.status[k] = num(v, 1);
    u.ko = u.hp <= 0;
    return u;
  }

  function speed(u) {
    let s = u.spd;
    if (u.status.haste) s *= 1.5;
    if (u.status.slow) s *= 0.5;
    return Math.max(0.5, s);
  }

  function canAct(u) {
    return !u.ko && !u.status.sleep && !u.status.stop;
  }

  function afford(u, skill) {
    return u.mp >= num(skill.mp, 0);
  }

  function hasStatus(u, s) {
    return Boolean(u.status[s]);
  }

  function hitChance(user, target, skill, ctx = {}) {
    if (!skill) return 0;
    if (skill.kind === 'heal' || skill.kind === 'revive' || (skill.target === 'ally' && skill.kind === 'status')) return 100;
    if (target.status.sleep || target.status.stop) return 100;
    if (skill.kind === 'physical') {
      let h = 95 - num(target.evade, 0) - num(ctx.cover, 0);
      if (ctx.facing === 'back') h += 20;
      else if (ctx.facing === 'side') h += 10;
      if (user.status.blind) h -= 50;
      if (target.defending) h -= 10;
      return clamp(Math.round(h), 5, 100);
    }
    if (skill.kind === 'status') return clamp(Math.round(num(skill.chance, 100) - num(target.res, 0) / 4), 5, 100);
    return 100;
  }

  function multipliers(user, target, skill, ctx, cfg) {
    let k = 1;
    const h = num(ctx.height, 0);
    if (h) k *= 1 + clamp(h * num(cfg.heightBonus, 10), -50, 50) / 100;
    if (skill.kind === 'physical') {
      if (ctx.facing === 'back') k *= 1 + num(cfg.backBonus, 50) / 100;
      else if (ctx.facing === 'side') k *= 1 + num(cfg.sideBonus, 25) / 100;
      if (target.status.protect) k *= 0.6;
    } else if (target.status.shell) k *= 0.6;
    if (skill.element) {
      if (target.weak.includes(skill.element)) k *= 2;
      if (target.resist.includes(skill.element)) k *= 0.5;
    }
    if (target.defending) k *= 0.5;
    return k;
  }

  function rawAmount(user, target, skill) {
    const power = num(skill.power, 100) / 100;
    const growth = 1 + (user.level - 1) * 0.03;
    if (skill.kind === 'physical') return user.atk * power * growth * 1.6 - target.def * 0.8;
    if (skill.kind === 'magic' || skill.kind === 'drain') return user.mag * power * growth * 1.8 - target.res * 0.8;
    if (skill.kind === 'heal') return user.mag * power * growth * 1.6 + num(skill.power, 100) / 5;
    return 0;
  }

  function estimate(user, target, skill, ctx = {}) {
    const cfg = { ...CONFIG, ...(ctx.config || {}) };
    const out = { hit: hitChance(user, target, skill, ctx), amount: 0, kind: skill.kind, heal: false, kill: false, status: skill.status || '' };
    if (skill.kind === 'revive') {
      out.amount = target.ko ? Math.max(1, Math.round((target.maxHp * num(skill.power, 25)) / 100)) : 0;
      out.heal = true;
      return out;
    }
    if (skill.kind === 'heal') {
      out.amount = target.ko ? 0 : Math.max(1, Math.round(rawAmount(user, target, skill)));
      out.heal = true;
      return out;
    }
    if (skill.kind === 'status') return out;
    let amount = Math.max(1, rawAmount(user, target, skill)) * multipliers(user, target, skill, ctx, cfg);
    amount *= num(skill.hits, 1);
    if (skill.element && target.resist.includes(`absorve ${skill.element}`)) amount = -amount;
    out.amount = Math.round(amount);
    out.kill = out.amount >= target.hp;
    return out;
  }

  function addStatus(u, s, turns) {
    if (!s) return false;
    if (s === 'cure') {
      let any = false;
      for (const b of BAD) if (u.status[b]) {
        delete u.status[b];
        any = true;
      }
      return any;
    }
    if (u.ko) return false;
    if (s === 'haste') delete u.status.slow;
    if (s === 'slow') delete u.status.haste;
    u.status[s] = Math.max(1, Math.round(num(turns, 3)));
    return true;
  }

  function perform(user, target, skill, ctx = {}, rand = Math.random) {
    const cfg = { ...CONFIG, ...(ctx.config || {}) };
    const est = estimate(user, target, skill, ctx);
    const res = { target, skill, kind: skill.kind, amount: 0, miss: false, crit: false, status: '', revived: false, ko: false, drained: 0 };
    if (skill.kind === 'revive') {
      if (!target.ko) return { ...res, miss: true };
      target.ko = false;
      target.hp = Math.min(target.maxHp, est.amount);
      for (const b of BAD) delete target.status[b];
      res.amount = target.hp;
      res.revived = true;
      return res;
    }
    if (target.ko) return { ...res, miss: true };
    if (rand() * 100 >= est.hit) return { ...res, miss: true };
    if (skill.kind === 'heal') {
      const before = target.hp;
      target.hp = Math.min(target.maxHp, target.hp + est.amount);
      res.amount = target.hp - before;
      if (skill.status && addStatus(target, skill.status, skill.turns)) res.status = skill.status;
      return res;
    }
    if (skill.kind !== 'status') {
      let amount = est.amount;
      const v = num(cfg.variance, 8) / 100;
      amount = Math.round(amount * (1 - v + rand() * v * 2));
      if (skill.kind === 'physical' && rand() * 100 < num(user.crit, 0)) {
        amount = Math.round(amount * num(cfg.crit, 1.5));
        res.crit = true;
      }
      if (amount > 0) amount = Math.max(1, amount);
      if (amount < 0) {
        target.hp = Math.min(target.maxHp, target.hp - amount);
        res.amount = amount;
        return res;
      }
      target.hp = Math.max(0, target.hp - amount);
      res.amount = amount;
      if (target.status.sleep) delete target.status.sleep;
      if (skill.kind === 'drain') {
        const before = user.hp;
        user.hp = Math.min(user.maxHp, user.hp + amount);
        res.drained = user.hp - before;
      }
      if (target.hp <= 0) {
        target.ko = true;
        target.status = {};
        res.ko = true;
        return res;
      }
    }
    if (skill.status && (skill.kind === 'status' || rand() * 100 < num(skill.chance, 0))) {
      if (addStatus(target, skill.status, skill.turns)) res.status = skill.status;
      else if (skill.kind === 'status') res.miss = true;
    }
    return res;
  }

  function useItem(item, target) {
    const res = { target, item, kind: item.kind, amount: 0, miss: false, revived: false, status: '' };
    const power = num(item.power, 0);
    if (item.kind === 'revive') {
      if (!target.ko) return { ...res, miss: true };
      target.ko = false;
      target.hp = Math.max(1, Math.round((target.maxHp * (power || 25)) / 100));
      res.amount = target.hp;
      res.revived = true;
      return res;
    }
    if (target.ko) return { ...res, miss: true };
    if (item.kind === 'heal') {
      const before = target.hp;
      target.hp = Math.min(target.maxHp, target.hp + power);
      res.amount = target.hp - before;
    } else if (item.kind === 'mp') {
      const before = target.mp;
      target.mp = Math.min(target.maxMp, target.mp + power);
      res.amount = target.mp - before;
    } else if (item.kind === 'cure') {
      res.miss = !addStatus(target, 'cure', 1);
      res.status = 'cure';
    } else if (item.kind === 'buff') {
      addStatus(target, item.status || 'protect', 4);
      res.status = item.status || 'protect';
    } else if (item.kind === 'damage') {
      target.hp = Math.max(0, target.hp - power);
      res.amount = power;
      if (target.hp <= 0) {
        target.ko = true;
        target.status = {};
        res.ko = true;
      }
    } else res.miss = true;
    return res;
  }

  function startTurn(u) {
    const events = [];
    u.defending = false;
    if (u.ko) return { skip: true, events };
    if (u.status.poison) {
      const d = Math.max(1, Math.round(u.maxHp / 10));
      u.hp = Math.max(0, u.hp - d);
      events.push({ kind: 'poison', amount: d });
      if (u.hp <= 0) {
        u.ko = true;
        u.status = {};
        events.push({ kind: 'ko' });
        return { skip: true, events };
      }
    }
    if (u.status.regen) {
      const h = Math.max(1, Math.round(u.maxHp / 10));
      const before = u.hp;
      u.hp = Math.min(u.maxHp, u.hp + h);
      events.push({ kind: 'regen', amount: u.hp - before });
    }
    const skip = Boolean(u.status.sleep || u.status.stop);
    for (const k of Object.keys(u.status)) {
      u.status[k] -= 1;
      if (u.status[k] <= 0) {
        delete u.status[k];
        events.push({ kind: 'expire', status: k });
      }
    }
    return { skip, events };
  }

  function nextTurn(units) {
    const live = units.filter((u) => !u.ko);
    if (!live.length) return null;
    for (let guard = 0; guard < 10000; guard++) {
      const ready = live.filter((u) => u.ct >= 100).sort((a, b) => b.ct - a.ct || units.indexOf(a) - units.indexOf(b));
      if (ready.length) return ready[0];
      for (const u of live) u.ct += speed(u);
    }
    return live[0];
  }

  function predict(units, count = 8) {
    const sim = units.filter((u) => !u.ko).map((u) => ({ u, ct: u.ct, spd: speed(u) }));
    const out = [];
    if (!sim.length) return out;
    for (let guard = 0; out.length < count && guard < 20000; guard++) {
      const ready = sim.filter((s) => s.ct >= 100).sort((a, b) => b.ct - a.ct || units.indexOf(a.u) - units.indexOf(b.u));
      if (ready.length) {
        out.push(ready[0].u);
        ready[0].ct = 0;
        continue;
      }
      for (const s of sim) s.ct += s.spd;
    }
    return out;
  }

  function endTurn(u, moved, acted) {
    u.ct = moved && acted ? 0 : moved || acted ? 20 : 40;
  }

  function expToNext(level) {
    return Math.round(level * level * 9 + level * 11);
  }

  function gainExp(u, amount, maxLevel = 99) {
    const gained = [];
    u.exp += Math.max(0, Math.round(num(amount, 0)));
    while (u.level < maxLevel && u.exp >= expToNext(u.level)) {
      u.exp -= expToNext(u.level);
      u.level += 1;
      const up = {
        hp: Math.max(2, Math.round(u.base.hp * 0.12)),
        mp: u.base.mp > 0 ? Math.max(1, Math.round(u.base.mp * 0.1)) : 0,
        atk: Math.max(1, Math.round(u.base.atk * 0.08)),
        def: Math.max(1, Math.round(u.base.def * 0.07)),
        mag: Math.max(1, Math.round(u.base.mag * 0.08)),
        res: Math.max(1, Math.round(u.base.res * 0.07)),
        spd: u.level % 3 === 0 ? 1 : 0,
      };
      u.maxHp += up.hp;
      u.maxMp += up.mp;
      u.hp += up.hp;
      u.mp += up.mp;
      for (const k of ['atk', 'def', 'mag', 'res', 'spd']) u[k] += up[k];
      gained.push({ level: u.level, up });
    }
    if (u.level >= maxLevel) u.exp = 0;
    return gained;
  }

  function scoreOption(user, skill, targets, ctxFor, ai = 'attack') {
    let score = 0;
    let useful = false;
    for (const t of targets) {
      const ally = t.team === user.team || (user.team !== 'enemy' && t.team !== 'enemy' && t.team !== 'neutral');
      const est = estimate(user, t, skill, ctxFor ? ctxFor(t) : {});
      const p = est.hit / 100;
      if (skill.kind === 'revive') {
        if (t.ko && ally) {
          score += 80;
          useful = true;
        }
        continue;
      }
      if (t.ko) continue;
      if (skill.kind === 'heal') {
        const missing = t.maxHp - t.hp;
        if (ally && t.hp < t.maxHp * 0.7) {
          score += Math.min(missing, est.amount) * (ai === 'support' ? 1.6 : 1.1) + (t.hp < t.maxHp * 0.3 ? 25 : 0);
          useful = true;
        } else if (!ally) score -= est.amount;
        continue;
      }
      if (skill.kind === 'status') {
        const s = skill.status;
        const good = GOOD.includes(s) || s === 'cure';
        if (good === ally && !(s !== 'cure' && t.status[s])) {
          const value = s === 'cure' ? (BAD.some((b) => t.status[b]) ? 22 : 0) : s === 'sleep' || s === 'stop' ? 28 : s === 'haste' ? 24 : 14;
          score += value * p * (ai === 'support' ? 1.4 : 1);
          if (value) useful = true;
        } else score -= 6;
        continue;
      }
      const amount = Math.min(est.amount, t.hp);
      if (ally) score -= amount * 1.6 + (est.kill ? 60 : 0);
      else {
        score += amount * p + (est.kill ? 45 * p : 0) + (t.leader ? 8 : 0);
        useful = true;
      }
    }
    if (!useful) return -Infinity;
    return score - num(skill.mp, 0) * 0.35;
  }

  return { STATS, BAD, GOOD, ATTACK, CONFIG, words, plain, findSkill, findItem, makeUnit, snapshot, restoreUnit, speed, canAct, afford, hasStatus, hitChance, estimate, perform, useItem, addStatus, startTurn, nextTurn, predict, endTurn, expToNext, gainExp, scoreOption };
}
