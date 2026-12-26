// How finely each of the eight numbers is told.
const steps = [255, 63, 63, 1, 63, 63, 63, 63]
export type Cells = { light: Uint8Array<ArrayBuffer>; way: Uint8Array<ArrayBuffer> }
/** Cells as the card wants them, four bytes for the light and four for the way and
 * how much bluer it is from above. The file has them number by
 * number, each as its difference to the middle one of the three beside it that came before (`bytes_of` in
 * tools/light/air/air.py). */
export function readCells(file: Uint8Array, [w, h, d]: number[]): Cells {
  const size = w * h * d
  const light = new Uint8Array(4 * size),
    way = new Uint8Array(4 * size)
  const plane = w * h
  let from = 0
  for (let number = 0; number < 8; number++) {
    const to = number < 4 ? light : way
    const told = Uint8Array.from({ length: 256 }, (_, v) => Math.round((v * 255) / steps[number]))
    let at = number % 4
    for (let z = 0; z < d; z++)
      for (let y = 0; y < h; y++) {
        // The one before in this row, which starts from nothing.
        let a = 0
        for (let x = 0; x < w; x++, from++, at += 4) {
          const b = y ? file[from - w] : 0,
            c = z ? file[from - plane] : 0
          const low = a < b ? a : b,
            high = a < b ? b : a
          a = file[from] = file[from] + (c < low ? low : c > high ? high : c)
          a &= 255
          to[at] = told[a]
        }
      }
  }
  return { light, way }
}
