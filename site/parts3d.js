// The two things every model on this page is made with: a rounded block, and the soft studio light it stands in.
// three.js (vendor/three, MIT) is passed in as T, so this file loads nothing itself.
import { slabHull } from './frame3d.js?v=20261223a';

// A rounded block w wide, d deep and h tall, standing on y = 0, with corners of radius r and an edge softened by b.
// Built point by point instead of extruded: the outline has no doubled points (an extruded one ended a hair away from
// where it began, and its bevel turned that hair into a chipped corner), and every point carries its true direction,
// so light rolls over the edges instead of stepping across flat strips. About 500 points; the extrusion had 3,000.
export function slab(T, w, d, h, r, b = Math.min(0.03, h / 3), seg = 9, bev = 4) {
  r = Math.max(0.001, Math.min(r, w / 2 - 0.001, d / 2 - 0.001));
  const ring = []; // one lap of the outline: where each corner's centre is, and which way the point faces from it
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], q) => {
    for (let i = 0; i <= seg; i++) { const a = (q + i / seg) * (Math.PI / 2); ring.push([sx * (w / 2 - r), sz * (d / 2 - r), Math.cos(a), Math.sin(a)]); }
  });
  const side = []; // one trip from the underside to the top: how far out, how high, and the direction faced
  for (let i = 0; i <= bev; i++) { const a = (i / bev) * (Math.PI / 2); side.push([b * Math.sin(a), b - b * Math.cos(a), Math.sin(a), -Math.cos(a)]); }
  for (let i = 0; i <= bev; i++) { const a = (i / bev) * (Math.PI / 2); side.push([b * Math.cos(a), h - b + b * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const n = ring.length, pos = [], nor = [], uv = [], idx = [];
  const put = (x, y, z, nx, ny, nz) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(x / w + 0.5, z / d + 0.5); };
  for (const [o, y, out, up] of side) for (const [cx, cz, c, s] of ring) put(cx + (r + o) * c, y, cz + (r + o) * s, out * c, up, out * s);
  for (let j = 0; j < side.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, e = j * n + ((i + 1) % n);
    idx.push(a, a + n, e, e, a + n, e + n);
  }
  const low = pos.length / 3; put(0, 0, 0, 0, -1, 0); put(0, h, 0, 0, 1, 0);
  const top = (side.length - 1) * n;
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; idx.push(low, i, k, low + 1, top + k, top + i); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return slabHull(g, w, d, h, r, b);
}

// The same outline as a flat shape, for a block that needs holes cut through it.
export function outline(T, w, d, r) {
  const pts = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], q) => {
    for (let i = 0; i <= 14; i++) { const a = (q + i / 14) * (Math.PI / 2); pts.push(new T.Vector2(sx * (w / 2 - r) + r * Math.cos(a), sz * (d / 2 - r) + r * Math.sin(a))); }
  });
  return new T.Shape(pts);
}

// The studio: a big soft box overhead, a tall strip to the left, a low wide fill in front and a cool one behind,
// painted straight on to a small picture of the room. It is only ever seen as reflections. Painting it takes under a
// millisecond; filming a room built of real panels, as before, was the longest single pause in opening the home server.
export function studio(T, renderer, strength = 1) {
  const W = 256, H = 128, px = new Float32Array(W * H * 4);
  // [direction it is in, how wide, how tall (radians), softness, colour]
  const boxes = [
    [-0.5, 1.05, 0.5, 0.2, 0.3, [2.3, 2.55, 2.9]],
    [-2.0, 0.35, 0.22, 0.62, 0.12, [2.4, 3.1, 3.6]],
    [0.75, 0.15, 0.7, 0.16, 0.18, [1.0, 1.12, 1.3]],
    [2.6, 0.3, 0.5, 0.4, 0.2, [0.7, 1.0, 1.7]],
  ];
  const edge = (x, s) => { const t = Math.min(1, Math.max(0, (s - x) / s)); return t * t * (3 - 2 * t); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const az = ((i + 0.5) / W) * Math.PI * 2 - Math.PI, el = ((j + 0.5) / H - 0.5) * Math.PI, k = (j * W + i) * 4;
    const sky = 0.5 + 0.5 * Math.sin(el), c = [0.02 + 0.05 * sky, 0.028 + 0.066 * sky, 0.04 + 0.095 * sky];
    for (const [a, e, wide, tall, soft, col] of boxes) {
      let da = Math.abs(az - a); if (da > Math.PI) da = Math.PI * 2 - da;
      const v = edge(Math.max(0, da * Math.max(0.35, Math.cos(el)) - wide), soft) * edge(Math.max(0, Math.abs(el - e) - tall), soft);
      for (let m = 0; m < 3; m++) c[m] += col[m] * v;
    }
    px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2]; px[k + 3] = 1;
  }
  const tex = new T.DataTexture(px, W, H, T.RGBAFormat, T.FloatType);
  tex.mapping = T.EquirectangularReflectionMapping; tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  const p = new T.PMREMGenerator(renderer), env = p.fromEquirectangular(tex).texture;
  tex.dispose(); p.dispose();
  return { env, strength };
}

// A blink: how open the eyes are at time t, from 1 to 0.08 and back in about a sixth of a second, every few seconds.
// Now and then it is a double one. off keeps two characters from blinking together.
export function blink(t, off = 0) {
  const u = (t + off * 1.7) % 4.3, v = Math.min(Math.abs(u - 3.1), (Math.floor((t + off * 1.7) / 4.3) % 3 === 1) ? Math.abs(u - 3.42) : 9) / 0.085;
  return v >= 1 ? 1 : 0.08 + 0.92 * v * v * (3 - 2 * v);
}
