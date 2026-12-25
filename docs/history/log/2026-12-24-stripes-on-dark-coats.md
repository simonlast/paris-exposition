# Pale stripes on dark coats, 24 December 2026

From about 30 m on, the dark coat in Boutique Simultané showed pale stripes that shimmered as one walked up, and the big pot pale specks.

## Worked

- **The cause is the shop's picture, now seen and not only inferred.** Every shop has one picture with all its prints and swatches, 2 to 4 dots apart. From afar the card reads a small copy of it, in which one dot covers 8 to 32 dots of the original. At the rim of a swatch that dot holds the neighbour's colour too: cream crêpe lay beside felt, felt beside wool.
- **Simultané:** wool, felt and crêpe have 32 dots of their own mirrored cloth round them (`give_room` in `simultane_prints.py`). The scans that script needs are not in the repository, so the three swatches were laid into the finished picture; elsewhere it differs by 2 of 255, from saving it again.
- **All 19 shops had it**, most of all Weil's velvet, the enamel shop's curtain, and iron and porcelain. `tools/storefront/clear_rims.mjs` finds plain swatches whose surroundings have another colour and reads them 12 dots further inside. It moves the finished shapes along, so no shop is baked anew, in 8 s for all. Prints, letters, tickets and pelts stay as they are.
- Seen from afar (100 dots high, against the same display drawn 900 high and made smaller), every shop comes closer. Dots more than 25 levels off: MAX 1,631 to 1,189, Herbst 1,041 to 711, enamel 761 to 596, Kiss 601 to 414. Close up the mean change is under 2 of 255. Fine pale lines in Weil's velvet, seen even close up, are gone.
- `tests/clearRims.test.mjs` fails when prints are packed anew without this step.

## Did not work

- Judging by the corner a piece is painted from. Many plain pieces read one single point at the corner of a swatch. That looks dangerous but is not: a single point has no size, so the card always reads the finest picture there.
- Fine patterns and pelts still sparkle a little from afar, as three.js reads any fine picture.
