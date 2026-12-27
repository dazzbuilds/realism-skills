// True soft shadows and dark contact for three.js stills: draw the scene many times, each time
// with the light at another point of its surface, and average. No shader changes, works with
// every material.
//
//   const soft = softLight({ THREE, renderer, scene, camera, lights: [
//     { light: sun,    size: 0.0093 * distance },   // the real sun: half a degree wide
//     { light: window, size: [1.2, 1.6] },          // a window, width and height in metres
//     { light: sky,    dome: 12 },                  // from everywhere above: gives dark contact
//   ]})
//   soft.render(128)      128 looks into the canvas
//
// A dome only lights from above. Keep a weak HemisphereLight for what the ground throws back
// (sky black, ground in the colour of the ground), or everything facing down turns black.
//
// `lights` are DirectionalLight or SpotLight with castShadow = true. 64 looks for a check, 256 for
// the final picture. While it runs, the film curve is applied once at the end, not per look.
export function softLight({ THREE, renderer, scene, camera, lights, lens = 0, focus = 5, tight = true }) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const opts = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const one = new THREE.WebGLRenderTarget(size.x, size.y, { ...opts, type: THREE.HalfFloatType, samples: 4 });
  const sum = new THREE.WebGLRenderTarget(size.x, size.y, { ...opts, depthBuffer: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene().add(quad), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
  const add = new THREE.ShaderMaterial({ uniforms: { t: { value: one.texture } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor = vec4(min(texture2D(t, u).rgb, vec3(64.)), texture2D(t, u).a); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
  const show = new THREE.ShaderMaterial({ uniforms: { t: { value: sum.texture }, k: { value: 1 }, back: { value: new THREE.Color() }, plain: { value: 0 } }, vertexShader: add.vertexShader, fragmentShader: 'uniform sampler2D t; uniform float k, plain; uniform vec3 back; varying vec2 u; void main(){ vec4 c = texture2D(t, u) * k; float a = mix(1., clamp(c.a, 0., 1.), plain); gl_FragColor = vec4(c.rgb / max(a, 1e-4), 1.); \n#include <tonemapping_fragment>\n gl_FragColor.rgb = mix(back, gl_FragColor.rgb, a); \n#include <colorspace_fragment>\n}', depthTest: false, depthWrite: false });
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), at = new THREE.Vector3(), to = new THREE.Vector3();
  function move({ light, size: s = 0, dome }, i, n) {
    const u = halton(i + 1, 2), v = halton(i + 1, 3); at.copy(light.userData.home); to.setFromMatrixPosition(light.target.matrixWorld);
    if (dome) { const r = Math.sqrt(u), w = v * Math.PI * 2; light.position.set(to.x + dome * r * Math.cos(w), to.y + dome * Math.sqrt(1 - u) + 0.02, to.z + dome * r * Math.sin(w)); return; } // cosine weighted
    d.subVectors(to, at).normalize(); a.crossVectors(d, Math.abs(d.y) > 0.98 ? b.set(1, 0, 0) : b.set(0, 1, 0)).normalize(); b.crossVectors(a, d);
    if (Array.isArray(s)) light.position.copy(at).addScaledVector(a, (u - 0.5) * s[0]).addScaledVector(b, (v - 0.5) * s[1]);
    else { const r = Math.sqrt(u) * s * 0.5, w = v * Math.PI * 2; light.position.copy(at).addScaledVector(a, r * Math.cos(w)).addScaledVector(b, r * Math.sin(w)); }
  }
  function render(looks = 64) {
    const tone = renderer.toneMapping, auto = renderer.autoClear, target = renderer.getRenderTarget(), clear = renderer.getClearAlpha(), colour = renderer.getClearColor(new THREE.Color());
    scene.updateMatrixWorld(); for (const l of lights) { l.light.userData.home ||= l.light.position.clone(); }
    // three.js keeps a plain background colour out of the film curve, so it is laid under at the end
    const plain = scene.background?.isColor ? scene.background : null, sides = [];
    // shadows from the side that faces the light: no bright ring where something round stands
    if (tight) scene.traverse((o) => { if (o.castShadow) for (const m of [].concat(o.material || [])) if (m.shadowSide == null && m.side === THREE.FrontSide) { m.shadowSide = THREE.FrontSide; sides.push(m); } });
    const shiftable = camera.isPerspectiveCamera, home = camera.position.clone();
    try {
      renderer.setRenderTarget(sum); renderer.setClearColor(0, 0); renderer.clear(); renderer.setClearColor(colour, plain ? 0 : clear); if (plain) scene.background = null;
      for (let i = 0; i < looks; i++) {
        for (const l of lights) move(l, i, looks);
        if (shiftable) { // smooth edges and, with lens > 0, depth of field around `focus` metres
          const x = halton(i + 1, 5) - 0.5, y = halton(i + 1, 7) - 0.5, r = Math.sqrt(halton(i + 1, 11)) * lens * 0.5, w = halton(i + 1, 13) * Math.PI * 2, X = r * Math.cos(w), Y = r * Math.sin(w), H = 2 * focus * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.zoom;
          camera.position.copy(home).add(a.set(X, Y, 0).applyQuaternion(camera.quaternion)); camera.setViewOffset(size.x, size.y, x - (X / (H * camera.aspect)) * size.x, y + (Y / H) * size.y, size.x, size.y);
        }
        renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true; renderer.setRenderTarget(one); renderer.render(scene, camera);
        renderer.autoClear = false; quad.material = add; renderer.setRenderTarget(sum); renderer.render(flat, eye);
      }
      renderer.toneMapping = tone; renderer.autoClear = true; show.uniforms.k.value = 1 / looks; show.uniforms.plain.value = plain ? 1 : 0; if (plain) show.uniforms.back.value.copy(plain); quad.material = show; renderer.setRenderTarget(target); renderer.render(flat, eye);
    } finally {
      if (plain) scene.background = plain; for (const m of sides) m.shadowSide = null; renderer.setClearColor(colour, clear);
      for (const l of lights) l.light.position.copy(l.light.userData.home);
      if (shiftable) { camera.clearViewOffset(); camera.position.copy(home); }
      renderer.toneMapping = tone; renderer.autoClear = auto; renderer.setRenderTarget(target);
    }
  }
  return { render, dispose() { one.dispose(); sum.dispose(); quad.geometry.dispose(); add.dispose(); show.dispose(); } };
}
