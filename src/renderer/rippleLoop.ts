// Waves of a basin into which many drops fall, worked out ahead as a loop that has no seam.
//
// Each wavelength runs at the speed that weight and surface tension give it, so drops send out
// true rings, fine ones first, that cross and pass through each other. The water is a sum of
// such waves. Each is kept as two turning arrows that fade, and every drop gives all of them a
// push. After one round the arrows hold what would remain of all rounds before, which closes
// the loop.

export type Drop = { x: number; z: number; at: number; hits: number }
export type Loop = {
  // Dots along a side, a power of two, and the side in metres. It repeats on every side.
  size: number
  wide: number
  frames: number
  seconds: number
  // How wide a drop pushes the water in, in metres, and how fast waves die, per second.
  dent: number
  fade: number
  // Mean steepness of the water, taken along one direction.
  steep: number
  drops: Drop[]
  // What is left of all waves after the rims have thrown them back many times: a soft chop
  // from every side, of so much steepness and of waves this long, in metres.
  chop?: { steep: number; from: number; to: number }
}

// Slopes along x and z of every frame, one after the other. 1 is the slope 1:1 (45 degrees).
export function rippleLoop(o: Loop) {
  const n = o.size,
    all = n * n,
    step = o.seconds / o.frames
  const wave = Float64Array.from(
    { length: n },
    (_, i) => ((i < n / 2 ? i : i - n) * 2 * Math.PI) / o.wide,
  )
  const turnRe = new Float32Array(all),
    turnIm = new Float32Array(all),
    closeRe = new Float32Array(all),
    closeIm = new Float32Array(all),
    push = new Float32Array(all)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = Math.hypot(wave[i], wave[j]),
        pace = Math.sqrt(9.81 * k + 7.3e-5 * k ** 3),
        fade = o.fade * (0.6 + 2e-5 * k * k),
        q = j * n + i,
        soft = Math.exp(-fade * step),
        rest = Math.exp(-fade * o.seconds)
      turnRe[q] = soft * Math.cos(pace * step)
      turnIm[q] = soft * Math.sin(pace * step)
      // One over what a whole round leaves out.
      const re = 1 - rest * Math.cos(pace * o.seconds),
        im = -rest * Math.sin(pace * o.seconds)
      closeRe[q] = re / (re * re + im * im)
      closeIm[q] = -im / (re * re + im * im)
      push[q] = i === n / 2 || j === n / 2 || !k ? 0 : Math.exp((-k * k * o.dent * o.dent) / 2)
    }
  // Arrows that turn one way (a) and the other (b).
  const a = [new Float32Array(all), new Float32Array(all)],
    b = [new Float32Array(all), new Float32Array(all)]
  const falls: Drop[][] = Array.from({ length: o.frames }, () => [])
  for (const drop of o.drops) falls[Math.floor((drop.at / o.seconds) * o.frames) % o.frames].push(drop)
  const alongRe = new Float32Array(n),
    alongIm = new Float32Array(n),
    finest = 3.8 / o.dent
  const go = (frame: number) => {
    const [ar, ai] = a,
      [br, bi] = b
    for (let q = 0; q < all; q++) {
      const c = turnRe[q],
        s = turnIm[q],
        x = ar[q],
        y = br[q]
      ar[q] = x * c - ai[q] * s
      ai[q] = x * s + ai[q] * c
      br[q] = y * c + bi[q] * s
      bi[q] = bi[q] * c - y * s
    }
    for (const { x, z, hits } of falls[frame]) {
      for (let i = 0; i < n; i++) {
        alongRe[i] = Math.cos(wave[i] * x)
        alongIm[i] = -Math.sin(wave[i] * x)
      }
      for (let j = 0; j < n; j++) {
        // Waves much finer than the dent get nothing.
        if (Math.abs(wave[j]) > finest) continue
        const cz = Math.cos(wave[j] * z) * hits,
          sz = -Math.sin(wave[j] * z) * hits
        for (let i = 0, q = j * n; i < n; i++, q++) {
          const p = push[q],
            cx = alongRe[i],
            sx = alongIm[i],
            re = p * (cx * cz - sx * sz),
            im = p * (cx * sz + sx * cz)
          ar[q] += re
          ai[q] += im
          br[q] += re
          bi[q] += im
        }
      }
    }
  }
  for (let f = 0; f < o.frames; f++) go(f)
  for (let q = 0; q < all; q++) {
    const c = closeRe[q],
      s = closeIm[q],
      x = a[0][q],
      y = b[0][q]
    a[0][q] = x * c - a[1][q] * s
    a[1][q] = x * s + a[1][q] * c
    b[0][q] = y * c + b[1][q] * s
    b[1][q] = b[1][q] * c - y * s
  }
  const out = new Float32Array(all * 2 * o.frames),
    re = new Float32Array(all),
    im = new Float32Array(all),
    back = backwards(n)
  let sum = 0
  for (let f = 0; f < o.frames; f++) {
    go(f)
    for (let j = 0, q = 0; j < n; j++)
      for (let i = 0; i < n; i++, q++) {
        // Height is (a - b) / 2i. Its slope along x goes into the real part and along z into
        // the other, so one way back brings both.
        const hr = (a[1][q] - b[1][q]) / 2,
          hi = (b[0][q] - a[0][q]) / 2
        re[q] = -wave[j] * hr - wave[i] * hi
        im[q] = wave[i] * hr - wave[j] * hi
      }
    back(re, im)
    for (let q = 0, t = f * all * 2; q < all; q++, t += 2) {
      out[t] = re[q]
      out[t + 1] = im[q]
      sum += re[q] * re[q]
    }
  }
  const scale = o.steep / Math.sqrt(sum / (all * o.frames))
  for (let q = 0; q < out.length; q++) out[q] *= scale
  if (o.chop) addChop(o, out, wave, back)
  return out
}

