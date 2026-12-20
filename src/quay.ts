import {
  spring,
  radius,
  vault,
  pitch,
  lowerPitch,
  crown,
  footing,
  divisions,
  halfWidth,
  depth,
  pi,
  type Profile,
  Masonry,
  aperture,
  roll,
  shade,
  interior,
} from './quayStone.ts'
import { northwest } from './northQuay.ts'
import * as T from 'three'
import { pylons, rad } from './model.ts'
import { closeCity, reflectedCity } from './kit.ts'
function bend(course: number) {
  return 3.88 - 0.223 * Math.max(0, course)
}

// The high-relief return is finite. The last raised arris projects near
// column 7660 of 751. Continue in plain masonry behind the reveal.
const reveal = 2.24
const rebate = [
  0,
  0.822,
  0.835,
  0.848,
  1.238,
  1.625,
  2.025,
  2.215,
  2.3,
  3.26,
  4.26,
  5.51,
  7.25,
  8.99,
  10.24,
  11.24,
  11.94,
  12.45,
  12.72,
  13.52,
  depth,
]
const runs = rebate.length - 1
function station(u: number) {
  return rebate[Math.round(u * runs)]
}
function lining(u: number, t: number) {
  // 751 shows a narrow transverse joint across the return, just
  // behind the mouth. The depth of the rebate is inferred.
  const d = station(u)
  const joint = d === rebate[2] ? 0.012 : 0
  const relief = 1 - T.MathUtils.smoothstep(d, reveal - 0.23, reveal)
  return {
    inset: intrados(t) * (1 - relief) + joint,
    z: roll(t) * relief - d,
    tone: 1 - relief,
    distance: d / depth,
  }
}

