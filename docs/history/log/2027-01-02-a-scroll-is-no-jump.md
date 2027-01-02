# A scroll is no jump

2 January 2027. Simon: "if you scroll too fast it can't keep up, sort of pauses then jumps you to the new spot", "it freezes and sort of zooms the screen slightly".

- **The freeze was ours.** After a jump the last picture is held and slowly enlarged, for 1.5 s at most, until the new place is whole. A jump was guessed: 20 m from one picture to the next. Above the roofs a fast scroll goes 50 to 290 m in one. Now whoever puts the eye somewhere else says so (`jump` in `src/app/main.ts`).
- **The leap.** The height eased in metres, so a hard scroll from the pavement began with 86 m in one picture. It eases on the scale of the scroll now and takes at least 0.7 s for the whole way.
- **A real pause on the way down.** Over a court with no way out the page looked for open ground for up to 580 ms within one picture, over 50 ms at one spot in twenty. The search is the same, and finds the same at all 3,720 spots tried, but goes on for 3 ms with each picture and begins on the way up. The longest step was 4.8 ms.
- Tried and left out: not to look again at closed courts in short strides. 21 landings moved, one by 119 m.
- Still in one go: where a click on a building leads (`landing`), up to half a second in the same courts.
- `tests/flight.test.mjs` scrolls hard with late pictures, `tests/browser.mjs` counts jumps.
