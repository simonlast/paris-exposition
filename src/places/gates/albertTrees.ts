import { stretch } from '../albert/egliseTrees.ts'
import type { Planting } from '../../plants/foliage.ts'
import { levels } from '../albert/quayLevels.ts'

// Trees of the Cours Albert Ier, x and z in site metres. Plans IX and XI of the
// official report draw every trunk. 164 were read from the scans, and 27 fill
// the places in a regular row where a trunk was hidden by other lines. The
// The river row ends at the flower court. There the photographs show young
// poplars, see albert/courtPlants.ts. The
// heights are inferred from the closed rows of the slanted air photographs.
type Point = readonly [x: number, z: number]
// prettier-ignore
const street: readonly Point[] = [
  [-281.8, -88.2], [-286.4, -87.4], [-291, -86.9], [-295.9, -86.2], [-300.4, -85.8], [-305.5, -85.1],
  [-310.4, -84.5], [-315.3, -84], [-320.4, -83.5], [-324.9, -83], [-330.2, -82.5], [-334.8, -82.1],
  [-339.8, -81.7], [-344.7, -81.2], [-349.6, -80.7], [-354.6, -80.3], [-359.5, -79.8], [-364.5, -79.3],
  [-369.4, -78.8], [-374.2, -78.3], [-379.2, -77.7], [-383.9, -77.2], [-388.5, -76.4], [-393.4, -75.3],
  [-399.2, -75.2], [-403.6, -75], [-408.3, -74.5], [-413.6, -73.8], [-420.7, -73.2], [-428, -72.3],
  [-433, -71.6], [-437.7, -71.1], [-442.6, -70.5], [-447.5, -69.9], [-452.3, -69.3], [-457.5, -68.8],
  [-462, -68], [-467, -67.4], [-472, -66.9], [-476.8, -66.3], [-481.8, -65.7], [-486.8, -65.2],
  [-491.6, -64.7], [-496.6, -64], [-501.6, -63.5], [-506.2, -62.9], [-511.8, -62.3], [-516.4, -61.8],
  [-521.3, -61.2], [-526.8, -62.8], [-531.7, -62], [-536.7, -61.5], [-541.5, -61], [-546.3, -60.3],
  [-551, -59.7], [-555.9, -59.2], [-560.8, -58.6], [-565.5, -58.1], [-571.1, -57.4], [-575.4, -57.1],
  [-580.3, -56.5], [-585, -56], [-590.1, -55.5], [-600, -54.4], [-604.9, -54],
  [-609.8, -53.5], [-614.7, -53.3], [-619.4, -52.9], [-624.5, -52.4], [-629.3, -52], [-634.2, -51.6],
  [-639, -51.2], [-644, -50.7], [-649, -50.2], [-654.3, -49.6], [-658.9, -49.2],
]
// Four beside Ti Breiz, from -452.6 to -467.4, stand up to 2.7 m further west than plan IX has them:
// plate CNAM-II-60 was taken where the second would be and shows no trunk.
// prettier-ignore
const walk: readonly Point[] = [
  [-280.8, -80.4], [-285.8, -79.7], [-290.3, -79], [-295, -78.4], [-299.7, -77.8], [-304.6, -77.1],
  [-309.5, -76.4], [-314.6, -75.8], [-319.6, -75.3], [-324.1, -74.7], [-329.4, -74.3], [-334, -73.8],
  [-338.8, -73.3], [-344, -73], [-348.8, -72.5], [-353.7, -72.1], [-358.8, -71.7], [-363.5, -71.2],
  [-368.6, -70.7], [-373.1, -70.2], [-378, -69.7], [-382.9, -69.2], [-387.7, -68.3], [-392.5, -67.5],
  [-397.5, -67.1], [-402.5, -66.7], [-407.5, -66.3], [-413.4, -65.7], [-419.4, -65.1], [-423.1, -64.7],
  [-426.9, -64.2], [-431.8, -63.6], [-436.5, -63.1], [-441.5, -62.5], [-446.6, -61.9], [-452.6, -62.3],
  [-458.9, -61.7], [-463.4, -60.8], [-467.4, -59.7], [-470.9, -59], [-475.7, -58.5], [-480.8, -58],
  [-485.8, -57.4], [-490.5, -56.8], [-495.6, -56.3], [-500.4, -55.6], [-505, -55.1], [-510.2, -54.5],
  [-515.4, -53.9], [-520.1, -53.2], [-525.7, -54.9], [-530.3, -54.2], [-535.7, -53.7], [-540.5, -53],
  [-545.4, -52.3], [-550.3, -51.8], [-555.1, -51.3], [-559.9, -50.8], [-564.8, -50.4], [-570.2, -49.7],
  [-574.5, -49.2], [-579.4, -48.7], [-584.3, -48.2], [-589.2, -47.6], [-598.8, -46.7],
  [-603.8, -46.2], [-608.8, -45.7], [-613.7, -45.4], [-618.6, -44.9], [-623.5, -44.4], [-628.3, -44],
  [-633.2, -43.6], [-637.9, -43.1], [-643, -42.6], [-648.1, -42.2], [-653.2, -41.7], [-657.9, -41.1],
]
// prettier-ignore
const river: readonly Point[] = [
  [-296.8, -49.9], [-301.5, -49.5], [-306.6, -48.8], [-311.8, -48.2], [-316.8, -47.6], [-320.8, -47.3],
  [-326.1, -46.7], [-330.4, -46.3], [-335.4, -45.8], [-340.3, -44.2], [-345.1, -45], [-350, -44.5],
  [-356, -44], [-360.2, -43.6], [-365.5, -43.1], [-370.1, -42.7], [-374.7, -42.1], [-379.6, -41.5],
  [-384.5, -40.7], [-389.3, -39.9], [-394.6, -39.5], [-400, -39.1], [-404.9, -38.6], [-409.2, -39],
  [-414, -38.5], [-419.3, -36.2], [-429.8, -31.7], [-440.1, -31.4],
  [-445.2, -30.3], [-576.6, -17.3], [-581.7, -16.6], [-586.7, -16.2], [-591.5, -15.7], [-596.4, -15.2],
  [-601.6, -14.7], [-606.6, -14.1],
]
// Below them, on the low quay beside the bridge, plan IX draws seven more against the
// wall of the strip. Their full crowns reach over the parapet in A-144_0024.
// prettier-ignore
const quay: readonly Point[] = [
  [-296, -36.7], [-289, -37.4], [-281.6, -38.2], [-274.4, -38.9], [-267.2, -39.7], [-260.9, -40.5], [-253.5, -41.3],
]
// Plan XI ends at Indochina, but A45446S shows dark trees behind its north wing. The two
// rows go on at the same step until the road turns off. These sixteen are inferred.
const beyond = (last: Point) =>
  Array.from({ length: 8 }, (_, i): Point => [last[0] - 4.93 * (i + 1), last[1] + 0.49 * (i + 1)])
