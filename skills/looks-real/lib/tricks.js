// Turns the light tricks of a three.js scene off and on, one at a time, for honest on/off pairs.
//
//   const tricks = createTricks({ THREE, renderer, scene, camera })
//   tricks.set('shadows', false)          one trick off
//   tricks.only('ambient')                everything on except this one
//   const pairs = await tricks.pairs()    [{ name, on, off, change }], pictures as data URLs
//   tricks.add('mist', { off(){…}, on(){…} })   your own
//
// `change` says how much of the picture differs, 0 to 100. A trick that shows 0 is not in your scene.
// `pairs.steady` is false when the same scene drawn twice is not the same picture: then do not trust
// the pairs. (Seen with an NVIDIA card in headless Chrome over OpenGL: whole objects missing. Cured by
// `antialias: false` on the renderer, or by starting Chrome with --use-angle=vulkan.)
export function createTricks({ THREE, renderer, scene, camera, draw, ambientLevel }) {
  const render = draw || (() => renderer.render(scene, camera)), list = new Map(), state = new Map(), api = {};
  const materials = () => { const s = new Set(); scene.traverse((o) => { for (const m of [].concat(o.material || [])) s.add(m); }); return s; };
  const lights = (test) => { const l = []; scene.traverse((o) => { if (o.isLight && test(o)) l.push(o); }); return l; };
  const add = (name, t) => { list.set(name, t); state.set(name, true); return api; };

  // Remembers old values itself, so switching off twice never loses them.
  const swap = (find, change) => { let old = null; return {
    off() { if (!old) { old = []; for (const o of find()) { const back = change(o); if (back) old.push(back); } } },
    on() { if (old) for (const back of old.reverse()) back(); old = null; } }; };
  const keep = (o, values, recompile) => { const was = {}; for (const k of Object.keys(values)) was[k] = o[k]; Object.assign(o, values); if (recompile) o.needsUpdate = true; return () => { Object.assign(o, was); if (recompile) o.needsUpdate = true; }; };

  // ambient: the same light from all sides everywhere, about as bright as before
  add('ambient', swap(() => [scene], () => {
    const soft = lights((l) => l.isAmbientLight || l.isHemisphereLight || l.isLightProbe), c = new THREE.Color(0, 0, 0);
    for (const l of soft) { const k = l.color.clone(); if (l.isHemisphereLight) k.lerp(l.groundColor, 0.5); c.add(k.multiplyScalar(l.intensity)); }
    const env = scene.environment, power = env ? (scene.environmentIntensity ?? 1) : 0;
    const flat = new THREE.AmbientLight(0xffffff, 1); let level = (c.r + c.g + c.b) / 3 + power * 1.6;
    if (ambientLevel != null) level = ambientLevel; flat.intensity = level;
    const was = soft.map((l) => [l, l.visible]); for (const l of soft) l.visible = false;
    scene.environment = null; scene.add(flat);
    return () => { scene.remove(flat); flat.dispose(); scene.environment = env; for (const [l, v] of was) l.visible = v; };
  }));
  add('shadows', swap(() => lights((l) => l.castShadow), (l) => keep(l, { castShadow: false })));
  add('relief', swap(() => [...materials()].filter((m) => m.normalMap || m.bumpMap), (m) => keep(m, { normalMap: null, bumpMap: null }, true)));
  add('roughness', swap(() => [...materials()].filter((m) => m.roughnessMap), (m) => keep(m, { roughnessMap: null }, true)));
  add('contact', swap(() => [...materials()].filter((m) => m.aoMap), (m) => keep(m, { aoMapIntensity: 0 })));
  add('air', swap(() => (scene.fog ? [scene] : []), (s) => { const back = keep(s, { fog: null }); for (const m of materials()) m.needsUpdate = true; return () => { back(); for (const m of materials()) m.needsUpdate = true; }; }));
  add('film curve', swap(() => (renderer.toneMapping !== THREE.NoToneMapping ? [renderer] : []), (r) => { const back = keep(r, { toneMapping: THREE.NoToneMapping }); for (const m of materials()) m.needsUpdate = true; return () => { back(); for (const m of materials()) m.needsUpdate = true; }; }));

  const set = (name, on) => { const t = list.get(name); if (!t) throw new Error(`no trick "${name}", there are: ${[...list.keys()].join(', ')}`); if (state.get(name) !== on) { on ? t.on() : t.off(); state.set(name, on); } return api; };
  const all = (on) => { const k = [...list.keys()]; for (const n of on ? k.reverse() : k) set(n, on); return api; };
  const look = async () => { await render(); const s = renderer.domElement, c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(s, 0, 0); return { c, d: g.getImageData(0, 0, c.width, c.height).data }; };
  const change = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return (s / (a.length / 4) / 765) * 100; };
  async function pairs(names = [...list.keys()], type = 'image/png') {
    all(true); const on = await look(), out = [], url = on.c.toDataURL(type);
    for (const n of names) { set(n, false); const off = await look(); set(n, true); out.push({ name: n, on: url, off: off.c.toDataURL(type), change: +change(on.d, off.d).toFixed(2) }); }
    all(false); const none = await look(); all(true); out.push({ name: 'everything', on: url, off: none.c.toDataURL(type), change: +change(on.d, none.d).toFixed(2) });
    const again = await look(), control = +change(on.d, again.d).toFixed(2);
    if (control > 0.05) console.warn(`looks-real: the same scene drawn twice differs by ${control} %. Stop animation and fix the random seed, or draw into a render target. Until then the pairs prove nothing.`);
    return Object.assign(out, { control, steady: control <= 0.05 });
  }
  return Object.assign(api, { add, set, all, only: (n) => all(true).set(n, false), names: () => [...list.keys()], isOn: (n) => state.get(n), pairs });
}
