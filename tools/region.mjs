// Score one landmark across fixed or survey PNG pairs. Coordinates refer
// to the original negative, with the same crop on both unwarped panels.
// node tools/region.mjs 2560x1900 350,1150,320,250 old/A45593S.png new/A45593S.png
import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { outlines } from '../src/archive/scoring/edges.ts'
import { lightPattern } from '../src/archive/scoring/light.ts'

const [, , size, rect, ...files] = process.argv
const [w, h] = size?.split('x').map(Number) ?? []
const [x, y, width, height] = rect?.split(',').map(Number) ?? []
if (
  !files.length ||
  ![w, h, x, y, width, height].every(Number.isSafeInteger) ||
  Math.min(width, height) < 1 ||
  Math.min(x, y) < 0 ||
  x + width > w ||
  y + height > h
)
  throw Error('Use native WxH, x,y,width,height and one or more fixed or survey PNG pairs')

let reference
const rows = files.map((file) => {
  const im = PNG.sync.read(readFileSync(file))
  const panel = (im.width - 12) / 2,
    scale = panel / w
  if (!Number.isInteger(panel) || Math.round(h * scale) !== im.height - 25)
    throw Error('Unexpected fixed panel size in ' + file)
  const [left, top, right, bottom] = [x, y, x + width, y + height].map((n) => Math.round(n * scale))
  const W = right - left,
    H = bottom - top
  if (Math.min(W, H) < 32)
    throw Error('Region below 32 pixels on the captured panel. Use a larger region or a detail render.')
  const [scan, sim] = [0, panel + 12].map((offset) => {
    const values = Buffer.alloc(W * H)
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const k = 4 * ((top + 25 + j) * im.width + left + offset + i)
        values[j * W + i] = Math.round(
          0.299 * im.data[k] + 0.587 * im.data[k + 1] + 0.114 * im.data[k + 2],
        )
      }
    return values
  })
  if (reference && !scan.equals(reference)) throw Error('Different reference pixels in ' + file)
  reference = scan
  const { precision, recall, corrected } = outlines(scan, sim, W, H, 2)
  const light = lightPattern(scan, sim, W, H, Math.min(6, Math.floor(Math.min(W, H) / 8)))
  return { file, W, H, precision, recall, corrected, contrast: light.ratio, agreement: light.agreement }
})
console.table(rows)
