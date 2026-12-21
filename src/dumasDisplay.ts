import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { Mold } from './geometry/mold.ts'

// Two small repeating textile designs. The left has nested checked
// borders alternating with spiral centres, the right clustered flowers.
// All marks are generated in cloth space, independent of the photograph.
function print(clusters: boolean, inverse = false) {
  const n = 128,
    pixels = new Uint8Array(n * n * 4)
  function ink(i: number, j: number, value: number) {
    const k = 4 * ((i & 127) + n * (j & 127))
    if (inverse) value = 264 - value
    pixels[k] = value
    pixels[k + 1] = value
    pixels[k + 2] = value
    pixels[k + 3] = 255
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      let val = 233
      if (!clusters) {
        const x = (i % 64) - 31.5,
          y = (j % 64) - 31.5
        const radius = Math.max(Math.abs(x), Math.abs(y))
        const spin = i < 64 !== j < 64
        const v = (Math.hypot(x, y) - 1.22 * Math.atan2(y, x) + 8) % 7.665
        if (
          radius > 27 ||
          Math.abs(radius - 22) < 1.8 ||
          Math.abs(radius - 15) < 2 ||
          (radius < 11 && (spin ? v < 3 : true))
        )
          val = 47
      }
      ink(i, j, val)
    }
  if (clusters) {
    function oval(cx: number, cy: number, a: number, w: number, h: number, shade: number) {
      const c = Math.cos(a),
        s = Math.sin(a),
        r = Math.ceil(Math.max(w, h))
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) {
          const u = (c * i + s * j) / w,
            v = (c * j - s * i) / h
          if (u * u + v * v <= 1) ink(Math.round(cx) + i, Math.round(cy) + j, shade)
        }
    }
    const flowers = [
      [13, 22, 1.17],
      [61, 4, 0.73],
      [90, 52, 1.08],
      [40, 87, 1.12],
      [74, 105, 0.85],
      [117, 89, 0.93],
      [46, 37, 0.5],
      [7, 119, 0.51],
      [117, 6, 0.58],
      [15, 61, 0.64],
      [66, 69, 0.62],
      [27, 96, 0.49],
      [107, 24, 0.46],
    ]
    for (const [k, [x, y, r]] of flowers.entries()) {
      for (let j = 0; j < 13; j++) {
        const a = k + 2.4 * j + 0.17 * Math.sin(j)
        const d = r * (16 + 5 * Math.cos(1.2 * j + k))
        oval(x + Math.cos(a) * d, y + Math.sin(a) * d, a + 0.48, 7 * r, 2.8 * r, 96 + (j % 3) * 29)
      }
      for (let j = 0; j < 15; j++) {
        const d = r * (10 - 0.6 * j),
          a = k + 2.4 * j
        const u = x + Math.cos(a) * d,
          v = y + Math.sin(a) * d
        oval(u, v, a + 1, 5 * r, 3.6 * r, 43 + (j % 3) * 24)
        oval(u, v, a + 1, 3 * r, 1.3 * r, 193)
      }
    }
  }
  const map = new T.DataTexture(pixels, n, n)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  const material = new T.MeshStandardMaterial({ map, roughness: 0.86, side: T.DoubleSide })
  // Keep a thread or petal stable as it crosses a pixel. Filter in UV
  // space so the same print resolves fully at arm's length.
  material.onBeforeCompile = (shader) => {
    // The rectilinear print has sharper transitions than the floral.
    shader.uniforms.uPrintBias = { value: clusters ? 1.0 : 1.62 }
    shader.fragmentShader =
      'uniform float uPrintBias;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor *= texture2D(map, vMapUv, uPrintBias);',
      )
  }
  return material
}

