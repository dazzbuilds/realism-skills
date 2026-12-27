#!/usr/bin/env node
// looks-real: find out why a render looks fake. Everything runs on this computer.
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const ROOT = dirname(fileURLToPath(import.meta.url)), NAME = 'looks-real';
const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const [cmd, ...args] = process.argv.slice(2);
const VALUE = ['--dir', '-o', '--out', '--title', '--text', '--labels', '--credits', '--crop', '--crop-real'];
const opt = (...n) => { const i = args.findIndex((a) => n.includes(a)); return i >= 0 ? args[i + 1] : undefined; };
const flag = (n) => args.includes(n);
const files = args.filter((a, i) => !a.startsWith('-') && !VALUE.includes(args[i - 1]));
const fail = (m) => { console.error(`${NAME}: ${m}`); process.exit(1); };
const need = (n, usage) => { if (files.length < n) fail(`usage: npx ${NAME} ${usage}`); for (const f of files.slice(0, n)) if (!existsSync(f)) fail(`${f} does not exist`); };
const box = (s) => { if (!s) return; const v = s.split(',').map(Number); if (v.length !== 4 || v.some((x) => !(x >= 0 && x <= 1)) || v[0] + v[2] > 1.0001 || v[1] + v[3] > 1.0001) fail(`--crop wants x,y,width,height as parts of the picture, for example 0.2,0.3,0.5,0.5`); return v; };
const pair = (s) => s?.split('|').map((x) => x.trim());

async function measure() {
  need(2, 'measure <real photo> <your render> [--crop x,y,w,h] [--crop-real x,y,w,h] [--json]');
  const { load, stats, judge } = await import('./lib/image.mjs');
  const crop = box(opt('--crop')), cropReal = box(opt('--crop-real')) || crop;
  const [a, b] = await Promise.all([load(files[0], { crop: cropReal }), load(files[1], { crop })]);
  const J = judge(stats(a), stats(b));
  if (flag('--json')) return console.log(JSON.stringify(J, null, 2));
  console.log(`\n${'What'.padEnd(18)}${'Real'.padStart(8)}${'Yours'.padStart(8)}   Difference`);
  for (const j of J) {
    const s = Math.abs(j.steps), bar = s < 1 ? 'fine' : '#'.repeat(Math.min(10, Math.round(s)));
    console.log(`${j.name.padEnd(18)}${j.real.toFixed(1).padStart(8)}${j.yours.toFixed(1).padStart(8)}   ${bar.padEnd(11)}${j.advice || ''}`);
  }
  const worst = J.filter((j) => j.advice);
  console.log(worst.length ? `\nFix this first: ${worst[0].name.toLowerCase()}. Then measure again.\n` : '\nNo large difference in the numbers. What is left, only looking will find.\n');
}

async function compare() {
  need(2, 'compare <real photo> <your render> [-o out.jpg] [--title "…"] [--text "…"] [--labels "Real|Ours"] [--credits "…|…"]');
  const { card } = await import('./lib/card.mjs'), out = opt('-o', '--out') || 'compare.jpg';
  try { writeFileSync(out, await card({ real: files[0], yours: files[1], title: opt('--title'), text: opt('--text'), labels: pair(opt('--labels')), credits: pair(opt('--credits')) })); } catch (e) { fail(e.message); }
  console.log(`${resolve(out)}\nOpen it and name the three biggest differences before you change anything.`);
}

async function facts() {
  need(1, 'facts <facts.md> […]');
  const { facts: read } = await import('./lib/facts.mjs'); let bad = 0;
  for (const f of files) {
    if (!existsSync(f)) fail(`${f} does not exist`);
    const r = read(readFileSync(f, 'utf8')); bad += r.problems.length;
    console.log(`${f}: ${r.known} known, ${r.relative} relative, ${r.guess} guesses`);
    for (const [n, why, line] of r.problems) console.log(`  line ${n}: ${why}: ${line.slice(0, 110)}`);
  }
  if (bad) process.exitCode = 1;
}

function skill() {
  const base = opt('--dir') ? resolve(opt('--dir')) : flag('--project') ? resolve('.claude', 'skills') : join(homedir(), '.claude', 'skills');
  const dest = join(base, NAME);
  if (existsSync(dest) && readdirSync(dest).length && !flag('--force')) fail(`${dest} exists (use --force to replace it)`);
  for (const f of ['SKILL.md', 'references', 'lib', 'LICENSE']) cpSync(join(ROOT, f), join(dest, f), { recursive: true, force: true });
  console.log(`Installed the ${NAME} skill (v${version}) in ${dest}\nAsk your agent "why does this look fake?" and it will load.`);
}

const help = () => console.log(`looks-real ${version}: find out why a 3D scene looks fake

  npx looks-real measure <real photo> <your render>    what differs most, in numbers and plain words
  npx looks-real compare <real photo> <your render>    one upright picture: real on top, yours below
  npx looks-real facts <facts.md>                      count known, relative, guess; find missing sources
  npx looks-real skill [--project | --dir <folder>]    install the skill for your agent
  npx looks-real path                                  where the files are

In a three.js project:  import { createTricks } from 'looks-real/tricks'
                        import { softLight } from 'looks-real/soft-light'`);
await ({ measure, compare, facts, skill, path: () => console.log(ROOT), '-v': () => console.log(version), '--version': () => console.log(version) }[cmd] || help)();
