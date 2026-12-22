# Statues and carvings solved from photographs

All pieces, taken and open: [statues.md](statues.md). Method: `tools/sculpture/README.md`. Places: `src/sculptureSites.ts`.

## Mother and child, Lambert garden

- Plates: Roger Dumas, A45593S and A73232XS, 22 June 1925, Musée départemental Albert-Kahn, CC BY-SA 4.0. The shape and maps are adapted from them and carry the same licence. The figure is only about 90 by 260 pixels on each.
- The sculptor is not identified. It is **not** Joseph Bernard's "Femme à l'enfant" (1912), which it resembles closely. Three photographs of that piece (two bronzes and the plaster in the Musée des Années 30) agree with one shared set of 3D points to about 5 pixels in 1400. The plate, given the best camera for those points, misses by 98 pixels at her left wrist, 165 at her front foot and more than 130 along the child's right arm. The slab differs too: thin with round corners.
- Shape: Microsoft TRELLIS.2-4B (MIT) with DINOv3 ViT-L/16 image features, from the sharpened plate. Outline by SAM ViT-L. Mother and child were built apart, each with the parts the other hides painted in, then set together: 7 mm of overlap before correction, 1.5 mm after. The mother's outline covers 99.1% of the plate's, the child's 99.1%. Surface directions by Marigold and local tone come from the same plate.
- Seen on the plates: pose, bobbed hair, all four arms, the child's back, the slab. Inferred: her face, which is in deep shadow, both figures' far sides, her legs where the child hides them, the child's hands (plain rounded ends) and the depth of the base, which is a plain block of the width and height in the plate.
- Material: pale grey-green, matched by eye to the plate. Whether it was patinated bronze or tinted plaster is not settled.

## Cast over L'Acropole, and its repeats on the bridge

- Plate: Auguste Léon, A47195, 12 October 1925, CC0. About 770 by 480 pixels of carving.
- Shape: the plate sharpened with Swin2SR (Apache 2.0), surface directions by Marigold (OpenRAIL++), then heights fitted to them with breaks at the cut edges and a drop under every shadow line (`relief.py`). It replaces the first solve from shading alone, which rounded every edge, and the hand-traced chart in `acropole-relief.md`.
- Seen: everything below the lamp hood, including the differences between the left and right halves. Inferred: the strip behind the hood, which keeps the traced heights, and the projection. The middle nine tenths of the surface spans 27 mm, chosen because the scene's own shading then matches the plate's. No oblique view has fixed it.
- The sharpener can invent fine texture. Edges and marks were checked against the plate by eye. Chips and stains are kept where the plate shows them.
- Local tone from the sharpened plate is laid over the stone in full.
- A47154 supports the repeats, as before.

## Hommage à Jean Goujon, before the Collectionneur

- Alfred-Auguste Janniot (1889 to 1969), limestone, made in Rome 1919 to 1924. Calouste Gulbenkian Museum, Lisbon, inv. 2333, 220 × 235 × 129 cm. Bought in 1939. It is the piece in A46723S and A46724S, not a copy.
- Shape: "A Primavera", 3D scan by [Artur Coelho](https://sketchfab.com/3d-models/a-primavera-5a6f22b007d9470eb018b75b7e6ad8d4), 4 December 2022, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: levelled, scaled to the museum's depth, cut to its slab, fine carving added from photographs, horns, one fingertip and one opening rebuilt.
- Fine carving: six photographs by Mike Steele, 11 April 2018, Wikimedia Commons, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Their numbers are in `research/sources/esplanade.json`.
- Seen: all sides. Inferred: the horns' rings between the photographs, the depth of the finest lines, and how strong the paint was in 1925. The plate shows it faint.
