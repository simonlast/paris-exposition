// The arithmetic of the comparison. Runs in Node and in a page.

// ---- Speed ----

export const median = (list) => {
  const v = [...list].sort((a, b) => a - b),
    m = v.length >> 1
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}
// The mean of the slowest twentieth, at least one.
export const slowest = (list) => {
  const v = [...list].sort((a, b) => b - a).slice(0, Math.max(1, Math.round(list.length / 20)))
  return v.reduce((a, b) => a + b, 0) / v.length
}
// Two-sided 99% points of Student's t for 1 to 30 degrees of freedom.
export const t99 = [
  63.657, 9.925, 5.841, 4.604, 4.032, 3.707, 3.499, 3.355, 3.25, 3.169, 3.106, 3.055, 3.012, 2.977,
  2.947, 2.921, 2.898, 2.878, 2.861, 2.845, 2.831, 2.819, 2.807, 2.797, 2.787, 2.779, 2.771, 2.763,
  2.756, 2.75,
]

// Whether finer shapes have stopped coming in. Shadows and window reflections are
// drawn every few frames, so the count of triangles never stays the same: compare
// the range and the middle of the last frames with those before them.
export function atRest(counts, frames) {
  if (counts.length < frames) return false
  const middle = counts.length - frames / 2
  const [before, after] = [counts.slice(-frames, middle), counts.slice(middle)]
  const near = (of) => Math.abs(of(after) - of(before)) <= 0.001 * of(before)
  return near(median) && near((c) => Math.min(...c)) && near((c) => Math.max(...c))
}

// `runs` is the order in which the versions were opened: old, new, new, old, and
// so on, each { side, value }. Neighbours of different versions form the pairs.
// Neighbours of the same version show how far the machine drifts by itself.
export function compare(runs) {
  const pairs = [],
    self = []
  for (let i = 0; i + 1 < runs.length; i += 2) {
    const [a, b] = runs[i].side === 'old' ? [runs[i], runs[i + 1]] : [runs[i + 1], runs[i]]
    if (a.side === b.side) throw Error('A pair needs one run of each version')
    if (a.value > 0 && b.value > 0) pairs.push(Math.log(b.value / a.value))
    const next = runs[i + 2]
    if (next?.side === runs[i + 1].side && next.value > 0 && runs[i + 1].value > 0)
      self.push(Math.abs(Math.log(next.value / runs[i + 1].value)))
  }
  const of = (side) => {
    const found = runs.filter((r) => r.side === side && r.value > 0).map((r) => r.value)
    return found.length ? median(found) : undefined
  }
  const n = pairs.length
  const row = {
    old: of('old'),
    new: of('new'),
    pairs: n,
    drift: self.length ? Math.exp(median(self)) - 1 : undefined,
  }
  if (n < 2) return { ...row, verdict: 'too few runs' }
  const mean = pairs.reduce((a, b) => a + b, 0) / n
  const spread = Math.sqrt(pairs.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1))
  const half = (t99[n - 2] ?? 2.6) * (spread / Math.sqrt(n))
  const [low, ratio, high] = [mean - half, mean, mean + half].map(Math.exp)
  const verdict =
    high < 1
      ? 'new is lower'
      : low > 1
        ? 'new is higher'
        : high < 1.05 && low > 0.95
          ? 'the same within 5%'
          : 'not shown'
  return { ...row, ratio, low, high, verdict }
}

// ---- Where a frame goes ----

// The bar of one place: parts that add up to the whole frame. Each round has the
// whole frame, then hardly any pixels, then no draws. What is left is our own code and
// the rest of the browser and card. Draws and their triangles stay together: a draw cut
// down to one triangle takes longer than a whole one, because the driver prepares its
// list of corners anew.
export function ledger(rounds) {
  const of = (kind, what, list) => median(list.map((r) => r[kind][what]))
  const split = (list) => {
    const whole = of('', 'all', list),
      few = of('pixels', 'all', list),
      none = of('draws', 'all', list),
      own = of('draws', 'own', list)
    // Sending comes out of what remains, because it is there in every frame.
    const send = Math.min(Math.max(0, of('nothing, sent twice', 'all', list) - whole), none - own)
    return {
      own,
      sending: send,
      browser: none - own - send,
      geometry: few - none,
      pixels: whole - few,
      whole,
    }
  }
  const passes = Object.keys(rounds[0]).filter((k) => k === 'pictures' || k.startsWith('pass '))
  const each = (list) => ({
    parts: split(list),
    passes: Object.fromEntries(
      passes.map((k) => [k.replace(/^pass /, ''), of('', 'all', list) - of(k, 'all', list)]),
    ),
  })
  // Draw the rounds again and again with repeats, to see how far each part may be off.
  let seed = 1
  const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const again = Array.from({ length: 400 }, () =>
    each(rounds.map(() => rounds[Math.floor(chance() * rounds.length)])),
  )
  const found = each(rounds)
  const off = (group) =>
    Object.fromEntries(
      Object.keys(found[group]).map((k) => {
        const v = again.map((a) => a[group][k]).sort((a, b) => a - b)
        return [k, (v[389] - v[10]) / 2]
      }),
    )
  return { ...found, off: { parts: off('parts'), passes: off('passes') } }
}

