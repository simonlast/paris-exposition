# One bay system for the east row

The eastern shops were built from two unrelated rulers. The northern half used 11.50 m between tall shafts, the first southern pair 8.25 m, and one end stood 2.944 m wide opposite a 5.5 m twin. The [longitudinal check](bay-audit.md) had measured the errors. This change applies them.

## What is regular, and what is not

| | North shafts | South shafts | Interval |
|---|---|---|---|
| East, built | −11.7, −22.1, −32.5, −42.9 | 7.6, 18.0, 28.4, 38.8 | 10.4 throughout |
| East, [Rol 750](rol750.md) | −11.69, −22.08, −32.46, −42.82 | 7.57, 18.05, 28.37, 38.74 | 10.31–10.48 |
| West, unchanged | −7.34, −17.5, −27.65, −37.72 | 12.25, 22.61, 32.81, 43.01 | 10.07–10.36 |

- The east row mirrors about Z −2.05. The west row centres on Z +2.27. The offset between the rows is in the photographs. **Do not square them up.**
- The east central passage narrows to 11.64 m between walls, with the half-flat scaled from 2.82 to 2.431. Its height, spring and lamp pitch stay. DELZA moves to −7.87 and Tétard to +3.77.
- The west central passage stays 13.5 m. The narrower one puts the Becker and Siégel jambs 41–64 px off A47154. The plan draws both alike, so this difference is unresolved.
- All four side passages are 8.4 m. The northeastern one was 5.25 m. Plan V gives 8.46 m. No photograph confirms it directly.
- The two rows of eastern crests share one set of heights, 10.37, 9.40, 8.65, 7.70 and 7.45 m. Rol 750 reads both halves within 11 cm of each other. A45530, much closer, puts the northern four 21–33 cm higher than Rol. The set lies between them.

## The two landing fronts

[A.P. 27](landing-checks.md) shows D.I.M. and Redfern together. Both now have the same corner piers, 9.14 m width and 5.50 m opening, at Z 60.00 and 64.55. D.I.M. has its own glazing bar at 73% of the light, a right-hand door, a short shade and the DiM sign of [Rol 753](dim/README.md). The room and its furniture are estimates.

## L’Acropole

Plan V puts this street front at 23, opposite Becker. The short bay there had no room for it. With 10.4 m it stands at ES1 beside Alexandre, full size. The [Maciet print](https://dr.madparis.fr/IMG/jpg/maciet-309-20-39-expo-1925-acropole.jpg) shows the two together between two shafts with equal openings and equal casts. A47195 shows the shaft close on the left, which the old site could not give. Each front stands 15 cm off its bay centre, toward its own shaft.

## Fit against the photographs

- A45530 landmarks: RMS 1.25% of the image width, largest error 2.28%. The two far marks now lie on the actual axis and height of each crown. They used to sit half a metre outside it.
- The four northern crest corners fall within 15 native px of the plate. The first lip is 16 px high.
- The A45530 camera moved 1.12 m with DELZA. Its door, scrolls, drapery and light line pass their earlier limits.
- The farther river shade in A45530 now fits with a 1.63 m reach, close to Lina’s, in place of 1.85 m.
- In EALP 0 221 the camera distance follows from the space between DELZA and Tétard. The narrower passage makes the Tétard door recess 56 cm in place of 65.

- 753 was solved again from the pylon, lamps, crests and the rebuilt D.I.M. frame. RMS falls from 2.1% to 1.0% of the picture height.
- Fers émaillés and Weil keep their measured size. Florina shares a pair and is 11% narrower than before. Check it against a photograph.

## Checks

`tests/model.test.mjs` holds the mirror, the 10.4 m interval and the Rol stations. `tests/galleryRoof.mjs` holds the crests, joints and passages.

![Before on the left, after on the right](../reviews/bridge-symmetry/before-after.jpg)
![A45530 and the scene](../reviews/bridge-symmetry/delza-photo.jpg)

Software-rendered cost against main (`tools/frameCost.mjs`): bridge view 7% more time, 1023 draws for 958 and 4.61 M triangles for 4.28 M. The avenue view is unchanged. This is not a GPU timing. `src/baked/bounce.bin` still holds the light of the old row and needs a new bake.
