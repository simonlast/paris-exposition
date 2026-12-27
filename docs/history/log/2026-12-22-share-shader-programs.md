# The bridge view draws in 35 ms instead of 85, with fewer shader programs

22 December 2026 · Speed and loading · PR 18

## Worked
- Chrome on a Mac keeps at most 96 graphics pipelines. A frame that needs more builds some again every time. Adding unused ones to fast views on GitHub's Mac made each jump by 25 to 40 ms at about 85.
- The ten Italian finishes now share one program, most Cours-la-Reine finishes share another, and every level of a tree shares a third. The bridge view went from 86 to 71 pipelines and from 85 to 33 to 37 ms.
- Close views of Italy, Japan and the Cours differ from before by at most one level in 255, and views of trees by at most four levels in three pixels.
- Finishes without shader code of their own differ only in their maps and colours. [alike.ts](../../../src/renderer/alike.ts) gives each the ones it lacks, in white or flat, and stores the vertices of one program in one format. Avenue 81 to 73, river 108 to 92, Cours 111 to 95, map 122 to 103, with the same pictures.
- A finish with a light of its own (the shop windows, the shaded floors, the paving under the portal, the local sun) and the same finish without now share a program. The light is a uniform that is off ([roomLight.ts](../../../src/renderer/roomLight.ts)). Avenue 70, river 86, Cours 89, map 94.
- `npm run perf:check` counts pipelines per view and fails a change that takes one past 80.
- More finishes joined by a uniform: road and pavement, monuments and the far skyline, the statues, both garden galleries, gravel and leaves. `alike.ts` now also draws single things as a set of one where the same finish draws sets, gives small flat-faced and two-sided plain pieces normals and backs of their own, and joins finishes with rare maps. The river's lamps share the program of the near ones. Avenue 69, river 77, Cours 79, map 81.

## Did not work
- Hidden triangles looked like the cause and were not. With one triangle a draw, the bridge view still took 64 of 97 ms.
- Plain finishes for things under five pixels wide. At real sizes they saved nothing on the river, one or two on the Cours and at most eleven on the map, and changed up to 1,600 pixels.
- Drawing in program order alone would not help once a frame needs more than the cache holds.
- Building the bridge before the trees, to load sooner, had quietly taken the fallen leaves off the ground. No test saw it, only a picture beside the release did. The leaves are now laid after the trees and the build stops if there are none.
- Backs of their own for the leaves of the Cours pavilions. The palms at Monaco lost some fronds from afar, and we did not find out why, so those leaves stay two-sided.

## Open
- The map (81) is just over. The landing stones, the window glass and the leaves of the Cours pavilions, and the DELZA variants could still join.
- Two lawns in the forecourt south of the kiosk are drawn pale. Their geometry is green, but the facade finish ignores vertex colours.
- The garden and esplanade are under the limit but took 45 to 49 and 38 to 46 ms on that Mac, so something else is slow there.
