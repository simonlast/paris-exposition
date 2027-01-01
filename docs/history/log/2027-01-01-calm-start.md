# No stutter in the first ten seconds

Whoever set off right after the door met pictures of 130 to 190 ms between seconds 4 and 8, in 13 of 13 openings on the Mac mini
(1 January). The page sat idle in them: the card's process was held up for 99 ms while its helpers made ways of drawing.

- **Cause:** `prepareLater` in `src/app/world.ts` asks for about 71 ways that only save time, four at a time. It waited for whoever wants a
  photograph, not for whoever walks.
- **Mend:** they wait until one has stood for half a second (`src/app/aside.ts`). Measured with the text changed in the live site: longest
  picture in ten seconds 149 ms before, 53 now, 462 pictures before and 522 now. One at a time was not enough: 101 ms.
- **Left alone:** the ways made right behind the door (`makeRest` in `src/marquetry/ahead.ts`). One line in place of four gained nothing,
  and things were missing for a second longer.
