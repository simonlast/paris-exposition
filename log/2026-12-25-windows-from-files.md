# Shop windows mirror a street that was taken ahead

On a fast walk 36 % of all pictures drew the fair once more, or twice, for shop windows, though
clear glass sends back only a few hundredths of what stands opposite.

## Worked

- **The street opposite comes from files.** Every 12 m of front share a picture to the left and one to
  the right, 384 by 240 dots, taken once by `tools/makeMirrors.mjs` together with
  those of the pools. `src/baked/streets.json` names them. They are fetched from 30 m on, those in view
  first, and unpacked beside the page.
- **One file holds light and distance**: light in the three colours, distance in the fourth number, in
  steps of 3 %. So one dot of the picture on the card is 4 bytes instead of 8. There is
  room for 256 halves with nine times as many dots each (94 MB instead of 42). On a walk through the
  whole fair up to 256 are in view at once, so 128 of them would have been fetched again and again.
- **The ray is marched**, in even steps as seen from the seat, until it goes in behind something. Four
  fixed rounds towards the distance they met left specks, and stripes beside whatever stood close.
- **Clear glass gets a mirror of its own only from 240 pixels on**, silvered glass from 36 as before.
  Beside a true mirror a front in the Cours, twenty metres off, shows the same sunlit ground and
  leaves; a trunk or a red wall far behind is weaker. Counted on the last 2.2 km of the fast walk: 0.09
  passes through the fair a picture instead of 0.42, and none in 93 % of the pictures instead of 64.
- **Each floor has a seat of its own**, 1.5 m above the lower edge of its panes, and the lowest choose
  first. At first a seat stood in the middle of the first pane that came, up to 6 m higher than the
  others: a glass hall on the Cours looked out from among the leaves and was plain green.
- In the small test scenes a street from files is the same to the last bit as one that was drawn, in the
  old way of drawing and in the new.

## Traps

- A canvas rounds colours that share a dot with a low fourth number. The files are written from the
  numbers themselves, and unpacked with `premultiplyAlpha: 'none'`.
- GitHub's Macs dropped the page at the first pool, eleven times out of eleven. Ordinary machines draw a
  street in some ten seconds and a pool in half an hour or more, twenty at a time.
- Whoever looked round so that the shapes came also drew the mirrors of every pool nearby, each half an hour in software. Sixteen machines had taken seven windows each after 90 minutes. `renderProbe.withoutMirrors` leaves those out: some twenty seconds a window.
