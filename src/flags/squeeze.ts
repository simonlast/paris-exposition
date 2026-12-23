// Packs a moving net of points small, and unpacks it. Neighbouring points and
// moments are alike, so what is kept is how much each differs from the ones
// around it, over ever wider steps (the 9/7 wavelet of JPEG 2000). Most of those
// numbers round to nothing. Made by tools/flags/bake.mjs, read by the page.
type Way = { size: number; stride: number; round: boolean }
const lifts = [-1.586134342, -0.05298011854, 0.8829110762, 0.4435068522]
const wide = 1.149604398

// One pass along one line of numbers. `round` joins the end to the beginning.
function lift(line: Float32Array, n: number, k: number, first: number, round: boolean) {
  for (let i = first; i < n; i += 2) {
    const a = i > 0 ? i - 1 : round ? n - 1 : 1
    const b = i < n - 1 ? i + 1 : round ? 0 : n - 2
    line[i] += k * (line[a] + line[b])
  }
}
const spare = new Float32Array(4096)
function apart(line: Float32Array, n: number, round: boolean) {
  lifts.forEach((k, s) => lift(line, n, k, s % 2 ? 0 : 1, round))
  const half = (n + 1) >> 1
  for (let i = 0; i < n; i++)
    spare[i % 2 ? half + (i >> 1) : i >> 1] = i % 2 ? line[i] * wide : line[i] / wide
  for (let i = 0; i < n; i++) line[i] = spare[i]
}
function together(line: Float32Array, n: number, round: boolean) {
  const half = (n + 1) >> 1
  for (let i = 0; i < n; i++) spare[i] = i % 2 ? line[half + (i >> 1)] / wide : line[i >> 1] * wide
  for (let i = 0; i < n; i++) line[i] = spare[i]
  for (let s = 3; s >= 0; s--) lift(line, n, -lifts[s], s % 2 ? 0 : 1, round)
}

// How many numbers of a line are still whole at each step. A ring needs an even
// count to stay a ring.
function steps(size: number, round: boolean, most: number) {
  const out: number[] = []
  for (let n = size; out.length < most && n >= 6 && !(round && n % 2); n = (n + 1) >> 1) out.push(n)
  return out
}

function through(data: Float32Array, ways: Way[], back: boolean) {
  const line = new Float32Array(4096)
  const order = back ? [...ways].reverse() : ways
  for (const { size, stride, round } of order) {
    const lengths = steps(size, round, 4)
    if (back) lengths.reverse()
    const jump = stride * size
    for (let block = 0; block < data.length; block += jump)
      for (let at = block; at < block + stride; at++) {
        for (let i = 0, k = at; i < size; i++, k += stride) line[i] = data[k]
        for (const n of lengths) back ? together(line, n, round) : apart(line, n, round)
        for (let i = 0, k = at; i < size; i++, k += stride) data[k] = line[i]
      }
  }
}
// `sizes` go from the numbers that lie side by side to those farthest apart, and
// the last is time, which is a ring.
const ways = (sizes: number[]) =>
  sizes.map((size, i) => ({
    size,
    stride: sizes.slice(0, i).reduce((a, b) => a * b, 1),
    round: i === sizes.length - 1,
  }))

export function squeeze(data: Float32Array, sizes: number[], step: number) {
  const work = Float32Array.from(data)
  through(work, ways(sizes), false)
  return Int16Array.from(work, (v) => Math.round(v / step))
}
export function unsqueeze(packed: Int16Array, sizes: number[], step: number) {
  const out = new Float32Array(packed.length)
  for (let i = 0; i < out.length; i++) out[i] = packed[i] * step
  through(out, ways(sizes), true)
  return out
}
