import { Color, ShapeUtils, Vector2 } from 'three'
import { flat, Painted, type Ink, type Point } from '../../geometry/painted.ts'
import traced from './frieze.json' with { type: 'json' }
import { cord } from './shapes.ts'

// The deep pierced frieze round the roof. Every hole is one row of `holes` in frieze.json: x from the corner,
// y, half length, half width and turn, traced from the plate by tools/illustration. The plate shows
// one side almost whole, 4.6 m long. The others repeat it, the short ones a little closer.
const { holes, ribs } = traced
const long = 4.6,
  high = 2,
  thick = 0.03
// Rust orange on the broad scrolls, redder where the small mesh lies between them.
const scroll = new Color(0x8a573b),
  mesh = new Color(0x79402f),
  tone = new Color(),
  red = flat(0x7c4431),
  deep = flat(0x4a1a14),
  rim = flat(0x6b3226),
  dark = flat(0x3a1210)
export function frieze() {
  const w = new Painted()
  const outer = [
    [0, 0],
    [long, 0],
    [long, high],
    [0, high],
  ].map(([x, y]) => new Vector2(x, y))
  const rings = holes.map(([x, y, a, b, t]) => {
    const n = a > 0.05 ? 16 : 7
    // Clockwise, as the triangulation wants its holes.
    return Array.from({ length: n }, (_, i) => {
      const k = (-2 * Math.PI * i) / n
      const [p, q] = [a * Math.cos(k), b * Math.sin(k)]
      return new Vector2(x + p * Math.cos(t) - q * Math.sin(t), y + p * Math.sin(t) + q * Math.cos(t))
    })
  })
  const all = [outer, ...rings].flat()
  // Paler over the middle, where the scrolls are. Only by height: the faces between the holes run
  // long and level, so any change along x would show as streaks.
  const paint: Ink = ([, y]) => {
    const t = Math.min(1, Math.max(0, 1.35 - 2.2 * Math.abs(y / high - 0.52)))
    return tone.copy(mesh).lerp(scroll, t)
  }
  const at = (v: Vector2, z: number): Point => [v.x - long / 2, v.y, z]
  for (const [a, b, c] of ShapeUtils.triangulateShape(outer, rings))
    w.tri(paint, at(all[a], 0), at(all[b], 0), at(all[c], 0))
  // The thickness of the sheet, seen inside every hole.
  for (const r of rings)
    r.forEach((v, i) => {
      const q = r[(i + 1) % r.length]
      w.quad(deep, at(v, -thick), at(q, -thick), at(q, 0), at(v, 0))
    })
  // The sheet is beaten up a little on both sides of the scrolls: the paler lines of the plate.
  const pale = flat(0x8f5f43)
  for (const l of ribs)
    cord(
      w,
      pale,
      Array.from({ length: l.length / 2 }, (_, i): Point => [l[2 * i] - long / 2, l[2 * i + 1], 0]),
      0.009,
      6,
    )
  const h = long / 2
  // A dark sheet a hand behind it, then the rims: a roll above, a roped edge below and at the ends.
  w.quad(dark, [-h, 0.01, -0.13], [h, 0.01, -0.13], [h, high, -0.13], [-h, high, -0.13])
  w.quad(deep, [-h, 0, -0.13], [h, 0, -0.13], [h, 0, 0], [-h, 0, 0])
  roll(w, [-h - 0.02, high - 0.03, 0.02], [h + 0.02, high - 0.03, 0.02], 0.055)
  roll(w, [-h, high - 0.13, 0.005], [h, high - 0.13, 0.005], 0.02)
  for (const y of [0.012, 0.05]) roll(w, [-h, y, 0.004], [h, y, 0.004], 0.014)
  for (const s of [-1, 1])
    for (let y = 0.07; y < high - 0.16; y += 0.034)
      w.box(red, s * (h - 0.045) - 0.03, s * (h - 0.045) + 0.03, y, y + 0.024, 0, 0.016)
  return w.done('painted frieze')
}
// A half round along x.
function roll(w: Painted, a: Point, b: Point, r: number) {
  const n = 10
  const at = (p: Point, i: number): Point => {
    const t = Math.PI * (i / n - 0.5) * 1.3
    return [p[0], p[1] + r * Math.sin(t), p[2] + r * Math.cos(t)]
  }
  for (let i = 0; i < n; i++) w.quad(rim, at(a, i), at(b, i), at(b, i + 1), at(a, i + 1))
}
