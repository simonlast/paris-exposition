// Where a visitor can walk on grass, read off the finished fair: every tile of
// turf with its height, less whatever stands on it.
import * as T from 'three'

export const cell = 0.2,
  rise = 0.04
// Room for a body beside something solid.
const body = 0.27
// A rail, a hoop or a kerb below this height is stepped over.
const stride = 0.55
const grasses = new Set(['sward', 'rough'])
// Single flowers in the grass, what grows in the joints of slabs and what lies on the soil stop nobody.
const loose = new Set(['crumbs', 'lowLeaves', 'jointGrass'])
// How far the leaves of clipped box or an edging reach above their root. One that
// ends below a stride is stepped over like a kerb, and so are daisies in the grass.
const clipped = { daisy: 0.35, box: 0.07, edging: 0.32, boxShoot: 0.42 }
const woody = new Set([
  'privet',
  'laurel',
  'olive',
  'bronze',
  'screen',
  'thicket',
  'bay',
  'quickset',
  'rose',
  'caneRose',
  'shoot',
  'spruce',
  'thuja',
  'plume',
  'cypress',
  'bamboo',
  'yew',
  'ball',
  'pillarRose',
  'standardRose',
])
// Where a plant stands, the room it takes, and its top if it is stepped over.
export const rooted = (species, { x, y, z, size, height }) => [
  x,
  y,
  z,
  woody.has(species) ? 0.24 * size : 0.1,
  species in clipped ? y + clipped[species] * height : Infinity,
]
const at = (i, j) => (i + 8192) * 16384 + j + 8192
const place = (k) => [Math.floor(k / 16384) - 8192, (k % 16384) - 8192]

// `beds` is what grow() was given. Leaves are drawn larger with distance, so the
// plants are taken from there and not from the scene.
export function survey(scene, beds) {
  const turf = [],
    plants = []
  for (const { species, plants: lot } of beds)
    for (const p of lot) {
      if (grasses.has(species)) turf.push([p.x, p.y, p.z, p.size])
      else if (!loose.has(species)) plants.push(rooted(species, p))
    }
  const wide = 0.5,
    ground = new Map()
  for (const [x, y, z] of turf)
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const k = at(Math.floor(x / wide) + i, Math.floor(z / wide) + j)
        if (!ground.has(k) || (!i && !j)) ground.set(k, y)
      }
  const near = (b) => {
    for (let i = Math.floor(b.min.x / wide); i <= b.max.x / wide; i++)
      for (let j = Math.floor(b.min.z / wide); j <= b.max.z / wide; j++) {
        const y = ground.get(at(i, j))
        if (y !== undefined && b.max.y > y + 0.12 && b.min.y < y + 1.7) return true
      }
    return false
  }
  // Squares of 10 cm, each with the lowest and highest thing over the turf there, and
  // the level of that turf.
  const solid = new Map()
  const put = (x, y, z, crown) => {
    const g = ground.get(at(Math.floor(x / wide), Math.floor(z / wide)))
    if (g === undefined || y < g + 0.12 || y > g + (crown ? 0.9 : 1.7)) return
    const k = at(Math.floor(10 * x), Math.floor(10 * z)),
      h = solid.get(k)
    if (!h) solid.set(k, [y - g, y - g, g])
    else ((h[0] = Math.min(h[0], y - g)), (h[1] = Math.max(h[1], y - g)))
  }
  const m = new T.Matrix4(),
    box = new T.Box3(),
    p = [0, 1, 2].map(() => new T.Vector3())
  scene.updateMatrixWorld(true)
  scene.traverse((o) => {
    const g = o.geometry
    if (
      !o.isMesh ||
      !g.attributes.position ||
      g.name.startsWith('Bedding') ||
      o.name.startsWith('Bedding')
    )
      return
    // Of a tree only the trunk, and the skirt of a clipped one, stand in the way.
    const crown = (o.name || g.name).startsWith('Trees')
    const { position } = g.attributes,
      { index } = g
    g.computeBoundingBox()
    const count = Math.min(index?.count ?? position.count, g.drawRange.count)
    for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) {
      m.copy(o.matrixWorld)
      if (o.isInstancedMesh) {
        const own = new T.Matrix4()
        o.getMatrixAt(q, own)
        m.multiply(own)
      }
      box.copy(g.boundingBox).applyMatrix4(m)
      if (box.max.x - box.min.x < 60 && box.max.z - box.min.z < 60 && !near(box)) continue
      for (let t = 0; t < count; t += 3) {
        p.forEach((v, i) =>
          v.fromBufferAttribute(position, index ? index.getX(t + i) : t + i).applyMatrix4(m),
        )
        const [a, b, c] = p
        const long = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a))
        const n = Math.max(1, Math.ceil(long / 0.09))
        // Skies, roads and far hills.
        if (long > 300) continue
        // A side of 200 m would be two million points, so look first whether turf is near.
        if (n > 12 && !near(box.setFromPoints(p))) continue
        for (let i = 0; i <= n; i++)
          for (let j = 0; j <= n - i; j++) {
            const u = i / n,
              w = j / n,
              r = 1 - u - w
            put(
              a.x * r + b.x * u + c.x * w,
              a.y * r + b.y * u + c.y * w,
              a.z * r + b.z * u + c.z * w,
              crown,
            )
          }
      }
    }
  })
  return { turf, plants, solid }
}

