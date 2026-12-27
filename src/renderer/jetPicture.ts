import * as T from 'three'

// The water of a jet as a picture, painted once: single drops, each drawn out as long as a film
// would see it, and crowns that leap up where drops land.
//
// Across the picture runs the time at which water left the pipe. A drop keeps that time for as
// long as it flies, so it keeps its place in the picture, and a jet is this picture slid along
// its arc. Far away the smaller copies of the picture hold the right mean, so nothing flickers.
//
// Red is how much a dot hides, blue the light that comes through it, green the sun in it. Blue
// and green are for the whole dot, so their means are right too.
export const long = 2048,
  tall = 1024,
  // Seconds of water that one round of the picture holds.
  lasts = 2.56,
  // Rows: the jet itself, the drops that stray from it, and two rows of crowns.
  heart = 512,
  stray = 256,
  cell = 128

function dice(seed: number) {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function jetPicture() {
  const roll = dice(1925)
  const bell = () => (roll() + roll() + roll() + roll() - 2) / 1.16
  const dots = new Float32Array(long * tall * 3)
  // Lays water over what is there.
  const lay = (x: number, y: number, hides: number, light: number, sun: number) => {
    if (hides <= 0) return
    const q = (y * long + ((x + long) % long)) * 3,
      left = 1 - hides
    dots[q] = dots[q] * left + hides
    dots[q + 1] = dots[q + 1] * left + sun * hides
    dots[q + 2] = dots[q + 2] * left + light * hides
  }
  // One drop: a rod of glass. The sky stands upside down in it, so its rims are dark on one
  // side and bright on the other.
  const drop = (u: number, v: number, thick: number, run: number) => {
    const light = 0.35 + 0.5 * roll(),
      glint = roll() < 0.2 ? 0.4 + 0.6 * roll() : 0,
      from = roll() * 0.5,
      side = roll() < 0.5 ? -1 : 1
    const reach = Math.ceil(run / 2 + 1)
    for (let i = -reach; i <= reach; i++)
      for (let j = Math.ceil(v - thick); j <= v + thick; j++) {
        const x = (j - v) / thick,
          along = i / (run / 2 + 1),
          rim = Math.abs(x)
        if (rim >= 1) continue
        const hides =
          ease(1, 0.72, rim) * ease(1, 0.35, Math.hypot(along, 0.45 * rim)) * (0.55 + 0.45 * rim)
        const shine = light * (0.65 + 0.75 * Math.exp(-30 * (x * side - 0.45) ** 2))
        const spark =
          glint * Math.exp(-40 * (x + 0.25 * side) ** 2) * ease(from - 0.1, from, (along + 1) / 2)
        lay(Math.round(u) + i, j, hides, shine, spark)
      }
  }
  // The jet swells and thins, and wanders a little from side to side.
  const waves = Array.from({ length: 9 }, () => ({
    turns: 3 + Math.floor(roll() * 60),
    own: roll() * 6.283,
  }))
  const swell = (u: number, first: number) => {
    let s = 0
    for (let i = first; i < first + 4; i++)
      s += Math.sin((u / long) * 6.283 * waves[i].turns + waves[i].own)
    return s / 4
  }
  for (let i = 0; i < 1500;) {
    const u = roll() * long
    if (roll() > 0.55 + 0.8 * swell(u, 0)) continue
    i++
    const v = 0.1 * swell(u, 4) + 0.3 * bell()
    if (Math.abs(v) > 0.9) continue
    const size = 2.2 + 5.5 * roll() ** 2.2
    drop(u, heart / 2 + (v * heart) / 2, size, 5 + 4 * roll())
  }
  for (let i = 0; i < 620; i++) {
    const v = 0.36 * bell()
    if (Math.abs(v) > 0.88) continue
    drop(roll() * long, heart + stray / 2 + (v * stray) / 2, 1.1 + 1.3 * roll() ** 2, 5 + 4 * roll())
  }
  // Crowns, four ages of each. A ring of water rises, tears into fingers and lets go of drops.
  for (let k = 0; k < 32; k++) {
    const left = (k % 16) * cell,
      top = heart + stray + Math.floor(k / 16) * cell,
      age = (k % 4) / 3,
      own = dice(77 + Math.floor(k / 4) * 13)
    const thick = new Float32Array(cell * cell)
    const blob = (x: number, y: number, a: number, b: number, much: number) => {
      for (let j = Math.max(0, Math.floor(y - 3 * b)); j < Math.min(cell, y + 3 * b); j++)
        for (let i = Math.max(0, Math.floor(x - 3 * a)); i < Math.min(cell, x + 3 * a); i++)
          thick[j * cell + i] += much * Math.exp(-(((i - x) / a) ** 2) - ((j - y) / b) ** 2)
    }
    const fingers = 5 + Math.floor(own() * 5)
    for (let f = 0; f < fingers; f++) {
      const out = own() * 2 - 1,
        high =
          (28 + 62 * own() * (1 - 0.6 * Math.abs(out))) * (0.55 + 0.6 * age) * (1 - 0.45 * age ** 3),
        lean = out * (12 + 16 * age) + 6 * (own() - 0.5),
        foot = out * 17,
        wide = (2.4 + 3 * own()) * (1 - 0.35 * age)
      for (let s = 0; s <= 24; s++) {
        const t = s / 24
        blob(
          64 + foot + lean * t * t,
          6 + high * t,
          wide * (1.7 - t),
          4,
          0.42 * (1 - 0.5 * t) * (1 - age * 0.55 * t),
        )
      }
      // The bead at its tip, and drops that have left it.
      blob(64 + foot + lean, 8 + high, 3 * (0.6 + own()), 3 * (0.7 + own()), 1.2)
      for (let d = 0; d < 1 + 4 * age; d++) {
        const go = 0.3 + own() * age
        blob(
          64 + foot + lean * (1 + go) + 26 * (own() - 0.5) * age,
          Math.min(116, 10 + high * (1 + go * 0.8)),
          1.2 + 1.3 * own(),
          1.4 + 1.8 * own(),
          1.1,
        )
      }
    }
    for (let i = 0; i < 26; i++)
      blob(64 + 34 * bell(), 3 + 9 * own() ** 2, 2 + 4 * own(), 1.5 + 2.5 * own(), 0.4)
    for (let q = 0; q < cell * cell; q++) thick[q] = 1.6 * (1 - Math.exp(-thick[q] / 1.6))
    for (let j = 1; j < cell - 1; j++)
      for (let i = 1; i < cell - 1; i++) {
        const q = j * cell + i,
          t = thick[q]
        if (t < 0.1) continue
        // The way the water faces bends what is seen through it: bands of sky and dark ground.
        const nx = thick[q + 1] - thick[q - 1],
          ny = thick[q + cell] - thick[q - cell],
          steep = Math.min(1, 3.2 * Math.hypot(nx, ny))
        const bend =
          Math.sin(nx * 6 - ny * 2.5 + t * 2.5 + 1.2 * Math.sin(i * 0.13 + j * 0.05 + k)) * 0.5 + 0.5
        const sun = Math.max(0, Math.sin(nx * 6 - ny * 5 + t * 2 + 0.09 * j + k)) ** 9
        lay(
          left + i,
          top + j,
          ease(0.12, 0.42, t) * (0.28 + 0.62 * steep),
          0.2 + 0.75 * bend * bend,
          sun * ease(0.15, 0.6, steep),
        )
      }
  }
  const bytes = new Uint8Array(long * tall * 4)
  for (let q = 0; q < long * tall; q++) {
    for (let c = 0; c < 3; c++) bytes[q * 4 + c] = 255 * Math.min(1, dots[q * 3 + c]) + 0.5
    bytes[q * 4 + 3] = 255
  }
  const picture = new T.DataTexture(bytes, long, tall)
  picture.name = 'water of jets'
  picture.wrapS = T.RepeatWrapping
  picture.magFilter = T.LinearFilter
  picture.minFilter = T.LinearMipmapLinearFilter
  picture.anisotropy = 4
  picture.generateMipmaps = true
  picture.needsUpdate = true
  return picture
}
