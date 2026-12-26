// Measurements of Monaco and its garden, shared by the model and the walls that
// stop a visitor. Solved from A46149 in the frame of the pavilion, see monaco.ts.
export const flank = {
  // Outer face of the side walls, the back of the tall hall and its flat eave.
  face: 5.96,
  back: -7.5,
  // `side` is half its width at the river end, `corner` at the avenue.
  eave: { y: 7.47, side: 7.1, corner: 6.12, front: 1.2, back: -8.1 },
  // The low wing at the rear, as wide as the hall.
  wing: { face: 5.98, front: -7.5, back: -9.72, top: 3.9 },
}
// The opening of the roof under its three gabled lights.
export const roofLight = { half: 5.2, near: -0.7, far: -6.2 }
export const basin = { x0: -14, x1: -11.15, z0: 0.72, z1: 3.77, notch: 0.42 }
export const lamp = { x: -6.44, z: 3.53 }
export const monacoPool = { ...basin, y: 0.03 }

// Solid parts on foot, in the same frame.
export function monacoHit(x: number, z: number, pad: number) {
  const box = (x0: number, x1: number, z0: number, z1: number) =>
    x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad
  const { wing, back } = flank
  return (
    box(-6.3, 6.3, back, 0.1) ||
    box(-6.1, -5.65, 0, 0.45) ||
    box(5.65, 6.1, 0, 0.45) ||
    box(-wing.face, wing.face, wing.back, wing.front) ||
    box(-6.45, 6.45, 0, 2.05) ||
    box(-8.3, -5.9, -9.9, -1.7) ||
    box(-7.5, -5.9, -1.7, 1) ||
    box(basin.x0 - 0.24, basin.x1 + 0.24, basin.z0 - 0.24, basin.z1 + 0.24) ||
    Math.hypot(x - lamp.x, z - lamp.z) < 0.5 + pad
  )
}
