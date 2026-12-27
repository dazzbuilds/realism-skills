// Bodies for the demo, built from code: rings along a spine, in metres, facing +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const C = (h) => new THREE.Color(h), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k); let r = 0; for (let a = 0; a < 8; a++) { const p = a & 1, q = (a >> 1) & 1, s = a >> 2; r += hash(i + p, j + q, k + s) * (p ? u : 1 - u) * (q ? v : 1 - v) * (s ? w : 1 - w); } return r; }

/** rings: [x, y, z, half width, half height]; paint(point, normal, along) returns a colour. */
export function loft(rings, paint, seg = 14, fine = 4) {
  const curve = new THREE.CatmullRomCurve3(rings.map((r) => new THREE.Vector3(r[0], r[1], r[2])), false, 'centripetal'), n = (rings.length - 1) * fine, P = [], N = [], K = [], I = [];
  const X = new THREE.Vector3(1, 0, 0), t = new THREE.Vector3(), s = new THREE.Vector3(), u = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), m = new THREE.Vector3(), size = (i, k) => { const f = (i / n) * (rings.length - 1), a = Math.min(rings.length - 2, Math.floor(f)), g = f - a, q = (o) => rings[clamp(a + o, 0, rings.length - 1)][k]; return Math.max(0.002, 0.5 * (2 * q(0) + (q(1) - q(-1)) * g + (2 * q(-1) - 5 * q(0) + 4 * q(1) - q(2)) * g * g + (3 * q(0) - q(-1) - 3 * q(1) + q(2)) * g * g * g)); };
  for (let i = 0; i <= n; i++) {
    curve.getPoint(i / n, c); curve.getTangent(i / n, t); s.copy(X).addScaledVector(t, -X.dot(t)); if (s.lengthSq() < 0.01) s.set(0, 0, 1); s.normalize(); u.crossVectors(t, s); const w = size(i, 3), h = size(i, 4);
    for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a); p.copy(c).addScaledVector(s, cs * w).addScaledVector(u, sn * h); m.set(0, 0, 0).addScaledVector(s, cs / w).addScaledVector(u, sn / h).normalize(); P.push(p.x, p.y, p.z); N.push(m.x, m.y, m.z); const k = paint(p, m, i / n); K.push(k.r, k.g, k.b); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
}
const ball = (x, y, z, r, col, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 10, 8).scale(sx, sy, sz).translate(x, y, z); g.deleteAttribute('uv'); const k = C(col), a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(k.r, k.g, k.b); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); return g; };
const fur = (k, p, d = 0.16) => { const f = 1 - d + 2 * d * (0.55 * noise(p.x * 22, p.y * 22, p.z * 9) + 0.45 * noise(p.x * 70, p.y * 70, p.z * 24)); return k.clone().multiplyScalar(f); };

