import { palaisHit } from '../places/city/palaisPlan.ts'
import { petitHeight, petitHit } from '../places/petit/plan.ts'
import { plazaHit } from '../ground/plazaPlan.ts'
import { boutiqueHeight } from '../places/south/brickSites.ts'
import { copenhagenHeight } from '../places/south/copenhagenSites.ts'
import { coursHeight, coursHit, fittedCours } from '../places/cours/plan.ts'
import { inFair } from './fair.ts'
import { inMaitriseGarden, maitriseAt, maitriseGardenHeight } from '../places/maitrise/maitriseGarden.ts'
import { galerie, galerieHeight, inGalerie, walk } from '../places/galerie/layout.ts'
import { maitriseHit, maitriseHeight } from '../places/maitrise/maitriseSites.ts'
import {
  bows,
  width as bowWidth,
  depth as bowDepth,
  turn as chamfer,
  inClichy,
  clichyHeight,
} from '../places/clichy/clichySites.ts'
import { inLambert } from '../places/lambert/lambertSites.ts'
import {
  station,
  transverse,
  railWalk,
  skew,
  railOffset,
  drift,
  waterLevel,
  northBollard,
} from '../archive/surveys/bridgeSurvey.ts'
import { hallOpen } from '../places/italy/plan.ts'
import { quayHit, towerLevel } from '../places/albert/quay.ts'
import { mairieLevel } from '../places/albert/mairiePlan.ts'
import { bourgeoisLevel } from '../places/albert/bourgeoisPlan.ts'
import { boulangerieLevel } from '../places/albert/boulangeriePlan.ts'
import { ecoleLevel } from '../places/albert/ecolePlan.ts'
import { aubergeLevel } from '../places/albert/aubergePlan.ts'
import { tisserandLevel } from '../places/albert/tisserandPlan.ts'
import { pharmacieLevel } from '../places/albert/pharmaciePlan.ts'
import { poissonnerieLevel } from '../places/albert/poissonneriePlan.ts'
import { sabotierLevel } from '../places/albert/sabotierPlan.ts'
import { tousLevel } from '../places/albert/tousPlan.ts'
import { egliseLevel } from '../places/albert/eglisePlan.ts'
import { commissariatLevel } from '../places/outer/commissariatPlan.ts'
import { postesLevel } from '../places/outer/postesPlan.ts'
import { centralLevel } from '../places/outer/centralPlan.ts'
import { restaurantHit } from '../places/albert/restaurantPlan.ts'
import { espagneLevel } from '../places/outer/espagnePlan.ts'
import { level as clubLevel } from '../places/outer/clubPlan.ts'
import { danemarkLevel } from '../places/outer/danemarkPlan.ts'
import { autricheLevel } from '../places/outer/autrichePlan.ts'
import { greceLevel } from '../places/outer/grecePlan.ts'
import { yougoslavieLevel } from '../places/outer/yougoslaviePlan.ts'
import { ussrLevel } from '../places/outer/ussrPlan.ts'
import { moserFloorAt } from '../places/outer/moserPlan.ts'
import { inValley, valleyHeight } from './sunkenGarden.ts'
import { byOratory, oratoryHeight } from './oratory.ts'
import { byReims, reimsHeight } from './reims.ts'
import { asturienneHeight, byAsturienne } from './asturienne.ts'
import { gardenHeight, orsayHit, outer } from '../places/outer/plan.ts'
import { fenceHit } from '../places/gates/fencePlan.ts'
import { africa } from '../places/albert/africaPlan.ts'
import { asie } from '../places/albert/asiePlan.ts'
import { colonial } from '../places/albert/colonialPlan.ts'
import { maghreb } from '../places/albert/maghrebPlan.ts'
import { bankHeight, bankHit, reach } from '../places/albert/quayPlan.ts'
import { hall } from '../places/albert/hallPlan.ts'
import { boatHeight } from '../places/quays/boats/decks.ts'
import { gatesHit } from '../places/gates/plan.ts'
import { cafeHit, jouetHit } from '../places/jouet/plan.ts'
import { hitsLife } from '../kit/furniture/sites.ts'
import { hitsPrimavera, stair } from '../places/primavera/primaveraSites.ts'
import { hitsBritishForecourt } from '../places/britain/garden.ts'
import { britishHeight, britishHit } from '../places/britain/plan.ts'
import { hitsPomoneGarden, pomoneSite } from '../places/pomone/pomoneSeats.ts'
import { relocate, southHit } from '../places/south/sites.ts'
import { laliqueFloor } from '../places/south/gardenPavilionSites.ts'
import { terraceLevel } from '../places/south/jardinSites.ts'
import { hotelFloor } from '../places/south/hotelSites.ts'
import { court as sunkenCourt, courtFloor } from '../places/south/gardenSites.ts'
import { clichyFloor } from '../ground/clichyFloor.ts'
import { terraceFloor } from '../places/south/mulhouseSites.ts'
import { deckHeight } from '../places/south/ironGateSites.ts'
import { inVitrail } from '../places/vitrail/plan.ts'
import { courtHeight } from '../places/south/courtSites.ts'
import { liliesHeight, terraceHeight } from '../places/south/sevresSites.ts'
import plan from './places.json' with { type: 'json' }
import { arches } from '../places/bridge/bridgeArches.ts'
import portals from '../places/bridge/shops/portals.json' with { type: 'json' }
import { lawnHeight, lawnRoom } from '../ground/lawnGround.ts'
import { floorHeight, solidAt } from './solidGround.ts'
import { illustration, illustrationHeight, illustrationHit } from '../places/illustration/plan.ts'
import { intransigeantHit } from '../places/intransigeant/plan.ts'
import { nacrolaque, nacrolaqueHeight, nacrolaqueHit } from '../places/nacrolaque/plan.ts'
import { quayDepth, quayHeight, quayRoom, underHeight, underRoom } from './quayFloor.ts'
export { portals }

// Eye above the local walking surface. Bookmarks and photographic lenses own their heights.
export const walkingEye = 1.62

// The eastern row is a mirror image of itself about eastAxis, 2.05 m north of
// midspan. The April views of Rol 750 put both halves on one interval of
// 10.4 m between tall shafts. See research/bridge-survey/symmetry.md.
// All distances below are measured from midspan and stay positive.
export const eastAxis = -2.05
const eastPitch = 10.4
// A45530 and Plan V agree on a narrower central passage in this row.
export const { eastern: eastCentral } = arches
const eastFirst = 9.65
const eastRow = (sign: number) => [0, 1, 2, 3].map((i) => sign * eastAxis + eastFirst + i * eastPitch)
// Mirror of eastSouthCenter. The passage repeats the other three openings.
export const eastNorthCenter = -49.9
const eastNorth = {
  edges: [
    eastCentral.half - eastAxis,
    -eastNorthCenter - portals.south.half,
    -eastNorthCenter + portals.south.half,
    64.1,
  ],
  piers: [...eastRow(-1), 56.6],
}

// Rol 751 × A73764X locate the west opening independently of the
// DELZA end on the other row. Distances remain positive away from midspan.
export const westAxis = 2.27
// The northwestern lip and soffit in Rol 751 repeat the broad southern section.
export const westNorthCenter = -44.92
const westNorth = {
  edges: [
    portals.central.half - westAxis,
    -westNorthCenter - portals.south.half,
    -westNorthCenter + portals.south.half,
    61.5,
  ],
  piers: [7.34, 17.5, 27.65, 37.72, 52.12],
}
// A45593S. The near standard and the slender post through the name
// are separate objects. Foot positions estimated from the pavement.
export const lambertPosts = [
  { x: -10.04, z: 73.04, height: 4.53 },
  { x: 6.95, z: 129.7, height: 6.5 },
]
// Plan V, plot 40. The two outboard corner piers belong to the bank
// frontage. The ordinary north jamb of this block still meets the portal.
export const redfernSite = {
  x: -11.9,
  z: 64.55,
  half: 4.57,
  opening: 5.5,
  sideStart: 57.3,
  sideEnd: 62.35,
}
const westSouth = {
  edges: [
    portals.central.half + westAxis,
    portals.south.center - portals.south.half,
    portals.south.center + portals.south.half,
    redfernSite.z,
  ],
  piers: [12.25, 22.61, 32.81, 43.01, 56.56],
}
// Plan V, plot 39. The counterpart of Redfern has the same two corner
// piers and 5.5 m opening. A.P. 27 shows both fronts together.
export const dimSite: typeof redfernSite = {
  x: 11.4,
  z: 60,
  half: 4.57,
  opening: 5.5,
  sideStart: 53.24,
  sideEnd: 57.8,
}
export const landingAt = (x: number) => (x < 0 ? redfernSite : dimSite)
export const eastSouthCenter = 45.8
const eastSouth = {
  edges: [
    eastCentral.half + eastAxis,
    eastSouthCenter - portals.south.half,
    eastSouthCenter + portals.south.half,
    dimSite.z,
  ],
  piers: [...eastRow(1), 52.5],
}
export function galleryAt(z: number, x: number) {
  if (x < 0) return z < 0 ? westNorth : westSouth
  return z < 0 ? eastNorth : eastSouth
}
export const centralAt = (x: number) =>
  x < 0 ? { opening: portals.central, axis: westAxis } : { opening: eastCentral, axis: eastAxis }
export const sideCenterAt = (z: number, x: number) =>
  x < 0 ? (z < 0 ? westNorthCenter : portals.south.center) : z < 0 ? eastNorthCenter : eastSouthCenter

