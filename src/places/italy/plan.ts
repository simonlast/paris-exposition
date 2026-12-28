// Armando Brasini's dimensioned plan and rear elevation at 1:50 (Politecnico
// di Torino, MC.176) give the widths and depths. Heights are measured on
// A47919S, which faces the front almost squarely. See research/atlas/italy.md.
// Local x runs north along the front, y up, z out towards the avenue. The
// front piers stand in the plane z = 0.
export const bearing = -95.71
export const front = { x: -26.67, z: -122.7 }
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
  attic: 18.97,
  coping: 19.49,
  crown: 19.8,
  eave: 20.19,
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
  size: 0.44,
  tall: 0.42,
  y: 19.185,
  out: 0.09,
  front: [-7.94, -6.38, -2.71, 2.71, 6.38, 7.94],
  flank: [-5.87, 0, 5.87],
}

// The great entrance hall inside the front block. Plan from MC.176, heights
// above its floor solved from A47910 and La Construction moderne plate 18.
export const vestibule = {
  floor: 0.75,
  back: -11.43,
  front: -1.8,
  half: 7.5,
  length: 9.63,
  greca: 3.84,
  sill: 2.08,
  // Top of the painted frieze at the sides and over the middle.
  low: 6.16,
  high: { half: 3.64, top: 7.23 },
  axis: { inner: 2.87, outer: 6.27, arch: 4.57, out: 0.33 },
  apse: { r: 2.06, rise: 1.89 },
  arch: { r: 1.02, spring: 2.07 },
  vault: { r: 7.69, y: 3.74 },
  side: { half: 3.36, spring: 6.3, rise: 3.3, deep: 0.75 },
  light: { r: 1.8, spring: 4.85, sill: 0.34 },
  // The pool of sun on the steps in A47910 asks for a wide light, but the glass
  // stays hidden behind the brick there.
  glass: { half: 0.8, sill: 1.55, spring: 4.95 },
  clere: { half: 0.7, sill: 7.69, head: 9.6, pitch: 2.46 },
  dado: { out: 0.4 },
  dais: [
    { top: 0.17, half: 2.2, out: 1.55, round: 0.4 },
    { top: 0.36, half: 1.98, out: 0.85, round: 0.07 },
  ],
  bowl: { a: 1.15, b: 0.97, z: -11.6 },
  door: { half: 1.06, top: 4.27, back: -0.42 },
  // Place and turn of each chair along the walls.
  chairs: [
    [-6.62, -8.6, 100],
    [-6.35, -10.65, 60],
    [6.62, -8.6, -100],
    [6.62, -4.6, -80],
  ],
}

// Where a visitor can stand indoors, in the frame of the pavilion.
export function hallOpen(x: number, z: number, pad: number) {
  const { back, front, door, dado, half, dais, chairs } = vestibule
  const side = Math.abs(x)
  if (z > front - 0.3 - pad) {
    if (side < 2.4) return side < door.half - pad && z < 1.4
    // The photographer of A47910 stood back against the wall by the door.
    return z < front + 0.05 && side > 5.6 && side < 6.2
  }
  // Column bases and the marble blocks at both ends close the room.
  if (z < back + 0.95 + pad || side > half - dado.out - pad) return false
  if (side < dais[0].half + dais[0].round + pad && z < back + dais[0].out + pad) return false
  return !chairs.some(([u, v]) => Math.hypot(x - u, z - v) < 0.3 + Math.min(pad, 0.25))
}
// The way in from the avenue, for whoever is sent there by a click.
export const hallWay = [
  [0, 5],
  [0, 1.2],
  [0, -3.4],
  [0, -6.2],
  [4.6, -6.6],
].map(([x, z]) => {
  const a = (bearing * Math.PI) / 180
  return {
    x: front.x + x * Math.cos(a) - z * Math.sin(a),
    z: front.z + x * Math.sin(a) + z * Math.cos(a),
  }
})
// The two statues in niches beside the inscription. x is the middle of each
// niche, foot the height of the block under the figure above the sill.
export const nicheStatue = { x: 1.39, sill: 10.12, foot: 0.16, z: 0.08 }
