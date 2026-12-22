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
- Seen: domed brow with its band, long pleated ears, trunk curled back, saddle cloth, straps, scalloped cover on the rump, square flaring pot, tail. Inferred: the relief on cloth and pot, which the plate shows only as a cloudy texture, the toes, and the runs of the glaze, which the material draws.
- Three smaller ones stand on blocks before the north wing (A45446S, A45449). Which way they look is a guess.
- All four look outwards from the bed. The larger pair looks east along the walk.