// The trees behind the western screen of the main gate. Postcard RP-F-2012-96-155 shows five upright,
// dense heads from the roof of the Petit Palais, and its camera is solved: each stands on its line of
// sight with its top. How far back they stand on that line comes from 696 and A46137S, which show the
// row against the clock tower. The species is inferred.
export const clockGrove = [
  { x: -23.6, z: -157.7, height: 19.9, angle: 0.32, width: 0.66, round: true, exact: true },
  { x: -24.4, z: -165.4, height: 18.9, angle: 3.21, width: 0.64, round: true, exact: true },
  { x: -24, z: -171, height: 19.3, angle: 1.9, width: 0.62, round: true, exact: true },
  { x: -24.2, z: -177, height: 21.2, angle: 5.23, width: 0.62, round: true, exact: true },
  { x: -23.8, z: -181.4, height: 14.7, angle: 4.1, width: 0.6, round: true, exact: true },
]
// Solved from A46338S, A46138S and A47920 together, see research/atlas/honour.md.
// CNAM-III-5 and the detailed plan show the last gateway of each side wider.
export const honourGate = { inner: 7.12, pitch: 6.72, last: 8.09, run: 11.09 }
export const honourWidth = (k: number) => (k === 3 ? honourGate.last : honourGate.pitch)
const gateFront = -162.6
export const honourPlace = { x: -0.22, z: gateFront - 1.5 * honourGate.run }
// Standing things around the gate, read off postcard 696 through its fitted
// camera. Expect about two metres of error. Radius is the walking clearance.
export const forecourt = {
  // On the island, then either side of the gate (A47920, A46138S).
  masts: [
    // Tall street lamps. A45523S, A45525 and 696 sight the first from three
    // sides, on the paved island, and the last two the one by the west kerb.
    // The eastern one is on the detailed plan only, just outside A45525.
    { x: -13.8, z: -132.9, h: 9.1, r: 0.5, banded: false },
    { x: -20.7, z: -112.5, h: 7.8, r: 0.5, banded: false },
    { x: 13.8, z: -134.4, h: 7.8, r: 1.75, banded: false },
    { x: 18.3, z: -156.1, h: 21.5, r: 0.95, banded: true },
    { x: -16.3, z: -156.7, h: 21.5, r: 0.95, banded: true },
  ],
  lamps: [
    // Its foot on the pavement in A46137S. 696 puts it 2 to 3 m nearer the road.
    { x: -12.3, z: -198.4, r: 0.4 },
    { x: 10.2, z: -196.6, r: 0.4 },
    { x: -8.7, z: -227.5, r: 0.4 },
    { x: 10.2, z: -222.5, r: 0.4 },
  ],
  // Two on the lawn, the old one in front of a younger. Their feet are where 696
  // and CCA 361426, a print from the pavement by the Petit Palais, cross.
  cedars: [
    { x: 15.1, z: -202, r: 0.7 },
    { x: 14.9, z: -192, r: 0.4 },
  ],
  // Iron piers of the carriageway. Each outer pair carries a shut gate (A46338S).
  piers: [-6.5, -3.14, 2.7, 5.85].map((x) => ({ x, z: gateFront, r: 0.45 })),
}
const forecourtStems = [
  ...forecourt.masts,
  ...forecourt.lamps,
  ...forecourt.cedars,
  ...forecourt.piers,
  // The board with its parasol, the postcards and the other lamp.
  { x: -15.75, z: -195, r: 0.7 },
  { x: -16.3, z: -199.1, r: 0.85 },
  { x: 34.2, z: -204.9, r: 0.4 },
  { x: -24.1, z: -135, r: 0.4 },
  // Fence and clipped boxes before the last eastern gateway (CNAM-III-5).
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => ({ x: 40.3 - i * 1.16, z: -200.3, r: 0.75 })),
  ...[0, 1, 2, 3, 4, 5].map((i) => ({ x: 26.5 - i * 0.76, z: -199.3 + i * 1.18, r: 0.75 })),
  // The shut leaves between them.
  ...[-5.9, -5.3, -4.7, -4.1, 3.3, 3.8, 4.3, 4.8, 5.3].map((x) => ({ x, z: gateFront, r: 0.4 })),
]

// The plan distributes 44 tenants at a nominal pitch. The photographs
// constrain the actual extent of the runs. See research/portal-study.md.
export const places = plan.map((p) => {
  if (p.kind === 'honour') return { ...p, ...honourPlace, w: 73, d: 35.6, h: 12.64 }
  // Hall, entrance and coach stand together, about the clock tower in outer/plan.ts.
  if (p.kind === 'tourism') return { ...p, x: -34.8, z: -173.5, w: 14.4, d: 33.2, h: 29.1, rot: 0 }
  // Keep the original plan separately from the measured display positions.
  if (p.ref === '44') {
    const bow = bows[p.z < 170 ? 0 : 1]
    return { ...p, x: bow.x + bowWidth / 2, z: bow.z + chamfer - bowDepth / 2, w: bowWidth, d: bowDepth }
  }
  // Three ground photographs and the aerial plan of May 1925 agree to 0.4 m.
  if (p.kind === 'pomone') return { ...p, ...pomoneSite }
  if (p.ref === '46') return { ...p, x: 14.9, z: 137.07, w: 8.16, d: 13.9, h: 6.51 }
  // Traced from the official plan, see albert/plan.ts.
  if (p.ref === '125')
    return { ...p, ...africa.box, w: 26.6, d: 22.6, h: africa.peak, rot: africa.bearing }
  if (p.ref === '126') return { ...p, ...asie.box, w: 25.8, d: 26, h: 12.56, rot: asie.bearing }
  if (p.ref === '127') return { ...p, ...colonial.box, w: 27.3, d: 21.5, h: 12.3, rot: colonial.bearing }
  if (p.ref === '124') return { ...p, ...maghreb.box, w: 57.1, d: 13.6, h: 8.85, rot: maghreb.bearing }
  if (p.ref === '123')
    return { ...p, ...hall.box, w: hall.long, d: 2 * hall.half, h: hall.peak, rot: hall.bearing }
  if (p.kind !== 'shops') return relocate(p)
  const { edges } = galleryAt(p.z, p.x)
  const i = p.d > 20 ? 0 : 2
  return { ...p, z: (Math.sign(p.z) * (edges[i] + edges[i + 1])) / 2, d: edges[i + 1] - edges[i] }
})
export type Place = (typeof places)[number]
export const rad = Math.PI / 180
export const banks = (x: number) => -x * 0.1
// South bank coordinates along the quay and inland from z + 0.1x = 56.
// The western setback opens the view below plot 55. The last retaining
// return on the eastern side meets plot 54.
// West of -140 it runs on under the deck of the carousel (river/carrousel.ts).
// Its west end is the corner where the railing of the street begins in D-117_0035.
export const westApron = { start: -176.9, end: -65, back: 21.4 }
// Stairs from the street to the lower quays, mirrored about the bridge.
export const quaySteps = { head: 33.9, landing: [39.3, 41.4], tail: 46.8, near: 17.05, far: 21.4 }
export const eastApron = {
  start: 27,
  turn: 31.75,
  step: quaySteps.head,
  end: 79,
  // The parapet stops on the west side of plot 54, whose rear stands on solid
  // quay as far as its east side.
  hall: 85.77,
  // The low quay runs on under plots 54 and 53 to a spit of rough land by the
  // Concorde (A-144_0029, A-145_0002), and the terrace behind it a little farther.
  // See eastQuay.ts.
  quayEnd: 288.6,
  underHall: 340,
  lip: 12.65,
  ledge: 17.4,
  back: 21.4,
}

// Inland from z + .1x = -56. The curved return reaches the first flight
// at head. End lies just outside the western foundation of plot 62.
export const northApron = { start: 27, lip: 12.65, head: 34.4, edge: 18.15, back: 22.1, end: 52.8 }
// From the stairs to the east side of Austria the low platform runs on under the terraces of the
// Japanese restaurant and the Austrian pavilion, which stand on piles in the photographs. The
// street wall stands back behind it.
export const underTerraces = { start: 51.5, end: 108.3, back: 13.2 }
// East of the low platform the old river wall ran straight on to the Concorde.
// Plan VI draws the edge of the tram's ledge 12 to 13 m behind the edge of the
// platform, the rails at 14 to 18 m, a row of trees at 20.5 m and the parapet of
// the street at 22.5 m. Rol 100133 shows the same order, see river/tramway.ts.
// The low platform itself goes on beside the ledge as far as `quay`, a step
// lower: A-145_0002 shows both from the end of the Austrian terrace, with the
// two tracks, their trees and the shade of the step.
// Its outer corner is round, `round` metres in radius.
// From `climb` on the line rises to the street and moves inland, and the wall with it, as far
// as `turn`. It meets the street at `end`. Measured in A-144_0005 and D-117_0002 together.
export const farBank = {
  start: 108.3,
  quay: 143,
  round: 4,
  back: 13.2,
  street: 22.3,
  climb: 255,
  turn: 300,
  inner: 24.3,
  end: 376,
  ledge: -5.7,
}
// The street's edge above the river here, inland from the line of the bank. Past the head of the
// ramp the wall of the street runs out towards the Pont de la Concorde.
export const farWall = { from: [384.5, 15.8], to: [454.58, -23.01] } as const
export function farStreet(a: number) {
  const { street, climb, turn, inner, end } = farBank
  if (a < end) return street + (inner - street) * Math.max(0, Math.min(1, (a - climb) / (turn - climb)))
  const { from, to } = farWall
  return from[1] + ((to[1] - from[1]) * (Math.max(a, from[0]) - from[0])) / (to[0] - from[0])
}
// How far the edge of the low platform lies toward the river from z + .1x = -56. One straight line
// from the lamp of the landing (1.3 m, with it) to the round end, on plan VI and in D-117_0024.
export const northEdge = (a: number) =>
  1.3 - ((a - northApron.start) * 2.4) / (farBank.quay - northApron.start)
