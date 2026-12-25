import { cutting } from '../../renderer/cutting.ts'
import { jungmann } from './shops/jungmann.ts'
import { dimRoom, dimSide, dimWindow } from './shops/dim'
import { redfernWindow } from './shops/redfernWindow.ts'
import { redfern, redfernSide } from './shops/redfern.ts'
import { simultane } from './shops/simultane.ts'
import { enamel } from './shops/enamel.ts'
import { cecil } from './shops/cecil.ts'
import { alexandre } from './shops/alexandre.ts'
import { weil } from './shops/weil.ts'
import { batikFrancais } from './shops/batik.ts'
import { atelier } from './shops/batikPlan.ts'
import { fourruresMax } from './shops/max.ts'
import { weilSetback } from './shops/weilPlan.ts'
import { reinePair } from './shops/reine.ts'
import { dumas, dumasZ } from './shops/dumas.ts'
import { tetard } from './shops/tetard.ts'
import { jourdain } from './shops/eastJourdain.ts'
import { herbst as herbstShop } from './shops/herbst.ts'
import { decorator } from './shops/herbstPlan.ts'
import { pleyel } from './shops/pleyel.ts'
import { devambez, duranton, paulRene } from '../quays/quayFronts.ts'
import { quayWindow, insetShop, quayInset, quayShift, manuelFront } from '../quays/quayWindow.ts'
import { paintedBoard } from './shops/soffitBoard'
import { soffitRed } from './shops/soffitPaint'
import { shade, shopShift } from './shops/awning.ts'
import { eastShop, eastFront, eastPane } from './shops/eastShops.ts'
import {
  delzaReturn as foldedCheek,
  pierLamp,
  cap,
  pierCap,
  crest,
  arcProfile,
  lampStations,
  archFrom,
  archRim,
} from './galleryOrnament.ts'
import { beforehand } from '../../loading/beforehand/index.ts'
import { pairedShop, pairOffset } from './shops/westShops.ts'
import { registerSolid } from '../../renderer/occluders.ts'
import { registerBacking } from '../../renderer/staticBatches'
import { jamb as carvedJamb, returnFlutes, returnSetback } from './shops/jamb'
import { bridgeGround } from '../../ground/ground'
import { detailSet, folding } from '../../renderer/detail'
import { refine } from '../../renderer/surfaces'
import { shopField } from './shops/shopField'
import { carving, hanging } from '../../kit/carving'
import { delzaFrame } from './shops/drapery'
import { friezeField, landingFrieze, rolledHead, rolledPierHead } from './landingFrieze.ts'
import { closedBays, closedEnds, curtains, plainFrame } from './shops/closedShops.ts'
import { workshop, acropoleZ, twinShift } from './shops/boutiques'
import * as T from 'three'
import {
  type Place,
  deck,
  places,
  landingAt,
  galleryAt,
  portals,
  centralAt,
  sideCenterAt,
} from '../../world/model'
import type { Finishes } from '../../kit/streetMaterials'
import { both } from '../../kit/kit'

// A47154 resolves four 0.52 m intervals after the plain corner return.
// Keep the deepest part of the last cut 5 mm clear of the end wall.
const linaCheek = { scale: 0.52 / 0.58, first: 0.425, lift: 0.011 }
const ivory = 0xfff7ec,
  // The unlit bulbs are dull glass, hardly paler than the plaster in A47154 and A47195.
  bulb = 0xd0ccc3,
  iron = 0x282626
const cube = new T.BoxGeometry()
const bead = new T.SphereGeometry(1, 8, 6)
// Open ends are buried in the wall and the bulb.
const socket = new T.CylinderGeometry(1, 1, 1, 7, 1, true)
const column = new T.CylinderGeometry(1, 1, 1, 12)
const plane = new T.PlaneGeometry()
// Where two blocks run into each other, the end of one is buried in the next with its
// front edge exactly in the shared face. From the street that edge flickered as a thin
// dark seam. Pull the edge back into the wall; `ends` picks the left, the right or both.
function buryEnds(geo: T.BufferGeometry, ends: readonly number[]) {
  const { position, normal } = geo.attributes
  for (let i = 0; i < position.count; i++)
    if (ends.some((end) => normal.getX(i) * end > 0.9) && position.getZ(i) > 0.49) position.setZ(i, 0.46)
  return geo
}
const jambs: Record<number, T.BufferGeometry> = {
  [-1]: buryEnds(new T.BoxGeometry(), [-1]),
  [1]: buryEnds(new T.BoxGeometry(), [1]),
}
// A receiver needs its own attribute table for the baked light offset.
// Keep immutable geometry shared. Primitive subclasses carry dimensions
// used for culling and grid reduction, so preserve their existing copies.
function receiver(shape: T.BufferGeometry) {
  if (shape.constructor !== T.BufferGeometry) return shape.clone()
  const view = new T.BufferGeometry()
  view.name = shape.name
  view.index = shape.index
  view.attributes = { ...shape.attributes }
  view.groups = shape.groups.slice()
  view.drawRange = { ...shape.drawRange }
  view.boundingBox = shape.boundingBox
  view.boundingSphere = shape.boundingSphere
  return view
}
// Assemble in the local frame of a shop, +z toward the pavement, +x to the viewer's right.
function batch(scene: T.Scene, layer: number, detail: ReturnType<typeof detailSet>, facade = false) {
  const rows = new Map<
    string,
    {
      shape: T.BufferGeometry
      mat: T.Material
      matrix: T.Matrix4[]
      colors: T.Color[]
      support?: { frame: T.Matrix4; wall: T.Box3; bounds?: T.Box3 }
      cut?: readonly [number, number]
    }
  >()
  const base = new T.Matrix4(),
    obj = new T.Object3D()
  function at(x: number, y: number, z: number, angle: number, widthScale = 1, heightScale = 1) {
    base.makeRotationY(angle).setPosition(x, y, z)
    if (widthScale !== 1 || heightScale !== 1) base.scale(obj.scale.set(widthScale, heightScale, 1))
  }
  function put(
    geo: T.BufferGeometry,
    m: T.Material,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    rz = 0,
    ry = 0,
  ) {
    if (facade) geo = refine(geo, w, h, d)
    // Avoid one bounding sphere spanning both ends of a 140 m street.
    const cell =
      geo === bead || geo === column || geo === pierPanel ? Math.floor(base.elements[14] / 18) : 0
    const key = geo.id + ':' + m.id + ':' + cell
    if (!rows.has(key)) rows.set(key, { shape: geo, mat: m, matrix: [], colors: [] })
    const row = rows.get(key)!
    obj.position.set(x, y, z)
    obj.rotation.set(rx, ry, rz)
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    row.matrix.push(new T.Matrix4().multiplyMatrices(base, obj.matrix))
    row.colors.push(new T.Color(c))
  }
  function flush() {
    for (const { shape, mat, matrix, colors, cut, support } of rows.values()) {
      const lit = facade && !mat.transparent
      const mesh = new T.InstancedMesh(lit ? receiver(shape) : shape, mat, matrix.length)
      if (lit) mesh.name = shopField.name
      matrix.forEach((m, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, colors[i])
      })
      mesh.layers.set(mat.transparent ? 3 : layer)
      mesh.receiveShadow = true
      // Strokes finer than a texel of the street map draw their own shade.
      mesh.castShadow = !mat.transparent && shape !== bead && !mat.userData.fine
      scene.add(mesh)
      if (support) registerBacking(mesh, support.frame, support.wall, support.bounds)
      if (!mat.transparent) detail.register(mesh, layer, shape === bead, cut)
    }
  }
  // Each panel retains its own projected-error decision and placement
  // in the render list, even when its immutable grid is shared.
  function panelAt(
    shape: T.PlaneGeometry,
    mat: T.Material,
    c: number,
    x: number,
    y: number,
    z: number,
    scale?: T.Vector3,
    cut?: readonly [number, number],
    wall?: T.Box3,
    bounds?: T.Box3,
  ) {
    const matrix = new T.Matrix4().makeTranslation(x, y, z)
    if (scale) matrix.scale(scale)
    matrix.premultiply(base)
    rows.set('piece:' + rows.size, {
      shape,
      mat,
      matrix: [matrix],
      colors: [new T.Color(c)],
      cut,
      support: wall ? { frame: base.clone(), wall, bounds } : undefined,
    })
  }
  return { at, put, panelAt, flush }
}

