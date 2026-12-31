# The gate of a release

Simon, 30 December 2026: "make sure you're setting up good tests and benchmarks for yourself that allow you to hill climb in a way that will lead to improvement, like Pareto improvements, without regressing on things that are important".

**A change goes live when something gets better or a fault goes, and nothing gets worse than chance explains.** Pictures and memory count like speed. New detail counts as better when a blind judge prefers it.

What is measured, and how small a step back still counts, stands in [gate.json](../tools/gate/gate.json).

## How it runs

The live version and the new one are opened in turns on the Mac mini: live, new, new, live. Each number is judged at its worst place, never as a mean over places.

- **A person's hand.** Mouse, trackpad and wheel are uneven and out of step with the screen ([hand.mjs](../tools/gate/hand.mjs)). The same seed leads both versions along the same way. An even turn hid the jitter of 55.78 to 55.82.
- **A slowed card.** The same again with some 40 ms for a picture, as on an older laptop.
- **Only drawn pictures count.** One that is shifted is not a new picture.
- **Memory at one moment.** A visit of its own weighs the page and the graphics card together, from loading to the last jump ([memory.mjs](../tools/gate/memory.mjs)). The goal is 10 GB; 55.85 took 16.
- **Shapes beside each time.** Fewer triangles are welcome only if the picture is as fine. The gate asks for a look at the pictures, moving and at rest, and `looked` in the file of runs says what it found. Pools with coarser leaves passed every number on 31 December and failed the look.

  node tools/gate/run.mjs <live url> <new url> <folder> # 14 minutes, both as built sites
  node tools/gate/verdict.mjs <folder>/runs.json

| Answer  | Means                                                                               |
| ------- | ----------------------------------------------------------------------------------- |
| yes     | Something is better and nothing is worse                                            |
| no      | Something is worse, or a fault is new. It names the number and the place            |
| not yet | Something was not measured, or a step back is seldom chance: run once more          |
| no gain | Nothing changed. Say under `gains` which fault goes, with the picture that shows it |

[live.json](../tools/gate/live.json) holds what is known of the live version from runs against itself: how far they lie apart, and which faults it has now and then. Such a fault holds nothing else back unless it comes more often. A new one does, and so does a known one at another place.

**A copy of live comes first.** Live built once more and served like a new version also held the view still in 18 to 20 % of the mouse's turns at Moser, while live's own runs ranged from 12 to 24 %. A step back only counts if a copy doesn't show it. Each side is opened once without counting before the first run.

What the gate can't tell: a step back smaller than chance, which it names, and a fault rarer than its few visits. One that shows in a quarter of visits is missed by four visits in three of ten cases, by eight in one of ten. So the nightly run is longer and also looks back over several releases.

## A new fault becomes a check

1. Bring it back, with the old version or a switch, and see that the gate passes it.
2. Add the number, place or input that shows it, and see that the gate now stops it.
3. Only then mend it. What needs no card goes into a unit test, as in [gate.test.mjs](../tests/gate.test.mjs).

Remove a check only when another one catches the same fault.
