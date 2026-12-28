# Large forms bring their simpler ones

28 December 2026 · Open the scene faster as detail grows

- **Read** in the mini's second visit of 55.43: 0.18 s of the page's thread goes into simplifying shapes for the distance (`tierShapes`), although the build ships 1,249 of 1,253 shapes with that done.
- **The four others** are the largest forms of the pavilions that come from a file of their own (209,262, 109,944, 28,779 and 26,619 corners). The build records shapes under the name they are built by, and those have none there, so their tiers were thrown away.
- **Now** the tiers of such large shapes are shipped too, known by what is in the shape and by its size (`formName`). A shape that isn't found is simplified on the page as before.
- The shapes are the same to the last bit (`workshopParts.test.mjs`). The ready-made files change, so the Mac has to make them anew.
- **Corrected** the same day: the build also wrote down again what had come with its shape, so the finished shapes grew by 22 MB. Now only tiers that were made while the scene was put together are shipped this way (`came` in `made.ts`).
