export function retroFilter() {
  const NES = [
    0x7c7c7c, 0x0000fc, 0x0000bc, 0x4428bc, 0x940084, 0xa80020, 0xa81000, 0x881400, 0x503000, 0x007800, 0x006800, 0x005800, 0x004058, 0x000000,
    0xbcbcbc, 0x0078f8, 0x0058f8, 0x6844fc, 0xd800cc, 0xe40058, 0xf83800, 0xe45c10, 0xac7c00, 0x00b800, 0x00a800, 0x00a844, 0x008888,
    0xf8f8f8, 0x3cbcfc, 0x6888fc, 0x9878f8, 0xf878f8, 0xf85898, 0xf87858, 0xfca044, 0xf8b800, 0xb8f818, 0x58d854, 0x58f898, 0x00e8d8, 0x787878,
    0xfcfcfc, 0xa4e4fc, 0xb8b8f8, 0xd8b8f8, 0xf8b8f8, 0xf8a4c0, 0xf0d0b0, 0xfce0a8, 0xf8d878, 0xd8f878, 0xb8f8b8, 0xb8f8d8, 0x00fcfc, 0xf8d8f8,
  ];
  const PROFILES = {
    8: { name: '8 bits', console: 'NES', colors: NES.length, block: 2, smooth: false },
    16: { name: '16 bits', console: 'SNES', colors: 32768, block: 1, smooth: false },
    32: { name: '32 bits', console: 'PlayStation', colors: 32768, block: 1, smooth: false, dither: true },
    64: { name: '64 bits', console: 'Nintendo 64', colors: 16777216, block: 1, smooth: true },
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const FIVE = new Uint8Array(256);
  for (let v = 0; v < 256; v++) FIVE[v] = (v & 0xf8) | (v >> 5);
  let nesLut = null;

  const pack = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;

  function nearestNes(r, g, b) {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < NES.length; i++) {
      const c = NES[i];
      const cr = (c >> 16) & 255;
      const cg = (c >> 8) & 255;
      const cb = c & 255;
      const mean = (r + cr) / 2;
      const dr = r - cr;
      const dg = g - cg;
      const db = b - cb;
      const d = (2 + mean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - mean) / 256) * db * db;
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return pack((best >> 16) & 255, (best >> 8) & 255, best & 255);
  }

  function lut() {
    if (nesLut) return nesLut;
    nesLut = new Uint32Array(32768);
    for (let i = 0; i < 32768; i++) {
      const r = (((i >> 10) & 31) * 255) / 31;
      const g = (((i >> 5) & 31) * 255) / 31;
      const b = ((i & 31) * 255) / 31;
      nesLut[i] = nearestNes(Math.round(r), Math.round(g), Math.round(b));
    }
    return nesLut;
  }

  function toNes(c) {
    return lut()[(((c & 255) >> 3) << 10) | ((((c >> 8) & 255) >> 3) << 5) | (((c >> 16) & 255) >> 3)];
  }

  function process(px, W, H, bits) {
    if (bits === 8) {
      const L = lut();
      for (let y = 0; y < H; y += 2) {
        for (let x = 0; x < W; x += 2) {
          const c = px[y * W + x];
          const v = L[(((c & 255) >> 3) << 10) | ((((c >> 8) & 255) >> 3) << 5) | (((c >> 16) & 255) >> 3)];
          px[y * W + x] = v;
          if (x + 1 < W) px[y * W + x + 1] = v;
          if (y + 1 < H) {
            px[(y + 1) * W + x] = v;
            if (x + 1 < W) px[(y + 1) * W + x + 1] = v;
          }
        }
      }
    } else if (bits === 16) {
      for (let i = 0; i < px.length; i++) {
        const c = px[i];
        px[i] = pack(FIVE[c & 255], FIVE[(c >> 8) & 255], FIVE[(c >> 16) & 255]);
      }
    } else if (bits === 32) {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const c = px[i];
          const d = (BAYER[((y & 3) << 2) | (x & 3)] >> 1) - 4;
          const r = Math.max(0, Math.min(255, (c & 255) + d));
          const g = Math.max(0, Math.min(255, ((c >> 8) & 255) + d));
          const b = Math.max(0, Math.min(255, ((c >> 16) & 255) + d));
          px[i] = pack(FIVE[r], FIVE[g], FIVE[b]);
        }
      }
    } else if (bits === 64) {
      const src = px.slice();
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const c = src[i];
          const a = x + 1 < W ? src[i + 1] : c;
          const b = y + 1 < H ? src[i + W] : c;
          const r = ((c & 255) * 2 + (a & 255) + (b & 255) + 2) >> 2;
          const g = ((((c >> 8) & 255) * 2 + ((a >> 8) & 255) + ((b >> 8) & 255) + 2) >> 2) & 255;
          const bl = ((((c >> 16) & 255) * 2 + ((a >> 16) & 255) + ((b >> 16) & 255) + 2) >> 2) & 255;
          px[i] = pack(r, g, bl);
        }
      }
    }
    return px;
  }

  function apply(ctx, bits, crisp = false) {
    const canvas = ctx.canvas;
    const smooth = Boolean(PROFILES[bits]?.smooth) && !crisp;
    const want = smooth ? 'auto' : '';
    if (canvas.style && canvas.style.imageRendering !== want) canvas.style.imageRendering = want;
    if (!PROFILES[bits]) return false;
    const W = canvas.width;
    const H = canvas.height;
    const img = ctx.getImageData(0, 0, W, H);
    process(new Uint32Array(img.data.buffer), W, H, bits);
    ctx.putImageData(img, 0, 0);
    return true;
  }

  function bitsFor(data, scene) {
    const own = scene?.iso?.bits ?? scene?.rpg?.bits;
    const v = own === null || own === undefined ? data?.bits : own;
    return PROFILES[v] ? v : 0;
  }

  const WOBBLE = {
    1: { name: 'Leve', cell: 32, jitter: 0.5, sway: 0.004, zoom: 0.008, fps: 10 },
    2: { name: 'Médio', cell: 24, jitter: 1.1, sway: 0.008, zoom: 0.012, fps: 12 },
    3: { name: 'Forte', cell: 16, jitter: 2, sway: 0.014, zoom: 0.018, fps: 15 },
  };
  const camera = { x: null, y: null, motion: 0 };
  let buffer = null;

  function hash(i, j, k) {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (((h ^ (h >>> 16)) >>> 0) % 2001) / 1000 - 1;
  }

  function wobbleFor(data, scene) {
    const own = scene?.wobble;
    const v = own === null || own === undefined || own === '' ? data?.wobble : own;
    return WOBBLE[v] ? Number(v) : 0;
  }

  function mesh(W, H, level, state) {
    const p = WOBBLE[level];
    if (!p) return null;
    const z = Math.max(1, state.z || 1);
    const size = p.cell * z;
    const px = (state.camX || 0) * z;
    const py = (state.camY || 0) * z;
    const gx = Math.floor(px / size);
    const gy = Math.floor(py / size);
    const ox = gx * size - px - size;
    const oy = gy * size - py - size;
    const cols = Math.ceil((W - ox) / size) + 1;
    const rows = Math.ceil((H - oy) / size) + 1;
    const t = state.t || 0;
    const frame = Math.floor(t * p.fps);
    const motion = Math.min(1.5, state.motion || 0);
    const amp = p.jitter * z * (0.35 + motion);
    const angle = p.sway * (Math.sin(t * 0.7) + motion * 0.6 * Math.sin(t * 2.3));
    const scale = 1 + p.zoom * (1 + Math.sin(t * 0.53)) * 0.5 + p.zoom * motion * 0.25;
    const cos = Math.cos(angle) * scale;
    const sin = Math.sin(angle) * scale;
    const cx = W / 2;
    const cy = H / 2;
    const src = new Float32Array(cols * rows * 2);
    const dst = new Float32Array(cols * rows * 2);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = (j * cols + i) * 2;
        const sx = ox + i * size;
        const sy = oy + j * size;
        src[k] = sx;
        src[k + 1] = sy;
        const wx = sx + hash(gx + i, gy + j, frame) * amp - cx;
        const wy = sy + hash(gy + j, gx + i, frame + 7) * amp - cy;
        dst[k] = Math.round((cx + wx * cos - wy * sin) / z) * z;
        dst[k + 1] = Math.round((cy + wx * sin + wy * cos) / z) * z;
      }
    }
    return { cols, rows, size, src, dst };
  }

  function affine(s, d) {
    const [x0, y0, x1, y1, x2, y2] = s;
    const [u0, v0, u1, v1, u2, v2] = d;
    const den = x0 * (y1 - y2) + x1 * (y2 - y0) + x2 * (y0 - y1);
    if (!den) return null;
    return [
      (u0 * (y1 - y2) + u1 * (y2 - y0) + u2 * (y0 - y1)) / den,
      (v0 * (y1 - y2) + v1 * (y2 - y0) + v2 * (y0 - y1)) / den,
      (u0 * (x2 - x1) + u1 * (x0 - x2) + u2 * (x1 - x0)) / den,
      (v0 * (x2 - x1) + v1 * (x0 - x2) + v2 * (x1 - x0)) / den,
      (u0 * (x1 * y2 - x2 * y1) + u1 * (x2 * y0 - x0 * y2) + u2 * (x0 * y1 - x1 * y0)) / den,
      (v0 * (x1 * y2 - x2 * y1) + v1 * (x2 * y0 - x0 * y2) + v2 * (x0 * y1 - x1 * y0)) / den,
    ];
  }

  function track(state) {
    const x = state.camX || 0;
    const y = state.camY || 0;
    const speed = camera.x === null ? 0 : Math.hypot(x - camera.x, y - camera.y);
    camera.x = x;
    camera.y = y;
    camera.motion += (Math.min(4, speed) / 2 - camera.motion) * 0.15;
    return camera.motion;
  }

  function triangle(ctx, img, s, d, W, H) {
    const m = affine(s, d);
    if (!m) return;
    const mx = (s[0] + s[2] + s[4]) / 3;
    const my = (s[1] + s[3] + s[5]) / 3;
    const grow = (i) => [s[i] + Math.sign(s[i] - mx) * 0.75, s[i + 1] + Math.sign(s[i + 1] - my) * 0.75];
    const a = grow(0);
    const b = grow(2);
    const c = grow(4);
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])) - 1);
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])) - 1);
    const x1 = Math.min(W, Math.ceil(Math.max(a[0], b[0], c[0])) + 1);
    const y1 = Math.min(H, Math.ceil(Math.max(a[1], b[1], c[1])) + 1);
    if (x1 <= x0 || y1 <= y0) return;
    ctx.save();
    ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(img, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    ctx.restore();
  }

  function wobble(ctx, level, state = {}) {
    const motion = track(state);
    if (!WOBBLE[level]) return false;
    const canvas = ctx.canvas;
    const W = canvas.width;
    const H = canvas.height;
    if (!buffer) buffer = canvas.ownerDocument?.createElement ? canvas.ownerDocument.createElement('canvas') : null;
    if (!buffer) return false;
    if (buffer.width !== W || buffer.height !== H) {
      buffer.width = W;
      buffer.height = H;
    }
    const bctx = buffer.getContext('2d');
    bctx.imageSmoothingEnabled = false;
    bctx.clearRect(0, 0, W, H);
    bctx.drawImage(canvas, 0, 0);
    const m = mesh(W, H, level, { ...state, motion });
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const at = (i, j) => (j * m.cols + i) * 2;
    for (let j = 0; j < m.rows - 1; j++) {
      for (let i = 0; i < m.cols - 1; i++) {
        const p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        const sq = p.flatMap((k) => [m.src[k], m.src[k + 1]]);
        const dq = p.flatMap((k) => [m.dst[k], m.dst[k + 1]]);
        if (sq[2] < 0 || sq[0] > W || sq[5] < 0 || sq[1] > H) continue;
        triangle(ctx, buffer, [sq[0], sq[1], sq[2], sq[3], sq[4], sq[5]], [dq[0], dq[1], dq[2], dq[3], dq[4], dq[5]], W, H);
        triangle(ctx, buffer, [sq[0], sq[1], sq[4], sq[5], sq[6], sq[7]], [dq[0], dq[1], dq[4], dq[5], dq[6], dq[7]], W, H);
      }
    }
    ctx.restore();
    return true;
  }

  return { PROFILES, NES, WOBBLE, process, apply, bitsFor, toNes, wobble, wobbleFor, mesh, affine };
}
