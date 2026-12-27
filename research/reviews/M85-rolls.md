# West key · lower bronze scrolls

The [upper scrolls](M84-scrolls.md) frame real openings. The two smaller rolls below the ship instead show a recessed button against metal. In [Chabe01’s c10](https://commons.wikimedia.org/wiki/File:Nymphes_Seine_Pont_Alexandre_III_Paris_1.jpg) (CC BY-SA 4.0) the horizontal line of the bridge stops at each button. [Artonthefly’s b2](https://commons.wikimedia.org/wiki/File:Sculptures_on_Pont_Alexandre-III_2,_Paris_2012.jpg) (CC BY 2.0) separates the raised lip and the valleys of the transverse return. See the [survey, original file credits and licences](../bridge-survey/cartouche/README.md). In [Rafesmar’s c17](https://commons.wikimedia.org/wiki/File:Nymphs_de_la_Seine.jpg) (CC BY-SA 4.0) the nearby figure overlaps the eye differently. The weaker camera solution there makes this an unresolved check on depth.

The modern views show the correct downstream group with the arms of Paris. [Rol 751](../../public/photos/full/751.jpg) and [Léon A73764X](../../public/photos/full/A73764X.jpg) constrain general placement and silhouette in 1925. They do not determine the small channels, the state of the bronze before restoration or exactly how the terminal curls met the apron. Do not infer a period patina from present highlights.

## Geometry and comparisons

Keep the existing centres in metres, with Z south, Y up, W west beyond X = −20. These are approximate landmarks. Image coordinates start at the top left of the original photographs.

| Eye | Z, Y, W | c10 | b2 |
| --- | --- | --- | --- |
| North | 1.254, .781, .953 | 2225,1466 | 2305,1980 |
| South | 3.178, .818, .930 | 2865,1451 | 3001,2006 |

The previous [casting](../../src/places/bridge/keyCasting.ts) curled over empty space. A wider backing restores the dark well. A raised lip turns in over a separately rounded boss. The return carries two channels toward the apron. A first trial confirmed the closed shape but had flat facets on the outer return and south button. The final version redistributes the profile samples and turns the near edge in more tightly. The complete key now has 15,990 triangles and 8,327 vertices, up four and two respectively. The same geometry serves both distances. Regenerate the access values for the relief and adjacent figures together.

* On a 10 mm grid, cast rays along +X from X−24 through each 100 mm radius disk centred at the Z,Y above. Only the cast itself counts. Previously 55 of 317 rays in the north and 57 of 317 in the south missed metal. All now hit, with minimum W .844 and .822 m. The permanent [test](../../tests/bridgeKey.test.mjs) repeats this at 20 mm pitch, checks the button and rim stand at least 20 and 50 mm above the well, and finds two troughs at least 8 mm behind the lower neighbouring crest.
* The nymph mesh stays fixed. The new shelter in the vicinity of the urn changes 291 of 18,508 packed vertex values, 68 by more than six levels in 255. The largest difference lies inside the physical overlap. Check the lit wrists and the apron in both obliques. No large shadow patch appeared on the visible hands or shoulder. Solid contact tests verify intersecting parts rather than a watertight single casting.
* The upper openings remain separate. Their contour errors are unchanged at 1.32 and 3.92 px RMS in c10 and 9.39 px at the southern end in b2. These can be smaller than the registration errors in the photographs.

Run from the repository root.

```sh
node --test tests/bridgeKey.test.mjs tests/key*.test.mjs
node tools/keyViews.mjs --check
node tools/keyAccess.mjs --check
```

The two rolls seat convincingly in keyFront, keyNorth and keySouth. The large circular light gap inside each curl has gone. In the modern oblique b2 the new northern return catches one continuous highlight running up and over its narrow stem. Two transverse channels remain visible, especially around the western end from c10. The southern button reads independently from the ridges. Compared with the reference the bevel is quite uniform in width, both drum ends finish bluntly and the brightest part of the rim looks rounder. The c10 north tip should turn in more steeply. The broad dark metal silhouette in 751 is a check on extent, with insufficient detail to recover small flutes. The angle and recesses derive principally from the modern cast. Differences in patina and lighting are unknown. Neither the modern photographs nor the summer exposure establishes an exact tint.

To check the risk of a dark stain or milky shadow, use open disks with 60 px radius at c10 (2225,1466) and (2865,1451), b2 (2305,1980) and (3001,2006), in the full resolution photographs. Compute the tenth-to-ninetieth percentile luma ratio in the matching crops in that order. The original is .29, .21, .15 and .15. The previous model gave .56, .50, .30 and .26. The new one gives .54, .53, .27 and .30. The first two decimals agree in the two distance checks. These figures capture highlights, nearby silhouette and dark core together. There is too much fill relative to the highlights, especially in c10. They do not prove the model has an incorrect reflectance. Check general bronze response and shelf occlusion before changing local values. No new detached pieces apparent at either wrist or the central urn. The cast and relief remain estimates where the c17 agreement is weakest. Technical 3.35, appearance 3.05 out of four. This is the maker's assessment.
