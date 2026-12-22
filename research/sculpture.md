# Statues and carvings solved from photographs

Method: `tools/sculpture/README.md`. Places: `src/sculptureSites.ts`.

## Mother and child, Lambert garden

- Plates: Roger Dumas, A45593S and A73232XS, 22 June 1925, Musée départemental Albert-Kahn, CC BY-SA 4.0. The shape and maps are adapted from them and carry the same licence. The figure is only about 90 by 260 pixels on each.
- The sculptor is not identified. It is **not** Joseph Bernard's "Femme à l'enfant" (1912), which it resembles closely. Three photographs of that piece (two bronzes and the plaster in the Musée des Années 30) agree with one shared set of 3D points to about 5 pixels in 1400. The plate, given the best camera for those points, misses by 98 pixels at her left wrist, 165 at her front foot and more than 130 along the child's right arm. The slab differs too: thin with round corners.
- Shape: Microsoft TRELLIS.2-4B (MIT) with DINOv3 ViT-L/16 image features, from the sharpened plate alone. Outline by SAM ViT-L.
- Seen on the plates: pose, bobbed hair, all four arms, the child's back, the slab. Inferred: her face, which is in deep shadow, both figures' far sides, and the fine surface.
- Material: pale grey-green, matched by eye to the plate. Whether it was patinated bronze or tinted plaster is not settled.

## Cast over L'Acropole, and its repeats on the bridge

- Plate: Auguste Léon, A47195, 12 October 1925, CC0. About 770 by 480 pixels of carving.
- Shape: the plate sharpened with Swin2SR (Apache 2.0), surface directions by Marigold (OpenRAIL++), then heights fitted to them with breaks at the cut edges and a drop under every shadow line (`relief.py`). It replaces the first solve from shading alone, which rounded every edge, and the hand-traced chart in `acropole-relief.md`.
- Seen: everything below the lamp hood, including the differences between the left and right halves. Inferred: the strip behind the hood, which keeps the traced heights, and the projection. The middle nine tenths of the surface spans 27 mm, chosen because the scene's own shading then matches the plate's. No oblique view has fixed it.
- The sharpener can invent fine texture. Edges and marks were checked against the plate by eye. Chips and stains are kept where the plate shows them.
- Local tone from the sharpened plate is laid over the stone in full.
- A47154 supports the repeats, as before.

## Porch and tower cross of the village church

- Plates: Auguste Léon, A47901SX, A47903S, A47904 and A47906S, 31 October 1925, CC0, for the two glazed sides. A47985 (Roger Dumas, September 1925, CC BY-SA 4.0) and A47107 (Auguste Léon, 24 September 1925, CC0) for the cross, whose cast therefore carries CC BY-SA 4.0.
- Shape of the sides: two plates each, surface directions by Marigold (OpenRAIL++), depth from points marked in both. The deepest figures stand about 9 cm out of the wall. The backs of the cups and the undersides of the wings are filled in.
- Shape of the cross: outlines traced by hand and relief from tone, since it is painted and about 200 pixels wide. It hangs 9 to 17 m up.
- Colour: the near plate of each side, with the light of the photograph divided out broadly.
