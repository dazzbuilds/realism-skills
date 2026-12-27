# realism-skills

Skills for coding agents that make made-up worlds feel real: how they look, how they behave, and how
to show them. Each skill is its own npm package with its own folder. Take one or all. More will follow.

The first three come out of two finished projects: a dinosaur forest you can walk through and an eagle
flying over Shibuya.

| Skill | What it brings | Try it |
|---|---|---|
| [**looks-real**](skills/looks-real) | Finds out why a 3D scene looks fake: real photo next to the render, measured differences, every light trick proven on/off | `npx looks-real measure real.jpg render.png` |
| [**living-animals**](skills/living-animals) | Animals with needs, senses, fear and reasons instead of scripts, and a simulator that shows whether the world is alive | `npx living-animals demo` |
| [**build-thread**](skills/build-thread) | Turns a finished project into a thread or carousel with true numbers, before/after media and a last check | `npx @dazzbuilds/build-thread check THREAD.txt` |

## Install

One skill for your agent:

```
npx looks-real skill
npx living-animals skill
npx @dazzbuilds/build-thread skill
```

All of them as a Claude Code plugin:

```
/plugin marketplace add dazzbuilds/realism-skills
/plugin install realism-skills@realism-skills
```

## What is not inside

No dinosaur models, no sounds, no photos of other people. Only the method and the tools.

## Add a skill

Make `skills/<name>/` with `SKILL.md`, `package.json`, `cli.mjs`, `README.md` (with "What it brings"),
`CHANGELOG.md` and `test/`. Folder, package and skill have the same name. Then `npm install`,
`npm test` and `npm run check`, which packs every skill and installs it in an empty folder.

MIT, © Kunal Siyag.
