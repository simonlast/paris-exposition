# Rebuilding a shop window from its photograph

The method was worked out on the Boutique Simultané (plot 16) on 22 December 2026. It applies to any display of real objects. The rule is to find the real thing first and to draw nothing from imagination while evidence is left.

## 1. Place everything with the photograph's camera

`tools/storefront/camera.mjs` turns a pixel into metres. It needs a fitted comparison camera and one known plane.

- Give the foot of an object the height of the display floor and read its depth. Then read its top at that depth.
- Print the feet of many objects at two or three floor heights. The right height puts them all behind the glass. At the Simultané the floor is 0.47 m above the deck.
- Check the camera against the glass edges first. The eye height is measured from the ground, not from the deck.

## 2. Name the real objects

Straighten each flat object and compare it with collections. The white "card" in the Simultané window is Delaunay's 1925 album, open with its plate upside down beside the title page. New York Public Library scans [1636551](https://digitalcollections.nypl.org/items/332aba00-29ae-0133-36a3-60f81dd2b63c) and 1634889 match it shape for shape, so the scene uses them.

Read all photographs of a shop together. The avenue and quay views show the same three cloths in opposite order. That is one folding screen seen from both sides, so the shop was open from front to back. It had been modelled as two closed rooms.

## 3. Recover patterns by stacking repeats

`tools/storefront/repeats.py` flattens a cloth, fits its repeat and averages every copy on to one cell. A motif 10 pixels wide in the photograph comes back with lines of about 1 pixel. The stepped cloth came out the same from both photographs, which were folded separately.

Then redraw the recovered cell as sharp shapes, at the size of the real cloth (`simultane_prints.py`). Do not use the averaged picture as the texture. Take the darkness of each area from the photograph. Orthochromatic plates show red as nearly black and blue as pale.

## 4. Drape cloth, do not model it

`tools/storefront/cloth.mjs` is a small cloth solver for the bake. Cut the piece flat at its real size, pin it where the photograph shows it held, give it the furniture and floor to fall on, and let it settle.

- A garment is a ring of cloth cut wider at the hem than the space it has.
- A thrown scarf starts gathered along the path seen in the photograph, with two or three pins.
- A crumpled piece starts squeezed to about 55% and is dropped.

## 5. Bake once, draw cheaply

`node tools/storefront/simultane.mjs` writes `src/places/bridge/shops/simultane.bin`: 75,000 triangles in 0.8 MB with their own occlusion. One 2048-pixel atlas serves three materials, so the whole display adds three draw calls. The glass uses a baked street probe, `node tools/probe.mjs --simultane`.

Moving parts of a shop also needs `npm run bake -- shelter`.

## 6. Say what is known

| Object                                          | Standing           | Basis                                                                                   |
| ----------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------- |
| Album                                           | Surviving copy     | NYPL scans. The colours are the album's own                                             |
| Stepped and triangle cloths                     | Documented pattern | Both photographs. Colours inferred                                                      |
| Slanted plaid                                   | Documented pattern | Geometry from the avenue plate, checked on the quay. Colours inferred                   |
| Zigzag cloth                                    | Documented border  | Quay photograph. The pale ground beyond the border is lost in a reflection              |
| Positions of all quay objects                   | Documented         | Fitted camera, about 5 cm near the glass and 20 cm at the screen                        |
| Striped silk, scarf over the bag                | Partly documented  | Position, folds and contrast from the photograph. The motifs are read from a few pixels |
| Chevron purse, round-patterned bag              | Partly documented  | Main lines visible. Details and colours inferred                                        |
| Two dark garments, dark hanging cloth           | Inferred           | Outlines only, behind the reflected balustrade                                          |
| Avenue garments, bottles and boxes              | Partly documented  | Outlines from the MAD plate. No measured camera                                         |
| Blind, terrazzo base, credit line, side shelves | Documented         | Quay photograph                                                                         |