const COATS = {
  deer: (() => { const b = C(0x7d5a3e), d = C(0x46301f), l = C(0xc4ab8c), w = C(0xe9dfcd); return (part) => (p, n, t) => { let k = b.clone(); if (part === 'body') { k.lerp(d, smooth(n.y, 0.1, 0.95) * 0.75).lerp(l, smooth(-n.y, 0.15, 0.7)); if (p.z < -0.52) k.lerp(w, 0.85); } if (part === 'neck') k.lerp(l, smooth(-n.y, 0.2, 0.9) * 0.6); if (part === 'head') { k.lerp(l, smooth(-n.y, 0.1, 0.8)); if (t > 0.9) k = C(0x1d1714); else if (t > 0.72) k.lerp(d, 0.45); } if (part === 'leg') k.lerp(l, 0.18 + 0.25 * t); return fur(k, p); }; })(),
  goat: (() => { const b = C(0xb9ab98), d = C(0x4a3b30); return (part) => (p, n) => { const k = b.clone(); if (part === 'body') k.lerp(d, smooth(n.y, 0.6, 1) * 0.7); if (part === 'leg') k.lerp(d, 0.55); return fur(k, p); }; })(),
  cow: (() => { const w = C(0xe6dfd3), b = C(0x231d1a), pink = C(0xc49a8c); return (part) => (p, n, t) => { let k = w; if (part === 'body' || part === 'neck') k = 0.62 * noise(p.x * 1.6 + p.y * 1.3 + 4, p.y * 1.7 - p.z * 1.1 + 1, p.z * 1.9 + p.y + 3.3) + 0.38 * noise(p.x * 4 - p.z * 2 + 9, p.y * 4 + p.x * 2, p.z * 4 + p.y * 2) > 0.5 ? b : w; if (part === 'head') k = t > 0.84 ? pink : Math.abs(p.x) < 0.035 ? w : b; return fur(k, p, 0.08); }; })(),
  wolf: (() => { const b = C(0x4f4a44), d = C(0x151413), l = C(0x8d8272); return (part) => (p, n, t) => { let k = b.clone(); if (part === 'body' || part === 'neck') k.lerp(d, smooth(n.y, -0.1, 0.75) * 0.85).lerp(l, smooth(-n.y, 0.0, 0.6)); if (part === 'head') { k.lerp(l, smooth(-n.y + Math.abs(n.x) * 0.5, 0.2, 0.9)); if (t > 0.94) k = C(0x151313); } if (part === 'leg') k.lerp(l, 0.35); if (part === 'tail') k.lerp(d, smooth(t, 0.55, 1)); return fur(k, p, 0.24); }; })(),
  fox: (() => { const b = C(0xa2532a), w = C(0xe8ddce), d = C(0x1f1917); return (part) => (p, n, t) => { let k = b.clone(); if (part === 'body' || part === 'neck') k.lerp(d, smooth(n.y, 0.3, 1) * 0.3).lerp(w, smooth(-n.y, 0.15, 0.7)); if (part === 'head') { k.lerp(w, smooth(-n.y, 0.0, 0.6)); if (t > 0.95) k = d; } if (part === 'leg') k.lerp(d, smooth(t, 0.25, 0.7)); if (part === 'tail') k.lerp(w, smooth(t, 0.72, 0.85)); return fur(k, p, 0.2); }; })(),
  rabbit: (() => { const b = C(0x86705a), l = C(0xd8cbb8); return (part) => (p, n, t) => { let k = b.clone().lerp(l, smooth(-n.y, 0.3, 0.9)); if (part === 'tail') k = C(0xf3eee4); if (part === 'head' && t > 0.97) k = C(0x8a5f54); return fur(k, p, 0.24); }; })(),
};

