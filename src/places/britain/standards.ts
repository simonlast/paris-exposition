import * as T from 'three'
import { layer, type Mold } from '../../geometry/mold.ts'

// A45534, right standard x1398–1465, y1165–1490. A45535 repeats the
// five bays. A45536 shows the rounded projecting edges and the narrowing
// profile. The exact sections, depth and metal colours are inferred.
// On the 2,000 px scan the outer pair of bands is orange and wide, the inner pair buff.
// They are modelled as unlit reflectors. No bulbs are resolved.
export function sconces(m: Map<number, Mold>) {
  const dark = layer(m, 0x372e29),
    edge = layer(m, 0x735844),
    bright = layer(m, 0xc6ae7a),
    buff = layer(m, 0xb29a7c),
    amber = layer(m, 0xcd8449)
  const trim = layer(m, 0x938f82),
    enamel = layer(m, 0xeee6d9)
  for (const centre of [-2.92, 2.92]) {
    const v = (x: number, y: number, z: number) => new T.Vector3(centre + x, y, z)
    // Return the rolled edges into the wall behind a semicircular front.
    const outline = (radius: number, y: number, i: number) => {
      const a = Math.PI * (Math.max(0, Math.min(20, i - 1)) / 20 - 0.5)
      return v(radius * Math.sin(a), y, i === 0 || i === 22 ? -0.004 : 0.088 + radius * Math.cos(a))
    }
    const shell = (mat: Mold, y: number, r: number, h: number, s = r) => {
      mat.span(22, (i) => [outline(r, y, i), outline(s, h, i)])
    }
    const disk = (mat: Mold, y: number, r: number, top: boolean) => {
      const c = mat.vertex(v(0, y, -0.004))
      for (let j = 0; j <= 22; j++) {
        const k = mat.vertex(outline(r, y, j))
        if (j) mat.indices.push(c, top ? k - 1 : k, top ? k : k - 1)
      }
    }
    disk(edge, 2.686, 0.274, false)
    shell(edge, 2.686, 0.274, 2.826, 0.291)
    shell(dark, 2.826, 0.291, 2.866, 0.361)
    shell(trim, 2.866, 0.361, 2.898, 0.361)
    shell(bright, 2.898, 0.361, 2.912, 0.283)
    const heights = [2.912, 3.219, 3.468, 3.696, 3.905, 4.092]
    const radii = [0.283, 0.249, 0.215, 0.181, 0.155]
    for (const [i, r] of radii.entries()) {
      const y = heights[i],
        top = heights[i + 1]
      shell(dark, y, r, top - 0.046)
      for (const sign of [-1, 1])
        for (const angle of [0.435, 1.22]) {
          const a = sign * angle,
            outside = angle > 1,
            width = (outside ? 0.045 : 0.032) / r
          const pt = (u: number, h: number, outer: boolean) => {
            const d = r + (outer ? 0.008 : -0.003)
            return v(d * Math.sin(u), h, 0.088 + d * Math.cos(u))
          }
          ;(outside ? amber : buff).span(4, (j) => {
            const u = a + Math.max(-1, Math.min(1, j - 2)) * width
            const outer = j !== 0 && j !== 4
            return [pt(u, y - 0.004, outer), pt(u, top - 0.039, outer)]
          })
        }
      shell(edge, top - 0.046, r, top - 0.036, r + 0.031)
      shell(dark, top - 0.036, r + 0.031, top - 0.012)
      shell(trim, top - 0.012, r + 0.031, top, radii[i + 1] ?? r)
    }
    shell(trim, 4.092, 0.155, 4.126, 0.086)
    disk(trim, 4.126, 0.086, true)
    // The four pale stanchions and collars flank a narrow wire rosette.
    for (const s of [-1, 1])
      for (const x of [0.125, 0.235]) {
        // The collars below the cap project clear of the wall. Close
        // the underside as it is seen by a pedestrian below the fitting.
        const line = (mat: Mold, a: number, b: number, r: number, z: number, foot = false) => {
          mat.cord([v(x * s, a, z), v(x * s, b, z)], r, 8)
          if (!foot) return
          const c = mat.vertex(v(x * s, a, z))
          for (let j = 0; j <= 8; j++) {
            const u = (j * Math.PI) / 4
            const k = mat.vertex(v(x * s + r * Math.sin(u), a, z + r * Math.cos(u)))
            if (j) mat.indices.push(c, k, k - 1)
          }
        }
        line(enamel, 0.998, 2.726, 0.026, 0.033)
        line(edge, 2.66, 2.701, 0.039, 0.042, true)
        const z = 0.088 + Math.sqrt(0.277 ** 2 - x * x)
        line(enamel, 2.695, 2.86, 0.036, z)
        line(dark, 2.672, 2.717, 0.041, z, true)
      }
    const loop = (
      mat: Mold,
      x: number,
      y: number,
      u: number,
      h: number,
      w: number,
      z: number,
      r: number,
    ) => {
      const length = Math.hypot(u, h),
        a = u / length,
        b = h / length
      // Two bowed pieces meeting in a point.
      for (const s of [-1, 1]) {
        mat.cord(
          Array.from({ length: 7 }, (_, j) => {
            const t = j / 6,
              d = 4 * t * (1 - t) * s * w
            return v(x + u * t - b * d, y + h * t + a * d, Math.min(z, r * 0.65))
          }),
          r,
          5,
        )
      }
    }
    // Low double-ended motif, then the smaller crest on the last tier.
    loop(trim, 0, 1.47, 0, 1.02, 0.119, 0.004, 0.007)
    loop(edge, 0, 1.897, 0, 0.166, 0.041, 0.008, 0.01)
    loop(dark, 0, 1.909, 0, 0.138, 0.012, 0.009, 0.015)
    for (const s of [-1, 1]) {
      loop(edge, 0, 1.98 + 0.077 * s, 0, 0.279 * s, 0.063, 0.008, 0.009)
      for (const side of [-1, 1])
        loop(edge, 0.031 * s, 1.98, 0.074 * s, 0.052 * side, 0.019, 0.01, 0.008)
    }
    loop(trim, 0, 4.105, 0, 0.446, 0.197, 0.004, 0.008)
    loop(edge, 0, 4.13, 0, 0.327, 0.072, 0.01, 0.011)
    loop(dark, 0, 4.119, 0, 0.101, 0.026, 0.017, 0.016)
    for (const s of [-1, 1]) {
      loop(edge, s * 0.043, 4.141, s * 0.111, 0.146, 0.039, 0.008, 0.011)
      loop(edge, s * 0.04, 4.137, s * 0.115, 0.03, 0.028, 0.008, 0.009)
      const border = [v(s * 0.355, 2.868, 0.005)]
      for (const [i, r] of radii.entries()) {
        const x = s * (r + 0.052)
        border.push(v(x, heights[i], 0.005), v(x, heights[i + 1], 0.005))
      }
      border.push(v(s * 0.155, 4.112, 0.005))
      trim.cord(border, 0.009, 5)
      // Paired outward curls and rolled feet traced from A45535. These
      // much paler outlines remain flush with the plaster behind the lamp.
      const curl = (points: number[][]) =>
        trim.cord(
          points.map(([x, y]) => v(s * x, y, 0.005)),
          0.01,
          5,
        )
      curl([
        [0.127, 4.169],
        [0.217, 4.132],
        [0.271, 4.133],
        [0.29, 4.193],
        [0.33, 4.236],
        [0.395, 4.264],
        [0.44, 4.265],
        [0.379, 4.21],
        [0.341, 4.132],
        [0.319, 4.041],
        [0.318, 3.962],
        [0.341, 3.884],
        [0.339, 3.824],
        [0.302, 3.799],
        [0.265, 3.813],
        [0.252, 3.857],
        [0.268, 3.9],
        [0.346, 3.963],
        [0.38, 3.942],
        [0.406, 3.872],
        [0.41, 3.425],
        [0.444, 3.367],
        [0.447, 3.186],
        [0.508, 3.11],
        [0.51, 3.003],
        [0.36, 3.003],
        [0.36, 3.087],
        [0.401, 3.119],
        [0.424, 3.083],
        [0.418, 3.067],
        [0.403, 3.071],
      ])
      curl([
        [0.374, 3.001],
        [0.373, 1.16],
        [0.342, 1.062],
        [0.29, 1.022],
        [0.25, 1.044],
        [0.257, 1.092],
        [0.304, 1.108],
        [0.346, 1.047],
        [0.391, 1.016],
        [0.469, 1.019],
        [0.513, 1.045],
        [0.53, 1.075],
      ])
    }
  }
}
