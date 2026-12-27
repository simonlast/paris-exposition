// Restaurant de l'Écureuil, plot 28 (I 45 on plan II of the report). Site metres as that plate
// gives them. No photograph from the ground is known: the plan gives every wall and opening, the
// vertical photograph from the air the pale curved wall and the pale roof of the sheds. Plain data.
export const hall = { l: 90.85, r: 98.65, n: 533.5, s: 548.15 } as const
export const kitchen = { l: 98.65, r: 115.7, n: 531.3, s: 538.85 } as const
// The wall behind the round floor bends from the kitchens' front into the narrow rooms east.
export const bend = { x: 108.9, z: 543.6, r: 5.05 } as const
export const rooms = { l: 113.95, r: 115.7, s: 549.55 } as const
export const court = { l: 98.65, r: 114.1, s: 553.05, gap: [105.65, 107], side: [550.4, 551.2] } as const
// Round floors in the open court, the large one before the bend.
export const floors = [
  [108.9, 543.6, 3.85],
  [101, 541, 1.9],
  [101.1, 545.9, 1.9],
  [101.1, 550.6, 1.9],
  [106.3, 550.6, 1.9],
  [111.45, 550.4, 1.9],
] as const
export const sheds = [
  { l: 117.5, r: 118.9, n: 531.2, s: 541.95 },
  { l: 117.6, r: 119.05, n: 545, s: 551.6 },
] as const
export const wallTop = 0.95

export function ecureuilHit(x: number, z: number, pad: number) {
  const on = (l: number, r: number, n: number, s: number) =>
    x > l - pad && x < r + pad && z > n - pad && z < s + pad
  if (on(hall.l, hall.r, hall.n, hall.s) || on(kitchen.l, kitchen.r, kitchen.n, kitchen.s)) return true
  if (on(rooms.l, rooms.r, kitchen.s, rooms.s) || sheds.some((s) => on(s.l, s.r, s.n, s.s))) return true
  // Between the bend and the rooms.
  if (
    x > bend.x &&
    z < bend.z &&
    x < rooms.r &&
    z > kitchen.s &&
    Math.hypot(x - bend.x, z - bend.z) > bend.r - pad
  )
    return true
  const t = 0.12
  return (
    on(court.l - t, court.l + t, hall.s, court.s) ||
    on(court.r - t, court.r + t, rooms.s, court.side[0]) ||
    on(court.r - t, court.r + t, court.side[1], court.s) ||
    on(court.l - t, court.gap[0], court.s - t, court.s + t) ||
    on(court.gap[1], court.r + t, court.s - t, court.s + t)
  )
}
// The trees of the open court stay, those that would stand in a wall or a room do not.
export const inEcureuil = (x: number, z: number) =>
  x > 90 && x < 120 && z > 530.5 && z < 553.6 && !ecureuilHit(x, z, 0.35)