// A section through a curved cornice or lintel, with the same profile on both sides.
function casting(top: T.Vector2[], bottom: T.Vector2[], solid = false) {
  const shape = new T.Shape([...top, ...bottom.slice().reverse()])
  const geo = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false })
  geo.translate(0, 0, -0.5)
  if (solid) {
    // The scallop and the stepped underside run left to right over the
    // same span. Keep only the continuous material between their extrema.
    registerSolid(
      geo,
      new T.Box3(
        new T.Vector3(top[0].x, Math.max(...bottom.map((v) => v.y)), -0.5),
        new T.Vector3(top[top.length - 1].x, Math.min(...top.map((v) => v.y)), 0.5),
      ),
    )
  }
  return geo
}
// A45530 and A47154. A narrow channel for the lamps runs between two
// raised shoulders. Depth is relative to the underside of the arch.
const fillet = column.clone().rotateZ(Math.PI / 2)
const ribSection = [
  [0, 0.054],
  [0.021, 0.054],
  [0.03, 0.073],
  [0.043, 0.075],
  [0.049, 0.067],
  [0.184, 0.067],
  [0.207, 0.055],
  [0.209, 0.043],
  [0.209, 0.013],
]
const ceilingRail = casting(
  [new T.Vector2(-0.209, 0.008), new T.Vector2(0.209, 0.008)],
  [
    ...ribSection
      .slice(1)
      .reverse()
      .map(([x, d]) => new T.Vector2(-x, -d)),
    ...ribSection.map(([x, d]) => new T.Vector2(x, -d)),
  ],
).rotateY(Math.PI / 2)
// A45530. A cross piece is straight along a painted panel and swells out over
// the plain red one, about 4 cm at its middle. `sides` are the edges that swell.
function tie(half: number, top: number, bottom: number, sides: readonly (-1 | 1)[]) {
  const shape = new T.Shape(
    [
      [-half, top],
      [half, top],
      [half, bottom + 0.017],
      [half - 0.01, bottom + 0.004],
      [half - 0.03, bottom],
      [0.03 - half, bottom],
      [0.01 - half, bottom + 0.004],
      [-half, bottom + 0.017],
    ].map(([x, y]) => new T.Vector2(x, y)),
  )
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 1,
    steps: sides.length ? 14 : 1,
    bevelEnabled: false,
  })
  geo.translate(0, 0, -0.5)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      side = Math.sign(x) as -1 | 1
    if (sides.includes(side)) p.setX(i, x + side * 0.038 * (1 - 4 * p.getZ(i) ** 2))
  }
  geo.computeVertexNormals()
  return geo
}
const tieSet = (half: number, top: number, bottom: number) => ({
  [-1]: tie(half, top, bottom, [-1]),
  0: tie(half, top, bottom, []),
  1: tie(half, top, bottom, [1]),
})
const ceilingTies = tieSet(0.175, 0.006, -0.052),
  portalTies = tieSet(0.098, 0.018, -0.08)
// Which edge of the cross piece before row `i` borders a red panel.
function redSide(row: number, col: number, first: boolean, last: boolean): -1 | 0 | 1 {
  return (row + col) % 2 ? (last ? 0 : 1) : first ? 0 : -1
}
// The lamp channels meet narrow side returns. A45530 shows a step on
// both sides and a very narrow bright outside edge in raking light.
const ceilingMargin = casting(
  [new T.Vector2(-0.293, 0.006), new T.Vector2(0.293, 0.006)],
  [
    [-0.293, -0.032],
    [-0.277, -0.086],
    [-0.265, -0.091],
    [0.265, -0.091],
    [0.277, -0.086],
    [0.293, -0.032],
  ].map(([x, d]) => new T.Vector2(x, d)),
).rotateY(Math.PI / 2)
const line = (w: number, y: number) => [new T.Vector2(-w, y), new T.Vector2(w, y)]
function arc(w: number, y: number, rise: number) {
  return Array.from(
    { length: 33 },
    (_, i) => new T.Vector2(w * (i / 16 - 1), y + rise * (i / 16 - 1) ** 2),
  )
}
// A47195 resolves one cast. A47154 shows the same design in two bays.
// All instances share its full depth grid, normals and horizon shading.
const panel = folding(carving()),
  pierPanel = hanging()
// The casts have the colour of the wall around them in A47154.
const castStone = 0xf3e9d8,
  pierStone = 0xf3e9da // no yellower than the shaft in A47154
const castSize = new T.Vector3(2.754, 1.73, 0.52)
const westCuts = [
  [34, 226],
  [18, 164],
  [80, 206],
] as const
// Both index levels stop at the same horizontal edge rows. A cut cast
// can be wholly supported even when the unused grid extends below the wall.
panel.computeBoundingBox()
// Allow for the normalized Int16 depth offset at the coarse endpoint.
const fullBounds = panel.boundingBox!.clone().expandByScalar(0.0001)
const westBounds = westCuts.map(([top, bottom]) => {
  const box = panel.boundingBox!.clone()
  const stride = panel.parameters.widthSegments + 1
  box.min.y = panel.attributes.position.getY(bottom * stride)
  box.max.y = panel.attributes.position.getY(top * stride)
  return box.expandByScalar(0.0001)
})
// Close the trimmed edges against the wall. Use the actual section
// along the cut, including the low troughs under the double arc.
function returnEdge(y: number, top: boolean) {
  const { widthSegments: w } = panel.parameters
  const edge = new T.PlaneGeometry(1, 1, w, 1)
  const p = edge.attributes.position,
    src = panel.attributes.position
  for (let x = 0; x <= w; x++) {
    const j = y * (w + 1) + x
    p.setXYZ(x, src.getX(j), src.getY(j), top ? -0.007 : src.getZ(j))
    p.setXYZ(x + w + 1, src.getX(j), src.getY(j), top ? src.getZ(j) : -0.007)
  }
  edge.computeVertexNormals()
  return edge
}
const upperReturns = westCuts.map(([a]) => returnEdge(a, true))
const lowerReturn = returnEdge(westCuts[1][1], false)
const ceilingArt = paintedBoard(1)
const trimmedArt = [paintedBoard(-1, 13 / 14), ceilingArt, paintedBoard(1, 6 / 7)]
const crown = (y: number) => arc(2.875, y, 0.708)
// Full-size scallops step down the gallery. Keep the lower cut horizontal
// and preserve the physical radius where each field meets its coping.
// The third lies between two photographs: the plate of Pleyel has its lip 8 cm
// lower against the lintel, and A47154 up to 15 cm higher.
const fields = [0, 0.34, 1, 1.34, 0.9].map((fall) => ({
  fall,
  shape: buryEnds(casting(crown(6.11), line(2.875, 3.766 + fall), true), both),
}))
const cornice = casting(crown(6.29), arc(2.875, 5.946, 0.767))
const lip = casting(arc(2.875, 5.874, 0.773), arc(2.875, 5.569, 0.85))
// Native rows through Siégel and Becker in A47154, and their paired
// mouldings on the river face in 751. The two sags are ~4.1 m apart,
// inside the piers. All three profiles share a cusp and rise separately.
const firstWest = galleryAt(1, -1).piers
const westMid = (firstWest[0] + firstWest[1]) / 2
const westHalf = westMid - firstWest[0] - 0.65
const westCentre = 2.05
function pairedBand(low: number, curvature: number, half = westHalf, centre = westCentre) {
  return Array.from({ length: 65 }, (_, i) => {
    const x = half * (i / 32 - 1)
    return new T.Vector2(x, low + curvature * (Math.abs(x) - centre) ** 2)
  })
}
// The lintel still steps with each jamb. Seat the wall four millimetres
// into the 3.758 m returns below. Both faces take their step at midspan
// of this pair in the same world direction.
const southEnd = deck(0, (westMid + firstWest[1]) / 2) + 3.754
const northEnd = deck(0, (firstWest[0] + westMid) / 2) + 3.754
const doubleWall = casting(
  pairedBand(6.74, 0.112),
  [
    new T.Vector2(-westHalf, southEnd),
    new T.Vector2(0, southEnd),
    new T.Vector2(0, northEnd),
    new T.Vector2(westHalf, northEnd),
  ],
  true,
)
const doubleCap = casting(pairedBand(6.9, 0.112), pairedBand(6.53, 0.126))
const doubleLip = casting(pairedBand(6.445, 0.127), pairedBand(6.16, 0.145))
// Maciet 309-19-15. Both sags are inside the front piers. The lip
// hides most of the same carving as the taller panels nearer midspan.
// Its curves, lamps and panels are read from that plate, whose camera also
// places both windows. Residuals stay under 3 cm.
const salonWall = casting(pairedBand(5.09, 0.084, 5.02, 2.34), line(5.02, 3.996), true)
const salonCap = casting(pairedBand(5.289, 0.0844, 5.02, 2.363), pairedBand(4.848, 0.1111, 5.02, 2.322))
const salonLip = casting(pairedBand(4.9, 0.115, 5.02, 2.3), pairedBand(4.519, 0.1291, 5.02, 2.284))
// The lamps hang on short stems from a cable along the edge of the coping.
const salonCable = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    pairedBand(4.846, 0.1111, 4.93, 2.322).map(({ x, y }) => new T.Vector3(x, y, 0.137)),
    false,
    'catmullrom',
    0,
  ),
  160,
  0.0055,
  5,
)
const salonPiers = galleryAt(-1, 1).piers.slice(2, 4)
const salonMid = -(salonPiers[0] + salonPiers[1]) / 2
// The pair was drawn across 11.5 m. Fit it between the surveyed shafts.
const salonScale = (salonPiers[1] - salonPiers[0] - 1.46) / 10.04
const returns = both.map(returnFlutes)
// A steep roof crosses the shop at each pair of tall piers, leaving the
// scallops against the sky between them. Rol 100132 and A47104S.
const crossRoof = casting(
  [new T.Vector2(-0.72, 7.05), new T.Vector2(0, 8.13), new T.Vector2(0.72, 7.05)],
  line(0.72, 6.98),
)
export type Put = ReturnType<typeof batch>['put']
// The three openings differ in width, roof pitch and carving envelope.
// One set of grids per opening serves both faces and both shop rows.
// Never cache a DELZA receiver: its lightOffset belongs to one batch.
function portalGrids() {
  const variants = new Map<string, T.PlaneGeometry>()
  // Each grid deforms independently. Only its triangle connectivity
  // depends on the segment counts and diagonal, so share matching buffers.
  const indices = new Map<string, T.BufferAttribute>()
  return (key: string, build: () => T.PlaneGeometry) => {
    if (!variants.has(key)) {
      const shape = build()
      const { widthSegments, heightSegments } = shape.parameters
      const size = widthSegments + 'x' + heightSegments + ':' + shape.index!.getX(2)
      const index = indices.get(size)
      if (index) shape.setIndex(index)
      else indices.set(size, shape.index!)
      variants.set(key, shape)
    }
    return variants.get(key)!
  }
}

