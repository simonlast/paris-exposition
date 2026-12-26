# Every shop on the bridge

40 plots on the [official plan](../../research/atlas/plan-v.md). Eleven are split between the avenue and the river, and D.I.M. holds two, so there are 50 shops.

> For any shop that we don't know what it is, for now, let's just make it like an empty glass room. [...] Like for any shop that we don't have actual photographic evidence of.
>
> Simon, 22 December 2026, on five shops designed from the trades of their owners: “way too on the nose”, “not like period”

So a shop is furnished only from a photograph of that shop. The rooms and display cases that the others had for a day looked “big”, “empty” and “weird”, and one could see through them:

> Maybe instead of the empty rooms with these cabinets on the bridge, we could just have some curtains that just close off that space for the ones that we don't know anything about and can't render.
>
> Simon, 23 December 2026

They are **closed** now: heavy plain curtains hang just behind the glass, on the avenue and on the river. `closedBays` in `src/places/bridge/shops/closedShops.ts` lists them with the colour of each cloth. The curtains are inferred. What a photograph does show of a closed shop, such as a sign, an awning, a lattice or a cloth of its own (Devambez and Paul-René on the river), stays.

- **Photo**: the front and its goods can be measured.
- **Partly**: seen small, at an angle, or only its goods.
- **None**: no picture found yet.
- State: **done**, **first version** (built earlier, goods still simplified) or **closed** (curtains until a photograph turns up). **Front only**: the photographed front is built and the goods are left out.

Plot 37, the smaller of D.I.M.'s two, is closed too: the photographs show 39.

| Plot      | Shop                                          | Evidence | What we have                                                           | State                         |
| --------- | --------------------------------------------- | -------- | ---------------------------------------------------------------------- | ----------------------------- |
| 1         | A. A. Hébrard, bronzes and silver             | Partly   | Report V-XXXI: a vase and a basket. Marinot's glass                    | closed                        |
| 2         | Lalique, glass                                | None     | Surviving pieces of 1925                                               | closed                        |
| 3         | Fourrures Blondell                            | Partly   | L'Illustration: mink cape. Herbst album, plate 35                      | closed                        |
| 4         | Charles Bernel                                | None     |                                                                        | closed                        |
| 5         | Fourrures Weil                                | Photo    | CNAM-XI-10                                                             | **done**                      |
| 6         | Jungmann and T. Corby                         | Photo    | CNAM-III-9. L'Illustration: interior with mirror. Herbst 12            | first version                 |
| 7         | À la Reine d'Angleterre                       | Photo    | MAD-Florina. L'Illustration window. Rebuilt 22 December                | **done**                      |
| 8         | A. Leroy, Fourrures MAX                       | Photo    | CNAM-XI-23. L'Illustration: ermine cape                                | **done**                      |
| 9 avenue  | Florina                                       | Photo    | MAD-Florina. Herbst 29. Rebuilt 22 December                            | **done**                      |
| 9 river   | Le Bas Erès                                   | None     | Herbst 34                                                              | closed                        |
| 10 avenue | M. E. Duranton Fils                           | Photo    | Postcard Blog-Dufrene: whole front. A45530: shade with the name, goods | **done**, goods read as shoes |
| 10 river  | E. Donion, prints                             | None     |                                                                        | closed                        |
| 11        | Révillon, furs                                | Partly   | L'Illustration: papered interior with two figures by Imans             | closed                        |
| 12 avenue | Rustica on the plan, GIMEL on the sign        | Photo    | A45530: boards, cards, cape, flowered cloth, door. Herbst 13           | **done**                      |
| 12 river  | L'Art de l'Installation, lighting             | None     |                                                                        | closed                        |
| 13        | Dupeyron, Fers émaillés                       | Photo    | CNAM-XI-17. Herbst 11                                                  | **done**                      |
| 14        | Société des périodiques illustrés             | Partly   | A45530: right half of its white front. Perhaps Herbst 27, Nos Loisirs  | front only                    |
| 15 avenue | Baignol & Farjon, pens                        | None     | The firm's nib cards survive                                           | closed                        |
| 15 river  | P. Kiss, ironwork                             | Photo    | A45530: name and front. Clouzot 32: its grille and tables              | **done**                      |
| 16        | Sonia Delaunay and Heim                       | Photo    | CH-Simultane, MAD-Simultane, UB-Simultane                              | **done**                      |
| 17        | Librairie industrielle et des arts décoratifs | None     | Books it published are in libraries                                    | closed                        |
| 18 avenue | A. & P. Dony                                  | None     |                                                                        | closed                        |
| 18 river  | Henri Miault                                  | None     |                                                                        | closed                        |
| 19        | Delza                                         | Photo    | A45530. Mirrored in EALP 0 221. Trimmings remade 23 December           | second round                  |
| 20        | H. Vergne, furs                               | Partly   | L'Illustration: one coat                                               | closed                        |
| 21        | Tétard Frères, silver                         | Photo    | EALP 0 221. Herbst 3. Iron beaten again 23 December                    | third round                   |
| 22        | Lina Mouton                                   | Photo    | A47154. Herbst 5. Rebuilt 22 December                                  | **done**                      |
| 23 avenue | L'Acropole                                    | Photo    | A47195, Maciet 309-20-39, CNAM-XI-26. Second round 22 December         | second round                  |
| 23 river  | Dentifrices Bi-Oxyne                          | None     |                                                                        | closed                        |
| 24        | Becker fils                                   | Photo    | Collas-Becker, A47154. Herbst 19. Second round 22 December             | **done**                      |
| 25 avenue | Gants Alexandre                               | Photo    | EALP 0 222, Maciet 309-20-39. Herbst 24                                | third round                   |
| 25 river  | L. Charrière-Térechtchenko                    | None     |                                                                        | closed                        |
| 26 avenue | Siégel and Stockmann, mannequins              | Photo    | MAD-Siegel, Herbst-32. Fourth round 23 December                        | **done**                      |
| 26 river  | Paul-René                                     | Partly   | Postcard CAR-2023.0.1486: front and name                               | front only                    |
| 27        | René Herbst                                   | Photo    | CNAM-XI-30, six more at MAD Paris                                      | **done**                      |
| 28        | Pleyel                                        | Photo    | MAD-Pleyel, Esther-Pleyel. Second round 22 December                    | **done**                      |
| 29        | Paul Dumas, printed cloth                     | Photo    | MAD-Dumas. Herbst 25. Gowns of real cloth, 23 December                 | **done**                      |
| 30        | Société cotonnière et linière du Nord         | Partly   | At an angle in MAD-Avenue                                              | closed                        |
| 31 avenue | Chaussures Cécil                              | Photo    | CNAM-XI-21. Herbst 6. Second round 22 December                         | **done**                      |
| 31 river  | Mannati                                       | None     | Herbst 10                                                              | closed                        |
| 32 avenue | Studio Manuel Frères                          | Partly   | A47154: a framed panel over a pale band. Lettering unreadable          | closed                        |
| 32 river  | Devambez, prints                              | Partly   | Postcard CAR-2023.0.1486: front and name, a curtain                    | front only                    |
| 33 avenue | Albert Cheuret, lamps                         | None     | Surviving lamps                                                        | closed                        |
| 33 river  | Francis Jourdain                              | Photo    | CNAM-Jourdain. Herbst 8. Second round 22 December                      | **done**                      |
| 34        | Pierre Imans, wax mannequins                  | Partly   | At an angle in MAD-Avenue. A trade card. Herbst 30                     | closed                        |
| 35        | Guy Goguel                                    | None     |                                                                        | closed                        |
| 36        | Mme Pangon, Le Batik Français                 | Photo    | CNAM-XI-15, MAD-Batik. Herbst 31. Second round 22 December             | **done**                      |
| 37, 39    | D.I.M.                                        | Photo    | 753. Front, piers and frieze from the plate, 22 December               | front done                    |
| 38        | Manteaux Salf                                 | None     |                                                                        | closed                        |
| 40        | Redfern                                       | Partly   | A73764X. Herbst 28. Mannequins by Imans                                | closed                        |

