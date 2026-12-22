import { arc, line, poly, rect, type Form, type Pt } from './pen.ts'

// Capitals with one broad and one thin stroke, after Roman inscriptions. Give
// the left and right edge of each letter from the plate.
export type Stress = {
  broad: number
  thin: number
  // Reach of the small feet. None for a sans.
  foot?: number
}
export function roman(
  c: string,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  { broad: b, thin: n, foot = 0 }: Stress,
): Form[] {
  const w = x1 - x0,
    h = y1 - y0
  // Feet widen the end of a stroke in a short hollow curve.
  const feet = (x: number, s: number, low = true, high = true): Form[] => {
    if (!foot) return []
    const t = n * 0.55
    const end = (at: number, up: number) =>
      poly(
        [x - foot, at],
        [x + s + foot, at],
        [x + s + foot, at + up * t],
        [x + s + foot * 0.25, at + up * t * 1.6],
        [x + s, at + up * (t + foot)],
        [x, at + up * (t + foot)],
        [x - foot * 0.25, at + up * t * 1.6],
        [x - foot, at + up * t],
      )
    return [...(low ? [end(0, 1)] : []), ...(high ? [end(h, -1)] : [])]
  }
  const stem = (x: number, s = b) => [rect(x, 0, x + s, h), ...feet(x, s)]
  // Arm of E, F, L, T with a small upturned end.
  const arm = (y: number, r: number, lip: number, l = b * 0.8) => [
    rect(l, y, r, y + n),
    ...(foot
      ? [
          poly(
            [r - n * 1.4, y + n / 2],
            [r, y + n / 2],
            [r, y + n / 2 + lip],
            [r - n * 0.5, y + n / 2 + lip],
          ),
        ]
      : []),
  ]
  const ring = (l: number, r: number): Form => [
    arc((l + r) / 2, h / 2, (r - l) / 2, h / 2 + n * 0.3, 0, 360, 44).slice(1),
    arc((l + r) / 2, h / 2, (r - l) / 2 - b, h / 2 - n * 0.8, 360, 0, 44).slice(1),
  ]
  const bowl = (low: number, high: number, r: number): Form => {
    const k = (high - low) / 2,
      flat = Math.max(b * 0.6, r - k)
    return [
      [[0, high], ...arc(flat, low + k, r - flat, k, 90, -90, 18), [0, low]],
      [
        [b * 0.9, low + n],
        ...arc(flat, low + k, Math.max(0.002, r - flat - b * 0.95), k - n, -90, 90, 18),
        [b * 0.9, high - n],
      ],
    ]
  }
  const make = (): Form[] => {
    switch (c) {
      case 'A': {
        const a = w * 0.47
        return [
          poly([0, 0], [n * 1.1, 0], [a + n, h], [a - n * 0.1, h]),
          poly([a - n * 0.4, h], [a + n * 0.5, h], [w, 0], [w - b * 1.08, 0], [a - n * 0.4, h * 0.86]),
          rect(w * 0.18, h * 0.33, w * 0.76, h * 0.33 + n),
          ...feet(0, n, true, false),
          ...feet(w - b, b, true, false),
        ]
      }
      case 'B':
        return [...stem(0), bowl(h * 0.5, h, w * 0.86), bowl(0, h * 0.5 + n, w)]
      case 'C': {
        // The ring of an O, open to the right, with an upright cut at the top.
        const rx = w * 0.56,
          ry = h / 2 + n * 0.3
        return [
          [
            [
              ...arc(rx, h / 2, rx, ry, 42, 318, 36),
              ...arc(rx, h / 2, rx - b, ry - n * 1.1, 318, 42, 36),
            ],
          ],
          rect(w * 0.9, h * 0.72, w * 0.9 + n * 0.8, h * 0.98),
        ]
      }
      case 'D':
        return [...stem(0), bowl(0, h, w)]
      case 'E':
        return [
          ...stem(0),
          ...arm(0, w, h * 0.12),
          ...arm(h * 0.5, w * 0.82, h * 0.05),
          ...arm(h - n, w * 0.94, -h * 0.12),
        ]
      case 'I':
        return stem((w - b) / 2)
      case 'L':
        return [...stem(0), ...arm(0, w, h * 0.14)]
      case 'N':
        return [
          ...stem(0, n),
          ...stem(w - n, n),
          poly([-foot * 0.6, h], [b * 0.8, h], [w, 0], [w - b * 0.5, 0], [n * 0.6, h * 0.84]),
        ]
      case 'O':
        return [ring(0, w)]
      case 'P':
        return [...stem(0), bowl(h * 0.42, h, w)]
      case 'Q':
        return [
          ring(0, w),
          poly([w * 0.42, n], [w * 0.62, n * 1.2], [w * 1.02, -h * 0.17], [w * 0.86, -h * 0.17]),
        ]
      case 'R':
        return [
          ...stem(0),
          bowl(h * 0.46, h, w * 0.86),
          poly([w * 0.36, h * 0.48], [w * 0.36 + b, h * 0.48], [w, 0], [w - b * 1.15, 0]),
          ...feet(w - b, b, true, false),
        ]
      case 'S': {
        const top = arc(w / 2, h * 0.75, w * 0.42, h * 0.25 - n / 2, 30, 205, 14),
          low = arc(w / 2, h * 0.26, w * 0.44, h * 0.26 - n / 2, 25, -150, 14)
        const path: Pt[] = [...top, ...low]
        const spine = poly(
          [w * 0.07, h * 0.72],
          [w * 0.2, h * 0.76],
          [w * 0.98, h * 0.32],
          [w * 0.88, h * 0.22],
          [w * 0.1, h * 0.62],
        )
        return [line(path, n * 1.2), spine]
      }
      case 'T':
        return [
          ...[rect((w - b) / 2, 0, (w + b) / 2, h), ...feet((w - b) / 2, b, true, false)],
          ...arm(h - n, w, -h * 0.12, 0),
          ...(foot
            ? [poly([0, h - n / 2], [n * 1.4, h - n / 2], [n * 0.5, h * 0.88], [0, h * 0.88])]
            : []),
        ]
      case 'U':
        return [
          poly(
            [0, h],
            ...arc(w / 2, h * 0.32, w / 2, h * 0.32, 180, 360, 18),
            [w, h],
            [w - n, h],
            ...arc((w + b - n) / 2, h * 0.33, (w - b - n) / 2, h * 0.33 - n, 360, 180, 18),
            [b, h],
          ),
        ]
      case 'V':
        return [
          poly([0, h], [b * 1.08, h], [w * 0.55 + n * 0.3, h * 0.12], [w * 0.55, 0], [w * 0.5, 0]),
          poly([w - n * 1.1, h], [w, h], [w * 0.55, 0], [w * 0.5, 0]),
          ...feet(0, b, false, true),
          ...feet(w - n, n, false, true),
        ]
    }
    throw Error('No Roman ' + c)
  }
  return make().map((f) => f.map((k) => k.map(([x, y]): Pt => [x + x0, y + y0])))
}
