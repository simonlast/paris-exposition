import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// A made-up valley with everything that a scene can hold: rolling ground, houses of
// fine stone, dense planting, glass, a mill that turns and a crowd that walks. It is
// the same on every visit, so that two ways of drawing it can be compared.

export type Size = {
  /** Trees, and a share of everything else that grows. */
  trees?: number
  grass?: number
  houses?: number
  walkers?: number
}

/** The same numbers in the same order every time. */
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}
const up = new T.Vector3(0, 1, 0)

/** The ground: a flat green in the middle, hills around it. */
export function ground(x: number, z: number) {
  const away = Math.hypot(x, z)
  const hills = T.MathUtils.smoothstep(away, 28, 110)
  return (
    hills *
      (7 + 6 * Math.sin(x * 0.045 + 1) * Math.cos(z * 0.038) + 2.4 * Math.sin(x * 0.13 + z * 0.09)) +
    0.12 * Math.sin(x * 0.7) * Math.cos(z * 0.6)
  )
}
function land() {
  const g = new T.PlaneGeometry(240, 240, 260, 260).rotateX(-Math.PI / 2)
  const p = g.attributes.position as T.BufferAttribute
  const colours = new Float32Array(3 * p.count)
  const grass = new T.Color(0x5d7a3a),
    earth = new T.Color(0x8c7a58),
    c = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    p.setY(i, ground(x, z))
    const path = 1 - T.MathUtils.smoothstep(Math.abs(x - 5 * Math.sin(z * 0.06)), 1.4, 2.6)
    c.copy(grass)
      .lerp(earth, Math.max(path, 0.35 * (0.5 + 0.5 * Math.sin(x * 0.31) * Math.sin(z * 0.27))))
      .toArray(colours, 3 * i)
  }
  g.setAttribute('color', new T.BufferAttribute(colours, 3))
  g.computeVertexNormals()
  return g
}

/** A wall of single stones, each a little out of line. */
function stones(width: number, height: number, roll: () => number) {
  const parts: T.BufferGeometry[] = []
  const course = 0.32
  for (let row = 0; row * course < height - 0.01; row++)
    for (let x = row % 2 ? -0.3 : 0; x < width - 0.01; x += 0.6) {
      const from = Math.max(0, x),
        to = Math.min(width, x + 0.6)
      if (to - from < 0.05) continue
      const stone = new T.BoxGeometry(to - from - 0.02, course - 0.02, 0.26, 3, 2, 1)
      const p = stone.attributes.position as T.BufferAttribute
      for (let i = 0; i < p.count; i++)
        if (p.getZ(i) > 0)
          p.setZ(i, 0.13 + 0.035 * Math.sin(p.getX(i) * 9 + row) + 0.012 * Math.cos(13 * x + i))
      stone.translate((from + to) / 2 - width / 2, (row + 0.5) * course, 0.02 * roll())
      parts.push(stone)
    }
  const wall = mergeGeometries(parts)
  wall.computeVertexNormals()
  return wall
}
/** Curved tiles in rows on one slope, a metre from the eaves for each row of three. */
function tiles(width: number, slope: number, roll: () => number) {
  const parts: T.BufferGeometry[] = []
  for (let row = 0; row * 0.3 < slope; row++)
    for (let x = 0; x < width; x += 0.24) {
      const tile = new T.CylinderGeometry(0.13, 0.13, 0.36, 7, 1, true, -Math.PI / 2, Math.PI)
      tile
        .rotateY(Math.PI / 2)
        .rotateZ(Math.PI / 2)
        .rotateY(Math.PI / 2)
      tile.rotateX(0.06 + 0.03 * roll())
      parts.push(tile.translate(x - width / 2 + 0.12, 0, row * 0.3 + 0.15))
    }
  return mergeGeometries(parts)
}

