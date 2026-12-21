import { setSmoothNormals } from './geometry/mold.ts'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { beam, both, box, drum, group, relief } from './kit.ts'
import { site, primaveraSeats, entranceBearing, stair } from './primaveraSites.ts'

// Primavera, Patout plate 48 plan 7. Dimensions in metres, +z faces
// the steps. The two closest octagon corners are controls on A47102S.
const ivory = 0xd6d2c7,
  stone = 0xada192,
  sill = 0x918679,
  bronze = 0x725e43,
  light = 0xf7f1d9,
  dark = 0x38352d,
  leaf = 0x596338
const tau = 2 * Math.PI,
  bays = 32,
  slope = 6.18 / 6.6
const radiusAt = (t: number) => 10 - 6.6 * t
const heightAt = (t: number) => 4.55 + 6.18 * t

// Opaque-backed cast glass. The period account describes lenses ranging
// from pale tan to opal. Their precise tint and optical depth are unknown.
function opal() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.16 })
  mat.customProgramCacheKey = () => 'primavera-opal'
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec3 castLens; varying vec3 vLens;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLens=castLens;')
    s.fragmentShader =
      'varying vec3 vLens;\n' +
      s.fragmentShader.replace(
        '#include <lights_physical_fragment>',
        `
        // Beer–Lambert proxy for the diffuse return from the glass and
        // cement. Optical path increases on oblique rays (IOR ~1.5).
        float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float lengthScale=inversesqrt(1.-.4444*(1.-nv*nv));
        float trans=exp(-26.*vLens.y*(1.-vLens.x*vLens.x)*lengthScale);
        vec3 opal=mix(vec3(.22,.28,.32),vec3(.36,.26,.16),vLens.z);
        diffuseColor.rgb=mix(opal,vec3(.54,.505,.448),trans);
        #include <lights_physical_fragment>
        `,
      )
  }
  return mat
}

