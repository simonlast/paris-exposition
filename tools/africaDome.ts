// Finds where each roll of mud and each peg stands on the dome of French West
// Africa, from marks on two plates, A45405 (west) and A45444S (east), and on
// the small photograph 00159226 of the ministry's library (north-east). Every
// mark is a line in pixels of the 2000 pixel scan. A roll runs from its top to
// its foot, a peg from the wall to its tip.
//
//   node tools/africaDome.ts        writes src/places/albert/africaDome.json
import { writeFileSync } from 'node:fs'
import { PerspectiveCamera, Vector3 } from 'three'
import { africaFrame } from '../src/places/albert/africa.ts'
import { centre, egg, radius } from '../src/places/albert/africaPlan.ts'
import { comparisonViews } from '../src/archive/matches.ts'
import { groundHeight, rad } from '../src/world/model.ts'

type Mark = [number, number, number, number]
// Read on crops at four times size: `corner` of the crop, then pixels of it.
const plates: {
  id: string
  corner: [number, number]
  rolls: (Mark | [...Mark, number])[]
  pegs: Mark[]
}[] = [
  {
    id: 'A45405',
    corner: [890, 150],
    // The fifth number is the width.
    rolls: [
      [785, 145, 775, 245, 70],
      [855, 215, 850, 290, 66],
      [640, 170, 605, 265, 50],
      [665, 215, 650, 310, 56],
      [900, 190, 940, 240, 50],
      [985, 240, 1040, 350, 44],
      [752, 385, 748, 622, 60],
      [985, 395, 1025, 636, 60],
      [895, 530, 886, 782, 60],
      [612, 530, 582, 775, 58],
      [545, 420, 492, 655, 58],
      [1110, 588, 1185, 832, 56],
      [1135, 465, 1210, 705, 56],
      [400, 595, 340, 850, 60],
      [500, 330, 445, 450, 62],
      [1230, 590, 1296, 885, 56],
      [572, 868, 562, 1085, 64],
      [895, 890, 905, 1068, 66],
      [728, 962, 730, 1240, 84],
      [1208, 935, 1240, 1158, 60],
      [1085, 1005, 1062, 1372, 78],
      [425, 1040, 400, 1310, 70],
      [320, 958, 285, 1205, 60],
      [1290, 1090, 1345, 1335, 60],
      [1368, 1035, 1388, 1235, 52],
      [250, 720, 230, 965, 60],
      [196, 1085, 176, 1255, 60],
      [1270, 1160, 1255, 1375, 90],
      [1408, 1210, 1425, 1400, 50],
      [540, 215, 498, 315, 56],
    ],
    pegs: [
      [575, 365, 500, 255],
      [650, 400, 628, 300],
      [740, 335, 737, 215],
      [878, 380, 912, 252],
      [965, 328, 1047, 232],
      [1070, 435, 1125, 325],
      [1095, 405, 1182, 320],
      [1140, 438, 1282, 398],
      [1178, 492, 1280, 430],
      [1230, 575, 1297, 562],
      [460, 455, 358, 352],
      [380, 495, 265, 467],
      [360, 540, 222, 508],
      [330, 632, 290, 625],
      [445, 830, 370, 740],
      [562, 862, 490, 775],
      [920, 885, 943, 785],
      [1048, 805, 1117, 728],
      [1218, 932, 1352, 818],
      [1335, 978, 1448, 955],
      [1350, 1020, 1455, 983],
      [1390, 1133, 1437, 1126],
      [305, 950, 210, 885],
      [235, 870, 172, 840],
      [215, 1045, 78, 993],
      [572, 1138, 525, 1050],
      [932, 1160, 960, 1050],
      [1238, 1210, 1325, 1145],
      [1400, 1315, 1503, 1277],
      [1445, 1383, 1475, 1379],
      [280, 1220, 190, 1165],
      [150, 1320, 52, 1278],
    ],
  },
  {
    id: 'A45444S',
    corner: [420, 160],
    rolls: [
      [708, 160, 710, 350, 56],
      [570, 480, 572, 662, 60],
      [800, 470, 822, 665, 66],
      [685, 610, 692, 822, 56],
      [935, 640, 972, 852, 52],
      [985, 480, 1052, 718, 46],
      [422, 650, 422, 845, 56],
      [682, 930, 690, 1098, 64],
      [985, 920, 1010, 1112, 58],
      [402, 960, 382, 1130, 64],
      [530, 1040, 512, 1410, 62],
      [852, 1040, 858, 1350, 66],
      [1165, 1115, 1165, 1475, 60],
      [190, 1180, 180, 1410, 60],
      [645, 200, 618, 285, 50],
      [530, 250, 530, 360, 50],
      [870, 220, 885, 370, 54],
      [1180, 700, 1190, 795, 50],
      [232, 780, 225, 910, 56],
      [1222, 1060, 1222, 1220, 54],
      [345, 590, 340, 725, 56],
      [1290, 1120, 1310, 1335, 56],
    ],
    pegs: [
      [525, 415, 460, 335],
      [615, 345, 580, 280],
      [710, 435, 710, 385],
      [815, 385, 840, 308],
      [890, 460, 1030, 340],
      [968, 420, 1020, 380],
      [1065, 520, 1160, 450],
      [1075, 475, 1205, 420],
      [1095, 525, 1160, 510],
      [1120, 570, 1260, 522],
      [400, 405, 298, 370],
      [380, 460, 270, 400],
      [365, 475, 278, 465],
      [330, 540, 212, 507],
      [460, 375, 412, 345],
      [400, 920, 290, 860],
      [322, 880, 230, 825],
      [560, 845, 520, 800],
      [705, 915, 700, 848],
      [810, 865, 828, 768],
      [965, 940, 1005, 885],
      [1100, 880, 1168, 830],
      [1230, 945, 1345, 915],
      [1185, 1010, 1260, 965],
      [1250, 1008, 1332, 1003],
      [1275, 1088, 1408, 1062],
      [195, 915, 98, 878],
      [205, 1005, 95, 970],
      [180, 1058, 64, 1027],
      [395, 1180, 335, 1135],
      [708, 1165, 700, 1115],
      [1010, 1185, 1060, 1125],
      [1235, 1275, 1335, 1238],
      [1335, 1345, 1428, 1315],
    ],
  },
  {
    // 340 pixels wide, read at 18 times that size: only the clearest rolls.
    id: '00159226',
    corner: [148, 8],
    rolls: [
      [395, 170, 390, 370, 56],
      [500, 160, 515, 260, 54],
      [590, 200, 592, 365, 58],
      [470, 290, 480, 500, 58],
      [335, 390, 325, 505, 54],
      [590, 420, 600, 590, 62],
      [690, 370, 705, 510, 58],
      [800, 300, 815, 420, 54],
      [265, 430, 225, 590, 56],
      [390, 560, 385, 700, 58],
      [560, 560, 565, 650, 56],
      [660, 590, 670, 700, 56],
      [810, 580, 835, 740, 58],
      [345, 760, 335, 1000, 62],
      [425, 760, 420, 1060, 66],
      [560, 740, 565, 900, 60],
      [620, 700, 630, 890, 60],
      [700, 760, 705, 960, 62],
      [790, 780, 795, 940, 60],
      [880, 700, 890, 860, 58],
    ],
    pegs: [],
  },
]
// The camera of 00159226 in metres of the plate, solved from twelve corners of
// the walls. The middle of the picture is `across` pixels from its left edge.
const small = {
  at: new Vector3(62.7132, 1.9907, -13.9844),
  right: new Vector3(-0.4266, -0.0009, -0.9044),
  up: new Vector3(0.0232, 0.9997, -0.012),
  ahead: new Vector3(-0.9041, 0.0261, 0.4265),
  focal: 290.87,
  across: 170,
  down: 169.23,
}
const out = { rolls: [] as number[][], pegs: [] as number[][] }
const round = (v: number) => Math.round(v * 1000) / 1000
const inverse = africaFrame().invert()
type Ray = { from: Vector3; along: Vector3 }
for (const { id, corner, rolls, pegs } of plates) {
  const m = comparisonViews.find((v) => v.id === id)
  const camera = new PerspectiveCamera(m?.fov, m?.aspect, 0.1, 500)
  if (m) {
    camera.setViewOffset(2000, 1484, 0, -m.shift * 1484, 2000, 1484)
    camera.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
    camera.updateMatrixWorld()
  }
  const ray = (x: number, y: number): Ray => {
    if (!m)
      return {
        from: small.at,
        along: small.ahead
          .clone()
          .addScaledVector(small.right, (corner[0] + x / 18 - small.across) / small.focal)
          .addScaledVector(small.up, (small.down - corner[1] - y / 18) / small.focal)
          .normalize(),
      }
    const p = new Vector3(
      ((corner[0] + x / 4) / 2000) * 2 - 1,
      1 - ((corner[1] + y / 4) / 1484) * 2,
      0.5,
    )
    p.unproject(camera).applyMatrix4(inverse)
    const from = camera.position.clone().applyMatrix4(inverse)
    return { from, along: p.sub(from).normalize() }
  }
  // Where a ray meets the dome, or comes nearest to its edge.
  const meet = ({ from, along }: Ray) => {
    let best = Infinity,
      at = new Vector3()
    for (let t = 15; t < 75; t += 0.02) {
      const p = along.clone().multiplyScalar(t).add(from)
      if (p.y < egg[0][0] || p.y > egg.at(-1)![0]) continue
      const gap = Math.hypot(p.x - centre.x, p.z - centre.z) - radius(p.y)
      if (gap < best) [best, at] = [gap, p]
      if (gap <= 0) break
    }
    return { turn: Math.atan2(at.x - centre.x, at.z - centre.z), y: at.y }
  }
  const near = (list: number[][], turn: number, y: number) =>
    list.some((o) => Math.hypot(2 * Math.sin((o[0] - turn) / 2) * radius(y), (o[1] - y) * 0.7) < 0.42)
  const [oldRolls, oldPegs] = [[...out.rolls], [...out.pegs]]
  for (const [x0, y0, x1, y1, w = 60] of rolls) {
    const [top, foot] = [meet(ray(x0, y0)), meet(ray(x1, y1))]
    if (
      near(
        oldRolls.map((r) => [r[2], r[3]]),
        foot.turn,
        foot.y,
      )
    )
      continue
    // Close to the tip a small step sideways is a large turn: keep those upright.
    if (top.y > 20.7) [top.turn, top.y] = [foot.turn, Math.max(foot.y + 0.35, 20.7)]
    out.rolls.push([top.turn, top.y, foot.turn, foot.y, w / 4 / 48].map(round))
  }
  for (const [x0, y0, x1, y1] of pegs) {
    const base = meet(ray(x0, y0))
    if (near(oldPegs, base.turn, base.y)) continue
    // The tip lies straight out from the wall, higher or lower. Of all lengths,
    // take the one whose tip comes nearest to its mark.
    const tip = ray(x1, y1),
      r = radius(base.y)
    let best = [Infinity, 0, 0]
    for (let long = 0.5; long < 1.05; long += 0.05)
      for (let rise = -0.3; rise < 0.7; rise += 0.02) {
        const p = new Vector3(
          centre.x + (r + long) * Math.sin(base.turn),
          base.y + rise,
          centre.z + (r + long) * Math.cos(base.turn),
        )
        const off =
          p.sub(tip.from).cross(tip.along).length() +
          0.3 * Math.abs(long - 0.72) +
          0.08 * Math.abs(rise - 0.12)
        if (off < best[0]) best = [off, long, rise]
      }
    out.pegs.push([base.turn, base.y, best[1], best[2]].map(round))
  }
}
const lines = (list: number[][]) =>
  list.map((l) => '    ' + JSON.stringify(l).replaceAll(',', ', ')).join(',\n')
writeFileSync(
  new URL('../src/places/albert/africaDome.json', import.meta.url),
  `{\n  "rolls": [\n${lines(out.rolls)}\n  ],\n  "pegs": [\n${lines(out.pegs)}\n  ]\n}\n`,
)
console.log(out.rolls.length, 'rolls', out.pegs.length, 'pegs')
