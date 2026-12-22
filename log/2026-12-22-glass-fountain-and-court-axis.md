# The glass fountain has its 128 figures, and the court stands in the middle of the avenue

22 December 2026 · the esplanade · [south esplanade](../docs/places/south-esplanade.md)

## Worked

- The postcard [pc-fountain-avenue](https://commons.wikimedia.org/wiki/File:Paris-FR-75-Expo_1925_Arts_d%C3%A9coratifs-vue_g%C3%A9n%C3%A9rale.jpg) was only in the archive. Its camera is now solved: ten metres up beside the court, looking north over the fountain to the Grand Palais.
- Four sources that do not depend on each other put the court about a metre west of ours: the air photograph (-1.35), the view from the Invalides (-1.0), the postcard (-1.05) and the night view from the wine tower (-0.6). The middle between the avenue's kerbs is -1.15, so the whole court moved there with its fourteen cameras. The two cameras that look at the fountain from opposite sides now agree about its place from side to side.
- The postcard shows how the fountain is made: on every corner a pressed-glass figure, in the middle of every face a dark pane between two white rods, a beaded rail between tiers and a small scroll at its corners. We had plain ribbed glass. The [Musée Lalique](https://www.musee-lalique.com/decouvrir/expositions-temporaires/2025-rene-lalique-architecte-et-decorateur/2025-contenus-additionnels/statuettes-sources-de-france/) counts 128 figures in sixteen models, 47 to 70 cm tall, holding fish, shells, water lilies and reeds.
- Small standing figures: walk inward along rays from the upright axis until the field is met (`turned` in lalique.ts), and take the normals from the field. 4,000 points give clean pleats, where a cube grid of 64 cells gave torn sheets between the arms and the body.
- The lead domes of the museum and its twin have two lap joints round them, as the postcard shows. Their size was already right.
- The pool was too small and stood in bare paving. The air photograph shows it 15 m across behind a thin pale rim, in a band of grass, with a rounded pavement in front instead of a pointed one. The green strip is in A45486 too, under the folding chairs.

## Did not work

- Things held well in front of the body, such as tall reeds beside the head, become walls in a skin made of rays. Keep them against the body.
- A preview that turns on every camera layer draws the shadow stand-ins too: black patches and flat plates in the figures. Use the layers of `world.ts`: 0 to 3, 6 and 8.
- Vertex colours stored as three floats look right up close and turn black in the copies drawn from afar. Pack them as four bytes, as `painted` does.
- The ripple of the garden pools repeats when seen from above. The fountain has its own, from noise, and mirrors the shaft and the arms.

## Open

- Only four of the sixteen models are drawn. The faces and gifts up close are inferred from the museum's description, not from a photograph.
- The height of the fountain is not settled. A45486 gives 13.4 m where the air photograph puts the pool, the postcard 14.2 to 14.6, and the museum writes 15. It stands at 13.7 m, and the postcard's camera misses the corner of the pool by a hundredth of the picture. A third view with the fountain close by would settle it.
