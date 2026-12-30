# Guesses that come round again

All round the place where somebody goes, the page fetches what they may need next (`ahead`). In flight four fifths of those bytes had been on the card before: there is more to guess than room for it, so what came pushed out what was guessed just before, and that was missed again in the next round.

- **Now** what had to go for lack of room isn't fetched on a guess for ten seconds (`justWent` in `src/marquetry/store.ts`). A view that misses it gets it at once, as ever. The rules for guesses moved out of `chooser.ts` into [guessing.ts](../../../src/marquetry/guessing.ts), where a test can reach them.
- **Tried in a made-up scene**, 9,000 things strewn about, room for one and a half times what the views need, 100 seconds: flying at 15 m/s the store lays in 519 MB for 950, at 40 m/s 1,001 for 1,378, and 1,718 for 1,946 at 80 m/s. What the views have to fetch themselves falls too, to a third, a half and three quarters, as more of what was guessed is still there when it is needed. Anything from 4 to 32 seconds does about the same.
- **Left out:** no guess at all lays in the least, but then views wait for everything. Guesses that never push out anything fresh do about the same as none. An exception for what comes much closer changed nothing.
- Not measured on a card yet.
