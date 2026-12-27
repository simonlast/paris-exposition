27 December 2026 · Keep nearby detail loaded while turning

## Found

One choice for two pictures serves on the Mac mini while turning (0.53 choices a picture), but not on the bridge straight on (0.99) or in flight (0.95). In 237 of 300 pictures on the bridge a piece lost its room in the store. While somebody walks shapes arrive in every picture, the store is full, and something has to go for each. Then every view chooses anew, since that room is another's a moment later.

To pass over pieces that the last choice did not draw would not be safe: what the card drew last is known only some pictures later.

## Changed

- In a picture that chooses anyway, `makeRoom` in `store.ts` has the next steps go ahead of time, until 3 MB are free. The picture after it takes in what comes without anything having to go. If more comes, all is as before.
- What goes is what would have gone next, by the same order, and nothing that is in view. At rest nothing goes ahead.
- Only free runs that hold any piece count (`open` in `room.ts`). In a full store most free room lies in gaps too small for a piece.

`renderProbe.noRoomAhead = true` is the way of before in the same build.

## Proof

- Trial of the store alone, 256 MB, full, up to 1.2 MB a picture: something had to go in 89 % of the pictures between two choices, with 2 MB ahead in none. Counting all free bytes it took 8 MB for the same. The store stays 98 % full.
- Motion test "a random way": no picture wrong before or after, served 83 before and 90 after. Its store is seldom full.

## Open

Choices a picture and times on the Mac mini, on the bridge and in flight.
