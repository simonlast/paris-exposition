import {
  bush,
  conifer,
  cone,
  grassGround,
  grassPlot,
  hedge,
  petals,
  shorn,
  soil,
  sow,
  trodden,
  turfed,
} from '../plants/gardens.ts'
import { inset, roseField } from '../plants/flowerBeds.ts'
import { box, group } from '../kit/kit.ts'
import { avenueLamp, tallLamp } from '../places/honour/street.ts'
import {
  across,
  boxFence,
  cornerLawn,
  farLamps,
  farMasts,
  lamps,
  northLawn,
  rings,
  roseLawn,
  roseMiddle,
  shrubbery,
  sideLawn,
  smallLamps,
  standards,
  westLawn,
  wingBed,
  type Spot,
} from './plazaPlan.ts'

// Planting and lamps of the avenue behind the Porte d'honneur. The outlines and
// where they come from are in plazaPlan.ts.
const wave = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
const turf = 0.07
const flat = () => turf
// White bedding plants, close enough to read as a band from the avenue.
function ribbon(line: Spot[], seed: number) {
  const at: [number, number, number, number, number][] = []
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1],
      [c, d] = line[i]
    const long = Math.hypot(c - a, d - b)
    const [u, v] = [(c - a) / long, (d - b) / long]
    const n = Math.round(long / 0.19)
    for (let k = 0; k < n; k++)
      for (const side of [-0.13, 0.13]) {
        const q = seed + i * 53 + k * 7.3 + side * 11
        const t = ((k + 0.5 + 0.5 * (wave(q) - 0.5)) / n) * long,
          o = side + 0.12 * (wave(q + 3) - 0.5)
        at.push([
          a + u * t - v * o,
          turf,
          b + v * t + u * o,
          0.62 + 0.25 * wave(q + 5),
          petals.white[Math.floor(4 * wave(q + 8))],
        ])
      }
  }
  sow('daisy', at)
}
// Evergreens and rhododendrons grown into one bank, low at the front and up to
// the sills behind.
function bank(line: Spot[], seed: number) {
  const inside = (x: number, z: number) => {
    let odd = false
    line.forEach(([a, b], i) => {
      const [c, d] = line[(i + 1) % line.length]
      if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) odd = !odd
    })
    return odd
  }
  const front = (z: number) => (z > -232.7 ? 34.8 : 37.7)
  const plants: { x: number; z: number }[] = []
  let i = 0
  for (let z = -253.9; z < -206.4; z += 1.32)
    // The clipped box stands before the shrubs at the end by the gate.
    for (let k = z > -224 ? (z > -216 ? 2 : 1) : 0; k < 7; k++) {
      const q = seed + ++i * 3.7
      const x = front(z) + 0.75 + k * 1.45 + 0.6 * (wave(q) - 0.5),
        pz = z + 0.7 * (wave(q + 1) - 0.5) + (k % 2) * 0.6
      if (!inside(x, pz) || !inside(x - 0.4, pz)) continue
      plants.push({ x, z: pz })
      const deep = x - front(z)
      if (deep > 2 && wave(q + 2) > 0.52)
        conifer(x, pz, 0.8 + 0.5 * wave(q + 3), 2.6 + 2.6 * wave(q + 4))
      else bush(x, pz, 0.85 + 0.35 * wave(q + 5), (deep < 1.6 ? 0.95 : 1.5) + 0.7 * wave(q + 6))
    }
  soil(plants, 0.9)
}

// The rose bed beside the avenue, or its mirror image across it. The air photograph shows
// the same outline and white line on both sides; the roses of the western one are inferred.
export function rosePlot(west = false) {
  const turn = west ? across : (line: Spot[]) => line
  const edge = trodden(turn(roseLawn))
  const bed = inset(turn(roseLawn), 0.65)
  grassGround('rose-lawn-' + west, edge, flat)
  turfed(edge, flat, { bare: [bed] })
  // The spade left the lawn in the middle standing over the soil.
  grassPlot('rose-middle-' + west, turn(roseMiddle), () => turf + 0.05)
  roseField(bed, turn(roseMiddle), turn(standards), turf + 0.004, west ? 41 : 17)
}

