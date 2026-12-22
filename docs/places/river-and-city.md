# River, city, sky and the view from above

Notes: [backdrop](../../research/reviews/backdrop.md) and [sky](../../research/reviews/sky.md).

## How it is made

- `tools/parisCity.py` bakes the city in `public/city/` from IGN's open survey of today, checked against the 1925 air photographs. To clear trees or streets from a plot, add its box to `keep` and `SITE` in that script. To hide a surveyed building that has its own model, add a box to `OWN`.
- Plain pavilions get a roof from the table in `src/backdrop/plainRoofs.ts`. Delete the line when the pavilion gets its own model. The shapes were read by eye.
- `tools/skyPlate.py` packs two sky scans, one for the walk and one for overcast photographs. Tell the release thread if the average sky light changes, so that it can retrace the bounce.
- The Eiffel Tower is in `src/backdrop/eiffel.ts`, from Eiffel's own plates of 1900. [Notes](../../research/reviews/eiffel.md).
- Beyond the fair's outline the city fades as you rise. Its strength is `fade` in `src/renderer/surroundings.ts`. Nothing changes at street level.
- Surveyed trees within 14 m of the fair's edge are drawn as full trees (`fenceTrees` in `src/backdrop/greenery.ts`). Farther ones are light.
- Ground floors of town houses (shops, street doors, flats) are drawn in the shader of `src/backdrop/houses.ts`. Which house gets what is inferred.
- Outside the fair, only improve what shows from inside it.
- After moving buildings or roofs, check them from above too. The map is the scene itself.

## Open

The order to take these in is in [the record](../../critique/views/river-and-city.md).

- Right bank against the straight-down photograph: the water's edge should be at z -88 at x 160 and -101 at x 280 (the scene's river is about 18 m too narrow). A platform stood out to z -62 at x 20 and -74 at x 140. A large boat lay at x -108 to -70, z -44.
- What stood above the Eiffel Tower's top gallery in 1925 has not been checked.
- The esplanade's side groves were closed canopy. The Petit Palais is a half ring round a garden. Most pavilions had domes, skylights or hipped tiles.
- The railway beside the Invalides ran in a cutting in 1925. The scene has it at ground level.
- A45534 is too bright. Rooftop statues share two poses. Very wide and tall screens have not been checked from above.
