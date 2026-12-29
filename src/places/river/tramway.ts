import * as T from 'three'
import {
  beam,
  box,
  both,
  drum,
  finish,
  flagstone,
  groundBox,
  group,
  placement,
  quayBox,
  relief,
  stone,
  trim,
  within,
} from '../../kit/kit.ts'
import { mortar, parapetStone } from '../../ground/parapet.ts'
import { lcg } from '../city/haze.ts'
import { keepTiers } from '../../renderer/tiers.ts'
import { farBank } from '../../world/model.ts'
import trunks from '../../plants/northTrees.json' with { type: 'json' }
import type { Planting } from '../../plants/foliage.ts'

// The tram line on its ledge between the river and the street wall, east of
// the fair, and its ramp up to the street before the Pont de la Concorde. Rol 100133 (21 April 1925) looks along it towards the bridge, and
// its solved camera gives the distances between things here. Plan VI places
// them: rails, trees and parapet are all drawn. The
// line ran in under the terraces of the riverside pavilions. Metres along the
// bank and inland from it. The heap of rubble in the plate is left out: it
// lay there for the works.
const { start, back, street, climb, turn, inner, end, ledge } = farBank
const bed = 5.8
const tracks = [15.15, 17.45]
const gauge = 1.44
// Rails and sleepers are dulled by the pale dust of the ballast.
const steel = 0xb3afa7,
  rust = 0x7a6c5e,
  timber = 0x4a4036,
  iron = 0x3d4442,
  wire = 0x2c2b29,
  railing = 0x5b625e,
  gravel = 0x7a7368

// The ramp, in the axes of the bank: how high the ledge has climbed and how far the line has
// moved inland. A-144_0005 and D-117_0002 show it from two sides, and give these points to about
// a metre. At its head the rails lie level with the street.
type Station = [along: number, level: number, shift: number]
const ramp: Station[] = [
  [climb, ledge, 0],
  [turn, -4.17, 4],
  [340, -2.57, 4],
  [end, -0.17, 4],
]
export function rampAt(x: number) {
  const i = Math.max(
    1,
    ramp.findIndex(([a]) => a >= x),
  )
  const [a, y, d] = ramp[i - 1],
    [b, Y, D] = ramp[i]
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return { level: x > end ? 0 : y + (Y - y) * t, shift: d + (D - d) * t }
}

// The wall across the end of the ledge, with the opening the line runs into.
function mouth(x: number, toward: number, river: number) {
  const [a, b, head] = [back + 0.7, 19.5, -1.25]
  const middle = x - toward * 0.4
  quayBox(middle, -9, -(a + river) / 2, 1.46, 9.01, a - river, 0xb9a482)
  quayBox(middle, -9, -(b + street) / 2, 1.46, 9, street - b, 0xb9a482)
  quayBox(middle, head, -(a + b) / 2, 1.46, -head, b - a, 0xb9a482)
  // Ten metres of the covered way, with timber sides, then darkness.
  const deep = 10,
    x1 = x - toward * (deep / 2)
  // Its face lies 5 cm behind that of the quay wall, or the two would flicker.
  groundBox(x1, -10, -(a + river + 0.05) / 2, deep, 10, a - river - 0.05, 0xcdc8c1)
  box(x1, -9, -(a + b) / 2, deep, 9 + ledge - 0.1, b - a, gravel)
  box(x1, -0.9, -(a + b) / 2, deep, 0.89, b - a, 0x3a342d)
  for (const d of [a - 0.05, b + 0.05]) box(x1, ledge - 0.2, -d, deep, 5.6, 0.12, timber)
  for (let i = 1; i < 5; i++) {
    const at = x - toward * i * 2.1
    for (const d of [a + 0.1, b - 0.1]) box(at, ledge - 0.1, -d, 0.2, 4.7, 0.2, 0x5b4d3e)
    box(at, head - 0.05, -(a + b) / 2, 0.22, 0.28, b - a, 0x5b4d3e)
  }
  box(x - toward * (deep - 0.05), ledge - 0.2, -(a + b) / 2, 0.1, 5.6, b - a, 0x0d0c0a)
}

