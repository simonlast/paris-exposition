# Joined drawing takes less memory and opens sooner, and a check looks for lost parts

22 December 2026 · the whole scene · renderer

## Worked

- **One copy of like shapes.** The houses of the city and their shade had the same corners twice, and so had other parts that differ only in their shadows. They now share one list. That is about 240 MB less on the graphics card.
- **The originals go.** Once shapes are joined, the arrays they were built in are dropped, unless something that is drawn by itself still uses them.
- **Joining is faster.** Finding the box round each shape read one number at a time. In a cloud container the whole step went from 4.1 to 2.7 seconds.
- **A check for lost parts.** `npm run check:joined` opens the scene twice, joined and with every part drawn by itself. It counts each part and compares four pictures. None of 13,265 parts was lost or drawn twice. With the fault of release 16.1 put back, where large plants lost most of their leaves, the check fails and names 199 of them.
- **The new core**, behind `?core=new` in the address: large shapes are cut in pieces of about 500 triangles, each with simpler steps ([clusters.ts](../src/renderer/clusters.ts)). Every piece takes the step that is wrong by less than half a pixel. The cutting runs in workers after the scene opens. Ten views in a cloud container looked as before. A test on a real graphics card found four places that do not, see below.
- **Only what is in view goes to the card.** On the bridge a frame sent a list of 227,000 pieces, of which about 12,000 were drawn. It now sends 27,000 in a few more calls. The bridge view had become slower with joined drawing, and this is the likely reason. Not timed on a Mac yet.
- **Places can come one at a time.** A third of the scene joined at the start and the rest added in two steps gives the same five pictures as joining all at once: the worst patch of 20 pixels differs by 3 of 255. Shapes go to the card in parts of a chosen size. The opening does not use this yet.
- **Finishes that differ in a few lines share a shader** ([blend.ts](../src/renderer/blend.ts)), and normals have one format. In a cloud container the programs and layouts a view needs went from 98 to 83 on the river, 104 to 87 at the Cours, 100 to 82 on the map, 108 to 89 in the west and 93 to 78 in the Gant garden. The six views of `check:joined` match separate drawing. Not timed on a Mac yet.
- **The four places where the new core looked wrong** are changed: thin sheets keep their outline, reliefs keep their light, and shapes that cast shadow follow a fifth of a dot of the shadow map instead of half. In software drawing the crossing, Redfern and gallery now match. A second test on a real card is due.

## Did not work

- **Letting the graphics card choose the pieces.** On a hosted Mac, 16 times the garden's triangles took 38 to 48 ms with the two WebGPU ways that come with three.js, and 16 ms with our pieces in WebGL. [coreTrial.mjs](../tools/coreTrial.mjs) repeats it.
- **One weight for tone and shape alike.** Flat walls lost their baked light when they were simplified. A wrong tone now counts by the size of the triangles it spreads over.
- **Taking the sun's distance for the detail of shadows.** Shelves in the shop windows lost theirs. A part of a dot of the shadow map is the measure now.

## Open

- The new core is not the default. Measured in ten views and six movements it equals the present drawing nearly everywhere, and a blind judge preferred each side seven times of sixteen. But a striped awning at the crossing is torn, the Redfern relief goes soft, a roof ridge is lost from high up, and a shadow in the gallery changes shape.
- River, Cours, map and west still need a few more than 80 pipelines. What keeps them apart now is mostly vertex layouts.
