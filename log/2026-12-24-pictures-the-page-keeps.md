# What the page keeps for nothing

24 December 2026, `src/renderer/floor.ts`, `src/marquetry/texts.ts`, `src/marquetry/joined.ts`,
`src/marquetry/roster.ts`, `src/renderer/reads.ts`

## Worked

- The picture of the ground's shade is 134 MB once unpacked. The card got its copy and the page
  kept its own for good. It lets go of it now as soon as the card has it, as all other pictures
  already did. In the built fair, drawn in software, the page takes 2,097 to 2,109 MB from 130
  to 160 seconds after it is opened, against 2,246 to 2,250 before.
- `tools/pageMemory.js` names the worker a list came from, and the way to it.
- Counted by sampling the page's small objects in the built fair, two to three minutes after it is
  opened: 564 to 725 MB. Three kinds were there for nothing.
  - Every copy of every shape kept its box, 940,910 of them, though the card chooses the pieces
    since long. Once a group is drawn in pieces its copies share one box: 622 are left, some
    150 MB less.
  - The text of each shader was held up to four times: as three.js wrote it, as each finish wrote
    it for `reads.ts`, and twice as translated. A finished one is now folded to the numbers of its
    lines (`texts.ts`) and unfolded if anybody asks.
  - `visible` was watched by giving each object a property of its own. A browser then lays that
    object out by itself: 1,389 bytes for each of 25,000. The way in is on the prototype now, before
    any object is made: 100 bytes.
- What a worker hands over the browser doesn't count when it decides whether to clear up. In a small
  page of 865 MB, 1,500 MB of pieces that a worker sent and the card took left it at 2,350 MB, also
  with 20,000 new objects a frame. Mended in `src/marquetry/handed.ts`: a piece on the card gives its
  room back at once (`spent`, page stays at 900 MB), and every other answer of a worker is taken
  over without copying (`owned`), so that the browser counts it (950 MB). Views of one buffer have to
  be read before it is taken over, as they forget where they lay.
- The list of where all copies stand (1.1 million, 84 MB) and which piece each copy shows (20 to 28 MB)
  lay on the card and a second time in the page, only so that the card's list could grow. Now the card
  copies its old list into the longer one itself, and the page keeps just the rows of things that move
  (`poured` in `chooser.ts`). A copy that may move has to say so when it is added (`travels`); moving
  another one throws. Checked: 36 small scenes, a crowd of 6,000 that walks, leaves and comes back,
  things added, moved and removed in every frame. Not yet weighed on the Mac.

## Did not work

- The same for the opening: while the shapes are joined the page still takes 6.9 GB at most (7.0 before).
  So those lists are held or made by the page itself then, and not left over from workers.
- One way in for all objects, but still set on each: 1,332 bytes, no gain. It is the change of an own
  property that costs, not the functions.

- `layouts` in `src/renderer/alike.ts` asks for a list also where the shape's own numbers had stayed
  behind, and throws it away at once. Without that the page holds just as much afterwards.
- Emptying the list that another was rewritten from, once all is joined: not a byte less.

## Open

- 253 MB of the lists that helpers unpacked are still held by shapes that are not in the scene, most of
  them plants and carvings. Counted with only 1,200 of 9,100 shapes in the library, so it may be much
  less in a site built whole. Count there first: `pageMemory(25)`.
- While the fair is put together the page takes about 7 GB for half a minute, of which 4 GB are
  lists of numbers. After it they are down to 1.8.