// The photographs resolve mixed sizes and tilted ovals in alternating
// full and shortened roof fields. Use deterministic clearances between
// lenses, leaving the raised ribs and dormer apertures clear.
function glass() {
  // Radius fraction, cap depth in metres and tint for each lens vertex.
  const lenses: number[] = []
  const xyz: number[] = [],
    normal: number[] = [],
    indices: number[] = []
  const length = Math.hypot(6.18, 6.6)
  const radial = new T.Vector3(), point = new T.Vector3()
  let seed = 42
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let j = 0; j < 4; j++) {
    const field: { x: number; t: number; r: number }[] = []
    const max = j % 2 ? length + 0.78 : length
    for (let sample = 0; sample < 620; sample++) {
      const t = 0.14 + random() * (max - 0.31)
      const radius = radiusAt(t / length)
      const x = (random() - 0.5) * ((radius * tau) / bays - 0.14)
      let r = Math.min(0.187, (0.5 * radius * tau) / bays - 0.046 - Math.abs(x), max - t, t)
      for (const p of field) {
        const d = (x - p.x) ** 2 + (t - p.t) ** 2
        if (d < (r + p.r + 0.016) ** 2) r = Math.sqrt(d) - p.r - 0.016
        if (r < 0.057) break
      }
      if (r < 0.057) continue
      field.push({ x, t, r })
      const a = (j * tau) / bays + x / radius,
        s = Math.sin(a),
        c = Math.cos(a)
      const center = new T.Vector3(
        s * radius,
        heightAt(t / length) + 0.121 * Math.max(0, t - length),
        c * radius,
      )
      const tangent = new T.Vector3(c, 0, -s)
      const up = new T.Vector3(-s, slope, -c).normalize()
      const n = new T.Vector3().crossVectors(tangent, up)
      tangent.applyAxisAngle(n, tau * random())
      up.crossVectors(n, tangent)
      const base = xyz.length / 3,
        sides = r > 0.11 ? 7 : 5
      xyz.push(
        ...point.copy(center)
          .addScaledVector(n, r * 0.42)
          .toArray(),
      )
      normal.push(...n.toArray())
      // Keep the original seed sequence and all positions intact.
      const tint = ((Math.imul(base + 71, 2654435761) >>> 0) / 4294967296) ** 2
      lenses.push(0, r * 0.42, tint)
      const ratio = 0.71 + 0.28 * random()
      for (let i = 0; i < sides; i++) {
        const b = (tau * i) / sides
        radial.copy(tangent)
          .multiplyScalar(Math.cos(b))
          .addScaledVector(up, ratio * Math.sin(b))
        point.copy(center).addScaledVector(radial,r).addScaledVector(n,-0.013).toArray(xyz,xyz.length)
        point.copy(n).addScaledVector(radial,1.57).normalize().toArray(normal,normal.length)
        lenses.push(1, r * 0.42, tint)
        indices.push(base, base + 1 + i, base + 1 + ((i + 1) % sides))
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('castLens', new T.Float32BufferAttribute(lenses, 3))
  g.setIndex(indices)
  return g
}
// Follow the fan shape around each recessed aperture with a continuous rim.
function lantern(outer: boolean) {
  const arch = (r: number) => {
    const pts = [new T.Vector2(r * 1.28, 0)]
    for (let j = 0; j <= 8; j++) {
      const a = (j * Math.PI) / 8
      pts.push(new T.Vector2(r * Math.cos(a), 0.329 + r * Math.sin(a)))
    }
    pts.push(new T.Vector2(-r * 1.28, 0))
    return pts
  }
  const g = new T.Shape(outer ? [...arch(0.315), ...arch(0.205).reverse()] : arch(0.205))
  const hood = new T.ExtrudeGeometry(g, { bevelEnabled: false, depth: outer ? 0.257 : 0.065 })
  // Return the sides of every projecting dormer into the sloped roof.
  if (outer) {
    const p = hood.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getZ(i) === 0) p.setZ(i, -0.6 * p.getY(i))
    hood.computeVertexNormals()
  }
  return hood
}

function roof() {
  // Keep the two radial profiles on exactly the same ring.
  const radius = 2.58,
    seat = 11.59,
    sectors = 96
  relief(
    'primavera-roof',
    () =>
      new T.LatheGeometry(
        [
          new T.Vector2(0, 4.36),
          new T.Vector2(10, 4.36),
          new T.Vector2(10, 4.55),
          new T.Vector2(3.4, 10.73),
          new T.Vector2(radius, seat),
        ],
        sectors,
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    ivory,
  )

  for (let i = 0; i < bays; i++)
    group(0, 0, 0, ((i + 0.5) * 360) / bays, () => {
      beam(0, 4.56, 10, 0, 10.76, 3.4, 0.069, 0.065, light)
    })

  for (let j = 0; j < 16; j++)
    group(0, 0, 0, j * 22.5, () => {
      relief('primavera-vent', () => lantern(true), 0, 10.872, 3.087, 0.764, 0.686, 1, ivory)
      relief('primavera-void', () => lantern(false), 0, 10.872, 3.16, 0.764, 0.686, 1, dark)
      box(0, 10.714, 3.297, 0.638, 0.18, 0.22, ivory)
    })
  // A47102S. A shallow cap meets the step above the dormers.
  // Follow the same meridian with the skin and the standing seams.
  const cap = (r: number) => seat + 1.15 * (1 - (r / radius) ** 2)
  const steps = 6
  for (let j = 0; j < 20; j++)
    group(0, 0, 0, j * 18, () => {
      for (let i = 0; i < steps; i++) {
        const r = (radius * i) / steps
        const t = (radius * (i + 1)) / steps
        beam(0, cap(r) + 0.006, r, 0, cap(t) + 0.006, t, 0.018, 0.016, sill)
      }
    })
  relief(
    'primavera-crown',
    () =>
      new T.LatheGeometry(
        Array.from({ length: steps + 1 }, (_, i) => {
          const r = radius * (1 - i / steps)
          return new T.Vector2(r, cap(r))
        }),
        sectors,
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    0x878b83,
  )
}

// Raised block capitals. Outlines run on a unit grid, with counters
// following the first contour. The smaller lines share these forms.
const letters: Record<string, string[]> = {
  A: ['00 39 69 90 70 63 33 20', '35 48 55'],
  D: ['00 09 59 88 96 93 81 60', '22 27 57 76 73 52'],
  E: ['00 09 89 87 27 26 76 74 24 22 82 80'],
  G: ['98 77 67 37 26 23 32 72 74 54 56 96 91 70 20 01 08 29 79'],
  I: ['00 09 29 20'],
  L: ['09 29 22 82 80 00'],
  M: ['00 09 29 45 79 99 90 70 75 43 25 20'],
  N: ['00 09 29 73 79 99 90 70 26 20'],
  P: ['00 09 69 88 96 84 63 23 20', '25 27 67 76 65'],
  R: ['00 09 69 88 96 84 63 90 60 43 23 20', '25 27 67 76 65'],
  S: ['98 87 37 26 74 92 80 10 01 12 62 23 05 06 18 39 79'],
  T: ['09 89 87 57 50 30 37 07'],
  U: ['09 29 23 32 62 73 79 99 92 70 20 02'],
  V: ['09 29 43 79 99 60 30'],
  "'": ['09 29 26 05'],
}
function title(text: string) {
  const shapes: T.Shape[] = []
  let cursor = 0
  for (const char of text) {
    if (char === ' ') {
      cursor += 5
      continue
    }
    const [outer, ...holes] = letters[char].map((path) =>
      path.split(' ').map((p) => new T.Vector2(cursor + Number(p[0]), Number(p[1]))),
    )
    const glyph = new T.Shape(outer)
    for (const hole of holes) glyph.holes.push(new T.Path(hole))
    shapes.push(glyph)
    cursor += char === 'I' || char === "'" ? 4 : 10
  }
  const g = new T.ExtrudeGeometry(shapes, { bevelEnabled: false, depth: 1 })
  return g.center().scale(1 / (cursor - 1), 1 / 9, 1)
}
function plaque() {
  return mergeGeometries([
    title('PRIMAVERA').scale(3.4, 0.405, 1).translate(0, 0.44, 0),
    title("ATELIER D'ART").scale(1.98, 0.19, 1),
    title('DES GRANDS MAGASINS DU PRINTEMPS').scale(4.93, 0.188, 1).translate(0, -0.34, 0),
  ])
}
function enamel() {
  const pts = [
    [-0.495, -0.5],
    [0.495, -0.5],
    [0.495, 0.362],
    [0.372, 0.55],
    [0.172, 0.657],
    [-0.172, 0.657],
    [-0.372, 0.55],
    [-0.495, 0.362],
  ]
  const xyz: number[] = [],
    index: number[] = []
  for (let row = 0; row < 6; row++)
    for (let j = -19; j < 20; j++) {
      const x = (j - 0.22 + 0.48 * (row % 2)) * 0.188
      const y = (row - 2.5) * 0.227
      const k = xyz.length / 3
      xyz.push(x + 0.018 * Math.sin(j * 2.34), y, 0.026 + 0.014 * Math.cos(j * 3.53 + row * 1.57))
      for (const [u, v] of pts) xyz.push(x + 0.182 * u, y + 0.201 * v, 0.001)
      for (let b = 0; b < 8; b++) index.push(k, k + b + 1, k + ((b + 1) % 8) + 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(index)
  setSmoothNormals(g)
  return g
}
function facade() {
  drum(0, 0, -0.55, 10, 4.35, ivory, 8)
  drum(0, 4.32, -0.55, 10.12, 0.23, sill, 8)
  for (let i = 0; i < 8; i++)
    group(0, 0, -0.55, 45 * i, () => {
      if (i !== 0 && i !== 4) {
        box(0, 0, 9.672, 7.74, 0.464, 1.254, stone)
        if (i === 1 || i === 7) {
          const j = i === 1 ? 1 : -1
          box(4.38 * j, 0, 9.7, 1.26, 0.48, 1.34, stone)
          box(4.38 * j, 0.46, 9.78, 1.31, 0.096, 1.26, ivory)
          box(4.38 * j, 0.53, 9.6, 1.26, 0.47, 0.34, leaf)
        }
        box(0, 0.46, 9.79, 7.75, 0.096, 1.15, ivory)
        box(0, 0.53, 9.52, 7.51, 0.497, 0.49, leaf)
        box(0, 4.31, 9.62, 8.31, 0.24, 1.04, sill)
        box(0, 4.52, 10.092, 7.51, 0.253, 0.232, leaf)
        for (let j = -32; j <= 32; j++) box(j * 0.126, 4.31, 10.146, 0.014, 0.24, 0.016, light)
        box(0, 4.31, 10.143, 8.32, 0.022, 0.022, light)
        box(0, 4.53, 10.143, 8.32, 0.022, 0.022, light)
      }
      if (i === 1 || i === 7) {
        box(0, 0.42, 9.24, 7.64, 2.15, 0.052, 0xbeb6ab)
        for (let j = -58; j <= 58; j++) box(j * 0.065, 0.48, 9.27, 0.042, 2.09, 0.038, 0xd4cabc)
        box(0, 2.55, 9.352, 7.66, 0.09, 0.14, stone)
        box(0, 2.56, 9.26, 7.68, 1.74, 0.075, 0x857e72)
        relief('primavera-enamel', enamel, 0, 3.417, 9.298, 1, 1, 1, 0xb9af9f)
        relief('primavera-plaque', plaque, (i === 1 ? 1 : -1) * 0.91, 3.37, 9.352, 1, 1, 0.111, light)
        for (const x of both)
          for (const y of [3.3, 3.44])
            box((i === 1 ? 1 : -1) * 0.91 + x * 1.38, y, 9.351, 0.64, 0.045, 0.066, light)
      }
      if (i === 6 || i === 2) {
        box(0, 0.66, 9.222, 7.56, 3.64, 0.061, 0xa49a8a)
        for (let n = -48; n <= 48; n++) {
          const center = Math.abs(n) < 14
          box(n * 0.076, 0.66, 9.256, 0.036, center ? 1.21 : 3.64, 0.024, 0xb6aea3)
        }
        box(0, 1.9, 9.246, 1.98, 1.95, 0.068, dark)
        for (let j = -1; j <= 1; j++) box(0.49 * j, 1.9, 9.285, 0.039, 1.95, 0.045, sill)
        box(0, 2.75, 9.285, 1.94, 0.03, 0.055, sill)
        box(0, 3.35, 9.83, 2.08, 0.063, 1.5, ivory, 0, 0.78)
        for (const s of both) beam(s, 2.83, 9.24, s, 2.83, 10.35, 0.028, 0.028, bronze)
      }
      if (i !== 0 && i !== 7) {
        drum(-3.83, 0.68, 9.24, 0.665, 3.72, leaf, 8, 0.52)
        drum(-3.83, 0, 9.24, 1.08, 0.86, stone, 8)
        drum(-3.83, 4.4, 9.24, 0.99, 0.22, sill, 8)
        for (let j = 0; j < 40; j++)
          group(-3.83, 0, 9.24, j * 9, () => box(0, 4.02, 0.975, 0.018, 0.6, 0.032, light))
        drum(-3.83, 4.02, 9.24, 0.969, 0.395, dark, 16)
      }
    })
}
// Both frontal views show a mildly arched fascia with a glazed soffit.
// PRI is visible on A47102S. The remaining letters are inferred from the side plaques.
function entryTitle() {
  const g = title('PRIMAVERA').scale(4.93, 0.45, 0.065)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + camber(p.getX(i)))
  g.computeVertexNormals()
  g.computeBoundingBox()
  return g
}
function camber(x: number) {
  return 0.238 * (1 - (x / 2.7) ** 2)
}
function portico() {
  box(0, 0.94, 8.5, 7.3, 6.89, 3.21, 0xa8a093)
  for (const s of both) {
    for (let k = 0; k < 33; k++)
      box(3.656 * s, 0.99, 7.04 + k * 0.093, 0.026, 6.86 + 0.01 * k, 0.04, 0xbeb2a5)
    beam(3.661 * s, 7.813, 6.95, 3.661 * s, 8.09, 10.05, 0.13, 0.161, stone)
    for (let k = 0; k < 23; k++)
      box(3.716 * s, 7.744 + 0.012 * k, 6.99 + k * 0.137, 0.027, 0.199, 0.016, light)
    // Dark reveals are visible between the columns on the side plate.
    box(2.487 * s, 1.134, 10.41, 0.135, 5.978, 0.774, 0x28221e)
    for (let j = 0; j < 24; j++) box(2.412 * s, 1.186 + j * 0.24, 10.401, 0.018, 0.016, 0.49, 0x574c3e)
  }
  box(0, 1.134, 10.13, 5.36, 6.03, 0.104, 0x3b3937)
  box(0, 1.134, 10.193, 3.84, 5.29, 0.047, 0x504c47)
  for (let i = -24; i <= 24; i++) box(i * 0.078, 1.164, 10.218, 0.049, 5.209, 0.046, 0x5d564e)
  for (const s of both) {
    box(s * 2.03, 1.134, 10.248, 0.191, 5.554, 0.196, bronze)
    box(s * 2.41, 1.134, 10.204, 0.599, 2.28, 0.18, 0x241d19)
    drum(s * 2.13, 1.134, 10.651, 0.253, 0.086, sill)
    drum(s * 2.13, 1.219, 10.651, 0.304, 0.412, bronze, 12, 1.122)
    drum(s * 2.13, 1.629, 10.651, 0.344, 0.175, bronze, 12, 0.752)
    drum(s * 2.13, 1.804, 10.651, 0.268, 0.054, sill)
  }
  box(0, 1.134, 10.412, 3.11, 0.174, 0.478, stone)
  box(0, 1.297, 10.418, 3.05, 0.076, 0.422, leaf)
  box(0, 6.395, 10.223, 3.92, 0.133, 0.147, bronze)
  box(0, 6.534, 10.23, 5.03, 0.58, 0.131, dark)
  box(0, 7.1, 10.369, 5.941, 0.827, 1.054, 0x51453f)
  // The shallow stepped return continues into the upper bands on the two shafts.
  for (let i = -24; i < 24; i++) {
    const x = i * 0.123
    const v = camber(x),
      u = camber(x + 0.123)
    beam(x, 7.459 + v, 10.991, x + 0.123, 7.459 + u, 10.991, 0.155, 0.677, sill)
    beam(x, 7.884 + v, 10.992, x + 0.123, 7.884 + u, 10.992, 0.151, 0.21, sill)
    box(x, 7.779 + v, 11.067, 0.013, 0.21, 0.026, light)
    for (const h of [7.781, 7.981]) beam(x, h + v, 11.073, x + 0.123, h + u, 11.073, 0.021, 0.023, light)
  }
  relief('primavera-entry', entryTitle, 0, 7.463, 11.084, 1, 1, 1, light)
}

function entrance() {
  for (let i = 0; i < 8; i++) {
    relief(
      'primavera-stair',
      () => new T.CylinderGeometry(1, 1, 1, 36),
      0,
      ((i + 0.5) * 1.134) / 8,
      stair.center,
      stair.width - 0.383 * i,
      1.134 / 8,
      stair.depth - 0.31 * i,
      ivory,
    )
  }
  for (const h of [0.56, 1]) beam(0, 1.134 + h, 11.714, 0, h, 14.18, 0.029, 0.029, sill)
  for (const t of [0.045, 0.81])
    box(0, 1.134 * (1 - t) - 0.278, 11.714 + t * 2.466, 0.028, 1.278, 0.028, sill)
  portico()
  for (const s of both)
    group(s * 3.5, 0, 10.45, 0, () => {
      box(0, 0, 0, 2.014, 1.134, 2.08, stone)
      drum(0, 1.134, 0, 0.945, 6.352, 0x655d50, 32)
      for (let row = 0; row < 8; row++)
        drum(0, 1.134 + row * 0.794, 0, 0.964, 0.783, row % 2 ? 0xb9b2aa : 0xb6ac9f, 32)
      for (let k = 0; k < 64; k++)
        group(0, 0, 0, (k * 360) / 64, () => box(0, 1.134, 0.96, 0.048, 6.36, 0.022, 0x93897b))
      drum(0, 7.486, 0, 1.012, 0.66, ivory, 32)
      drum(0, 8.14, 0, 0.806, 0.192, dark, 16)
      drum(0, 8.32, 0, 1.052, 0.13, light, 32)
      // The dark shoulder above the pale rim is clearest on the MAD oblique.
      drum(0, 8.444, 0, 0.955, 0.18, 0x585540, 32)
      for (let j = 0; j < 9; j++)
        group(0, 0, 0, j * 40, () => box(0, 7.792, 0.981, 0.23, 0.545, 0.108, light))
    })
}
// Café chairs. The half-ellipse carries five narrow vertical wires. Use
// indexed triangular tubes so the full run costs two instanced batches.
function chair(folded: boolean) {
  const xyz: number[] = [],
    index: number[] = []
  function wire(path: number[][], r = 0.0093) {
    const points = path.map((p) => new T.Vector3().fromArray(p))
    const first = xyz.length / 3
    points.forEach((p, i) => {
      const t = new T.Vector3()
        .subVectors(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)])
        .normalize()
      const a = new T.Vector3()
        .crossVectors(t, Math.abs(t.z) > 0.82 ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1))
        .normalize()
      const b = new T.Vector3().crossVectors(t, a)
      for (let j = 0; j < 3; j++) {
        xyz.push(
          ...p
            .clone()
            .addScaledVector(a, r * Math.cos((j * tau) / 3))
            .addScaledVector(b, r * Math.sin((j * tau) / 3))
            .toArray(),
        )
        if (i) {
          const k = first + 3 * i + j,
            l = first + 3 * i + ((j + 1) % 3)
          index.push(k - 3, l - 3, k, l - 3, l, k)
        }
      }
    })
  }
  for (const s of both) {
    const d = 0.202 * s
    wire([
      [d, 0.001, -0.201],
      [d * 0.83, 0.419, -0.159],
      [d, 0.728, -0.227],
    ])
    wire([
      [d, 0.001, 0.205],
      [d * 0.85, 0.432, 0.168],
      [d, 0.539, 0.18],
      [d, 0.572, -0.204],
    ])
    wire([
      [d, 0.57, -0.204],
      [d, 0.702, -0.227],
    ])
  }
  const arc = Array.from({ length: 9 }, (_, i) => {
    const t = (i / 8) * 2 - 1
    return [t * 0.203, 0.873 - 0.145 * t * t, -0.251 + 0.024 * t * t]
  })
  wire(arc, 0.013)
  wire([
    [-0.2, 0.729, -0.227],
    [0.2, 0.729, -0.227],
  ])
  for (let j = -2; j <= 2; j++) {
    const t = j / 3
    wire(
      [
        [t * 0.131, 0.436, -0.185],
        [t * 0.19, 0.729, -0.227],
        [t * 0.203, 0.873 - 0.145 * t * t, -0.251 + 0.024 * t * t],
      ],
      0.007,
    )
  }
  for (const z of [-0.159, 0.166])
    wire([
      [-0.177, 0.425, z],
      [0.177, 0.425, z],
    ])
  if (folded)
    for (const s of both)
      wire([
        [s * 0.093, 0.426, 0.166],
        [s * 0.093, 0.412, 0.126],
        [s * 0.093, 0.267, 0.126],
      ])
  const disc = new T.CylinderGeometry(0.22, 0.22, 0.022, 12)
  if (folded) disc.rotateX(Math.PI / 2)
  disc.translate(0, folded ? 0.272 : 0.434, folded ? 0.126 : 0)
  const offset = xyz.length / 3
  xyz.push(...disc.attributes.position.array)
  for (const k of disc.index!.array) index.push(offset + k)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(index)
  setSmoothNormals(g)
  return g
}

// Compact blooms wrap the lower belt. The deeper shoots carry the
// rounded green crown. Counts, branching and colour are inferred.
const shoots = both.flatMap((s) =>
  Array.from({ length: 68 }, (_, i) => {
    const a = i * 2.4 + s,
      lower = i < 36
    const t = lower ? 0 : (i - 36) / 32
    const r = lower ? 1.066 : 0.89 * Math.sqrt(1 - t * t)
    const y = lower ? 8.838 + 0.123 * Math.cos(2.89 * i + s) : 8.846 + t * (s < 0 ? 0.54 : 0.357)
    const point = (d: number, h: number) =>
      new T.Vector3(3.5 * s + d * Math.sin(a), h, 10.45 + d * Math.cos(a))
    return { a, lower, root: point(Math.min(0.91, r * 0.86), 8.598), tip: point(r, y) }
  }),
)

// Pale bloom clusters visible throughout the lower troughs, and in the
// shaded belts of the high planters in the frontal photograph.
function florets() {
  const xyz: number[] = [],
    index: number[] = []
  function bud(x: number, y: number, z: number, r: number, a: number) {
    const k = xyz.length / 3
    xyz.push(x + 0.54 * r * Math.sin(a), y + r * 0.79, z + 0.54 * r * Math.cos(a))
    for (let i = 0; i < 5; i++) {
      const t = a + (tau * i) / 5
      xyz.push(x + r * Math.sin(t), y + 0.3 * r * Math.sin(i * 2.41), z + r * Math.cos(t))
      index.push(k, k + 1 + i, k + 1 + ((i + 1) % 5))
    }
  }
  function cluster(x: number, y: number, z: number, i: number, r: number) {
    for (let j = 0; j < 4; j++) {
      const a = j * 2.39 + i
      bud(
        x + 1.13 * r * Math.sin(a),
        y + 0.56 * r * Math.sin(2.39 * a),
        z + 1.13 * r * Math.cos(a),
        r,
        a,
      )
    }
  }
  for (let i = 1; i < 8; i++) {
    const angle = (-i * Math.PI) / 4,
      s = Math.sin(angle),
      c = Math.cos(angle)
    const start = i === 7 ? -4.995 : -3.748,
      end = i === 1 ? 4.995 : 3.748
    if (i !== 4)
      for (let j = 0; j < 58; j++) {
        const x = start + ((end - start) * j) / 58
        const z = 10.261 + 0.067 * Math.sin(j * 4.351)
        cluster(
          x * c + z * s,
          0.812 + 0.104 * Math.cos(3.876 * j + i),
          z * c - x * s - 0.55,
          j + i,
          0.062 + 0.012 * Math.cos(j * 2.63),
        )
      }
    if (i === 7) continue
    for (let k = 0; k < 24; k++) {
      const a = k * 2.399
      cluster(
        -3.83 * c + 9.24 * s + 0.99 * Math.cos(a),
        1.058 + 0.105 * Math.sin(3.21 * k),
        3.83 * s + 9.24 * c - 0.55 + 0.99 * Math.sin(a),
        k,
        0.054,
      )
    }
  }
  for (let i = 0; i < 26; i++)
    cluster(
      (i / 26 - 0.5) * 2.91,
      1.491 + 0.061 * Math.cos(i * 1.7),
      10.52 + 0.033 * Math.sin(i * 2.16),
      i,
      0.039,
    )
  // Two staggered rings meet at the twig and the outer tip. Shoots
  // overhang the rim, so the undersides matter at walking height.
  for (const { a, lower, tip } of shoots) {
    if (!lower) continue
    const r = 0.045 + 0.015 * Math.sin(1.37 * a)
    const k = xyz.length / 3
    xyz.push(tip.x, tip.y, tip.z)
    const point = (d: number, u: number, v: number) => {
      xyz.push(
        tip.x + d * Math.sin(a) + u * Math.cos(a),
        tip.y + v,
        tip.z + d * Math.cos(a) - u * Math.sin(a),
      )
    }
    for (let j = 0; j < 5; j++) {
      const t = (j * tau) / 5 + a
      point(0.57 * r, r * Math.cos(t), r * Math.sin(t))
      point(1.46 * r, 0.85 * r * Math.cos(t + tau / 10), 0.85 * r * Math.sin(t + tau / 10))
      const p = k + 1 + 2 * j,
        q = k + 1 + 2 * ((j + 1) % 5)
      index.push(k, q, p, p, q, p + 1, p + 1, q, q + 1, p + 1, q + 1, k + 11)
    }
    point(1.94 * r, 0, 0)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(index)
  setSmoothNormals(g)
  return g
}

function foldingChair(x: number, z: number, angle: number) {
  group(x - site.x, 0, z - site.z, angle, () => {
    const metal = 0x8a7863,
      wood = 0x997957
    for (const s of both) {
      const a = 0.198 * s
      beam(a, 0.001, 0.222, a, 0.789, -0.253, 0.014, 0.014, metal)
      beam(a, 0.001, -0.21, a, 0.436, 0.186, 0.014, 0.014, metal)
      beam(a, 0.773, -0.239, a * 0.84, 0.831, -0.283, 0.012, 0.014, metal)
      beam(a, 0.408, 0.193, a, 0.408, -0.17, 0.017, 0.017, metal)
    }
    for (const h of [0.741, 0.669])
      box(0, h, -0.204 - (h - 0.669) * 0.595, 0.419, 0.052, 0.025, wood, 0, -0.539)
    for (let i = 0; i < 5; i++) box(0, 0.42, i * 0.076 - 0.137, 0.42, 0.019, 0.065, wood)
    box(0, 0.826, -0.284, 0.338, 0.012, 0.013, metal)
    box(0, 0.131, -0.085, 0.399, 0.016, 0.016, metal)
  })
}

// Both the solid stem and the spray roots use this path. The MAD front
// view places the strands in the openings under the lip. The oblique
// also shows shorter drops on the exposed faces of the corner baskets.
function tendrils() {
  const runs: { path: T.Vector3[]; count: number; a: number }[] = []
  function drape(x: number, z: number, a: number, r: number, tower: boolean) {
    const phase = a * 1.86 + x
    const length = tower ? 1.63 + 0.145 * Math.sin(a * 4.64 + 1.11) : 1.23 + 0.121 * Math.cos(phase)
    const path = []
    const y = tower ? 8.208 : 4.67
    // The hidden end passes into the recess or the lower basket.
    const root = tower ? 0.775 : 0.91
    path.push(new T.Vector3(x + root * Math.sin(a), tower ? 8.26 : 4.6, z + root * Math.cos(a)))
    for (let j = 0; j <= 3; j++) {
      const b = a + 0.034 * Math.sin(phase + 1.97 * j)
      const d = r + 0.021 * Math.cos(phase - 1.73 * j)
      path.push(new T.Vector3(x + d * Math.sin(b), y - (length * j) / 3, z + d * Math.cos(b)))
    }
    runs.push({ path, count: tower ? 24 : 19, a })
  }
  for (const s of both) {
    // Six unobstructed slots per tower. Turn the innermost shoot past
    // the edge of the lintel and leave the three blocked sectors empty.
    for (const slot of [-53, -20, 20, 60, 100, 140])
      drape(3.5 * s, 10.45, (s * slot * tau) / 360, 1.077, true)
  }
  for (let i = 1; i <= 6; i++) {
    const a = (-i * tau) / 8
    const x = -3.83 * Math.cos(a) + 9.24 * Math.sin(a)
    const z = 3.83 * Math.sin(a) + 9.24 * Math.cos(a) - 0.55
    for (let j = -2; j <= 2; j++)
      drape(x, z, a - tau / 16 + 0.453 * j, 1.043 + 0.034 * j * j, false)
  }
  return runs
}

export function primavera() {
  for (const { x, z, angle, folded, crossed } of primaveraSeats) {
    if (crossed) foldingChair(x, z, angle)
    else {
      relief(
        'primavera-chair' + folded,
        () => chair(folded),
        x - site.x,
        0,
        z - site.z,
        1,
        1,
        1,
        folded ? 0x827867 : 0x9c8870,
        angle,
      )
      if (folded)
        group(x - site.x, 0, z - site.z, angle, () => {
          for (let i = -3; i <= 3; i++)
            box(
              i * 0.045,
              0.272 - 0.5 * Math.sqrt(0.127 - 0.0081 * i * i),
              0.145,
              0.038,
              Math.sqrt(0.127 - 0.0081 * i * i),
              0.018,
              0xb2a48c,
            )
        })
    }
  }
  group(0, 0, 0, entranceBearing, () => {
    facade()
    roof()
    entrance()
    for (const { root, tip } of shoots)
      beam(root.x, root.y, root.z, tip.x, tip.y, tip.z, 0.015, 0.015, 0x52532b)
    for (const { path } of tendrils())
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1],
          b = path[j]
        const size = 0.014 - 0.0015 * j
        beam(a.x, a.y, a.z, b.x, b.y, b.z, size, size, 0x56522b)
      }
    relief('primavera-florets', florets, 0, 0, 0, 1, 1, 1, 0xe4dccc)
  })
}

