# The card keeps up while the page opens

Release 52 holds a gigabyte more on the Mac's graphics process than 50, "other unmapped". The mini saw
it come within half a second, as the first shapes go to the card, and stay.

## Worked

- While pictures are drawn no more shapes go to the card when 48 MB wait there. The loop that sends
  what the first view needs (`bring`) had no such limit, and sent up to 32 MB every few
  milliseconds. It has the same one now, with `Card.weigh`, as no picture tells there when the card is
  through. With the limit set to 1 MB for a trial it still ends and all is there.

## Not known yet

- Whether this is the gigabyte. The example scene has 40 MB in all and never comes near 48. The
  loop is older than 52; what is new there may only have made it send faster.
