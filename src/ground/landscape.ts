import { closeBy } from '../plants/closeBy.ts'
import { worn } from '../renderer/worn.ts'
import { clear as openGarden } from '../places/outer/ploquinPlan.ts'
import { lineCutting } from '../places/outer/quayLinePlan.ts'
import { gates } from '../world/fair.ts'
import { lambert, lambertPlanting } from '../places/lambert/lambert.ts'
import type { FoliageTextures } from '../plants/foliage.ts'
import { inFormerRiver, landEast, landWest, southTurn } from '../archive/surveys/bridgeSurvey.ts'
import { backdrop } from '../places/city/index.ts'
import { albertQuay } from '../places/albert/lowQuay.ts'
import { mooredBoats } from '../places/quays/boats/moored.ts'
import { belowAvenue, reach } from '../places/albert/quayPlan.ts'
import { albertTrees } from '../places/gates/albertTrees.ts'
import { fenceHit } from '../places/gates/fencePlan.ts'
import { maubourgClearing } from '../places/gates/plan.ts'
import { victorClearing } from '../places/gates/victorPlan.ts'
import { clearStems, oldTree } from '../places/outer/oldTree.ts'
import { axis, frames, yard } from '../places/south/courtSites.ts'
import { court } from '../places/south/gardenSites.ts'
import { well } from '../places/south/guevrekianPlan.ts'
import { clichyCourt, clichyFloor } from './clichyFloor.ts'
import { lilies } from '../places/south/sevresSites.ts'
import { jouetClearing, jouetTrees } from '../places/jouet/plan.ts'
import { outerClearing as outerGround, outerTrees } from '../places/outer/plan.ts'
import { ministryShrubs, parkTrees, quayRoadTrees } from '../places/city/greenery.ts'
import { bend, concorde } from '../places/quays/concorde.ts'
import { avenueBeds } from '../plants/flowerBeds.ts'
import { flowerBed, grassPlot, lawn, looseHedge } from '../plants/gardens.ts'
import { houseBridge } from '../places/quays/quayHall.ts'
import { concordeRow, eastGrove, eastQuay, lowQuay } from '../places/quays/eastQuay.ts'
import {
  gradeRow,
  gradeRuns,
  pontGrove,
  quayGarden,
  quayGrove,
  steps,
  westTerrace,
} from '../places/quays/quayGarden.ts'
import { posterBorder } from '../places/river/posterFence.ts'
import { canopyTrees } from '../plants/canopy.ts'
import { upstreamCrown, upstreamRow } from '../plants/quayTrees.ts'
import { coursTrees } from '../plants/coursTrees.ts'
import { northTrees, onPlan } from '../plants/northTrees.ts'
import { esplanadeTrees, inGrove } from '../plants/esplanadeTrees.ts'
import { coursBeds } from '../plants/coursBeds.ts'
import { palaisClearing, palaisGarden, palaisTrees } from './palaisGarden.ts'
import { forecourtGarden, forecourtTrees } from './forecourt.ts'
import { plaza } from './plaza.ts'
import { standards } from '../plants/clippedCrown.ts'
import { primaveraTrees } from '../places/primavera/primaveraSites.ts'
import { primaveraDetails } from '../places/primavera/primavera.ts'
import { treeLight } from '../plants/treeLight.ts'
import { trimmed } from '../plants/treeTrim.ts'
import { britishPots } from '../places/britain/garden.ts'
import { pomonePots, pomoneTree, soilDepth } from '../places/pomone/pomoneSeats.ts'
import * as T from 'three'
import { britishPlanting, britishTrees } from '../places/britain/index'
import { grove, treeForm, type Planting } from '../plants/foliage.ts'
import {
  groundBox,
  groundForm,
  groundSheet,
  quayBox,
  quayForm,
  oval,
  relief,
  box,
  group,
  drum,
  beam,
  both,
  dark,
  trim,
  rnd,
  pick,
  placement,
} from '../kit/kit'
import { edgeKnots, westEdge } from '../places/quays/quayBoat.ts'
import {
  banks,
  lambertPosts,
  clockGrove,
  eastApron,
  galleryHedges,
  inStation,
  northApron,
  northEdge,
  farBank,
  underTerraces,
  farWest,
  invalidesRoad,
  lowerQuayRun,
  westApron,
  clearGround,
} from '../world/model'
import { carrousel, carrouselDrum } from '../places/river/carrousel.ts'
import { concordeQuay } from '../places/river/concordeQuay.ts'
import { ledgeTrees, tramway } from '../places/river/tramway.ts'
import { arm, middle, toSite } from '../places/vitrail/plan.ts'
import { well as moserWell } from '../places/outer/moserPlan.ts'
import { valleyWell } from '../world/sunkenGarden.ts'
import { roadway } from './layout.ts'
import { avenueLamps } from '../places/south/avenueLamps.ts'

// The parapets of the quays, weathered grey with the walls below them (A45420S).
const stone = 0xc9bfac,
  cream = 0xd2cab8

// Trees over the station are dropped at the end. Until then they must still
// draw their numbers, or every later tree would change.
const outerClearing = (x: number, z: number) =>
  outerGround(x, z) ||
  jouetClearing(x, z) ||
  maubourgClearing(x, z) ||
  victorClearing(x, z) ||
  // Nothing grew on the place at the Pont des Invalides but the rows of the Cours
  // (A-144_0024).
  (x > -300 && x < -244 && z > -152 && z < -92) ||
  onPlan(x, z) ||
  // Nor on its roadway.
  (x < -228 && z < -60 && roadway(x, z) < 0.6) ||
  // Estimated trunks do not stand in the boards round the gardens.
  (z < 0 && fenceHit(x, z, 0.45))
const stationLawn = [
  [73.2, 101.4],
  [75.4, 100],
  [79.5, 99.2],
  [106.2, 97.2],
  [107.6, 98.1],
  [107.9, 104],
  [108.6, 109.5],
  [108.6, 114.6],
  [107.2, 116],
  [88, 116],
  [86, 115.3],
  [75.6, 115.2],
  [74, 113.8],
] as const
const open = (x: number, z: number) => inStation(x, z, 0.3) || clearGround(x, z)

function bed(
  x: number,
  z: number,
  w: number,
  d: number,
  flowers: 'scarlet' | 'mixed' = 'mixed',
  drawn = true,
) {
  if (drawn) flowerBed(x, z, w, d, { flowers })
  // The former beds drew two samples a metre. Later trees depend on them.
  for (let j = 0; j < Math.min(d, 28); j++) for (let i = 0; i < 2; i++) rnd()
}
// The houses now live in backdrop/city.ts. Draw the same numbers from the
// shared sequence so every planted tree keeps its place.
function skipCity(w: number) {
  rnd()
  for (let j = -w / 2 + 2; j < w / 2; j += 4.4) rnd()
}
// Upper bank grain already has a warm mineral tint. Combined albedo
// is sRGB 175/164/145 before aggregate, light and wear.
const bankTones = 0xcdc8c1

