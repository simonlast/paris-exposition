// The court between the eastern Lambert garden and Place Clichy lay lower than the
// avenue. The wall under the shop windows stands 0.98 to 1.06 m above it (A45499S,
// A45590), and in A46194S it lies 12 cm below the walk round the garden. It falls away
// along the two paths that lead in from the avenue.
export const clichyCourt = { west: 22, east: 46, north: 143, south: 218 } as const
export const clichyDeep = 0.18
// Level from here on.
const inner = { west: 36, north: 160, south: 210 } as const
// The garden chairs of Pomone stand on the old level up to here.
const from = 144

const ease = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Height of the paving in metres, 0 outside the court.
export function clichyFloor(x: number, z: number) {
  const { west, east, south } = clichyCourt
  if (x <= west || x > east || z <= from || z >= south) return 0
  return (
    -clichyDeep *
    ease(west, inner.west, x) *
    ease(from, inner.north, z) *
    (1 - ease(inner.south, south, z))
  )
}
const f = (n: number) => n.toFixed(2)
export const clichyFloorGLSL = `
float clichyFloor(vec2 p){
  if(p.x>${f(clichyCourt.east)}) return 0.;
  return -${f(clichyDeep)}*smoothstep(${f(clichyCourt.west)},${f(inner.west)},p.x)
    *smoothstep(${f(from)},${f(inner.north)},p.y)*(1.-smoothstep(${f(inner.south)},${f(clichyCourt.south)},p.y));
}`
