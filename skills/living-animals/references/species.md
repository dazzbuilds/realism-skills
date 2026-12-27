# A species, field by field

```js
createWorld({ species: { goat: { eats: 'plants', walk: 1.2, run: 9, turn: 3, breath: 20, sight: 100, field: 320,
  hearing: 60, smell: 120, flight: 12, herd: 8, mass: 55, fears: ['wolf', 'visitor'] } } })
```

As a file for `demo` and `approach`: `{ "goat": { …the same fields…, "count": 8 } }`

| Field | Meaning | How to find it |
|---|---|---|
| `eats` | `'plants'` or a list of species it hunts | diet studies |
| `walk`, `run` | metres per second | gait studies, not top-speed lists on the web |
| `turn` | how fast it can turn, radians per second when slow | film of the animal, count frames |
| `breath` | seconds at full speed before it must slow down | chase studies |
| `sight`, `field` | metres, and degrees of view: hunters about 200 to 260, prey 300 to 350 | eye position |
| `hearing`, `smell` | metres for something of 50 kg at a run, and down wind | hunting guides are good here |
| `flight` | sets all fear distances; who creeps gets closer, who runs is fled from earlier. Set it, then measure with `approach` | "flight initiation distance" |
| `herd` | metres within which it wants its own kind, 0 = lives alone | field observations |
| `mass` | kilograms: sets noise, inertia, body radius | |
| `cover` | true: runs to the nearest `cover` circle of the world and is safe inside: thicket, burrow, cliff | |
| `flies` | true: leaves the ground when it flees, `up` is its height in metres | |
| `fears` | whom it watches at all. It is only hunted if the hunter's `eats` names it: `wolf: { ...SPECIES.wolf, eats: ['goat'] }` | |

Extinct or invented animals: take the numbers from living relatives and from the body (mass, leg
length), label them RELATIVE, and name the relative. Large animals start, stop and turn slowly.

A person walking slowly is mostly watched. A person running is fled from. That difference alone
makes a player move carefully.