// `clear` is the fair without this map, `floor` its height underfoot, and `lower`
// the quays, which have a map of their own.
export function lawnMap(
  { turf, plants, solid },
  { clear, inFair, floor, lower, ways = [], closed = new Set() },
) {
  // Steps and floors laid over grass keep their own rules, up to the last corner
  // of a square.
  const corners = [0, -0.45, 0.45].flatMap((a) => [0, -0.45, 0.45].map((b) => [a * cell, b * cell]))
  const raised = (x, z, y) =>
    corners.some(([a, b]) => floor(x + a, z + b) > y + 0.1 && clear(x + a, z + b))
  const allClear = (x, z) => corners.every(([a, b]) => clear(x + a, z + b))
  // Turf, with the height of the nearest tiles.
  const grass = new Map()
  for (const [x, y, z, size] of turf) {
    const half = Math.max(0.15, 0.29 * size)
    if (!inFair(x, z) || lower(x, z)) continue
    for (let i = Math.floor((x - half) / cell); i <= (x + half) / cell; i++)
      for (let j = Math.floor((z - half) / cell); j <= (z + half) / cell; j++) {
        const [cx, cz] = [(i + 0.5) * cell, (j + 0.5) * cell]
        if (Math.abs(cx - x) > half + 0.05 || Math.abs(cz - z) > half + 0.05) continue
        const w = 1 / (0.01 + (cx - x) ** 2 + (cz - z) ** 2),
          k = at(i, j),
          g = grass.get(k)
        if (g) ((g[0] += w * y), (g[1] += w))
        else grass.set(k, [w * y, w])
      }
  }
  const map = new Map()
  for (const [k, [sum, w]] of grass) {
    const [i, j] = place(k),
      [x, z] = [(i + 0.5) * cell, (j + 0.5) * cell],
      up = floor(x, z) - sum / w
    // Grass on a roof or a wall is out of reach.
    if (up > -0.95 && up < 0.95 && !raised(x, z, sum / w)) map.set(k, sum / w)
  }
  // Its rim, 60 cm of kerb or gravel, leads down to the walk without a step. The
  // outlines that close gardens to everything else end within it.
  const lawn = new Map(map)
  for (const [k, y] of lawn) {
    const [i, j] = place(k)
    for (let a = -3; a <= 3; a++)
      for (let b = -3; b <= 3; b++) {
        const d = Math.hypot(a, b) * cell,
          q = at(i + a, j + b)
        if (d > 0.65 || lawn.has(q)) continue
        const [x, z] = [(i + a + 0.5) * cell, (j + b + 0.5) * cell]
        if (raised(x, z, y)) continue
        // Not into a pool or a wall: open ground is near, or grass on the other side.
        const over = lawn.has(at(i + 2 * a, j + 2 * b)) || lawn.has(at(i + 3 * a, j + 3 * b))
        if (
          !over &&
          ![0, 1, 2, 3, 4, 5, 6, 7].some((t) =>
            clear(x + 0.7 * Math.cos((t * Math.PI) / 4), z + 0.7 * Math.sin((t * Math.PI) / 4)),
          )
        )
          continue
        const here = y + (over ? 0 : (floor(x, z) - y) * Math.min(1, d / 0.55))
        const old = map.get(q)
        map.set(q, old === undefined || !over ? Math.max(here, old ?? -99) : here)
      }
  }
  // Some outlines are wider still. Where nothing stands and the walk goes on
  // straight ahead, they give way too.
  const rim = new Map()
  for (const k of lawn.keys()) {
    const [i, j] = place(k)
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if (lawn.has(at(i + a, j + b))) continue
      const spot = (n) => [(i + n * a + 0.5) * cell, (j + n * b + 0.5) * cell]
      let n = 4
      while (n < 7 && !allClear(...spot(n))) n++
      if (n > 4 && allClear(...spot(n)))
        for (let m = 4; m < n; m++)
          if (inFair(...spot(m))) rim.set(at(i + m * a, j + m * b), floor(...spot(m)))
    }
  }
  for (const [k, y] of rim)
    if (map.has(k)) rim.delete(k)
    else map.set(k, y)
  const shut = new Set()
  const block = (x, z, r) => {
    for (let i = Math.floor((x - r) / cell); i <= (x + r) / cell; i++)
      for (let j = Math.floor((z - r) / cell); j <= (z + r) / cell; j++)
        if (Math.hypot((i + 0.5) * cell - x, (j + 0.5) * cell - z) < r && map.has(at(i, j)))
          shut.add(at(i, j))
  }
  // A rail is thin. What is low but as broad as a seat is still in the way.
  const tall = (i, j, h) => {
    const [low, high] = solid.get(at(i, j)) ?? []
    return low < 1.4 && high > h
  }
  const square = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => [a, b]))
  for (const k of solid.keys()) {
    const [i, j] = place(k)
    // The steps that climb a bank, and the low walls beside them, are the way itself,
    // though they stand high over the grass at its foot.
    const [x, z] = [(i + 0.5) / 10, (j + 0.5) / 10],
      [, high, low] = solid.get(k)
    const step = square.some(([a, b]) => {
      const [u, v] = [x + 0.25 * a, z + 0.25 * b],
        y = floor(u, v)
      return y > low + 0.12 && low + high < y + 0.2 && clear(u, v)
    })
    if (step) continue
    const inWay = tall(i, j, stride) || square.every(([a, b]) => tall(i + a, j + b, 0.35))
    if (inWay) block(x, z, body)
  }
  for (const [x, y, z, r, top] of plants) {
    const g = map.get(at(Math.floor(x / cell), Math.floor(z / cell)))
    if (g === undefined ? top === Infinity : y > g - 0.3 && y < g + 1.1 && top > g + stride)
      block(x, z, r + body)
  }
  // Beyond the rim the old rules know best what stands in the way.
  for (const k of rim.keys())
    if (shut.has(k)) {
      map.delete(k)
      shut.delete(k)
    }
  // Lawns with a fence all round, which Simon wants to walk on too, and ways in 1925.
  for (const { from, to } of ways)
    for (const k of [...shut]) {
      const [x, z] = place(k).map((v) => (v + 0.5) * cell)
      const [dx, dz] = [to[0] - from[0], to[1] - from[1]]
      const t = ((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz)
      if (t >= 0 && t <= 1 && Math.hypot(x - from[0] - t * dx, z - from[1] - t * dz) < 0.5)
        shut.delete(k)
    }
  // A gap under 40 cm is no way through.
  const free = (k) => map.has(k) && !shut.has(k)
  const tight = [...map.keys()].filter((k) => {
    const [i, j] = place(k)
    const room = (a, b) => !map.has(at(a, b)) || free(at(a, b))
    return (
      free(k) &&
      ![-1, 1].some((a) => [-1, 1].some((b) => room(i + a, j) && room(i, j + b) && room(i + a, j + b)))
    )
  })
  for (const k of tight) shut.add(k)
  // Whoever steps on must be able to walk away again, 45 m from there, which is
  // further than any garden is wide. One try
  // answers for the whole piece of lawn, and the way out goes outwards first.
  const around = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
  const known = new Map()
  const level = (k) => {
    if (map.has(k)) return shut.has(k) ? undefined : map.get(k)
    if (!known.has(k)) {
      const [i, j] = place(k),
        [x, z] = [(i + 0.5) * cell, (j + 0.5) * cell]
      known.set(k, inFair(x, z) && clear(x, z) && !closed.has(k) ? floor(x, z) : undefined)
    }
    return known.get(k)
  }
  const steps = (k, open) => {
    const [i, j] = place(k),
      y = level(k)
    return around
      .map(([a, b]) => at(i + a, j + b))
      .filter((q) => open(q) && Math.abs(level(q) - y) < 0.4)
  }
  const leads = (start) => {
    const [i0, j0] = place(start)
    const away = (k) => {
      const [i, j] = place(k)
      return Math.hypot(i - i0, j - j0)
    }
    const seen = new Set([start]),
      next = [start]
    for (let k = next.pop(); k !== undefined; k = next.pop()) {
      if (away(k) * cell > 45) return true
      for (const q of steps(k, (q) => !seen.has(q) && level(q) !== undefined).sort(
        (a, b) => away(a) - away(b),
      )) {
        seen.add(q)
        next.push(q)
      }
    }
    return false
  }
  const reached = new Set(),
    tried = new Set()
  for (const k of map.keys()) {
    if (!free(k) || tried.has(k)) continue
    const good = leads(k),
      next = [k]
    tried.add(k)
    for (let k = next.pop(); k !== undefined; k = next.pop()) {
      if (good) reached.add(k)
      for (const q of steps(k, (q) => free(q) && !tried.has(q))) {
        tried.add(q)
        next.push(q)
      }
    }
  }
  const lost = [...map.keys()].filter((k) => free(k) && !reached.has(k))
  for (const k of lost) shut.add(k)
  return { map, shut, lost, lawn }
}
export { at, place }

