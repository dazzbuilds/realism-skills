#!/usr/bin/env node
// build-thread: numbers, pictures, clips and a last check for a project thread. Never posts.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path'; import { fileURLToPath } from 'node:url'; import { homedir } from 'node:os';
const ROOT = dirname(fileURLToPath(import.meta.url)), NAME = 'build-thread', { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const [cmd, ...args] = process.argv.slice(2), VALUE = ['--dir', '-o', '--title', '--text', '--labels', '--credits', '--project', '--since', '--until', '--limit', '--numbers', '--seconds', '--size', '--sound'];
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; }, flag = (n) => args.includes(n), files = args.filter((a, i) => !a.startsWith('-') && !VALUE.includes(args[i - 1]));
for (const a of args) if (a.startsWith('--') && !VALUE.includes(a) && !['--json', '--everywhere', '--project', '--force', '--no-labels'].includes(a)) { console.error(`build-thread: unknown option ${a}`); process.exit(1); }
for (const v of VALUE) if (args.includes(v) && !(v === '--project' && cmd === 'skill') && (opt(v) === undefined || opt(v).startsWith('--'))) { console.error(`build-thread: ${v} needs a value`); process.exit(1); }
const fail = (m) => { console.error(`${NAME}: ${m}`); process.exit(1); }, pair = (s) => s?.split('|').map((x) => x.trim());
const need = (n, u) => { if (files.length < n) fail(`usage: npx ${NAME} ${u}`); for (const f of files.slice(0, n)) if (!existsSync(f)) fail(`${f} does not exist`); };
const short = (n) => n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n.toLocaleString('en');
const day = (s, end) => { if (!s) return end ? Infinity : 0; const t = Date.parse(s.length === 10 ? `${s}T${end ? '23:59:59' : '00:00:00'}` : s); if (Number.isNaN(t)) fail(`"${s}" is not a date, write 2026-12-24`); return t; };

