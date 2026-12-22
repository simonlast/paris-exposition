# The bridge view draws in 35 ms instead of 85, with fewer shader programs

22 December 2026 · Speed and loading · PR 18

## Worked
- Chrome on a Mac keeps at most 96 graphics pipelines. A frame that needs more builds some again every time. Adding unused ones to fast views on GitHub's Mac made each jump by 25 to 40 ms at about 85.
- The ten Italian finishes now share one program, most Cours-la-Reine finishes share another, and every level of a tree shares a third. The bridge view went from 86 to 71 pipelines and from 85 to 33 to 37 ms.
- Close views of Italy, Japan and the Cours differ from before by at most one level in 255, and views of trees by at most four levels in three pixels.
- `npm run perf:check` counts pipelines per view and fails a change that takes one past 80.

## Did not work
- Hidden triangles looked like the cause and were not. With one triangle a draw, the bridge view still took 64 of 97 ms.
- Drawing in program order alone would not help once a frame needs more than the cache holds.
- Building the bridge before the trees, to load sooner, had quietly taken the fallen leaves off the ground. No test saw it, only a picture beside the release did. The leaves are now laid after the trees and the build stops if there are none.

## Open
- River (108), Cours-la-Reine (111) and the map (122) are still over. The DELZA shop finishes and the plain ones with different sets of maps are next.
- The garden and esplanade are under the limit but took 45 to 49 and 38 to 46 ms on that Mac, so something else is slow there.
