// Run after node tools/compare.mjs. Read the exact plate pairs captured from the app,
// keeping the archive order and both image rectangles from the same run.
import { chromium } from 'playwright'
import { existsSync, readFileSync } from 'node:fs'
import { matches } from '../src/archive/matches.ts'
import photos from '../public/data/images.json' with { type: 'json' }

const dir = process.env.COMPARE_DIR || '.test/comparisons'
const base64 = (file) => readFileSync(file, 'base64')
const stations = matches.map(({ id, name, aspect }) => {
  const file = dir + '/' + id + '.jpg'
  if (!existsSync(file)) throw Error('Missing ' + file + '. Run node tools/compare.mjs first.')
  const { date } = photos.find((p) => p.id === id)
  return { id, name, date, aspect, src: 'data:image/jpeg;base64,' + base64(file) }
})
const font = (name) =>
  base64('node_modules/@fontsource-variable/' + name + '/files/' + name + '-latin-wght-normal.woff2')
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 1536, height: 162 + Math.ceil(stations.length / 2) * 322 },
  })
  await page.setContent(`<!doctype html><style>
  @font-face{font-family:Display;src:url(data:font/woff2;base64,${font('cormorant-garamond')});font-weight:300 700}
  @font-face{font-family:Sans;src:url(data:font/woff2;base64,${font('dm-sans')});font-weight:100 900}
  body{margin:0}canvas{display:block}
  </style><canvas></canvas>`)
  await page.evaluate(async (stations) => {
    const canvas = document.querySelector('canvas')
    canvas.width = innerWidth
    canvas.height = innerHeight
    const pen = canvas.getContext('2d')
    pen.imageSmoothingQuality = 'high'
    await Promise.all([document.fonts.load('600 50px Display'), document.fonts.load('500 16px Sans')])
    const ink = '#162f31',
      ivory = '#f6f1e6',
      gold = '#efd397'
    function rect(x, y, w, h, fill) {
      pen.fillStyle = fill
      pen.fillRect(x, y, w, h)
    }
    function label(text, x, y, font, fill = ink, align = 'left') {
      pen.font = font
      pen.fillStyle = fill
      pen.textAlign = align
      pen.fillText(text, x, y)
    }
    rect(0, 0, canvas.width, canvas.height, ivory)
    rect(0, 0, canvas.width, 94, ink)
    label('Paris 1925', 32, 63, '600 50px Display', ivory)
    label('Pont Alexandre III and adjoining pavilions', 279, 58, '500 23px Sans', ivory)
    label(stations.length + ' matched views', 1504, 57, '600 19px Sans', gold, 'right')
    for (const x of [32, 784]) {
      label('Archive photograph', x, 129, '600 17px Sans')
      label('Reconstruction', x + 364, 129, '600 17px Sans')
      rect(x, 141, 720, 1, '#bbaf96')
    }
    for (const [i, m] of stations.entries()) {
      const pair = new Image()
      pair.src = m.src
      await pair.decode()
      // compare.mjs captures two equal panes with a 12 px gap and 25 px caption.
      const w = (pair.width - 12) / 2,
        h = pair.height - 25
      if (Math.abs(w / h - m.aspect) > 0.004) throw Error('Unexpected comparison dimensions for ' + m.id)
      const x = 32 + (i % 2) * 752,
        y = 142 + Math.floor(i / 2) * 322
      label(String(i + 1).padStart(2, '0'), x, y + 32, '600 16px Sans', '#8b6937')
      label(m.name, x + 34, y + 33, '600 21px Sans')
      label(m.date + '   ·   ' + m.id, x + 720, y + 32, '500 15px Sans', '#495957', 'right')
      const scale = Math.min(356 / w, 264 / h)
      const width = Math.round(w * scale),
        height = Math.round(h * scale)
      for (const side of [0, 1]) {
        const left = x + side * 364
        rect(left, y + 46, 356, 264, ink)
        pen.drawImage(
          pair,
          side * (w + 12),
          25,
          w,
          h,
          left + Math.round((356 - width) / 2),
          y + 46 + Math.round((264 - height) / 2),
          width,
          height,
        )
      }
    }
  }, stations)
  const path = dir + '/survey.jpg'
  await page.screenshot({ path, quality: 96 })
  console.log(path, stations.length, 'matched views')
} finally {
  await browser.close()
}
