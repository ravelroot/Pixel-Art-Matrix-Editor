export const MEDIA_LIMITS = { side: 2048, frames: 360, pixels: 48_000_000 };

const ascii = (b, o, n) => String.fromCharCode(...b.subarray(o, o + n));

export function detectMedia(bytes, name = '', mime = '') {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const ext = String(name).toLowerCase().split('.').pop();
  const out = (kind, format, animated = false) => ({ kind, format, animated, mime: String(mime || ''), ext });
  if (b.length >= 8 && b[0] === 0x89 && ascii(b, 1, 3) === 'PNG') {
    let animated = false;
    for (let p = 8; p + 8 <= b.length && p < 1 << 20; ) {
      const len = ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
      const type = ascii(b, p + 4, 4);
      if (type === 'acTL') animated = true;
      if (type === 'IDAT' || type === 'IEND') break;
      p += 12 + len;
    }
    return out(animated ? 'animation' : 'image', animated ? 'apng' : 'png', animated);
  }
  if (b.length >= 6 && ascii(b, 0, 4) === 'GIF8') return out('animation', 'gif', true);
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return out('image', 'jpeg');
  if (b.length >= 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') {
    const animated = b.length > 30 && ascii(b, 12, 4) === 'VP8X' && (b[20] & 0x02) !== 0;
    return out(animated ? 'animation' : 'image', 'webp', animated);
  }
  if (b.length >= 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'AVI ') return out('video', 'avi');
  if (b.length >= 2 && b[0] === 0x42 && b[1] === 0x4d) return out('image', 'bmp');
  if (b.length >= 4 && b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return out('image', 'ico');
  if (b.length >= 12 && ascii(b, 4, 4) === 'ftyp') {
    const brand = ascii(b, 8, 4);
    if (/^(avif|avis)/.test(brand)) return out('image', 'avif');
    if (/^(heic|heix|mif1)/.test(brand)) return out('image', 'heic');
    return out('video', brand.startsWith('qt') ? 'mov' : 'mp4');
  }
  if (b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return out('video', ext === 'mkv' ? 'mkv' : 'webm');
  if (b.length >= 4 && ascii(b, 0, 4) === 'OggS') return out('video', 'ogg');
  if (b.length >= 6 && b[4] === 0xe0 && b[5] === 0xa5) return out('aseprite', 'aseprite');
  const head = new TextDecoder().decode(b.subarray(0, Math.min(b.length, 512))).trimStart();
  if (/^<\?xml[\s\S]*<svg|^<svg/i.test(head)) return out('image', 'svg');
  if (head.startsWith('{')) {
    if (/"format"\s*:\s*"crivo-jogo"/.test(head)) return out('game', 'crivojogo');
    return out('crivo', 'crivo');
  }
  if (String(mime).startsWith('video/')) return out('video', ext || 'video');
  if (String(mime).startsWith('image/')) return out('image', ext || 'image');
  return out('unknown', ext || 'desconhecido');
}

export function describeMedia(info) {
  const names = { png: 'PNG', apng: 'PNG animado', gif: 'GIF', jpeg: 'JPEG', webp: info.animated ? 'WebP animado' : 'WebP', bmp: 'BMP', ico: 'ícone', avif: 'AVIF', heic: 'HEIC', svg: 'SVG', mp4: 'vídeo MP4', mov: 'vídeo MOV', webm: 'vídeo WebM', mkv: 'vídeo MKV', ogg: 'vídeo OGG', avi: 'vídeo AVI', aseprite: 'arquivo do Aseprite', crivo: 'projeto do Crivo', crivojogo: 'jogo do Crivo' };
  return names[info.format] || info.format;
}

function lzw(minSize, data, count) {
  const out = new Uint8Array(count);
  const clear = 1 << minSize;
  const eoi = clear + 1;
  const prefix = new Int16Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4097);
  let size = minSize + 1;
  let mask = (1 << size) - 1;
  let next = eoi + 1;
  let old = -1;
  let first = 0;
  let bits = 0;
  let acc = 0;
  let p = 0;
  let o = 0;
  for (let i = 0; i < clear; i++) {
    prefix[i] = -1;
    suffix[i] = i;
  }
  while (o < count) {
    while (bits < size) {
      if (p >= data.length) return out;
      acc |= data[p++] << bits;
      bits += 8;
    }
    const code = acc & mask;
    acc >>>= size;
    bits -= size;
    if (code === clear) {
      size = minSize + 1;
      mask = (1 << size) - 1;
      next = eoi + 1;
      old = -1;
      continue;
    }
    if (code === eoi) break;
    if (old === -1) {
      if (code >= clear) break;
      out[o++] = code;
      old = code;
      first = code;
      continue;
    }
    let cur = code;
    let sp = 0;
    if (code >= next) {
      stack[sp++] = first;
      cur = old;
    }
    while (cur >= clear && sp < 4096) {
      stack[sp++] = suffix[cur];
      cur = prefix[cur];
    }
    first = suffix[cur];
    stack[sp++] = first;
    while (sp > 0 && o < count) out[o++] = stack[--sp];
    if (next < 4096) {
      prefix[next] = old;
      suffix[next] = first;
      next++;
      if (next > mask && size < 12) {
        size++;
        mask = (1 << size) - 1;
      }
    }
    old = code;
  }
  return out;
}

function palette(b, p, n) {
  const out = new Uint32Array(n);
  for (let i = 0; i < n; i++) out[i] = (0xff000000 | (b[p + i * 3 + 2] << 16) | (b[p + i * 3 + 1] << 8) | b[p + i * 3]) >>> 0;
  return out;
}

export function decodeGIF(input, { maxFrames = MEDIA_LIMITS.frames } = {}) {
  const b = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (b.length < 13 || ascii(b, 0, 3) !== 'GIF') throw new Error('Não é um GIF válido.');
  const width = b[6] | (b[7] << 8);
  const height = b[8] | (b[9] << 8);
  if (!width || !height || width > MEDIA_LIMITS.side || height > MEDIA_LIMITS.side) throw new Error(`O GIF tem ${width}×${height} e o limite é ${MEDIA_LIMITS.side} pixels de lado.`);
  let p = 13;
  let global = null;
  if (b[10] & 0x80) {
    const n = 2 << (b[10] & 7);
    global = palette(b, p, n);
    p += n * 3;
  }
  const canvas = new Uint32Array(width * height);
  const frames = [];
  const budget = Math.max(1, Math.min(maxFrames, Math.floor(MEDIA_LIMITS.pixels / (width * height))));
  let gce = { disposal: 0, delay: 100, transparent: -1 };
  while (p < b.length && frames.length < budget) {
    const block = b[p++];
    if (block === 0x3b) break;
    if (block === 0x21) {
      const label = b[p++];
      if (label === 0xf9 && b[p] >= 4) {
        const packed = b[p + 1];
        gce = { disposal: (packed >> 2) & 7, delay: Math.max(20, (b[p + 2] | (b[p + 3] << 8)) * 10 || 100), transparent: packed & 1 ? b[p + 4] : -1 };
      }
      while (p < b.length && b[p] !== 0) p += b[p] + 1;
      p++;
      continue;
    }
    if (block !== 0x2c) break;
    const left = b[p] | (b[p + 1] << 8);
    const top = b[p + 2] | (b[p + 3] << 8);
    const w = b[p + 4] | (b[p + 5] << 8);
    const h = b[p + 6] | (b[p + 7] << 8);
    const packed = b[p + 8];
    p += 9;
    if (!w || !h || w > MEDIA_LIMITS.side || h > MEDIA_LIMITS.side) throw new Error('O GIF tem um quadro com tamanho inválido.');
    let colors = global;
    if (packed & 0x80) {
      const n = 2 << (packed & 7);
      colors = palette(b, p, n);
      p += n * 3;
    }
    const interlaced = (packed & 0x40) !== 0;
    const minSize = b[p++];
    const chunks = [];
    let total = 0;
    while (p < b.length && b[p] !== 0) {
      const n = b[p];
      chunks.push(b.subarray(p + 1, p + 1 + n));
      total += n;
      p += n + 1;
    }
    p++;
    const data = new Uint8Array(total);
    let o = 0;
    for (const c of chunks) {
      data.set(c, o);
      o += c.length;
    }
    const indices = lzw(Math.max(2, Math.min(11, minSize)), data, w * h);
    const before = gce.disposal === 3 ? canvas.slice() : null;
    const rows = [];
    if (interlaced) {
      for (const [start, step] of [
        [0, 8],
        [4, 8],
        [2, 4],
        [1, 2],
      ]) for (let y = start; y < h; y += step) rows.push(y);
    } else for (let y = 0; y < h; y++) rows.push(y);
    for (let k = 0; k < rows.length; k++) {
      const y = rows[k] + top;
      if (y < 0 || y >= height) continue;
      for (let x = 0; x < w; x++) {
        const tx = x + left;
        if (tx < 0 || tx >= width) continue;
        const idx = indices[k * w + x];
        if (idx === gce.transparent || !colors || idx >= colors.length) continue;
        canvas[y * width + tx] = colors[idx];
      }
    }
    frames.push({ pixels: canvas.slice(), delay: gce.delay });
    if (gce.disposal === 2) {
      for (let y = top; y < Math.min(height, top + h); y++) canvas.fill(0, y * width + left, y * width + Math.min(width, left + w));
    } else if (gce.disposal === 3 && before) canvas.set(before);
    gce = { disposal: 0, delay: 100, transparent: -1 };
  }
  if (!frames.length) throw new Error('O GIF não tem quadros.');
  return { width, height, frames };
}

const R = (c) => c & 255;
const G = (c) => (c >>> 8) & 255;
const B = (c) => (c >>> 16) & 255;
const A = (c) => c >>> 24;
const pack = (r, g, b, a) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;

export function fitSize(w, h, maxW, maxH, upscale = false) {
  const k = Math.min(maxW / w, maxH / h, upscale ? Infinity : 1);
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
}

export function resizeNearest(px, w, h, nw, nh) {
  if (nw === w && nh === h) return px.slice();
  const out = new Uint32Array(nw * nh);
  for (let y = 0; y < nh; y++) {
    const sy = Math.min(h - 1, Math.floor(((y + 0.5) * h) / nh));
    for (let x = 0; x < nw; x++) out[y * nw + x] = px[sy * w + Math.min(w - 1, Math.floor(((x + 0.5) * w) / nw))];
  }
  return out;
}

export function resizeArea(px, w, h, nw, nh) {
  if (nw >= w || nh >= h) return resizeNearest(px, w, h, nw, nh);
  const out = new Uint32Array(nw * nh);
  for (let y = 0; y < nh; y++) {
    const y0 = Math.floor((y * h) / nh);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * h) / nh));
    for (let x = 0; x < nw; x++) {
      const x0 = Math.floor((x * w) / nw);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * w) / nw));
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let n = 0;
      for (let sy = y0; sy < y1; sy++) for (let sx = x0; sx < x1; sx++) {
        const c = px[sy * w + sx];
        const al = A(c);
        r += R(c) * al;
        g += G(c) * al;
        b += B(c) * al;
        a += al;
        n++;
      }
      out[y * nw + x] = a ? pack(Math.round(r / a), Math.round(g / a), Math.round(b / a), a / n >= 128 ? 255 : Math.round(a / n) < 16 ? 0 : Math.round(a / n)) : 0;
    }
  }
  return out;
}

