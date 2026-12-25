import { arc, line, poly, rect, trace, type Form, type Pt } from './pen.ts'

// Plain block capitals drawn to measure. Take the left and right edge, the cap
// height and the two stroke widths from the plate. Only the order of strokes
// is general. A sign with characters of its own draws them itself.
export type Cut = {
  // Upright and level stroke in metres.
  s: number
  t?: number
  // Height of the middle bar, and of the waist of P and R, as a share of the cap.
  waist?: number
  // Rounded letters as squares with this corner radius, instead of ovals.
  corner?: number
  // Own forms, in the box of the letter.
  own?: Record<string, (w: number, h: number, s: number, t: number) => Form[]>
}
export function block(c: string, x0: number, x1: number, y0: number, h: number, cut: Cut): Form[] {
  const { s } = cut,
    t = cut.t ?? s * 0.9,
    mid = cut.waist ?? 0.5
  const w = x1 - x0
  const own = cut.own?.[c]
  const forms = own ? own(w, h, s, t) : plain(c, w, h, s, t, mid, cut.corner)
  return forms.map((f) => f.map((k) => k.map(([x, y]): Pt => [x + x0, y + y0])))
}
function plain(
  c: string,
  w: number,
  h: number,
  s: number,
  t: number,
  mid: number,
  corner?: number,
): Form[] {
  const up = (x = 0) => rect(x, 0, x + s, h),
    bar = (y: number, r = w, l = 0) => rect(l, y, r, y + t)
  // Half of a bowl, closed on the left by the stem.
  const bowl = (low: number, high: number, r = w): Form => {
    const v = (high - low) / 2,
      k = Math.min(corner ?? v, v, r)
    const outer: Pt[] = [
      [0, high],
      ...arc(r - k, high - k, k, k, 90, 0),
      ...arc(r - k, low + k, k, k, 0, -90),
      [0, low],
    ]
    // In a narrow letter the counter keeps clear of its stem.
    const i = Math.max(0.0001, Math.min(k - t, r - 2 * s - 0.0001))
    const inner: Pt[] = [
      [s, low + t],
      ...arc(r - s - i, low + t + i, i, i, -90, 0),
      ...arc(r - s - i, high - t - i, i, i, 0, 90),
      [s, high - t],
    ]
    return [outer, inner]
  }
  const ring = (): Form => {
    if (corner === undefined)
      return [
        arc(w / 2, h / 2, w / 2, h / 2, 0, 360, 48).slice(1),
        arc(w / 2, h / 2, w / 2 - s, h / 2 - t, 360, 0, 48).slice(1),
      ]
    const box = (k: number, l: number, b: number, r: number, u: number): Pt[] => [
      ...arc(r - k, u - k, k, k, 90, 0),
      ...arc(r - k, b + k, k, k, 0, -90),
      ...arc(l + k, b + k, k, k, -90, -180),
      ...arc(l + k, u - k, k, k, 180, 90),
    ]
    return [box(corner, 0, 0, w, h), box(Math.max(0.0001, corner - t), s, t, w - s, h - t).reverse()]
  }
  // Open curve of C and G, by angle.
  const sweep = (from: number, to: number): Form =>
    poly(
      ...arc(w / 2, h / 2, w / 2, h / 2, from, to, 30),
      ...arc(w / 2, h / 2, w / 2 - s, h / 2 - t, to, from, 30),
    )
  const slant = s * Math.hypot(1, (w - s) / 2 / h) * 1.02
  switch (c) {
    case 'A': {
      const a = w / 2
      const inside = (y: number) => ((h - y) / h) * (a - slant * 0.55) + slant * 0.55 - slant
      const foot = h * 0.19,
        top = foot + t
      const hole = inside(top)
      return [
        [
          [
            [0, 0],
            [a - slant * 0.55, h],
            [a + slant * 0.55, h],
            [w, 0],
            [w - slant, 0],
            [a + inside(foot), foot],
            [a - inside(foot), foot],
            [slant, 0],
          ],
          [
            [a - hole, top],
            [a + hole, top],
            [a, top + (hole * h) / (a - slant * 0.55)],
          ],
        ],
      ]
    }
    case 'B':
      return [bowl(0, h * mid + t / 2), bowl(h * mid - t / 2, h, w * 0.94)]
    case 'C':
      return [sweep(38, 322)]
    case 'D':
      return [bowl(0, h)]
    case 'E':
      return [up(), bar(0), bar(h * mid - t / 2, w * 0.86), bar(h - t)]
    case 'F':
      return [up(), bar(h * mid - t / 2, w * 0.86), bar(h - t)]
    case 'G':
      return [sweep(38, 330), bar(h * 0.4, w, w * 0.54), rect(w - s, h * 0.12, w, h * 0.4 + t)]
    case 'H':
      return [up(), up(w - s), bar(h * mid - t / 2)]
    case 'I':
      return [up((w - s) / 2)]
    case 'J':
      return [
        rect(w - s, h * 0.29, w, h),
        poly(
          ...arc(w / 2, h * 0.3, w / 2, h * 0.3, 0, -170),
          ...arc(w / 2, h * 0.3, w / 2 - s, h * 0.3 - t, -170, 0),
        ),
      ]
    case 'K':
      return [
        up(),
        poly([s, h * 0.36], [w - s * 1.25, h], [w, h], [s, h * 0.16]),
        poly([w * 0.42, h * 0.56], [w, 0], [w - s * 1.3, 0], [w * 0.28, h * 0.42]),
      ]
    case 'L':
      return [up(), bar(0)]
    case 'M':
      return [
        up(),
        up(w - s),
        poly(
          [0, h],
          [s * 1.2, h],
          [w / 2, h * 0.36],
          [w - s * 1.2, h],
          [w, h],
          [w - s * 0.9, h * 0.6],
          [w / 2 + s * 0.4, 0.3 * h * 0.35],
          [w / 2 - s * 0.4, 0.3 * h * 0.35],
          [s * 0.9, h * 0.6],
        ),
      ]
    case 'N':
      return [up(), up(w - s), poly([0, h], [s * 1.15, h], [w, 0], [w - s * 1.15, 0])]
    case 'O':
      return [ring()]
    case 'Q':
      return [
        ring(),
        poly(
          [w * 0.55, h * 0.3],
          [w * 0.55 + s, h * 0.3],
          [w * 1.02, -h * 0.02],
          [w * 1.02 - s, -h * 0.02],
        ),
      ]
    case 'P':
      return [up(), bowl(h * mid * 0.76, h)]
    case 'R':
      return [
        up(),
        bowl(h * mid * 0.76, h, w * 0.94),
        poly(
          [w * 0.42, h * mid * 0.9],
          [Math.min(w * 0.42 + s * 1.2, w * 0.74), h * mid * 0.9],
          [w, 0],
          [w - s * 1.2, 0],
        ),
      ]
    case 'S': {
      const path: Pt[] = [
        ...arc(w / 2, h * 0.74, w / 2 - s / 2, h * 0.26 - t / 2, 25, 250, 26),
        ...arc(w / 2, h * 0.27, w / 2 - s / 2, h * 0.27 - t / 2, 70, -155, 26),
      ]
      return [line(path, (s + t) / 2)]
    }
    case 'T':
      return [up((w - s) / 2), bar(h - t)]
    case 'U':
      return [
        // The stems run a little into the bowl, or a light seam shows between them.
        rect(0, h * 0.33, s, h),
        rect(w - s, h * 0.33, w, h),
        poly(
          ...arc(w / 2, h * 0.34, w / 2, h * 0.34, 180, 360, 20),
          ...arc(w / 2, h * 0.34, w / 2 - s, h * 0.34 - t, 360, 180, 20),
        ),
      ]
    case 'V':
      return [
        poly(
          [0, h],
          [slant, h],
          [w / 2, h * 0.3],
          [w - slant, h],
          [w, h],
          [w / 2 + slant * 0.6, 0],
          [w / 2 - slant * 0.6, 0],
        ),
      ]
    case 'W': {
      const half = (w + s * 0.8) / 2
      return [0, w - half].flatMap((x) =>
        plain('V', half, h, s, t, mid).map((f) => f.map((k) => k.map(([a, b]): Pt => [a + x, b]))),
      )
    }
    case 'X':
      return [
        poly([0, 0], [s * 1.2, 0], [w, h], [w - s * 1.2, h]),
        poly([0, h], [s * 1.2, h], [w, 0], [w - s * 1.2, 0]),
      ]
    case 'Y':
      return [
        rect((w - s) / 2, 0, (w + s) / 2, h * 0.45),
        poly(
          [0, h],
          [s * 1.15, h],
          [w / 2, h * 0.58],
          [w - s * 1.15, h],
          [w, h],
          [(w + s) / 2, h * 0.42],
          [(w - s) / 2, h * 0.42],
        ),
      ]
    case 'Z':
      return [bar(0), bar(h - t), poly([0, t], [s * 1.2, t], [w, h - t], [w - s * 1.2, h - t])]
    case 'Ç':
      return [
        ...plain('C', w, h, s, t, mid, corner),
        poly(
          [w * 0.45, 0],
          [w * 0.45 + s, 0],
          [w * 0.45 + s * 0.7, -h * 0.2],
          [w * 0.45 - s * 0.4, -h * 0.2],
        ),
      ]
    case 'É':
      return [
        ...plain('E', w, h, s, t, mid, corner),
        poly(
          [w * 0.4, h * 1.08],
          [w * 0.4 + s, h * 1.08],
          [w * 0.75 + s * 0.4, h * 1.26],
          [w * 0.75 - s * 0.6, h * 1.26],
        ),
      ]
    case 'È':
      return [
        ...plain('E', w, h, s, t, mid, corner),
        poly(
          [w * 0.6 - s, h * 1.08],
          [w * 0.6, h * 1.08],
          [w * 0.25 + s * 0.6, h * 1.26],
          [w * 0.25 - s * 0.4, h * 1.26],
        ),
      ]
    case '1':
      return [
        up(w * 0.55 - s / 2),
        poly(
          [w * 0.55 - s / 2, h],
          [w * 0.55 - s / 2, h - s * 1.5],
          [w * 0.12, h * 0.68],
          [w * 0.12, h * 0.68 + s * 1.2],
        ),
      ]
    case '2': {
      const path: Pt[] = [
        ...arc(w / 2, h * 0.7, w / 2 - s / 2, h * 0.3 - t / 2, 165, -38, 18),
        [s * 0.6, t * 0.7],
      ]
      return [line(path, (s + t) / 2), bar(0)]
    }
    case '3':
      return [
        line(
          arc(w / 2 - s * 0.2, h * 0.73, w / 2 - s * 0.4, h * 0.27 - t / 2, 150, -90, 18),
          (s + t) / 2,
        ),
        line(
          arc(w / 2 - s * 0.1, h * 0.29, w / 2 - s * 0.3, h * 0.29 - t / 2, 90, -150, 18),
          (s + t) / 2,
        ),
      ]
    case '8':
      return [
        line(arc(w / 2, h * 0.74, w / 2 - s * 0.7, h * 0.26 - t / 2, 0, 360, 24), (s + t) / 2),
        line(arc(w / 2, h * 0.27, w / 2 - s / 2, h * 0.27 - t / 2, 0, 360, 24), (s + t) / 2),
      ]
    case '&':
      return [
        line(
          [
            [w - s / 2, t / 2],
            [w * 0.3, h * 0.62],
            ...arc(w * 0.46, h * 0.77, w * 0.2, h * 0.23 - t / 2, 205, -40, 14),
            ...arc(w * 0.4, h * 0.27, w * 0.4 - s / 2, h * 0.27 - t / 2, 110, 330, 16),
            [w - s / 2, h * 0.46],
          ],
          (s + t) / 2,
        ),
      ]
    case '5':
      return [
        bar(h - t, w * 0.92, w * 0.14),
        rect(w * 0.14, h * 0.46, w * 0.14 + s, h),
        line(
          arc(w / 2 - s * 0.2, h * 0.32, w / 2 - s * 0.3, h * 0.32 - t / 2, 138, -150, 20),
          (s + t) / 2,
        ),
      ]
    case '9':
      return [
        line([...arc(w / 2, h * 0.68, w / 2 - s / 2, h * 0.32 - t / 2, 0, 360, 28)], (s + t) / 2),
        line(
          [
            [w - s / 2, h * 0.68],
            [w - s * 0.6, h * 0.42],
            ...arc(w / 2, h * 0.32, w / 2 - s / 2, h * 0.32 - t / 2, -20, -140, 14),
          ],
          (s + t) / 2,
        ),
      ]
    case '"':
      return [0, w - s].map((x) => rect(x, h * 0.66, x + s, h))
    case "'":
      return [trace(0, h * 0.62, w, h * 0.38, [0.1, 0, 0.2, 1, 1, 1, 0.55, 0])]
    case '-':
      return [bar(h * 0.42)]
    case '.':
      return [rect(0, 0, s, s)]
    case ',':
      return [trace(0, -h * 0.16, w, h * 0.32, [0.3, 0, 0.45, 1, 1, 1, 0.75, 0])]
    case '·':
      return [rect((w - s) / 2, h * 0.42, (w + s) / 2, h * 0.42 + s)]
  }
  throw Error('No block letter ' + c)
}
// Relative widths of an even grotesque, for lines too small to read edge by edge.
const usual: Record<string, number> = {
  I: 0.3,
  M: 1.22,
  W: 1.4,
  "'": 0.3,
  '.': 0.3,
  '·': 0.4,
  ' ': 0.42,
  '-': 0.5,
  E: 0.86,
  É: 0.86,
  È: 0.86,
  '"': 0.5,
  F: 0.82,
  L: 0.8,
  J: 0.7,
  S: 0.9,
  P: 0.92,
  T: 0.9,
  O: 1.08,
  Q: 1.08,
  G: 1.05,
  C: 1,
  A: 1.06,
  N: 1.02,
}
export function setLine(
  text: string,
  x0: number,
  x1: number,
  y: number,
  h: number,
  cut: Cut,
  gap = 0.2,
  widths: Record<string, number> = {},
): Form[] {
  const w = (c: string) => widths[c] ?? usual[c] ?? 1
  const total = [...text].reduce((n, c) => n + w(c), 0) + gap * (text.length - 1)
  const k = (x1 - x0) / total
  let x = x0
  return [...text].flatMap((c) => {
    const at = x
    x += (w(c) + gap) * k
    return c === ' ' ? [] : block(c, at, at + w(c) * k, y, h, cut)
  })
}

// A line centred on x at its natural letter widths. The spaces take up the rest.
export function spread(text: string, x: number, y: number, width: number, h: number, s: number): Form[] {
  const w = (c: string) => (usual[c] ?? 1) * h * 0.62
  const natural = [...text].reduce((n, c) => n + w(c), 0)
  const fit = Math.min(1, (width * 0.86) / natural)
  const gap = (width - natural * fit) / Math.max(1, text.length - 1)
  let at = x - width / 2
  return [...text].flatMap((c) => {
    const left = at
    at += w(c) * fit + gap
    return c === ' ' ? [] : block(c, left, left + w(c) * fit, y, h, { s })
  })
}
