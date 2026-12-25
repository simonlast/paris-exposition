# Statues and carvings solved from photographs

All pieces, taken and open: [statues.md](statues.md). Method: `tools/sculpture/README.md`. Places: `src/kit/sculptureSites.ts`.

## Mother and child, Lambert garden

- By **Auguste Guénot** (1882 to 1966), 1924. A life-size bronze stands in the foyer of the Marseille opera house. A shared set of 3D points puts that cast and the garden figure within a few pixels of each other. It is not Joseph Bernard's "Femme à l'enfant" (1912), which it resembles: that misses by 98 to 165 pixels.
- Photographs: the Marseille cast, 1 February 1937, Archives de Marseille 89 Fi 43, Licence Ouverte 1.0, which gives the form; and Roger Dumas, A45593S and A73232XS, 22 June 1925, Musée départemental Albert-Kahn, CC BY-SA 4.0, which give the place, size, turn and colour. The shape and maps carry CC BY-SA 4.0.
- Rights: Guénot's work is probably protected in France until the end of 2036. Simon was told on 22 December 2026.
- His style, read from the 1937 photograph: head bowed so deeply that the hair fills its top half, with a parting and flat combed bands and a low roll over each ear; a short broad mask of a face with a straight nose, heavy lids and small closed lips; round, set-off breasts wide apart, crisp below; one sharp crease under the ribs, deepest at the flanks, above a long flat belly; limbs like smooth columns; a ball of a skull on a plain, full child.
- Shape: TRELLIS.2-4B (MIT) with DINOv3 features, from the 1937 photograph; hidden limbs, and her head as seen in the photograph, painted with FLUX.2-klein-4B (Apache 2.0). The breasts, waist crease, plain limbs, neck, shoulder slope, rolls of hair and the child's skull were then shaped by measurement from the photograph (`tools/sculpture/lambert/`).
- Seen in the photographs: her whole front and right side, the pose, hair and bow of the head, all four arms, the child's back, the base. Inferred: the knot at the back of her hair, her back and left side, the back of her left hand, the child's face and front, and the neck where the head shades it.
- Material: pale grey-green, matched by eye to the plate. Whether the garden copy was patinated bronze or tinted plaster is not settled.

## Two statues in the niches of Italy's front

- Photographs: La Construction moderne, 1 November 1925, page 5 (link only), for the left figure, which is only about 115 pixels tall; Auguste Léon, A47919S and A45523S, for the right one, smaller still. The same pair stands there in June and in November. The article names Zanelli for the statues of the front; whether that means these two is not settled.
- Shape: each figure redrawn sharp with FLUX.2-klein-4B (Apache 2.0) from the blurred photograph, checked beside it for outline and pose, then shaped with TRELLIS.2-4B (MIT). Left: his right arm came back across the hip, so that part alone was painted again after the photograph.
- Seen: left, the band round his hair, the head turned to the inscription, bare chest, right hand held out, left hand behind the hip, mantle knotted at the right hip and falling in a slant over the left thigh, bare feet, the low block. Right, the short hair, the arm across the chest, cloth gathered at the left wrist, long drapery with hanging points, legs close together.
- Inferred: both faces, the small folds, hands and feet, the sandals, and both backs, which the niches hide.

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

- Plates: Auguste Léon, A45405 (west front), and Roger Dumas, A45442S, A45443S and A45444S (east front), 2000 pixels, about 55 pixels to the metre.
- Shape: `tools/africa.py` lays each panel flat by its four corners. The three east plates are averaged, which takes out the grain, and the band of signs is read from that picture by its light alone. The others are cut with a clean edge along outlines traced on the flattened plate (`tools/africa_trace.py`), and the plate's own tone models the faces. `tools/sculpture/panel.py` cuts the meshes.
- Seen: every outline of the fruit frieze, both serpents, whale, elephant, hippopotamus, mask, the beast of the east front and the signs. Inferred: the depth (5 to 12 cm), the hind part of that beast, which the statue hides, and the small waves and leaves behind the animals where the plate is too soft to count them.
- The same mask and hippopotamus stand on both wings and on the east front in the plates, so one cast of each is used, and one of the wheel in both corners of the door. The west end of the south wing is in no plate and repeats the north one. The two masks of the east front differ a little in life.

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

- Photographs: Cadé's square-on plate in *La Construction moderne*, 6 September 1925, p. 577 (link only), which gives the place of every large piece on three piers; A47099, which gives depth, edges and colour; A45587S, from the garden.
- Shape: `tools/sculpture/arcade_fruit.py`, then `pack.py --still`.
- Seen: gourds, larger blooms, hanging bunches, outline of the heap, flowers over and under the grille. Inferred: the small fruit between, the undersides, and the kinds of flower.

## Lamps of the Pont Alexandre III

