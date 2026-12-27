// Southwest standard only. Coordinates are local to the shaft, in metres.
// The 751 plate constrains the visible joints. See research/ronde.md for
// stereo observations, vertical registration and unresolved back views.
import type { Foundry, Knot } from '../../../src/places/bridge/bridgeCandelabrum.ts'
import * as T from 'three'
const { sin, cos } = Math
const tau = 2 * Math.PI
type Pt = [number, number, number]
export function bronzeGroup(b: Foundry, bronze: number, aged: number) {
  const anchors: Record<string, Pt> = {
    '3.head': [-0.3853, 4.04, 0.4219],
    '3.shoulder1': [-0.6233, 3.6903, 0.3587],
    '3.shoulder-1': [-0.2113, 3.7483, 0.4688],
    '3.hand1': [-1.01, 3.321, 0.201],
    '3.hand-1': [-0.2895, 3.7323, 0.7611],
    '3.knee1': [-0.5247, 2.7265, 0.647],
    '3.knee-1': [-0.0611, 2.7747, 0.762],
    '3.ankle1': [-0.4182, 2.2731, 0.5576],
    '3.ankle-1': [0.15, 2.319, 0.5762],
    '0.head': [0.8777, 4.0292, 0.2214],
    '0.hand-1': [0.717, 3.473, 0.654],
    '0.knee-1': [1.006, 3.092, 0.258],
    '0.ankle-1': [0.965, 2.681, 0.164],
  }
  const start = b.used
  const pos = (p: Pt, q: Pt, t = 0.5): Pt => [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
    p[2] + (q[2] - p[2]) * t,
  ]
  const off = (p: Pt, x: number, y: number, z: number): Pt => [p[0] + x, p[1] + y, p[2] + z]
  const knot = (p: Pt, r: number, d = r): Knot => [...p, r, d]
  const tube = (arr: Knot[], n = 16, col = bronze) => b.sweep(arr, col, b.sides(n))
  const dot = (p: Pt, w: number, h = w, d = w, n = 12, col = bronze) => b.boss(...p, w, h, d, col, n)
  const heads: Pt[] = []
  const upper: Pt = [-0.1383, 4.3063, -0.2686],
    lower: Pt = [-0.7586, 3.5634, -0.403]
  b.yaw = 0
  function figure(
    i: number,
    angle: number,
    tilt: number,
    hip: Pt,
    belly: Pt,
    head: Pt,
    limbs: [Pt, Pt, Pt, Pt, Pt, Pt, Pt, Pt][],
    faceAngle: number,
  ) {
    const local = (p: Pt, x: number, y: number, z: number): Pt =>
      off(p, x * cos(angle) + z * sin(angle), y, z * cos(angle) - x * sin(angle))
    // The sleeve is a hole in the actual torso surface. The first arm
    // ring stitches to that edge rather than passing through the torso.
    const roll = i === 3 ? -0.205 : i === 2 ? 0.289 : 0.381
    const sa = sin(faceAngle),
      ca = cos(faceAngle),
      st = sin(tilt),
      ct = cos(tilt),
      sr = sin(roll),
      cr = cos(roll)
    const face = (left: number, up: number, z: number): Pt => {
      const x = left * cr - up * sr,
        y = left * sr + up * cr
      const w = y * ct - z * st,
        d = z * ct + y * st
      return off(head, x * ca + d * sa, w, d * ca - x * sa)
    }
    const deltoid = pos(limbs[0][0], limbs[1][0])
    const chest = pos(belly, deltoid, 0.51)
    const neck = i === 2 ? face(0, -0.182, -0.054) : pos(deltoid, head, 0.525)
    const shoulder = new T.Vector3(...limbs[1][0]).sub(new T.Vector3(...limbs[0][0]))
    const half = Math.hypot(shoulder.x, shoulder.z) * 0.5
    const slope = shoulder.y * 0.5
    const ux = shoulder.x / (2 * half),
      uz = shoulder.z / (2 * half)
    const rows: [Pt, number, number, number][] = [
      [off(hip, 0, -0.014, 0), 0.226, i === 2 ? 0.15 : 0.171, 0],

      [off(hip, 0, 0.045, 0), i === 2 ? 0.215 : 0.231, 0.195, 0],
      [pos(hip, belly, 0.38), i === 2 ? 0.202 : 0.225, 0.219, 0],
      [pos(hip, belly, 0.78), 0.209, 0.21, 0],
      [pos(belly, deltoid, 0.07), 0.2, i === 3 ? 0.215 : 0.19, 0],
      [pos(belly, deltoid, 0.26), 0.186, 0.182, 0],
      [chest, 0.208, 0.18, 0.25],
      [off(deltoid, 0, -0.113, 0), half * 0.82, 0.169, 0.7],
      [off(deltoid, 0, -0.043, 0), half * 0.84, 0.171, 0.9],
      [deltoid, half * 0.85, 0.154, 1],
      [off(deltoid, 0, 0.048, 0), half * 0.81, 0.141, 0.9],
      [off(deltoid, 0, 0.086, 0), half * 0.72, 0.119, 0.64],
      [pos(deltoid, neck, 0.789), 0.126, 0.12, 0.24],
      [neck, 0.104, 0.096, 0],
      [face(0, -0.071, -0.028), 0.094, 0.091, 0],
    ]
    const radius = 1 + b.detail
    const n = radius * 8
    const offset = b.used / 3
    if (b.used + 3 * n * rows.length > b.p.length) throw Error('Body exceeds casting capacity')
    const vertices = new Int32Array(n * rows.length)
    const vi = (k: number, l: number) => vertices[k * n + ((l + n) % n)]
    const color = new T.Color(bronze)
    for (let k = 0; k < rows.length; k++) {
      const [p, r, d, roll] = rows[k]
      for (let l = 0; l < n; l++) {
        if (k > 7 && k < 11 && (l + radius) % (n / 2) > 0 && (l + radius) % (n / 2) < 2 * radius)
          continue
        vertices[k * n + l] = b.used / 3
        const a = (tau * l) / n - (i === 2 ? Math.max(0, 5 - k) * 0.055 : 0)
        const x = cos(a) * r,
          z = -sin(a) * d
        const cursor = b.used
        b.p[cursor] = p[0] + x * ux - z * uz
        const navel = k === 3 && l === (n * 3) / 4 ? 0.012 : 0
        b.p[cursor] += uz * navel
        const high = i === 2 || i === 0 ? Math.max(0, 0.33 * cos(a) - 0.66 * sin(a)) : 0
        const raised = Math.max(0, 6 - k) * (i === 0 ? 0.017 : 0.032) * high
        b.p[cursor + 1] = p[1] + slope * roll * cos(a) + raised
        b.p[cursor + 2] = p[2] + x * uz + (z - navel) * ux
        color.toArray(b.c, cursor)
        b.used += 3
      }
    }
    const firstTriangle = b.written
    for (let k = 1; k < rows.length; k++) {
      for (let l = 0; l < n; l++) {
        if (k > 7 && k <= 11 && (l + radius) % (n / 2) < 2 * radius) continue
        const a0 = vi(k - 1, l),
          a1 = vi(k - 1, l + 1),
          a2 = vi(k, l),
          a3 = vi(k, l + 1)
        b.strip(a0, a1, a2, a2, a1, a3)
      }
    }
    const end = vi(rows.length - 1, 0)
    // Pelvis ring splits into two thigh sockets along a shared curved seam.
    for (let k = 1; k < n - 1; k += 2) b.strip(end, end + k, end + k + 1, end, end + k + 1, end + k + 2)
    const bridge = b.used / 3
    for (let k = 1; k < 4; k++) {
      const a = 3 * vi(0, (3 * n) / 4),
        c = 3 * vi(0, n / 4),
        t = k / 4
      for (let h = 0; h < 3; h++) b.p[b.used + h] = b.p[a + h] * (1 - t) + b.p[c + h] * t
      b.p[b.used + 1] -= 0.119 * sin(Math.PI * t)
      color.toArray(b.c, b.used)
      b.used += 3
    }
    const legs: number[][] = []
    function stitch(loop: number[], start: number, down: boolean) {
      const m = loop.length
      let best = Infinity,
        shift = 0
      for (let q = 0; q < m; q++) {
        let distance = 0
        for (let t = 0; t < m; t++) {
          const a = 3 * loop[t],
            c = 3 * (start + ((t + q) % m))
          for (let h = 0; h < 3; h++) distance += (b.p[a + h] - b.p[c + h]) ** 2
        }
        if (distance < best) {
          best = distance
          shift = q
        }
      }
      for (let t = 0; t < m; t++) {
        const a = loop[t],
          c = loop[(t + 1) % m],
          u = start + ((t + shift) % m),
          v = start + ((t + 1 + shift) % m)
        if (down) b.strip(u, v, a, a, v, c)
        else b.strip(a, c, u, u, c, v)
      }
    }
    const armSpans: number[][] = []
    const bodyEnd = b.used / 3
    for (let j = 0; j < 2; j++) {
      const s = j === 0 ? 1 : -1
      const [sh, el, hand, th, knee, ank, toe, bend] = limbs[j]
      const loop: number[] = []
      const left = (j === 0 ? n / 2 : 0) - radius,
        right = left + 2 * radius
      for (let l = left; l < right; l++) loop.push(vi(7, l))
      for (let k = 7; k < 11; k++) loop.push(vi(k, right))
      for (let l = right; l > left; l--) loop.push(vi(11, l))
      for (let k = 11; k > 7; k--) loop.push(vi(k, left))
      const m = loop.length,
        start = b.used / 3
      b.mark(i + '.shoulder' + s, 1, m)
      b.mark(i + '.hand' + s, 10, m)
      const grip = i === 2
      const atFace = i === 3 && j === 1
      const palm = pos(hand, bend, 0.52)
      // Derive both hands from the same staff centreline and the wrist.
      const at = j === 0 ? lower : upper
      const axis = new T.Vector3(...upper).sub(new T.Vector3(...lower)).normalize()
      const back = new T.Vector3(...hand).sub(new T.Vector3(...at))
      back.addScaledVector(axis, -back.dot(axis)).normalize()
      const wrap = new T.Vector3().crossVectors(axis, back).multiplyScalar(s)
      const around = (u: number, v: number, w: number): Pt => [
        at[0] + axis.x * u + back.x * v + wrap.x * w,
        at[1] + axis.y * u + back.y * v + wrap.y * w,
        at[2] + axis.z * u + back.z * v + wrap.z * w,
      ]
      b.sweep(
        [
          knot(pos(sh, deltoid, 0.16), 0.102, 0.102),
          knot(pos(sh, pos(el, deltoid), 0.064), 0.103, 0.105),
          knot(pos(sh, el, 0.23), 0.106, 0.107),
          knot(pos(sh, el, 0.43), atFace ? 0.112 : 0.101, atFace ? 0.115 : 0.103),
          knot(pos(sh, el, 0.66), atFace ? 0.107 : 0.098, atFace ? 0.105 : 0.093),
          knot(pos(pos(sh, el, 0.811), hand, 0.032), 0.089),
          knot(pos(el, pos(sh, hand), grip && j === 1 ? 0.158 : 0.199), 0.084),
          knot(pos(pos(el, hand, 0.219), sh, 0.039), 0.088),
          knot(pos(el, hand, 0.438), 0.083, 0.086),
          knot(pos(el, hand, 0.728), 0.071),
          knot(hand, 0.062),
          knot(grip ? around(j === 0 ? -0.006 : -0.077, 0.077, 0) : palm, 0.066, 0.057),
          knot(
            grip ? around(j === 0 ? 0 : -0.022, 0.047, 0) : pos(hand, bend, 0.84),
            grip ? 0.053 : atFace ? 0.061 : 0.055,
            0.045,
          ),
          knot(
            grip ? around(j === 0 ? 0 : 0.038, 0.034, 0) : bend,
            grip ? 0.035 : atFace ? 0.051 : 0.034,
            grip ? 0.031 : 0.02,
          ),
        ],
        bronze,
        m,
      )
      joinSleeve()
      function joinSleeve() {
        // Where the forearm folds tightly, stop each side at the elbow's
        // bisector instead of allowing swept sections to cut through.
        const bendAxis = new T.Vector3(...hand)
          .sub(new T.Vector3(...el))
          .normalize()
          .sub(new T.Vector3(...sh).sub(new T.Vector3(...el)).normalize())
          .normalize()
        const pivot = new T.Vector3(...el)
        const delta = new T.Vector3()
        for (let k = 2; k <= 10; k++)
          for (let v = 0; v < m; v++) {
            const at = 3 * (start + k * m + v)
            delta.fromArray(b.p, at).sub(pivot)
            const along = delta.dot(bendAxis)
            const bound = (k - 6) * 0.012
            if (k === 6 || (along - bound) * (k - 6) < 0)
              delta
                .addScaledVector(bendAxis, bound - along)
                .add(pivot)
                .toArray(b.p, at)
          }
        // Open the arm cap but retain the rounded end at the wrist.
        const cap = b.written - 6 * (m - 2)
        for (let l = 0; l < m - 2; l++) b.index.copyWithin(cap + 3 * l, cap + 6 * l + 3, cap + 6 * l + 6)
        b.written -= 3 * (m - 2)
        stitch(loop, start, false)
      }
      armSpans.push([start, start + 14 * m])
      shapeHand()
      function shapeHand() {
        if (grip && b.detail) {
          for (let k = 0; k < 4; k++) {
            const h = (k - 1.5) * 0.027 + 0.002 * cos(k * 3)
            tube(
              [
                knot(around(h * 0.63, 0.042, 0.009), 0.023),
                knot(around(h, 0.032, 0.031), 0.018),
                knot(around(h + 0.002, 0.012, 0.033), 0.016),
                knot(around(h - 0.002, -0.009, 0.028), 0.016),
                knot(around(h - 0.003, -0.022, 0.016), 0.015),
                knot(around(h * 0.86, -0.023, -0.001), 0.012),
                knot(around(h * 0.8, -0.018, -0.013), 0.007),
              ],
              9,
            )
          }
          tube(
            [
              knot(around(s * 0.011, 0.045, -0.014), 0.028),
              knot(around(s * 0.035, 0.029, -0.033), 0.023),
              knot(around(s * 0.045, 0.003, -0.031), 0.02),
              knot(around(s * 0.036, -0.019, -0.024), 0.019),
              knot(around(s * 0.017, -0.042, -0.008), 0.012),
            ],
            10,
          )
        } else if (b.detail && i === 3 && j === 1) {
          // A, B and C show one raised digit beside the chin, with the
          // knuckles turning into the gathered foliage below the face.
          for (let k = 0; k < 4; k++) {
            const root: Pt = off(palm, 0.009 - k * 0.022, 0.014 - k * 0.005, 0.018)
            tube(
              [
                knot(root, 0.021),
                knot(off(root, -0.003, 0.033, 0.027), 0.018),
                knot(off(root, -0.013, 0.055, 0.014), 0.015),
                knot(off(root, -0.014, 0.062, -0.008), 0.013),
                knot(off(root, -0.008, 0.052, -0.023), 0.009),
              ],
              8,
            )
          }
          const chin = face(-0.063, -0.136, 0.174)
          tube(
            [
              knot(off(palm, 0.039, -0.007, -0.002), 0.029),
              knot(off(pos(palm, chin, 0.36), 0.028, 0.007, 0.006), 0.026),
              knot(off(pos(palm, chin, 0.71), 0.017, 0.016, 0.001), 0.021),
              knot(chin, 0.014),
            ],
            10,
          )
        } else if (b.detail) {
          const mid = pos(hand, bend, 0.48)
          const tangent = new T.Vector3()
            .subVectors(new T.Vector3(...bend), new T.Vector3(...hand))
            .normalize()
          const width = new T.Vector3(-tangent.z, 0, tangent.x).normalize()
          const palm = new T.Vector3().crossVectors(width, tangent).normalize()
          const finger = (pt: Pt, u: number, v: number): Pt => [
            pt[0] + width.x * u + palm.x * v,
            pt[1] + width.y * u + palm.y * v,
            pt[2] + width.z * u + palm.z * v,
          ]
          tube(
            [
              knot(local(hand, 0.021 * s, 0, 0), 0.032),
              knot(local(mid, 0.048 * s, 0.014, 0.021), 0.023),
              knot(local(mid, 0.027 * s, 0.024, 0.043), 0.016),
            ],
            8,
          )
          for (let l = -1; l <= 2; l++) {
            const a = finger(mid, (l - 0.5) * 0.025, 0.044)
            tube(
              [
                knot(finger(hand, (l - 0.5) * 0.019, 0.019), 0.019),
                knot(a, 0.017),
                knot(finger(bend, (l - 0.5) * 0.024, 0.03), 0.014),
                knot(finger(bend, (l - 0.5) * 0.021, 0.001), 0.011),
                knot(finger(pos(hand, bend, 0.85), (l - 0.5) * 0.02, -0.021), 0.008),
              ],
              7,
              bronze,
            )
          }
        }
      }
      shapeLeg()
      function shapeLeg() {
        const calf = pos(ank, knee, 0.56)
        // The toe, heel, ankle and calf share one continuous surface.
        const bearing = ank[1] < 2.45
        const heel: Pt = bearing
          ? [ank[0], i === 3 ? 2.185 : 2.181, ank[2]]
          : off(ank, 0, i === 2 ? -0.04 : -0.071, 0)
        const toeAxis = pos(heel, toe, 0.45)
        const socket: number[] = []
        for (let k = 0; k <= n / 2; k++) socket.push(vi(0, (j === 0 ? n / 4 : -n / 4) + k))
        for (let k = 0; k < 3; k++) socket.push(bridge + (j === 0 ? k : 2 - k))
        const count = socket.length
        const foot = b.used / 3
        b.mark(i + '.ankle' + s, 4, count)
        b.mark(i + '.knee' + s, 9, count)
        b.sweep(
          [
            knot(toe, 0.057, 0.031),
            knot(pos(heel, toe, 0.71), 0.074, 0.046),
            knot(toeAxis, 0.069, 0.05),
            knot(pos(heel, toe, 0.124), 0.073, 0.062),
            knot(ank, 0.078, 0.076),
            knot(pos(ank, knee, 0.107), 0.07, 0.072),
            knot(pos(ank, knee, 0.364), 0.092, 0.091),
            knot(calf, 0.116, 0.105),
            knot(pos(ank, knee, 0.811), 0.095, 0.097),
            knot(knee, i === 0 ? 0.117 : 0.114, i === 0 ? 0.116 : 0.128),
            knot(pos(knee, th, th[1] - knee[1] < 0.1 ? (i === 0 ? 0.12 : 0.204) : 0.202), 0.115),
            knot(
              pos(knee, th, th[1] - knee[1] < 0.1 ? (i === 0 ? 0.235 : 0.446) : 0.445),
              th[1] - knee[1] < 0.1 ? (i === 0 ? 0.11 : 0.143) : 0.153,
            ),
          ],
          bronze,
          count,
        )
        function hinge(pivot: Pt, from: Pt, to: Pt, lo: number, mid: number, hi: number) {
          const turn = new T.Vector3(...to)
            .sub(new T.Vector3(...pivot))
            .normalize()
            .sub(new T.Vector3(...from).sub(new T.Vector3(...pivot)).normalize())
            .normalize()
          const base = new T.Vector3(...pivot),
            d = new T.Vector3()
          for (let k = lo; k <= hi; k++)
            for (let u = 0; u < count; u++) {
              const tag = 3 * (foot + k * count + u)
              d.fromArray(b.p, tag).sub(base)
              const x = d.dot(turn),
                threshold = (k - mid) * 0.014
              if (k === mid || (x - threshold) * (k - mid) < 0)
                d.addScaledVector(turn, threshold - x)
                  .add(base)
                  .toArray(b.p, tag)
            }
        }
        hinge(pos(heel, ank, 0.29), toe, knee, 0, 3, 6)
        hinge(knee, ank, th, 6, 9, 11)
        const cap = b.written - 6 * (count - 2)
        for (let k = 0; k < count - 2; k++) b.index.copyWithin(cap + 3 * k, cap + 6 * k, cap + 6 * k + 3)
        b.written -= 3 * (count - 2)
        stitch(socket, foot + 11 * count, true)
        legs.push([foot, b.used / 3])
        if (b.detail) {
          const a = Math.atan2(toe[0] - heel[0], toe[2] - heel[2])
          for (let l = 0; l < 5; l++) {
            const down = i === 2 && j === 1
            const u = (l - 2) * (down ? 0.013 : 0.024) * s,
              f = 0.019 - 0.0031 * l,
              r = 0.019 - 0.0014 * l
            const toePt = (q: number, w: number): Pt =>
              off(
                pos(heel, toe, q),
                u * cos(a) * w + f * sin(a) * w * (down ? 0.28 : 1),
                down ? -0.91 * f * w : 0.001,
                -u * sin(a) * w + f * cos(a) * w * (down ? 0.28 : 1),
              )
            tube(
              [
                knot(toePt(0.64, 0.28), r * 1.26),
                knot(toePt(0.84, 0.86), r * 1.2),
                knot(toePt(0.98, 1), r),
                knot(toePt(1.02, 1), r * 0.45),
              ],
              8,
            )
          }
        }
      }
    }
    fairShoulders()
    function fairShoulders() {
      // Fair the shared shoulder and arm junction. Keep hands and forearms
      // fixed where they engage the rod and gather up the garland.
      const last = legs[1][1]
      const target = new Float32Array((last - offset) * 3)
      const links = new Uint8Array(last - offset)
      for (let step = 0; step < 4; step++) {
        target.fill(0)
        links.fill(0)
        for (let q = firstTriangle; q < b.written; q += 3) {
          const a = b.index[q]
          if (
            a >= last ||
            (a >= armSpans[0][1] && a < legs[0][0]) ||
            (a >= legs[0][1] && a < armSpans[1][0]) ||
            (a >= armSpans[1][1] && a < legs[1][0])
          )
            continue
          for (let h = 0; h < 3; h++) {
            const j = b.index[q + h],
              k = b.index[q + ((h + 1) % 3)]
            if (j >= last || k >= last) continue
            const p = j - offset
            links[p]++
            for (let u = 0; u < 3; u++) target[p * 3 + u] += b.p[k * 3 + u]
          }
        }
        for (let j = offset; j < last; j++) {
          const n = j - offset
          if (!links[n]) continue
          if (
            j < vi(3, 0) ||
            (j >= bridge && j < bodyEnd) ||
            j >= legs[1][0] ||
            (j >= legs[0][0] && j < legs[0][1])
          ) {
            const station = (j >= legs[1][0] ? j - legs[1][0] : j - legs[0][0]) / (radius * 4 + 4)
            const weight =
              j < bodyEnd
                ? j >= bridge
                  ? i === 0
                    ? 0.71
                    : 0.42
                  : i === 0
                    ? 0.5
                    : 0.29
                : station >= 10
                  ? i === 0
                    ? 0.6
                    : 0.23
                  : station >= 8
                    ? 0.117
                    : station >= 2 && station < 5
                      ? 0.16
                      : 0.048
            for (let h = 0; h < 3; h++)
              b.p[3 * j + h] += weight * (target[3 * n + h] / links[n] - b.p[3 * j + h])
            continue
          }
          const arm = j >= bodyEnd
          const span = armSpans[+(j >= armSpans[1][0])]
          const section = ((j - span[0]) * 14) / (span[1] - span[0])
          const weight = arm
            ? section < 3
              ? 0.47
              : section < 7
                ? 0.35
                : section < 10
                  ? 0.29
                  : section < 11
                    ? 0.13
                    : 0
            : j >= vi(7, 0) && j < vi(12, 0)
              ? 0.295
              : 0.136
          for (let h = 0; h < 3; h++)
            b.p[3 * j + h] += weight * (target[3 * n + h] / links[n] - b.p[3 * j + h])
        }
      }
    }
    formFace()
    function formFace() {
      // One closed surface from the jaw to the crown. Stations cluster
      // around the recessed eyes, nose and upper lip of the cast.
      const levels =
        b.detail === 0
          ? [-218, -181, -159, -112, -80, -45, 0, 78, 178, 220]
          : [
              -218, -204, -186, -172, -157, -148, -141, -135, -130, -124, -118, -110, -101, -95, -90,
              -84, -77, -70, -62, -55, -49, -44, -40, -36, -33, -29, -25, -21, -17, -11, -6, 0, 12, 28,
              48, 78, 110, 144, 176, 203, 220,
            ]
      const stations =
        b.detail === 1
          ? levels.filter((v, j) => j % 2 === 0 || [-130, -90, -77, -33, -25, 0].includes(v))
          : levels
      const profile = stations.map((mm) => {
        const y = mm * 0.001
        const r = Math.sqrt(Math.max(0.025, 1 - (y / 0.222) ** 2))
        const rx = 0.175 * r ** 0.813
        const rz = 0.182 * r ** 0.834
        const z = y < 0 ? 0.181 - 0.048 * (-y / 0.218) ** 5 : 0.181 * r ** 1.18
        return [y, rx, rz, z - rz]
      })
      // Densify only the facial arc. Move the surface stations with the
      // lower lid, orbital arch and lips to preserve depth across each crease.
      const sides = [8, 32, 64][b.detail]
      if (b.used + 3 * sides * profile.length > b.p.length) throw Error('Head exceeds casting capacity')
      const base = b.used / 3
      b.mark(i + '.head', stations.indexOf(0), sides)
      const bump = (a: number, w: number) => Math.exp((-a * a) / (w * w))
      for (let k = 0; k < profile.length; k++) {
        const [station, rx, rz, cz] = profile[k]
        for (let n = 0; n < sides; n++) {
          if (heads.length <= k * sides + n) {
            const theta = (tau * n) / sides
            const t = b.detail ? theta - 0.335 * sin(2 * theta) + 0.023 * sin(4 * theta) : theta
            const x = rx * sin(t),
              h = Math.abs(x)
            let y = station,
              z = cz + rz * cos(t)
            if (cos(t) > 0) {
              const eye = h - 0.062
              const lipArc =
                0.003 * bump(h - 0.017, 0.021) - 0.001 * bump(h, 0.01) + 0.003 * bump(h - 0.048, 0.01)
              const arch = 0.006 - Math.min(0.017, 8 * eye * eye) + 0.063 * eye
              y += arch * bump(eye, 0.043) * bump(y + 0.025, 0.049) + lipArc * bump(y + 0.132, 0.031)
              const eyelid = y + 0.034 - arch
              const lip = y + 0.131 - lipArc
              const cheek = h - 0.096
              // Socket, angled lid margins, supraorbital ridge and fat pad.
              z -= 0.042 * bump(eye, 0.042) * bump(y + 0.032, 0.034)
              z += 0.019 * bump(eye, 0.049) * bump(eyelid - 0.034, 0.016)
              z += 0.012 * bump(eye, 0.033) * bump(eyelid - 0.014, 0.012)
              const aperture = 0.012 * bump(eye, 0.029)
              const below = y + 0.044
              z += 0.026 * bump(eye, 0.03) * bump(eyelid - aperture, 0.006)
              z += 0.016 * bump(eye, 0.032) * bump(below + 0.008, 0.0055)
              z += 0.018 * bump(eye, 0.028) * bump(eyelid, 0.016)
              z -= 0.016 * bump(eye, 0.009) * bump(eyelid + 0.001, 0.009)
              z += 0.01 * bump(cheek, 0.042) * bump(y + 0.07 - eye * 0.33, 0.025)
              z += 0.017 * bump(cheek, 0.051) * bump(y + 0.105 - eye * 0.15, 0.05)
              // Bridge, rounded tip, separately turned wings and nostrils.
              z += 0.012 * bump(h, 0.022) * bump(y + 0.054, 0.054)
              z += 0.024 * bump(h, 0.023) * bump(y + 0.078, 0.016)
              z += 0.013 * bump(h - 0.024, 0.014) * bump(y + 0.083, 0.013)
              z -= 0.014 * bump(h - 0.016, 0.008) * bump(y + 0.092, 0.007)
              z -= 0.007 * bump(h - 0.036 + (y + 0.086) * 0.41, 0.01) * bump(y + 0.105, 0.023)
              z += 0.009 * bump(h - 0.012, 0.01) * bump(y + 0.108, 0.018)
              z +=
                bump(h, 0.044) *
                (0.013 * bump(lip - 0.011, 0.009) -
                  0.015 * bump(lip, 0.005) +
                  0.012 * bump(lip + 0.012, 0.008))
              z -= 0.014 * bump(h - 0.045, 0.012) * bump(lip, 0.014)
              z -= 0.006 * bump(h, 0.037) * bump(lip + 0.029, 0.009)
              z += 0.016 * bump(h, 0.057) * bump(y + 0.181, 0.021)
            }
            heads.push([x, y, z])
          }
          const q = face(...heads[k * sides + n])
          b.p[b.used] = q[0]
          b.p[b.used + 1] = q[1]
          b.p[b.used + 2] = q[2]
          color.toArray(b.c, b.used)
          b.used += 3
          if (k) {
            const a = base + k * sides + n,
              c = base + k * sides + ((n + 1) % sides)
            b.strip(a - sides, c - sides, a, a, c - sides, c)
          }
        }
      }
      const stop = b.used / 3 - sides
      for (let k = 1; k < sides - 1; k++)
        b.strip(base, base + k + 1, base + k, stop, stop + k, stop + k + 1)
      if (b.detail)
        for (const s of [-1, 1]) {
          dot(face(s * 0.161, -0.041, -0.014), 0.024, 0.044, 0.029, 10)
          tube(
            [
              knot(face(s * 0.166, -0.076, 0.002), 0.01),
              knot(face(s * 0.187, -0.051, -0.024), 0.01),
              knot(face(s * 0.188, -0.013, -0.025), 0.01),
              knot(face(s * 0.18, -0.01, 0.001), 0.009),
              knot(face(s * 0.169, -0.031, 0.006), 0.007),
            ],
            8,
          )
        }
    }
    // The curls are continuous relief on a shared crown. Roll the
    // irregular fringe in against the temples, above the eyes and at the nape.
    hair()
    function hair() {
      const sides = [12, 36, 72][b.detail],
        rows = [6, 12, 21][b.detail]
      const base = b.used / 3
      if (base + sides * rows + 2 > b.p.length / 3) throw Error('Crown exceeds casting capacity')
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < sides; k++) {
          const a = (tau * k) / sides
          const t = 1 - j / (rows - 1)
          const wave = sin(3 * a + i * 0.87)
          const brow = 1.22 + 0.643 * (1 - cos(a)) + 0.083 * wave + 0.065 * sin(7 * a + i * 0.68)
          const h = 0.055 + t * (brow + 0.054 * sin(14 * a + 2.17 * i))
          const bunched =
            a +
            0.23 * sin(3.2 * t + wave) +
            0.075 * sin(6.61 * t + 4 * a) +
            t * 0.14 * cos(5 * a + i * 0.38)
          const val = sin(12 * bunched + 1.3 * sin(2 * a + t * 4) + i * 0.91)
          const ripple = sin(22 * bunched + 3.52 * t + wave) + 0.5 * cos(31 * a + 1.7 * wave + 7 * t)
          const relief =
            (0.014 * val +
              0.008 * ripple +
              0.005 * cos(23 * bunched + 6 * t) +
              0.012 * wave * sin(t * 5.71)) *
            Math.min(1, t * 5)
          const inset = j === 0 ? 0.043 : 0
          const d = 0.191 + relief - inset
          const p = face(
            d * sin(h) * sin(a) + 0.017 * (1 - t),
            0.033 + (0.204 + relief) * cos(h) - inset * 0.29 + 0.015 * sin(a * 2) * t,
            (d + 0.009) * sin(h) * cos(a) - 0.014,
          )
          b.p[b.used] = p[0]
          b.p[b.used + 1] = p[1]
          b.p[b.used + 2] = p[2]
          color.toArray(b.c, b.used)
          b.used += 3
          if (j) {
            const u = base + j * sides + k,
              v = base + j * sides + ((k + 1) % sides)
            b.strip(u - sides, v - sides, u, u, v - sides, v)
          }
        }
      // Close the underside radially inside the head. The scalp seam
      // is not planar, so both ends need a centre instead of a fan at the edge.
      const lower = b.used / 3,
        upper = lower + 1
      for (const h of [0.011, 0.24]) {
        const p = face(0.012, h, -0.013)
        b.p.set(p, b.used)
        color.toArray(b.c, b.used)
        b.used += 3
      }
      for (let k = 0; k < sides; k++) {
        const a = base + k,
          c = base + ((k + 1) % sides)
        b.strip(lower, c, a, upper, a + (rows - 1) * sides, c + (rows - 1) * sides)
      }
    }
  }
  const J = (k: string) => anchors[k]
  figure(
    3,
    0,
    0.21,
    [-0.348, 3.133, 0.551],
    [-0.353, 3.326, 0.568],
    J('3.head'),
    [
      [
        J('3.shoulder1'),
        [-0.8582, 3.5089, 0.2031],
        J('3.hand1'),
        [-0.49, 3.121, 0.534],
        J('3.knee1'),
        J('3.ankle1'),
        [-0.585, 2.214, 0.651],
        [-1.067, 3.314, 0.166],
      ],
      [
        J('3.shoulder-1'),
        [-0.029, 3.6, 0.742],
        J('3.hand-1'),
        [-0.22, 3.112, 0.57],
        J('3.knee-1'),
        J('3.ankle-1'),
        [0.25, 2.21, 0.713],
        [-0.333, 3.792, 0.696],
      ],
    ],
    0.675,
  )
  figure(
    0,
    1.57,
    0.468,
    [0.653, 3.13, 0.115],
    [0.679, 3.31, 0.134],
    J('0.head'),
    [
      [
        [0.6638, 3.7447, -0.0733],
        [0.636, 3.5971, -0.4303],
        [0.4531, 3.549, -0.7122],
        [0.641, 3.118, -0.021],
        [0.7605, 2.7422, -0.0524],
        [0.668, 2.287, -0.007],
        [0.812, 2.202, -0.162],
        [0.424, 3.505, -0.783],
      ],
      [
        [0.5585, 3.6948, 0.2828],
        [0.472, 3.478, 0.489],
        J('0.hand-1'),
        [0.673, 3.121, 0.245],
        J('0.knee-1'),
        J('0.ankle-1'),
        [1.137, 2.644, 0.114],
        [0.717, 3.39, 0.697],
      ],
    ],
    2.498,
  )
  figure(
    2,
    -1.56,
    0.319,
    [-0.3561, 2.983, -0.624],
    [-0.4065, 3.2481, -0.637],
    [-0.2318, 3.9922, -0.796],
    [
      [
        [-0.3343, 3.6254, -0.7671],
        [-0.6425, 3.4824, -0.855],
        [-0.7914, 3.5528, -0.5731],
        [-0.339, 3.071, -0.766],
        [-0.2545, 2.7376, -0.8155],
        [-0.0828, 2.3114, -0.7101],
        [-0.2065, 2.1973, -0.6774],
        [-0.827, 3.56, -0.479],
      ],
      [
        [-0.2895, 3.6639, -0.403],
        [-0.2892, 3.8828, -0.192],
        [-0.172, 4.1246, -0.225],
        [-0.493, 3.019, -0.453],
        [-0.7579, 3.0395, -0.3394],
        [-0.7406, 2.5978, -0.4765],
        [-0.8889, 2.4413, -0.4532],
        [-0.225, 4.242, -0.209],
      ],
    ],
    -1.123,
  )
  // Menj and Bresson show the shaft ending in a three-pronged fork below
  // the fist. Crosspiece and barbs sit in a common plane on the staff axis.
  tube(
    [knot(pos(upper, lower, -0.045), 0.016), knot(lower, 0.016), knot(pos(upper, lower, 1.21), 0.015)],
    8,
  )
  const fork = (x: number, d: number) => off(pos(lower, upper, -d), 0.279 * x, -0.407 * x, 0.869 * x)
  tube(
    [knot(fork(-0.121, 0.191), 0.022), knot(fork(0, 0.186), 0.028), knot(fork(0.121, 0.191), 0.022)],
    9,
  )
  for (const sign of [-1, 1]) {
    tube(
      [
        knot(fork(0, 0.298), 0.018),
        knot(fork(0.004 * sign, 0.239), 0.027),
        knot(fork(0.031 * sign, 0.206), 0.021),
        knot(fork(0.093 * sign, 0.205), 0.022),
        knot(fork(0.128 * sign, 0.248), 0.024),
        knot(fork(0.177 * sign, 0.301), 0.003),
      ],
      9,
    )
  }
  tube(
    [
      knot(fork(0, 0.227), 0.018),
      knot(fork(0, 0.254), 0.018),
      knot(fork(0, 0.257), 0.053, 0.014),
      knot(fork(0, 0.359), 0.003),
    ],
    10,
  )
  function garland(p: Pt, q: Pt, mid: Pt, end?: Pt) {
    const path: Knot[] = []
    const curve = (t: number) =>
      end ? fabric(p, mid, end, q, t) : pos(pos(p, mid, t), pos(mid, q, t), t)
    const count = b.detail === 2 ? 25 : b.detail === 1 ? 23 : 10
    const tangent = new T.Vector3(),
      across = new T.Vector3(),
      up = new T.Vector3()
    const tint = new T.Color()
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        centre = curve(t)
      path.push(knot(centre, (end ? 0.042 : 0.043) + 0.008 * sin(j * 5)))
      if (!b.detail || !j || j === count) continue
      const prev = curve(t - 0.004),
        next = curve(t + 0.004)
      tangent.set(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize()
      across.set(tangent.z, 0, -tangent.x).normalize()
      up.crossVectors(tangent, across)
      // Overlapping folded bracts, three rows around the actual curve.
      for (let row = 0; row < 3; row++) {
        const a = (row * tau) / 3 + j * 0.672 + 0.665 * sin(4 * j + row * 1.4)
        const outward = across.clone().multiplyScalar(cos(a)).addScaledVector(up, sin(a))
        const side = up.clone().multiplyScalar(cos(a)).addScaledVector(across, -sin(a))
        const length = (0.118 + 0.041 * sin(a * 3 + j * 0.78)) * (t < 0.54 ? 1 : -1)
        const spread = 0.035 + 0.014 * cos(j * 2.61 + row)
        const fall = 0.023 + 0.018 * sin(3 * j + row * 2.46)
        const start = b.used / 3
        tint.setHex((j + row) % 4 ? bronze : aged)
        const vertex = (v: number, u: number, d: number) => {
          if (b.used + 3 > b.p.length) throw Error('Leaf exceeds casting capacity')
          const high = d + 0.029 + (0.045 + 0.016 * cos(7 * a)) * v + 0.014 * sin(Math.PI * v)
          const run = v * length + u * 0.32 * cos(a * 3.4)
          b.p[b.used] = centre[0] + high * outward.x + run * tangent.x + u * side.x
          b.p[b.used + 1] = centre[1] + high * outward.y + run * tangent.y + u * side.y - v * fall
          b.p[b.used + 2] = centre[2] + high * outward.z + run * tangent.z + u * side.z
          tint.toArray(b.c, b.used)
          b.used += 3
        }
        const sides = b.detail === 1 ? 4 : 5
        vertex(0, 0, -0.012)
        for (const v of [0.36, 0.69])
          for (let k = 0; k < sides; k++) {
            const angle = (k * tau) / sides
            vertex(
              v,
              spread * sin(angle) * (v < 0.5 ? 1 : 0.84),
              0.014 * cos(angle) - 0.011 * Math.abs(sin(angle)),
            )
          }
        vertex(1, 0.041 * sin(a * 1.7), -0.016)
        const strip = (a: number, c: number, d: number, e: number, f: number, g: number) =>
          length < 0 ? b.strip(a, d, c, e, g, f) : b.strip(a, c, d, e, f, g)
        for (let k = 0; k < sides; k++) {
          const a = start + 1 + k,
            c = start + 1 + ((k + 1) % sides)
          strip(start, c, a, start + sides * 2 + 1, a + sides, c + sides)
          strip(a, c, a + sides, a + sides, c, c + sides)
        }
      }
    }
    tube(path, 9)
  }
  garland([-0.322, 3.797, 0.715], J('0.hand-1'), [0.1629, 2.6599, 1.0157])
  garland(J('3.hand1'), lower, [-0.883, 2.308, 0.224], [-0.7533, 2.5703, -0.2084])

  // An unbroken folded band between the two figures above the second fish.
  function fabric(p: Pt, q: Pt, r: Pt, s: Pt, t: number): Pt {
    const a = 1 - t,
      x = a * a * a,
      y = 3 * a * a * t,
      z = 3 * a * t * t,
      w = t * t * t
    return [
      x * p[0] + y * q[0] + z * r[0] + w * s[0],
      x * p[1] + y * q[1] + z * r[1] + w * s[1],
      x * p[2] + y * q[2] + z * r[2] + w * s[2],
    ]
  }
  // A folded sheet with two faces and a rolled edge. Both sides share
  // the same transverse wavenumber, so the cast stays solid at the rim.
  function cloth(surface: (t: number, u: number) => Pt, cycles: number, relief = 1) {
    const cols = (cycles === 18 || cycles === 13 ? [6, 10, 17] : [6, 9, 15])[b.detail],
      rows = (cycles === 18 || cycles === 13 ? [5, 8, 14] : [5, 8, 13])[b.detail]
    const start = b.used / 3
    const at = (j: number, k: number, front: number) => start + (k * rows + j) * 2 + front
    const tint = new T.Color(bronze)
    if (start + cols * rows * 2 > b.p.length / 3) throw Error('Fold exceeds casting capacity')
    const quad = (a: number, c: number, d: number, e: number) => b.strip(a, c, d, d, c, e)
    const normal = new T.Vector3()
    const span = new T.Vector3()
    // Ruled sheet. The transverse tangent is constant within each column.
    for (let k = 0; k < cols; k++) {
      const t = k / (cols - 1)
      const a = surface(t, 0),
        c = surface(t, 1)
      const before = surface(t - 0.006, 0),
        after = surface(t + 0.006, 0)
      const beforeTip = surface(t - 0.006, 1),
        afterTip = surface(t + 0.006, 1)
      span.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])
      for (let j = 0; j < rows; j++) {
        const u = j / (rows - 1)
        const p = pos(a, c, u)
        normal
          .set(
            (after[0] - before[0]) * (1 - u) + (afterTip[0] - beforeTip[0]) * u,
            (after[1] - before[1]) * (1 - u) + (afterTip[1] - beforeTip[1]) * u,
            (after[2] - before[2]) * (1 - u) + (afterTip[2] - beforeTip[2]) * u,
          )
          .cross(span)
          .normalize()
        const fold =
          (0.019 + 0.004 * Math.sin(t * 3)) * sin(cycles * u + 0.86 * sin(t * 4) + t) +
          0.006 * cos(1.9 * cycles * u + t * 2) +
          0.011 * sin(5 * t + u * 2) * (1 - u)
        for (const side of [1, -1]) {
          const d = (fold + side * 0.011) * relief
          b.p[b.used] = p[0] + normal.x * d
          b.p[b.used + 1] = p[1] + normal.y * d
          b.p[b.used + 2] = p[2] + normal.z * d
          tint.toArray(b.c, b.used)
          b.used += 3
        }
        if (j && k) {
          const a = at(j - 1, k - 1, 0),
            c = at(j - 1, k, 0),
            d = at(j, k - 1, 0),
            e = at(j, k, 0)
          quad(a, c, d, e)
          quad(a + 1, d + 1, c + 1, e + 1)
          if (j === 1) quad(c, a, c + 1, a + 1)
          if (k === 1) quad(a, d, a + 1, d + 1)
          if (j === rows - 1) quad(d, e, d + 1, e + 1)
          if (k === cols - 1) quad(e, c, e + 1, c + 1)
        }
      }
    }
  }
  cloth((t, u) => {
    const upper = fabric(
      [-0.6464, 3.7153, 0.3944],
      [-0.7035, 3.627, 0.202],
      [-0.644, 3.754, -0.073],
      [-0.545, 3.833, -0.109],
      t,
    )
    const hem = fabric(
      [-0.801, 3.473, 0.254],
      [-0.791, 3.538, 0.136],
      [-0.73, 3.563, 0.033],
      [-0.51, 3.61, -0.149],
      t,
    )
    return pos(upper, hem, u)
  }, 12)
  cloth((t, u) => {
    const upper = fabric(
      [0.674, 3.722, 0.205],
      [0.358, 3.8875, 0.176],
      [0.3642, 3.939, 0.283],
      [0.495, 3.847, 0.427],
      t,
    )
    const hem = fabric(
      [0.743, 3.618, 0.325],
      [0.589, 3.54, 0.459],
      [0.475, 3.569, 0.556],
      [0.427, 3.575, 0.614],
      t,
    )
    return pos(upper, hem, u)
  }, 10)
  cloth((t, u) => {
    const upper = fabric(
      [0.6239, 3.1591, -0.1346],
      [0.3995, 3.0292, -0.631],
      [-0.1225, 3.064, -0.8536],
      [-0.344, 3.122, -0.743],
      t,
    )
    const hem = fabric(
      [0.552, 3.014, -0.236],
      [0.461, 2.699, -0.602],
      [-0.251, 2.5509, -0.823],
      [-0.389, 2.832, -0.761],
      t,
    )
    return pos(upper, hem, u)
  }, 18)
  garland([0.435, 3.49, -0.777], [-0.376, 3.519, -0.844], [-0.0266, 3.1515, -0.7421])
  tube(
    [
      knot([0.131, 2.232, -0.584], 0.114),
      knot([-0.018, 2.221, -0.681], 0.143),
      knot([-0.1297, 2.2471, -0.744], 0.152, 0.138),
      knot([-0.2308, 2.228, -0.8282], 0.133, 0.084),
      knot([-0.314, 2.2161, -0.9307], 0.062, 0.036),
    ],
    14,
  )
  tube(
    [
      knot([0.056, 2.239, -0.676], 0.129),
      knot([0.088, 2.427, -0.672], 0.104),
      knot([0.077, 2.519, -0.663], 0.058),
      knot([0.092, 2.587, -0.588], 0.046),
    ],
    12,
  )
  for (const s of [-1, 1]) {
    tube(
      [
        knot([0.064, 2.547, -0.64], 0.044),
        knot([0.089, 2.61, -0.59 + s * 0.058], 0.064, 0.022),
        knot([0.088, 2.678, -0.514 + s * 0.101], 0.046, 0.016),
        knot([0.092, 2.724, -0.492 + s * 0.13], 0.015),
      ],
      10,
    )
    dot([-0.187 + s * 0.055, 2.301, -0.789 - s * 0.073], 0.034)
  }
  b.sweep(
    [
      [0.635, 3.735, 0.235, 0.098, 0.114],
      [0.609, 3.709, 0.279, 0.146, 0.14],
      [0.583, 3.683, 0.323, 0.157, 0.151],
      [0.557, 3.657, 0.367, 0.128, 0.127],
      [0.531, 3.631, 0.411, 0.135, 0.129],
      [0.5154, 3.6154, 0.4374, 0.105, 0.103],
    ],
    bronze,
    b.sides(28),
    4,
    0.047,
  )
  // The crest curls back over the raised arm in the western elevation.
  cloth((t, u) => {
    const rim = fabric(
      [-0.703, 3.708, 0.212],
      [-0.769, 3.749, -0.05],
      [-0.62, 3.812, -0.112],
      [-0.5251, 3.9028, -0.1503],
      t,
    )
    const tip = fabric(
      [-0.581, 3.576, 0.305],
      [-0.636, 3.598, 0.225],
      [-0.625, 3.678, 0.074],
      [-0.5611, 3.749, 0.058],
      t,
    )
    return pos(rim, tip, u)
  }, 9)
  tube(
    [
      [-0.638, 3.664, 0.201, 0.056, 0.069],
      [-0.62, 3.688, 0.084, 0.063, 0.065],
      [-0.637, 3.727, -0.011, 0.056, 0.053],
      [-0.64, 3.761, -0.081, 0.045, 0.036],
      [-0.598, 3.807, -0.1, 0.042, 0.034],
      [-0.553, 3.819, -0.067, 0.034, 0.026],
      [-0.523, 3.802, 0.016, 0.027, 0.023],
      [-0.53, 3.766, 0.073, 0.012, 0.014],
    ],
    14,
  )
  // Garland across the lap under the bent arm in the upstream view.
  garland(J('0.hand-1'), [0.8868, 3.1273, 0.3039], [0.9417, 2.7693, 0.462])
  {
    // The southwest fish beneath the bent knee. A, B and C resolve a fan
    // spreading back from the gill, a high dorsal, and a curled, raised tail.
    b.yaw = 1.012
    tube(
      [
        [-0.036, 2.412, 0.596, 0.104, 0.096],
        [-0.071, 2.381, 0.686, 0.139, 0.127],
        [-0.09, 2.342, 0.776, 0.177, 0.132],
        [-0.072, 2.303, 0.899, 0.166, 0.116],
        [-0.024, 2.276, 0.982, 0.143, 0.088],
        [0.027, 2.239, 1.053, 0.089, 0.034],
        [0.047, 2.237, 1.071, 0.046, 0.012],
      ],
      18,
    )
    tube(
      [
        [-0.056, 2.239, 0.813, 0.107, 0.076],
        [-0.068, 2.193, 0.915, 0.118, 0.042],
        [-0.054, 2.177, 0.977, 0.083, 0.037],
        [-0.009, 2.176, 1.038, 0.067, 0.026],
        [0.042, 2.221, 1.073, 0.048, 0.01],
      ],
      14,
    )
    // Rings carried under the lower jaw.
    if (b.detail)
      for (let k = 0; k < 4; k++) {
        const d = k * 0.018
        tube(
          [
            [-0.209 - d * 0.36, 2.249 - d, 0.941 - d, 0.017],
            [-0.187 + d * 0.125, 2.2 - d, 1.016 - d, 0.013],
            [-0.098, 2.181 - d * 0.65, 1.031 - d, 0.01],
            [-0.065, 2.216 - d, 0.913 - d, 0.018],
          ],
          8,
        )
      }
    if (b.detail)
      for (let k = 0; k < 5; k++) {
        const z = (k - 2) * 0.024
        tube(
          [
            [-0.153, 2.405, 0.844 + z, 0.011],
            [-0.16, 2.481, 0.851 + z * 0.86, 0.009],
            [-0.178, 2.57, 0.874 + z * 0.22, 0.005],
          ],
          7,
        )
      }
    const eye: Pt = [-0.081, 2.327, 1.035]
    if (b.detail) {
      const ring: Knot[] = []
      for (let k = 0; k < 17; k++) {
        const t = k * 0.51,
          r = 0.013 + k * 0.00135
        ring.push(
          knot(
            off(eye, r * cos(t) * 0.793 - 0.016, r * sin(t) + 0.009, r * cos(t) * 0.613 + 0.012),
            0.0058,
          ),
        )
      }
      tube(ring, 6)
    }
    dot(eye, 0.028, 0.027, 0.023)
    dot(off(eye, -0.012, 0.012, 0.011), 0.019, 0.018, 0.017, 10, aged)
    dot(off(eye, -0.021, 0.016, 0.017), 0.011, 0.012, 0.009, 8)
    tube(
      [
        [-0.222, 2.248, 0.899, 0.014],
        [-0.18, 2.222, 1.005, 0.012],
        [-0.085, 2.214, 1.068, 0.012],
        [-0.004, 2.225, 1.081, 0.009],
        [0.042, 2.242, 1.075, 0.008],
      ],
      8,
    )
    tube(
      [
        [-0.235, 2.329, 0.89, 0.012],
        [-0.2, 2.359, 0.935, 0.022],
        [-0.137, 2.365, 1.006, 0.023],
        [-0.087, 2.355, 1.035, 0.016],
        [0.026, 2.302, 1.036, 0.01],
      ],
      9,
    )
    tube(
      [
        [-0.168, 2.213, 0.883, 0.022],
        [-0.229, 2.256, 0.962, 0.023],
        [-0.231, 2.318, 0.963, 0.022],
        [-0.21, 2.345, 0.958, 0.012],
      ],
      8,
      aged,
    )
    const fin = (upper: Pt[], lower: Pt[], relief: number) => {
      const c = cos(b.yaw),
        s = sin(b.yaw)
      cloth(
        (t, u) => {
          const rail = (p: Pt[]) => fabric(p[0], p[1], p[2], p[3], t)
          const [x, y, z] = pos(rail(upper), rail(lower), u)
          return [x * c + z * s, y, z * c - x * s]
        },
        12,
        relief,
      )
    }
    // The fan's rays separate at the scalloped edge, with a common root.
    const gill: Pt = [-0.213, 2.254, 0.937]
    const finRoot: Pt = [-0.214, 2.263, 0.902]
    const fan = (q: number): Pt => {
      const a = Math.PI * 0.854 * q
      return [
        -0.352 - 0.087 * sin(a),
        2.308 + 0.117 * cos(a) + 0.006 * sin(q * 12),
        0.836 + 0.085 * q - 0.018 * sin(a),
      ]
    }
    const edge = (t: number, u: number): Pt => {
      const p = pos(off(finRoot, -0.008 * t, 0.086 * (0.5 - t), 0.028 * t), fan(t), u)
      return [p[0] * cos(b.yaw) + p[2] * sin(b.yaw), p[1], p[2] * cos(b.yaw) - p[0] * sin(b.yaw)]
    }
    cloth(edge, 8, 0.44)
    for (let k = 0; k < (b.detail ? 10 : 4); k++) {
      const q = (k + 0.09 * sin(k * 1.82)) / (b.detail ? 9 : 3)
      const end = fan(q)
      tube(
        [
          knot(off(gill, 0, 0.043 * (0.5 - q), -0.024), 0.015),
          knot(off(pos(gill, end, 0.48), -0.003, 0.001, 0.009), 0.012),
          knot(off(pos(gill, end, 0.83), 0.003, 0.004, 0.013), 0.01),
          knot(off(end, 0.002, 0.001, 0.003), 0.006),
        ],
        7,
      )
    }
    tube(
      [
        [-0.16, 2.216, 0.872, 0.053],
        [-0.242, 2.178, 0.926, 0.068, 0.023],
        [-0.288, 2.153, 0.97, 0.078, 0.034],
        [-0.351, 2.137, 0.981, 0.045, 0.024],
      ],
      10,
    )
    tube(
      [
        [-0.119, 2.41, 0.854, 0.049, 0.087],
        [-0.147, 2.502, 0.87, 0.022, 0.057],
        [-0.175, 2.574, 0.874, 0.007, 0.009],
      ],
      10,
    )
    tube(
      [
        [0.016, 2.41, 0.674, 0.104],
        [0.064, 2.51, 0.647, 0.087],
        [0.091, 2.608, 0.62, 0.067],
        [0.062, 2.679, 0.631, 0.065],
        [-0.004, 2.712, 0.654, 0.048],
      ],
      14,
    )
    fin(
      [
        [0.051, 2.712, 0.638],
        [0.008, 2.749, 0.652],
        [-0.037, 2.772, 0.668],
        [-0.119, 2.773, 0.698],
      ],
      [
        [0.079, 2.624, 0.632],
        [0.017, 2.653, 0.645],
        [-0.065, 2.661, 0.669],
        [-0.17, 2.676, 0.692],
      ],
      0.53,
    )
    for (let j = 0; j < (b.detail ? 7 : 3); j++) {
      const t = j / (b.detail ? 6 : 2)
      tube(
        [
          [0.061, 2.645 + t * 0.061, 0.645, 0.019],
          [-0.003, 2.651 + t * 0.093, 0.665, 0.014],
          [-0.083, 2.657 + t * 0.109, 0.704, 0.008],
          [-0.176 + t * 0.061, 2.679 + t * 0.096, 0.701, 0.005],
        ],
        6,
      )
    }
  }
  b.yaw = 0
  // Crab is visible at the front of the bronze in all three observations.
  dot([-0.121, 2.22, 0.754], 0.112, 0.062, 0.087, 13)
  for (const s of [-1, 1]) {
    const stem: Pt = [-0.121 + s * 0.083, 2.24, 0.735]
    tube(
      [
        knot(stem, 0.024),
        knot(off(stem, s * 0.089, 0.015, 0.057), 0.024),
        knot(off(stem, s * 0.087, 0.007, 0.098), 0.038),
        knot(off(stem, s * 0.078, 0.026, 0.128), 0.009),
      ],
      8,
    )
    for (let n = 0; n < 3; n++)
      tube(
        [
          knot(stem, 0.012),
          knot(off(stem, s * 0.05, 0.016, 0.036 - n * 0.039), 0.014),
          knot(off(stem, s * 0.089, -0.076, 0.038 - n * 0.049), 0.008),
        ],
        6,
      )
  }
  // The doubled cloth extends beyond the elbow and cuts across the shaft.
  cloth((t, u) => {
    const rim = fabric(
      [0.611, 3.551, 0.261],
      [0.599, 3.471, 0.447],
      [0.417, 3.386, 0.548],
      [0.169, 3.334, 0.622],
      t,
    )
    const tip = fabric(
      [0.64, 3.259, 0.221],
      [0.518, 3.113, 0.354],
      [0.344, 2.982, 0.613],
      [0.208, 3.106, 0.679],
      t,
    )
    return pos(rim, tip, u)
  }, 13)
  cloth((t, u) => {
    const rim = fabric(
      [0.58, 3.262, -0.131],
      [0.541, 3.288, -0.413],
      [0.384, 3.021, -0.699],
      [-0.123, 2.953, -0.804],
      t,
    )
    const tip = fabric(
      [0.613, 2.855, -0.184],
      [0.577, 2.702, -0.35],
      [0.389, 2.691, -0.675],
      [-0.202, 2.724, -0.85],
      t,
    )
    return pos(rim, tip, u)
  }, 18)
  cloth((t, u) => {
    const a = fabric(
      [0.651, 3.145, 0.303],
      [0.65, 2.924, 0.295],
      [0.63, 2.74, 0.281],
      [0.521, 2.619, 0.242],
      t,
    )
    const c = fabric(
      [0.409, 3.119, -0.01],
      [0.409, 2.904, -0.048],
      [0.397, 2.744, -0.078],
      [0.322, 2.57, -0.127],
      t,
    )
    return pos(a, c, u)
  }, 11)
  if (b.detail) {
    // Relief overhangs the recessed moulding. The western elevation in
    // Bresson shows the central spear framed by two folded leaf margins.
    for (let k = 0; k < 10; k++) {
      b.yaw = ((k + 0.5) * tau) / 10
      b.sweep(
        [
          [0, 2.857, 0.276, 0.04, 0.031],
          [0, 2.942, 0.387, 0.097, 0.033],
          [0, 3.033, 0.404, 0.123, 0.028],
          [0, 3.102, 0.375, 0.107, 0.034],
          [0, 3.181, 0.336, 0.065, 0.027],
          [0, 3.242, 0.307, 0.022, 0.015],
          [0, 3.268, 0.294, 0.005, 0.008],
        ],
        bronze,
        b.sides(14),
        4,
        0.074,
      )
      for (const sign of [-1, 1])
        tube(
          [
            [0.006 * sign, 2.966, 0.391, 0.014],
            [0.048 * sign, 3.018, 0.424, 0.02],
            [0.081 * sign, 3.089, 0.401, 0.015],
            [0.122 * sign, 3.106, 0.368, 0.008],
          ],
          6,
        )
    }
    b.yaw = 0
  }
  // The point beyond the raised ankle in A, B and C belongs to a
  // second head behind the step, facing the camera at the right in 41.
  tube(
    [
      [0.666, 2.241, -0.34, 0.112],
      [0.681, 2.378, -0.318, 0.122],
      [0.742, 2.445, -0.319, 0.106, 0.094],
      [0.825, 2.447, -0.366, 0.071, 0.059],
      [0.887, 2.429, -0.42, 0.036, 0.028],
      [0.952, 2.425, -0.465, 0.012],
    ],
    14,
  )
  dot([0.8, 2.474, -0.265], 0.026, 0.022, 0.025, 10)
  dot([0.812, 2.483, -0.253], 0.014, 0.012, 0.014, 8, aged)
  tube(
    [
      [0.634, 2.216, -0.289, 0.122],
      [0.717, 2.254, -0.375, 0.14],
      [0.737, 2.235, -0.51, 0.133, 0.111],
      [0.729, 2.22, -0.613, 0.096, 0.084],
      [0.722, 2.208, -0.687, 0.056, 0.048],
    ],
    13,
  )
  if (b.detail) {
    for (let k = 0; k < 6; k++) {
      const z = -0.414 - k * 0.033
      tube(
        [
          [0.736, 2.32, z, 0.012],
          [0.756, 2.37 - k * 0.009, z - 0.007, 0.01],
          [0.759, 2.39 - k * 0.009, z - 0.022, 0.003],
        ],
        6,
      )
    }
    // Lower scallops share the recessed drum below the broad ledge.
    for (let k = -3; k <= 3; k++) {
      b.yaw = (k * tau) / 12
      b.sweep(
        [
          [0, 2.251, 0.411, 0.038, 0.025],
          [0, 2.299, 0.413, 0.071, 0.025],
          [0, 2.335, 0.414, 0.079, 0.036],
          [0, 2.389, 0.414, 0.046, 0.019],
          [0, 2.427, 0.398, 0.021, 0.011],
        ],
        bronze,
        b.sides(14),
        5,
        0.033,
      )
    }
    b.yaw = 0
  }
  tube(
    [
      knot([0.355, 3.283, -0.175], 0.151),
      knot([0.58, 3.21, -0.283], 0.127, 0.065),
      knot([0.622, 3.125, -0.346], 0.128, 0.083),
      knot([0.565, 3.033, -0.412], 0.118, 0.073),
      knot([0.535, 2.925, -0.451], 0.101, 0.054),
      knot([0.512, 2.816, -0.48], 0.033),
    ],
    15,
  )
  // Western elevation in Bresson. Raised fish head, parted jaws and
  // the continuous dorsal fin along the slope to the corner.
  tube(
    [
      [-0.72, 2.184, 0.703, 0.048],
      [-0.695, 2.237, 0.545, 0.086],
      [-0.704, 2.309, 0.367, 0.127],
      [-0.717, 2.412, 0.259, 0.132],
      [-0.753, 2.473, 0.173, 0.138, 0.119],
      [-0.781, 2.488, 0.092, 0.102, 0.071],
    ],
    14,
  )
  tube(
    [
      [-0.783, 2.476, 0.102, 0.083],
      [-0.786, 2.515, 0.091, 0.087, 0.064],
      [-0.806, 2.561, 0.059, 0.072, 0.041],
      [-0.82, 2.557, 0.016, 0.028, 0.016],
    ],
    12,
  )
  tube(
    [
      [-0.784, 2.454, 0.098, 0.068],
      [-0.787, 2.465, 0.061, 0.076, 0.041],
      [-0.819, 2.504, 0.018, 0.059, 0.028],
      [-0.831, 2.532, 0.009, 0.043, 0.015],
    ],
    11,
  )
  for (const s of [-1, 1]) {
    dot([-0.741 + 0.118 * s, 2.518, 0.147], 0.028, 0.028, 0.03, 10)
    dot([-0.741 + 0.137 * s, 2.524, 0.145], 0.016, 0.017, 0.017, 9, aged)
    tube(
      [
        [-0.743 + s * 0.07, 2.505, 0.215, 0.021],
        [-0.744 + s * 0.132, 2.457, 0.192, 0.023],
        [-0.75 + s * 0.106, 2.385, 0.143, 0.017],
        [-0.77 + s * 0.069, 2.367, 0.118, 0.009],
      ],
      8,
      aged,
    )
    tube(
      [
        [-0.704, 2.212, 0.59, 0.048],
        [-0.719, 2.208, 0.69, 0.047, 0.034],
        [-0.753 + s * 0.03, 2.213 + s * 0.05, 0.763, 0.054, 0.025],
        [-0.758 + s * 0.054, 2.23 + s * 0.072, 0.802, 0.01],
      ],
      9,
    )
  }
  tube(
    [
      [-0.72, 2.5, 0.255, 0.036, 0.035],
      [-0.721, 2.481, 0.306, 0.067, 0.044],
      [-0.72, 2.421, 0.377, 0.063, 0.046],
      [-0.723, 2.317, 0.487, 0.072, 0.054],
      [-0.735, 2.264, 0.571, 0.036, 0.03],
    ],
    9,
  )
  if (b.detail)
    for (let k = 0; k < 14; k++) {
      const t = k / 13
      const spine: Pt = [-0.716, 2.477 - 0.234 * t, 0.267 + 0.319 * t]
      tube(
        [
          knot(off(spine, 0, -0.052, 0), 0.019),
          knot(off(spine, 0, 0.056 - 0.044 * t, 0.036), 0.018, 0.013),
          knot(off(spine, 0, 0.047 - 0.032 * t, 0.061), 0.013, 0.009),
        ],
        6,
      )
    }
  // Low shell and turned opening at the other end of the western edge.
  dot([-0.628, 2.163, -0.544], 0.191, 0.091, 0.192, 16)
  tube(
    [
      [-0.684, 2.161, -0.516, 0.103],
      [-0.746, 2.217, -0.441, 0.111],
      [-0.771, 2.226, -0.368, 0.097],
      [-0.806, 2.195, -0.364, 0.048],
    ],
    12,
  )
  tube(
    [
      [-0.829, 2.193, -0.429, 0.021],
      [-0.848, 2.264, -0.427, 0.024],
      [-0.844, 2.287, -0.385, 0.021],
      [-0.835, 2.259, -0.327, 0.017],
      [-0.826, 2.191, -0.336, 0.015],
    ],
    9,
    aged,
  )
  // Tapering twist below the front garland at the shaft.
  tube(
    [
      knot([0.127, 3.311, 0.218], 0.057),
      knot([0.222, 3.329, 0.342], 0.081),
      knot([0.311, 3.359, 0.442], 0.068),
      knot([0.302, 3.25, 0.475], 0.17, 0.061),
      knot([0.282, 3.012, 0.51], 0.211, 0.082),
      knot([0.248, 2.927, 0.522], 0.138, 0.078),
      knot([0.265, 2.722, 0.498], 0.086, 0.055),
      knot([0.275, 2.51, 0.529], 0.014),
    ],
    15,
  )
  // Broad turned fold under the garland in the southern view.
  cloth((t, u) => {
    const rim = fabric(
      [0.22, 3.332, 0.422],
      [0.25, 3.091, 0.792],
      [0.091, 2.935, 0.742],
      [0.169, 2.673, 0.611],
      t,
    )
    const tip = fabric(
      [0.483, 3.327, 0.421],
      [0.468, 3.015, 0.506],
      [0.407, 2.978, 0.656],
      [0.254, 2.82, 0.542],
      t,
    )
    return pos(rim, tip, u)
  }, 14)
  cloth((t, u) => {
    const rim = fabric(
      [0.442, 3.342, -0.216],
      [0.702, 3.208, -0.389],
      [0.683, 3.112, -0.485],
      [0.527, 2.903, -0.585],
      t,
    )
    const tip = fabric(
      [0.442, 3.331, -0.052],
      [0.739, 3.177, -0.228],
      [0.718, 3.078, -0.289],
      [0.577, 2.976, -0.399],
      t,
    )
    return pos(rim, tip, u)
  }, 13)
  for (let v = start + 1; v < b.used; v += 3) b.p[v] = 2.29 + 1.075 * (b.p[v] - 2.034)
}
