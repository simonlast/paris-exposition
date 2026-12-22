import { door, lastDoor } from './honour/door.ts'
import { honourGate, honourPlace, honourWidth } from './model.ts'

// Where each statue stands, in world metres. Sources, methods and what is
// inferred for each cast: research/sculpture.md.
export const stuffs = {
  // The Lambert garden bronzes read as pale grey-green in both June plates.
  patina: {
    colour: 0x566257,
    bloom: 0xb2bcae,
    hollow: 0x20241f,
    roughness: 0.46,
    metalness: 0.45,
    weather: 1.05,
  },
  stone: {
    colour: 0xd8cdb8,
    bloom: 0xe6dfd0,
    hollow: 0x8a7c66,
    roughness: 0.86,
    metalness: 0,
    weather: 0.7,
  },
  // Plaster washed with silver, pale and cool in A47920.
  staff: {
    colour: 0xd3d5d0,
    bloom: 0xe6e7e3,
    hollow: 0x5f605c,
    roughness: 0.78,
    metalness: 0,
    weather: 0.55,
  },
  // The panels over the gateways are much darker than the plaster round them, with
  // the figures in mid grey on a nearly black ground (A46137S, A46338S).
  gatePanel: {
    colour: 0xb3b0a5,
    bloom: 0xbdbab0,
    hollow: 0x25241f,
    roughness: 0.62,
    metalness: 0.15,
    weather: 0.4,
  },
  // Weathered cast staff of the Belgian hall, a little greyer than its walls.
  hallStaff: {
    colour: 0xd6ccbb,
    bloom: 0xc6bba7,
    hollow: 0x6d685e,
    roughness: 0.93,
    metalness: 0,
    weather: 0.45,
  },
  // Dark bronze of the groups on the Belgian tower.
  bronze: {
    colour: 0x453a30,
    bloom: 0x6c6857,
    hollow: 0x17130f,
    roughness: 0.5,
    metalness: 0.45,
    weather: 1.05,
  },
} as const
export type Stuff = keyof typeof stuffs
export type Site = {
  name: string
  // Files in public/sculpture. Shapes are in metres.
  cast: string
  stuff: Stuff
  x: number
  y: number
  z: number
  // Degrees about the upright. A cast faces +z at 0.
  facing: number
  scale?: number
  // Stretch along the wall.
  wide?: number
  // Distance in metres at which the reduced shape takes over.
  reach?: number
}
// Figure, metres right of the axis and metres up. Made by tools/sculpture/frieze.py.
const FRONT: [string, number, number][] = [
  ['rock', 0.0, 0.05],
  ['seated', 0.001, 0.119],
]
// Figure, depth behind the front, metres up and scale. The small ones stand in
// the low openings, where A47136S shows about three robed heads in each.
const SIDE: [string, number, number, number?][] = []
export const sites: Site[] = [
  {
    name: 'Jardin Lambert · Mother and child',
    cast: 'lambert-mother',
    stuff: 'patina',
    x: 17.97,
    y: 0.95,
    z: 181.25,
    facing: -14,
    scale: 0.95,
  },
  ...gatePanels(),
  ...belgianFrieze(),
]

// The carvings over the eight gateways of the Porte d'honneur, on both faces.
// Craftsmen over the first gateway, dancers and players over the second, and
// seven figures over the last. The third is too small in every photograph, so
// it repeats the dancers.
function gatePanels(): Site[] {
  const { inner, pitch, run } = honourGate
  return ['trades', 'dance', 'dance', 'seven'].flatMap((name, k) =>
    [-1, 1].flatMap((s) =>
      [1, -1].map((face): Site => ({
        name: 'Main gate · ' + name,
        cast: 'honour-' + name,
        stuff: 'gatePanel',
        x: honourPlace.x + s * (inner + k * pitch + honourWidth(k) / 2),
        wide: k === 3 ? lastDoor.relief / door.relief : 1,
        y: door.sill,
        z: honourPlace.z + (1.5 - k) * run + door.middle + face * 0.1,
        facing: face > 0 ? 0 : 180,
        // The view along the avenue sees them from 45 m.
        reach: 110,
      })),
    ),
  )
}

// Pierre Braecke's lost frieze. Positions on the front are read from plate 85.
// A47136S shows robed figures in the openings of the side, too small to tell
// apart, so which one stands where is inferred there.
function belgianFrieze(): Site[] {
  // Front of the upper hall, on its axis, in world metres.
  const x = 23.317,
    y = 10.676,
    z = -133.509,
    turn = -84.29
  const site = (cast: string, across: number, up: number, out: number, side: number): Site => {
    const a = (turn + side) * (Math.PI / 180),
      [half, middle] = side ? [5.55, 7.14] : [0, 0]
    // Along the front, then round the corner on to one of the long sides.
    const b = turn * (Math.PI / 180),
      s = Math.sign(side)
    const u = s * half,
      v = -middle
    return {
      name: 'Belgique · frieze',
      cast: 'belgian-' + cast,
      stuff: 'hallStaff',
      x: x + u * Math.cos(b) + v * Math.sin(b) + across * Math.cos(a) + out * Math.sin(a),
      y: y + up,
      z: z - u * Math.sin(b) + v * Math.cos(b) - across * Math.sin(a) + out * Math.cos(a),
      facing: turn + side,
      reach: 45,
    }
  }
  const front = FRONT.map(([cast, across, up]) => site(cast, across, up, 0, 0))
  const sides = [-90, 90].flatMap((side) =>
    SIDE.map(([cast, depth, up, scale]) => ({
      ...site(cast, Math.sign(side) * (depth - 7.14), up, 0, side),
      ...(scale && { scale }),
    })),
  )
  return [...front, ...sides, ...towerGroups()]
}

// Marcel Wolfers' bronzes on the tower are about 25 pixels wide in the best
// plate: draped figures close together. The robed pairs of the frieze stand in
// for them, so all but their height and place is inferred.
function towerGroups(): Site[] {
  const turn = -84.29 * (Math.PI / 180)
  const at = (cast: string, x: number, y: number, z: number, yaw: number, scale: number): Site => ({
    name: 'Belgique · tower group',
    cast: 'belgian-' + cast,
    stuff: 'bronze',
    x: 21.954 + x * Math.cos(turn) + z * Math.sin(turn),
    y,
    z: -133.373 - x * Math.sin(turn) + z * Math.cos(turn),
    facing: -84.29 + yaw,
    scale,
    reach: 30,
  })
  const [front, back] = [-34.45, -38.93]
  return [
    at('mantle', -4.3, 24.65, front, -8, 1.72),
    at('walkers', 4.3, 24.65, front, 8, 1.72),
    at('walkers', -4.3, 24.65, back, 188, 1.72),
    at('mantle', 4.3, 24.65, back, 172, 1.72),
    at('mantle', -6.7, 25.4, -36.69, -90, 1.25),
    at('walkers', 6.7, 25.4, -36.69, 90, 1.25),
  ]
}