// Broken stone on four sleepers' length of gravel, heaped level with the
// sleepers and here and there over them, as in the foreground of the plate.
// The bed is only seen from the quays above, so the undersides are left out.
const pitch = 0.76
const heap = 4 * pitch
const middle = back + 0.5 + bed / 2
type Stone = {
  x: number
  z: number
  r: number
  turn: number
  lie: number
  tall: number
  lean: number[]
  cut: number[]
  tone: number
  warm: number
}
function stones() {
  const random = lcg(1925)
  const wide = bed - 0.42
  const list: Stone[] = []
  for (let k = 0; k < 8200; k++) {
    const x = (random() - 0.5) * heap,
      z = (random() - 0.5) * wide,
      r = 0.019 + 0.022 * random() ** 1.6,
      spare = random()
    // The middle of the patch lies on a sleeper.
    const along = Math.abs(x / pitch - Math.round(x / pitch)) * pitch
    const depth = middle - z
    const across = Math.min(...tracks.map((d) => Math.abs(depth - d)))
    if (Math.abs(across - gauge / 2) < 0.09) continue
    const sleeper = along < 0.12 && across < 1.24
    // More of them lie on the ends of the sleepers than between the rails.
    if (sleeper && spare > 0.05 + 0.3 * Math.max(0, 1 - Math.abs(across - 1.15) / 0.3)) continue
    list.push({
      x,
      z,
      r,
      turn: random() * 6.28,
      lie: sleeper ? 0.082 : 0.012 * Math.sin(x * 8.26 + z * 2.3) * Math.sin(z * 3.1) + 0.03 * random(),
      tall: r * (0.6 + 0.6 * random()),
      lean: [(random() - 0.5) * 1.1, (random() - 0.5) * 1.1],
      cut: Array.from({ length: 12 }, random),
      tone: 0.7 + 0.3 * random(),
      warm: 0.9 + 0.1 * random(),
    })
  }
  return list
}
// Every stone has four broken flanks and a tilted top. Far off, a share of them
// stands for all, broader but no taller, so that the bed keeps its tone.
function gravelBed(list: Stone[], share: number, broad: number) {
  const position: number[] = [],
    normal: number[] = [],
    colour: number[] = [],
    index: number[] = []
  for (const { x, z, r, turn, lie, tall, lean, cut, tone, warm } of list.slice(0, share * list.length)) {
    const corner = (i: number, top: number) => {
      const a = turn - i * 1.5708 - 0.3 * top + 0.7 * (cut[i + 4 * top] - 0.5),
        reach = r * broad * (top ? 0.5 + 0.35 * cut[i + 8] : 0.85 + 0.45 * cut[i]),
        [c, d] = [Math.cos(a) * reach, Math.sin(a) * reach]
      return [x + c, lie + (top ? tall + (lean[0] * c + lean[1] * d) / broad : -0.02), z + d]
    }
    const face = (points: number[][], shades: number[]) => {
      const at = position.length / 3
      const [p, q, s] = points.map((v) => new T.Vector3(...v))
      const n = q.sub(p).cross(s.sub(p)).normalize()
      for (const [i, v] of points.entries()) {
        position.push(...v)
        normal.push(n.x * 127, n.y * 127, n.z * 127)
        // Dust and shade gather between the stones.
        const c = 255 * tone * shades[i]
        colour.push(c, c * (0.97 + 0.03 * warm), c * warm, 255)
      }
      index.push(at, at + 1, at + 2, at, at + 2, at + 3)
    }
    const low = [0, 1, 2, 3].map((i) => corner(i, 0)),
      high = [0, 1, 2, 3].map((i) => corner(i, 1))
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([low[i], low[j], high[j], high[i]], [0.65, 0.65, 1, 1])
    }
    face(high, [1, 1, 1, 1])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(new Int8Array(normal), 3, true))
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(colour), 4, true))
  g.setIndex(index)
  g.name = 'Tram ballast'
  return g
}
function ballast() {
  const list = stones()
  const whole = gravelBed(list, 1, 1)
  const [half, few, least] = [
    [0.5, 1.35],
    [0.2, 2],
    [0.07, 3.2],
  ].map(([share, broad]) => gravelBed(list, share, broad))
  keepTiers(whole, new T.Vector3(1, 1, 1), [whole, half, few, few, least])
  return whole
}

