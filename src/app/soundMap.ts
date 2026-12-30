import grid from '../baked/bounceGrid.json' with { type: 'json' }
import kept from '../baked/roomEyes.json' with { type: 'json' }
import { roomEye, roomsAround } from '../light/roomEyes.ts'
import { banks, eyeLevel, type View } from '../world/model.ts'

// What one hears where at the fair. Simon wants it peaceful: one sound leads at a place and at most one
// stays behind it. The player (sounds.ts) knows nothing of the fair.

/** Running water, with its flow against that of the largest fountain, and whether it stands in a room. */
export type Water = { x: number; y: number; z: number; flow: number; inside?: boolean }
export type Tree = { x: number; z: number; height: number }
export type Around = { water?: Water[]; trees?: Tree[] }

/**
 * Sounds that go on, and how loud they get. Nobody can turn them off, so they stay in the background
 * everywhere, also right beside a fountain. The recordings are all about equally loud. What belongs to a
 * room is not dulled by its walls.
 */
export const beds = {
  leaves: { loud: 0.055 },
  air: { loud: 0.04 },
  river: { loud: 0.07 },
  quay: { loud: 0.065 },
  fountain: { loud: 0.09 },
  basin: { loud: 0.07 },
  city: { loud: 0.07, slow: true },
  room: { loud: 0.025, inside: true },
  hall: { loud: 0.035, inside: true },
  clock: { loud: 0.03, inside: true },
  // The same recording as at the basins outside.
  indoorBasin: { loud: 0.06, inside: true, file: 'basin' },
} satisfies Record<string, { loud: number; inside?: boolean; slow?: boolean; file?: string }>
/**
 * Single sounds with long silences. A recording holds so many of them, each in a stretch of so many
 * seconds. `pause` gives the seconds until the next one for a random number from 0 to 1. Birds that sang all
 * the time were too busy for Simon: one calls about once a minute, and never two at once.
 */
export const calls = {
  birds: { loud: 0.04, many: 12, each: 5, first: 8, pause: (r: number) => 30 + 70 * r ** 1.5 },
  // A church far away in the city, for whoever stays up over the roofs.
  bell: { loud: 0.03, many: 1, each: 24, first: 50, pause: (r: number) => 240 + 240 * r },
} satisfies Record<
  string,
  { loud: number; many: number; each: number; first: number; pause: (random: number) => number }
>
export type Bed = keyof typeof beds
export type Call = keyof typeof calls
/** How loud each sound is, from 0 to 1, how far to the right some of them lie, and how far indoors one is. */
export type Mix = Record<Bed | Call, number> & { sides: Partial<Record<Bed, number>>; indoors: number }