// West of the bridge the low platform ran on in one line as far as the Pont
// des Invalides, with the street wall behind it. A45418 and the photograph
// from the air of 24 May 1925. The wall is set to meet the head of the stairs.
// Where the bank steps down to a low quay along the Cours Albert Ier.
export const lowerQuayRun = [reach.west, reach.east] as const
// Where the road of the Pont des Invalides crosses the edge of the bank.
export const invalidesRoad = [-244.4, -227.3] as const
export const farWest = { start: -216, end: -50, back: 21.7 }
export function northReturn(a: number) {
  const { start, lip, head, edge } = northApron
  const t = Math.max(0, Math.min(1, (a - start) / (head - start)))
  return lip + (edge - lip) * t * t
}

// Permanent footprints measured at the caps, with clearance at the wider plinth.
export const pylons = [
  [-24.194, -65.562],
  [24.211, -70.762],
  [-24.196, 70.743],
  [24.18, 65.581],
].map(([x, z]) => ({
  x,
  z,
  w: 5.5,
  d: 5.5,
  h: 18.99,
  rot: (z < 0 ? 180 : 0) - Math.atan(skew) / rad,
}))

// Keep the galleries level across their width. Ease out to the oblique rail.
export function deck(x: number, z: number) {
  if (Math.abs(x) >= 21 || Math.abs(z) >= 70) return 0
  const blend = Math.max(0, Math.min(1, (Math.abs(x) - 14.5) / 5))
  return Math.max(0, railWalk(z + blend * (station(x, z) - z)) - 0.174)
}
// Behind the shops the old pavement of the bridge ran on a step lower, and fell from the rail to
// the kerb of 1925. A45530 shows that kerb 12 cm high, half a metre before the piers, with every
// lamp's shadow broken on it. On the western side it is inferred.
export const oldWalk = { kerb: 15.45, drop: 0.12, rail: 19.4, end: 50, fade: 56 }
export function walkFall(x: number, z: number) {
  const { kerb, drop, rail, end, fade } = oldWalk
  const a = Math.abs(x)
  if (a <= kerb || a >= rail) return 0
  const t = Math.max(0, Math.min(1, (fade - Math.abs(z)) / (fade - end)))
  return (-drop * t * t * (3 - 2 * t) * (rail - a)) / (rail - kerb)
}
export const deckSlope = (z: number) => (deck(0, z - 1) - deck(0, z + 1)) / 2

// Shared by the built stair, walking surface and collision boundaries.
export const pomoneSteps = {
  foot: 42.92,
  center: 136.31,
  width: 5.35,
  tread: 0.28,
  count: 5,
  terrace: 0.634,
  north: 128.05,
  south: 141.62,
  back: galerie.x,
  pad: 0.45,
}
const british = places.find((p) => p.ref === '76' && p.w > 40)!
const belgianSite = places.find((p) => p.ref === '75')!
export const belgianSteps = {
  front: belgianSite.w / 2,
  // Metres, solved from three photographs, the slanted air photograph and plan VII together.
  // The pieces in belgium.ts are drawn in the units of one plate and set to these sizes.
  count: 5,
  tread: 0.41,
  rise: 0.113,
  // Steps run the full width of the building and end at low walls (A47136S, plan VII).
  foot: 2.65,
  stepWidth: 14.75,
  cheek: { width: 0.65, height: 1.13, back: -10.9 },
  porch: 3.77,
  sideWing: { half: 7.74, front: -1.52, back: -9.62 },
  // Clipped hedge along the south side, and the lamp before it.
  hedge: { x: 8.75, half: 0.36, from: 2.8, to: -27 },
  lamp: { x: 15.7, z: -0.17 },
  lantern: { x: 11.99, z: -7.46 },
  gallery: { half: 6.67, back: -29.9 },
  tower: { half: 6.13, front: -29.34, back: -34.75 },
  // The garden hall behind the tower with its bay, the well and the plot round them.
  // Solved from A46130S and A73770X (belgianGarden.ts).
  rear: { half: 4.5, front: -34.75, back: -41 },
  bay: { half: 3, front: -41.8 },
  well: { x: -4.65, z: -45.5 },
  garden: [
    [-8.4, -51.6],
    [-8.8, -35.2],
    [-4.6, -35.2],
    [-4.6, -41.05],
    [-3.1, -41.05],
    [-3.1, -41.9],
    [3.1, -41.9],
    [3.1, -41.05],
    [4.6, -41.05],
    [4.6, -35.2],
    [7.2, -35.2],
    [7.2, -49.6],
    [1.5, -50.7],
    [-2.8, -51.5],
  ] as [number, number][],
}
// The stand for visits of Paris, in Belgium's frame: x to the south, z towards the
// avenue, from the middle of the pier under its mast. That is (39.7, -114.6) in the
// fair's metres, where plan VII and the air photograph A-144_0025 put it.
export const visitStand = {
  x: 15.74,
  z: -15.96,
  scale: 1,
  room: { from: 1, to: 3.5, half: 1.15 },
  // Outline of the roof, blunt towards the avenue.
  roof: [
    [-1.45, -3.85],
    [-1.5, 0],
    [-1.3, 0.5],
    [-0.65, 0.75],
    [0.65, 0.75],
    [1.3, 0.5],
    [1.5, 0],
    [1.45, -3.85],
  ],
}
const italy = places.find((p) => p.ref === '83')!
const italyCos = Math.cos(italy.rot * rad),
  italySin = Math.sin(italy.rot * rad)
export const italySteps = {
  // Metres from the middle of the plan to the front, then to the lowest riser.
  front: 19.8,
  foot: 22.54,
  tread: 0.37,
  rise: 0.15,
  count: 5,
  half: 3.25,
  spread: 0.3,
}

// Entrance section in the rotated hall frame. The last three nosings meet
// a 45° splay between the landing and the octagonal display cases.
const frontSite = places.find((p) => p.kind === 'pomone')!
const foot = 12.2,
  tread = 0.28,
  throat = foot - 8 * tread
const caseBack = 10.685,
  inner = 3.735,
  halfHead = inner - (caseBack - throat)
export const pomoneFront = {
  foot,
  tread,
  throat,
  caseBack,
  caseX: 4.66,
  caseZ: 11.06,
  hip: 0.66,
  inner,
  halfHead,
  landing: 1.42,
  widths: [
    9.48,
    8.76,
    8.052,
    8.052,
    8.052,
    8.052,
    2 * halfHead + 4 * tread,
    2 * halfHead + 2 * tread,
    2 * halfHead,
  ],
  hinge: 2.61,
  jamb: 7.1,
  leaf: 2.2,
}

// The hall inside, measured from its middle: `right` as one faces the rear
// wall and `front` towards the doors. Visitors keep to the hall, as the ropes
// in the photograph did, and come and go by the open door on the left.
function inPomoneHall(right: number, front: number, pad: number) {
  // The door is narrow, so shoulders may come close to its frame.
  const near = Math.min(pad, 0.24)
  if (front > 6.3) return front < 7.7 && Math.abs(right + 1.54) < 0.47 - near
  const x = Math.abs(right)
  if (front < -4.75 + near || x > (front > 4.1 && front < 6.2 ? 4.9 : 4.75) - near) return false
  if (x - front > 7.5 - 1.42 * near) return false
  // Fountain with its benches and planters.
  if (Math.hypot(right, front) < 1.55 + near && Math.max(x, Math.abs(front)) < 1.29 + near) return false
  // Four showcases, turned by 45 degrees.
  if (x + Math.abs(front < 0 ? front + 1.77 : front - 2) < 9 && x > 0.8) {
    const d = Math.abs(x - 1.89) + Math.abs(front < 0 ? front + 1.77 : front - 2)
    if (d < 0.5 + 1.42 * near) return false
  }
  // The two columns, the doors and the feet of the stairs.
  if (Math.hypot(x - 2.9, front - 5.1) < 0.23 + near) return false
  return x < 2.75 || front < 5.9 - near
}

function onFrontStair(r: number, d: number, pad: number) {
  const { jamb, hinge, leaf, widths, hip, caseX, caseZ } = pomoneFront
  const reach = r - pad
  // Keep the visitor in front of the closed entrance, between the swung
  // leaves. The nearer edge of the walking body must fit the narrower tread.
  if (reach < jamb + 0.06) return false
  if (reach < jamb + leaf + 0.04) return d + pad < hinge - 0.04
  const k = Math.max(0, Math.min(widths.length - 1, Math.floor((foot - reach) / tread)))
  if (reach < caseZ + hip && d + pad >= caseX - hip) return false
  // Offset the line perpendicular to the diagonal stone cheek.
  if (d + pad >= halfHead + Math.max(0, r - throat - (Math.SQRT2 - 1) * pad)) return false
  return d + pad < widths[k] / 2
}
// Two folding seats projected onto the raised landing from A45572S.
export const southSeats = [
  [49.6, 213.8, -78],
  [49.02, 214.15, 88],
]
// A reclining board and a striped post stood in front of the last bays.
export const endFixtures = {
  // Seen in A45572S past the open south end of the arcade, with the trees of the
  // street behind it. A jar hides its foot, so its distance is inferred.
  post: { x: 62, z: 238.2 },
}

