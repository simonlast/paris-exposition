# Belgique · plot 75

[Sept. 29 · A47136S](../../public/photos/full/A47136S.jpg) · [Same viewpoint, A47137S](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_de_la_Belgique_-_A47137S.jpg) · [Alternate angle A45555](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_de_la_Belgique_-_A45555.jpg). Auguste Léon, Musée départemental Albert-Kahn, Département des Hauts-de-Seine. The full study image is CC0.

The avenue face has three deeply recessed portals. The central opening is wider and taller. A narrow upper level sits behind a cornice with rows of projecting blocks. The low window wing leads to a much taller rear tower with a repeated three-part division. These forms, the inscription, the dark roof cap and the main front frieze are visible in all three views.

## Reproduction

Run `python research/belgium.py` with NumPy and SciPy. The 900-pixel-wide working coordinates use the full 2560 × 1900 frame. The single projection fits front and rear corners simultaneously. The plan length sets the metric scale. This is a soft constraint. The fitted length is 40.34 m, compared with 39.95 in the plan. The fit implies a 22.94 m upper cornice, 13.11 m front hall cornice, 9.40 m portal group width, 14.99 m projecting wing width and 14.21 m tower width. The 10.81 m plan rectangle alone cannot represent those projections. The original rectangle stays on the map. The collision surface follows the wider wings.

Run `node tools/compare.mjs --study` to see the photograph and rendering with the same lens. Run `node --test tests/belgium.test.mjs` to check the three approaches and five upper landmarks. The source was used for fitting, so this is a registration check. Neither adjacent view gives a strong independent baseline for absolute depth.

The [frieze](../../src/belgianRelief.ts) uses the visible outline groups from the quadrilateral (205,241), (205,283), (338,262), (338,216) in the 900 px study, rectified to 716 × 182. A low mesh samples tapered volumes across each group. The inferred relief depths, partly hidden limbs, door hardware, tread depth, colour, font and unobserved faces remain provisional. The long flank still lacks its distinct sculpture. The camera shows two flagstaffs, a lamp, planting and a pierced low fence that remain to be placed. The rear tower needs its smaller roof and ornaments.
