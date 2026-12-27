// Is it alive, or only random? Runs many mornings without pictures and counts what happened.
import { createWorld, random } from './living.js';

export function morning(seed, { minutes = 20, build, visitor = [0, 0] } = {}) {
  const r = random(seed * 7919), at = (d) => { const a = r() * Math.PI * 2, l = d * (0.35 + 0.65 * r()); return { x: Math.sin(a) * l, z: Math.cos(a) * l }; };
  const w = build ? build(seed) : createWorld({ seed, tick: 1 / 8, thinkEvery: 0.5, wind: [Math.sin(seed) * 3, Math.cos(seed) * 3], water: [{ x: 15, z: 35, r: 10 }], cover: [{ x: -30, z: 10, r: 8 }, { x: 40, z: -25, r: 9 }], size: 180 });
  if (!build) { const h = at(60), c = at(80); for (let i = 0; i < 6; i++) w.add('deer', { x: h.x + r() * 16, z: h.z + r() * 16 }); for (let i = 0; i < 4; i++) w.add('cow', { x: c.x + r() * 14, z: c.z + r() * 14 }); for (let i = 0; i < 5; i++) w.add('rabbit', at(50)); for (let i = 0; i < 7; i++) w.add('bird', at(40)); w.add('fox', at(110)); w.add('wolf', at(170)); }
  let quiet = 0, longest = 0, switches = 0; const last = new Map();
  for (let t = 0; t < minutes * 60; t += 0.5) {
    w.step(0.5); // near enough and moving: something to look at
    const life = w.animals.some((a) => a.alive && a.speed > 0.2 && Math.hypot(a.x - visitor[0], a.z - visitor[1]) < 40);
    quiet = life ? 0 : quiet + 0.5; longest = Math.max(longest, quiet);
    for (const a of w.animals) { if (last.get(a.id) !== a.doing) switches++; last.set(a.id, a.doing); }
  }
  const count = {}; for (const e of w.events) count[e.kind] = (count[e.kind] || 0) + 1;
  const name = (i) => w.animals.find((a) => a.id === i)?.species;
  return { seed, count, caught: w.events.filter((e) => e.kind === 'catches').map((e) => `${e.species}>${name(e.about)}`), longestQuiet: longest, switchesPerMinute: switches / w.animals.length / minutes, first: w.events.slice(0, 6).map((e) => `${e.species} ${e.kind}`).join(', ') };
}

export function report(list) {
  const kinds = [...new Set(list.flatMap((m) => Object.keys(m.count)))].sort(), mid = (v) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const rows = kinds.map((k) => { const v = list.map((m) => m.count[k] || 0); return { kind: k, mornings: v.filter(Boolean).length / v.length, least: Math.min(...v), usual: mid([...v]), most: Math.max(...v) }; });
  const hunts = list.reduce((s, m) => s + (m.count.rushes || 0), 0), caught = list.reduce((s, m) => s + (m.count.catches || 0), 0);
  return { rows, huntSuccess: hunts ? caught / hunts : null, quiet: mid(list.map((m) => m.longestQuiet)), switches: mid(list.map((m) => m.switchesPerMinute)), alike: 1 - new Set(list.map((m) => m.first)).size / list.length };
}

/** Walks or runs straight at one resting animal and says at how many metres it does what. */
export function approach(name, { species = {}, speed = 1.2, from = 150, tries = 20 } = {}) {
  const out = { watches: [], leaves: [], flees: [] };
  for (let i = 1; i <= tries; i++) {
    const w = createWorld({ seed: i, species, wind: [0, 0], size: 1000 }), a = w.add(name, { x: 0, z: 0, heading: i, thirst: 0, tired: 0, hunger: 0.4 }), first = {}; let z = from;
    for (let t = 0; z > 0.5 && !first.flees && t < 600; t += 0.1) { z = Math.max(a.z, z - speed * 0.1); w.visitor(a.x, z, 0.1); w.step(0.1); for (const e of w.events) if (out[e.kind] && !(e.kind in first)) first[e.kind] = Math.abs(z - a.z); if (z - a.z < 0.5) break; }
    for (const k in first) out[k].push(first[k]);
  }
  const mid = (l) => { const s = l.sort((p, q) => p - q); return s.length ? { nearest: Math.round(s[0]), usual: Math.round(s[s.length >> 1]), farthest: Math.round(s.at(-1)), share: s.length / tries } : null; };
  return Object.fromEntries(Object.entries(out).map(([k, l]) => [k, mid(l)]));
}
