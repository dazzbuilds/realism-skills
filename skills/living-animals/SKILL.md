---
name: living-animals
description: Use when animals or creatures in a game, simulation or animation should behave by themselves instead of following a script - herds, predators and prey, birds, pets, wildlife that reacts to the player. Gives every animal needs, limited senses (sight, hearing, smell on the wind), fear in steps, one choice at a time and a body with limits, as a small JavaScript engine without dependencies, and a test that simulates many mornings to show whether the world is alive or only random.
---

# living-animals

You choose the morning, not what happens in it. Fixed at the start: the land, the water, the wind,
who lives here and how hungry they are. Everything after that follows from needs, senses and
distances. No triggers, no paths, no "when the player reaches the bridge".

## What every animal has

1. **Needs** that rise and fall: hunger, thirst, tiredness, fear, company.
2. **Senses with limits.** It knows only what it has seen, heard or smelled, remembers that for a
   while, and can be wrong. Still things are seen late, smell travels with the wind.
3. **One choice at a time.** The strongest wish wins, and the present one gets a small extra, or
   the animal flickers between two wishes.
4. **Fear in steps:** notices, watches, walks away, flees. Panic at first sight looks fake.
5. **A body with limits:** speed, turning, breath. Whether a hunt works comes out of these. Never
   decide it beforehand.
6. **A reason you can read.** `animal.why` says "smells a deer, 80 m away, creeps". Show it on the
   screen while you build. If you cannot say why it does something, it is random.

The player is one more animal: seen, heard and smelled like the others.

## Start

```js
import { createWorld } from 'living-animals'
const world = createWorld({ seed: 7, wind: [2, 0], water: [{ x: 0, z: 40, r: 12 }], cover: [{ x: -20, z: 0, r: 6 }] })
for (let i = 0; i < 6; i++) world.add('deer', { x: i * 4, z: 0 })
world.add('wolf', { x: 120, z: 20 })
// every frame
world.visitor(camera.position.x, camera.position.z, dt); world.step(dt)
for (const a of world.animals) { mesh.position.set(a.x, ground(a.x, a.z) + a.up, a.z); mesh.rotation.y = a.heading; play(a.doing, a.speed) }
```

Without npm: copy `lib/living.js` next to your page and import `./living.js`.

`npx living-animals demo` writes one HTML page: a 3D meadow at eye level. Walk in with W A S D, or just watch;
the camera goes where something happens. Every animal shows its reason, and a click opens what it knows.

## The workflow

1. **Look the species up** before you change a number: walking and top speed, how long it can run,
   flight distance, group size, what it fears. Put `KNOWN`, `RELATIVE` or `GUESS` and a source next
   to every value. The built-in species are starting points and count as RELATIVE.
   → `references/species.md`
2. **Watch it in the demo first**, with simple bodies and every reason visible:
   `npx living-animals demo --species goat.json` shows your own species. Then walk up to it: `npx living-animals approach goat --species goat.json`
   says at how many metres it watches, leaves and flees when you creep, walk or run. Compare that
   with step 1. Do not start with your own models and animation.
3. **Simulate many mornings:** `npx living-animals mornings --world my-world.mjs`, a file with
   `export default (seed) => { const w = createWorld({ seed }); …; return w }`. Read the table before you tune.
   → `references/tuning.md`
4. **Then connect the bodies.** Choose the clip from `doing`, set its speed from `speed`, and keep
   feet from sliding. Turn head and ears to `goal` when `doing` is `watch`.
5. **Change who lives where and how the morning begins**, not single events, when too little
   happens.

## Signs that it is still a script

- The same thing happens at the same place in two different mornings.
- Everybody reacts at the same moment. News travels: birds first, then small animals, then the herd.
- Every hunt works, or none does.
- Animals look at the camera because it is the camera.
- Nothing happens out of sight.

## What you add yourself

The engine knows no hills, walls or sounds. Alarm calls, a run uphill, a door: read `world.events`
(`flees`, `watches`, `catches` …) for sounds, pass `sees` for walls, and set `cover` where your
species is safe. A herd learns of danger by seeing others flee, not by magic.

## Files

| File | What it is |
|---|---|
| `lib/living.js` | the engine: `createWorld`, `SPECIES` |
| `lib/mornings.js` | simulates and counts |
| `references/species.md` | how to fill in a species, every field explained |
| `references/tuning.md` | what the numbers of `mornings` mean and what to change |
