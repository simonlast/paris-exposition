// The Provence pavilion, plot 69, by Dallest, Castel and Tournon, in metres.
// x runs east along the front, z south towards the avenue, z = 0 is the front
// line and x = 0 the outside of the gallery's west wall. The outline comes
// from plan VI of the official report. Heights and openings come from seven
// photographs solved together, see docs/places/cours-la-reine.md.
export const provence = {
  // Where x = 0, z = 0 stands on the site.
  site: { x: 268.2, z: -149.1 },
  floor: 1.08,
  court: {
    west: -18.6,
    wall: { x0: -18.17, x1: -7.11, deep: 0.46, top: 4.78 },
    ground: 0.25,
    sill: 1.04,
    // Two windows with the gate between them.
    windows: [
      [-17.02, -14.46],
      [-10.32, -8.05],
    ],
    gate: [-13.6, -11.3],
    apex: 3.64,
    low: 2.78,
    pier: 3.64,
    // Turfed banks that rise to the walls.
    banks: {
      west: [
        [-18.55, -0.48],
        [-14.1, -0.48],
        [-15.5, -0.95],
        [-16.15, -1.7],
        [-16.4, -3.6],
        [-16.45, -5.95],
        [-18.55, -5.95],
      ] as [number, number][],
      east: [
        [-5.08, -6.12],
        [-7.95, -6.12],
        [-7.6, -5.45],
        [-6.9, -5.05],
        [-5.08, -5.05],
      ] as [number, number][],
    },
  },
  range: {
    back: -14.9,
    // The doors beside the fireplace, seen in A47900S and A46192S together, lie here.
    wall: -9,
    // Middle and width of both doors, and the inner face of the end wall that closes on the right one.
    doors: [-15.22, -8.53],
    door: 1.14,
    end: -7.97,
    eave: { z: -7.05, y: 4.42 },
    ridge: { z: -10.9, y: 5.74 },
    east: -7.1,
    // Side rooms at both ends, open to the court in between.
    rooms: [
      [-18.9, -17.4],
      [-8.1, -7.1],
    ],
    front: -7,
  },
  // Its stones are drawn in the measure of the plates and then made smaller by `size`. A46192S and
  // A46145S give that size and the place together, to about 2 cm.
  hearth: { x: -11.99, z: -7.757, size: 0.908, half: 2.588, back: -9.891, open: 1.634 },
  passage: { west: [-5.05, 0], east: [25.7, 30], steps: 0.95, north: -11.65 },
  gallery: {
    east: 25.7,
    back: -5.98,
    north: -11.65,
    thick: 0.45,
    // The fourth pier and its width come from A45649S, which looks straight at it.
    bays: [0, 5, 10, 15.6, 20.1, 25.7],
    fin: { wide: 0.5, out: -0.95, top: 6.3, foot: 4.2 },
    roof: { eave: 4.35, top: 5.9 },
    // The nave steps up after its first bay, as A73815X shows from the west.
    // Outer edge of the floor, which rises from here to the salons.
    ledge: 0.6,
    nave: { x: 10, low: 8.1, high: 10.1 },
    ends: 7.05,
    arch: [-5.2, -2.12, 4.24],
    // The one in the east wall is wider (A45649S), with a slim dark tree behind it.
    eastArch: [-5.36, -1.8, 4.2],
    tree: { x: 29.3, z: -9.6 },
  },
  mas: {
    west: 30,
    east: 44.3,
    south: 0,
    north: -11.05,
    eave: 7.42,
    ridge: 9.6,
    porch: { back: 42.71, north: -15.4, top: 5.25, eave: 3.46, floor: 0.1, sill: 0.89 },
    arches: [
      [-4.4, -1.58, 3.64],
      [-9.1, -5.88, 3.62],
      [-13.62, -10.45, 3.6],
    ],
    parapet: -7.2,
    // Pots with clipped bays behind the rail of the third arch, as wide apart as in A45671S.
    bay: 43.88,
    bays: [-10.74, -13.3],
    lawns: {
      strip: [
        [44.32, -5.6],
        [45.1, -5.6],
        [45.55, -7],
        [45.75, -11.1],
        [45.9, -14.8],
        [46.4, -17.8],
        [46.2, -19.2],
        [44.6, -19.6],
        [42.9, -17.4],
        [41, -16.4],
        [41, -15.42],
        [44.32, -15.42],
      ] as [number, number][],
      round: [
        [52.3, -19.9],
        [50.4, -19.6],
        [49.5, -18.6],
        [48.95, -16.5],
        [48.3, -12],
        [48.2, -10.5],
        [48.6, -8.4],
        [49.4, -7.5],
        [51, -7.6],
        [52.4, -9.4],
        [53.2, -13],
        [53.1, -17],
      ] as [number, number][],
    },
    tower: { west: 38.6, south: -10.6, top: 10.15, stage: 41.2, high: 11.6 },
  },
  well: { x: 45, z: -2.5, r: 0.74, step: 1.75 },
  // The library of Reims behind it, from A45647S. x, z is the left corner of
  // its front, turned to the west by `turn`. The other measures grow by `scale`.
  // Any nearer, it would show at the right edge of A45671S.
  library: {
    x: 43.58,
    z: -33.16,
    turn: 0.302,
    scale: 1.09,
    half: 3.915,
    top: 7.35,
    floor: 0.7,
    deep: 4.8,
    plinth: 4.3,
    reach: 2.4,
  },
  // Trunks along the front, from A46128S and the plan; the second to the
  // fifth stand on their feet in A46192S and A46128S. The last two stand at
  // both edges of A45647S.
  trees: [-19.6, -15.9, -10.45, -5.05, -0.42, 5.3, 10.2, 14.4, 18.4, 25.8, 30.2, 35.2, 40, 44.6, 49.8],
}

