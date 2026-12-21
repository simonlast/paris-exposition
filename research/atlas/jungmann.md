# Jungmann et Cie · WNEnd2 · plot 6

[Report III pl. IX, view 45](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.3/0045) photographs the north-facing end under the transverse arch, looking southwest towards the lamp standard, rail and Eiffel Tower. [Cnum, Conservatoire numérique des Arts et Métiers](https://cnum.cnam.fr), [reuse terms](https://cnum.cnam.fr/RUB/Conditions_d_utilisation.php). The credit specifies Maurice Dufrêne for the composition, J. Boucher & Delorme for plasterwork. The photographer is uncredited. See [Plan V](plan-v.md) for the shared Jungmann & Cie / T. Corby concession and [the original plate](../../public/photos/cnum/0045.P.9.1318.946.gif). The number supports a location. It does not establish a second inscription.

## What can be measured

The 1318 × 946 native sheet includes a window only ~171 px across. Magnify x480–690 y479–756. Pair (495,495), (666,509), (666,731), (495,740) clockwise from top left with the four corners of a rectangle. Use normalised u from left and v from top. For the local end coordinates a first approximation is x = 2.944 (u − .5), y = 4.10 (1 − v). The physical bridge adjusts that height at the impost by a factor of ~.833. This is a local proportional fit with a few pixels of edge uncertainty. Its use as a camera match remains unverified.

* Stiles near x558 and 606 correspond to u≈.346 and .626, leaving ~.824 m between centres. Model .822 m, centred .037 m left of the opening axis. The pale horizontal rail at y573 maps near y2.85, below an oval with dark radiating divisions.
* The upper-left strip reads JUNGMANN, followed by smaller letters and C. The abbreviation ET Cie is completed with the help of the key. Keep the right pale band blank. What appears at x609–660 y525–549 cannot safely be read as CORBY.
* The narrow centre light has two bright toes, sloping edges, light through the surrounding glass and a higher right end to the dark diagonal. The build carries the diagonal on two short mounts. A pull is a possible interpretation. The photograph does not resolve its section, fasteners or whether reflections contribute to that dark line.
* The right-hand dark silhouette rises to a short neck above broad shoulders. The left side shows a partly hidden dark vertical and a bright low stack. Both appear beneath gabled lines. The shop uses two headless forms, a low stand, folded samples and pleated linings. The second coat in particular, colours, depth, cut, cuffs and cloth folds are estimates. The glazing uses one local reflection field across four panes. The actual sky and river reflections cannot be recovered from this image.

## Trial and checks

R1 gave a readable sign and central taper. Brown shelf returns obscured the luminous field at oblique angles and the garments lacked structure. R2 wrapped the reveals in the lining, added turned-back lapels and cuffs, brought the left stand forward a little and varied the folded samples. In frontal, left and right trial views the taper remains clear, with brighter cloth at both sides of its centre. The right blank field and near-identical coat cuts remain conspicuous uncertainties.

R3 adds a local reflection probe. It restores moving reflections across the side lights without burying the central metalwork. The first comparison against a fresh capture measured zero RGB difference in the frontal test and a mean absolute error of 0.077 levels on approach (0.51% above four). The single probe approximates the separate viewing positions across the display. It does not recover the historical state of the river. Maker assessment T3.4 / A3.2.

Both hems of each cuff now turn back into the sleeve. Testing all 96 inner vertices against their own sleeve along a radial line from the cuff axis gives at least 8.95 mm burial in the original mesh before scaling for each stand. This is a physical finishing detail below the resolution of the sheet.

Run `node --test tests/jungmann.test.mjs`. The tests hit the metal letter faces, apertures and fasteners from outside, check supports below both garments, validate normals and bound the local envelope. The final stock and shopfront use 93 placements and 81,446 bytes including the standard box and plane, 76 bytes per instance plus indexed shape buffers, excluding the separate probe.
