# What the store throws out and takes in again

The Mac mini counted 43.6 GB into a store of 1 GB in one opening and four minutes of walking. A walk
of 30 m in the example valley, which needs 26 MB, with less room than that:

| Room  | Share for views | Sent   | of the eye | of that twice | Too rough | Coarser by |
| ----- | --------------- | ------ | ---------- | ------------- | --------- | ---------- |
| 19 MB | 0.94            | 6.0 MB | 2.3        | 0.1           | 0.12 %    | 1.21       |
| 16 MB | 0.94            | 14.5   | 8.4        | 4.9           | 0.89 %    | 1.38       |
| 16 MB | 0.86            | 12.6   | 6.6        | 3.2           | 0.50 %    | 1.51       |
| 16 MB | 0.80            | 9.7    | 4.4        | 1.3           | 0.27 %    | 1.61       |

## Worked

- `store.counts = {}` counts who asked for what comes (eye, sun, around, ahead, first) and what came
  twice. `renderProbe.share` and `noAhead` try other ways on one copy.
- Nearly all that comes twice left when everything was as coarse as when it came back, at most 20
  pictures before. It was a little too fine to be needed, and a step later it was needed again. That
  begins once about a tenth of the room is left over, and not before.
- What stands around the eye is 40 % of all that is sent while walking, though it may be 8 to 20
  times coarser. Hardly any of it comes twice.

## Did not work

- Letting go first of what is furthest from being needed: 2.5 MB came twice instead of 0.1 with
  19 MB of room, and no less with 16. The longest unused goes first, as before.

## Not known yet

- Where the fair on the Mac stands in this table. More room to spare makes shapes coarser, so it
  is not done before that is known.