So 23 shops have a usable photo, 10 are partly seen and 17 have none.

"Herbst" with a number is a plate of René Herbst's album _Devantures, vitrines, installations de magasins à l'Exposition internationale des arts décoratifs_, 1925. We know the list of plates and hold only 18, 32 and 37. **A scan of that album is the most useful thing to find.** It would add pictures of at least five shops that have none or only a partial one.

L'Art du Bois, Guélis, Élégances, Luce and Outillage stood in the Galerie des Boutiques or elsewhere. They are not bridge shops.

Mannequins in Siégel, MAX, Reine d'Angleterre, Lina Mouton, Becker and Batik share four faces, `tools/storefront/heads`, after figures by Siégel and others that Thérèse Bonney photographed about 1925. No photograph of the bridge shows a face clearly, so which face stood where is inferred. How to use it: [shop goods](../crafts/shop-goods.md), step 20.

Clothes on the figures at Dumas, Lina Mouton (mauve, grey, rose), Siégel, MAX (white coat and cape), Becker, Batik and Weil are cut flat and fall over the body. `tools/storefront/worn.mjs` lets a cut fall, keeps the result in `.test/cloth` and puts it in the shop. The first fall of a garment takes minutes, later bakes seconds.

Clothes on the figures at Dumas, Lina Mouton (mauve, grey, rose), Siégel, MAX (white coat and cape) and Batik are cut flat and fall over the body. `tools/storefront/worn.mjs` lets a cut fall, keeps the result in `.test/cloth` and puts it in the shop. The first fall of a garment takes minutes, later bakes seconds.

