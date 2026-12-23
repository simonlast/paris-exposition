# The tab icon is a plain cut from the poster

23 December 2026 · Interface

## Worked

- Simon: "i didn't want you to reinterpret the poster, just crop a nice part of it". The tab now shows the large rose of the basket, cut out of `public/poster.jpg` and made smaller, with nothing redrawn (`node tools/tabIcon.mjs`). The home screen icon stays the dancer, also a plain cut.

## Did not work

- The dancer, the basket, the face and the dress at tab size: none can be told at 16 pixels. The gazelle can, but it is black.
- [Redrawing the figure as one shape](2026-12-23-tab-icon.md), which Simon turned down.

The addresses in `index.html` carry `?v=2`, because the site's host lets browsers keep a file of the same name for four hours.
