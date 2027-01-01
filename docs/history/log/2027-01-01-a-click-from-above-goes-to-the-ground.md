# A click from above goes to the ground

Seen on the Mac mini on the way Simon described (rise at the entrance, click the bridge): photographs' circles lay over the bridge.
One of them took the click, so a photograph opened instead of the flight, and a hand resting while one rose opened whichever came by.

- **While one rises or flies** no circle shows or takes a click.
- **At rest in the air** only those no lower than the eye show. They stand before the sky or far away. Photographs taken from the air
  are still found beside their own spot.
- **On foot** nothing changes.

`photoOrbs` in `src/archive/photoOrbs.ts` is told whether one is on foot, in the air or moving. Tests: `tests/photoOrbs.test.mjs`, and
`fromAbove` in `tests/browser.mjs`, which rises before the bridge and clicks where a circle would lie.