// Model both faces of a folded sample as one continuous ring. The
// vertical print coordinate follows the cloth to the weighted hem.
function cloth(tall: boolean) {
  const mesh = new Mold(),
    uv: number[] = []
  const n = tall ? 36 : 56
  const stations = tall
    ? [0, 0.025, 0.22, 0.62, 0.84, 0.925, 0.985, 1]
    : [0, 0.013, 0.041, 0.13, 0.46, 0.75, 0.931, 0.985, 1]
  for (let k = 0; k < stations.length; k++) {
    const t = stations[k]
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = 2 * Math.PI * u
      const wave = a + (1 - t) * 0.062 * Math.sin(5 * a + 0.4) + 0.05 * Math.cos(4 * t)
      const fold = Math.sin(wave * 11) + 0.5 * Math.sin(wave * 7 + t)
      const rumple = Math.exp(-t * 24) * Math.sin(3 * a + 0.55)
      const width = tall
        ? 0.267 + 0.032 * t + 0.042 * Math.exp(-(((t - 0.925) * 20) ** 2))
        : 0.123 + (0.091 + 0.016 * Math.cos(a * 3.0 + t)) * (1 - t) ** 1.5
      const turn = tall ? Math.tanh(1.63 * Math.sin(a)) / 0.926 : Math.sin(a)
      const x = width * turn + (tall ? 0.004 : 0.013) * Math.sin(a) * fold + 0.01 * Math.sin(t * 6)
      const z =
        Math.cos(a) *
        (tall ? 0.082 + 0.012 * fold : 0.087 + 0.055 * (1 - t) + 0.023 * fold + 0.022 * rumple)
      const y =
        t * (tall ? 1.069 : 1.008) +
        (tall
          ? -0.059 * t ** 13 * Math.abs(turn)
          : 0.007 * t * fold + 0.008 * (1 - t) ** 12 * (1 + Math.sin(a * 6)))
      const v = mesh.vertex(new T.Vector3(x, y, z))
      uv.push((tall ? 9 : 8) * u + 0.011 * fold, (y + 0.004 * fold) * (tall ? 5.35 : 7.08))
      if (i && k) mesh.indices.push(v - n - 2, v - n - 1, v, v - n - 2, v, v - 1)
    }
  }
  const g = mesh.geometry()
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.name = tall ? 'Dumas shoulder' : 'Dumas gathered textile'
  // Average normals along the two selvages.
  const normal = g.attributes.normal
  for (let j = 0; j < normal.count; j += n + 1) {
    const a = new T.Vector3().fromBufferAttribute(normal, j)
    a.add(new T.Vector3().fromBufferAttribute(normal, j + n)).normalize()
    for (const k of [j, j + n]) normal.setXYZ(k, a.x, a.y, a.z)
  }
  return g
}

export function dumasDisplay(put: Put, m: Finishes, cube: T.BufferGeometry) {
  const frames = new Mold()
  const bolt = cloth(false),
    shoulder = cloth(true)
  for (const s of [-1, 1]) {
    const mat = print(s === 1)
    const dark = 0x3c3530
    const hue = s === 1 ? 0xd2c4b2 : 0xfff5df
    const x = s * 1.32,
      z = -1.19
    put(shoulder, s > 0 ? print(true, true) : mat, s > 0 ? 0xebd3bc : hue, x, 0.706, z, 1, 1, 1)
    frames.line(
      [
        [x - 0.171, 0.419, z],
        [x, 0.636, z],
        [x + 0.171, 0.419, z],
      ],
      0.014,
    )
    frames.line(
      [
        [x, 0.419, z],
        [x, 1.782, z],
      ],
      0.012,
    )
    frames.line(
      [
        [x - 0.302, 1.702, z],
        [x - 0.18, 1.76, z],
        [x, 1.782, z],
        [x + 0.18, 1.76, z],
        [x + 0.302, 1.702, z],
      ],
      0.013,
    )
    for (const [u, v] of [
      [s < 0 ? 0.763 : 0.924, -0.747],
      [1.493, -0.415],
    ]) {
      put(bolt, mat, hue, s * u, 0.42, v, 1, 1, 1, 0, 0, -s * 0.115)
      const hoop: T.Vector3[] = []
      for (let j = 0; j <= 18; j++) {
        const a = (Math.PI * j) / 18
        hoop.push(new T.Vector3(s * u - 0.13 * Math.cos(a), 1.408 + 0.099 * Math.sin(a), v))
      }
      frames.cord(hoop, 0.006)
      frames.line(
        [
          [s * u - 0.129, 1.409, v],
          [s * u - 0.129, 0.426, v],
          [s * u + 0.129, 0.426, v],
          [s * u + 0.129, 1.409, v],
        ],
        0.009,
      )
    }
    // Two small folded cards. The copy is illegible.
    for (const k of [-1, 1]) {
      const u = s * (s > 0 ? 1.207 : 1.095) + k * 0.061
      const z = s > 0 ? -0.316 + 0.026 * k : -0.412
      const turn = s > 0 ? -0.412 + 0.19 * k : 0.35 * k
      put(cube, m.stone, 0xe3d4bb, u, 0.489, z, 0.136, 0.136, 0.006, 0, 0, turn)
      // Fine upright motifs of different lengths either side of the fold.
      for (let i = -2; i <= 2; i++) {
        const w = i * 0.021,
          h = 0.072 + 0.027 * Math.cos(3 * i + k)
        const c = Math.cos(turn),
          r = Math.sin(turn)
        put(
          cube,
          m.stone,
          i % 2 ? 0x705247 : 0x9f927c,
          u + w * c + 0.004 * r,
          0.438 + h / 2,
          z + 0.004 * c - w * r,
          0.013,
          h,
          0.003,
          0,
          0,
          turn,
        )
      }
    }
    // The low dark platform and its single draped stand seen through
    // the door are provisional. Leave the back glazing free of plaques.
    put(cube, m.bronze, dark, s * 0.62, 0.346, -4.979, 1.239, 0.232, 0.83)
  }
  put(cube, m.stone, 0x674b40, 0, 0.671, -4.905, 0.58, 0.418, 0.478)
  put(frames.geometry(), m.bronze, 0xa78c5f, 0, 0, 0, 1, 1, 1)
}
