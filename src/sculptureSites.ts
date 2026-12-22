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
    hollow: 0x25241f,
    roughness: 0.62,
    metalness: 0.15,
    weather: 0.4,
  },
  // Weathered cast staff of the Belgian hall, a little greyer than its walls.
  hallStaff: {
    colour: 0xcfcabf,
    bloom: 0xbdb7aa,
    hollow: 0x6d685e,
    roughness: 0.93,
    metalness: 0,
    weather: 0.45,
  },
  // Plaster under worn gold leaf, pale in the shade and warm on the ridges (A47206S).
  gilded: {
    colour: 0xd8cdb0,
    bloom: 0xe3cc8e,
    hollow: 0x8d7a55,
    roughness: 0.58,
    metalness: 0.12,
    weather: 0.6,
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
export const sites: Site[] = [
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
  ...gatePanels(),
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

// The four gilded groups on La Maîtrise's columns, north to south, no two alike.
// Each stands on its column's cap with the pleated tiers its robes run into.
function columnGroups(): Site[] {
  return (
    [
      ['cloak', 37.62, 219.59],
      ['wing', 31.6, 225.39],
      ['seated', 31.6, 232.39],
      ['raised', 37.62, 238.19],
    ] as const
  ).map(([name, x, z]) => ({
    name: 'La Maîtrise · group on a column, ' + name,
    cast: 'maitrise-' + name,
    stuff: 'gilded',
    x,
    y: 6.356,
    z,
    facing: -90,
    reach: 45,
  }))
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
