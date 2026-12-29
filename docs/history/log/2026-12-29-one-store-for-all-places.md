# One store for what all places show

29 December 2026 · thread "Keep nearby detail loaded while turning"

**Question.** Simon: "why can't it all load basically at once when you land in a new spot?" Moser's garden took 14 s and 187 MB, in whatever order the shapes came.

**Why.** A fine step of a shape is written against simpler ones, so a view takes everything in between as well: 171 MB of shapes for what is some 26 once it is written alone. 24 of 289 places had a file with just that. For all of them it would have been 8 GB.

**Counted** over the lists of all 289 places: one needs 28 MB (middle, with a rough picture first), nine in ten under 41. But **they share nearly all of it: 508 MB together.** The nine places around Moser take 237 MB as nine files and 84 as one store.

**Change.** Each piece that any place draws lies once in a store, written alone, in parts of 8 KB on average that hold what the same places draw. A list per place says which. Details in [loading.md](../../loading.md).

**Measured** without a card: a page with the real shapes and only the readers, one of them, on a line of 100 Mbit/s and 30 ms away. Until all of a place was fetched and unpacked, over four places far apart:

|                          | seconds    | MB       |
| ------------------------ | ---------- | -------- |
| at once, nothing laid in | 1.1 to 3.0 | 6 to 24  |
| after 4 s of laying in   | 1.2 to 2.0 | 7 to 17  |
| after 10 s               | 1.3 to 2.1 | 10 to 17 |
| back again               | 0.4        | 0        |

The time after laying in is mostly unpacking, with one reader. A Mac mini has four.

**Tried before it.** The blocks of the library in the order of what most places need: one place of three was whole 3.4 s sooner, Moser not at all. Everything but the view waits after a leap: nothing. Both are out.

**Still open.** How it looks and how long it takes in the scene on the Mac mini. Places on no list: see below.

**Lists of the points round Moser were a third to a half too large.** From the ninth view on each held 40 to 50 MB of shapes over 100 m away, also behind the eye. The page that makes the lists goes from point to point in steps of 5 m, took that for a walk and asked for what lies a second ahead, and that view stayed for good. `placesPage.js` now looks nowhere ahead, and in the scene that view ends once a visitor stands still. In the 72 lists, whatever all of them had with the same mark and none of the first eight had is taken out: a view in the middle holds 48 MB, all 80 together 154 for 199. New lists from the Mac mini would be cleaner still.

## Any place, without a list

A net of points over the whole fair would take the Mac mini 13 to 50 hours, and every release changes shapes. But where each step of a shape belongs and how much it mends is known from the start. So `foreseen.ts` goes through all copies in the scene once somebody has come to a stand, takes every step that the eye misses, down to the finest, and leaves out what stands behind the rough forms of the first picture there. For that it reads back how far one sees in each square of that picture. The list goes to the same store, which now holds every piece of the library (`tools/commons.mjs`): 1,846 MB in 299 files, 83 s to write, 3 minutes the first time. What no list names lies in the last files, in parts of 12 KB, with an index of its own (3.4 MB) that comes behind the door.

**Counted** for views at Moser and by the pool, all steps down to the finest, each piece alone:

|                                                   | MB        |
| ------------------------------------------------- | --------- |
| in view, as if nothing hid anything               | 23 to 139 |
| of that really seen, by the lists of the Mac mini | 10 to 35  |

That is why hiding counts more than any order. The card alone tells only the next finer step of what is there, so before this a new place came in ten rounds.

**Seen** in software: in a small scene with a wall it names what stands before and beside it, 9 of 59 steps of what stands behind it, and nothing behind the eye, in 21 ms. In the whole fair, without drawing and as if nothing hid anything, at a place on no list, it named 578 shapes with 14,975 steps. Afterwards none was left. **Not seen:** how long it takes on a card, and how well the rough forms hide in the fair itself.

**Found on the way:** `visitor` in `joined.ts` is the first camera that ever draws, and in the fair that is the sun's. So `expect` measures what is missing at a place ahead with the wrong lens, seven times too coarse. Left as it is until it can be timed by itself.

Switch: `renderProbe.unforeseen` asks step by step as before.

## The first times on the Mac mini, and the queue

whole-2, first jump 5 s after the door, 100 Mbit/s: Moser whole after 12.2 and 14.7 s where the live way took 9.3, Simon's spot by the pool after 10 for 1.6. **Not size: order.** By the lists and with 120 MB laid in, Moser lacks 3 MB until nothing is plainly rough and 11 to 13 until it is whole.

What held it up, all in `library.worker.ts`:

- Pieces of a place had the lowest rank of all in the one queue of what is read. Thousands of steps for the sun, mirrors and surroundings went before.
- Those had up to 96 requests on the line beside it.
- A place waited until the rush for outlines was over, up to 3 s.
- Rough forms came first only where more than 12 MB were missing.

**Now** the place has a queue of its own, only six other requests share the line until it is there (3 s at most), it waits for no rush, what is plainly missed sets out before the page has asked, and rough forms come first from 4 MB on. What the card asks for step by step comes from the store as well where all pieces of the step are on the disk: by count a third of all steps after 120 MB, and nothing they are written against has to be read.

**A leap without a card:** the real fetching and reading in Node, a line of 100 Mbit/s, 120 MB laid in, up to 4,000 steps of neighbouring places asked for beside it. All readers share one thread there.

