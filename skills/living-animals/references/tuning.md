# Reading `npx living-animals mornings`

It simulates mornings without pictures and prints how often things happened: least, usual, most.

| You see | It means | Change |
|---|---|---|
| `least` = `usual` = `most` | it is a script, the outcome is decided | more uncertainty at the start (place, hunger, wind), not more random events |
| hunts work more than about a third of the time | the hunter is too good | shorter breath, wider turns, prey that swerves, more cover |
| hunts never work | the prey knows everything | less sight for still things, wind from the other side |
| more than about 3 changes of mind per animal and minute | nervous flicker | more inertia: a step up quick, a step down slow |
| long quiet times near the visitor | nothing to come here for | water, food, shade near the way |
| many mornings begin alike | the starting state is too fixed | spread the start |

## What this showed while building the engine
1. First version: 5.5 changes of mind per animal and minute. On the map it looked like shivering.
   Slower steps down, and getting used to harmless neighbours: about 2.3.
2. Then exactly two catches in every single morning. That is a script in disguise: both hunters
   always ate once, then slept. Birds could not fly and rabbits did not swerve.
3. Then exactly one catch in eight mornings out of eight. The wolf tried again without a break until
   it worked. Now a failed hunter rests for minutes, and a full one lets its prey graze.
4. After that, in 42 mornings: none to 21 hunts, none to two catches, about one attack in eight works.

None of this could be seen by watching one morning.
5. A stranger tried the skill with goats: one scare and they still ran four minutes later, because
   everybody who fled frightened the next one. Now only those who noticed the danger pass it on.
   The way to find it: scare the herd once, take the danger away, look again after a minute.