// Ease the eye down where the footway meets the embankment. The pier
// width and the cambered road end at different lines on the plan.
export function groundHeight(x: number, z: number) {
  if (z < -255 && z > -281 && x > 30 && x < 47) return petitHeight(x, z)
  if (x > 30 && x < 39 && z > -165 && z < -156) {
    const c = Math.cos(illustration.bearing * rad),
      s = Math.sin(illustration.bearing * rad)
    const [dx, dz] = [x - illustration.x, z - illustration.z]
    return illustrationHeight(dx * c + dz * s, dz * c - dx * s)
  }
  if (x > 32 && x < 42 && z > -178 && z < -169)
    return nacrolaqueHeight(x - nacrolaque.x, z - nacrolaque.z)
  if (x > 21 && x < 62 && z >= walk.south && z < 250) {
    const platform = Math.max(
      maitriseGardenHeight(x, z),
      maitriseHeight(x - maitriseAt.x, z - maitriseAt.z),
    )
    if (platform > 0) return platform
  }
  if (z > 508) return courtHeight(x, z)
  if (x > 11 && x < 35 && z > 455 && z < 477) {
    const floor = laliqueFloor(x, z)
    if (floor > 0) return floor
  }
  if (x > -36 && x < -14 && z > 308 && z < 321) {
    const floor = hotelFloor(x, z)
    if (floor > 0) return floor
  }
  if (x < -58 && x > -63 && z > 244 && z < 272) return deckHeight(x, z)
  if (Math.abs(z - sunkenCourt.z) < sunkenCourt.half && Math.abs(x - sunkenCourt.x) < sunkenCourt.half)
    return courtFloor(x, z)
  if (z > 250 && z < 282) return terraceHeight(x, z)
  if (z > 286 && z < 304 && x > -10 && x < 7.4) return liliesHeight(x, z)
  if (x < -14 && x > -27 && z > 347 && z < 359) return terraceFloor(x, z)
  if (x > -60.5 && x < -23.5 && z > -98.9 && z < -75.9) {
    const c = Math.cos(british.rot * rad),
      s = Math.sin(british.rot * rad)
    const step = britishHeight(
      (x - british.x) * s - (z - british.z) * c,
      (x - british.x) * c + (z - british.z) * s - british.w / 2 + 1.75,
    )
    if (step > 0) return step
  }
  if (x > -106 && x < -68 && z > -128.4 && z < -101.4) {
    const { x: X, z: Z, bearing } = outer.URSS
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = ussrLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -179 && x < -163 && z > -166 && z < -147) {
    const { x: X, z: Z, bearing } = outer.Commissariat
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = commissariatLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -232 && x < -203 && z > -119 && z < -86) {
    const { x: X, z: Z, bearing } = outer.Postes
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = postesLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -189 && x < -185 && z > -75 && z < -69) {
    const { x: X, z: Z, bearing } = outer['Central téléphonique']
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = centralLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -188 && x < -164 && z > -122 && z < -94) {
    const { x: X, z: Z, bearing } = outer.Espagne
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = espagneLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (byReims(x, z)) return reimsHeight(x, z)
  if (byAsturienne(x, z)) return asturienneHeight(x, z)
  if (byOratory(x, z)) return oratoryHeight(x, z) || (inValley(x, z) ? valleyHeight(x, z) : 0)
  if (inValley(x, z)) return valleyHeight(x, z)
  const sunk = moserFloorAt(x, z)
  if (sunk < 0) return sunk
  if (x > 108 && x < 168 && z > -240 && z < -170) {
    const { x: X, z: Z, bearing } = outer.Club
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = clubLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -362 && x < -344 && z > -70 && z < -52) {
    const { x: X, z: Z, bearing } = outer.Eglise
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = egliseLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -396 && x < -380 && z > -64 && z < -44) {
    const { x: X, z: Z, bearing } = outer.Mairie
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = mairieLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -153 && x < -142 && z > -106.5 && z < -102.5) {
    const { x: X, z: Z, bearing } = outer.Yougoslavie
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = yougoslavieLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > 74 && x < 109 && z > -114 && z < -64) {
    const { x: X, z: Z, bearing } = outer.Autriche
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = autricheLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -160 && x < -144 && z > -84 && z < -69) {
    const { x: X, z: Z, bearing } = outer.Grèce
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = greceLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -144 && x < -121 && z > -88 && z < -69) {
    const { x: X, z: Z, bearing } = outer.Danemark
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = danemarkLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -331 && x < -318 && z > -56 && z < -45) {
    const { x: X, z: Z, bearing } = outer.Pharmacie
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = pharmacieLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -381 && x < -374 && z > -71 && z < -65) {
    const { x: X, z: Z, bearing } = outer.Poissonnerie
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = poissonnerieLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -331 && x < -322 && z > -62 && z < -55) {
    const { x: X, z: Z, bearing } = outer.Sabotier
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = sabotierLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -412 && x < -400 && z > -57 && z < -43) {
    const { x: X, z: Z, bearing } = outer.Bourgeois
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = bourgeoisLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -405 && x < -390 && z > -57 && z < -44) {
    const { x: X, z: Z, bearing } = outer.Tisserand
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = tisserandLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -422 && x < -408 && z > -63 && z < -49) {
    const { x: X, z: Z, bearing } = outer.Auberge
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = aubergeLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -432 && x < -419 && z > -60 && z < -48) {
    const { x: X, z: Z, bearing } = outer.Boulangerie
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = boulangerieLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -402 && x < -382 && z > -40 && z < -24) {
    const { x: X, z: Z, bearing } = outer.Ecole
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = ecoleLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -384 && x < -365 && z > -63 && z < -45) {
    const { x: X, z: Z, bearing } = outer.Tous
    const c = Math.cos(bearing * rad),
      s = Math.sin(bearing * rad)
    const level = tousLevel((x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s)
    if (level > 0) return level
  }
  if (x > -30 && x < -22 && z > 442 && z < 447) return terraceLevel(x, z)
  const low = towerLevel(x, z) || boatHeight(x, z) || bankHeight(x, z)
  if (low) return low
  const portico = coursHeight(x, z) || gardenHeight(x, z)
  if (portico) return portico
  const danish = copenhagenHeight(x, z)
  if (danish !== undefined) return danish
  const shops = boutiqueHeight(x, z)
  if (shops > 0) return shops
  const gallery = galerieHeight(x, z)
  if (gallery > 0) return gallery
  const terrace = clichyHeight(x, z)
  if (terrace) return terrace
  if (x > 15.3 && x < 25.3 && z > -143.7 && z < -118.7) {
    const { front, foot, tread, rise, count, stepWidth, sideWing } = belgianSteps
    const a = belgianSite.rot * rad,
      c = Math.cos(a),
      s = Math.sin(a)
    const u = -(x - belgianSite.x) * c - (z - belgianSite.z) * s - front
    const side = Math.abs((z - belgianSite.z) * c - (x - belgianSite.x) * s)
    // The landing runs on beside the porch, up to the walls of the wings.
    if (u > sideWing.front && side < stepWidth / 2)
      return rise * Math.max(0, Math.min(count, (foot + tread / 2 - u) / tread))
  }
  if (x > -39.3 && x < -21.3 && z > -132.6 && z < -112.6) {
    const { foot, tread, rise, count, half, spread } = italySteps
    const u = (x - italy.x) * italyCos + (z - italy.z) * italySin
    const side = Math.abs((z - italy.z) * italyCos - (x - italy.x) * italySin)
    // The entrance hall lies level with the top step.
    if (u < italySteps.front) return u > italySteps.front - 14 && side < 8.4 ? rise * count : 0
    // Ramp through the centres of the five steps, which also turn the corners.
    return (
      rise *
      Math.max(0, Math.min(count, (foot + tread / 2 - u) / tread, (half + spread / 2 - side) / spread))
    )
  }
  const u = frontSite.x - x,
    v = frontSite.z - z
  const front = (u + v) / Math.SQRT2,
    right = (u - v) / Math.SQRT2
  if (front < pomoneFront.jamb + 0.4 && inPomoneHall(right, front, 0)) return pomoneFront.landing
  if (u > 0 && v > 0 && u < 14 && v < 14) {
    const r = front,
      d = Math.abs(right)
    const { landing, widths, jamb } = pomoneFront
    // The walking plane crosses the middle of each tread. The falloff
    // lies behind the collision boundary, for cameras flying over the sides.
    const progress = (foot + tread / 2 - r) / (widths.length * tread)
    const half = Math.min(widths[0] / 2, halfHead + Math.max(0, r - throat))
    return landing * Math.max(0, Math.min(1, progress, (half - d) / 0.4, (r - jamb) / 0.4))
  }
  if (x > 41 && x < 62.5 && z > 126 && z < 143) {
    // Interpolate through the centres of the five treads. Fade inside
    // the perimeter collision buffer so an aerial camera also crosses smoothly.
    const { foot, tread, count, terrace, north, south, pad } = pomoneSteps
    const wall = z > south ? walk.west : galerie.wall
    const progress = (x - foot + tread / 2) / (count * tread)
    return (
      terrace *
      Math.max(
        0,
        Math.min(
          1,
          progress,
          (wall - x) / pad,
          (z - north) / pad,
          x > walk.west ? 1 : (south - z) / pad,
        ),
      )
    )
  }
  if (z > 143 && z < 218 && x > 22) return clichyFloor(x, z)
  const edge = Math.max(
    0,
    Math.min(
      1,
      (21 + 2.5 * Math.min(1, Math.max(0, (Math.abs(station(x, z)) - 55) / 3)) - Math.abs(x)) / 1.75,
      70 - Math.abs(z),
    ),
  )
  const curb = Math.max(0, Math.min(1, (Math.abs(x) - 6.28) / 0.2))
  return edge * (deck(x, z) + 0.044 + 0.13 * curb + walkFall(x, z))
}
export function inside(p: Place | (typeof pylons)[number], x: number, z: number, pad = 0.45) {
  const a = p.rot * rad,
    c = Math.cos(a),
    s = Math.sin(a)
  const dx = Math.abs((x - p.x) * c + (z - p.z) * s),
    dz = Math.abs((z - p.z) * c - (x - p.x) * s)
  const inBounds = dx < p.w / 2 + pad && dz < p.d / 2 + pad
  if (!('kind' in p)) return inBounds
  // The French village as a whole. Its houses have plots of their own.
  if (p.ref === '120') return false
  if (fittedCours(p)) return coursHit(p, x, z, pad)
  const hit = southHit(p, x, z, pad)
  if (hit !== undefined) return hit
  // The west wing and the hall that joins it to the nave. L'Esprit Nouveau and
  // its garden stand in the corner between them.
  if (p.ref === 'GP' && p.w > 100)
    return (
      (x > -244 - pad && x < -186.5 + pad && z > -341.6 - pad && z < -195.4 + pad) ||
      (x > -190 && x < -135 && z > -321.4 - pad && z < -218.7 + pad)
    )
  // The river front is cut back at its corners, and L'Intransigeant's tower
  // stands before one of them.
  if (p.ref === 'GP' && z > -180) return inBounds && palaisHit(x, z, pad)
  if (p.ref === '40') return maitriseHit(x - p.x, z - p.z, pad)
  if (p.ref === '46') {
    const v = z - p.z
    return (
      (dx < p.w / 2 + 0.64 + pad && dz < p.d / 2 + 0.035 + pad) ||
      (dx < p.w / 2 + pad && v < 0 && dz < p.d / 2 + 0.47 + pad) ||
      (dx < 3.92 + pad && v < 0 && dz < p.d / 2 + 1.99 + pad) ||
      (dx < 2.81 + pad && v > 0 && dz < p.d / 2 + 0.52 + pad) ||
      (dx < 2.06 + pad && v > 0 && dz < p.d / 2 + 2.2 + pad)
    )
  }
  if (p.ref === '75') {
    const { front, stepWidth, foot, cheek, sideWing } = belgianSteps
    const depth = (x - p.x) * c + (z - p.z) * s + front
    const end = Math.abs(dz - stepWidth / 2 - cheek.width / 2) < cheek.width / 2 + pad
    if (end && depth > -foot - pad && depth < -cheek.back + pad) return true
    const across = (z - p.z) * c - (x - p.x) * s
    const { hedge, lamp, lantern, gallery, tower, rear, porch } = belgianSteps
    if (
      Math.abs(across - hedge.x) < hedge.half + pad &&
      depth > -hedge.from - pad &&
      depth < -hedge.to + pad
    )
      return true
    if (Math.hypot(across - lamp.x, depth + lamp.z) < 0.42 + pad) return true
    if (Math.hypot(across - lantern.x, depth + lantern.z) < 0.2 + pad) return true
    // The visits stand: its pier, then its room.
    const { scale, room } = visitStand
    const away = (depth + visitStand.z) / scale,
      aside = Math.abs(across - visitStand.x) / scale,
      near = pad / scale
    if (Math.abs(away) < 0.48 + near && aside < 0.37 + near) return true
    if (away > room.from - near && away < room.to + near && aside < room.half + 0.12 + near) return true
    const half =
      depth < -sideWing.front - pad
        ? porch
        : depth < -sideWing.back + pad
          ? sideWing.half
          : depth < -gallery.back
            ? gallery.half
            : rear.half
    const beside = depth > -tower.front - pad && depth < -tower.back + pad ? tower.half : 0
    // The garden behind is planted from kerb to kerb.
    if (depth > 35.2 - pad && depth < 50.6 + pad && across > -8.7 - pad && across < 7.2 + pad)
      return true
    return depth > -0.1 - pad && depth < -rear.back + pad && dz < Math.max(half, beside) + pad
  }
  // La Tamise's projecting west return is just outside the plan line.
  if (p.ref === '76' && p.d > 20 && dz < 8.54 + pad) {
    const u = (x - p.x) * c + (z - p.z) * s
    if (u < -10.8 && u > -11.19 - pad) return true
  }
  if (p.ref === '83') {
    const u = (x - p.x) * c + (z - p.z) * s
    const { front } = italySteps
    if (hallOpen((x - p.x) * s - (z - p.z) * c, u - front, pad)) return false
    // Hall, wing, porch, column pedestals and the low platform by the steps.
    const on = (from: number, to: number, half: number) =>
      u > from - pad && u < to + pad && dz < half + pad
    return (
      on(front - 12.9, front - 0.3, 9.95) ||
      on(front - 0.7, front + 0.42, 8.6) ||
      on(front - 34.7, front - 12.4, 6.42) ||
      on(front - 40.02, front - 34.6, 6.82) ||
      (dz > 1.56 - pad && dz < 3.4 + pad && u > front && u < front + 0.98 + pad) ||
      (dz > 3.2 - pad && dz < 7.75 + pad && u > front && u < front + 2.42 + pad)
    )
  }
  // Britain is open to the public. Behind its gallery the building is closed.
  if (p.ref === '76' && p.w > 40) {
    const u = (x - p.x) * c + (z - p.z) * s - p.w / 2,
      side = (x - p.x) * s - (z - p.z) * c
    if (u > pad || u < -p.w - pad || dz > (u > -12 - pad ? 7.5 : p.d / 2) + pad) return false
    return u < -32.4 || britishHit(side, u + 1.75, pad)
  }
  if (p.kind === 'pomone' || p.kind === 'primavera') {
    const u = p.kind === 'pomone' ? p.x - x : x - p.x
    const r = (u - (z - p.z)) / Math.SQRT2,
      d = Math.abs(u + z - p.z) / Math.SQRT2
    if (p.kind === 'primavera')
      return (
        Math.hypot(dx, dz) < 11.56 + pad ||
        Math.hypot((r - stair.center) / (stair.depth + pad), d / (stair.width + pad)) < 1
      )
    if (r < 7.7 && inPomoneHall((u + z - p.z) / Math.SQRT2, r, pad)) return false
    if (r > 0 && r <= foot + pad && onFrontStair(r, d, pad)) return false
    return (
      (d < 7.1 + pad && Math.abs(r) < 7.1 + pad) ||
      (d < 10 + pad && Math.abs(r) < 4.25 + pad) ||
      (d < 4.25 + pad && r > -10 - pad && r < 0) ||
      (d < 5.5 + pad && r > 0 && r < foot + pad) ||
      // White beds flanking the tiled entrance stair.
      (Math.abs(d - 6.55) < 0.94 + pad && Math.abs(r - 8.7) < 2.475 + pad)
    )
  }
  if (p.ref === '50') {
    return x > galerie.wall && inGalerie(x, z, pad)
  }
  if (p.kind === 'intransigeant')
    return intransigeantHit((x - p.x) * c + (z - p.z) * s, (z - p.z) * c - (x - p.x) * s, pad)
  if (p.kind === 'illustration')
    return illustrationHit((x - p.x) * c + (z - p.z) * s, (z - p.z) * c - (x - p.x) * s, pad)
  if (p.kind === 'nacrolaque') return nacrolaqueHit(x - p.x, z - p.z, pad)
  if (p.kind === 'honour') {
    if (!inBounds) return false
    const { inner, pitch, run } = honourGate
    for (let k = 0; k < 4; k++) {
      const side = dx - inner - k * pitch,
        wide = honourWidth(k)
      const front = z - p.z - (1.5 - k) * run
      if (
        Math.abs(front) < 0.98 + pad &&
        (Math.abs(side - 0.52) < 1.31 + pad || Math.abs(side - wide + 0.52) < 1.31 + pad)
      )
        return true
      // Booths before the first two gateways, and the iron pier in each.
      if (
        k < 2 &&
        Math.abs(Math.abs(side - pitch / 2) - 1.97) < 0.48 + pad &&
        front > 0 &&
        front < 1.08 + pad
      )
        return true
      // Visitors turn sideways past the pier, or no way through is left.
      if (Math.abs(side - pitch / 2) < 0.33 + pad / 2 && Math.abs(front + 0.3) < 0.33 + pad) return true
      // Behind the last gateway is a closed recess, open to the north.
      if (k === 3 && Math.abs(side - wide / 2) < 3.1 + pad && front > -0.4 - pad && front < 4.6 + pad)
        return true
      // Clipped hedges stand against both faces of the ironwork, except in
      // the passage beside the tourist office.
      const bare = k === 2 && x < p.x && side > pitch
      if (
        k < 3 &&
        Math.abs(side - pitch) < (bare ? 0.49 : 1.12) + pad &&
        front < pad &&
        front > -run - pad
      )
        return true
    }
    return false
  }
  if (p.kind === 'hotel' && Math.hypot(x - p.x - p.w * 0.37, z - p.z) < 4.85 + pad) return true
  if (['octagon', 'pool', 'fountain', 'louvre'].includes(p.kind))
    return Math.hypot(dx, dz) < p.w * 0.48 + pad
  return inBounds
}
// East and west ends of the grounds, on foot, in the air and in shared links.
export const extent = { west: -840, east: 413 }
// Links may also open at the stations of the photographs taken from the air.
export const airspace = { west: -1000, east: extent.east, north: -424, south: 1000, top: 1050 }
// The working station of the Invalides, on both sides of the gardens.
export const inStation = (x: number, z: number, pad = 0) =>
  (x > -120.7 - pad && x < -68.6 + pad && z > 133 - pad && z < 222.4 + pad) ||
  (x > 69.9 - pad && x < 111.6 + pad && z > 121.6 - pad && z < 220.6 + pad)
// Two loose hedges along the walk before the French gallery. Middle, width and
// the two ends, measured in A45594S. The second starts past Nancy's portal, as A47973 and the
// air photograph show.
export const galleryHedges = [
  { x: 32.72, w: 0.72, from: 370.9, to: 384.2 },
  { x: 32.3, w: 1.05, from: 396.4, to: 415 },
] as const
// Ground with nothing standing on it, in the fair or beyond. Trees are planted by
// this too, so whole gardens count as taken. Visitors go by `walkable`.
export function clearGround(x: number, z: number) {
  const hall = inVitrail(x, z)
  if (hall !== undefined) return hall
  for (const h of galleryHedges)
    if (Math.abs(x - h.x) < h.w / 2 + 0.3 && z > h.from - 0.3 && z < h.to + 0.3) return false
  if (inStation(x, z, 0.3)) return false
  // The court behind the Grand Palais was reached through the palace, which is closed.
  if ((z < -250 && x < -44) || (z < -196 && x < -243)) return false
  if (x < -22 && x > -26 && z < -156 && z > -184)
    for (const t of clockGrove) if (Math.hypot(x - t.x, z - t.z) < 0.87) return false
  if (z < -105 && x > -26 && x < 44)
    for (const t of forecourtStems) if (Math.hypot(x - t.x, z - t.z) < t.r) return false
  if (z < -200 && x > -16 && x < 56 && (petitHit(x, z, 0.35) || plazaHit(x, z, 0.35))) return false
  if (
    inMaitriseGarden(x, z) ||
    inClichy(x, z) ||
    inGalerie(x, z) ||
    inLambert(x, z) ||
    hitsBritishForecourt(x, z) ||
    hitsPomoneGarden(x, z) ||
    hitsPrimavera(x, z) ||
    hitsLife(x, z) ||
    orsayHit(x, z, 0.35) ||
    quayHit(x, z, 0.35) ||
    restaurantHit(x, z, 0.35) ||
    gatesHit(x, z, 0.35) ||
    jouetHit(x, z, 0.3) ||
    cafeHit(x, z, 0.3) ||
    fenceHit(x, z, 0.35) ||
    (bankHit(x, z, 0.35) && boatHeight(x, z) === undefined)
  )
    return false
  if (
    x < -834 ||
    x > (z < -130 && z > -190 ? extent.east : 366) ||
    z > 625 ||
    z < -412 ||
    (z - banks(x) > 146 && Math.abs(x) > (z > 225 ? 160 : 145)) ||
    (z < -180 && x < -245) ||
    (z < -280 && x > 185)
  )
    return false
  if (x > 48.4 && x < 50.2 && z > 213.2 && z < 214.8)
    for (const [u, v] of southSeats) if (Math.hypot(x - u, z - v) < 0.46) return false
  // The striped post beyond the arcade.
  if (Math.hypot(x - endFixtures.post.x, z - endFixtures.post.z) < 0.55) return false
  // Pomone's terrace has one entrance, between the two planted banks.
  if (x > 41 && x < 69 && z > 107 && z < 143) {
    const { foot, center, width, tread, count, north, south, pad } = pomoneSteps
    if (x > foot - pad - 0.05 && x < pomoneSteps.back + pad && z > north - pad && z < south + pad) {
      // Open to the south only where the raised walk continues.
      if (z < north + pad || (z > south - pad && x < walk.west + 0.2 + pad)) return false
      // The raised curb runs 84 cm behind the steps and carries the vases and rails.
      if (x < foot + count * tread + 0.84 + pad && Math.abs(z - center) > width / 2 - pad) return false
    }
  }
  const ax = Math.abs(x),
    az = Math.abs(z)
  const b = station(x, z)
  const u = Math.abs(transverse(x, z))
  // One continuous boundary through the shaft bases prevents snagging.
  if (Math.abs(b) < 56.3 && Math.abs(u - railOffset) < 0.665) return false
  if (
    Math.abs(b) >= 55 &&
    Math.abs(b) <= 70.1 &&
    u > railOffset - 0.665 &&
    u < 28 &&
    !(x > 0 && Math.abs(b) > 59.125 && x < 21.14)
  )
    return false
  const river = Math.abs(z - banks(x))
  const apronX = (x - (z - 56) * 0.1) / Math.sqrt(1.01)
  // North stair and landing fall away from the upper footway.
  const northX = (x - (z + 56) * 0.1) / Math.sqrt(1.01)
  if (z < 0 && northX > -68.3 && x < -19 && u > railOffset - 0.665 && -b < (x < -33 ? 78.5 : 76))
    return false
  if (
    z < 0 &&
    northX > farWest.start - 0.8 &&
    northX < farWest.end &&
    river < 56 + farWest.back * Math.sqrt(1.01) + 0.8
  )
    return false
  if (z < 0 && northX > northApron.start - 0.8 && northX < underTerraces.start + 0.3) {
    const depth = northX > northApron.head - 0.8 ? northApron.back : northReturn(northX + 0.55)
    if (river < 56 + depth * Math.sqrt(1.01) + 0.82) return false
  }
  if (z < 0 && northX > farBank.start - 0.8 && river < 56 + farStreet(northX) * Math.sqrt(1.01) + 0.8)
    return false
  if (z > 0 && apronX > eastApron.start - 0.75 && apronX < eastApron.end + 0.75) {
    const edge =
      apronX > eastApron.step - 0.75
        ? eastApron.back
        : Math.min(eastApron.ledge, eastApron.lip + Math.max(0, apronX - eastApron.start + 0.32))
    if (river < 56 + edge * Math.sqrt(1.01) + 0.8) return false
  }
  // Past plot 54 the drop to the low quay has a parapet of its own.
  if (
    z > 0 &&
    apronX > eastApron.hall - 0.5 &&
    apronX < eastApron.underHall + 0.75 &&
    river < 56 + eastApron.back * Math.sqrt(1.01) + 0.8
  )
    return false
  // The street parapet behind the head of the eastern stairs.
  if (
    z > 0 &&
    apronX > 26 &&
    apronX < 34.4 &&
    Math.abs(river - 56 - eastApron.back * Math.sqrt(1.01)) < 0.75
  )
    return false
  if (
    z > 0 &&
    apronX > westApron.start - 0.5 &&
    apronX <= westApron.end - 0.3 &&
    river < 56 + westApron.back * Math.sqrt(1.01) + 0.47
  )
    return false
  if (apronX > westApron.end - 0.3 && x < -19.9 && u > railOffset - 0.665 && z > 0 && river < 77.98)
    return false
  // The Pont des Invalides, between its balustrades: the axis of `westBridges`. West of it the
  // low quay and its boats have edges of their own.
  if (
    river < 58 &&
    u > railOffset - 0.665 &&
    Math.abs(x + 228.1 - 0.1074 * (z - 27.4)) > 8 &&
    bankHeight(x, z) === undefined &&
    boatHeight(x, z) === undefined
  )
    return false
  if (pylons.some((p) => inside(p, x, z))) return false
  const { edges, piers } = galleryAt(z, x)
  // The two glazed fronts north of DELZA are flush with the pier
  // returns. Keep the same body clearance as at the ends of this run.
  if (x > 14 && x < 15.1 && z < -piers[0] && z > -piers[1]) return false
  if (z > 72 && z < 131 && lambertPosts.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 0.21)) return false
  const corner = landingAt(x)
  if (z > corner.sideEnd - 0.5 && z < corner.z + 0.58 && Math.abs(x - corner.x) < corner.half + 0.52)
    return false
  const dx = Math.abs(ax - 11.25)
  if (dx < 3.63 && edges.some((edge) => Math.abs(az - edge) < 0.8)) return false
  if (dx < 3.85 && piers.some((pier) => Math.abs(az - pier) < 1.1)) return false
  // The two clickable map footprints on plot 44 have a shared, traversable
  // gallery. Its collision was already tested at the start of the walk.
  return !near(x, z).some((p) => inside(p, x, z))
}
// The buildings that can stand at a spot, by squares of 16 m. Steps, wings and
// gardens reach up to 45 m past a plot, and the two long galleries further.
const square = 16
const squares = new Map<number, Place[]>()
function near(x: number, z: number) {
  const i = Math.floor(x / square),
    j = Math.floor(z / square)
  const key = (i + 4096) * 8192 + j + 4096
  let found = squares.get(key)
  if (!found) {
    const reach = (p: Place) =>
      p.ref === '7' || p.ref === '8' ? Infinity : Math.hypot(p.w, p.d) / 2 + 45 + square
    found = places.filter(
      (p) => p.ref !== '44' && Math.hypot((i + 0.5) * square - p.x, (j + 0.5) * square - p.z) < reach(p),
    )
    squares.set(key, found)
  }
  return found
}
// Where a visitor can stand. Beyond the fence the city is only scenery. On a lawn
// only what grows or stands there is in the way, never the outline of its plot.
// Elsewhere the outlines decide, and what they forget stands in solids.json.
export const pavedGround = (x: number, z: number) => clearGround(x, z) || quayRoom(x, z)
const room = (x: number, z: number) => lawnRoom(x, z) ?? (!solidAt(x, z) && pavedGround(x, z))
export const walkable = (x: number, z: number) => inFair(x, z) && room(x, z)
// Height of what a visitor stands on. Where a street runs over the quay, as at
// the bridge, it is the street. Photographs count from groundHeight instead.
export const standHeight = (x: number, z: number) =>
  lawnHeight(x, z) ?? floorHeight(x, z) ?? pavedHeight(x, z)
// The same without the turf and the floors that were read off the finished scene.
export function pavedHeight(x: number, z: number) {
  const quay = quayHeight(x, z)
  return quay === undefined || clearGround(x, z) ? groundHeight(x, z) : quay
}
// Under both ends of the bridge a passage joins the quays, so one place has two
// floors there. `low` is on a visitor who is on the lower one.
export type Spot = { x: number; z: number; low?: boolean }
export const floorAt = ({ x, z, low }: Spot) =>
  (low ? underHeight(x, z) : undefined) ?? standHeight(x, z)
// The floor that a stride leads to. Steps are at most 32 cm, higher edges are walls.
export function foothold(from: Spot, x: number, z: number): Spot | undefined {
  if (!inFair(x, z)) return
  const here = floorAt(from)
  if (room(x, z) && Math.abs(standHeight(x, z) - here) < 0.45) return { x, z }
  if (underRoom(x, z) && Math.abs(underHeight(x, z)! - here) < 0.45) return { x, z, low: true }
}
// Resolve oblique contact in rail coordinates. A world-axis slide can get
// stuck in a narrowing lane even when there is no obstruction ahead.
export function walkStep(v: Spot, dx: number, dz: number) {
  const along = transverse(v.x, v.z)
  if (Math.abs(station(v.x, v.z)) < 55 && Math.abs(along) > 18 && Math.abs(along) < railOffset) {
    const limit = railOffset - 0.665 - 0.0002
    const target = transverse(v.x + dx, v.z + dz)
    const correction = Math.max(-limit, Math.min(limit, target)) - target
    dx += correction * (1 + drift * skew)
  }
  const from = { ...v }
  slide(v, dx, dz, (x, z) => foothold(from, x, z) !== undefined)
  if (v.x !== from.x || v.z !== from.z) stand(v, foothold(from, v.x, v.z))
}
export function stand(v: Spot, floor?: Spot) {
  if (floor?.low) v.low = true
  else delete v.low
}
// Move as far as the ground is open. Against an obstacle, turn aside by the
// smallest angle that is free, at the speed left along it. That follows a wall in
// any direction, rounds a post, and never sticks to a slanted face.
export function slide(
  v: { x: number; z: number },
  dx: number,
  dz: number,
  open: (x: number, z: number) => boolean,
) {
  const turned = (angle: number) => {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    return [c * (dx * c - dz * s), c * (dz * c + dx * s)] as const
  }
  const free = (angle: number) => {
    const [x, z] = turned(angle)
    return open(v.x + x, v.z + z)
  }
  let angle = 0
  if (!free(0)) {
    const turn = Math.PI / 12
    let side = 0,
      k = 1
    for (; k < 6 && !side; k++) side = free(k * turn) ? 1 : free(-k * turn) ? -1 : 0
    if (!side) return
    // Close in on the face itself, or the walk would weave along it.
    let near = (k - 2) * turn,
      far = near + turn
    for (let i = 0; i < 4; i++) {
      const middle = (near + far) / 2
      if (free(side * middle)) far = middle
      else near = middle
    }
    angle = side * far
  }
  const [x, z] = turned(angle)
  v.x += x
  v.z += z
}
// The plan and photographed berth differ. Apply the same local transform
// to the model and the low camera route along each restaurant's aisle.
export function berth(p: Place) {
  const blue = p.x > -70,
    red = p.x < -100,
    white = !blue && !red
  return {
    blue,
    red,
    white,
    x: blue ? -4.63 : white ? -8.36 : -8.82,
    z: blue ? -2.35 : white ? -1.79 : -1.91,
    angle: blue ? 2.88 : red ? -1.5 : 0,
    deck: white ? 2.7 : 2.57,
    // Middle of the deck, along the boat.
    middle: red ? -1.65 : 0,
  }
}
const moorings = places
  .filter((p) => p.kind === 'boat')
  .map((p) => {
    const local = berth(p)
    // The bookmark stores four decimal places. A minimum like
    // -3.7299999999999995 would reject the shared position -3.73.
    const floor = +(waterLevel + local.deck + 1.7).toFixed(4)
    return { p, local, floor, c: Math.cos(p.rot * rad), s: Math.sin(p.rot * rad) }
  })
const aisles = moorings.filter((a) => !a.local.blue)
const bow = moorings.find((a) => a.local.blue)!
const bowCos = Math.cos(bow.local.angle * rad),
  bowSin = Math.sin(bow.local.angle * rad)

// Fly low over the western arm of the river. Stop horizontal
// travel at the embankment instead of teleporting the camera up.
// The ground as a walker feels it: the average within a stride, weighted towards
// the middle. Steps become a slope that starts and ends softly. It depends on the
// place alone, so it never lags, at any speed or frame rate. The samples lie on a
// fixed lattice and fade to nothing at the rim, so none of them comes in with a jolt.
const stride = 0.6,
  lattice = 0.12
// One spot is often asked about several times over, so the last answer is kept.
const last = { x: NaN, z: NaN, low: false, height: 0 }
export function footing(x: number, z: number, low = false) {
  if (last.x !== x || last.z !== z || last.low !== low)
    Object.assign(last, { x, z, low, height: underfoot(x, z, low) })
  return last.height
}
function underfoot(x: number, z: number, low: boolean) {
  let sum = 0,
    total = 0
  // A wall within reach is another level, not a step.
  const here = floorAt({ x, z, low })
  for (let i = Math.ceil((x - stride) / lattice); i * lattice < x + stride; i++)
    for (let k = Math.ceil((z - stride) / lattice); k * lattice < z + stride; k++) {
      const px = i * lattice,
        pz = k * lattice
      const near = 1 - ((px - x) ** 2 + (pz - z) ** 2) / stride ** 2
      if (near <= 0) continue
      const height = floorAt({ x: px, z: pz, low })
      if (Math.abs(height - here) > 1) continue
      sum += near * near * height
      total += near * near
    }
  return total ? sum / total : here
}
// Height of the eye above the datum. Steps and terraces lift a visitor on foot.
// From the air they no longer do, or the view would jolt while passing over.
// The ground as it matters to low flight. Terraces and platforms round off with
// height, or every edge would jolt the eye while passing over.
const around = Array.from({ length: 96 }, (_, i) => {
  // A sunflower, so that a straight wall is crossed by one point at a time.
  const r = Math.sqrt((i + 0.5) / 96),
    a = i * 2.39996
  return { x: r * Math.sin(a), z: r * Math.cos(a), weight: 1.15 - r }
})
const aroundTotal = around.reduce((sum, p) => sum + p.weight, 0)
// The mean height of each square of 2 m, blended from one to the next. Read from the
// ground itself, a wall would let the points go over it one by one, and the eye shook.
const patch = 2
const patches = new Map<number, number>()
function patchHeight(i: number, j: number) {
  const key = (i + 32768) * 65536 + j + 32768
  let height = patches.get(key)
  if (height === undefined) {
    height = 0
    for (let k = 0; k < 16; k++)
      height += groundHeight((i + ((k % 4) + 0.5) / 4) * patch, (j + ((k >> 2) + 0.5) / 4) * patch) / 16
    patches.set(key, height)
  }
  return height
}
function softGround(x: number, z: number) {
  const u = x / patch - 0.5,
    v = z / patch - 0.5
  const i = Math.floor(u),
    j = Math.floor(v)
  const a = u - i,
    b = v - j
  return (
    (patchHeight(i, j) * (1 - a) + patchHeight(i + 1, j) * a) * (1 - b) +
    (patchHeight(i, j + 1) * (1 - a) + patchHeight(i + 1, j + 1) * a) * b
  )
}
function rolling(x: number, z: number, reach: number) {
  let sum = 0
  for (const p of around) sum += p.weight * softGround(x + p.x * reach, z + p.z * reach)
  return sum / aroundTotal
}
// How far an eye has let go of the ground right under it: 0 on foot, 1 from 3 m up.
export const aloft = (y: number) => {
  const t = Math.max(0, Math.min(1, (y - walkingEye - 0.05) / 3))
  return t * t * (3 - 2 * t)
}
export function eyeLevel({ x, z, y, low }: Spot & { y: number }) {
  if (low) return y + footing(x, z, true)
  const u = Math.max(0, Math.min(1, (y - 12) / 48))
  if (u === 1) return y
  // Below eye level a height is a flight over the river, counted from the street.
  if (y < 1) return y + groundHeight(x, z)
  // Leaving the ground, the edge of the quay softens from a wall to a slope.
  const soar = aloft(y)
  const ground =
    (soar < 1 ? footing(x, z) * (1 - soar) : 0) +
    (soar > 0 ? (rolling(x, z, Math.min(8, y - walkingEye)) + quayDepth(x, z)) * soar : 0)
  return y + ground * (1 - u * u * (3 - 2 * u))
}
export function flightFloor(x: number, z: number) {
  // Open water, from the foot of the bridge to both ends of the drawn river.
  const off = Math.abs(z - banks(x))
  if (off < 42 && ((x < -21 && x > -212) || (x > 34 && x < 400) || (x < -285 && x > -840))) return -6.1
  if (off < 35 && x > 24 && x <= 34) return -6.1
  // Clear flight across the blue landing. Approach from open water
  // between the striped standards and stop short of the planted stair.
  if (x < -33 && x > -40 && z > 45 && z < 56) {
    const dx = x - bow.p.x,
      dz = z - bow.p.z
    const u = dx * bow.c + dz * bow.s - bow.local.x
    const v = dz * bow.c - dx * bow.s - bow.local.z
    const along = u * bowCos + v * bowSin - 3
    const across = v * bowCos - u * bowSin
    if (
      along > 12.48 &&
      along < 16.9 &&
      across < 1.84 &&
      (across > -1.84 || Math.abs(along - 13.58) > 0.39)
    )
      return -6.1
  }
  if (x < -70 && x > -148 && z > 50 && z < 68)
    for (const { p, local, floor, c, s } of aisles) {
      const v = (z - p.z) * c - (x - p.x) * s - local.z
      const u = (x - p.x) * c + (z - p.z) * s - local.x
      const turn = local.angle * rad
      const across = v * Math.cos(turn) - u * Math.sin(turn)
      const along = u * Math.cos(turn) + v * Math.sin(turn)
      // Amours has lower skirts. Keep the near plane clear of the
      // scalloped edge at any bearing, including at the aisle boundary.
      if (across > (local.white ? -0.09 : -0.3) && across < 0.3 && Math.abs(along - local.middle) < 14.5)
        return floor
    }
  // Along the open western promenade keep the low aerial route between
  // the coping and planted screen. The shore here is about 6 m below zero.
  const along = (x - (z - 56) * 0.1) / Math.sqrt(1.01)
  const inland = (z - banks(x) - 56) / Math.sqrt(1.01)
  if (along > westApron.start + 1 && along < westApron.end - 1 && inland > -2.5 && inland < 5.5)
    return -4.25
  // Over the north landing stay riverward of the two stair flights
  // and the pylon. The paved apron is just under 6 m below the datum.
  if (x > -51 && x < -28 && z < 0 && station(x, z) > -64.5)
    return Math.hypot(x - northBollard.x, z - northBollard.z) < 0.63 ? -3.49 : -4.3
  if (x < -25 && x > -50 && z > 0 && z < 64 && (x > -30 || z - banks(x) > 53)) return -3.74
  return 1.7
}
export type View = Spot & { y: number; yaw: number; pitch: number }
export type Stop = View & { name: string; zone: string; ref: string; photo: string; note: string }
function stop(
  name: string,
  zone: string,
  ref: string,
  photo: string,
  note: string,
  x: number,
  z: number,
  y: number,
  yaw: number,
  pitch: number,
): Stop {
  return { name, zone, ref, photo, note, x, z, y, yaw, pitch }
}
// yaw zero faces the Grand Palais, +90 toward Concorde.
export const stops = [
  stop(
    'Pont Alexandre III',
    'La Seine',
    '61',
    'A73764X',
    'The bridge became a shopping street for the fair. The guide described 44 shops with displays toward both the road and the river. The plan marks the gallery runs. Individual addresses and the number of tenants per bay remain uncertain.',
    70,
    94,
    29,
    -37,
    -11,
  ),
  stop(
    'Rue des Boutiques',
    'Pont Alexandre III',
    '61',
    'A47195',
    'L’Acropole’s three projecting display cases alternate with two recessed doors. The glass panels use motifs from Auguste Léon’s October photograph. The relief and lettering are modeled in depth. Case contents and colours are estimates. Unsigned displays around the bridge use period examples where the tenant or merchandise is unknown.',
    3,
    9.075,
    walkingEye,
    104,
    13,
  ),
  stop(
    'Pavillon Primavera',
    'Esplanade des Invalides',
    '47',
    'A47102S',
    'The Printemps department store chose a round pavilion with a swelling, textured roof. Its silhouette distinguishes it from the stepped Pomone pavilion across the avenue.',
    0,
    97,
    2,
    -134,
    10,
  ),
  stop(
    'Manufacture de Sèvres',
    'Esplanade des Invalides',
    '37',
    'A45492',
    'Two wings frame a water garden on the great axis of the exhibition. The view past the pool toward the Invalides is a useful test of the reconstructed scale.',
    0,
    239,
    3,
    180,
    3,
  ),
  stop(
    'Hôtel du Collectionneur',
    'Esplanade des Invalides',
    '19',
    'A45494',
    'A curved central salon anchored this showcase for Émile-Jacques Ruhlmann. The stepped tiers, Bernard’s frieze, Janniot’s group and the garden front are fitted to 1925 plates. The porch paintings are new compositions, and only the exterior is represented.',
    2,
    305,
    2,
    -123,
    7,
  ),
  stop(
    'Fontaine Lalique',
    'Cour des Métiers',
    '9',
    'A45486',
    'The glass fountain Les Sources de France rose in 17 octagonal tiers. Its 15-metre height is documented by the Musée Lalique. The individual glass figures remain to be modeled.',
    1,
    458,
    2,
    180,
    6,
  ),
  stop(
    'Pavillon de la Pologne',
    'Cours la Reine',
    '66',
    'A45677',
    'Józef Czajkowski’s pavilion raises a lantern of cut glass and iron over a stepped white hall. It faces Sweden across a shared reflecting pool. The front, court and tower follow five of Auguste Léon’s photographs. The heights are measured from them, and the rooms inside are not modeled.',
    157.35,
    -110.9,
    walkingEye,
    86,
    9,
  ),
  stop(
    'Porte de la Concorde',
    'Cours la Reine',
    'C',
    'A47212S',
    'Pierre Patout’s entrance rings an open space with ten tall piers around a statue of welcome. Their positions and heights are fitted to a view taken from the Place de la Concorde in October.',
    373,
    -149.8,
    walkingEye,
    -95,
    14,
  ),
  stop(
    'Grand Palais',
    'Rive droite',
    'GP',
    'A46143S',
    'The existing exhibition hall held French and foreign sections. The master plan includes a separate inset for its first floor. The nave is blocked out here as an exterior landmark.',
    -4,
    -224,
    6,
    -67,
    9,
  ),
  stop(
    'Village français',
    'Rive droite',
    '120',
    'A48011',
    'The western grounds continued past the Pont des Invalides. The village is represented by its overall plan envelope. Its lanes and individual buildings await more detailed tracing.',
    -379,
    -74,
    3,
    -145,
    9,
  ),
]
export const dist = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z)
// The plan centroid can be behind the visitor or inside an adjoining
// wing. Give measured entrances a readable first view from a clear path.
const entrances = new Map<Place, View>([
  [belgianSite, { x: 0.3, z: -97.8, y: walkingEye, yaw: 37, pitch: 11 }],
  [italy, { x: 0.7, z: -125.42, y: walkingEye, yaw: -95.71, pitch: 17 }],
])
export function approach(p: Place): View {
  const arrival = entrances.get(p)
  if (arrival) return { ...arrival }
  if (p.kind === 'boat') {
    const x = p.x + 3
    return { x, z: 78.3 + banks(x), y: walkingEye, yaw: -13, pitch: -16 }
  }
  const angle = Math.atan2(-p.x, Math.abs(p.x) < 65 ? -p.z : 100 - p.z)
  for (const offset of [12, 6, 2])
    for (let i = 0; i < 40; i++) {
      const a = angle + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 20
      const r =
        Math.min(
          p.w / 2 / Math.abs(Math.sin(a - p.rot * rad)),
          p.d / 2 / Math.abs(Math.cos(a - p.rot * rad)),
        ) + offset
      const x = p.x + r * Math.sin(a),
        z = p.z + r * Math.cos(a)
      if (walkable(x, z)) return { x, z, y: walkingEye, yaw: -a / rad, pitch: Math.min(20, p.h * 0.65) }
    }
  throw new Error('Unreachable location: ' + p.name)
}

// Contact shadows disappear beyond 34 m in the depth shader. Fade the resolve
// outside that reach, using the same footprint for walking and archive lenses.
const pavilions = places.filter(
  (p) => p.kind === 'primavera' || p.kind === 'pomone' || (p.ref === '76' && p.w > 40),
)
export function pavilionContact(x: number, z: number, height: number) {
  let nearest = Infinity
  for (const p of pavilions) {
    const dx = Math.max(0, Math.abs(x - p.x) - p.w / 2)
    const dz = Math.max(0, Math.abs(z - p.z) - p.d / 2)
    nearest = Math.min(nearest, dx * dx + dz * dz)
  }
  const weight = Math.max(0, Math.min(1, (44 - Math.sqrt(nearest)) / 10, (20 - height) / 8))
  return weight * weight * (3 - 2 * weight)
}
