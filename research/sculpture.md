# Statues and carvings solved from photographs

All pieces, taken and open: [statues.md](statues.md). Method: `tools/sculpture/README.md`. Places: `src/sculptureSites.ts`.

## Mother and child, Lambert garden

- By **Auguste Guénot** (1882 to 1966), 1924. A life-size bronze stands in the foyer of the Marseille opera house. A shared set of 3D points puts that cast and the garden figure within a few pixels of each other. It is not Joseph Bernard's "Femme à l'enfant" (1912), which it resembles: that misses by 98 to 165 pixels.
- Photographs: the Marseille cast, 1 February 1937, Archives de Marseille 89 Fi 43, Licence Ouverte 1.0, which gives the form; and Roger Dumas, A45593S and A73232XS, 22 June 1925, Musée départemental Albert-Kahn, CC BY-SA 4.0, which give the place, size, turn and colour. The shape and maps carry CC BY-SA 4.0.
- Rights: Guénot's work is probably protected in France until the end of 2036. Simon was told on 22 December 2026.
- His style, read from the 1937 photograph: head bowed so deeply that the hair fills its top half, with a parting and flat combed bands and a low roll over each ear; a short broad mask of a face with a straight nose, heavy lids and small closed lips; round, set-off breasts wide apart, crisp below; one sharp crease under the ribs, deepest at the flanks, above a long flat belly; limbs like smooth columns; a ball of a skull on a plain, full child.
- Shape: TRELLIS.2-4B (MIT) with DINOv3 features, from the 1937 photograph; hidden limbs, and her head as seen in the photograph, painted with FLUX.2-klein-4B (Apache 2.0). The breasts, waist crease, plain limbs, neck, shoulder slope, rolls of hair and the child's skull were then shaped by measurement from the photograph (`tools/sculpture/lambert/`).
- Seen in the photographs: her whole front and right side, the pose, hair and bow of the head, all four arms, the child's back, the base. Inferred: the knot at the back of her hair, her back and left side, the back of her left hand, the child's face and front, and the neck where the head shades it.
- Material: pale grey-green, matched by eye to the plate. Whether the garden copy was patinated bronze or tinted plaster is not settled.

## Two statues in the niches of Italy's front

- Photographs: Auguste Léon, A47919S, A45523S and A45525, for both figures, their size, place and turn (each about 200 pixels tall); La Construction moderne, 1 November 1925, page 5 (link only), for the man. The article names Zanelli for the statues of the front; whether that means these two is not settled.
- Shape: each figure redrawn sharp with FLUX.2-klein-4B (Apache 2.0) from the photographs laid square-on (`tools/italyReliefs/ortho.py`), then shaped with TRELLIS.2-4B (MIT). His head was turned to the inscription afterwards; her dress was laid over belly and thigh, her head made 8 percent larger.
- Seen: the man, band round thick hair, head to the inscription, bare chest, a cylinder upright in the bend of his right arm, mantle over the left shoulder falling to the ground at his right, bent left leg with cloth slung below the knee. The woman, head turned to the inscription, right arm across the chest, a round object with a neck, read as a lute or lyre, at her left hip, a clinging dress to the feet with slanting folds. Both about 2.7 m tall on a block 0.16 m high.
- Inferred: both faces, the small folds, hands, feet and sandals, the shape of the instrument, and both backs, which the niches hide.

## Cast over L'Acropole, and its repeats on the bridge

- Plate: Auguste Léon, A47195, 12 October 1925, CC0. About 770 by 480 pixels of carving.
- Shape: the plate sharpened with Swin2SR (Apache 2.0), surface directions by Marigold (OpenRAIL++), then heights fitted to them with breaks at the cut edges and a drop under every shadow line (`relief.py`). It replaces the first solve from shading alone, which rounded every edge, and the hand-traced chart in `acropole-relief.md`.
- Seen: everything below the lamp hood, including the differences between the left and right halves. Inferred: the strip behind the hood, which keeps the traced heights, and the projection. The middle nine tenths of the surface spans 27 mm, chosen because the scene's own shading then matches the plate's. No oblique view has fixed it.
- The sharpener can invent fine texture. Edges and marks were checked against the plate by eye. Chips and stains are kept where the plate shows them.
- Local tone from the sharpened plate is laid over the stone in full.
- A47154 supports the repeats, as before.

## Carved frame of the Horticulture hall

- Plate: Auguste Léon, A46205, 7 September 1925, 2000 pixels. Slanted sun from the right models the leaves.
- Shape: `tools/horticulture.py` flattens the frame and the two blocks, takes slope from the shading along the sun, and fits heights to it. `tools/sculpture/panel.py` cuts the mesh.
- Seen: the outline of every leaf and the lettering below. Inferred: the depth, 3 to 4 cm, and the repeat over the plain east door, which is left without carving.

## Carvings of the French West Africa pavilion

- Plates: Auguste Léon, A45405 (west front) and A45443S (east front), 2000 pixels, about 60 pixels to the metre.
- Shape: `tools/africa.py` lays each panel flat by its four corners, takes out the grain and fits heights to two signs at once: hollows are dark, and edges that face down are darker than edges that face up. `tools/sculpture/panel.py` cuts the meshes.
- Seen: every outline and incised line of the fruit frieze, both serpents, whale, elephant, hippopotamus, mask, lion and the east band of signs. Inferred: the depth (7 to 10 cm) and the lower left corner of the lion's panel, which the statue hides.
- The same mask and hippopotamus stand on both wings and on the east front in the plates, so one cast of each is used. The west end of the south wing is in no plate and repeats the north one. The two masks of the east front differ a little in life.