// The lower paving before Place Clichy, about the middle of its hole.
function clichySheet() {
  const { west, east, north, south } = clichyCourt
  const x = (west + east) / 2,
    z = (north + south) / 2
  const g = new T.PlaneGeometry(east - west, south - north, 24, 75).rotateX(-Math.PI / 2)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, clichyFloor(p.getX(i) + x, p.getZ(i) + z))
  g.computeVertexNormals()
  return g
}

// Carry the upper parapet around the return rather than across the exit.
function parapet(a: number, d: number, to: number, edge: number) {
  const width = Math.hypot(to - a, edge - d)
  const n = Math.ceil(width / 6)
  group(a, 0, d, (Math.atan2(edge - d, to - a) * 180) / Math.PI, () => {
    box(width / 2, -0.11, 0, width, 1.11, 0.53, stone)
    for (let j = 0; j < n; j++) box((j * width) / n, -0.1, 0, 0.75, 1.45, 0.75, cream)
  })
}

// The 1925 plan shows the open quay between the bridge and plot 54.
// IGN cross sections constrain the footprint. The diagonal behind the
// southeast plinth is represented by a solid retaining face.
function southeastLanding() {
  const { start, turn, step, end, hall, quayEnd, underHall, lip, ledge, back } = eastApron
  groundBox((start + step) / 2, -9, (back + ledge) / 2, step - start, 9, back - ledge, bankTones)
  group(start, 0, lip, 45, () => {
    const length = (turn - start) * Math.SQRT2
    // The diagonal uses ordinary masonry, whose base multiplier is 0.73.
    quayBox(length / 2, -9, 2, length, 8.99, 4, 0xc9bda7)
  })
  // Southeast plinth axis (23.11, 11.94) in the bank frame. IGN returns
  // put the retaining faces near d=9.10 and a=25.81. Allow 9 cm on the
  // end to carry the 5.5 m square plinth, then lap into the upper walk.
  const far = 25.9,
    near = 20.3,
    face = 9.1,
    rear = lip + 0.05
  quayBox((near + far) / 2, -6.08, (face + rear) / 2, far - near, 6.06, rear - face, 0xc9bda7)
  // A low stone deck meets the existing low strip below the arch.
  box((quayEnd - 18) / 2, -9, back / 2, quayEnd + 18, 3.015, back, 0xcbbca3)
  // From the air its floor is as rough and grey as the street, up to a narrow pale kerb.
  const floor = (x: number, z: number, w: number, d: number) =>
    groundBox(x, -6.3, z, w, 0.32, d, bankTones)
  floor((quayEnd + 23) / 2, (back + 1) / 2, quayEnd - 23, back - 1)
  groundBox(
    (end + eastApron.hall) / 2,
    -9,
    (back + 18.6) / 2,
    eastApron.hall - end,
    9,
    back - 18.6,
    bankTones,
  )
  const run = quayEnd - 23
  // The extra width sits inside the bank so the upper walk remains intact.
  group(23, 0, -lowQuay(23), (Math.atan2(lowQuay(23) - lowQuay(quayEnd), run) * 180) / Math.PI, () => {
    quayBox(run / 2, -9, 1.5, run, 3.01, 3, 0xb9a482)
    quayBox(run / 2, -6.25, 0, run, 0.37, 0.34, trim)
    floor(run / 2, 1.6, run, 2.85)
  })
  box(start - 0.72, -0.11, lip, 1.46, 1.11, 0.53, stone)
  parapet(start, lip, turn, ledge)
  parapet(turn, ledge, step, ledge)
  parapet(start - 0.4, back, end, back)
  steps(1)
  parapet(end, back, end, 18.5)
  // The stretch under the Pavillon du Vitrail: a street wall, a parapet open at
  // its two footbridges, and the wall where the cutting ends.
  const [west, east] = [-1, 1].map((k) => stationOf(toSite(k * middle, 0)))
  quayBox((hall + underHall) / 2, -9, back - 0.05, underHall - hall, 8.99, 0.3, 0xb9a482)
  quayBox(hall + 0.05, -9, (back + 18.6) / 2, 0.3, 8.99, back - 18.6, 0xb9a482)
  const gap = (arm.outer - arm.inner) / 2 + 0.05
  parapet(hall, back, west - gap, back)
  parapet(west + gap, back, east - gap, back)
  parapet(east + gap, back, underHall, back)
  eastQuay()
}
// Distance along the south bank from the axis of the bridge.
const stationOf = ([x, z]: [number, number]) => (x - (z - 56) * 0.1) / Math.sqrt(1.01)

