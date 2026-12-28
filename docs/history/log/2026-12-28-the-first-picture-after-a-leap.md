28 December 2026 · Keep nearby detail loaded while turning

## Found

On the Mac mini one picture after a leap takes far longer than its neighbours: some 220 ms at the bridge and up to 227 in Moser's garden. The page of 55.43 without a card shows the page's own share of it (five times as long as on a Mac): 457 ms at the bridge. That one picture drew the river's mirror (161), the mirrors of shop windows (148), the crisp shadows (47) and the view.

Mirrors were meant to wait while a new place comes in. But that was found out only when the view itself was drawn, which comes last. So the first picture, the dearest of all, never knew.

On the bridge the river's mirror was drawn for nothing: the shops hide all water. The card can tell that, but was asked only with that same picture.

## Changed

- `landing()` in `src/marquetry/joined.ts` is true from the first picture of a leap on. Mirrors of windows and pools then come one by one as they did from the second.
- After a leap the river's mirror waits until the card has told whether any water shows, for five pictures at most (`awaited` in `src/renderer/glimpse.ts`). Until then water has the light of the sky, as it has when one turns quickly.
- Gaps that cost time (`burdened`) wait for up to 60 pictures after a leap while the new place still lacks something. On the Mac mini the leap to A45549S had gone from 0.66 to 1.55 s when they were filled beside it.

The same page with this: 122 ms for 457 at the bridge, 115 for 164 at Moser.

`renderProbe.mirrorsAtOnce` and `renderProbe.gapsAtOnce` bring back the old way.

## Open

- In Moser's garden the still mirrors of the pools take two long pictures some 1.5 s after a leap (each about 150 of 220 ms without a card), as everything they show is met for the first time.
- Clearing away memory once took 343 ms there, at another try 113.