## Carvings of the Indochina pavilion

- Plates: A45449, A45446S, A45445S and A45447S, Musée départemental Albert-Kahn, 2000 pixels.
- Shape: `tools/asie.py` lays each relief flat in every plate that shows it, averages them, takes out the light and fits heights to tone and slope. `tools/sculpture/panel.py` cuts the meshes.
- Seen: both guardian beasts, the dragon panel, the crest over the porch, the fret bands and the three heads of the porch. Inferred: depths of 3 to 10 cm, and the south dragon panel, which repeats the north one.

## Carvings of the Colonial Art pavilion

- Plates: A46139S, A46140S, A48001S, A45449 and A48004S, solved together.
- Shape: `tools/colonial.py`, as above. The lattice and strips are averages of their own repeats.
- Seen: gable, belt, lattices, door tablet, strips, roof scrolls, ridge ends and lions. Inferred: depths, and the backs of the free ornaments, which mirror the fronts.

## Glazed elephant of the flower court

- Plates: A46203S and A46204S. The same elephant stands on four piers, so one plate shows it from the front, from both sides and from behind. A45446S shows a larger pair by the walk, in dark brown glaze, with short tusks.
- Shape: modelled by hand in `tools/elephant.py`. The outline and every part are placed from the right side view, the widths from the front one. Two shapes computed with TRELLIS, from the front and from the side, were thrown away: legs ran together and the ears were lost.
- Seen: domed brow with its band, long pleated ears, trunk curled back, saddle cloth, straps, scalloped cover on the rump, square flaring pot, tail. The saddle cloth and pot are plain, since the plate shows only runs of glaze there. Belly, ears and brow are measured in A46203S. Inferred: the toes, and where each run of glaze falls (`tools/sculpture/plate/glaze.py`).
- Three smaller ones stand on blocks before the north wing (A45446S, A45449). Which way they look is a guess.
- All four look outwards from the bed. The larger pair looks east along the walk.

## Hommage à Jean Goujon, before the Collectionneur

- Alfred-Auguste Janniot (1889 to 1969), limestone, made in Rome 1919 to 1924. Calouste Gulbenkian Museum, Lisbon, inv. 2333, 220 × 235 × 129 cm. Bought in 1939. It is the piece in A46723S and A46724S, not a copy.
- Shape: "A Primavera", 3D scan by [Artur Coelho](https://sketchfab.com/3d-models/a-primavera-5a6f22b007d9470eb018b75b7e6ad8d4), 4 December 2022, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: levelled, scaled to the museum's depth, cut to its slab, fine carving added from photographs, horns, one fingertip and one opening rebuilt.
- Fine carving: six photographs by Mike Steele, 11 April 2018, Wikimedia Commons, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Their numbers are in `research/sources/esplanade.json`.
- Seen: all sides. Inferred: the horns' rings between the photographs, the depth of the finest lines, and how strong the paint was in 1925. The plate shows it faint.

## Porch and tower cross of the village church

- Plates: Auguste Léon, A47901SX, A47903S, A47904 and A47906S, 31 October 1925, CC0, for the two glazed sides. A47985 (Roger Dumas, September 1925, CC BY-SA 4.0) and A47107 (Auguste Léon, 24 September 1925, CC0) for the cross, whose cast therefore carries CC BY-SA 4.0.
- Shape of the sides: two plates each, surface directions by Marigold (OpenRAIL++), depth from points marked in both. The deepest figures stand about 9 cm out of the wall. The backs of the cups and the undersides of the wings are filled in.
- Shape of the cross: outlines traced by hand and relief from tone, since it is painted and about 200 pixels wide. It hangs 9 to 17 m up.
- Colour: the near plate of each side, with the light of the photograph divided out broadly.

## Fruit and flowers, Galerie des boutiques

- Photographs: Cadé's square-on plate in _La Construction moderne_, 6 September 1925, p. 577 (link only), which gives the place of every large piece on three piers; A47099, which gives depth, edges and colour; A45587S, from the garden.
- Shape: `tools/sculpture/arcade_fruit.py`, then `pack.py --still`.
- Seen: gourds, larger blooms, hanging bunches, outline of the heap, flowers over and under the grille. Inferred: the small fruit between, the undersides, and the kinds of flower.

## Figure with the garland, decorators' court

- Plates: A47966S (2000 pixels, the figure about 600 high) and A47965S from the same spot. Sculptor not known yet.
- Shape: proportions and pose from a jointed body found through the plate's camera (`tools/sculpture/body/garland.json`), legs, raised arm, hand, hair roll and chest rebuilt on it (`tools/sculpture/court/onbody/`). First version, `tools/sculpture/court/`: body from the sharpened photograph, head and raised hand from a restored crop of it, roses and leaves carved over the planed garland and cut deeper where the photograph shows a hollow.
- Seen: the outline from the west, her pose, the cap of hair with its lit edge, the raised hand with its fold, the garland in three swags of roses with fluted bands, the plinth of two blocks. Inferred: the features of the face, which is in shade, the lowered hand, the far side, the whole back, and every rose that the camera did not see. Also inferred since the front was rebuilt: where the head sits across the shoulders, both collarbones, the hair at the back with its knot, single fingers and toes, the garland over the nape.
- Place, from the ground line of the plinth in A47965S: about 0.3 m nearer the camera than the air photograph gave. Height 1.95 m with the slab under the feet, on a plinth of 0.51 m.
