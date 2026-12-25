# After a leap the picture comes before its surroundings

The card asks for finer steps of what is in the picture, and for eight times coarser ones of what
stands around the eye, so that nothing is bare after a turn. Both go into one queue, the roughest
first. Surroundings count there with half of how many dots they are off. So after a leap everything
around the eye that is 32 dots off comes before all in the picture that is less than 16 off, and
the picture seems to be finished only near the very end: 779 MB are sent at the Cours, 1,177 at
Moser's garden. That order is read from the code, how many of those MB the picture needs isn't
counted yet.

## Worked

- For as long as a leap (20 m or more in one picture) is unfinished, surroundings count with
  a sixteenth instead of half. It ends once less than 1 % of what
  is seen is too rough, or after 600 pictures. Walking and turning stay as they were.
- `renderProbe.sameRank` draws the old way, to time both on one copy.

## Did not work

- The example scene cannot show the gain: its leap needs only 1.9 MB and both ways finish in the
  same picture. So nothing is proven yet; the leaps at the Cours, the esplanade and Moser's garden
  on the Mac have to tell. If they are not quicker there, take it out again.
