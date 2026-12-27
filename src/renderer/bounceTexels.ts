/** A run of slices, from one up to another. */
export type Run = [from: number, to: number]
/**
 * How the volume of bounced light lies in its file: points in a line, lines in a slice, and how
 * many slices the whole has. With `runs` the file holds only those slices, as steps from one
 * number to the next. `room` leaves place for all others.
 */
export type Volume = { nx: number; ny: number; slices: number; runs?: Run[]; room?: boolean }
export const slicesOf = (runs: Run[]) => runs.reduce((sum, [from, to]) => sum + to - from, 0)

/** Interleaves the compressed byte planes. */
export function bounceTexels(planes: Uint8Array, { nx, ny, slices, runs, room }: Volume) {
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