function paving(s: Masonry) {
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const rows = 44,
    back = 15
  const pitch = depth / back
  for (let j = -back; j < rows; j++) {
    const count = j < 0 ? 5 : 13
    const left = j < 0 ? -2.932 : -3.4
    const right = j < 0 ? 2.932 : 14.8
    for (let i = 0; i < count; i++) {
      const offset = (j % 2) * 0.31
      const start = left + ((right - left) * (i === 0 ? 0 : i + offset)) / count
      const end = left + ((right - left) * (i === count - 1 ? count : i + 1 + offset)) / count
      const variation = Math.cos(i * 4.7 + j * 38.9)
      const a = positions.length / 3
      const heavy = 0.81 + 0.088 * variation
      const xz = [0, 0.008, 0.992, 1]
      for (const [v, t] of xz.entries())
        for (const [u, l] of xz.entries()) {
          const z = (j + t) * pitch
          const x = T.MathUtils.lerp(start, end, l) + 0.1 * Math.max(0, z)
          const edge = u === 0 || v === 0 || u === 3 || v === 3
          const y = -6.984 + (edge ? 0 : 0.006 + 0.0015 * variation)
          const wall =
            1 -
            0.66 *
              Math.exp(-Math.max(0, radius - Math.abs(x)) * 3.4) *
              T.MathUtils.smoothstep(1 - z, 0, 2)
          const base = 1 - 0.67 * Math.exp(-4 * Math.max(0, Math.hypot(x + 2.53, z + 2.62) - 0.25))
          const d = Math.max(-z, 0)
          const h = spring - y + (pi / 4) * vault
          const sky =
            z > 0
              ? 0.5 + Math.atan((2 * z) / h) / pi
              : aperture(d, radius - x, h) + aperture(d, radius + x, h)
          positions.push(x, y, z)
          uv.push(x * 0.55, z * 0.69)
          colors.push(edge ? 0.48 : heavy, -1, base * wall * Math.max(0.012, sky))
          if (u && v) {
            const n = a + 4 * v + u
            index.push(n - 5, n - 1, n - 4, n - 4, n - 1, n)
          }
        }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  s.parts.push(g)
  // Exposed returns at the two long sides and on the last riser.
  const run = pitch * rows
  for (const x of [-3.4, 14.8])
    s.patch(1, 1, (u, v) => [x + 0.1 * u * run, -7.037 + 0.053 * v, u * run, 0.59], x > 0)
  s.patch(1, 1, (u, v) => [-3.4 + 18.2 * u + 0.1 * run, -7.037 + 0.053 * v, run, 0.59])
}
function apron(s: Masonry) {
  paving(s)
  const support = s.parts.length
  // Only the left upright and stepped foot can be read in 751.
  for (const [y, w, h, shade] of [
    [-7.01, 0.66, 0.18, 0.55],
    [-6.836, 0.615, 0.05, 0.33],
    [-6.79, 0.635, 0.043, 0.91],
    [-6.751, 0.55, 0.088, 0.2],
    [-6.668, 0.592, 0.063, 0.94],
    [-6.608, 0.443, 0.116, 0.21],
    [-6.497, 0.385, 0.05, 0.11],
    [-6.46, 0.392, 0.083, 0.13],
    [-6.392, 0.36, 3.48, 0.104],
  ])
    s.block(-2.53, y, -2.62, w * 0.78, h, w * 0.78, 0.011, shade)
  // Two slim edge highlights on the upright. The upper bearings are lost in shadow.
  for (const i of [-1, 1]) s.block(-2.53 + i * 0.125, -6.39, -2.471, 0.037, 3.47, 0.044, 0.007, 0.153)
  for (const g of s.parts.slice(support)) {
    const attr = g.getAttribute('color')
    for (let i = 0; i < attr.count; i++) attr.setZ(i, 0.09 + interior(2.62 / depth))
  }
}

// Bottom, height, width, centre, depth, edge radius and stone tone.
// Rol 100132 shows a lit drip between the two shadows below the roll.
// The bevel projects at 45 degrees in the section built by Masonry.block.
const setback = 0.235
const coping = [
  [-0.41, 0.296, 13.97, -3.775, 8.49, 0.022, 0.8],
  [-0.117, 0.108, 14.16, -3.381, 8.53, 0.019, 1],
  [-0.015, 0.129, 14.14, -3.61, 8.6, 0.012, 0.76],
  [0.108, 0.256, 14.48, -3.42, 8.96, 0.126, 0.93],
  [0.36, 0.124, 14, -0.17, 1.9, 0.015, 0.85],
].map(([y, h, w, z, d, r, c]) => {
  const face = z + d / 2 - setback
  // Mitre around the projecting cheek at the end of the wall.
  const step = halfWidth + 0.08 - (face - setback)
  const cut = r * (1 - Math.SQRT1_2)
  return { y, h, w, z, d, r, c, step, lip: [y + cut, face - cut, w / 2, step] }
})
const lampBed = [-4.7, 0.321, 0.418, 2.26, 0.181, 1.327, 0.02, 0.88] as const
const [lampX, bedY, bedZ, bedWidth, , bedDepth, bedRadius] = lampBed
const bedCut = bedRadius * (1 - Math.SQRT1_2)
const lampLip = bedY + bedCut
const lampFace = bedZ + bedDepth / 2 - bedCut

// Static fill from a uniform hemisphere. At a vertical wall the cosine
// weighted fraction left under a long ledge is (1 + sin(elevation)) / 2.
// Store the elevation sine in spare green values [2,3] on receivers only.
function copingSky(s: Masonry) {
  for (const g of s.parts) {
    g.computeBoundingBox()
    const b = g.boundingBox!
    if (b.max.y < -1.4 || b.min.y >= 0.49 || b.max.z < 0 || (b.min.z < -1 && b.min.y < -0.45)) continue
    const { position: p, color } = g.attributes
    const side = b.max.x < 0 || b.min.x > 0
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i)),
        y = p.getY(i),
        z = p.getZ(i)
      let sky = 1
      for (const {
        lip: [height, front, , step],
      } of coping) {
        const dy = height - y,
          dz = front - z + (side && x >= step - 1e-5 ? setback : 0)
        if (dy > 0.0001 && dz > 0.0001) sky = Math.min(sky, dy / Math.sqrt(dy * dy + dz * dz))
      }
      color.setY(i, 2 + sky)
    }
  }
}

