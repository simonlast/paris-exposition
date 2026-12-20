import * as T from 'three'
import { layer, Mold } from './geometry/mold.ts'
import { britishFrame, tintedCasting } from './britishMetal.ts'
import { lampSite } from './britainGarden.ts'

// Léon A45534. Reprojection at the present verge position gives glass
// centres 8.26 and 7.59 m high. The arm at right is shorter in the image.
// Depth, opposite-side fasteners, alloy and globe transmission are estimates.
export function britishLamp(scene: T.Scene) {
  const parts = new Map<number, Mold>()
  const metal = layer(parts, 0x6e6b67),
    rim = layer(parts, 0x403d3d),
    pale = layer(parts, 0x9d9c98)
  const glass = layer(parts, 0xcecdc5)
  // Revolve an ordered meridian. Duplicate hard rims by starting a new
  // profile. At the poles use a single vertex instead of a collapsed ring.
  function turn(m: Mold, x: number, y: number, profile: number[][], n = 20, s = 1) {
    let last = -1
    let pole = false
    for (const [h, r] of profile) {
      const k = m.p.length / 3
      for (let i = 0; i < (r === 0 ? 1 : n); i++) {
        const a = (i * Math.PI * 2) / n
        m.vertex(new T.Vector3(x + s * r * Math.sin(a), y + s * h, s * r * Math.cos(a)))
      }
      if (last >= 0) {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          if (!pole) m.indices.push(last + i, last + j, k + (r === 0 ? 0 : i))
          if (r !== 0) m.indices.push(k + i, last + (pole ? 0 : j), k + j)
        }
      }
      last = k
      pole = r === 0
    }
  }
  const post = 0.022
  turn(metal, post, 0, [
    [8.734, 0],
    [8.734, 0.118],
    [8.757, 0.119],
    [8.775, 0.106],
    [8.812, 0.104],
    [8.834, 0.114],
    [8.849, 0.115],
    [8.856, 0.103],
    [9.199, 0.1],
    [9.21, 0.108],
    [9.227, 0.106],
    [9.235, 0.083],
    [9.25, 0.062],
    [9.345, 0.042],
    [9.347, 0],
  ])
  turn(rim, post, 0, [
    [8.729, 0.096],
    [8.735, 0.125],
    [8.757, 0.126],
    [8.76, 0.112],
  ])
  turn(
    pale,
    post,
    9.424,
    Array.from({ length: 13 }, (_, i) => [
      -0.098 * Math.cos((i * Math.PI) / 12),
      i === 12 ? 0 : 0.098 * Math.sin((i * Math.PI) / 12),
    ]),
  )
  for (const sign of [-1, 1]) {
    // Two visible pairs of ears clamp the metal socket.
    for (const y of [8.817, 9.13]) {
      const u = post + sign * 0.117
      metal.line(
        [
          [u, y - 0.045, 0],
          [u, y + 0.045, 0],
        ],
        0.039,
        8,
      )
      pale.line(
        [
          [u, y, -0.055],
          [u, y, 0.055],
        ],
        0.022,
        6,
      )
      for (const face of [-1, 1])
        pale.cord(
          Array.from(
            { length: 11 },
            (_, i) =>
              new T.Vector3(
                u + 0.023 * Math.cos((i * Math.PI) / 5),
                y + 0.023 * Math.sin((i * Math.PI) / 5),
                face * 0.045,
              ),
          ),
          0.007,
          5,
        )
    }
    const left = sign < 0,
      x = left ? -0.456 : 0.468,
      y = left ? 8.262 : 7.592,
      s = left ? 1 : 0.9
    const base = left ? 0.024 : 0.036
    const curve = new T.CubicBezierCurve3(
      new T.Vector3(post + sign * 0.045, left ? 9.13 : 8.92, 0),
      new T.Vector3(post + sign * 0.205, left ? 9.75 : 9.305, 0),
      new T.Vector3(x + sign * 0.105, left ? 10.02 : 9.105, 0),
      new T.Vector3(x + sign * 0.02, left ? 9.5 : 8.68, 0),
    )
    metal.cord(curve.getPoints(28), 0.032, 10)
    const pin = left ? 9.419 : 8.622
    // The flattened curls turn back on themselves at each suspension pin.
    const spiral = Array.from({ length: 27 }, (_, i) => {
      const a = (i * Math.PI * 2.16) / 26,
        r = 0.081 - (0.056 * i) / 26
      return new T.Vector3(x - sign * r * 0.65 * Math.sin(a) + sign * 0.018, pin + r * Math.cos(a), 0)
    })
    rim.cord(spiral, 0.024, 8)
    metal.line(
      [
        [x, y + 0.718 * s, 0],
        [x, pin + 0.023, 0],
      ],
      0.014,
      8,
    )
    turn(
      pale,
      x,
      pin - 0.193,
      [
        [-0.021, 0.014],
        [-0.017, 0.022],
        [0.016, 0.022],
        [0.022, 0.014],
      ],
      10,
    )
    turn(
      metal,
      x,
      y,
      [
        [0.183, 0.168],
        [0.195, 0.26],
        [0.221, 0.26],
        [0.24, 0.237],
        [0.264, 0.221],
        [0.321, 0.187],
        [0.369, 0.15],
        [0.415, 0.136],
        [0.587, 0.132],
        [0.62, 0.158],
        [0.635, 0.154],
        [0.641, 0],
      ],
      24,
      s,
    )
    turn(
      rim,
      x,
      y,
      [
        [0.179, 0.178],
        [0.188, 0.27],
        [0.209, 0.269],
        [0.221, 0.255],
      ],
      24,
      s,
    )
    turn(
      rim,
      x,
      y,
      [
        [0.596, 0.131],
        [0.6, 0.17],
        [0.62, 0.177],
        [0.635, 0.17],
        [0.64, 0.148],
      ],
      24,
      s,
    )
    turn(
      metal,
      x,
      y,
      [
        [0.621, 0.166],
        [0.649, 0.15],
        [0.674, 0.119],
        [0.694, 0.072],
        [0.71, 0.071],
        [0.724, 0.034],
        [0.75, 0.033],
        [0.75, 0],
      ],
      24,
      s,
    )
    turn(
      pale,
      x,
      y,
      [
        [0.655, 0.129],
        [0.67, 0.139],
        [0.677, 0.105],
      ],
      24,
      s,
    )
    // Opaline globe, broad at the neck, small dark terminal below the glass.
    turn(
      glass,
      x,
      y,
      [
        [-0.172 + base, 0],
        [-0.172 + base, 0.042],
        [-0.149 + base, 0.089],
        [-0.105 + 0.9 * base, 0.145],
        [-0.035 + 0.5 * base, 0.18],
        [0.04, 0.195],
        [0.114, 0.195],
        [0.187, 0.178],
        [0.189, 0],
      ],
      24,
      s,
    )
    turn(
      rim,
      x,
      y + base * s,
      [
        [-0.206, 0],
        [-0.199, 0.029],
        [-0.174, 0.046],
        [-0.157, 0.052],
        [-0.153, 0.048],
      ],
      16,
      s,
    )
  }
  const geometry = tintedCasting(parts)
  const material = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.63, roughness: 0.385 })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <metalnessmap_fragment>',
      `
    #include <metalnessmap_fragment>
    // Only opal reaches this blue reflectance in the casting palette.
    float opal=smoothstep(.37,.53,diffuseColor.b);
    diffuseColor.rgb*=1.-.41*opal;
    metalnessFactor*=1.-opal;
    roughnessFactor=mix(roughnessFactor,.205,opal);
   `,
    )
  }
  const lamp = new T.Mesh(geometry, material)
  lamp.applyMatrix4(britishFrame().multiply(new T.Matrix4().makeTranslation(lampSite.x, 0, lampSite.z)))
  lamp.name = 'Britain · verge lamp'
  lamp.castShadow = lamp.receiveShadow = true
  scene.add(lamp)
}
