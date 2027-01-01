import {
  facing as townFacing,
  level,
  townFoot,
  towns,
  fountains as concordeFountains,
} from '../places/city/concordePlan.ts'
import { courtFloor } from '../places/clichy/clichySites.ts'
import { alpes, niche, pier } from '../places/cours/alpesPlan.ts'
import { limoges } from '../places/cours/limogesPlan.ts'
import { africa, casts as africaCasts, fromAfrica } from '../places/albert/africaPlan.ts'
import { casts, fromHall, hall } from '../places/albert/hallPlan.ts'
import { door, lastDoor } from '../places/honour/door.ts'
import { casts as colonialCasts, colonial, fromColonial } from '../places/albert/colonialPlan.ts'
import { piers, pierSpots, strays } from '../places/albert/courtPlan.ts'
import { frames, toSite } from '../places/albert/plan.ts'
import { tousCasts } from '../places/albert/tousCasts.ts'
import { front as austriaFront, hanak } from '../places/outer/autrichePlan.ts'
import { clubCasts } from '../places/outer/clubPlan.ts'
import { outer } from '../places/outer/plan.ts'
import { seal } from '../world/seal.ts'
import { asie, casts as asieCasts, fromAsie } from '../places/albert/asiePlan.ts'
import { lampSites, ordinaryScale } from '../world/bridgeLamps.ts'
import { floorAt, galerie } from '../places/galerie/layout.ts'
import { bearing as italyBearing, front as italyFront, nicheStatue } from '../places/italy/plan.ts'
import {
  bernard,
  bernardPanels,
  decorators,
  dutchEnd,
  galleryStatues,
  line,
  pitch,
} from '../places/south/towerSites.ts'
import { upperHall } from '../places/belgium/belgianCrown.ts'
import { belgianSteps, honourGate, honourPlace, honourWidth, pylons } from '../world/model.ts'
import { carvings, intransigeant } from '../places/intransigeant/plan.ts'
import { body as weekly, illustration, medallion } from '../places/illustration/plan.ts'
import { rhythm, size } from '../places/cours/plan.ts'
import { nancyCasts, nancyPylons } from '../places/south/nancySites.ts'
import { airRelief } from '../places/south/sevresSites.ts'
import { axis, frames as courtFrames } from '../places/south/courtSites.ts'
import { herm, ring } from '../places/south/jardinSites.ts'
import { frieze, ground, janniot, rise, salon } from '../places/south/hotelSites.ts'
import { bowCentre, bowRadius, pavilion, pediment, site as petit } from '../places/petit/plan.ts'

