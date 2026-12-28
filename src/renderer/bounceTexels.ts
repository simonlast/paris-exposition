/** A run of slices, from one up to another. */
export type Run = [from: number, to: number]
/**
 * How the volume of bounced light lies in its file: points in a line, lines in a slice, and how
 * many slices the whole has. With `runs` the file holds only those slices, as steps from one
 * number to the next. `room` leaves place for all others. Behind them may lie some that come
 * later in full, with every second point only in all three ways (`soft`).
 */
export type Volume = {
  nx: number
  ny: number
  slices: number
  runs?: Run[]
  room?: boolean
  soft?: Run[]
}
export const slicesOf = (runs: Run[]) => runs.reduce((sum, [from, to]) => sum + to - from, 0)

const half = (n: number) => Math.ceil(n / 2)
/** How many numbers of each kind a softened run has. */
const softly = (nx: number, ny: number, [from, to]: Run) => half(nx) * half(ny) * half(to - from)
/** A block with every second point, and those between them as the mean of their neighbours. */
export function softened(few: Uint8Array, nx: number, ny: number, nz: number) {
  const all = new Uint8Array(nx * ny * nz)
  const [hx, hy] = [half(nx), half(ny)]
  for (let z = 0; z < nz; z += 2)
    for (let y = 0; y < ny; y += 2)
      for (let x = 0; x < nx; x += 2)
        all[(z * ny + y) * nx + x] = few[((z / 2) * hy + y / 2) * hx + x / 2]
  // Fills every second one of `n` along one way. The last one has a neighbour on one side only.
  const fill = (n: number, one: number, starts: (each: (at: number) => void) => void) => {
    for (let i = 1; i < n; i += 2)
      starts((at) => {
        const here = at + i * one
        all[here] = i + 1 < n ? (all[here - one] + all[here + one] + 1) >> 1 : all[here - one]
      })
  }
  fill(nx, 1, (each) => {
    for (let z = 0; z < nz; z += 2) for (let y = 0; y < ny; y += 2) each((z * ny + y) * nx)
  })
  fill(ny, nx, (each) => {
    for (let z = 0; z < nz; z += 2) for (let x = 0; x < nx; x++) each(z * ny * nx + x)
  })
  fill(nz, nx * ny, (each) => {
    for (let at = 0; at < nx * ny; at++) each(at)
  })
  return all
}

/** Interleaves the compressed byte planes. */
export function bounceTexels(
  planes: Uint8Array,
  { nx, ny, slices, runs, room, soft = [] }: Volume,
): Uint8Array<ArrayBuffer> {
  if (soft.length) {
    const sharp = 10 * nx * ny * slicesOf(runs!)
    const all = bounceTexels(planes.subarray(0, sharp), { nx, ny, slices, runs, room: true })
    let at = sharp
    for (const run of soft) {
      const few = softly(nx, ny, run),
        deep = run[1] - run[0]
      const full = new Uint8Array(10 * nx * ny * deep)
      for (let plane = 0; plane < 10; plane++) {
        const some = planes.subarray(at, (at += few))
        for (let i = 1; i < few; i++) some[i] += some[i - 1]
        full.set(softened(some, nx, ny, deep), plane * nx * ny * deep)
      }
      all.set(bounceTexels(full, { nx, ny, slices: deep }), run[0] * 12 * nx * ny)
    }
    if (at !== planes.length) throw Error('Invalid bounced light volume')
    return all
  }
  const lines = ny * (runs ? slicesOf(runs) : slices)
  const count = nx * lines
  if (planes.length !== count * 10) throw Error('Invalid bounced light volume')
  if (runs)
    for (let plane = 0; plane < 10; plane++)
      for (let i = plane * count + 1; i < (plane + 1) * count; i++) planes[i] += planes[i - 1]
  // The three parts lie side by side in x, so that a finish spends one picture on them and
  // not three. The last two use three channels. RGBA avoids the driver expanding them
  // during upload.
  const row = nx * 3
  const texels = new Uint8Array(row * lines * 4)
  // Four bytes in one go take less than half the time.
  const whole = new Uint32Array(texels.buffer)
  for (const [k, first] of [0, 4, 7].entries()) {
    const [r, g, b, a] = [0, 1, 2, 3].map((c) =>
      planes.subarray((first + c) * count, (first + c + 1) * count),
    )
    for (let line = 0; line < lines; line++) {
      const from = line * nx,
        to = line * row + k * nx
      for (let i = 0; i < nx; i++)
        whole[to + i] =
          r[from + i] | (g[from + i] << 8) | (b[from + i] << 16) | ((k ? 255 : a[from + i]) << 24)
    }
  }
  if (!runs || !room) return texels
  const all = new Uint8Array(row * ny * slices * 4)
  const layer = row * ny * 4
  let at = 0
  for (const [from, to] of runs) {
    all.set(texels.subarray(at, (at += (to - from) * layer)), from * layer)
  }
  return all
}