function passage(s: Masonry) {
  // Sweep the same ogee around the corner, mitre and soffit. Retain
  // separate normals at each arris. Darkness inside the barrel estimates
  // its decreasing exposure to the hemisphere at the mouth.
  for (const side of [-1, 1]) {
    const flip = side === 1
    for (let j = -4; j < 7; j++) {
      const start = side * halfWidth
      function course(t: number) {
        const k = j + t,
          angle = (pi * Math.max(0, k)) / divisions
        const y = spring + (j < 0 ? lowerPitch : pitch) * k
        const joint = side * bend(k)
        const relief = intrados(t)
        const x = side * (radius - relief) * Math.cos(angle)
        return { x, y, joint, end: k > 0 ? spring + (vault - relief) * Math.sin(angle) : y }
      }
      // Narrow step in the face where the lamp base joins the main wall.
      s.patch(
        1,
        12,
        (u, t) => {
          const { y, joint } = course(t)
          return [T.MathUtils.lerp(start, joint, u), y, roll(t), shade(t, j)]
        },
        flip,
      )
      if (j >= 0)
        s.patch(
          3,
          12,
          (u, t) => {
            const { x, y, joint, end } = course(t)
            return [T.MathUtils.lerp(joint, x, u), T.MathUtils.lerp(y, end, u), roll(t), shade(t, j)]
          },
          flip,
        )
      else
        s.patch(
          1,
          12,
          (u, t) => {
            const { x, y, joint } = course(t)
            return [T.MathUtils.lerp(joint, x, u), y, roll(t), shade(t, j)]
          },
          flip,
        )
      s.patch(
        runs,
        12,
        (u, t) => {
          const { x, end } = course(t)
          const angle = (Math.PI * Math.max(0, j + t)) / divisions
          const { inset, z, tone, distance } = lining(u, t)
          return [
            x + side * inset * Math.cos(angle),
            end + inset * Math.sin(angle),
            z,
            T.MathUtils.lerp(shade(t, j), 0.215, tone),
            interior(distance),
          ]
        },
        flip,
      )
      s.patch(
        1,
        12,
        (u, t) => [start + side * 0.08 * u, course(t).y, roll(t) + u * 0.24, shade(t, j) * 0.75],
        !flip,
      )
      const out = side * (side < 0 ? 6.92 : 7.25)
      s.patch(
        1,
        12,
        (u, t) => [
          T.MathUtils.lerp(out, start + side * 0.08, u),
          course(t).y,
          roll(t) + 0.24,
          shade(t, j),
        ],
        flip,
      )
      s.patch(1, 12, (u, t) => [out, course(t).y, roll(t) + 0.24 - u * 8, shade(t, j)], !flip)
    }
    const base = footing
    // Floor-level course returns to the darker vault, like the rolls above.
    s.patch(
      runs,
      3,
      (u, t) => [
        side * (radius - 0.034),
        -7.04 + t * (base + 7.04),
        0.069 - station(u),
        0.55 + 0.45 * t,
        interior(station(u) / depth),
      ],
      flip,
    )
    s.patch(
      runs,
      1,
      (u, t) => [
        side * (radius - 0.034 + t * (0.034 + lining(u, 0).inset)),
        base,
        T.MathUtils.lerp(0.069 - station(u), lining(u, 0).z, t),
        0.27,
        interior(station(u) / depth),
      ],
      flip,
    )
    s.block(
      (side * (halfWidth + radius)) / 2,
      -8.63,
      -0.023,
      halfWidth - radius + 0.062,
      base + 8.63,
      0.205,
      0.036,
      0.69,
    )
    s.block(side * 3.51, -7.06, 0.1, 1.19, 0.214, 0.13, 0.027, 0.55)
    const extra = side < 0 ? 0.3 : 0
    s.block(side * (5.35 + extra / 2), -7.06, 0.381, 2.58 + extra, 0.214, 0.13, 0.027, 0.55)
    s.block(side * 3.51, base - 0.092, 0.079, 1.19, 0.076, 0.112, 0.016, 0.59)
    s.block(side * (5.35 + extra / 2), base - 0.092, 0.368, 2.58 + extra, 0.076, 0.112, 0.016, 0.59)
    s.block(side * (5.39 + extra / 2), -8.63, -3.61, 2.56 + extra, base + 8.63, 8.05, 0.04, 0.8)
  }
  for (let i = 7; i < divisions - 7; i++) {
    const key = (t: number) => (i === Math.floor(divisions / 2) ? 0.065 * Math.sin(t * pi) : 0)
    const point = (t: number) => {
      const angle = (pi * (i + t)) / divisions
      const relief = intrados(t) + key(t)
      return {
        start: (bend(7) * (2 * (i + t) - divisions)) / (divisions - 14),
        x: -(radius - relief) * Math.cos(angle),
        y: spring + (vault - relief) * Math.sin(angle),
      }
    }
    s.patch(3, 12, (u, t) => {
      const { start, x, y } = point(t)
      return [T.MathUtils.lerp(start, x, u), T.MathUtils.lerp(crown, y, u), roll(t), shade(t, i)]
    })
    s.patch(runs, 12, (u, t) => {
      const { x, y } = point(t)
      const angle = (Math.PI * (i + t)) / divisions
      const { inset, z, tone, distance } = lining(u, t)
      const returnInset = inset + key(t) * tone
      return [
        x - returnInset * Math.cos(angle),
        y + returnInset * Math.sin(angle),
        z,
        T.MathUtils.lerp(shade(t, i), 0.215, tone),
        interior(distance),
      ]
    })
  }
  s.block(0, -7.3, -depth + 0.16, 6.13, 6.95, 0.21, 0, 0.0008)
  // Solid core beneath the projected lamp plinth and deck.
  s.block(-5.145, -8.72, -7.35, 3.55, 8.16, 14.54, 0, 0.41)
  s.block(5.33, -8.72, -7.35, 3.83, 8.16, 14.54, 0, 0.41)
  // Recessed arris masks the cut edge of the pitched deck above the fan.
  s.block(0, crown - 0.045, -0.02, 8.15, 0.084, 0.39, 0.009, 0.37)
  // Moulded bed, shadow line, projecting drip and roll beneath the coping.
  for (const { y, h, w, z, d, r, c, step } of coping) {
    // Rol 100132: rain moulding breaks back over the voussoirs.
    s.block(0, y, z - setback, w, h, d, r, c)
    for (const side of [-1, 1])
      s.block((side * (step + w / 2)) / 2, y, z + d / 2 - 0.23, w / 2 - step, h, 0.46, r, c)
  }
}

