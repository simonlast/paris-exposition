# Statues and carvings solved from photographs

All pieces, taken and open: [statues.md](statues.md). Method: `tools/sculpture/README.md`. Places: `src/sculptureSites.ts`.

## Mother and child, Lambert garden

- By **Auguste Guénot** (1882 to 1966), 1924. A life-size bronze stands in the foyer of the Marseille opera house. A shared set of 3D points puts that cast and the garden figure within a few pixels of each other. It is not Joseph Bernard's "Femme à l'enfant" (1912), which it resembles: that misses by 98 to 165 pixels.
- Photographs: the Marseille cast, 1 February 1937, Archives de Marseille 89 Fi 43, Licence Ouverte 1.0, which gives the form; and Roger Dumas, A45593S and A73232XS, 22 June 1925, Musée départemental Albert-Kahn, CC BY-SA 4.0, which give the place, size, turn and colour. The shape and maps carry CC BY-SA 4.0.
- Rights: Guénot's work is probably protected in France until the end of 2036. Simon was told on 22 December 2026.
- His style, read from the 1937 photograph: head bowed so deeply that the hair fills its top half, with a parting and flat combed bands and a low roll over each ear; a short broad mask of a face with a straight nose, heavy lids and small closed lips; round, set-off breasts wide apart, crisp below; one sharp crease under the ribs, deepest at the flanks, above a long flat belly; limbs like smooth columns; a ball of a skull on a plain, full child.
- Shape: TRELLIS.2-4B (MIT) with DINOv3 features, from the 1937 photograph; hidden limbs, and her head as seen in the photograph, painted with FLUX.2-klein-4B (Apache 2.0). The breasts, waist crease, plain limbs, neck, shoulder slope, rolls of hair and the child's skull were then shaped by measurement from the photograph (`tools/sculpture/lambert/`).
- Seen in the photographs: her whole front and right side, the pose, hair and bow of the head, all four arms, the child's back, the base. Inferred: the knot at the back of her hair, her back and left side, her left hand round his fist, the child's face and front, and the neck where the head shades it.
- Material: pale grey-green, matched by eye to the plate. Whether the garden copy was patinated bronze or tinted plaster is not settled.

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
## Hommage à Jean Goujon, before the Collectionneur

- Alfred-Auguste Janniot (1889 to 1969), limestone, made in Rome 1919 to 1924. Calouste Gulbenkian Museum, Lisbon, inv. 2333, 220 × 235 × 129 cm. Bought in 1939. It is the piece in A46723S and A46724S, not a copy.
- Shape: "A Primavera", 3D scan by [Artur Coelho](https://sketchfab.com/3d-models/a-primavera-5a6f22b007d9470eb018b75b7e6ad8d4), 4 December 2022, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: levelled, scaled to the museum's depth, cut to its slab, fine carving added from photographs, horns, one fingertip and one opening rebuilt.
- Fine carving: six photographs by Mike Steele, 11 April 2018, Wikimedia Commons, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Their numbers are in `research/sources/esplanade.json`.
- Seen: all sides. Inferred: the horns' rings between the photographs, the depth of the finest lines, and how strong the paint was in 1925. The plate shows it faint.
