// What a visitor sees while moving, for tests/marquetry/motion.mjs. Every frame is held
// against the same view drawn by three.js alone.
import * as T from 'three'
import { ground, house, look, valley } from '/examples/marquetry/valley.ts'
import { stage } from '/examples/marquetry/stage.ts'
import { staysIn } from '/src/marquetry/joined.ts'
import { cutShape } from '/src/marquetry/shape.ts'

// How large the picture is. A case may change it.
let wide = 480,
  high = 300
const wait = () => new Promise((next) => setTimeout(next))
function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

/** The wood of a tree: a trunk with ribs of bark that parts into boughs and twigs. */
function wood(seed) {
  const roll = dice(seed)
  const place = [],
    index = []
  const tube = (points, radius, around) => {
    const from = place.length / 3
    const along = new T.Vector3(),
      a = new T.Vector3(),
      b = new T.Vector3()
    points.forEach((p, i) => {
      along
        .subVectors(points[Math.min(i + 1, points.length - 1)], points[Math.max(0, i - 1)])
        .normalize()
      a.set(1, 0.01, 0.3).cross(along).normalize()
      b.crossVectors(along, a)
      for (let k = 0; k < around; k++) {
        const turn = (6.283 * k) / around
        const r =
          radius(i / (points.length - 1)) * (1 + 0.09 * Math.sin(9 * turn + 0.6 * Math.sin(0.5 * i)))
        const [c, s] = [r * Math.cos(turn), r * Math.sin(turn)]
        place.push(p.x + c * a.x + s * b.x, p.y + c * a.y + s * b.y, p.z + c * a.z + s * b.z)
      }
    })
    for (let i = 0; i + 1 < points.length; i++)
      for (let k = 0; k < around; k++) {
        const [p, q] = [from + i * around + k, from + i * around + ((k + 1) % around)]
        index.push(p, q, p + around, q, q + around, p + around)
      }
  }
  const grow = (from, way, long, thick, depth) => {
    const count = depth ? 14 : 60
    const points = [from.clone()]
    const bent = way.clone()
    for (let i = 1; i <= count; i++) {
      bent.x += (roll() - 0.5) * 0.14
      bent.z += (roll() - 0.5) * 0.14
      bent.normalize()
      points.push(points[i - 1].clone().addScaledVector(bent, long / count))
    }
    const thin = (t) => thick * (1 - 0.6 * t) * (depth ? 1 : 1 + 0.7 * Math.exp(-9 * t))
    tube(points, thin, depth ? 14 - 3 * depth : 54)
    if (depth > 2) return
    for (let k = 0; k < (depth ? 5 : 9); k++) {
      const t = depth ? 0.3 + 0.7 * roll() : 0.45 + 0.55 * roll()
      const turn = 6.283 * roll()
      grow(
        points[Math.round(t * count)],
        new T.Vector3(Math.cos(turn), 0.5 + 0.5 * roll(), Math.sin(turn)).normalize(),
        long * (0.3 + 0.25 * roll()),
        0.42 * thin(t),
        depth + 1,
      )
    }
  }
  grow(new T.Vector3(), new T.Vector3(0, 1, 0), 7, 0.32, 0)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(place), 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** The valley with old trees without leaves round the green, and a town on the hills. */
export function fair() {
  const world = valley({ trees: 20, grass: 600, houses: 4, walkers: 0 })
  const { finishes, scene } = world
  for (let kind = 0; kind < 3; kind++) {
    const set = new T.InstancedMesh(wood(40 + kind), finishes.wood, 5)
    for (let k = 0; k < 5; k++) {
      const a = 0.42 * (3 * k + kind)
      const [x, z] = [8 * Math.cos(a), 8 * Math.sin(a)]
      set.setMatrixAt(k, new T.Matrix4().makeRotationY(a).setPosition(x, ground(x, z), z))
    }
    set.castShadow = set.receiveShadow = true
    set.computeBoundingSphere()
    scene.add(set)
  }
  for (let k = 0; k < 24; k++) {
    const one = house(finishes, 700 + k)
    const a = (6.283 * k) / 24
    const [x, z] = [(60 + 9 * (k % 3)) * Math.cos(a), (60 + 9 * (k % 3)) * Math.sin(a)]
    one.position.set(x, ground(x, z), z)
    one.rotation.y = -a
    one.scale.set(1.6, 3 + (k % 4), 1.6)
    scene.add(one)
  }
  return world
}

/**
 * Posts that stand in one of two sets, by how far off they are, as plants of a bed do. Both sets are
 * filled anew as soon as one goes over, so most posts get another place in them. They look the same in
 * both, so a picture is right if it shows one state of the sets, and wrong if it mixes two.
 */
function trading({ finishes, scene }) {
  const posts = Array.from({ length: 160 }, (_, i) => {
    const [x, z] = [((i * 7.31) % 26) - 13, ((i * 11.17) % 26) - 13]
    return new T.Vector3(x, ground(x, z) + 0.4, z)
  })
  const sets = [0, 1].map(() => {
    const set = new T.InstancedMesh(
      new T.TorusKnotGeometry(0.3, 0.12, 220, 24),
      finishes.wood,
      posts.length,
    )
    set.instanceMatrix.setUsage(T.DynamicDrawUsage)
    set.boundingSphere = new T.Sphere(new T.Vector3(), 40)
    scene.add(set)
    return set
  })
  let before = ''
  const m = new T.Matrix4()
  return (eye) => {
    const near = posts.map((p) => +(p.distanceTo(eye) > 9))
    if (near.join() === before) return
    before = near.join()
    sets.forEach((set, which) => {
      let n = 0
      posts.forEach(
        (p, i) => near[i] === which && set.setMatrixAt(n++, m.makeRotationY(i).setPosition(p)),
      )
      set.count = n
      set.instanceMatrix.needsUpdate = true
    })
  }
}

/**
 * Round crowns of leaves that three.js draws, sixteen to a copy, each copy in a ball it tells of. While
 * the eye moves only those leaves are drawn that showed lately (`partsOf` in shows.ts).
 */
function crowns({ scene }) {
  const roll = dice(5)
  // A leaf is four triangles round its middle.
  const position = [],
    index = []
  const at = new T.Vector3(),
    way = new T.Quaternion(),
    corner = new T.Vector3()
  for (let leaf = 0; leaf < 16; leaf++) {
    at.set(roll() - 0.5, roll() - 0.5, roll() - 0.5).multiplyScalar(0.7)
    way.setFromEuler(new T.Euler(6 * roll(), 6 * roll(), 6 * roll()))
    for (const [x, y] of [
      [0, 0],
      [0.12, 0],
      [0, 0.2],
      [-0.12, 0],
      [0, -0.2],
    ])
      position.push(
        ...corner
          .set(x, y, x || y ? 0 : 0.04)
          .applyQuaternion(way)
          .add(at),
      )
    for (let k = 1; k < 5; k++) index.push(5 * leaf, 5 * leaf + k, 5 * leaf + (k % 4) + 1)
  }
  const bunch = new T.BufferGeometry()
  bunch.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  bunch.setIndex(index)
  bunch.computeVertexNormals()
  const paint = new T.MeshLambertMaterial({ color: 0x5a7a3a, side: T.DoubleSide })
  // With a shader of its own it is left to three.js.
  paint.onBeforeCompile = () => {}
  paint.customProgramCacheKey = () => 'leaves'
  const many = 1800,
    leaves = new T.InstancedMesh(bunch, paint, many),
    balls = new Float32Array(4 * many),
    m = new T.Matrix4()
  for (let i = 0; i < many; i++) {
    const [x, z] = circle(5, (6.283 * (i % 6)) / 6)
    at.set(roll() - 0.5, roll() - 0.5, roll() - 0.5).setLength(1.6 * Math.cbrt(roll()))
    at.add(corner.set(x, ground(x, z) + 2.4, z))
    leaves.setMatrixAt(i, m.makeRotationY(6 * roll()).setPosition(at))
    balls.set([...at, 0.9], 4 * i)
  }
  staysIn(leaves, { at: balls, version: 0 })
  leaves.userData.customFinish = true
  leaves.frustumCulled = false
  scene.add(leaves)
}

/**
 * Hands out the pieces of a shape as a slow line would: late, each after another time, and
 * the later one often first. Time is counted in frames, so that a run can be repeated.
 */
function line(seed, [least, most]) {
  const roll = dice(seed)
  let frame = 0,
    waiting = []
  return {
    source: (body) =>
      most
        ? (from, to) =>
            new Promise((done) =>
              waiting.push({
                due: frame + least + (most - least) * roll() ** 2,
                go: () => done(body.subarray(from, to)),
              }),
            )
        : (from, to) => body.subarray(from, to),
    next() {
      frame++
      const due = waiting.filter((one) => one.due <= frame)
      waiting = waiting.filter((one) => one.due > frame)
      for (const { go } of due) go()
      return waiting.length
    },
  }
}

// The background as it is drawn. Against it one sees best what sticks out of a shape, and
// what is missing.
const sky = (p, i) => [0x9f, 0xc4, 0xe0].every((v, k) => Math.abs(p[4 * i + k] - v) < 4)

/** Where two pictures differ by more than a finger's breadth of an edge. */
function judge(a, b, last) {
  const off = new Uint8Array(wide * high)
  for (let i = 0; i < off.length; i++)
    off[i] = +[0, 1, 2].some((k) => Math.abs(a[4 * i + k] - b[4 * i + k]) > 32)
  // Only what is at least three dots across.
  const thick = new Uint8Array(off.length)
  let sum = 0,
    stray = 0,
    gone = 0
  for (let y = 1; y < high - 1; y++)
    for (let x = 1; x < wide - 1; x++) {
      let all = 1
      for (let j = -1; j <= 1 && all; j++)
        for (let i = -1; i <= 1; i++) all &= off[(y + j) * wide + x + i]
      thick[y * wide + x] = all
      sum += all
      if (!all) continue
      const [i, up] = [y * wide + x, sky(b, y * wide + x)]
      if (up !== sky(a, i)) up ? stray++ : gone++
    }
  let largest = 0,
    at = []
  const seen = new Uint8Array(off.length)
  for (let i = 0; i < off.length; i++) {
    if (!thick[i] || seen[i]) continue
    const heap = [i]
    seen[i] = 1
    let size = 0
    const box = [wide, high, 0, 0]
    while (heap.length) {
      const n = heap.pop()
      size++
      const [x, y] = [n % wide, Math.floor(n / wide)]
      box[0] = Math.min(box[0], x)
      box[1] = Math.min(box[1], y)
      box[2] = Math.max(box[2], x)
      box[3] = Math.max(box[3], y)
      for (const m of [n - 1, n + 1, n - wide, n + wide])
        if (thick[m] && !seen[m]) {
          seen[m] = 1
          heap.push(m)
        }
    }
    if (size > largest) [largest, at] = [size, box]
  }
  // What was wrong two frames ago, right in the last one and is wrong again, or the reverse.
  let flips = 0
  if (last.length === 2)
    for (let i = 0; i < off.length; i++) if (last[0][i] === thick[i] && last[1][i] !== thick[i]) flips++
  last.push(thick)
  if (last.length > 2) last.shift()
  return { thick: sum, off: off.reduce((a, b) => a + b, 0), largest, at, flips, stray, gone }
}

/** A bed of plants before the eye, each of many small leaves. */
export function bed({ finishes, scene }) {
  const roll = dice(9),
    place = []
  const at = new T.Vector3(),
    way = new T.Quaternion(),
    corner = new T.Vector3()
  for (let leaf = 0; leaf < 2400; leaf++) {
    at.set(roll() - 0.5, roll(), roll() - 0.5).multiplyScalar(0.8)
    way.setFromEuler(new T.Euler(6 * roll(), 6 * roll(), 6 * roll()))
    for (const [x, y] of [
      [-0.02, 0],
      [0.02, 0],
      [0, 0.09],
    ])
      place.push(...corner.set(x, y, 0).applyQuaternion(way).add(at))
  }
  const plant = new T.BufferGeometry()
  plant.setAttribute('position', new T.Float32BufferAttribute(place, 3))
  plant.computeVertexNormals()
  plant.userData.massed = true
  const plants = new T.InstancedMesh(plant, finishes.leaf, 600),
    m = new T.Matrix4()
  for (let i = 0; i < plants.count; i++) {
    const [x, z] = [-12 + 0.6 * (i % 30), -2 - 0.6 * Math.floor(i / 30)]
    plants.setMatrixAt(i, m.makeRotationY(6 * roll()).setPosition(x, ground(x, z), z))
  }
  plants.computeBoundingSphere()
  scene.add(plants)
}

const smooth = (t) => T.MathUtils.smoothstep(t, 0, 1)
const circle = (r, a) => [r * Math.cos(a), r * Math.sin(a)]
const MB = 2 ** 20
const slow = [30, 240]

/**
 * `at` says where the visitor is in a frame: x, z, yaw, metres above the ground and pitch.
 * `late` is how many frames a file takes, and `room` how much the card may hold. It rests
 * before the first frame unless it is `unrested`. If it `shows`, it only waits as the fair does.
 * `step` may do more before a frame. With `fewer` no picture at rest may draw a larger share of
 * the triangles that the last view has in all. If it is `even`, no picture from there on may have more dots
 * off than those at rest have, by that factor: nothing comes late after a jump. From the frame `known` on
 * all has been seen before, and nothing may be sent to the card again. From `back` on no picture may be further off
 * than the first one: what is there stays while the rest comes.
 */
export const cases = {
  'close to a trunk, as the page opens': {
    frames: 110,
    late: slow,
    unrested: true,
    at(k) {
      const a = 0.42 * 6 // the third tree of the first kind
      const [x, z] = circle(8, a)
      const turn = a + 2.4 + 0.012 * k
      const [dx, dz] = circle(9 - 7.6 * smooth(k / 70), turn)
      return [x + dx, z + dz, Math.PI / 2 - turn, 1.7, 0.12]
    },
  },
  'a turn high up, soon after the page opened': {
    frames: 90,
    late: slow,
    unrested: true,
    at: (k) => [0, 25, 0.2 + Math.PI * smooth((k - 5) / 20), 24, -0.3],
  },
  // The same two as a visitor meets them: the page shows itself once it knows its surroundings.
  'past a trunk, once the page shows': {
    frames: 110,
    late: [4, 40],
    shows: true,
    at: (k) => cases['close to a trunk, as the page opens'].at(k),
  },
  'a turn high up, once the page shows': {
    frames: 60,
    late: [4, 40],
    shows: true,
    at: (k) => cases['a turn high up, soon after the page opened'].at(k),
  },
  'a turn high up, all at hand': {
    frames: 60,
    at: (k) => [0, 25, 0.2 + Math.PI * smooth((k - 5) / 8), 24, -0.3],
  },
  'fast turns, all at hand': {
    frames: 90,
    at: (k) => [2, 6, 3 * Math.sin(k / 6) + 1.7 * Math.sin(k / 2.3), 1.7, 0.1 * Math.sin(k / 4)],
  },
  // A click or an orb takes one far away. It is told of a little before every other time.
  leaps: {
    frames: 120,
    late: [4, 60],
    at: (k) => leap(Math.floor(k / 20)),
    step(k, { joined }) {
      const next = Math.floor(k / 20) + 1
      if (k % 20 !== 8 || next % 2) return
      const [x, z, , rise] = leap(next)
      joined.expect(x, ground(x, z) + rise, z)
    },
  },
  'leaps, all at hand': { frames: 100, at: (k) => leap(Math.floor(k / 10)) },
  // At rest leaves are not all drawn in one picture. Just after a jump they are: blades and far flowers
  // that were rougher for eight pictures were gone, and grew in one by one.
  'standing among leaves after a jump': {
    frames: 50,
    fewer: 0.6,
    even: { from: 5, by: 2 },
    planted: true,
    at: (k) => (k < 5 ? [36, 36, 2.4, 1.7, 0] : [-3, 6, 0, 2.2, -0.15]),
  },
  // One looks at something else for a while and comes back. All must be there in the first picture.
  'away for a while and back': {
    frames: 90,
    known: 70,
    even: { from: 70, by: 2 },
    planted: true,
    at: (k) => (k < 10 || k >= 70 ? [-3, 6, 0, 2.2, -0.15] : [-30, -34, 2.4, 1.7, 0]),
  },
  // The same where the store can't hold all the places on the way. What is still there of the first may not go
  // while the rest comes.
  'round and back with a full store': {
    frames: 100,
    back: 75,
    room: 44 * MB,
    late: [1, 3],
    planted: true,
    at: (k) => (k < 15 || k >= 75 ? [-3, 6, 0, 2.2, -0.15] : leap(3 + Math.floor((k - 15) / 15))),
  },
  'jumps into what is new': {
    frames: 100,
    late: [2, 10],
    at: (k) => leap(Math.floor(k / 25)),
  },
  'up and down at speed': {
    frames: 100,
    late: [4, 60],
    at(k) {
      const up = 0.5 - 0.5 * Math.cos(k / 8)
      return [-20 + 0.5 * k, 12 - 0.3 * k, 0.4 + 0.02 * k, 1.7 + 55 * up ** 2, -0.05 - 0.9 * up]
    },
  },
  // As a click on something far away does, close above the ground.
  'straight on into what is new': {
    frames: 100,
    late: slow,
    unrested: true,
    at: (k) => [3, 70 - 0.5 * k, 0, 2.5, 0],
  },
  'a long walk with a store too small': {
    frames: 260,
    room: 24 * MB,
    late: [2, 20],
    at: (k) => [...circle(11, 0.024 * k), 0.06 * k, 1.7, 0],
  },
  'fast turns with a very small store': {
    frames: 120,
    room: 14 * MB,
    at: (k) => [2, 6, 3 * Math.sin(k / 9), 1.7, 0],
  },
  'the window changes on the way': {
    frames: 80,
    at: (k) => [...circle(11, 0.03 * k), 0.05 * k, 1.7, 0],
    async step(k, { size }) {
      if (k % 10 === 0)
        await size(
          ...[
            [480, 300],
            [300, 420],
            [620, 240],
            [481, 301],
          ][(k / 10) % 4],
        )
    },
  },
  'back from a hidden tab': {
    frames: 60,
    late: [4, 60],
    at: (k) => (k < 20 ? [0, 9, 0] : [13, 6, -1.3]),
    // Nothing is drawn meanwhile, but files still come.
    async step(k, { files }) {
      for (let i = 0; k === 20 && i < 80; i++) {
        files.next()
        await wait()
      }
    },
  },
  'between sets that trade their copies': {
    frames: 80,
    trades: true,
    mirrored: true,
    at: (k) => [...circle(8, 0.02 * k), 0.03 * k, 1.7, -0.1],
  },
  // Slowly by, then a quick look round.
  'past crowns of leaves': {
    frames: 70,
    leafy: true,
    at: (k) => [...circle(9.5, 0.004 * k), 0.4 + 0.004 * k + 1.5 * smooth((k - 40) / 20), 1.7, 0.05],
  },
  // Anything a visitor may do, one after another. The seed gives the same way again.
  'a random way': {
    frames: 300,
    late: [2, 90],
    room: 48 * MB,
    make(seed) {
      const roll = dice(1000 + seed)
      const places = []
      let [x, z, yaw, rise, pitch] = [0, 9, 0, 1.7, 0]
      while (places.length <= 300) {
        const what = Math.floor(5 * roll()),
          long = 8 + Math.floor(24 * roll()),
          [dyaw, pace] = [(roll() - 0.5) * 0.3, roll()]
        const to = what === 2 ? 1.7 + 50 * roll() : rise
        if (what === 3) [x, z, yaw] = [100 * roll() - 50, 100 * roll() - 50, 6.3 * roll()]
        const from = rise
        for (let i = 1; i <= long; i++) {
          yaw += what === 1 ? 3 * dyaw : 0.2 * dyaw
          const go = what === 0 ? 0.6 * pace : what === 4 ? 3 * pace : 0
          x = Math.max(-70, Math.min(70, x - go * Math.sin(yaw)))
          z = Math.max(-70, Math.min(70, z - go * Math.cos(yaw)))
          rise = from + (to - from) * smooth(i / long)
          pitch = -0.7 * Math.min(1, rise / 40)
          places.push([x, z, yaw, rise, pitch])
        }
      }
      return (k) => places[k]
    },
  },
}
function leap(n) {
  const roll = dice(77 + n)
  const high = n % 3 === 2
  return [80 * roll() - 40, 80 * roll() - 40, 6.3 * roll(), high ? 20 : 1.7, high ? -0.3 : 0]
}

// Somebody else looks at the scene before the eye does, as a mirror would.
const small = new T.WebGLRenderTarget(160, 100)
const other = new T.PerspectiveCamera(60, 1.6, 0.1, 500)
function mirror({ joined, renderer, world: { scene, camera } }) {
  other.position.copy(camera.position)
  other.quaternion.copy(camera.quaternion)
  other.position.y += 1
  other.updateMatrixWorld()
  // The page has the eye in its place before anyone looks.
  camera.updateMatrixWorld()
  // The sun's map is drawn with the eye.
  const { needsUpdate } = renderer.shadowMap
  renderer.shadowMap.needsUpdate = false
  joined.prepare(other, () => false, false)
  renderer.setRenderTarget(small)
  renderer.render(scene, other)
  joined.done()
  renderer.setRenderTarget(null)
  renderer.shadowMap.needsUpdate = needsUpdate
}

export async function run(name, { seed = 1, only, behind = 3, phase = 0 } = {}) {
  const {
    frames,
    at,
    make,
    step,
    late = [0, 0],
    unrested,
    shows,
    trades,
    mirrored,
    leafy,
    planted,
    fewer,
    even,
    known,
    back,
  } = cases[name]
  const place = make?.(seed) ?? at
  const files = line(seed, late)
  const open = async (plain) => {
    const world = fair()
    if (leafy) crowns(world)
    if (planted) bed(world)
    if (trades) world.trade = trading(world)
    world.trade?.(new T.Vector3(...circle(8, 0)))
    const shown = await stage(document.createElement('canvas'), world, {
      plain,
      show: false,
      cut: async (job) => {
        const made = await cutShape(job)
        return made && { ...made, source: files.source(made.body) }
      },
    })
    look(world.camera, ...place(0))
    return { ...shown, world }
  }
  const [now, then] = [await open(false), await open(true)]
  const size = (w, h) => {
    ;[wide, high] = [w, h]
    now.size(w, h)
    then.size(w, h)
  }
  size(480, 300)
  const { joined } = now
  let cut = false,
    broke
  now.ready.then(
    () => (cut = true),
    (error) => (broke = error),
  )
  // The simplest steps come through the same line.
  while (!cut) {
    if (broke) throw broke
    files.next()
    await wait()
  }
  const turn = async () => {
    files.next()
    await now.over.idle()
    await wait()
  }
  // As the page does before its door opens (src/app/world.ts).
  joined.unseen(!!shows)
  for (let k = 0, still = 0; !unrested && k < 900 && still < 6; k++) {
    if (k % 8 === 0) now.renderer.shadowMap.needsUpdate = true
    now.draw()
    await turn()
    if (shows) {
      const { plain, seen } = joined.told()
      if (k > 5 && plain <= 0.002 * seen && joined.surrounded()) break
      continue
    }
    still = k > 24 && !joined.store().waits() ? still + 1 : 0
  }
  joined.unseen(false)
  // What is drawn whole only now and then has its turn in other frames.
  for (let i = 0; i < phase; i++) {
    now.draw()
    await turn()
  }
  // Pictures take longer here than a visitor's, who gets sixty a second.
  let shown = 0
  window.renderProbe.clock = () => (1000 / 60) * shown
  const last = [],
    all = [],
    pending = []
  // The page is always a few frames ahead of its card, so what the card tells comes late.
  const settle = async (left) => {
    while (pending.length > left) {
      const { k, told, picture } = pending.shift()
      const a = await picture
      look(then.world.camera, ...place(k))
      then.world.trade?.(then.world.camera.position)
      then.draw()
      const b = await then.read()
      const one = { frame: k, ...judge(a, b, last), ...told }
      if (only?.includes(k)) one.pictures = { a: Array.from(a), b: Array.from(b), wide, high }
      all.push(one)
    }
  }
  const resize = async (w, h) => {
    await settle(0)
    last.length = 0
    size(w, h)
  }
  for (let k = 0; k <= frames; k++) {
    await step?.(k, { joined, size: resize, files })
    look(now.world.camera, ...place(k))
    now.world.trade?.(now.world.camera.position)
    // A picture that draws the shadows too is drawn the usual way, with all there is. The fair draws them before.
    now.renderer.shadowMap.needsUpdate ||= !fewer && k % 6 === 0
    shown = k
    if (mirrored) mirror(now)
    now.draw()
    const { rough, seen, missed, short, served, triangles } = joined.told()
    const store = joined.store()
    const told = {
      rough,
      seen,
      missed,
      short,
      served,
      triangles,
      sent: store.sent,
      waits: store.waits(),
      strain: +store.strain.toFixed(2),
    }
    pending.push({ k, told, picture: now.read() })
    files.next()
    await wait()
    await settle(behind)
  }
  await settle(0)
  if (fewer) {
    Object.assign(window.renderProbe, { turns: 1 })
    for (let i = 0; i < 8; i++) {
      now.draw()
      await turn()
    }
    const whole = joined.told().triangles
    for (const one of all) {
      const share = one.triangles / whole
      one.crowded = one.frame > frames - 15 && share > fewer && share
    }
  }
  if (even) {
    const rest = Math.max(...all.slice(-10).map((one) => one.off))
    for (const one of all)
      one.late = one.frame >= even.from && one.off > even.by * rest && one.off / rest
  }
  if (back)
    for (const one of all)
      one.lost = one.frame > back && one.off > 1.5 * all[back].off && one.off / all[back].off
  if (known) {
    const before = all[known - 1].sent
    for (const one of all) one.again = one.frame >= known && one.sent - before
  }
  return all
}
