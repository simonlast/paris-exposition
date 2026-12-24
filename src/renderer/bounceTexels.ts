/** How the volume of bounced light lies in its file: points in a line, and how many lines. */
export type Volume = { nx: number; lines: number }

/** Interleaves the compressed byte planes. */
export function bounceTexels(planes: Uint8Array, { nx, lines }: Volume) {
  const count = nx * lines
  if (planes.length !== count * 10) throw Error('Invalid bounced light volume')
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
  return texels
}
