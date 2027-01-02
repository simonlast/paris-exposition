# Panes of street lamps drawn at once

27 December 2026 · Make trees and walking faster

The clear panes of the street lamps were drawn one lamp after the other, 38 to 61 draws a picture at the entrance, the bridge and Moser's garden. What is seen through is never joined with other things. The panes of each kind of lamp are now copies of one mesh (`src/places/gates/streetLamps.ts`), one draw for each kind.

They need a shader for copies, so a release with this needs its shaders made again.

A repeated mesh needs `userData.customFinish`, or `src/places/district.ts` paints its finish as a wall. The first version lacked it. As the lamps share their glass with the pavilions on the Cours, all of those lost their panes. A build that ran in a container showed it as a shader error before the release. No unit test had asked.