Herbst's whole album is at [Gargantua](https://www.gargantuart.com), but full pages need a subscription and its terms forbid automated copying. Link to it only. Its table of plates names: 10 Mannati (B. Elkouken), 13 Gimel (W.-A. Crémier), 27 Nos Loisirs (Fenzy and Carreau, carved by Delabassé), 28 Redfern (Crémier, with Charles Bernel), 30 Imans (ironwork by Burkhalter), 34 Erès (ironwork by Charles-Raymond), 35 Blondell (stucco by Jean-Léon).

The river side of the western row is on a postcard at the Musée Carnavalet ([CAR-2023.0.1486](https://www.parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/vue-panoramique-du-pont-alexandre-iii), 3000 pixels wide). It shows more than has been used: Becker's river window (24), the pale front of 30, and what stands in Devambez's middle light behind the visitors. `src/places/quays/quayFronts.ts` holds the fronts read from it.

Leads not yet found: a photograph of Albert Cheuret's stand (33) went with a mirror sold at Drouot, by a search summary of [this article](https://www.gazette-drouot.com/en/article/au-sommet-de-l-art-deco/4433), which we could not open. The card "La Rue des Boutiques du Pont Alexandre III" by A. Noyer is listed on cparama.com, which refuses us. A sharper copy of Blog-Dufrene would show the panels of 10.

Look in books on the craft as well as in books on shops. Kiss's display was in a book on ironwork.

## The curtains

- To open a shop, take its line out of `closedBays`, build what the photograph shows, and give it its own text in `src/places/bridge/shops/shopDisplays.ts`.
- The cloth is real: `tools/storefront/curtains.mjs` hangs eight curtains and packs them in `src/places/bridge/shops/curtains.bin`. To change one, edit its line in `leaves`, delete its file in `.test/cloth` and run the script.
- `curtains()` takes the opening, the colour and where the cloth hangs. Two curtains meet near the middle, or one hangs behind each light of a divided front.
- Where a plate shows the glass almost black (10 and 32 on the avenue, 37 from the south), the cloth is dark.
- The cloth has no light of its own. The depth of a fold is in the vertex colours, everything else is the light of the street.
- The display cases with 48 museum pieces are in the history, last in commit a53148a0: `src/displayCases.ts`, `src/casePieces.ts` and `tools/storefront/cases_*.py`. Museum links are in `research/sources/bridge.json` of that commit.

## Nothing without a photograph

Simon's rule of 22 December: what no source shows stays out, and a gap that would look odd repeats what a photograph does show. Every photographed shop was gone through against its plate.

| Shop      | Taken out                                                | Why                                                         |
| --------- | -------------------------------------------------------- | ----------------------------------------------------------- |
| Paul Kiss | Chandelier and four wall lights                          | His work, but no source hangs them in this shop             |
| D.I.M.    | Rug, table, two tub chairs, cabinet, mirror, lamp, vases | 753 shows a dark room and the river behind it, nothing else |

What stays is in the plate at least as a shape. Where only the shape can be read (the dark clothes at Simultané, the skins on Weil's floor, what lies in Siégel's boxes, the pots at Florina, the coat at Jungmann), the piece keeps that shape and tone and carries no detail that would claim more. Backs, side walls and all colours are inferred.

## What we know for the next ones

- **Révillon.** [L'Illustration, 31 October 1925](https://hprints.com/en/item/49225/La-Fourrure-a-lExposition-internationale-des-Arts-decoratifs-et-industriels-modernes-1925-Fur-Coats) shows a room of its own: paper with large flowers in an ogee net, a tall mirror with a carved crest that reflects the second figure, a divan with a sunburst cushion, dark carpet. An ermine coat over a skirt of dark and white bands, and a long evening coat edged with mauve hare. The page is headed “au Pont Alexandre-III”, but the caption gives the firm's address in rue des Petits-Champs, and the text says that 24 houses also showed at the Grand Palais. **So the room may not be the bridge shop.** Until that is settled the shop stays closed. The [1925 report, volume IX, plate XXI](https://cnum.cnam.fr/redir?4XAE94.9) adds a cape in colour: bleached squirrel, brown to pink-beige velvet, gold sequins.
- **Hébrard.** The [1925 report, volume V, plate XXXI](https://cnum.cnam.fr/redir?4XAE94.5) shows a copper vase inlaid with silver and a silver basket with grapes, both by Jean Serrière. Maurice Marinot's glass was in this very shop, says the [Marinot chronology, page 5](https://lestanzedelvetro.org/wp-content/uploads/2021/06/CS_Marinot_eng-2.pdf#page=5). A window made from these was taken out again. The vessels are kept in `tools/storefront/hebrard/`. It had a relief by Degas that the foundry cast in 1920. Bugatti's animals and the dancers wait until a good open 3D scan exists.
- **Baignol & Farjon.** The [nib display of the firm](https://ecolemusee.boulogne-sur-mer.fr/presentoir-plumes-metalliques-baignol-et-farjon/) shows what it sold. Its photograph is not free.
- **Tétard Frères.** A [covered dish](https://collections.artsmia.org/art/7098) that stood in the French silver section in 1925 is in Minneapolis, with a free photograph. It would suit shop 21.
