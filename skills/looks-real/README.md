# looks-real

**Find out why your 3D scene looks fake.** Put the real photo next to your render, measure what is
different, fix the biggest thing first, and prove every lighting trick with an on/off picture. A
command line tool, two three.js helpers and a skill for your coding agent.

![Rounds 1, 2, 4 and 12 of one picture: the grey check shows the apple in the shadow of the mug](https://raw.githubusercontent.com/dazzbuilds/realism-skills/main/media/looks-real.jpg)

Rounds 1, 2, 4 and 12 of one picture, made only from code by an agent with this skill. The grey round
showed the apple standing in the shadow of the mug. `measure` then said: too warm, too bright, colour
too strong.

## What it brings

| Without it | With it |
|---|---|
| "Make it more realistic", again and again | One named difference per round, the biggest first |
| Effects piled on until it glows | Every trick switched off once. Not visible? Out. |
| Numbers from the model's memory | A facts file: known, relative or guess, with sources |
| Textures on a wrong shape | The shape is checked in plain grey first |
| "Looks good" | The real photo above yours, in one picture |

## Try it

```
npx looks-real measure real.jpg render.png              # colour, contrast, blacks, detail: what is off most
npx looks-real compare real.jpg render.png -o round1.jpg # real on top, yours below
npx looks-real facts facts.md                            # claims without a source
```

Works with pictures from anywhere: three.js, Blender, Unreal, a game. Everything stays on your computer.

## In three.js

```
npm install looks-real
```

```js
import { createTricks } from 'looks-real/tricks'
const pairs = await createTricks({ THREE, renderer, scene, camera }).pairs()
// ambient, shadows, relief, roughness, contact, air, film curve: a picture with and without each

import { softLight } from 'looks-real/soft-light'
softLight({ THREE, renderer, scene, camera, lights: [{ light: sun, size: 0.9 }, { light: sky, dome: 12 }] }).render(128)
// real soft shadows and dark contact for stills, with any material
```

## For your agent

```
npx looks-real skill             # into ~/.claude/skills
npx looks-real skill --project   # into ./.claude/skills
```

Then ask: *"why does this look fake?"*

## Limits

`measure` compares light, colour and detail, not shape: a good score with a wrong shape is still
wrong, which is why the grey step comes first. Compare pictures of the same kind of view. `softLight`
is for stills, not for 60 frames a second.

MIT
