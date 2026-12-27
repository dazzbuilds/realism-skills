# Look it up first

## 1. What to find
For any subject, before the first line of code:

- **Photos of the real thing** in light like yours, five for a main subject, two for a small job: whole, from the side, close up, in its
  surroundings, and one ugly one. The ugly one teaches the most: dirt, damage, bad light.
- **Numbers:** overall size, three proportions (for example leg to body), size of the smallest
  thing you can see (a leaf, a brick, a scale), how many per metre.
- **What it is made of** and how that ages: where it wears, where dirt collects, what is wet.
- **How it stands or moves:** where the weight is, what bends, what never bends.
- **What people always get wrong.** Films and games teach wrong habits. Search for "common
  mistakes" and for people who know the subject complaining about it.

## 2. The facts file
One table per subject, `facts/<subject>.md`:

| What | Value | Label | Source |
|---|---|---|---|
| Height at the shoulder | 1.4 m | KNOWN | https://… |
| Skin on the belly | softer, deeper folds | RELATIVE: elephant | https://… |
| Colour of the back | grey-brown | GUESS | - |

- `KNOWN` needs a source that was opened and read, not a search snippet.
- `RELATIVE` names what it was taken from.
- `GUESS` is honest and welcome. It tells the next person what may be changed freely.

`npx looks-real facts facts/subject.md` counts the labels and lists every KNOWN without a source.

## 3. Builder and researcher
One agent doing everything skips the research as soon as the building gets interesting. Split it:

- **Researcher:** finds, reads, writes the facts file. Never edits the model.
- **Builder:** builds only from the facts file and the photos. Asks when something is missing.
- **Reviewer:** sees the comparison picture and the facts file, not the builder's explanation.
  Returns the three biggest differences, biggest first, each with a place in the picture.

Small jobs with one hard thing each work better than one large job with ten.

## 4. Licences
Looking at a photo to learn from it is one thing, publishing it is another. For every photo that
may appear in a post, note author, licence and link the moment you save it. Public domain and CC0
are the easy ones. CC BY needs the name, CC BY-SA also passes its licence on.