// Beside the transformer tower stood a young tree, no taller than a bush, and one of
// middling height (CNAM-II-42). The plate leaves no room for a trunk inside the tower,
// and plan IX none on the steps beside the house.
const young: Record<
  number,
  Partial<Pick<Planting, 'height' | 'width' | 'angle' | 'round' | 'high' | 'elm' | 'exact'>>
> = {
  // The boughs over A48013. Height, width and turn of these four were searched so that
  // their leaves cover the part of the plate that its leaves cover.
  [-285.8]: { height: 12.5, width: 0.86, angle: 4.19 },
  [-290.3]: { height: 11.6, width: 1.2, angle: 5.65 },
  [-295]: { height: 11.6, width: 1.2, angle: 4.19 },
  [-299.7]: { height: 11.6, width: 1.2, angle: 3.35 },
  // Behind the camera of CNAM-II-60, which has no leaf over it, and at its left edge.
  [-458.9]: { height: 14, width: 0.5, high: true },
  [-452.6]: { height: 12.5, width: 0.6 },
  // Four tall crowns beside the bakery. In A47999 they part to the left of the town hall's tower.
  [-431.8]: { height: 17.2, width: 0.34 },
  [-426.9]: { height: 17, width: 0.35 },
  [-423.1]: { height: 16.6, width: 0.38 },
  [-419.4]: { height: 16.4, width: 0.4 },
  // Elms over the square: small pointed leaves in two rows on hanging twigs (A45436X, A45441).
  // Height, width and turn were searched on A45441 and A45619S together,
  // limbs too: no bare one may cross the sky there.
  [-392.5]: { height: 11.3, width: 1.039, angle: 3.625, elm: true, exact: true },
  [-397.5]: { height: 21.76, width: 0.502, angle: 3.014, elm: true, exact: true },
  [-402.5]: { height: 11.68, width: 1.107, angle: 0.381, elm: true, exact: true },
  // Over the graveyard. In A45615S the leaves hang into the top of the picture only, and the
  // roof of the chapel stands free under them.
  [-363.5]: { height: 18.5, width: 0.5 },
  [-358.8]: { height: 18, width: 0.46 },
  [-353.7]: { height: 17.5, width: 0.5 },
  [-364.5]: { height: 18, width: 0.6 },
  [-359.5]: { height: 17.5, width: 0.56 },
  // Beside the camera of A47996S and down its street. Size, turn and form of these four were
  // searched together, with the leaves that each leaves out for its neighbours, until they cover
  // what is dark in the plate: the bough at its upper corner, the sky under it, the round crown.
  [-368.6]: { height: 14.75, width: 0.84, angle: 2.91, round: true, exact: true },
  [-373.1]: { height: 13.08, width: 0.86, angle: 0.63, round: true, exact: true },
  [-382.9]: { height: 12, width: 0.65, angle: 0.95, round: true, exact: true },
  [-387.7]: { height: 12.6, width: 0.74, angle: 5.22, exact: true },
  [-369.4]: { height: 11.5, width: 0.6, angle: 5.11 },
  // The nearest tree in A45444S reaches over the avenue, above the lamp.
  [-576.6]: { height: 19, width: 0.42 },
  // The branch over A45446S reaches into its upper right corner only, and the crowns
  // further on come down to the lamps and hide the corner of the wing.
  [-628.3]: { height: 20, width: 0.62 },
  [-643]: { height: 14.3, width: 0.95 },
  // A45405 was taken beside these two, and only their tips hang into its upper edge.
  [-648.1]: { height: 13, width: 0.7 },
  [-653.2]: { width: 0.7 },
  [-440.1]: { height: 4.4, width: 0.7 },
  // The tallest over the roofs of the square, see albert/egliseTrees.ts.
  [-429.8]: { height: 27.01, width: 0.565, angle: 4.437, high: true, exact: true },
  [-445.2]: { height: 8.5, width: 0.85 },
}
// Across the carriageway a strip with two more rows runs along the houses. No plan draws
// them. Their closed crowns in the air photograph A-144_0024, set back by their height,
// put the trunks here to about 1.5 m. The step is that of the street row.
const avenue = [15.9, 22.9].map((far) =>
  [...street, ...beyond(street.at(-1)!)].map(([x, z]): Point => [x + 0.1 * far, z - 0.995 * far]),
)
// The river row stands on the strip below the parapet. A-144_0048 shows it as
// slim young trees about 8 m tall.
export const albertTrees = [
  [...street, ...beyond(street.at(-1)!)],
  [...walk, ...beyond(walk.at(-1)!)],
  river,
  ...avenue,
]
  .flatMap((row, k) =>
    row.map(([x, z], i) => {
      const r = (i * 0.618 + k * 0.29) % 1
      if (k === 2)
        return {
          x,
          z,
          row: k,
          height: 7.2 + 2.2 * r,
          angle: i * 2.4,
          width: 0.6 + 0.14 * ((i * 0.37) % 1),
          lift: levels.strip,
          ...young[x],
        }
      // A slim crown before L'Art en Alsace. A45702S was taken from under this row and has
      // only a few leaves at its left edge.
      const slim = k === 1 && x > -306 && x < -300
      // A45446S looks out from under two crowns that leave the front of Indochina free.
      const aside = k === 1 && x > -640 && x < -622
      // Along the bakery and the inn the crowns keep to the avenue, and the tower of the town
      // hall stands clear of them (A47999, A48000).
      const village = k === 1 && x < -400 && x > -448
      const loose = (i * 0.37) % 1
      const width = slim ? 0.86 : aside ? 0.5 : village ? 0.44 + 0.1 * loose : 0.82 + 0.2 * loose
      return { x, z, row: k, height: 12.5 + 4.5 * r, angle: i * 2.4 + k, width, ...young[x] }
    }),
  )
  // Before the village church stand slim young trees with stems of their own.
  .filter(({ x, row }) => !(row === 2 && x > stretch.from && x < stretch.to))
  .map(({ row: _, ...tree }): Planting => tree)
  .concat(
    quay.map(([x, z], i) => ({
      x,
      z,
      height: 13.2 + 2.2 * ((i * 0.618) % 1),
      angle: i * 2.4 + 1,
      width: 0.78 + 0.16 * ((i * 0.37) % 1),
      lift: levels.quay,
    })),
  )