- Photographs: Rol 751 (x 6000 to 6450, y 1980 to 3080), which gives every height and width; close views of the same castings today at [eutouring.com](https://www.eutouring.com/images_paris_statues_564.html) (link only), which give the forms.
- Shape: `tools/sculpture/bridge_lamp.py` (up to the leaves of the shaft) and `bridge_lamp_top.py` (up to the great lantern), both on `bronze.py`, then `pack.py --still --clean` on the same file. Two castings for all 28. The lanterns and the last piece of stem are in `src/places/bridge/bridgeCandelabrum.ts`. Only the foot may be turned from lamp to lamp: the arms stand along the bridge.
- Seen: slab, paws, scrolls, garlands, ring of shells, leaves, and the ship, the eagle and RF on the shields. Inferred: which shield looks to the street on which lamp, the fourth shield, and the small leaves behind the scrolls.
- Seen on the upper part: the collar of shells with hanging husks, the eight-sided plate, the ribbed gourd, the two arms wrapped in acanthus and the four bulrushes. Inferred: the course of the single leaves, and that all four rushes are alike.

## Figure with the garland, decorators' court

- Plates: A47966S (2000 pixels, the figure about 600 high) and A47965S from the same spot. Sculptor not known yet.
- Shape: `tools/sculpture/court/`. Body from the sharpened photograph, head and raised hand from a restored crop of it, roses and leaves carved over the planed garland and cut deeper where the photograph shows a hollow.
- Seen: the outline from the west, her pose, the cap of hair with its lit edge, the raised hand with its fold, the garland in three swags of roses with fluted bands, the plinth of two blocks. Inferred: the features of the face, which is in shade, the lowered hand, the far side, the whole back, and every rose that the camera did not see. Also inferred since the front was rebuilt: where the head sits across the shoulders, both collarbones, the hair at the back with its knot, single fingers and toes, the garland over the nape.
- Place, from the ground line of the plinth in A47965S: about 0.3 m nearer the camera than the air photograph gave. Height 1.95 m with the slab under the feet, on a plinth of 0.51 m.

## Carving on the pylon of the Cour des Métiers

- Plates: A47122S and A47125S, two faces of the pylon with the same carving, about 160 by 535 plate pixels each. Sculptor not known to us.
- Shape: `tools/court_builder.py` lays both flat, fits one to the other and averages them. `relief.py` sharpens the mean with Swin2SR (Apache 2.0), takes surface directions from Marigold (OpenRAIL++) and fits the heights. `tools/court_builder_head.py` then brings the head onto the outline and the locks of the plate. `panel.py` cuts the mesh.
- Seen: the whole figure, a nude with a mallet in the raised hand and a tool in the other, hair and drapery blown back. Inferred: the depth, 6 cm, and that all four faces carry it.

## Ironworkers over the portals of Nancy

- Plate: A47973, square on, the frieze 1,450 pixels wide. Sculptor not known to us.
- Shape: `tools/nancy_shapes.py` holds every head, arm, apron, tool and machine part as traced on the plate. `tools/nancy_frieze.py` slides each outline to its own shadow, lays the forms over each other and cuts the finer lines from `relief.py`, which sharpens with Swin2SR (Apache 2.0) and takes surface directions from Marigold (OpenRAIL++). `panel.py` packs it.
- Seen: every outline, the folds, the grate and the places where daylight shows through. Inferred: the depth, up to 16 cm, the back, and the frieze over the east portal. The narrow sides of the ring carry the middle of the frieze, as the far one does in the plate.

## Slabs on the pylons of Nancy

- Plates: A46213S from the right, about 260 pixels wide, and CNAM-II-57 from straight ahead, about 100 pixels wide each.
- Shape: `tools/nancy_pylons.py`, leaf by leaf, then `panel.py`.
- Seen: frame, bar and panels, the right rosette, discs and rings, the garland's large leaves, flowers and dark hollows at their heights, and that the slab stands out about 14 cm. The left panel is read from CNAM-II-57 alone and is rougher. Inferred: small leaves between the large ones, the garland on the inner edge, which repeats the outer one because its hollows sit at the same heights, and the foot behind the geraniums.

## Girl with a flower basket, French gallery

- Plates: A47113 (Auguste Léon, 26 September 1925, CC0) from the front, A45594S and A45595S (Roger Dumas, 22 June 1925, CC BY-SA 4.0) from her left side, about 100 pixels high. Sculptor not known. White marble.
- Shape: TRELLIS from the cut-out of A47113, read into one distance field. Outline within 4% of the plate. The hair is carved into the field from the outline in the plate, the block squared.
- Size, from the slabs of the wall behind her in A47113: 1.58 m with her block, on a pedestal 0.52 m wide and 1.12 m high.
- Seen: outline, bob with a straight fringe, long nose, cape to the thigh with its two front edges, basket on an octagonal pillar, robe, block. Inferred: lids, mouth, strands of hair, the kinds of flower, and the whole back, where the pleats of the cape run on.
- Place: post 14 in June. In September she stood between two mosaics, where is not known.

## The Burning Man by Anton Hanak, Austria

- Photographs: 258867 (from the side) and 259256 (from the front) of the Museum of Applied Arts in Vienna, both 2,500 pixels, in the very room. Measured and linked, not published.
- Shape: the side view gives the body. Its outline from the front is then drawn to the front photograph, height by height. The hands are built finger by finger over both photographs and grow out of the forearms without a seam. The head is modelled the same way: widths and heights from the front view, the profile, the crown and the nape from the side view (`tools/sculpture/plate/shouting_head.py`).
- Seen: both outlines, the bent legs, ribs, the hollow belly, the hands, the stepped base, the mass of curls, the drawn-up brow and the open mouth. Inferred: the back, the far flank, the run of each single curl and the right half of the face, which lies in shadow.
- Place and size: the camera of 258867 solved on the walls of the room, whose height it gives to 1 per cent. Block 0.49 m wide and 0.53 m high, bronze 2.40 m with its base.