Colours come from the [1925 album](https://digitalcollections.nypl.org/items/332aba00-29ae-0133-36a3-60f81dd2b63c) and the surviving fabrics shown by [Bard Graduate Center](https://exhibitions.bgc.bard.edu/soniadelaunay/maison-sonia-making/). No colour record of this window is known.

NYPL believes the album is in the public domain in the United States. Delaunay died in 1979, so it may still be protected elsewhere.

## Raised signs

The Cooper Hewitt plate shows each letter of the Simultané sign as a fine white line in front of a dark band. The line is the 13 mm edge of a strip and the band is its 65 mm return and shadow. The depth comes from the shift between edge and root. Letter positions were read on the plate, straightened at the plane of their faces. `src/places/bridge/shops/stripSign.ts` builds the strips and `src/places/bridge/shops/signShadow.ts` draws the shadow on the board for any position of the sun.

## Fourrures Weil

Two scans of the report plate were aligned and averaged, which removes most of the print screen. The larger one is on the [Worldfairs forum](https://www.worldfairs.info/forum/viewtopic.php?t=4825) and is used for measuring only.

| Object                                         | Standing          | Basis                                                               |
| ---------------------------------------------- | ----------------- | ------------------------------------------------------------------- |
| Case, bowed lights, reeded frame, stepped WEIL | Documented        | Fitted camera, 4.5 pixels at 1,272 wide                             |
| Five carved panels                             | Partly documented | Outlines traced on the plate. Fine strokes and species are inferred |
| FOURRURES WEIL, PARIS, 4 Rue Ste Anne          | Documented        | Read on the larger scan. The last line, PRÈS L'OPÉRA, is a guess    |
| Figures, capes, hat, stands, checked cloth     | Partly documented | Positions and outlines from the plate. Faces and hands are inferred |
| Skins on the floor, tails                      | Inferred          | Dark and light masses only                                          |
| Colours of wood, fur and velvet                | Inferred          | Tone from the plate. The report names varnished wood                |

Run `weil_prints.py` for the atlas and `weil.mjs` for the display.

## Fourrures MAX

The [report plate](https://cnum.cnam.fr/pgi/fpage.php?4XAE94.11/111/100/314/67/289#ill-24) looks straight through the shop to the river balustrade. The scan has lost everything between black and white, so outlines are good and tones are not.

| Object                                                 | Standing          | Basis                                                                                                                           |
| ------------------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Posts, door, transom, bars that spell M A X            | Documented        | Fitted camera                                                                                                                   |
| Wrought sign with woman and deer                       | Partly documented | Every leaf, figure and letter read by hand off the straightened plate (`max_sign.mjs`). Thin strokes are thicker than they were |
| White cape and coat, braid, ball collar, spotted cap   | Documented        | Outline and folds from the plate. Named ermine and skunk in L'Illustration, 31 October 1925                                     |
| Dark coat with deep fur hem                            | Partly documented | Outline only. The front is not seen                                                                                             |
| Figure at the river front                              | Partly documented | Seen from behind. Her face, hands and jacket are inferred                                                                       |
| Velvet curtains, carpet, stages, turntables, show card | Partly documented | Positions and main shapes. The small letters on the card cannot be read                                                         |
| Colours                                                | Inferred          |                                                                                                                                 |

Edit `max_sign.mjs` for the sign. Run `max_prints.py` for the atlas and `max.mjs` for the display.

**The awning, 22 December.** The plate shows its front edge twice: directly over the glass, and mirrored in the fanlight. The two lines together fix it at 0.55 m out and 3.42 m up, to about 4 pixels at 1,239 wide. The mirrored ends give its width, from 1.73 m left to 1.75 m right. One arm shows in the mirrored corner; its lower end is inferred. The dark shapes below it are the crowns of the shops opposite. They only show so black against the sky if the ceiling inside is dark, so it is dark now. Nothing hangs on the river front, where the plate has open sky.

**Floor and discs.** Laid flat, the plate shows groups of three to five pale curved strokes, 4 to 9 cm long, on near black, both on the floor and on the discs under the figures. Their exact order is inferred. The block under the far figure has a denser pattern of its own.

## Chaussures Cécil

One photograph: [report plate XXI](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0107), laid flat on both halves of the folded wall with the fitted camera.

| Object                                                          | Standing          | Basis                                                                                                                                                                                |
| --------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Folded wall, two windows that dip to the fold, case, foot board | Documented        | Corners read on the flattened plate                                                                                                                                                  |
| Les Chaussures Cécil, twice                                     | Documented        | Every letter traced. Silvered glass, because the letters mirror sky above and shops below. The sky in them is 1.1 to 1.2 times as pale as the frosted ground, the houses 0.5 to 0.65 |
| Eight silhouettes of shoes and boots                            | Documented        | Traced. The report credits René Prou for the shop, Loupot for the signs and shoe models, Jeannin for the engraved glass, Bourdier for the case                                       |
| Wing of bronze on the fold                                      | Partly documented | Outline, ribs and row of points traced. Metal and depth are inferred                                                                                                                 |
| Boot, strapped shoe, spotted shoe, card, bulb, glass shelf      | Documented        | Place, outline, cut-outs, teeth and heels from the plate. The far sides are inferred                                                                                                 |
| Shoe at the left edge                                           | Partly documented | Half hidden by the lip                                                                                                                                                               |
| Dark leaves and a pale ribbon above the boot                    | Left out          | Cannot be identified                                                                                                                                                                 |
| Colours, leathers                                               | Inferred          |                                                                                                                                                                                      |

Run `cecil_prints.py` for the atlas and `cecil.mjs` for the shop. The shoes are in `shoes.mjs`.

## Francis Jourdain

One photograph: [report plate XXXI](https://cnum.cnam.fr/pgi/fpage.php?4XAE94.11/127/100/314/67/289#ill-32), taken from the quay. The report credits Jourdain himself and names the front as wrought iron.

| Object                                                       | Standing          | Basis                                                                                                                                                     |
| ------------------------------------------------------------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Iron rails, post, door, both lines of the name, CÉRAMIQUE    | Documented        | Read on the plate laid flat on the glass. The word on the door is traced, and its last letter runs behind the frame. The lintel hides the tops of FRANCIS |
| White shelves in four steps, black skirting, pale sill       | Documented        | Same reading, 30 cm behind the glass. The depth follows from the sill and the lowest level                                                                |
| Lamp, jars, coffee pot, covered cups, plates, beakers, bowls | Documented        | Outline, size and place from the plate. The backs and the insides are inferred                                                                            |
| Dark glasses, black pots                                     | Partly documented | Only their lights show                                                                                                                                    |
| Price card                                                   | Partly documented | JOURDAIN can be read. The other lines cannot, so they are ruled lines                                                                                     |
| Wallpaper with pointed leaves, spotted curtain               | Partly documented | Visible where the reflection is dark. The drawing of the leaf is simplified, their full width is inferred                                                 |
| Striped cloths over a low chest                              | Partly documented | The cloths show, what carries them does not                                                                                                               |
| Colours                                                      | Inferred          |                                                                                                                                                           |

Run `jourdain_prints.py` for the atlas and `jourdain.mjs` for the shop.

## Pleyel

Two photographs, both link only: [Maciet 309-20-39](https://dr.madparis.fr/IMG/jpg/maciet-309-20-39-expo-1925-pleyel.jpg) from the avenue and a second plate from the front ([Pianos Esther](https://www.pianosesther.be/Pleyel-Histoire/Devanture-Boutique-Pleyel-Paris-1925.jpg)). Herbst signed the front as decorator. G. Rémon in Mobilier et décoration, February 1925, names Ruhlmann's quarter grand in waxed rosewood with broad flutes.

- Documented: sign, letters, grooves, door grille and ring, the gilt label 88 PLEYELA 88, the piano's pose and outline, its lozenge key cover, handles and pedals, the long table, the leaf wallpaper.
- Inferred: every colour, the right-hand wall, the first line of the label.

## Impressions Paul Dumas

One photograph by day, link only: Maciet 309-20-34 (MAD-Dumas), 2000 pixels wide. `src/places/bridge/shops/dumasPlan.ts` holds its camera, `tools/storefront/dumas.mjs` the display, `tools/storefront/dumas_prints.py` the two prints and `tools/storefront/dumas_roses.py` every bloom of the flowered one.

- Documented: the front, the letters, the zigzags, the notice in the leading (LES ARTICLES EXPOSES SONT LA PROPRIETE DE G. VERNET), two skirts and a gown in each window, both prints and their repeats, the kind, place and size of the blooms in the flowered print (two thirds of the repeat, the rest is hidden behind a skirt; petals, small leaves and stalks are inferred), the leaded door with its lever, the folding card with figures about a parasol, the signature of René Herbst, the fringed awning, and the metal of the sign with the middle of 4,448 bumps (`tools/storefront/dumas_sheet.py`).
- Partly: the dark gown at the right, the speckled cloth, the dark skirt and the table inside.
- Inferred: all colours, everything seen from behind, the bumps of the sign where letters, bars or the awning hide them.

## Siégel

Two photographs by day, taken from nearly the same spot and both link only: Maciet 309-20-39 (MAD-Siegel) and plate 32 of the Herbst album. The display had changed between them. We show the Maciet one. `src/places/bridge/shops/siegelPlan.ts` holds the plan and the lens.

- Documented: nine boards a side, set in folds and painted white, grey and dark, cut round the wall cases; the grey moulded jambs in front of them; the white board under the glass; both wall cases, their shelves and what stands on them; dark cloth in widths with pale edges; the couch with its rolled back; the pose of the mannequin, her flat hair, the low back closed by a dark satin band with four hooks, the gathered skirt, the satin panel with a petal hem, the strapped shoes.
- Partly documented: the little relief in the left case. Its light and dark patches are traced, but its subject cannot be made out.
- Inferred: every colour, the side of the figure turned away, the kind of objects in the dark boxes, the writing on the cards.

## Becker fils

Two photographs. The print by Collas (Collas-Becker, link only) looks in from about 45 degrees, and the open autochrome A47154 passes the same window. The plan in `src/places/bridge/shops/beckerPlan.ts` satisfies both.

- Documented: two parallel panes aslant, the second set back 0.7 m; the pale post; the name down the first pane and the framed sign with flowers; both figures and their dress; the hanging and scattered silks; the pale wall with its dark skirting. A47154 gives the cream dress, the rust sash and the white cape.
- Inferred: the door, the right-hand wall, the ceiling, the colours of the second figure.

## À la Reine d'Angleterre and Florina

One photograph, [Maciet 309-19-15](https://dr.madparis.fr/IMG/jpg/maciet-309-19-15-expo-1925-boutiques.jpg), link only. It shows both fronts of plots 7 and 9 almost square on, and looks right through the furrier's shop to the balustrade over the river. The balusters, 0.32 m apart, fix the distance of the lens.

- Documented: every measure of the two fronts, the leopard skin round the window, three stepped flutes with white tubes at each side, both signs letter by letter, the painted panel with a couple of the 1850s, the four figures, the oval warrant, the SIEGEL card, the white pelt over the step, the zigzag with horns and seven-rayed flowers, the ironwork of the perfumer's door, and the place, size and kind of each sprayer, flacon and dressed box. The curtain with rings of petals and feathered leaves behind them and behind the door.
- Partly documented: the first figure's dark coat, whose leaves and collar hardly show; the cloth on the side wall, its left half only; the text and arms of the warrant, which are kept as unreadable lines and grey shapes; two round white heads among Florina's boxes; the river grille, which shows only in part.
- Documented by measure: the river window stands 3.93 m behind the avenue front. Its reversed letters, rail and floor line all agree ([how](../docs/history/log/2026-12-23-river-window-of-the-furrier.md)).
- Inferred: every colour, the side walls, the right half of the river front and the porch before it, the screen behind the figures, the back of the perfumer's room and the cut of the smallest bottles.

Run `reine_prints.py` for the atlas and `reine.mjs` for the shops. `reine_trace.json` and `reine_panel.json` hold the outlines read from the plate.

## Paul Kiss

Three photographs of the same objects, and one of the front. The grille survives: Musée des Arts décoratifs, inv. 994.21.1.

| Object                                                              | Standing          | Basis                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FERRONNERIE and PAUL KISS, posts, transom, kick panels, pale handle | Documented        | A45530, straightened at the glass. Good to 6 cm across                                                                                                                                                                                                                                                           |
| Orange-brown clusters at the ends of the upper line                 | Partly documented | Colour and outline on A45530. That they are iron roses is inferred                                                                                                                                                                                                                                               |
| Grille with bathers, lilies and pheasants                           | Documented        | Clouzot, _La ferronnerie moderne_, 1925, plate 32, in the [museum's PDF, page 25](https://madparis.fr/IMG/pdf/abecedaire_version_pdf_v3.pdf), and [report III, plate LIII](https://cnum.cnam.fr/pgi/fpage.php?4XAE94.3/169/100/318/29/289). Rods traced on both and on the museum's photograph (`kiss_trace.py`) |
| Size of the grille                                                  | Inferred          | 3.5 m, to suit the opening                                                                                                                                                                                                                                                                                       |
| Two stands, round table, mottled vase                               | Documented        | Clouzot, plate 32, captioned "ensemble de la boutique du pont Alexandre III". Fine ornament is simplified                                                                                                                                                                                                        |
| Bowl and stepped lamp on the stands                                 | Partly documented | The plate cuts them off just above their feet                                                                                                                                                                                                                                                                    |
| Arrangement, floor, colours                                         | Inferred          | One pale object at the height of a stand's marble top shows in the left light on A45530                                                                                                                                                                                                                          |

Run `kiss_trace.py` for the rods, `kiss_prints.py` for the atlas and `kiss.mjs` for the display.

## A. A. Hébrard

No photograph of the shop is known. Its goods are. The window built from them was taken out on 22 December 2026, because the front was inferred. The pieces stay in `tools/storefront/hebrard/`.

| Object                                                    | Standing          | Basis                                                                                                                                                                                                                                                                                                     |
| --------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Copper vase inlaid with silver, silver basket with grapes | Documented        | Jean Serrière for Hébrard, [report V, plate XXXI](https://cnum.cnam.fr/pgi/fpage.php?4XAE94.5/111/100/310/29/285#ill-32). Outlines measured, sizes and colours inferred. Four bars and eight crossings round the vase are inferred from the half that shows                                               |
| Glass by Maurice Marinot                                  | Partly documented | The [Marinot chronology, page 5](https://lestanzedelvetro.org/wp-content/uploads/2021/06/CS_Marinot_eng-2.pdf#page=5) says it stood here in 1925. Forms, sizes and colours follow dated pieces in the Metropolitan Museum, the V&A and the Art Institute of Chicago. Which pieces stood here is not known |
| Bronze relief, The Apple Pickers                          | Inferred here     | Degas, cast by Hébrard in 1920, [Metropolitan Museum 29.100.422](https://www.metmuseum.org/art/collection/search/196491). Its surface is the museum's CC0 photograph; the depth follows the greys                                                                                                         |
| Footed bowl, charger                                      | Inferred          | A footed bowl by Serrière of about 1925 with the same silver zigzag. The charger repeats its border                                                                                                                                                                                                       |
| Front, letters, silk, velvet, blocks, shelves             | Inferred          |                                                                                                                                                                                                                                                                                                           |

Run `hebrard_prints.py` for the atlas and `hebrard.mjs` for the display.

## Le Batik Français

Two photographs: the [report plate XV](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0095), from the right, and [EALP 0 223](https://dr.madparis.fr/IMG/jpg/ealp_0_223.jpg), from the front and very sharp. The ironwork is the same in both. The displays differ: **we show the one in plate XV**, because that is the comparison photograph.

| Object                                                                | Standing          | Basis                                                                                             |
| --------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------- |
| Ribbed bars, struts, six plaques, corner flowers, beads               | Documented        | Straightened EALP 0 223, scaled to the 3.18 m opening                                             |
| Three names and the hanging flower                                    | Documented        | Outlines traced from the same picture (`batik_iron.py`)                                           |
| Walnut frame, hammered plinth blocks, awning case                     | Documented        | EALP 0 223. Our lintel is 17 cm lower, so the awning case is squeezed                             |
| Lattice dress, open waistcoat with corded edges, gauze sleeves        | Documented        | Plate XV through the fitted camera. Her head is plain, turned to her raised hand, hair in a knot  |
| Spotted side curtains, bolster with hexagons, note card, framed study | Documented        | Shape, place and motif from plate XV. The writing cannot be read                                  |
| Cloths over the rail, banded stool cloth, jacket, beaded dress        | Partly documented | Place and outline. Small prints are inferred                                                      |
| Deck boards and doormat                                               | Partly documented | Both photographs show the boards in front of the shop. Their reach across the passage is inferred |
| Colours                                                               | Inferred          |                                                                                                   |

Run `batik_iron.py` for the traced ironwork, `batik_prints.py` for the atlas and `batik.mjs` for the shop.

## René Herbst

Two views of the front solved together: [report plate XXX](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0125), which we compare with, and Herbst's own plate 37. Five pictures of the room at MAD Paris ([69b](https://dr.madparis.fr/IMG/jpg/maciet-309-20-69_expo-1925-herbst2.jpg), [71c](https://dr.madparis.fr/IMG/jpg/maciet-309-20-71_expo-1925-herbst3.jpg)). The arrangement changed between the pictures. **We show plate XXX**.

| Object                                                                                      | Standing                | Basis                                                                                                               |
| ------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Porch, posts, door on the left cheek, hanging lamp                                          | Documented              | Plates XXX and 37                                                                                                   |
| Figure with an arm flung out, striped wrap                                                  | Documented              | Outline and every stripe from plate XXX. The face can hardly be read, so only a nose is shown. The back is inferred |
| Two pale motifs on the door                                                                 | Documented              | The plate itself, straightened. What they show cannot be read                                                       |
| Slatted armchair, bowl, book rest, shelf of books                                           | Documented              | Plate XXX. Titles are not legible                                                                                   |
| Wallpaper, lamp standard, pottery stand, sideboard with harlequin, painting, rug, tub chair | Documented for the shop | 69b and 71c. Their place on this day is partly inferred. In plate XXX the left wall reads darker and more broken    |
| Voile across the river window                                                               | Documented              | Plate XXX                                                                                                           |
| Colours, porch floor                                                                        | Inferred                |                                                                                                                     |

Run `herbst_prints.py` with the scan for the atlas and `herbst.mjs` for the shop.

## Tétard Frères

[EALP 0 221](https://dr.madparis.fr/IMG/jpg/ealp_0_221.jpg), Musée des Arts décoratifs, a link only. Taken square on, and cut off 1.8 m above the floor of the shop.

| Object                                                                                      | Standing   | Basis                                                                                           |
| ------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| Beaten frame, scrolls, 72 star rings, white spirals, octagon, clips, letters                | Documented | Read from the plate. One corner of the star lattice by eye, the other three fitted to the plate |
| Pale canvas behind the sign                                                                 | Documented | Lit through from the river side: white at the edges, dark where the casing stands behind it     |
| Yokes, fluted strips, posts, slanting lights, octagon and mirror on the door, trade diamond | Documented | Plate                                                                                           |
| Silver, crystal and cachepots on two shelves                                                | Documented | Place, height and outline. Spouts, dark handles and everything facing away are partly inferred  |
| Two lower shelves                                                                           | Inferred   | Below the edge of the plate. They repeat the two above                                          |
| Plinth, panels under the glass, back wall                                                   | Inferred   | As plain as possible                                                                            |
| All colours                                                                                 | Inferred   |                                                                                                 |

The mirror hangs behind the door glass on two twisted cords, tied up in a loop below its clips. How the cords are fixed above the pale reflection is not visible; ours run up to the door head.

Run `tetard_prints.py` for the atlas and `tetard.mjs` for the shop.

## Delza

Autochrome [A45530](../public/photos/full/A45530.jpg) for everything. EALP 0 221, a link only, mirrors the shop in Tétard's door.

| Object                                                                    | Standing    | Basis                                                  |
| ------------------------------------------------------------------------- | ----------- | ------------------------------------------------------ |
| Festoons, rod, hooks, disc, roll, scallops, tassels, bunched fringe, door | Documented  | A45530, places and sizes                               |
| Two kinds of tassel, marble base                                          | Documented  | Both photographs                                       |
| Smooth fluted folds of the festoons, hollow round tips                    | Documented  | A45530 with its grain averaged out                     |
| Inside of the shop                                                        | Not visible | Left dark and empty, apart from the card in the window |

Run `npm run daylight` after any change to these shapes.

## L'Acropole

Autochrome [A47195](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-une-boutique-d-art-moderne/617a7a42cf8b8968b337a6c3), 12 October 1925, for the goods and every colour. [Maciet 309-20-39](https://dr.madparis.fr/IMG/jpg/maciet-309-20-39-expo-1925-acropole.jpg), a link only, for sharp lines. The goods differ between the two. **We show A47195**.

| Object                                                          | Standing        | Basis                                                                                                         |
| --------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------- |
| Four painted lights by Gerda Wegener                            | Documented      | Lines traced from both photographs, colours from A47195. Wegener and Leune are named on CNAM plate XXVI       |
| Outer left light                                                | Partly inferred | Under glare in A47195, so its paint areas come from the Maciet plate                                          |
| Iron bird with scrolls and twisted bars over each door          | Documented      | Traced from both photographs                                                                                  |
| Vases, covered dishes, cups, leather case, white label, notices | Documented      | Place and outline from A47195. Their depth, and whatever faces away, are inferred                             |
| Six statuettes                                                  | Partly inferred | Pose, height and colours from A47195. Faces, fingers and the flowers of the skirt are too small to read there |
| Wallpaper behind                                                | Partly inferred | Thin sprigs, wide apart, from Maciet x480 to 560. Which sprig stands where is not read                        |
| Chairs and the room behind                                      | Partly inferred | Form of the chairs from Maciet, places from A47195. The desk is a dark shape with two supports                |

Run `acropole_trace.py` with the Maciet plate for the lines, `tools/acropole.py` for the painted lights, `acropole_prints.py` for the atlas and `acropole.mjs` for the goods.

## Gants Alexandre

By L. Charrière-Térechtchenko. Two plates of the Musée des Arts décoratifs, solved together: [EALP 0 222](https://dr.madparis.fr/IMG/jpg/ealp_0_222.jpg), close, and [Maciet 309-20-39](https://dr.madparis.fr/IMG/jpg/maciet-309-20-39-expo-1925-acropole.jpg), the whole front next to L'Acropole. Links only. The goods were changed between the two. **We show EALP 0 222**.

| Object                                                                                                                             | Standing        | Basis                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------- |
| Beaten iron front, S and G in the door, handle, dimpled kicking plate                                                              | Documented      | Both plates                                                               |
| Three names, lit panel over the door, scrolls, cloth shades, rings, white band                                                     | Documented      | Both plates                                                               |
| 66 gloves, cuffs and bags with their beadwork, embroidery and tooling                                                              | Documented      | Outline and every stitch that can be read from EALP 0 222. Backs inferred |
| Long purse with two beaded tassels beside the post                                                                                 | Documented      | EALP 0 222. Its chain above and the cord behind the post are inferred     |
| White cuffs on the upper left shelf                                                                                                | Partly inferred | Half lost in a reflection                                                 |
| Cards: Grand Prix, Vente au détail, Our gloves are sold, Pas de maison de détail                                                   | Documented      | EALP 0 222. Two lines behind the long gloves completed from the twin card |
| Card of the bag maker, 175 rue St Honoré                                                                                           | Partly inferred | The name is read as Simone Gans, the third line hardly at all             |
| Stands in the outer third of each case                                                                                             | Partly inferred | Place from Maciet 309-20-39. The pieces repeat others in the window       |
| Painted boards with dark hands, notice of Marshall Field & Co, marbled paper, eight-sided mirror, lath chairs, table, boxes, stool | Documented      | EALP 0 222, through the glass. What the mirror shows is inferred          |
| Low counter on the left                                                                                                            | Partly inferred | A pale panel in a moulding                                                |
| Motto “pour se bien ganter”, blind with DÉTAIL and RETAIL, fluted pilasters                                                        | Documented      | Maciet 309-20-39                                                          |
| Black and white marble                                                                                                             | Documented      | Veins traced from EALP 0 222                                              |
| All colours, side walls, ceiling                                                                                                   | Inferred        |                                                                           |

The step before the door is bare and as low as the foot of the iron, 6 cm (documented, EALP 0 222).

Every finger of every glove is a line with a width (`hands` in `alexandre_pieces.py`), read on the plate enlarged five times. The swell never comes from the tones of the plate.

Run `alexandre_trace.py` with the plate for the outlines, `alexandre_prints.py` for the atlas and `alexandre.mjs` for the shop.