// ---- Looks ----
// FLIP, the difference that people see when they switch between two pictures:
// Andersson et al., "FLIP: A Difference Evaluator for Alternating Images",
// 2020, for ordinary pictures. Written again here because a page has to run it.

const linear = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
})
const white = [0.950428545, 1, 1.088900371]
const toXYZ = [
  [0.41238656, 0.35759149, 0.18045049],
  [0.21263682, 0.71518298, 0.0721802],
  [0.01933062, 0.11919716, 0.95037259],
]
const toRGB = [
  [3.241003232976358, -1.537398969488785, -0.498615881996363],
  [-0.96922425220107, 1.875929983695176, 0.041554226340085],
  [0.055639419851975, -0.20401120612391, 1.057148977187533],
]
const cube = (t) => (t > 0.008856451679 ? Math.cbrt(t) : 7.787037037 * t + 4 / 29)
// L*a*b* with the colours of dark areas held back.
const lab = (r, g, b) => {
  const f = toXYZ.map((m, i) => cube((m[0] * r + m[1] * g + m[2] * b) / white[i]))
  const L = 116 * f[1] - 16
  return [L, 0.01 * L * 500 * (f[0] - f[1]), 0.01 * L * 200 * (f[1] - f[2])]
}
const far = (a, b) => Math.abs(a[0] - b[0]) + Math.hypot(a[1] - b[1], a[2] - b[2])
const most = far(lab(0, 1, 0), lab(0, 0, 1)) ** 0.7

function pass(from, w, h, kernel, down) {
  const r = (kernel.length - 1) / 2,
    out = new Float32Array(w * h),
    line = down ? w : 1,
    count = down ? h : w
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        at = down ? y : x
      let sum = 0
      if (at >= r && at < count - r)
        for (let k = -r, j = i - r * line; k <= r; k++, j += line) sum += kernel[k + r] * from[j]
      else
        for (let k = -r; k <= r; k++)
          sum += kernel[k + r] * from[i + (Math.min(count - 1, Math.max(0, at + k)) - at) * line]
      out[i] = sum
    }
  return out
}
const kernelOf = (r, f) => Float64Array.from({ length: 2 * r + 1 }, (_, i) => f(i - r))
const total = (k) => k.reduce((a, b) => a + b, 0)
const scaled = (k, s) => k.map((v) => v * s)