async function numbers() {
  const { numbers: count } = await import('./lib/numbers.mjs'), project = resolve(opt('--project') || '.'); let r;
  try { r = await count({ project, since: day(opt('--since')), until: day(opt('--until'), true), mentions: flag('--everywhere') }); } catch (e) { fail(e.message); }
  if (flag('--json')) return console.log(JSON.stringify(r, null, 2));
  if (!r.sessions && !r.helpers) fail(`no sessions found for ${project}. Started Claude Code somewhere else? Add --everywhere.`);
  const today = new Date().toLocaleDateString('sv'), from = `Claude Code history of ${project.split('/').pop()}, counted ${today}${opt('--since') ? `, since ${opt('--since')}` : ''}`;
  console.log(`| Number | What | How it was counted |\n|---|---|---|\n` + [[r.helpers.toLocaleString('en'), 'helper agents', 'helper transcripts with at least one answer'], [r.sessions, 'main sessions', 'session transcripts'], [r.days, 'days with work', 'days with at least one answer'], [short(r.tokens.all), 'tokens in total', `of these ${short(r.tokens.cacheRead)} read again from the cache`], [short(r.tokens.written), 'tokens written', 'output only'], [r.toolCalls.toLocaleString('en'), 'tool calls', 'each counted once'], [r.searchesAndPages.toLocaleString('en'), 'searches and pages', 'tools with search or fetch in their name']].map((x) => `| ${x.join(' | ')} |`).join('\n') + `\n\nSource: ${from}.\nThis counts every session started in that folder, also for other work: narrow it with --since and --until.\nSay "tokens in total" only together with how much of it was cache.`);
}
async function card() { need(2, 'card <top> <bottom> [-o out.jpg] [--title "…"] [--text "…"] [--labels "Before|After"] [--credits "…|…"]'); const { card: make } = await import('./lib/card.mjs'), out = opt('-o') || 'card.jpg'; try { writeFileSync(out, await make({ real: files[0], yours: files[1], title: opt('--title'), text: opt('--text'), labels: pair(opt('--labels')) || ['Before', 'After'], credits: pair(opt('--credits')) })); } catch (e) { fail(e.message); } console.log(resolve(out)); }
async function cards() {
  need(1, 'cards <cards.json> [--dir out]'); const { card: make } = await import('./lib/card.mjs'), base = dirname(resolve(files[0])), dir = resolve(opt('--dir') || join(base, 'carousel')); let list; try { list = JSON.parse(readFileSync(files[0], 'utf8')); } catch (e) { fail(`${files[0]}: ${e.message}`); }
  if (!Array.isArray(list) || !list.length) fail('cards.json wants a list: [{ "top": "a.jpg", "bottom": "b.jpg", "title": "…", "text": "…" }]'); if (list.length > 20) fail(`${list.length} pictures, 20 is the most in one post`); mkdirSync(dir, { recursive: true }); let bad = 0;
  for (const [i, c] of list.entries()) { const f = join(dir, `${String(i + 1).padStart(2, '0')}.jpg`); try { writeFileSync(f, await make({ real: resolve(base, c.top), yours: resolve(base, c.bottom), title: c.title, text: c.text, labels: c.labels || ['Before', 'After'], credits: c.credits, at: c.at })); console.log(f); } catch (e) { bad++; console.error(`picture ${i + 1}: ${e.message}`); } } if (bad) process.exitCode = 1;
}
async function wipe() { need(2, 'wipe <before.mp4> <after.mp4> [-o wipe.mp4] [--seconds 8] [--size 1920x1080] [--labels "Before|After" | --no-labels] [--sound after|before|none]'); const { wipe: make } = await import('./lib/wipe.mjs'), out = opt('-o') || 'wipe.mp4', [w, h] = (opt('--size') || '1920x1080').split('x').map(Number); if (!(w > 0 && h > 0)) fail('--size wants 1920x1080'); try { const r = await make(files[0], files[1], out, { width: w, height: h, seconds: Number(opt('--seconds')) || undefined, labels: flag('--no-labels') ? [] : pair(opt('--labels')), sound: opt('--sound') }); console.log(`${resolve(out)} (${r.seconds.toFixed(1)} s)`); } catch (e) { fail(String(e.stderr || e.message).trim()); } }
async function check() {
  need(1, 'check <THREAD.txt> [--limit 280] [--numbers NUMBERS.md]'); const { check: run } = await import('./lib/check.mjs'), n = opt('--numbers') || join(dirname(files[0]), 'NUMBERS.md'), limit = Number(opt('--limit') || 280);
  if (!(limit > 0)) fail('--limit wants a number'); if (opt('--numbers') && !existsSync(n)) fail(`${n} does not exist`);
  const { posts, out } = run(readFileSync(files[0], 'utf8'), { file: files[0], limit, numbers: existsSync(n) ? readFileSync(n, 'utf8') : '' });
  posts.forEach((p, i) => { console.log(`${String(i + 1).padStart(2)}  ${String(p.length).padStart(4)} characters  ${p.head}`); for (const o of out.filter((o) => o.post === i + 1)) console.log(`      ${o.level === 'error' ? 'FIX  ' : o.level === 'proof' ? 'PROOF' : 'look '} ${o.what}`); }); for (const o of out.filter((o) => !o.post)) console.log(`      ${o.level === 'error' ? 'FIX  ' : 'look '} ${o.what}`);
  const e = out.filter((o) => o.level === 'error').length; console.log(e ? `\n${e} to fix before posting.` : '\nNothing blocks posting. Read it aloud once.'); if (e) process.exitCode = 1;
}
function skill() { const base = opt('--dir') ? resolve(opt('--dir')) : flag('--project') ? resolve('.claude', 'skills') : join(homedir(), '.claude', 'skills'), dest = join(base, NAME); if (existsSync(dest) && readdirSync(dest).length && !flag('--force')) fail(`${dest} exists (use --force to replace it)`); for (const f of ['SKILL.md', 'references', 'lib', 'LICENSE']) cpSync(join(ROOT, f), join(dest, f), { recursive: true, force: true }); console.log(`Installed the ${NAME} skill (v${version}) in ${dest}`); }
const help = () => console.log(`build-thread ${version}: turn a finished project into a thread

  npx @dazzbuilds/build-thread numbers [--project dir] [--since 2026-12-01] [--everywhere]   what it took, counted on this computer
  npx @dazzbuilds/build-thread card <top> <bottom> [-o 01.jpg] [--title …] [--text …]        one upright comparison picture
  npx @dazzbuilds/build-thread cards <cards.json> [--dir out]                                a whole carousel
  npx @dazzbuilds/build-thread wipe <before.mp4> <after.mp4> [-o wipe.mp4]                   before and after in one clip (needs ffmpeg)
  npx @dazzbuilds/build-thread check <THREAD.txt>                                            lengths, media, unproven numbers
  npx @dazzbuilds/build-thread skill [--project | --dir <dir>]                               install the skill for your agent

It never posts anything.`);
await ({ numbers, card, cards, wipe, check, skill, path: () => console.log(ROOT), '-v': () => console.log(version), '--version': () => console.log(version) }[cmd] || help)();
