# Belgique · plot 75

[Sept. 29 · A47136S](../../public/photos/full/A47136S.jpg) · [Same viewpoint, A47137S](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_de_la_Belgique_-_A47137S.jpg) · [Alternate angle A45555](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_de_la_Belgique_-_A45555.jpg). Auguste Léon, Musée départemental Albert-Kahn, Département des Hauts-de-Seine. The full study image is CC0.

The avenue face has three deeply recessed portals. The central opening is wider and taller. A narrow upper level sits behind a cornice with rows of projecting blocks. The low window wing leads to a much taller rear tower with a repeated three-part division. These forms, the inscription, the dark roof cap and the main front frieze are visible in all three views.

## Reproduction

Run `python research/belgium.py` with NumPy and SciPy. The 900-pixel-wide working coordinates use the full 2560 × 1900 frame. The single projection fits front and rear corners simultaneously. The plan length sets the metric scale. This is a soft constraint. The fitted length is 40.34 m, compared with 39.95 in the plan. The fit implies a 22.94 m upper cornice, 13.11 m front hall cornice, 9.40 m portal group width, 14.99 m projecting wing width and 14.21 m tower width. The 10.81 m plan rectangle alone cannot represent those projections. The original rectangle stays on the map. The collision surface follows the wider wings.

Run `node tools/compare.mjs --study` to see the photograph and rendering with the same lens. Run `node --test tests/belgium.test.mjs` to check the three approaches and five upper landmarks. The source was used for fitting, so this is a registration check. Neither adjacent view gives a strong independent baseline for absolute depth.

The front frieze is by Pierre Braecke and is lost. Its shape comes from plate 85 of La Construction moderne, 28 February 1926, where the figures are 400 pixels across. The plate may be studied but not published, so no part of its picture is in the scene. The relief was cut in four steps:

1. The print screen was removed and the plate sharpened with `tools/sculpture/sharpen.py` at three settings, which were then averaged.
2. Marigold read which way the surface faces. It calls some crops a flat picture. The three figures in the middle only worked when mirrored, with the strongest of several seeds kept. It never read the two draped figures on the right, so those rely more on shading.
3. The slopes became heights, held at 60 points whose depth was judged by eye against the oblique view in A47136S.
4. The heights were given backs, cut to 39,900 triangles and baked.

Seen: outlines, poses, the scythe, the large bodies and folds. Inferred: features of most faces, backs, total depth, the folds of the right pair, and the grain of the plaster.

The central block, side wings, wide steps, flagstaffs and letters follow plate 85 and A47136S. A statue by the same sculptor, L’Art décoratif, stood at the entrance. It survives in Brussels and is not in the scene yet. The hedge, beds, lamp, low galleries, crown, dome and tower were built from A47136S and plate 85 on 22 December 2026. The figures in the side openings are still missing. The lobby behind the doors, the garland on the dome, the north flank and the tower's far sides are inferred. The tower's bronze groups, by Marcel Wolfers, are 25 pixels wide in the best plate and only stand in for the real ones.
