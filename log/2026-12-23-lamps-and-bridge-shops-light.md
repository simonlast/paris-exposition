# Lamps that light their room, and light in the bridge's shops

23 December 2026 · Light everywhere

## Worked

- The chandelier, table lamps and wall lamps of the Collectionneur's round salon were drawn bright but lit nothing. A material with `userData.lamp` is now a light in the trace, exactly as bright as it is drawn.
- Along both rows of shops on the bridge the light samples stood 1.7 m apart, wider than a shop window is deep. Each row now has its own set, 0.8 m along the bridge and 0.5 m deep, from the pavement to the river wall. It also reaches the slots beside the tall piers.
- The sun is a touch warmer again (`0xffeed7`). A judge called the main gate chalky in A47920.
- pc-esplanade-day has a high sun from the south-east and less sky. A low one from the east left its white fronts in shade and lost a blind judging. A45504S has a little less light.
- On the walk the eye opened two to six times wider as soon as some shade was in view, and burnt the sunlit stone beside it. It now opens only for real shade (`outside` in `src/renderer/contact.ts`), and never so far that the brightest part of the view passes a set tone. Drawn in eight places, sunny and shaded.
- The sun patch on the mural of the Polish hall burnt to white. The old leaded roof lets only a quarter of the sun through as a beam now, and spreads it (`beams`, `glazed` in `src/renderer/shadow.ts`). A45684S keeps every colour.
- The traced shade on the ground now covers the bridge, the esplanade and the right bank besides the French gallery, on one sheet.

## Good to know

- By day the lit chandelier adds only 4 percent to the salon. The room looked black because of its exposure. In the photographs of 1925 the window burns to white and the walls stay readable, so `white` in `contact.ts` lets the eye open further there.

## Did not work

- Opening the eye by the mean of the view alone. A view that is half in deep shade and half in the sun needs a limit from its bright half.