// The ridges turn the corner onto the underside of each voussoir.
// The mitre is shared by the face and the return, including at the crown.
function intrados(t: number) {
  return 0.94 * (roll(t) - roll(0))
}
function parapet(s: Masonry, west: boolean) {
  const first = s.parts.length
  const shape: Profile = [
    [0, 0.128, 0.54],
    [0.044, 0.122],
    [0.066, 0.077, 0.57],
    [0.1, 0.08],
    [0.14, 0.108],
    [0.212, 0.126],
    [0.253, 0.122],
    [0.306, 0.109],
    [0.39, 0.073],
    [0.464, 0.054],
    [0.497, 0.059, 0.6],
    [0.522, 0.082],
    [0.545, 0.084],
    [0.55, 0.071, 0.44],
    [0.59, 0.112],
    [0.6, 0.12, 0.51],
  ]
  for (const sign of [-1, 1]) {
    const a = sign < 0 ? -3.45 : 0.82,
      b = sign < 0 ? -0.82 : 3.6
    const x = (a + b) / 2
    for (let i = 0; i < 9; i++) {
      const p = a + ((i + 0.5) * (b - a)) / 9
      s.block(p, 0.531, 0.105, 0.244, 0.092, 0.244, 0.009, 0.84)
      s.turned(p, 0.623, 0.105, shape)
      s.block(p, 1.222, 0.105, 0.242, 0.091, 0.242, 0.01, 0.72)
    }
    s.block(x, 0.38, 0.1, b - a, 0.152, 0.62, 0.022, 0.83)
    s.block(x, 1.312, 0.1, b - a, 0.06, 0.6, 0.016, 0.78)
    s.block(x, 1.371, 0.1, b - a, 0.11, 0.77, 0.021)
    s.block(sign * 4, 0.38, 0.105, 0.8, 1.1, 0.86)
  }
  s.block(0, 0.38, 0.1, 1.645, 1, 0.79)
  s.block(0, 0.4, 0.512, 1.18, 0.89, 0.11, 0.016, 0.84)
  s.block(0, 1.37, 0.1, 1.74, 0.114, 0.9)
  for (let i = 0; i < 4; i++) {
    const x = 4.54 + i * 0.31
    s.block(x, 0.531, 0.105, 0.244, 0.092, 0.244, 0.009, 0.84)
    s.turned(x, 0.623, 0.105, shape)
    s.block(x, 1.222, 0.105, 0.242, 0.091, 0.242, 0.01, 0.72)
  }
  s.block(5.03, 0.38, 0.1, 1.26, 0.152, 0.62, 0.022, 0.83)
  s.block(5.03, 1.312, 0.1, 1.26, 0.168, 0.77, 0.021)
  s.block(6.25, 0.38, 0.1, 1.22, 1.1, 0.91)
  s.block(6.25, 1.39, 0.1, 1.33, 0.1, 1.02)
  s.block(-3.55, 0.38, 0.1, 0.2, 1.08, 0.7)
  for (let i = first; i < s.parts.length; i++) s.parts[i].scale(1, 1.085, 1).translate(0, 0.175, 0)
  s.block(0, 0.48, -0.1, 13.73, 0.125, 1.27, 0.012, 0.91)
  // The lamp foot is square across the course below the balusters.
  if (west) s.block(...lampBed)
  else {
    // The east rail has no projecting cornice to carry the lamp.
    s.block(-4.7, 0.053, 0, 2.282, 0.357, 2.188, 0.018)
    s.block(-4.7, 0.401, 0.446, 2.26, 0.101, 1.327, 0.02, 0.88)
  }
  s.block(-4.7, 0.5, 1.021, 2.14, 1.253, 0.044, 0.007)
  // Continue the ashlar facing around both square edges of the lamp base.
  for (const side of [-1, 1]) s.block(-4.7 + side * 1.079, 0.5, 0.774, 0.028, 1.24, 0.504, 0.005)
  for (const x of [-5.64, -3.76]) s.block(x, 0.51, 1.049, 0.08, 1.244, 0.018, 0.004, 0.9)
  s.block(-4.7, 1.739, 1.022, 2.22, 0.073, 0.103, 0.007)
  s.block(0, 0.053, west ? -0.25 : -0.1, 13.73, 0.442, 1.27, 0.015, 0.82)
}

