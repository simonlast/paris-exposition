import { setSmoothNormals } from './geometry/mold.ts'
import { pomoneHedge, pomoneBorder, pomonePots, pomoneReturn, soilDepth } from './pomoneSeats.ts'
import { staticBatches } from './renderer/staticBatches.ts'
import * as T from 'three'
import { packNormals } from './geometry/packing.ts'
import { pomoneSteps } from './model.ts'
import { floorAt, galerie, walk } from './galerie/layout.ts'

const { x, first, pitch, wall, ceiling } = galerie
const { width, center, north, south } = pomoneSteps

function ornament(pos: number[], colors: number[], idx: number[]) {
  const g = new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  setSmoothNormals(g)
  packNormals(g)
  return g
}


// A45587S resolves the colour and size of the flower heads.
// Four curved lobes approximate each open bloom. Species remain unknown.
function corolla() {
  const bud = new T.BufferGeometry()
  const points = [0, 0, 0],
    faces: number[] = [],
    tones = [0.68, 0.41, 0.075]
  function ring(a: number, r: number, y: number, tone: number) {
    points.push(r * Math.sin(a), y, r * Math.cos(a))
    tones.push(tone, tone, tone)
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      k = i * 4 + 1,
      j = i === 3 ? 1 : k + 4
    ring(a - Math.PI / 4, 0.37, 0.06, 0.68)
    ring(a - 0.45, 1.12, 0.42, 1)
    ring(a, 1.36, 0.22, 0.94)
    ring(a + 0.45, 1.12, 0.48, 1)
    faces.push(0, k, j, k, k + 1, k + 2, k, k + 2, j, j, k + 2, k + 3)
  }
  bud.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  bud.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  bud.setIndex(faces)
  setSmoothNormals(bud)
  return bud
}

// A47152S and A47153S support broken salmon clusters. The petal count
// and shape are inferred. The central cup meets the end of each stalk.
// Neighbouring lobes overlap in plan, with one edge curled higher.
function tubBlossom() {
  const points = [0, 0, 0],
    tones = [0.65, 0.41, 0.088],
    index: number[] = []
  const step = (2 * Math.PI) / 5
  function add(a: number, r: number, lift: number, tone: number) {
    points.push(r * Math.sin(a), lift, r * Math.cos(a))
    tones.push(tone, tone, tone)
    return points.length / 3 - 1
  }
  for (let i = 0; i < 5; i++) add(step * (i - 0.5), 0.225, -0.055, 0.61)
  // A low pollen disk models a centre without inventing individual stamens.
  const crown = add(0, 0, 0.149, 0.91)
  tones.splice(-3, 3, 1.18, 1.09, 0.35)
  for (let i = 0; i < 5; i++) {
    const a = i * step,
      reach = 1.138 + 0.066 * Math.sin(1.96 * i),
      curl = 0.185 * Math.cos(1.87 * i)
    const edge = [
      i + 1,
      add(a - 0.685, 0.809, 0.344, 0.87),
      add(a - 0.38, reach * 0.994, 0.465 + curl, 0.98),
      add(a - 0.05, reach * 1.079, 0.27 + curl, 0.96),
      add(a + 0.341, reach * 0.985, 0.421 + curl, 1.09),
      add(a + 0.693, 0.816, 0.571, 1),
      ((i + 1) % 5) + 1,
    ]
    index.push(crown, edge[0], edge.at(-1)!, 0, edge.at(-1)!, edge[0])
    const [root, l, a1, centre, a2, r, foot] = edge
    index.push(root, l, a1, root, a1, centre, root, centre, foot, foot, centre, a2, foot, a2, r)
  }
  return ornament(points, tones, index)
}

