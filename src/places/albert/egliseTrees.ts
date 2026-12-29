// The row of young chestnuts in the court of the village church. Plan IX draws one every five
// metres. The feet of three were read on A47985 and A47107 together, with the clear height of
// the stems and the size of the crowns. The others follow them: these were slim young trees,
// not the grown ones of the avenue.
// A47107 looks straight across the place at 7.5 and finds no tree there.
// As [x, z, height of the stem, height of the crown above it, radius of the foot, turn, width].
// The two behind the Maison de Tous are full grown in A47995, over its roof. Their height, width,
// turn and form were searched until their leaves cover what is dark there. A47106S has their shade
// on the river wall.
const row = [
  [0.84, 6.3, 2.95, 6.1, 0.125, 0.9, 0.62],
  [-3.65, 7.05, 3.5, 8.4, 0.135, 2.8, 0.6],
  [12.3, 6.6, 3.4, 8.2, 0.14, 0.3, 0.64],
  [17.2, 6.6, 3.2, 7.4, 0.13, 0.9, 0.56],
  [-8.2, 7.0, 3.7, 7.8, 0.13, 1.9, 0.58],
  [-13.0, 6.6, 3.8, 8.6, 0.14, 3.6, 0.6],
  [-17.6, 7.4, 4.6, 9.27, 0.17, 3.349, 0.688, 'high'],
  [-22.4, 7.6, 4.2, 14.48, 0.21, 5.225, 1.038, 'round'],
  [-27.2, 6.6, 3.4, 8.2, 0.135, 4.0, 0.62],
  [-32.1, 6.9, 3.6, 7.6, 0.13, 5.8, 0.64],
  [-37.0, 7.2, 3.3, 8.6, 0.14, 1.2, 0.62],
  // Before the west row. They were older: a stem in A45440 is 46 cm thick, and the crowns
  // of A47991S close above the walk from three metres up. The last four are turned and sized
  // so that their leaves end where they do in A45440 and A47989S.
  // The first stands 1.9 m east of its circle on the plan: A47054S sees the whole front of the
  // school, with leaves in the corner and no trunk.
  [-40.4, 7.9, 3.4, 8.0, 0.17, 2.6, 1.15],
  [-47.69, 7.8, 3.5, 8.4, 0.2, 0.7, 1.3],
  [-52.63, 7.7, 3.0, 8.0, 0.22, 0.52, 1.1],
  [-56.87, 7.2, 3.0, 8.0, 0.22, 3.4, 0.9],
  // These two and the next one of the river row, in gates/albertTrees.ts, are the tall trees over
  // the roofs of the square. The sight lines of A45441 run through their circles on the plan, and
  // height, width, turn and form were searched on A45441 and A45619S together.
  [-61.69, 7.45, 3.0, 18.73, 0.23, 4.985, 0.452, 'round'],
  [-67.2, 9.2, 3.2, 21.24, 0.23, 5.061, 0.605, 'plain'],
  // Before the pharmacy they were kept low and round. Their feet are read from A45698S and
  // the first also from A45652XS; the last stands at the right edge of that plate.
  [22.4, 7.95, 3.35, 3.7, 0.085, 3.1, 1.15],
  [26.7, 8.0, 3.45, 3.4, 0.09, 1.4, 1.1],
  [30.85, 7.45, 2.95, 3.3, 0.105, 4.6, 1.4],
  [35.8, 7.6, 3.2, 3.8, 0.13, 0.4, 1.1],
] as const
// Their stretch of the plan's row, in metres of the site.
export const stretch = { from: -420, to: -316 }
export const stems = row.map(([x, z, high, , foot], i) => ({
  x,
  z,
  high,
  foot,
  top: foot * 0.52,
  knots: [
    [high * 0.42, 1.3 + 2.1 * i, 0.02],
    [high * 0.68, 4.2 - i, 0.024],
    [high * 0.86, 2.2 + i, 0.018],
  ],
}))
export const crowns = row.map(([x, z, high, height, , angle, width, form]) => ({
  x,
  z,
  height,
  angle,
  width,
  lift: high - 0.35,
  ...(form && { exact: true }),
  ...(form && form !== 'plain' && { [form]: true }),
}))