// The round clock on the wall of the school (albert/ecoleRooms.ts) and the little one on the chiffonier in
// the grand salon of the Collectionneur (south/salonFurniture.ts).
const clocks = [
  { x: -385, y: 3.6, z: -26.6 },
  { x: -29.2, y: 1.7, z: 313 },
]

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v))
const ease = (v: number, from: number, to: number) => {
  const t = clamp((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/** How much one stands among trees, from 0 to 1: under their crowns, or in the same garden. */
function among({ x, z }: View, trees: Tree[]) {
  let under = 0,
    garden = 0
  for (const tree of trees) {
    const d2 = (tree.x - x) ** 2 + (tree.z - z) ** 2
    if (d2 > 14400) continue
    const size = tree.height / 14
    under += size / (1 + d2 / 80) ** 2
    garden += size / (1 + d2 / 600) ** 2
  }
  return { under: 1 - Math.exp(-1.3 * under), garden: 1 - Math.exp(-0.7 * garden) }
}

/** The floor of the room round a point, in square metres. */
function floorAt(point: { x: number; y: number; z: number }) {
  let most = 0
  for (const { name } of roomsAround(point)) {
    const { size } = grid.rooms.find((room) => room.name === name)!
    most = Math.max(most, size[0] * size[2])
  }
  for (const { x, z, floor, rows } of kept.halls) {
    if (Math.abs(point.y - floor - 1.6) > 2.2) continue
    if (rows[Math.round(point.x - x)]?.[Math.round(point.z - z)] !== '#') continue
    most = Math.max(most, rows.join('').replaceAll('.', '').length)
  }
  return most
}

/** What one hears at a place. Everything fades with distance, so nothing ever begins or ends at a line. */
export function mix(v: View, { water = [], trees = [] }: Around = {}): Mix {
  const eye = eyeLevel(v)
  const at = { x: v.x, y: eye, z: v.z }
  const indoors = roomEye(at).share
  // Whoever rises leaves the sounds of the ground below, and over the roofs hears the city from afar.
  const ground = 1 - ease(v.y, 5, 35)
  const { under, garden } = among(v, ground ? trees : [])

  // The Seine runs some 9 m below the street, 50 m to either side of its middle. Down on the low quays one
  // hears it lap at the stones and the moored boats instead.
  const bank = Math.max(0, Math.abs(v.z - banks(v.x)) - 50)
  const near = 1 / (1 + (Math.hypot(bank, eye + 8) / 14) ** 2)
  const down = ease(-eye, 0.5, 3.5)

  const sides: Mix['sides'] = {}
  /** Everything of a kind together, and the side on which it lies. */
  function heard(bed: Bed, all: { x: number; y: number; z: number; loud: number }[], reach: number) {
    let sum = 0,
      side = 0
    for (const { x, y, z, loud } of all) {
      const flat = Math.hypot(x - v.x, z - v.z)
      const here = loud / (1 + (Math.hypot(flat, y - eye) / reach) ** 2)
      sum += here
      const a = Math.atan2(x - v.x, v.z - z) - (v.yaw * Math.PI) / 180
      side += here * Math.sin(a) * Math.min(1, flat / 4)
    }
    if (sum) sides[bed] = 0.7 * clamp(side / sum, -1)
    return Math.min(1, sum)
  }
  // A few thin threads of water sound otherwise than a great fall of it.
  const great = ({ flow }: Water) => ease(flow, 0.08, 0.35)
  const open = water.filter((w) => !w.inside)
  const falls = open.map((w) => ({ ...w, loud: w.flow ** 0.35 * great(w) }))
  const threads = open.map((w) => ({ ...w, loud: w.flow ** 0.15 * (1 - great(w)) }))
  const fountain = heard('fountain', falls, 7),
    basin = heard('basin', threads, 5)
  const wells = water.filter((w) => w.inside).map((w) => ({ ...w, loud: w.flow ** 0.15 }))
  const well = indoors * heard('indoorBasin', wells, 4)
  const tick =
    indoors *
    heard(
      'clock',
      clocks.map((c) => ({ ...c, loud: 1 })),
      1.6,
    )

  const jets = Math.min(1, fountain + basin)
  const wet = Math.max(near, jets)
  const large = ease(floorAt(at), 90, 220)
  const top = ease(v.y, 120, 400)
  return {
    leaves: ground * under * (1 - 0.75 * wet),
    air: ground * (1 - 0.75 * under) * (1 - 0.75 * wet) + 0.6 * top,
    river: ground * near * (1 - down) * (1 - 0.8 * jets),
    quay: ground * near * down * (1 - 0.8 * jets),
    fountain: ground * fountain,
    basin: ground * basin * (1 - 0.7 * fountain),
    city: ease(v.y, 12, 60) * (1 - 0.35 * top),
    room: indoors * (1 - large) * (1 - 0.6 * well),
    hall: indoors * large * (1 - 0.6 * well),
    // Out of the corner of the ear, and only close by.
    clock: tick < 0.04 ? 0 : tick,
    indoorBasin: well,
    // Where no tree stands no bird calls, and beside water seldom one.
    birds: ground * garden * (1 - 0.8 * wet) * (1 - indoors),
    bell: ease(v.y, 30, 80),
    sides,
    indoors,
  }
}
