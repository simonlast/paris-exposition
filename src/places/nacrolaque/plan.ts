// The kiosk of the Nacrolaque Jean Paisseau, by Pierre Patout. Plain data, no three.js.
// Place, octagon and disc come from R. 54 on plan VII of the official report. Heights were
// solved from the ministry's photograph 00159555, taken from the west with the Élégance behind:
// the disc of the plan, 8.4 m across, gives its scale. The name faces the south-west there,
// 25 degrees off the wall behind, while the plan draws the octagon square to it.
// The origin is the middle on the ground, x to the east and z to the south.
export const nacrolaque = { x: 37.2, z: -173.3, bearing: -26.5 } as const
export const disc = { r: 4.2, top: 0.11 } as const
// Half the distance between two opposite sides, foot and top.
export const plinth = [
  { apothem: 2.52, foot: 0.11, top: 0.2 },
  { apothem: 2.32, foot: 0.2, top: 0.44 },
] as const
export const cabin = {
  apothem: 2.2,
  foot: 0.44,
  top: 2.72,
  window: { half: 0.79, foot: 0.5, top: 2.58 },
} as const
// Two rings of eight ovals like scales, the upper one further out. Half width, foot and top.
export const scales = [
  { apothem: 2.75, half: 1.13, foot: 2.3, top: 5.15 },
  { apothem: 3.32, half: 1.365, foot: 3.8, top: 7.15 },
] as const
export const core = { apothem: 2.02, top: 5.35 } as const
// The old tree that the kiosk was built round.
export const trunk = { sleeve: 0.52 } as const

export const nacrolaqueHeight = (x: number, z: number) => (Math.hypot(x, z) < disc.r ? disc.top : 0)
export const nacrolaqueHit = (x: number, z: number, pad: number) =>
  Math.hypot(x, z) < plinth[0].apothem * 1.05 + pad