// Tiles of 32 by 32 cells: 0, or one more than twice the height in steps of 4 cm,
// plus one where a visitor has room. Runs of one value are stored once.
export function packLawns({ map, shut }) {
  const tiles = new Map()
  for (const k of map.keys()) {
    const [i, j] = place(k),
      t = at(i >> 5, j >> 5)
    if (!tiles.has(t)) tiles.set(t, [])
    tiles.get(t).push(k)
  }
  const out = {}
  for (const [t, keys] of [...tiles].sort((a, b) => a[0] - b[0])) {
    const low = Math.floor(Math.min(...keys.map((k) => map.get(k))) / rise)
    const values = new Uint8Array(1024)
    for (const k of keys) {
      const [i, j] = place(k)
      values[(j & 31) * 32 + (i & 31)] =
        1 + 2 * Math.min(126, Math.round(map.get(k) / rise) - low) + (shut.has(k) ? 0 : 1)
    }
    const runs = []
    for (let i = 0, n; i < 1024; i += n) {
      for (n = 1; n < 255 && values[i + n] === values[i] && i + n < 1024; n++);
      runs.push(values[i], n)
    }
    out[place(t).join()] = [low, Buffer.from(runs).toString('base64')]
  }
  return out
}

// The ground as it is without this map.
export async function lawnRules(mod) {
  const { clearGround, pavedHeight } = await mod('world/model')
  const { inFair } = await mod('world/fair')
  const { quayHeight } = await mod('world/quayFloor')
  const { lawnGates } = await mod('places/lambert/lambertSites')
  const { passages } = await mod('places/outer/plan')
  const { gallery } = await mod('places/clichy/clichySites')
  const { walks } = await mod('places/outer/moserPlan')
  return {
    clear: clearGround,
    floor: pavedHeight,
    // And the steps of L'Esprit Nouveau, between shrubs that brush a visitor's coat, and
    // those of Place Clichy, between grass banks that stand higher than the lower steps.
    ways: [
      ...lawnGates,
      // Moser's slabs, between the pots of the canal and the jars.
      ...walks,
      { from: [passages[0][0].x, passages[0][0].z], to: [passages[0][1].x, passages[0][1].z] },
      {
        from: [gallery.edge - gallery.count * gallery.tread - 0.3, gallery.entry],
        to: [gallery.edge + 0.3, gallery.entry],
      },
    ],
    inFair,
    lower: (x, z) => quayHeight(x, z) < -1 && !clearGround(x, z),
  }
}