type Finishes = ReturnType<typeof finishes>
function finishes() {
  const plain = (color: number, roughness = 0.9, more = {}) =>
    new T.MeshStandardMaterial({ color, roughness, ...more })
  return {
    land: plain(0xffffff, 1, { vertexColors: true }),
    stone: plain(0xc9b48f),
    tile: plain(0xa8553a, 0.8, { side: T.DoubleSide }),
    wood: plain(0x6a4a30),
    cloth: plain(0xe8dfc8, 0.9, { side: T.DoubleSide }),
    leaf: plain(0x58803a, 0.75, { side: T.DoubleSide }),
    blade: plain(0x7a9a48, 0.85, { side: T.DoubleSide }),
    figure: plain(0xffffff, 0.8),
    glass: new T.MeshPhysicalMaterial({
      color: 0xbfd8e0,
      roughness: 0.05,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  }
}
function add(to: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(g, m)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = !m.transparent
  to.add(mesh)
  return mesh
}

/** A house of its own stones. Ready to be put in a scene, now or later. */
export function house(all: Finishes, seed: number) {
  const roll = dice(seed)
  const root = new T.Group()
  const wide = 5 + 2 * roll(),
    deep = 4 + roll(),
    high = 2.88
  const long = stones(wide, high, roll),
    short = stones(deep, high, roll)
  for (const [g, z, turn] of [
    [long, deep / 2, 0],
    [long, -deep / 2, Math.PI],
  ] as const)
    add(root, g, all.stone, 0, 0, z).rotation.y = turn
  for (const side of [1, -1])
    add(root, short, all.stone, (side * wide) / 2, 0, 0).rotation.y = (side * Math.PI) / 2
  const slope = Math.hypot(deep / 2 + 0.4, 1.9)
  const roof = tiles(wide + 0.6, slope, roll)
  for (const side of [1, -1]) {
    const half = add(root, roof, all.tile, 0, high + 1.9, 0)
    half.rotation.set(Math.atan2(1.9, deep / 2 + 0.4), side > 0 ? 0 : Math.PI, 0, 'YXZ')
  }
  const gable = new T.ExtrudeGeometry(
    new T.Shape([new T.Vector2(-deep / 2, 0), new T.Vector2(deep / 2, 0), new T.Vector2(0, 1.8)]),
    { depth: 0.2, bevelEnabled: false },
  )
  for (const side of [1, -1])
    add(root, gable, all.wood, side * (wide / 2 - (side > 0 ? 0.1 : -0.1)) - 0.1, high, 0).rotation.y =
      Math.PI / 2
  // A winter garden of glass against the front.
  const frame = [-1, -0.33, 0.33, 1].map((x) =>
    new T.BoxGeometry(0.07, 2.2, 0.07).translate(x * 1.5, 1.1, 0),
  )
  frame.push(new T.BoxGeometry(3.1, 0.07, 0.07).translate(0, 2.2, 0))
  add(root, mergeGeometries(frame), all.wood, 0, 0, deep / 2 + 1.3)
  const panes = [
    new T.PlaneGeometry(3, 2.2).translate(0, 1.1, 1.3),
    new T.PlaneGeometry(3, 1.35).rotateX(-Math.PI / 2 + 0.3).translate(0, 2.4, 0.65),
  ]
  add(root, mergeGeometries(panes), all.glass, 0, 0, deep / 2)
  return root
}

/** A shape that is nearly all leaves, each two triangles, on a few stems. */
function crown(leaves: number, radius: number, size: number, roll: () => number) {
  const place = new Float32Array(12 * leaves),
    index = new Uint32Array(6 * leaves)
  const at = new T.Vector3(),
    along = new T.Vector3(),
    across = new T.Vector3()
  for (let i = 0; i < leaves; i++) {
    // Clumps, with gaps in between where the sky shows.
    const clump = dice(1 + (i % 23))
    at.set(clump() - 0.5, clump() - 0.4, clump() - 0.5)
      .normalize()
      .multiplyScalar(radius * 0.7)
    along.set(roll() - 0.5, roll() - 0.5, roll() - 0.5)
    at.addScaledVector(along, radius * 0.95)
    along.set(roll() - 0.5, roll() - 0.3, roll() - 0.5).normalize()
    across
      .crossVectors(along, up)
      .normalize()
      .multiplyScalar(size * 0.3)
    along.multiplyScalar(size)
    const corner = (k: number, a: number, b: number) =>
      at.toArray(place, 12 * i + 3 * k) &&
      [0, 1, 2].forEach(
        (n) => (place[12 * i + 3 * k + n] += a * along.getComponent(n) + b * across.getComponent(n)),
      )
    corner(0, 0, 0)
    corner(1, 0.5, 1)
    corner(2, 1, 0)
    corner(3, 0.5, -1)
    index.set(
      [0, 1, 2, 0, 2, 3].map((k) => 4 * i + k),
      6 * i,
    )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(place, 3))
  g.setIndex(new T.BufferAttribute(index, 1))
  g.computeVertexNormals()
  g.userData.massed = true
  return g
}
function tuft(blades: number, roll: () => number) {
  const place: number[] = []
  for (let i = 0; i < blades; i++) {
    const a = 6.283 * roll(),
      r = 0.22 * Math.sqrt(roll()),
      h = 0.16 + 0.2 * roll(),
      lean = 0.1 * roll()
    const [x, z, c, s] = [r * Math.cos(a), r * Math.sin(a), Math.cos(2 * a), Math.sin(2 * a)]
    place.push(
      x - 0.008 * c,
      0,
      z - 0.008 * s,
      x + 0.008 * c,
      0,
      z + 0.008 * s,
      x + lean * s,
      h,
      z - lean * c,
    )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(place), 3))
  g.computeVertexNormals()
  g.userData.massed = true
  return g
}
function spread(
  to: T.Object3D,
  g: T.BufferGeometry,
  m: T.Material,
  places: { x: number; y: number; z: number; size: number; turn: number }[],
) {
  if (!places.length) return
  const set = new T.InstancedMesh(g, m, places.length)
  const e = new T.Matrix4(),
    q = new T.Quaternion(),
    p = new T.Vector3(),
    s = new T.Vector3()
  places.forEach(({ x, y, z, size, turn }, i) =>
    set.setMatrixAt(i, e.compose(p.set(x, y, z), q.setFromAxisAngle(up, turn), s.setScalar(size))),
  )
  set.castShadow = set.receiveShadow = true
  set.computeBoundingSphere()
  to.add(set)
}

/** Someone who walks: only a stand-in, a body and a head. */
export function figure() {
  const g = mergeGeometries([
    new T.CapsuleGeometry(0.2, 0.9, 4, 10).translate(0, 0.72, 0),
    new T.SphereGeometry(0.13, 12, 8).translate(0, 1.55, 0),
  ])
  g.computeBoundingSphere()
  return g
}
/** A crowd in one set, which is filled again in every frame. */
export function crowd(m: T.Material, count: number, seed = 7) {
  const set = new T.InstancedMesh(figure(), m, count)
  set.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // How far it may ever reach, since nobody can tell from where it stands now.
  set.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0), 45)
  set.castShadow = set.receiveShadow = true
  const roll = dice(seed)
  const ways = Array.from({ length: count }, () => ({
    r: 5 + 33 * Math.sqrt(roll()),
    a: 6.283 * roll(),
    pace: (roll() < 0.5 ? -1 : 1) * (0.7 + 0.7 * roll()),
  }))
  const c = new T.Color()
  for (let i = 0; i < count; i++) set.setColorAt(i, c.setHSL(roll(), 0.35, 0.3 + 0.3 * roll()))
  const e = new T.Matrix4()
  const step = (seconds: number) => {
    ways.forEach(({ r, a, pace }, i) => {
      const now = a + (pace * seconds) / r
      const x = r * Math.cos(now),
        z = r * Math.sin(now)
      e.makeRotationY(-now).setPosition(x, ground(x, z), z)
      set.setMatrixAt(i, e)
    })
    set.instanceMatrix.needsUpdate = true
  }
  step(0)
  return { set, step }
}

