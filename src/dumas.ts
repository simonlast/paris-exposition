import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { Mold } from './geometry/mold.ts'
import { dumasStrokes, grille, rails } from './dumasName.ts'
import { sheetBumps, sheetSize } from './dumasSheet.ts'

// Boutique 29. Numbering and the lamp beyond the door favour ES4.
// The measured opening is centred in the existing pier interval.
export const dumasZ = 25.8
const dark = 0x302927
const both = [-1, 1]

// The head and the soffit are of dull sheet metal, struck from behind into low
// round bumps that touch each other. Their places are read from the plate.
// The picture holds the slope of the metal and, in blue, how far the letters and
// bars stand out from it.
const [wide, high] = sheetSize
const fine = 2048 / wide
const proud = 0.02
// Both courses of the zigzag, fitted to the dark lines of the plate. Each runs on
// until it is behind the moulding or the side.
const chevrons = [
  { foot: 2.6551, rise: 0.2198, step: 0.1141, low: 2.647, top: 2.897 },
  { foot: 3.2115, rise: 0.2215, step: 0.1185, low: 3.205, top: 3.45 },
].flatMap(({ foot, rise, step, low, top }) =>
  [-1, 0, 1].flatMap((row) =>
    Array.from({ length: 10 }, (_, k) => {
      const i = k - 1,
        x = -1.5488 + 0.3934 * i,
        y = foot + row * step
      const cut = (v: number) => {
        // How far along, by height and then by width.
        const u = Math.max(0, Math.min(1, Math.max((low - y) / rise, Math.min((top - y) / rise, v))))
        const across = i % 2 ? 1 - u : u
        const inside = Math.max((-1.6 - x) / 0.3934, Math.min((1.6 - x) / 0.3934, across))
        const w = i % 2 ? 1 - inside : inside
        return [x + 0.3934 * inside, y + rise * w]
      }
      return [cut(0), cut(1)]
    }).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.02),
  ),
)
const mouldings = [2.647, 2.897, 3.205, 3.45]
function beaten() {
  const w = 2048,
    h = Math.round(high * fine)
  const relief = new Float32Array(w * h).fill(-9)
  const bytes = Uint8Array.from(atob(sheetBumps), (c) => c.charCodeAt(0))
  const spots = new Uint16Array(bytes.buffer)
  // The highest of the round caps wins, which leaves a thin crease between two.
  const reach = Math.ceil(0.019 * fine),
    size = 0.0088 * fine
  for (let i = 0; i < spots.length; i += 2) {
    const x = (spots[i] / 1e4) * fine,
      y = (spots[i + 1] / 1e4) * fine
    // No two blows were alike in weight, length or direction.
    const force = 0.23 * Math.sin(i * 12.9898),
      turn = i * 7.233,
      long = 1 + 0.13 * Math.sin(i * 4.1414)
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    for (let v = Math.max(0, Math.ceil(y - reach)); v <= Math.min(h - 1, y + reach); v++)
      for (let u = Math.max(0, Math.ceil(x - reach)); u <= Math.min(w - 1, x + reach); u++) {
        const p = (c * (u - x) + s * (v - y)) / long,
          q = (c * (v - y) - s * (u - x)) * long
        const d = (p * p + q * q) / size ** 2
        const cap = force - d * (0.85 + 0.15 * d)
        if (cap > relief[v * w + u]) relief[v * w + u] = cap
      }
  }
  // Metal of some thickness cannot take a sharp crease.
  for (const step of [1, w])
    for (let i = step; i < relief.length - step; i++)
      relief[i] = 0.5 * relief[i] + 0.25 * (relief[i - step] + relief[i + step])
  const data = new Uint8Array(w * h * 4)
  const at = (u: number, v: number) =>
    relief[Math.max(0, Math.min(h - 1, v)) * w + Math.max(0, Math.min(w - 1, u))]
  // Rises 1.6 mm from the crease to the crown.
  const slope = (0.0016 * fine) / 8
  for (let v = 0; v < h; v++)
    for (let u = 0; u < w; u++) {
      // Sobel. It rounds the crease as the thickness of the metal does.
      const [a, b, c, d, e, f, g, i] = [
        at(u - 1, v - 1), at(u, v - 1), at(u + 1, v - 1), at(u - 1, v),
        at(u + 1, v), at(u - 1, v + 1), at(u, v + 1), at(u + 1, v + 1),
      ] // prettier-ignore
      // The sheet itself is not quite flat, so the sheen drifts across it.
      const x =
          -slope * (c + 2 * e + i - a - 2 * d - f) + 0.05 * Math.sin(u / 131 + 2 * Math.sin(v / 170)),
        y = slope * (f + 2 * g + i - a - 2 * b - c) + 0.05 * Math.sin(v / 97 + 1.6 * Math.sin(u / 210))
      const l = Math.hypot(x, y, 1)
      const k = 4 * ((h - 1 - v) * w + u)
      data[k] = 127.5 + (127.5 * x) / l
      data[k + 1] = 127.5 + (127.5 * y) / l
      // How much of the sky a point sees, from how deep it lies between its crowns.
      data[k + 3] = 255 * Math.max(0.35, Math.min(1, 1.12 + 0.75 * at(u, v)))
    }
  // Letters and bars, as strips between two points with the height of their face.
  function strip([x0, y0]: number[], [x1, y1]: number[], half: number, face: number, ends = 0) {
    const [a, b, c, d] = [x0 + wide / 2, y0 - foot, x1 + wide / 2, y1 - foot].map((q) => q * fine)
    const r = half * fine,
      dx = c - a,
      dy = d - b,
      span = dx * dx + dy * dy || 1
    for (
      let v = Math.max(0, Math.floor(Math.min(b, d) - r));
      v <= Math.min(h - 1, Math.max(b, d) + r + 1);
      v++
    )
      for (
        let u = Math.max(0, Math.floor(Math.min(a, c) - r));
        u <= Math.min(w - 1, Math.max(a, c) + r + 1);
        u++
      ) {
        const along = ((u - a) * dx + (v - b) * dy) / span
        // Square at a free end, round where the line goes on.
        if ((along < 0 && ends & 1) || (along > 1 && ends & 2)) continue
        const t = Math.max(0, Math.min(1, along))
        const near = r + 0.5 - Math.hypot(u - a - t * dx, v - b - t * dy)
        const k = 4 * (v * w + u) + 2
        data[k] = Math.max(data[k], (255 * face * Math.max(0, Math.min(1, near))) / proud)
      }
  }
  for (const { width, points, closed } of dumasStrokes())
    for (const [i, p] of points.entries()) {
      if (!closed && i === points.length - 1) break
      const q = points[i + 1] ?? points[0]
      strip(
        [p[0], p[1] + 2.906],
        [q[0], q[1] + 2.906],
        0.5 * width,
        0.015,
        closed ? 0 : +!i + 2 * +(i >= points.length - 2),
      )
    }
  for (const [a, b] of chevrons) strip(a, b, 0.0056, 0.013, 3)
  for (const y of mouldings) strip([-wide / 2, y], [wide / 2, y], 0.0088, 0.02, 3)
  const map = new T.DataTexture(data, w, h)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}
