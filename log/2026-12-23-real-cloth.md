# Real cloth, first in the Dumas window

23 December 2026 · Pont Alexandre III, Dumas (MAD-Dumas)

After Simon, 02:55 UTC: the clothes in the shops "look very stiff and fake".

## Worked

- `tools/storefront/drape.mjs`: one way of making cloth for the whole fair. A garment is cut flat, sewn, held where the plate shows it held, and falls over its stand until it lies still. Each stuff has its own weight, stiffness and grip. The folds come from the fall, and no wave is drawn by hand.
- The hollows are read off the plate and only push the cloth while it falls. After that it lies as it wants, so they come out as real folds in the right places.
- The print is cut with the cloth, so it bends into every fold.
- The gathered gowns are drawn in under their foot. That gives the puffed hem in the photograph.
- The straight dresses have a front and a back, open cuffs, and turned hems 1 cm deep instead of paper edges.
- Close shade in the folds comes from 80 pictures of the garment alone (`openness`).
- `woven` in `src/shopStock.ts`: threads show up close, and velvet and silk get their own light along the edge.
- The flowered print is drawn flower by flower (`dumas_roses.py`): the plate gives the kind, place and size of each rose, bud, hydrangea and tassel; petals, small leaves and stalks are drawn as such chintzes have them. One drawing prints in three colourings.
- A gown tied under its foot, with 30 cm to spare, balloons at the hem as in the plate.
- `day_dress.mjs`: a first dress on a figure, over the closed bodies of `mannequin.mjs`. It hangs from the shoulders by its own weight and lies still in 45 seconds. Lina Mouton gets it next.
- `tangles` counts the threads that run through the cloth. Each frame the solver draws caught folds back out. In the day dress this and a better start took it from 350 points to 28, all under the arm at the waist.

- Siégel's reclining figure: `siegel_skirt.mjs` cuts the skirt as a tube round both thighs, smooth over the knees and gathered at the hip, with the satin gore and its petals. `flatten` lays the shape on her out flat, which took away hard creases across the slant.
- Fourrures MAX: `max_cape.mjs` cuts the white coat and the circular cape, which falls over her raised forearm.
- Batik français: `batik_dress.mjs` cuts the lattice dress and the long waistcoat over it. The waistcoat falls over the dress as it came to rest.
- Becker: the painted cape and the robe under it fall over her bent arm. Fourrures Weil: cape and coat fall as skins, slim and near black as in the plate, and a stole that the plate does not show is gone.

- Lina Mouton: `bride_dress.mjs` cuts the white dress and its full sleeves, set into the armholes of the dress itself. Sash and ribbons are gone, because the plate shows only one round ornament at the waist.
- À la Reine d'Angleterre: `coat.mjs` cuts a closed coat, wide sleeves and a standing collar for any figure. The mink is slimmer now, its skins run straight down, its raised sleeve is drawn in at the wrist and its collar stands up to the hair, all as in Maciet 309-19-15. MAX's black coat uses the same cut.
- MAX, the far figure at the river: a falling jacket with the pale bands CNAM-XI-23 shows down its side, lying on the cloth as strips cut from its own rows. They were loose rods beside a stiff cone before. That the bands are sewn on, and the look of the front, are inferred.
- A collar whose foot sinks into the gathers of the coat leaves two loose ends on the breast. `drop` in `standing` lifts its foot in front and keeps it low behind, where the coat opens at the nape.
- The sleeve must reach the wrist along the line of the hand, or the end of the forearm shows above the cuff.

They are baked in their shops. Seen alone in daylight from the front, both sides and close up: the skirt at Siégel lies as in MAD-Siegel, with a few caught threads in the gathers at the hip.

## Did not work

- A skirt cut as one open sheet, held at its edges: it hangs like a hammock, with folds across.
- Starting a dress wound round the shoulders, with a side seam on the crest of a fold, or with folds under six cells wide: it comes to rest caught in itself.
- Links solved row by row drag every fold to one side. Links that share no point are now solved as one group.
- Turning the order round at each step feeds the cloth with speed until it bursts.
- A contact gap under 0.88 of the grid lets folds pass through each other.
- Tones traced from the plate. At 2.5 mm to a pixel the traced patches read as camouflage, in any colours. Knowing what each patch is, and drawing that, solved it.
- A sleeve laid edge to edge with the armhole: a dark line shows all round. Set in 7 mm under the edge it closes.
- Finding out late that a tube of cloth faces inwards: `emit` lights the other side, so it comes out grey. `turned` in `tailor.mjs` sets it right.

## Open

- The window is darker than in the plate. The light thread has the question.
- Colours of the prints are inferred. The plate is black and white.
- Thin cloth that lets light through is not made this way yet.
