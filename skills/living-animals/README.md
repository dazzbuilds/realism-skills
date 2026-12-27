# living-animals

**Animals that decide for themselves.** You set the morning: who lives here, where the water is, how
the wind blows, who is hungry. What happens next is up to them. A small JavaScript engine without
dependencies, a simulator, and a skill for your coding agent.

![A wolf chases a rabbit through a meadow at sunrise, each with its reason above its head](https://raw.githubusercontent.com/dazzbuilds/realism-skills/main/media/living-animals.jpg)

## What it brings

| Without it | With it |
|---|---|
| The deer runs when you cross line X | The deer runs because it heard you, and only if you were fast |
| Animals know where you are | They know what they saw, heard or smelled, and can be wrong |
| Calm or panic | Notices, watches, walks away, flees |
| The hunt is an event you wrote | The hunt comes out of speed, breath and turning, and mostly fails |
| "Why is it doing that?" | `animal.why`: "smells a wolf, keeps its distance" |
| You watch one round and hope | You simulate 20 mornings and read a table |

## Try it

```
npx living-animals demo        # one HTML page: a 3D meadow. Walk in, or just watch.
npx living-animals mornings    # simulate 20 mornings and see whether it is alive or a script
```

The demo is a single file that works offline. Small animals are drawn larger than life there, so you
can see them. Everything they do comes from the engine, nothing is scripted.

## In your game

```
npm install living-animals
```

```js
import { createWorld } from 'living-animals'
const world = createWorld({ seed: 7, wind: [2, 0], water: [{ x: 0, z: 40, r: 12 }] })
for (let i = 0; i < 6; i++) world.add('deer', { x: i * 4, z: 0 })
world.add('wolf', { x: 120, z: 20 })

world.visitor(player.x, player.z, dt)      // every frame
world.step(dt)
for (const a of world.animals) draw(a.species, a.x, a.z, a.heading, a.speed, a.doing)
```

Works with three.js, Babylon, canvas or no picture at all. Deer, cow, rabbit, bird, fox and wolf are
built in as starting points. Their numbers are rounded, not a field study: look your species up and
replace them ([how](references/species.md)).

## For your agent

```
npx living-animals skill             # into ~/.claude/skills
npx living-animals skill --project   # into ./.claude/skills
```

Then ask: *"make the deer in my game behave like real deer"*.

## Limits

Flat ground with round ponds and thickets. No path finding around walls: pass `sees` for your own
line of sight and keep animals out of buildings yourself. Tested with about 25 animals at once.

MIT
