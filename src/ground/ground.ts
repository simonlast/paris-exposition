import { packNormals } from '../geometry/packing.ts'
import { setSmoothNormals } from '../geometry/mold.ts'
import { staticBatches } from '../renderer/staticBatches.ts'
import { drift, station } from '../archive/surveys/bridgeSurvey.ts'
import { clipGroundRows } from '../renderer/groundRows.ts'
import * as T from 'three'
import { border } from './border.ts'
import { looseGround } from './loose.ts'
import { centralAt, galleryAt, oldWalk, sideCenterAt, walkFall } from '../world/model.ts'
import portals from '../places/bridge/shops/portals.json' with { type: 'json' }
import type { Finishes } from '../kit/streetMaterials'

// Preserve the passage silhouette and crossfall in reflections, without
// resubmitting every small change in slope to all four secondary views.
export const closeGround = 6,
  reflectedGround = 7
type Deck = (x: number, z: number) => number
const kerbX = 6.431,
  width = 0.248
export const front = kerbX - width / 2

// The crossfall ends in a shallow channel along each stone edge. Keep the
// storefront datum fixed and taper irregularities at the two abutments.
export function groundLevel(x: number, z: number, footway: boolean) {
  const a = Math.abs(x),
    b = Math.abs(z)
  const wave =
    0.0024 * Math.sin(2.4 * x + z) * Math.cos(2.7 * z - 0.31 * x) +
    0.0019 * Math.cos(4.7 * x - 2.3 * z) +
    0.0017 * Math.sin(13.7 * x + 7.82 * z) * Math.cos(2.03 * x - 2.33 * z)
  const relief = wave * T.MathUtils.smoothstep(70 - b, 0, 2)
  if (footway) return 0.174 + relief - 0.004 * (1 - T.MathUtils.smoothstep(a, 6.55, 8.2))
  const channel = 1 - T.MathUtils.smoothstep(Math.abs(a - front), 0.02, 0.32)
  // The crown runs out to the ground of the banks, 3 cm high, without a step.
  const ramp = T.MathUtils.smoothstep(70 - b, 0, 1.75)
  return 0.032 + ramp * (0.012 + 0.025 * (1 - (a / front) ** 2) - 0.011 * channel) + relief
}

// The carriageway and both footways share a regular topology, including
// the diagonal used by sampleBed. Only their heights, tone and footprint
// differ. Keep draw ranges on the individual geometries for row culling.
function grid(cols: number, rows: number) {
  const uv = new T.Float32BufferAttribute((cols + 1) * (rows + 1) * 2, 2)
  const Index = uv.count > 65535 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute
  const index = new Index(cols * rows * 6, 1)
  let k = 0
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= cols; x++) {
      const a = y * (cols + 1) + x
      uv.setXY(a, x / cols, 1 - y / rows)
      if (x === cols || y === rows) continue
      const b = a + cols + 1
      index.array[k++] = a
      index.array[k++] = b
      index.array[k++] = a + 1
      index.array[k++] = b
      index.array[k++] = b + 1
      index.array[k++] = a + 1
    }
  }
  return { cols, rows, index, uv }
}

