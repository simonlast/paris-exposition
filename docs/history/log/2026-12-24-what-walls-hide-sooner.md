# What walls hide, found in a third of the time

Each picture, `src/renderer/cover.ts` draws up to 256 walls into a small depth picture on the
processor, to leave out what stands behind them. On the fast walk of the Mac mini `fill`,
`prepare`, `flat` and `hidden` took about 1.4 ms of a picture together.

## Worked

- A wall that nearer ones hide already is not drawn. That was asked of triangles, not of boxes.
- Every edge of a face goes once through the rows that it crosses, where each row used to ask all
  edges. Cells that lie wholly inside are filled in a loop of their own.
- The 26,600 walls of the fair are looked through once every 4 m. Between, only those that can be
  large enough from there are looked at: some 750. Nothing depends on the way there (a test holds
  a walk against a fresh look at every step).
- Nothing is made anew for a face, so there is nothing to clear up.

Proof: the walls of the whole fair and the way of the fast walk were taken from the page and both
versions run in node. Every one of 361 million cells is the same in 5,639 pictures spread over the
whole walk, and so is the answer for 18,327 boxes in every fifth of them. After the last change
the same held for 1,900 pictures in runs of a hundred. Preparing a picture took 4.6 ms before
and 1.4 after on a container's processor. The Mac mini has not timed it yet.

## Did not work

- Timing pictures 6 m apart showed no gain from the kept list, as it was made anew for each.
  Judge what is kept on steps as long as a real frame's.
