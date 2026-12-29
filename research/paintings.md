# Paintings copied from photographs

Murals and canvases in the scene are the works themselves, taken from period photographs. Nothing is redrawn, and no image generator touches them. `tools/paintings.py` and `tools/sgraffiti.py` write the pictures into `public/paintings`, and `src/kit/paintings.ts` hangs them.

## Le Poète · Jean Adler

Fresco over the Dutch entrance in the sculpture court. The [official report](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0089), volume II, plate II, names the painter and the title. The court was decorated under Paul Baudoüin, with reliefs by Bouchard.

| Plate | Date | Gives |
|---|---|---|
| A47175S | 7 October 1925 | The whole wall, straight on, 99 scan pixels to the metre. Faded and hazy |
| A47176S | 7 October 1925 | A second exposure of the same view, with its own grain |
| A46154 | 28 August 1925 | The left half at up to 156 pixels to the metre, and strong colour |
| A45415 | 10 June 1925 | The left half in sunlight. The best record of the blues |

All four are autochromes by Auguste Léon, Musée départemental Albert-Kahn, CC0 1.0. The colour plate in the report shows the left half again. Its printer retouched the flesh and reds, so it was used only to name the work.

### Method

1. Features matched between the plates give one homography each. `tools/paintings.json` keeps them. The wall measures 15.56 by 6.19 m, from the gable fit in `longGallery.ts`.
2. Optical flow removes the bend of lens and emulsion. Only its slow part is used, with a median of 1 to 3 pixels at 160 pixels to the metre.
3. A colour matrix per plate undoes its cast and haze. It is solved from sixteen patches of known paint. A slow gain field then evens out the daylight.
4. The average is weighted by how finely each plate resolves the wall. A plate that disagrees with the others at one spot loses its weight there. This drops scratches, the bronze columns and the canopy shadow.
5. A light non-local filter takes most of the remaining grain. Colour noise is smoothed along the drawn edges only. Mild sharpening gives back the softness of the scan.

### Tests

| Method | Result |
|---|---|
| A47175S alone, denoised | Faces and hands close up. Blotches of colour remain, since the filter has to be twice as strong |
| Four plates combined | Chosen. Features, folds, the lyre strings and the pencilled contours survive |

### Cleaning, 22 December 2026

`tools/restore.py` starts from the same four plates and writes the picture now on the wall. It is the third method. The first two, one that kept only what separate plates share and one that sharpened, are described in `docs/crafts/paintings.md`.

1. The plates are averaged, with most weight on A45415 for its hues. The grain is measured on flat patches in twelve strips and removed with BM3D. About a fifth of what was removed goes back.
2. Each patch of paint takes one calm hue, averaged over 11 pixels of the wall where lightness and hue agree. Colour is then raised 1.85 times to make up for faded dyes, and the sky by 1.3 times only. The autumn plates hold almost no blue, so averaging had made the sky too grey. Against bare plaster the June plate gives it a lean to violet (Lab b near -18), a blue bodice at the far left, and a pale grey dress for the woman at the peak. Those three are set to it, and light and dark are not touched.
3. Bare plaster and white cloud show how unevenly the plates are lit. That drift is taken out of the whole wall.
4. Lines in `tools/adlerRegions.json` name nine paints. They are used only to calm broad patches in sky and skin, away from every contour.
5. Two thirds of the haze is lifted with one curve for the whole wall.
6. The wall is drawn at 263 pixels to the metre with no sharpening. A faint tooth of lime, under 1% in lightness, is generated and is not evidence.

A learned upscaler was not used. The published ones that look sharpest also invent faces, which cannot be checked here.

### What was restored

- Where the canopy hides the wall in every plate, nothing is painted. The door surround covers it.
- Two dark spots on the emulsion were filled from the paint around them.
- The grey border is one plain colour, because a shadow falls on it in every plate.
- Absolute colour is an estimate. The hues come from A45415 and A46154 with the bare cloud plaster taken as neutral. No paint is given a colour that the plates do not show.
- Broad stains that sat on the wall by October are partly evened out, since the fresco was new that spring.

## Three sgraffiti · Joseph Bouchon

