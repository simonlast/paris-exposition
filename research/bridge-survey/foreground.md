# The pale post and the western quay

## The same sign from two angles

Compare [Rol 751](../../public/photos/full/751.jpg), 21 April 1925, x7770–8280 y3850–5670, with [Léon A73764X](../../public/photos/full/A73764X.jpg), 12 May, x1900–2038 y970–1165. The bright upright in front of the dark opening is seen almost edge-on in Rol. In Léon the broader pale rectangular panel sits beside the same arch, in front of the pylon base. The cap protrudes above the panel in both views. The fore and aft faces are too small or overexposed to read. The model carries no text.

| Feature          | Rol observation | Léon observation | Rol geometry | Léon geometry |
| ---------------- | --------------- | ---------------- | ------------ | ------------- |
| Dome apex        | 8054,3979       | 1972,1023        | 8058,3978    | 1972,1024     |
| Top riverward    | 7978,4055       | 1960,1029        | 7979,4061    | 1961,1030     |
| Top bankward     | 8052,4122       | 1981,1029        | 8052,4118    | 1981,1030     |
| Bottom riverward | 8001,4744       | 1960,1071        | 8005,4732    | 1961,1071     |
| Bottom bankward  | 8072,4810       | 1981,1071        | 8079,4819    | 1980,1071     |

Use full-frame pixel coordinates, with (0,0) at upper left. Back-project the observations through the [Rol](rol/README.md) and [Léon](leon/README.md) cameras. Near the dome, the preliminary picks (8053,3978) and (1971,1023) yield closest points 0.027 m apart near (−27.90, −1.83, 67.68) m. This measures internal agreement only. The summit in Léon spans a few pixels, and the camera parameters have systematic uncertainty.

Fit a vertical pole and a single rectangle to the five pairs. Let (x,z) be the pole axis, θ the panel turn and d the offset from the axis to the panel centre. The horizontal endpoints are

    (x,z) − d (cos θ, sin θ) ± 0.5 width (−sin θ, cos θ).

Vary x, z, summit, panel top, height, width, θ and d by least squares. Divide the pixel residuals by 7 for Rol and 1.3 for Léon. Add one contact term (d − 0.121) / 0.009 m, based on the visible shaft width and estimated board thickness. The fit gives (−27.930, 67.720), summit −1.831, top −2.094, height 1.679, width 0.919, θ 0.670 radians and d 0.118. The original study estimated the boards at 34 mm thick. The [oblique silhouette check](portal/board.md) supports a thinner trial. The present 18 mm section has d = 0.108 m to retain 3 mm engagement with the shaft. Direct checks against the generated vertices in `node --test tests/quayBoat.test.mjs` bound error to 14 px in Rol and 2 px in Léon. These are fit residuals, not withheld checks.

At x8040 the dark lines in Rol are near y4177, 4251, 4321, 4393, 4462, 4533, 4598, 4667, 4737 and 4809. From the projected top near 4110 to the lower edge that supports ten divisions. The interpretation as individual boards and the shallow joint profiles remain estimates. A pair of narrow bands near y5360 and a rounded top with a dark band are visible. The foot disappears behind the foreground. Treating y5433 as the ground would put the post near (−26.52, 66.41) and its apex at x1935 in Léon, about 37 px too far left. Instead the pole continues through the occluded area to the surveyed apron at around −5.95 m. The rendered contact is at −5.953 m. No unseen foot ornament is assumed.

## The landing rail

In Rol x4380–6780 y4530–5250, the short run has two open bays and the long run four. Five diagonal stays lean onto the paving side, two on the short run and three on the long one. The darker fine return under the central jog is easiest to see in the two bays at x4500–5030. The model takes this line down to the next post. Its thickness and the exact joint are estimates. Do not use the diagonal marks across the bollard to place permanent hardware.

The four scrolls curl clear of the posts. The [assembled sightline test](../../tests/abutmentSightlines.mjs) samples their outer bends against (4397,5012), (5120,4890), (5451,4852) and (6755,4615) in Rol, to within 24 px on the full scan. It also checks every brace foot on the coping. These controls do not resolve the cross section of the iron.

## Temporary work and surface

Rol shows pale overlapping boards, long closely grouped dark lengths, a short crosswise section across the mouth and a narrower exposed strip of small irregular paving. See x2880–6800 y5050–5930 and x7470–8290 y4730–5130. At the fitted paving height, (3270,5780) and (5990,5360) intersect X,Z near (−38.45,62.14) and (−30.72,62.93). The plank edge near (6480,5450) gives (−30.11,64.28). Stock height changes those results. The dark lines near the portal do not establish a continuous track gauge, sleepers or the continuation of a railway under the arch. Loose material covers the transition into the mouth. A single parallel line cannot set the thickness of a plank or its depth above paving.

The [June view A45420S](../../public/photos/full/A45420S.jpg) shows a furnished, substantially clearer promenade by the barges. The extent of the construction stock through summer is unknown. Leave the planks and temporary lengths out of the shared scene. The regular paving courses, grit and colour of the exposed apron are estimates. An April-only works study could separately measure the stacked material against Rol.

## Why plot 55 is obscured

The west clerestory registers, but a schematic retaining wall still obscures much of the trestle work. Use the existing landscape frame for this check. Let s = z + 0.1x and a = (x − 0.1(z − 56)) / √1.01. In this frame the high wall occupies s near 56 at a below −92. The sightlines from the registered Léon camera to the lower ends of the three west posts at x −63.44, y −2.94 and z 69.68, 73.78 and 77.88 cross s = 56 at a −88.89, −99.81 and −109.13, with y −2.22, −1.91 and −1.64. The last two hit solid ground. Moving only the braces would break their connections.

The [IGN source and transform](axes/README.md) allow a separate check. Query Lambert 93 bounds (649400,6862765,24) to (649591,6862810,42), exclude synthetic, withheld, class 66 and return number zero, then convert to the local frame. In 3 m windows along a, take the 1st and 99th percentiles of s where −6.4 < y < −4.9. The sample had 90,952 valid returns overall.

| Along bank a | Low returns | Low interval s |
| -----------: | ----------: | -------------: |
|         −155 |         471 |    60.16–69.15 |
|         −130 |         695 |    55.73–68.82 |
|         −115 |         715 |    55.55–68.78 |
|         −100 |        1115 |    55.58–76.97 |
|          −95 |        1073 |    55.53–76.45 |

Modern structures and moored vessels can contribute in this elevation band. The extremely low values of s below 50 farther east do not establish a historic shore. The modern median around s 56–68 at a −100 is nevertheless close to y −6, consistent with the open promenade in both 1925 photographs. A subsequent reconstruction should follow the receding upper edge and test sightlines to both X braces, while retaining the lower landing, collision boundaries and all three moorings.
