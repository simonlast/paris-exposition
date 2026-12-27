# Trees are set out beside the page

24 December 2026 · Renderer, planting · no pull request yet

On the last 1.8 km of the fast walk the page is the slower half of a picture, not the card. On the Mac mini 6.7 of its 28.6 ms went into setting out trees and beds.

## Worked

- **The walk rebuilt without a browser.** The real landscape is planted in node, the eye goes the same way at the same speed, and a profile names what costs. The split came out as on the Mac, two to three times slower, and a try takes a minute.
- **Only what nobody can see come late goes to a worker** ([crownWork.ts](../../../src/crownWork.ts)): the smallest balls round bunches of leaves, which only spare the card work; the step of each cluster of a tree close by; and which leaves lie within arm's reach. Lists of the last two hold a little way around the place they were made for, so they may be a few pictures old. Which trees show, and how many leaves of each, the page still settles in the same picture, so no tree can come late.
- **The page never waits.** One message is under way at a time and holds all that a picture asks for. After a leap, before the first answer, without a worker or when it fails, the page works the same functions out itself.
- In node, with windows that mirror: 19.8 ms a picture before, 8.1 now; without: 15.2 and 5.5. The worker is busy for some 9 to 13 ms of each picture there, so it keeps up. In a browser with a real worker, in a busy container: 27.2 ms before, 8.6 now, answers after 24 ms.
- One who stops sees the same as before: the page asks until the lists fit the place again.

## Did not work

- Asking for each tree by itself. Answers would queue behind each other while somebody walks fast, and be old when they come.

## Open

- Not timed on a Mac.
- With a mirrored window in the picture all lists are made twice, once with what stands behind the visitor and once without.
- Beds are still set out in the page, some 1.3 ms a picture in node.
