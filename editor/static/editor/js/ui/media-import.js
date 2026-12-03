import { el, notify, pickFile } from './util.js';
import { openDialog, confirm } from './dialog.js';
import { field, select, numberInput, checkbox } from './studio-kit.js';
import { PixelDocument, newId } from '../core/document.js';
import { serialize, deserialize } from '../core/format.js';
import { readAseprite } from '../core/ase-file.js';
import { detectMedia, describeMedia, decodeGIF, adaptMedia, estimateBytes, MEDIA_LIMITS, sliceSheet, emptyFrame } from '../core/media.js';
import { BEHAVIORS, newActor, parseGame } from '../core/game/project.js';
import { normalizeTerrain } from '../core/game/rpg-data.js';

const ACCEPT = 'image/*,video/*,.gif,.png,.apng,.jpg,.jpeg,.webp,.bmp,.ico,.svg,.avif,.mp4,.m4v,.webm,.mov,.ogv,.ogg,.mkv,.aseprite,.ase,.crivo,.crivojogo,application/json';
const TARGETS = [
  ['sprite', 'Sprite (personagem, objeto ou animação)'],
  ['sheet', 'Folha de sprites (fatiar em quadros)'],
  ['actor', 'Sprite e ator pronto'],
  ['tileset', 'Tileset (fatiar em tiles)'],
  ['terrain', 'Terrenos isométricos desenhados'],
  ['backdrop', 'Paisagem de fundo da cena'],
  ['battle', 'Fundo de batalha de RPG'],
  ['cutscene', 'Vídeo ou cena animada (cutscene)'],
];
const COLOR_STEPS = [
  ['0', 'Manter as cores'],
  ['256', '256 cores'],
  ['64', '64 cores'],
  ['32', '32 cores (16 bits)'],
  ['16', '16 cores (8 bits)'],
  ['8', '8 cores'],
  ['4', '4 cores (Game Boy)'],
];

function canvasPixels(source, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(source, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  return new Uint32Array(data.data.buffer.slice(0));
}

function limit(w, h, side = MEDIA_LIMITS.side) {
  const k = Math.min(1, side / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

async function imageElement(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode().catch(() => {
      throw new Error('Este navegador não consegue abrir esta imagem. Converta para PNG, JPEG, WebP ou GIF e importe de novo.');
    });
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
}

async function stillImage(file, info) {
  let src;
  if (info.format === 'svg') src = await imageElement(file);
  else {
    try {
      src = await createImageBitmap(file);
    } catch {
      src = await imageElement(file);
    }
  }
  const w0 = src.width || src.naturalWidth;
  const h0 = src.height || src.naturalHeight;
  if (!w0 || !h0) throw new Error('Não foi possível ler a imagem.');
  const { w, h } = limit(w0, h0);
  const pixels = canvasPixels(src, w, h);
  src.close?.();
  return { width: w, height: h, frames: [{ pixels, delay: 100 }] };
}

async function animatedImage(file, info, bytes) {
  if (info.format === 'gif') return decodeGIF(bytes);
  if (typeof ImageDecoder === 'function') {
    try {
      const decoder = new ImageDecoder({ data: bytes, type: file.type || (info.format === 'apng' ? 'image/apng' : 'image/webp') });
      await decoder.tracks.ready;
      const count = Math.min(MEDIA_LIMITS.frames, decoder.tracks.selectedTrack?.frameCount || 1);
      const frames = [];
      let size = null;
      for (let i = 0; i < count; i++) {
        const { image } = await decoder.decode({ frameIndex: i });
        if (!size) size = limit(image.displayWidth, image.displayHeight);
        if ((frames.length + 1) * size.w * size.h > MEDIA_LIMITS.pixels) {
          image.close();
          break;
        }
        frames.push({ pixels: canvasPixels(image, size.w, size.h), delay: Math.max(20, Math.round((image.duration || 100000) / 1000)) });
        image.close();
      }
      decoder.close();
      if (frames.length) return { width: size.w, height: size.h, frames };
    } catch {
      return stillImage(file, info);
    }
  }
  return stillImage(file, info);
}

async function videoSource(file) {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;
  await new Promise((resolve, reject) => {
    video.onloadedmetadata = resolve;
    video.onerror = () => reject(new Error('Este navegador não consegue abrir este vídeo. Tente MP4 (H.264) ou WebM.'));
  });
  return {
    video,
    duration: Number.isFinite(video.duration) ? video.duration : 0,
    width: video.videoWidth,
    height: video.videoHeight,
    close: () => URL.revokeObjectURL(url),
  };
}

async function videoFrames(src, { fps = 10, start = 0, seconds = 6, side = 320, onProgress = null }) {
  const v = src.video;
  const total = Math.max(0.1, Math.min(seconds, Math.max(0.1, src.duration - start)));
  const { w, h } = limit(src.width, src.height, side);
  const count = Math.max(1, Math.min(MEDIA_LIMITS.frames, Math.floor(MEDIA_LIMITS.pixels / (w * h)), Math.round(total * fps)));
  const frames = [];
  const seek = (t) =>
    new Promise((resolve) => {
      const done = () => {
        v.removeEventListener('seeked', done);
        resolve();
      };
      v.addEventListener('seeked', done);
      v.currentTime = Math.min(Math.max(0, src.duration - 0.01), t);
    });
  for (let i = 0; i < count; i++) {
    await seek(start + i / fps);
    frames.push({ pixels: canvasPixels(v, w, h), delay: Math.round(1000 / fps) });
    onProgress?.(i + 1, count);
  }
  return { width: w, height: h, frames };
}

function pixelCanvas(pixels, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer.slice(pixels.byteOffset, pixels.byteOffset + pixels.byteLength)), w, h), 0, 0);
  return c;
}