export function quay(scene: T.Scene, limestone: T.MeshStandardMaterial) {
  const root = new T.Group()
  root.position.set(-19.83, 0, 60.6)
  root.rotation.y = -pi / 2
  scene.add(root)
  const s = new Masonry()
  passage(s)
  copingSky(s)
  parapet(s, true)
  const mat = limestone.clone()
  mat.vertexColors = true
  mat.color.setRGB(0.96, 0.95, 0.91)
  mat.normalScale.setScalar(0.56)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 masonryPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nmasonryPoint=position;',
      )
    shader.fragmentShader =
      `
    uniform mat3 normalMatrix;
    varying vec3 masonryPoint;
    // Intersect the solar ray with each horizontal lip in local metres.
    // A positive distance is inside the footprint of the projecting stone.
    float lipShadow(vec3 p, vec2 travel, vec4 lip) {
      float rise=lip.x-p.y;
      vec2 q=p.xz+travel*rise;
      float wing=abs(q.x)-lip.w;
      float inset=lip.y-q.y;
      float shadow=max(inset,min(inset+${setback},wing));
      return rise>.0001 ? min(lip.z-abs(q.x),shadow) : -20.;
    }
    ` + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader
      // Only the ambient term loses the sky on entering the vault.
      // A direct ray still reaches the first courses through the opening.
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.r;')
      .replace(
        '#include <lights_fragment_end>',
        `
        #include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= vColor.b;
        reflectedLight.indirectSpecular *= vColor.b;
        #if NUM_DIR_LIGHTS>0
        float edge=max(.005,.6*(fwidth(masonryPoint.y)+fwidth(masonryPoint.z)));
        if(vColor.g>1.5){
          // Row times inverse transpose also handles the reversed north bank.
          vec3 ray=directionalLights[0].direction*normalMatrix;
          vec2 travel=ray.xz/max(.01,ray.y);
          float shade=-1.;
          ${coping
            .slice(0, -1)
            .map(({ lip }) => `shade=max(shade,lipShadow(masonryPoint,travel,vec4(${lip.join(',')})));`)
            .join('\n')}
          float rise=${lampLip}-masonryPoint.y;
          vec2 lamp=masonryPoint.xz+rise*travel;
          if(rise>0.)shade=max(shade,min(${bedWidth / 2}-abs(lamp.x-(${lampX})),${lampFace}-lamp.y));
          float lit=smoothstep(-edge,edge,-shade);
          float sky=.5*(vColor.g-1.);
          reflectedLight.directDiffuse*=lit;
          reflectedLight.directSpecular*=lit;
          reflectedLight.indirectDiffuse*=sky;
          reflectedLight.indirectSpecular*=sky;
        }
        if(vColor.b<.999 && masonryPoint.z<0.){
          vec3 light=transformDirectionByInverseViewMatrix(directionalLights[0].direction,viewMatrix);
          float slope=light.y/max(.01,-light.x);
          float groundLit=1.-smoothstep(1.4,8.,-masonryPoint.z*slope);
          float received=groundLit*(1.-vColor.b)*clamp(light.y,0.,1.);
          float bounce=vColor.g<0.?.013:.038;
          reflectedLight.indirectDiffuse+=bounce*received*diffuseColor.rgb*directionalLights[0].color;
          if(vColor.g<0.){
            float t=-masonryPoint.z/max(.001,-light.x);
            vec2 q=masonryPoint.xy+light.zy*t;
            vec2 face=vec2(q.x/2.86,max(0.,q.y+4.33)/2.22);
            float blur=.019+.003*min(t,20.);
            float visibility=1.-smoothstep(1.-blur,1.+blur,length(face));
            reflectedLight.directDiffuse*=visibility;
            reflectedLight.directSpecular*=visibility;
          }
        }
        #endif
      `,
      )
      .replace(
        '#include <map_fragment>',
        `
      float pore=texture2D(map,vMapUv*3.29).g;
      float stone=texture2D(map,vMapUv).g;
      float wash=texture2D(map,vMapUv*vec2(.43,.16)).g;
      float grime=texture2D(map,vMapUv*vec2(.95,.18)).g;
      vec3 p=masonryPoint;
      float run=texture2D(map,vec2((p.x+p.z*.7)*.74,p.y*.064)).r;
      float tide=1.-smoothstep(-7.78,-6.51,p.y+.29*grime+.23*run);
      float stain=clamp(.68-wash*run*2.5,0.,1.);
      diffuseColor.rgb *= clamp(.01+.59*pore+.60*stone+.44*wash+.18*grime,.34,1.16);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.72,.705,.68),stain);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.29,.32,.26),tide);
      // Staggered mortar joints on the projecting face and its inner return.
      float level=floor((p.y-(${spring}))/(p.y< ${spring}?${lowerPitch}:${pitch}));
      float station=(abs(p.x)-4.12)*.81+.5*mod(level,2.);
      float side=step(p.z,0.)*step(-2.11,p.z)*step(abs(p.x),2.947)*step(2.766,abs(p.x))*step(p.y,-4.31);
      station=mix(station,(-p.z+.5*mod(level,2.))*.89-.27,side);
      float joint=abs(fract(station-.5)-.5);
      float width=max(.001,fwidth(station));
      float grout=1.-smoothstep(.006,.006+width,joint);
      float rollFace=side+step(4.12,abs(p.x))*step(.19,p.z)*step(${footing},p.y)*step(p.y,-.48);
      diffuseColor.rgb *= 1.+.33*grout*min(1.,.017/width)*rollFace*step(0.,vColor.g);
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      // Attenuate residual environment specular where the sky is occluded.
      outgoingLight *= .08+.92*smoothstep(.001,.13,vColor.r);
      #include <opaque_fragment>
    `,
      )
  }
  // Both western mouths share the vaulted shell. The small gate around
  // the corner uses the same radial cut at a different span. Keep the
  // south apron and its single visible upright separate from the shell.
  const mouth = s.finish(root, mat)
  mouth.name = 'Western passage'
  const pavement = new Masonry()
  apron(pavement)
  pavement.finish(root, mat).name = 'Western paving'
  northwest(scene, mouth, mat)
  landing(scene, mat)
  retainingPier(scene, mat)
  const rails = new Masonry()
  parapet(rails, false)
  const prototype = rails.finish(new T.Group(), mat)
  prototype.layers.set(closeCity)
  for (const sign of [-1, 1])
    for (const direction of [-1, 1]) {
      if (sign === -1) continue
      const rail = prototype.clone()
      rail.position.set(sign * 19.83, 0, direction * 60.6)
      rail.rotation.y = (sign * pi) / 2
      rail.scale.x = -direction * sign
      // Preserve the coping silhouette in the smaller river reflection.
      const proxy = new Masonry()
      proxy.block(0.9, 0.059, 0.055, 12, 0.49, 0.77, 0)
      proxy.block(0.9, 1.31, 0.055, 12, 0.18, 0.77, 0)
      for (let i = 0; i < 34; i++) proxy.block(i * 0.31 - 3.52, 0.53, 0.1, 0.146, 0.78, 0.15, 0, 0.74)
      const reflection = proxy.finish(scene, mat)
      reflection.castShadow = false
      reflection.layers.set(reflectedCity)
      reflection.position.copy(rail.position)
      reflection.rotation.copy(rail.rotation)
      reflection.scale.copy(rail.scale)
      scene.add(rail)
    }
}