export function valley({ trees = 90, grass = 5000, houses = 5, walkers = 300 }: Size = {}) {
  const all = finishes()
  const scene = new T.Scene()
  scene.background = new T.Color(0x9fc4e0)
  scene.fog = new T.Fog(0x9fc4e0, 60, 260)
  const sun = new T.DirectionalLight(0xfff0d8, 3)
  sun.position.set(40, 60, 25)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 })
  sun.shadow.normalBias = 0.05
  scene.add(sun, new T.HemisphereLight(0xcfe4ff, 0x77704e, 1.1))

  add(scene, land(), all.land).castShadow = false
  const sites = Array.from({ length: houses }, (_, i) => {
    const a = (i / houses) * 6.283 + 0.5
    return { x: 19 * Math.cos(a), z: 19 * Math.sin(a), turn: -a - Math.PI / 2 }
  })
  sites.forEach(({ x, z, turn }, i) => {
    const one = house(all, 100 + i)
    one.position.set(x, ground(x, z), z)
    one.rotation.y = turn + Math.PI
    scene.add(one)
  })

  const roll = dice(3)
  const free = (x: number, z: number, room: number) =>
    sites.every((s) => Math.hypot(s.x - x, s.z - z) > room) && Math.abs(x - 5 * Math.sin(z * 0.06)) > 2.4
  const somewhere = (count: number, from: number, to: number, room: number, least: number) => {
    const places = []
    for (let tries = 0; places.length < count && tries < 20 * count; tries++) {
      const r = Math.sqrt(from ** 2 + (to ** 2 - from ** 2) * roll()),
        a = 6.283 * roll()
      const x = r * Math.cos(a),
        z = r * Math.sin(a)
      if (free(x, z, room))
        places.push({ x, y: ground(x, z), z, size: least + (1 - least) * roll(), turn: 6.283 * roll() })
    }
    return places
  }
  const trunk = new T.CylinderGeometry(0.12, 0.24, 3.4, 12, 6).translate(0, 1.7, 0)
  for (let kind = 0; kind < 3; kind++) {
    const stand = somewhere(Math.round(trees / 3), 27, 90, 7, 0.7)
    spread(scene, trunk, all.wood, stand)
    spread(
      scene,
      crown(2600, 1.9 + 0.3 * kind, 0.24, dice(50 + kind)).translate(0, 4.4, 0),
      all.leaf,
      stand,
    )
  }
  spread(
    scene,
    crown(700, 0.6, 0.11, dice(60)).translate(0, 0.5, 0),
    all.leaf,
    somewhere(3 * trees, 9, 60, 5, 0.6),
  )
  spread(scene, tuft(60, dice(70)), all.blade, somewhere(grass, 4, 40, 4.6, 0.6))

  // A mill, whose sails turn by themselves.
  const mill = new T.Group()
  mill.position.set(-9, ground(-9, -4), -4)
  add(mill, new T.CylinderGeometry(1.3, 2, 7, 40, 30), all.stone, 0, 3.5, 0)
  add(mill, new T.ConeGeometry(1.6, 1.6, 40, 8), all.tile, 0, 7.8, 0)
  const sails = new T.Group()
  sails.position.set(0, 6.4, 1.8)
  const slats = Array.from({ length: 22 }, (_, i) =>
    new T.BoxGeometry(0.9, 0.05, 0.03).translate(0.4, 0.8 + 0.18 * i, 0),
  )
  const arm = mergeGeometries([new T.BoxGeometry(0.12, 5, 0.12).translate(0, 2.4, 0), ...slats])
  for (let i = 0; i < 4; i++) add(sails, arm, all.wood).rotation.z = (i * Math.PI) / 2
  mill.add(sails)
  scene.add(mill)

  const people = walkers ? crowd(all.figure, walkers) : undefined
  if (people) scene.add(people.set)

  const camera = new T.PerspectiveCamera(50, 1.6, 0.1, 400)
  look(camera, 0, 9, 0)
  return {
    scene,
    camera,
    sun,
    finishes: all,
    /** What moves as a whole after the scene is built. */
    people,
    moving: [sails] as T.Object3D[],
    step(seconds: number) {
      sails.rotation.z = 0.6 * seconds
      people?.step(seconds)
      scene.updateMatrixWorld()
    },
  }
}
export type Valley = ReturnType<typeof valley>

/** Stands somewhere on the ground, `rise` metres up, turned by `yaw`. */
export function look(
  camera: T.PerspectiveCamera,
  x: number,
  z: number,
  yaw: number,
  rise = 1.7,
  pitch = 0,
) {
  camera.position.set(x, ground(x, z) + rise, z)
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
}