// A73764X looks under the west side of plot 55. The trestles and the
// open promenade in A45420S put the high edge well behind the moorings.
// The western closure is provisional. See research/bridge-survey/plot55.md.
function southwestLanding() {
  // Cast the same profile for masonry and coping so there is no
  // overlap at a direction change. The upper lip stands 150 mm proud.
  function strip(cap: boolean) {
    const start = -133 * Math.sqrt(1.01) - (cap ? 103 : 103.5)
    const end = cap ? -43.35 : -43.32
    const points = [start, ...edgeKnots, end]
    const shape = new T.Shape([
      ...points.map((a) => new T.Vector2(a, -westEdge(a) + (cap ? 0.195 : 0.05))),
      ...points.reverse().map((a) => new T.Vector2(a, cap ? -westEdge(a) - 0.195 : -0.05)),
    ])
    return new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2)
  }
  if (worn) {
    // The plate shows courses of old stained stone, like the other walls of the Seine.
    quayForm('poiret-bank', () => strip(false).scale(1, 3.12, 1).translate(0, -9, 0), 0xb9a482)
    quayForm('poiret-lip', () => strip(true).scale(1, 0.52, 1).translate(0, -6.25, 0), trim)
  } else {
    relief('poiret-bank', () => strip(false), 0, -9, 0, 1, 3.12, 1, 0xcbbca3)
    relief('poiret-lip', () => strip(true), 0, -6.25, 0, 1, 0.52, 1, trim)
  }
  // A45420S. Two braced members with breaks. The
  // foot straps follow the crossfall where the narrower quay meets it.
  function barrier(a: number, b: number, n: number) {
    const length = b - a,
      tilt = westEdge(b) - westEdge(a)
    const mid = (a + b) / 2
    for (const y of [-5.35, -4.95])
      quayBox(
        mid,
        y,
        westEdge(mid) + 0.86,
        Math.hypot(length, tilt),
        0.062,
        0.068,
        0x9d8f77,
        (Math.atan2(tilt, length) * 180) / Math.PI,
      )
    for (let i = 0; i <= n; i++) {
      const x = a + (length * i) / n
      const z = westEdge(x) + 0.86
      const h = (d: number) => -5.88 - 0.32 * T.MathUtils.clamp(d, 0, 0.5)
      const rear = h(z)
      box(x, rear - 0.01, z, 0.105, -4.9 - rear, 0.105, 0x897e6b)
      beam(x, h(z - 0.52) + 0.027, z - 0.52, x, -5.011, z, 0.067, 0.06, 0x978568)
      const foot = (lo: number, hi: number) =>
        beam(x, h(lo) + 0.012, lo, x, h(hi) + 0.012, hi, 0.1, 0.039, 0x5b5147)
      const front = z - 0.65,
        back = Math.min(0.5, z + 0.055)
      if (front < 0 && back > 0) {
        foot(front, 0)
        foot(0, back)
      } else foot(front, back)
      box(x, h(z - 0.63) + 0.028, z - 0.63, 0.028, 0.068, 0.029, 0x4e493e)
    }
  }
  barrier(-74.58, -63.2, 7)
  barrier(-61.45, -43.47, 11)
  // Open at the two gangways of Amours.
  barrier(-112.8, -106.4, 4)
  barrier(-104.4, edgeKnots[2], 13)
  barrier(-79.9, -76.4, 2)
  // Not in May: A73765X shows the coping bare beside Délices.

  const { start, end, back } = westApron
  const middle = (start + end) / 2,
    width = end - start
  // The backing overlaps neighbouring solids. On the survey seam the
  // rounded instance transforms can otherwise leave a hairline gap.
  box(middle, -9, back / 2, width + 0.04, 2.55, back + 0.04, 0xcbbca3)
  groundForm(
    'west-grade',
    () => {
      const p: number[] = [],
        indices: number[] = []
      let stride = 0
      for (const x of gradeRuns) {
        const row = gradeRow(x)
        const n = row.length
        stride = 3 * n
        for (const [i, [z, y]] of row.entries()) {
          const j = p.length / 3
          p.push(x, y, z)
          if (i > 0 && j >= n) indices.push(j - n - 1, j - n, j, j - n - 1, j, j - 1)
        }
      }
      // Duplicate the last edge before turning down at the east joint.
      // A separate row keeps the wall normals out of the paving.
      const endIndex = p.length
      for (let i = endIndex - stride; i < endIndex; i += 3) {
        const j = p.length / 3,
          z = p[i + 2]
        p.push(end, p[i + 1], z, end, -6.48, z)
        if (j > endIndex / 3) indices.push(j - 2, j, j - 1, j - 1, j, j + 1)
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      g.setIndex(indices)
      g.computeVertexNormals()
      return g
    },
    0xd2c19f,
  )
  // Cut courses in the shade of the trees, below a projecting cap (A45420S).
  quayBox(middle, -6.5, back - 0.02, width, 6.5, 0.2, 0xa9a294)
  box(middle, -0.29, back - 0.12, width, 0.29, 0.4, stone)
  box(middle, 0, back, width, 1, 0.53, stone)
  box(start, 0, back / 2, 0.53, 1, back, stone)
  for (let i = -870; i < end; i += 8) if (i >= start) box(i, 0, back, 0.75, 1.35, 0.75, cream)
}

// The low platform west of the bridge: its worn edge, the street wall behind
// and the two tram tracks that ran between them.
function westPlatform() {
  const { start, end, back } = farWest,
    low = -68
  const run = low - start,
    middle = (start + low) / 2
  const pale = 0xd4d2cc
  quayBox(middle, -9, -back / 2, run + 0.04, 3.015, back, pale)
  // Behind the edge stones the floor is trodden earth (A45687), level with the
  // rails, where the trees can stand.
  groundSheet(middle, -5.974, -(back + 0.9) / 2, run, back - 0.9, 0xcdc8c1)
  // One face as far as the bridge, with a plinth at the waterline.
  const near = -22.2
  const edge = 2.3
  quayBox((start + near) / 2, -9, edge - 1.2, near - start, 3.03, 2.4, pale)
  quayBox((start + near) / 2, -9, edge - 1.1, near - start, 1.12, 2.4, pale)
  // Mooring rings in cut recesses.
  for (let x = -34; x > start; x -= 13.4) {
    box(x, -6.93, edge + 0.005, 0.4, 0.3, 0.02, 0x3a3630)
    box(x, -6.98, edge + 0.02, 0.3, 0.05, 0.05, 0x4a4038)
  }
  quayBox((start + end) / 2, -9, -back - 0.4, end - start, 9, 1.46, 0xb9a482)
  // The street ends in a return beside the Pont des Invalides.
  quayBox(start - 0.4, -9, -back / 2, 1.46, 9, back, 0xb9a482)
  box(start, 0, -back / 2, 0.53, 1, back, stone)
  // The parapet gives way to the landward block of La Corne d’Or.
  for (const [a, b] of [
    [start, -117.6],
    [-101.6, end],
  ]) {
    box((a + b) / 2, 0, -back, b - a, 1, 0.53, stone)
    for (let x = a; x <= b; x += 8) box(x, 0, -back, 0.75, 1.35, 0.75, cream)
  }
  for (const z of [-13.2, -17.1])
    for (const side of both) {
      box((start - 75) / 2, -5.99, z + side * 0.72, -75 - start, 0.03, 0.07, 0x6f6a64)
      box((start - 75) / 2, -5.99, z + side * 0.62, -75 - start, 0.012, 0.05, 0x3a3733)
    }
}

// A level sheet from x = 0 to `long`, whose far corner on the side of the river is round.
function roundEnd(long: number, wide: number, r: number) {
  const shape = new T.Shape()
  shape
    .moveTo(0, wide / 2)
    .lineTo(0, -wide / 2)
    .lineTo(long - r, -wide / 2)
  shape.absarc(long - r, r - wide / 2, r, -Math.PI / 2, 0, false).lineTo(long, wide / 2)
  return new T.ShapeGeometry(shape, 16).rotateX(-Math.PI / 2)
}

