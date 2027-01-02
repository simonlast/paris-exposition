# What the opening leaves behind

- **Found** on the Mac mini with 55.8: the page held 5.4 GB at rest and 3.5 once the browser was made to clear up. The
  same with the live site in a container and a pretend card, in two minutes: 902 MB of objects and 1,828 MB of lists,
  365 and 832 after clearing up. So 1.5 GB that nobody reads any more.
- **Whose:** thirty places that each prepare something at the opening. The largest are one list of 128 MB for joining
  shapes, answers of workers (about 300 MB together), the layout of the store (125 MB) and the flags' cloth (62 MB).
- **Why it stays:** the browser looks for dead lists when much new is asked for. After the opening little is, and a page
  that draws all the time never counts as idle.
- **Now:** `clearUp` in `src/marquetry/handed.ts` asks for 1 GB once the opening is over and gives it back at once. Nothing
  is written there, so it takes no memory, but the browser counts it and looks. In the container 881 + 1,862 MB fell to
  378 + 907 within 9 s, and the search held the page for 40 ms at most in one go. 512 MB were not enough.
- **Not done:** giving back each of the thirty lists by hand. That would leave the 500 MB of objects.
- The Mac mini has not measured it yet.

## Why it cleared up only sometimes

On the Mac mini the page was at 4.1 to 4.3 GB after three openings and still at 5.7 after two. Found with the live site in a container: a small thing made just before (the canary) can go in a search of new things alone, half a second later, with everything old still there. The page took that for a whole search and stopped asking.

Now only a thing that has been held for 10 s tells, and 2 GiB are asked for at a time instead of 1, which twice did nothing. Two openings in a container: lists and objects 2.5 and 1.9 GB before, 1.23 and 1.30 GB 9 s later. It holds the page once, for 0.11 to 0.14 s there. The Mac mini has not tried it.
