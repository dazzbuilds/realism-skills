---
name: build-thread
description: Use when a finished project (game, film, app, 3D scene, tool) should become an X thread or a picture carousel - "write a thread about this", "make a launch post", "show how it was made", "before and after". Finds the story and the true numbers in the project and its Claude Code history, makes upright comparison pictures and before/after clips, writes short posts that sound like a person, and checks lengths, media limits and unproven claims before anything is posted. It never posts by itself.
---

# build-thread

People stop for a picture, stay for one surprising true thing, and leave at the first sentence that
sounds like an advert. The thread shows the work. It does not praise it.

## The workflow

1. **Collect what is true.** Read the project's notes and run
   `npx @dazzbuilds/build-thread numbers --project <folder>`. It counts agents, tokens, tool calls, searches
   and days from the Claude Code history on this computer. Nothing is sent anywhere.
   It counts every session started in that folder. If other work happened there too, narrow it with
   `--since` and `--until`, or say what is included.
   Every number in the thread must have a line in `NUMBERS.md` next to `THREAD.txt`:
   `| 167 | helper agents | transcripts with at least one answer, 24 to 26 December |`
2. **Find the turns.** List five to eight moments where something was wrong, how it was noticed and
   what fixed it. These are the posts. Features are not posts.
   → `references/story.md`
3. **Choose the shape.**
   - *Moving things* (a film, a game): a thread of 5 to 9 posts, one clip each. The first clip is
     the pure result, without labels.
   - *Explanations* (how it was made): a picture carousel, real or before on top, yours below, one
     trick per picture. People look at explaining pictures and skip explaining videos.
4. **Make the media.**
   `npx @dazzbuilds/build-thread card before.jpg after.jpg -o 01.jpg --title "…" --text "…" --labels "Before|After"`
   `npx @dazzbuilds/build-thread cards cards.json` for a whole carousel, the file being a list:
   `[{ "top": "a.jpg", "bottom": "b.jpg", "title": "…", "text": "…", "labels": ["Real", "Ours"] }]`
   `npx @dazzbuilds/build-thread wipe before.mp4 after.mp4 -o wipe.mp4` for a clip with a moving line (`--no-labels` for the first post)
5. **Write `THREAD.txt`**. Every post starts with a line `=== 1 · what is attached: file.mp4 ===`,
   without a file just `=== 2 ===`. File paths count from the folder of `THREAD.txt`.
   → `references/voice.md`
6. **Check:** `npx @dazzbuilds/build-thread check THREAD.txt`. Fix everything it reports.
7. **Show the person the files and the text. They post it.** Never post, and never call edited
   material live or real time.

## Rules for the first post

- The best picture or clip, nothing on it that needs reading.
- Say what it is in the first line, in words a friend would use.
- One number at most three. No link: it goes in the second or last post.
- Name the tools once, honestly, including what they did not do.

## Rules for every post

- One thing per post. If you need "and", it may be two posts.
- What was wrong, what we found out, what changed. In that order.
- Short sentences, normal words, no hashtags, at most one emoji in the whole thread.
- If a number is a guess, say so or leave it out.
- Credit photos, sounds and data that need it. Last post, short.

## Files

| File | Read it when |
|---|---|
| `references/story.md` | you look for the posts |
| `references/voice.md` | you write or shorten |
| `references/formats.md` | sizes, limits, carousel order |