// legs: hip height, front and rear z, half track, upper part, widths at top, knee, foot
const SHAPES = {
  deer: { body: [[-0.64, 0.96, 0.02, 0.02], [-0.58, 0.93, 0.12, 0.14], [-0.4, 0.9, 0.165, 0.2], [-0.1, 0.86, 0.17, 0.19], [0.2, 0.86, 0.165, 0.215], [0.42, 0.91, 0.14, 0.21], [0.56, 0.99, 0.09, 0.15], [0.63, 1.03, 0.03, 0.05]], leg: { y: 0.84, f: 0.38, b: -0.44, x: 0.1, u: 0.4, w: [0.06, 0.1, 0.034, 0.02, 0.026], hoof: 0x1b1613 }, neck: { y: 0.99, z: 0.44, len: 0.55, a: [0.1, 0.16], b: [0.058, 0.075], up: 1.0 }, head: { len: 0.3, w: 0.066, h: 0.082, ear: [0.055, 0.17, 0.75] }, tail: [0.93, -0.6, 0.16, 0.035, 1.1], scale: 1.1 },
  cow: { body: [[-0.98, 1.2, 0.04, 0.06], [-0.92, 1.12, 0.24, 0.26], [-0.6, 1.05, 0.31, 0.34], [-0.1, 0.98, 0.35, 0.39], [0.4, 0.99, 0.31, 0.38], [0.72, 1.02, 0.23, 0.33], [0.9, 1.08, 0.12, 0.2], [0.96, 1.1, 0.03, 0.06]], leg: { y: 0.92, f: 0.6, b: -0.74, x: 0.2, u: 0.44, w: [0.1, 0.17, 0.066, 0.045, 0.062], hoof: 0x2a241f }, neck: { y: 1.12, z: 0.74, len: 0.5, a: [0.16, 0.27], b: [0.11, 0.15], up: 0.35 }, head: { len: 0.5, w: 0.125, h: 0.145, ear: [0.12, 0.2, 1.45], horn: 'cow' }, tail: [1.22, -0.96, 0.85, 0.028, 1.45], scale: 1.0 },
  wolf: { body: [[-0.5, 0.66, 0.02, 0.03], [-0.44, 0.64, 0.09, 0.11], [-0.2, 0.62, 0.115, 0.13], [0.1, 0.61, 0.14, 0.175], [0.3, 0.64, 0.15, 0.205], [0.44, 0.68, 0.12, 0.17], [0.52, 0.7, 0.03, 0.05]], leg: { y: 0.6, f: 0.32, b: -0.36, x: 0.085, u: 0.29, w: [0.05, 0.08, 0.032, 0.022, 0.034], hoof: 0x4a443c }, neck: { y: 0.7, z: 0.36, len: 0.3, a: [0.145, 0.18], b: [0.11, 0.125], up: 0.5 }, head: { len: 0.27, w: 0.082, h: 0.078, ear: [0.05, 0.115, 0.22] }, tail: [0.66, -0.46, 0.44, 0.075, 1.05], scale: 1.25 },
  fox: { body: [[-0.32, 0.36, 0.015, 0.02], [-0.28, 0.35, 0.055, 0.065], [-0.1, 0.34, 0.068, 0.075], [0.1, 0.335, 0.072, 0.088], [0.24, 0.355, 0.066, 0.088], [0.31, 0.38, 0.03, 0.05]], leg: { y: 0.33, f: 0.2, b: -0.23, x: 0.048, u: 0.16, w: [0.028, 0.045, 0.018, 0.013, 0.018], hoof: 0x181412 }, neck: { y: 0.39, z: 0.22, len: 0.17, a: [0.062, 0.08], b: [0.052, 0.056], up: 0.5 }, head: { len: 0.17, w: 0.056, h: 0.048, ear: [0.035, 0.085, 0.2] }, tail: [0.36, -0.29, 0.42, 0.056, 1.2], scale: 1.6 },
  rabbit: { body: [[-0.16, 0.12, 0.01, 0.01], [-0.14, 0.12, 0.05, 0.06], [-0.05, 0.13, 0.068, 0.085], [0.05, 0.12, 0.058, 0.07], [0.12, 0.125, 0.04, 0.05], [0.15, 0.13, 0.012, 0.02]], leg: { y: 0.1, f: 0.08, b: -0.08, x: 0.036, u: 0.05, w: [0.02, 0.04, 0.013, 0.01, 0.014], hoof: 0x6d5b49 }, neck: { y: 0.15, z: 0.1, len: 0.06, a: [0.04, 0.046], b: [0.036, 0.04], up: 0.75 }, head: { len: 0.074, w: 0.034, h: 0.039, round: 1, ear: [0.018, 0.1, 0.12] }, tail: [0.15, -0.15, 0.05, 0.026, 0.3], scale: 2.1 },
};
SHAPES.goat = { ...SHAPES.deer, neck: { ...SHAPES.deer.neck, len: 0.42, up: 0.8 }, head: { ...SHAPES.deer.head, len: 0.27, horn: 'goat', ear: [0.055, 0.13, 1.3] }, scale: 0.85 };

