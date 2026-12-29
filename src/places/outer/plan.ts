// Pavilions beyond the two avenues. Positions are read from the IGN oblique
// D-117.24 of October 1925 with its camera solved on the four bridge pylons
// and two corners of the Grand Palais. See research/atlas/outer.md.
import { hitsRonde } from './rondePlan.ts'
import { cresHit } from './cresPlan.ts'
import { ecureuilHit } from './ecureuilPlan.ts'
import { officesHit } from './officesPlan.ts'
import { parkHallHit } from './parkHallPlan.ts'
import { presseHit } from './pressePlan.ts'
import { quayHit } from '../albert/quay.ts'
import { belowAvenue } from '../albert/quayPlan.ts'
import { moves } from '../south/sevresSites.ts'
import { hallWay } from '../italy/plan.ts'
import { salonWay } from '../south/hotelSites.ts'
import { clubHit, forked, kept, terrace as clubTerrace } from './clubPlan.ts'
import { espagneHit } from './espagnePlan.ts'
import { roseraieHit } from './roseraiePlan.ts'
import { commissariatHit } from './commissariatPlan.ts'
import { postesHit } from './postesPlan.ts'
import { centralHit } from './centralPlan.ts'
import { egliseHit } from '../albert/eglisePlan.ts'
import { mairieHit } from '../albert/mairiePlan.ts'
import { pharmacieHit } from '../albert/pharmaciePlan.ts'
import { poissonnerieHit } from '../albert/poissonneriePlan.ts'
import { bourgeoisHit } from '../albert/bourgeoisPlan.ts'
import { boulangerieHit } from '../albert/boulangeriePlan.ts'
import { cimetiereHit } from '../albert/cimetierePlan.ts'
import { marbrierHit } from '../albert/marbrierPlan.ts'
import { sanitaireHit } from '../albert/sanitairePlan.ts'
import { ecoleHit } from '../albert/ecolePlan.ts'
import { aubergeHit } from '../albert/aubergePlan.ts'
import { tisserandHit } from '../albert/tisserandPlan.ts'
import { bazarHit } from '../albert/bazarPlan.ts'
import { sabotierHit } from '../albert/sabotierPlan.ts'
import { tousHit } from '../albert/tousPlan.ts'
import { crowns } from '../albert/egliseTrees.ts'
import { ussrHit } from './ussrPlan.ts'
import { autricheHit, trees as autricheTrees } from './autrichePlan.ts'
import { bernheim, bernheimHit, maison, maisonHit } from './bernheimPlan.ts'
import { danemarkHit } from './danemarkPlan.ts'
import { greceHit } from './grecePlan.ts'
import { japonHit } from './japonPlan.ts'
import { moranceHit, origin as morance } from './morancePlan.ts'
import { origin as ploquin, ploquinHit } from './ploquinPlan.ts'
import {
  drop as moserDrop,
  level as moserLevel,
  moserHit,
  origin as moser,
  rise as moserRise,
  trunks as moserTrunks,
} from './moserPlan.ts'
import { origin as rouxSpitz, rouxSpitzHit } from './rouxSpitzPlan.ts'
import { suisseHit } from './suissePlan.ts'
import { origin as line, overLine } from './quayLinePlan.ts'
import {
  origin as ville,
  avenue as villeAvenue,
  elms as villeElms,
  trees as villeTrees,
  villeHeight,
  villeHit,
} from './villePlan.ts'
import { earth, home, inValley, valleyHit, valleyTrees } from '../../world/sunkenGarden.ts'
import { byOratory, oratoireHit, oratory } from '../../world/oratory.ts'
import { byReims, reims, reimsHit, tall } from '../../world/reims.ts'
import { asturienneHit, asturiennePlace, byAsturienne } from '../../world/asturienne.ts'
import { turquieHit } from './turquiePlan.ts'
import { trees as slavTrees, yougoslavieHit } from './yougoslaviePlan.ts'
// x, z place each building's own origin, bearing turns its +z clockwise.
export const outer = {
  "L'Esprit Nouveau": { x: -172.6, z: -199.6, bearing: 0 },
  Tourisme: { x: -33.9, z: -162, bearing: 0 },
  'Halte-relais': { x: -158.83, z: -171, bearing: -45.6 },
  // Across the Quai d'Orsay. Its front looks east, up the quay.
  "Porte d'Orsay": { x: 107, z: 79.5, bearing: -96.5 },
  // By the Cours-la-Reine, west of the bridge. Its front looks east.
  "Maison d'Alsace": { x: -298.84, z: -60.24, bearing: -95.71 },
  // Across the court from it, looking back west.
  "L'Art en Alsace": { x: -288.84, z: -61.24, bearing: 84.29 },
  // Ti Breiz stands on the quay side of the avenue. Its door looks west. Six corners
  // fitted to plate IX, within 0.6 m.
  Bretagne: { x: -448.51, z: -54.79, bearing: 83.6 },
  // On the avenue between the Poles and the Pont Alexandre. The farm looks south.
  Berry: { x: 184.3, z: -140, bearing: -5.71 },
  // Melnikov's pavilion of the Soviet Union, from its north-west corner, see src/places/outer/ussrPlan.ts.
  URSS: { x: -102.4, z: -120.5, bearing: -6 },
  // The Spanish pavilion, from the middle of its front. It faces the avenue to the south.
  Espagne: { x: -171.3, z: -99.8, bearing: -5.71 },
  // The rose garden of Luxembourg between it and the post office, from the middle of its beds.
  Roseraie: { x: -197.08, z: -104.18, bearing: -6 },
  // The office of the commissioners, from the middle of its salon. The porch faces south-east.
  Commissariat: { x: -181.61, z: -164.45, bearing: -45.7 },
  // The post office, from plate VII. Its long front looks east.
  Postes: { x: -212.8, z: -103.05, bearing: -6 },
  // The telephone exchange, from the middle of its house on plate VII.
  'Central téléphonique': { x: -192.97, z: -71.5, bearing: -6 },
  // The club of the architects beside the Petit Palais, from the middle of its six-sided hall.
  // R44 on plan VI of the official report. Its terrace looks down the Cours-la-Reine.
  Club: { x: 135.98, z: -211.7, bearing: -68.5 },
  // The publisher Morancé and the coffee of Corcellet, R48A on plan VI, from the middle of its front.
  Morancé: morance,
  // The garden of the nurserymen Moser beside it, number 43 of the same plan.
  Moser: moser,
  // The house of the Home du Jour, G 78 on plan VII, and the sunken garden round it.
  'Home du Jour': home,
  'Vallée suisse': { x: 0, z: 0, bearing: 0 },
  // The Alsatian oratory, G 80, by plan VII and A47139.
  Oratoire: oratory,
  // The zinc pavilion of the Asturienne des Mines behind the drive, by plan VI and A47889.
  Asturienne: asturiennePlace,
  // The mausoleum of Champagne on its mound beside it, by plan VI and A47891.
  Mausolée: reims,
  // The garden by Ploquin between the club and the Ville de Paris, on the axis of the club.
  Ploquin: ploquin,
  // The stepped fountain at the end of its axis, R48.
  'Roux-Spitz': rouxSpitz,
  // The railway in its cutting on the quay d'Orsay, west of the Pont des Invalides.
  'Quay line': line,
  // The art publishers Bernheim-Jeune and the Maison des Artistes, G94 and G94 bis on plan VII.
  'Bernheim-Jeune': bernheim,
  'Maison des Artistes': maison,
  // The Ville de Paris, R38 on plan VI, from the middle of its portal. It faces the river.
  'Ville de Paris': ville,
  // From the south-west corner of the house on plan VII. Its south side looks at the river.
  Grèce: { x: -157.8, z: -70.37, bearing: -5.96 },
  // Josef Hoffmann's pavilion of Austria, from the north-west corner of its long hall.
  Autriche: { x: 78.139, z: -105.833, bearing: -5.9 },
  // The Japanese restaurant beside it, from the north-west corner of its dining hall.
  'Restaurant japonais': { x: 63.1, z: -79.3, bearing: -5.9 },
  // The house of Swiss tourism, from its south-west corner.
  Suisse: { x: -176.37, z: -68.11, bearing: -5.96 },
  // The Turkish pavilion, from its north-west corner.
  Turquie: { x: -118.1, z: -85.8, bearing: -5.7 },
  // Kay Fisker's pavilion of Denmark, from its middle.
  Danemark: { x: -132.38, z: -78.37, bearing: -7.2 },
  // The pavilion of the Serbs, Croats and Slovenes, beside it.
  Yougoslavie: { x: -148.76, z: -102.96, bearing: -5.96 },
  // The church of the French village, from the middle of its front on plate IX.
  Eglise: { x: -353.316, z: -51.874, bearing: -5.54 },
  // The town hall of the village, from the middle of its front, which looks north to the street.
  Mairie: { x: -387.77, z: -59.49, bearing: 174.46 },
  // The Maison de Tous is drawn in the frame of plate IX itself.
  Tous: { x: -389.9, z: -63.4, bearing: -5.54 },
  Pharmacie: { x: -389.9, z: -63.4, bearing: -5.54 },
  Poissonnerie: { x: -389.9, z: -63.4, bearing: -5.54 },
  Sabotier: { x: -389.9, z: -63.4, bearing: -5.54 },
  Bazar: { x: -389.9, z: -63.4, bearing: -5.54 },
  Bourgeois: { x: -389.9, z: -63.4, bearing: -5.54 },
  Tisserand: { x: -389.9, z: -63.4, bearing: -5.54 },
  Auberge: { x: -389.9, z: -63.4, bearing: -5.54 },
  Boulangerie: { x: -389.9, z: -63.4, bearing: -5.54 },
  Cimetiere: { x: -389.9, z: -63.4, bearing: -5.54 },
  Marbrier: { x: -389.9, z: -63.4, bearing: -5.54 },
  Sanitaire: { x: -389.9, z: -63.4, bearing: -5.54 },
  Ecole: { x: -389.9, z: -63.4, bearing: -5.54 },
  // The transformer tower beside the parapet of the lower quay, see src/places/albert/quay.ts.
  Transformer: { x: -439.09, z: -30.9, bearing: -5.54 },
  // The quay itself and the house on it are drawn in the frame of plate IX.
  'Lower quay': { x: -389.9, z: -63.4, bearing: -5.54 },
  'Maison Carde': { x: -389.9, z: -63.4, bearing: -5.54 },
  // The publisher Georges Crès on the esplanade, in site metres, .55 m south of plan IV as
  // the lawn round it lies in the vertical photograph from the air.
  Crès: { x: 0, z: 0.55, bearing: 0 },
  // So that the trunks of esplanadeTrees.json stand in its piers.
  'Restaurant de la Presse': { x: 0.6, z: 0.15, bearing: 0 },
  // West of the Pont des Invalides, through the camera of A-144_0048.
  'Hall of the park': { x: -306.1, z: 116.35, bearing: -5.71 },
  'Station offices': { x: 0.6, z: 0.15, bearing: 0 },
  "Wall on the quai d'Orsay": { x: 165.4, z: 89.0, bearing: -2.3 },
  Écureuil: { x: 0.6, z: 0.15, bearing: 0 },
  'Restaurant du village': { x: -389.9, z: -63.4, bearing: -5.54 },
}
// Metres for one unit of the model, where photographs gave the shape and the plan
// the size.
export const outerSize: Partial<Record<keyof typeof outer, number>> = {
  Bretagne: 0.883,
  // Plan V is drawn a little small. The dormers in the vertical air photograph stand 11.6 m apart.
  Suisse: 1.08,
}
// Which pavilion stands on a plot of the site plan.
export const outerPlots: Record<string, keyof typeof outer> = {
  '42': 'Crès',
  '33': 'Restaurant de la Presse',
  '34': 'Station offices',
  '28': 'Écureuil',
  '60': 'Hall of the park',
  '62b': 'Restaurant japonais',
  '63': 'Autriche',
  '63b': 'Autriche',
  '71': 'Berry',
  '84': 'URSS',
  '78b': 'Turquie',
  '79': 'Danemark',
  '80': 'Grèce',
  '81': 'Suisse',
  '85': 'Maison des Artistes',
  '85b': 'Bernheim-Jeune',
  '86': 'Yougoslavie',
  '87': 'Espagne',
  '88': 'Roseraie',
  '94': 'Ville de Paris',
  '94b': 'Ville de Paris',
  '96': 'Morancé',
  '43m': 'Moser',
  '97b': 'Ploquin',
  '78g': 'Home du Jour',
  '80g': 'Oratoire',
  '42r': 'Asturienne',
  '42a': 'Mausolée',
  '95': 'Roux-Spitz',
  '97': 'Club',
  '106': 'Tourisme',
  '110': 'Halte-relais',
  '112': "L'Esprit Nouveau",
  '114': 'Commissariat',
  '89': 'Postes',
  '82': 'Central téléphonique',
  '118': "L'Art en Alsace",
  '119': "Maison d'Alsace",
  '120a': 'Eglise',
  '120c': 'Pharmacie',
  '120n': 'Poissonnerie',
  '120d': 'Sabotier',
  '120b': 'Bazar',
  '120e': 'Tous',
  '120f': 'Mairie',
  '120h': 'Bourgeois',
  '120g': 'Tisserand',
  '120i': 'Auberge',
  '120j': 'Boulangerie',
  '120q': 'Cimetiere',
  '120a2': 'Marbrier',
  '120l': 'Sanitaire',
  '132': 'Ecole',
  '128': 'Bretagne',
  '136': 'Transformer',
}
// The gallery on its piers. A stair turns up to a loggia at each end of the
// front, both alike about the middle. See src/places/outer/artAlsace.ts.
export const galleryStairs = {
  half: 10.36,
  inner: 4.5,
  back: -2.45,
  rise: 0.166,
  // Nine steps to the landing. The first seven are curved about turnX.
  fan: 9,
  curved: 7,
  turnX: -9.6,
  floor: 2.95,
}
// Reach of one step along the front and out of it, and where its outer end lies.
export const gallerySteps = (k: number) => ({
  x: [4.2, 3.9, 3.45, 3.05, 2.6, 2.15, 1.7][k] ?? 1,
  z: 2.2 - 0.34 * k,
  left: k === 1 ? -10.1 : -9.75,
})
function galleryHeight(u: number, v: number) {
  const { half, inner, back, rise, fan, curved, turnX, floor } = galleryStairs
  const a = Math.abs(u)
  if (a < inner || a > half + 0.3 || v < back) return 0
  if (v < gallerySteps(fan - 1).z)
    return Math.min(floor, rise * fan + Math.max(0, (8.6 - a) / 0.3) * rise)
  // How many of the steps lie under the point.
  let k = 0
  while (k < fan) {
    const { x, z } = gallerySteps(k)
    const e = k < curved ? Math.max(0, (turnX + a) * -1) : 0
    if (k < curved ? v > z * Math.sqrt(Math.max(0, 1 - (e / x) ** 2)) || e > x : v > z) break
    k++
  }
  return rise * k
}
// The house round its court. Lengths in its own frame, see src/places/outer/alsace.ts.
export const court = { door: 1.65 }
export const alsaceStairs = {
  foot: 1.32,
  rise: 0.17,
  tread: 0.23,
  count: 10,
  near: -0.42,
  far: -2.05,
  turn: -2.57,
}
// Ti Breiz. Its outer walls from above, then the steps to the front door and the
// porch on the road side. Lengths in its own frame, see src/places/outer/bretagne.ts.
export const bretagne = {
  walls: [
    [0, 0],
    [11.86, 0],
    [16.5, -4.8],
    // Seen from both sides in A45440 and A45610S, two metres further along than on plate IX.
    [17.1, -19.5],
    [12, -22.4],
    [0.8, -21.7],
    [0, -20.25],
  ],
  // Where plate II-60 shows them. There each is 0.2 high, because the ground falls away to the
  // corner; ours is level.
  steps: { first: 4.55, tread: 0.35, rise: 0.126, count: 5 },
  porch: {
    near: -7.5,
    far: -13.6,
    deep: 1.75,
    floor: 0.76,
    steps: { foot: 4.4, top: 5.5, tread: 0.275, count: 5 },
  },
  // The side to the village street, from A48000: the front ends beside its door, and the
  // stairs, their post and their parapet stand out from it.
  recess: { at: -20.25, deep: 0.8 },
  stoop: {
    nosing: -16.85,
    tread: 0.3,
    rise: 0.1875,
    count: 4,
    out: 1.95,
    inner: 1.32,
    post: { l: -19.27, r: -18.77, z0: 0.98, z1: 1.7, top: 1.87 },
    parapet: { end: -21.26, deep: 0.4, top: 1.77, cross: 1.7 },
  },
  // The tea terrace between the house and the bakery's oven, a step above the walk.
  terrace: {
    floor: [
      [17.05, -19.4],
      [17.05, -23.87],
      [16.8, -23.87],
      [16.8, -25.3],
      [17.05, -25.3],
      [17.05, -31.05],
      [12.6, -31.05],
      [12.6, -24.85],
      [8.45, -24.85],
      [8.45, -21.9],
      [12, -22.2],
    ] as [number, number][],
    high: 0.4,
    edge: 16.8,
    step: { l: -25.3, r: -23.87, out: 17.16 },
  },
  sign: { x: -17.55, arm: 4.63 },
  // Low netting round the turf, on the road and on the village street (A47993, A48000). Neither
  // plate shows the far end on the road.
  fences: {
    road: [
      [8.5, 2.46],
      [10.8, 2.66],
      [13.8, 2.66],
      [16.43, 2.56],
      [18.26, 0.93],
      [19.21, -2],
      [19.16, -7.46],
      [17.2, -7.46],
    ],
    street: [
      [-0.08, -0.29],
      [-0.95, 0.18],
      [-1.54, 0.1],
      [-1.82, -0.48],
      [-1.8, -8],
      [-1.74, -14.56],
      [-0.08, -14.68],
    ],
  } as Record<'road' | 'street', [number, number][]>,
}
// The farm of Berry and Nivernais: the fence along the avenue with its two gates, and the
// posts of the cart sheds. Lengths in its own frame, see src/places/outer/berry.ts.
export const berryFence = { small: [1.16, 2.27], big: [5.75, 8.7], end: 14.1 }
// Three young chestnuts before it, where the lines of sight of the two plates cross.
export const berryTrees = [
  [-3.9, 2.5],
  [1, 2.5],
  [5.5, 2.5],
]
export const berrySheds = [
  { l: -9.1, r: -0.2, end: 1 },
  { l: 11.3, r: 19.7, end: -1 },
] as const
export const shedPosts = (l: number, r: number) => {
  const n = Math.max(2, Math.round((r - l) / 2.9))
  return Array.from({ length: n + 1 }, (_, i) => l + 0.15 + ((r - l - 0.3) * i) / n)
}
// L'Esprit Nouveau was open to the public. A visitor goes up the steps beside
// the diorama hall, through the hanging garden and into the living room. Each
// box is open floor for the middle of the body, in the pavilion's own frame.
const rooms = [
  // Steps and landing, the west door, the hanging garden.
  [-0.8, -0.2, -1.35, 1],
  [-0.3, 0.7, -1.32, -0.94],
  [0.52, 6.75, -6.4, -0.6],
  // Its door to the living room, then the room.
  [6.5, 8.4, -1.52, -1.18],
  [8.24, 12.5, -11.8, -0.75],
]
const furniture = [
  // Tree, column, bench, table, planter, corner leaf and trough.
  [2.3, 2.96, -4.44, -3.76],
  [5, 5.32, -6.36, -6.04],
  [1, 5, -6.8, -6.6],
  [4.43, 5.29, -1.54, -0.2],
  [3.82, 4.28, -2.68, -2.22],
  [5.07, 5.53, -1.98, -1.52],
  [3.97, 4.43, -1.05, -0.59],
  [0.2, 0.85, -2.65, -1.66],
  [0.2, 0.7, -5.9, -4.6],
  [6.9, 7.6, -9, -1.83],
  [6.9, 7.6, -0.93, 0],
  // Living room: stair, writing cases, tall case, tables and chairs.
  [8, 8.38, -12, -4.4],
  [10.2, 12.9, -6.1, -4.9],
  [9.6, 10.4, -10.1, -9.4],
  [10.9, 12.6, -8.8, -7.9],
  [11.2, 12.75, -2.25, -1.45],
  [9.4, 10.1, -3.9, -3.1],
  [11.2, 11.9, -4.1, -3.4],
  [8.6, 9.3, -8.45, -7.75],
]
export function openInside(u: number, v: number) {
  const clear = 0.24
  return (
    rooms.some(([l, r, far, near]) => u > l && u < r && v > far && v < near) &&
    !furniture.some(
      ([l, r, far, near]) => u > l - clear && u < r + clear && v > far - clear && v < near + clear,
    )
  )
}
// The same way in as points, for whoever is sent there by a click.
export const passages = [
  [
    [-0.5, 2.6],
    [-0.5, -1.13],
    [1.3, -1.13],
    [3.6, -3.1],
    [6, -2.8],
    [6.6, -1.35],
    [8.9, -1.35],
    [8.85, -4.4],
    [9.5, -6.9],
  ].map(([u, v]) => ({ x: outer["L'Esprit Nouveau"].x + u, z: outer["L'Esprit Nouveau"].z + v })),
  hallWay,
  salonWay,
  // Through the northwest arch of the water-lily garden. It lies askew to the
  // grid of the search.
  [
    { x: moves['37b'].x! - 6.6, z: moves['37b'].z! - 6.6 },
    { x: moves['37b'].x! - 3.9, z: moves['37b'].z! - 3.9 },
  ],
  // By the door AUSTRIA through the reception room and the long hall, down into the show halls and
  // out by the covered way.
  [
    [23.15, -5.4],
    [23.15, 1.5],
    [20.6, 3.05],
    [17.75, 3.05],
    [17.4, 4.2],
    [2.72, 4.2],
    [2.72, 7.6],
    [2.72, 10.35],
    [14.95, 10.35],
    [14.95, 15.9],
    [11, 15.9],
  ].map(([u, v]) => {
    const { x, z, bearing } = outer.Autriche
    const [c, s] = [Math.cos((bearing * Math.PI) / 180), Math.sin((bearing * Math.PI) / 180)]
    return { x: x + c * u - s * v, z: z + s * u + c * v }
  }),
]

