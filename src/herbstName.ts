import * as T from 'three'

// René Herbst, plate 37, reproduced in Napolitano fig. 8, 665 × 814.
// Distinct metal cuts for the heavy, hairline and plain strokes. Coordinates
// follow the print, with the small convergence of each baseline removed.
type Pair = [number, number]
const poly = (...points: Pair[]) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))

function capital(c: string, small: boolean) {
  const w = small ? 14 : c === 'N' || c === 'H' ? 29 : 21
  const h = small ? 17 : 34
  const stem = small ? 2.25 : 8.6
  const hair = small ? 2.1 : 1.95
  const rect = (width: number, height: number) => poly([0, 0], [width, 0], [width, height], [0, height])
  const bowl = (left: number, top: number, right: number, bottom: number) => {
    const mid = (top + bottom) / 2,
      r = right - left
    const p = new T.Shape()
    p.moveTo(left, top)
    p.bezierCurveTo(left + r * 0.72, top, right, top + (mid - top) * 0.45, right, mid)
    p.bezierCurveTo(right, mid + (bottom - mid) * 0.59, left + r * 0.7, bottom, left, bottom)
    return p
  }
  switch (c) {
    case 'R': {
      const y = small ? 10 : 18
      const knee = small ? 8 : 13
      const left = small ? 7 : 11
      const p = new T.Shape()
      p.moveTo(left, 0)
      p.bezierCurveTo(w - 2, 0, w, y * 0.23, w, y * 0.5)
      p.bezierCurveTo(w, y * 0.77, w - 2, y - 0.8, knee + hair, y - 0.44)
      p.lineTo(w, h)
      p.lineTo(w - hair, h)
      p.lineTo(knee, y)
      p.lineTo(stem, y)
      p.lineTo(stem, h)
      p.lineTo(0, h)
      p.lineTo(0, 0)
      const q = bowl(small ? 7 : 11, hair, w - hair, y - hair)
      q.lineTo(stem, y - hair)
      q.lineTo(stem, hair)
      p.holes.push(q)
      return p
    }
    case 'E': {
      const t = small ? 7.4 : 15.5
      const a = small ? 10.4 : 14.7
      return poly(
        [0, 0],
        [w, 0],
        [w, hair],
        [stem, hair],
        [stem, t],
        [a, t],
        [a, t + hair],
        [stem, t + hair],
        [stem, h - hair],
        [w, h - hair],
        [w, h],
        [0, h],
      )
    }
    case 'N': {
      const b = small ? 3.6 : 5.4
      return poly(
        [0, h],
        [0, 0],
        [stem, 0],
        [w - stem, h - b],
        [w - stem, 0],
        [w, 0],
        [w, h],
        [w - stem, h],
        [stem, b],
        [stem, h],
      )
    }
    case 'H':
      return poly(
        [0, 0],
        [stem, 0],
        [stem, 16],
        [w - stem, 16],
        [w - stem, 0],
        [w, 0],
        [w, h],
        [w - stem, h],
        [w - stem, 18],
        [stem, 18],
        [stem, h],
        [0, h],
      )
    case 'B': {
      const p = new T.Shape()
      p.moveTo(0, 0)
      p.lineTo(11.5, 0)
      p.bezierCurveTo(18.8, 0, 20.2, 8.3, 15.7, 12.2)
      p.bezierCurveTo(25.7, 15.2, 26.5, 34, 11, 34)
      p.lineTo(0, 34)
      p.holes.push(bowl(stem, hair, 16, 11.8), bowl(stem, 13.7, 21.7, 32.1))
      return p
    }
    case 'S': {
      const p = new T.Shape()
      p.moveTo(19.5, 4.9)
      p.lineTo(18, 6)
      p.bezierCurveTo(15, -0.7, 7.2, 1, 9.3, 7)
      p.bezierCurveTo(10.5, 11.1, 21.7, 15.4, 21, 23.5)
      p.bezierCurveTo(20.7, 34.6, 5.4, 38.2, 0, 28)
      p.lineTo(1.6, 26.5)
      p.bezierCurveTo(4.2, 32.3, 13.4, 32.1, 12.4, 25)
      p.bezierCurveTo(11.3, 19.4, 1, 15.8, 1.8, 7.5)
      p.bezierCurveTo(2, -1.2, 15.2, -3.3, 19.5, 4.9)
      return p
    }
    case 'T': {
      const b = (w - stem) / 2
      return poly([0, 0], [w, 0], [w, hair], [w - b, hair], [w - b, h], [b, h], [b, hair], [0, hair])
    }
    case 'D': {
      const p = bowl(4, 0, w, h)
      p.lineTo(0, h)
      p.lineTo(0, 0)
      const q = bowl(4, hair, w - hair, h - hair)
      q.lineTo(stem, h - hair)
      q.lineTo(stem, hair)
      p.holes.push(q)
      return p
    }
    case 'O':
    case 'C': {
      const open = c === 'C'
      const p = new T.Shape(),
        cy = h / 2
      const gap = open ? 0.44 : 0
      p.absellipse(7, cy, 7, cy, gap, 2 * Math.PI - gap, false, 0)
      if (open) p.absellipse(7, cy, 7 - stem, cy - hair, 2 * Math.PI - gap, gap, true, 0)
      else p.holes.push(new T.Path().absellipse(7, cy, 7 - stem, cy - hair, 0, 2 * Math.PI, true, 0))
      return p
    }
    case 'A': {
      const p = poly([0, h], [6, 0], [8, 0], [14, h], [11.7, h], [10, 12], [4, 12], [2.3, h])
      p.holes.push(poly([4.8, 10], [7, 3.6], [9.2, 10]))
      return p
    }
    case 'I':
      return rect(stem, h)
    case '-':
      return rect(7, 6)
    case '´':
      return poly([0, 5], [2, 4], [2, 0.5], [7, 0], [6, 4], [0, 6])
    default:
      throw Error('Unmeasured capital ' + c)
  }
}

