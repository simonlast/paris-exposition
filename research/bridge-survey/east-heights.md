# East gallery skyline

**Superseded levels.** The crests now use 10.37, 9.40, 8.65 and 7.70 m at new stations. See [one bay system](symmetry.md).

The east wall of the bridge slopes down toward the Grand Palais in the [DELZA plate](../../public/photos/full/A45530.jpg). Follow the top of the paired cap on the river side, the lip directly beneath it and the lower visor. Only the first two provide fitting points. The last visor occupies very few pixels.

The fixed A45530 lens, pavement and nominal east stations put the outer crest near Y 10.14, 9.60, 8.96 and 8.05 m. The nearer lip yields 9.91, 9.36, 8.74 and 7.74 m after accounting for its different section. The fall is present with either the previous or the current lens. A half-metre change in station and eight rows of annotation uncertainty can easily shift the inferred level by a few decimetres. The east face, folded corners and cap all need separate control before changing the cross-section.

## Implemented constraint

The first DELZA return, all shop positions, opening outlines and the south run are unchanged. Only the second through fourth paired piers and their connecting roofs on the north half of the east gallery use new levels of 9.50, 8.90 and 8.35 m. This is a compromise between the photographed edges and continuous physical support on the existing horizontal roof. A candidate at 8.26 m buried the final transverse eave. The chosen version puts the eave 24 mm above the plate. The shadow below this eave is a real overhang. Inspection from the northern street, across the portal, from under the hood and above the junction shows the cap still visible with no open sky seam at either shoulder.

The corner projection estimate improves vertical RMS from 42.9 to 15.2 native pixels on the crest, 53.2 to 16.6 on the lip and 47.4 to 19.7 on the held-out visor. In the assembled scene rays at the upper corners hit rows 340, 806, 1030 and 1156, against observed rows 316, 795, 1023 and 1170. The second through fourth lip rays hit 830, 1049 and 1171 against 839, 1056 and 1201. The last pair still sits high. The dark underside of the second visor in A45530 is stronger than in the model and the lateral residual grows toward the end. Do not absorb that difference into a local paint treatment. The neighbouring [A47195 view](../../public/photos/full/A47195.jpg) reaches roughly Y 6.7 m at the street face. It constrains the opening below, not the tops. The DELZA detail crops and the Acropole sign and relief crops stayed unchanged in the trial.

Run from the project root with the existing projection environment.

```sh
python research/bridge-survey/east-heights.py
npm run test:geometry
COMPARE_IDS=A45530,A47195 node tools/compare.mjs --details
```

The script compares the longitudinal sensitivity and two lenses. The assembled check in `tests/galleryRoof.mjs` tests physical top hits, under-visor heights and roof clearance. The useful crop on native A45530 runs from (1510,302) to (2440,1752).

## The unresolved end

Plumet’s general plan, *Bâtiments et jardins* plate 1, Steedman 145, uses south at top. Enlarge scan region (1070,1370) to (1250,1580). At the north end the east gallery body spans roughly x1120–1135, ending in a small transverse head x1118–1137, y1536–1543. The west head repeats it near x1174–1195, y1527–1533. Widths are diagrammatic. Using the local axis near x1155.5 and either the 0.47 m plan scale or the nearby bridge width implies an outer coordinate around 17–18 m, a widening of roughly one metre at that end. This does not establish which surface the plan symbol represents.

The dark upright at x2326–2362 and y1300–1315 in A45530 lies farther out than the modelled terminal. At Z −61.5 m it back-projects to X 17.35–18.13 m and Y 6.36–6.73 m. The candidate foot at (2355,1585) gives X 17.95 m and Y 0.065 m. The agreement in width with the plan is useful, but a terminal pier and another object in front could overlap. See the [independent east elevation](rol750.md) before revising the street layout. Keep the endpoint provisional. The postcard [Porte d’honneur et Pont Alexandre III](https://commons.wikimedia.org/wiki/File:Paris-FR-75-Expo_1925_Arts_d%C3%A9coratifs-Porte_d%27Honneur_%26_Pont_Alexandre_III.jpg) shows a low transverse head above a dark opening at the *other* end of the road width, in the west row, x1120–1315 and y825–1020. A tree hides the corresponding east corner. There is no support for mirroring decorative particulars.
