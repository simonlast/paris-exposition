# Steelwork beneath the western swags

Three openings can be inspected in [Agence Rol 751](../../public/photos/full/751.jpg) at x5500–6650, y3300–4000 in the 8470 × 6167 scan. Between the large piers, look through the narrow verticals to the receding diagonals. Each opening shows a slender crosspiece low down and a broader member below with a bright lower edge. The upper pair of fine sloping lines at x6515–6640 is distinct from both and from the [large local elbow](terminal.md). These features lie in front of or between deeper frames. One photograph does not establish how each is fastened.

[Benjamin Mouton’s conservation study, pp. 91–93](https://publ.icomos.org/publicomos/jlbSai?base=technica&file=1275.pdf&html=Bur&path=Fontes_fers_aciers_architecture.pdf#page=47) describes both transverse and longitudinal connections between the bolted uprights. [Coyau’s underside view](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_Paris_02.jpg) shows crossed diagonals, gussets and a raised bottom flange in an interior bay. It supports the order of the large components. It cannot confirm the smaller 1925 outer fittings. In [Léon A73764X](../../public/photos/full/A73764X.jpg), x1420–1645 y1000–1090, the main and secondary posts and the large elbow remain identifiable. Dark gaps compress the transverse members, so Léon does not validate their heights independently.

## Working section

The projection of a horizontal across the bridge at each of three successive frames slopes upward to the right by 0.10–0.13 pixels per horizontal pixel in Rol. The low glints have slopes of about −0.15, 0 and −0.11. In contrast the higher parallel pair at the right descends by about 0.27. This supports separate transverse and longitudinal members. The nearly level middle glint is the weakest fit.

- Between ribs the lower flange starts 0.21 m above the top of the arch. The existing diagonal lines meet this raised channel. The primary piers, ribs and bearings retain their survey stations and dimensions.
- In the outside gap at 11½, 12½ and 13½ pitches the reconstruction places a narrow round member at 26.7% of the rise from the rib top to the upper brace connection. The visible swell suggests a collar. The section, its precise depth and purpose, the hidden connections, and repeats at the other three corners are estimates. It does not extend into the abutment.
- The paired highlights at x6530 y3512/3531 and x6630 y3541/3559 fit about 0.10 m between lips of a longitudinal channel. Its interior shape and continuation beyond the visible patches are inferred. An earlier trial left the back of the last channel projecting beyond the post. Centring it on the secondary upright places both ends at least 23 mm inside the principal shafts in casting space.

## Checks on the generated geometry

Use the [registered lens](../../tests/galleryRoof.mjs). For each native column take the median grey value over five adjacent columns. Follow the local bright ridge for the lower lip and the centre of the narrower band for the crossing, avoiding the thin upright. Grain and varying shadows make individual locations approximate. These are fit inputs. Signed errors below are projected model minus scan, in native pixels, without shifting the camera or the crop.

| Station in pitches | Lower lip x,y | Trial error | Raised error | Slender crossing x,y | Crossing error |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 11.5 | 5560,3538 | +53.7 | +18.4 | 5620,3472 | −2.3 |
| 12.5 | 6000,3726 | +37.3 | −0.6 | 6044,3586 | +17.1 |
| 13.5 | 6520,3959 | +14.0 | −26.9 | 6570,3767 | −4.4 |

The initial flange 0.02 m above the rib gave 38.6 px vertical RMS. Raising it to 0.21 m reduces this to 18.8 px. The crossing RMS is 10.3 px. The original model lacked these separate profiles. The remaining variation across stations resembles the displacement of the nearby post feet. The shared bridge geometry takes precedence over isolated local shifts.

Run `node --test tests/{bridgeSteel,bridgeIron,ironRelief,abutmentIron}.test.mjs`. Paired vertical rays intersect the underside and top of each feature. The test projects their midpoint and probes the longitudinal channel for two distinct lips. It checks physical dimensions and registration, independent of the exposure or visibility of either surface through intervening steel. The outer web grows from 103,552 to 103,992 triangles per side without another draw. Two end caps on each upper crossbeam were inside the principal shafts or on the bridge centre seam. The lower flanged member uses a single profile. After changes regenerate [local visibility](access.md) and verify it with `node tools/iron.mjs --check`.
