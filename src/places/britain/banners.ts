import * as T from 'three'
import { mastSite } from './garden.ts'
import { britishFrame, tintedCasting } from './metal.ts'
import { badges, type DesignName } from '../../kit/flags/bunting.ts'
import { fly, sheets } from '../../kit/flags/index.ts'
import { layer, type Mold } from '../../geometry/mold.ts'

// Four banners hang from bars on the masts beside the British pavilion: Wales,
// England and Ireland on the three side masts of A45534, and a pale one on the
// mast behind, known only by its shadow there. A45536 shows them from below, tied
// in at the foot and bellied, and A45525 the full breadth of the blue one.
export function britishBanners(scene: T.Scene, picture?: T.Texture) {
  if (picture) badges.value = picture
  const parts = new Map<number, Mold>()
  const rod = layer(parts, 0x765e46)
  const frame = britishFrame()
  const [long, hoist] = sheets.gonfalon
  // `angle` turns the bar about the mast, from the front of the pavilion. `cant` is
  // its slope, `lean` how far the foot hangs to one side.
  function hang(
    design: DesignName,
    [x, y, z]: [number, number, number],
    [wide, tall]: [number, number],
    angle: number,
    { cant = 0, lean = 0, begin = 0, swing = 1 },
  ) {
    const out = new T.Vector3(Math.sin(angle), 0, Math.cos(angle)).transformDirection(frame)
    fly('gonfalon', design, new T.Vector3(x, y, z).applyMatrix4(frame), {
      bearing: (Math.atan2(out.z, out.x) * 180) / Math.PI,
      stretch: [tall / long, wide / hoist, swing],
      // Along the cloth's own axis, which runs from right to left.
      slope: [-cant, -lean / tall],
      begin,
      tape: false,
    })
  }
  function pennant(
    design: DesignName,
    x: number,
    z: number,
    top: number,
    w: number,
    h: number,
    angle: number,
    begin: number,
    cant = 0,
    slip = 0,
    // The wall is a hand away. It pushes the lower half outwards and takes some swing.
    lean = 0,
    swing = 1,
  ) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const point = (a: number, b: number, d: number) =>
      new T.Vector3(x + c * a + s * d, top - b + cant * a, z - s * a + c * d)
    // The hitches lie astride the pole. A45534 pins the slight cant of
    // both spars and a sideways slide along the first, under tension.
    const bar = w * 0.51 + Math.abs(slip)
    rod.cord([point(-bar, 0, 0.126), point(bar, 0, 0.126)], 0.021, 8)
    for (const u of [-0.39, 0.39]) rod.cord([point(u * w, 0, 0.126), point(0, -0.245, 0.028)], 0.009, 5)
    // The foot is made fast to the mast, as at the pulley in A45536.
    const foot = (h * 5.4) / long
    rod.cord([point(lean, foot, 0.126), point(0, foot + 0.06, 0.02)], 0.011, 5)
    hang(design, point(slip, 0, 0.126).toArray(), [w, h], angle, {
      cant,
      lean: lean - slip,
      begin,
      swing,
    })
  }
  pennant('wales', -7.83, -4.3, 15.32, 1.18, 5.6, 0.11, 22, 0.076, 0.074, -0.3)
  pennant('england', -7.83, -9.7, 15.45, 1.54, 5.07, 0.96, 21.2, 0.27, 0, -0.35, 0.5)
  pennant('ireland', 7.83, -9.7, 15.81, 1.06, 6.65, 1.15, 6, 0, 0, 0.45, 0.5)
  // Inferred from the changing outline of the shadow in A45534 and A45535. The hem
  // and the crossbar cast separate shadows on the curved wall. The device is unknown.
  const v = (x: number, y: number, z = 0) => new T.Vector3(mastSite.x + x, y, mastSite.z + z)
  rod.cord([v(-2.91, 16.38), v(0.56, 16.38)], 0.044, 9)
  for (const u of [0, 0.25, 0.5, 0.75, 1])
    rod.cord([v(-2.49 + 1.94 * u, 16.38), v(-2.49 + 1.94 * u, 15.94, 0.21)], 0.012, 5)
  hang('pale', v(-1.52, 15.94, 0.21).toArray(), [1.94, 4.27], 0, { lean: 0.79, begin: 21.6 })
  rod.cord([v(-0.73, 15.94 - (4.27 * 5.4) / long, 0.21), v(0, 11.2, 0.05)], 0.008, 5)
  const mesh = new T.Mesh(
    tintedCasting(parts),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 }),
  )
  mesh.name = 'British banner bars'
  mesh.applyMatrix4(frame)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
