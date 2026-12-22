// Armando Brasini's dimensioned plan and rear elevation at 1:50 (Politecnico
// di Torino, MC.176) give the widths and depths. Heights are measured on
// A47919S, which faces the front almost squarely. See research/atlas/italy.md.
// Local x runs north along the front, y up, z out towards the avenue. The
// front piers stand in the plane z = 0.
export const bearing = -95.71
export const front = { x: -27.37, z: -126.6 }
export const hall = {
  // The front and the attic above it share one width. The lower storeys step
  // out behind the front to the wider shoulders.
  half: 8.2,
  shoulder: 9.07,
  setback: 0.7,
  back: -12.45,
  // Brick recess between the piers and the central bay.
  recess: 6.31,
  bay: 2.02,
}
export const wing = { half: 6, porch: 6.4, joint: -34.65, back: -39.6, windows: [-18.2, -28] }
export const column = { x: 2.475, z: 0.1, foot: 0.545, neck: 0.49 }
// Height of each horizontal, metres above the pavement.
export const level = {
  footing: 1.43,
  torus: 1.67,
  cyma: 2.46,
  band: 2.83,
  dado: 3.62,
  base: 3.93,
  frieze: 7.42,
  string: 7.95,
  fillet: 13.05,
  middle: 13.8,
  middleLip: 14.42,
  meander: 16.35,
  egg: 16.58,
  lip: 17.12,
  attic: 18.7,
  coping: 19.37,
  crown: 19.8,
  eave: 20.08,
  ridge: 22.45,
}
export const steps = { count: 5, rise: 0.15, tread: 0.37, landing: 1.26, half: 3.25, spread: 0.3 }
// The two upper steps run on along the front as a ledge. A low kerb below it
// carries the café chairs. Read from the foot of A47919S and A45523S.
export const ledge = 7.05
export const platform = { half: 7.75, depth: 2.42, rise: 0.15 }
// Lion heads on gilded squares, x along the front in A47919S. The flank heads,
// a pair near the corners and one between, follow La Construction moderne's
// corner plate (1 November 1925), which shows the front half of the south flank.
export const lions = {
  size: 0.5,
  y: 19.08,
  front: [-7.85, -6.5, -2.74, 2.74, 6.5, 7.85],
  flank: [-5.87, 0, 5.87],
}
