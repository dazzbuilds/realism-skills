#!/usr/bin/env node
// living-animals: watch a morning, simulate many, install the skill. Runs on this computer only.
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
const ROOT = dirname(fileURLToPath(import.meta.url)), NAME = 'living-animals';
const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const [cmd, ...args] = process.argv.slice(2), flag = (n) => args.includes(n), opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const fail = (m) => { console.error(`${NAME}: ${m}`); process.exit(1); };

/** --species goat.json: { "goat": { "eats": "plants", …, "count": 8 } } */
function species() {
  const f = opt('--species'); if (!f) return {}; let s; try { s = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { fail(`${f}: ${e.message}`); }
  for (const [n, k] of Object.entries(s)) for (const key of ['eats', 'walk', 'run', 'turn', 'breath', 'sight', 'field', 'hearing', 'smell', 'flight', 'herd', 'mass', 'fears']) if (k?.[key] === undefined) fail(`${f}: ${n} has no "${key}" (see references/species.md)`);
  return s;
}
async function approach() {
  const mine = species(), name = args.find((a, i) => !a.startsWith('-') && !['--species', '--speed'].includes(args[i - 1])), { SPECIES } = await import('./lib/living.js'); if (!name || !(mine[name] || SPECIES[name])) fail(`usage: npx living-animals approach <${Object.keys({ ...SPECIES, ...mine }).join('|')}> [--speed 5] [--species file.json]`);
  const { approach: go } = await import('./lib/mornings.js');
  for (const [word, speed] of opt('--speed') ? [['your speed', Number(opt('--speed'))]] : [['slowly', 0.8], ['walking', 1.4], ['running', 5]]) { if (!(speed > 0)) fail('--speed wants metres per second'); console.log(`\nA person comes straight at it, ${word} (${speed} m/s):`); for (const [k, r] of Object.entries(go(name, { species: mine, speed }))) console.log(`  ${k.padEnd(8)} ${r ? `at ${r.usual} m (${r.nearest} to ${r.farthest})${r.share < 1 ? `, ${Math.round(r.share * 100)} % of the animals` : ''}` : 'never'}`); }
}

function demo() {
  const out = resolve(args.find((a, i) => !a.startsWith('-') && args[i - 1] !== '--species') || 'living-animals.html');
  if (existsSync(out) && !flag('--force')) fail(`${out} exists (use --force to replace it)`);
  const extra = species(); const engine = readFileSync(join(ROOT, 'lib', 'living.js'), 'utf8').replace(/^export /gm, '');
  writeFileSync(out, readFileSync(join(ROOT, 'lib', 'demo.html'), 'utf8').replace('/*ENGINE*/', () => engine).replace('/*EXTRA*/{}', () => JSON.stringify(extra).replaceAll('<', '\\u003c')));
  console.log(`${out}\nOpen it in a browser. Move the mouse to walk through as the visitor.`);
}
async function mornings() {
  const n = Number(opt('--count') || 20), minutes = Number(opt('--minutes') || 20);
  if (!(n > 0 && n <= 1000) || !(minutes > 0 && minutes <= 240)) fail('usage: npx living-animals mornings [--count 20] [--minutes 20] [--world ./my-world.mjs]');
  const { morning, report } = await import('./lib/mornings.js'); let build;
  if (opt('--world')) { const { pathToFileURL } = await import('node:url'); build = (await import(pathToFileURL(resolve(opt('--world'))))).default; if (typeof build !== 'function') fail('--world wants a file with: export default (seed) => world'); }
  const list = []; for (let i = 1; i <= n; i++) { list.push(morning(i, { minutes, build })); if (process.stderr.isTTY) process.stderr.write(`\r${i} of ${n} mornings`); }
  if (process.stderr.isTTY) process.stderr.write('\r' + ' '.repeat(30) + '\r');
  const r = report(list); if (flag('--json')) return console.log(JSON.stringify(r, null, 2));
  console.log(`\n${n} mornings of ${minutes} minutes\n\n${'What'.padEnd(12)}${'least'.padStart(7)}${'usual'.padStart(7)}${'most'.padStart(7)}   happened in`);
  for (const x of r.rows) console.log(`${x.kind.padEnd(12)}${String(x.least).padStart(7)}${String(x.usual).padStart(7)}${String(x.most).padStart(7)}   ${Math.round(x.mornings * 100)} % of the mornings`);
  console.log(`\nAttacks that worked:            ${r.huntSuccess == null ? 'no hunts' : Math.round(r.huntSuccess * 100) + ' %'}\nChanges of mind per minute:     ${r.switches.toFixed(1)}${r.switches > 3 ? '   nervous: more inertia' : ''}\nLongest quiet near the visitor: ${Math.round(r.quiet)} s\nMornings that began alike:      ${Math.round(r.alike * 100)} %\n`);
}
function skill() {
  const base = opt('--dir') ? resolve(opt('--dir')) : flag('--project') ? resolve('.claude', 'skills') : join(homedir(), '.claude', 'skills'), dest = join(base, NAME);
  if (existsSync(dest) && readdirSync(dest).length && !flag('--force')) fail(`${dest} exists (use --force to replace it)`);
  for (const f of ['SKILL.md', 'references', 'lib', 'LICENSE']) cpSync(join(ROOT, f), join(dest, f), { recursive: true, force: true });
  console.log(`Installed the ${NAME} skill (v${version}) in ${dest}`);
}
const help = () => console.log(`living-animals ${version}: animals that decide for themselves

  npx living-animals demo [file.html]                  one morning from above, with every animal's reason
  npx living-animals approach deer                     how close can a person get, slowly, walking, running
  npx living-animals mornings [--count 20] [--world f] simulate many, see whether it is alive or a script
  npx living-animals skill [--project | --dir <dir>]   install the skill for your agent
  npx living-animals path                              where the files are

Your own animal:  demo and approach take --species file.json (references/species.md)
In your game:  import { createWorld } from 'living-animals'`);
await ({ demo, mornings, approach, skill, path: () => console.log(ROOT), '-v': () => console.log(version), '--version': () => console.log(version) }[cmd] || help)();
