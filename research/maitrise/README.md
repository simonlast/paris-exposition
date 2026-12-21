# La Maîtrise · plot 40

## Evidence

- [Roger Dumas, A45572S, 22 June 1925](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-des-galeries-lafayette-dit-pavillon-la-maitrise-et-galerie-des-boutiques-francaises/617a7a42cf8b8968b337a3a9), Musée départemental Albert-Kahn. [Commons file and credit](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_des_Galeries_Lafayette%2C_dit_Pavillon_La_Ma%C3%AEtrise_et_galerie_des_Boutiques_Fran%C3%A7aises_-_A45572S.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Use the original 2560 × 1900 scan already in the photo catalogue. Retain credit and licence for crops and mark changes.
- [A45532S, 18 June](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-des-galeries-lafayette-dit-pavillon-de-la-maitrise/617a7a42cf8b8968b3379efb) and [A47095, 24 September](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-galeries-lafayette-pavillon-la-maitrise/617a7a42cf8b8968b337a516), Auguste Léon, Musée départemental Albert-Kahn, CC0 1.0 per the catalogue. Both validation scans also measure 2560 × 1900. June looks across from the arcade. September sees the opposite side of the pavilion. The parasol and garden furniture differ.
- [La Construction moderne, 6 September 1925, pp. 577–584, plates 193–196](https://www.citedelarchitecture.fr/sites/default/files/documents/2025-04/pagesdefrapn02_com_1924-1925_049192536pavillongalerieslafayette_compressed.pdf#page=4). Ground plan, upper plan and section on pp. 582–583, two exterior obliques and two interiors. Reference link only. The plates support the round columns, paired display recesses and main stair centred on the radiating glass by Gruber. The account describes four side steps and twelve main steps with two landings. The drawn section and exposed edges suggest more, particularly at the raised door. Count riser faces separately from levels and label subdivisions provisional.

## Site and registration

The plan is north up, with the principal entrance west. Use the hall axes rather than the centroid of the bounding box. Model X east, Y up, Z south. Adopt X 40.90, Z 228.89 m from the site plan. The 2851 × 1917 printed spread has the axes at about (724,1006) px, with 47.9 px/m and about 0.011 rad page rotation. Use the printed dimensions in preference to scaling the halftone. The north wall is 7.25 m long, with its eastern corner at (+4.15, −10) relative to the hall, then about 7.1 m northeast-facing diagonal. The south window differs from the divided north lights.

Run `python fit.py` and `python obliques.py` with NumPy and SciPy. They require no images. Each camera row is X, absolute eye Y, Z, yaw, pitch, vertical field of view in degrees and shift as a fraction of frame height. The two June stations share the same building. The fit adjusts verticals, upper wing limits and one pier station with restrained priors. It uses the 5.902 m gallery pitch derived at the other end, four capital groups and a weak western tower check in A45532S. Run modes suppress each external support separately. Excluding the arcade changes the first station by nearly 3 m, so the printed precision is for reproduction, not survey accuracy. The fitted penultimate pier is at Z 229.25 m, putting the last at 235.15 m, compared with the generic site block ending at 235.47 m.

| Control | A45572S | A45532S |
| --- | ---: | ---: |
| North opening heads, 8 corners, radial RMS in px | 3.83 | 2.66 |
| All pavilion observations, radial RMS in px | 7.43 | 8.22 |
| First urn axis, projected x in px | 272 | 1920 |
| Second urn axis, projected x in px | 940 | 859 |

These are geometric projection errors against hand landmarks. The urns and foreground stairs were excluded from the camera solve. The urn checks use the later triangulation at X 45.03, Z 204.57 and 211.62, base 1.075 m. They are not an independent survey. The section cannot fix material colour, planting density, furniture or the exact amount of rear setback. Cadé's 2.20 m arcade passage remains a tighter constraint than the earlier northern module.

The separate oblique fits use the entire printed plates, including margins. A47095 uses the original frame, with points read at 960 px width. Its held-out near stair at X 48.14 projects top (725,512) and foot (755,544), against about (728,514) and (774,549). The near end is credible. The width, taper and cheek projection still deserve an independent check. The far end is cropped.
