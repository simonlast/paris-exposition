# Reading the model

This is an interpretation of a printed plan, with an approximate summer 1925 appearance. Some images predate opening or show dismantling. Compare the item date and the state of the building before using a view. The broader index also contains objects, later exhibitions and related studies. Official report plates include historical and comparative examples outside Paris.

## Shop windows on the bridge

[The shop register and photographs](atlas/plan-v.md) distinguish what was assigned to each plot from what appeared in a given view. The [complete sheets](../public/photos/cnum) are from the official report, volume III, plate IX and volume XI, plates X, XII, XV, XVII, XXI, XXIII, XXVI, XXX and XXXI.

Cnum - Conservatoire numérique des Arts et Métiers - [https://cnum.cnam.fr](https://cnum.cnam.fr) · [Conditions of non-commercial reuse](https://cnum.cnam.fr/RUB/Conditions_d_utilisation.php). The sheets retain their margins, imprint and numbering. [Cropped copies](shop-cameras.md) fill the comparison viewer. Each record links to its original. The [Musée des Arts décoratifs](https://dr.madparis.fr/Mentions-legales-1709) photographs are linked at the source.

## Registration

[Charles Plumet, Plan d’ensemble, Bâtiments et jardins, pl. 1](https://cdm17210.contentdm.oclc.org/digital/collection/steedman/id/145) is the control document. Use the [3129 × 2521 scan](https://cdm17210.contentdm.oclc.org/iiif/2/steedman:145/full/full/0/default.jpg) from the Steedman Architectural Library. South is up. The inset of the Grand Palais at lower right is at a different scale. The printed keys are selective. Compare the [Cité de l’architecture dossier, p. 16](https://www.citedelarchitecture.fr/sites/default/files/documents/2025-10/dossier_pedagogique_paris_1925_lart_deco_et_ses_architectes.pdf#page=16).

One scene unit is one metre. Bridge centre is approximately 48.863646 N, 2.313536 E. Local +z points ~184° true along the Esplanade. +x runs across the avenue toward Concorde. Convert to approximate east and north offsets using E = 0.9975x − 0.070z and N = −0.070x − 0.9975z. No claim to survey precision. For general orientation the map uses axis-up toward Grand Palais. See tools/plan.py for the actual scan coordinates, small scan skew adjustment, and individual overrides. Bearings in places.json are clockwise in plan view, relative to +x for the width axis.

Independent scale checks against [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [bridge](https://www.openstreetmap.org/way/183620685) and street centrelines near the Esplanade. Contemporary streets are control points only. The scan reads roughly as follows.

| Approximate control | Scan delta (px) | At 0.47 m/px | Modern check (m) |
| --- | ---: | ---: | ---: |
| Bridge centre to rue de l’Université | 616 | 290 | 289 |
| To rue Saint-Dominique | 881 | 414 | 411 |
| To Grenelle | 1236 | 581 | 583 |
| Lateral offset to pont des Invalides | 490 | 230 | 231 |

Do not extrapolate metre-level accuracy to individual structures. Road widths, river edges, distorted printing, simplified volumes, labels and plan revisions can introduce much larger errors. Rectangles bound complex footprints. Individual plot coordinates are estimates. Sèvres splits into wings. The Grand Palais transept and the four runs of shops per side are interpretive subdivisions. Lettered suffixes are local identifiers. Number associations on the small Cours-la-Reine plots, outer galleries, western extension and unkeyed structures need another source. Distinct research for the colonial displays and the people represented there is still needed. The map uses historical French labels to identify the exhibits.

## Credits and reproducibility

- public/data/images.json indexes [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Exposition_internationale_des_Arts_d%C3%A9coratifs_et_industriels_modernes) category records and selected subcategories. Metadata and file descriptions are linked to their individual contributors. Commons text is available under [CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/).
- public/photos contains unretouched JPEG previews from the Département des Hauts-de-Seine, musée départemental Albert-Kahn via Wikimedia Commons. Match each filename to its id in images.json for title, date, author, stable source URL and individual license. Auguste Léon and Roger Dumas are credited in catalogue order. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) apply individually as marked. Preserve attribution and share adaptations of BY-SA images on the same terms. Linked-only items have their own conditions.
- public/data/plates.json indexes 13 tables of illustrations of the [Rapport général, Section artistique et technique](https://cnum.cnam.fr/pgi/redir.php?ident=4XAE94.2&onglet=i), Conservatoire numérique des Arts et Métiers. No plates or scans of the plan are redistributed.
- To refresh from the repository root use Python 3 with requests and beautifulsoup4. Run tools/index.py then tools/photographs.py, inspecting errors, counts and license fields before committing. research/raw caches catalogue pages. Remove an individual cached page to refresh it. tools/plan.py uses only the standard library and rebuilds src/world/places.json.

## Bridge survey originals

[`public/photos/full`](../public/photos/full) holds the largest published Commons JPEGs selected for the bridge study, at their full size in pixels. The heaviest are saved again at a normal quality with `tools/shrinkPhotos.py`; [originals.json](photographs/originals.json) has the size and checksum of each file as the museum published it. Scans that the site never opens are in [`photographs`](photographs). Each basename is the key in [images.json](../public/data/images.json) with pixel size, rights, author and source. The two monochrome additions are public domain Agence Rol negatives at the Bibliothèque nationale de France, [21 April](https://gallica.bnf.fr/ark:/12148/btv1b53145086f) and [28 April 1925](https://gallica.bnf.fr/ark:/12148/btv1b53145516f). The remaining originals are Albert-Kahn autochromes. The Pomone return A45587S is Roger Dumas, Département des Hauts-de-Seine, musée Albert-Kahn, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See the [source file](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs,_Au_Bon_March%C3%A9_-_Pavillon_Pomone_-_A45587S.jpg). The other selected originals are CC0. Rebuild with `tools/photographs.py` using Pillow, requests and Beautiful Soup after caching the index. Full scans only load on explicit request or in offline detail comparisons.

## Future comparisons

[The archive queue](../src/places/bridge/shops/future.ts) holds photographed views pending independent camera registration. The related view opens a different plate of the same subject or its surroundings. Use the [two shop records](reviews/shop-sources.md) for caption checks, scan coordinates and restrictions on the published reproductions. The period photographs in secondary publications link directly to the relevant pages. Figures 7 and 8 share a page and depict separate shops. The [two unaccepted camera trials](holdouts.md) retain their own archival records.

[Three modern lamp photographs](../src/archive/surveys/lampSources.json) preserve the original Wikimedia Commons files, authors, dates, licence links, dimensions and checksums. The directory [`photographs/controls`](photographs/controls) has each original JPEG and `public/photos/controls` a separately marked reduced preview under the same terms. These resolve recurring casting profiles. Use 751 for the actual 1925 silhouette and position. The modern glazing and repairs need independent evidence.

The [12 May 1925 quay plate](../public/photos/full/A73765X.jpg) is also available at native resolution. A 960 px thumbnail obscures the rib spacing behind the quay. Compare x85–660 y333–545 with A45530 and the [roof survey](bridge-survey/grand-palais.md). The later Jarvis view links to the Commons record at source resolution for the fish and collar. It constrains surviving stonework only.

[Rol 100133, 21 April](bridge-survey/rol750.md) supplies an independent 8488 × 6138 east elevation. The [May cross-river study](bridge-survey/may-depth.md) measures the far quay and nearer deck at the same time. Read the [two critiques](reviews/M38-may.md) before using this camera. Neither view is promoted to the graded grid.
