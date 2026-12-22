import { africa, casts as africaCasts, fromAfrica } from './albert/africaPlan.ts'
import { casts, fromHall, hall } from './albert/hallPlan.ts'
import { door, lastDoor } from './honour/door.ts'
import { honourGate, honourPlace, honourWidth } from './model.ts'
import { moved, salon } from './south/hotelSites.ts'

// Where each statue stands, in world metres. Sources, methods and what is
// inferred for each cast: research/sculpture.md.
export const stuffs = {
  // The Lambert garden bronzes read as pale grey-green in both June plates.
  patina: {
    colour: 0xa3a9a6,
    bloom: 0xe0e2dc,
    hollow: 0x545856,
    roughness: 0.5,
    metalness: 0.1,
    weather: 0.7,
  },
  stone: {
    colour: 0xd8cdb8,
    bloom: 0xe6dfd0,
    hollow: 0x8a7c66,
    roughness: 0.86,
    metalness: 0,
    weather: 0.7,
  },
  // Fine pale limestone, still white from the workshop in A46723S.
  limestone: {
    colour: 0xf0ebdf,
    bloom: 0xf7f4ec,
    hollow: 0xb5ab97,
    roughness: 0.82,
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
    hollow: 0x3b3a34,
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
  // White stone, little weathered, of the nude on the lawn (A45499S).
  white: {
    colour: 0xeae4d6,
    bloom: 0xf1ece0,
    hollow: 0xb5a990,
    roughness: 0.88,
    metalness: 0,
    weather: 0.35,
  },
  // Worn bronze of the woman with the sword: grey olive, green-grey where rain has run (A45568S).
  olive: {
    colour: 0x524c3f,
    bloom: 0x8b8e80,
    hollow: 0x1a1812,
    roughness: 0.42,
    metalness: 0.62,
    weather: 0.9,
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
  // Cream plaster of the Horticulture hall (A46205).
  buff: {
    colour: 0xcbbf98,
    bloom: 0xd6ccac,
    hollow: 0x5e5030,
    roughness: 0.88,
    metalness: 0,
    weather: 0.45,
  },
  // Mud render of the French West Africa pavilion (A45405).
  mud: {
    colour: 0x664b40,
    bloom: 0x775a4e,
    hollow: 0x2c1c16,
    roughness: 0.96,
    metalness: 0,
    weather: 0.4,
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
// Casts with name-tone.webp, the photograph's own light and shade on the side it
// shows, from tools/sculpture/plate.py.
export const toned = new Set<string>(['janniot-goujon'])
// Where the stone nude stands, from three plates solved together: A45499S, A45572S
// and A45532S. Her block is 0.84 by 0.92 m.
export const lawnNude = { x: 36.22, z: 205.27, block: 0.42 }
// Where the woman with the sword stands, solved from A45568S and A45590 together.
export const swordBearer = { x: 36.313, y: 0.341, z: 169.703 }
// One bronze girl sits on each arch round the Nymphéas pool, looking outwards (A45501S,
// A45492, A45520S). Middle of the ring and height of the arch tops: south/sevresSites.ts.
export const pondGirls = [45, 135, 225, 315].map((a): Site => ({
  name: `Nymphéas · Seated girl ${a}`,
  cast: 'nympheas-girl',
  stuff: 'olive',
  x: -0.8 + 7.26 * Math.sin((a * Math.PI) / 180),
  y: 2.886,
  z: 294.03 + 7.26 * Math.cos((a * Math.PI) / 180),
  facing: a,
  reach: 30,
}))
export const sites: Site[] = [
  {
    // On tiptoe on a half ball. Sculptor not known.
    name: 'Place Clichy · Woman with a sword',
    cast: 'clichy-sword',
    stuff: 'olive',
    ...swordBearer,
    facing: 89.5,
    reach: 45,
  },
  {
    name: 'Jardin Lambert · Mother and child',
    cast: 'lambert-mother',
    stuff: 'patina',
    x: 18.021,
    y: 1.08,
    z: 181.29,
    facing: 3,
    scale: 0.99,
  },
  {
    // Janniot's « Hommage à Jean Goujon », from a scan of the original in Lisbon.
    name: 'Collectionneur · Hommage à Jean Goujon',
    cast: 'janniot-goujon',
    stuff: 'limestone',
    x: salon.x + moved.x + salon.group.x,
    y: salon.group.h,
    z: moved.z + salon.group.z + salon.group.d / 2,
    facing: 180,
  },
  {
    // A woman before a slab hung with leaves. Sculptor not known.
    name: 'La Maîtrise · Stone nude on the lawn',
    cast: 'lawn-nude',
    stuff: 'white',
    x: lawnNude.x,
    y: lawnNude.block,
    z: lawnNude.z,
    facing: 90,
    reach: 45,
  },
  {
    // Henryk Kuna's marble « Rytm », on the octagonal block in cours/poland.ts.
    name: 'Pologne · Rytm',
    cast: 'kuna-rytm',
    stuff: 'white',
    x: 215.773,
    y: 0.9,
    z: -122.283,
    facing: 91.2,
  },
  ...pondGirls,
  ...gatePanels(),
  ...hallCasts(),
  ...africaCasts.map(({ cast, u, v, y, bearing }): Site => {
    const [x, z] = fromAfrica(u, v)
    return {
      name: 'West Africa · ' + cast,
      cast,
      stuff: 'mud',
      x,
      y,
      z,
      facing: -bearing - africa.bearing,
      reach: 45,
    }
  }),
  {
    // Pierre Braecke's frieze. Its origin is the front of the upper hall.
    name: 'Belgique · frieze over the entrance',
    cast: 'braecke-front',
    stuff: 'hallStaff',
    x: 23.317,
    y: 10.676,
    z: -133.509,
    facing: -84.29,
    reach: 90,
  },
]

// Over the doors of the Horticulture hall.
function hallCasts(): Site[] {
  return casts.map(({ cast, out, side, y }) => {
    const [x, z] = fromHall(-out, side)
    return {
      name: 'Horticulture · ' + cast,
      cast,
      stuff: 'buff',
      x,
      y,
      z,
      facing: -90 - hall.bearing,
      reach: 45,
    }
  })
}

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
