# The work around shapes that come

On the Mac 7.9 ms of a picture on a fast walk went to "sending shapes", but only 2 ms of that was
sending. The rest was lists, questions and searches around it. `node tools/ownWork.mjs` opens the
whole fair with a pretend card, walks through it and tells which function takes how long, so this
work can be found in a container. Its times are about three times those of the Mac.

## Worked

- **Only what moved is sent.** The list of places that the card chooses from was sent from the first
  change to the last, 3.8 MB in every picture. Blocks of 32 places are kept apart now, and a copy
  that stands where it stood is no change. Almost nothing is left to send.
- **A worker counts who needs what.** The card tells how much each view needs of each step, and the
  page walked through 100,000 steps for it (`src/marquetry/needs.ts`, `counting.ts`).
- **Finding room** looks at four rows at a time and goes through the list once
  (`src/marquetry/room.ts`). In 71,164 tries it found the same places as before.
- **Questions to every group of things**, for each mirror, look up only what is used and make
  nothing. What each draw reads is looked up without making anything too.
- **One budget of time per picture** (`src/marquetry/budget.ts`). A picture that took longer than
  usual before its shapes come takes in as little as a quarter of the usual share, a quick one up to
  twice as much. Together it is as much as before.
- **Steps that got lost on the way.** On GitHub's Macs a leap to a place that was told before ended
  with 1.6 to 4.1 % of its pieces too rough. What waits for more than 30 pictures is given up, so
  that whoever still misses it asks again. But what is fetched ahead of a leap was asked for once
  only. Some 300 steps were lost so. Now it looks again after such a loss, and the test is at 0.
- **More at once after a leap.** While much of the picture is too rough, up to four times as many
  shapes are taken in, though each picture then takes longer. Not measured on the Mac yet.
  `node tools/proof.mjs arriving` tells now what a slow leap waited for.

## Did not work

- Drawing the glass of many street lamps at once: 73 of 238 single draws in a picture, but under
  2 % of the page's time.

- `wayOf` and the questions of mirrors cost as much as before, by the profile: the time goes into
  reaching thousands of objects, not into the sums.
- A quicker `cover.ts` of my own. The interface thread's, made at the same time, is quicker still
  and gives the same answer, so that one stays.
- Moving the whole renderer into a worker wins nothing by itself: all of this would then stand in
  the way of the pictures there. What helps is to take parts out, and to go through the scene fewer
  times.

What it saves on the Mac is not measured yet.
