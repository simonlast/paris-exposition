import { africa, casts as africaCasts, fromAfrica } from './albert/africaPlan.ts'
import { casts, fromHall, hall } from './albert/hallPlan.ts'
import { door, lastDoor } from './honour/door.ts'
import { casts as colonialCasts, colonial, fromColonial } from './albert/colonialPlan.ts'
import { piers, pierSpots, strays } from './albert/courtPlan.ts'
import { frames, toSite } from './albert/plan.ts'
import { asie, casts as asieCasts, fromAsie } from './albert/asiePlan.ts'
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
  // Weathered cast staff of the Belgian hall, a little greyer than its walls.
  hallStaff: {
    colour: 0xcfcabf,
    bloom: 0xbdb7aa,
    hollow: 0x6d685e,
    roughness: 0.93,
    metalness: 0,
    weather: 0.45,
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
  // Indochina: cream render, and three glazes (A45449, A46141S).
  limewash: { colour: 0xd9cfb4, bloom: 0xe0d7bf, hollow: 0xc0b294, roughness: 0.92, metalness: 0, weather: 0.35 },
  moss: { colour: 0x99977a, bloom: 0xacaa90, hollow: 0x6d6b52, roughness: 0.5, metalness: 0, weather: 0.4 },
  olive: { colour: 0x8f8d72, bloom: 0xa8a48c, hollow: 0x4a493a, roughness: 0.45, metalness: 0, weather: 0.4 },
  celadon: { colour: 0x52706a, bloom: 0x86a199, hollow: 0x20302f, roughness: 0.35, metalness: 0, weather: 0.4 },
  // Colonial Art: green glaze and the dark timber (A46139S).
  jade: { colour: 0x7f8771, bloom: 0x9ba18b, hollow: 0x4a5243, roughness: 0.4, metalness: 0, weather: 0.4 },
  bronze: { colour: 0x7d7350, bloom: 0x9a9068, hollow: 0x35301f, roughness: 0.45, metalness: 0, weather: 0.4 },
  // Runs of pale glaze over a dark body: the elephants of the court (A46203S).
  drip: { colour: 0x3f4c4c, bloom: 0xa3aea3, hollow: 0x232b2c, roughness: 0.26, metalness: 0, weather: 1, runs: 0.95 },
  treacle: { colour: 0x2a1911, bloom: 0x66645b, hollow: 0x120c08, roughness: 0.18, metalness: 0, weather: 1, runs: 0.38 },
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
  ...hallCasts(),
  ...africaCasts.map(({ cast, u, v, y, bearing }): Site => {
    const [x, z] = fromAfrica(u, v)
    return { name: 'West Africa · ' + cast, cast, stuff: 'mud', x, y, z, facing: -bearing - africa.bearing, reach: 45 }
  }),
  ...colonialCasts.map(({ cast, stuff, u, v, y, bearing }): Site => {
    const [x, z] = fromColonial(u, v)
    return { name: 'Colonial Art · ' + cast, cast: 'colonial-' + cast, stuff, x, y, z, facing: -bearing - colonial.bearing, reach: 60 }
  }),
  ...asieCasts.map(({ cast, u, v, y, bearing }): Site => {
    const [x, z] = fromAsie(u, v)
    const stuff = cast === 'crest' ? 'moss' : cast === 'dragon' ? 'celadon' : cast.startsWith('porch') ? 'olive' : 'limewash'
    return { name: 'Indochina · ' + cast, cast: 'asie-' + cast, stuff, x, y, z, facing: -bearing - asie.bearing, reach: 60 }
  }),
  // Four round the bed look outwards (A46203S), the larger two east along the
  // walk (A45446S).
  ...pierSpots.map((p): Site => elephant('court-elephant', 'drip', p.x, p.z, 0.45, p.turn, 1)),
  ...piers.filter((p) => p.holds === 'elephant').map((p): Site => elephant('court-elephant-tusks', p.z > -15 ? 'treacle' : 'drip', p.x, p.z, 0.45, 90, 1.2)),
  ...strays.map((p): Site => elephant(p.dark ? 'court-elephant-tusks' : 'court-elephant', p.dark ? 'treacle' : 'drip', p.x, p.z, p.y, p.turn, p.scale)),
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

function elephant(cast: string, stuff: Site['stuff'], u: number, v: number, y: number, turn: number, scale: number): Site {
  const [x, z] = toSite('XI', u, v)
  return { name: 'Flower court · elephant', cast, stuff, x, y, z, facing: turn - frames.XI.bearing, scale, reach: 25 }
}

// Over the doors of the Horticulture hall.
function hallCasts(): Site[] {
  return casts.map(({ cast, out, side, y }) => {
    const [x, z] = fromHall(-out, side)
    return { name: 'Horticulture · ' + cast, cast, stuff: 'buff', x, y, z, facing: -90 - hall.bearing, reach: 45 }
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