const fibre = (m) => { m.onBeforeCompile = (s) => { // a little light around the edge, as fur has it
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.) * vec3(.55, .5, .42);\n#include <opaque_fragment>'); }; return m; };
export const coat = fibre(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
const mesh = (g, m = coat) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const cache = new Map();

function quadGeometry(name, male) {
  const key = name + male; if (cache.has(key)) return cache.get(key);
  const S = SHAPES[name] || SHAPES.goat, paint = COATS[name] || COATS.goat, { leg: L, neck: N, head: H } = S, out = {};
  out.body = loft(S.body.map(([z, y, w, h]) => [0, y - L.y, z, w, h]), (p, n, t) => paint('body')(p, n, t), name === 'cow' ? 56 : 22, name === 'cow' ? 18 : 6);
  out.neck = loft([[0, 0, -0.16 * N.len, N.a[0] * 0.75, N.a[1] * 0.8], [0, 0, 0, N.a[0], N.a[1]], [0, 0, N.len * 0.5, lerp(N.a[0], N.b[0], 0.6), lerp(N.a[1], N.b[1], 0.6)], [0, 0, N.len, N.b[0], N.b[1]], [0, 0, N.len * 1.08, N.b[0] * 0.5, N.b[1] * 0.5]], paint('neck'), 14);
  const h = H.len, q = H.round || 0, parts = [loft([[0, 0, -0.26 * h, H.w * 0.35, H.h * 0.4], [0, 0.01 * h, -0.12 * h, H.w * 0.9, H.h * 0.95], [0, 0, 0.14 * h, H.w, H.h], [0, -0.06 * h, 0.42 * h, H.w * (0.68 + 0.26 * q), H.h * (0.7 + 0.24 * q)], [0, -0.1 * h, 0.72 * h, H.w * (0.46 + 0.26 * q), H.h * (0.48 + 0.24 * q)], [0, -0.115 * h, 0.94 * h, H.w * (0.4 + 0.06 * q), H.h * (0.4 + 0.06 * q)], [0, -0.12 * h, h, H.w * 0.12, H.h * 0.14]], paint('head'), 14)];
  for (const s of [-1, 1]) {
    parts.push(ball(s * H.w * 0.86, H.h * 0.28, 0.2 * h, H.w * (0.17 + 0.05 * q), 0x0c0908));
    const [x, len, out_] = H.ear, dx = Math.sin(out_) * s, dy = Math.cos(out_), e = paint('neck'), wide = { rabbit: 0.17, cow: 0.24, wolf: 0.36, fox: 0.38 }[name] || 0.22;
    parts.push(loft([[s * x, H.h * 0.7, -0.05 * h, len * 0.08, len * 0.05], [s * x + dx * len * 0.35, H.h * 0.7 + dy * len * 0.35, -0.08 * h, len * wide, len * 0.05], [s * x + dx * len * 0.75, H.h * 0.7 + dy * len * 0.75, -0.1 * h, len * wide * 0.7, len * 0.04], [s * x + dx * len, H.h * 0.7 + dy * len, -0.1 * h, 0.003, 0.003]], (p, n, t) => e(p, n, t).multiplyScalar(0.85), 8, 3));
    const bone = (q, c1 = 0x8a7357) => parts.push(loft(q, () => C(c1), 7, 4));
    if (name === 'deer' && male) { bone([[s * 0.03, 0.07, 0, 0.014, 0.014], [s * 0.09, 0.2, -0.07, 0.012, 0.012], [s * 0.2, 0.36, -0.08, 0.01, 0.01], [s * 0.22, 0.52, 0.02, 0.003, 0.003]]); bone([[s * 0.06, 0.13, -0.03, 0.01, 0.01], [s * 0.08, 0.19, 0.08, 0.007, 0.007], [s * 0.08, 0.25, 0.13, 0.002, 0.002]]); bone([[s * 0.17, 0.32, -0.08, 0.009, 0.009], [s * 0.17, 0.4, 0.02, 0.006, 0.006], [s * 0.15, 0.48, 0.06, 0.002, 0.002]]); bone([[s * 0.2, 0.37, -0.08, 0.008, 0.008], [s * 0.27, 0.46, -0.11, 0.002, 0.002]]); }
    if (H.horn === 'cow') bone([[s * 0.09, 0.12, 0, 0.022, 0.022], [s * 0.19, 0.16, 0.01, 0.017, 0.017], [s * 0.24, 0.25, 0.05, 0.003, 0.003]], 0xcfc4ac);
    if (H.horn === 'goat') bone([[s * 0.03, 0.07, 0, 0.018, 0.022], [s * 0.05, 0.22, -0.06, 0.014, 0.018], [s * 0.09, 0.3, -0.2, 0.004, 0.004]], 0x5b4c3c);
  }
  out.head = mergeGeometries(parts);
  const [ty, tz, tl, tw, ta] = S.tail, tx = Math.cos(ta), td = Math.sin(ta); out.tailAt = [ty - L.y, tz]; const bushy = name === 'wolf' || name === 'fox';
  out.tail = loft([[0, 0, 0.02, tw * 0.5, tw * 0.5], [0, -td * tl * 0.3, -tx * tl * 0.3 - 0.01, tw * (bushy ? 0.9 : 1), tw * (bushy ? 0.9 : 0.8)], [0, -td * tl * 0.7, -tx * tl * 0.7, tw * (name === 'cow' ? 0.8 : 1), tw * (name === 'cow' ? 0.8 : 1)], [0, -td * tl, -tx * tl, tw * (name === 'cow' ? 1.6 : 0.3), tw * (name === 'cow' ? 1.6 : 0.3)]], name === 'cow' ? (p, n, t) => C(t > 0.8 ? 0x1c1714 : 0xd9d0c2) : paint('tail'), 10);
  const l = L.y - L.u, W = L.w, hock = (back) => (back ? -0.13 * L.y : 0), leg = (back) => ({ u: loft([[0, 0.1 * L.y, 0, W[0] * 0.7, W[1] * 0.8], [0, 0, 0, W[0], W[1] * (back ? 1.2 : 0.85)], [0, -L.u * 0.5, back ? 0.07 * L.y : 0, W[0] * 0.72, W[1] * (back ? 0.72 : 0.55)], [0, -L.u, hock(back), W[2], W[2] * 1.2], [0, -L.u * 1.04, hock(back), W[2] * 0.6, W[2] * 0.6]], (p, n, t) => paint('leg')(p, n, t * 0.4), 10), l: mergeGeometries([loft([[0, 0.02 * L.y, 0, W[2] * 0.7, W[2] * 0.8], [0, 0, 0, W[2], W[2] * 1.15], [0, -l * 0.5, back ? 0.03 * L.y : 0, W[3], W[3] * 1.15], [0, -l * 0.86, back ? 0.06 * L.y : 0, W[3] * 1.1, W[3] * 1.2]], (p, n, t) => paint('leg')(p, n, 0.4 + t * 0.6), 9), loft([[0, -l * 0.84, 0, W[3] * 1.05, W[3] * 1.15], [0, -l * 0.94, W[4] * 0.3, W[4], W[4] * 1.25], [0, -l, W[4] * 0.4, W[4] * 1.05, W[4] * 1.4], [0, -l, W[4] * 0.4, 0.002, 0.002]].map((q) => { q[2] += back ? 0.06 * L.y : 0; return q; }), () => C(L.hoof), 9, 3)]) });
  out.f = leg(false); out.b = leg(true); cache.set(key, out); return out;
}

/** A body with joints. `move(a, dt, time)` reads the animal of the engine and moves them. */
export function quadruped(name, male = false, kind) {
  const known = SHAPES[name], S = known || SHAPES.goat, G = quadGeometry(known ? name : 'goat', male), root = new THREE.Group(), B = new THREE.Group(), L = S.leg, N = S.neck; root.add(B);
  const scale = S.scale * (known ? 1 : Math.cbrt((kind?.mass || 50) / 50) / 0.85 * 0.95); root.scale.setScalar(scale); B.position.y = L.y; B.add(mesh(G.body));
  const neck = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(); neck.position.set(0, N.y - L.y, N.z); head.position.z = N.len * 0.98; neck.add(mesh(G.neck), head); head.add(mesh(G.head)); tail.position.set(0, ...G.tailAt); tail.add(mesh(G.tail)); B.add(neck, tail); neck.rotation.order = 'YXZ'; head.rotation.order = 'YXZ';
  const legs = [[1, 1, 0.25], [-1, 1, 0.75], [1, 0, 0], [-1, 0, 0.5]].map(([s, front, walk], i) => { const u = new THREE.Group(), l = new THREE.Group(), g = front ? G.f : G.b; u.position.set(s * L.x, 0, front ? L.f : L.b); l.position.set(0, -L.u, front ? 0 : -0.13 * L.y); u.add(mesh(g.u), l); l.add(mesh(g.l)); B.add(u); return { u, l, front, walk, run: [0.55, 0.65, 0, 0.12][i] }; });
  const down = Math.asin(clamp((N.y - S.head.len * 0.75) / N.len, -1, 1)) || 1.1, st = { pitch: -N.up, yaw: 0, lie: 0, run: 0, phase: Math.random() * 6, dead: 0, nod: 0, turn: 0, last: null }, hop = name === 'rabbit', R = L.y * scale;
  function move(a, dt, time) {
    const k = (r) => 1 - Math.exp(-dt * r), fast = smooth(a.speed, a.kind.walk * 1.9, a.kind.walk * 3.2), graze = a.doing === 'eat' && a.speed < a.kind.walk, sip = a.doing === 'drink', watch = a.doing === 'watch' || a.doing === 'flee', creep = a.doing === 'stalk', rest = a.doing === 'rest' && a.speed < 0.1 && time - (st.restAt ??= time) > 1.5; if (a.doing !== 'rest') st.restAt = undefined;
    st.run += (fast - st.run) * k(5); st.lie += ((rest ? 1 : 0) - st.lie) * k(1.6); st.dead += ((a.alive ? 0 : 1) - st.dead) * k(3);
    // the stride fits the speed, so feet do not slide
    const swing = lerp(clamp(0.2 + a.speed * 0.13 / R, 0, 0.46), 0.72, st.run), duty = lerp(0.62, 0.34, st.run), stride = (2 * R * Math.sin(swing)) / duty; st.phase += (a.speed * dt) / Math.max(0.05, stride); const still = smooth(a.speed, 0.03, 0.25);
    for (const g of legs) {
      let f = (st.phase + lerp(g.walk, g.run, st.run)) % 1, ang, bend = 0; if (hop) f = (st.phase + (g.front ? 0.5 : 0)) % 1;
      if (f < duty) ang = lerp(swing, -swing, f / duty); else { const q = (f - duty) / (1 - duty); ang = lerp(-swing, swing, q * q * (3 - 2 * q)); bend = Math.sin(q * Math.PI) * lerp(0.75, 1.35, st.run); }
      ang *= still; bend *= still; const rear = g.front ? 0 : 0.02;
      g.u.rotation.x = lerp(-ang - (g.front ? bend * 0.35 : -bend * 0.1) - rear, g.front ? -1.0 : -1.35, st.lie); g.l.rotation.x = lerp((g.front ? bend : bend * 1.05) + rear * 1.5, g.front ? 2.25 : 2.3, st.lie);
    }
    const beat = st.phase * Math.PI * 2, r = st.run * still; B.position.y = L.y * (1 - st.lie * 0.62) + (hop ? Math.abs(Math.sin(beat / 2)) * 0.16 * still : (0.012 * still + 0.05 * r) * L.y * 1.6 * Math.sin(hop ? beat : beat * (r > 0.5 ? 1 : 2))) - (creep ? 0.13 * L.y : 0);
    B.rotation.x = Math.sin(beat + 0.9) * (0.1 * r + (hop ? 0.22 * still : 0)) + (graze || sip ? 0.05 : 0); B.rotation.z = st.dead * 1.5; if (st.dead > 0.01) B.position.y = lerp(B.position.y, L.y * 0.24, st.dead);
    const want = !a.alive ? 0.1 : graze ? down : sip ? down * 0.92 : rest ? -N.up * 0.75 : creep || a.doing === 'rush' ? -0.02 : watch ? -N.up * 1.12 : r > 0.5 ? -N.up * 0.62 : -N.up * 0.85;
    st.pitch += (want - st.pitch) * k(watch ? 7 : 2.6); st.nod += dt; neck.rotation.x = st.pitch + (graze ? Math.sin(st.nod * 2.3 + a.id) * 0.05 : 0) + Math.sin(beat * (r > 0.5 ? 1 : 2)) * 0.035 * still;
    let yaw = 0; if (a.doing === 'watch' && a.goal) { yaw = Math.atan2(a.goal.x - a.x, a.goal.z - a.z) - a.heading; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); } else if (!graze && a.speed < 0.2 && a.alive) yaw = Math.sin(time * 0.31 + a.id * 2.1) * 0.5; else if (graze) yaw = Math.sin(time * 0.5 + a.id) * 0.25;
    st.yaw += (clamp(yaw, -1.3, 1.3) - st.yaw) * k(4); neck.rotation.y = st.yaw * 0.6; head.rotation.y = st.yaw * 0.4; head.rotation.x = -st.pitch * (graze || sip ? 0.25 : 0.95) + (graze || sip ? 0.1 : 0.22);
    let dh = a.heading - (st.last ?? a.heading); st.last = a.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); st.turn += ((dt > 0 ? dh / dt : 0) - st.turn) * k(4); B.rotation.y = 0; root.rotation.z = -clamp(st.turn * a.speed * 0.012, -0.22, 0.22);
    tail.rotation.x = (watch && name === 'deer' ? -1.5 : 0) - r * 0.6 + st.lie * 0.2; tail.rotation.y = Math.sin(time * (name === 'cow' ? 1.7 : 2.4) + a.id * 1.7) * (name === 'cow' ? 0.35 : 0.18);
  }
  return { root, move, height: (N.y + N.len * Math.sin(N.up)) * scale };
}

