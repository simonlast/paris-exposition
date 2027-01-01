# What is in view stays while the rest comes

31 December 2026

**Fault.** After a jump back to Moser's garden, paving and plant pots stood there for four or five pictures, went, and came back. On live too, after a minute elsewhere. Shapes have 2 GB on the card and that is always full, as whatever was seen is kept. So for each shape that comes another goes, and all depends on which.

**Causes.**

- The card tells which steps the views need, but only once in 20 pictures. Just after a jump the store still went by the place one had left, so what lay ready and was in view counted as unused and went first.
- The line of what is unused stood in the order in which shapes had come or were last looked at by whoever made room, not in which they were used.
- What was used "a moment ago" goes later, and a moment was 16 answers of the card. How many answers come in a second depends on what is in view.

**Now.**

- After a leap of 20 m or more the card is asked at once, and nothing goes until it has answered. What comes meanwhile takes the room that is free, or waits a few pictures (`unsure` in `store.ts` and `chooser.ts`).
- What was used longest ago goes first, by the second (`line.ts`).
- A moment is eight seconds (`stays` and `tick` in `needs.ts`). A pause in another tab counts as half a second, and a slow computer still gets its 16 answers.

**Tests.** `node tests/marquetry/motion.mjs "round and back"`, a round of five places with a store that is too small for them: before, right for five pictures after the return, then 12 to 16 times as many dots off for four. Now no picture is further off than the first. `"away for a while"`: nothing is sent again while there is room. Three more in `store.test.mjs` and `line.test.mjs`.

**Left out.** A store on four shelves opened one by one (trial builds memory-2 and in-turns-1). It saved nothing on the Mac mini.

Not known: how it looks at Moser itself on the Mac mini.