const foot = 3.079 - high / 2

// The sun's shadow map has points wider than these strips. So each point of the
// sheet looks towards the sun through the heights in blue.
function metal(map: T.Texture, shadows: boolean) {
  const mat = new T.MeshStandardMaterial({ normalMap: map, roughness: 0.5, metalness: 0.6 })
  mat.customProgramCacheKey = () => 'dumas-sheet' + shadows
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `vec3 plain=normal;
      vec4 beat=texture2D(normalMap,vNormalMapUv);
      vec2 lean=beat.xy*2.-1.;
      normal=normalize(tbn*vec3(lean,sqrt(max(.05,1.-dot(lean,lean)))));`,
    )
    // After the bounced light, which writes the light of the shade anew.
    s.fragmentShader = s.fragmentShader.replace(
      'vec3 totalDiffuse =',
      `{
        // In the shade the light falls in from above the opposite roofs. The probes
        // are too far apart to tell the upper side of a bump from the lower one.
        vec3 high=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
        float sky=mix(1.,beat.a,.42)*clamp(1.04+1.1*dot(normal-plain,high),.15,2.);
        ${
          shadows
            ? `// Less of the sky reaches the corner beside a strip.
        float close=textureLod(normalMap,vNormalMapUv+vec2(-.004,.006)/vec2(${wide},${high}),3.6).b;
        sky*=exp(-2.1*close);`
            : ''
        }
        reflectedLight.indirectDiffuse*=sky;
        reflectedLight.indirectSpecular*=sky;
      }
      vec3 totalDiffuse =`,
    )
    if (shadows)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
        {
          const vec2 size=vec2(${wide},${high});
          vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
          float near=0.;
          #if NUM_DIR_LIGHTS>0
            vec3 sun=directionalLights[0].direction;
            vec2 way=vec2(dot(sun,normalize(cross(up,plain))),dot(sun,up))/max(.05,dot(sun,plain));
            way*=min(1.,4./max(length(way),.001));
            for(int i=1;i<=16;i++){
              float rise=float(i)/16.*${proud};
              float stands=texture2D(normalMap,vNormalMapUv+way*rise/size).b*${proud};
              near=max(near,smoothstep(-.001,.0015,stands-rise));
            }
          #endif
          reflectedLight.directDiffuse*=1.-near;
          reflectedLight.directSpecular*=1.-near;
        }`,
      )
  }
  return mat
}
function sheet(w: number, h: number, up = 0) {
  const g = new T.PlaneGeometry(w, h)
  const uv = g.attributes.uv
  for (let i = 0; i < 4; i++)
    uv.setXY(i, (uv.getX(i) * w) / wide, 0.5 + ((uv.getY(i) - 0.5) * h + up) / high)
  return g
}

export function dumas(put: Put, m: Finishes, cube: T.BufferGeometry, plane: T.BufferGeometry) {
  const { stone, bronze } = m
  const wire = new Mold()
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = dark,
    mat = bronze,
    turn = 0,
  ) => put(cube, mat, c, x, y, z, w, h, d, 0, 0, turn)
  // Use separate sorting centres for the two ends of the display.
  const front = plane.clone(),
    back = plane.clone()
  function glass(
    mesh: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    turn = 0,
  ) {
    for (const face of [0, 1])
      put(
        mesh,
        mesh === front && !face ? m.glass.dumas.material : m.secondaryGlass,
        0xffffff,
        x,
        y,
        z,
        w,
        h,
        1,
        0,
        0,
        turn + Math.PI * face,
      )
  }
  glass(back, 0, 1.918, -5.51, 3.265, 3.354)
  box(0, 2.999, -5.282, 3.244, 1.094, 0.208, 0x5e5041, stone)
  box(0, 2.452, -5.466, 3.23, 0.046, 0.098)
  box(0, 0.323, -5.462, 3.24, 0.19, 0.105)
  for (const s of both) {
    box(0.403 * s - 0.069, 1.416, -5.456, 0.067, 2.052, 0.093)
    box(s * 1.645, 1.89, -3.595, 0.102, 3.39, 3.64, 0x705440, stone)
    // The outer samples disappear behind the stone reveals. Take
    // the case shoulders into that pocket, returning at the core.
    box(s * 1.862, 1.41, -0.964, 0.049, 2.5, 1.678, 0x644a37, stone)
    box(s * 1.719, 1.414, -1.77, 0.255, 2.49, 0.044, 0x644a37, stone)
    box(s * 1.709, 1.406, -0.121, 0.284, 2.427, 0.048)
    box(s * 1.719, 2.69, -0.948, 0.289, 0.083, 1.646, 0x695241, stone)
    box(s * 1.714, 0.32, -0.956, 0.246, 0.197, 1.656, 0x443636, stone)
    box(s * 1.57, 1.535, -5.382, 0.072, 2.478, 0.245)
  }
  // The ceiling drops behind the display, which has a pebbled one of its own.
  box(0, 3.065, -3.3, 3.21, 1.04, 4.2, 0x695241, stone)
  box(0, 0.173, -2.87, 3.27, 0.115, 5.28, 0x958578, stone)
  // Boards run through to the river, with open joints.
  for (let i = -13; i <= 13; i++) box(i * 0.118, 0.2309, -2.99, 0.0035, 0.001, 4.7, 0x3d322a, stone)
  // Maciet head. Chevrons break at the same half-period as the
  // lower course. The rolled shade overlaps the highest row.
  box(0, 3.0995, -0.103, 3.245, 0.925, 0.122, 0x796d5f, m.valance)
  const bumps = beaten()
  put(sheet(wide, 0.925, 3.0995 - 3.079), metal(bumps, true), 0x86847e, 0, 3.0995, -0.041, 1, 1, 1)
  const under = metal(bumps, false)
  bumps.wrapT = T.MirroredRepeatWrapping
  put(sheet(3.24, 1.16), under, 0x86847e, 0, 2.7, -0.62, 1, 1, 1, Math.PI / 2)
  // Flat bars of blackened metal, darker than the sheet.
  const black = new T.MeshStandardMaterial({ metalness: 0.75, roughness: 0.7 })
  for (const y of mouldings) {
    box(0, y, -0.032, 3.218, 0.0175, 0.018, 0x6a6862, black)
    box(0, y - 0.0008, -0.0315, 3.216, 0.0135, 0.021, 0x5e5c56, black)
  }
  for (const [a, b] of chevrons) {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const turn = Math.atan2(dy, dx)
    put(cube, black, 0x504e48, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.0345, Math.hypot(dx, dy) + 0.004, 0.0112, 0.013, 0, turn) // prettier-ignore
  }
  // Broad marble strip and a checked pavement at the recessed leaf.
  box(0, 0.228, -0.197, 3.234, 0.012, 0.85, 0xb4aca0, stone)
  for (let j = 0; j < 5; j++)
    for (let i = -10; i <= 10; i++) {
      const x = i * 0.145
      if ((i + j) % 2 === 0 && (j + 0.5) * 0.145 - 0.11 < 0.6 - 0.49 * (Math.abs(x) - 0.398))
        box(x, 0.234, 0.11 - (j + 0.5) * 0.145, 0.145, 0.002, 0.145, 0x645e55, stone)
    }
  glass(front, 0, 1.544, -0.627, 0.8, 2.29)
  box(0, 0.328, -0.623, 0.804, 0.19, 0.067)
  box(0, 2.393, -0.626, 0.8, 0.039, 0.068)
  box(0, 2.483, -0.624, 0.804, 0.05, 0.071)
  box(0, 2.688, -0.624, 0.804, 0.022, 0.06)
  // Two flared cases, closed behind the black toe boards.
  for (const s of both) {
    const angle = -s * Math.atan2(0.595, 1.2)
    const w = Math.hypot(1.2, 0.595)
    glass(front, 0.998 * s, 1.56, -0.3295, w, 2.28, angle)
    box(0.998 * s, 0.331, -0.3295, w, 0.197, 0.052, dark, bronze, angle)
    // Its outer end stops behind the head.
    box(0.938 * s, 2.686, -0.3593, w - 0.134, 0.044, 0.053, dark, bronze, angle)
    box(1.591 * s, 3.0915, -0.019, 0.036, 0.909, 0.055)
    box(1.567 * s, 3.51, 0.028, 0.042, 0.109, 0.084)
    box(1.602 * s, 2.302, 0.021, 0.015, 0.613, 0.017, 0x8d8475)
    for (const h of [2.022, 2.099, 2.514]) box(1.6 * s, h, 0.017, 0.036, 0.02, 0.038, 0x8d8475)
    box(1.596 * s, 1.415, -0.052, 0.041, 2.35, 0.12)
    box(0.398 * s, 1.466, -0.627, 0.072, 2.465, 0.079)
    box(0.22 * s, 1.414, -0.61, 0.009, 1.98, 0.013)
    box(s * 0.995, 0.323, -1.204, 1.202, 0.196, 1.154, 0x443636, stone)
    // Splayed triangular forepart of each shelf.
    const shape = new T.BufferGeometry()
    shape.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [s * 0.394, 0.421, -0.627, s * 1.599, 0.421, -0.627, s * 1.599, 0.421, -0.032],
        3,
      ),
    )
    shape.setIndex(s > 0 ? [0, 2, 1] : [0, 1, 2])
    shape.computeVertexNormals()
    put(shape, stone, 0x443636, 0, 0, 0, 1, 1, 1)
    for (const h of [0.511, 0.573, 2.276, 2.341]) {
      wire.line(
        [
          [0, h, -0.609],
          [0.11 * s, h + 0.026, -0.609],
          [0.22 * s, h, -0.609],
        ],
        0.004,
        4,
      )
    }
    wire.line(
      [
        [0.27 * s, 1.656, -0.604],
        [0.3 * s, 1.55, -0.604],
        [0.27 * s, 1.444, -0.604],
        [0.3 * s, 1.338, -0.604],
        [0.27 * s, 1.229, -0.604],
      ],
      0.005,
      4,
    )
  }
  grille(wire)
  for (const y of rails) {
    box(0, y, -0.607, y === 1.229 || y === 1.656 ? 0.75 : 0.446, 0.006, 0.012)
  }
  // Two more rails cross the whole leaf, and a small lever stands at its left edge.
  for (const y of [0.713, 2.181]) box(0, y, -0.607, 0.75, 0.007, 0.012)
  box(-0.351, 1.272, -0.578, 0.018, 0.05, 0.01)
  box(-0.305, 1.277, -0.557, 0.1, 0.012, 0.012)
  put(wire.geometry(), bronze, 0x241d1a, 0, 0, 0, 1, 1, 1)
  // The river door repeats the leading and the notice.
  const rear = new Mold()
  grille(rear)
  for (const s of both) {
    rear.line(
      [
        [0.22 * s, 0.42, -0.606],
        [0.22 * s, 2.39, -0.606],
      ],
      0.0045,
      4,
    )
    for (const h of [2.21, 2.275])
      rear.line(
        [
          [0, h, -0.606],
          [0.11 * s, h + 0.026, -0.606],
          [0.22 * s, h, -0.606],
        ],
        0.004,
        4,
      )
    rear.line(
      [
        [0.27 * s, 1.656, -0.604],
        [0.3 * s, 1.55, -0.604],
        [0.27 * s, 1.444, -0.604],
        [0.3 * s, 1.338, -0.604],
        [0.27 * s, 1.229, -0.604],
      ],
      0.005,
      4,
    )
  }
  put(rear.geometry(), bronze, 0x241d1a, -0.069, 0, -4.852, 1, 1, 1)
  box(-0.069, 2.08, -5.459, 0.75, 0.007, 0.012)
  for (const y of rails) {
    const w = y === 1.229 || y === 1.656 ? 0.75 : 0.446
    box(-0.069, y, -5.459, w, 0.006, 0.012)
  }
  // Skirts, gowns, cards, letters and the room, tools/storefront/dumas.mjs
  for (const { geometry, material } of m.dumas) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
}