// Where each statue stands, in world metres. Sources, methods and what is
// inferred for each cast: research/sculpture.md.
type Look = {
  colour: number
  bloom: number
  hollow: number
  roughness: number
  metalness: number
  weather: number
  // Heights over the back of a relief, in metres, between which the hollow tone gives way to
  // the colour of its figures. For panels whose ground is dark between figures.
  ground?: [number, number]
  runs?: number
  // Height in metres of the coarse grain of plaster, which also takes its shine away.
  tooth?: number
  // Has a picture of its own colours, name-colour.webp.
  painted?: boolean
  // Painted another colour below this height, in metres.
  low?: { under: number; colour: number; hollow?: number }
}
export const stuffs = {
  // The Lambert garden bronzes: dark grey-green, paler where they face the sky. Beside
  // their pedestal the sides give back 0.4 to 0.5 of its light and the shoulders 0.7
  // (A45593S, A73232XS). Below .5 metalness it read as painted plaster.
  patina: {
    colour: 0x646d63,
    bloom: 0xaeb5ae,
    hollow: 0x1b201d,
    roughness: 0.35,
    metalness: 0.55,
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
  // The peacock of Limoges: grey tan, darker than the walls round it, and dark in every fold
  // (A47895S, A47896S). What it was made of is not known.
  peacockStone: {
    colour: 0xa99b7d,
    bloom: 0xbdb196,
    hollow: 0x574d3a,
    roughness: 0.8,
    metalness: 0,
    weather: 0.8,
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
  // Carved in the coat of the wall round it, so no paler than that wall is drawn (A45579S).
  coated: {
    colour: 0xcbc7c0,
    bloom: 0xd2cec7,
    hollow: 0x8f8878,
    roughness: 0.88,
    metalness: 0,
    weather: 0.5,
  },
  // Grey limestone, darker than the plaster behind it in A47966S.
  greystone: {
    colour: 0xa29a8b,
    bloom: 0xb5ae9f,
    hollow: 0x7d7566,
    roughness: 0.9,
    metalness: 0,
    weather: 0.6,
  },
  // The woman left of the door of class 7: tan beside her plinth, both in the shade (A47983).
  warmStone: {
    colour: 0xaa9d88,
    bloom: 0xbeb3a0,
    hollow: 0x6b5c4a,
    roughness: 0.88,
    metalness: 0,
    weather: 0.5,
  },
  // The three in the garden of the decorators' court: ochre, measured beside their pale plinths (A47983).
  ochreStone: {
    colour: 0xb09d7e,
    bloom: 0xc4b396,
    hollow: 0x705b42,
    roughness: 0.9,
    metalness: 0,
    weather: 0.5,
    tooth: 0.0012,
  },
  // The old marbles on Italy's front, a shade paler than the wall round them.
  travertine: {
    colour: 0xc6c2ba,
    bloom: 0xdad7d0,
    hollow: 0x7d776f,
    roughness: 0.84,
    metalness: 0,
    weather: 0.8,
  },
  // The clay of the Dutch panels, between its sunlit face in A46154 and its shaded one in A45489.
  terracotta: {
    colour: 0xbfa287,
    bloom: 0xc9ae95,
    hollow: 0x8a6c55,
    roughness: 0.92,
    metalness: 0,
    weather: 0,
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
  // The pylons of the bridge after twenty-five years of coal smoke (Rol 753, A45499S).
  pylonStone: {
    colour: 0xc3bcb0,
    bloom: 0xd0cabe,
    hollow: 0x68625a,
    roughness: 0.88,
    metalness: 0,
    weather: 0.8,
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
  // Cement render of the architects' club, one colour with its walls (A45607S).
  render: {
    colour: 0xeae5d9,
    bloom: 0xf2eee4,
    hollow: 0xb0a794,
    roughness: 0.9,
    metalness: 0,
    weather: 0.45,
  },
  // The same coat as the front of the architects' club, warm grey in A45607S.
  clubRender: {
    colour: 0xd0c7b4,
    bloom: 0xd6cebd,
    hollow: 0x9c927d,
    roughness: 0.95,
    metalness: 0,
    weather: 0.6,
  },
  // The panels over the gateways are much darker than the plaster round them, with
  // the figures in mid grey on a nearly black ground (A46137S, A46338S). Close by the figures are
  // nearly as pale as the plaster, the ground only a darker grey (A47920): the wash in their
  // tone maps and the shade do the rest, or the figures get a black outline.
  gatePanel: {
    // Browner than the towers on every plate (A46137S, A47920).
    colour: 0xcac2b2,
    bloom: 0xddd6c6,
    hollow: 0xaaa08c,
    ground: [0.008, 0.045],
    roughness: 0.62,
    metalness: 0.15,
    weather: 0.4,
  },
  // Tower of L'Intransigeant, a silvery grey in A46208, the same coat as its plain parts.
  paperStaff: {
    colour: 0xc3c5c3,
    bloom: 0xced0cd,
    hollow: 0x5d6062,
    roughness: 0.85,
    metalness: 0,
    weather: 0.45,
  },
  // The men over its door, as warm a grey as the porch round them.
  paperPorch: {
    colour: 0xb3b0a7,
    bloom: 0xbdbab0,
    hollow: 0x57544c,
    roughness: 0.88,
    metalness: 0,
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
  // Glazed ware of the village church by Dhomme. Its colours come with each cast, and this
  // blue is the mean of them, for the reduced shape.
  faience: {
    colour: 0x4f659c,
    bloom: 0x8a97b0,
    hollow: 0x1f2a48,
    roughness: 0.5,
    metalness: 0,
    weather: 0.03,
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
  // New white marble under the awning of the French gallery, matt and never rained on (A47113).
  // It returns seven tenths of the light. With more, the block burnt out in the low sun.
  galleryMarble: {
    colour: 0xe0dbd1,
    bloom: 0xe8e4da,
    hollow: 0xb9b0a0,
    roughness: 0.88,
    metalness: 0,
    weather: 0.3,
  },
  // Carved oak, gilt and painted, a little rubbed.
  turnerGilt: {
    colour: 0x8d7a55,
    bloom: 0xc9b98f,
    hollow: 0x1c1b1c,
    roughness: 0.46,
    metalness: 0.12,
    weather: 0.05,
    painted: true,
  },
  // Glazed tiles of the Maison de Tous, with the figures in ochre render.
  tousTile: {
    colour: 0x6f6d80,
    bloom: 0x9c9a9c,
    hollow: 0x20263c,
    roughness: 0.42,
    metalness: 0,
    weather: 0.1,
    painted: true,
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
  // The lamps of the Pont Alexandre III, 25 years on their piers: brown, darker in the hollows.
  lampBronze: {
    colour: 0x5a4e43,
    bloom: 0x7a7061,
    hollow: 0x1b1713,
    roughness: 0.4,
    metalness: 0.6,
    weather: 0.55,
  },
  // Milles's triton: dark bronze under a blue-green bloom (A46147S, A45691).
  seaBronze: {
    colour: 0x7b8f87,
    bloom: 0xb3c2bb,
    hollow: 0x1f2926,
    roughness: 0.38,
    metalness: 0.6,
    weather: 0.6,
  },
  // Gold leaf on bronze, a few weeks old: Silvestre's faun in Moser's garden (A45406S). Pale where it
  // meets the sky, olive in its own shade.
  leafGold: {
    colour: 0xdcc590,
    bloom: 0xe6d29a,
    hollow: 0x5a451e,
    roughness: 0.32,
    metalness: 0.92,
    weather: 0.03,
  },
  // Stone washed with gold (A47122S, A47125S). In A47125S the relief is .85 as bright as
  // the stone round it and its ground .78, its blue .78 of its red against .92 in the stone.
  courtGilt: {
    colour: 0xa9a18a,
    bloom: 0xc2bca8,
    hollow: 0x7c735c,
    roughness: 0.6,
    metalness: 0.18,
    weather: 0.75,
  },
  // Pale bronze of the girls round the pool, dull gold where it is rubbed (A45501S).
  pondBronze: {
    colour: 0x8b8672,
    bloom: 0xc2bda8,
    hollow: 0x444237,
    roughness: 0.4,
    metalness: 0.45,
    weather: 0.6,
  },
  // Painted plaster on the piers of the arcade: cream fruit over a niche of pale gold (A47099, A45572S).
  arcadePlaster: {
    colour: 0xb7b09c,
    bloom: 0xc3bdac,
    hollow: 0x665a40,
    roughness: 0.84,
    metalness: 0,
    weather: 0.45,
    // Cream over gold in the panel below: the gold shows in every hollow (A47099 enlarged, A45572S).
    low: { under: 2, colour: 0xc6bb97, hollow: 0x7d5f2e },
  },
  // Cream paint with old gold left in the hollows.
  gilt: {
    colour: 0xb7b09c,
    bloom: 0xc3bdac,
    hollow: 0x5e4d2c,
    roughness: 0.84,
    metalness: 0,
    weather: 0.45,
    // The panel below the bunch is a deeper gold than the bunch itself (A45572S).
    low: { under: 2, colour: 0x8c7a56 },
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
  // The doors of L'Illustration: bronze rubbed bright on the high places, dark between (PH1985:0165).
  doorBronze: {
    colour: 0x6c5a3a,
    bloom: 0x7f6e4c,
    hollow: 0x2c2317,
    roughness: 0.42,
    metalness: 0.4,
    weather: 0.3,
  },
  // Bronze kept indoors, nearly black and waxed (photograph 258867).
  gallery: {
    colour: 0x46382b,
    bloom: 0x675947,
    hollow: 0x120e0b,
    roughness: 0.42,
    metalness: 0.6,
    weather: 0.25,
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
  limewash: {
    colour: 0xcbc1a7,
    bloom: 0xd8cfb7,
    hollow: 0x6f6249,
    roughness: 0.92,
    metalness: 0,
    weather: 0.35,
  },
  frieze: {
    colour: 0xcdbf9f,
    bloom: 0xd9cdb0,
    hollow: 0x6f6249,
    roughness: 0.92,
    metalness: 0,
    weather: 0.2,
    painted: true,
  },
  // Against the wall in the sun .39 in A46141S, where green pools in the low places and the high
  // ones are worn to ochre.
  ridgeGlaze: {
    colour: 0x343d2c,
    bloom: 0x7a6c44,
    hollow: 0x14180f,
    roughness: 0.42,
    metalness: 0,
    weather: 0.85,
  },
  // The glaze of the carvings of Colonial Art.
  moss: {
    colour: 0x53543b,
    bloom: 0x787556,
    hollow: 0x2b2e1e,
    roughness: 0.42,
    metalness: 0,
    weather: 0.4,
  },
  // The same glaze where the plate gives the colours.
  mossPlate: {
    colour: 0x99977a,
    bloom: 0xacaa90,
    hollow: 0x6d6b52,
    roughness: 0.5,
    metalness: 0,
    weather: 0.12,
    painted: true,
  },
  olive: {
    colour: 0x7a745c,
    bloom: 0xa39d82,
    hollow: 0x2c2a20,
    roughness: 0.52,
    metalness: 0,
    weather: 0.1,
    painted: true,
  },
  // The panel's paint is its own picture, dark enough to come out less than half as bright as
  // the sunlit wall (A45446S, A46141S). A glossier coat hid the dragon under a grey sheen of sky.
  celadon: {
    colour: 0x55625d,
    bloom: 0x647c73,
    hollow: 0x101b1a,
    roughness: 0.95,
    metalness: 0,
    weather: 0.04,
    painted: true,
  },
  // Colonial Art: green glaze and the dark timber (A46139S).
  // Its carvings that carry the averaged plates as their colour (tools/colonial.py).
  glazed: {
    colour: 0x656552,
    bloom: 0x85866f,
    hollow: 0x24281f,
    roughness: 0.5,
    metalness: 0,
    weather: 0.1,
    painted: true,
  },
  jade: {
    colour: 0x646c55,
    bloom: 0x8a9078,
    hollow: 0x2b3125,
    roughness: 0.36,
    metalness: 0,
    weather: 0.4,
  },
  // The door tablet of Colonial Art: worn gilding on a dark field (A46139S, A46203S).
  wornGilt: {
    colour: 0x6e6238,
    bloom: 0x94864f,
    hollow: 0x211f14,
    roughness: 0.42,
    metalness: 0.25,
    weather: 0.5,
  },
  // Runs of pale glaze over a dark body: the elephants of the court (A46203S). The runs are
  // in each cast's tone map (tools/sculpture/plate/glaze.py), so nothing is added here.
  drip: {
    colour: 0xb4baae,
    bloom: 0xb4baae,
    hollow: 0x2a2729,
    roughness: 0.3,
    metalness: 0,
    weather: 0,
    runs: 0.001,
  },
  treacle: {
    colour: 0x5a4a3c,
    bloom: 0x5a4a3c,
    hollow: 0x120c08,
    roughness: 0.18,
    metalness: 0,
    weather: 0,
    runs: 0.001,
  },
  // Two of the smaller ones, dark blue green against the wall of Indochina (A46141S).
  verdigris: {
    colour: 0x36474c,
    bloom: 0x36474c,
    hollow: 0x161c1b,
    roughness: 0.55,
    metalness: 0,
    weather: 0,
    runs: 0.001,
  },
  // Mud render of the French West Africa pavilion (A45405).
  mud: {
    colour: 0x5c4a40,
    bloom: 0x6b584c,
    hollow: 0x33271f,
    roughness: 0.96,
    metalness: 0,
    weather: 0.4,
  },
  // The same lime where the plate gives the tones.
  limePlate: {
    colour: 0xd9cfb4,
    bloom: 0xe0d7bf,
    hollow: 0xc0b294,
    roughness: 0.92,
    metalness: 0,
    weather: 0.12,
    painted: true,
  },
  // The panel of the two women at Limoges: a cooler white than the lime wall round it, with
  // grey in the cut lines (A45563S). A little darker than the wall in the same light (A47895S).
  coolPlaster: {
    colour: 0xd6d6ce,
    bloom: 0xdfdfd7,
    hollow: 0x5e5e5a,
    roughness: 0.88,
    metalness: 0,
    weather: 0.3,
  },
  // The seal behind Spain: nearly black stone, polished, silver where the sky lies on it (A45638S).
  blackStone: {
    colour: 0x3a3b3b,
    bloom: 0x55575a,
    hollow: 0x1c1c1c,
    roughness: 0.16,
    metalness: 0,
    weather: 0.2,
  },
  // Pale plaster of Nancy's ironworkers, with the tones of the plate.
  nancyPlaster: {
    colour: 0xe0ddd7,
    bloom: 0xe7e5e0,
    hollow: 0xb7b2a9,
    roughness: 1,
    metalness: 0,
    weather: 0.12,
    painted: true,
    tooth: 0.0022,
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
  // Left and right changed over.
  mirrored?: boolean
  // Stretch along the wall.
  wide?: number
  // Distance in metres at which the reduced shape takes over.
  reach?: number
}
// Casts with name-tone.webp: Janniot's and Bernard's from the photograph's own light and
// shade (tools/sculpture/plate.py, tools/bernard, class_seven_relief.py), the others from years outdoors (plate/patina.py).
// The panels of the main gate carry a dark wash in their hollows (tools/honour/tone.py).
export const toned = new Set<string>([
  // Dust in the hollows, from its own shape (tools/sculpture/washed.py): our sun only grazes it.
  'alpes-grapes',
  'court-door-woman',
  'court-garland',
  'court-trunk',
  'court-door-right',
  'court-garden-left',
  'court-garden-middle',
  'court-garden-right',
  'bernard-round-left',
  'bernard-round-middle',
  'bernard-round-right',
  'bernard-left',
  'bernard-middle',
  'bernard-right',
  'classe-seven-left',
  'classe-seven-right',
  'janniot-goujon',
  'nympheas-girl',
  'dejean-accueil',
  'kuna-rytm',
  'sweden-triton',
  'clichy-sword',
  'lawn-nude',
  'lambert-mother',
  'clichy-marble',
  'court-elephant',
  'court-elephant-tusks',
  'gallery-basket-girl',
  'court-builder',
  'honour-trades',
  'honour-dance',
  'honour-seven',
])
// Where the lowest points of the pylons' carvings stand, as panel.py gives them.
const [trophyFoot, prowFoot] = [9.982, 1.681]
// Figure, metres right of the axis and metres up. Made by tools/sculpture/frieze.py. A later
// cut in five pieces (belgian-front-…, tools/belgium) lost to this one when judged: its
// bodies were smooth and its faces melted.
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
// the low openings, where A47136S shows about two robed heads and
// a wreath (belgianCrown.ts) in each.
const SIDE: [string, number, number, number?][] = [
  ['mantle', 2.08, 0.32, 1.08],
  ['walkers', 4.6, 0.32, 1.06],
  ['mantle', 5.85, 0.32, 1.06],
  ['greeting', 7.4, 0.32],
  ['old-woman', 9.4, 0.32],
  ['mother', 12.15, 0.32],
  ['old-woman', 1.5, -0.7, 0.45],
  ['mother', 2.04, -0.7, 0.42],
  ['labourer', 4.9, -0.7, 0.42],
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
// How far the back of the pylon's carving lies from its middle.
const pylonFace = 0.302
// Where the woman with the sword stands, solved from A45571X and A45590 together
// with the gallery and Lambert's fence.
export const swordBearer = { x: 36.29, y: 0.441 + courtFloor, z: 171 }
// Dejean's Welcome on her block before the Porte de la Concorde: `gateRing.statue` in
// cours/plan.ts, enlarged and turned with the gate.
export const welcome: Site = {
  name: "Porte de la Concorde · L'Accueil",
  cast: 'dejean-accueil',
  stuff: 'welcome',
  x: 357.594,
  y: 5.844,
  z: -148.757,
  facing: 95.71,
  scale: 1.3654,
  reach: 45,
}
// One bronze girl sits on each arch round the Nymphéas pool, looking outwards (A45501S,
// A45492, A45520S). The front of her base is flush with the marble. Middle of the ring and
// height of the arch tops: basin and archTop in south/sevresSites.ts and sevresMarble.ts.
export const pondGirls = [45, 135, 225, 315].map((a): Site => ({
  name: `Nymphéas · Seated girl ${a}`,
  cast: 'nympheas-girl',
  stuff: 'pondBronze',
  x: -1.08 + 7.275 * Math.sin((a * Math.PI) / 180),
  y: 2.949,
  z: 295.26 + 7.275 * Math.cos((a * Math.PI) / 180),
  facing: a,
  scale: 1.08,
  reach: 30,
}))
// Joseph Bernard's dance in the court of the French gallery. The State bought it for this
// court and records it there in two parts, so both fronts carry it.
const dancers = (
  [
    [bernard.north, 0],
    [bernard.south, 180],
  ] as const
).flatMap(([z, facing]) =>
  bernardPanels.at.map(({ cast, x }): Site => {
    const s = facing ? -1 : 1
    return {
      name: 'French gallery · Bernard, La Danse',
      cast,
      stuff: 'limestone',
      x: bernard.middle + s * x,
      y: bernardPanels.foot,
      z: z - s * (bernardPanels.sunk - 0.004),
      facing,
      reach: 45,
    }
  }),
)
// The two busts on tapering shafts in Jacques Gréber's garden (A47177). The far one faces north
// in a photograph of the ministry; its head is too small there to read, so the same bust stands twice.
const herms = [-1, 1].map((s): Site => ({
  name: 'Jardin de Gréber · Herm',
  cast: 'greber-herm',
  stuff: 'limestone',
  x: ring.x,
  y: 0,
  z: ring.z + s * herm,
  facing: s < 0 ? 0 : 180,
  reach: 30,
}))
// The two white slabs beside the door of class 7 (tools/class_seven_relief.py). No plate shows
// the wall across the court, whose slabs stay plain.
const slabs = (['left', 'right'] as const).map((side): Site => ({
  name: 'Decorators’ court · Carved slab, ' + side,
  cast: 'classe-seven-' + side,
  stuff: 'limestone',
  x: decorators.middle + decorators.carved[side],
  y: decorators.carved.foot,
  z: decorators.north - decorators.carved.sunk,
  facing: 0,
  reach: 45,
}))
const placed: Site[] = [
  ...dancers,
  ...slabs,
  // The arms of Elizabeth I, carved by Laurence Turner, over the way from the British hall of
  // honour to the gallery (A47908). Its board is in places/britain/rooms.ts.
  {
    name: 'Britain · Arms of Elizabeth I',
    cast: 'elizabeth-arms',
    stuff: 'turnerGilt',
    x: -39.413,
    y: 5.155,
    z: -88.964,
    facing: 95.71,
    reach: 40,
  },
  ...herms,
  ...tousCasts,
  // The nude with mallet and chisel on the pylon of the Cour des Métiers. Two plates show
  // two faces and the same carving on both, so it stands on all four.
  ...[0, 90, 180, 270].map((facing): Site => ({
    name: 'Cour des Métiers · Carving on the pylon',
    cast: 'court-builder',
    stuff: 'courtGilt',
    x: axis + pylonFace * Math.sin((facing * Math.PI) / 180),
    y: 0.98 * courtFrames.yard.k,
    z: courtFrames.yard.z + pylonFace * Math.cos((facing * Math.PI) / 180),
    facing,
    scale: 1.05,
    reach: 30,
  })),
  // The church of the French village. Its frame is outer.Eglise in src/places/outer/plan.ts.
  {
    name: 'Village church · West side of the porch',
    cast: 'eglise-west',
    stuff: 'faience',
    x: -355.161,
    y: 0.1,
    z: -51.735,
    facing: 55.24,
    reach: 40,
  },
  {
    name: 'Village church · East side of the porch',
    cast: 'eglise-east',
    stuff: 'faience',
    x: -351.479,
    y: 0.1,
    z: -52.092,
    facing: -44.16,
    reach: 40,
  },
  {
    name: 'Village church · Cross of the tower',
    cast: 'eglise-cross',
    stuff: 'carvedLime',
    x: -353.316,
    y: 11.16,
    z: -51.874,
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
      stuff: back ? 'giltRed' : 'arcadePlaster',
      x: back ? galerie.heel : galerie.x,
      y: floorAt(z) + 1.273,
      z,
      facing: back ? 90 : -90,
      reach: 45,
    }
  }),
  // The ordinary lamps on the bridge below their glass, two castings. The feet of neighbours
  // are turned by a quarter, as today the ship, the eagle and the letters each face the street
  // somewhere. Which shield faced it on which lamp in 1925 is inferred.
  ...lampSites.flatMap(({ x, y, z }, i) =>
    ['bridge-lamp', 'bridge-lamp-top'].map((cast): Site => ({
      name: 'Pont Alexandre III · Lamp ' + (i + 1),
      cast,
      stuff: 'lampBronze',
      x,
      y: cast === 'bridge-lamp' ? y : y + 1.2 * ordinaryScale,
      z,
      facing: cast === 'bridge-lamp' ? 90 * (i % 4) : 0,
      scale: ordinaryScale,
      reach: 14,
    })),
  ),
  {
    // On tiptoe on a half ball. Sculptor not known.
    name: 'Place Clichy · Woman with a sword',
    cast: 'clichy-sword',
    stuff: 'wornBronze',
    ...swordBearer,
    scale: 1.03,
    facing: 89.5,
    reach: 45,
  },
  {
    // A girl under a scroll of flowers, over a small basin. Sculptor not known. Turned, sized
    // and placed from A45568S and A45590 together, with the gallery.
    name: 'Place Clichy · Marble fountain',
    cast: 'clichy-marble',
    stuff: 'marble',
    x: 37.1,
    y: 0.24 + courtFloor,
    z: 173.5,
    facing: 98,
    reach: 30,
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
    // The draped woman of the western garden, sculptor not known. Shape, size and place from
    // A45591S, A46195S and A46194S together. Her back and the knot of her hair are inferred.
    name: 'Jardin Lambert · Draped woman',
    cast: 'lambert-woman',
    stuff: 'stone',
    x: -20.439,
    y: 0.87,
    z: 163.576,
    facing: 0,
  },
  {
    // Paul Silvestre's faun on the rim of the pool, his back to it. Sized and placed from A45406S;
    // his slab lies there too (`faun` in places/outer/moserPlan.ts).
    name: 'Jardin Moser · Gilded faun',
    cast: 'moser-faun',
    stuff: 'leafGold',
    x: 154.48,
    y: 0.215,
    z: -183.424,
    facing: 90,
  },
  {
    // Janniot's « Hommage à Jean Goujon », from a scan of the original in Lisbon.
    name: 'Collectionneur · Hommage à Jean Goujon',
    cast: 'janniot-goujon',
    stuff: 'limestone',
    x: janniot.x,
    y: salon.group.h,
    z: janniot.z + salon.group.d / 2,
    facing: 180,
  },
  // Joseph Bernard's dancers on the round salon, bent to its wall (tools/rotunda_frieze).
  ...Object.entries(frieze.panels).map(([side, middle]) => ({
    name: 'Collectionneur · Dancers, ' + side,
    cast: 'bernard-round-' + side,
    stuff: 'coated' as const,
    ...ground(0, salon.round.z),
    y: frieze.foot * rise,
    facing: 180 + middle,
    reach: 45,
  })),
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
    // A triton blowing a conch, very likely by Carl Milles (1875 to 1955). Every joint is
    // measured in three plates. The block is in cours/sweden.ts.
    name: 'Sweden · Triton',
    cast: 'sweden-triton',
    stuff: 'seaBronze',
    x: 157.07,
    y: 0.949,
    z: -115.944,
    facing: 85,
    reach: 30,
  },
  {
    // Henryk Kuna's marble « Rytm », on the octagonal block in cours/poland.ts. She
    // moves and shrinks with the pavilion.
    name: 'Pologne · Rytm',
    cast: 'kuna-rytm',
    stuff: 'marble',
    ...rhythm,
    scale: size.poland * 0.92,
    facing: 91.2,
  },
  {
    // White marble before the wall of the French gallery (A47113, and from her side in
    // A45594S and A45595S, which place her). Sculptor not known.
    name: 'French gallery · Girl with a flower basket',
    cast: 'gallery-basket-girl',
    stuff: 'galleryMarble',
    x: line.east.wall - galleryStatues.out,
    y: galleryStatues.height,
    z: line.east.start + 14 * pitch + galleryStatues.along,
    scale: 1.107,
    facing: -90,
    reach: 30,
  },
  ...pondGirls,
  welcome,
  ...gatePanels(),
  ...newspaperTower(),
  ...readers(),
  ...pylonTrophies(),
  ...petitCasts(),
  ...hallCasts(),
  ...nicheStatues(),
  ...courtFigures(),
  ...dutchPanels(),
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
    return {
      name: 'Colonial Art · ' + cast,
      cast: 'colonial-' + cast,
      stuff,
      x,
      y,
      z,
      facing: -bearing - colonial.bearing,
      reach: 60,
    }
  }),
  ...asieCasts.map(({ cast, u, v, y, bearing, mirrored, wide }): Site => {
    const [x, z] = fromAsie(u, v)
    const stuff = cast.startsWith('ridge')
      ? 'ridgeGlaze'
      : cast === 'dragon'
        ? 'celadon'
        : cast.startsWith('porch')
          ? 'olive'
          : cast.startsWith('beast') || cast.startsWith('fret')
            ? 'frieze'
            : 'limewash'
    return {
      name: 'Indochina · ' + cast,
      cast: 'asie-' + cast,
      stuff,
      x,
      y,
      z,
      facing: -bearing - asie.bearing,
      reach: 60,
      mirrored,
      wide,
    }
  }),
  // The ironworkers of Nancy: over both portals, seen from outside and from the ring, and the
  // middle of the same frieze on the two sides of the ring that lead to the wings.
  ...nancyCasts.map((cast): Site => ({
    name: 'Nancy · Ironworkers',
    stuff: 'nancyPlaster',
    reach: 60,
    ...cast,
  })),
  ...nancyPylons.map((cast): Site => ({
    name: 'Nancy · Pylons',
    stuff: 'nancyPlaster',
    reach: 45,
    ...cast,
  })),
  { name: 'Sèvres · The boy of the air', stuff: 'nancyPlaster', reach: 40, ...airRelief },
  // Silvestre's three panels over the doors of the architects' club.
  ...clubCasts.map(({ cast, name, u, v, y, bearing }): Site => {
    const { x, z, bearing: turn } = outer.Club
    const a = (turn * Math.PI) / 180
    return {
      name: 'Club des architectes · ' + name,
      cast,
      stuff: 'clubRender',
      x: x + u * Math.cos(a) - v * Math.sin(a),
      y,
      z: z + u * Math.sin(a) + v * Math.cos(a),
      facing: -bearing - turn,
      reach: 60,
    }
  }),
  // The seal on the lawn behind Spain, seen from both sides in A45637 and A45638S.
  ((): Site => {
    const { x, z, bearing } = outer.Espagne
    const a = (bearing * Math.PI) / 180
    return {
      name: 'Spain · seal of polished stone',
      cast: 'espagne-seal',
      stuff: 'blackStone',
      x: x + seal.x * Math.cos(a) - seal.z * Math.sin(a),
      y: seal.top,
      z: z + seal.x * Math.sin(a) + seal.z * Math.cos(a),
      facing: -bearing - seal.bearing,
      reach: 24,
    }
  })(),
  // Anton Hanak's bronze in the reception room of Austria, seen from the side in photograph 258867
  // and from the front in another of the museum in Vienna. He looks at the door on the avenue.
  ((): Site => {
    const { x, z, bearing } = outer.Autriche
    const a = (bearing * Math.PI) / 180
    return {
      name: 'Austria · bronze by Anton Hanak',
      cast: 'hanak',
      stuff: 'gallery',
      x: x + hanak.x * Math.cos(a) - hanak.z * Math.sin(a),
      y: austriaFront.sill + hanak.block,
      z: z + hanak.x * Math.sin(a) + hanak.z * Math.cos(a),
      facing: 180 - bearing,
      reach: 24,
    }
  })(),
  // Four round the bed look outwards (A46203S), the larger two east along the
  // walk (A45446S).
  ...pierSpots.map((p): Site => elephant('court-elephant', 'drip', p.x, p.z, 0.45, p.turn, 1)),
  ...piers
    .filter((p) => p.holds === 'elephant')
    .map((p): Site =>
      elephant('court-elephant-tusks', p.z > -15 ? 'treacle' : 'drip', p.x, p.z, 0.45, 90, 1.2),
    ),
  ...strays.map((p): Site =>
    elephant(
      p.tusks ? 'court-elephant-tusks' : 'court-elephant',
      p.glaze,
      p.x,
      p.z,
      p.y,
      p.turn,
      p.scale,
    ),
  ),
  ...belgianFrieze(),
  ...cities(),
  ...riviera(),
  ...porcelain(),
]

// Not good enough from every side yet (critique/round.md), so their places stay
// empty. tools/sculpture/round.mjs still draws them.
const resting = new Set([
  // Gréber's busts: face and size hold, nape and neck do not yet (critique/statues/rounds.json).
  'greber-herm',
  'sweden-triton',
  'kuna-rytm',
  'clichy-marble',
  'club-centre',
  'petit-venus',
  'concorde-bordeaux',
  'concorde-nantes',
  'alpes-roses',
  'colonial-lion',
  'colonial-lion-right',
  'hanak',
  'petit-tympanum-low',
  'petit-tympanum-high',
])
export const sites = placed.filter((s) => !resting.has(s.cast) || 'drawResting' in globalThis)

// Limoges: the two women and the spout on its pier, from A45563S.
function porcelain(): Site[] {
  const turn = (limoges.turn * Math.PI) / 180
  const site = (cast: string, name: string, u: number, y: number, v: number, facing: number): Site => ({
    name: 'Limoges · ' + name,
    cast: 'limoges-' + cast,
    stuff: 'limestone',
    x: limoges.site.x + u * Math.cos(turn) + v * Math.sin(turn),
    y,
    z: limoges.site.z - u * Math.sin(turn) + v * Math.cos(turn),
    facing: limoges.turn + facing,
    reach: 30,
  })
  return [
    { ...site('women', 'two women', -0.17, 0.52, -0.03, 90), stuff: 'coolPlaster' },
    // Solved through the camera of A47896S, which looks at it from the north-east. The middle
    // of its foot lies half a metre behind the bird. Its rock stands in a low bank of leaves.
    {
      ...site(
        'peacock',
        'peacock fountain',
        limoges.peacock.x + 0.187,
        0.08,
        limoges.peacock.z - 0.408,
        141.3,
      ),
      stuff: 'peacockStone',
    },
  ]
}
// The garden of the Alpes-Maritimes: its tablet from A46198, and the panels and
// planted boxes of its fountain from A45539. That plate shows the south side. The
// west side has another woman, too small to copy, so the one we know is repeated.
function riviera(): Site[] {
  const turn = (alpes.turn * Math.PI) / 180
  const site = (cast: string, name: string, u: number, y: number, v: number, facing: number): Site => ({
    name: 'Alpes-Maritimes · ' + name,
    cast: 'alpes-' + cast,
    stuff: 'limestone',
    x: alpes.site.x + u * Math.cos(turn) + v * Math.sin(turn),
    y: alpes.terrace + y,
    z: alpes.site.z - u * Math.sin(turn) + v * Math.cos(turn),
    facing: alpes.turn + facing,
    reach: 30,
  })
  const round = [0, 90, 180, 270].map((a): [number, number, number] => [
    a,
    Math.sin((a * Math.PI) / 180),
    Math.cos((a * Math.PI) / 180),
  ])
  const back = pier.apothem - 0.088
  return [
    {
      ...site('grapes', 'grape bearer', niche.x, niche.foot, niche.z - 0.148, 0),
      stuff: 'greystone',
    },
    ...round.map(([a, x, z]) =>
      site('roses', 'woman with roses', back * x, pier.panel.foot, back * z, a),
    ),
  ]
}

// The seated towns round the Place de la Concorde. Bordeaux and Nantes, 40 m from
// the gate, are cast from Blancard's photographs of 1890. The other six are a
// hundred metres off and more, and repeat one of these two until they have their own.
function cities(): Site[] {
  const place = (name: string) => 'Place de la Concorde · ' + name
  return [
    ...towns.map((town, i): Site => ({
      name: place(town.name[0] + town.name.slice(1).toLowerCase()),
      cast: i % 2 ? 'concorde-nantes' : 'concorde-bordeaux',
      stuff: 'stone',
      x: town.at[0],
      y: level + townFoot,
      z: town.at[1],
      facing: -townFacing(town).bearing,
      reach: 60,
    })),
    // Both fountains follow the one that PH73541 shows. The other has figures of the seas.
    ...concordeFountains.map(([x, z]): Site => ({
      name: place('fountain'),
      cast: 'concorde-fountain',
      stuff: 'bronze',
      x,
      y: level + 0.1,
      z,
      facing: -21,
      reach: 60,
    })),
  ]
}

function elephant(
  cast: string,
  stuff: Site['stuff'],
  u: number,
  v: number,
  y: number,
  turn: number,
  scale: number,
): Site {
  const [x, z] = toSite('XI', u, v)
  return {
    name: 'Flower court · elephant',
    cast,
    stuff,
    x,
    y,
    z,
    facing: turn - frames.XI.bearing,
    scale,
    reach: 25,
  }
}

// A man with a mantle and a draped youth, beside the inscription on Italy's
// front (La Construction moderne, 1 November 1925, page 5, and A47919S).
function nicheStatues(): Site[] {
  const turn = (-italyBearing * Math.PI) / 180
  const { x: out, z, sill, foot } = nicheStatue
  return (
    [
      ['left', -out - 0.14, 10, 1.02],
      ['right', out, 0, 1.07],
    ] as const
  ).map(([side, x, look, scale]) => ({
    name: 'Italy · statue in the ' + side + ' niche',
    cast: 'italy-niche-' + side,
    stuff: 'travertine',
    x: italyFront.x + x * Math.cos(turn) + z * Math.sin(turn),
    y: sill + foot,
    z: italyFront.z - x * Math.sin(turn) + z * Math.cos(turn),
    facing: look - italyBearing,
    // Measured on A45523S. The man's arms are wide: he stays a little smaller and
    // further out, to keep his elbow out of the inscription.
    scale,
    reach: 60,
  }))
}

// On the lawn of the Société des artistes décorateurs, A47966S.
function courtFigures(): Site[] {
  const { middle, north, figures } = decorators
  return figures.map(({ cast, stuff, x, z, foot, height, scale, facing }) => ({
    name: 'Decorators · ' + cast.replace('court-', ''),
    cast,
    stuff,
    x: middle + x,
    y: foot + height,
    z: north + z,
    facing,
    scale,
    reach: 45,
  }))
}

// The stone still stands and was copied from a street photograph of today, checked against Rol 753
// (tools/sculpture/pylon_trophies.py). A seated figure hides the pedestal on the side towards the land,
// so that one has no prow. Only the river side of the north-east pylon was read. The others have the
// same parts in the photographs, with other heads and crews, and repeat it, every second one turned over.
function pylonTrophies(): Site[] {
  return pylons.flatMap((p, tower) =>
    [0, 1, 2, 3].flatMap((side) => {
      const facing = 90 * side - p.rot
      const at = (cast: string, y: number, out: number): Site => ({
        name: 'Pont Alexandre III · ' + cast,
        cast,
        // Pale against the wall between the columns too (A73764X, A73765X).
        stuff: 'pylonStone',
        x: p.x + out * Math.sin((facing * Math.PI) / 180),
        y,
        z: p.z + out * Math.cos((facing * Math.PI) / 180),
        facing,
        mirrored: (side + tower) % 2 === 1,
        reach: 45,
      })
      const high = at('pylon-trophy', trophyFoot, 1.355)
      return side ? [high, at('pylon-prow', prowFoot, 2.148)] : [high]
    }),
  )
}

// The terracottas either side of « Le Poète », A46154 and A47175S.
function dutchPanels(): Site[] {
  const { x, scale, face, panels, foot } = dutchEnd
  return ['west', 'east'].map((side, i) => ({
    name: 'Pays-Bas · ' + side + ' panel',
    cast: 'dutch-' + side,
    stuff: 'terracotta',
    x: line.west.post + x + panels[i] * scale,
    y: foot * scale,
    z: line.west.start + 3 * pitch + face + 0.009 * scale,
    facing: 0,
    scale,
    reach: 40,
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
  const at = (
    cast: string,
    x: number,
    y: number,
    z: number,
    look = 0,
    more: Partial<Site> = {},
  ): Site => ({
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
  for (const s of [-1, 1])
    all.push(at(s > 0 ? 'venus' : 'lance', s * (middle + r - pediment.sunk), pediment.foot, 0, s * 90))
  // Beside and over the door.
  for (const s of [-1, 1])
    for (const k of [0, 1])
      all.push(at('fruit', s * 8.07, 6.68 + k * 3.47, 14.15, 0, { scale: 1.127, wide: 0.96 }))
  // In two pieces, so that each keeps its detail.
  all.push(at('tympanum-low', 0, 12.65, 12.2), at('tympanum-high', 0, 12.65 + 4.254, 12.2))
  // Crown, shield and ship of Paris in both gables. The two women beside them,
  // the children over the wing windows and the nudes in the hollows wait for a
  // solve that holds up close (research/petit-palais.md).
  for (const s of [-1, 1]) all.push(at('crest', s * pavilion.axis, 15.417, 10.83))
  // Horns of plenty spill from the ends of the pediment on both bows.
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const a = (k * 11.4 * Math.PI) / 180
      const out = bowRadius - 0.42
      // Seen from outside, k turns right on the south bow and left on the north.
      all.push(
        at(
          s * k > 0 ? 'horn-left' : 'horn-right',
          s * (pavilion.axis + bowCentre + out * Math.cos(a)),
          17.213,
          out * Math.sin(a),
          s * 90 - s * k * 11.4,
        ),
      )
    }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++)
      all.push(
        at(s < 0 ? 'band' : 'band-right', s * 5.155, 6 + k * 2.6, 12.98, 0, {
          scale: 0.963,
          wide: 1.038,
        }),
      )
    all.push(at(s < 0 ? 'arch-left' : 'arch-right', s * 5.155, 16.4, 12.98))
  }
  return all
}

// The carvings over the eight gateways of the Porte d'honneur, on both faces.
// Craftsmen over the first gateway, men hauling and women with bundles over the
// second, and seven figures over the last. The third is too small in every
// photograph, so it repeats the second.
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

// The tower of L'Intransigeant: walls of folded newspapers, three bands with the paper's name and
// the men over its door, all cut from the ironwork maker's print.
// The two women reading, on both bronze doors of the pavilion of L'Illustration.
function readers(): Site[] {
  const a = (illustration.bearing * Math.PI) / 180
  return [1, -1].map((side): Site => {
    const z = side * (weekly.z - 0.03 + 0.004)
    return {
      name: 'L’Illustration · ' + (side > 0 ? 'south door' : 'north door'),
      cast: 'illustration-medallion',
      stuff: 'doorBronze',
      x: illustration.x - z * Math.sin(a),
      y: medallion + 0.006,
      z: illustration.z + z * Math.cos(a),
      facing: (side > 0 ? 0 : 180) - illustration.bearing,
      reach: 18,
    }
  })
}

function newspaperTower(): Site[] {
  const a = (intransigeant.bearing * Math.PI) / 180
  return carvings().map(({ cast, x, y, z, facing, scale, wide }): Site => ({
    name: 'L’Intransigeant · ' + cast,
    cast: 'intransigeant-' + cast,
    stuff: cast === 'men' ? 'paperPorch' : 'paperStaff',
    x: intransigeant.x + x * Math.cos(a) - z * Math.sin(a),
    y,
    z: intransigeant.z + x * Math.sin(a) + z * Math.cos(a),
    facing: facing - intransigeant.bearing,
    scale,
    wide,
    reach: cast.startsWith('cant') ? 25 : 40,
  }))
}

// Pierre Braecke's lost frieze. Positions on the front are read from plate 85.
// A47136S shows robed figures in the openings of the side, too small to tell
// apart, so which one stands where is inferred there.
function belgianFrieze(): Site[] {
  // Front of the upper hall, on its axis, in world metres.
  const { wide, high, deep } = upperHall
  const turn = -84.29,
    way = turn * (Math.PI / 180)
  const x = 22.254 + deep * upperHall.front * Math.sin(way),
    y = 10.676 * high,
    z = -128.673 + deep * upperHall.front * Math.cos(way)
  const site = (cast: string, right: number, rise: number, out: number, side: number): Site => {
    const across = right * (side ? deep : wide),
      up = rise * high
    const a = (turn + side) * (Math.PI / 180),
      [half, middle] = side ? [5.55 * wide, 7.14 * deep] : [0, 0]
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
      scale: high,
      // The camera of A47136S sees the front from 60 m.
      reach: side ? 45 : 90,
    }
  }
  const front = FRONT.map(([cast, across, up]) => site(cast, across, up, 0, 0))
  const sides = [-90, 90].flatMap((side) =>
    SIDE.map(([cast, depth, up, scale]) => ({
      ...site(cast, Math.sign(side) * (depth - 7.14), up, 0, side),
      ...(scale && { scale: scale * high }),
    })),
  )
  return [...front, ...sides, ...towerGroups()]
}

// Marcel Wolfers' bronzes on the tower are about 25 pixels wide in the best
// plate: draped figures close together. Only their mass, height and place are
// known, so they carry no face, hand or fold (tools/sculpture/mass.py).
function towerGroups(): Site[] {
  const { tower } = belgianSteps
  const turn = -84.29 * (Math.PI / 180)
  const at = (
    cast: string,
    across: number,
    up: number,
    deep: number,
    yaw: number,
    scale: number,
  ): Site => {
    // Set on the tower where `belgium` puts it.
    const [x, y, z] = [0.876 * across, 0.865 * up, tower.front + 0.83 * (deep + 33.43)]
    return {
      name: 'Belgique · tower group',
      cast: 'belgian-' + cast,
      stuff: 'bronze',
      x: 22.254 + x * Math.cos(turn) + z * Math.sin(turn),
      y,
      z: -128.673 - x * Math.sin(turn) + z * Math.cos(turn),
      facing: -84.29 + yaw,
      scale: 0.87 * scale,
      reach: 30,
    }
  }
  const [front, back] = [-34.45, -38.93]
  return [
    at('mass-one', -4.3, 24.65, front, -8, 2.05),
    at('mass-one', 4.3, 24.65, front, 24, 2.05),
    at('mass-two', -4.3, 24.65, back, 188, 2.05),
    at('mass-one', 4.3, 24.65, back, 172, 2.05),
    at('mass-one', -6.7, 25.4, -36.69, -90, 1.25),
    at('mass-two', 6.7, 25.4, -36.69, 90, 1.25),
  ]
}
