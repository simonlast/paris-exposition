import type { Move, Solid } from './solid.ts'

// Plot 45. A postcard of the summer (NGV 80193) shows the pavilion with the
// lion of the bridge and the Tunisian minarets behind it. Its camera and the
// building were solved together with the air photograph of 24 May 1925: every
// corner falls within 3 pixels of the 1280 of the scan. World metres.
export const front = { x: -14.65, z: 138.02 }
// In the frame of the front: x along it to the north, z toward the avenue.
export const form = {
  wall: 5.7,
  // Four corner piers, each a square with a plain head over a fluted body.
  pier: { inner: 4.95, outer: 7.03, near: 0.17, far: -1.66, top: 6.14, head: 4.48 },
  // The two ends stand back from the piers. The back mirrors the front.
  wing: { end: 8.28, near: -1.61, far: -8.89 },
  back: -10.5,
  dome: { z: -5.85, radius: 2.45, top: 8.88 },
  // Porch: a sunk panel, and an opening within it.
  panel: { half: 3.84, top: 4.2, sunk: 0.22 },
  porch: { half: 3.4, top: 3.39, deep: 0.97, floor: 0.43 },
  walk: 0.12,
}
export const moves: Record<string, Move> = {
  '45': { x: -19.93, z: front.z, w: 10.5, d: 16.66, h: 5.7 },
}
const u = front.x + 19.93
export const solids: Record<string, Solid[]> = {
  '45': [
    { x: u + form.back / 2 - 0.45, z: 0, w: -form.back - 0.95, d: 9.9 },
    ...[-1, 1].flatMap((s): Solid[] => [
      { x: u + form.back / 2, z: s * 5.95, w: -form.back + 0.3, d: 2.2 },
      { x: u - 5.25, z: s * 7.6, w: 7.28, d: 1.46 },
      { x: u - 0.45, z: s * 4.3, w: 0.95, d: 1.8 },
    ]),
  ],
}
