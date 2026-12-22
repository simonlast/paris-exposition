import { africa, casts as africaCasts, fromAfrica } from './albert/africaPlan.ts'
import { casts, fromHall, hall } from './albert/hallPlan.ts'
import { door, lastDoor } from './honour/door.ts'
import { casts as colonialCasts, colonial, fromColonial } from './albert/colonialPlan.ts'
import { piers, pierSpots, strays } from './albert/courtPlan.ts'
import { frames, toSite } from './albert/plan.ts'
import { asie, casts as asieCasts, fromAsie } from './albert/asiePlan.ts'
import { honourGate, honourPlace, honourWidth } from './model.ts'
import { moved, salon } from './south/hotelSites.ts'

// Where each statue stands, in world metres. Sources, methods and what is
// inferred for each cast: research/sculpture.md.
type Look = {
  colour: number
  bloom: number
  hollow: number
  roughness: number
  metalness: number
  weather: number
  runs?: number
  // Has a picture of its own colours, name-colour.webp.
  painted?: boolean
}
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
  // Indochina: cream render, and three glazes (A45449, A46141S).
  limewash: { colour: 0xd9cfb4, bloom: 0xe0d7bf, hollow: 0xc0b294, roughness: 0.92, metalness: 0, weather: 0.35 },
  moss: { colour: 0x99977a, bloom: 0xacaa90, hollow: 0x6d6b52, roughness: 0.5, metalness: 0, weather: 0.4 },
  olive: { colour: 0x8f8d72, bloom: 0xa8a48c, hollow: 0x4a493a, roughness: 0.45, metalness: 0, weather: 0.4 },
  celadon: { colour: 0x2f4742, bloom: 0x6d8680, hollow: 0x0f1a19, roughness: 0.38, metalness: 0, weather: 0.55 },
  // Colonial Art: green glaze and the dark timber (A46139S).
  jade: { colour: 0x7f8771, bloom: 0x9ba18b, hollow: 0x4a5243, roughness: 0.4, metalness: 0, weather: 0.4 },
  // Runs of pale glaze over a dark body: the elephants of the court (A46203S).
  drip: { colour: 0x5b6461, bloom: 0xa3a89f, hollow: 0x1d2323, roughness: 0.3, metalness: 0, weather: 1, runs: 0.85 },
  treacle: { colour: 0x2a1911, bloom: 0x4b4138, hollow: 0x120c08, roughness: 0.18, metalness: 0, weather: 1, runs: 0.3 },
  // Mud render of the French West Africa pavilion (A45405).
  mud: {
    colour: 0x664b40,
    bloom: 0x775a4e,
    hollow: 0x2c1c16,
    roughness: 0.96,
    metalness: 0,
    weather: 0.4,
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
// Casts with name-tone.webp, the photograph's own light and shade on the side it
// shows, from tools/sculpture/plate.py.
export const toned = new Set<string>(['janniot-goujon'])
export const sites: Site[] = [
  // The church of the French village. Its frame is outer.Eglise in src/outer/plan.ts.
  {
    name: 'Village church · West side of the porch',
    cast: 'eglise-west',
    stuff: 'faience',
    x: -355.045,
    y: 0.1,
    z: -50.541,
    facing: 55.24,
    reach: 40,
  },
  {
    name: 'Village church · East side of the porch',
    cast: 'eglise-east',
    stuff: 'faience',
    x: -351.363,
    y: 0.1,
    z: -50.898,
    facing: -44.16,
    reach: 40,
  },
  {
    name: 'Village church · Cross of the tower',
    cast: 'eglise-cross',
    stuff: 'carvedLime',
    x: -353.2,
    y: 11.16,
    z: -50.68,
    facing: 5.54,
    reach: 70,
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
    x: 23.617,
    y: 10.676,
    z: -128.809,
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