// Height of the banks in the court, level with its gravel along their edge.
export function bankHeight(x: number, z: number) {
  const { ground } = provence.court
  const up = x < -12 ? (-15.9 - x) / 2.5 : (-5 - z) / 1.1
  const t = Math.min(1, Math.max(0, up))
  return ground + 0.03 + 0.58 * t * t * (3 - 2 * t)
}

const box = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, pad: number) =>
  x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad
const steps = (z: number, from: number, to: number, high: number) =>
  high * Math.min(1, Math.max(0, (from - z) / (from - to)))

// Place in the frame of the library, x from the middle of its front.
function shelves(x: number, z: number) {
  const { library: l } = provence
  const [c, s] = [Math.cos(l.turn), Math.sin(l.turn)]
  const [u, v] = [x - l.x, z - l.z]
  return [(u * c + v * s) / l.scale - l.half, (v * c - u * s) / l.scale]
}
function libraryHit(x: number, z: number, pad: number) {
  const { half, deep, plinth, reach, scale } = provence.library
  pad /= scale
  const [u, v] = shelves(x, z)
  // The board of the Lyon fair on its low wall (src/places/cours/reims.ts).
  if (u > -6.38 - pad && u < -half && v > -0.78 - pad && v < -0.56 + pad) return true
  if (v > reach + pad || v < -deep - pad || Math.abs(u) > plinth + pad) return false
  // The steps and the porch are open, the doors are shut.
  if (v > 0) return Math.abs(u) > 2.7 - pad
  if (v > -1.75 + pad && Math.abs(u) < 2.59 - pad)
    return [-1.415, 1.415].some((c) => Math.hypot(u - c, v + 0.31) < 0.33 + pad)
  return Math.abs(u) < half + pad
}