// How far a point lies from a fence that turns corners.
const near = (line: readonly (readonly [number, number])[], u: number, v: number) =>
  Math.min(
    ...line.slice(1).map(([c, d], i) => {
      const [a, b] = line[i]
      const t = ((u - a) * (c - a) + (v - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)
      const e = Math.max(0, Math.min(1, t))
      return Math.hypot(u - a - e * (c - a), v - b - e * (d - b))
    }),
  )
// Walking limits, in metres of each building's own frame.
export function outerHit(ref: string, x: number, z: number, pad: number) {
  if (ref === '78g') return valleyHit(x, z, pad)
  if (ref === '136') return quayHit(x, z, pad)
  if (ref === '33')
    return presseHit(x - outer['Restaurant de la Presse'].x, z - outer['Restaurant de la Presse'].z, pad)
  if (ref === '34')
    return officesHit(x - outer['Station offices'].x, z - outer['Station offices'].z, pad)
  if (ref === '28') return ecureuilHit(x - outer.Écureuil.x, z - outer.Écureuil.z, pad)
  if (ref === '42') return cresHit(x, z - outer.Crès.z, pad)
  const { x: X, z: Z, bearing } = outer[outerPlots[ref]]
  const size = outerSize[outerPlots[ref]] ?? 1
  const a = (bearing * Math.PI) / 180,
    u = ((x - X) * Math.cos(a) + (z - Z) * Math.sin(a)) / size,
    v = ((z - Z) * Math.cos(a) - (x - X) * Math.sin(a)) / size
  pad /= size
  const on = (l: number, r: number, far: number, near: number) =>
    u > l - pad && u < r + pad && v > far - pad && v < near + pad
  if (ref === '120a') return egliseHit(u, v, pad)
  if (ref === '120f') return mairieHit(u, v, pad)
  if (ref === '120c') return pharmacieHit(u, v, pad)
  if (ref === '120n') return poissonnerieHit(u, v, pad)
  if (ref === '120d') return sabotierHit(u, v, pad)
  if (ref === '120h') return bourgeoisHit(u, v, pad)
  if (ref === '120g') return tisserandHit(u, v, pad)
  if (ref === '120i') return aubergeHit(u, v, pad)
  if (ref === '120j') return boulangerieHit(u, v, pad)
  if (ref === '120q') return cimetiereHit(u, v, pad)
  if (ref === '120a2') return marbrierHit(u, v, pad)
  if (ref === '120l') return sanitaireHit(u, v, pad)
  if (ref === '132') return ecoleHit(u, v, pad)
  if (ref === '120b') return bazarHit(u, v, pad)
  if (ref === '120e') return tousHit(u, v, pad)
  if (ref === '60') return parkHallHit(u, v, pad)
  if (ref === '84') return ussrHit(u, v, pad)
  if (ref === '87') return espagneHit(u, v, pad)
  if (ref === '88') return roseraieHit(u, v, pad)
  if (ref === '114') return commissariatHit(u, v, pad)
  if (ref === '89') return postesHit(u, v, pad)
  if (ref === '82') return centralHit(u, v, pad)
  if (ref === '62b') return japonHit(u, v, pad)
  // Two plots: the house on the avenue with its court, and the terrace by the river.
  if (ref === '63') return v < 19 && autricheHit(u, v, pad)
  if (ref === '63b') return v >= 19 && autricheHit(u, v, pad)
  // Two plots: the building with its forecourt, and the garden with the marble portico.
  if (ref === '94') return u < 41.2 && villeHit(u, v, pad)
  if (ref === '94b') return u >= 41.2 && villeHit(u, v, pad)
  if (ref === '85') return maisonHit(u, v, pad)
  if (ref === '85b') return bernheimHit(u, v, pad)
  if (ref === '96') return moranceHit(u, v, pad)
  if (ref === '43m') return moserHit(u, v, pad)
  if (ref === '97b') return ploquinHit(u, v, pad)
  if (ref === '95') return rouxSpitzHit(u, v, pad)
  if (ref === '97') return clubHit(u, v, pad)
  if (ref === '79') return danemarkHit(u, v, pad)
  if (ref === '78b') return turquieHit(u, v, pad)
  if (ref === '80') return greceHit(u, v, pad)
  if (ref === '81') return suisseHit(u, v, pad)
  if (ref === '86') return yougoslavieHit(u, v, pad)
  if (ref === '80g') return oratoireHit(u, v, pad)
  if (ref === '42r') return asturienneHit(u, v, pad)
  if (ref === '42a') return reimsHit(u, v, pad)
  if (ref === '106') {
    const tight = Math.max(0, pad - 0.28)
    const foot = (x: number, z: number, w: number, d: number) =>
      on(x - w / 2, x + w / 2, z - d / 2, z + d / 2)
    return (
      // Counters, and everything behind them. The hall between is open.
      on(-5.8, -2.85, -28.1, -5.4) ||
      on(1.86, 4.66, -28.1, -5.4) ||
      on(-5.8, 4.66, -28.1, -24.82) ||
      on(-7, -5.8, -14.6, -9.1) ||
      // Doors as wide as an arm's length need no more than a shoulder of room.
      // The west pair is shut, the east pair stands open.
      on(-2.95, -0.26 - tight, -3.6, -3.5) ||
      on(1.86, 2.7, -5.4, -2.65) ||
      on(-2.9, -2.1 - tight, -2.85, -2.65) ||
      on(-6.3, -2.2, -5.4, -2.9) ||
      on(-6.3, -6.1, -2.9, 3) ||
      on(-2.4, -2.2, -2.9, 2.95) ||
      on(2.6, 4.25, -5.1, -3.2) ||
      foot(0, 2.1, 0.2 - 2 * tight, 0.8) ||
      foot(0, -2.1, 0.2 - 2 * tight, 0.8) ||
      foot(1.77, 0, 0.8, 0.2) ||
      foot(-1.77, 0, 0.8, 0.2)
    )
  }
  if (ref === '110')
    return (
      on(-0.86, 14.65, -10.06, 0.35) ||
      on(14.6, 18.7, -2.3, 0.35) ||
      on(-1.1, 5.2, 2.15, 3.45) ||
      on(-2.8, -2.5, -7.3, -3.3) ||
      hitsRonde(u, v, pad) ||
      Math.hypot(u - 5.6, v - 11.4) < 1 + pad
    )
  if (ref === '118') {
    const a = Math.abs(u)
    const at = (l: number, r: number, far: number, near: number) =>
      a > l - pad && a < r + pad && v > far - pad && v < near + pad
    return (
      // Rooms either side of the passage, and the walls round the stairs.
      at(4.5, 10.36, -15.9, -2.45) ||
      at(4.4, 8.7, -0.15, 0.1) ||
      at(4.3, 4.6, -2.45, 0) ||
      at(9.8, 10.5, 0, 1.2) ||
      at(10.26, 10.5, -2.45, 0) ||
      at(4.85, 5.6, 0.1, 0.85) ||
      // Columns, piers and posts.
      at(2.3, 2.75, -0.95, 0.2) ||
      [-1.3, -3.2, -7, -11.5].some((z) => on(-1.25, -0.95, z - 0.15, z + 0.15))
    )
  }
  if (ref === '71') {
    const { small, big, end } = berryFence
    return (
      // The farmhouse: front wing, long range and back wing.
      on(-9.1, 0, -3.35, 0) ||
      on(-9.1, -4.12, -11.4, 0) ||
      on(-9.1, -0.1, -11.4, -7.21) ||
      // The house across the court.
      on(14.1, 19.7, -11.3, -0.1) ||
      on(11.1, 14.1, -11.3, -7.7) ||
      // Fence, and the leaves of the cart gate that stand open.
      on(0, big[0] + 0.08, -0.17, 0.2) ||
      on(big[1] - 0.08, end, -0.17, 0.2) ||
      on(big[0] - 0.95, big[0], -1.15, 0) ||
      on(big[1], big[1] + 0.95, -1.15, 0) ||
      on(small[0], small[1], 0, 0.24) ||
      berryTrees.some(([x, z]) => Math.hypot(u - x, v - z) < 0.3 + pad) ||
      // Dovecote posts, washing machine, stove, trough and tables.
      [0, 1.74].some((x) => [-10.28, -8.54].some((z) => on(x - 0.15, x + 0.15, z - 0.15, z + 0.15))) ||
      on(-0.1, 1.1, -9.5, -8.7) ||
      on(0.6, 1.7, -10.7, -10) ||
      on(1.55, 2.35, -10.25, -8.55) ||
      on(-0.1, 2.85, -3.1, -2.2) ||
      on(-1.5, -0.6, -7.2, -6.7) ||
      on(-3.15, -2.75, -5.95, -5.55) ||
      // Cart sheds: posts, back and end wall.
      berrySheds.some(
        ({ l, r, end: s }) =>
          on(l, r, -20.4, -20.1) ||
          (s > 0 ? on(l - 0.1, l + 0.25, -20.1, -16.4) : on(r - 0.25, r + 0.1, -20.1, -16.4)) ||
          shedPosts(l, r).some((x) => on(x - 0.1, x + 0.1, -16.4, -16.2)),
      )
    )
  }
  if (ref === '128') {
    // Every wall is straight and the corners are blunt, so a point is outside when it
    // lies clear of one of them.
    const { walls, stoop } = bretagne
    const { post, parapet } = stoop
    const within = walls.every(([a, b], i) => {
      const [c, d] = walls[(i + 1) % walls.length],
        l = Math.hypot(c - a, d - b)
      return ((c - a) * (v - b) - (d - b) * (u - a)) / l < pad
    })
    // Up the steps to the threshold, between the wall and the parapet.
    return (
      within ||
      Object.values(bretagne.fences).some((line) => near(line, u, v) < pad) ||
      on(4.72, 5.71, 1.74, 2.1) ||
      on(5.7, 8.45, 1.74, 2.1) ||
      on(8.05, 8.45, 0, 2.1) ||
      on(-post.z1, -post.z0, post.l, post.r) ||
      on(-post.z1, parapet.deep - post.z1, parapet.end, post.l) ||
      on(-post.z1, 0.8, parapet.end - 0.1, parapet.end + 0.28) ||
      on(16.6, 17.2, -31.1, -25.35) ||
      on(17, 17.4, -23.8, -19.8)
    )
  }
  if (ref === '119') {
    const { door } = court,
      { foot, tread, far, turn } = alsaceStairs
    return (
      // Front of the south wing, the gate in the middle, then the porch.
      on(-9.58, -1.45, -0.4, 0) ||
      on(1.45, 4.71, -0.4, 0) ||
      on(8.9, 9.52, -0.62, 0) ||
      on(-9.58, -9.18, -15.2, 0) ||
      on(9.12, 9.52, -15.2, -4.75) ||
      on(-9.58, 9.52, -15.2, -14.8) ||
      on(4.7, 9.52, -5.15, -4.75) ||
      // Court walls, stairs and the wall behind them.
      on(-4.6, -4.2, -6, 0) ||
      on(4.36, 4.71, -6, 0) ||
      on(-4.6, -door, -6.35, -6) ||
      on(door, 4.71, -6.35, -6) ||
      on(foot + tread, 4.4, turn, -0.4) ||
      on(-4.4, -foot - tread, turn, -0.4) ||
      on(3.1, 4.4, -6, turn) ||
      on(-4.4, -3.1, -6, turn) ||
      // Piers and dividing walls of the rooms, and their benches.
      on(-5, -4.8, -15.2, -11.25) ||
      on(4.85, 5.05, -15.2, -11.25) ||
      on(-2.65, -2.15, -8.45, -7.95) ||
      on(2.15, 2.65, -8.45, -7.95) ||
      on(-2, 2, -14.45, -13.95) ||
      on(-9, -8.5, -13.5, -9.5) ||
      on(8.4, 8.9, -13.6, -9.6) ||
      Math.hypot(u - 0.08, v - 5.38) < 0.3 + pad
    )
  }
  if (openInside(u, v)) return false
  if (on(-0.1, 12.95, -15.5, 0.5)) return true
  const reach = swell(u, pad)
  return u > hall.west - pad && u < pad && v < hall.shoulder + reach && v > hall.back - reach
}

// The market booths up the quay from that gate, in its frame: north of the
// middle of the road and out towards the town, to the centre of each.
// Kerb of the raised pavement north of the road before the gate, as [north, out].
// Its face solves to 6 m from the middle in A45693S, with a rounded nose where
// carts turn in to the gate. Then the four posts and the cart at the kerb.
export const kerbNorth = [
  [6.35, 2.3],
  [6.6, 8],
  [7, 13],
  [6.95, 14.4],
  [6.5, 15.3],
  [6.12, 16.1],
  [6, 16.9],
  [6, 31],
  [6.25, 34],
  [6.25, 44],
] as const
export const wayside = [
  [-9.5, 10.1],
  [-9.75, 1.9],
  [7.15, 5.6],
] as const
export const cart = { x: 5.52, z: 34.8 }
export const stalls = { north: 8.12, out: [22.1, 16.1], deep: 1.3, wide: 1.95 }

// Piers, iron grille, plank gates and fences of the Porte d'Orsay. The way
// through is the open leaf on the north side.
export function orsayHit(x: number, z: number, pad: number) {
  const { x: X, z: Z, bearing } = outer["Porte d'Orsay"]
  if (Math.abs(x - X) > 28 || Math.abs(z - Z) > 28) return false
  const a = (bearing * Math.PI) / 180,
    u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
    v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
  if (v > 13)
    return (
      stalls.out.some(
        (out) => Math.abs(v - out) < stalls.wide + pad && Math.abs(u - stalls.north) < stalls.deep + pad,
      ) ||
      Math.hypot(u - 6.66, v - 24.75) < 0.4 + pad ||
      (Math.abs(u - cart.x) < 0.62 + pad && v > cart.z - 2.4 - pad && v < cart.z + 2.1 + pad)
    )
  const side = Math.abs(u)
  if (side < 3.6) return v > -0.05 - pad && v < 1.3 + pad
  if (side < 4.9 + pad) return Math.abs(v) < 1.92 + pad
  if (side > 12.6 + pad) return false
  return (u < 0 || u > 6.95 - pad) && Math.abs(v) < 0.09 + pad
}

// The estimated rows of the Cours-la-Reine give way to the open view of plate
// II-51: the café, its lawn and the ground from which it was taken.
export function outerClearing(x: number, z: number) {
  // Open ground round the tourist pavilion, from the road to the main gate (A-144_0025).
  if (x > -52 && x < -28.4 && z > -193 && z < -146) return true
  // The tree of the low quay whose crown filled the place where A47119S was taken.
  if (x > -169 && x < -160 && z > -62 && z < -52) return true
  // The estimated rows stood where the lower quay is.
  if (belowAvenue(x, z)) return true
  // The cutting of the railway beside the amusement park.
  if (overLine(x, z)) return true
  // The avenue before the farm of Berry, where both of its cameras stood.
  if (x > 173.2 && x < 207.2 && z > -141 && z < -127) return true
  // The avenue before the Soviet pavilion, open in all of its photographs.
  if (x > -121 && x < -102 && z > -124.4 && z < -103.4) return true
  {
    const { x: X, z: Z, bearing } = outer.URSS
    const a = (bearing * Math.PI) / 180,
      u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
      v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
    if (u > -2 && u < 32 && v > -5.5 && v < 14) return true
  }
  // The sunken garden round the Home du Jour, whose trees are listed below.
  if (inValley(x, z) || byOratory(x, z) || byAsturienne(x, z) || byReims(x, z)) return true
  // The round basin before the Commissariat général and the bed that rings it.
  if (Math.hypot(x + 164.83, z + 148.3) < 4.6) return true
  // The terrace and court of the architects' club, whose trees are listed below too.
  {
    const { x: X, z: Z, bearing } = outer.Club
    const a = (bearing * Math.PI) / 180,
      u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
      v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
    if (u > -24 && u < 24 && v > -15 && v < 27) return true
  }
  // The Ville de Paris, its forecourt and the garden with the marble portico.
  {
    const { x: X, z: Z, bearing } = outer['Ville de Paris']
    const a = (bearing * Math.PI) / 180,
      u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
      v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
    if (u > -42 && u < 70 && v > -15 && v < (Math.abs(u) < 14 ? 37 : 18)) return true
  }
  // The garden of the Spanish pavilion, whose own trees are listed below.
  {
    const { x: X, z: Z, bearing } = outer.Espagne
    const a = (bearing * Math.PI) / 180,
      u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
      v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
    if (u > -19 && u < 21 && v > -18 && v < 13) return true
  }
  // The rose garden beside it, with the two trees of plate VII.
  {
    const { x: X, z: Z, bearing } = outer.Roseraie
    const a = (bearing * Math.PI) / 180,
      u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
      v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
    if (u > -9.5 && u < 9.5 && v > -11.5 && v < 11.5) return true
  }
  // The court before the village church, with one row of chestnuts of its own (A47985, A47107).
  {
    const { x: X, z: Z, bearing } = outer.Eglise
    const a = (bearing * Math.PI) / 180,
      u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
      v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
    if (u > -42 && u < 17 && v > -16 && v < 14) return true
  }
  // The terraces of Austria and of the Japanese restaurant. The trees of plan VI are kept.
  for (const [name, l, r, n, s] of [
    ['Autriche', -4, 28, 14.6, 42],
    ['Autriche', -2.5, 28, -1.5, 12.6],
    ['Restaurant japonais', -15, 15, -6, 17.5],
  ] as const) {
    const { x: X, z: Z, bearing } = outer[name]
    const a = (bearing * Math.PI) / 180,
      u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
      v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
    if (u > l && u < r && v > n && v < s) return true
  }
  const { x: X, z: Z, bearing } = outer['Halte-relais']
  const a = (bearing * Math.PI) / 180,
    u = (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
    v = (z - Z) * Math.cos(a) - (x - X) * Math.sin(a)
  return u > -17 && u < 22 && v > -14 && v < 27 && (v > 0 || u > -8)
}

// Old trees of the Grand Palais garden that L'Esprit Nouveau was built among.
// The first rises through the round eye of its roof. Its bare trunk is in
// oldTree.ts, and `lift` sets the crown on top of it. The others follow the
// crowns in the photographs and the rows of today, with heights inferred.
const spot = ({ x, z, bearing }: { x: number; z: number; bearing: number }, u: number, v: number) => {
  const a = (bearing * Math.PI) / 180
  return { x: x + u * Math.cos(a) - v * Math.sin(a), z: z + u * Math.sin(a) + v * Math.cos(a) }
}
export const outerTrees: {
  x: number
  z: number
  height: number
  angle: number
  width: number
  lean?: number
  lift?: number
  forked?: boolean
  seen?: boolean
  bare?: boolean
  within?: boolean
  exact?: boolean
  traced?: 2 | 4 | 9 | 10
  elm?: boolean
  round?: boolean
  high?: boolean
}[] = [
  // On the bare stem before the mausoleum. Turned, like the one beside it in northTrees.ts, until
  // the tower stands free in A47891.
  {
    ...spot(outer.Mausolée, tall.x, tall.z),
    height: 14.5,
    angle: 5.5,
    width: 0.6,
    lift: tall.high - 0.35,
    high: true,
    seen: true,
  },
  ...valleyTrees.map(([x, z], i) => ({
    x,
    z,
    height: 14 + ((i * 7) % 5),
    angle: i * 2.4,
    // The fourth hangs over the right edge of A45450 only, clear of the front.
    width: i === 3 ? 0.52 : 0.72,
    lift: earth(x, z),
  })),
  ...[
    { x: 2.87, z: -4.2, height: 13.4, angle: 0.7, width: 1.55, lift: 9.1 },
    // Three trunks fixed by two photographs each, in rows that still stand. The
    // second leans away, so that no branch enters the building.
    { x: 14.2, z: 5.5, height: 26, angle: 5.2, width: 0.74, lean: -0.09 },
    { x: 15.2, z: -6.5, height: 29, angle: 6.26, width: 0.63, lean: -0.13 },
    { x: 20.6, z: 4.8, height: 18.4, angle: 5.4, width: 0.9 },
    // Across the walk from the first. The garden view shows it left of the
    // first and as thick, so as near, and no view of the front has it.
    { x: 13.4, z: 7.8, height: 26, angle: 5.9, width: 0.72, lean: -0.09 },
    // At the right of the round building G.74, where the colour plate A45626S has it dark
    // before the palace and leaves the bay with the cartouche clear. No trunk stood before the
    // front between here and the south-east corner: two photographs show it bare.
    // Its boughs hang over the round hall in CNAM-II-65.
    { x: -5.5, z: 8, height: 20, angle: 3.3, width: 1.05 },
    { x: 20.8, z: -14.2, height: 19, angle: 0.9, width: 1.1 },
    { x: 28.4, z: -9.8, height: 18.2, angle: 0.2, width: 0.9 },
    { x: 31.6, z: 2.4, height: 17.6, angle: 2.9, width: 0.8 },
  ].map((tree) => {
    const { x, z } = outer["L'Esprit Nouveau"]
    return { ...tree, x: tree.x + x, z: tree.z + z }
  }),
  { x: -149.5, z: -185.6, height: 15.8, angle: 0.5, width: 0.9 },
  { x: -145.2, z: -185.9, height: 15, angle: 2.4, width: 0.9 },
  // The great trunk at the left edge of A45626S, over the loose shrubs.
  { x: -158.3, z: -152.3, height: 30, angle: 1.2, width: 0.62 },
  // Right of the Soviet pavilion, at the edge of its three photographs.
  { x: -93.4, z: -103.6, height: 14.4, angle: 1.2, width: 0.9 },
  // Round the Commissariat général. Plate VII marks their trunks with small rings. A45626S shows
  // the crowns behind the Halte-relais. Tall and narrow, as notice 00159175 shows the porch free.
  { x: -168.2, z: -164.7, height: 22, angle: 2.6, width: 0.62 },
  { x: -180.5, z: -150, height: 24, angle: 5.7, width: 0.55 },
  { x: -171.2, z: -148.7, height: 25, angle: 1.9, width: 0.5 },
  // The dark forked chestnut on the lawn behind Spain, by its foot and fork in A45637. Its form is
  // that of the one by Monaco's fountain, turned so that the low bough goes to the right as seen.
  { x: -164.65, z: -113.73, height: 16.41, angle: 4.785, width: 1, exact: true, traced: 2 },
  // The old chestnut before the Alsatian oratory, limb by limb from A47139. Plan VII has its ring 1.7 m
  // farther back, but in the plate the low fence passes behind the trunk.
  {
    x: -230.63,
    z: -142.62,
    height: 16.41,
    angle: 0,
    width: 1,
    exact: true,
    seen: true,
    bare: true,
    traced: 10,
  },
  // The planes of the Quai d'Orsay outside the gate. The first four on each side
  // stand where A45693S shows their feet, good to 2 m in depth. The rest, the
  // three behind the fence and all heights are estimates.
  ...(
    [
      [-9.9, 11.9],
      [-10.4, 4.4],
      [-9.8, 0.7],
      [-11.6, 1.2],
      [-9.8, 19],
      [-9.4, 26.5],
      [-9.9, 34],
      [-9.4, 41],
      [7.15, 3.3],
      [7.25, 7.7],
      [7.5, 10.6],
      [7.7, 13.6],
      [11.3, 17],
      [11.6, 24.5],
      [10.6, 31.5],
      [10.2, 38.5],
      [7.6, -19.5],
      [11.4, -9.5],
      [12.4, -27],
    ] as const
  ).map(([u, out], i) => {
    const { x, z, bearing } = outer["Porte d'Orsay"]
    const a = (bearing * Math.PI) / 180,
      young = i > 7 && i < 12
    return {
      x: x + u * Math.cos(a) - out * Math.sin(a),
      z: z + u * Math.sin(a) + out * Math.cos(a),
      height: (young ? 12.4 : i < 4 ? 18.8 : 16.4) + ((i * 2.3) % (young ? 1.8 : i < 4 ? 1.6 : 3.6)),
      angle: (i * 2.1 + 5.2) % 6.28,
      width: young ? 0.74 : 0.86,
    }
  }),
  // Chestnuts before the Ville de Paris, from plan VI. A47657S shows the inner four.
  ...villeTrees.map(([u, v, height, angle, width]) => {
    const { x, z, bearing } = outer['Ville de Paris']
    const a = (bearing * Math.PI) / 180
    return {
      x: x + u * Math.cos(a) - v * Math.sin(a),
      z: z + u * Math.sin(a) + v * Math.cos(a),
      height,
      angle,
      width,
    }
  }),
  ...villeAvenue,
  ...villeElms,
  // In the garden of Moser, by A45406S.
  ...moserTrunks.map(([u, v, height, angle, width, lean], i) => ({
    x: moser.x + u,
    z: moser.z + v,
    height,
    angle,
    width,
    ...(lean && { lean }),
    ...(!i && { forked: true }),
    lift: moserRise(u, v) + moserLevel(u, v) - moserDrop - (i ? 0 : 0.1),
  })),
  // The five in the court and on the terrace of Austria, from plan VI. The avenue's own rows are
  // in src/plants/northTrees.ts.
  ...autricheTrees
    .filter(([, w]) => w > 20)
    .map(([u, w], i) => {
      const { x, z, bearing } = outer.Autriche
      const a = (bearing * Math.PI) / 180
      return {
        x: x + u * Math.cos(a) - w * Math.sin(a),
        z: z + u * Math.sin(a) + w * Math.cos(a),
        // Plate II-69 shows a grown one on the terrace and lower crowns behind the covered way,
        // photograph 00159515 of the ministry a low spreading one behind the figure.
        height: [9.6, 9, 14.5, 5.2, 9.4][i],
        angle: (i * 2.3 + 0.5) % 6.28,
        width: [0.62, 0.6, 0.6, 1, 0.75][i],
      }
    }),
  // Before the great window of the Maison d'Alsace, the young chestnut of A48012, limb by limb. Its
  // foot is where the lines of sight of A48012 and A45706S cross. Its height is inferred.
  { x: -293.52, z: -50.26, height: 8.54, width: 1, angle: 0, exact: true, traced: 9 as const },
  // Round the house, the last tree of the
  // avenue's walk and the row of the quay (A-144_0024).
  // West of x -281 the rows of the avenue are in src/places/gates/albertTrees.ts, from the plans.
  ...(
    [
      [16.8, 28.9, 16, 2.1, 0.92],
      ...[-41, -33, -25, -17, -9, -1, 7, 15, 23, 31].map((v, i) => [
        -21.5 - (i % 2) * 0.6,
        v,
        12.6 + ((i * 1.9) % 2.2),
        (i * 1.13) % 3.1,
        0.9,
      ]),
    ] as [number, number, number, number, number][]
  ).map(([u, v, height, angle, width]) => {
    const { x, z, bearing } = outer["Maison d'Alsace"]
    const a = (bearing * Math.PI) / 180
    return {
      x: x + u * Math.cos(a) - v * Math.sin(a),
      z: z + u * Math.sin(a) + v * Math.cos(a),
      height,
      angle,
      width,
    }
  }),
  // Round the farm of Berry: the young chestnuts in iron guards on the avenue, the two behind the court in A73816X, and the wood behind the roofs by eye.
  // Those beside the open cart sheds are limbed up, or their boughs hung in under the tiles.
  ...(
    [
      ...berryTrees.map(([u, v], i) => [u, v, 12 + 0.5 * (i % 2), 1.4 + 2.2 * i, 0.46]),
      [1.3, -13.4, 12.8, 0.7, 0.72],
      [6.06, -13.4, 12.2, 3.6, 0.72],
      [-9.8, -14.2, 13.8, 5.2, 0.85],
      [-15.5, -12.5, 14.6, 0.4, 0.9],
      [-13.8, -20.5, 15, 4.4, 0.9],
      [-6.5, -22, 14.8, 2.9, 0.9],
      [-4.2, -13.9, 13.2, 2.2, 0.8],
      [10.9, -14.1, 13.4, 1.1, 0.8],
    ] as [number, number, number, number, number][]
  ).map(([u, v, height, angle, width]) => {
    const { x, z, bearing } = outer.Berry
    const a = (bearing * Math.PI) / 180
    return {
      x: x + u * Math.cos(a) - v * Math.sin(a),
      z: z + u * Math.sin(a) + v * Math.cos(a),
      height,
      angle,
      width,
      ...(v > -14.3 && v < -13 && { high: true }),
    }
  }),
  // By the rose garden of Luxembourg, outside its walls. Plate XCIV of the report
  // shows the first one sheared to a flat face along the avenue.
  ...(
    [
      [3.3, -8.7, 13.6, 0.1, 1],
      [3.35, 8.4, 13.1, 3.9, 0.5],
    ] as [number, number, number, number, number][]
  ).map(([u, v, height, angle, width]) => {
    const { x, z, bearing } = outer.Roseraie
    const a = (bearing * Math.PI) / 180
    return {
      x: x + u * Math.cos(a) - v * Math.sin(a),
      z: z + u * Math.sin(a) + v * Math.cos(a),
      height,
      angle,
      width,
      ...(v < 0 && { wall: true }),
    }
  }),
  // Round the Spanish pavilion: the young tree in its iron guard and the one on the axis
  // of the porch, both fixed on plates, then the crowns that hang into three of the views.
  // The last but one stands where plan VI draws it, a step beside the camera of A45634S.
  ...(
    [
      [-6.35, 1.85, 5.9, 1.83, 0.4, 1.7],
      [-0.1, 3.4, 11, 5.76, 0.6, 3.2],
      [-15.6, 3.6, 12.6, 5.1, 0.74],
      [-17.5, 9.1, 13.4, 2.3, 0.85],
      [-15.24, -14.39, 9.5, 5.5, 1.2],
      [13.4, -16.6, 16.41, 0, 1, undefined, 3],
    ] as [number, number, number, number, number, number?, 3?][]
  ).map(([u, v, height, angle, width, lift, traced]) => {
    const { x, z, bearing } = outer.Espagne
    const a = (bearing * Math.PI) / 180
    return {
      x: x + u * Math.cos(a) - v * Math.sin(a),
      z: z + u * Math.sin(a) + v * Math.cos(a),
      height,
      angle,
      width,
      ...(lift && { lift }),
      ...(traced && { traced, exact: true }),
    }
  }),
  // Round the architects' club: the forked chestnut on the terrace, grown to its own form and
  // turned with the house, then the chestnut by the right porch, and the court trees of plan VI. The last
  // three stand by eye, for the leaves that close both sides of A45607S. Those by the zinc pavilion are
  // in northTrees.ts: A47889 shows the ground before its door free.
  {
    ...spot(outer.Club, forked.x, forked.z),
    height: (14.5 * 10.5) / 12.9,
    angle: (-outer.Club.bearing * Math.PI) / 180,
    width: 1,
    lift: clubTerrace,
    forked: true,
  },
  ...(
    [
      [kept.x, kept.z, 15.5, 2.2, 1.2, 4.6],
      [-12.25, -2.8, 24, 0.6, 0.72, 0.3],
      [-8.9, -10.75, 25, 2.7, 0.75, 0.2],
      [-12.05, -12, 24.4, 4.6, 0.75],
      [-15.4, -11.3, 24, 1.3, 0.75],
      [-16.9, -16.1, 25, 5.4, 0.78],
      [16.2, 1.2, 21, 4.1, 0.8],
      [17.6, 12, 17, 0.4, 0.95],
      [18.6, 18.6, 16.4, 2.4, 0.9],
    ] as [number, number, number, number, number, number?][]
  ).map(([u, v, height, angle, width, lift]) => ({
    ...spot(outer.Club, u, v),
    height,
    angle,
    width,
    ...(lift && { lift }),
    ...(u === kept.x && { seen: true }),
  })),
  // The row of chestnuts before the village church, on stems of their own.
  ...crowns.map(({ x: u, z: v, ...tree }) => {
    const { x, z, bearing } = outer.Eglise
    const a = (bearing * Math.PI) / 180
    return {
      x: x + u * Math.cos(a) - v * Math.sin(a),
      z: z + u * Math.sin(a) + v * Math.cos(a),
      ...tree,
    }
  }),
  // Before the door of the Yugoslav pavilion: two chestnuts that A47916S shows whole. Plan VII
  // leaves a gap of two in its row just here.
  ...slavTrees.map(([u, v], i) => {
    const { x, z, bearing } = outer.Yougoslavie
    const a = (bearing * Math.PI) / 180
    return {
      x: x + u * Math.cos(a) - v * Math.sin(a),
      z: z + u * Math.sin(a) + v * Math.cos(a),
      height: [23, 24][i],
      angle: [2.2, 5.1][i],
      width: [0.33, 0.33][i],
    }
  }),
  // By Ti Breiz: the young chestnut of A45610S and A45611S beside the walk. Foot, height and
  // crown were read on the first, whose camera stands on the bakery. Those behind the house in A45689S and plate II-60 are in the rows of the
  // avenue, src/places/gates/albertTrees.ts.
  ...([[21.82, -20.7, 8.4, 1.2, 0.5]] as [number, number, number, number, number][]).map(
    ([u, v, height, angle, width]) => {
      const { x, z, bearing } = outer.Bretagne
      const a = (bearing * Math.PI) / 180,
        k = outerSize.Bretagne!
      return {
        x: x + k * (u * Math.cos(a) - v * Math.sin(a)),
        z: z + k * (u * Math.sin(a) + v * Math.cos(a)),
        height,
        angle,
        width,
      }
    },
  ),
]

// The garden between the wings of the Grand Palais, planted above tree by
// tree. The rougher trees of the surveyed city stay out of it.
export const palaceGarden = (x: number, z: number) => x > -192 && x < -135 && z > -219 && z < -164

// Ground of that garden in L'Esprit Nouveau's own frame: gravel walks, and the
// lawn that rises to the building. See src/places/outer/espritGarden.ts.
// Plate VII draws the diorama hall with two straight sides between two shallow arcs. In
// CNAM-II-65 its left edge and its first rib stand where that shape puts them.
export const hall = { west: -10.9, shoulder: -2.7, back: -15.2, swell: 2.7 }
const half = -hall.west / 2
const curve = (half * half + hall.swell * hall.swell) / (2 * hall.swell)
/** How far the arc of either end reaches past the shoulder, at x. `pad` grows the hall. */
export const swell = (x: number, pad = 0) =>
  Math.sqrt(Math.max(0, (curve + pad) ** 2 - (x + half) ** 2)) - (curve - hall.swell)
const ease = (t: number) => {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}
export const walk = (x: number) => 6 + 0.3 * Math.sin(x * 0.21 + 0.4) - 1.4 * ease((x - 14) / 3)
export const side = 16.4
export const rise = (x: number, z: number) =>
  0.12 +
  0.27 *
    ease((walk(x) - z) / 4.4) *
    ease((x + 18) / 4) *
    ease((side + 0.5 - x) / 3.4) *
    ease((z + 19) / 3) +
  0.012 * Math.sin(1.3 * x + 0.6 * z) * Math.sin(0.9 * z - 0.4 * x)
// Height on the steps before the door of Ti Breiz.
function breizHeight(u: number, v: number) {
  const { nosing, tread: deep, rise: up, count: steps, out, inner, parapet, post } = bretagne.stoop
  if (u > -out && u < 0.9 && v < nosing && v > (u < -inner ? post.l - 0.13 : parapet.end))
    return up * Math.min(u < -inner ? 2 : steps, 1 + Math.floor((nosing - v) / deep))
  const { floor, high, edge, step } = bretagne.terrace
  if (u > 8.4 && v < -19.4 && v > -31.1) {
    if (u >= edge && u < step.out && v > step.l && v < step.r) return high / 2
    let inside = false
    floor.forEach(([a, b], i) => {
      const [c, d] = floor[(i + 1) % floor.length]
      if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) inside = !inside
    })
    return inside ? high : 0
  }
  const { first, tread, rise, count } = bretagne.steps
  if (u < first || u > 8.4 || v < -0.1 || v > 1.74) return 0
  return rise * Math.min(count, 1 + Math.floor((u - first) / tread))
}
export function gardenHeight(x: number, z: number) {
  const court = villeHeight(x, z)
  if (court) return court
  if (x < -429 && x > -455 && z < -36 && z > -60) {
    const { x: X, z: Z, bearing } = outer.Bretagne
    const a = (bearing * Math.PI) / 180
    const k = outerSize.Bretagne!
    return (
      k *
      breizHeight(
        ((x - X) * Math.cos(a) + (z - Z) * Math.sin(a)) / k,
        ((z - Z) * Math.cos(a) - (x - X) * Math.sin(a)) / k,
      )
    )
  }
  if (x < -270 && x > -300 && z < -37 && z > -77) {
    const { x: X, z: Z, bearing } = outer["L'Art en Alsace"]
    const a = (bearing * Math.PI) / 180
    return galleryHeight(
      (x - X) * Math.cos(a) + (z - Z) * Math.sin(a),
      (z - Z) * Math.cos(a) - (x - X) * Math.sin(a),
    )
  }
  if (!palaceGarden(x, z) || z > -172) return 0
  const { x: X, z: Z } = outer["L'Esprit Nouveau"]
  const u = x - X,
    v = z - Z
  const lawn = u > -16.5 && u < side && v < walk(u) ? rise(u, v) : 0.08
  // The steps, then the raised floor. It fades within the walls, where nobody
  // stands, so that a camera passing over does not jump.
  const floor = 1.1,
    ramp = (t: number) => Math.min(1, Math.max(0, t))
  const lane = ramp((u + 1.2) / 0.3) * ramp((v + 1.9) / 0.3)
  if (u > -1.2 && u < 0.3 && v > -1.9 && v < 0.8)
    return Math.max(lawn, lawn + (floor - lawn) * lane * ramp((0.5 - v) / 1))
  const within =
    ramp((v < -0.6 && v > -1.6 ? 1 : u) / 0.4) *
    ramp((12.95 - u) / 0.4) *
    ramp((-0.05 - v) / 0.4) *
    ramp((v + 15.5) / 0.4)
  return u > 0 ? lawn + (floor - lawn) * within : lawn
}