export function bird() {
  const root = new THREE.Group(), B = new THREE.Group(), k = 1.9, dark = C(0x14161c), white = C(0xf0ede6), blue = C(0x1f3a5c); root.add(B); root.scale.setScalar(k); B.position.y = 0.13;
  B.add(mesh(mergeGeometries([loft([[0, 0.0, -0.34, 0.012, 0.004], [0, 0.005, -0.12, 0.022, 0.014], [0, 0, -0.06, 0.045, 0.045], [0, 0.005, 0.03, 0.058, 0.06], [0, 0.04, 0.1, 0.042, 0.045], [0, 0.07, 0.135, 0.034, 0.034], [0, 0.072, 0.165, 0.014, 0.014], [0, 0.065, 0.215, 0.003, 0.004]], (p, n, t) => (p.z < 0.07 && p.z > -0.08 && n.y < 0.05 ? white : t < 0.3 ? blue : dark).clone(), 12), ball(0.026, 0.082, 0.143, 0.006, 0x050505), ball(-0.026, 0.082, 0.143, 0.006, 0x050505)])));
  const wing = (s) => { const w = new THREE.Group(); w.position.set(s * 0.045, 0.03, 0.02); const g = loft([[0, 0, 0, 0.055, 0.008], [s * 0.12, 0.01, -0.01, 0.062, 0.006], [s * 0.24, 0, -0.045, 0.05, 0.004], [s * 0.31, 0, -0.09, 0.006, 0.003]], (p) => (Math.abs(p.x) < 0.1 ? white : dark).clone(), 8, 3); w.add(mesh(g)); B.add(w); return w; }, l = wing(-1), r = wing(1);
  const legs = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.02, -0.04, 0); g.add(mesh(loft([[0, 0, 0, 0.006, 0.006], [0, -0.05, 0.004, 0.004, 0.004], [0, -0.088, -0.002, 0.004, 0.004], [0, -0.09, 0.03, 0.004, 0.002]], () => C(0x2a2522), 6, 2))); B.add(g); return g; });
  let open = 0, t = Math.random() * 9, peck = 0;
  return { root, height: 0.5, move(a, dt, time) { const air = a.up > 0.06 || a.doing === 'flee'; open += ((air ? 1 : 0) - open) * (1 - Math.exp(-dt * 12)); t += dt * (a.doing === 'land' ? 14 : 26); const f = Math.sin(t) * 0.85 * open; l.rotation.set(0, lerp(-1.35, 0, open), -f + lerp(0.5, 0, open)); r.rotation.set(0, lerp(1.35, 0, open), f - lerp(0.5, 0, open)); for (const g of legs) g.rotation.x = open * 1.4;
    const hop = a.speed > 0.1 && !air ? Math.abs(Math.sin(time * 9 + a.id)) * 0.03 : 0; peck += ((a.doing === 'eat' && Math.sin(time * 1.3 + a.id * 2) > 0.1 ? 0.75 + 0.35 * Math.sin(time * 11) : a.doing === 'drink' ? 0.8 : 0) - peck) * (1 - Math.exp(-dt * 14)); B.rotation.x = peck - 0.15 * (1 - open); B.position.y = 0.13 + hop; B.rotation.z = a.alive ? 0 : 1.6; } };
}

