# Light: what each trick does and how to do it cheaply

Work in this order. Each line is worth more than the ones below it. After each step make an
on/off pair with `lib/tricks.js` and look at it.

## 1. Exposure and film curve
A screen cannot show real sun. Render in linear HDR, then use a film curve (three.js:
`AgXToneMapping`, Blender: AgX). Set the exposure so the main subject sits in the middle greys.
Do this first: every later judgement depends on it. *Seen when off:* bright parts turn plain white.

## 2. Ambient light that changes with place
One `AmbientLight` gives the same grey everywhere, which is the most common reason for "plastic".
- Small scene: an environment map (`PMREMGenerator`) plus a hemisphere light, sky colour above,
  ground colour below.
- Large scene: bake a coarse 3D grid of light and read it in the shader. Ours was 136 × 16 × 84 =
  182,784 cells for a 340 × 210 m forest, each with colour and direction. Cheap at run time.
*Seen when off:* the shaded side of a tree is as bright and as grey as everything else.

## 3. Shadows that soften with distance
The sun is half a degree wide, so a shadow edge is about 0.0093 × the distance to what throws it:
18 cm for a branch 20 m up, nearly nothing at a foot on the ground. Percentage-closer soft shadows
do this live. For stills, `lib/soft-light.js` averages many slightly moved lights, which is exact.
*Seen when off:* no weight, no time of day.

## 4. Dark contact (ambient occlusion)
Screen-space AO for games, averaged sky light for stills. Keep it only in the ambient part: direct
sun does not get darker in a corner. Too much of it looks like soot. *Seen when off:* things float.

## 5. Light through thin things
Leaves, ears, petals, cloth, paper. Add the light arriving at the back side, tinted by the
material. In three.js: `MeshPhysicalMaterial.transmission` is for glass, not for this; add
`max(dot(-N, L), 0) * thinness * colour²` in `onBeforeCompile`. *Seen when off:* a forest against
the sun is dead and grey.

## 6. Relief
Normal maps for what is smaller than a finger, real geometry for what changes the outline. Judge
them with light from the side; light from the camera hides all relief. *Seen when off:* footprints,
pores and grain disappear.

## 7. Reflections and wetness
Wet means darker and smoother, not only shinier. A flat water surface wants a planar mirror (draw
the scene once more, upside down, half size), blurred with distance. Everything else can live
with the environment map.

## 8. Air
Haze lifts the blacks and lowers the contrast with distance. Low mist lies over water and in
hollows, early in the day. Keep it so thin that you only notice it when it is gone.

## Honest pairs
"Off" must be a fair version, not a broken one: same camera, same moment, same exposure, and flat
light of about the same brightness. If you have to cheat to show a difference, there is none.

## Where things touch the ground

A bright ring under a round object is one of the quickest ways to look fake. It comes from the shadow
offset (`bias`, `normalBias`) and from shadows drawn with the back side of the object, which is the
three.js default.

- `material.shadowSide = THREE.FrontSide` for solid objects. `softLight` does this by itself.
- Keep `bias` times the depth of the shadow camera (`far - near`) under a few millimetres. A shadow
  camera 40 m deep with a bias of 0.0008 is already 3 cm off.
- Light from a dome only comes from above. Give back what the ground reflects with a weak
  `HemisphereLight`, sky colour black, ground colour that of the ground.

## Check the check

Draw the same scene twice and compare. If the two pictures differ, no on/off pair means anything.
`tricks.pairs()` does this and tells you in `pairs.steady`.
