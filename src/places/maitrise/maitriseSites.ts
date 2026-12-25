// Cadé, La Construction moderne, 6 Sept 1925, 580–583. The west
// entrance is on -X. North and south returns are mirrored in Z.
export const glassX = -5.72,
  wide = 2.58,
  foyer = 2.82,
  porch = 0.83
// The open lobby behind each side porch, measured from the parapet line.
export const vestibule = { half: 1.06, sill: 1.16, head: 3.46, back: -3.9 }
export const mainFlight = [
  { x: -10.306, n: 9, tread: 0.27, y: 0, dy: 1.49 / 9 },
  { x: -7.876, n: 8, tread: 0.2695, y: 1.49, dy: 1.33 / 8 },
]
export const sideCentre = 6.386,
  sideToe = 1,
  sideRun = 0.321
export function maitriseHit(x: number, z: number, pad = 0.32) {
  const v = Math.abs(z)
  if (x > 10.53 + pad || v > 10.24 + pad || x < -10.47 - pad) return false
  if (x < glassX && v < wide - pad) return x > glassX - 0.18 - pad
  if (x < -10.28 - pad) return false
  if (x < 0) {
    const u = (v + x) / Math.SQRT2,
      d = (v - x - 2 * sideCentre) / Math.SQRT2
    // A walking lane ascends the broad side steps and enters the lobby.
    if (d > sideToe + pad) return false
    if (Math.abs(u) < vestibule.half - pad && d > vestibule.back + pad) return false
    if (Math.abs(u) < 2.035 - pad && d > -1.305 + pad) return false
  }
  return x + v < 14.15 + 1.42 * pad
}
export function maitriseHeight(x: number, z: number) {
  const v = Math.abs(z)
  if (x >= -2.8 || x < -10.6 || v > 10.4) return 0
  if (v < wide && x < glassX) {
    let h = 0
    for (const f of mainFlight) h += Math.max(0, Math.min(f.n, 0.5 + (x - f.x) / f.tread)) * f.dy
    return h
  }
  if (Math.abs(v + x) < 3.47) {
    const d = (v - x - 2 * sideCentre) / Math.SQRT2
    if (d < -1.377 && Math.abs(v + x) < 2.35)
      return d < -1.878 ? vestibule.sill : (porch + vestibule.sill) / 2
    if (d > -1.5) return (porch / 5) * Math.min(5, Math.max(0, (sideToe - d) / sideRun + 0.5))
  }
  return 0
}