export function person() {
  const root = new THREE.Group(), B = new THREE.Group(); root.add(B); B.position.y = 0.92; const jacket = C(0xa63a24), trousers = C(0x3a3d3f), skin = C(0xb98263), cloth = (k) => (p) => fur(k, p, 0.07);
  B.add(mesh(mergeGeometries([loft([[0, -0.1, 0, 0.13, 0.1], [0, 0.0, 0, 0.165, 0.115], [0, 0.22, 0.005, 0.165, 0.115], [0, 0.42, 0.01, 0.2, 0.12], [0, 0.52, 0, 0.13, 0.085], [0, 0.56, 0, 0.055, 0.055]], cloth(jacket), 16), loft([[0, 0.52, 0, 0.05, 0.055], [0, 0.6, 0.01, 0.052, 0.056], [0, 0.66, 0.015, 0.072, 0.085], [0, 0.75, 0.01, 0.078, 0.095], [0, 0.83, 0, 0.05, 0.06], [0, 0.85, 0, 0.005, 0.005]], (p) => (p.y > 0.74 || p.z < -0.03 ? C(0x2c3f36) : skin).clone(), 14), loft([[0, 0.02, -0.15, 0.05, 0.03], [0, 0.06, -0.19, 0.13, 0.09], [0, 0.26, -0.2, 0.14, 0.1], [0, 0.44, -0.17, 0.12, 0.07], [0, 0.48, -0.15, 0.02, 0.02]], cloth(C(0x54603a)), 12)])));
  const limb = (x, y, u, l, w, c1, end) => { const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, y, 0); b.position.y = -u; a.add(mesh(loft([[0, 0.04, 0, w * 0.8, w * 0.8], [0, 0, 0, w, w], [0, -u, 0, w * 0.72, w * 0.76]], cloth(c1), 10)), b); b.add(mesh(mergeGeometries([loft([[0, 0.02, 0, w * 0.7, w * 0.74], [0, -l * 0.9, 0, w * 0.55, w * 0.6]], cloth(c1), 10), end(l)]))); B.add(a); return [a, b]; };
  const boot = (l) => loft([[0, -l * 0.86, -0.01, 0.045, 0.05], [0, -l * 0.95, 0.0, 0.05, 0.06], [0, -l * 0.97, 0.11, 0.045, 0.035], [0, -l, 0.17, 0.02, 0.01]], () => C(0x3b2a1e), 10), hand = (l) => ball(0, -l * 1.0, 0.005, 0.042, 0xb98263, 0.7, 1.15, 0.9);
  const L = [limb(-0.085, -0.04, 0.42, 0.46, 0.082, trousers, boot), limb(0.085, -0.04, 0.42, 0.46, 0.082, trousers, boot)], A = [limb(-0.225, 0.44, 0.29, 0.26, 0.052, jacket, hand), limb(0.225, 0.44, 0.29, 0.26, 0.052, jacket, hand)]; let phase = 0, s = 0;
  return { root, height: 1.85, move(a, dt) { s += (a.speed - s) * (1 - Math.exp(-dt * 8)); const go = smooth(s, 0.05, 0.6), run = smooth(s, 2.2, 4), A0 = lerp(0.42, 0.85, run) * go; phase += (s * dt) / lerp(1.45, 2.5, run); for (const i of [0, 1]) { const f = (phase + i * 0.5) * Math.PI * 2, c = Math.cos(f); L[i][0].rotation.x = -c * A0; L[i][1].rotation.x = Math.max(0, Math.sin(f - 0.4 + Math.PI)) * lerp(0.9, 1.7, run) * go + 0.05; A[i][0].rotation.x = c * A0 * 0.8; A[i][0].rotation.z = i ? 0.09 : -0.09; A[i][1].rotation.x = -lerp(0.15, 1.5, run) * go - 0.1; } B.position.y = 0.92 + Math.cos(phase * Math.PI * 4) * 0.02 * go; B.rotation.x = 0.04 * go + run * 0.12; } };
}
