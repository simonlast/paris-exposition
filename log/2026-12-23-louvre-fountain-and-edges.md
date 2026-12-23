# Studium Louvre after its critique, and cut stone without knife edges

23 December 2026 · South esplanade

## Worked

- `hewn(shape, depth, r)` in `southKit.ts`: an outline cut from a block with its arrises taken off, exactly as large as `ExtrudeGeometry` without a bevel. Boxes already had rounded edges in the shader; arches, gables and prisms had none. Used on the court piers, the houses of the court, Mulhouse, Lyon and the Louvre. Don't use it where two pieces meet flush, or a groove appears.
- Enlarging A46181X seven times shows the iron fountain by the path: an arched body with a flared foot, a panel of relief, a tin cup on a chain, a stone block before it and a slab behind. Its two visible sides give its turn: it looks due west.
- The same plate shows brown laths crossed under the roof, all over the balcony, and a small square of them in each bay of the eave. They are real strips now, not a pattern on a coarse mesh.
- The cup of the urn is cut to flats and stands on a bell (A45506, A46181X).
- The panels above the windows held four figures under arches that no photograph shows. They now carry only the few shallow lines that can be seen.

## Inferred

- The foliage on the front of the fountain: worn relief is there, its drawing can't be read.
- The two bays of the balcony roof that no plate shows repeat the others.

## South walls toward the Invalides

- The copy of `pc-esplanade-day` in the repository is 907 px wide. The same print is on Commons at 3840 px, and there the walls can be read: iron cages before the lower windows, a band pierced by holes and slots across the great window of the library, small blocks under the coping of the cement wall, smooth surrounds and broad sills, a string course on the theatre. The bars and the triangles that stood there before were guesses. There are no joints on these walls: what looks like courses in the small copy comes from its compression.
- Commons refuses the original size at the moment and asks for its standard widths (`Special:FilePath/…?width=3840`).

## After the verdicts on Nancy and the court

- Three of four judges said the same: too dark in the shade, and carving that got too deep.
- White walls under a roof came out at a third of the light of the stone in the open. In the plate they have three quarters. `bounce` in `parisLight.ts` now goes far higher for these views (8 in A47125S, 4.5 in A73775XS, 9 in A47973), with a smaller `ev` so that the open stays the same. The walk is untouched.
- To compare such settings, let one page draw them all: a scene keeps its light until the photograph's id changes, so a trial must change that key too, or every picture after the first is a copy.
- Beside a plate in full sun, a carving that looks right alone looks puffy. Compare depth under the plate's own light, never on a sheet.

## Water lily garden

- Only one arch face is traced from a plate. Its veins at the same size on the other arches and the wall looked coarse, so those now take the sheet 1.6 and 2 times smaller, folded back at its top edge and level with a joint.
- The brown band at the foot of blocks below the street came from the splashed mud of the walls. Small blocks in a sunken garden are now `castBlock`, in the stone of the steps.

## Open

- The tall arch with a half dome west of the library, near (-71, 504) if it stands on the ground. Only this one view shows it, from behind.
- The three windows of the cement wall have a pale sheet behind the glass with cracks or folds in it. Ours are plain dark glass.
