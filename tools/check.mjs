// Checks every package the way a stranger gets it: packed, installed in an empty folder, started.
import { execFileSync } from 'node:child_process'; import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname, dir = mkdtempSync(join(tmpdir(), 'skills-')), sh = (c, a, cwd) => execFileSync(c, a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); let bad = 0; const ok = (t, what) => { console.log(`${t ? 'ok  ' : 'BAD '} ${what}`); if (!t) bad++; };
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
try {
  { let same = true; try { sh('node', [join(root, 'tools', 'build-demo.mjs'), '--check'], root); } catch { same = false; } ok(same, 'living-animals: lib/demo.html is built from demo/'); }
  for (const name of readdirSync(join(root, 'skills'))) {
    const at = join(root, 'skills', name), p = JSON.parse(readFileSync(join(at, 'package.json'))), md = readFileSync(join(at, 'SKILL.md'), 'utf8');
    ok([name, `@dazzbuilds/${name}`].includes(p.name) && md.includes(`\nname: ${name}\n`), `${name}: folder, package and skill have one name`);
    const d = md.match(/\ndescription: (.*)\n/)?.[1] || ''; ok(d.length > 50 && d.length <= 1024, `${name}: description ${d.length} characters (1024 at most)`);
    for (const m of md.matchAll(/`((?:references|lib)\/[\w.-]+)`/g)) if (!existsSync(join(at, m[1]))) ok(false, `${name}: SKILL.md names ${m[1]}, which is missing`);
    ok(/## What it brings/.test(readFileSync(join(at, 'README.md'), 'utf8')), `${name}: README says what it brings`);
    const pack = JSON.parse(sh('npm', ['pack', '--json', '--pack-destination', dir], at))[0], home = join(dir, name); ok(pack.size < 300000, `${name}: ${Math.round(pack.size / 1024)} KB packed, ${pack.files.length} files`);
    execFileSync('mkdir', [home]); sh('npm', ['init', '-y'], home); sh('npm', ['install', '--no-fund', '--no-audit', '--prefer-offline', join(dir, pack.filename)], home);
    ok(sh('npx', ['--no-install', name, '--version'], home).trim() === p.version, `${name}: starts after installing`);
    sh('npx', ['--no-install', name, 'skill', '--dir', join(home, 's')], home); ok(existsSync(join(home, 's', name, 'SKILL.md')), `${name}: installs its skill`);
    for (const k of Object.keys(p.exports).filter((k) => !k.endsWith('.json'))) { const id = p.name + k.slice(1); ok(Number(sh('node', ['--input-type=module', '-e', `console.log(Object.keys(await import('${id}')).length)`], home)) > 0, `${name}: import '${id}'`); }
  }
  const files = walk(root).filter((f) => !/node_modules|\/\.git\/|\/out\//.test(f)), secret = /(\/home\/\w+|sk[-_][A-Za-z0-9]{16,}|npm_[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|[\w.+-]+@(?!example)[\w-]+\.(?:com|in|io)\b)/;
  for (const f of files) if (statSync(f).size < 1e6 && !/\.(png|jpe?g)$/.test(f)) { const m = readFileSync(f, 'utf8').match(secret); if (m && !f.endsWith('check.mjs') && !f.endsWith('package-lock.json')) ok(false, `${f.replace(root, '')}: private or secret text "${m[0].slice(0, 12)}…"`); } ok(true, `${files.length} files searched for keys, addresses and private paths`);
} finally { rmSync(dir, { recursive: true, force: true }); }
process.exitCode = bad ? 1 : 0;
