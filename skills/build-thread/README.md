# build-thread

**You built something. Now show it.** Turns a finished project into an X thread or a picture
carousel: the true numbers, the turns in the story, before/after pictures and clips, and a last check
before you post. A command line tool and a skill for your coding agent. It never posts by itself.

![A before/after card](https://raw.githubusercontent.com/dazzbuilds/realism-skills/main/media/build-thread.jpg)

## What it brings

| Without it | With it |
|---|---|
| "Excited to announce…" | Starts with the thing, in words you would say aloud |
| A list of features | The moments something was wrong, and what fixed it |
| "Hundreds of agents" | Counted from your own Claude Code history |
| An evening in a video editor | `card`, `cards` and `wipe` make the pictures and the clip |
| 291 characters, noticed after posting | `check` finds it, and missing files, open gaps and unproven numbers |

## Try it

```
npx @dazzbuilds/build-thread numbers --project . --since 2026-12-01    # agents, tokens, tool calls, searches, days
npx @dazzbuilds/build-thread card before.jpg after.jpg -o 01.jpg --title "Ask why it looks fake" --text "Trees too straight, too even."
npx @dazzbuilds/build-thread cards cards.json                          # up to 20 upright pictures in one style
npx @dazzbuilds/build-thread wipe before.mp4 after.mp4 -o wipe.mp4     # one clip with a moving line (needs ffmpeg)
npx @dazzbuilds/build-thread check THREAD.txt
```

`cards.json`: `[{ "top": "a.jpg", "bottom": "b.jpg", "title": "…", "text": "…", "labels": ["Real", "Ours"] }]`

`numbers` reads the Claude Code history in `~/.claude/projects` on your computer, only to count. It
prints no messages and sends nothing.

## For your agent

```
npx @dazzbuilds/build-thread skill             # into ~/.claude/skills
npx @dazzbuilds/build-thread skill --project   # into ./.claude/skills
```

Then ask: *"write a thread about this project"*.

## Limits

Numbers exist only for work done with Claude Code on this computer and not yet cleaned up. Post limits
change; `--limit` sets your own.

MIT
