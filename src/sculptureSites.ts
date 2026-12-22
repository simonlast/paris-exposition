import { africa, casts as africaCasts, fromAfrica } from './albert/africaPlan.ts'
import { casts, fromHall, hall } from './albert/hallPlan.ts'
import { door, lastDoor } from './honour/door.ts'
import { casts as colonialCasts, colonial, fromColonial } from './albert/colonialPlan.ts'
import { piers, pierSpots, strays } from './albert/courtPlan.ts'
import { frames, toSite } from './albert/plan.ts'
import { asie, casts as asieCasts, fromAsie } from './albert/asiePlan.ts'
import { floorAt, galerie } from './galerie/layout.ts'
import { bearing as italyBearing, front as italyFront, nicheStatue } from './italy/plan.ts'
import { decorators } from './south/towerSites.ts'
import { honourGate, honourPlace, honourWidth } from './model.ts'
import { moved, salon } from './south/hotelSites.ts'
import { bowCentre, bowRadius, pavilion, pediment, porch, site as petit, wing } from './petit/plan.ts'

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
  // Painted another colour below this height, in metres.
  low?: { under: number; colour: number }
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
  // Grey limestone, darker than the plaster behind it in A47966S.
  greystone: {
    colour: 0xbdb6a8,
    bloom: 0xd2ccbf,
    hollow: 0x5f594e,
    roughness: 0.9,
    metalness: 0,
    weather: 0.85,
  },
  // The old marbles on Italy's front, a shade paler than the wall round them.
  travertine: {
    colour: 0xcbc3b4,
    bloom: 0xded8cb,
    hollow: 0x80766a,
    roughness: 0.84,
    metalness: 0,
    weather: 0.8,
  },
  // Limestone of the Petit Palais after 25 years of coal smoke.
  sooty: {
    colour: 0x969084,
    bloom: 0xa8a294,
    hollow: 0x5f5a50,
    roughness: 0.88,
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
  // Kuna's marble: white, with warm brown stains where rain dries in the folds (A45678S).
  marble: {
    colour: 0xece6d9,
    bloom: 0xf3eee3,
    hollow: 0xa98a58,
    roughness: 0.72,
    metalness: 0,
    weather: 0.6,
  },
  // Patinated stone of the Welcome before the Porte de la Concorde (CNAM-II-23, A45416S).
  welcome: {
    colour: 0xcbc0a8,
    bloom: 0xddd4c0,
    hollow: 0x6f6450,
    roughness: 0.74,
    metalness: 0,
    weather: 0.7,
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
  wornBronze: {
    colour: 0x524c3f,
    bloom: 0x8b8e80,
    hollow: 0x1a1812,
    roughness: 0.42,
    metalness: 0.62,
    weather: 0.9,
  },
  // Painted plaster on the piers of the arcade: cream, with old gold left in the hollows (A47099).
  gilt: {
    colour: 0xb7b09c,
    bloom: 0xc3bdac,
    hollow: 0x5e4d2c,
    roughness: 0.84,
    metalness: 0,
    weather: 0.45,
  },
  // Pale bronze of the girls round the pool, dull gold where it is rubbed (A45501S).
  pondBronze: {
    colour: 0x857650,
    bloom: 0xbab292,
    hollow: 0x3a3423,
    roughness: 0.4,
    metalness: 0.62,
    weather: 0.6,
  },
  // Its back, toward the shops: greyer fruit over flowers of a bright red.
  giltRed: {
    colour: 0xa99c80,
    bloom: 0xb0a68e,
    hollow: 0x54452b,
    roughness: 0.84,
    metalness: 0,
    weather: 0.3,
    low: { under: 2, colour: 0xa8351f },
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
// Casts with name-tone.webp: Janniot's from the photograph's own light and shade
// (tools/sculpture/plate.py), the others from years outdoors (plate/patina.py).
export const toned = new Set<string>([
  'janniot-goujon',
  'nympheas-girl',
  'dejean-accueil',
  'kuna-rytm',
  'clichy-sword',
  'lawn-nude',
])
// Figure, metres right of the axis and metres up. Made by tools/sculpture/frieze.py.
const FRONT: [string, number, number][] = [
  ['rock', 0.0, 0.05],
  ['labourer', -3.127, -0.013],
  ['craftsman', -2.16, 0.09],
  ['hooded', -1.8, 0.93],
  ['leaning', -1.223, 0.049],
  ['seated', -0.025, 0.042],
  ['greeting', 1.177, 0.07],
  ['old-woman', 2.502, 0.153],
  ['mother', 3.3, 0.153],
]
// Figure, depth behind the front, metres up and scale. The small ones stand in
// the low openings, where A47136S shows about three robed heads in each.
const SIDE: [string, number, number, number?][] = [
  ['mantle', 2.08, 0.32, 1.08],
  ['walkers', 4.6, 0.32, 1.06],
  ['mantle', 5.85, 0.32, 1.06],
  ['greeting', 7.4, 0.32],
  ['old-woman', 9.4, 0.32],
  ['mother', 12.15, 0.32],
  ['old-woman', 1.75, -0.7, 0.45],
  ['mother', 2.45, -0.7, 0.42],
  ['labourer', 4.6, -0.7, 0.42],
  ['old-woman', 5.6, -0.7, 0.45],
  ['mother', 6.5, -0.7, 0.42],
  ['leaning', 7.5, -0.7, 0.4],
  ['old-woman', 8.6, -0.7, 0.45],
  ['mother', 9.6, -0.7, 0.42],
  ['labourer', 12.1, -0.7, 0.42],
]
// Where the stone nude stands, from three plates solved together: A45499S, A45572S
// and A45532S. Her block is 0.84 by 0.92 m.
export const lawnNude = { x: 36.22, z: 205.27, block: 0.42 }
// Where the woman with the sword stands, solved from A45568S and A45590 together.
export const swordBearer = { x: 36.313, y: 0.341, z: 169.703 }
// Dejean's Welcome on her block before the Porte de la Concorde: `gateRing.statue` in
// cours/plan.ts, enlarged and turned with the gate.
export const welcome: Site = {
  name: "Porte de la Concorde · L'Accueil",
  cast: 'dejean-accueil',
  stuff: 'welcome',
  x: 355.09,
  y: 5.008,
  z: -156.72,
  facing: 95.71,
  scale: 1.17,
  reach: 45,
}
// One bronze girl sits on each arch round the Nymphéas pool, looking outwards (A45501S,
// A45492, A45520S). The front of her base is flush with the marble. Middle of the ring and
// height of the arch tops: basin and archTop in south/sevresSites.ts and sevresMarble.ts.
export const pondGirls = [45, 135, 225, 315].map((a): Site => ({
  name: `Nymphéas · Seated girl ${a}`,
  cast: 'nympheas-girl',
  stuff: 'pondBronze',
  x: -0.8 + 7.275 * Math.sin((a * Math.PI) / 180),
  y: 2.949,
  z: 294.03 + 7.275 * Math.cos((a * Math.PI) / 180),
  facing: a,
  scale: 1.08,
  reach: 30,
}))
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
  // Fruit and flowers on every pier of the arcade, one casting repeated. Made by
  // tools/sculpture/arcade_fruit.py on the axis of the pier, its foot 1.273 m up.
  ...[...Array(2 * galerie.bays + 2)].map((_, j): Site => {
    const back = j > galerie.bays,
      i = j % (galerie.bays + 1)
    const z = galerie.first + i * galerie.pitch
    return {
      name: 'Galerie des boutiques · pier ' + (i + 1),
      cast: 'arcade-fruit',
      stuff: back ? 'giltRed' : 'gilt',
      x: back ? galerie.heel : galerie.x,
      y: floorAt(z) + 1.273,
      z,
      facing: back ? 90 : -90,
      reach: 26,
    }
  }),
  {
    // On tiptoe on a half ball. Sculptor not known.
    name: 'Place Clichy · Woman with a sword',
    cast: 'clichy-sword',
    stuff: 'wornBronze',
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
    stuff: 'marble',
    x: 215.773,
    y: 0.9,
    z: -122.283,
    facing: 91.2,
  },
  ...pondGirls,
  welcome,
  ...gatePanels(),
  ...petitCasts(),
  ...hallCasts(),
  ...nicheStatues(),
  ...courtFigures(),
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
  ...belgianFrieze(),
]

function elephant(cast: string, stuff: Site['stuff'], u: number, v: number, y: number, turn: number, scale: number): Site {
  const [x, z] = toSite('XI', u, v)
  return { name: 'Flower court · elephant', cast, stuff, x, y, z, facing: turn - frames.XI.bearing, scale, reach: 25 }
}

// A man with a mantle and a draped youth, beside the inscription on Italy's
// front (La Construction moderne, 1 November 1925, page 5, and A47919S).
function nicheStatues(): Site[] {
  const turn = (-italyBearing * Math.PI) / 180
  const { x: out, z, sill, foot } = nicheStatue
  return ([['left', -out - 0.08, 10], ['right', out, 0]] as const).map(([side, x, look]) => ({
    name: 'Italy · statue in the ' + side + ' niche',
    cast: 'italy-niche-' + side,
    stuff: 'travertine',
    x: italyFront.x + x * Math.cos(turn) + z * Math.sin(turn),
    y: sill + foot,
    z: italyFront.z - x * Math.sin(turn) + z * Math.cos(turn),
    facing: look - italyBearing,
    // The man's arms are wider than the niche: a little smaller keeps his elbow out of the inscription.
    scale: 0.94,
    reach: 60,
  }))
}

// On the lawn of the Société des artistes décorateurs, A47966S.
function courtFigures(): Site[] {
  const { middle, north, figures } = decorators
  return figures.map(({ cast, x, z, foot, height, scale, facing }) => ({
    name: 'Decorators · ' + cast.replace('court-', ''),
    cast,
    stuff: 'greystone',
    x: middle + x,
    y: foot + height,
    z: north + z,
    facing,
    scale,
    reach: 45,
  }))
}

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

// The Petit Palais: carvings solved from Guérinet's folio of 1900 and Girault's
// album. Places are in the coordinates of its front (petit/plan.ts), and `look`
// turns from the avenue towards the Seine.
function petitCasts(): Site[] {
  const at = (cast: string, x: number, y: number, z: number, look = 0, more: Partial<Site> = {}): Site => ({
    name: 'Petit Palais · ' + cast,
    cast: 'petit-' + cast,
    stuff: 'sooty',
    x: petit.x - z,
    y,
    z: petit.z + x,
    facing: look - 90,
    reach: 120,
    ...more,
  })
  const [middle, r] = [pavilion.axis + bowCentre, bowRadius - 0.36]
  const all: Site[] = []
  // Moncel's Venus with the child faces the Seine, the woman with the lance the
  // Champs-Élysées (album, plate 61: the avenue lies to the right of her).
  for (const s of [-1, 1]) all.push(at(s > 0 ? 'venus' : 'lance', s * (middle + r - pediment.sunk), pediment.foot, 0, s * 90))
  // Beside and over the door.
  for (const s of [-1, 1]) for (const k of [0, 1]) all.push(at('fruit', s * 8.07, 6.68 + k * 3.47, 14.15, 0, { scale: 1.127, wide: 0.96 }))
  // In two pieces, so that each keeps its detail.
  all.push(at('tympanum-low', 0, 12.65, 12.2), at('tympanum-high', 0, 12.65 + 4.254, 12.2))
  // The arms of Paris fill both gables, nine groups of children and nudes the
  // piers over the windows of each wing.
  for (const s of [-1, 1]) {
    all.push(at('arms', s * pavilion.axis, 14.68, 10.83))
    for (let k = 0; k < wing.bays; k++)
      all.push(at('cherubs-' + (s < 0 ? k : wing.bays - 1 - k), s * (wing.first + wing.bay * (k + 0.5)), 12.66, wing.wall))
  }
  // A reclining nude wraps round the hollow between wing and porch.
  for (const s of [-1, 1]) {
    const back = 2.3 * (1 - Math.SQRT1_2)
    all.push(at('corner', s * (porch.side + back), 11.13, wing.wall + 0.4 + back, s * 45))
  }
  // Horns of plenty spill from the ends of the pediment on both bows.
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const a = (k * 11.4 * Math.PI) / 180
      const out = bowRadius - 0.42
      // Seen from outside, k turns right on the south bow and left on the north.
      all.push(at(s * k > 0 ? 'horn-left' : 'horn-right', s * (pavilion.axis + bowCentre + out * Math.cos(a)), 17.213, out * Math.sin(a), s * 90 - s * k * 11.4))
    }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) all.push(at(s < 0 ? 'band' : 'band-right', s * 5.155, 6 + k * 2.6, 12.98, 0, { scale: 0.963, wide: 1.038 }))
    all.push(at(s < 0 ? 'arch-left' : 'arch-right', s * 5.155, 16.4, 12.98))
  }
  return all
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

// Pierre Braecke's lost frieze. Positions on the front are read from plate 85.
// A47136S shows robed figures in the openings of the side, too small to tell
// apart, so which one stands where is inferred there.
function belgianFrieze(): Site[] {
  // Front of the upper hall, on its axis, in world metres.
  const x = 23.617,
    y = 10.676,
    z = -128.809,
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
      // The camera of A47136S sees the front from 60 m.
      reach: side ? 45 : 90,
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
    x: 22.254 + x * Math.cos(turn) + z * Math.sin(turn),
    y,
    z: -128.673 - x * Math.sin(turn) + z * Math.cos(turn),
    facing: -84.29 + yaw,
    scale,
    reach: 30,
  })
  const [front, back] = [-34.45, -38.93]
  return [
    at('mantle', -4.3, 24.65, front, -8, 2.05),
    at('mantle', 4.3, 24.65, front, 24, 2.05),
    at('walkers', -4.3, 24.65, back, 188, 2.05),
    at('mantle', 4.3, 24.65, back, 172, 2.05),
    at('mantle', -6.7, 25.4, -36.69, -90, 1.25),
    at('walkers', 6.7, 25.4, -36.69, 90, 1.25),
  ]
}