const layouts = new Map<boolean, ReturnType<typeof grid>>()
export function bed(x: number, w: number, deck: Deck, reflected = false) {
  const footway = x !== 0
  if (!layouts.has(reflected)) layouts.set(reflected, reflected ? grid(24, 105) : grid(64, 560))
  const { cols, rows, index, uv } = layouts.get(reflected)!
  // The pair of columns that stands under the kerb at the back of the shops.
  const step = footway ? Math.round((oldWalk.kerb - Math.abs(x) + w / 2) / (w / cols)) : -9
  const geo = Object.assign(new T.BufferGeometry(), {
    parameters: { width: w, height: 140, widthSegments: cols, heightSegments: rows },
  })
  const position = new T.Float32BufferAttribute(uv.count * 3, 3)
  geo.setIndex(index).setAttribute('position', position)
  const dx = w / cols,
    dz = 140 / rows
  // Bounded ambient visibility in [0,1]. Store it at 16-bit precision,
  // including on the wider grids used for direct street views.
  const colour = new T.Uint16BufferAttribute(position.count * 3, 3, true)
  for (let i = 0; i < position.count; i++) {
    // Place a longitudinal row exactly under the leading edge of each stone.
    const col = i % (cols + 1)
    const out = x > 0 ? col : cols - col
    const atKerb = out === step || out === step + 1
    const u =
        !footway && col === 1
          ? -front
          : !footway && col === cols - 1
            ? front
            : out === step
              ? Math.sign(x) * (oldWalk.kerb - 0.01)
              : out === step + 1
                ? Math.sign(x) * (oldWalk.kerb + 0.001)
                : x + Math.fround(col * dx - w / 2),
      z = Math.fround(Math.floor(i / (cols + 1)) * dz - 70)
    const blend = Math.max(0, Math.min(1, (Math.abs(u) - 15) / 4.87))
    const b = station(u, z)
    const apron = T.MathUtils.smoothstep(Math.abs(b), 55.6, 57.9)
    const railX = u + drift * b + Math.sign(u) * 0.36
    const edgeX = atKerb
      ? u
      : T.MathUtils.lerp(u, T.MathUtils.lerp(railX, u + Math.sign(u) * 3.53, apron), blend)
    // Tuck both ends under the ground of the banks, or a dark hair shows at the seam.
    const tuck = reflected || Math.abs(z) < 69.999 ? 0 : 1
    position.setXYZ(
      i,
      edgeX,
      deck(edgeX, z) +
        groundLevel(u, z, footway) +
        (footway ? walkFall(u, z) : 0) -
        // Just under the top of the kerbstones.
        (out === step || out === step - 1 ? 0.006 : 0) -
        0.004 * tuck,
      z + 0.12 * Math.sign(z) * tuck,
    )
    const ax = Math.abs(u),
      az = Math.abs(z)
    const { opening, axis } = centralAt(u)
    const edge = Math.hypot(
      Math.max(8.32 - ax, ax - 14.18, 0),
      Math.max(
        opening.half - 0.17 - Math.abs(z - axis),
        portals.south.half - 0.365 - Math.abs(z - sideCenterAt(z, u)),
        az - 0.4 - galleryAt(z, u).edges[3],
        0,
      ),
    )
    const ao = footway ? 0.25 + 0.75 * Math.min(Math.sqrt(edge * 1.27), 1) : 1
    colour.setXYZ(i, ao, ao, ao)
  }
  setSmoothNormals(geo)
  // The drop behind the kerbstones would bend the light on both walks, so each side keeps its own.
  if (footway) {
    const { normal } = geo.attributes
    for (let i = 0; i < position.count; i++) {
      const col = i % (cols + 1),
        out = x > 0 ? col : cols - col
      if (out !== step && out !== step + 1) continue
      const from = i + (out === step ? -1 : 1) * Math.sign(x)
      normal.setXYZ(i, normal.getX(from), normal.getY(from), normal.getZ(from))
    }
  }
  packNormals(geo)
  geo.setAttribute('uv', uv).setAttribute('color', colour)
  return geo
}

// A worn round-over on the street face, with a bevel at each joint.
// The local stone runs along z. Its origin sits on the bridge deck.
export function kerbstone() {
  const half = width / 2
  const profile = new T.Shape()
  profile.moveTo(-half, 0.008)
  profile.lineTo(-half, 0.157)
  profile.quadraticCurveTo(-half, 0.178, -half + 0.021, 0.178)
  profile.lineTo(half, 0.174)
  profile.lineTo(half, 0.008)
  profile.closePath()
  const g = new T.ExtrudeGeometry(profile, {
    steps: 1,
    depth: 0.99,
    curveSegments: 4,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 1,
  })
  g.translate(0, 0, -0.495)
  return g
}

function kerbs(scene: T.Scene, deck: Deck, mat: T.MeshStandardMaterial) {
  // The row along the street, then the one behind the shops, which faces the rail.
  row(scene, deck, mat, kerbX, 1)
  row(scene, deck, mat, oldWalk.kerb - width / 2, -1)
}
function row(scene: T.Scene, deck: Deck, mat: T.MeshStandardMaterial, x: number, faces: number) {
  const stones = new T.InstancedMesh(kerbstone(), mat, 280)
  const o = new T.Object3D()
  let i = 0
  for (const side of [-1, 1]) {
    let start = -70
    for (let j = 0; j < 140; j++) {
      const end = j === 139 ? 70 : j - 69 + 0.117 * Math.sin(83 * j + side)
      const z = (start + end) / 2
      o.position.set(x * side, deck(0, z) + 0.0017 * Math.sin(17 * z), z)
      o.rotation.set((deck(0, z - 1) - deck(0, z + 1)) / 2, side * faces < 0 ? Math.PI : 0, 0)
      o.scale.z = end - start
      o.updateMatrix()
      stones.setMatrixAt(i, o.matrix)
      stones.setColorAt(i++, new T.Color().setScalar(0.92 + 0.094 * Math.cos(34 * z)))
      start = end
    }
  }
  stones.receiveShadow = stones.castShadow = true
  staticBatches()(stones)
  scene.add(stones)
}