// Two bays to the west of the bollard and four on the bridge side.
// The diagonal is interrupted at the centre of each bay by a short bar.
function landing(scene: T.Scene, stone: T.MeshStandardMaterial) {
  const root = new T.Group()
  root.position.set(-32.18, -6.975, 58.1)
  root.rotation.y = Math.atan(0.1)
  scene.add(root)
  const s = new Masonry(),
    rail = new Masonry()
  const iron = new T.MeshStandardMaterial({
    color: 0xaeb3af,
    roughness: 0.43,
    metalness: 0.42,
    vertexColors: true,
  })
  function tube(points: number[][], r: number, segments = 1) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    rail.add(new T.TubeGeometry(path, segments, r, 7))
  }
  function bar(a: number, b: number, c: number, d: number, r: number) {
    tube(
      [
        [a, b, 0],
        [c, d, 0],
      ],
      r,
    )
  }
  function fence(start: number, end: number, bays: number) {
    const w = (end - start) / bays
    bar(start, 0.98, end, 0.98, 0.033)
    for (const side of [-1, 1]) {
      const x = side < 0 ? start : end
      tube(
        Array.from({ length: 23 }, (_, i) => {
          const a = i * 0.32,
            r = 0.223 - i * 0.008
          return [x + side * Math.sin(a) * r, 0.757 + Math.cos(a) * r, 0]
        }),
        0.019,
        26,
      )
    }
    for (let i = 0; i <= bays; i++) {
      const x = start + w * i
      bar(x, -0.03, x, 0.98, 0.023)
      rail.turned(x, -0.015, 0, [
        [0, 0.085],
        [0.036, 0.085],
        [0.05, 0.052],
        [0.082, 0.045],
        [0.13, 0.029],
      ])
      tube(
        [
          [x, 0.03, 0.22],
          [x, 0.31, 0.015],
        ],
        0.014,
      )
      if (i === bays) continue
      const mid = x + w * 0.5
      bar(x, 0.065, mid - 0.084, 0.535, 0.014)
      bar(mid - 0.084, 0.535, mid + 0.084, 0.48, 0.014)
      bar(mid + 0.084, 0.48, x + w, 0.95, 0.014)
      bar(mid - 0.084, 0.535, mid + 0.34, 0.058, 0.012)
    }
  }
  fence(-3.97, -1.23, 2)
  fence(1.18, 9.04, 4)
  for (let i = -10; i < 10; i++) {
    const x = i * 1.19 + 0.2
    s.block(x, -1.68, 0, 1.189, 1.51, 0.59, 0.013, 0.55)
    s.block(x, -0.17, 0, 1.187, 0.184, 0.69, 0.015, 0.86 + 0.08 * Math.sin(i * 31))
  }
  const base: Profile = [
    [0, 0.93],
    [0.12, 0.93],
    [0.16, 0.855],
    [0.205, 0.855],
    [0.246, 0.82],
    [0.27, 0.639],
    [0.361, 0.639],
    [0.409, 0.483],
    [0.455, 0.381],
    [0.49, 0.39, 0.72],
    [0.531, 0.443],
    [0.57, 0.486],
    [0.69, 0.502],
    [0.821, 0.472],
    [1.03, 0.396],
    [1.4, 0.332],
    [1.64, 0.32],
    [1.74, 0.34],
    [1.783, 0.429, 0.66],
    [1.85, 0.48],
    [1.938, 0.48],
    [1.978, 0.432],
    [2.022, 0.348, 0.68],
    [2.082, 0.344],
    [2.156, 0.292],
    [2.17, 0.245, 0.68],
    [2.206, 0.285],
    [2.25, 0.283],
    [2.276, 0.2],
    [2.35, 0.157],
    [2.48, 0.174],
    [2.58, 0.128],
    [2.631, 0.046],
    [2.635, 0],
  ]
  s.turned(0, 0, 0, base.slice(5))
  for (let i = 0; i < 5; i++) {
    const [y, r] = base[i]
    s.add(
      new T.CylinderGeometry(r, r, base[i + 1][0] - y, 8)
        .rotateY(pi / 8)
        .translate(0, (base[i + 1][0] + y) / 2, 0),
      0.91,
    )
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    for (const [y, r, h] of [
      [0.58, 0.481, 0.266],
      [1.98, 0.36, 0.181],
      [2.18, 0.241, 0.086],
    ]) {
      s.patch(6, 5, (u, v) => {
        const angle = a + (u - 0.5) * (0.49 - 0.32 * v * v)
        const rib = 0.06 * Math.sin(v * pi) * Math.sin(u * pi)
        const radius = r + rib - 0.11 * v * v
        return [
          Math.cos(angle) * radius,
          y + h * v,
          -Math.sin(angle) * radius,
          0.68 + 0.35 * Math.sin(u * pi),
        ]
      })
    }
  }
  rail.finish(root, iron)
  s.finish(root, stone)
}

