# The gate of a release

Simon, 30 December 2026: "make sure you're setting up good tests and benchmarks for yourself that allow you to hill climb in a way that will lead to improvement, like Pareto improvements, without regressing on things that are important".

**A change goes live when something gets better or a fault goes, and nothing gets worse than chance explains.** Pictures and memory count like speed. New detail counts as better when a blind judge prefers it.

What is measured, and how small a step back still counts, stands in [gate.json](../tools/gate/gate.json).

## How it runs

The live version and the new one are opened in turns on the Mac mini: live, new, new, live. Each number is judged at its worst place, never as a mean over places.

- **A person's hand.** Mouse, trackpad and wheel are uneven and out of step with the screen ([hand.mjs](../tools/gate/hand.mjs)). The same seed leads both versions along the same way. An even turn hid the jitter of 55.78 to 55.82.
- **A slowed card.** The same again with some 40 ms for a picture, as on an older laptop.
- **Only drawn pictures count.** One that is shifted is not a new picture.
- **Shapes beside each time.** A version is not faster if it draws fewer triangles.

`node tools/gate/verdict.mjs runs.json` answers:

| Answer  | Means                                                                               |
| ------- | ----------------------------------------------------------------------------------- |
| yes     | Something is better and nothing is worse                                            |
| no      | Something is worse, or a fault is new. It names the number and the place            |
| not yet | Something was not measured, or chance could explain a step that counts: more runs   |
| no gain | Nothing changed. Say under `gains` which fault goes, with the picture that shows it |

Chance is learned from runs of one and the same build. Without that the answer is "not yet", never "the same". A rare fault needs many visits: one that shows in a quarter of visits is missed by four visits in three of ten cases, by eight in one of ten.

## A new fault becomes a check

1. Bring it back, with the old version or a switch, and see that the gate passes it.
2. Add the number, place or input that shows it, and see that the gate now stops it.
3. Only then mend it. What needs no card goes into a unit test, as in [gate.test.mjs](../tests/gate.test.mjs).

Remove a check only when another one catches the same fault.
