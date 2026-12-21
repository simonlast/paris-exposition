# Pont des Invalides and the two occupied reaches

## Photographic and survey controls

[Postcard PC26](https://www.arianamartin.com/blog/paris-expo-1925), A.P. no. 26, 1925 exhibition, exposure date unknown, rights unconfirmed. Use the [1500 × 1012 reference](https://images.squarespace-cdn.com/content/v1/5eba6070466679466960f810/7b089677-e9a6-4496-a7ab-358d8d9f3a18/Paul%2BPoiret%2BPeniches.jpeg?format=1500w) identified in [the stair study](poiret-pc26.md). Do not redistribute the image. Facing downstream, read the central figured cutwater at (347,291), the northern shield at (588,284) and a final opening to the bank. In [Auguste Léon A45420S, 10 June 1925](../../public/photos/full/A45420S.jpg) the southern shield is near (2255,960), flanked by two segmental openings. The central pier is out of shot. This complementary reading supports **three intermediate piers and four shallow masonry arches**. Neither crop alone counts the entire crossing.

[Plumet, plate 1](https://cdm17210.contentdm.oclc.org/iiif/2/steedman:145/full/full/0/default.jpg) shows the direction independently. At native 3129 × 2521, south up, read the two edges from rows 1195–1450. Correct the 0.009 scanner slope as in tools/plan.py. Both give dX/dZ ≈ +0.107, drawn width ~16.6 m. The modern [IGN LiDAR HD tile](https://open-lidar-data.s3.eu-central-1.amazonaws.com/data/FR/IGN/Lidar_2021/copc/LHD_FXX_0649_6863_PTS_O_LAMB93_IGN69.copc.laz) in the [existing survey frame](axes/README.md) gives +0.103 and +0.102, edge fit RMS 0.31 and 0.30 m across 50 two-metre bins. Modern elevation, edge and finish may differ from 1925.

## Implications

- Current scenery has a flat slab, five blocks at 26 m pitch and dX/dZ ≈ −0.040. A better initial axis is X = −229.69 + 0.103 (Z − 27), with eastern pier noses near (X,Z) = (−214.5,62.9), (−217.8,26.8), (−221.9,−9.1) m. Each cluster has 91–110 measured samples between Y −7 and −5. The eastern returns are rounded below stepped crowns. About 36 m between centres is secure. Hold the bank seats and exact arch rise for section measurements.
- Refit the Invalides eye before moving the bridge. At A73764X (−225,1.72,38.44) modern paving is at Y ≈ 0.69 and the east edge at X ≈ −218.96. This leaves only 1.03 m to the lens vertically, with a potential parapet 6 m ahead, beyond the photograph's 4 m near plane. The existing June study projects the south nose to (2185,913), 70 px left and 47 px high. The card's stair-only fit at 1.256 m half-spacing projects both pier tips 31–32 px left. Including the two tips reduces the horizontal errors to 9 and 16 px but raises stair RMS from 1.94 to 2.54 px. These are coarse stations, not a new registered camera.

## Q06 and I01

[Rol 751, 21 April](https://gallica.bnf.fr/ark:/12148/btv1b53145086f), x75–1675 y3360–3730, shows at least 20 m of open laden craft near X −48…−28. [Léon A73765X, 12 May](../../public/photos/full/A73765X.jpg) shows this landing clear and a **different berth** at x85–714 y959–1026, its right end near X −104, visible length ≥20 m. The two Léon images belong to the Musée départemental Albert-Kahn, Département des Hauts-de-Seine, CC0.

PC26 x795–993 and 1045–1310 y265–325 shows two more hull silhouettes. Inverting X with the measured piers and a trial berth 12 m from the retaining wall gives about −183…−146 and −138…−107. Varying stair half-spacing 1.21–1.297 m moves the latter right end between −110 and −104. The near berth overlaps May, but the deck profile and the background building differ. The stamp hides fittings. Neither observation confirms a particular vessel, a season-long occupation, or a replacement for the missing April load. Neither enters the frame of A73764X. Keep its pale rounded object by the blue stair separate and unresolved. See the [dated inventory](../atlas/boats.md).

Run `python invalides.py` beside the bridge survey scripts with NumPy and SciPy. Add `--survey /tmp/invalides.npy` to read the 96,061-return subset, fetched if absent with laspy, lazrs and requests. The script uses native hand readings and the repository's PC26 and June camera procedures. No photographs are downloaded by the script.

## Why the May lens and crossing remain provisional

The M71 study put a trial three-pier crossing on X = −229.69 + .103 (Z − 27). A 65 × 41 sightline sample from A73764X struck the crossing 430 times. The closest obstruction was 4.49 m from the lens. Moving the near clip plane to 4 m cannot resolve it.

A level deck and camera at X −224.14, Y 1.94 above datum, Z 38.525 cleared all 2,665 rays. Yaw 90.2544°, pitch −.0241°, roll .3092°, vertical field 22.3716°, shift −.01031. All 115 related CPU checks passed. But the lowest ray cleared by only 76 mm. Trialling a rise of 0.84 m at the crown, consistent in scale with the surveyed centre, put that ray 738 mm below the guard. A joint lens fit still failed twelve checks. At 0.45 m it missed seven, and even a 0.25 m rise lost a light aperture and the pylon top. These parabolic profiles test sensitivity. They do not establish historic road heights.

Keep the shipped lens until a measured section ties the original paving, curb, guard and quay levels to common stonework. Then fit the lens on fixed monuments, reserving the boats, lights and planters for a separate check. Do not move the boat deck to solve this occlusion.

## Eastern footway and the May lens

[Collard, Carnavalet PH2641](https://www.parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/pont-des-invalides-paris) ([6096 × 4558 scan](https://upload.wikimedia.org/wikipedia/commons/3/33/Pont_des_Invalides,_Paris,_PH2641.jpg), Paris Musées CC0) shows the original crossing before the 1880 rebuilding. Fitting its four intrados profiles from 60 points at an assumed Y −5.44 m spring elevation gives an estimated rail base at Y +0.54 m and top at +1.54 m near midspan. The top ranges from +1.47 to +1.62 m when omitting an arch, up to +1.92 m when constraining the image scales. The lower edge may sit above the pavement. [Séjourné, 1914, V p.114 fig.19](https://upload.wikimedia.org/wikipedia/commons/d/de/Grandes_vo%C3%BBtes_%28IA_grandesvoutes56sejo%29.pdf#page=124) confirms a pierced guard of similar relative height after rebuilding. [Gaspard, scan p.14](https://www.drieat.ile-de-france.developpement-durable.gouv.fr/IMG/pdf/Note_sur_la_determination_des_debits_de_la_Seine_a_Paris_GASPARD_cle574277.pdf#page=14) supports an outer spring near Y −5.4 m and crown near −2.2 m, assuming the old Paris datum. Its section lacks a labelled footway level. Reproduce the Collard measurements with `python collard.py` using NumPy and SciPy.

The [1864 description](https://www.art-et-histoire.com/request_print_page.php?PHP_file=segreap.php&a_q=8000&an=no&apres_to=1&arch=tous&avt_f=1&cb=Paris_invalides_3&cpg=tous&dpt=tous&dur_js=1000&flv=tous&from=1820&gps=0&img_key=&imp=0&imp_js=1&imp_m=1&ind_ref=-1&mod=statique&ouv=tous&page=accueil&pas_js=5&perspective=Ouvrages&ph=avec_photo&prj=tous&prs=alphagg&qd=8000&rg=tous&tjrs_p=1&to=1880&v=tous&w=412) gives 16 m clear, including 10 m roadway. Assuming equal footways, the release eye at transverse U +3.49 m and flat trial at +4.34 m lie in the road. For [Léon A73764X, 12 May 1925](leon/README.md), refit only the two caps and seven globes. Search U 5.30–7.70 m, lens 1.28–1.88 m over the assumed paving with a 1.60 ± 0.25 m prior. Require 50 mm clearance at the outer edge U 8.30 m over 129 bottom rays before near clipping.

| Eye | Guard clearance m | Two withheld globes RMS u,v px | Délices divider max v px | Port scatter u px | Parasol RMS u,v px |
|---|---:|---:|---:|---:|---:|
| Release | −.810 | 1.34, .62 | 3.84 | .65 | 19.53, 10.38 |
| Flat trial, historical guard | −.424 | 1.24, .69 | 4.72 | .89 | 21.61, 11.45 |
| Footway U 6.00 | +.104 | 1.06, .71 | 12.04 | 1.38 | 26.21, 16.09 |
| Footway U 7.70 | +.464 | .89, .66 | 15.95 | 1.90 | 31.57, 18.08 |
| U 7.70 without height prior | +.153 | .94, .53 | 8.66 | 1.90 | 31.61, 11.86 |

**Hold the released camera.** The new solution runs to the outer limit and barely improves distant registration. The four divider feet, five ports and six parasols are withheld throughout. Even without a height prior, 13 fixed stations every 20 cm give a best maximum foot error of 7.86 px at U 7.30. The lowest guard estimate reduces this to 6.49 px. Both exceed 6 px and both port scatters exceed 1.5 px. The outer fit would require raising the unchanged vessel 33–35 cm to centre the feet, leaving the horizontal conflict. Seek the actual May gauge and surveyed curb height, then tie a fixed near-bank point into the lens fit before revising the mooring. Run `python footway.py` alongside `leon.py` for this sensitivity check. It uses frozen Délices geometry from the [boat tests](../../tests/quayBoat.test.mjs).