|                            | before | now, nothing plainly rough | now, whole |
| -------------------------- | ------ | -------------------------- | ---------- |
| Moser                      | 10.0 s | 1.3                        | 2.5        |
| by the pool                | 15.7   | 2.2                        | 3.9        |
| a listed place, (120,-127) | 17.6   | 1.0                        | 1.0        |

The right lens in `expect` is out again: it asks for more outlines in the rush, and nobody has timed it by itself. Where a list tells what a place needs, `foreseen.ts` no longer looks as well.

Switch: `renderProbe.stepwise` has single steps come from the library only.

## The second times, and what a browser does that Node doesn't

whole-3 on the Mac mini: Moser whole after 13.1 s, the live way 7.5 to 8.0; the pool .1 and 5.2 for .6 to .8. The list of all that was on the line showed the store's pieces going out 32 at a time, each back after 25 ms, and then nothing for a third of a second: 15.5 MB took 6.3 s. In Node the disk is a table in memory, so the leap there had no such pause. `leapPage.mjs` plays it in Chromium with the real workers and the real shelf, and has it.

**Why.** The worker that fetches also reads the disk, and that holds it up. What a place has there already lies in thousands of small parts. Meanwhile it hears no answer from the line, and with only 32 requests out the line runs dry. The library has 96 out and doesn't notice.

**Now**

- Reads take parts together that lie within 256 KB (64 before), up to 2 MB, and after 12 ms the others have their turn. In small portions of 3 MB, first asked first read, it was slower: neighbours no longer came in one read.
- 96 requests at a time.
- One message for all pieces of a shape's lot. There were 10,844 at Moser, each with five trips between page, fetcher and reader; now 1,172.
- The page asks in the order of what is missed, not shape by shape.

**Tried and out:** the fine pieces wait until the rough ones are off the disk. The same stretch is then read twice, and the rough ones took twice as long.

In Chromium on four cores that also play the server, 100 Mbit/s, 120 MB laid in, 512 other steps wanted at any time:

| whole after | whole-3 | now        |
| ----------- | ------- | ---------- |
| Moser       | 8.5 s   | 3.0 to 3.7 |
| the pool    | 9.4 s   | 3.8        |

## The third times: what a list of a place can't hold

whole-4 on the Mac mini: at Moser 8 % of the shapes in view were wrong after 2 s, 27 % the live way, but the last of them came after 13.8 s, not 7.5. The pool is right after .1 s. Stills show what comes late: the blades of the lawn, stubs until 8 s.

**Why.** Blades are laid anew around whoever stands there (`src/plants/lawns.ts`). `foreseen.ts` read the places of copies from the shared table and passed over everything that travels, and it did not look at all where a place has a list.

**Now** it takes the places of such a set from the set itself (`rowsIn`), and carried things from where they are just then. Where a list is known it waits until that is in and then asks for what the list lacks. In a small scene with a set that is laid once the page stands, it names 30 of its 40 steps in front of the eye and none behind it; before, it named nothing.

**Not done:** letting every step that is plainly wrong go beside the pieces of the place. The sun's map and mirrors name thousands of those, which is what made whole-2 slow.

## Why the last of it came so late: it lay in memory

The Mac mini's lists showed shapes 5 to 30 m from the eye without a single step after 8 s, all of it "on its way", with the line long empty. They were the same shapes with the live way. Played in a container with the page's own store: all pieces were there after 7.4 s, and then went to the card a few megabytes a picture.

- A place has up to 237 MB on the card (Moser). A picture took in 2 MB, and up to 4 more before the next. That makes 60 to 100 pictures.
- They went in the order of the scene. The plants stand last in it, so the beds close by came last.
- All of it together took 182 ms of work, in software.

**Now** a picture takes in up to 48 MB of a place, for up to 10 ms, while the eye rests, and so on until the next is due. First comes what the first picture needs of all shapes, then the rest, both in the order of what is missed most. Walking and turning take the small shares as before. `renderProbe.sipped` switches it off. The marks "a place comes" and "a place is there" tell when the card has all that a list names.

| Moser in a container, 1 to 3 pictures a second | before | now   |
| ---------------------------------------------- | ------ | ----- |
| on the card after 5.3 s                        | 19 MB  | 108   |
| all that the list names                        | 13.9 s | 7.9 s |

The Mac mini has not timed it yet. It draws 25 to 60 pictures a second, so it gains less than that.

whole-5, with the blades but the small shares, was timed meanwhile: Moser all right after 10.4 and 11.6 s, the live way 7.5. Its second look came at .85 s, when little of the list was on the card, and a new list drops what is left of the one before. Now it waits until the list is in.

## Who has the line while a place comes

whole-6 on the Mac mini: at Moser 8 % of the shapes wrong after 2 s, 25 % the live way, but all right only after 11.8 s for 7.7 to 9.5. Small shares end the same, so there the card holds nothing up; it was the container's slow pictures. The line is full from the leap to the end. Until all is right it carries 60 MB from the store and 70 to 74 MB from the library beside it, for the sun, mirrors and surroundings.

- Of the first 23 MB of such a leap 16 came from the library. `rush` lets whatever is asked for go out at once, past the limit of six requests, and each leap began with one. A list brings the outlines itself, so where there is one nothing rushes any more.
- The limit ended after 3 s, and the second look needs longer. It is one request now, until the place is there or for 8 s.
- In Chromium with 512 other steps wanted at any time the library's part fell to 5 %.

**Tried and out:** closing gaps of 48 or 128 KB between pieces for fewer requests. The place then costs 64 or 119 MB for 46.

Still open: whether the 45 MB of the second look are all needed. It tests a ball against depth, and with the live way 452 shapes fail that test while the card misses nothing.
