# Shop windows mirror a street that was taken ahead

On a fast walk 36 % of all pictures drew the fair once more, or twice, for shop windows, though
clear glass sends back only a few hundredths of what stands opposite.

## Worked

- **The street opposite comes from files.** Every 12 m of front share a picture to the left and one to
  the right, 384 by 240 dots, taken once by `tools/makeMirrors.mjs` on a hosted Mac together
  with those of the pools. `src/baked/streets.json` names them. They are fetched from 30 m on, those in view
  first, and unpacked beside the page.
- **One file holds light and distance**: light in the three colours, distance in the fourth number, in
  steps of 3 %. So one dot of the picture on the card is 4 bytes instead of 8. There is
  room for 256 halves with nine times as many dots each (94 MB instead of 42). On a walk through the
  whole fair up to 227 are in view at once, so 128 of them would have been fetched again and again.
- **The ray is marched**, in even steps as seen from the seat, until it goes in behind something. Four
  fixed rounds towards the distance they met left specks, and stripes beside whatever stood close.
- **Clear glass gets a mirror of its own only from 240 pixels on**, silvered glass from 36 as before.
  At five windows of the fair the two could not be told apart at walking distance. Counted on
  the last 2.2 km of the fast walk: 0.09 passes through the fair a picture instead of 0.42, and
  none in 93 % of the pictures instead of 64.
- In the small test scenes a street from files is the same to the last bit as one that was drawn, in the
  old way of drawing and in the new.

## Traps

- A canvas rounds colours that share a dot with a low fourth number. The files are written from the
  numbers themselves, and unpacked with `premultiplyAlpha: 'none'`.