export function cornerColor(px, w, h) {
  const corners = [px[0], px[w - 1], px[(h - 1) * w], px[h * w - 1]];
  const counts = new Map();
  for (const c of corners) counts.set(c, (counts.get(c) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

export function chromaKey(px, key, tolerance = 24) {
  const out = px.slice();
  const t2 = tolerance * tolerance * 3;
  for (let i = 0; i < out.length; i++) {
    const c = out[i];
    if (!A(c)) continue;
    const dr = R(c) - R(key);
    const dg = G(c) - G(key);
    const db = B(c) - B(key);
    if (dr * dr + dg * dg + db * db <= t2) out[i] = 0;
  }
  return out;
}

export function hexToPixel(hex) {
  const n = parseInt(String(hex || '#000000').slice(1), 16);
  return pack((n >> 16) & 255, (n >> 8) & 255, n & 255, 255);
}

export function quantize(frames, maxColors) {
  const counts = new Map();
  for (const f of frames) for (const c of f) if (A(c) >= 128) counts.set(c | 0xff000000, (counts.get(c | 0xff000000) || 0) + 1);
  const colors = [...counts.keys()].map((c) => c >>> 0);
  if (colors.length <= maxColors) return { frames: frames.map((f) => f.map((c) => (A(c) >= 128 ? (c | 0xff000000) >>> 0 : 0))), palette: colors };
  let boxes = [colors];
  while (boxes.length < maxColors) {
    let best = -1;
    let bestRange = -1;
    let bestCh = 0;
    boxes.forEach((box, i) => {
      if (box.length < 2) return;
      for (const [ch, fn] of [
        [0, R],
        [1, G],
        [2, B],
      ]) {
        let lo = 255;
        let hi = 0;
        for (const c of box) {
          const v = fn(c);
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        if (hi - lo > bestRange) {
          bestRange = hi - lo;
          best = i;
          bestCh = ch;
        }
      }
    });
    if (best < 0 || bestRange <= 0) break;
    const fn = [R, G, B][bestCh];
    const box = boxes[best].slice().sort((a, b) => fn(a) - fn(b));
    const mid = Math.floor(box.length / 2);
    boxes.splice(best, 1, box.slice(0, mid), box.slice(mid));
  }
  const pal = boxes.map((box) => {
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (const c of box) {
      const k = counts.get(c) || 1;
      r += R(c) * k;
      g += G(c) * k;
      b += B(c) * k;
      n += k;
    }
    return pack(Math.round(r / n), Math.round(g / n), Math.round(b / n), 255);
  });
  const cache = new Map();
  const nearest = (c) => {
    const hit = cache.get(c);
    if (hit !== undefined) return hit;
    let best = pal[0];
    let bd = Infinity;
    for (const p of pal) {
      const dr = R(c) - R(p);
      const dg = G(c) - G(p);
      const db = B(c) - B(p);
      const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    cache.set(c, best);
    return best;
  };
  return { frames: frames.map((f) => f.map((c) => (A(c) >= 128 ? nearest((c | 0xff000000) >>> 0) : 0))), palette: pal };
}

export function opaqueBox(frames, w, h) {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (const f of frames) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!A(f[y * w + x])) continue;
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return { x: 0, y: 0, w, h };
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

export function cropPixels(px, w, box) {
  const out = new Uint32Array(box.w * box.h);
  for (let y = 0; y < box.h; y++) out.set(px.subarray((box.y + y) * w + box.x, (box.y + y) * w + box.x + box.w), y * box.w);
  return out;
}

export function sliceSheet(px, w, h, fw, fh) {
  const cols = Math.max(1, Math.floor(w / fw));
  const rows = Math.max(1, Math.floor(h / fh));
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(cropPixels(px, w, { x: c * fw, y: r * fh, w: fw, h: fh }));
  return out;
}

export function emptyFrame(px) {
  for (const c of px) if (A(c)) return false;
  return true;
}

export function adaptMedia(source, options = {}) {
  let { width, height } = source;
  let frames = source.frames.map((f) => f.pixels);
  let delays = source.frames.map((f) => f.delay || 100);
  const every = Math.max(1, Math.round(options.every || 1));
  if (every > 1) {
    frames = frames.filter((_, i) => i % every === 0);
    delays = delays.filter((_, i) => i % every === 0).map((d) => d * every);
  }
  if (options.sheet && options.frameW > 0 && options.frameH > 0 && frames.length === 1) {
    const parts = sliceSheet(frames[0], width, height, options.frameW, options.frameH).filter((p) => !emptyFrame(p));
    if (parts.length) {
      frames = parts;
      delays = parts.map(() => options.frameDelay || 100);
      width = options.frameW;
      height = options.frameH;
    }
  }
  if (options.key && options.key !== 'none') {
    const key = options.key === 'auto' ? cornerColor(frames[0], width, height) : hexToPixel(options.key);
    frames = frames.map((f) => chromaKey(f, key, options.tolerance ?? 24));
  }
  if (options.trim) {
    const box = opaqueBox(frames, width, height);
    if (box.w !== width || box.h !== height) {
      frames = frames.map((f) => cropPixels(f, width, box));
      width = box.w;
      height = box.h;
    }
  }
  if (options.maxW || options.maxH) {
    const size = options.exact ? { width: options.maxW, height: options.maxH } : fitSize(width, height, options.maxW || width, options.maxH || height, Boolean(options.upscale));
    if (size.width !== width || size.height !== height) {
      const fn = options.smooth ? resizeArea : resizeNearest;
      frames = frames.map((f) => fn(f, width, height, size.width, size.height));
      width = size.width;
      height = size.height;
    }
  }
  let pal = null;
  if (options.colors && options.colors > 0) {
    const q = quantize(frames, options.colors);
    frames = q.frames;
    pal = q.palette;
  }
  if (frames.length > MEDIA_LIMITS.frames) {
    frames = frames.slice(0, MEDIA_LIMITS.frames);
    delays = delays.slice(0, MEDIA_LIMITS.frames);
  }
  if (width * height * frames.length > MEDIA_LIMITS.pixels) throw new Error('Grande demais: diminua o tamanho, os quadros por segundo ou a duração.');
  const speed = Math.max(0.1, options.speed || 1);
  return { width, height, frames: frames.map((pixels, i) => ({ pixels, delay: Math.max(16, Math.round(delays[i] / speed)) })), palette: pal };
}

export function estimateBytes(result) {
  let runs = 0;
  for (const f of result.frames) {
    let prev = -1;
    for (const c of f.pixels) {
      if (c !== prev) runs++;
      prev = c;
    }
  }
  return Math.round(runs * 6.7);
}
