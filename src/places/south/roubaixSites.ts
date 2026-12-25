// Roubaix-Tourcoing by De Feure, Coulomb and Lacourrège, in metres. A46200,
// A46211S and plate LII of the official report were fitted together (median 3
// to 4 px at 2000 px). The air photograph of May 1925 sets the
// size, and with A45557S the place. That and A45594S, whose cameras follow the porch, show the walk
// before the French gallery 0.55 m wider than it was, so both pavilions stand that much
// farther west since.
export const roubaix = {
  x: 23.05,
  z: 351.8,
  half: 8.22,
  cut: 2.94,
  // Heights: striped band, wall head, foot and head of the lantern.
  band: [2.478, 3.216],
  wall: 4.853,
  lantern: { half: 5.75, cut: 1.5, foot: 5.48, head: 8.55 },
  // Stepped gable: half the top stone, one step across and up, heads.
  gable: { top: 0.592, step: 0.548, rise: 0.649, first: 8.131, head: 8.989 },
  door: 1.55,
  sign: [2.06, 3.225, 4.4],
} as const

// The Martel brothers' concrete trees, on the lawns to the north.
export const trees: [number, number][] = [
  [29.85, 330.2],
  [29.85, 338.6],
  [16.65, 330.2],
  [16.55, 338.6],
]