// The file src/baked/lawns.json for a finished scene. `closed` are the squares beside solid
// things, from bakeSolids: nobody leaves a lawn through them.
export async function bakeLawns(scene, beds, mod, closed) {
  const map = lawnMap(survey(scene, beds), { ...(await lawnRules(mod)), closed })
  // Where a photographer stood in 1925 there was room, even close up to a bed.
  for (const { x, z, flight } of (await mod('archive/surveys/survey')).survey)
    if (!flight) map.shut.delete(at(Math.floor(x / cell), Math.floor(z / cell)))
  const tiles = Object.entries(packLawns(map)).map(([k, v]) => `    "${k}": ${JSON.stringify(v)}`)
  const text = `{\n  "cell": ${cell},\n  "rise": ${rise},\n  "tiles": {\n${tiles.join(',\n')}\n  }\n}\n`
  return { ...map, text }
}
// Ground in square metres where two such files disagree on what is open, or shut.
export function lawnsApart(a, b, shut = 0) {
  const open = (text) => {
    const cells = new Set()
    for (const [name, [, runs]] of Object.entries(JSON.parse(text).tiles)) {
      const [i, j] = name.split(',').map(Number),
        codes = Buffer.from(runs, 'base64')
      let at = 0
      for (let k = 0; k < codes.length; k += 2)
        for (let n = codes[k + 1]; n; n--, at++)
          if (codes[k] && codes[k] % 2 === shut)
            cells.add([i * 32 + (at & 31), j * 32 + (at >> 5)].join())
    }
    return cells
  }
  const [p, q] = [open(a), open(b)]
  const only = (x, y) => [...x].filter((k) => !y.has(k)).length
  return (only(p, q) + only(q, p)) * cell * cell
}
