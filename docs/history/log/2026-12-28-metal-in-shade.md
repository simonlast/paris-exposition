# Metal in shade is no longer painted

Three keeps the whole colour of a metal in `material.diffuseColor` since 0.187, and the part that is matte in
`material.diffuseContribution`. The shared shade (`src/renderer/shelter.ts`) and the light of rooms
(`src/renderer/roomLight.ts`) used the first. So gold and bronze in shade wore a coat of matte paint over their
reflection. Now they take the second.

Drawn before and after: the lamps and river figures of the bridge are deeper and browner, the gold of the wreath is no
longer flat yellow, and the brass letters MAROC stand out from their door, where they had the same tone as the
ground. Lamps of iron show light and dark sides.

Also tried for all metals: the mirror of sky, trees and paving that the mother and child has (`castMirror`). It put half of the
paint back, and the letters MAROC vanished again. The scene mirrors its own sky and walls in metal already
(`mirrored` in `shelter.ts`), so the plain way stays. The mother and child keeps hers, as approved
(`OWN_METAL`).
