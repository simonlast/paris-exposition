/** The ground that a part of the stored light covers: from x and z to x and z. */
export type Around = [x: number, z: number, toX: number, toZ: number]

/** How far a place is from that ground. */
export const farFrom = ([x, z, toX, toZ]: Around, at: { x: number; z: number }) =>
  Math.hypot(Math.max(x - at.x, 0, at.x - toX), Math.max(z - at.z, 0, at.z - toZ))

/**
 * A view needs the light of all that is closer than so many metres. Farther off nobody tells it from
 * the light with half as many points, and nobody looks into a room.
 */
export const litAround = 60
