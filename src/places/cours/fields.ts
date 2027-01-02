// Repeating height fields drawn in code. Red is relative albedo, green the
// height used for shading, blue a slow mark of its own where one is given. Nothing here is traced from a photograph.
type Paint = (u: number, v: number) => [number, number, number?]
function paint(size: number, at: Paint) {
  const data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const [tone, height, mark = 0] = at(i / size, j / size)
      const k = 4 * (j * size + i)
      data[k] = 255 * Math.min(1, Math.max(0, tone))
      data[k + 1] = 255 * Math.min(1, Math.max(0, height))
      data[k + 2] = 255 * Math.min(1, Math.max(0, mark))
      data[k + 3] = 255
    }
  return data
}
// Periodic value noise.
const hash = (x: number, y: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise(u: number, v: number, nx: number, ny: number, salt = 0) {
  const x = u * nx,
    y = v * ny,
    i = Math.floor(x),
    j = Math.floor(y)
  const s = (t: number) => t * t * (3 - 2 * t)
  const fx = s(x - i),
    fy = s(y - j)
  // Asked millions of times. The next cell needs no division of its own.
  const left = ((i % nx) + nx) % nx,
    right = left + 1 === nx ? 0 : left + 1,
    row = ((j % ny) + ny) % ny,
    low = row + salt * 131,
    high = (row + 1 === ny ? 0 : row + 1) + salt * 131
  return (
    (hash(left, low) * (1 - fx) + hash(right, low) * fx) * (1 - fy) +
    (hash(left, high) * (1 - fx) + hash(right, high) * fx) * fy
  )
}
// Grain runs along u. One repeat covers 1.6 m by 0.4 m.
export const grain = () =>
  paint(512, (u, v) => {
    const wander = 0.035 * (noise(u, v, 3, 4, 1) - 0.5)
    const y = (((v + wander) % 1) + 1) % 1
    const ring = 0.5 + 0.5 * Math.sin(2 * Math.PI * (9 * y + 1.6 * noise(u, y, 2, 5, 2)))
    const fibre = noise(u, y, 14, 190, 3)
    const pore = Math.max(0, noise(u, y, 40, 240, 4) - 0.72) * 2.4
    const tone = 0.4 + 0.19 * ring + 0.22 * fibre - 0.3 * pore
    return [tone, 0.5 + 0.25 * fibre + 0.12 * ring - 0.6 * pore]
  })
// Split bamboo in a two-over-two twill. One repeat is four strips each way.
export const wicker = () =>
  paint(256, (u, v) => {
    const n = 8
    const i = Math.floor(u * n),
      j = Math.floor(v * n)
    const over = (i + j) % 4 < 2
    const across = over ? v * n - j : u * n - i
    const along = over ? u * n : v * n
    const edge = Math.min(1, 7 * Math.min(across, 1 - across))
    const crown = Math.sin(Math.PI * across)
    const fibre = noise(over ? u : v, over ? v : u, 12, 96, 5)
    const tone = (over ? 0.58 : 0.4) + 0.2 * fibre
    return [tone * (0.45 + 0.55 * edge) + 0.03 * Math.sin(along), edge * (0.35 + 0.6 * crown)]
  })
// Twilled wool, thick threads over a coarse warp. One repeat is 24 cm.
// Slow marks run with u, the way people walk on it.
export const druggetField = () =>
  paint(1024, (u, v) => {
    const n = 96
    const lean = (((u * n + v * n) % 1) + 1) % 1
    const rib = Math.sin(Math.PI * lean)
    const fuzz = noise(u, v, 256, 256, 7)
    const yarn = noise(u, v, 24, 96, 8)
    const mark = 0.6 * noise(u, v, 9, 9, 9) + 0.4 * noise(u, v, 23, 23, 10)
    return [
      0.42 + 0.2 * rib + 0.2 * (fuzz - 0.5) + 0.16 * (yarn - 0.5),
      0.3 + 0.4 * rib + 0.25 * fuzz,
      mark,
    ]
  })
// Lime mortar with gravel in it, thrown at the wall and left. One repeat is 90 cm. Clots
// of three sizes lie over one another, thick in some places and thin in others, and
// their edges are torn. Between them shows the sandy coat below.
export const pebbles = () =>
  paint(512, (u, v) => {
    const tear = 0.016 * (noise(u, v, 61, 61, 6) - 0.5) + 0.007 * (noise(u, v, 149, 149, 5) - 0.5)
    const rip = 0.016 * (noise(u, v, 61, 61, 7) - 0.5) + 0.007 * (noise(u, v, 149, 149, 4) - 0.5)
    const cover = noise(u, v, 7, 7, 11)
    let height = 0,
      tint = 0.5
    for (const [n, share, tall, salt] of clots) {
      const x = (u + tear) * n,
        y = (v + rip) * n
      const [i, j] = [Math.floor(x), Math.floor(y)]
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const p = ((i + a + n) % n) + salt,
            q = (j + b + n) % n
          if (hash(p, q + 300) > share * (0.5 + cover)) continue
          const r = 0.34 + 0.6 * hash(p, q + 700) ** 2
          const turn = 3.14 * hash(p, q + 400),
            [c, s] = [Math.cos(turn), Math.sin(turn)]
          const dx = x - i - a - hash(p, q + 500),
            dy = y - j - b - hash(p, q + 600)
          const d = Math.hypot(dx * c + dy * s, (dy * c - dx * s) * 1.5) / r
          if (d > 1) continue
          const h =
            tall * (1 - d ** 3) * (0.55 + 0.45 * hash(p, q + 800)) * (0.8 + 0.4 * (dx * s + dy * c))
          if (h > height) [height, tint] = [h, hash(p, q + 900)]
        }
    }
    const sand = noise(u, v, 210, 210, 8),
      crust = noise(u, v, 88, 88, 3)
    const relief = 0.14 + 0.6 * height + 0.13 * sand + 0.17 * crust
    return [
      0.27 + 0.22 * height + 0.2 * (tint - 0.5) + 0.16 * sand + 0.14 * crust + 0.14 * (cover - 0.5),
      relief,
    ]
  })
