# What two projects taught us

The rules in this skill come from two browser games made with agents: a dinosaur forest in North
Dakota 66 million years ago, and an eagle over Shibuya at night in the rain.

| What looked fake | What we had assumed | What the real thing said | Fix |
|---|---|---|---|
| The whole forest | "needs better shaders" | our colours measured 3 times too strong, no haze | lower colour, add air |
| Dust behind a running T. rex | big animals make dust | damp sand makes none, it is thrown back in clumps | dust removed, clumps added |
| T. rex mouth | open looks dangerous, then: shut looks right | a running animal breathes, the jaw never rests | constant small movement |
| Running camera | looking back shows the animal | nobody runs like that | look ahead, hear it behind you |
| Gorilla legs | looked fine in every crop | whole body next to photos: calves far too thin | review whole bodies |
| A fight that felt too fast | slow everything down | falls already matched gravity | stretch only what is between the falls |
| Trees | straight, healthy, evenly spaced | they lean, die, crowd and leave gaps | positions from measured forests |
| Leaves | round shapes with a texture | outlines traced from fossils | real outlines |
| Rain on the eagle | rain in the air is enough | feathers darken, clump and shed drops | wetness on the bird itself |

## Numbers worth remembering
- Research for the dinosaur project: 3,890 searches and pages read, about 1,000 of them for plants.
- Notes that say "guess": over 1,200. Marking them made every later argument short.
- The T. rex run took about 50 rounds in plain grey before it got skin.

## What did not help
- Rendering the hero shot early. A beautiful frame hides a wrong body.
- More effects on a wrong shape.
- Testing colours in the builder's own light. Fine there, orange in the forest. Test every part in
  the final light, and put rough parts together as early as possible.
- A denoiser on fur. More samples, or mix 65 % cleaned with 35 % original.
