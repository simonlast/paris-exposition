/** How many points a volume of light has, in a line, in lines and in slices. */
export type Volume = [nx: number, ny: number, nz: number]

/** Puts together what `thinned` in tools/packedFiles.mjs has taken apart. */
export function bounceTexels(planes: Uint8Array, [nx, ny, nz]: Volume): Uint8Array<ArrayBuffer> {
  const lines = ny * nz,
    count = nx * lines
  if (planes.length !== count * 10) throw Error('Invalid bounced light volume')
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
  return texels
}
