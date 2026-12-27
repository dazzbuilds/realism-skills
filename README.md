# wild-skills

Three skills taken out of two finished worlds: a dinosaur forest you can walk through and an eagle
flying over Shibuya. Each one is its own npm package with its own folder. Take one or all.

| Skill | What it brings | Try it |
|---|---|---|
| [**looks-real**](skills/looks-real) | Finds out why a 3D scene looks fake: real photo next to the render, measured differences, every light trick proven on/off | `npx looks-real measure real.jpg render.png` |
| [**living-animals**](skills/living-animals) | Animals with needs, senses, fear and reasons instead of scripts, and a simulator that shows whether the world is alive | `npx living-animals demo` |
| [**build-thread**](skills/build-thread) | Turns a finished project into a thread or carousel with true numbers, before/after media and a last check | `npx build-thread check THREAD.txt` |

## Install

One skill for your agent:

```
npx looks-real skill
npx living-animals skill
npx build-thread skill
```

All three as a Claude Code plugin:

```
/plugin marketplace add dazzbuilds/wild-skills
/plugin install wild-skills@wild-skills
```

## What is not inside

No dinosaur models, no sounds, no photos of other people. Only the method and the tools.

## Work on it

`npm install`, `npm test`, `npm run check`. MIT, © Kunal Siyag.
