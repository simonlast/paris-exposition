# The pale return behind the scroll

On [Rol 751](../../../public/photos/full/751.jpg) the pale strip at x6698–6717 y4618–4689 continues into a wider rounded foot, visible from x6583 y4754 to x6670 y4694. In the first rail trial the rays after clearing the fence went straight to water. Extending the whole passage to cover that gap would also move its known outer edge. The [Léon broadside](../../../public/photos/full/A73764X.jpg) has a boat in front of this corner.

The [later Jarvis photograph](https://commons.wikimedia.org/wiki/File:France-000486B_-_Alexandre_III_Bridge_(14893917832).jpg) shows a projecting return over a broad curved footing at the **opposite landing**, native x1060–1310 y3000–3350. It separates the stone from the lower iron shoe. Its carving and dressing do not establish the finish on the south bank.

## Fit and limits

Use the bridge survey frame. In the modern IGN cache the unclassified points in X −23.5 to −22.7 m, Y −5.9 to −4.6 m, Z 56.9 to 57.45 m give just three returns after the standard exclusions.

| X | Y | Z | Distance to trial vertical axis |
|---:|---:|---:|---:|
| −23.233 | −5.810 | 57.136 | .634 |
| −23.112 | −5.770 | 57.146 | .598 |
| −23.396 | −4.660 | 57.239 | .614 |

All belong to strip 39. Use only as approximate depth controls. Starting from a broad circular profile, align the tangent behind the last upright with x6671 in Rol while keeping the leading surface near Z 57.14. The trial puts its axis at X −23.04, Z 57.74, radius .599 m. Widening to .926 m at Y −6.19 projects the left edge at x6589, within 6 pixels. The upper rim at −6.17 crosses x6590, 6610, 6630, 6650 within 8 px vertically. The nearby bank edge turns under that lip. The height and radius trade off. The submerged stem, back and stop against the first course are estimates. Only the southwest corner changes.

## Reproduction

Use the eight-column IGN cache from [the axes study](../axes/README.md). Run from the project root with NumPy and Pillow. Supply one or more 975 × 1020 frames from the west comparison.

```sh
node --test tests/quay.test.mjs
python research/bridge-survey/terminal/evidence.py --cache /tmp/pont.npy /tmp/r1/751-stone.png
```

For the registered camera, the body patch median goes from 44 to 176 against 172 on the plate. Adjacent stone stays at 158 against 175. The lower lip goes from 59 to 161 against 198. At y4630–4680 the first five-row median crossing 112 projects at x6674–6676, within five pixels of the source. These measure the fitted view. They do not establish the exact profile in depth. The side and low views retain solid contact, but a flat visible cap and plain upright are the main remaining limitations. Historical match 3.35/4 and appearance 3.05/4 in the registered view, appearance 2.5/4 close up.
