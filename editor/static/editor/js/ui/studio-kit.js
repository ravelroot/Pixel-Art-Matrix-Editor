import { el } from './util.js';
import { icon } from './icons.js';

export function field(label, control, hint = '') {
  return el('label', { class: 'field jogo-campo' }, el('span', {}, label), control, hint ? el('small', { class: 'jogo-dica' }, hint) : null);
}

export function select(options, value, onchange, label = '') {
  const s = el('select', { 'aria-label': label || null }, options.map(([v, t]) => el('option', { value: v, selected: String(v) === String(value ?? '') }, t)));
  s.addEventListener('change', () => onchange(s.value));
  return s;
}

export function numberInput(value, onchange, { min = -1e6, max = 1e6, step = 1 } = {}) {
  const i = el('input', { type: 'number', value: value, min, max, step });
  i.addEventListener('change', () => {
    const n = Number(i.value);
    if (!Number.isFinite(n)) return;
    onchange(Math.max(min, Math.min(max, n)));
  });
  return i;
}

export function textInput(value, onchange, max = 80) {
  const i = el('input', { type: 'text', value: value ?? '', maxlength: max, spellcheck: 'false' });
  i.addEventListener('change', () => onchange(i.value));
  return i;
}

export function checkbox(checked, onchange, label) {
  const i = el('input', { type: 'checkbox', checked: Boolean(checked) });
  i.addEventListener('change', () => onchange(i.checked));
  return el('label', { class: 'jogo-check' }, i, el('span', {}, label));
}

export function button(label, onclick, { primary = false, danger = false, small = true, iconName = '', title = '' } = {}) {
  return el('button', { type: 'button', class: `button${small ? ' small' : ''}${primary ? ' primary' : ''}${danger ? ' danger' : ''}`, title: title || null, onclick }, iconName ? el('span', { class: 'jogo-ico', html: icon(iconName, 14) }) : null, label);
}