// A single indexed batch. Form the exposed face, a very small chamfer
// and the returns. The backs bed into the fascia. No photographic texture.
export function herbstName() {
  const vertices: number[] = [],
    normals: number[] = [],
    indices: number[] = []
  function cut(c: string, x: number, y: number, width: number, height: number, small = false) {
    const form = capital(c, small)
    const { shape, holes } = form.extractPoints(c === 'O' || c === 'C' ? 9 : 6)
    const bounds = new T.Box2().setFromPoints(shape)
    const rings = [shape, ...holes].map((r, i) => {
      if (r[0].distanceToSquared(r.at(-1)!) < 1e-9) r.pop()
      for (const v of r) {
        v.x = x + (width * (v.x - bounds.min.x)) / (bounds.max.x - bounds.min.x)
        v.y = -(y + (height * (v.y - bounds.min.y)) / (bounds.max.y - bounds.min.y))
      }
      if (T.ShapeUtils.isClockWise(r) === (i === 0)) r.reverse()
      return r
    })
    const cap = vertices.length / 3
    const depth = small ? 1.6 : 2.3
    const bevel = small ? 0.22 : 0.31
    function vertex(p: T.Vector2, z: number, nx = 0, ny = 0, nz = 1) {
      vertices.push((p.x - 329.1) * 0.00584, (p.y + 297.75) * 0.00584, z * 0.0057)
      const k = 127 / Math.hypot(nx, ny, nz)
      normals.push(Math.round(nx * k), Math.round(ny * k), Math.round(nz * k))
    }
    const inset = rings.map((r) =>
      r.map((p, i) => {
        const prev = r[(i + r.length - 1) % r.length],
          next = r[(i + 1) % r.length]
        const a = p.clone().sub(prev).normalize(),
          b = next.clone().sub(p).normalize()
        const m = bevel / Math.max(0.35, 1 + a.dot(b))
        return new T.Vector2(p.x - m * (a.y + b.y), p.y + m * (a.x + b.x))
      }),
    )
    for (const ring of inset) for (const p of ring) vertex(p, depth)
    for (const f of T.ShapeUtils.triangulateShape(inset[0], inset.slice(1)))
      indices.push(cap + f[0], cap + f[1], cap + f[2])
    rings.forEach((r, k) =>
      r.forEach((p, i) => {
        const j = (i + 1) % r.length,
          b = r[j],
          dx = b.x - p.x,
          dy = b.y - p.y
        const start = vertices.length / 3
        for (const ix of [i, j]) {
          vertex(r[ix], -0.16, dy, -dx, 0)
          vertex(r[ix], depth - bevel, dy, -dx, 0)
          vertex(inset[k][ix], depth, dy, -dx, Math.hypot(dx, dy) * 1.8)
        }
        for (let s = start; s < start + 2; s++) indices.push(s, s + 3, s + 4, s, s + 4, s + 1)
      }),
    )
  }
  const main = [94, 119, 145, 180, 207, 223, 257, 282, 308, 336, 356]
  const widths = [21, 22, 29, 22, 7, 29, 21, 21, 24, 20, 22]
  Array.from('RENE-HERBST').forEach((c, i) => {
    const x = main[i]
    cut(c, x, c === '-' ? 271 : 255.8 + (x - 94) * 0.007, widths[i], c === '-' ? 6 : 33.7)
  })
  cut('´', 186, 249.6, 7.5, 6.2)
  const left = [418, 436, 452, 468, 485, 501, 513, 530, 535, 552]
  Array.from('DECORATION').forEach((c, i) => {
    cut(
      c,
      left[i],
      274 - (left[i] - 418) * 0.021,
      [14, 14, 14, 15, 14, 13, 15, 2.6, 15, 15][i],
      17,
      true,
    )
  })
  const g = new T.BufferGeometry()
  g.name = 'RENÉ-HERBST · DECORATION'
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('normal', new T.Int8BufferAttribute(normals, 3, true))
  g.setIndex(indices)
  return g
}
