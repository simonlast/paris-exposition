// Height of the paving in the court between Lambert's garden and Place Clichy.
// It lies 16 cm lower than the avenue. A45499S and A45590, each solved with the
// height of the court left free, give 16 to 22 and 9 to 16 cm.
const ease = (from: number, to: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const low = -0.16
export const clichyFloor = (x: number, z: number) =>
  x < 22 || x > 56 || z < 143 || z > 218 ? 0 : low * ease(22, 36, x) * ease(143, 160, z) * ease(218, 210, z)