export function* landscape(
  scene: T.Scene,
  leaves: FoliageTextures,
  bank: T.MeshStandardMaterial,
  border: T.MeshStandardMaterial,
) {
  const trees: Planting[] = []
  function tree(x: number, z: number, height: number) {
    const angle = rnd() * Math.PI * 2,
      width = 0.86 + rnd() * 0.25
    const offset = z - banks(x)
    // Preserve the seeded sequence when substituting a measured station.
    const station = offset >= 61 && offset <= 67 ? upstreamRow[x] : undefined
    trees.push(station ?? { x, z, height, angle, width })
    // Preserve the survey layout downstream of the former canopy generator.
    // It consumed four samples for the centre and eight for each of 14 clumps.
    for (let i = 2; i < 116; i++) rnd()
  }

  albertQuay()
  yield
  // The road over the Pont des Invalides, in the setts and rails of its square.
  group(-228.1, 0, 27.4, 83.87, () => groundSheet(-4.35, 0, 0, 112.7, 10.74, 0xcdc8c1))
  mooredBoats()
  yield
  carrouselDrum()
  yield
  for (const s of both) {
    // The river is canted relative to the axis. Slabs meet the ends of the bridge.
    group(0, 0, s * 56, -5.71059, () => {
      // Rol 100132 looks over the lower quay behind the south abutment.
      // Retain a continuous upper walk along the lip of the cutting.
      const depth = s > 0 ? eastApron.back : northApron.back
      const turn = s > 0 ? southTurn : 406
      if (s > 0) {
        // The slab stops round the lily garden, the Collectionneur's sunken garden,
        // Guévrékian's pools and the pool of the metalworkers' court, whose water lies below
        // the street. The holes are square to the river, so four strips square to each place close its corners.
        const turn = 5.71059 * (Math.PI / 180)
        const slab = (x0: number, x1: number, z0: number, z1: number) =>
          groundBox((x0 + x1) / 2, -10, (z0 + z1) / 2, x1 - x0, 10, z1 - z0, bankTones)
        // Half a millimetre over the wall, so that rounding opens no crack at its edge.
        let from = depth - 0.0005
        const lily = { x: lilies.x, z: lilies.z, half: lilies.hole }
        // The railway runs in its cutting beside the amusement park. The city's ground covers the
        // slivers that its slight turn leaves along the sides.
        const line = lineCutting()
          .flat()
          .map(([x, z]) => new T.Vector3(x, 0, z).applyMatrix4(placement().invert()))
        const ends = [Math.min(...line.map((p) => p.x)), Math.max(...line.map((p) => p.x))],
          sides = [Math.min(...line.map((p) => p.z)), Math.max(...line.map((p) => p.z))]
        slab(-landWest, southTurn, from, sides[0])
        slab(-landWest, ends[0], sides[0], sides[1])
        slab(ends[1], southTurn, sides[0], sides[1])
        from = sides[1]
        const { west, east, north, south } = clichyCourt
        const paving = {
          x: (west + east) / 2,
          z: (north + south) / 2,
          half: (east - west) / 2,
          long: (south - north) / 2,
        }
        const holes: { x: number; z: number; half: number; long?: number }[] = [
          paving,
          lily,
          court,
          well,
          { x: axis, z: frames.yard.z, half: yard.well },
        ]
        for (const { x, z, half, long = half } of holes) {
          const garden = new T.Vector3(x, 0, z).applyMatrix4(placement().invert()),
            wideCut = half * Math.cos(turn) + long * Math.sin(turn),
            cut = long * Math.cos(turn) + half * Math.sin(turn)
          slab(-landWest, southTurn, from, garden.z - cut)
          slab(-landWest, garden.x - wideCut, garden.z - cut, garden.z + cut)
          slab(garden.x + wideCut, southTurn, garden.z - cut, garden.z + cut)
          from = garden.z + cut
          const reach = wideCut * Math.cos(turn) + cut * Math.sin(turn) + 0.1,
            deep = cut * Math.cos(turn) + wideCut * Math.sin(turn) + 0.1 - long,
            wide = reach - half
          group(garden.x, 0, garden.z, 5.71059, () => {
            for (const s of both) {
              groundBox(0, -1.004, s * (long + deep / 2), 2 * reach, 1, deep, bankTones)
              groundBox(s * (half + wide / 2), -1.004, 0, wide, 1, 2 * long, bankTones)
            }
            if (long !== half) groundForm('clichy', clichySheet, bankTones)
          })
        }
        // The hole for the lily garden is eight-sided, to end under its round kerb.
        const pond = new T.Vector3(lilies.x, 0, lilies.z).applyMatrix4(placement().invert())
        group(pond.x, 0, pond.z, 5.71059, () => {
          groundBox(0, -1.3, 0, 2 * lily.half + 0.8, 1, 2 * lily.half + 0.8, bankTones)
          for (const b of [45, 135, 225, 315])
            group(0, 0, 0, b, () => groundBox(0, -1.008, lily.half + 1.6, 6.2, 1, 3.2, bankTones))
        })
        // Behind the fair the streets of the city take over. The bank must end before
        // the moat of the Invalides (backdrop/invalidesCourt.ts), which is dug into it.
        slab(-landWest, southTurn, from, 542.8)
        groundBox(
          (southTurn + landEast) / 2,
          -10,
          (112 + 1202) / 2,
          landEast - southTurn,
          10,
          1202 - 112,
          bankTones,
        )
      } else {
        // Between two of these ends the bank has its own low quay, see albert/lowQuay.ts.
        // The street stops at the wall above the tram, and covers its mouth.
        const { start, street, climb, turn: slant, inner, end } = farBank
        // Two gardens were sunk into the ground and bring their own. The slab leaves a hole for
        // each, square to the river like those of the south bank.
        const c = Math.cos(5.71059 * (Math.PI / 180)),
          t = Math.sin(5.71059 * (Math.PI / 180))
        const open = (
          [x0, x1, z0, z1]: [number, number, number, number],
          { x, z, long, wide }: typeof moserWell,
        ) => {
          const hole = new T.Vector3(x, 0, z).applyMatrix4(placement().invert())
          if (hole.x < x0 || hole.x > x1 || hole.z < z0 || hole.z > z1)
            return groundBox((x0 + x1) / 2, -10, (z0 + z1) / 2, x1 - x0, 10, z1 - z0, bankTones)
          const [across, along] = [long * c + wide * t, long * t + wide * c]
          for (const [a, b, d, e] of [
            [x0, x1, z0, hole.z - along],
            [x0, x1, hole.z + along, z1],
            [x0, hole.x - across, hole.z - along, hole.z + along],
            [hole.x + across, x1, hole.z - along, hole.z + along],
          ])
            groundBox((a + b) / 2, -10, (d + e) / 2, b - a, 10, e - d, bankTones)
          group(hole.x, 0, hole.z, 5.71059, () => {
            const w = along * c + across * t - wide + 0.1
            const ends = across * c + along * t - long + 0.1
            for (const e of both) {
              groundBox(0, -1.004, e * (wide + w / 2), 2 * (long + ends), 1, w, bankTones)
              groundBox(e * (long + ends / 2), -1.004, 0, ends, 1, 2 * wide, bankTones)
            }
          })
        }
        const far = 1202
        for (const [a, b, d, until] of [
          [-landWest, reach.west, depth, far],
          [reach.west, reach.east, 55, far],
          [reach.east, start - 10, depth, far],
          [start - 10, start, 23.5, far],
          [start, climb, street + 0.3, inner + 0.3],
          [end, landEast, 16.4, far],
        ])
          open([a, b, -until, -d], valleyWell)
        // The wall moves inland where the tram begins to climb.
        groundForm(
          'tram-street',
          () => {
            const d = inner + 0.3
            const g = new T.BufferGeometry()
            const corners = [climb, 0, -street - 0.3, slant, 0, -d, climb, 0, -d]
            g.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
            g.computeVertexNormals()
            return g
          },
          bankTones,
        )
        open([start, end, -1202, -(inner + 0.3)], moserWell)
      }
      bend(s, scene, bank, bankTones)
      // Upper walks behind the portal studies, at the edge of the cutting.
      groundBox(4, -9, (s * (depth + 12.65)) / 2, 46, 9, depth - 12.65, bankTones)
      if (s > 0) {
        southeastLanding()
        for (const [a, b] of [[-landWest, westApron.start]])
          groundBox((a + b) / 2, -10, depth / 2, b - a, 10, depth, bankTones)
        southwestLanding()
        carrousel()
        westTerrace(depth, bankTones)
        steps(-1)
        quayGarden()
        posterBorder()
        // The road side of the southwest curb falls below the backing
        // slab between 0.72 and 2.98 m from the bank. Recess this strip.
        quayBox(-47.25, -9, 0.25, 35.5, 3.015, 0.5, 0xa99880)
        quayBox(-47.25, -9, 1.9, 35.5, 2.87, 2.8, 0xa99880)
        quayBox(-47.25, -9, (depth + 3.3) / 2, 35.5, 3.015, depth - 3.3, 0xa99880)
        quayBox(-23.75, -9, depth / 2, 11.5, 2.89, depth, 0xa99880)
        quayBox(-19, -7.1, depth + 0.02, 92, 7.1, 0.08, stone)
        // The parapet of the western walk (A45420S) runs on to the pylon.
        // No plate shows this stretch, but the drop below it is 6 m.
        // It opens for the bridge to plot 55.
        const from = houseBridge.to,
          to = -26.4
        box(from + 0.3, 0, depth, 0.75, 1.35, 0.75, cream)
        box((from + to) / 2, -0.29, depth - 0.1, to - from, 0.29, 0.4, stone)
        box((from + to) / 2, 0, depth, to - from, 1, 0.53, stone)
        for (let i = from + 7; i < to; i += 8) box(i, 0, depth, 0.75, 1.35, 0.75, cream)
      } else {
        // West of the bridge the bank steps down to a lower quay behind the French village.
        const [quayWest, quayEast] = lowerQuayRun
        for (const [a, b] of [
          [-landWest, quayWest],
          [quayEast, farWest.start],
        ])
          groundBox((a + b) / 2, -10, -depth / 2, b - a, 10, depth, bankTones)
        // The stone edge lies 1 cm proud of the gravel, or the two would flicker. It goes
        // under the road at the Pont des Invalides.
        for (const [a, b, top] of [
          [-landWest, quayWest, 0.01],
          [quayEast, invalidesRoad[0], 0.01],
          [...invalidesRoad, -0.25],
          [invalidesRoad[1], farWest.start, 0.01],
        ])
          quayBox((a + b) / 2, -9, -0.4, b - a, 9 + top, 1.46, 0xb9a482)
        {
          // The low platform under the terraces of Japan and Austria, and the wall behind it.
          const a = northApron.end,
            { end: b, back } = underTerraces
          // The tram runs in under the last ten metres. See river/tramway.ts.
          groundBox((a + b) / 2 - 5, -10, -(depth + back) / 2, b - a - 10, 10, depth - back, bankTones)
          groundSheet(b - 5, 0, -(23.6 + back) / 2, 10, 23.6 - back, bankTones)
          // Their edge toward the river is drawn below, with that of the landing.
          const front = 5.5
          quayBox((a + b) / 2, -9, -(back + front) / 2, b - a, 3.015, back - front, 0xb9a482)
          quayBox((a + b) / 2, -9, -back - 0.4, b - a, 8.98, 1.46, 0xb9a482)
          // East of the terraces it lies open to the sky, as far as its end.
          quayBox(
            (b + farBank.quay) / 2,
            -9,
            -(back + front) / 2,
            farBank.quay - b,
            3.015,
            back - front,
            0xb9a482,
          )
          // Pale and even from the air: gravel, up to the edge stones, which follow the round corner.
          groundForm(
            'low quay gravel',
            () =>
              roundEnd(farBank.quay - 1.4 - b, back - 2.9, farBank.round - 1.4).translate(
                b,
                -5.974,
                -(back + 2.1) / 2,
              ),
            bankTones,
          )
        }
        tramway()
        concordeQuay(bankTones)
        westPlatform()
        const width = northApron.end - northApron.start
        quayBox(northApron.start + width / 2, -9, -depth / 2, width, 3.015, depth + 0.02, 0xb9a482)
        quayBox(-20.5, -9, -depth / 2, 95, 3.015, depth + 0.02, 0xb9a482)
        // The square northeast lamp bed crosses the skewed edge of the
        // provisional apron. Carry its footing out to the retaining wall.
        quayBox(24.85, -9, 0.91, 4.3, 3.015, 1.8, 0xb9a482)
      }
      if (s > 0)
        for (const [a, b] of [
          // The wall's ends stand 2 cm out from the ground behind them.
          [-landWest, westApron.start + 0.02],
        ])
          quayBox((a + b) / 2, -9, 0.4, b - a, 9, 1.46, 0xb9a482)
      const start = s > 0 ? westApron.start : farWest.start,
        end = s > 0 ? eastApron.underHall : underTerraces.end
      // The deck of the amusement park takes the place of the parapet (outer/parkDeck.ts).
      const park = [-714, -221.5]
      // The parapet begins at the balustrade of the Pont des Invalides, whose footway lies open.
      const bridgeEnd = -215.35
      if (s > 0)
        for (const [a, b] of [
          [-landWest, -880.5],
          [-860.2, park[0]],
          [bridgeEnd, start],
        ])
          box((a + b) / 2, 0, 0, b - a, 1, 0.53, stone)
      else
        // Open for the roads over the Pont de l'Alma and the Pont des Invalides, up to the bridges' own parapets.
        for (const [a, b] of [
          [-landWest, -884.5],
          [-864.2, lowerQuayRun[0]],
          [lowerQuayRun[1], -244.6],
          [-227.1, start],
        ])
          box((a + b) / 2, 0, 0, b - a, 1, 0.53, stone)
      const last = s > 0 ? turn : farBank.start
      if (last > end) box((end + last) / 2, 0, 0, last - end, 1, 0.53, stone)
      for (let i = -870; i < turn; i += 8) {
        if (s < 0 && i > lowerQuayRun[0] && i < lowerQuayRun[1]) continue
        if (s > 0 && i > park[0] && i < park[1]) continue
        if (i > 0 && i < end) continue
        if (i < -861) continue
        if (s < 0 && i > farBank.start) continue
        if (!(i > start && i < -25) && Math.abs(i) > 30 && Math.abs(i + (s < 0 ? 239 : 229)) > 13)
          box(i, 0, 0, 0.75, 1.35, 0.75, cream)
      }
    })
    for (const k of both) {
      group(133 * k, 0, s * 56 + banks(133 * k), -5.71059, () => {
        if (s < 0 && k < 0) return
        // Behind plot 54 only the high wall resumes. The low deck is continuous.
        const upstream = s > 0 && k > 0
        const along = 133 * Math.sqrt(1.01)
        const northeast = s < 0 && k > 0
        // The quay upstream has bollards of its own. See eastQuay.ts.
        if (upstream) return
        const skip = k > 0 ? 103.5 + northApron.end - along : 0
        const landing = s > 0 && k < 0
        // Meet the lamp at u27 and carry the coping to the far quay
        // without exposing an end face across the lower landing.
        if (northeast) {
          const slope = Math.atan(northEdge(1) - northEdge(0))
          group(
            northApron.start - along,
            0,
            northEdge(northApron.start),
            (slope * 180) / Math.PI,
            () => {
              const run = farBank.quay - northApron.start
              // The outer corner is round (plate of 24 May 1925 and D-117_0024).
              const { round } = farBank
              quayBox(run / 2, -9, -(6.925 + round) / 2, run, 3.015, 6.925 - round, 0xb9a482)
              quayBox((run - round) / 2, -9, -round / 2, run - round, 3.015, round + 0.01, 0xb9a482)
              quayBox((run - round) / 2, -6.25, 0, run - round, 0.37, 0.34, trim)
              const bend = (r: number, low: number, high: number) => () =>
                new T.CylinderGeometry(r, r, high - low, 24, 1, false, 0, Math.PI / 2).translate(
                  run - round,
                  (low + high) / 2,
                  -round,
                )
              quayForm('round corner', bend(round, -9, -5.985), 0xb9a482)
              quayForm('round corner trim', bend(round + 0.17, -6.25, -5.98), trim)
            },
          )
        }
        for (let i = -101; i <= 103; i += 5) {
          if (i < skip - 103 || (northeast && along + i > farBank.quay - 1)) continue
          if (northeast) {
            box(i, -6, northEdge(along + i) - 0.65, 0.37, 0.62, 0.4, dark)
          } else {
            if (!landing || i - along < -138)
              box(i, -5.92, landing ? westEdge(i - along) + 0.8 : -s * 6, 0.37, 0.54, 0.4, dark)
          }
        }
      })
    }
    for (let j = -36; j < 27; j++) {
      if (Math.abs(j) < 3 || Math.abs(j + 16) < 2) continue
      const x = j * 15,
        // Move the three planted stations with the upper walk. Keep
        // their calls in order to preserve the other seeded crowns.
        z = banks(x) + (s > 0 && x >= westApron.start && x < -104 ? 80 : s < 0 && x > 140 ? -86 : s * 62)
      if (open(x, z) && Math.abs(x) > 104) {
        tree(x, z, 8 + rnd() * 6)
        // The street comes round the Porte de la Concorde here (A-144_0005).
        if (s < 0 && x > 335) trees.pop()
        // The roller coaster and its long front stand here (A45420S, A48036S).
        if (s > 0 && x < -180) trees.pop()
      }
      // Two estimated trees made way for the tram behind the low quay.
      else if (s < 0 && x > farBank.start && x < farBank.quay) for (let i = 0; i < 117; i++) rnd()
    }
    for (let j = 0; j < 38; j++) {
      const x = j * 27 - 565
      if (Math.abs(x) > 185) {
        rnd()
        rnd()
        skipCity(26)
      }
    }
    for (let j = 0; j < 19; j++) {
      rnd()
      skipCity(26)
    }
    for (let j = 0; j < 10; j++) {
      const z = 84 + j * 13
      for (const x of [88, 103, 118, 134]) {
        const along = s * x + rnd() * 7
        // The first eastern row stands behind the quay road, whose far kerb
        // follows z + 0.1x = 97.
        const inland = j > 0 ? z : s < 0 ? 82.5 + banks(along) : Math.max(z, 99.5 - 0.1 * along)
        tree(along, inland, 10 + rnd() * 7)
      }
    }
    for (let j = 0; j < 25; j++) {
      const z = 152 + j * 18
      if (Math.abs(z - 290) > 14 && Math.abs(z - 410) > 15)
        for (const x of [76, 93, 111]) tree(s * x + rnd() * 3, z, 12 + rnd() * 7)
    }
    if (s === 1) {
      avenueLamps()
      // Keep the grove sequence after retiring sixteen pairs of clumps.
      for (let i = 0; i < 16 * 2 * 4; i++) rnd()
      lambert()
      lambertPlanting()
      for (const { x, z, height: h } of lambertPosts) {
        const r = h * 0.016
        drum(x, 0, z, r * 2.6, 0.127, dark)
        drum(x, 0.125, z, r * 1.79, h * 0.135, dark, 12, 0.7)
        drum(x, 0.21, z, r, h - 0.21, dark, 12, 0.7)
        for (const y of [h * 0.135 + 0.113, h - 0.12, h - 0.052]) drum(x, y, z, r * 1.39, 0.042, dark)
        oval(x, h - 0.02, z, r * 3.6, r * 4.1, r * 3.6, 0xf0ebe1)
        drum(x, h + 0.033, z, r * 1.38, 0.064, dark, 12, 0.7)
      }
    }
    // The street between the gardens is only paving, and this bed ends south
    // of it. Keep the samples of the longer beds that stood here before.
    for (let i = 0; i < (s < 0 ? 64 : 32); i++) rnd()
    // A45551 shows open pavement and the avenue east of the Studium Louvre.
    // La Maîtrise has beds of its own there now. See maitriseTrim.ts.
    if (s > 0) bed(15, 226, 9, 16, 'mixed', false)
    for (const z of [323, 354, 382, 411, 447]) {
      // Vacherot's garden brings its own beds to the west kerb.
      if (s < 0 && z === 323) continue
      // These narrow beds gave way to those in flowerBeds.ts. Keep their draws.
      bed(11.9 * s, z, 1.5, 19, 'scarlet', false)
    }
    for (const x of [-67, -52, -42, 42, 52, 67]) {
      const z = banks(x) + s * 66
      if (Math.abs(x) === 42 && s < 0) {
        // The previous trees stood over the landings. Keep the other
        // planted positions on the same deterministic sequence.
        for (let i = 0; i < 117; i++) rnd()
      } else if ((s > 0 && upstreamRow[x]) || clearGround(x, z)) tree(x, z, 8 + rnd() * 4)
    }
    for (let x = -217; x < 318; x += 9) {
      if (Math.abs(x) < 29) continue
      const z = banks(x) - 135 + s * 8
      if (open(x, z) && x < 306) tree(x, z, 8 + rnd() * 5)
    }
    for (let x = -640; x < 332; x += 14) {
      if (Math.abs(x) < 31) continue
      // Give both crowns beside plot 106 room above the hall and tower.
      const station = x === -38 ? -42.5 : x
      const z = banks(station) - 168 + s * 6
      if (open(station, z)) tree(station, z, 10 + rnd() * 7)
    }
  }
  for (let i = -19; i <= 19; i++) {
    rnd()
    rnd()
    skipCity(26)
  }
  backdrop(scene, leaves)
  yield
  concorde()
  yield
  forecourtGarden()
  yield
  palaisGarden()
  yield
  plaza()
  yield
  coursBeds()
  yield
  // Behind the kerbstones of the carriageway in ground/layout.ts.
  avenueBeds({ west: -11.26, east: 9.56 })
  yield
  // The lawn north of the station hall. Its north side follows the station's fence, and its
  // corners are worn round (A-145_0002).
  grassPlot('station-lawn', stationLawn, () => 0.05)
  yield
  for (const { x, w, from, to } of galleryHedges) looseHedge(x, from, to, w, 1.5)
  yield
  // The groves open towards the avenue with tall loose trees whose limbs show
  // against the sky (A46334S from the east side, A45560S from the west).
  // Over the roof of the arcade by La Maîtrise only two crowns showed. The rest
  // of the grove stayed below its edge (A45572S, and the open sky in A47096S).
  // The edge of the grove behind the urns of Sèvres, read tree by tree from A46334S: where each
  // trunk forks or stands, and how high its head reaches. `at` is the place in the regular rows.
  const urnGrove: { at: [number, number]; tree: Partial<Planting> }[] = [
    // The broad head over the last urn, and a lower one hidden behind the lid.
    { at: [65.7, 263.4], tree: { height: 19.4, width: 0.98 } },
    { at: [65.7, 257.9], tree: { height: 15.8, width: 0.8 } },
    // A pale young tree with a fork at half its height.
    { at: [65.7, 268.1], tree: { z: 270, height: 12.6, width: 0.8, elm: false, airy: true } },
    { at: [71.1, 268.2], tree: { height: 17.4, width: 0.7 } },
    // Thin at the top, so the sky shows through its limbs.
    { at: [71.1, 273.1], tree: { height: 17.6, width: 0.85, elm: false, airy: true } },
    { at: [76.5, 273.2], tree: { height: 14, width: 0.8 } },
    { at: [72.6, 278.9], tree: { height: 13.2, width: 0.8 } },
    // Forked above the arch, with one limb leaning out to the right.
    { at: [67.4, 280.8], tree: { z: 282.2, height: 17.6, width: 0.72 } },
  ]
  // Two low ones stood before the rows.
  const urnEdge: Planting[] = [
    { x: 65.6, z: 274.6, height: 8.4, width: 1.05, angle: 1.3, airy: true },
    { x: 66.4, z: 277.6, height: 10.8, width: 0.95, angle: 4.4, elm: true },
  ]
  const low = (t: Planting): Planting => {
    const far = Math.hypot(t.x - 34.4, t.z - 188.6)
    if (t.x < 62 || t.x > 128 || t.z > 330) return t
    const seen = urnGrove.find(({ at: [x, z] }) => Math.hypot(t.x - x, t.z - z) < 1)
    if (seen) return { ...t, ...seen.tree }
    if (Math.hypot(t.x - 87.3, t.z - 247.9) < 1) return t
    return { ...t, height: Math.min(t.height, 1.7 + 0.18 * far) }
  }
  // Beside the decorators' court stood lower, open trees of small leaves. A47983
  // has sky over them towards the south, and the front of the court in clean
  // sun. The air photograph of 24 May 1925 ends their crowns at x 64.
  const courtGrove = (t: Planting): Planting => {
    if (t.x < 64 || t.x > 125 || t.z < 434 || t.z > 495) return t
    const [dx, dz] = [t.x - 38.3, t.z - 445.2]
    const vigour = 0.5 + 0.5 * Math.sin(t.x * 5.3 + t.z * 2.9)
    // The skyline falls from left to right in the plate, as a slope from the eye.
    const south = T.MathUtils.smoothstep(dz / dx, -0.1, 0.06)
    const seen = 1.7 + (0.285 - 0.055 * south) * (0.9 + 0.12 * vigour) * Math.hypot(dx, dz)
    // Beyond the plate they grow back to the height of the rest.
    const height = T.MathUtils.lerp(
      Math.min(seen, t.height),
      t.height,
      T.MathUtils.smoothstep(t.z, 472, 495),
    )
    return { ...t, height, width: Math.min(t.x < 69 ? 0.85 : 1, 12 / height), elm: true }
  }
  // Along the lane by the wine tower the boughs lean away from it: in A45415 sky and tower stand
  // free of leaves to the right of the row. Turns and widths were searched for that edge.
  const laneElms: Record<number, { width: number; angle: number }> = {
    325: { width: 0.55, angle: 4.1 },
    329: { width: 0.6, angle: 0.78 },
    335: { width: 0.62, angle: 4.16 },
    340: { width: 0.7, angle: 0.91 },
    345: { width: 0.8, angle: 1.04 },
    350: { width: 0.72, angle: 0.6 },
  }
  const oldElm = (t: Planting): Planting => {
    // The lane by the wine tower runs under the same small leaves (A45415).
    if (Math.abs(t.x) > 88 || t.z > (t.x < 0 ? 362 : 325)) return t
    // Two heads with a dip between them, behind the diamond pavilion in A45560S.
    if (Math.hypot(t.x + 70.7, t.z - 282.7) < 1) return { ...t, height: 20.9, width: 1, elm: true }
    if (Math.hypot(t.x + 76.2, t.z - 282.7) < 1) return { ...t, height: 16.8, width: 0.78, elm: true }
    const vigour = 0.5 + 0.5 * Math.sin(t.x * 5.3 + t.z * 2.9)
    // Close behind the Studium Louvre none stands over its roof (A45560S).
    if (t.x < -62 && t.z < 262) return { ...t, height: 12.4 + 1.6 * vigour, width: 0.62, elm: true }
    return {
      ...t,
      height: 16.4 + 4.2 * vigour,
      width: 0.72 + 0.2 * vigour,
      elm: true,
      ...(Math.abs(t.x + 70.8) < 0.3 && laneElms[Math.round(t.z)]),
    }
  }
  // Whether none of a list stands within five metres.
  const farFrom = (list: Planting[]) => {
    const around = closeBy(list, 5, ({ x, z }) => [x, z])
    return (t: Planting) => !around(t.x, t.z).some((c) => Math.hypot(c.x - t.x, c.z - t.z) <= 5)
  }
  // The measured rows replace the estimated trees that stood among them.
  const drawn = [...coursTrees(), ...outerTrees]
  yield
  const measured = [
    ...northTrees().filter(farFrom(drawn)),
    ...coursTrees(),
    ...forecourtTrees(),
    ...palaisTrees(),
    ...esplanadeTrees().map(oldElm).map(low).map(courtGrove),
    ...urnEdge,
    ...outerTrees,
    ...albertTrees,
    ...jouetTrees,
  ]
  yield
  // Trees fitted to the view up the river from the bridge stay as they are.
  const fitted = [...Object.values(upstreamRow), upstreamCrown]
  const cours = [
    ...measured,
    ...canopyTrees()
      .filter((t) => !outerClearing(t.x, t.z))
      .filter(farFrom(measured))
      .filter(farFrom(fitted)),
  ]
  // Plan VI draws every tree in the garden of the Alpes-Maritimes. Two estimated ones
  // hung over its painted niche (A46198) and its ring of pillars (A45538).
  // Plan VII does the same east of the Porte d'honneur, round the kiosks of the Nacrolaque
  // and L'Illustration, and a photograph from the west shows no tree in front (00159555).
  // From Moser's garden to the fountain by Roux-Spitz plan VI, A45406S and plate LVI know them all.
  // It knows those between the mausoleum of Champagne and the zinc pavilion as well (A47889).
  const surveyed = (t: Planting) =>
    (t.x > 66 && t.x < 112 && t.z > -180 && t.z < -160) ||
    (t.x > 94 && t.x < 130 && t.z > -200 && t.z < -172) ||
    (t.x > 22 && t.x < 47 && t.z > -190 && t.z < -152) ||
    (t.x > 150 && t.x < 216 && t.z > -194 && t.z < -177.5) ||
    openGarden(t.x, t.z)
  const kept = trees
    .concat(quayRoadTrees, ministryShrubs)
    .filter((t) => !inGrove(t.x, t.z) && !outerClearing(t.x, t.z) && !surveyed(t))
    .filter(farFrom(cours))
  trees.splice(0, trees.length, ...kept, upstreamCrown, ...clockGrove, ...cours)
  yield
  trees.splice(0, trees.length, ...trees.filter(farFrom(pontGrove)), ...pontGrove)
  yield
  trees.push(...quayGrove.filter((t) => !inGrove(t.x, t.z)).filter(farFrom(trees)))
  trees.push(...eastGrove.filter((t) => !inGrove(t.x, t.z)))
  trees.splice(0, trees.length, ...trees.filter(farFrom(concordeRow)), ...concordeRow)
  trees.push(...ledgeTrees)
  yield
  trees.push(
    ...parkTrees()
      .filter((t) => !outerClearing(t.x, t.z) && !palaisClearing(t.x, t.z) && !surveyed(t))
      .filter(farFrom(trees)),
  )
  // The ten individual garden trees beside the visitor paths carry
  // modelled twigs. The massed rows retain their permanent sprays.
  // No tree grew over the station or the lawn north of its hall.
  // The surveyed houses east of the esplanade stand over a few more.
  const housed = (t: { x: number; z: number }) =>
    (t.x > 136 && t.x < 142.5 && t.z > 90 && t.z < 204) ||
    Math.hypot(t.x - 357, t.z - 103) < 2 ||
    Math.hypot(t.x - 200, t.z - 489) < 2
  // Nor in the way of a gate whose place is known.
  const barring = (t: { x: number; z: number }) =>
    gates.some(({ x, z, sure }) => sure <= 0.5 && Math.hypot(t.x - x, t.z - z) < 4)
  // A45647S looks past the well at the library of Reims with nothing in the way.
  const reading = (t: Planting) => Math.hypot(t.x - 313, t.z + 181.7) < 9
  // The trees by the river east of plot 53 grow on the terrace of eastQuay.ts,
  // below the street. Estimated ones at street level would hang in the air.
  const hanging = (t: Planting) => {
    const river = t.z + 0.1 * t.x - 56,
      along = stationOf([t.x, t.z])
    if (t.lift) return false
    return (
      inFormerRiver(t.x, t.z) ||
      (river > 0 && river < 21.7 && along > 130 && along < eastApron.underHall + 1)
    )
  }
  // The rows from the station to the river road. A47096S has open sky over the
  // gallery roof in front of them, and one low crown at its left end.
  const underRoof = (t: Planting): Planting => {
    if (t.x < 60 || t.x > 150 || t.z < 60 || t.z > 100 || fitted.includes(t)) return t
    const shown = Math.hypot(t.x - 73.6, t.z - 96.8) < 1
    const far = Math.hypot(t.x - 7.2, t.z - 171.2)
    return { ...t, height: Math.min(t.height, 1.7 + (shown ? 0.112 : 0.08) * far) }
  }
  const spare = (t: Planting) =>
    !housed(t) &&
    !reading(t) &&
    !hanging(t) &&
    (t.lift !== undefined || !belowAvenue(t.x, t.z)) &&
    !barring(t) &&
    !inStation(t.x, t.z, 3) &&
    !(t.x > 71 && t.x < 110 && t.z > 96 && t.z < 121)
  // The quays by the water lie 4 to 6 m below the walks. The row by the wall hung its boughs
  // over the parapet at the height of a face.
  const overWalk = (t: Planting, i: number): Planting => {
    if (t.exact || (t.lift ?? 0) > -3) return t
    const north = t.x < -150 && t.z < 0 && (t.x < -215 || t.z < -50)
    const south =
      (t.x > 130 && t.z > 0 && t.z + 0.1 * t.x > 73.5) || (t.z > 82 && t.x > -92 && t.x < -83)
    if (!north && !south) return t
    const street = i % 2 ? 1 : 0
    return {
      ...t,
      elm: south,
      street,
      exact: true,
      height: Math.max(t.height, north ? 16.5 : 14.5),
      angle: (north ? 1.68 : -1.47) + street * Math.PI + 0.15 * Math.sin(5 * t.x),
    }
  }
  // Young street trees have a clear stem that a grown one on their scale has not.
  const clearStem = (t: Planting): Planting =>
    t.height < 10.5 && Math.abs((t.lift ?? 0) + 0.7) < 0.8 && !t.exact && treeForm(t) < 2
      ? { ...t, high: true }
      : t
  trees.splice(0, trees.length, ...trees.filter(spare).map(underRoof).map(overWalk).map(clearStem))
  const gardens = [pomoneTree, ...britishTrees, ...primaveraTrees].map((t) => ({ ...t, garden: true }))
  const allTrees = trimmed(trees.concat(gardens))
  treeLight(bank, border, allTrees, [...britishPots, ...pomonePots])
  yield
  return yield* grove(scene, leaves, allTrees, (scene, material, bark, _clock, bole) => {
    const plant = standards(scene, bark)
    oldTree(scene, bark)
    clearStems(scene, bole)
    britishPlanting(plant)
    plant(
      'Pomone',
      pomonePots.map((p, i) => ({ ...p, angle: i * 2.96 + 0.273, soil: p.rim - soilDepth - 0.014 })),
    )
    primaveraDetails(scene, material)
  })
}