// Cells in one repeat, share of them that are filled, height, and the start of the dice.
const clots = [
  [23, 0.4, 1, 0],
  [47, 0.55, 0.62, 3000],
  [96, 0.6, 0.36, 7000],
] as const
// Mud render laid on by hand in short dabs, dragged sideways and left ragged
// (A45405 shows strokes of 3 to 8 cm). One repeat covers 1.7 m. Mean height
// .245, as the lime scan.
const clay = (u: number, v: number) => {
  const a = u + 0.02 * (noise(u, v, 11, 11, 7) - 0.5) + 0.006 * (noise(u, v, 90, 90, 6) - 0.5),
    b = v + 0.02 * (noise(u, v, 9, 12, 8) - 0.5) + 0.006 * (noise(u, v, 90, 90, 5) - 0.5)
  let height = 0
  for (const [nx, ny, share, tall, salt] of dabs) {
    const x = a * nx,
      y = b * ny,
      i = Math.floor(x),
      j = Math.floor(y)
    for (let q = -1; q <= 1; q++)
      for (let p = -1; p <= 1; p++) {
        const c = ((i + p + nx) % nx) + salt,
          r = (j + q + ny) % ny
        if (hash(c, r + 300) > share) continue
        const lean = 0.7 * (hash(c, r + 400) - 0.5),
          size = 0.55 + 0.4 * hash(c, r + 700)
        const dx = x - i - p - hash(c, r + 500),
          dy = y - j - q - hash(c, r + 600) + lean * dx
        const d = Math.hypot(dx, dy) / size
        if (d < 1)
          height = Math.max(
            height,
            tall * (1 - d ** 2.4) * (0.6 + 0.4 * hash(c, r + 800)) * (0.85 + 0.5 * dy),
          )
      }
  }
  const swell = noise(a + 1, b + 1, 13, 15, 9),
    crust = noise(u, v, 88, 104, 12),
    grit = noise(u, v, 230, 230, 11)
  return 0.12 + 0.18 * swell + 0.42 * height + 0.14 * crust + 0.12 * grit
}
// The first number is the tone: every dab is pale on the side that looks up to the sky and dark
// beneath, which draws the wall in the shade as well (A45405). The second is the relief.
export const daub = () =>
  paint(1024, (u, v) => {
    const h = clay(u, v),
      up = h - clay(u, (v + 0.013) % 1)
    return [0.245 + 0.3 * (h - 0.53) + 0.55 * up, 0.245 + 0.85 * (h - 0.53)]
  })
// Cells across and up in one repeat, share that is filled, height, start of the dice.
const dabs = [
  [29, 36, 0.6, 1, 0],
  [55, 66, 0.7, 0.75, 3000],
  [109, 124, 0.65, 0.5, 7000],
] as const
// Smooth lime coat laid on with a steel float: wide shallow swells, the faint
// edges of its strokes, and a few pinholes. One repeat covers 2.6 m.
export const floated = () =>
  paint(1024, (u, v) => {
    const a = u + 0.04 * (noise(u, v, 5, 5, 21) - 0.5),
      b = v + 0.04 * (noise(u, v, 5, 5, 22) - 0.5)
    const swell = noise(a + 1, b + 1, 7, 8, 23) * 0.6 + noise(a + 1, b + 1, 17, 15, 24) * 0.4
    const edge = (nx: number, ny: number, salt: number) =>
      Math.max(0, 1 - 9 * Math.abs(noise(a + 1, b + 1, nx, ny, salt) - 0.5))
    const stroke = edge(9, 23, 25) * noise(u, v, 11, 11, 26)
    const pit = Math.max(0, noise(u, v, 210, 210, 27) - 0.93) * 6
    const h =
      0.7 * (swell - 0.5) +
      0.09 * stroke +
      0.05 * noise(u, v, 180, 180, 28) +
      0.035 * noise(u, v, 61, 97, 29) -
      0.2 * pit
    return [0.5 + h, 0.245 + 0.2 * h]
  })
