// Roubaix-Tourcoing by De Feure, Coulomb and Lacourrège, in metres. A46200,
// A46211S and plate LII of the official report were fitted together (median 3
// to 4 px at 2000 px). The air photograph of May 1925 sets the
// size, and with A45557S the place.
export const roubaix = {
  x: 23.6,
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
  [30.4, 330.2],
  [30.4, 338.6],
  [17.2, 330.2],
  [17.1, 338.6],
]
