# Parts of a file come side by side

24 December 2026 · Open the scene faster as detail grows

## Worked

- Shapes come in blocks of 32 KB, and Chrome's own store lets only one request at a time through for each file. Tried from a container on the live files, 24 blocks of one file: 620 to 830 ms, and 53 to 77 ms with `cache: 'no-store'`.
- The blocks have a store of their own now (`src/marquetry/shelf.ts`), one file of the browser's private disk, written and read by the worker that fetches them. 4,000 blocks of 32 KB took 100 ms to write and 18 ms to read. The Cache API took 1,500 and 630, IndexedDB 610 and 230.
- Each block has a sum, so one that the disk did not get whole is fetched again. At 1.5 GB it begins anew. Without such files, or in a second tab, blocks are fetched each time.
- The rough shapes of the whole fair, 150 MB, come ahead in whole files. They go into the same store, block by block, and a file that is there whole counts as fetched. Tried with the worker alone in Chrome: the second visit asked for nothing at all, neither ahead nor for 281 steps. Left as they were, they would have gone into Chrome's store, where the blocks no longer look.
- On the Mac mini the store always opened. Two cases were wrong and are mended. A second tab, or a browser without such files, fetched 450 MB again at each visit, as parts went past Chrome's store too. They only do so now while the store of our own takes them. And with a full disk whole files went on coming for nothing, 785 MB with 100 MB of room. That stops now at the first write that fails, and what is there can still be read.

## Did not work

- Release 44 asked for 443 instead of 719 MB before the first view, but on the live address the Mac mini needed 39 s instead of 33. That run looked at 19,461 answers from between page and network, which switches the browser's store off, so it says nothing about this.
- A server beside the page, even one that waits 20 ms, does not show this: it speaks HTTP/1.1, with six requests at a time. Measure on the live address, and with the browser's store on.

## Open

- The time on the live address after this is published.