// A45587S is a close June view. The three urns carry loose sprays of
// dark leaves and small pale flower heads. Slight trails over the rims
// are most legible against the largest vessel.
export function gardenFinish(
  scene: T.Scene,
  atlas: T.Texture,
  stucco: T.MeshStandardMaterial,
) {
  terraceLight(scene, stucco)
  const spray = new T.PlaneGeometry()
  const uv = spray.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.006 + 0.485 * uv.getX(i), 0.009 + 0.481 * uv.getY(i))
  const mat = new T.MeshStandardMaterial({
    map: atlas,
    alphaTest: 0.39,
    roughness: 0.83,
    side: T.DoubleSide,
  })
  const material = new T.MeshStandardMaterial({ roughness: 0.74 })
  // Preserve the mean projected width (perimeter / pi) of the old
  // four-sided stalk with one fewer side on every garden stem.
  const radius = (4 * Math.SQRT2) / (3 * Math.sqrt(3))
  const stalk = new T.CylinderGeometry(0.7 * radius, radius, 1, 3, 1, true)
  const bud = corolla()
  const bloom = tubBlossom()
  const petals = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: T.DoubleSide })
  const batches = new Map<T.BufferGeometry, { m: T.Matrix4[]; c: number[] }>()
  const q = new T.Object3D()
  const color = new T.Color()
  const up = new T.Vector3(0, 1, 0)
  function add(g: T.BufferGeometry, c: number) {
    if (!batches.has(g)) batches.set(g, { m: [], c: [] })
    q.updateMatrix()
    const b = batches.get(g)!
    b.m.push(q.matrix.clone())
    b.c.push(c)
  }
  // Centre of the five opaque texels at the foot of the scanned stem.
  // Use the actual card transform so lean and roll cannot unseat the plant.
  const foot = new T.Vector3((257.5 / 1024 - 0.006) / 0.485 - 0.5, (17 / 1024 - 0.009) / 0.481 - 0.5, 0)
  const offset = new T.Vector3()
  function leaves(
    x: number,
    y: number,
    z: number,
    r: number,
    a: number,
    slope: number,
    shade: number,
    anchor: 'stem' | 'centre' = 'centre',
  ) {
    q.position.set(x, y, z)
    q.rotation.set(slope, a, 0.28 * Math.sin(a * 7), 'YXZ')
    q.scale.set(r, r * 0.92, 1)
    if (anchor === 'stem')
      q.position.sub(offset.copy(foot).multiply(q.scale).applyQuaternion(q.quaternion))
    add(spray, color.setRGB(shade * 1.25, shade, shade * 0.87).getHex())
  }
  function stem(from: T.Vector3, to: T.Vector3, r: number, tint = 0x5b6334) {
    q.position.lerpVectors(from, to, 0.5)
    q.scale.set(r, from.distanceTo(to), r)
    q.quaternion.setFromUnitVectors(up, new T.Vector3().subVectors(to, from).normalize())
    add(stalk, tint)
  }
  function flower(p: T.Vector3, w: number, a: number, tint: number) {
    q.position.copy(p)
    q.rotation.set(0.59 + 0.46 * Math.sin(3 * a), a, 0.39 * Math.cos(a), 'YXZ')
    q.scale.setScalar(w)
    add(bud, tint)
  }
  for (const z of [129.06, 133.23, 139.3]) {
    const base = new T.Vector3(44.645, 1.863, z)
    for (let j = 0; j < 26; j++) {
      const a = j * 2.4 + z,
        over = j > 17,
        r = over ? 0.266 : 0.061 + j * 0.008,
        h = over ? 0.173 : 0.462 - j * 0.014 + 0.072 * Math.cos(a * 3) + 0.038 * Math.sin(a + z),
        end = base.clone().add(new T.Vector3(r * Math.cos(a), h, r * Math.sin(a)))
      stem(base, end, 0.004)
      const tip = end
        .clone()
        .add(new T.Vector3(0.108 * Math.cos(a), over ? -0.059 : 0.089, 0.109 * Math.sin(a)))
      stem(end, tip, 0.0031)
      leaves(end.x, end.y - 0.049, end.z, 0.196, a, over ? 1.113 : 0.33, 0.406)
      leaves(tip.x, tip.y - 0.063, tip.z, 0.163, a + 1.79, 0.61, 0.685)
      if (over && Math.sin(a + z * 0.14) > -0.31) {
        const droop = tip
          .clone()
          .add(new T.Vector3(0.075 * Math.cos(a), -0.114 - 0.089 * Math.sin(3 * a), 0.075 * Math.sin(a)))
        stem(tip, droop, 0.0029)
        leaves(droop.x, droop.y + 0.038, droop.z, 0.139, a + 0.31, 0.104, 0.545)
      }
      if (j < 12 || j === 15) {
        flower(tip, 0.025, a, 0xf2e3c3)
        flower(end, 0.019, a + 0.57, 0xe0d7b7)
      }
    }
  }
  // Bare grass nearest the paving. Darker bedding and a thin pale
  // flowering strip follow the upper contour of each planted bank.
  for (const side of [-1, 1]) {
    const start = center + side * (width / 2 + 0.236),
      end = (side < 0 ? north : south) - side * 0.119
    const n = Math.ceil(Math.abs(end - start) / 0.109)
    for (let j = 0; j < n; j++) {
      const z = start + ((end - start) * (j + 0.5)) / n,
        t = j * 2.399 + side
      for (let k = 0; k < 8; k++) {
        const x = 43.112 + 0.154 * k + 0.034 * Math.sin(t * 8 + k),
          y = 0.273 + 0.418 * (x - 43.69) + 0.17,
          a = t + k * 1.61
        for (let l = 0; l < 3; l++)
          leaves(
            x + 0.051 * Math.cos(a + l),
            y + 0.04 * Math.sin(t * 2.7 + l) + 0.021,
            z + 0.052 * Math.cos(a + l * 7),
            k > 4 ? 0.337 : 0.258,
            a + l * 1.833,
            1.05 + 0.32 * Math.cos(t + k),
            k >= 6 ? 0.23 : 0.58,
          )
        if (k === 5 || k === 7) {
          const top = new T.Vector3(x, y + 0.119 + 0.034 * Math.sin(a * 3.47), z)
          stem(new T.Vector3(x, y - 0.011, z), top, 0.002)
          flower(top, 0.026, a, k === 5 ? 0x998fa2 : 0x872c1e)
          if (k === 5 || j % 2 === 0) {
            const tip = top.clone().add(new T.Vector3(0.046 * Math.sin(a), 0.032, 0.046 * Math.cos(a)))
            stem(top, tip, 0.0016)
            flower(tip, 0.019, a + 1.1, k === 5 ? 0xa69bbb : 0x712920)
          }
        }
      }
    }
  }
  // Behind both folding chairs in the October front views. The
  // clipped row rises to the upper edge of the dark salon plinth.
  for (let i = 0; i < 17; i++) {
    const a = i * 2.399,
      u = -1.312 + i * 0.137,
      v = 0.201 * Math.cos(a),
      x = pomoneReturn.x - (u + v) / Math.SQRT2,
      z = pomoneReturn.z + (u - v) / Math.SQRT2,
      height = 1.21 + 0.076 * Math.sin(a) + 0.047 * Math.cos(2.53 * a)
    const root = new T.Vector3(x, 0.343, z)
    const tip = new T.Vector3(x + 0.082 * Math.sin(a), height, z + 0.079 * Math.cos(a))
    stem(root, tip, 0.009)
    for (let j = 0; j <= 6; j++) {
      const p = root.clone().lerp(tip, 0.025 + 0.975 * (j / 6) ** 1.24)
      leaves(
        p.x,
        p.y,
        p.z,
        0.613 + 0.095 * Math.cos(a + j),
        a + j * 2.399,
        j % 2 ? 0.73 : 0.21,
        0.345 + 0.108 * Math.sin(a + j),
        'stem',
      )
    }
  }
  for (let i = 0; i < 6; i++) {
    const d = 0.534 + i * 0.194
    const x = pomoneReturn.x + (1.278 - d) / Math.SQRT2
    const z = pomoneReturn.z - (1.278 + d) / Math.SQRT2
    const top = new T.Vector3(x, 0.7 - i * 0.052, z)
    stem(new T.Vector3(x, 0.344, z), top, 0.007)
    for (let j = 0; j < 4; j++)
      leaves(x, 0.355 + ((top.y - 0.355) * j) / 3, z, 0.59, 2.399 * i + j * 1.4, j * 0.23, 0.317, 'stem')
  }
  // Left in A47152S. Two offset rows of shoots share the clipped
  // silhouette. Anchor the opaque stem texel to the actual stalk.
  for (let i = 0; i < 32; i++) {
    const a = 2.399 * i
    const u = ((i - 15.5) / 32) * (pomoneHedge.length - 0.3) + 0.051 * Math.sin(2.4 * a)
    const v = (i % 2 ? -1 : 1) * (0.166 + 0.069 * Math.cos(1.51 * a))
    const root = new T.Vector3(
      pomoneHedge.x - (u + v) / Math.SQRT2,
      pomoneHedge.rim - soilDepth - 0.003,
      pomoneHedge.z + (u - v) / Math.SQRT2,
    )
    const tip = new T.Vector3(
      root.x + 0.076 * Math.sin(a),
      1.147 + 0.023 * Math.sin(a * 3.1),
      root.z + 0.06 * Math.cos(a),
    )
    stem(root, tip, 0.011, 0x51452f)
    // Low, spreading boughs and a turned tip conceal the bare stem.
    for (const [j, height] of [0.425, 0.025, 0.115, 0.32, 0.665, 0.91, 1].entries()) {
      const p = root.clone().lerp(tip, height)
      const t =
        j === 0
          ? ((v > 0 ? -3 : 1) * Math.PI) / 4 + 0.16 * Math.sin(a)
          : a + j * 2.107 + 0.37 * Math.cos(a * 2)
      const size = j < 2 || j === 6 ? 0.65 : 0.746 + 0.045 * Math.cos(t * 1.78)
      const lean = j === 0 ? 2.17 : j < 3 ? 0.92 + 0.15 * Math.sin(t) : j % 2 ? 0.62 : 0.21
      leaves(p.x, p.y, p.z, size, t, lean, 0.31 + 0.105 * Math.sin(t * 2.57) + 0.015 * j, 'stem')
    }
  }
  // The bed nearest the low chairs has a tall uneven back row
  // and a much lower strip of pale and dark flower heads at the front.
  for (let i = 0; i < 53; i++) {
    const t = 2.399 * i,
      x = 37.36 + i * 0.111
    for (let j = 0; j < 5; j++) {
      const a = t + j * 1.257,
        dx = x + 0.096 * Math.cos(a),
        z = 128.02 + 0.266 * Math.sin(a),
        height = 1.19 + 0.157 * Math.sin(t * 3.41) + 0.086 * Math.cos(a) + 0.098 * Math.sin(t * 0.39)
      leaves(dx, height - 0.367, z, 0.742, a, 0.22, 0.484)
      leaves(dx, height - 0.124, z, 0.594, a + 0.721, 0.834, 0.703)
    }
    for (let j = 0; j < 3; j++) {
      const z = 128.84 + j * 0.157,
        y = 0.537 + 0.14 * Math.sin(t * 3 + j) + 0.063 * Math.cos(t * 0.34),
        a = t + j * 1.731
      leaves(x, y - 0.147, z, 0.428, a, 0.856, 0.655)
      const p = new T.Vector3(x, y, z)
      stem(new T.Vector3(x, 0.29, z), p, 0.003)
      flower(p, 0.034, a, (i + j) % 4 === 0 ? 0x984335 : (i + j) % 3 === 0 ? 0xd0b699 : 0xf5dfbf)
    }
  }
  // Low rough planting to the left of the apron in the June plate.
  for (let j = 0; j < 67; j++) {
    const z = 129.54 + 0.149 * j,
      t = 2.399 * j
    for (let i = 0; i < 7; i++) {
      const a = t + i * 1.23
      leaves(
        35.41 + i * 0.204 + 0.069 * Math.cos(a),
        0.123 + 0.062 * Math.sin(t * 3.237 + i),
        z + 0.051 * Math.sin(a),
        0.423 + 0.084 * Math.sin(a * 2.39),
        a,
        0.53,
        0.427,
      )
    }
  }
  // Scatter short tufts on the turf beside the single chair. Use
  // a separate seed to keep the street layout independent.
  let seed = 45587
  function scatter() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 1280; i++) {
    const f = scatter(),
      a = 2 * Math.PI * scatter(),
      x = 36.87 + (0.62 + 0.57 * f) * scatter()
    leaves(
      x,
      0.023,
      129.53 + 9.42 * f,
      0.11 + 0.078 * scatter(),
      a,
      1.13 + 0.31 * scatter(),
      0.54 + 0.58 * scatter(),
    )
  }
  // Orient each cup along the stem and partly toward the clear side.
  // Roll and cup height vary independently of the diameter.
  const tubLight = new T.Vector3(-0.67, 0.53, -0.52)
  const borderLight = new T.Vector3(-0.55, 0.63, -0.55)
  const tubTints = [0xc4715c, 0xd09677, 0xa85847]
  const borderTints = [0xc99178, 0xb66046, 0xe5c396, 0xac5c52, 0xb58f69]
  const axis = new T.Vector3()
  function openCup(
    fork: T.Vector3,
    tip: T.Vector3,
    light: T.Vector3,
    lean: number,
    a: number,
    size: number,
    tint: number,
  ) {
    axis.subVectors(tip, fork).normalize().lerp(light, lean).normalize()
    q.position.copy(tip)
    q.quaternion.setFromUnitVectors(up, axis)
    q.rotateY(a * 2.57)
    q.scale.set(size, size * (0.97 + 0.33 * Math.sin(a * 3.8)), size * (1 + 0.077 * Math.cos(a)))
    add(bloom, tint)
  }
  // Front tubs. A47152S and A47153S agree on a sparse far cluster
  // and a broader near spray in three parts. Depth, species and head
  // counts are estimates. Work across each front edge and out toward it.
  for (const [pot, p] of pomonePots.entries()) {
    const soil = p.rim - soilDepth
    // Vary the inclination independently of the radial spread, or
    // an entire sector of foliage disappears edge-on as you pass.
    for (let i = 0; i < 72; i++) {
      const a = i * 2.399 + pot,
        r = 0.068 + 0.329 * Math.sqrt(i / 72),
        direction = a * 1.72,
        slope = 0.63 + 0.36 * Math.sin(a * 1.73),
        size = 0.343 + 0.065 * Math.sin(3 * a)
      leaves(
        p.x + r * Math.cos(a),
        soil - 0.008,
        p.z + r * Math.sin(a),
        size,
        direction,
        slope,
        0.41 + 0.08 * Math.cos(2 * a),
        'stem',
      )
    }
    const point = (s: number, d: number, h: number) =>
      new T.Vector3(p.x - (s + d) * Math.SQRT1_2, soil + h, p.z + (s - d) * Math.SQRT1_2)
    function cluster(s: number, d: number, h: number, n: number, phase: number) {
      const fork = point(s * 0.87, d - 0.046, h - 0.132)
      stem(point(s * 0.78, d - 0.062, -0.008), fork, 0.0048)
      leaves(fork.x, fork.y, fork.z, 0.165, phase, 0.98, 0.41, 'stem')
      for (let j = 0; j < n; j++) {
        const a = phase + j * 2.4
        const r = Math.sqrt(j + 0.3)
        const tip = point(
          s + 0.049 * r * Math.cos(a),
          d + 0.044 * r * Math.sin(a),
          h + 0.032 * r * Math.cos(a + 0.84),
        )
        stem(fork, tip, 0.0029)
        const leaf = fork.clone().lerp(tip, 0.35)
        leaves(leaf.x, leaf.y, leaf.z, 0.121, a, 1.13, 0.56, 'stem')
        const size = (n > 3 ? 0.03 : 0.026) + 0.004 * Math.cos(a * 3)
        openCup(fork, tip, tubLight, 0.45 + 0.18 * Math.sin(a), a, size, tubTints[j % 3])
      }
    }
    if (pot === 0) {
      cluster(-0.11, 0.15, 0.43, 3, 1.3)
      cluster(0.1, 0.19, 0.415, 1, 3.7)
    } else {
      cluster(-0.235, 0.23, 0.47, 6, 0.6)
      cluster(0.114, 0.28, 0.455, 3, 2.8)
      cluster(0.255, 0.14, 0.51, 3, 4.4)
    }
  }
  // A47152S and A47153S. A higher tuft rises to the left behind
  // the chair backs. Infer the smaller shoots between the two crests.
  const b = pomoneBorder
  const point = (s: number, v: number, h: number) =>
    new T.Vector3(b.x - (s + v) * Math.SQRT1_2, b.rim + h, b.z + (s - v) * Math.SQRT1_2)
  for (let i = 0; i < 15; i++) {
    const a = i * 2.39
    const u = 0.102 * (i - 7),
      v = 0.111 * Math.sin(a + 0.47)
    const h =
      0.34 +
      0.298 * Math.exp(-((i - 2) ** 2) / 11) +
      0.117 * Math.exp(-((i - 9) ** 2) / 6) +
      0.069 * Math.cos(a)
    const base = point(u, v, -0.013)
    const fork = point(u + 0.012 * Math.cos(a), v * 1.13, h - 0.118)
    stem(base, fork, 0.006)
    for (let j = 0; j < 14; j++) {
      const az = j * 2.4 + a,
        p = point(u + 0.054 * Math.sin(az), v + 0.059 * Math.cos(az), -0.013)
      leaves(
        p.x,
        p.y,
        p.z,
        h * (0.71 + scatter() * 0.27),
        az,
        0.3 + 0.68 * scatter(),
        0.4 + 0.27 * scatter(),
        'stem',
      )
    }
    for (let j = 0; j < 5; j++) {
      const az = j * 2.4 + a + 5,
        r = 0.036 * Math.sqrt(0.34 + j),
        tip = point(u + r * Math.cos(az), v * 1.21 + r * Math.sin(az), h + 0.035 * Math.cos(az * 3))
      stem(fork, tip, 0.0027)
      const p = fork.clone().lerp(tip, 0.21)
      leaves(p.x, p.y, p.z, 0.116, az, 0.84 + 0.5 * scatter(), 0.54, 'stem')
      openCup(fork, tip, borderLight, 0.25, az, 0.021 + 0.007 * scatter(), borderTints[(i + j) % 5])
    }
  }
  const cull = staticBatches()
  for (const [g, list] of batches) {
    const mesh = new T.InstancedMesh(
      g,
      g === spray ? mat : g === bud || g === bloom ? petals : material,
      list.m.length,
    )
    for (let i = 0; i < list.m.length; i++) {
      mesh.setMatrixAt(i, list.m[i])
      mesh.setColorAt(i, color.setHex(list.c[i]))
    }
    cull(mesh)
    mesh.name = g === bloom ? 'Pomone · tub flowers' : 'Garden'
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    mesh.castShadow = g !== bud && g !== bloom
    scene.add(mesh)
  }
}
// Isotropic skylight at a horizontal receiver under a long canopy.
// Integrating the cosine-weighted directions to the exposed half-plane
// gives (1 - u/sqrt(u²+h²))/2. Nearby piers reduce the sky view a
// little more. Direct sun and its directional shadow remain separate.
function terraceLight(scene: T.Scene, stucco: T.MeshStandardMaterial) {
  const { foot, tread, count, terrace, back } = pomoneSteps
  const landing = foot + tread * count
  const pavement = stucco.clone(),
    coat = stucco.onBeforeCompile.bind(stucco)
  pavement.customProgramCacheKey = () => 'pomone-terrace'
  pavement.onBeforeCompile = (s, r) => {
    coat(s, r)
    s.vertexShader =
      'varying vec3 terracePoint;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
   terracePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>
  `,
      )
    s.fragmentShader =
      'varying vec3 terracePoint;\n' +
      s.fragmentShader.replace(
        '#include <aomap_fragment>',
        `
   #include <aomap_fragment>
   float u=terracePoint.x-float(${back});
   float clear=.5-.5*u*inversesqrt(u*u+${ceiling ** 2});
   vec2 delta=vec2(terracePoint.x-float(${x}),mod(terracePoint.z-float(${first})+${pitch / 2},${pitch})-${pitch / 2})/1.3;
   float pier=.44*.16/(dot(delta,delta)+.16);
   float wall=float(${wall})-terracePoint.x;
   float gallery=.5+.5*wall*inversesqrt(wall*wall+${ceiling ** 2});
   float post=min(min(abs(terracePoint.z-129.06),abs(terracePoint.z-133.23)),abs(terracePoint.z-139.3));
   vec2 urn=vec2(terracePoint.x-44.645,post);
   float clay=.41*.26/(dot(urn,urn)+.26);
   float approach=max(0.,42.92-terracePoint.x);
   float bed=max(0.,terracePoint.z-129.41);
   float edge=.5+.5*approach*inversesqrt(approach*approach+.133);
   float shade=clear*(1.-pier)*gallery*(1.-clay);
   if(terracePoint.y<.02)shade*=edge*(.61+.39*bed*inversesqrt(bed*bed+.86));
   reflectedLight.indirectDiffuse*=shade;
   reflectedLight.indirectSpecular*=shade;
  `,
      )
  }
  const floor = new T.InstancedMesh(new T.BoxGeometry(), pavement, 4)
  function slab(i: number, a: number, b: number, z: number, span: number, h = terrace) {
    floor.setMatrixAt(i, new T.Matrix4().makeScale(b - a, h, span).setPosition((a + b) / 2, h / 2, z))
    floor.setColorAt(i, new T.Color(0xd3c7b3))
  }
  slab(0, landing, x, (north + south) / 2, south - north)
  // Under the gallery's mosaic, and under the start of the walk to the south.
  const toe = first - galerie.end
  slab(1, x, wall, (toe + walk.south) / 2, walk.south - toe, floorAt(first) - 0.002)
  slab(3, x, wall, (walk.south + galerie.last) / 2 + 0.45, galerie.last - walk.south + 0.9, floorAt(walk.south) - 0.004)
  // Pale apron between the grass and stairs. Its extent on the
  // camera side is estimated where the plate cuts it off.
  const apron = new T.Matrix4().set(
    6.04,
    0,
    0,
    39.99,
    0,
    0.025,
    0,
    -0.0045,
    0,
    0,
    11.56,
    135.114,
    0,
    0,
    0,
    1,
  )
  floor.setMatrixAt(2, apron)
  floor.setColorAt(2, new T.Color(0xc9beac))
  floor.userData.customFinish = true
  // This receiver is flush with the bank. Adding it to the distant
  // shadow map too produced self-shadow bands on the upper surface.
  floor.receiveShadow = true
  scene.add(floor)
}