export function provenceHit(x: number, z: number, pad: number) {
  if (z < -20) return libraryHit(x, z, pad)
  const { court, range, hearth, passage, gallery, mas, well } = provence
  if (Math.hypot(x - well.x, z - well.z) < well.r + 0.1 + pad) return true
  // Garden court.
  if (x < passage.west[0] + 0.2) {
    const w = court.wall
    if (z > -w.deep - pad && z < pad && x > court.west - 0.3 - pad) {
      const [g0, g1] = court.gate
      if (x > g0 + pad && x < g1 - pad) return false
      return true
    }
    if (box(x, z, court.west - 0.3, court.west + 0.15, range.back, 0, pad)) return true
    if (z < range.front + 1 + pad && z > range.back - pad && x > court.west - 0.3) {
      // Side rooms with their low roofs, then the fireplace.
      if (x < range.rooms[0][1] + pad || x > range.rooms[1][0] - pad) return true
      if (z < range.wall + pad) return true
      const u = Math.abs(x - hearth.x)
      if (z < hearth.z + 0.4 + pad && u < hearth.half + pad) {
        // One can step in under the hood.
        return !(u < hearth.open - pad && z > hearth.back + 0.6 + pad)
      }
    }
    // The statue with its planting.
    if (box(x, z, -18.6, -16.5, -5.6, -2.3, pad)) return true
    // White bases with their chain, and the iron stand by the gate.
    if (
      box(x, z, -8.2, -5.85, -5.95, -4.8, pad * 0.6) ||
      box(x, z, -11.03, -10.55, -1.19, -0.91, pad * 0.5) ||
      box(x, z, -7.42, -7.1, -1.3, -1.15, pad * 0.5)
    )
      return true
    // The wall beside the steps up to the gallery.
    return box(x, z, -5.25, -4.85, -2.15, 0, pad) || box(x, z, -5.25, -4.85, -11, -5.7, pad)
  }
  const inGallery = x > -pad && x < gallery.east + pad
  if (inGallery) {
    if (z < gallery.back + pad && z > -14.8 - pad) return true
    const walls = [0, gallery.east]
    for (const a of walls)
      if (Math.abs(x - a) < 0.3 + pad) {
        const [n, s] = a ? gallery.eastArch : gallery.arch
        if (z > n + pad && z < s - pad) return false
        return z < pad && z > gallery.back
      }
    // Fins with their jars, and the low wall with pots between them.
    if (z > -1.5 - pad && z < 1.1 + pad) return true
    return false
  }
  if (Math.hypot(x - gallery.tree.x, z - gallery.tree.z) < 0.22 + pad) return true
  // Columns beside the steps.
  for (const c of [-5.04, 0, 25.7, 30.1]) if (Math.hypot(x - c, z - 0.86) < 0.62 + pad) return true
  if (x > mas.west - pad) {
    const { porch } = mas
    if (z > porch.north - pad && z < mas.south + pad && x < mas.east + pad) {
      const inside = x > porch.back + pad && x < mas.east - 0.35 - pad
      if (inside && z > porch.north + 0.35 + pad && z < -0.35 - pad) return false
      // The first arch and half of the second come down to the ground.
      if (x > mas.east - 0.35 - pad && z < mas.arches[0][1] - pad && z > mas.arches[0][0] + pad)
        return false
      if (x > mas.east - 0.35 - pad && z < mas.arches[1][1] - pad && z > mas.parapet + pad) return false
      return true
    }
  }
  return false
}

export function provenceHeight(x: number, z: number) {
  if (z < -20) {
    const { floor, reach, plinth, scale } = provence.library
    const [u, v] = shelves(x, z)
    if (v > reach || v < -2 || Math.abs(u) > plinth) return 0
    return scale * floor * Math.min(1, Math.max(0, Math.ceil((1 - v / reach) * 6) / 6))
  }
  const { court, passage, gallery, floor, mas, well, range } = provence
  if (x > court.west && x < passage.west[0] && z < 0.62 && z > range.wall) {
    // Three treads from the court up to the gallery, on its east side.
    if (x > -6.1 && z > -5 && z < -2.1)
      return court.ground + (floor - court.ground) * Math.min(1, (x + 6.1) / 0.95)
    if (z > -0.02)
      return x > court.gate[0] - 0.3 && x < court.gate[1] + 0.3 ? steps(z, 0.62, 0.05, court.ground) : 0
    if (x < -15.9 || (x > -7.8 && z < -5.2 && z > -6.2)) return bankHeight(x, z)
    return court.ground
  }
  for (const [a, b] of [passage.west, passage.east])
    if (x >= a && x <= b && z < passage.steps + 0.1 && z > -13.5)
      return z > -4 ? steps(z, passage.steps + 0.05, -0.85, floor) : steps(-z, 13.4, 11.8, floor)
  if (x > 0 && x < gallery.east && z < 0 && z > gallery.back) {
    if (x > gallery.bays[2] && x < gallery.bays[3]) return floor
    return floor + ((floor - gallery.ledge) * (gallery.back - z)) / (-0.24 - gallery.back)
  }
  if (x > mas.porch.back && x < mas.east + 0.4 && z < 0 && z > mas.porch.north) return mas.porch.floor
  if (Math.hypot(x - well.x, z - well.z) < well.step) return 0.1
  return 0
}