// A47102S shows the foliage beds, tapering columns at each exposed corner,
// long pendant vines and high flower baskets over both portal shafts.
export function primaveraDetails(scene: T.Scene, material: T.MeshStandardMaterial) {
  // One fixed spray quad for all the planters. The third matrix axis is
  // the outward normal of the plant, distinct from the spray's own tilt.
  const leaf = new T.BufferGeometry()
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3),
  )
  leaf.setAttribute(
    'uv',
    new T.Float32BufferAttribute([0.506, 0.506, 0.994, 0.506, 0.506, 0.994, 0.994, 0.994], 2),
  )
  leaf.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
  leaf.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(12).fill(1), 3))
  leaf.setAttribute(
    'bend',
    new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.106, 0, 0, 0, 0.106], 4),
  )
  leaf.setIndex([0, 1, 2, 2, 1, 3])
  const runs = tendrils()
  const count =
    68 +
    14 * 170 +
    6 * 126 +
    6 * 2 * 202 +
    runs.reduce((n, r) => n + r.count, 0) +
    shoots.reduce((n, r) => n + (r.lower ? 5 : 4), 0)
  const mesh = new T.InstancedMesh(leaf, material, count)
  const world = new T.Matrix4()
    .makeRotationY((-entranceBearing * Math.PI) / 180)
    .setPosition(site.x, 0, site.z)
  const m = new T.Matrix4(),
    tone = new T.Color()

  const n = new T.Vector3(),
    right = new T.Vector3(),
    u = new T.Vector3()
  let id = 0,
    seed = 0
  function spray(
    x: number,
    y: number,
    z: number,
    a: number,
    t: number,
    w: number,
    h: number,
    light: number,
  ) {
    n.set(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t))
    right.set(Math.cos(a), 0, -Math.sin(a)).applyAxisAngle(n, 0.63 * Math.cos(4.6 * seed))
    u.crossVectors(n, right).applyAxisAngle(right, 0.64 * Math.sin(1.69 * seed))
    m.makeBasis(right.multiplyScalar(w), u.multiplyScalar(h), n)
      .setPosition(x, y, z)
      .premultiply(world)
    mesh.setMatrixAt(id, m)
    mesh.setColorAt(id, tone.setScalar(light * (0.81 + 0.266 * Math.sin(seed * 3.67))))
    id++
    seed++
  }
  function mound(x: number, y: number, z: number, r: number, h: number) {
    for (let i = 0; i < 170; i++) {
      const a = i * 2.4 + x
      const t = 0.0057 * i
      const radius = r * (0.915 * Math.sqrt(1 - t * t) + 0.078 * Math.sin(2.83 * i))
      spray(
        x + radius * Math.sin(a),
        y + t * h * 0.88 + 0.053 * r * Math.sin(i * 1.84),
        z + radius * Math.cos(a),
        a,
        t * 1.26,
        r * 0.179,
        r * 0.177,
        1.4 + t * 1.19,
      )
    }
  }
  for (let i = 0; i < 68; i++)
    spray(
      (i / 68 - 0.5) * 2.99,
      1.463 + 0.056 * Math.sin(i * 2.41),
      10.445 + 0.058 * Math.sin(i * 1.18),
      i * 2.39,
      0.63,
      0.154,
      0.181,
      0.73,
    )
  for (const s of both) {
    seed += 170
    mound(s * 2.13, 1.803, 10.651, 0.315, 0.89)
    seed += 8 * 22 // Preserve the established variation outside the pendants.
  }
  for (let i = 1; i < 8; i++) {
    const a = (-i * Math.PI) / 4,
      s = Math.sin(a),
      c = Math.cos(a)
    if (i !== 7) {
      const x = -3.83 * c + 9.24 * s,
        z = 3.83 * s + 9.24 * c - 0.55
      mound(x, 4.66, z, 1.13, 1.24)
      mound(x, 0.82, z, 1.16, 0.61)
      seed += 7 * 22
      for (let j = 0; j < 126; j++) {
        const t = j / 126,
          b = 2.4 * j
        const r = 0.72 - t * 0.38
        spray(x + r * Math.sin(b), 1.23 + t * 2.8, z + r * Math.cos(b), b, 0.19, 0.27, 0.29, 0.63)
      }
    }
    if (i === 4) continue
    for (const base of [0.47, 4.591]) {
      const ground = base < 1
      for (let j = 0; j < 202; j++) {
        const phase = j * 2.4 + i
        const u =
          (j / 202 - 0.5) * 7.57 +
          (ground && i === 1 ? (j / 202) * 1.28 : ground && i === 7 ? (j / 202 - 1) * 1.28 : 0)
        const v = (ground ? 10.063 : 10.162) + 0.214 * Math.cos(phase)
        const x = u * c + v * s,
          z = v * c - u * s - 0.55
        const b = Math.sin(phase)
        spray(
          x,
          base + 0.19 + b * 0.133,
          z,
          a + Math.cos(phase) * 0.86,
          0.4 + b * 0.73,
          0.263,
          0.24,
          ground ? 2.12 : 1.39,
        )
      }
    }
  }
  // Anchor sprays at atlas texel (258, 17) in the upper-right 512 px tile.
  const stalkX = (258 / 1024 - 0.25) / 0.244
  const stalkY = (17 / 1024 - 0.25) / 0.244
  const center = new T.Vector3()
  function attached(light: number) {
    center.addScaledVector(right, -stalkX).addScaledVector(u, -stalkY)
    m.makeBasis(right, u, n).setPosition(center).premultiply(world)
    mesh.setMatrixAt(id, m)
    mesh.setColorAt(id++, tone.setScalar(light))
  }
  const face = new T.Vector3()
  for (const { root, tip, lower, a } of shoots) {
    for (let j = 0; j < (lower ? 5 : 4); j++) {
      const phase = a * 3.82 + j * 2.1
      const turn = a + 1.11 * Math.sin(phase)
      const tilt =
        lower && j >= 3
          ? -0.34 + 0.15 * Math.cos(phase)
          : lower && j === 0
            ? -0.39
            : 0.89 + 0.42 * Math.sin(phase * 1.4)
      center.lerpVectors(root, tip, j === 0 ? 0.31 : lower && j >= 3 ? 0.72 : 0.94 - 0.14 * (j - 1))
      u.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt))
      right.set(Math.cos(turn), 0, -Math.sin(turn)).applyAxisAngle(u, 0.94 * Math.cos(phase * 2.1))
      // The fan's light follows the rounded canopy, as on the street
      // trees. Individual cards can face down even on the sunny crown.
      n.set(Math.sin(a), lower ? 0.12 : 0.6 + (tip.y - 8.84) * 2, Math.cos(a)).normalize()
      face.crossVectors(right, u)
      if (face.dot(n) < 0) {
        right.negate()
        face.negate()
      }
      n.addScaledVector(face, 0.4).normalize()
      right.multiplyScalar(0.18 + 0.032 * Math.sin(phase))
      u.multiplyScalar(lower && j === 0 ? 0.147 : 0.204)
      attached(1.24 + 0.48 * Math.sin(phase) + (lower ? 0 : 0.62))
    }
  }
  for (const { path, count, a } of runs) {
    for (let j = 0; j < count; j++) {
      const phase = j * 2.4 + 3.31 * a
      const t = (j + 0.15 + 0.14 * Math.cos(phase)) / (count - 0.6)
      const k = Math.floor(3 * t)
      center.lerpVectors(path[k + 1], path[k + 2], t * 3 - k)
      const turn = a + 1.27 * Math.sin(phase)
      const tilt = 0.19 + 0.49 * Math.sin(phase + j * 0.22)
      u.set(Math.sin(turn) * tilt, -1, Math.cos(turn) * tilt).normalize()
      right.set(-Math.cos(turn), 0, Math.sin(turn)).applyAxisAngle(u, 0.5 * Math.cos(phase))
      n.crossVectors(right, u)
      const width = 0.089 - 0.035 * t + 0.059 * Math.sin(Math.PI * t) + 0.027 * Math.cos(phase)
      right.multiplyScalar(width)
      u.multiplyScalar(0.132 + 0.024 * Math.cos(j * 1.78))
      attached(0.97 + 0.32 * Math.cos(phase))
    }
  }
  if (id !== count) throw Error('Check Primavera spray count')
  mesh.boundingSphere = new T.Sphere(new T.Vector3(site.x, 4.9, site.z), 14.5)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.userData.customFinish = true
  mesh.renderOrder = 1
  mesh.name = 'Primavera · baskets and trailing ivy'
  scene.add(mesh)
  // Repeat the four distinct fields across the 32 roof bays.
  const glassMesh = new T.InstancedMesh(glass(), opal(), 8)
  glassMesh.castShadow = glassMesh.receiveShadow = true
  glassMesh.name = 'Primavera · cast glass lenses'
  glassMesh.userData.customFinish = true
  for (let j = 0; j < 8; j++)
    glassMesh.setMatrixAt(
      j,
      new T.Matrix4()
        .makeRotationY(((-entranceBearing + 45 * j) * Math.PI) / 180)
        .setPosition(site.x, 0, site.z),
    )
  scene.add(glassMesh)
}
