27 December 2026 · Keep nearby detail loaded while turning

## Found

One choice for two pictures (55.36) hardly ever served two on the Mac mini: 0.96 choices a picture instead of 0.5. Something had changed in nearly every picture: steps of shapes that arrive, and copies that stand elsewhere.

Most of these copies are plants. A bed or a lawn keeps its fine and its simple form in two sets, and both are filled anew whenever one plant goes over. Then thousands of copies land in other places of the list. Walking at Moser that happened in most pictures.

## Changed

- What arrives is sent with the next choice, not at once (`choose` in `chooser.ts`). The choice before draws from what was there when it was made.
- `stale` goes up when that would be wrong: a piece has lost its room in the store, copies are added or taken out, or one comes, goes or moves by more than 10 cm. Then it is chosen anew at once.
- Sets that were filled again are taken over only in a picture that chooses anew (`fills` in `joined.ts`), so all forms change together. The sun and mirrors get them as they are now, and then the eye chooses anew too.
- Things that move by themselves, such as a boat, still move in every picture.

`renderProbe.serves = 0` is the way of before in the same build. No shader text and no shapes changed.

## Proof

- Live page with the changed script, in a container at some four pictures a second: of the pictures that could be served 22 of 33 were while walking, 19 of 30 turning. The rest had turned or gone too far since the last one, which at 60 pictures a second is rare. Before the sets waited it was 11 of 38 and 5 of 43.
- Motion test, new: "between sets that trade their copies", 160 posts that go from one set to another: 0 of 81 pictures wrong, about a third served. "a random way" with late files: 0 of 301. "the window changes on the way": 0 of 81.

## Open

Times on the Mac mini. `joined.told().served` counts the pictures that were served.
