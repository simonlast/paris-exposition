# Belgique · plot 75

[Sept. 29 · A47136S](../../public/photos/full/A47136S.jpg) · [Same viewpoint, A47137S](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_de_la_Belgique_-_A47137S.jpg) · [Alternate angle A45555](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_de_la_Belgique_-_A45555.jpg). Auguste Léon, Musée départemental Albert-Kahn, Département des Hauts-de-Seine. The full study image is CC0.

The avenue face has three deeply recessed portals. The central opening is wider and taller. A narrow upper level sits behind a cornice with rows of projecting blocks. The low window wing leads to a much taller rear tower with a repeated three-part division. These forms, the inscription, the dark roof cap and the main front frieze are visible in all three views.

## Reproduction

Run `python research/belgium.py` with NumPy and SciPy. The 900-pixel-wide working coordinates use the full 2560 × 1900 frame. The single projection fits front and rear corners simultaneously. The plan length sets the metric scale. This is a soft constraint. The fitted length is 40.34 m, compared with 39.95 in the plan. The fit implies a 22.94 m upper cornice, 13.11 m front hall cornice, 9.40 m portal group width, 14.99 m projecting wing width and 14.21 m tower width. The 10.81 m plan rectangle alone cannot represent those projections. The original rectangle stays on the map. The collision surface follows the wider wings.

Run `node tools/compare.mjs --study` to see the photograph and rendering with the same lens. Run `node --test tests/belgium.test.mjs` to check the three approaches and five upper landmarks. The source was used for fitting, so this is a registration check. Neither adjacent view gives a strong independent baseline for absolute depth.

The front frieze is by Pierre Braecke and is lost. Its poses come from plate 85 of La Construction moderne, 28 February 1926, where the figures are 400 pixels across. The plate may be studied but not published, so no part of its picture is in the scene. Each figure is a statue in the round:

1. The print screen was removed and the plate sharpened with `tools/sculpture/sharpen.py` at three settings, which were then averaged.
2. The sculptor's manner was read from a relief of his that survives, the [praying and weeping women at Nieuwpoort](https://commons.wikimedia.org/wiki/File:Biddende_en_huilende_vrouwen.jpg): broad heavy forms, soft hoods, long fine folds that follow the leg, edges left rough from the clay. He worked in the line of Meunier and Rodin.
3. FLUX.2-klein redrew each figure from its piece of the plate as a studio photograph of plaster, told the pose and that manner. A figure was thrown out when it became a smooth modern body, or when it grew a thing that the plate does not have.
4. `outline.py` cut it out and `trellis.py` built it in the round. `frieze.py` gave it one calm surface, then its size and place from its outline on the plate.

Seen: poses, outlines, sizes, places, the scythe, the large folds. Inferred: every face, hands, small folds, backs, and the rock. In the side openings A47136S shows robed pairs about 25 pixels high. Two pairs were redrawn from it. The other figures there repeat the front, and their order is inferred.

The central block, side wings, wide steps, flagstaffs and letters follow plate 85 and A47136S. A statue by the same sculptor, L’Art décoratif, stood at the entrance. It survives in Brussels and is not in the scene yet. The hedge, beds, lamp, low galleries, crown, drum and tower were built from A47136S and plate 85 on 22 December 2026. The small openings below the frieze hold wreaths, whose leaves are inferred. Behind the porch there is only darkness, as in A47136S. The leaves on the roof's drum, the north flank and the tower's far sides are inferred. The tower's bronze groups, by Marcel Wolfers, are 25 pixels wide in the best plate. Robed pairs from the frieze stand in for them.
