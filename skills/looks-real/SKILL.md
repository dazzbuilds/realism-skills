---
name: looks-real
description: Use when a 3D scene, render, game or model should look real, or when someone says it looks fake, plastic, flat, like a toy or like AI. Works for any subject (animals, plants, cities, vehicles, rooms) in three.js, Blender or a game engine. Gives a research-first workflow (known, relative, guess), checks shape in plain grey before materials, puts the real photo next to the render, measures colour, contrast and detail against the photo, and proves every lighting trick with an on/off picture.
---

# looks-real

A picture looks fake for a reason, and the reason can be found. Do not add effects and hope.
Look at the real thing, measure the difference, fix the biggest one, look again.

## The five steps

1. **Look it up before you build it.** Find real photos and real numbers for the exact subject:
   sizes, proportions, materials, how it wears, how it stands. Write them down in a facts file
   and mark each line `KNOWN` (a source says so), `RELATIVE` (taken from something close to it)
   or `GUESS`. A guess is allowed. A guess that looks like a fact is not.
   → `references/research.md`
2. **Shape first, in plain grey.** One grey material, one soft light, a stick of known length for scale.
   View it from the side, the front and at eye height, whole and never only cropped. If it
   looks wrong in grey, no texture will save it. The same goes for movement.
   → `references/checklist.md`, part 1
3. **Real on top, yours below.** Make the comparison picture after every round and open it:
   `npx looks-real compare real.jpg render.png -o round3.jpg`
   Name the three biggest differences out loud before you change anything.
4. **Measure, do not guess.** `npx looks-real measure real.jpg render.png`
   It compares brightness, contrast, colour strength, blacks, whites and fine detail, and says
   which one is furthest off. Fix that one first. Then measure again.
   Compare like with like: `--crop-real x,y,w,h` and `--crop x,y,w,h` cut out the same thing in
   both. If the photo was taken in other light, trust contrast and detail, not warmth.
5. **Switch every trick off once.** Keep only what you can see. `lib/tricks.js` turns ambient
   light, shadows, relief, reflections, haze and the film curve off and on in a three.js scene.
   An effect nobody can see in an on/off pair is only costing frames.
   Not three.js, or your own ray or path tracer? Do the same by hand: one switch per trick, same
   camera, same seed, two pictures. `lib/tricks.js` and `lib/soft-light.js` only work with
   normal three.js materials and lights.
   → `references/light.md`

Stop when a stranger needs a second look, not when the list of effects is complete.

## What is nearly always wrong

Check these before anything clever. They all come from two real projects.

- **Colours too strong.** Real grass, bark and skin are much greyer than memory says.
- **Everything equally sharp and equally clean.** Real things are dirty at the bottom, worn at
  the edges and wet in the hollows.
- **Copies.** Two trees with the same outline, tiles that repeat, spacing that is too even.
- **Flat shade.** One constant ambient colour. Real shade has a direction and a colour.
- **No contact.** Nothing gets darker where things touch, so everything floats.
- **Leaves, ears, cloth and paper that let no light through.**
- **Pure black and pure white.** Real air lifts the blacks, a camera rolls off the whites.
- **No air.** Far things as dark and colourful as near ones.
- **Smooth skin.** At 1 m you see pores, scales and scars, at 20 m only the big folds.
- **Things that do not react.** A foot that leaves no print, a branch that does not bend.

## Rules

- Never copy another artist's model, a museum sculpture or a film frame. Look, measure, build
  your own. Photos you compare against stay private unless their licence says otherwise.
- An effect needs a cause. Damp sand throws clumps, it does not make dust.
- Compare whole pictures at the size people will see them, then zoom in to find the reason.
- Say what is still wrong. "Looks good" is not a review.

## Working with several agents

Give each part one builder and one researcher. The researcher finds photos and numbers and writes
the facts file. The builder may not invent what the facts file leaves open: it asks, or marks a
guess. A third agent that did not build the part reviews the comparison picture.
→ `references/research.md`, part 3

## Files

| File | Read it when |
|---|---|
| `references/research.md` | you start a new subject |
| `references/checklist.md` | you review a render |
| `references/light.md` | shape is right and the light is not |
| `references/what-we-learned.md` | you want the measured examples behind these rules |
| `lib/tricks.js` | the scene is three.js and you want on/off pairs |
| `lib/soft-light.js` | a three.js still needs true soft shadows and contact darkness |

The `npx looks-real` tools need Node 18 or newer. Everything runs on your own computer.
