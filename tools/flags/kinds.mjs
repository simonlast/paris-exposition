// Every way that a flag of the fair is cut and hung. docs/crafts/flags.md says which
// photograph each comes from. All blow towards +x from a pole on y, and hang
// from the height 0 down.
const pole = 0.055

// A still summer day, as Simon asked: every flag hangs without moving, and every so often a
// light breeze stirs it. Two of them in half a minute: the middle and length of each in
// seconds, and how fast the air moves at its height, in metres a second. `quiet` names the
// moments of rest between, where the scene can keep a flag waiting. A run begins 8 seconds
// before its first kept moment.
const summer = (fast, seed) => ({
  still: 0,
  rough: 1.1,
  breaths: [
    [12.5, 6, fast],
    [26.9, 5, 0.78 * fast],
  ],
  seed,
})
const seconds = 28.8
export const quiet = [0, 14.4]
// How much longer it runs: two loops with harder wind, to shake out the folds it was hung
// with, and more to choose from.
export const shake = 2 * seconds
export const look = 5 * seconds

// A flag on a rope along the pole. The canvas edge is laced to it.
const roped = ({ long, hoist, tip = 1, fork = 0, r = pole, open = 0.3, ...more }) => {
  // How far the free end narrows, and how deep it is cut.
  const rest = (u, v) => {
    const h = hoist * (1 - (1 - tip) * u)
    const y = (v - 0.5) * h
    return [u * long * (1 - fork * (1 - Math.abs(2 * v - 1)) * u), y]
  }
  return {
    rest,
    start: (u, v) => {
      const [x, y] = rest(u, v)
      const fall = Math.sqrt(1 - open * open)
      return [
        r + 0.02 + x * open,
        y - hoist / 2 - x * fall,
        0.04 * Math.sin(9 * u + 2 * v) * u + 0.03 * u * v,
      ]
    },
    held: (i) => i === 0,
    pole: { r },
    ...more,
  }
}

const drawn = (u) => Math.max(0.33, 1 - 1.2 * u)
export const kinds = {
  // The tricolours on the two tall masts by the Sèvres garden, A46215S, A45501S.
  streamer: roped({
    long: 8.4,
    hoist: 1.9,
    // The folds run down the cloth, so the net is finer across than along.
    nx: 160,
    ny: 52,
    thick: 0.04,
    r: 0.07,
    wind: summer(0.55, 11),
    seconds,
  }),
  // Long pointed pennants that hang almost still along their masts: Poland,
  // A45411S, and Goldscheider, A47970.
  calm: roped({
    long: 6,
    hoist: 1.1,
    tip: 0.08,
    nx: 128,
    ny: 24,
    open: 0.12,
    wind: summer(0.55, 5),
    seconds,
  }),
  // An ordinary flag in light air.
  square: roped({
    long: 2.4,
    hoist: 1.6,
    nx: 60,
    ny: 40,
    r: 0.045,
    wind: summer(1.2, 23),
    seconds,
  }),
  // The swallow tail over the Danish pavilion, CNAM-II-74.
  swallow: roped({
    long: 2.7,
    hoist: 1.35,
    fork: 0.34,
    nx: 68,
    ny: 34,
    r: 0.04,
    wind: summer(0.8, 8),
    seconds,
  }),
  // Small pointed flags that stand out on roofs and boats, A45530, A73765X.
  pennon: roped({
    long: 1.5,
    hoist: 1,
    tip: 0.12,
    nx: 44,
    ny: 28,
    r: 0.025,
    wind: summer(0.95, 31),
    seconds,
  }),
  // The little flags on the halyards of the main gate, A47920.
  bunt: roped({
    long: 0.55,
    hoist: 0.42,
    tip: 0.05,
    nx: 16,
    ny: 12,
    r: 0.005,
    // Softer and in finer steps than the rest, or so small a net never comes to rest.
    shear: 5,
    bend: 1e-5,
    steps: 24,
    wind: summer(0.7, 44),
    seconds,
  }),
  // A large ordinary flag in still air. It falls together along the pole, so that
  // the cloth next to the pole covers the rest, A47136S and A45411S.
  limp: roped({
    long: 3.9,
    hoist: 2.6,
    nx: 84,
    ny: 56,
    r: 0.05,
    wind: summer(0.6, 37),
    seconds,
  }),
  // A narrow cloth on a short arm to one side of the pole, A45566S.
  strip: {
    nx: 104,
    ny: 16,
    rest: (u, v) => [u * 5.1, -0.07 - v * 0.68],
    // Gathered on the arm, so that it falls in upright folds.
    start: (u, v) => [
      0.02 + 0.045 * Math.sin(17 * v + 0.6 * u) + 0.02 * Math.sin(5 * u + 7 * v),
      -5.1 * u,
      -0.07 - v * 0.42,
    ],
    held: (i) => i === 0,
    pole: { r: 0.055 },
    wind: summer(0.55, 29),
    seconds,
  },
  // The banners of the British pavilion, A45534, A45536 and A45525: flat along the
  // bar, narrower all the way down with straight sides, and in long folds below,
  // drawn together at the end and tied to the pole with some slack, so that they
  // belly. The bar crosses in front of it.
  gonfalon: {
    nx: 112,
    ny: 28,
    rest: (u, v) => [u * 5.6, (v - 0.5) * 1.2 * (1 - 0.6 * u)],
    cord: 0.2,
    // Outline of the white one in A45534: 0.64 of its breadth at 1.2 m from the bar, 0.36
    // at 2.2 m and 0.23 at 3.3 m, with a dark fold down the middle.
    pleats: drawn,
    start: (u, v) => [
      0.08 * Math.sin(Math.PI * u) +
        0.35 *
          (1 - drawn(u)) *
          (1 - 0.6 * u) *
          Math.abs(Math.sin(2 * Math.PI * (v < 0.46 ? v / 0.92 : 0.5 + (v - 0.46) / 1.08))),
      -5.5 * u,
      (v - 0.5) * 1.2 * (1 - 0.6 * u) * (u > 0.98 ? 0.2 : drawn(u)),
    ],
    held: (i, j) => i === 0 || (i === 112 && Math.abs(j - 14) < 2),
    pole: { r: 0.075, x: -0.126 },
    wind: summer(0.55, 17),
    seconds,
  },
}