function addChop(o: Loop, out: Float32Array, wave: Float64Array, back: Turn) {
  const { steep, from, to } = o.chop!,
    n = o.size,
    all = n * n
  const some: { q: number; i: number; j: number; much: number; turns: number; own: number }[] = []
  let whole = 0
  for (let j = 0, q = 0; j < n; j++)
    for (let i = 0; i < n; i++, q++) {
      const k = Math.hypot(wave[i], wave[j]),
        size = (2 * Math.PI) / k
      if (!(size > from && size < to)) continue
      // Shorter waves are lower. Each turns a whole number of times in one round.
      const v = Math.sin(q * 127.1 + 311.7) * 43758.5453,
        w = Math.sin(q * 269.5 + 183.3) * 43758.5453,
        much = Math.sqrt(-2 * Math.log(1 - (w - Math.floor(w)) * 0.999)) * k ** -2
      some.push({
        q,
        i,
        j,
        much,
        turns: Math.round((Math.sqrt(9.81 * k + 7.3e-5 * k ** 3) * o.seconds) / (2 * Math.PI)),
        own: 2 * Math.PI * v,
      })
      whole += (much * k) ** 2 / 2
    }
  const scale = steep / Math.sqrt(whole)
  const re = new Float32Array(all),
    im = new Float32Array(all)
  for (let f = 0; f < o.frames; f++) {
    re.fill(0)
    im.fill(0)
    for (const { q, i, j, much, turns, own } of some) {
      // A wave that runs along (i, j), and the slopes it gives: x in the real part, z beside it.
      const at = own - (2 * Math.PI * turns * f) / o.frames,
        c = (scale * much * Math.cos(at)) / 2,
        s = (scale * much * Math.sin(at)) / 2,
        back_ = ((n - j) % n) * n + ((n - i) % n)
      re[q] += -wave[j] * c - wave[i] * s
      im[q] += wave[i] * c - wave[j] * s
      re[back_] += wave[j] * c - wave[i] * s
      im[back_] += -wave[i] * c - wave[j] * s
    }
    back(re, im)
    for (let q = 0, t = f * all * 2; q < all; q++, t += 2) {
      out[t] += re[q]
      out[t + 1] += im[q]
    }
  }
}

type Turn = (re: Float32Array, im: Float32Array) => void
// From waves back to places, in two directions, in place (radix 2).
function backwards(n: number): Turn {
  const cos = Float32Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n)),
    sin = Float32Array.from({ length: n / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / n)),
    bits = Math.log2(n)
  const swap = Uint32Array.from({ length: n }, (_, i) => {
    let r = 0
    for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b)
    return r
  })
  const line = (re: Float32Array, im: Float32Array, from: number, by: number) => {
    for (let i = 0; i < n; i++) {
      const j = swap[i]
      if (j <= i) continue
      const p = from + i * by,
        q = from + j * by,
        r = re[p],
        m = im[p]
      re[p] = re[q]
      im[p] = im[q]
      re[q] = r
      im[q] = m
    }
    for (let half = 1; half < n; half *= 2)
      for (let start = 0, jump = n / 2 / half; start < n; start += 2 * half)
        for (let i = 0; i < half; i++) {
          const c = cos[i * jump],
            s = sin[i * jump],
            p = from + (start + i) * by,
            q = p + half * by,
            r = re[q] * c - im[q] * s,
            m = re[q] * s + im[q] * c
          re[q] = re[p] - r
          im[q] = im[p] - m
          re[p] += r
          im[p] += m
        }
  }
  return (re, im) => {
    for (let j = 0; j < n; j++) line(re, im, j * n, 1)
    for (let i = 0; i < n; i++) line(re, im, i, n)
  }
}
