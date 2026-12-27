import { test } from 'node:test'; import assert from 'node:assert/strict'; import sharp from 'sharp';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { load, stats, judge } from '../lib/image.mjs'; import { facts } from '../lib/facts.mjs'; import { createTricks } from '../lib/tricks.js';
const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'cli.mjs'), run = (...a) => spawnSync(process.execPath, [CLI, ...a], { encoding: 'utf8' });
const tmp = (t) => { const d = mkdtempSync(join(tmpdir(), 'lr-')); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };
// a soft, noisy "photo" with repeatable noise
async function photo(file, f = (r, g, b) => [r, g, b]) { const w = 400, h = 300, d = Buffer.alloc(w * h * 3); let s = 7; for (let i = 0; i < w * h; i++) { s = (s * 1103515245 + 12345) % 2147483648; const n = (s / 2147483648 - 0.5) * 30, v = 60 + 120 * ((i % w) / w) + n; f(v * 1.0, v * 0.9, v * 0.7).forEach((x, k) => { d[i * 3 + k] = Math.max(0, Math.min(255, x)); }); } await sharp(d, { raw: { width: w, height: h, channels: 3 } }).png().toFile(file); return file; }
const S = async (f) => stats(await load(f));

test('a picture against itself has nothing to fix', async (t) => { const a = await photo(join(tmp(t), 'a.png')); assert.ok(judge(await S(a), await S(a)).every((r) => Math.abs(r.steps ?? 0) < 0.01)); });
test('sees grey, dark, blue and smooth', async (t) => {
  const d = tmp(t), a = await S(await photo(join(d, 'a.png'))), grey = await S(await photo(join(d, 'g.png'), (r) => [r, r, r])), dark = await S(await photo(join(d, 'd.png'), (...c) => c.map((v) => v * 0.5))), blue = await S(await photo(join(d, 'b.png'), (r, g, b) => [b, g, r]));
  assert.ok(grey.colour < a.colour / 5); assert.ok(dark.brightness < a.brightness - 15); assert.ok(blue.warmth < 0 && a.warmth > 0);
  const f = join(d, 's.png'); await sharp(join(d, 'a.png')).blur(3).toFile(f); assert.ok((await S(f)).fine < a.fine / 2);
});
test('command: measure, compare, and clear words for a missing file', async (t) => {
  const d = tmp(t), a = await photo(join(d, 'a.png')), b = await photo(join(d, 'b.png'), (...c) => c.map((v) => v * 0.4)); const m = run('measure', a, b); assert.equal(m.status, 0, m.stderr); assert.match(m.stdout, /Brightness[^\n]*too dark/);
  const o = join(d, 'o.jpg'), c = run('compare', a, b, '-o', o); assert.equal(c.status, 0, c.stderr); assert.equal((await sharp(o).metadata()).height, 2000);
  const x = run('measure', a, join(d, 'nope.png')); assert.equal(x.status, 1); assert.match(x.stderr, /nope\.png/); assert.doesNotMatch(x.stderr, /at .*\.mjs:/);
});
test('facts: every number needs a label, every KNOWN a source, the legend is not a fact', () => {
  const r = facts('**KNOWN** = measured\n- **KNOWN** = measured\n| What | Value | Label |\n|---|---|---|\n| height | 3 m | KNOWN https://doi.org/x |\n| weight | 9 t | KNOWN |\n| speed | 5 | GUESS |\n| width | 2 m | |');
  assert.deepEqual([r.known, r.guess], [2, 1]); assert.deepEqual(r.problems.map((p) => p[0]), [6, 8]);
});
test('installs the skill and does not overwrite it', (t) => { const d = tmp(t), a = run('skill', '--dir', d); assert.equal(a.status, 0, a.stderr); assert.match(readFileSync(join(d, 'looks-real', 'SKILL.md'), 'utf8'), /^---\nname: looks-real/); assert.equal(run('skill', '--dir', d).status, 1); assert.equal(run('skill', '--dir', d, '--force').status, 0); });
test('tricks: off twice, on once gives the old scene back; own tricks work', () => {
  class C { constructor(r = 0, g = 0, b = 0) { Object.assign(this, { r, g, b }); } clone() { return new C(this.r, this.g, this.b); } lerp() { return this; } multiplyScalar() { return this; } add() { return this; } }
  const sun = { isLight: true, castShadow: true }, m = { normalMap: 'n', roughnessMap: 'r', aoMap: 'a', aoMapIntensity: 0.7 }, objs = [sun, { material: m }], scene = { fog: 'f', environment: null, traverse: (f) => objs.forEach(f), add() {}, remove() {} }, renderer = { toneMapping: 6, render() {} }; let own = true;
  const t = createTricks({ THREE: { Color: C, AmbientLight: class { dispose() {} }, NoToneMapping: 0 }, renderer, scene, camera: {} }).add('mist', { off() { own = false; }, on() { own = true; } });
  t.set('shadows', false).set('shadows', false); assert.equal(sun.castShadow, false); t.set('shadows', true); assert.equal(sun.castShadow, true);
  t.all(false); assert.deepEqual([m.normalMap, m.roughnessMap, m.aoMapIntensity, scene.fog, renderer.toneMapping, own], [null, null, 0, null, 0, false]);
  t.all(true); assert.deepEqual([m.normalMap, m.roughnessMap, m.aoMapIntensity, scene.fog, renderer.toneMapping, own], ['n', 'r', 0.7, 'f', 6, true]); assert.throws(() => t.set('glow', false), /there are: ambient/);
});
