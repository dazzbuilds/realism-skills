import { test } from 'node:test'; import assert from 'node:assert/strict';
import { createWorld } from '../lib/living.js'; import { approach, morning, report } from '../lib/mornings.js';
const run = (w, s) => { for (let t = 0; t < s; t += 0.1) w.step(0.1); return w; };
const calm = { hunger: 0.3, thirst: 0, tired: 0, bold: 1 };

test('same seed, same morning; other seed, other morning', () => {
  const a = morning(3, { minutes: 3 }), b = morning(3, { minutes: 3 }), c = morning(4, { minutes: 3 });
  assert.deepEqual(a, b); assert.notDeepEqual(a.count, c.count);
});
test('a deer flees from a wolf that runs at it, and gets away from it', () => {
  const w = createWorld({ seed: 1 }), d = w.add('deer', { x: 0, z: 0, heading: 0, ...calm }); w.add('wolf', { x: 0, z: 30, heading: Math.PI, hunger: 1, thirst: 0, tired: 0 });
  run(w, 6); assert.ok(w.events.some((e) => e.kind === 'flees' && e.species === 'deer')); assert.ok(d.z < -5, `deer at ${d.z}`);
});
test('fear has steps: a slow visitor is watched, a running one is fled from', () => {
  const near = (v) => { const w = createWorld({ seed: 2 }); w.add('deer', { x: 0, z: 0, heading: 0, ...calm }); let z = 85; for (let t = 0; t < 14; t += 0.05) { z = Math.max(48, z - v * 0.05); w.visitor(0, z, 0.05); w.step(0.05); } return w.events.map((e) => e.kind); };
  const slow = near(0.8), quick = near(6); assert.ok(!slow.includes('flees'), slow.join()); assert.ok(slow.includes('watches') || slow.includes('leaves')); assert.ok(quick.includes('flees'), quick.join());
});
test('it does not know what it cannot notice', () => {
  const w = createWorld({ seed: 5, wind: [0, 3] }), d = w.add('deer', { x: 0, z: 0, heading: 0, ...calm }); w.add('cow', { x: 0, z: 200 }); run(w, 4); assert.equal(d.knows.size, 0);
});
test('smell only travels with the wind', () => {
  const smells = (wind) => { const w = createWorld({ seed: 6, wind, sees: () => false }), f = w.add('wolf', { x: 0, z: 0, ...calm }); const d = w.add('deer', { x: 0, z: 100, heading: 0, tired: 1 }); d.tired = 1; run(w, 5); return w.animals[0].knows.size + (f.knows.size ? 0 : 0); };
  assert.equal(smells([0, 3]), 0); assert.equal(smells([0, -3]), 1);
});
test('thirsty animals find the water', () => { const w = createWorld({ seed: 8, water: [{ x: 30, z: 0, r: 5 }] }); w.add('cow', { x: 0, z: 0, thirst: 1, hunger: 0, tired: 0 }); run(w, 60); assert.ok(w.events.some((e) => e.kind === 'drinks')); });
test('nobody leaves the land or becomes NaN', () => { const w = createWorld({ seed: 9, size: 50 }); for (const s of ['deer', 'cow', 'rabbit', 'bird', 'fox', 'wolf']) for (let i = 0; i < 3; i++) w.add(s, { x: i * 9, z: i * 7 }); run(w, 120); for (const a of w.animals) { assert.ok(Math.abs(a.x) <= 50.5 && Math.abs(a.z) <= 50.5, a.species); assert.ok([a.speed, a.heading, a.breath, a.hunger].every(Number.isFinite)); } });
test('mornings differ, most hunts fail', () => { const r = report([1, 2, 3, 4, 5, 6].map((s) => morning(s, { minutes: 12 }))); assert.ok(r.alike < 0.5); assert.ok(r.huntSuccess == null || r.huntSuccess < 0.45, String(r.huntSuccess)); assert.ok(r.switches < 3.5, String(r.switches)); });
test('unknown species says what exists', () => assert.throws(() => createWorld().add('dragon'), /deer/));
test('panic ends when the danger is gone', () => {
  const w = createWorld({ seed: 7, size: 500 }); for (let i = 0; i < 8; i++) w.add('deer', { x: i * 3, z: 0, ...calm }); let ran = false;
  for (let t = 0; t < 14; t += 0.05) { w.visitor(10, -60 + 5 * t, 0.05); w.step(0.05); ran ||= w.animals.some((a) => a.doing === 'flee'); } const g = w.animals.find((a) => a.species === 'visitor'); g.x = 5000; g.speed = 0;
  run(w, 60); assert.ok(ran); assert.equal(w.animals.filter((a) => a.doing === 'flee').length, 0);
});
test('it does not get used to somebody far away', () => { const w = createWorld({ seed: 7, size: 500 }), a = w.add('deer', { x: 0, z: 0, ...calm }); for (let t = 0; t < 90; t += 0.1) { w.visitor(a.x, a.z - 110, 0.1); w.step(0.1); } assert.ok([...a.used.values()].every((u) => u < 0.1)); });
test('nobody eats or stares in the air', () => { const w = createWorld({ seed: 3 }), a = w.add('bird', { x: 0, z: 0, ...calm }); let high = 0; for (let t = 0; t < 40; t += 0.05) { w.visitor(0, Math.min(60, -40 + 6 * t), 0.05); w.step(0.05); high = Math.max(high, a.up); if (a.up > 1) assert.ok(['flee', 'land'].includes(a.doing), a.doing); } assert.ok(high > 1, String(high)); });
test('who runs is noticed as danger earlier than who creeps', () => { const slow = approach('deer', { speed: 0.8, tries: 8 }), fast = approach('deer', { speed: 5, tries: 8 }); assert.ok(fast.flees.usual > (slow.flees?.usual ?? 0) + 5, JSON.stringify([slow, fast])); });
test('nobody stands in the pond', () => { const w = createWorld({ seed: 4, water: [{ x: 0, z: 0, r: 10 }] }); for (let i = 0; i < 6; i++) w.add('cow', { x: i - 3, z: 2, thirst: 0.9 }); run(w, 60); for (const a of w.animals) assert.ok(Math.hypot(a.x, a.z) > 9, a.why); assert.ok(w.events.some((e) => e.kind === 'drinks')); });
