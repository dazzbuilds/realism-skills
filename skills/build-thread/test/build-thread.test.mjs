import { test } from 'node:test'; import assert from 'node:assert/strict'; import sharp from 'sharp';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { check, length, parse } from '../lib/check.mjs'; import { numbers, folderName } from '../lib/numbers.mjs'; import { card } from '../lib/card.mjs';
const tmp = (t) => { const d = mkdtempSync(join(tmpdir(), 'bt-')); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };

test('counts like X: links 23, emoji 2', () => { assert.equal(length('hello'), 5); assert.equal(length('see https://example.com/a/very/long/path?x=1'), 27); assert.equal(length('🦖'), 2); assert.equal(length('👨‍👩‍👧'), 2); });
test('splits posts and finds the media', () => { const p = parse('=== 1 · a.mp4 ===\nHello\n\nthere\n=== 2 · b.jpg, c.png ===\nBye\n'); assert.equal(p.length, 2); assert.deepEqual(p[1].media, ['b.jpg', 'c.png']); assert.equal(p[0].text, 'Hello\n\nthere'); });
test('stops what must not go out', () => {
  const { out } = check(`=== 1 ===\n${'a'.repeat(281)}\n=== 2 · gone.mp4 ===\nfine\n=== 3 ===\n[add number]`, { file: '/nowhere/T.txt' });
  assert.deepEqual(out.filter((o) => o.level === 'error').map((o) => o.post), [1, 2, 3]);
});
test('asks for proof of a number, accepts it from NUMBERS.md', () => { assert.ok(check('=== 1 ===\nWe used 167 helpers.').out.some((o) => o.level === 'proof')); assert.ok(!check('=== 1 ===\nWe used 167 helpers.', { numbers: '| 167 | helpers |' }).out.some((o) => o.level === 'proof')); });
test('a number inside a longer one is no proof', () => assert.ok(check('=== 1 ===\nWe used 16 helpers.', { numbers: '| 167 | helpers |' }).out.some((o) => o.level === 'proof')));
test('a clean post passes', () => assert.deepEqual(check('=== 1 ===\nHis mouth was always open. A running animal breathes.').out, []));
test('counts an answer written on several lines once', async (t) => {
  const root = tmp(t), project = '/x/my.game', dir = join(root, folderName(project)); mkdirSync(join(dir, 's1', 'subagents'), { recursive: true });
  const line = (id, tool, ts = '2026-12-01T10:00:00Z') => JSON.stringify({ type: 'assistant', timestamp: ts, requestId: 'r' + id, message: { id, model: 'm', usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 100 }, content: [{ type: 'tool_use', id: tool, name: 'WebSearch' }] } });
  writeFileSync(join(dir, 's1.jsonl'), [line('a', 't1'), line('a', 't2'), line('b', 't3')].join('\n')); writeFileSync(join(dir, 's1', 'subagents', 'agent-1.jsonl'), line('c', 't4', '2026-12-02T10:00:00Z'));
  const r = await numbers({ project, root }); assert.equal(r.sessions, 1); assert.equal(r.helpers, 1); assert.equal(r.tokens.all, 345); assert.equal(r.toolCalls, 4); assert.equal(r.searchesAndPages, 4);
  assert.equal((await numbers({ project, root, since: Date.parse('2026-12-02') })).toolCalls, 1);
});
test('a card is 1600 x 2000', async (t) => { const d = tmp(t), a = join(d, 'a.png'); await sharp({ create: { width: 300, height: 200, channels: 3, background: '#486' } }).png().toFile(a); const m = await sharp(await card({ real: a, yours: a, title: 'Tom & <Jerry>', text: 'One "line"' })).metadata(); assert.deepEqual([m.width, m.height], [1600, 2000]); });
test('proof: single digits, years, dates, words for millions', () => {
  const p = (t, numbers = '') => check(`=== 1 ===\n${t}`, { numbers }).out.filter((o) => o.level === 'proof').length;
  assert.equal(p('We ran 9 agents.'), 1); assert.equal(p('We ran 2000 tests.'), 1); assert.equal(p('Built in 2026 for 3D, at 10:30.'), 0);
  assert.equal(p('It took 28 hours.', 'counted 2026-12-28'), 1); assert.equal(p('It took 85.8 million tokens.', '| 85.8M | tokens |'), 0); assert.equal(p('It took 2,366 trees.', '| 2366 | trees |'), 0);
});
test('links without https count 23 and do not belong in the first post', () => { assert.equal(length('see github.com/a/very/long/name/of/something'), 27); assert.ok(check('=== 1 ===\nsee github.com/a/b').out.some((o) => /link/.test(o.what))); assert.equal(length('three.js'), 8); });
test('several posts in one, too many clips, empty file, names with spaces', () => {
  const bad = (t) => check(t, { file: '/nowhere/T' }).out.filter((o) => o.level === 'error').map((o) => o.what).join('; ');
  assert.match(bad('one\n---\ntwo'), /several posts/); assert.match(bad('one\n2/\ntwo'), /several posts/); assert.match(bad(''), /empty/); assert.match(bad('=== 1 · a.mp4, b.mp4, c.mp4, d.mp4, e.webm ===\nx'), /5 clips/); assert.match(bad('=== 1 · (my photo.png) ===\nx'), /^my photo\.png is missing/);
});
test('an unknown folder is an error, not somebody else\'s numbers', async (t) => { const root = tmp(t); mkdirSync(join(root, 'other')); await assert.rejects(numbers({ project: '/no/where', root }), /no Claude Code session/); });