function pole(x: number) {
  const d = 19.4,
    y = ledge - 0.1
  drum(x, y, -d, 0.17, 1.9, iron, 14, 0.94)
  drum(x, y + 1.88, -d, 0.185, 0.07, iron, 14)
  drum(x, y + 1.9, -d, 0.13, 3.1, iron, 12, 0.9)
  drum(x, y + 4.98, -d, 0.142, 0.06, iron, 12)
  drum(x, y + 5, -d, 0.104, 2.7, iron, 12, 0.86)
  drum(x, y + 7.7, -d, 0.1, 0.12, iron, 12, 0.1)
  // The arm over both tracks, held by a stay from the head of the pole.
  beam(x, y + 6.25, -d, x, y + 6.42, -14.2, 0.06, 0.06, iron)
  beam(x, y + 7.4, -d, x, y + 6.42, -15.6, 0.02, 0.02, wire)
  for (const track of tracks) {
    beam(x, y + 6.28, -track + 0.5, x, y + 6.08, -track, 0.02, 0.02, wire)
    beam(x, y + 6.28, -track - 0.5, x, y + 6.08, -track, 0.02, 0.02, wire)
  }
  // The small enamelled lamp on its bracket.
  beam(x, y + 3.35, -d + 0.1, x, y + 3.62, -d + 0.42, 0.03, 0.03, iron)
  drum(x, y + 3.4, -d + 0.42, 0.17, 0.12, 0xd9d6cb, 16, 0.35)
  drum(x, y + 3.52, -d + 0.42, 0.045, 0.16, iron, 8)
}

// Gravel, sleepers, rails and wires of one straight run, level with the ledge. The stones
// are laid from the far end, so that none run out over the street at the head of the ramp.
function line(from: number, to: number) {
  const run = to - from,
    mid = (from + to) / 2
  groundBox(mid, ledge - 0.3, -middle, run, 0.345, bed - 0.35, gravel)
  // Sleepers and stones share one pitch, so that the stones lie between them.
  const n = Math.ceil(run / heap)
  for (let i = 0; i < n; i++)
    relief(
      'tram-ballast',
      ballast,
      to - (i + 0.5) * heap,
      ledge + 0.05,
      -middle,
      1,
      1,
      1,
      i % 2 ? 0xdcd3c3 : 0xe4dccd,
    )
  // The thin edging on the far side of the gravel.
  box(mid, ledge - 0.3, -19.2, run, 0.36, 0.14, 0xbdb6a8)
  for (const track of tracks) {
    for (let x = to - heap / 2; x > from; x -= pitch) {
      const shift = Math.sin(x * 12.9)
      box(x, ledge - 0.07, -track + 0.05 * shift, 0.23, 0.15, 2.45, shift > 0.3 ? 0x776c5e : 0x685d50)
    }
    for (const s of both) {
      const d = -track + (s * gauge) / 2
      box(mid, ledge + 0.08, d, run, 0.016, 0.13, rust)
      box(mid, ledge + 0.09, d, run, 0.1, 0.02, rust)
      box(mid, ledge + 0.185, d, run + 0.04, 0.034, 0.066, steel)
    }
    finish('timber', () => box(mid, ledge + 6, -track, run, 0.011, 0.011, 0x1c1a18))
  }
}

// The three straight runs of the ramp, each turned and tilted about the middle of the line.
function climbing() {
  const pivot = (tracks[0] + tracks[1]) / 2
  for (let i = 1; i < ramp.length; i++) {
    const [a, y, d] = ramp[i - 1],
      [b, Y, D] = ramp[i]
    const flat = Math.hypot(b - a, D - d),
      long = Math.hypot(flat, Y - y)
    const frame = placement()
      .multiply(new T.Matrix4().makeTranslation(a, y, -pivot - d))
      .multiply(new T.Matrix4().makeRotationY(Math.atan2(D - d, b - a)))
      .multiply(new T.Matrix4().makeRotationZ(Math.atan2(Y - y, flat)))
      .multiply(new T.Matrix4().makeTranslation(-a, -ledge, pivot))
    within(frame, () => {
      line(a, a + long)
      // The earth below it, as far as the wall of the street.
      const river = back + 0.75
      groundBox(a + long / 2, ledge - 5, -(river + 22.6) / 2, long, 4.98, 22.6 - river, 0xb5aa98)
    })
    // The low wall that holds it above the promenade, in bays that follow the slope.
    const bays = Math.ceil((b - a) / 2.45),
      w = (b - a) / bays
    for (let k = 0; k < bays; k++) {
      const { level, shift } = rampAt(a + (k + 0.5) * w)
      const turned = (-Math.atan2(D - d, b - a) * 180) / Math.PI
      quayBox(a + (k + 0.5) * w, -9, -back - 0.62 - shift, w + 0.03, 8.9 + level, 0.4, 0xb9a482, turned)
    }
    beam(a, y, -back - 0.6 - d, b, Y, -back - 0.6 - D, 0.5, 0.24, 0xbdb5a5)
  }
}