// Millimetre aggregate collects by the gutter. Use the same bed function
// for the embedded grains and the road. No secondary pass needs this detail.
// Interpolate on the same diagonal as PlaneGeometry. This keeps tiny stones
// seated on the triangulated surface even at the bottom of the channel.
export function sampleBed(geo: T.PlaneGeometry, x: number, z: number) {
  const { widthSegments: n, heightSegments: h, width, height } = geo.parameters
  const p = geo.attributes.position
  const row = T.MathUtils.clamp((z / height + 0.5) * h, 0, h)
  const j = Math.min(h - 1, Math.floor(row))
  let i = T.MathUtils.clamp(Math.floor((x / width + 0.5) * n), 0, n - 1)
  while (i > 0 && x < p.getX(i)) i--
  while (i < n - 1 && x > p.getX(i + 1)) i++
  const u = (x - p.getX(i)) / (p.getX(i + 1) - p.getX(i)),
    v = row - j
  const a = j * (n + 1) + i,
    b = a + n + 1
  if (u + v <= 1) return p.getY(a) * (1 - u - v) + p.getY(a + 1) * u + p.getY(b) * v
  return p.getY(b + 1) * (u + v - 1) + p.getY(b) * (1 - u) + p.getY(a + 1) * (1 - v)
}
function aggregate(scene: T.Scene, geo: T.PlaneGeometry) {
  const chip = new T.OctahedronGeometry()
  const mat = new T.MeshStandardMaterial({ roughness: 0.86, flatShading: true })
  const obj = new T.Object3D()
  let seed = 19250618
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (const side of [-1, 1]) {
    for (let start = -70; start < 70; start += 14) {
      const mesh = new T.InstancedMesh(chip, mat, 600)
      mesh.instanceColor = new T.InstancedBufferAttribute(new Uint8Array(mesh.count * 3), 3, true)
      for (let j = 0; j < mesh.count; j++) {
        const x = side * (front - 0.013 - 0.53 * random() ** 3.6),
          z = start + 14 * random()
        const size = 0.003 + 0.01 * random() ** 3
        obj.position.set(x, sampleBed(geo, x, z) + 0.00065, z)
        obj.scale.set(size, size * (0.33 + 0.39 * random()), size * (0.56 + random()))
        obj.rotation.set(0.26 * random(), 6.28 * random(), 0.2 * random())
        obj.updateMatrix()
        mesh.setMatrixAt(j, obj.matrix)
        // Dust coats them, so none is much darker than the road.
        const v = 0.24 + 0.26 * random()
        // setColorAt would round these fractions to nought in a byte array.
        mesh.instanceColor.setXYZ(j, v, v * 0.93, v * 0.84)
      }
      mesh.layers.set(closeGround)
      mesh.receiveShadow = true
      scene.add(mesh)
    }
  }
}
export function bridgeGround(scene: T.Scene, m: Finishes, deck: Deck) {
  for (const centre of [0, -13.13, 13.13]) {
    for (const reduced of [false, true]) {
      const geo = bed(centre, centre ? 13.48 : 12.8, deck, reduced)
      const mesh = new T.Mesh(geo, centre ? m.paving : m.street)
      if (!reduced) clipGroundRows(mesh)
      mesh.layers.set(reduced ? reflectedGround : closeGround)
      mesh.receiveShadow = true
      scene.add(mesh)
      if (!centre && !reduced) aggregate(scene, geo)
    }
  }
  kerbs(scene, deck, m.kerb)
  border(scene, m.border)
}
// Stones and fallen leaves. The leaves lie below the trees, so plant those first.
export function groundLitter(scene: T.Scene, m: Finishes) {
  const { trees } = m.bank.userData
  if (!trees) throw Error('Plant the trees before their fallen leaves')
  looseGround(scene, m.groundMaps, trees, closeGround)
}