// What one picture contributes. Keep it for the reference and use it twice.
// `data` is RGBA in bytes and `density` the pixels in one degree of sight.
export function seen(data, w, h, density) {
  const n = w * h
  const opponent = [0, 1, 2].map(() => new Float32Array(n))
  for (let i = 0; i < n; i++) {
    const r = linear[data[4 * i]],
      g = linear[data[4 * i + 1]],
      b = linear[data[4 * i + 2]]
    const x = (toXYZ[0][0] * r + toXYZ[0][1] * g + toXYZ[0][2] * b) / white[0],
      y = toXYZ[1][0] * r + toXYZ[1][1] * g + toXYZ[1][2] * b,
      z = (toXYZ[2][0] * r + toXYZ[2][1] * g + toXYZ[2][2] * b) / white[2]
    opponent[0][i] = 116 * y - 16
    opponent[1][i] = 500 * (x - y)
    opponent[2][i] = 200 * (y - z)
  }
  // What the eye resolves at this distance, for light, red to green, blue to yellow.
  const reach = Math.ceil(3 * Math.sqrt(0.04 / (2 * Math.PI ** 2)) * density)
  const bell = (b) => kernelOf(reach, (x) => Math.exp((-(Math.PI ** 2) * (x / density) ** 2) / b))
  const blur = (channel, parts) => {
    const whole = parts.reduce((s, [a, b]) => s + a * Math.sqrt(Math.PI / b) * total(bell(b)) ** 2, 0)
    const out = new Float32Array(n)
    for (const [a, b] of parts) {
      const k = bell(b)
      const one = pass(
        pass(channel, w, h, k, false),
        w,
        h,
        scaled(k, (a * Math.sqrt(Math.PI / b)) / whole),
        true,
      )
      for (let i = 0; i < n; i++) out[i] += one[i]
    }
    return out
  }
  const [Y, X, Z] = [
    blur(opponent[0], [[1, 0.0047]]),
    blur(opponent[1], [[1, 0.0053]]),
    blur(opponent[2], [
      [34.1, 0.04],
      [13.5, 0.025],
    ]),
  ]
  const colour = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) {
    const y = (Y[i] + 16) / 116
    const xyz = [(y + X[i] / 500) * white[0], y, (y - Z[i] / 200) * white[2]]
    const rgb = toRGB.map((m) => Math.min(1, Math.max(0, m[0] * xyz[0] + m[1] * xyz[1] + m[2] * xyz[2])))
    colour.set(lab(rgb[0], rgb[1], rgb[2]), 3 * i)
  }
  // Edges and points in the unblurred lightness.
  const wide = 0.5 * 0.082 * density,
    r = Math.ceil(3 * wide)
  const gauss = kernelOf(r, (x) => Math.exp((-x * x) / (2 * wide * wide)))
  const even = scaled(gauss, 1 / total(gauss))
  const balance = (k) => {
    const up = total(k.filter((v) => v > 0)),
      down = -total(k.filter((v) => v < 0))
    return k.map((v) => (v > 0 ? v / up : v / down))
  }
  const slope = balance(kernelOf(r, (x) => -x * gauss[x + r]))
  const bump = balance(kernelOf(r, (x) => ((x * x) / (wide * wide) - 1) * gauss[x + r]))
  const light = opponent[0].map((v) => (v + 16) / 116)
  const across = pass(light, w, h, even, true),
    along = pass(light, w, h, even, false)
  const size = (k) => {
    const a = pass(across, w, h, k, false),
      b = pass(along, w, h, k, true)
    return a.map((v, i) => Math.hypot(v, b[i]))
  }
  return { w, h, colour, edges: size(slope), points: size(bump) }
}
// From 0, the same, to 1, for every pixel.
export function difference(a, b) {
  const out = new Float32Array(a.w * a.h)
  for (let i = 0, k = 0; i < out.length; i++, k += 3) {
    const c = a.colour,
      d = b.colour
    const e = (Math.abs(c[k] - d[k]) + Math.hypot(c[k + 1] - d[k + 1], c[k + 2] - d[k + 2])) ** 0.7
    const near = 0.4 * most
    const colour = e < near ? (0.95 / near) * e : 0.95 + ((e - near) / (most - near)) * 0.05
    const feature = Math.max(Math.abs(a.edges[i] - b.edges[i]), Math.abs(a.points[i] - b.points[i]))
    out[i] = colour ** (1 - Math.sqrt(feature / Math.SQRT2))
  }
  return out
}

// The mean over every patch of `size` pixels, half a patch apart, worst first.
export function patches(map, w, h, size = 32) {
  const list = [],
    step = size / 2
  for (let y = 0; y + size <= h; y += step)
    for (let x = 0; x + size <= w; x += step) {
      let sum = 0
      for (let j = y; j < y + size; j++) for (let i = x; i < x + size; i++) sum += map[j * w + i]
      list.push({ x, y, size, value: sum / size ** 2 })
    }
  return list.sort((a, b) => b.value - a.value)
}
export const mean = (map) => {
  let sum = 0
  for (const v of map) sum += v
  return sum / map.length
}

// Lightness as displayed, 0 to 1, without what is finer than the eye resolves.
export function lightness(data, w, h) {
  const grey = new Float32Array(w * h)
  for (let i = 0; i < grey.length; i++)
    grey[i] = (0.2126 * data[4 * i] + 0.7152 * data[4 * i + 1] + 0.0722 * data[4 * i + 2]) / 255
  const k = [0.25, 0.5, 0.25]
  return pass(pass(grey, w, h, k, false), w, h, k, true)
}
// Flicker is change that the reference does not make. Of two frames in a row,
// take what each has wrong. A steady mistake cancels, a restless one remains.
export function flicker(now, before, trueNow, trueBefore) {
  return now.map((v, i) => Math.abs(v - trueNow[i] - (before[i] - trueBefore[i])))
}

/**
 * Share of dots that differ by more than `least` of 255 in one colour. `now` first gets the
 * brightness of `then`, as the page's eye takes a while to get used to the light.
 */
export function dotsOff(now, then, least = 28) {
  let a = 0,
    b = 0
  for (let k = 0; k < now.length; k += 4) {
    a += now[k] + now[k + 1] + now[k + 2]
    b += then[k] + then[k + 1] + then[k + 2]
  }
  const gain = a ? b / a : 1
  let off = 0
  for (let k = 0; k < now.length; k += 4)
    if (
      Math.abs(Math.min(255, now[k] * gain) - then[k]) > least ||
      Math.abs(Math.min(255, now[k + 1] * gain) - then[k + 1]) > least ||
      Math.abs(Math.min(255, now[k + 2] * gain) - then[k + 2]) > least
    )
      off++
  return off / (now.length / 4)
}
