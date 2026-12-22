# Statues and carvings solved from photographs

Method: `tools/sculpture/README.md`. Places: `src/sculptureSites.ts`.

## Mother and child, Lambert garden

- Plates: Roger Dumas, A45593S and A73232XS, 22 June 1925, Musée départemental Albert-Kahn, CC BY-SA 4.0. The shape and maps are adapted from them and carry the same licence. The two exposures were aligned and averaged, because the figure is only about 90 by 260 pixels on each.
- Shape: Microsoft TRELLIS.2-4B (MIT) with DINOv3 ViT-L/16 image features, run at 1024, seed 1. Outline by SAM ViT-L.
- Seen on the plates: pose, bobbed hair, both arms, the child's back and raised arm, the slab. Inferred: her face, which is in deep shadow, both figures' far sides, and the fine surface.
- Size: 1.71 m with the slab. With the camera of A45593S fixed, the outline fits heights from 1.66 to 1.81 m, depending on the height of the plinth.
- The sculptor is not identified in the sources read so far.
- Material: bronze with a pale grey-green patina, matched by eye to the plate.

## Cast over L'Acropole, and its repeats on the bridge

- Plate: Auguste Léon, A47195, 12 October 1925, CC0. About 770 by 480 pixels of carving.
- Shape: `relief.py`, a height field whose shading, sky occlusion and cast shadow repeat the plate, with Marigold normals (OpenRAIL++) for the broad forms. It replaces the earlier hand-traced chart in `acropole-relief.md`.
- Seen: everything below the lamp hood, including the differences between the left and right halves. Inferred: the strip behind the hood, which keeps the traced heights, and the projection. The middle nine tenths of the surface spans 45 mm, as in the traced version. No oblique view has fixed it yet.
- Local tone from the plate is laid over the stone at a share of 0.75. It carries the narrow creases, chips and stains.
- A47154 supports the repeats, as before.
