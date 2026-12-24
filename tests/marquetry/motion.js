// What a visitor sees while moving, for tests/marquetry/motion.mjs. Every frame is held
// against the same view drawn by three.js alone.
import * as T from 'three'
import { ground, house, look, valley } from '/examples/marquetry/valley.ts'
import { stage } from '/examples/marquetry/stage.ts'
import { cutShape } from '/src/marquetry/shape.ts'

export const wide = 480,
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
function fair() {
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

/** Where two pictures differ by more than a finger's breadth of an edge. */
function judge(a, b, last) {
  const off = new Uint8Array(wide * high)
  for (let i = 0; i < off.length; i++)
    off[i] = +[0, 1, 2].some((k) => Math.abs(a[4 * i + k] - b[4 * i + k]) > 32)
  // Only what is at least three dots across.
  const thick = new Uint8Array(off.length)
  let sum = 0
  for (let y = 1; y < high - 1; y++)
    for (let x = 1; x < wide - 1; x++) {
      let all = 1
      for (let j = -1; j <= 1 && all; j++)
        for (let i = -1; i <= 1; i++) all &= off[(y + j) * wide + x + i]
      thick[y * wide + x] = all
      sum += all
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
  return { thick: sum, largest, at, flips }
}

const smooth = (t) => T.MathUtils.smoothstep(t, 0, 1)
// x, z, yaw, metres above the ground and pitch in every frame. `ready` is where it rests before.
export const paths = {
  'close to a trunk': {
    frames: 110,
    at(k) {
      const a = 0.42 * 6 // the third tree of the first kind
      const [x, z] = [8 * Math.cos(a), 8 * Math.sin(a)]
      const away = 9 - 7.6 * smooth(k / 70),
        turn = a + 2.4 + 0.012 * k
      return [x + away * Math.cos(turn), z + away * Math.sin(turn), Math.PI / 2 - turn, 1.7, 0.12]
    },
  },
  'a turn high up': {
    frames: 90,
    at: (k) => [0, 25, 0.2 + Math.PI * smooth((k - 5) / 20), 24, -0.3],
  },
}

export async function run(name, { seed = 1, late = [4, 60], rest = true, only } = {}) {
  const path = paths[name]
  const files = line(seed, late)
  const open = async (plain) => {
    const world = fair()
    const shown = await stage(document.createElement('canvas'), world, {
      plain,
      show: false,
      cut: async (job) => {
        const made = await cutShape(job)
        return made && { ...made, source: files.source(made.body) }
      },
    })
    shown.size(wide, high)
    look(world.camera, ...path.at(0))
    return { ...shown, world }
  }
  const [now, then] = [await open(false), await open(true)]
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
  if (rest)
    for (let k = 0, still = 0; k < 600 && still < 6; k++) {
      if (k % 8 === 0) now.renderer.shadowMap.needsUpdate = true
      now.draw()
      await turn()
      still = k > 24 && !joined.store().waits() ? still + 1 : 0
    }
  const last = [],
    frames = []
  for (let k = 0; k <= path.frames; k++) {
    look(now.world.camera, ...path.at(k))
    look(then.world.camera, ...path.at(k))
    now.renderer.shadowMap.needsUpdate ||= k % 6 === 0
    now.draw()
    const a = await now.read()
    await turn()
    then.draw()
    const b = await then.read()
    const { rough, seen, missed, short } = joined.told()
    const told = {
      frame: k,
      ...judge(a, b, last),
      rough,
      seen,
      missed,
      short,
      waits: joined.store().waits(),
    }
    if (only?.includes(k)) told.pictures = [Array.from(a), Array.from(b)]
    frames.push(told)
  }
  return frames
}
