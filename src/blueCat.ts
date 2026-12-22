import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Limb, skin } from './backdrop/limbs.ts'

// The white cat at the head of the blue barge's stairs, x930–985 y1428–1515 of
// A45420S. It sits upright like an Egyptian bronze, forelegs together, tall ears
// up, on a thin plinth. The plate shows its front and one flank; the back and the
// tail follow the Egyptian type. In metres, facing +x.
type Station = [x: number, y: number, z: number, r: number]
// A limb whose line and thickness bend smoothly through every station. Short
// links blend without a ring at each joint.
function limb(stations: Station[]): Limb[] {
  const line = new T.CatmullRomCurve3(stations.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const girth = new T.CatmullRomCurve3(stations.map((s) => new T.Vector3(s[3], 0, 0)))
  const steps = Math.ceil(line.getLength() / 0.0135)
  const at = (i: number) => line.getPoint(i / steps).toArray() as T.Vector3Tuple
  const thick = (i: number) => girth.getPoint(i / steps).x
  return Array.from({ length: steps }, (_, i) => [at(i), at(i + 1), thick(i), thick(i + 1)])
}
const pair = (limbs: Limb[]) =>
  limbs.flatMap(([a, b, r, s]): Limb[] => [
    [a, b, r, s],
    [[a[0], a[1], -a[2]], [b[0], b[1], -b[2]], r, s],
  ])
// A thin shell from a curved foot to the tip, open toward the front.
const ear: Limb[] = Array.from({ length: 9 }, (_, i) => {
  const t = (-0.1 + (1.2 * i) / 8) * Math.PI
  return [
    [0.03 - 0.022 * Math.sin(t), 0.684 - 0.004 * Math.cos(t), 0.034 - 0.027 * Math.cos(t)],
    [0.016 - 0.003 * Math.sin(t), 0.79, 0.047 - 0.003 * Math.cos(t)],
    0.0065,
    0.0035,
  ]
})
const cat: Limb[] = [
  // From the crown of the neck down the back, and down the breast.
  ...limb([
    [0.02, 0.66, 0, 0.044],
    [0.018, 0.58, 0, 0.05],
    [0.008, 0.49, 0, 0.063],
    [-0.022, 0.38, 0, 0.08],
    [-0.066, 0.25, 0, 0.098],
    [-0.1, 0.12, 0, 0.1],
  ]),
  ...limb([
    [0.026, 0.5, 0, 0.05],
    [0.034, 0.42, 0, 0.06],
    [0.022, 0.34, 0, 0.06],
    [-0.01, 0.25, 0, 0.06],
  ]),
  // Skull, brow and muzzle.
  ...limb([
    [0.018, 0.662, 0, 0.05],
    [0.05, 0.66, 0, 0.049],
    [0.076, 0.643, 0, 0.034],
    [0.104, 0.632, 0, 0.0215],
  ]),
  ...pair([
    // Haunch, hind foot, foreleg with its paw.
    ...limb([
      [-0.125, 0.12, 0.05, 0.07],
      [-0.07, 0.145, 0.074, 0.076],
      [-0.015, 0.1, 0.086, 0.055],
      [0.012, 0.052, 0.09, 0.034],
    ]),
    ...limb([
      [-0.06, 0.026, 0.094, 0.025],
      [0.03, 0.024, 0.095, 0.023],
      [0.075, 0.021, 0.094, 0.022],
      [0.094, 0.018, 0.093, 0.017],
    ]),
    ...limb([
      [0.03, 0.42, 0.034, 0.045],
      [0.052, 0.32, 0.038, 0.04],
      [0.07, 0.2, 0.034, 0.028],
      [0.078, 0.1, 0.031, 0.022],
      [0.082, 0.036, 0.031, 0.021],
      [0.104, 0.022, 0.031, 0.022],
      [0.124, 0.017, 0.031, 0.016],
    ]),
    // Cheek, whisker pad and the rim of the eye.
    [[0.042, 0.642, 0.024], [0.07, 0.636, 0.018], 0.03, 0.022],
    [[0.094, 0.624, 0.008], [0.1, 0.626, 0.006], 0.0155, 0.0145],
    [[0.081, 0.672, 0.016], [0.066, 0.679, 0.036], 0.0065, 0.005],
    [[0.079, 0.656, 0.02], [0.066, 0.661, 0.036], 0.004, 0.004],
    ...ear,
  ]),
  // The nose, and the tail round the right flank to the forefeet.
  [[0.121, 0.638, -0.004], [0.121, 0.638, 0.004], 0.006, 0.006],
  ...limb([
    [-0.16, 0.075, 0, 0.034],
    [-0.196, 0.036, 0.03, 0.026],
    [-0.172, 0.022, 0.098, 0.021],
    [-0.09, 0.019, 0.142, 0.019],
    [0.01, 0.018, 0.146, 0.017],
    [0.078, 0.016, 0.132, 0.012],
  ]),
]

export function seatedCat() {
  const s = skin(cat, 0.0085, 0.0095)
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(s.position, 3))
  body.setAttribute('normal', new T.Float32BufferAttribute(s.normal, 3))
  body.setIndex(s.index)
  const plinth = new T.BoxGeometry(0.46, 0.05, 0.34).translate(-0.02, -0.02, 0)
  plinth.deleteAttribute('uv')
  const g = mergeGeometries([body, plinth])!
  g.translate(0, 0.045, 0)
  g.name = 'Poiret cat'
  return g
}
