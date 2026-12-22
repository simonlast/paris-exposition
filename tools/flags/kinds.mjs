// Every way that a flag of the fair is cut and hung. crafts/flags.md says which
// photograph each comes from. All blow towards +x from a pole on y, and hang
// from the height 0 down.
const pole = 0.055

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
      return [r + 0.02 + x * open, y - hoist / 2 - x * fall, 0.04 * Math.sin(9 * u + 2 * v) * u + 0.03 * u * v]
    },
    held: (i) => i === 0,
    pole: { r },
    ...more,
  }
}

export const kinds = {
  // The tricolours on the two tall masts by the Sèvres garden, A46215S, A45501S.
  streamer: roped({
    long: 8.4,
    hoist: 1.9,
    nx: 132,
    ny: 30,
    r: 0.07,
    stiff: 0.0012,
    bias: 0.002,
    wind: { mean: 0.6, gust: 0.4, seed: 11 },
    seconds: 24,
  }),
  // Long pointed pennants that hang almost still along their masts: Poland,
  // A45411S, and Goldscheider, A47970.
  calm: roped({
    long: 6,
    hoist: 1.1,
    tip: 0.08,
    nx: 100,
    ny: 18,
    open: 0.12,
    wind: { mean: 0.3, gust: 0.35, seed: 5 },
    seconds: 24,
  }),
  // An ordinary flag in light air.
  square: roped({
    long: 2.4,
    hoist: 1.6,
    nx: 54,
    ny: 36,
    r: 0.045,
    wind: { mean: 0.65, gust: 0.5, seed: 23 },
    seconds: 24,
  }),
  // The swallow tail over the Danish pavilion, CNAM-II-74.
  swallow: roped({
    long: 2.7,
    hoist: 1.35,
    fork: 0.34,
    nx: 60,
    ny: 30,
    r: 0.04,
    wind: { mean: 0.8, gust: 0.55, seed: 8 },
    seconds: 24,
  }),
  // Small pointed flags that stand out on roofs and boats, A45530, A73765X.
  pennon: roped({
    long: 1.5,
    hoist: 1,
    tip: 0.12,
    nx: 42,
    ny: 26,
    r: 0.025,
    wind: { mean: 0.85, gust: 0.55, seed: 31 },
    seconds: 20,
  }),
  // The little flags on the halyards of the main gate, A47920.
  bunt: roped({
    long: 0.55,
    hoist: 0.42,
    tip: 0.05,
    nx: 14,
    ny: 10,
    r: 0.005,
    wind: { mean: 0.6, gust: 0.85, seed: 44 },
    seconds: 20,
  }),
  // Cloths that hang from a cross bar and narrow downwards, on the masts of the
  // A large ordinary flag in still air. It falls together along the pole, so that
  // the cloth next to the pole covers the rest, A47136S and A45411S.
  limp: roped({
    long: 3.9,
    hoist: 2.6,
    nx: 78,
    ny: 52,
    r: 0.05,
    wind: { mean: 0.2, gust: 0.3, seed: 37 },
    seconds: 24,
  }),
  // A narrow cloth on a short arm to one side of the pole, A45566S.
  strip: {
    nx: 76,
    ny: 20,
    rest: (u, v) => [u * 5.1, -0.07 - v * 0.68],
    // Gathered on the arm, so that it falls in upright folds.
    start: (u, v) => [
      0.02 + 0.04 * Math.sin(17 * v + 0.6 * u) + 0.02 * Math.sin(5 * u + 7 * v),
      -5.1 * u,
      -0.07 - v * 0.52,
    ],
    held: (i) => i === 0,
    pole: { r: 0.055 },
    stiff: 0.0012,
    bias: 0.002,
    wind: { mean: 0.2, gust: 0.45, seed: 29 },
    seconds: 24,
  },
}
