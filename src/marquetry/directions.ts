// Directions over the upper half, as a square of so many along each edge.

type Way = { r: number[]; u: number[]; d: number[] }
const unit = (v: number[]) => {
  const l = Math.hypot(...v)
  return v.map((x) => x / l)
}
// Right, up and towards the eye for a direction.
export function wayOf(towards: number[]): Way {
  const d = unit(towards)
  const r = d[1] > 0.9999 ? [0, 0, 1] : unit([d[2], 0, -d[0]])
  return { r, u: [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]], d }
}
// The directions fill a square: straight down in its middle, level along its edge.
export function directionOf(i: number, j: number, side: number) {
  const a = (2 * i) / (side - 1) - 1
  const b = (2 * j) / (side - 1) - 1
  const x = (a + b) / 2
  const z = (a - b) / 2
  return unit([x, 1 - Math.abs(x) - Math.abs(z), z])
}
