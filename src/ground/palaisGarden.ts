import type { Planting } from '../plants/foliage.ts'
import { bush, conifer, globe, sheet, sward, turfed } from '../plants/gardens.ts'
import { avenueLamp, tallLamp } from '../places/honour/street.ts'
import { beam, drum, relief } from '../kit/kit.ts'
import { parkBench } from '../kit/furniture/seating.ts'
import { rosePlot } from './plaza.ts'

// The ground between the Grand Palais and the western kerb of the avenue, as
// A-144_0025 shows it in June 1925. Its camera reads the ground here to about
// two metres, and what stands east of the road mirrors it. The kerbs are in
// ground/layout.ts.
// Shrubs at the foot of the walls are from Guérinet's plates 52 and 53 and from
// Yvon's postcard of about 1930, which agree on them.
type Line = [x: number, z: number][]
const middle = -270.3
const lift = 0

const lawns: Record<string, Line> = {
  north: [
    [-13.8, -308.5],
    [-15.8, -308.5],
    [-15.8, -306.6],
    [-24, -306.6],
    [-26, -309.4],
    [-29.4, -313.6],
    [-29.4, -330],
    [-27.4, -336.4],
    [-13.8, -336.4],
  ],
  // A strip along each colonnade for the shrubs.
  'south wall': [
    [-43.6, -204],
    [-39.4, -204],
    [-39.4, -231],
    [-41, -233.6],
    [-43.6, -233.6],
  ],
  'north wall': [
    [-43.6, -307],
    [-41, -307],
    [-39.4, -309.6],
    [-39.4, -358],
    [-43.6, -358],
  ],
}
const mix = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// Low hoops of iron that guard the grass (plates 51 and 53).
function hoops(line: Line, close = true) {
  for (let i = close ? 0 : 1; i < line.length; i++) {
    const a = line.at(i - 1)!,
      b = line[i],
      n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.42))
    for (let k = 0; k < n; k++) {
      const p = mix(a, b, k / n),
        q = mix(a, b, (k + 1.35) / n),
        m = mix(p, q, 0.5)
      const iron = 0x2b302a
      beam(p[0], lift, p[1], p[0], lift + 0.24, p[1], 0.016, 0.016, iron)
      beam(q[0], lift, q[1], q[0], lift + 0.24, q[1], 0.016, 0.016, iron)
      beam(p[0], lift + 0.24, p[1], m[0], lift + 0.36, m[1], 0.016, 0.016, iron)
      beam(m[0], lift + 0.36, m[1], q[0], lift + 0.24, q[1], 0.016, 0.016, iron)
    }
  }
}

export function palaisGarden() {
  // The southern lawn mirrors the one before the Petit Palais.
  rosePlot(true)
  for (const [name, line] of Object.entries(lawns)) {
    const y = () => lift + 0.05
    sward('palais ' + name, () => sheet(line, y, 6))
    turfed(line, y)
    if (!name.includes('wall')) hoops(line)
  }

  // Clipped shrubs, one below each cellar window, none before the figures.
  for (const s of [-1, 1])
    for (let k = 1; k < 13; k++) {
      if (k % 4 === 0) continue
      const z = middle + s * (90.2 - 3.992 * (12.5 - k)),
        w = 2 + 0.5 * Math.abs(Math.sin(k * 7.3 + s))
      if (z > -205) continue
      drum(-41.6, lift, z, 0.07, 0.7, 0x4a3f30, 7)
      globe(-41.6, z, w, w * 0.92, lift + 0.25)
    }
  // Loose planting closes the ends, and two firs stand by the northern corner.
  for (const [x, z, r, h] of [
    [-41.4, -206.5, 0.9, 1.5],
    [-40.6, -209, 0.7, 1.1],
    [-41.5, -356, 1, 1.7],
    [-40.4, -353, 0.8, 1.2],
  ])
    bush(x, z, r, h, lift)
  conifer(-37.6, -349, 1.7, 7.4, lift)
  conifer(-34, -352.6, 1.4, 5.8, lift)

  for (const z of [-246.6, -291.8]) tallLamp(-10.6, z, lift, 4)
  // By symmetry with the lamp east of the road (A-144_0025).
  for (const z of [-222.4, -318, -340]) avenueLamp(-11, z)
  for (const [x, z, turn] of [
    [-13.9, -316, 90],
    [-13.9, -329, 90],
    [-13.9, -337.5, 90],
  ])
    relief('life-park-bench', parkBench, x + 0.2, lift, z, 1, 1, 1, 0xffffff, turn - 180)
}

// Chestnuts by the northern end of the colonnade. Their crowns and shadows are
// in the air photograph. None stood before the rest of the front.
export const palaisClearing = (x: number, z: number) => x > -44 && x < -8 && z < -205 && z > -376
export const palaisTrees = (): Planting[] =>
  [
    [-16.2, -338.6, 11.5, 0.4],
    [-20.4, -349.5, 12.6, 2.1],
    [-25.5, -368.5, 13.4, 3.7],
    [-34.8, -362, 12.2, 5],
    [-15.6, -209.6, 10.5, 1.4],
    // A46137S sees the colonnade over this one, and only a few twigs of it.
    [-16.4, -199.5, 5.6, 3.1],
  ].map(([x, z, height, angle]) => ({ x, z, height, angle, width: 1.02 }))
