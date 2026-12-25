// Obstacles in metres from the site centre, x east and z south. Turn in radians.
export type Solid =
  { x: number; z: number; w: number; d: number; turn?: number } | { x: number; z: number; r: number }
export type Move = Partial<{ x: number; z: number; w: number; d: number; h: number; rot: number }>
