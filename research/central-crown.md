# Rue des Boutiques, middle arch

## Three checks on the silhouette

Measure from the upper left of each uncropped scan. Draw a chord between the two peaks. The vertical gap to the middle of the curved band is relatively insensitive to roll. In the daylight views the dark line near the lip serves as a proxy for the line of lamps. A lamp cannot be identified at each pixel.

| View | Left peak | Middle sample | Right peak | Flanking pier tops |
| --- | --- | --- | --- | --- |
| [Rol 751](../public/photos/full/751.jpg), 8470 × 6167 | 3536, 1904 | 3615, 1939 | 3696, 1853 | 3353, 2058 and 4034, 1850 |
| [Léon A73764X](../public/photos/full/A73764X.jpg), 2560 × 1899 | 374, 711 | 429, 725 | 482, 713 | 215, 734 and 653, 736 |
| [Léon A47104S](../public/photos/full/A47104S.jpg), 2560 × 1900, **upper silhouette** | 1003, 284 | 1054, 292 | 1110, 273 | 850, 335 and 1281, 290 |

On 751 trace past the two rods, allowing several pixels at each tip. On A73764X average five columns across each sample and three rows vertically. Between rows 690 and 737 the first drop below 123 in greyscale gives the three marks. On A47104S follow the strongest downward edge between rows 252 and 327. This third angle checks the profile independently of the two registered cameras.

Using the two flanking pier axes as a 19.5 m baseline gives approximately 4.8 m between the tips. For oblique views, divide image position along the line by half its measured span from the midpoint, giving a coordinate `f` from −1 to +1. The corresponding model position in metres is approximately `9.75 × (f + t) / (1 + t × f)`, where `t` is the difference between the end camera depths divided by their sum, farther left positive. Near the central arch this is about 0.10 on Rol and 0.002 on Léon. This calculation assumes that the cap centres and the lip are in one vertical plane.

For height use the line through the two cap tops, nominally 9.03 m above local paving. The paving rises another 27 mm to midspan. Vertical scale near the centre is about 85 and 23 native pixels per metre respectively. A quadratic through the dark band gives mid-heights of about 9.48 and 9.43 m, with dips of 0.69 and 0.60 m. Perturbing the Rol tip columns by 4 px or the Léon columns by 2 px each changes the indicated width by roughly 0.2 m. The sag is uncertain to at least 0.1 m. The absolute position is less certain. On Rol, interpolating between the pier axes puts the centre of the crown about 1.3 m north of the expected station. The other two plates put it within 0.3 m. Keep the portal centred.

## The broken slope

Two more negatives resolve the small corner part way up each shoulder. See [Rol 101076, BnF btv1b531491112](https://commons.wikimedia.org/wiki/File:Exposition_des_arts_d%C3%A9coratifs_de_nuit%2C_vue_sur_la_Seine%2C_le_pont_Alexandre_III_et_le_Grand_Palais_-_btv1b531491112.jpg), x155–2645 y1400–2470 on the 8490 × 6070 negative. The silhouette on the left rises from around (969,1853), through (1101,1806) to (1255,1656). The centre and opposite tip lie near (1500,1735) and (1706,1697). On the [illuminated bridge, BnF btv1b531474532](https://commons.wikimedia.org/wiki/File:Le_pont_Alexandre_III_illumin%C3%A9_lors_de_l%27exposition_des_arts_d%C3%A9coratifs_-_btv1b531474532.jpg), x1840–3560 y490–1220 on the 5695 × 4303 negative, the light line runs through (2541,777), (2640,714), (2716,738), (2794,725) and (2884,795). The light bloom makes exact lamp centres uncertain. The two sides have been treated as symmetric. Neither night photograph establishes the depth profile across the roof.

The [built profile](../src/places/bridge/galleryOrnament.ts) uses a 4.78 m central span, 0.64 m dip and an intermediate turn 5.52 m either side of the centre. Its lamp heights above the centre paving are 9.45 m at the middle, 10.09 at the two tips and 8.11 at each turn. On the east row the outer curve flattens into the pier at 6.70 m. On the west row A47154 shows it still falling there, to 6.38 m. The two slopes of the underside still start at 5.112 m. The flat soffit is estimated at 8.24 m, allowing 1.21 m from the dark line, approximately 23 px on A73764X and 30 px on A47104S within the uncertainty of the edge and exposure. The exact shoulder curvature, depth of the coffer panel, bulb spacing and location of the change of slope remain estimates. The smaller openings retain separate dimensions.

## Regression and remaining errors

Use `node --test tests/centralCrown.test.mjs tests/arcade.test.mjs` to project the actual profile, check the relief joins and check the visible lower returns on DELZA and Lina Mouton. At the registered cameras the old width and dip were 207 and 21 px in Rol, 146 and 6 px in Léon. They are now 159 and 53 px against approximately 160 and 60, and 112 and 15 against 108 and 14.

The centre itself projects near (3507,2029) in Rol and (429,712) in Léon. The Rol error of about 108 px left and 90 px down is still conspicuous. The farther gallery also appears much farther to the right through the Léon opening. Camera station, lens, gallery spacing, transverse stagger and roof construction need independent constraints. Do not correct those discrepancies by translating only the crest.
