# Southwest return camera controls

The west abutment faces north into the river. Rol 751 nearly hides the southwest carving behind the rusticated corner and pipe. In A73764X the boat covers the lower face. There is no confirmed 1925 close-up here. These supplementary views support the outline, the split forehead, a projecting mouth, bent shaft, fin and lower pendants. They do not resolve a unique 3D surface, restoration history or original colour.

## Reproduce

From the repo root with NumPy and SciPy installed, run `python research/bridge-survey/return/cameras.py`. It checks the saved poses and prints residuals with every second ordinary lamp withheld in turn. Add `--images /path/to/scans` to verify the SHA-256 of each full scan, named h38.jpg, mus8.jpg, w29.jpg, h18.jpg and w14.jpg. The five description pages, download links, attribution, rights and native crop bounds (left, top, right, bottom) are in [sources.csv](sources.csv). The study includes no photographs.

[poses.json](poses.json) stores absolute XYZ, yaw, pitch, roll, vertical field of view in degrees, and shift in image heights. Focal length is in native pixels. Use the image dimensions and shift before cropping. For in-engine checks, pass absolute Y minus groundHeight as the lens eye. The camera solve uses [optics.py](../optics.py), ordinary globe centres from the surveyed light spacing, outer pylon caps, ornate lights and bedding. No carving or shaft points enter the fit. The following larger windows retain context around the measurements.

| ID | Native crop x, y, width, height | Globe fit RMS x, y | Alternate lamps held out | Other anchors in fit |
| --- | --- | --- | --- | --- |
| h38 | 2310, 1075, 228, 282 | 1.08, 1.90 | 2.36, 2.17 | 16.36, 9.87 |
| mus8 | 3760, 3520, 500, 680 | 2.13, 4.33 | 3.01, 4.88 | 4.53, 18.82 |
| w29 | 4340, 2090, 540, 756 | 2.09, 1.41 | 3.19, 2.14 | 3.79, 7.32 |

Camera centres, light heights and landmark readings remain estimates. The wide errors at other anchors matter. The near north lamp in h38 is up to 32 px out horizontally. The far bedding in mus8 is 29 px out vertically. The two frontal views are almost parallel. A few pixels on the small h38 carving can represent tens of centimetres. For the larger lateral w29, intersecting rays with X = −23.04 m gives Y, Z near −4.375, 56.993 for the snout at 4540, 2600 and −3.700, 57.388 for the crest at 4579, 2532. These are checks at an assumed depth. Prefer the survey where there is an actual return.

## Why these views

- **h38** is [Agence Rol 23808, 1912, BnF EST EI-13 (197)](https://gallica.bnf.fr/ark:/12148/btv1b69216261). See the [catalogue](https://catalogue.bnf.fr/ark:/12148/cb404606618). The plate number at bottom and the readable boat lettering help verify orientation. The near northwest lamp, fourteen western globes, two far caps and distant dome of the Invalides place the photographer on the north bank looking south. The fish is below the far western lamp. The Commons original was the largest verified file. Direct Gallica IIIF access returned an interstitial.
- **mus8** is [Carnavalet PH59828, Photo-club de Paris](https://www.parismuseescollections.paris.fr/fr/musee-carnavalet/oeuvres/le-pont-alexandre-iii-sous-la-neige-7eme-et-8eme-arrondissements-paris), [IIIF metadata](https://apicollections.parismusees.paris.fr/iiif/320229138/manifest). No exact date established. Its west lamp sequence and two southern caps show the same return. Snow emphasises the brow, lip and diagonal appendages while softening their edges. CC0 is the Commons declaration. The file also contains older institutional usage language.
- **w29** is [Chabe01, 16 March 2017](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_Paris_8.jpg). The image looks east from downstream. The south bank is to the right. Six ordinary lights along each parapet and the two ornate southern lights constrain the camera, with a soft prior from the Canon EOS 1200D at 85 mm. Its broadside view separates the final two supports. The head is in deep shade. A boat hides the base.
- **h18** is [Rol 7492, Christmas swimming race, 25 December 1909](https://gallica.bnf.fr/ark:/12148/btv1b6913013p). The corner is uncertain. Use this close-up only for the carving vocabulary, especially the hollow mouth, folded cheek, eye and lower tongues. Do not transfer its exact dimensions or orientation.
- **w14** is [Florian Pépellin, 13 July 2025](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_depuis_Rive_gauche_de_la_Seine_%28juillet_2025%29.JPG). A comparable near-bank angle shows how the corner masks the work. Both modern images are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Attribute, identify any changes, link the licence and apply its share-alike terms if distributing adapted images.

From the repository root, run `node research/bridge-survey/return/pairs.mjs /path/to/scans .test/return` for three paired details. This draws the living scene once per pose with fixed time and Rol light. Do not use these supplementary controls to infer paint colour. The files contain crops from the source photographs and stay local.
