# Half of the cores for the shaders

29 December 2026 · Stop loading jitter while moving

- **Found on the Mac mini:** a visitor who has never been here waits about 13 s for 55.56 and not 9. macOS translates the 178 ways of drawing that the door waits for (`MTLCompilerService`), 16 at once, on 9 to 11 of its 14 cores for some five seconds. In those seconds loading falls to half its pace. macOS keeps what it translated for a while, beyond the store of the browser, so a second visit with an empty store doesn't show it. **Times of a first visit count only if another build was open before.**
- **Now** the page asks for as many at once as half of the computer's cores, and for those with the longest texts first (`src/loading/waysAhead.ts`), so that nobody waits at the end for one long one. The number of ways and what they draw are the same.
- To compare: `renderProbe.makes = { most: 16, sorted: false }` before the page starts is as it was.
- **Not timed yet.** If the door comes no sooner, the cores weren't what loading lacked, and only fewer or shorter ways help. 67 of the finishes have texts of 100,000 letters and more, most of it the same light and shade in each.
