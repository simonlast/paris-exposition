# Lina Mouton window study

## Source limits

The [Musée départemental Albert-Kahn autochrome A47154](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-lina-mouton-couture-specialite-robes-de-jeunes-filles/617a7a42cf8b8968b337a5d2), Auguste Léon, 5 October 1925, controls the arrangement. Use the 2560 × 1900 scan in `public/photos/full`. Measure right and down from native pixel (2030,1120), in a 410 × 410 crop. See also [A47154 provenance](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Rue_des_Boutiques_sur_le_pont_Alexandre_III%2C_Lina_Mouton%2C_couture%2C_sp%C3%A9cialit%C3%A9_robes_de_jeunes_filles_-_A47154.jpg).

The tall pale garment has a dark oblique change on the bodice and a sweep down to the right. A separate dark mass behind the sweep has a shorter hem. The rightmost pale form has an upright head and neck, a diagonal forearm, bell-shaped hem and two narrow supports below it. A bright horizontal band crosses the middle pane around y175–190. The diagonal on the left garment could include reflected light. The band remains an effect to check in glass, with no permanent horizontal fixture on the garments.

[Humberto Huergo Cardoso, *Una breve historia del escaparate madrileño moderno*, Fig. 11, printed p.239, PDF p.13](https://www.arteyciudad.com/revista/ayc/article/download/una-breve-historia-del-escaparate-madrileno-moderno/266#page=13) reproduces the shop attributed to Georges Rigault from René Herbst, Charles Moreau, Paris, 1925. The [volume transcription, plate 5](https://gargantuart.com/books/devantures-vitrines-installations-de-magasins-1925) credits Bourdier. The 337 × 426 reproduced image shows a different display with one rigid form, an open narrow door, slim arms and staggered feet on a low plate. It corroborates construction only. The specific stock and wide hat do not transfer. No third-party scan is included in this model.

The three rigid display forms are an interpretation. The tall and central head areas, exact sleeves, pale collars, diagonal ribbon, bases and rear-facing surfaces are unresolved. No faces, people or inscriptions are added. Material labels describe appearance, with no identification of fabric, finish or dye. A single oblique plate cannot resolve the absolute depth of each stand independently of height and lateral position.

## Build and check

Use CPython 3.13 with bpy 5.2.5 and the project's Node dependencies. Run from the project root. Choose an empty output directory. The optional preview renders use CPU Cycles with diffuse area lights, simple reveal geometry and no glazing. Their purpose is to inspect folds, joins and silhouettes.

```sh
python -B tools/blender/lina.py .test/lina --preview
python -B tools/blender/checkLina.py .test/lina/lina.glb
node tools/blender/pack.mjs .test/lina/lina.glb src/lina.bin
python -B tools/blender/occlusion.py src/lina.bin .32
```

The source script calls the shared A47154 camera. The resulting `lina.blend` uses world metres and the external plate reference. Only the three displays are selected for export to `lina.glb`. Its shop coordinates (u,v,w) map to game (−11.25−u, 0.9258+v, 9.095−w) and Blender (−11.25−u, −9.095+w, 0.9258+v). The preview frame and lights stay out of the GLB. `qa.json` records each part's bounds in metres and projected pixels.

The fitted controls below are registration checks, not independent accuracy estimates. Extents are mesh projections before occlusion. The left outline of the central skirt is concealed by the sweep and deliberately excluded. The 10 px limit allows for imprecise edges and the local frame fit.

| Detail | Source pick in crop | L5 projected |
|---|---|---|
| Tall gown shoulder left / neckline top | 56 / 111 | 55.4 / 111.7 |
| Sweep right / bottom | 201 / 369 | 205.8 / 373.3 |
| Centre skirt right / bottom | 249 / 317 | 253.5 / 322.1 |
| Right skirt left / right / bottom | 267 / 354 / 314 | 267.7 / 353.3 / 318.6 |
| Right crown top | 157 | 159.5 |

The free skirt walls use Blender Cloth over 17 frames with weighted pins at the belt, stabilised lower train and no collision solver. Closed end faces are reinstated after relaxation. Peak vertex shifts were 7.5 mm on the gown, 0.6 mm on the sweep, 8.0 and 13.5 mm on the shorter skirts. These are small relaxations of hand-shaped sections. They cannot establish the original fabric mechanics.

The builder checks manifold orientation, positive volume, area and non-adjacent self-intersections, then verifies a contact chain to each base with a 0.02 mm BVH tolerance and prohibits contact between different forms. Separate parts within a display overlap deliberately at attachments. Bases meet the 0.291 m shelf. The sweep hangs 17 mm above it, clear of the plate. Closest approach to glass at w = −0.035 is 34 mm. The second script reads the exported GLB buffers and checks closed edges at coincident positions after vertex splits, face area, winding, volume and every corner normal.

The reference build has 46 closed parts, 21,512 triangles, 14,472 serialized vertices, nine single-sided material factors and no maps. On the study machine a second run reproduced SHA-256 `f2f65178f9c285f11eee4db2cb4c23b9cf7618222cdea4a026db7e1d402b0656`. Solver or exporter changes may affect the bytes.

## Review

L1 established the placement but repeated sleeve outlines and clipped belts, collar and shoulder band read as stiff mouldings. L2 changed the counterpoise of each form and made the sleeve drops asymmetric. L3 added cloth relaxation and corrected the remaining collar overlap. L4 deepened folds excessively, producing nine corners whose normals opposed their face. L5 reduced the tight turns on the back, softened the shoulder band and passed every corner check. Two independent close reviewers preferred L5 to L1, scoring 3.1–3.25/4 for technical agreement and 3.0–3.05/4 for appearance. The left sweep still looks stiff head-on and the two short garments share a sleeve profile. Judge actual exposure, reflection and the visibility of the uncertain heads in the installed shop.

## In the street

The three figures use one indexed draw with the original nine surface finishes. A 32 cm ambient visibility bake resolves short-range contacts at the sash, sleeves and hems. The masks affect indirect illumination. They add no bright line to the dresses.

From A47154, mirror rays through native row 1303 and x=2270, 2330 and 2360 meet the back of the western cartouche around elevation 2.5 m. The ray at x=2210 passes to the far bank. This transition may affect the bright horizontal mark. It does not justify adding a physical bar across the shop. The current probe uses one effective distance for the returned image. Inspect the dark shape across the heads and the abrupt change of background at oblique angles. Both reviewers scored the installed shop below acceptance, especially the reflection and silhouette of the rigid heads. The closer shot reads more clearly at the waist after local occlusion.

### Reflection control

Run `node tests/windowStudy.mjs` and `python research/lina/reflection.py`. The former renders nine PNGs under `.test/window`. The calibrated crop and two foot positions each have a production image, a planar reflection layered over the display, and a reflection-only image. The plane test models the current scene and assumes clean flat glass. Both treatments share the same input geometry, but the planar glass has different attenuation and sampling. It is a diagnostic control.

Against d0de5d258e6c the photograph averages 69, 98 and 64 grey levels across the three shoulder strips. Production measures 47, 50 and 69. The planar result measures 43, 52 and 68. At σ=3 native pixels the shoulder correlation rises from .282 to .349 while the whole field goes from .701 to .699. The reflected railing near crop y=225 is about 45 px below the centre of the stripe in the photograph. Even a fully resolved return does not identify the stripe. Check the historic geometry behind the camera and alternative explanations before changing the glass or the cabinet.
