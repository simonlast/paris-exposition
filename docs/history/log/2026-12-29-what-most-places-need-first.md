# What most places need comes first

29 December 2026 · thread "Keep nearby detail loaded while turning"

**Question.** Of thirty places drawn by lot and never visited before, 27 were right to the eye 3 s after a jump. The three that were not were all the first or second jump of a visit. Until then the page has brought too little of what other places need. How much would it have to bring, and does it bring the right things while nobody waits?

**Counted**, with the lists of what each of 289 places needs (`tools/places/steps.json.gz`) and the library of 55.54, in packed MB:

- All 289 places together need 480 MB. One alone needs 50 (middle) or 87 (nine in ten).
- Behind the door the page brings up to 600 MB for whoever goes far, in the order of the files. What a place then still lacks, middle and nine in ten:

| brought | in the order of the files | what most places need first |
|---|---|---|
| 100 MB | 27 / 51 | 13 / 22 |
| 150 MB | 23 / 41 | 6 / 11 |
| 200 MB | 16 / 29 | 3 / 7 |
| 300 MB | 12 / 24 | 1 / 3 |

- It serves places on no list as well. With all places within 15 m taken off the lists, one of them lacks 3 MB (middle) and 8 (nine in ten) after 200 MB.

The view at the gate has 1,250 shapes already, in pieces that stand alone. Left out of the order wherever nothing finer is written against them, they make room for the rest: 75 MB then bring what else took 100 (a place lacks 11 / 19 MB after them, not 14 / 24).

**Change.** `sharedBy` ([larder.ts](../../../src/marquetry/larder.ts)) puts the blocks in order when the site is built: by how many places miss each, and how much. The page brings them from the moment the door opens, on 24 requests at a time while nobody asks for anything and on 4 beside what the surroundings ask for, but none for 3 s after somebody sets out or while the file of a place comes. It is the same line and the same room on the disk as before, only another order. `renderProbe.unstocked = true` has the old one.

**Checked.** Unit tests; and a page with only the readers, against a library served at 100 Mbit/s and 40 ms away: 103 MB in 12 s, in the right order.

**Still open.** Jumps on the Mac mini: the first at 5 and at 15 s after the door, with and without.

**Timed on the Mac mini**, two rounds of the first jump: 15 s after the door A45673S was whole after 4.0 and 4.5 s, before after 7.4 and 7.9; Moser's garden after 13 s either way, and 5 s after the door all three places as before.

## Later: what is in view goes first

At Moser some 185 MB came within 15 s of the jump, while the hydrangeas in front of the visitor were shards for 13. So after a leap nothing comes that nobody asked for, and what is on its way of that makes room (24 parts can be as many megabytes). What stands around the eye, close by or ahead asks for nothing either, as beside a photograph that is opened. Both end once all in view is right, or after 20 s. Mirrors are in view as well and still ask. The sun waits while something in view is plainly wrong, by the same rule as `rough` for photographs: of 767 MB that went to the card at Moser it had asked for 296, the surroundings for 257 and the eye for 178. `renderProbe.unheld = true` has it as before, `'sun'` lets only the sun ask.
