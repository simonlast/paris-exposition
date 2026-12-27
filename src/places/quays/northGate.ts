import * as T from 'three'
import { closeCity } from '../../kit/kit.ts'

// Looking into the north landing from the river. Plate 751 shows an open
// passage below the right half of the fan. The hidden hinges are uncertain.
export function northGate(parent: T.Object3D, radius = 1.6, spring = 2.65, vault = 2.3, setback = 1.3) {
  type Point = [number, number]
  const instances: T.Matrix4[] = []
  const { sin, cos, PI } = Math
  function scaled([x, y]: Point): Point {
    return [(x * radius) / 1.6, y <= 2.65 ? (y * spring) / 2.65 : spring + ((y - 2.65) * vault) / 2.3]
  }
  // Overlap consecutive ends to close the mitres on each strap.
  function bar(path: Point[], w = 0.035, z = 0, d = 0.052, roll = 0) {
    let [x, y] = scaled(path[0])
    for (let i = 1; i < path.length; i++) {
      const [u, v] = scaled(path[i]),
        len = Math.hypot(u - x, v - y)
      const matrix = new T.Matrix4().makeRotationZ(Math.atan2(v - y, u - x))
      if (roll) matrix.multiply(new T.Matrix4().makeRotationX(roll))
      matrix.scale(new T.Vector3(len + w * 0.23, w, d))
      matrix.setPosition((x + u) * 0.5, (y + v) * 0.5, z)
      instances.push(matrix)
      x = u
      y = v
    }
  }
  function curve(n: number, f: (t: number) => Point): Point[] {
    return Array.from({ length: n + 1 }, (_, i) => f(i / n))
  }
  function volute(x: number, y: number, r: number, sense: number) {
    bar(
      curve(r > 0.4 ? 24 : 17, (t) => {
        const a = sense * 2.65 * PI * t,
          l = r * (1 - 0.89 * t)
        return [x + l * cos(a), y + l * sin(a)]
      }),
      0.043,
      0.018,
      0.059,
    )
  }
  // Elliptical head with five splayed, round-backed petals. The larger
  // central petal follows the keystone, the lowest pair return onto the jambs.
  const fan = (a: number, r = 1): Point => [1.56 * r * sin(a), 2.65 + 2.25 * r * cos(a)]
  bar(
    curve(26, (t) => fan(PI * (t - 0.5))),
    0.068,
    0,
    0.092,
  )
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.193 * PI
    bar(
      curve(20, (t) => {
        const u = 2 * PI * t
        return fan(a + 0.297 * sin(u) * (0.98 + 0.04 * cos(u)), 0.704 - 0.272 * cos(u))
      }),
      0.046,
      0.023,
      0.066,
    )
    // The upper portions read as pale ridged leaves, with dark slits
    // around the perimeter. Recess the radiating folds behind the rim.
    for (let j = -6; j <= 6; j++) {
      const u = j / 6
      const tip = fan(a + 0.22 * u, 0.733 + 0.179 * Math.sqrt(1 - 0.886 * u * u))
      const root = fan(a + 0.066 * u, 0.434 + 0.06 * u * u)
      bar([root, tip], 0.052, -0.021 + Math.abs(j % 2) * 0.014, 0.054, j % 2 ? -0.32 : 0.32)
    }
  }
  for (const sign of [-1, 1]) {
    bar(
      [
        [sign * 1.565, 0.025],
        [sign * 1.565, 2.66],
      ],
      0.074,
      0,
      0.088,
    )
    bar(
      [
        [0, 3.57],
        [sign * 0.44, 3.54],
        [sign * 0.725, 3.42],
        [sign * 0.91, 3.05],
        [sign * 1.05, 2.91],
        [sign * 1.27, 2.85],
        [sign * 1.45, 2.9],
        [sign * 1.55, 3.047],
      ],
      0.057,
      0.016,
      0.077,
    )
    bar(
      [
        [sign * 0.04, 3.56],
        [sign * 0.265, 3.8],
        [sign * 0.42, 4.12],
        [sign * 0.495, 4.415],
      ],
      0.032,
      -0.017,
    )
    bar(
      [
        [sign * 1.56, 2.66],
        [sign * 1.56, 3.1],
      ],
      0.047,
    )
  }
  // Narrow rods return onto the large foot scroll. The dark diagonal at
  // lower right in the plate belongs to an obstruction in front of the arch.
  bar(
    [
      [-1.52, 0.08],
      [0, 0.08],
      [0, 3.61],
    ],
    0.065,
    0.009,
    0.085,
  )
  bar(
    [
      [-1.53, 0.08],
      [-1.53, 3.06],
    ],
    0.057,
  )
  for (const [x, y, top] of [
    [-1.3, 0.08, 2.415],
    [-1.04, 0.874, 2.537],
    [-0.81, 0.856, 2.39],
    [-0.55, 0.74, 2.67],
    [-0.28, 0.08, 2.675],
  ]) {
    bar(
      [
        [x, y],
        [x, top],
      ],
      0.039,
    )
  }
  volute(-0.945, 0.51, 0.465, 1)
  bar(
    [
      [-0.48, 0.52],
      [-0.48, 0.08],
    ],
    0.042,
  )
  for (const [x, y, r, h] of [
    [-1.285, 2.55, 0.206, 2.91],
    [-0.865, 2.601, 0.245, 3.473],
    [-0.406, 2.948, 0.364, 3.562],
  ]) {
    volute(x, y, r, -1)
    bar(
      [
        [x + r, y],
        [x + r, h],
      ],
      0.042,
    )
  }
  bar(
    [
      [0, 3.49],
      [0, 3.691],
    ],
    0.046,
    0.029,
    0.066,
  )
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ color: 0x90989b, metalness: 0.43, roughness: 0.59 }),
    instances.length,
  )
  instances.forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.name = 'North landing grille'
  mesh.position.z = -setback
  mesh.userData.customFinish = true
  mesh.layers.set(closeCity)
  mesh.receiveShadow = true
  parent.add(mesh)
}
