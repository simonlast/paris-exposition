# Panes of one glass drawn at once

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "buttery smooth". In the air a picture has some 560 single draws. Most of them are glass: what is seen through is never joined with solid things, so each small pane was a draw of its own, and with the river's mirror two.

## Changed

- `src/renderer/seeThrough.ts` joins small meshes that share a finish and never move into one. A place says so with `drawTogether`. The panes of the pavilions on the Cours and the cathedral glass do.
- Windows that show the street, and those far away, counted as different shapes when each shop had made a plain sheet of its own. Sheets with the same numbers count as one now (`sameShapes` in `src/renderer/glass.ts`).

Lamps and other glass of more than 5,000 corners stay by themselves, as leaving them out when they are out of view is worth more.

Not one corner differs: a test holds every corner that is drawn, with its normal and colour, against the separate meshes. The joined copies still count as copies, so no new shader is needed. Within a finish the panes are drawn in one fixed order, as the copies of one shape were before.