Cut plaster panels over the doors of the Monaco pavilion. The official report names Bouchon, volume II, plate LXXXIII. The three make one scene of flower and fruit harvest beside a boat, 2.28 by 3.52 m each.

A45403, 6 June 1925, Auguste Léon, CC0 1.0, shows them from the front at 131 scan pixels to the metre. The report plate was laid over it to check the lines. It is coarser and adds nothing that could be used.

`tools/sgraffiti.py` works in this order.

1. One homography from the nine visible corners lays all three panels flat.
2. Sgraffito has two tones. Each point is scaled between the pale coat and the slate coat around it, which removes the shade of the trees.
3. A thin black line reaches the plate wide and grey. The tool searches for the crisp two-tone drawing that turns into the photograph when it is blurred as the scan is. Lines get back their width, and noses and lips open up. The slate is measured where it lies in broad areas, up to half a metre away. Hatching finer than the scan keeps part of its half tone, because forcing it to black and white would invent strokes.
4. The scene cuts the lines 3 mm into the wall, so their edges catch the light. The depth is an assumption from the technique.

What was restored:

- The upper left of the first panel stands behind a chestnut in both photographs. It is filled with palm fibre from the same panel and kept soft. A figure may have stood in its lower part. None was invented.
- Two corners behind leaves in the second and third panels continue the sail and the sea beside them.
- Nine spots of mould on the plate were cleared.

## L'Art décoratif · Voguet

Canvas 5.2 m wide and 12 m high on the Porte d'Orsay. The [official report](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0183), volume II, plate XLIX, names the painter and the title.

| Plate | Date | Gives |
|---|---|---|
| A45692S, A45693S | 17 July 1925 | The whole canvas from one tripod, 57 scan pixels to the metre |
| CNAM-II-49 | 1925 | A half-tone from nearer the gate. Used to check shapes only |

`tools/voguet.py` averages the two autochromes, takes the clean one wherever a scratch or fleck makes them differ, removes the grain and brings back the contrast. The words LA SCULPTURE, LA MODE, LE MEUBLE, LE LIVRE, PEINTURE, FER FORGÉ, LES TISSUS, LA CÉRAMIQUE and ARCHITECTURE are as the plates give them. Small letters are at the limit of the plates and were not sharpened by hand. Absolute colour is an estimate: white is set from the lettering.

## Le Balustre · Fernand Léger

