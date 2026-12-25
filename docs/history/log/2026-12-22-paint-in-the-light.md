# The paint that the light bake reads

22 December 2026 · Light

## Worked
- The living room of L'Esprit Nouveau was gloomy although its great window faces the garden. The bake took its white walls for paint of .19 instead of .65. Two reasons: these pavilions store their paint as square roots, and their shader takes off the mean of the plaster scan, .245, while the bake multiplied by it.
- `tools/light/paint.mjs` and `paint.py` now hold the paint on screen against the paint in the bake, from places all over the fair. They found the same fault in all carved stone, the plaster of the street, the pylons, Pomone's terrace and every pavilion on the Cours-la-Reine, all three to four times too dark. Garden lawns were read as nearly white.
- Materials now carry `userData.shade` (what the shader leaves of the paint), `userData.roots` (stored as square roots) or `userData.albedo`.
- The screens of the main gate looked flat in A47920. What shone between the ribs was their own inner sides, as bright as the fronts. A trace of the openwork gives the sides .6 of the light of the fronts, so they are drawn on their own in a darker tone. The fronts are now 6 cm wide, as at full size in A47920, and the sun stands an hour earlier and grazes them.
- A46147S was a stop too bright in the shade. With an early sun and a third of the sky the portico is lit and the walk lies dark, as in the plate.
- A slot 10 cm wide ran across the floor at the inner door of the Tourism pavilion. The two floors now meet. The leak check passes over it, because it looks for slivers under 5 cm. Its three marks on this scene are harmless: sky through a tree, a glass door and a window.

## Tried
- Opening the eye further indoors. It lit L'Esprit Nouveau but also raised the Polish hall by a third, whose brightness Simon had set.
- A later sun for A46147S. It lights the walk, which is dark in the plate.

## Open
- Leaves and lawns are up to three times darker in the bake than on screen. The bake has the reflectance of real ones. The screen's may be too pale.