// Lawns, beds and lamps from the palaces to the Champs-Élysées.
function endOfAvenue() {
  grassPlot('avenue-corner-lawn', cornerLawn, flat)
  grassPlot('avenue-side-lawn', sideLawn, flat)
  grassPlot('avenue-west-lawn', westLawn, flat)
  for (const [i, { at, r }] of rings.entries()) {
    const [x, z] = at
    const line = Array.from({ length: 41 }, (_, k): Spot => {
      const a = (k * Math.PI) / 20
      return [x + r * Math.cos(a), z + r * Math.sin(a)]
    })
    ribbon(line, 211 + 97 * i)
  }
  // One small plant marks the middle of the eastern ring.
  bush(rings[0].at[0] + 0.6, rings[0].at[1] - 0.4, 0.35, 0.6)
  const low: [number, number, number, number, number][] = []
  const [wx, wz] = rings[1].at
  for (let u = -3.5; u <= 3.5; u += 0.34)
    for (let v = -3.5; v <= 3.5; v += 0.34) {
      const q = 5 * u + 31 * v
      if (Math.hypot(u, v) < 3.5)
        low.push([
          wx + u + 0.2 * (wave(q) - 0.5),
          turf,
          wz + v + 0.2 * (wave(q + 1) - 0.5),
          0.5 + 0.2 * wave(q + 2),
          petals.white[Math.floor(4 * wave(q + 3))],
        ])
    }
  sow('daisy', low)
  const shrubs: { x: number; z: number }[] = []
  for (let x = 14.9; x < 27.6; x += 1.35)
    for (let k = 0; k < 3; k++) {
      const q = 7 * x + 17 * k
      const at = { x: x + 0.7 * (wave(q) - 0.5), z: -342.5 - 1.5 * k + 0.7 * (wave(q + 1) - 0.5) }
      shrubs.push(at)
      bush(at.x, at.z, 0.9 + 0.35 * wave(q + 2), 1.3 + 0.9 * wave(q + 3))
    }
  for (let k = 0; k < 7; k++) {
    const at = { x: 26 + 2.4 * (wave(k + 61) - 0.5), z: -360.6 + 2.4 * (wave(k + 71) - 0.5) }
    shrubs.push(at)
    bush(at.x, at.z, 0.9 + 0.3 * wave(k), 1.4 + 0.8 * wave(k + 81))
  }
  soil(shrubs, 0.9)
  for (const [i, [x, z]] of farMasts.entries()) tallLamp(x, z, 0, 90 + 4 * (i - 1))
  for (const [x, z] of farLamps) avenueLamp(x, z)
}

