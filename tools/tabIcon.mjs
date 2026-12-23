// node tools/tabIcon.mjs • the tab and home screen icons, in public/icons
//
// The year in the typeface of the name at the top left of the page, 19 above 25, as
// Simon asked (2026-12-23): black on a transparent background. The digits are the font's own outlines, drawn by the browser.
// All are equally high, in two even columns.
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import sharp from 'sharp'

const font =
  'node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2'
const out = process.argv[2] ?? 'public/icons'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const icons = await page.evaluate(
  async ({ data, looks }) => {
    const face = new FontFace('Year', `url(data:font/woff2;base64,${data})`, { weight: '300 700' })
    document.fonts.add(await face.load())
    return looks.map(({ size, paper, margin, gap, column, bold = 0 }) => {
      // Drawn large first: small text would snap to whole pixels, each digit differently.
      const side = size * Math.ceil(1024 / size)
      const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side })
      // In the page, so that the style sheet's choice of figures applies.
      canvas.style.fontVariantNumeric = 'lining-nums'
      document.body.append(canvas)
      const c = canvas.getContext('2d')
      if (paper) {
        c.fillStyle = paper
        c.fillRect(0, 0, side, side)
      }
      c.fillStyle = c.strokeStyle = '#000'
      c.font = '700 1000px Year'
      const box = (d) => {
        const m = c.measureText(d)
        return {
          left: -m.actualBoundingBoxLeft,
          top: -m.actualBoundingBoxAscent,
          w: m.actualBoundingBoxRight + m.actualBoundingBoxLeft,
          h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
        }
      }
      const high = (side * (1 - 2 * margin - gap)) / 2
      ;[...'1925'].forEach((d, i) => {
        const b = box(d),
          scale = high / b.h
        const x = side * (i % 2 ? 1 - column : column),
          y = side * margin + (i > 1 ? high + side * gap : 0)
        c.setTransform(scale, 0, 0, scale, x - (b.left + b.w / 2) * scale, y - b.top * scale)
        c.fillText(d, 0, 0)
        c.lineWidth = (bold * side) / size / scale
        if (bold) c.strokeText(d, 0, 0)
      })
      return { size, url: canvas.toDataURL('image/png') }
    })
  },
  {
    data: readFileSync(font).toString('base64'),
    looks: [16, 32, 48, 180, 192, 512].map((size) => ({
      size,
      // At 16 px a hair of extra weight keeps the thin strokes.
      ...(size < 32
        ? { margin: 1 / 64, gap: 3 / 32, column: 0.27, bold: 0.45 }
        : { margin: 1 / 64, gap: 1 / 16, column: 0.27 }),
      // An iPhone puts black behind a transparent icon, which would hide black digits.
      // It also rounds the corners off.
      ...(size === 180 && { paper: '#f4efe6', margin: 0.16, gap: 0.07, column: 0.32 }),
    })),
  },
)
await browser.close()
for (const { size, url } of icons)
  await sharp(Buffer.from(url.split(',')[1], 'base64'))
    .resize(size, size)
    .png()
    .toFile(`${out}/${size}.png`)