// Raised masonry under the southwestern pylon, projected beyond the
// plane of the vault. The stepped section continues around all corners.
function retainingPier(scene: T.Scene, mat: T.MeshStandardMaterial) {
  const { x, z, rot } = pylons.find((p) => p.z > 0 && p.x < 0)!
  const pier = new Masonry()
  pier.block(1.2, -8.87, 0, 5.58, 2.73, 3.55, 0.034, 0.7)
  pier.block(1.2, -6.23, 0, 5.42, 5.82, 3.25, 0, 0.38)
  for (let i = 0; i < 11; i++) {
    const y = -6.19 + 0.501 * i
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
    for (let k = 0; k < 4; k++) {
      const a = corners[k],
        b = corners[(k + 1) % 4]
      pier.patch(
        1,
        10,
        (u, t) => {
          const r = 0.987 * roll(t) + 1.859
          const dx = T.MathUtils.lerp(a[0], b[0], u)
          return [
            1.2 + (r + 0.86) * dx,
            y + t * 0.501,
            (r - 0.17) * T.MathUtils.lerp(a[1], b[1], u),
            shade(t, i),
          ]
        },
        true,
      )
    }
  }
  pier.block(1.03, -0.68, 0, 6.07, 0.253, 4.01, 0.028, 0.66)
  pier.block(1.03, -0.43, 0, 6.23, 0.092, 4.17, 0.021, 0.87)
  pier.block(1.03, -0.34, 0, 6.31, 0.297, 4.25, 0.056)
  const mesh = pier.finish(scene, mat)
  mesh.position.set(x, 0, z)
  mesh.rotation.y = -rot * rad
}