// Rol 753: the lip over a southern landing is thinner than along the row.
const landingLip = casting(arc(2.875, 4.31, 0.77), arc(2.875, 4.03, 0.78))
const landingCarving = landingFrieze(),
  landingField = friezeField(),
  landingHead = rolledPierHead()
function* block(
  side: number,
  m: Finishes,
  b: ReturnType<typeof batch>,
  glass: T.Material,
  outerGlass: T.Material,
  facade: ReturnType<typeof batch>,
  grid: ReturnType<typeof portalGrids>,
) {
  const { put, at } = b
  const { stucco, stone, bronze } = m
  const { room, text, acropole, endShop, core } = workshop(put, m)
  const wall = 0xf1e7d3
  function towerScale(z: number, i: number, inner = false) {
    // Rol 750 shows the northern crests repeating the southern ones within
    // 11 cm. A45530, much closer, puts the four of them 21 to 33 cm higher
    // than Rol. One set for both halves stays inside the error of each.
    if (side > 0) return ([10.37, 9.4, 8.65, 7.7, 7.45][i] - deck(0, z)) / 8.92
    if (z < 0) return ([10.25, 9.2, 8.31, 7.41, 7.32][i] - deck(0, z)) / 8.92
    // Rol and Léon both put the river-side crest at 10.22–10.24 m.
    // The cross-roof follows this crest. Keep Lina's street-side return lower.
    return ([inner ? 9.83 : 10.22, 9.2, 8.31, 7.41, 7.32][i] - deck(0, z)) / 8.92
  }
  function lights(width: number, y: number, rise: number, n: number) {
    for (let j = -n; j <= n; j++) {
      const x = (width * j) / n,
        h = y + rise * (j / n) ** 2
      put(socket, bronze, 0x706050, x, h - 0.046, 0.067, 0.014, 0.148, 0.014, Math.PI / 2)
      put(bead, stone, bulb, x, h - 0.05, 0.13, 0.023, 0.032, 0.023)
    }
  }
  // A47154 and A45530, each through its own fitted camera, agree to 3 cm: one
  // square shaft, wide and plain, with the flutes and the panel inside its
  // face. A strip stands 28 cm behind the face on each side, under the lamp.
  function pier(drop = 0) {
    put(cube, stucco, wall, 0, 4.03, -0.082, 1.49, 8.14, 1.574)
    for (const k of [-1.5, -0.5, 0.5, 1.5])
      put(column, stucco, wall, k * 0.225, 6.93 - drop / 2, 0.7, 0.13, 1.8 + drop, 0.017)
    // The same flutes run round the sides that rise above the shops.
    for (const i of both)
      for (let k = -2; k <= 2; k++)
        put(column, stucco, wall, i * 0.74, 6.5, k * 0.2 - 0.36, 0.028, 2.66, 0.13)
    put(pierCap, stucco, wall, 0, 8.24, -0.082, 0.795, 1, 0.838)
    put(crest, stucco, 0xe3dbcd, 0, 8.84, -0.08, 1, 1, 1)
    for (const i of both) {
      put(cube, stucco, wall, i * 0.855, 3.77, 0.285, 0.22, 7.58, 0.25)
      pierLamp(put, m, cube, socket, bead, i)
    }
    put(pierPanel, m.pier, pierStone, 0, 4.893 - drop, 0.705, 0.94, 2.644, 1)
  }
  const bayName = (index: number, sign: number, outer: boolean) =>
    (side < 0 ? 'W' : 'E') + (sign < 0 ? 'N' : 'S') + (outer ? 'River' : 'Street') + (index + 1)
  // Where the glass of a closed shop stands, in metres along the row from the
  // middle of its bay. The fronts seen in photographs are not all centred.
  function lightOf(index: number, sign: number, outer: boolean, width: number) {
    const fit = width / 5.75
    const plain = { along: 0, half: 1.7845 * fit, bottom: 0.23, top: 3.685, pane: 0 }
    if (side > 0) {
      const arched = sign < 0 && outer && index === 0
      // A hair inside the returns of the front, which end in the same plane.
      return arched ? { ...plain, along: -0.45, half: 1.362, top: 3.392, pane: eastPane } : plain
    }
    if (sign < 0) return !outer && index === 2 ? { ...plain, along: -0.45, half: 1.955 } : plain
    const along = outer ? quayShift(index) : shopShift(index)
    // The boarded front of the cotton mills leaves a lower light.
    return index === 3 ? { ...plain, along, bottom: 0.4, top: 2.15 } : { ...plain, along }
  }
  // Curtains behind the glass of a shop whose inside no photograph shows.
  function closeBay(index: number, sign: number, outer: boolean, width: number) {
    const name = bayName(index, sign, outer)
    const colour = closedBays[name]
    if (!colour) return false
    const { along, half, bottom, top, pane } = lightOf(index, sign, outer, width)
    // The street runs to the viewer's left on one face and to the right on the other.
    const middle = outer === side > 0 ? -along : along
    // Two river fronts have a cloth of their own, seen on the postcard. Hang behind it.
    const at = name === 'WSRiver2' || name === 'WSRiver5' ? -0.31 : pane - 0.2
    curtains(put, m, cube, { left: middle - half, right: middle + half, bottom, top }, colour, {
      at,
      pane,
    })
    return true
  }
  function bay(z: number, dir: number, index: number, sign: number, width: number) {
    const outer = dir === side
    const pair = Math.floor(index / 2)
    const river = outer && side === -1 && sign === 1
    const westInset = river && index === 3
    const westAvenue = side === -1 && !outer && sign === 1
    const eastQuay = side === 1 && outer && sign === -1
    const shop = sign > 0 ? index : index - 2
    const paired = side === -1 && !outer && (shop === 0 || shop === 1)
    const salons = side > 0 && sign < 0 && pair === 2
    const furrierBack = salons && outer && index === 5
    const east = eastQuay && index < 2
    const southEast = side > 0 && sign > 0
    // Maciet 309-20-39 shows L'Acropole and Alexandre side by side between
    // two shafts, with equal openings and equal casts. Each stands closer
    // to its shaft than to its neighbour.
    const twin = southEast && !outer && index < 2
    const featured = twin && index === 0
    const gloves = twin && index === 1
    // René Herbst's front for Pleyel stands back between the bare piers.
    const piano = westAvenue && index === 2
    let shift = westAvenue ? shopShift(index) : 0
    if (river) shift = quayShift(index)
    if (twin) shift = index === 0 ? acropoleZ - z : -twinShift
    // Two independent opposite glass views put the Herbst opening about
    // half a metre south of its nominal centre.
    if (southEast && !outer && index === 2) shift = decorator.z - z
    // Both fronts were measured in metres. Keep them full size and take
    // up the bay in the jambs.
    const max = side < 0 && sign < 0 && index === 5
    const full = twin || max || (eastQuay && index === 2)
    const fit = full ? 1 : width / 5.75
    const offset = (dir * shift) / fit
    const reveal = width / 2 / fit - 2.875
    const x = side * 11.25 + dir * 2.75
    // Match the existing two cast cuts. Drop the third SE field
    // 9 cm farther to clear the gable without lowering its bottom.
    const section = side < 0 ? pair + 1 : sign > 0 || pair === 2 ? pair : 0
    const { fall, shape } = fields[side > 0 && section === 2 ? 4 : section]
    const place = (offset = 0) =>
      at(x + (east ? eastFront : 0), deck(0, z) + offset, z, (dir * Math.PI) / 2, width / 5.75)
    // Maintain the same inner plane as the other bays behind the raised face.
    const depth = 0.74 + (east ? eastFront : 0)
    if (salons && !outer) {
      if (index !== 5) return
      at(x, deck(0, salonMid), salonMid, -Math.PI / 2, salonScale)
      put(salonWall, stucco, wall, 0, 0, -depth / 2, 1, 1, depth)
      put(salonCap, stucco, ivory, 0, 0, -0.355, 1, 1, 0.976)
      put(salonLip, stucco, 0xe5dcca, 0, 0, -0.068, 1, 1, 0.354)
      put(salonCable, bronze, 0x4a4238, 0, 0, 0, 1, 1, 1)
      for (const i of both) {
        const cut = westCuts[2]
        const support = new T.Box3(new T.Vector3(-5, 4, -depth), new T.Vector3(5, 5.06, -0.003))
        const dx = i * 2.52,
          y = 4.775
        // The casts keep their real width beside the narrowed bay.
        const size = new T.Vector3(castSize.x / salonScale, castSize.y, castSize.z)
        b.panelAt(panel, m.cast, castStone, dx, y, 0.003, size, cut, support, westBounds[2])
        put(upperReturns[2], stucco, ivory, dx, y, 0.003, size.x, size.y, size.z)
        for (let j = 0; j <= 20; j++) {
          const u = 0.075 + 0.2305 * j,
            h = 4.783 + 0.1111 * (u - 2.322) ** 2
          put(socket, bronze, 0x706050, i * u, h + 0.046, 0.137, 0.012, 0.036, 0.012)
          put(bead, stone, bulb, i * u, h, 0.137, 0.024, 0.034, 0.024)
        }
      }
      reinePair(put, m, cube, plane, wall)
      return
    }
    if (side < 0 && sign > 0 && pair === 0) {
      if (index === 0) {
        at(x, 0, westMid, Math.PI / 2)
        put(doubleWall, stucco, wall, 0, 0, (-dir * depth) / 2, 1, 1, depth)
        at(x, 0, westMid, (dir * Math.PI) / 2)
        put(doubleCap, stucco, ivory, 0, 0, -0.355, 1, 1, 0.976)
        put(doubleLip, stucco, 0xe5dcca, 0, 0, -0.075, 1, 1, 0.324)
        // About 0.19–0.20 m between lights in both photographs.
        for (let j = 0; j < 23; j++) {
          const u = (j + 0.5) * 0.194
          const h = 6.48 + 0.126 * (u - westCentre) ** 2
          for (const k of both) {
            put(socket, bronze, 0x706050, k * u, h + 0.004, 0.067, 0.014, 0.148, 0.014, Math.PI / 2)
            put(bead, stone, bulb, k * u, h, 0.13, 0.023, 0.032, 0.023)
          }
        }
      }
    } else {
      place(-fall)
      // Two millimetres into each neighbour, so no slit opens between them.
      put(shape, stucco, wall, 0, 0, -depth / 2, 1.0014, 1, depth)
      put(cornice, stucco, ivory, 0, 0, -0.355, 1, 1, 0.976)
      put(lip, stucco, 0xe5dcca, 0, 0, -0.075, 1, 1, 0.324)
      lights(2.74, 5.916, 0.691, 13)
    }
    if (full) at(x, deck(0, z), z, (dir * Math.PI) / 2)
    else place()
    // Rol 751 shows two carved pairs, then a very low band with possible
    // lettering. Leave that last band clear until there is a legible view.
    if (section < 3) {
      const dx = paired ? pairOffset(sign, shop) : southEast || westInset || piano ? -offset : 0
      // In the short fields above GIMEL and on the quay the upper caps
      // and sweep remain full size. Only the tops of the paired loops survive.
      const cut = westCuts[section - 1]
      // The plate of Pleyel sets its panel lower, close over the lintel. The lip
      // of this pair hides the top of each panel.
      const drop = section === 2 && side < 0 ? 0.81 : fall
      const y =
        (piano ? 5.7 : 5.801) -
        0.97 * drop +
        ((cut?.[0] ?? 0) / panel.parameters.heightSegments - 0.5) * castSize.y
      // The lower edge of the support stays level. Its arc falls
      // with the row. The double western bay has a different support.
      const reach = (full ? width / 2 : 2.875) - 0.025
      const backing =
        side < 0 && sign > 0 && pair === 0
          ? undefined
          : new T.Box3(new T.Vector3(-reach, 3.79, -depth), new T.Vector3(reach, 6.09 - fall, -0.003))
      b.panelAt(
        panel,
        m.cast,
        castStone,
        dx,
        y,
        0.003,
        castSize,
        cut,
        backing,
        cut ? westBounds[section - 1] : fullBounds,
      )
      if (cut) {
        put(upperReturns[section - 1], stucco, ivory, dx, y, 0.003, castSize.x, castSize.y, castSize.z)
        if (section === 2)
          put(lowerReturn, stucco, ivory, dx, y, 0.003, castSize.x, castSize.y, castSize.z)
      }
    }
    put(cube, stucco, wall, 0, 3.763, -0.24, (paired && sign < 0) || shift ? 5.75 : 4.16, 0.12, 0.462)
    at(x, deck(0, z), z, (dir * Math.PI) / 2)
    const closed = closeBay(index, sign, outer, width)
    if (!full) place()
    if (east) {
      at(x, deck(0, z), z, Math.PI / 2)
      eastShop(put, m, cube, plane, column, index, outerGlass)
      return
    }
    if (paired) {
      pairedShop(put, m, glass, cube, plane, sign, shop, text)
      return
    }
    // In A47154 the near awning sits off centre in its bay.
    // Carry the complete shop opening and take up the change in the jambs.
    if (shift) at(x, deck(0, featured ? acropoleZ : z), z + shift, (dir * Math.PI) / 2, fit)
    for (const i of both) {
      const extra = i * offset + reveal
      // In each pair the two inner returns meet half a station from
      // centre. Keep the aperture edges and the outer pier rebates fixed.
      const shared = i * dir * sign === (index % 2 ? 1 : -1)
      const jamb = extra + (shared ? 0.0055 : 0)
      const foot = extra + (shared ? 0.004 : 0)
      put(jambs[i], stucco, wall, i * (2.414 + jamb / 2), 1.877, -0.38, 0.911 + jamb, 3.788, 0.762)
      put(jambs[i], stucco, 0xd6ccb9, i * (2.414 + foot / 2), 0.237, -0.367, 0.914 + foot, 0.222, 0.833)
      if (piano || gloves) continue
      put(cube, stucco, 0xd5cab8, i * 1.9, 1.98, -0.128, 0.132, 3.5, 0.192)
      // Return into the lining at 1.834 and meet the ceiling at 3.685.
      // Keep the clear edge at 1.7845 and the bottom at 0.219.
      put(cube, bronze, iron, i * 1.815, 1.9545, -0.037, 0.061, 3.471, 0.115)
    }
    if (!gloves) put(cube, stone, 0xbdb2a1, 0, 0.186, -0.058, 3.87, 0.089, 0.595)
    if (eastQuay && index === 2) return enamel(put, m, cube, plane)
    if (side < 0 && sign < 0 && index === 1) return simultane(put, m, cube, plane, outer, glass)
    if (piano) {
      pleyel(put, m, plane, cube, wall)
      // Up in the plate of the front, let down in A47154.
      return shade(put, m, cube, socket, 'linaNear')
    }
    if (max) return fourruresMax(put, m, cube, plane, outer)
    if (southEast && !outer) {
      if (index === 4) return cecil(put, m, cube, plane)
      if (index === 1) return alexandre(put, m, cube, plane)
    }
    if (featured) {
      acropole()
      return
    }
    if (southEast && index === 3) {
      put(cube, bronze, iron, 0, 3.619, -0.038, 3.64, 0.141, 0.099)
      if (!outer) {
        at(x, deck(0, z), z, -Math.PI / 2)
        dumas(put, m, cube, plane)
      }
      return
    }
    const herbst = southEast && index === 2
    if (!herbst && !furrierBack && !closed) room(3.72, 3.72, 0x443d36)
    if (southEast && outer && index === 5) return jourdain(put, m, plane)
    if (river && index === 1) paulRene(put, m, cube)
    if (river && index === 4) devambez(put, m, cube)
    if (side < 0 && sign < 0 && !outer && index === 4) duranton(put, m, cube)
    if (river && (index === 2 || index === 4 || index === 5))
      quayWindow(put, m, cube, plane, index, m.secondaryGlass)
    else if (westInset) quayInset(put, m, cube, plane, m.secondaryGlass)
    else if (westAvenue && index === 3) insetShop(put, m, cube, plane, glass)
    // The river front of À la Reine d'Angleterre stands back, behind an open porch.
    else if (!herbst && !furrierBack)
      put(plane, outer ? m.secondaryGlass : glass, 0xffffff, 0, 1.918, 0.01, 3.61, 3.354, 1)
    if ((!herbst || outer) && !furrierBack)
      put(cube, bronze, 0x2e2621, 0, 0.319, -0.038, 3.64, 0.191, 0.099)
    put(cube, bronze, 0x2e2621, 0, 3.619, -0.038, 3.64, 0.141, 0.099)
    if (herbst && !outer) {
      at(x, deck(0, z), decorator.z, -Math.PI / 2)
      herbstShop(put, m, cube, plane)
    }
    // A47154 looks past Lina Mouton. In A45530 the two eastern shades
    // sit on the far halves of their pairs. A third faces the avenue.
    if (westAvenue && index === 5) shade(put, m, cube, socket, 'linaFar')
    if (westAvenue && index === 4) manuelFront(put, m, cube)
    if (eastQuay && (index === 3 || index === 5))
      shade(put, m, cube, socket, index === 3 ? 'railNear' : 'railFar')
    if (side === -1 && !outer && sign === -1 && index === 4) shade(put, m, cube, socket, 'opposite')
  }
  // The side portals begin just above their impost. Tie the two short
  // returns to the same absolute level despite the changing footway height.
  function broadReturn(z: number) {
    const p = portals.south
    const center = sideCenterAt(z, side)
    const adjacent = Math.abs(Math.abs(z - center) - p.half) < 0.001
    const projection = adjacent && side < 0 ? p.westProjection : 0
    const height = adjacent ? (p.impost + deck(0, center) - deck(0, z)) / 4.17 : 1
    return { projection, height }
  }
  // The bank ends of plots 39 and 40 have three scallops. Reuse the last
  // low section of the row, with the lip lowered to the shop's own header.
  function lowField(width: number, sill: number, front = false) {
    const scale = width / 5.75,
      lift = sill - (3.766 + fields[3].fall) * 0.925
    put(fields[3].shape, stucco, wall, 0, lift, -0.48, scale, 0.925, 0.96)
    put(cornice, stucco, ivory, 0, lift, -0.413, scale, 0.925, 1.084)
    if (front) put(landingLip, stucco, 0xe5dcca, 0, 0, -0.064, scale, 1, 0.294)
    else put(lip, stucco, 0xe5dcca, 0, lift, -0.064, scale, 0.925, 0.294)
  }
  function landing() {
    const { x, z, half, opening, sideEnd } = landingAt(side)
    const d = z - sideEnd
    at(x, deck(0, z), z, 0)
    lowField(opening + 0.02, 3.39, true)
    // Deep reveals continue past the narrower room. Both piers carry
    // a shallow dipped capital on four faces, as on the adjacent shaft.
    const width = half - opening / 2
    for (const sign of both) {
      const mid = sign * (half - width / 2)
      put(cube, stucco, wall, mid, 2.83, -d / 2, width, 5.68, d)
      put(cube, stucco, 0xd3c6b4, mid, 0.229, -d / 2, width + 0.048, 0.458, d + 0.054)
      put(cube, stucco, ivory, mid, 0.472, -d / 2, width + 0.066, 0.061, d + 0.074)
      put(cap, stucco, ivory, mid, 5.93, -d / 2, width / 2 + 0.108, 0.87, d / 2 + 0.102)
      put(crest, stucco, 0xe3dbcd, mid, 6.382, -d / 2, 1.03, 1, 1.03)
      // Five flutes run down to the head of the panel, on the front and round
      // the outer side. The plate puts that head at 4.22 m.
      const outer = sign * half
      for (const [x, z, turn] of [
        [mid, 0, 0],
        [outer, -d / 2, (sign * Math.PI) / 2],
      ]) {
        const c = Math.cos(turn),
          n = Math.sin(turn)
        for (let k = -2; k <= 2; k++)
          put(
            column,
            stucco,
            wall,
            x + k * 0.206 * c,
            4.86,
            z - k * 0.206 * n,
            0.112,
            1.42,
            0.05,
            0,
            0,
            turn,
          )
        put(pierPanel, m.pier, pierStone, x + 0.046 * n, 2.865, z + 0.046 * c, 1.03, 2.71, 1, 0, 0, turn)
      }
      // A flat pier with a rolled head closes each end of the front. It
      // stands proud of the tower and darker than the wall.
      const post = sign * 2.76,
        shaft = 5.05 - rolledHead.height
      put(cube, stucco, 0xafa595, post, shaft / 2, 0.05, rolledHead.width, shaft, rolledHead.depth)
      put(landingHead, stucco, 0xafa595, post, shaft, 0.05, 1, 1, 1, 0, 0, sign > 0 ? 0 : Math.PI)
      put(cube, stucco, 0xaca291, sign * 2.76, 0.22, 0.05, 0.63, 0.44, 0.55)
      put(cube, stucco, ivory, sign * 2.2, 3.615, 0.02, 0.56, 0.035, 0.05)
    }
    put(cube, stucco, wall, 0, 3.88, -1.52, opening + 0.01, 0.94, 1.19)
    put(landingField, stucco, 0xcbbfab, 0, 0, 0.005, 1, 1, 1)
    put(landingCarving, m.relief, castStone, 0, 0, 0.002, 1, 1, 1)
    if (side > 0) {
      dimWindow(put, m, cube, plane)
      return
    }
    redfernWindow(put, m, cube, plane)
    redfern(put, m, cube, socket)
  }
  // The colour of the curtains in the shops that fill the end of a row.
  function endOf(z: number) {
    const { linen, sand, olive, slate, plum, ash, moss } = closedEnds
    const all: [colour: number, side: number, z: number][] = [
      [olive, 1, -64.1],
      [plum, 1, -54.1],
      [slate, -1, -61.5],
      [sand, -1, -49.12],
      [moss, -1, -4.48],
      [linen, -1, 54.075],
    ]
    return all.find(([, s, at]) => s === side && Math.abs(z - at) < 1.2)?.[0] ?? ash
  }
  function end(z: number, dir: number, detail: boolean) {
    const y = deck(0, z),
      delza = detail && side === 1 && dir === 1,
      lina = detail && side === -1 && dir === -1
    const { at, put } = delza ? facade : b
    const { projection, height } = broadReturn(z)
    at(side * 11.25 - projection / 2, y, z, dir > 0 ? 0 : Math.PI, 1, height)
    const plaster = delza ? 0xd0c5b4 : wall
    put(cube, stucco, plaster, 0, 4.615, -0.298, 5.5 + projection, 1.039, 0.615)
    put(cube, stucco, delza ? 0xc1b8ac : ivory, 0, 4.183, -0.181, 5.648 + projection, 0.132, 0.551)
    if (delza || lina) {
      // The thin glint on the top arris continues across the whole return.
      put(fillet, stone, ivory, 0, 4.245, 0.095, 5.637, 0.006, 0.006)
    }
    // Plate X shows the same carved returns at Weil: two half-rounds with a
    // meandering cut, 70 cm to the turn, on either side of a 3.18 m opening.
    const furrier = side > 0 && z === -galleryAt(-1, 1).edges[1]
    // EALP 0 223 has the same carved returns and opening at Le Batik Français.
    const pangon = side < 0 && z === galleryAt(1, -1).edges[1]
    const carved = delza || lina || furrier || pangon
    const half = carved ? delzaFrame.width / 2 : 1.472
    const jamb = 2.75 + projection / 2 - half
    for (const i of both) {
      put(
        cube,
        stucco,
        plaster,
        i * (half + jamb / 2),
        2.029,
        carved ? -0.427 : -0.27,
        jamb,
        4.21,
        0.496,
      )
      // Each course of the plinth turns the corner. It runs on to the face of the
      // side plinth, 12 cm out, and 2 mm past it, or a notch or a seam stays between the two blocks.
      const foot = (
        paint: number,
        inner: number,
        y: number,
        z: number,
        h: number,
        d: number,
        reach = 0.122,
      ) => {
        const from = half - inner,
          to = 2.75 + projection / 2 + reach
        put(cube, stucco, paint, (i * (from + to)) / 2, y, z, to - from, h, d)
      }
      if (delza) {
        foot(0xe6dccd, 0.033, 0.302, -0.224, 0.267, 0.66)
        foot(0xf4ebdd, 0.035, 0.442, -0.222, 0.018, 0.674)
        foot(0xcfc4b4, 0.055, 0.145, -0.202, 0.09, 0.74)
      } else if (lina) {
        foot(0xe5ddc8, -0.009, 0.32, -0.145, 0.306, 0.568)
        foot(0xe9e2d3, -0.002, 0.479, -0.144, 0.024, 0.607)
        foot(0xd6cebc, 0, 0.171, -0.135, 0.075, 0.633)
      } else {
        // Here the side plinth makes the corner. Its end lay 1 mm behind this block,
        // and seen edge-on it came through as a white dashed line.
        foot(0xe5ddc8, 0.02, 0.32, -0.223, 0.398, 0.669, 0.06)
      }
      // In A47154 the sharp ridges have the same pitch as on DELZA.
      if (carved) {
        put(carvedJamb(i, 2, delza), m.jambStone, plaster, 0, 0, 0, 1, 1, 1)
      } else {
        const pitch = jamb / 2
        const shape = returns[i < 0 ? 0 : 1]
        for (const j of [0, 1])
          put(shape, stucco, plaster, i * (half + j * pitch), 0.51, 0, pitch / 0.72, 3.62, 1)
      }
    }
    if (delza || lina) {
      // Recess the glazing behind the fluted returns. The apparent offset of
      // each sign from the jambs is especially clear at these oblique angles.
      at(side * 11.25, y, delza ? delzaFrame.z : z - dir * 0.075, dir > 0 ? 0 : Math.PI)
      if (delza) workshop(put, m).endShop(true)
      else endShop(false)
    } else {
      if (furrier) {
        // The front was measured in metres. Its sign clears the lower impost
        // of this passage, so only the wall around it follows the lintel.
        at(side * 11.25, y, z + weilSetback, Math.PI)
        return weil(put, m, cube)
      }
      if (pangon) {
        at(side * 11.25 - projection / 2, y + atelier.lift, z - atelier.setback, 0)
        return batikFrancais(put, m, cube, plane)
      }
      if (side < 0 && z === -galleryAt(-1, -1).edges[1]) return jungmann(put, m, cube, plane)
      if (side > 0 && detail) {
        room(2.95, 4.18, 0x372d22)
        return tetard(put, m, cube, plane)
      }
      const opening = { left: -1.47, right: 1.47, bottom: 0.21, top: 4.09 }
      // Rol 753 looks straight into this one: pale joinery round dark glass.
      const porch = side > 0 && z > 30 && dir > 0
      curtains(put, m, cube, opening, porch ? closedEnds.umber : endOf(z))
      if (porch) {
        const paint = 0xe9e1d0
        for (const x of both) {
          put(cube, m.bronze, paint, x * 1.42, 2.15, -0.03, 0.1, 3.88, 0.1)
          put(cube, m.bronze, 0x6d6457, x * 0.42, 2.15, -0.045, 0.05, 3.7, 0.07)
        }
        for (const [y, h] of [
          [4.03, 0.12],
          [0.33, 0.26],
        ])
          put(cube, m.bronze, paint, 0, y, -0.032, 2.8, h, 0.09)
      } else plainFrame(put, m, cube, opening)
      put(plane, m.secondaryGlass, 0xffffff, 0, 2.15, -0.012, 2.94, 3.88, 1)
    }
  }
  for (const p of places.filter((p) => p.kind === 'shops' && Math.sign(p.x) === side)) {
    const s = Math.sign(p.z),
      long = p.d > 20
    const { edges, piers } = galleryAt(p.z, p.x)
    const a = edges[long ? 0 : 2],
      e = edges[long ? 1 : 3]
    // On the four short blocks the fluted returns reach the pier.
    const terminal = !long
    const lastSouth = terminal && s > 0
    const site = landingAt(side)
    // Seat the projecting coping inside the final shaft. Shift only the
    // river side, extending the cross-roof to keep the same bearing.
    const shoulder = lastSouth && side < 0 ? 0.16 : 0
    // The eastern row stands 3.83 m back from its central passage.
    const eastCentre = side > 0 && long
    const returnLength = terminal ? 3 : 2.862
    const y = deck(0, p.z)
    at(p.x, y, p.z, 0, 1, side < 0 || s > 0 || terminal ? 0.82 : 1)
    // The Maciet skyline is clear between the piers, and Rol 750 carries
    // the same fall round to the river. Step the whole roof down.
    const stepAt = side > 0 && s < 0 && long ? -piers[2] - p.z : undefined
    const scale = side < 0 || s > 0 || terminal ? 0.82 : 1
    const cuts: [axis: number, radius: number, head?: number, keep?: number][] =
      lastSouth && side > 0 ? [[dimRoom.z, dimRoom.half, 3.5 / scale]] : []
    if (long && side > 0)
      cuts.push(
        ...((s < 0
          ? [[-(piers[2] + 3 * piers[3]) / 4, 1.94]]
          : [
              // The room of Gants Alexandre ends in a wall of its own.
              [(piers[0] + 3 * piers[1]) / 4 - twinShift, 1.83, 3.95, 0.96],
              [decorator.z, 1.74],
              [dumasZ, 1.6],
            ]) as typeof cuts),
      )
    if (long && side < 0 && s < 0)
      cuts.push(
        // Fourrures MAX is one room, glazed on the avenue and on the river.
        [-(piers[2] + 3 * piers[3]) / 4, 1.88, 4.32],
        // Both photographs of the Boutique Simultané look through it.
        [-(piers[0] + 3 * piers[1]) / 4, 2.03, 4.32],
      )
    if (long && side < 0 && s > 0) {
      // The rooms of Siégel, Becker and Pleyel run deeper than the avenue side of the wall.
      cuts.push(
        [(piers[0] + 3 * piers[1]) / 4 - 0.24, 1.07, 5.03, 1.36],
        [(3 * piers[0] + piers[1]) / 4 + 0.84, 1.43, 4.75, 0.31],
        // Pleyel, with the piano and the papered wall behind it.
        [(3 * piers[1] + piers[2]) / 4 + shopShift(2) + 0.26, 1.95, 4.4, 0.42],
      )
    }
    core(
      p,
      wall,
      cuts.sort((a, b) => a[0] - b[0]),
      stepAt,
    )
    const halfRoof = (p.d - (lastSouth ? 0.72 : 3.75)) / 2
    const start = stepAt ?? -halfRoof
    if (stepAt !== undefined) {
      put(cube, stucco, 0xc1b7a5, 0, 4.488, (stepAt - halfRoof) / 2, 4.916, 0.42, halfRoof + stepAt)
    }
    const roofEnd = lastSouth ? site.sideEnd - p.z + 0.12 : halfRoof
    put(cube, stucco, 0xc1b7a5, 0, 5.558, (start + roofEnd) / 2, 4.916, 0.42, roofEnd - start)
    // The eave spans 4.46 m into the two pier returns. Keep it behind the stone face.
    for (const [i, station] of piers.entries()) {
      if (long !== i < 4) continue
      const z = s * station
      // The roofs keep the height Rol 751 gives them. Their own unit is 9.04 m.
      const scale = (towerScale(z, i) * 8.92) / 9.04
      // The roof ridge stays about 91 cm below the top of the pier.
      // Compressing this interval with the shaft lifts the last pitch.
      at(p.x - shoulder / 2, deck(0, z) - 0.91 * (1 - scale), z, Math.PI / 2, 1, scale)
      put(cube, stucco, 0xede4cf, 0, 6.125, 0, 1.25, 1.65, 4.46 + shoulder)
      put(cube, stucco, 0xe0d6c5, 0, 6.965, 0, 1.466, 0.046, 4.46 + shoulder)
      // The ends run into the backs of the fluted drums.
      put(crossRoof, stucco, 0xb7b4ac, 0, 0, 0, 1, 1, 4.46 + shoulder)
    }
    for (const dir of both) {
      const x = p.x + dir * 2.75
      if (long) {
        for (let j = 0; j < 3; j++) {
          const width = (piers[j + 1] - piers[j]) / 2
          for (let i = 0; i < 2; i++) bay(s * (piers[j] + width * (i + 0.5)), dir, j * 2 + i, s, width)
        }
        for (let j = 0; j <= 3; j++) {
          const z = s * piers[j]
          at(x, deck(0, z), z, (dir * Math.PI) / 2, 1, towerScale(z, j, dir !== side))
          pier()
        }
      } else {
        at(x, y, p.z, (dir * Math.PI) / 2)
        if (lastSouth) {
          // Rol 750, x2340–2580, and A73764X. A single low scallop over a
          // glazed opening on each side, after the southern passage.
          const { sideStart, sideEnd } = site
          const width = sideEnd - sideStart
          at(x, deck(0, sideStart), (sideStart + sideEnd) / 2, (dir * Math.PI) / 2)
          lowField(width + 0.04, 3.31)
          if (side > 0) {
            dimSide(put, m, cube, plane, dir, width)
            // Close the wall over the glazed cheek of the front room.
            at(p.x, 0, sideEnd, 0)
            put(cube, stucco, wall, 0, 4.2, 0.189, 5.5, 0.9, 0.385)
          } else {
            put(cube, stucco, 0xc4b9a7, 0, 0.072, -0.76, width, 0.271, 1.618)
            const opening = { left: -2.09, right: 2.09, bottom: 0.55, top: 2.94 }
            curtains(put, m, cube, opening, closedEnds.linen)
            redfernSide(put, m, cube)
            put(plane, dir === 1 ? glass : m.secondaryGlass, 0xffffff, 0, 1.747, -0.024, width, 3.101, 1)
            // Close the heel of the taller east cheek behind the display.
            if (dir === 1) {
              at(p.x, 0, sideEnd, 0)
              put(cube, stucco, wall, 0, 2.237, 0.189, 5.5, 4.524, 0.385)
            }
          }
        } else {
          put(cube, stucco, wall, 0, 4.441, -0.44, p.d, 1.34, 0.84)
          const opening = p.d - 2 * returnLength
          if (opening > 1.48) {
            const edge = opening / 2
            const light = { left: -edge, right: edge, bottom: 0.2, top: 3.8 }
            const { sand, slate, ash, olive } = closedEnds
            curtains(
              put,
              m,
              cube,
              light,
              dir === side ? (side > 0 ? sand : slate) : side > 0 ? ash : olive,
              { pane: -0.024 },
            )
            plainFrame(put, m, cube, light)
            put(
              plane,
              dir === side ? m.secondaryGlass : glass,
              0xffffff,
              0,
              2,
              -0.024,
              opening,
              3.628,
              1,
            )
          }
        }
        if (terminal) {
          const z = s * piers[4]
          at(dir < 0 ? x - shoulder : x, deck(0, z), z, (dir * Math.PI) / 2, 1, towerScale(z, 4))
        }
        // Both river photographs put the outer S5 relief below the
        // standard register. Retain the cast's size and extend the flutes.
        pier(lastSouth && side < 0 && dir < 0 ? 0.88 : 0)
      }
      for (const k of both) {
        if (lastSouth && k > 0) continue
        const z = s * (k < 0 ? a : e),
          Y = deck(0, z)
        const { projection, height } = broadReturn(z)
        const lip = dir < 0 ? projection : 0
        at(x - lip, Y, z, (dir * Math.PI) / 2, 1, height)
        const step = k * s * dir
        const delzaReturn = eastCentre && s < 0 && k < 0
        // At the southwest end the pier divides two solid unequal cheeks.
        // Terminate the infill inside the 1.48 m shaft, leaving both ends fixed.
        const central = long && k < 0
        const run = lastSouth
          ? Math.abs(z - piers[4]) - 0.69
          : eastCentre && central
            ? piers[0] - edges[0] - 0.69
            : returnLength
        // Stop the side wall behind the rearmost surface of the carving.
        const linaEnd = side === -1 && long && s > 0 && k < 0
        const linaReturn = linaEnd && dir === 1
        const setback = delzaReturn || linaEnd ? returnSetback : 0
        const inset = linaReturn ? 0.16 : 0.015
        // The cheek must end at the stone opening. Any excess buries the
        // reveal, and seen from A47154 it clips the foot of the L.
        const depth =
          delzaReturn || linaEnd
            ? 2.75 - delzaFrame.width / 2 - (linaEnd ? inset : 0.02)
            : 1.226 + lip / 2
        put(
          cube,
          stucco,
          wall,
          step * ((run + setback) / 2),
          2.036,
          -depth / 2 - inset,
          run - setback,
          4.104,
          depth,
        )
        if (linaReturn) {
          const { scale, first, lift } = linaCheek
          put(
            carvedJamb(step, 4, true, (first - 0.12) / scale),
            m.jambStone,
            wall,
            step * (first - 1.59 * scale),
            0,
            lift,
            scale,
            1,
            1,
          )
        } else if (delzaReturn && dir === 1) {
          put(foldedCheek, stucco, wall, 0, 2.293, 0, 1, 3.652, 1)
          // A plain round closes the return against the first shaft.
          put(column, stucco, wall, run - 0.17, 2.21, -0.049, 0.169, 3.81, 0.116)
        } else
          for (let j = 0; j < 10 && j * 0.33 + 0.1 < run; j++)
            put(
              column,
              stucco,
              wall,
              step * (0.17 + j * 0.33 + (j === 0 ? setback / 2 : 0)),
              2.21,
              -0.049,
              0.169 - (j === 0 ? setback / 2 : 0),
              3.81,
              0.116,
            )
        const reaches = lastSouth || (eastCentre && central)
        const base = reaches ? run + 0.02 : 2.714
        // Out to the front of the plinth round the corner, and 1 mm past it.
        const early = delzaReturn || linaEnd ? 0.009 : 0.1125,
          end = base - 0.009
        put(cube, stucco, 0xe5ddc8, step * ((end - early) / 2), 0.32, -0.078, end + early, 0.398, 0.398)
        // Cross the end seam under the southern return up to the pier.
        const moulding = reaches ? run + 0.04 : terminal && k < 0 ? 3.12 : 2.802
        put(cube, stucco, ivory, step * (moulding / 2 - 0.011), 4.174, -0.037, moulding, 0.132, 0.32)
      }
    }
    yield
    end(s * a, -s, long && a < 10)
    if (lastSouth) landing()
    else end(s * e, s, false)
  }
  const { overhead, plain, floral } = m.centralSoffit
  // The portal springs from the fluted return. Its outer moulding
  // follows the inclined soffit, then curves up into the neighbouring pier.
  const { opening: middle, axis } = centralAt(side)
  for (const [opening, center, name] of [
    [middle, axis, side < 0 ? 'central' : 'eastern'],
    [portals.south, sideCenterAt(-1, side), 'south'],
    [portals.south, sideCenterAt(1, side), 'south'],
  ] as const) {
    const { half, flat, high, spring: low, impost } = opening
    const projection = side < 0 ? opening.westProjection : 0
    const profile = (d: number) => arcProfile(opening, d)
    const y = deck(0, center),
      face = profile(0),
      edge = face[face.length - 1].x
    const soffit = [
      new T.Vector2(-edge, impost),
      new T.Vector2(-half, impost),
      new T.Vector2(-half, low),
      ...line(flat, high),
      new T.Vector2(half, low),
      new T.Vector2(half, impost),
      new T.Vector2(edge, impost),
    ]
    at(side * 11.25 - projection / 2, y, center, Math.PI / 2)
    // In 751 the far wing clears the middle roof, and sky shows behind
    // the southern peak. Preserve the raised coping on each face. The
    // central roof meets the height of the dip in the top moulding.
    const depth = 5.5 + projection
    const terminal = side < 0 && center > 40
    const recessed = terminal || (side < 0 && opening === middle)
    const stop = terminal ? galleryAt(center, side).piers[4] - 0.8 : Infinity
    const roof = recessed
      ? face.map((p) => new T.Vector2(p.x, Math.min(terminal ? 6.28 : 9.815, p.y - 0.08)))
      : face
    put(casting(roof, soffit), stucco, wall, 0, 0, 0, 1, 1, depth)
    const coping = (top: T.Vector2[], bottom: T.Vector2[], extent: number, mat: number) => {
      const shape = casting(top, bottom)
      if (!recessed) return put(shape, stucco, mat, 0, 0, 0, 1, 1, depth + 2 * extent)
      // Seat the two cast rims inside the backing. A small overhang
      // at their ends also avoids coincident caps on the short returns.
      const inset = extent ? 0.105 : 0.14
      const span = extent ? 1 + 0.008 / edge : 1
      for (const k of both)
        put(shape, stucco, mat, 0, 0, (k * (depth + extent - inset)) / 2, span, 1, extent + inset)
    }
    if (recessed) coping(face, roof, 0, wall)
    coping(profile(0.15), profile(-0.144), 0.138, ivory)
    coping(profile(-0.228), profile(-0.426), 0.0605, ivory)
    const points = soffit.slice(2, -2)
    for (let j = 0; j < 3; j++) {
      const a = points[j],
        e = points[j + 1],
        length = e.distanceTo(a),
        ang = Math.atan2(e.y - a.y, e.x - a.x)
      const rows = Math.max(2, Math.round(length / 1.64))
      const board = (
        t: number,
        offset: number,
        z: number,
        w: number,
        h: number,
        d: number,
        c: number,
        mat = stucco,
        geo: T.BufferGeometry = cube,
      ) => {
        put(
          geo,
          mat,
          c,
          a.x + (e.x - a.x) * t + offset * Math.sin(ang),
          a.y + (e.y - a.y) * t - offset * Math.cos(ang),
          z,
          w,
          h,
          d,
          0,
          ang,
        )
      }
      const field = (
        row: number,
        col: number,
        t: number,
        pitch: number,
        width: number,
        depth: number,
        trim = false,
      ) => {
        const central = opening === middle
        const paint = (col + row) % 2 === 0
        const fieldFinish = overhead
        const artFinish = central ? floral : m.soffitPaint
        const face = trim ? trimmedArt[j] : ceilingArt
        // The first slope faces the other springing. Reverse both local axes
        // for a proper half-turn about board Y without a second set of meshes.
        const turn = paint && !trim && j === 0 ? -1 : 1
        board(
          t,
          0.008,
          col * pitch,
          turn * width,
          0.034,
          turn * depth,
          paint ? 0xffffff : central ? 0x695e5d : soffitRed,
          paint ? artFinish : fieldFinish,
          paint ? face : cube,
        )
      }
      if (opening === middle) {
        const pitch = 1.31
        const slope = j !== 1
        const u = (s: number) => (j === 2 ? 1 - s / length : s / length)
        // The lower lamp row is inset from the spring. The inclined
        // field abuts the separate level field under the crown.
        const joints = slope
          ? [0.35, 1.68, 3.34, length]
          : Array.from({ length: rows + 1 }, (_, i) => (i * length) / rows)
        // Return the lower ends into the impost. A square-cut beam stopping
        // at the nominal spring would leave its lower section unsupported.
        const start = slope ? -0.086 : 0
        for (const side of both)
          board(
            u((length + start) / 2),
            0,
            side * 2.455,
            length - start,
            1,
            1,
            0xb7aea0,
            overhead,
            ceilingMargin,
          )
        for (let k = -1.5; k <= 1.5; k++) {
          board(
            u((length + start) / 2),
            0,
            k * pitch,
            length - start,
            1,
            1,
            0xaeadad,
            overhead,
            ceilingRail,
          )
          for (let i = 0; i < joints.length - (slope ? 1 : 0); i++) {
            board(u(joints[i]), 0.08, k * pitch, 0.032, 0.033, 0.032, bulb, stone, bead)
          }
        }
        for (let v = -1; v <= 1; v++) {
          for (let i = 0; i < joints.length; i++) {
            const trim = slope && i === 0
            const front = joints[i] + 0.098
            board(
              u(trim ? (front + start) / 2 : joints[i]),
              0,
              v * pitch,
              trim ? (front - start) / 0.35 : 1,
              1,
              pitch - 0.4,
              0xbabdbc,
              overhead,
              ceilingTies[
                (redSide(i, v, i === 0, i === joints.length - 1) * (j === 2 ? -1 : 1)) as -1 | 0 | 1
              ],
            )
            if (i === joints.length - 1) break
            const first = joints[i] + (trim ? 0.089 : 0.166)
            const last = joints[i + 1] - 0.166
            const t = u((first + last) / 2)
            field(i, v, t, pitch, last - first, 0.9, trim)
          }
        }
        continue
      }
      for (let k = -1.5; k <= 1.5; k++) {
        board(0.5, 0.036, k * 1.412, length, 0.112, 0.209, 0xbbb099)
        // At the two changes of slope only the flat board carries the joint bulb.
        for (let l = j === 2 ? 1 : 0; l <= rows - (j === 0 ? 1 : 0); l++)
          board(l / rows, 0.101, k * 1.412, 0.049, 0.04, 0.049, bulb, stone, bead)
      }
      for (let v = -1; v <= 1; v++) {
        for (let l = 0; l < rows; l++) {
          field(l, v, (l + 0.5) / rows, 1.412, length / rows - 0.12, 1.216)
          board(
            l / rows,
            0,
            v * 1.412,
            1,
            1,
            1.257,
            0xb8a991,
            stucco,
            portalTies[redSide(l, v, l === 0, false)],
          )
        }
      }
    }
    for (const k of both) {
      at(side * 11.25 + k * 2.75 - (k < 0 ? projection : 0), y, center, (k * Math.PI) / 2)
      const rim = profile(archRim)
      for (const { x, y } of lampStations(rim)) {
        if (center - k * x > stop) continue
        put(socket, bronze, 0x66544a, x, y, 0.064, 0.017, 0.145, 0.017, Math.PI / 2)
        put(bead, stone, bulb, x, y, 0.134, 0.026, 0.029, 0.026)
      }
      for (let j = 0; j < 7; j++) {
        const face = grid('rim:' + name + ':' + j, () =>
          folding(archFrom(beforehand(`${name} ${j}`)), 'xy'),
        )
        b.panelAt(face, m.arch, 0xfaefdc, 0, 0, 0)
        yield
      }
    }
  }
}
// Goods in pieces get simpler by themselves, and a window that fills at once is plain to see.
const displayRange = cutting ? Infinity : 45
export function* street(scene: T.Scene, m: Finishes) {
  bridgeGround(scene, m, deck)
  yield
  const detail = detailSet(scene)
  const grid = portalGrids()
  for (const side of both) {
    const b = batch(scene, side > 0 ? 1 : 2, detail)
    const facade = batch(scene, side > 0 ? 1 : 2, detail, true)
    yield* block(side, m, b, m.secondaryGlass, m.secondaryGlass, facade, grid)
    yield
    facade.flush()
    b.flush()
    yield
  }
  // Goods behind glass are too fine to read from afar. The woodwork, signs
  // and panes of each front stay in every view.
  const displays = [
    { site: new T.Vector3(-11.25, 2, -14.96), stock: m.simultane },
    {
      site: new T.Vector3(14, 2, -24.7),
      stock: m.emailles.filter((s) => !/wood/.test(s.geometry.name)),
    },
    {
      site: new T.Vector3(14, 2, -19.5),
      stock: m.kiss.filter((s) => !/wood/.test(s.geometry.name)),
    },
    {
      site: new T.Vector3(-11.25, 2, -35.2),
      stock: m.max.filter((s) => !/gloss/.test(s.geometry.name)),
    },
    {
      site: new T.Vector3(-11.25, 2, 45.5),
      stock: m.batik.filter((s) => !/gloss|glaze|wood/.test(s.geometry.name)),
    },
    {
      site: new T.Vector3(10.5, 2, decorator.z),
      stock: m.herbst.filter((s) => !/wood/.test(s.geometry.name)),
    },
    {
      site: new T.Vector3(11.25, 2, -46.5),
      stock: m.weil.filter((s) => !/wood|gloss/.test(s.geometry.name)),
    },
  ]
  return (renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, fixed = false) => {
    for (const { site, stock } of displays) {
      const near = camera.position.distanceTo(site) < displayRange
      for (const { material } of stock) material.visible = near
    }
    detail.select(camera, renderer.domElement.height, fixed)
  }
}