// Box cut into turned shapes behind a wooden fence, at the end of the shrubbery by the gate. CCA
// 361426 shows four, a clipped block and loose low shrubs. They are placed on a row beside the
// fence, about half a metre sure. South of -218 the fence is out of the picture and runs on
// plainly to the shrubs.
function clippedBox() {
  // A cone under a cap with a finial, one under a dish, one under a pointed cap, one under a ball.
  const cut = (x: number, y: number, z: number, line: [number, number][]) =>
    shorn(x, y, z, line, 0.5, false, 0.32)
  cut(34.07, 0, -209.98, [
    [0.46, 0.03],
    [0.4, 0.3],
    [0.09, 1.12],
    [0.1, 1.17],
    [0.25, 1.22],
    [0.19, 1.32],
    [0.03, 1.5],
  ])
  cut(34.07, 1.47, -209.98, [
    [0.015, 0],
    [0.02, 0.05],
    [0.07, 0.09],
    [0.06, 0.15],
    [0.01, 0.19],
  ])
  cut(34.18, 0, -210.8, [
    [0.36, 0.03],
    [0.32, 0.25],
    [0.07, 1.02],
    [0.025, 1.04],
    [0.03, 1.14],
    [0.18, 1.21],
    [0.3, 1.34],
    [0.03, 1.36],
  ])
  cut(34.33, 0, -211.9, [
    [0.42, 0.03],
    [0.37, 0.25],
    [0.07, 0.9],
    [0.08, 0.93],
    [0.21, 0.99],
    [0.17, 1.1],
    [0.02, 1.32],
  ])
  cut(34.55, 0, -213.56, [
    [0.44, 0.03],
    [0.37, 0.3],
    [0.06, 0.7],
    [0.07, 0.73],
    [0.18, 0.8],
    [0.2, 0.9],
    [0.14, 1],
    [0.02, 1.05],
  ])
  hedge(33.95, -208.2, 0.9, 0.7, 0.6)
  const low = Array.from({ length: 52 }, (_, i) => {
    const z = -209.3 - 0.19 * i
    return { x: 33.15 + 1.5 * wave(i) - 0.135 * (z + 208.9), z }
  }).filter(({ x, z }) => z < -214.3 || x < 33.75 - 0.135 * (z + 208.9) || wave(z) > 0.6)
  for (const [i, { x, z }] of low.entries()) bush(x, z, 0.42, 0.4 + 0.25 * wave(i + 5), 0, true)
  soil(low, 0.45)
  soil(
    [-209.9, -210.8, -211.9, -213.5].map((z) => ({ x: 34.3, z })),
    0.7,
  )
  const wood = 0xa19782
  for (let i = 1; i < boxFence.length; i++) {
    const [a, b] = boxFence[i - 1],
      [c, d] = boxFence[i]
    const long = Math.hypot(c - a, d - b)
    const turn = (Math.atan2(d - b, c - a) * 180) / Math.PI
    group((a + c) / 2, 0, (b + d) / 2, turn, () => {
      box(0, 0.62, 0, long + 0.08, 0.11, 0.05, wood)
      box(0, 0.38, 0, long, 0.11, 0.03, wood)
      box(0, 0.21, 0, long, 0.035, 0.03, wood)
      box(0, 0.02, 0, long, 0.07, 0.03, wood)
      const n = Math.round(long / 0.115)
      for (let k = 1; k < n; k++) box((k / n - 0.5) * long, 0.08, 0, 0.022, 0.31, 0.018, wood)
      for (const s of i === 1 ? [-0.5, 0.5] : [0.5]) box(s * long, 0, 0, 0.075, 0.63, 0.075, wood)
    })
  }
}

export function plaza() {
  endOfAvenue()
  rosePlot()
  grassPlot('petit-north-lawn', northLawn, flat)
  grassPlot('petit-wing-bed', wingBed, flat)
  // Shrubs fill the corner that faces the steps, and one stands at the far end.
  for (let i = 0; i < 26; i++) {
    const t = wave(i * 2.3 + 1)
    const x = 23.4 + 6.6 * t,
      z = -306 - 8.6 * t - 3.4 * wave(i * 4.1)
    bush(x, z, 0.9 + 0.4 * wave(i), 1.2 + 1.1 * wave(i + 9))
  }
  bush(30, -334.7, 1.3, 2.6)
  cone(29.2, -333.4, 0.8, 2.8)
  // Dark firs before the northern wing, one to every second bay, over low shrubs.
  for (const z of [-314.6, -305.8, -297.9, -288.9]) {
    conifer(42, z, 1.15, 4.4)
    for (let i = 0; i < 5; i++)
      bush(42.2 - 0.9 * wave(z + i), z + 1.6 + i * 1.35, 0.9, 0.9 + 0.5 * wave(z - i))
  }
  bank(shrubbery, 5)
  clippedBox()
  // A narrow dark conifer, leafy to the ground, in the bed by the avenue. The photograph from the
  // steps of the Petit Palais gives its foot and its width (pc-esplanade-gate). Its top is lost
  // before the cedar behind.
  conifer(24.3, -223.1, 0.7, 4.4, -0.22)
  for (const [i, [x, z]] of lamps.entries()) tallLamp(x, z, 0, 90 + 4 * (i - 1))
  for (const [x, z] of smallLamps) avenueLamp(x, z)
}
