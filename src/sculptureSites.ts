import { door, lastDoor } from './honour/door.ts'
import { honourGate, honourPlace, honourWidth } from './model.ts'

// Where each statue stands, in world metres. Sources, methods and what is
// inferred for each cast: research/sculpture.md.
type Look = {
  colour: number
  bloom: number
  hollow: number
  roughness: number
  metalness: number
  weather: number
  // Has a picture of its own colours, name-colour.webp.
  painted?: boolean
}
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
  // Weathered cast staff of the Belgian hall, a little greyer than its walls.
  hallStaff: {
    colour: 0xcfcabf,
    bloom: 0xbdb7aa,
    hollow: 0x6d685e,
    roughness: 0.93,
    metalness: 0,
    weather: 0.45,
  },
  // Glazed ware of the village church by Dhomme. Its colours come with each cast, and this
  // blue is the mean of them, for the reduced shape.
  faience: {
    colour: 0x4f659c,
    bloom: 0x8a97b0,
    hollow: 0x1f2a48,
    roughness: 0.3,
    metalness: 0,
    weather: 0.12,
    painted: true,
  },
  // Buff carved render of the church tower, with its own tones.
  carvedLime: {
    colour: 0xc6baa2,
    bloom: 0xd8cfbb,
    hollow: 0x7d705c,
    roughness: 0.92,
    metalness: 0,
    weather: 0.3,
    painted: true,
  },
} as const satisfies Record<string, Look>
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
export const sites: Site[] = [
  // The church of the French village. Its frame is outer.Eglise in src/outer/plan.ts.
  {
    name: 'Village church · West side of the porch',
    cast: 'eglise-west',
    stuff: 'faience',
    x: -355.045,
    y: 0.1,
    z: -54.541,
    facing: 55.24,
    reach: 40,
  },
  {
    name: 'Village church · East side of the porch',
    cast: 'eglise-east',
    stuff: 'faience',
    x: -351.363,
    y: 0.1,
    z: -54.898,
    facing: -44.16,
    reach: 40,
  },
  {
    name: 'Village church · Cross of the tower',
    cast: 'eglise-cross',
    stuff: 'carvedLime',
    x: -353.2,
    y: 11,
    z: -54.68,
    facing: 5.54,
    reach: 70,
  },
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
        stuff: 'staff',
        x: honourPlace.x + s * (inner + k * pitch + honourWidth(k) / 2),
        wide: k === 3 ? lastDoor.relief / door.relief : 1,
        y: door.sill,
        z: honourPlace.z + (1.5 - k) * run + door.middle + face * 0.1,
        facing: face > 0 ? 0 : 180,
        reach: 40,
      })),
    ),
  )
}