// Dressed courses, a string course at half height and a heavy coping, from one end to the other.
function streetWall(a: number, b: number, from: number, to: number) {
  const long = Math.hypot(b - a, to - from)
  group(a, 0, -from, (-Math.atan2(to - from, b - a) * 180) / Math.PI, () => {
    quayBox(long / 2, -9, -0.25, long, 8.99, 1.06, 0xc9bda7)
    quayBox(long / 2, -2.75, 0.3, long, 0.32, 0.36, trim)
    quayBox(long / 2, -0.62, 0.2, long, 0.22, 0.3, 0xc9bda7)
    mortar(0, long, -0.42, 0.85, 0, 0.78)
    for (let x = 0; x < long - 0.1; x += 2.05) {
      const w = Math.min(2.045, long - x)
      const paint = parapetStone[Math.floor((a + x) * 1.37) % parapetStone.length]
      flagstone(x + w / 2, -0.42, 0, w, 0.86 + 0.004 * Math.sin((a + x) * 7), 0.78, paint)
    }
  })
}

export function tramway() {
  // The river wall stands where it stood, lower. A pale kerb closes the gravel. It goes on
  // beside the ramp until the timber promenade takes its place (river/concordeQuay.ts).
  const run = turn - start,
    mid = (start + turn) / 2
  quayBox(mid, -9, -back - 0.33, run, 9 + ledge, 1.6, 0xb9a482)
  // It was laid in one, without joints, and its edges were rough.
  finish('plaster', () => box(mid, ledge - 0.35, -back - 0.25, run, 0.48, 0.52, 0xbdb5a5))
  groundBox(mid, -9, -(back + inner) / 2, run, 9 + ledge - 0.02, inner - back - 0.6, 0xb5aa98)
  line(start - 9.8, climb)
  climbing()
  streetWall(start, climb, street, street)
  streetWall(climb, turn, street, inner)
  // The parapet stops where the ramp is nearly up. From there only a kerb holds the street.
  streetWall(turn, 358, inner, inner)
  quayBox((358 + end) / 2, -9, -inner - 0.25, end - 358, 9.02, 1.06, 0xc9bda7)
  box((358 + end) / 2, -0.12, -inner + 0.1, end - 358, 0.28, 0.34, stone)
  box(358, -0.42, -inner, 0.84, 1.02, 0.86, stone)
  mouth(start, 1, back - 0.33)
  for (let x = 121; x < end - 10; x += 36) {
    const { level, shift } = rampAt(x)
    group(0, level - ledge, -shift, 0, () => pole(x))
  }
  // The braced iron railing begins beside the first tall pole of the plate.
  const rail = ledge + 0.13
  for (let x = 203; x < turn; x += 2) {
    const d = -back + 0.02,
      foot = x + 1.05
    box(x, rail - 0.3, d, 0.04, 1.3, 0.04, railing)
    if (x + 2 >= turn) break
    box(x + 1, rail + 0.965, d, 2, 0.04, 0.045, railing)
    // From the foot in the middle of each bay a strut rises to the head of the
    // post nearer the bridge. A thin rod sags from it to the middle of the other.
    beam(foot, rail - 0.02, d, x + 0.03, rail + 0.93, d, 0.02, 0.02, railing)
    beam(foot, rail, d, x + 1.55, rail + 0.21, d, 0.011, 0.011, railing)
    beam(x + 1.55, rail + 0.21, d, x + 2, rail + 0.55, d, 0.011, 0.011, railing)
  }
}

// The row below the street wall, each at its circle on plan VI. In the plate two
// great trunks part at the foot beside the pole. In the view from the air only
// small crowns show over the parapet further west, so those trees were young.
// Between the trunks beside Sweden A45526 looks over them to the bridge.
// The street above was a public footway, so its side of the great crowns is cut to walk under.
export const ledgeTrees: Planting[] = (trunks as [number, number, number][])
  .filter(([x, , row]) => row === 0 && x > start)
  .map(([x, z], i) => {
    // The foot follows the tram's ramp.
    const lift = rampAt((x - (z + 56) * 0.1) / Math.sqrt(1.01)).level
    return x < 168
      ? { x, z, height: 7.6 + 0.5 * (i % 3), width: 0.8, angle: 2.4 * i + 0.6, lift, elm: true }
      : {
          x,
          z,
          height: 17 + ((i * 1.3) % 2.8),
          width: 0.8 + 0.03 * (i % 4),
          // Across the ledge, which runs 6 degrees off the parallel.
          angle: (i % 2 ? -1.46 : 1.68) + 0.14 * Math.sin(5 * i),
          lift,
          street: i % 2 ? 1 : 0,
          elm: true,
          exact: true,
        }
  })
