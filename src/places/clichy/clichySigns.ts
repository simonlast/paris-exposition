import { BufferGeometry, Float32BufferAttribute } from 'three'

// Narrow strokes on the chamfer and front in A45499S and A45568S.
// Open paths read from the outside, in tenths of a letter cell.
export const alphabet: Record<string, string> = {
  A: '00 49 59 90/23 73',
  B: '00 09 59 88 96 75 05/75 94 91 60 00',
  C: '97 79 39 18 06 03 11 30 70 92',
  D: '00 09 59 88 96 93 81 50 00',
  E: '99 09 00 90/05 75',
  F: '00 09 99/05 75',
  G: '98 69 39 18 06 03 11 30 60 91 94 54',
  X: '09 90/00 99',
  H: '00 09/05 95/90 99',
  I: '50 59',
  L: '09 00 90',
  M: '00 09 54 99 90',
  N: '00 09 90 99',
  O: '39 18 06 03 11 30 60 81 93 96 88 69 39',
  P: '00 09 69 88 96 85 64 04',
  R: '00 09 69 88 96 85 64 04/54 90',
  S: '98 69 39 18 07 16 84 93 81 60 30 01',
  T: '09 99/59 50',
  U: '09 02 11 30 60 81 92 99',
  Y: '09 55 99/55 50',
  "'": '39 27',
  '.': '59 58/51 50',
}
type Point = [number, number]
export function script() {
  const vertices: number[] = [],
    indices: number[] = []
  function strip(points: Point[], thick: number, lift: number) {
    const normals = points.slice(1).map(([x, y], i) => {
      const [a, b] = points[i],
        k = (thick * 0.5) / Math.hypot(x - a, y - b)
      return [(b - y) * k, (x - a) * k]
    })
    for (const [i, [x, y]] of points.entries()) {
      const a = normals[Math.max(0, i - 1)],
        b = normals[Math.min(i, normals.length - 1)]
      const k = 1 / (1 + (4 * (a[0] * b[0] + a[1] * b[1])) / (thick * thick))
      const dx = (a[0] + b[0]) * k,
        dy = (a[1] + b[1]) * k,
        n = vertices.length / 3
      vertices.push(
        x + dx,
        y + dy,
        lift,
        x - dx,
        y - dy,
        lift,
        x + dx,
        y + dy,
        -0.004,
        x - dx,
        y - dy,
        -0.004,
      )
      if (i)
        indices.push(
          n - 4,
          n - 3,
          n,
          n,
          n - 3,
          n + 1,
          n - 4,
          n,
          n - 2,
          n,
          n + 2,
          n - 2,
          n - 3,
          n - 1,
          n + 1,
          n + 1,
          n - 1,
          n + 3,
        )
      if (!i) indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3)
      if (i === points.length - 1) indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
    }
  }
  function text(line: string, y: number, w: number, h: number, thick: number) {
    const spacing = (ch: string) =>
      ch === 'I' || ch === "'" || ch === '.' ? 0.54 : ch === ' ' ? 0.65 : 1
    const cell = w / [...line].reduce((n, s) => n + spacing(s), 0)
    let x = -0.5 * w
    for (const ch of line) {
      const cx = x + cell * spacing(ch) * 0.5
      if (ch !== ' ')
        for (const path of alphabet[ch].split('/'))
          strip(
            path
              .split(' ')
              .map((pt) => [cx + cell * 0.618 * (Number(pt[0]) / 9 - 0.5), y + (h * Number(pt[1])) / 9]),
            thick,
            0.011,
          )
      x += cell * spacing(ch)
    }
  }
  function geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  return { strip, text, geometry }
}
