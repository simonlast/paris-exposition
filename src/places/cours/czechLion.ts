import { Vector3 } from 'three'
import type { Form, XYZ } from './form.ts'

// The two-tailed lion of Bohemia by Otto Gutfreund, a flat relief of broad overlapping planes.
// Traced from A45401S and A46201, both laid square on the slab: 400 pixels to a metre there,
// 856 wide and 900 high. Each limb is a plane of its own, `level` is how far it stands out.
// The cuts are the dark lines that both plates show; the hollow of a plane is inferred.
type Plane = { level: number; outline: [number, number][] }
const planes: Plane[] = [
  // Body, from the neck to the rump.
  {
    level: 0.062,
    outline: [
      [345, 200],
      [470, 210],
      [550, 190],
      [570, 300],
      [600, 375],
      [655, 430],
      [695, 500],
      [640, 570],
      [540, 540],
      [440, 500],
      [335, 445],
      [328, 330],
    ],
  },
  // Head with its crown, turned left, and the open jaw.
  {
    level: 0.09,
    outline: [
      [248, 112],
      [278, 92],
      [300, 58],
      [345, 42],
      [365, 62],
      [400, 48],
      [432, 40],
      [445, 72],
      [488, 82],
      [522, 112],
      [552, 165],
      [566, 235],
      [520, 262],
      [440, 250],
      [382, 238],
      [352, 196],
      [330, 150],
      [296, 148],
      [268, 138],
    ],
  },
  {
    level: 0.075,
    outline: [
      [262, 160],
      [300, 156],
      [350, 148],
      [372, 196],
      [312, 208],
      [250, 180],
    ],
  },
  // Fore legs with spread claws.
  {
    level: 0.074,
    outline: [
      [74, 146],
      [98, 132],
      [96, 108],
      [128, 92],
      [146, 118],
      [164, 104],
      [180, 140],
      [250, 190],
      [330, 232],
      [392, 270],
      [370, 322],
      [300, 312],
      [205, 274],
      [132, 220],
      [118, 196],
      [78, 184],
      [96, 164],
    ],
  },
  {
    level: 0.082,
    outline: [
      [54, 288],
      [92, 272],
      [150, 260],
      [212, 284],
      [330, 312],
      [430, 330],
      [436, 456],
      [332, 446],
      [262, 452],
      [204, 414],
      [170, 434],
      [124, 440],
      [132, 402],
      [68, 390],
      [90, 356],
      [50, 342],
      [82, 314],
    ],
  },
  // Hind legs.
  {
    level: 0.076,
    outline: [
      [330, 462],
      [442, 466],
      [440, 524],
      [414, 602],
      [342, 642],
      [290, 716],
      [254, 752],
      [212, 746],
      [222, 694],
      [172, 736],
      [120, 738],
      [132, 702],
      [80, 660],
      [142, 648],
      [198, 638],
      [236, 592],
      [252, 536],
    ],
  },
  {
    level: 0.084,
    outline: [
      [456, 470],
      [560, 470],
      [646, 540],
      [640, 616],
      [692, 650],
      [684, 696],
      [632, 702],
      [612, 760],
      [550, 772],
      [472, 766],
      [444, 736],
      [414, 720],
      [422, 682],
      [500, 660],
      [532, 636],
      [520, 600],
      [464, 560],
    ],
  },
  // The tail swings down from the rump and up the edge of the slab, then parts in two tufts.
  {
    level: 0.056,
    outline: [
      [560, 290],
      [604, 372],
      [660, 410],
      [702, 448],
      [722, 490],
      [738, 440],
      [742, 340],
      [728, 282],
      [690, 250],
      [648, 250],
      [610, 276],
      [560, 232],
      [600, 216],
      [700, 214],
      [752, 232],
      [776, 300],
      [778, 420],
      [784, 540],
      [760, 598],
      [706, 624],
      [650, 596],
      [612, 520],
      [556, 400],
    ],
  },
  {
    level: 0.064,
    outline: [
      [582, 190],
      [592, 120],
      [604, 70],
      [632, 112],
      [660, 66],
      [674, 150],
      [658, 238],
      [604, 250],
    ],
  },
  {
    level: 0.058,
    outline: [
      [640, 240],
      [662, 150],
      [696, 106],
      [728, 122],
      [778, 56],
      [772, 150],
      [748, 202],
      [700, 232],
    ],
  },
]
const cuts: [number, number, number, number][] = [
  // Mane and ribs.
  [382, 202, 424, 198],
  [336, 246, 372, 232],
  [440, 240, 472, 236],
  [508, 214, 514, 250],
  [482, 96, 500, 118],
  [310, 328, 362, 322],
  [440, 328, 466, 324],
  [484, 314, 540, 310],
  [338, 408, 382, 400],
  [440, 404, 464, 398],
  // Eye, claws, loin and hocks.
  [286, 138, 306, 146],
  [84, 160, 134, 150],
  [106, 122, 140, 142],
  [82, 330, 146, 318],
  [84, 372, 150, 352],
  [262, 298, 270, 312],
  [246, 556, 262, 572],
  [552, 470, 618, 512],
  [476, 574, 530, 616],
  [168, 694, 214, 668],
  [470, 744, 486, 712],
  [540, 752, 544, 712],
  [600, 740, 588, 702],
]
const px = 400,
  mid = 428
