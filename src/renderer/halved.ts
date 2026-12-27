const light = Float32Array.from({ length: 256 }, (_, i) => {
  const v = i / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
})
const code = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)
// Finer than the 8 bits of the answer, also in the dark.
const steps = 1 << 14
let codes: Uint8Array | undefined
const codeOf = (v: number) =>
  (codes ??= Uint8Array.from({ length: steps + 1 }, (_, i) => Math.round(code((i / steps) ** 2))))[
    Math.round(Math.sqrt(v) * steps)
  ]

export type Plain = { data: Uint8Array<ArrayBuffer>; width: number; height: number }
/** Halve a picture as the card does for its smaller sizes, `times` over. */
export function halved(
  data: ArrayLike<number>,
  width: number,
  height: number,
  times: number,
  colour: boolean,
): Plain {
  let from: ArrayLike<number> = data,
    w = width,
    h = height
  for (let t = 0; t < times; t++) {
    const a = Math.max(1, w >> 1),
      b = Math.max(1, h >> 1)
    const to = new Float32Array(a * b * 4)
    const right = w > 1 ? 4 : 0,
      down = h > 1 ? 4 * w : 0
    // The first time they are still numbers of a file.
    const read = !t && colour
    let n = 0
    for (let y = 0; y < b; y++)
      for (let x = 0; x < a; x++) {
        const at = 8 * (y * w + x)
        for (let k = at; k < at + 4; k++) {
          const p = from[k],
            q = from[k + right],
            r = from[k + down],
            s = from[k + down + right]
          to[n++] = (read && k < at + 3 ? light[p] + light[q] + light[r] + light[s] : p + q + r + s) / 4
        }
      }
    from = to
    w = a
    h = b
  }
  const made = new Uint8Array(4 * w * h)
  for (let i = 0; i < made.length; i++)
    made[i] = times && colour && i % 4 < 3 ? codeOf(from[i]) : Math.round(from[i])
  return { data: made, width: w, height: h }
}
