import * as T from 'three'
import { layer, Mold } from './geometry/mold.ts'
import { britishFrame, tintedCasting } from './britishMetal.ts'
import { lampSite } from './britainGarden.ts'

// In A45534 the nearer glass is both higher in the frame and larger.
// The opposed arms run across the verge, almost along the optical axis.
// See research/atlas/britain.md for the common-height construction.
export function britishLamp(scene: T.Scene) {
  const parts = new Map<number, Mold>()
  const metal = layer(parts, 0x6e6b67),
    rim = layer(parts, 0x403d3d),
    pale = layer(parts, 0x9d9c98)
  const glass = layer(parts, 0xcecdc5)
  // Revolve an ordered meridian. Duplicate hard rims by starting a new
  // profile. At the poles use a single vertex instead of a collapsed ring.
  function turn(m: Mold, x: number, y: number, profile: number[][], n = 20) {
    let last = -1
    let pole = false
    for (const [h, r] of profile) {
      const k = m.p.length / 3
      for (let i = 0; i < (r === 0 ? 1 : n); i++) {
        const a = (i * Math.PI * 2) / n
        m.vertex(new T.Vector3(x + r * Math.sin(a), y + h, r * Math.cos(a)))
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
  turn(metal, 0, 0, [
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
  turn(rim, 0, 0, [
    [8.729, 0.096],
    [8.735, 0.125],
    [8.757, 0.126],
    [8.76, 0.112],
  ])
  turn(
    pale,
    0,
    9.424,
    Array.from({ length: 13 }, (_, i) => [
      -0.098 * Math.cos((i * Math.PI) / 12),
      i === 12 ? 0 : 0.098 * Math.sin((i * Math.PI) / 12),
    ]),
  )
  for (const sign of [-1, 1]) {
    // Two visible pairs of ears clamp the metal socket.
    for (const y of [8.817, 9.13]) {
      const u = sign * 0.117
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
    const x = sign * 1.21
    const y = 7.89
    const pin = 9.01
    // Sweep through the curl as one tube. Separate uncapped sweeps left
    // a wedge of sky at the joint in the broadside view.
    const curl = Array.from({ length: 27 }, (_, i) => {
      const a = (i * Math.PI * 2.1) / 26
      const r = 0.091 - (0.066 * i) / 26
      return new T.Vector3(x + sign * r * 0.82 * Math.cos(a), pin - r * Math.sin(a), 0)
    })
    const arm = new T.CubicBezierCurve3(
      new T.Vector3(sign * 0.08, 9.13, 0),
      new T.Vector3(sign * 0.5, 9.55, 0),
      new T.Vector3(sign * 1.32, 9.58, 0),
      curl[0],
    )
    metal.cord([...arm.getPoints(28).slice(0, -1), ...curl], 0.028, 9)
    metal.line(
      [
        [x, y + 0.718, 0],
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
        [0.183, 0.16],
        [0.195, 0.249],
        [0.221, 0.249],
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
    )
    turn(
      rim,
      x,
      y,
      [
        [0.179, 0.164],
        [0.188, 0.259],
        [0.209, 0.258],
        [0.221, 0.246],
      ],
      24,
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
    )
    // Opaline globe, broad at the neck, small dark terminal below the glass.
    turn(
      glass,
      x,
      y,
      [
        [-0.139, 0],
        [-0.139, 0.042],
        [-0.111, 0.085],
        [-0.065, 0.134],
        [-0.012, 0.167],
        [0.05, 0.18],
        [0.114, 0.18],
        [0.187, 0.166],
        [0.189, 0],
      ],
      24,
    )
    turn(
      rim,
      x,
      y + 0.033,
      [
        [-0.206, 0],
        [-0.199, 0.029],
        [-0.174, 0.046],
        [-0.157, 0.052],
        [-0.153, 0.048],
      ],
      16,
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
  // Centre the casting on the square shaft. The street runs along world Z.
  lamp.position.set(lampSite.x + lampSite.shaft, 0, lampSite.z).applyMatrix4(britishFrame())
  lamp.name = 'Britain · verge lamp'
  lamp.castShadow = lamp.receiveShadow = true
  scene.add(lamp)
}
