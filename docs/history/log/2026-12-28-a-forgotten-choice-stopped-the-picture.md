# A forgotten choice stopped the picture

28 December 2026. After the sixth of twenty jumps the picture of 55.41 stood still for good on the Mac mini. The console said "Cannot read properties of undefined (reading 'shown')".

One choice of pieces may serve two pictures while the eye moves (`choose` in `src/marquetry/chooser.ts`). It then looks at the last choice. `trim` and `giveBack` forget that choice when a list gets a new size, but what showed last is still known. So the test read a choice that was not there, threw, and threw again in every picture after, because nothing new was chosen.

Now a forgotten choice means that the next picture chooses again. No shader text changed, so the squares and shaders of 55.41 still fit and only their mark (`by`) is new. The rule came with 55.40, so that release can stop in the same way.