function averageColor(px) {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (const c of px) {
    if (c >>> 24 < 128) continue;
    r += c & 255;
    g += (c >>> 8) & 255;
    b += (c >>> 16) & 255;
    n++;
  }
  if (!n) return '#808080';
  const hex = (v) => Math.round(v / n).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

function darker(hex, k = 0.7) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(v * k).toString(16).padStart(2, '0');
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

export class MediaImporter {
  constructor(studio) {
    this.s = studio;
  }

  defaults(target, src, info) {
    const g = this.s.game;
    const scene = this.s.scene;
    const photo = !['gif', 'png', 'apng', 'bmp', 'ico'].includes(info.format) || src.width > 320 || src.height > 320;
    const base = { target, every: 1, speed: 1, key: info.kind === 'video' ? 'none' : 'auto', tolerance: 24, trim: false, smooth: photo, colors: photo ? 32 : 0, maxW: 0, maxH: 0, sheet: false, frameW: g.gridSize || 16, frameH: g.gridSize || 16, frameDelay: 120, behavior: 'decor', startRule: true, fps: 10, start: 0, seconds: 6 };
    if (target === 'sprite' || target === 'actor') Object.assign(base, { maxW: photo ? 64 : 512, maxH: photo ? 64 : 512, trim: true });
    if (target === 'sheet') Object.assign(base, { sheet: true, key: 'auto', trim: false, smooth: false, colors: 0 });
    if (target === 'tileset') Object.assign(base, { key: 'none', smooth: false, colors: photo ? 32 : 0, maxW: 1024, maxH: 1024 });
    if (target === 'terrain') Object.assign(base, { key: 'auto', smooth: false, colors: photo ? 32 : 0, frameW: scene.iso?.tileW || 32, frameH: scene.iso?.tileW ? scene.iso.tileW / 2 + scene.iso.stepH : 24, maxW: 1024, maxH: 1024 });
    if (target === 'backdrop' || target === 'battle') Object.assign(base, { key: 'none', smooth: true, colors: photo ? 64 : 0, maxW: g.width * (target === 'backdrop' ? 2 : 1), maxH: g.height });
    if (target === 'cutscene') Object.assign(base, { key: 'none', smooth: true, colors: 128, maxW: g.width, maxH: g.height });
    return base;
  }

  async open(target = 'sprite', file = null) {
    file = file || (await pickFile(ACCEPT));
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const info = detectMedia(bytes, file.name, file.type);
      const name = file.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Mídia';
      if (info.kind === 'aseprite') return this.importAseprite(bytes, name);
      if (info.kind === 'crivo') return this.s.importDoc(deserialize(JSON.parse(new TextDecoder().decode(bytes))), false);
      if (info.kind === 'game') {
        const game = parseGame(new TextDecoder().decode(bytes));
        const ok = await confirm('Abrir jogo', `Abrir "${game.name}" no lugar do jogo atual? Dá para voltar com Ctrl+Z.`, 'Abrir', true);
        return ok ? this.s.replace(game, `Jogo "${game.name}" aberto.`) : undefined;
      }
      if (info.kind === 'unknown') throw new Error(`O Crivo não reconhece este arquivo (${info.ext}). Use imagens, GIFs, vídeos, Aseprite ou projetos do Crivo.`);
      let source;
      let video = null;
      if (info.kind === 'video') {
        video = await videoSource(file);
        if (target === 'sprite') target = 'cutscene';
      } else if (info.animated) source = await animatedImage(file, info, bytes);
      else source = await stillImage(file, info);
      await this.dialog({ info, name, source, video, target, size: file.size });
      video?.close();
    } catch (error) {
      notify(error.message || String(error), 'error', 6000);
    }
  }

  async importAseprite(bytes, name) {
    const doc = await readAseprite(bytes, { name });
    this.s.importDoc(doc, false);
  }

  async dialog({ info, name, source, video, target, size }) {
    const g = this.s.game;
    const scene = this.s.scene;
    let src = source;
    let opts = this.defaults(target, src || { width: video.width, height: video.height }, info);
    const state = { result: null, error: '', busy: false };
    const preview = el('canvas', { class: 'midia-previa', width: 240, height: 180, 'aria-label': 'Prévia do resultado' });
    const infoLine = el('p', { class: 'jogo-dica mono' });
    const sourceLine = el('p', { class: 'jogo-dica' }, `${describeMedia(info)} · ${(size / 1024).toFixed(0)} KB${video ? ` · ${video.width}×${video.height} · ${video.duration.toFixed(1)} s` : src ? ` · ${src.width}×${src.height} · ${src.frames.length} quadro(s)` : ''}`);
    const form = el('div', { class: 'jogo-form midia-opcoes' });
    let timer = 0;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(run, 120);
    };
    const run = async () => {
      if (!src) {
        infoLine.textContent = 'Extraia os quadros do vídeo para ver a prévia.';
        return;
      }
      try {
        state.result = adaptMedia(src, opts);
        state.error = '';
        const r = state.result;
        const kb = estimateBytes(r) / 1024;
        infoLine.textContent = `Resultado: ${r.width}×${r.height} · ${r.frames.length} quadro(s)${r.palette ? ` · ${r.palette.length} cores` : ''} · cerca de ${kb < 1024 ? `${Math.max(1, Math.round(kb))} KB` : `${(kb / 1024).toFixed(1)} MB`}${kb > 3500 ? ' · grande: o rascunho do navegador pode não caber, salve o arquivo .crivojogo' : ''}`;
      } catch (error) {
        state.result = null;
        state.error = error.message;
        infoLine.textContent = error.message;
      }
    };
    const build = () => {
      const set = (k, cast = (x) => x) => (v) => {
        opts[k] = cast(v);
        refresh();
      };
      const rows = [
        field('Usar como', select(TARGETS, opts.target, (v) => {
          opts = { ...this.defaults(v, src || { width: video.width, height: video.height }, info), fps: opts.fps, start: opts.start, seconds: opts.seconds };
          build();
          refresh();
        })),
      ];
      if (video) {
        rows.push(
          el('div', { class: 'jogo-linha' }, field('Quadros por segundo', select([['4', '4'], ['6', '6'], ['8', '8'], ['10', '10'], ['12', '12'], ['15', '15'], ['24', '24']], String(opts.fps), set('fps', Number))), field('Começa em (s)', numberInput(opts.start, set('start'), { min: 0, max: Math.max(0, video.duration), step: 0.1 })), field('Duração (s)', numberInput(opts.seconds, set('seconds'), { min: 0.1, max: 60, step: 0.1 }))),
          el('button', {
            type: 'button',
            class: 'button small primary',
            onclick: async (e) => {
              e.preventDefault();
              if (state.busy) return;
              state.busy = true;
              infoLine.textContent = 'Extraindo quadros…';
              try {
                src = await videoFrames(video, { fps: opts.fps, start: opts.start, seconds: opts.seconds, side: Math.max(64, Math.max(opts.maxW || 320, opts.maxH || 240)), onProgress: (i, n) => (infoLine.textContent = `Extraindo quadro ${i} de ${n}…`) });
                sourceLine.textContent = `${describeMedia(info)} · ${src.frames.length} quadros extraídos de ${video.width}×${video.height}`;
              } catch (error) {
                infoLine.textContent = error.message;
              }
              state.busy = false;
              refresh();
            },
          }, src ? 'Extrair de novo' : 'Extrair quadros do vídeo'),
        );
      }
      if (opts.target === 'sheet' || opts.target === 'tileset' || opts.target === 'terrain') {
        const label = opts.target === 'sheet' ? 'Quadro' : opts.target === 'terrain' ? 'Losango' : 'Tile';
        rows.push(el('div', { class: 'jogo-linha' }, field(`${label}: largura`, numberInput(opts.frameW, set('frameW', Number), { min: 2, max: 1024 })), field(`${label}: altura`, numberInput(opts.frameH, set('frameH', Number), { min: 2, max: 1024 }))));
      }
      if (opts.target === 'sheet') rows.push(field('Duração de cada quadro (ms)', numberInput(opts.frameDelay, set('frameDelay', Number), { min: 16, max: 5000 })));
      if (opts.target === 'actor') rows.push(field('Comportamento do ator', select(Object.entries(BEHAVIORS).map(([k, b]) => [k, b.label]), opts.behavior, set('behavior'))));
      if (opts.target === 'cutscene') rows.push(checkbox(opts.startRule, set('startRule'), `Tocar no começo da cena "${scene.name}"`));
      rows.push(
        el('div', { class: 'jogo-linha' }, field('Largura máxima', numberInput(opts.maxW, set('maxW', Number), { min: 0, max: 2048 }), '0 mantém'), field('Altura máxima', numberInput(opts.maxH, set('maxH', Number), { min: 0, max: 2048 }))),
        el('div', { class: 'jogo-linha' }, field('Redimensionar', select([['0', 'Pixel art (sem borrar)'], ['1', 'Suave (fotos e vídeos)']], opts.smooth ? '1' : '0', set('smooth', (x) => x === '1'))), field('Cores', select(COLOR_STEPS, String(opts.colors), set('colors', Number)))),
        el('div', { class: 'jogo-linha' }, field('Fundo transparente', select([['none', 'Não mexer'], ['auto', 'Automático (cor dos cantos)'], ['#00ff00', 'Verde (chroma key)'], ['#0000ff', 'Azul (chroma key)'], ['#ffffff', 'Branco'], ['#000000', 'Preto'], ['#ff00ff', 'Magenta']], opts.key, set('key'))), field('Tolerância', numberInput(opts.tolerance, set('tolerance', Number), { min: 0, max: 255 }))),
        checkbox(opts.trim, set('trim'), 'Cortar bordas vazias'),
      );
      if ((src && src.frames.length > 1) || video) rows.push(el('div', { class: 'jogo-linha' }, field('Usar 1 a cada N quadros', numberInput(opts.every, set('every', Number), { min: 1, max: 30 })), field('Velocidade', numberInput(opts.speed, set('speed', Number), { min: 0.1, max: 8, step: 0.1 }))));
      form.replaceChildren(...rows);
    };
    build();
    await run();
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const r = state.result;
      const ctx = preview.getContext('2d');
      ctx.fillStyle = '#2b1d17';
      ctx.fillRect(0, 0, preview.width, preview.height);
      for (let y = 0; y < preview.height; y += 8) for (let x = (y / 8) % 2 ? 8 : 0; x < preview.width; x += 16) {
        ctx.fillStyle = '#3a2a22';
        ctx.fillRect(x, y, 8, 8);
      }
      if (!r || !r.frames.length) return;
      const total = r.frames.reduce((s, f) => s + f.delay, 0) || 1;
      let t = (performance.now() - start) % total;
      let f = r.frames[0];
      for (const x of r.frames) {
        if (t < x.delay) {
          f = x;
          break;
        }
        t -= x.delay;
      }
      if (!f.canvas) f.canvas = pixelCanvas(f.pixels, r.width, r.height);
      const k = Math.min(preview.width / r.width, preview.height / r.height);
      const kk = k >= 1 ? Math.floor(k) : k;
      ctx.imageSmoothingEnabled = kk < 1;
      ctx.drawImage(f.canvas, Math.round((preview.width - r.width * kk) / 2), Math.round((preview.height - r.height * kk) / 2), Math.round(r.width * kk), Math.round(r.height * kk));
    };
    const r = await openDialog({
      title: `Importar ${name}`,
      className: 'midia-dialogo',
      body: el('div', { class: 'midia-corpo' }, el('div', { class: 'midia-lado' }, preview, sourceLine, infoLine), form),
      onOpen: () => (raf = requestAnimationFrame(tick)),
      actions: [
        { label: 'Cancelar', value: null },
        { label: 'Importar', primary: true, send: true, action: () => (state.result ? { result: state.result, opts } : false) },
      ],
    });
    cancelAnimationFrame(raf);
    if (!r) return;
    this.create(name, r.result, r.opts);
  }

  documentFrom(name, result) {
    const avg = result.frames.reduce((s, f) => s + f.delay, 0) / Math.max(1, result.frames.length);
    const doc = new PixelDocument(result.width, result.height, { name, fps: Math.max(1, Math.min(60, Math.round(1000 / avg))), empty: true, palette: result.palette ? [...result.palette] : undefined });
    const layer = doc.addLayer('Imagem');
    result.frames.forEach((f, i) => {
      const frame = doc.addFrame(i, f.delay);
      doc.cell(frame.id, layer.id).set(f.pixels);
    });
    if (result.frames.length > 1) doc.addTag({ name: 'animacao', from: doc.frames[0].id, to: doc.frames[doc.frames.length - 1].id, color: '#7a6e46' });
    return doc;
  }

  create(name, result, opts) {
    const s = this.s;
    const g = s.game;
    const scene = s.scene;
    const message = [];
    s.edit(() => {
      const doc = this.documentFrom(name, result);
      const sprite = { id: newId('sprite'), name, data: serialize(doc) };
      g.sprites.push(sprite);
      message.push(`Sprite "${name}" criado (${result.width}×${result.height}, ${result.frames.length} quadro(s)).`);
      if (opts.target === 'actor') {
        const a = newActor(name, sprite.id, opts.behavior || 'decor');
        if (result.frames.length > 1) a.anims = { idle: 'animacao', run: 'animacao' };
        g.actors.push(a);
        s.actorId = a.id;
        s.brushActor = a.id;
        message.push(`Ator "${name}" pronto para colocar nas cenas.`);
      } else if (opts.target === 'tileset' || opts.target === 'terrain') {
        const tw = Math.max(2, Math.round(opts.frameW));
        const th = Math.max(2, Math.round(opts.frameH));
        const ts = { id: newId('tiles'), name, sprite: sprite.id, tileWidth: tw, tileHeight: th, flags: {} };
        g.tilesets.push(ts);
        if (opts.target === 'tileset') {
          if (!scene.tileset && scene.view !== 'iso') scene.tileset = ts.id;
          s.tilesetId = ts.id;
          message.push(`Tileset ${tw}×${th} criado${scene.tileset === ts.id ? ` e ligado à cena "${scene.name}"` : ''}.`);
        } else {
          const parts = sliceSheet(result.frames[0].pixels, result.width, result.height, tw, th);
          let added = 0;
          parts.forEach((px, i) => {
            if (emptyFrame(px) || g.rpg.terrains.length >= 32) return;
            const top = averageColor(px);
            g.rpg.terrains.push(normalizeTerrain({ id: `${name}_${i + 1}`, name: `${name} ${i + 1}`, top, side: darker(top), tile: i + 1, pattern: 'flat', cost: 1 }, g.rpg.terrains.length));
            added++;
          });
          if (scene.view === 'iso') scene.tileset = ts.id;
          message.push(`${added} terreno(s) desenhado(s) criados${scene.view === 'iso' ? ` e o tileset ligado à cena "${scene.name}"` : ''}.`);
        }
      } else if (opts.target === 'backdrop') {
        scene.backdrop = sprite.id;
        message.push(`Paisagem aplicada na cena "${scene.name}".`);
      } else if (opts.target === 'battle') {
        if (scene.rpg) {
          scene.rpg.battleBack = sprite.id;
          message.push(`Fundo de batalha aplicado na cena "${scene.name}".`);
        } else message.push('Escolha este sprite como fundo de batalha numa cena de RPG.');
      } else if (opts.target === 'cutscene') {
        if (opts.startRule) {
          g.rules.push({ id: newId('regra'), scene: scene.id, when: { type: 'start' }, then: [{ type: 'cutscene', sprite: sprite.id, text: '' }], note: `Vídeo ${name}` });
          message.push(`Vai tocar no começo da cena "${scene.name}" (regra criada; Z pula o vídeo).`);
        } else message.push('Use a ação "Tocar vídeo ou animação em tela cheia" numa regra ou evento.');
      }
    });
    notify(message.join(' '), 'success', 6000);
  }
}