Oil on canvas of 1925, 129.5 by 97.2 cm, [Museum of Modern Art, 179.1952](https://www.moma.org/collection/works/79058). It hung in the living room of L'Esprit Nouveau, and the museum's provenance has it bought there. `public/paintings/leger-balustre.webp` is a photograph of the painting itself, cropped to the canvas and reduced to 760 by 1050 pixels. Léger died in 1955. The picture of it in the catalogue is a link only.

The second frame in that room held a still life by Le Corbusier. It is empty here: the only copy found is 410 pixels wide.

## The nine paintings of the Cour des Métiers

`tools/metiers.py` with `tools/metiers.json`. All plates are by Léon, CC0, 2000 × 1484. They are the full scans behind the `museum` links in `research/sources/albert-kahn.json`.

| Painting | Plates | Finest detail on the wall |
|---|---|---|
| Les Sports, Marret | A47126S to A47128S, straight on | 4 mm |
| L’Architecture, Marret | A47129S to A47131S, straight on | 4 mm |
| Les Jardins, Guillonnet | A47165S to A47167S, straight on | 4 mm |
| La Parure, Guillonnet | A47168S, A47169S, straight on | 4 mm |
| Les Transports, Marret | A47170 from the side, A47172, A47124XS, A73775XS | 5 mm |
| L’Enseignement, Rapin | A47171, A46175S, A46176S from the side, A46168S, A46169S, A46173S, A46174S | 4 mm |
| Le Théâtre, Guillonnet | A47123S, A47125S, A47173, A47174, A46170S, A46177S, A46178S, distant | 12 mm |
| La Rue, Marret | A47124XS, A73775XS, A47172, distant | 11 mm |
| Le Mobilier, Rapin | A46166S to A46172S, A46177S, A46178S, distant | 14 mm |

The official report gives L’Architecture to Rapin. The canvas in A47131S is signed H. Marret, and the signature decides it here. L’Enseignement is signed Henri Rapin.

**Order on the walls**, read from the views that show a corner (A47174, A46166S, A46178S). East, from the left: L’Enseignement, L’Architecture, Le Mobilier. South: Le Théâtre, La Parure, Les Jardins. West: Les Transports, Les Sports, La Rue.

**Light.** The same patterned border runs round every panel, so its brightness gives the light at every edge. That is spread inward and divided out. A plate then differs from its neighbours only by a colour matrix, fitted to the shared picture.

**Colour check.** The ratio of colour to tone does not change with haze. Measured on L’Architecture, seven plates made on three days agree within 13%, and the four distant ones within 5% of the plate used. White paint matches the plaster under it within 3% in L’Architecture and La Parure.

**No further cleaning.** A version with less haze and stronger colour was tried on 22 December 2026 and withdrawn. Simon worried it was too vivid, and had approved these as they are.

**Restored.** One side of the border on two panels, where no plate reaches it, is the same side of Les Sports in that panel’s own colour. Two long scratches in A47170 and one spot in A47171 are filled from the paint beside them. The last centimetres of the lower border stand behind the rail in every straight view. No figure or object was added anywhere.

## Fire screen in Ruhlmann's boudoir

`tools/boudoir_screen.py`. Three wood pigeons on a round screen, 0.745 m across, lifted from A46733S (Musée Albert-Kahn, open licence) and flattened. The plate gives about 334 px across it, so the picture is as soft as the plate. The maker of the panel is not named in the sources we have.

## The grand salon of the Hôtel du Collectionneur

**Les Perruches · Jean Dupas** (`perruches.webp`). A47059S and A47060S were taken from one tripod. Both were flattened, laid over each other and averaged, which halves the grain. Nothing is sharpened and nothing is added. The marble of the surround comes from the same plates.

**Silk · Henri Stéphany** (`salon-silk.webp`). The [panel in Chicago](https://www.artic.edu/artworks/64892) gives the drawing and the repeat, the two colour plates the greys. Redrawn in two flat colours.

**Dome, carpet, tapestries, damask, lacquer and iron** (`salon-*.webp`). Unrolled from the photographs of the [Musée des Arts décoratifs](https://madparis.fr/pavillon-du-collectionneur-ruhlmann), which may only be linked, and redrawn in a few flat tones. The carpet is one quarter joined from four views and mirrored. The donkey and hedgehog on the cabinet are after Jean Lambert-Rucki, the tapestries after Émile Gaudissard, the dancers on the doors by Edgar Brandt. The damask comes from the side of the bergère. Where a photograph does not reach, the ground is plain.

## Two frescoes behind the porches of the Hôtel du Collectionneur · Henri Marret

`tools/porch.py`. The [museums of Boulogne-Billancourt](https://musees.boulognebillancourt.com/fr/focus/exposition-des-arts-decoratifs-de-1925-une-visite-du-pavillon-du-collectionneur) and [L'Histoire par l'image](https://histoire-image.org/etudes/hotel-collectionneur-pavillon-ruhlmann) name the painter. Close photographs are in the pavilion's album at the [Musée des Arts décoratifs](https://madparis.fr/pavillon-du-collectionneur-ruhlmann), which forbids reuse. Each stands 1.72 m high on the wall behind three columns.

| Plate | Gives |
|---|---|
| A45579S, 22 June 1925 | Both bays of each painting, at 110 to 120 scan pixels to the metre |
| A45580S | The same from the same tripod, darker, with its own grain |
| A45494, 18 June 1925 | From farther east, so it sees behind part of each column and the inner end of the east painting |

The two fitted cameras in `esplanadeSurvey.ts` lay the wall flat with no other help, and the top and bottom edges of both paintings then agree within 3 cm. The width, 2.8 m, joins the inner edge seen in one view to the outer end seen in the other. The oblique plate slides up to 3 cm until it agrees where both see paint.

The plates are given one set of tones where they see the same paint, then joined band by band, so no seam shows. Only film grain is taken out, and nothing is sharpened.

**Not seen in any plate:** the outer end of the east fresco, a strip in its middle and its foot behind a notice board. In the west fresco, a strip in the middle and the outer end. These are filled with small patches of paint from the same fresco. That is a guess, and a shape from beside a gap can return in it.

**Limit.** The plates resolve about 1 cm. Poses, limbs and drapery are the painter's. Faces are not legible.

## The Twelve Months · Zofia Stryjeńska

`tools/polish_hall.py` with `tools/polishHall.json`. Six of the eight walls of the hall of the Polish pavilion carried two months each, between pilasters of flowers and under garlands and triangles.

| Months | Source | State |
|---|---|---|
| March, April | A73293, Auguste Léon, CC0 | Colour. About a third of the picture is in view |
| May, June | A73293 | Colour. A fifth stands behind a column |
| July, August | A45684S, Auguste Léon, CC0 | Colour. The left sixth stands behind a column |
| November, December and January, February | Photograph credited to garvest.com, CC BY 3.0, on [zpe.gov.pl](https://zpe.gov.pl/a/wazne-dziela-polskiej-sztuki-stosowanej/DwGx7pWKx) | Black and white photograph with inferred colours. 70 to 80% in view |
| September, October | no open photograph | Inferred: wreaths and pilasters from her other walls on the blue ground seen on the sliver in A45684S, and no figures |

1. The flower tiles have one layout on all walls. It gives every plate its camera, to 2 or 3 scan pixels, and with it each wall laid flat.
2. The same tiles were painted in the same yellow, so their brightness measures the light on each wall. That is evened out.
3. Strips behind columns are inferred. One of her flower pilasters stands in each, because the gaps are about as wide as a pilaster and a pilaster divides pictures on every wall. It covers up to 4 cm of the photographed picture at the cut. The right end of March carries her leaf band upright.
4. The blue part of March and the whole of September and October carry garlands from March, sprays from July, a flower tile and the grass at the foot of May. Mirrored garlands close into wreaths, which her own pictures do not do. No figure is added.
5. November to February have inferred colours. The light and dark are the photograph's. The colours are measured on her walls that are known in colour, muted, and matched like with like: leaves, white shirts, turf, carts. They are a guess, not a record.

The order of the walls round the hall is partly inferred: it follows the months clockwise, and each photograph fixes two neighbours. The upper flower tiles repeat the lower ones, which are better lit. The triangles are redrawn from the photographs.

The passages from the two doors to the hall are plain, because no photograph shows them.

## Cut panels of the Polish court · A45681S, A45678S

Dark plaster, cut and painted with the arms of towns and with folk ornament. Work files: `polish-walk` in the project's shared folder.

- `polish-walk-poznan`, `-wilno`, `-lwow` and `-end`: squared up from the 1520 by 2048 scan of A45681S with a camera solved from beams, pilasters and floor joints (`fit.py`). The light was made even, the grain taken out, and each half completed from the other (`clean2.py`). The colours are the plate's own under a soft edge. A hard division into colours destroyed the drawing. In Poznań, Wilno and the end panel the paint was then made even with `tools/polish_walk_paint.py`: it keeps the measured outline and gives each paint one colour, because the clouds in it were the grain of the autochrome. Its input is in `polish-walk/squared`.
- `polish-walk-tulip`: the panel stands in deep shade in A45678S. It repeats every 99 cm and mirrors on its axis, so the tiers and halves were laid over each other (`stack.py`), and the drawing traced from that (`trace.py`). Celadon for the leaves and cream for the rest, from the colours of the plate.
- `polish-walk-lwow` is traced over that (`trace_lwow.py`): bands of five stripes, as counted at the top of the arches, and four discs in each crossing. Its shield is seen too steeply to read the lion, so there the photograph itself stays, soft as it is. A45680XS shows the same view and nothing more.

### Whole pictures that exist but may not be used

The National Museum in Warsaw keeps fragments and records of the six canvases. Zofia Stryjeńska died in 1976, and its [catalogue](https://cyfrowe.mnw.art.pl/pl/zbiory/545143) marks another work of hers "licence for use, copyright in force". These pictures are therefore linked, and nothing in the scene is copied from them. With permission they could replace the inferred parts.

- Black and white photographs of two whole pictures, May and June, and September and October, in [an article on the Seasons](https://sztukadwarazy.substack.com/p/dwa-spojrzenia-pory-roku-zofii-stryjenskiej). Their keeper is not named there.
- September and October has a pale ground. Two leaf arcs frame three groups above: a bending figure, an embracing pair and a kneeling woman at a fire. Below stand a couple, a musician with a cello under a small roof, and a nobleman with a lady. Small words name the months and the dances.
- Colour fragments of January and February (177 by 180 cm), July and August (164 by 275.5 cm) and November and December (174.5 by 275.5 cm), in [the publisher's list](https://boszart.pl/zofia-stryjenska-katalog-obrazow-paintings-catalog/) and [an article on Polish art deco](https://niezlasztuka.net/o-sztuce/polskie-art-deco/). They would give the colours of the two black and white walls.

## Papers, mosaics and bills of the street gates

Each picture comes from one autochrome by Auguste Léon, Musée départemental Albert-Kahn, CC0 1.0. `src/kit/paintings.ts` hangs them, and `paper()` there wraps a picture round a vault or a bowl.

| Picture | Plate | How |
|---|---|---|
| `vigne.webp`, the vine paper of the Porte Saint-Dominique-Fabert | A47249S | The pattern repeats every 3.092 m across and 1.008 m up. The wall was squared, its light evened out, the repeats lined up by a slow warp and averaged. That takes away the grain and the bars of the grille in front, and draws nothing new |
| `nus.webp`, the two reclining figures over its doors | A47249S | Squared and cleaned lightly. The grille's bars were filled from the paint beside them |
| `mosaic-rim.webp`, `mosaic-column.webp`, `mosaic-bowl.webp` | A45673S | Cut from the two pools of the Porte Saint-Dominique-Constantine and mirrored round the parts that face away |
| `affiche-nicolas.webp`, `affiche-heidsieck.webp` | A48046S | Squared and cleaned lightly |
| `affiche-bouteilles.webp` | A48046S | A winter notice covers the top half. Below it the feet of DEPUIS NICOLAS and the line "fines bouteilles" can be read. The heads of the letters follow the same words on the bottle posters beside it. Drawn by `tools/signs/nicolas.py` |

## The flowers of the barge Délices · Paul Poiret

`tools/barge.py`. A73765X, 12 May 1925, Auguste Léon, CC0, shows four windows of the red barge from the quay at 125 to 170 scan pixels to the metre.

1. The camera already fitted for the plate and twelve corners of the window frames lay the side flat, to 6.5 pixels at worst.
2. Film grain comes out as on Le Poète. Nothing is sharpened.
3. The leaf, disc and lilac over the first window return over the fourth. The painting therefore repeats every three windows, 6 m. A73764X shows it along the whole river side, too small to check each flower.
4. The white frames and the black middles of the discs fix the haze and the colour of the light. The plain panels take their rust from the same comparison.

What was filled:

- Behind the couple: half of the disc over the second window and the lilac between two windows, both taken from their neighbours.
- The feet of the flowers, about 55 cm, hidden by the edge of the quay in every known view. They repeat flowers from beside the next window.
- The painter is not recorded on the plate. The official report has not been searched for the name.
- In May the boat lay about 4 m further from the bridge than in the scene, which follows the summer plates.

## Pictures of the toy village

Autochromes by Auguste Léon, Musée départemental Albert-Kahn, CC0 1.0. Hung by `src/places/jouet/court.ts` and `src/places/jouet/arches.ts`.

| Picture | Plates | How |
|---|---|---|
| `jouet-arch-1.webp`, the flowered face of the arches | A47245S | Laid flat by `tools/toyArch.py`. Every spray stands where the plate shows it. Those hidden by the fence, and the face of the second arch, repeat whole sprays |
| `jouet-reveal-1.webp`, the inner sides | A47196S | Squared, then repeated with every other sheet turned by half a turn. Clusters cut by an edge were taken out |
| `jouet-1.webp`: five oval paintings | A47198S, A47245S | Squared, with the shadow of the roof lifted. The ladybird and the lady are clear. The other three stay as soft as the plates |
| `jouet-1.webp`: window displays | A47188S, A47198S | Cut from the plates with their reflections. Two were mirrored to fill the width |
| `jouet-1.webp`: scroll ornament and flower | A45675S, A47188S | Traced by hand over the plates |

## The carnations of the blue barge · Paul Poiret

`tools/carnations.py`, hung by `src/plants/carnations.ts`. A47155S and A47156S, 5 October 1925, Auguste Léon, CC0, were made from one place on the quay. A45420S, 10 June 1925, shows the whole river side from the bridge. The archive's caption calls this boat Amours, a name that A47104S gives to the white one. This page only says the blue barge.

1. Eighteen marks on the window frames, the head and the foot of the wall give the camera, within 8 pixels. The size comes from the 20.3 m cabin already in the scene. The wall is then 1.88 m high, which is what the scene had.
2. Both photographs show two windows, then three in one frame, then two, even about the middle of the cabin. The scene had seven equal ones. In A45420S this layout fits all twenty corners within 10 pixels.
3. The flowers also run evenly out from the middle, on both flanks. The quay plates show 13.3 m, so the west end is the bridge end mirrored.
4. The two plates are averaged and only grain is taken out. Nothing is sharpened.
5. Glare pales the far end. Its darkest and palest paint is brought to the tones of the near paint.
6. October has faded the blue. In June the middle tone of the wall is a third as bright as the white frames and half again as blue, so the copy leans that way.
7. The lattice above is one clear repeat, 32 cm, from between two lamps.

What was filled or guessed:

- The paint behind five lamps, from the paint around them.
- A corner under the middle windows, below the edge of the plate.
- Berries and spokes at the bridge end, finer than a slanted view can show. They are borrowed from the same flowers nearer the camera.
- The lamps' brackets on the west half, mirrored.
- In the photographs the paint runs almost to the water. The scene keeps a plain blue band of hull below it, because the deck height follows other plates.

## Stained glass of the Dutch pavilion · Richard Roland Holst

`holland-windows.webp` holds four of the ten designs at the Rijksmuseum, RP-T-1979-231-E to H, public domain. They are trimmed to the frame and only made smaller. `lit` on a surface in `src/kit/paintings.ts` makes the picture glow as glass does with daylight behind it. The drawings do not say which window stood where.

From outside the glass is dark and the leads are pale. `holland-outside.webp` has that side, piece by piece from the museum's scan of A45414S by `tools/dutch_outside_glass.py`. The brick screen hides the foot of the right window, its last light and a corner of the left one: there the net goes on plainly, inferred. It is far finer than the designs show.

## Pictures of the Provence pavilion

- Plates: A47897S to A47900S, 30 October 1925, for the fireplace by Paul Dardé with the tales of Perrault. A46192S, 5 September 1925, and A45649S, 1 July 1925, for the rest. The museum's 2000 pixel copies, except A45649S at 960.
- Method: `tools/provence_pictures.py` lays the four plates of the fireplace over one another and averages them, which halves the grain. Each picture is then laid flat into `provence-contes.webp`. No line was drawn and nothing was sharpened.

## Flowers over the door of the Horticulture hall

- Plate: Auguste Léon, A46205, 7 September 1925. The 2000 pixel copy of the museum's portal.
- Method: `tools/horticulture.py` solves the panel's four corners from the camera, lays it flat, evens the light and takes out the plate's grain. No line was drawn and nothing was sharpened.
- Seen: the whole panel and the word HORTICULTURE. Smaller than about 2 cm the plate shows only colour, so petals are patches.

## Tiles and doors of the North Africa pavilion

- Plates: A47100 and A47101S, Auguste Léon, 24 September 1925. A45444S, Roger Dumas, 16 June 1925. A48006S, Roger Dumas, September 1925. The museum's 2000 pixel copies.
- Method: `tools/maghreb.py` lays each piece flat from its corners and takes out the plate's grain.
- Tunisia's door: the left column is copied and mirrored, because the right one lies half in shadow. The roundel of the name board is copied from the right. The seven letters are redrawn on strokes measured between the leaves.
- Tunisia's window: as photographed, except the foot, which palms hide. An inscription there is lost. Small squares from the clear corner stand in for it.
- Algeria's tile: redrawn from the average of twelve tiles and their mirror images. Its finer lines are lost in the plate.
- Morocco's bronze door: as photographed, without the scratch and with even light.

## Tiles of the bench and the blind doors behind Spain

- Plate: A45637, Roger Dumas, 1 July 1925. The museum's 2000 pixel copy.
- Method: `tools/spain_bench.py` lays the back, one arm and a length of the narrow strip flat from their corners, takes out the grain and the veil of the shade. No line was drawn and nothing was sharpened.
- Seen: two thirds of the back and the whole arm. The near arm hides the lower left of the back, which is mirrored from the right.
- Inferred: 14 cm in the middle of the foot, where neither side is seen. The bud there is the one from above. Seat, front and outsides repeat the arm.
- Blind door: the mosaic from the gable of shells up, 1.2 m wide, seen in deep shade. Its plain border is drawn out by 7 cm at the right, where the jamb hides it, and turned over for the left. The second door, which no plate shows, has the same.

## Marbles of the portico of Saint-Pons

- Plates: A45606S and A45605S, Roger Dumas, 1 July 1925. The museum's 2000 pixel copies.
- Method: `tools/saint_pons.py` reads tone, size of the clouds and run of the veins of six stones from the plates, each against the white wall beside it.
- Inferred: the course of single veins. The plates are too coarse to show it, so it is drawn at random within what was read.

## Glazes and boards of Indochina, Colonial Art and the flower court

- Plates: A45449, A45446S, A45445S, A45447S and A46202 for Indochina, A46139S and A46140S for the stained glass of Colonial Art, A46203S and A46204S for the vase of the flower bed, A48001S for the road jar. Musée départemental Albert-Kahn.
- Method: `tools/asie.py`, `tools/colonial.py` and `tools/court.py` lay each piece flat or unroll it, average the plates and take out grain and light. No line was drawn.
- Seen: about a third of each jar. The strip goes round three or four times, with its ends melted together.
- The window of Colonial Art is seen through the open door, so its lower right part is hidden. That part stays as dark as the plate shows it.

## The choir of the village church · Denis, Desvallières, Marret, De Maistre

`tools/egliseMurals.py`, hung by `src/places/albert/egliseArt.ts`. Plate II-25 of the official report, photograph by Marc Vaux. Measurements and what was filled in: [the church](atlas/eglise.md#the-painted-choir). The plate has a coarse screen and one tone. Only the screen is taken out. Nothing is sharpened and no colour is guessed, so all pictures keep one warm grey.

## Painted glass of the dome of the Home du Jour

- File: `public/paintings/home-dome.webp`. Source: [A45450](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-home-du-jour-societe-pour-toutes-constructions-d-art-moderne-et-pratique/617a7a42cf8b8968b337ae3b), Roger Dumas, 16 June 1925, Musée départemental Albert-Kahn, CC BY-SA 4.0. The painter is not known.
- Method: `tools/home_glass.py` lays the bay right of the middle rib flat through the solved camera and takes out the grain. No line was drawn and nothing was sharpened. The leads are shapes in the scene.
- Inferred: the lower left column of the bay, hidden by the mast, is the right one mirrored, as the bay on the other side of the rib shows it. All four bays have this picture.

## Leaded windows of the pavilion of the Serbs, Croats and Slovenes

- File: `public/paintings/yougoslavie-glass.webp`. Source: [A45637](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-de-l-espagne-patio-andalous/617a7a42cf8b8968b337a3df), Roger Dumas, 1 July 1925, CC BY-SA 4.0.
- `tools/yugoslavia_glass.py` lays each of the five lights flat from its own frame and holds its paint against the wall beside it. Leaves hide the foot of the fourth and corners of the third and fifth. The leads of a neighbour close them, which is inferred.
