# The shell behind the Paris crown

In the [two modern views](README.md) the dark lands between the flutes narrow and turn forward as they approach the gilt crown. The old model kept them nearly parallel. The middle land now projects about 74 mm farther west at Y 2.615 m than it does at Y 2.835 m. The outer returns still reach the adjoining scrolls. The rim curls back toward the shell instead of ending in exposed pointed supports.

## Projected shape

[The previous study](shell.md) records three bright tracks in B2, starting from native image origin (2036,824). For the C10 cross-check use (2330,655) and trace (163,137) to (193,204), (224,142) to (224,193), and (270,135) to (257,199). These are approximate light bands. They depend on reflection as well as curvature. Both photographs informed the fit. Neither is a blind test. The period views constrain the silhouette and placement, with insufficient resolution to set the depth of these flutes.

The [test](../../../tests/keyFan.test.mjs) casts east along X through the metal every 2 mm in Z. It takes the three central ridges from twelve sections at 20 mm vertical pitch, then projects those physical extrema through the [existing camera poses](poses.csv). It compares horizontal positions at two rows common to the tracks, B2 rows 284 and 337, C10 rows 145 and 193, in those crops. The error below is the RMS of the six horizontal offsets per image, in native pixels. The 10 px guard allows for tracing and camera uncertainty. It is a regression threshold, not an estimate of real-world accuracy.

| Casting | B2 RMS | C10 RMS | C10 daylight pixels |
| --- | ---: | ---: | ---: |
| Previous | 25.9 | 13.8 | 0 |
| First taper | 7.1 | 6.8 | 274 |
| Broader return | 4.9 | 4.8 | 0 |
| Revised turn at rim | 4.9 | 4.8 | 0 |

The first taper left a visible slit beside the southern scroll. The test checks continuous projected coverage at (2380,766) over 306 × 236 px in C10 and (2370,1079) over 258 × 248 px in B2. B2 remained closed throughout. In the third trial the two dark wedges interrupting the lands in B2 were traced by first hit to the relief at the roots of the projecting lips. The rolled ends now fold back higher up. The small ridge above each lip uses six radial segments. One lower section behind the crown was removed. The result uses one draw, 8,316 vertices and 15,976 triangles. It preserves the old closed casting, assembly contact, crest and sail checks. No material or camera changed.

## Reproduce

Run from the root. The first command is needed only when rebuilding visibility. The last requires the originals listed in [sources.csv](sources.csv), named c10.jpg and b2.jpg. It opens a browser.

```sh
node tools/keyAccess.mjs
node tools/keyAccess.mjs --check
node tools/keyViews.mjs --check
node --test tests/bridgeKey.test.mjs tests/keyCrest.test.mjs tests/keyFan.test.mjs tests/keySail.test.mjs
KEY_IMAGES=/path/to/originals KEY_OUT=/tmp/key node tools/keyViews.mjs --near
```

Compare B2 at (540,300) and C10 at (430,310), each 475 × 420 px in the near captures. The native-scale archive views change little. Compared to the previous key, 830 pixels in 751 and 25 in A73764X changed by more than eight levels in any channel in the captured crops. The close view still has angular lips and smooth surfaces where B2 shows finer transverse cuts. The flanking figures are still absent.
