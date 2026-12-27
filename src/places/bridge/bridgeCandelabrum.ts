import { pressed } from '../../renderer/pressedGlass.ts'
import { bronzeGroup } from './ronde.ts'
import { smooth } from '../../geometry/normals.ts'
import * as T from 'three'
import { closeCity, reflectedCity } from '../../kit/kit.ts'

// Rol 751 (SW quadrant), checked against the silhouette in 753. For the
// return of the lanterns, foliage, flutes and bronze group see Grandmont,
// commons:File:0_Lampadaire_du_Pont_Alexandre_III_-_Ronde_des_amours.JPG.
// Measurements relative to the deck are estimates. No photographic textures.
type Detail = 0 | 1 | 2
export type Knot = [number, number, number, number, number?] // x,y,z,radius, optional second radius
const tau = Math.PI * 2
const { sin, cos } = Math
const bronze = 0x6e635b,
  aged = 0x63584d,
  high = 0x756453,
  glass = 0x9da4a6
const cast = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.37, metalness: 0.63 })
const lime = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 })

// Mip-filtered pitting and oxidation. Both meshes and instances sample
// casting-local coordinates, so the texture is stationary in the mirrors.
const grain = new Uint8Array(128 * 128 * 4)
const pores = new T.DataTexture(grain, 128, 128)
let seed = 751
for (let i = 0; i < grain.length; i++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  grain[i] = seed >>> 24
}
pores.generateMipmaps = true
pores.wrapS = pores.wrapT = T.RepeatWrapping
pores.minFilter = T.LinearMipmapLinearFilter
pores.magFilter = T.LinearFilter
pores.needsUpdate = true
for (const m of [cast, lime]) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.pores = { value: pores }
    shader.vertexShader =
      'varying vec3 vCasting, vCastingUp;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvCasting=position; vCastingUp=normal;',
      )
    shader.fragmentShader =
      'varying vec3 vCasting, vCastingUp; uniform sampler2D pores;\n' +
      'vec3 pored(vec3 p,vec3 s){return texture2D(pores,p.zy).rgb*s.x+texture2D(pores,p.xz).rgb*s.y+texture2D(pores,p.xy).rgb*s.z;}\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      // Laid on from three sides. One slanting projection drew the pits out into
      // stripes, like the grain of wood.
      vec3 side=pow(abs(normalize(vCastingUp)),vec3(4.));
      side/=side.x+side.y+side.z;
      vec3 pits=(pored(vCasting*1.85,side)+pored(vCasting.yzx*1.15,side.yzx)-1.)*.66;
      vec3 stain=pored(vCasting*.307,side)-.5;
      float age=pored(vCasting*.071,side).g-.5+stain.g*.53+pits.b*.51;
      vec3 oxide=mix(diffuseColor.rgb,vec3(.056,.085,.071),smoothstep(.05,.57,age)*.85);
      diffuseColor.rgb=mix(diffuseColor.rgb,oxide,metalness);
      diffuseColor.rgb*=1.+(pits.r*.42+stain.b*.34+age*.47)*(.49+metalness);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      normal=normalize(normal+pits*.055+stain*.048);
      roughnessFactor=clamp(roughnessFactor+age*.16+pits.g*.18,.22,1.);
    `,
        )
  }
}

const axis = new T.Vector3(),
  u = new T.Vector3(),
  v = new T.Vector3(),
  tone = new T.Color()
const circles = new Map<number, Float64Array>()
function circle(sides: number) {
  let ring = circles.get(sides)
  if (!ring) {
    ring = new Float64Array(sides * 2)
    for (let i = 0; i < sides; i++) {
      ring[i * 2] = cos((tau * i) / sides)
      ring[i * 2 + 1] = sin((tau * i) / sides)
    }
    circles.set(sides, ring)
  }
  return ring
}

// Loft rings along a variable section. Carry one tangent-plane axis along
// the sweep so that narrow leaves keep their edge through an overturned tip.
export class Foundry {
  p: Float32Array
  c: Float32Array
  index: Uint16Array
  used = 0
  written = 0
  // Keep semantic cross-sections attached to the actual casting. Only
  // measurement tools dereference these rings, after all pose transforms.
  marks: Record<string, [number, number]> = {}
  mark(id: string, ring: number, sides: number) {
    this.marks[id] = [this.used / 3 + ring * sides, sides]
  }
  yaw = 0
  readonly lenses: boolean
  constructor(detail: Detail, capacity: number, lenses = false) {
    this.lenses = lenses
    this.p = new Float32Array(3 * capacity)
    this.c = new Float32Array(3 * capacity)
    this.index = new Uint16Array(6 * capacity)
    this.detail = detail
    this.density = 0.25 * (1 << detail)
  }
  detail: Detail
  density: number
  sides(n: number) {
    return Math.max(4, Math.round(n * this.density))
  }
  sweep(knots: Knot[], color: number, sides: number, flute = 0, amount = 0, angle = 0) {
    tone.setHex(color)
    const ring = circle(sides)
    if (this.used + 3 * sides * knots.length > this.p.length)
      throw Error('Section exceeds casting capacity')
    const start = this.used / 3
    const nx = cos(this.yaw),
      nz = -sin(this.yaw)
    for (let i = 0; i < knots.length; i++) {
      const k = knots[i],
        a = knots[i - 1] ?? k,
        b = knots[i + 1] ?? k
      axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      if (!i) u.set(Math.abs(axis.x) > 0.9 ? 0 : 1, 0, Math.abs(axis.x) > 0.9 ? 1 : 0)
      v.crossVectors(axis, u).normalize()
      u.crossVectors(v, axis)
      const base = this.used / 3
      for (let j = 0; j < sides; j++) {
        const t = (tau * j) / sides + angle,
          f = flute ? cos(t * flute) : 0
        const w = (angle ? cos(t) : ring[2 * j]) * k[3] * (1 + amount * f),
          d = (angle ? sin(t) : ring[2 * j + 1]) * (k[4] ?? k[3]) * (1 + amount * f)
        const x = k[0] + u.x * w + v.x * d,
          z = k[2] + u.z * w + v.z * d
        const cursor = this.used
        this.p[cursor] = x * nx - z * nz
        this.p[cursor + 1] = k[1] + u.y * w + v.y * d
        this.p[cursor + 2] = x * nz + z * nx
        const wear = 1 + 0.17 * f
        this.c[cursor] = tone.r * wear
        this.c[cursor + 1] = tone.g * wear
        this.c[cursor + 2] = tone.b * wear
        this.used += 3
        if (i) {
          const a = base + j,
            b = base + ((j + 1) % sides)
          this.strip(a - sides, b - sides, a, a, b - sides, b)
        }
      }
    }
    // Close each casting, even the narrow ends seen from underneath.
    const end = this.used / 3 - sides
    for (let j = 1; j < sides - 1; j++) {
      this.strip(start, start + j + 1, start + j, end, end + j, end + j + 1)
    }
  }
  strip(a: number, b: number, c: number, d: number, e: number, f: number) {
    const k = this.written
    this.index[k] = a
    this.index[k + 1] = b
    this.index[k + 2] = c
    this.index[k + 3] = d
    this.index[k + 4] = e
    this.index[k + 5] = f
    this.written += 6
  }
  // The arms turn by exact quarter- or half-turns. Copy vertices, indices
  // and colours, preserving the original ring order and the hand poses.
  repeat(first: number, offset: number, count: number) {
    const length = this.used - first,
      n = this.written - offset
    if (this.used + length * (count - 1) > this.p.length) throw Error('Arm exceeds casting capacity')
    for (let j = 1; j < count; j++) {
      const a = (tau * j) / count,
        c = cos(a),
        s = sin(a)
      const ptr = this.used
      this.c.set(this.c.subarray(first, first + length), ptr)
      for (let i = first; i < first + length; i += 3) {
        if (this.lenses) {
          this.c[ptr + i - first] = this.c[i] * c + this.c[i + 2] * s
          this.c[ptr + i - first + 2] = this.c[i + 2] * c - this.c[i] * s
        }
        const x = this.p[i],
          z = this.p[i + 2]
        this.p[this.used++] = x * c + z * s
        this.p[this.used++] = this.p[i + 1]
        this.p[this.used++] = z * c - x * s
      }
      const base = (ptr - first) / 3
      for (let k = offset; k < offset + n; k++) this.index[this.written++] = this.index[k] + base
    }
  }
  turn(
    x: number,
    z: number,
    profile: number[][],
    color: number,
    n: number,
    flute = 0,
    amount = 0,
    angle = 0,
  ) {
    this.sweep(
      profile.map(([y, r]) => [x, y, z, r]),
      color,
      n,
      flute,
      amount,
      angle,
    )
  }
  boss(x: number, y: number, z: number, r: number, h: number, d: number, col = bronze, n = 10) {
    const path: Knot[] = []
    const count = this.sides(n)
    const rows = Math.max(3, Math.ceil(count * 0.6))
    for (let i = 0; i <= rows; i++) {
      const t = Math.PI * (i / rows - 0.5),
        a = Math.max(0.03, cos(t))
      path.push([x, y + h * sin(t), z, r * a, d * a])
    }
    this.sweep(path, col, count)
  }
  geometry() {
    const geom = new T.BufferGeometry()
    const p = this.p.subarray(0, this.used),
      index = this.index.subarray(0, this.written)
    geom.setAttribute('position', new T.BufferAttribute(p, 3))
    geom.setAttribute(
      this.lenses ? 'lens' : 'color',
      new T.BufferAttribute(this.c.subarray(0, this.used), 3),
    )
    geom.setAttribute('normal', new T.BufferAttribute(smooth(p, index), 3))
    geom.setIndex(new T.BufferAttribute(index, 1))
    geom.userData.marks = this.marks
    return geom
  }
  finish(mat: T.Material) {
    const mesh = new T.Mesh(this.geometry(), mat)
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}

// The principal globe sits on an openwork basket. Rol 751 resolves light
// below its lower rim. The inclined stays, flared clips and folded crest
// follow later photographs. Their hidden returns are estimates.
function principalMetal(b: Foundry, y: number, r: number, width: number) {
  const fine = b.detail === 2
  const form = (pairs: number[][]) =>
    pairs.map(([v, w]) => [y + v * r + (r > 0.5 && v > 1.14 ? (v - 1.14) * 0.16 : 0), width * w])
  b.turn(
    0,
    0,
    form([
      [-1.705, 0.153],
      [-1.639, 0.181],
      [-1.593, 0.338],
      [-1.548, 0.359],
      [-1.531, 0.255],
    ]),
    bronze,
    b.sides(16),
  )
  b.turn(
    0,
    0,
    form([
      [-1.222, 0.49],
      [-1.194, 0.59],
      [-1.14, 0.616],
      [-1.089, 0.596],
    ]),
    bronze,
    b.sides(16),
  )

  // Bend each stay out under the lip. Pair the feet with the glazing bars.
  const foot = b.used,
    base = b.written
  for (const side of [-1, 1]) {
    b.yaw = (tau * (45 + 13 * side)) / 360
    b.sweep(
      [
        [0, y - 1.579 * r, 0.285 * width, 0.056 * width, 0.045 * width],
        [0, y - 1.522 * r, 0.374 * width, 0.035 * width, 0.04 * width],
        ...(fine ? [[0, y - 1.305 * r, 0.453 * width, 0.036 * width, 0.032 * width] as Knot] : []),
        [0, y - 1.224 * r, 0.537 * width, 0.079 * width, 0.068 * width],
        [0, y - 1.145 * r, 0.601 * width, 0.043 * width, 0.036 * width],
      ],
      bronze,
      b.sides(6),
    )
  }
  b.yaw = 0
  b.repeat(foot, base, 4)

  // Octagonal eaves and two small shelves below the finial.
  b.turn(
    0,
    0,
    form([
      [0.503, 0.87],
      [0.558, 0.955],
      [0.611, 0.967],
      [0.629, 0.927],
      [0.653, 0.948],
      [0.819, 0.681],
      [0.872, 0.523],
      [0.921, 0.524],
      [0.943, 0.421],
      [0.987, 0.323],
      [1.026, 0.299],
      [1.078, 0.369],
      [1.121, 0.312],
      [1.138, 0.232],
    ]),
    bronze,
    8,
    0,
    0,
    tau / 16,
  )

  // Slant the flutes around the swell. Keep the crown of the bud above
  // the centre of the upright. The reverse of the fold is inferred.
  const start = b.used
  b.turn(
    0,
    0,
    form([
      [1.115, 0.202],
      [1.161, 0.259],
      [1.24, 0.31],
      [1.324, 0.292],
      [1.42, 0.207],
      [1.468, 0.137],
      [1.529, 0.173],
      [1.613, 0.134],
      [1.655, 0.158],
      [1.743, 0.071],
      [1.79, 0.014],
    ]),
    high,
    fine ? 24 : 12,
    fine ? 6 : 4,
    fine ? 0.118 : 0.081,
  )
  for (let p = start; p < b.used; p += 3) {
    const x = b.p[p],
      z = b.p[p + 2],
      a = 1.31 * ((b.p[p + 1] - y) / r - 1.115)
    b.p[p] = x * cos(a) + z * sin(a)
    b.p[p + 2] = z * cos(a) - x * sin(a)
  }

  // A shell spreads out from the rim over each broad light. Separate,
  // overlapping flutes keep the scallops distinct along its upper edge.
  const clip = b.used,
    offset = b.written
  const lobes = fine ? 2 : 1
  for (let i = -lobes; i <= lobes; i++) {
    const t = i / lobes,
      a = Math.abs(t),
      w = width * (fine ? 0.062 : 0.117)
    b.sweep(
      [
        [0.061 * t * width, y + 0.529 * r, 0.878 * width, w * 0.53, 0.043 * width],
        [0.109 * t * width, y + 0.61 * r, 0.953 * width, w * 0.81, 0.062 * width],
        [0.161 * t * width, y + 0.752 * r, 0.988 * width, w, 0.051 * width],
        [0.169 * t * width, y + (0.894 - 0.056 * a) * r, 0.96 * width, w, 0.054 * width],
        [0.151 * t * width, y + (0.954 - 0.066 * a) * r, 0.89 * width, w * 0.67, 0.031 * width],
      ],
      high,
      b.sides(6),
    )
  }
  b.repeat(clip, offset, 4)
}

function lantern(b: Foundry, g: Foundry, z: number, y: number, r: number, principalWidth = 0) {
  const fine = b.detail === 2
  const principal = principalWidth > 0
  // The corner standard alone has a broad lower swell. Keep the simpler twin-arm lights independent.
  const large = principal && r > 0.5
  const cuts = principal ? 8 : 4
  // Angular shoulders, convex prismatic lenses, waist and flared lower panes.
  const body = principal
    ? [
        [-1.17, 0.52],
        [-1.03, 0.637],
        [-0.82, 0.654],
        [-0.62, 0.83],
        [-0.51, 0.923],
        [-0.41, large ? 0.982 : 0.97],
        [-0.24, large ? 1.015 : 1],
        [0, 1],
        [0.18, large ? 0.94 : 0.96],
        [0.45, 0.87],
        [0.64, 0.84],
      ]
    : [
        [-1.35, y > 5 ? 0.473 : 0.37],
        [-1.13, y > 5 ? 0.593 : 0.544],
        [-0.97, y > 5 ? 0.603 : 0.6],
        [-0.84, y > 5 ? 0.652 : 0.718],
        [-0.58, 0.78],
        [-0.36, 0.93],
        [-0.1, 1],
        [0.16, 0.99],
        [0.41, 0.91],
        [0.62, 0.76],
        [0.68, 0.65],
      ]
  const side = !principal && y > 5
  const width = principalWidth || r
  const form = (pairs: number[][]) => pairs.map(([v, w]) => [y + v * r, width * w])
  const pane = form(body)
  // In both standards four broad faces alternate with narrower corner
  // lights. From the diagonal a corner reads as 22% of the globe width.
  const bearing = (j: number) =>
    principal
      ? ((Math.floor(j / 2) + 0.5) * tau) / 4 + ((j % 2 ? 1 : -1) * tau * 13) / 360
      : ((j + 0.5) * tau) / 4 - b.yaw
  g.yaw = b.yaw
  const broad = (principal ? [1, large ? 9 : 13, large ? 30 : 36] : [2, 4, 18])[b.detail]
  const narrow = principal ? [1, 2, 4][b.detail] : broad
  const sides = ((broad + narrow) * cuts) / 2
  const belt = principal ? 4 : 3
  const panels: number[][] = []
  const start = g.used
  for (let i = 0; i < pane.length; i++) {
    const [h, w] = pane[i]
    if (!b.detail && ![0, principal ? 2 : 1, belt, 6, 8, 10].includes(i)) continue
    if (fine && i > 0) {
      const [h0, w0] = pane[i - 1]
      const n = principal ? 4 : 2
      // Preserve the waist and hard folds below it. Above it the
      // casting swells continuously between the measured rings. A
      // straight subdivision leaves a flat band across the highlight.
      const slope = (lo: number, hi: number) => (pane[hi][1] - pane[lo][1]) / (pane[hi][0] - pane[lo][0])
      const startSlope = i <= belt ? 0 : slope(Math.max(belt, i - 2), i)
      const endSlope = slope(i - 1, Math.min(pane.length - 1, i + 1))
      for (let j = 1; j < n; j++) {
        const t = j / n
        const bend =
          i <= belt
            ? 0
            : t *
              (1 - t) *
              ((1 - t) * ((h - h0) * startSlope - (w - w0)) - t * ((h - h0) * endSlope - (w - w0)))
        panels.push([h0 + (h - h0) * t, w0 + (w - w0) * t + bend])
      }
    }
    panels.push([h, w])
  }
  g.turn(0, z, panels, glass, sides)
  const cx = z * sin(b.yaw),
    cz = z * cos(b.yaw)
  let column = 0
  for (let j = 0; j < cuts; j++) {
    const corner = principal && j % 2 === 0
    const span = corner ? narrow : broad
    for (let k = 0; k < span; k++, column++) {
      const t = k / span
      const theta = bearing(j) + t * (bearing(j + 1) - bearing(j)) + b.yaw
      const dx = sin(theta),
        dz = cos(theta)
      for (let i = 0; i < panels.length; i++) {
        const [h, w] = panels[i]
        let d = w
        if (b.detail && principal && !corner) {
          const rho = Math.hypot(2 * t - 1, ((h - y) / r + 0.04) * 1.92)
          // The broad swell and boss survive a profile view. The smaller
          // radial facets are integrated in the lens shader at all levels.
          d += r * (0.012 * Math.max(0, 1 - rho * rho) + 0.044 * Math.max(0, 1 - rho * rho * 17))
        }
        const p = start + 3 * (i * sides + column)
        // Glass uses the colour storage for coordinates relative to the
        // centre of each globe. Offset the smaller lights by four radii
        // to distinguish their fan pattern. The four plain tubes use zero.
        g.c[p] = (d * dx) / width
        g.c[p + 1] = (h - y) / r + (principal ? 0 : 4)
        g.c[p + 2] = (d * dz) / width
        g.p[p] = cx + d * dx
        g.p[p + 2] = cz + d * dz
      }
    }
    // Keep the uprights in every level. Coarse castings combine the cap
    // and finial in one profile and retain only the larger ring.
    b.sweep(
      (b.detail ? pane : panels).map(([h, d]) => [
        d * sin(bearing(j)),
        // Seat the tops inside the octagonal drip, below its bevel.
        principal && b.detail ? Math.min(h, y + 0.58 * r) : h,
        z + d * cos(bearing(j)),
        r * (y > 5 && !principal ? 0.06 : 0.049),
      ]),
      bronze,
      b.detail ? b.sides(6) : 3,
    )
  }
  if (!b.detail) {
    b.turn(
      0,
      z,
      form([
        [-1.69, 0.22],
        [-1.432, 0.55],
        [-1.256, 0.43],
        [-1.077, 0.659],
        [-1.002, 0.709],
      ]),
      bronze,
      5,
    )
    b.turn(
      0,
      z,
      form([
        [0.465, 1.001],
        [0.694, 0.94],
        [0.725, 0.603],
        [0.917, 0.57],
        [1.01, 0.265],
        [1.125, 0.204],
        [1.241, 0.349],
        [1.427, 0.237],
        [1.571, 0.154],
        [1.79, 0.033],
      ]),
      bronze,
      6,
    )
    const [h, w] = pane[belt]
    b.turn(
      0,
      z,
      [
        [h - 0.052 * r, w + 0.043 * r],
        [h + 0.052 * r, w + 0.084 * r],
      ],
      bronze,
      8,
    )
    return
  }
  if (principal) principalMetal(b, y, r, width)
  else {
    b.turn(
      0,
      z,
      form([
        [-1.69, 0.2],
        [-1.54, side ? 0.23 : 0.28],
        [-1.49, side ? 0.32 : 0.46],
        [-1.4, side ? 0.37 : 0.49],
        [-1.33, side ? 0.43 : 0.34],
        [side ? -1.286 : -1.19, 0.53],
        [side ? -1.255 : -1.12, 0.56],
        [side ? -1.254 : -1.11, 0.02],
      ]),
      bronze,
      b.sides(side && !fine ? 14 : 20),
    )
    b.turn(
      0,
      z,
      form([
        [0.466, 0.02],
        [0.486, side ? 0.875 : 0.923],
        [0.625, side ? 0.892 : 0.951],
        [0.69, side ? 0.812 : 0.9],
        [0.77, 0.63],
        [0.9, 0.56],
        [0.95, 0.6],
        [1, 0.38],
        [1.14, 0.32],
        [1.17, 0.12],
      ]),
      bronze,
      b.sides(side && !fine ? 14 : 20),
    )
    if (side && fine)
      for (let i = 0; i < 4; i++) {
        const a = (tau * i) / 4
        b.sweep(
          [
            [0.223 * r * sin(a), y + 1.186 * r, z + 0.223 * r * cos(a), 0.024],
            [0.239 * r * sin(a), y + 1.335 * r, z + 0.239 * r * cos(a), 0.027],
            [0.258 * r * sin(a), y + 1.411 * r, z + 0.258 * r * cos(a), 0.021],
            [0.337 * r * sin(a), y + 1.43 * r, z + 0.337 * r * cos(a), 0.018],
            [0.374 * r * sin(a), y + 1.361 * r, z + 0.374 * r * cos(a), 0.011],
          ],
          aged,
          6,
        )
      }
    b.turn(
      0,
      z,
      form([
        [1.1, 0.205],
        [1.22, 0.302],
        [1.36, 0.25],
        [1.47, 0.13],
        [1.57, 0.171],
        [1.72, 0.102],
        [1.79, 0.006],
      ]),
      high,
      b.sides(side ? (fine ? 21 : 18) : 28),
      fine ? 7 : 0,
      0.1,
    )
  }
  for (let j = 0; j < cuts; j++) {
    const t = bearing(j)
    if (fine || principal) {
      if (!principal)
        b.boss(
          0.84 * r * sin(t),
          y + 0.75 * r,
          z + 0.84 * r * cos(t),
          r * (side ? 0.096 : 0.121),
          r * (side ? 0.194 : 0.16),
          r * (side ? 0.083 : 0.103),
          high,
          8,
        )
      b.boss(
        pane[belt][1] * sin(t),
        pane[belt][0],
        z + pane[belt][1] * cos(t),
        r * 0.073,
        r * 0.074,
        r * 0.073,
        high,
        7,
      )
    }
  }
  for (const [i, h] of [
    [side ? 0 : 1, side ? 0.052 : 0.063],
    [belt, 0.045],
  ]) {
    const [a, d] = pane[i]
    b.turn(
      0,
      z,
      [
        [a - r * h, d],
        [a - r * h * 0.72, d + r * 0.053],
        [a + r * h * 0.72, d + r * 0.053],
        [a + r * h, d],
      ],
      bronze,
      cuts * (fine ? 5 : 2),
    )
  }
}

// Acanthus blades following the elbow and the four short upright glass tubes.
function branch(b: Foundry, g: Foundry, big: boolean) {
  const r = big ? 1.31 : 0.61,
    y = big ? 6.74 : 2.8
  b.yaw = big ? tau / 8 : 0
  const arm = (path: number[][], tone: number, n = 10, skip: number[] = []) =>
    b.sweep(
      path
        .filter((_, i) => b.detail || !skip.includes(i))
        .map(([z, h, a, d]) => [0, y + h, z * r, a, d]),
      tone,
      b.sides(n),
      big && b.detail === 2 ? 3 : 0,
      big && b.detail === 2 ? 0.102 : 0,
    )
  arm(
    [
      [0.03, -1.15, 0.15],
      [0.22, -0.94, 0.13],
      [0.4, -0.83, big ? 0.125 : 0.099, big ? 0.077 : 0.099],
      [0.63, -0.85, big ? 0.099 : 0.085, big ? 0.054 : 0.085],
      [0.8, -0.87, big ? 0.052 : 0.065],
      [0.92, -0.84, 0.066],
      ...(big
        ? [
            [0.961, -0.806, 0.044],
            [0.989, -0.748, 0.05],
          ]
        : [[0.97, -0.78, 0.074]]),
      [1, -0.685, big ? 0.054 : 0.085],
      [1, -0.57, big ? 0.069 : 0.112],
      [1, -0.54, big ? 0.132 : 0.145],
      [1, big ? -0.515 : -0.49, big ? 0.152 : 0.15],
      [1, big ? -0.49 : -0.44, big ? 0.039 : 0.061],
      [1, -0.36, big ? 0.037 : 0.052],
    ],
    bronze,
    big ? 12 : 14,
    [1, 3, 5, 8, 11],
  )
  if (b.detail) {
    arm(
      [
        [0.09, -1.13, 0.034],
        [0.17, -0.9, 0.095, 0.08],
        [0.32, -0.785, 0.108, 0.055],
        [0.51, -0.77, 0.131, 0.05],
        ...(big
          ? [
              [0.598, -0.823, 0.104, 0.049],
              [0.682, -0.811, 0.1, 0.048],
              [0.736, -0.768, 0.075, 0.046],
              [0.738, -0.721, 0.066, 0.031],
              [0.718, -0.685, 0.062, 0.031],
              [0.684, -0.681, 0.042, 0.021],
              [0.657, -0.705, 0.029, 0.016],
              [0.65, -0.742, 0.01],
            ]
          : [
              [0.65, -0.79, 0.084, 0.035],
              [0.72, -0.735, 0.061, 0.036],
              [0.69, -0.664, 0.047],
              [0.61, -0.679, 0.032],
              [0.62, -0.72, 0.009],
            ]),
      ],
      high,
    )
    arm(
      [
        [0.28, -0.85, 0.022],
        [0.42, -0.86, 0.105, 0.051],
        [0.52, -0.93, 0.077, 0.04],
        ...(big
          ? [
              [0.555, -0.986, 0.051, 0.031],
              [0.528, -1.023, 0.042, 0.023],
              [0.503, -1.011, 0.024, 0.016],
              [0.489, -0.972, 0.007],
            ]
          : [
              [0.58, -1.01, 0.045, 0.032],
              [0.62, -0.975, 0.005],
            ]),
      ],
      bronze,
    )
    if (b.detail === 2)
      for (const s of [-1, 1]) {
        b.sweep(
          [
            [s * 0.06, y - 0.95, r * 0.19, 0.02],
            [s * 0.095, y - 0.84, r * 0.33, 0.04],
            [s * 0.125, y - 0.82, r * 0.44, 0.046],
            [s * 0.12, y - 0.87, r * 0.61, 0.03],
            [s * 0.09, y - 0.93, r * 0.74, 0.005],
          ],
          high,
          7,
        )
        if (!big)
          for (let k = 0; k < 6; k++)
            b.boss(s * 0.06, y - 0.846 + 0.048 * k, r * (0.91 + 0.016 * k), 0.017, 0.02, 0.021, high, 6)
      }
  }
  if (big && b.detail) {
    // Scroll foot returns to the shelf below the rising acanthus.
    arm(
      [
        [0.091, -1.055, 0.117, 0.078],
        [0.163, -1.144, 0.093, 0.054],
        [0.223, -1.165, 0.074, 0.033],
        [0.26, -1.108, 0.043, 0.03],
        [0.243, -1.049, 0.037, 0.022],
        [0.205, -1.067, 0.029, 0.019],
        [0.232, -1.158, 0.029],
        [0.266, -1.257, 0.041],
        [0.251, -1.33, 0.028],
        [0.201, -1.375, 0.025],
      ],
      aged,
      7,
    )
    // Tall blade and the two serrated returns under the elbow.
    arm(
      [
        [0.36, -0.83, 0.049],
        [0.463, -0.854, 0.098, 0.082],
        [0.532, -0.946, 0.095, 0.054],
        [0.615, -1.033, 0.048, 0.026],
        [0.672, -0.996, 0.007],
      ],
      high,
      7,
    )
    for (const side of [-1, 1]) {
      b.sweep(
        [
          [side * 0.064, y - 1.21, 0.141 * r, 0.062],
          [side * 0.078, y - 0.937, 0.198 * r, 0.098, 0.068],
          [side * 0.125, y - 0.741, 0.318 * r, 0.119, 0.074],
          [side * 0.093, y - 0.706, 0.375 * r, 0.086, 0.036],
          [side * 0.085, y - 0.733, 0.435 * r, 0.042, 0.019],
          [side * 0.066, y - 0.768, 0.451 * r, 0.004],
        ],
        aged,
        b.sides(7),
      )
      b.sweep(
        [
          [side * 0.032, y - 0.843, 0.646 * r, 0.036],
          [side * 0.065, y - 0.799, 0.59 * r, 0.064, 0.04],
          [side * 0.118, y - 0.815, 0.531 * r, 0.074, 0.042],
          [side * 0.144, y - 0.899, 0.478 * r, 0.053, 0.027],
          [side * 0.116, y - 0.99, 0.409 * r, 0.028, 0.017],
          [side * 0.054, y - 1.013, 0.412 * r, 0.004],
        ],
        high,
        b.sides(7),
      )
      if (b.detail !== 2) continue
      b.sweep(
        [
          [side * 0.033, y - 0.854, 0.338 * r, 0.022],
          [side * 0.098, y - 0.812, 0.427 * r, 0.047, 0.022],
          [side * 0.105, y - 0.832, 0.553 * r, 0.049, 0.028],
          [side * 0.078, y - 0.898, 0.641 * r, 0.034, 0.016],
          [side * 0.05, y - 0.926, 0.694 * r, 0.002],
        ],
        high,
        7,
      )
      b.sweep(
        [
          [side * 0.029, y - 0.844, 0.697 * r, 0.017],
          [side * 0.044, y - 0.858, 0.824 * r, 0.019],
          [side * 0.064, y - 0.822, 0.932 * r, 0.024],
          [side * 0.057, y - 0.77, 0.98 * r, 0.024],
          [side * 0.064, y - 0.693, 0.998 * r, 0.023],
          [side * 0.075, y - 0.623, 1 * r, 0.032],
          [side * 0.079, y - 0.548, 1 * r, 0.028],
        ],
        high,
        7,
      )
      b.sweep(
        [
          [side * 0.014, y - 0.842, 0.778 * r, 0.021],
          [side * 0.041, y - 0.772, 0.744 * r, 0.037, 0.023],
          [side * 0.058, y - 0.696, 0.716 * r, 0.047, 0.021],
          [side * 0.046, y - 0.669, 0.687 * r, 0.03, 0.019],
          [side * 0.025, y - 0.69, 0.67 * r, 0.007],
        ],
        high,
        6,
      )
      b.sweep(
        [
          [side * 0.012, y - 0.844, 0.846 * r, 0.018],
          [side * 0.022, y - 0.908, 0.797 * r, 0.018],
          [side * 0.028, y - 0.923, 0.769 * r, 0.022],
          [side * 0.034, y - 0.937, 0.74 * r, 0.018],
          [side * 0.024, y - 0.882, 0.719 * r, 0.01],
        ],
        aged,
        6,
      )
    }
  }
  if (big && b.detail) {
    b.sweep(
      [
        [0, y - 0.875, 0.786 * r, 0.072],
        [0, y - 0.871, 0.805 * r, 0.092],
        [0, y - 0.864, 0.836 * r, 0.097],
        [0, y - 0.86, 0.854 * r, 0.066],
      ],
      bronze,
      b.detail === 2 ? 14 : 5,
    )
    if (b.detail === 2)
      arm(
        [
          [0.605, -0.885, 0.013],
          [0.66, -0.953, 0.014],
          [0.744, -0.951, 0.012],
          [0.78, -0.897, 0.014],
          [0.787, -0.862, 0.017],
        ],
        high,
        7,
      )
  }
  lantern(b, g, r, y, big ? 0.259 : 0.241)
  if (!big) return
  b.yaw += tau / 8
  arm(
    [
      [0.08, -1.07, 0.109],
      [0.31, -0.88, 0.095],
      [0.51, -0.73, 0.061],
      [0.574, -0.585, 0.045],
      [0.58, -0.35, 0.046],
    ],
    bronze,
    10,
    [1, 3],
  )
  if (b.detail) {
    arm(
      [
        [0.15, -1.02, 0.05],
        [0.32, -0.84, 0.11, 0.04],
        [0.44, -0.58, 0.081, 0.039],
        [0.433, -0.52, 0.097, 0.039],
        [0.4, -0.426, 0.079, 0.032],
        [0.368, -0.394, 0.058, 0.016],
        [0.332, -0.407, 0.034, 0.016],
        [0.31, -0.499, 0.005],
      ],
      high,
    )
    arm(
      [
        [0.43, -0.82, 0.07],
        [0.59, -0.66, 0.085, 0.047],
        [0.614, -0.553, 0.107, 0.044],
        [0.641, -0.473, 0.097, 0.031],
        [0.697, -0.448, 0.061, 0.018],
        [0.761, -0.51, 0.004],
      ],
      bronze,
    )
  }
  if (b.detail) {
    // Four overturned scrolls and their projecting lips under the main light.
    b.sweep(
      [
        [0, 6.057, 0.108, 0.063, 0.034],
        [0, 6.411, 0.125, 0.061, 0.026],
        [0, 6.728, 0.16, 0.076, 0.046],
        [0, 6.834, 0.178, 0.111, 0.055],
        [0, 6.887, 0.241, 0.119, 0.045],
        [0, 6.863, 0.299, 0.112, 0.039],
        [0, 6.807, 0.317, 0.099, 0.041],
        [0, 6.754, 0.284, 0.079, 0.038],
        [0, 6.751, 0.236, 0.052, 0.032],
        [0, 6.805, 0.213, 0.039, 0.019],
      ],
      high,
      b.sides(8),
    )
    if (b.detail === 2)
      for (const s of [-1, 1]) {
        b.sweep(
          [
            [s * 0.041, 5.415, 0.185, 0.033],
            [s * 0.079, 5.518, 0.224, 0.052, 0.024],
            [s * 0.115, 5.591, 0.289, 0.067, 0.031],
            [s * 0.142, 5.72, 0.337, 0.046, 0.025],
            [s * 0.106, 5.85, 0.341, 0.04, 0.019],
            [s * 0.07, 5.907, 0.307, 0.021, 0.014],
          ],
          bronze,
          7,
        )
        b.sweep(
          [
            [s * 0.025, 5.845, 0.099, 0.083],
            [s * 0.054, 5.778, 0.18, 0.07, 0.035],
            [s * 0.088, 5.652, 0.213, 0.084, 0.036],
            [s * 0.119, 5.628, 0.277, 0.067, 0.032],
            [s * 0.147, 5.711, 0.302, 0.056, 0.035],
            [s * 0.13, 5.729, 0.263, 0.014],
          ],
          high,
          7,
        )
        b.sweep(
          [
            [s * 0.049, 6.07, 0.088, 0.019],
            [s * 0.055, 6.53, 0.142, 0.021],
            [s * 0.065, 6.741, 0.185, 0.025],
            [s * 0.086, 6.812, 0.176, 0.023],
            [s * 0.09, 6.874, 0.214, 0.018],
            [s * 0.102, 6.878, 0.268, 0.019],
            [s * 0.105, 6.855, 0.304, 0.02],
            [s * 0.109, 6.818, 0.313, 0.022],
            [s * 0.11, 6.777, 0.3, 0.023],
            [s * 0.108, 6.763, 0.26, 0.022],
            [s * 0.106, 6.784, 0.23, 0.02],
            [s * 0.1, 6.818, 0.234, 0.018],
            [s * 0.099, 6.829, 0.262, 0.018],
            [s * 0.096, 6.812, 0.276, 0.014],
            [s * 0.088, 6.802, 0.266, 0.009],
          ],
          bronze,
          7,
        )
        // Leaves arch up against the side of each short glass tube.
        b.sweep(
          [
            [s * 0.017, y - 0.778, 0.48 * r, 0.022],
            [s * 0.048, y - 0.641, 0.538 * r, 0.048, 0.022],
            [s * 0.06, y - 0.5, 0.61 * r, 0.043, 0.024],
            [s * 0.042, y - 0.466, 0.686 * r, 0.022, 0.017],
            [s * 0.019, y - 0.506, 0.722 * r, 0.004],
          ],
          high,
          6,
        )
      }
  }
  g.yaw = b.yaw
  const start = g.used
  if (b.detail)
    b.turn(
      0,
      0.58 * r,
      [
        [y - 0.446, 0.043],
        [y - 0.409, 0.055],
        [y - 0.37, 0.069],
        [y - 0.351, 0.057],
      ],
      bronze,
      b.sides(12),
    )
  g.turn(
    0,
    0.58 * r,
    [
      [y - 0.4, 0.054],
      [y - 0.34, 0.051],
      [y + 0.049, 0.046],
      [y + 0.088, 0.037],
      [y + 0.133, 0.009],
    ],
    glass,
    g.sides(12),
  )
  g.c.fill(0, start, g.used)
}

// Ronde des Amours. The photograph fixes gesture and silhouette, not
// individual features or the obscured rear figures. Alternate the planted
// and lifted steps. Garland samples use the same orbit as the hands.
function ronde(b: Foundry, i: number) {
  const fine = b.detail === 2
  const a = ((i + 0.5) * tau) / 4
  b.yaw = a
  const lean = i % 2 === 0 ? 1 : -1
  const pose = (path: Knot[], n: number) =>
    b.sweep(
      path.map(([x, y, z, r, d]) => [lean * x, y, z, r, d]),
      bronze,
      b.sides(n),
    )
  if (!b.detail) {
    pose(
      [
        [-0.12, 2.19, 0.79, 0.113],
        [0.055, 2.76, 0.81, 0.17],
        [0.08, 3.23, 0.84, 0.256],
        [0, 3.79, 0.78, 0.244],
        [-0.06, 4.03, 0.81, 0.119],
      ],
      20,
    )
    b.boss(-0.12 * lean, 4.2, 0.839, 0.208, 0.24, 0.215, bronze, 20)
    b.sweep(
      [
        [0, 3.77, 0.82, 0.121],
        [0.43, 3.48, 0.82, 0.125],
        [0.714, 3.37, 0.713, 0.08],
        [0.823, 3.77, 0, 0.118],
      ],
      bronze,
      4,
    )
    return
  }
  pose(
    [
      [0.04, 3.05, 0.84, 0.124, 0.122],
      [0.062, 3.14, 0.82, 0.235, 0.19],
      [0.07, 3.26, 0.822, 0.261, 0.209],
      [0.07, 3.38, 0.871, 0.234, 0.21],
      [0.055, 3.46, 0.87, 0.214, 0.183],
      [0.033, 3.565, 0.836, 0.202, 0.168],
      [-0.014, 3.696, 0.828, 0.238, 0.168],
      [-0.04, 3.793, 0.803, 0.259, 0.155],
      [-0.064, 3.878, 0.801, 0.232, 0.143],
      [-0.079, 3.958, 0.819, 0.12, 0.109],
      [-0.092, 4.068, 0.841, 0.105],
    ],
    18,
  )
  for (const s of [-1, 1]) {
    const lift = s === 1 && i === 0
    const ankle = s < 0 ? -0.25 : 0.388
    const thigh = 0.062 + 0.125 * s
    const knee = thigh + 0.124 * s
    const leg: Knot[] = lift
      ? [
          [0.28, 2.69, 1.014, 0.085],
          [0.28, 2.78, 1.027, 0.083],
          [0.284, 2.99, 1.09, 0.12],
          [0.261, 3.065, 1.14, 0.123],
          [0.25, 3.14, 1.195, 0.123],
          [0.22, 3.24, 1.204, 0.142],
          [0.18, 3.233, 1.085, 0.167],
          [0.17, 3.21, 0.962, 0.17],
        ]
      : [
          [ankle, 2.224, 0.87, 0.082],
          [ankle, 2.325, 0.821, 0.077],
          [ankle, 2.48, 0.778, 0.091],
          [knee, 2.62, 0.796, 0.121],
          [knee, 2.721, 0.838, 0.124],
          [knee, 2.813, 0.85, 0.122],
          [knee, 2.905, 0.826, 0.129],
          [thigh, 3.049, 0.797, 0.162],
          [thigh, 3.17, 0.813, 0.167],
          [thigh, 3.251, 0.821, 0.135],
        ]
    b.mark(i + '.knee' + s, lift ? 5 : 4, b.sides(14))
    b.mark(i + '.ankle' + s, 0, b.sides(14))
    pose(leg, 14)
    const [ax, ay, az] = leg[0]
    pose(
      [
        [ax, ay + 0.13, az - 0.033, 0.063],
        [ax, ay + 0.024, az - 0.022, 0.094],
        [ax, ay - 0.026, az + 0.063, 0.098, 0.075],
        [ax + 0.023 * s, ay - 0.041, az + 0.141, 0.099, 0.056],
        [ax + 0.049 * s, ay - 0.049, az + 0.192, 0.028],
      ],
      12,
    )
    b.mark(i + '.shoulder' + s, 1, b.sides(12))
    b.mark(i + '.hand' + s, 7, b.sides(12))
    const el = s < 0 ? 0.09 : -0.075
    pose(
      [
        [-0.024 + s * 0.132, 3.835, 0.797, 0.088],
        [-0.04 + s * 0.211, 3.811, 0.811, 0.129],
        [-0.014 + s * 0.3, 3.747, 0.831, 0.119],
        [s * 0.391, 3.668 + el, 0.861, 0.098],
        [s * 0.461, 3.609 + el, 0.919, 0.091],
        [s * 0.519, 3.57 + el, 0.94, 0.077],
        [s * 0.546, 3.542 + el, 0.937, 0.059],
        [s * 0.572, 3.493 + el, 0.906, 0.078],
        [s * 0.59, 3.466 + el, 0.88, 0.026],
      ],
      12,
    )
    if (fine)
      for (let j = 0; j < 4; j++) {
        const x = (0.533 + j * 0.026) * s
        pose(
          [
            [x, 3.54 + el, 0.944, 0.021],
            [x + 0.016 * s, 3.49 + el, 0.98, 0.019],
            [x + 0.016 * s, 3.445 + el, 0.97, 0.014],
            [x, 3.431 + el, 0.944, 0.007],
          ],
          6,
        )
      }
  }
  // Build the cranium and ringlets in a local frame inclined outward.
  b.mark(i + '.head', 4, b.sides(20))
  const startHead = b.used
  const x = -0.117 * lean
  b.sweep(
    [
      [x, 3.962, 0.932, 0.043, 0.063],
      [x, 4, 0.943, 0.097, 0.119],
      [x, 4.064, 0.912, 0.154, 0.165],
      [x, 4.13, 0.904, 0.178, 0.18],
      [x, 4.195, 0.884, 0.178, 0.181],
      [x, 4.275, 0.88, 0.178, 0.182],
      [x, 4.359, 0.87, 0.14],
      [x, 4.406, 0.85, 0.02],
    ],
    bronze,
    b.sides(20),
  )
  b.boss(x, 4.292, 0.844, 0.199, 0.172, 0.207, bronze, 16)
  if (fine) {
    for (const s of [-1, 1]) {
      b.boss(x + s * 0.173, 4.123, 0.87, 0.037, 0.055, 0.037, bronze, 8)
      b.boss(x + s * 0.065, 4.142, 1.046, 0.04, 0.013, 0.018, aged, 10)
      b.sweep(
        [
          [x + s * 0.016, 4.144, 1.057, 0.016],
          [x + s * 0.061, 4.162, 1.046, 0.019],
          [x + s * 0.106, 4.149, 1.025, 0.008],
        ],
        bronze,
        8,
      )
    }
    b.sweep(
      [
        [x, 4.147, 1.053, 0.019],
        [x, 4.084, 1.094, 0.029],
        [x, 4.068, 1.087, 0.032],
        [x, 4.068, 1.044, 0.016],
      ],
      bronze,
      10,
    )
    b.boss(x, 4.036, 1.069, 0.041, 0.014, 0.017, bronze, 10)
  }
  // Retain the silhouette on the 751 plate. Individual fingers and eyes
  // disappear at this distance but the carved curls remain a visible contour.
  const locks = fine ? 15 : 9,
    samples = fine ? 8 : 4
  for (let j = 0; j < locks; j++) {
    const path: Knot[] = []
    for (let k = 0; k <= samples; k++) {
      const t = k / samples,
        angle = (j * tau) / locks + t * 0.24 + sin(10 * t + j) * 0.14
      const h = t * (1.63 + 0.51 * (1 - cos(angle)))
      const r = (0.213 + 0.011 * sin(j * 5 + t * 15)) * sin(h)
      path.push([
        x + sin(angle) * r,
        4.266 + cos(h) * 0.183 + 0.021 * sin(j * 3 + 5 * t),
        0.847 + cos(angle) * r,
        0.006 + (0.041 + 0.009 * sin(t * 15 + j)) * sin(Math.PI * t),
      ])
    }
    b.sweep(path, bronze, fine ? 6 : 4)
  }
  // Heads turn and incline toward adjacent dancers.
  const turn = lean * (i % 2 ? 0.57 : 0.34),
    tilt = i % 2 ? 0.35 : 0.08
  for (let k = startHead; k < b.used; k += 3) {
    const u = b.p[k] * cos(a) - b.p[k + 2] * sin(a) - x
    const v = b.p[k + 1] - 3.985
    const w = b.p[k] * sin(a) + b.p[k + 2] * cos(a) - 0.88
    const d = w * cos(tilt) + v * sin(tilt)
    const X = x + u * cos(turn) + d * sin(turn),
      Z = 0.88 + d * cos(turn) - u * sin(turn)
    b.p[k] = X * cos(a) + Z * sin(a)
    b.p[k + 1] = 3.985 + v * cos(tilt) - w * sin(tilt)
    b.p[k + 2] = Z * cos(a) - X * sin(a)
  }
  // Festoon suspended between adjacent hands.
  const garland: Knot[] = []
  for (let j = 0; j <= 12; j++) {
    const t = j / 12,
      p = 0.47 + 0.631 * t,
      h = 3.516 - 0.21 * sin(t * Math.PI) - 0.079 * lean,
      d = 1.035
    garland.push([d * sin(p), h, d * cos(p), 0.065 + 0.022 * sin(j * 4)])
    if (fine) {
      const r = d + 0.033 + 0.018 * sin(5 * j)
      b.boss(r * sin(p), h + 0.01 * sin(j * 2), r * cos(p), 0.044, 0.047, 0.04, high, 7)
      b.sweep(
        [
          [d * sin(p), h, d * cos(p), 0.012],
          [r * sin(p), h - 0.047, r * cos(p), 0.04, 0.022],
          [(r + 0.015) * sin(p), h - 0.093 + 0.032 * sin(j * 3.31), (r + 0.035) * cos(p + 0.054), 0.004],
        ],
        bronze,
        6,
      )
    }
  }
  b.sweep(garland, bronze, b.sides(10))
  // Fish rising over the projecting lower rim between the figures.
  b.yaw = a + tau / 8
  b.sweep(
    [
      [0, 2.19, 0.478, 0.034],
      [0, 2.299, 0.655, 0.088],
      [0, 2.365, 0.776, 0.147, 0.098],
      [0, 2.308, 0.935, 0.174, 0.126],
      [0, 2.258, 1.02, 0.118, 0.097],
      [0, 2.234, 1.118, 0.015],
    ],
    bronze,
    b.sides(14),
  )
  if (fine)
    for (const s of [-1, 1]) {
      b.boss(0.118 * s, 2.34, 0.995, 0.038, 0.035, 0.037, high, 8)
      for (let j = 0; j < 5; j++)
        b.sweep(
          [
            [0.093 * s, 2.265, 0.892, 0.028],
            [0.213 * s, 2.23 + 0.024 * j, 0.762, 0.035, 0.017],
            [0.27 * s, 2.16 + 0.04 * j, 0.683, 0.008],
          ],
          bronze,
          6,
        )
    }
}

function stem(b: Foundry, big: boolean, sw: boolean) {
  const full = b.detail === 2
  const count = b.detail ? b.sides(32) : 6
  // Leave off the closely spaced beads and fillets of the foot in the
  // distant row, preserving the lower seat and the silhouette of the head.
  const shaft = (profile: number[][]) => {
    // Keep both seats and cut the least change of radius at each step.
    if (b.detail) return profile
    while (profile.length > 21) {
      let best = Infinity,
        index = 1
      for (let i = 1; i + 1 < profile.length; i++) {
        const [h, w] = profile[i - 1],
          [a, r] = profile[i],
          [z, v] = profile[i + 1]
        const error = Math.abs(w + ((v - w) * (a - h)) / (z - h) - r)
        if (error < best) {
          best = error
          index = i
        }
      }
      profile.splice(index, 1)
    }
    return profile
  }
  if (big) {
    b.turn(
      0,
      0,
      [
        [sw ? 2.29 : 2.034, sw ? 1.104 : 1.19],
        [sw ? 2.376 : 2.12, sw ? 1.104 : 1.19],
        [sw ? 2.417 : 2.161, sw ? 1.07 : 1.148],
        [sw ? 2.43 : 2.171, sw ? 0.917 : 0.985],
        [sw ? 2.45 : 2.197, 0.46],
      ],
      bronze,
      4,
      0,
      0,
      Math.PI / 4,
    )
    b.turn(
      0,
      0,
      shaft([
        [sw ? 2.358 : 2.14, 0.547],
        [sw ? 2.48 : 2.32, 0.539],
        [sw ? 2.5 : 2.34, 0.44],
        [2.68, 0.41],
        [2.765, 0.45],
        [2.819, 0.46],
        [2.846, 0.362],
        [3.14, 0.39],
        [3.34, 0.55],
        [3.48, 0.43],
        [3.64, 0.386],
        [4.19, 0.274],
        [4.805, 0.161],
        [4.885, 0.17],
        [4.94, 0.247],
        [5.017, 0.282],
        [5.141, 0.302],
        [5.265, 0.273],
        [5.306, 0.342],
        [5.343, 0.391],
        [5.418, 0.391],
        [5.464, 0.205],
        [5.63, 0.149],
        [6.198, 0.125],
        [6.424, 0.13],
        [6.705, 0.157],
        [6.855, 0.229],
        [6.938, 0.138],
        [6.994, 0.087],
      ]),
      bronze,
      count,
    )
    if (sw) bronzeGroup(b, bronze, aged)
    else for (let i = 0; i < 4; i++) ronde(b, i)
  } else {
    b.turn(
      0,
      0,
      shaft([
        [0, 0.498],
        [0.034, 0.494],
        [0.076, 0.448],
        [0.087, 0.31],
        [0.445, 0.248],
        [0.599, 0.236],
        [0.659, 0.271],
        [0.707, 0.31],
        [0.768, 0.301],
        [0.81, 0.252],
        [0.845, 0.165],
        [0.948, 0.143],
        [1.03, 0.185],
        [1.116, 0.189],
        [1.269, 0.147],
        [1.488, 0.113],
        [1.696, 0.086],
        [1.816, 0.094],
        [1.841, 0.132],
        [1.889, 0.13],
        [1.93, 0.108],
        [1.989, 0.15],
        [2.058, 0.179],
        [2.12, 0.132],
        [2.16, 0.085],
        [2.481, 0.081],
        [2.524, 0.116],
        [2.573, 0.115],
        [2.609, 0.062],
        [2.955, 0.067],
      ]),
      bronze,
      count,
    )
    for (let i = 0; i < 4; i++) {
      b.yaw = (i * tau) / 4 + tau / 8
      b.sweep(
        [
          [0, 0.08, 0.369, 0.089],
          [0, 0.138, 0.39, 0.091],
          [0, 0.184, 0.398, 0.055],
          [0, 0.245, 0.414, 0.118],
          [0, 0.33, 0.368, 0.129],
          [0, 0.511, 0.272, 0.084],
          [0, 0.636, 0.216, 0.045],
        ],
        bronze,
        b.sides(14),
      )
      b.yaw += tau / 8
      b.boss(0, 0.409, 0.281, 0.138, 0.198, 0.069, bronze, 14)
      if (b.detail) {
        b.boss(0, 0.412, 0.306, 0.108, 0.152, 0.06, high, 14)
        b.boss(0, 0.415, 0.33, 0.08, 0.117, 0.055, bronze, 14)
      }
    }
  }
  if (!b.detail) return
  for (let i = 0; i < 16; i++) {
    b.yaw = (tau * i) / 16
    b.sweep(
      big
        ? [
            [0, 3.412, 0.448, 0.025],
            [0, 3.599, 0.41, 0.021],
            [0, 4.189, 0.269, 0.019],
            [0, 4.785, 0.163, 0.012],
            [0, 4.858, 0.165, 0.024],
          ]
        : [
            [0, 1.081, 0.184, 0.015],
            [0, 1.324, 0.135, 0.014],
            [0, 1.684, 0.086, 0.009],
            [0, 1.841, 0.093, 0.01],
          ],
      high,
      b.sides(6),
    )
    if (big && i % 4 === 0) {
      b.boss(0, 5.115, 0.266, 0.156, 0.159, 0.063, bronze, 14)
      if (full)
        for (let j = -4; j <= 4; j++) {
          b.sweep(
            [
              [0, 4.962, 0.295, 0.008],
              [0.032 * j, 5.081, 0.343 - 0.002 * j * j, 0.016],
              [0.031 * j, 5.207, 0.324 - 0.002 * j * j, 0.012],
              [0.021 * j, 5.249, 0.273, 0.004],
            ],
            high,
            6,
          )
        }
    }
  }
}

// The quay mesh supplies each square ashlar block through y = 1.209.
// Only the moulding and seat above that common surface belong to the lamp.
export const candelabraSeats = [
  { x: -22.56, z: -54.317 },
  { x: -22.82, z: 59.22 },
  { x: 23.234, z: -59.153 },
  { x: 22.419, z: 54.344 },
]
const scale = 0.74
const elevation = 0.211
const southwestYaw = (6.1 * Math.PI) / 180

// Widths are half-sections in metres. Rol 751, crop at (6510,2430):
// square bed, projecting roll, recessed throat, two fillets and table.
// The bronze is turned on the table. The stone follows the abutment.
const capital = [
  [1.205, 0.829],
  [1.214, 0.836],
  [1.365, 0.836],
  [1.38, 0.825],
  [1.389, 0.828],
  [1.399, 0.86],
  [1.408, 0.873],
  [1.43, 0.875],
  [1.447, 0.869],
  [1.46, 0.851],
  [1.467, 0.812],
  [1.497, 0.81],
  [1.51, 0.794],
  [1.53, 0.709],
  [1.558, 0.637],
  [1.593, 0.589],
  [1.633, 0.566],
  [1.686, 0.559],
  [1.728, 0.559],
  [1.733, 0.565],
  [1.738, 0.602],
  [1.743, 0.61],
  [1.765, 0.61],
  [1.772, 0.604],
  [1.779, 0.597],
  [1.79, 0.597],
  [1.798, 0.693],
  [1.811, 0.712],
  [1.837, 0.715],
  [1.885, 0.715],
  [1.9, 0.709],
  [1.91, 0.696],
  [1.911, 0.686],
  [1.911, 0.65],
]
function plinth(sw: boolean) {
  const stone = new Foundry(0, sw ? capital.length * 8 : 64)
  if (sw) {
    // Two vertices per face keep a narrow arris without smoothing
    // the entire elevation as happens with a four-sided lathe.
    const rows = capital.map(([y, r]) => [(y - elevation) / scale, r / scale])
    stone.turn(0, 0, rows, 0xbeb6a8, 8, 0, 0, Math.PI / 8)
    for (let j = 0; j < rows.length; j++) {
      const r = rows[j][1]
      for (let k = 0; k < 8; k++) {
        const i = (j * 8 + k) * 3
        for (const c of [i, i + 2]) {
          const f = stone.p[c]
          stone.p[c] = Math.sign(f) * (r - (Math.abs(f) < 0.5 * r ? 0.009 : 0))
        }
      }
    }
    const mesh = stone.finish(lime)
    // At each ring integrate the visible sky above a long horizontal
    // moulding. The limiting tangent to the section gives the fraction
    // of projected sky. Leave a floor for light from the stone below.
    const sky = new Float32Array(rows.length * 8)
    for (const [j, [y, r]] of rows.entries()) {
      let visible = 1
      for (let k = j + 1; k < rows.length; k++) {
        const [height, width] = rows[k]
        if (width > r) visible = Math.min(visible, (height - y) / Math.hypot(height - y, width - r))
      }
      sky.fill(0.22 + 0.78 * visible, j * 8, j * 8 + 8)
    }
    mesh.geometry.setAttribute('openness', new T.BufferAttribute(sky, 1))
    mesh.material = lime.clone()
    const configure = lime.onBeforeCompile
    mesh.material.customProgramCacheKey = () => 'limestone-cap'
    mesh.material.onBeforeCompile = (shader, renderer) => {
      configure.call(lime, shader, renderer)
      shader.vertexShader =
        'attribute float openness;varying float capSky;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ncapSky=openness;',
        )
      shader.fragmentShader =
        'varying float capSky;\n' +
        shader.fragmentShader.replace(
          '#include <aomap_fragment>',
          '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=capSky;reflectedLight.indirectSpecular*=capSky;',
        )
    }
    mesh.geometry.translate(0.039 / scale, 0, 0.048 / scale).rotateY(-southwestYaw)
    return mesh
  }
  stone.turn(
    0,
    0,
    [
      [(1.205 - elevation) / scale, 1.09],
      [1.39, 1.09],
      [1.42, 1.04],
      [1.48, 0.961],
      [1.55, 0.918],
      [1.71, 0.88],
      [1.85, 0.88],
      [1.89, 0.92],
      [1.95, 0.94],
      [2, 0.94],
      [2.035, 0.91],
      [2.055, 0.001],
    ].map(([h, w]) => [h, w * Math.SQRT2]),
    0xcdc0a9,
    4,
    0,
    0,
    Math.PI / 4,
  )
  return stone.finish(lime)
}

// The two bronze pedestals differ below the lantern. Copy the common
// metal suffix into the same draw, and reuse the pressed glass outright.
type Head = { metal: Foundry; start: number; offset: number; glass: T.BufferGeometry }

function castStandard(pedestal: boolean, level: Detail, sw: boolean, heads?: Map<Detail, Head>) {
  // Conservative vertex capacities avoid growing and copying JS arrays during
  // city construction. BufferAttribute exposes only the filled prefix.
  const b = new Foundry(
    level,
    (sw ? [3840, 18200, 43500] : pedestal ? [1600, 9400, 34000] : [1024, 4096, 10240])[level],
  )
  stem(b, pedestal, sw)
  const head = heads?.get(level)
  if (head) {
    const { metal, start, offset, glass } = head
    const shift = (b.used - start) / 3
    b.p.set(metal.p.subarray(start, metal.used), b.used)
    b.c.set(metal.c.subarray(start, metal.used), b.used)
    b.used += metal.used - start
    for (let i = offset; i < metal.written; i++) b.index[b.written++] = metal.index[i] + shift
    return [b.geometry(), glass] as const
  }
  const start = b.used,
    offset = b.written
  const g = new Foundry(level, (pedestal ? [340, 1320, 11900] : [156, 1080, 10240])[level], true)
  b.yaw = 0
  // Rol 751 x6960 and 7065 fix the two belt heights. Preserve the finial tip above the lower eave.
  lantern(b, g, 0, pedestal ? 7.875 : 3.58, pedestal ? 0.536 : 0.386, pedestal ? 0.504 : 0.401)
  const firstB = b.used,
    indexB = b.written,
    firstG = g.used,
    indexG = g.written
  branch(b, g, pedestal)
  b.repeat(firstB, indexB, pedestal ? 4 : 2)
  g.repeat(firstG, indexG, pedestal ? 4 : 2)
  const bronze = b.geometry()
  const glass = g.geometry()
  heads?.set(level, { metal: b, start, offset, glass })
  return [bronze, glass] as const
}

function assemble(metal: T.BufferGeometry, lenses: T.BufferGeometry, table?: T.Mesh) {
  const group = new T.Group()
  if (table) group.add(table)
  const bronze = new T.Mesh(metal, cast)
  const glass = new T.Mesh(lenses, pressed)
  for (const part of [bronze, glass]) part.castShadow = part.receiveShadow = true
  return group.add(bronze, glass)
}

export function standard(
  pedestal: boolean,
  level: Detail,
  sw = false,
  table?: T.Mesh,
  heads?: Map<Detail, Head>,
) {
  const [metal, lenses] = castStandard(pedestal, level, sw, heads)
  return assemble(metal, lenses, pedestal ? (table?.clone() ?? plinth(sw)) : undefined)
}

// Principal lamps share their glass, but the southwest bronze carries
// a different casting. Keep one triplet per density in ascending order.
// The worker transfers only these buffers, never Three objects.
export const pedestalLayerCount = 9
export function castPedestals() {
  const heads = new Map<Detail, Head>()
  return ([0, 1, 2] as const).flatMap((level) => {
    const [regular, lenses] = castStandard(true, level, false, heads)
    const [southwest] = castStandard(true, level, true, heads)
    return [regular, southwest, lenses]
  })
}

export function bridgeCandelabra(scene: T.Scene, capitalMeshes: T.Mesh[] = [], lamps = castPedestals()) {
  // The table is static. Only the bronze and glass change density.
  function levels(sw: boolean) {
    const table = plinth(sw)
    return ([2, 1, 0] as const).map((k) =>
      assemble(lamps[3 * k + (sw ? 1 : 0)], lamps[3 * k + 2], table.clone()),
    )
  }
  const templates = levels(false)
  for (const { x, z } of candelabraSeats) {
    const lod = new T.LOD()
    const sw = x < 0 && z > 0
    // Place the casting, preserving its surveyed local measurement frame.
    // The surveyed SW upper cluster is 19 cm west of the inferred square centre.
    // The best Rol fit puts the casting 15.4 cm west, within 4 cm of that cluster.
    lod.position.set(x - (sw ? 0.154 : 0), elevation, z)
    lod.scale.setScalar(scale)
    if (sw) lod.rotation.y = southwestYaw
    lod.layers.set(closeCity)
    const local = sw ? levels(true) : templates
    local.forEach((g, i) => {
      const copy = g.clone()
      copy.traverse((o) => o.layers.set(closeCity))
      lod.addLevel(copy, [0, 23, 47][i], 0.06)
    })
    const reflection = local[2].clone()
    reflection.position.copy(lod.position)
    reflection.quaternion.copy(lod.quaternion)
    reflection.scale.copy(lod.scale)
    reflection.traverse((o) => {
      o.layers.set(reflectedCity)
      o.castShadow = false
    })
    if (sw) {
      capitalMeshes.push(reflection.children[0] as T.Mesh)
      for (const { object } of lod.levels) capitalMeshes.push(object.children[0] as T.Mesh)
    }
    scene.add(lod, reflection)
  }
}
