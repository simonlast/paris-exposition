# René Herbst’s window seen from the avenue

In [Camille Napolitano, fig. 8, printed p. 76](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=15), the necks of the bridge balusters appear between the furnishings. Their pitch and the gap at the square support pin down the distance between the camera and the glass much better than a single frontal rectangle can. The [independent shop location study](README.md) uses the opposite reflections and April structure.

## Source and reproduction

The right-hand photograph reproduces plate 37 of René Herbst, *Devantures, vitrines, installations de magasins à l’exposition internationale des arts décoratifs, Paris, 1925*, Charles Moreau. The caption credits the Établissements Siégel and Herbst, architect and decorator, and the reproduction to Camille Napolitano. The original photographer and day are uncertain. The PDF has the [same fingerprint as in the plate 32 study](../siegel/README.md). The positive print has **dark lettering on a pale panel**. Render page 15 with DeviceN colour interpretation. The raw embedded DCT stream reverses black and white. The image rectangle is x 232.7452–392.2350 and y 277.7951–473.1214 points from the page's top left, registration size 665 × 814. Keep private reproductions out of the build.

Run from the checkout with NumPy and SciPy. The coordinate measurements are included. No scan, browser or renderer is required.

```sh
python3 research/bridge-survey/herbst/plate37.py
python3 research/bridge-survey/herbst/plate37.py --lens
```

The result is a partial study camera for the shop only. The engine position is X 2.794720 m, Z 21.130869 m with eye 1.616968 m above the street, yaw 89.511513°, pitch −0.000377°, roll 0.085367°, vertical field 44.861431° and vertical shift +0.11581773 in frame heights. These decimals make the calculation repeatable. They do not express survey accuracy.

## Constraints

Native image coordinates increase right and down. Local shop coordinates start on the avenue mouth X 8.50, Z 21.06 m, height relative to the gallery deck at station 20.60 m (+0.7452 m in the bridge frame). Positive local horizontal points south. Recess is positive toward the east river. World X is 8.50 plus recess.

- Freeze the initial proposed mouth, fascia and glazing dimensions. Fit corner coordinates with weights 1, 0.40 and 0.45 respectively. With residuals in pixels, add 8 per degree of roll and 20 per degree of pitch to constrain the verticals. Fit vertical shift separately. Unweighted RMS per coordinate on the initial geometry is 4.43, 8.44 and 4.65 px in that order. The lower weight on the board allows for ambiguous bounds and depth. Moving the board forward subsequently corrects much of the 12 px horizontal error on each side.
- Apply the existing iron survey at b = 5.5–7.5 pitches, nine pear-shaped balusters between adjacent supports. Five visible necks at u = 225.5, 298, 334.5, 401 and 419 px occupy slots 3, 7, 9 in the northern interval and 2, 3 in the southern one. The two groups have the observed wider gap. Fit these horizontal positions and three rail-top heights with weight 2, and two lower heights with weight 1. Predicted horizontal errors are −0.67, +0.11, +0.31, −0.16 and +0.24 px. Omitting the third and fifth horizontal picks gives +0.54 and +0.64 px at those two. This tests spacing within the proposed interval. A different assignment of the entire run would not be excluded by that test alone.
- At 0.76 m recess the two glazing stiles near u 210 and 444 imply local horizontal −0.790 and +0.745 m. At 5.51 m recess the visible outer necks at u 225.5 and 419 require lines of sight through −1.242 and +0.959 m. A partial shape near 437 would require +1.164 m. These control the **clear aperture**, independently of any interpretation of the dark central figure. Actual silhouettes can still be occluded by furniture. At 47 mm recess the title from (94,256) to (567,290) spans 2.760 m. At 220 mm it would span 2.843 m. The stiles and letters were subsequently modelled using this projection.

## Sensitivity and limits

Changing the assumed front width ±40 mm alters camera X by about ∓49 mm and title width by ±14 mm. Moving the horizontal principal point ±20 px shifts inferred station by ∓12 mm with this baluster assignment. Freeing the rail phase changes Z by −61 mm. A single frontal photograph cannot identify the hidden room edges or distinguish a person, reflection and display figure.

Project the same ten printed strokes across the avenue through Pleyel glass at X −8.49 m, using the earlier [Pleyel frame fit](reflection.py) and the near fascia hypothesis. The mean signed horizontal residual is −1.74 px, RMS 2.05 px. Including its handle as an extra camera constraint gives +0.42 and 0.88 px. Moving the same letters to 220 mm recess shifts the first residual to −3.54 px. Changing **Pleyel's** assumed width ±40 mm and refitting its lens moves that mean to −22.21 or +18.41 px. A different crop, profile or recess can move the entire inscription much more than it changes spacing. The reflected title helped locate the original bay, so this is a consistency check only. Keep the independently measured pitch, positions and support spacing rather than fitting the print by moving the whole row.

## Checking the letterforms

Run `python3 research/bridge-survey/herbst/letters.py positive.png` with a local positive crop at the registration size above. [The projection](letters.mjs) uses the lens, physical lettering and fascia transform. Rasterise projected triangles at 8×, reduce by area and filter at σ0.58 px. Over x90–382 and x410–573, y246–297, compare with print darkness at a common threshold of 90/255. On the original 665 × 814 DCT sample plane with polarity corrected, correlation is .891 and .915, intersection over union .864 and .793 for the large and small groups. A resampled page crop gives .935/.937 and .848/.761. This is an in-sample check of outlines. It cannot prove colour, material, depth or the presence of small accents.
