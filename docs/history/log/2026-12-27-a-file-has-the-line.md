# A place's file has the line for itself

27 December 2026 · Draw extreme detail everywhere efficiently

A jump to A45494 took 10 s until it was complete, though that place has a file of its own (Mac mini, 55.22, 100 Mbit/s). Every request was traced: the file has 25.9 MB and would take 2.1 s alone, but was there only after 6.4 s. Beside it the page had asked for 40 MB in some 1,600 small parts. So a file was hardly worth having: of 30 jumps, those with one were no better than those without.

What the code did:

- What a view misses is asked for from its first picture on, and the file tells what it holds only once its beginning is there. All that was asked for before that came twice.
- What is not in the file, such as things hidden behind others or out of view, set out at once and shared the line with it.
- Up to 256 pieces of the file held places in the queue while their part was still on its way.

Now, in `src/marquetry/library.worker.ts`:

- Until the file's first complete picture is there (9 MB at most) nothing sets out beside it but an outline that all else waits for. Until the rest is there, only what is over 4 times too rough in view. So whoever turns away from the photograph gets what they see there before the file is whole.
- As soon as the file has told what it holds, single steps of that are given up (`comesAnyway` in `src/marquetry/store.ts`). One that had set out already does no harm.
- Pieces of a file have a queue of their own and join it once they are here.
- Whoever leaps to a place without a file ends the one that still comes (`leave`). Before it came to its end beside whatever the new place needed.

For the file the page opens with nothing changes until the door opens. After that the same holds for it.

**Not drawn or timed:** a container's pretended card doesn't tell what a view misses, so there was nothing to compete with there. The live page works with this worker in a container.

**Tried and dropped the same night:** keeping the rough steps of the whole fair off the line after a leap (a9d03c46c). On the Mac mini it changed nothing: 1,390 of 1,650 requests stayed the same.

**No files for all 289 places so far.** Whether they are worth 8 GB can be judged once a file does what it can.