const reach = (x: number, y: number, [a, b, c, d]: readonly number[]) => {
  const t = Math.max(
    0,
    Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)),
  )
  return Math.hypot(x - a - t * (c - a), y - b - t * (d - b))
}
// Pixels in from the edge of a plane, less than nothing outside it.
function inside(x: number, y: number, outline: [number, number][]) {
  let far = 1e9,
    within = false
  for (let i = 0; i < outline.length; i++) {
    const [a, b] = outline[i],
      [c, d] = outline[(i + 1) % outline.length]
    far = Math.min(far, reach(x, y, [a, b, c, d]))
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) within = !within
  }
  return within ? far : -far
}
// How far the stone stands out of the slab, in metres.
function depth(x: number, y: number) {
  let out = -1
  for (const { level, outline } of planes) {
    const d = inside(x, y, outline)
    // A steep edge with a round arris, and a slight swell towards the middle of the plane.
    const h =
      d < 0
        ? d * 0.02
        : 1.45 * level * Math.sqrt(1 - (1 - Math.min(1, d / 13)) ** 2) + 0.022 * Math.min(1, d / 50)
    out = Math.max(out, h)
  }
  for (const cut of cuts) out -= 0.034 * Math.max(0, 1 - reach(x, y, cut) / 8) * Number(out > 0.02)
  return out
}

// Laid on a slab whose face lies at z, its foot at y 0 and its middle at x 0.
export function lion(f: Form, z: number, step = 6) {
  const [x0, y0, w, h] = [42, 30, Math.ceil(750 / step), Math.ceil(752 / step)]
  const height = Array.from({ length: (w + 1) * (h + 1) }, (_, k) =>
    depth(x0 + step * (k % (w + 1)), y0 + step * Math.floor(k / (w + 1))),
  )
  const at = (i: number, j: number) =>
    height[Math.min(h, Math.max(0, j)) * (w + 1) + Math.min(w, Math.max(0, i))]
  const corner = (i: number, j: number): XYZ => [
    (x0 + step * i - mid) / px,
    (900 - y0 - step * j) / px,
    z + Math.max(-0.15, at(i, j)),
  ]
  const lean = (i: number, j: number) =>
    new Vector3(at(i - 1, j) - at(i + 1, j), at(i, j + 1) - at(i, j - 1), (2 * step) / px).normalize()
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (Math.max(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)) <= 0) continue
      const [a, b, c, d] = [corner(i, j + 1), corner(i + 1, j + 1), corner(i + 1, j), corner(i, j)],
        [na, nb, nc, nd] = [lean(i, j + 1), lean(i + 1, j + 1), lean(i + 1, j), lean(i, j)]
      f.tri(a, b, c, [na, nb, nc])
      f.tri(a, c, d, [na, nc, nd])
    }
}
