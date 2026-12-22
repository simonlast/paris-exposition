# Statues and carvings solved from photographs

Method: `tools/sculpture/README.md`. Places: `src/sculptureSites.ts`.

## Mother and child, Lambert garden

- The piece is Joseph Bernard (1866-1931), "Femme à l'enfant". The plate matches it in pose, both pairs of arms, hair, stretched leg and rectangular slab. No caption or catalogue names it, so the match is by eye. Life-size casts are 182 to 184 cm high with the slab, about 60 by 80 cm across.
- Plates: Roger Dumas, A45593S and A73232XS, 22 June 1925, Musée départemental Albert-Kahn, CC BY-SA 4.0. A45593S gives the front view, the place and the patina.
- Shape reference only: gallery photographs of surviving casts, `sladmore-femme-enfant` and `de-baecque-femme-enfant` in the source catalogue. They are in copyright, linked and not reproduced.
- Shape: Microsoft TRELLIS.2-4B (MIT) with DINOv3 ViT-L/16 image features, from three views taking turns: the cast from her right, the cast from her left, and the sharpened plate from the front.
- Seen: every side except directly behind. Inferred: her back, and the finest surface.
- Material: pale grey-green, matched by eye to the plate. Whether it was patinated bronze or tinted plaster is not settled.

## Cast over L'Acropole, and its repeats on the bridge

- Plate: Auguste Léon, A47195, 12 October 1925, CC0. About 770 by 480 pixels of carving.
- Shape: the plate sharpened with Swin2SR (Apache 2.0), surface directions by Marigold (OpenRAIL++), then heights fitted to them with breaks at the cut edges and a drop under every shadow line (`relief.py`). It replaces the first solve from shading alone, which rounded every edge, and the hand-traced chart in `acropole-relief.md`.
- Seen: everything below the lamp hood, including the differences between the left and right halves. Inferred: the strip behind the hood, which keeps the traced heights, and the projection. The middle nine tenths of the surface spans 27 mm, chosen because the scene's own shading then matches the plate's. No oblique view has fixed it.
- The sharpener can invent fine texture. Edges and marks were checked against the plate by eye. Chips and stains are kept where the plate shows them.
- Local tone from the sharpened plate is laid over the stone in full.
- A47154 supports the repeats, as before.
