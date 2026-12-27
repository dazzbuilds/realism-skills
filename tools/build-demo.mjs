// Builds skills/living-animals/lib/demo.html (one file, nothing to load) from demo/. --sheet builds the body sheet into out/.
import { build } from 'esbuild'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../skills/living-animals/', import.meta.url).pathname, sheet = process.argv.includes('--sheet'), entry = sheet ? 'sheet' : 'main';
const r = await build({ entryPoints: [`${root}demo/${entry}.js`], bundle: true, minify: true, format: 'esm', write: false, legalComments: 'none', target: 'es2022' });
const html = readFileSync(`${root}demo/${sheet ? 'sheet' : 'index'}.html`, 'utf8').replace(/<script type="module" src="[^"]+"><\/script>/, () => `<!-- includes three.js, MIT licence, https://threejs.org -->\n<script type="module">${r.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`);
const out = sheet ? new URL('../out/sheet.html', import.meta.url).pathname : `${root}lib/demo.html`; mkdirSync(new URL('../out/', import.meta.url), { recursive: true });
if (process.argv.includes('--check')) { if (readFileSync(out, 'utf8') !== html) { console.error('lib/demo.html is old: run npm run demo'); process.exit(1); } console.log('demo.html is current'); } else { writeFileSync(out, html); console.log(out, Math.round(html.length / 1024) + ' KB'); }
