import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const folder = process.argv[2] || '.test/passage'
const file = folder + '/Pont-Alexandre-III-Section.html'
const url = (path) =>
  'data:image/' +
  (path.endsWith('.png') ? 'png' : 'jpeg') +
  ';base64,' +
  readFileSync(path).toString('base64')
const views = [
  {
    name: 'Rol · April 1925',
    title: 'The southwest passage',
    text: 'Follow the eleven horizontal joints as they turn into the arch. The measured corner aligns closely. The base and the small support inside the opening still need work.',
    photo: url('public/photos/full/751.jpg'),
    crop: [6520, 2960, 1950, 2040],
    img: url(folder + '/rol.png'),
  },
  {
    name: 'Léon · May 1925',
    title: 'From Pont des Invalides',
    text: 'The same physical arch from a second camera. The 235-pixel-wide original is enlarged here. The study ends 16 metres into the vault. The open sky at its far end is an artifact of the section.',
    photo: url('public/photos/full/A73764X.jpg'),
    crop: [1735, 950, 235, 183],
    img: url(folder + '/leon.png'),
  },
  {
    name: 'Light test',
    title: 'Moving the light',
    text: 'Drag between the estimated afternoon sun on the left and a reversed light direction on the right. Both sides show the same 3D model. The grooves, corner and shadows change together.',
    photo: url(folder + '/rol.png'),
    crop: [0, 0, 975, 1020],
    img: url(folder + '/reverse.png'),
  },
  {
    name: 'Walking height',
    title: 'Along the quay',
    text: 'A low oblique view of the new masonry. The neighbouring ironwork, bridge deck and adjoining quay have been left out so the stone assembly can be checked independently.',
    img: url(folder + '/side.png'),
    crop: [0, 0, 975, 1020],
  },
]
const page = readFileSync(new URL('./review.html', import.meta.url), 'utf8')
writeFileSync(
  file,
  page.replace(/\/\*embedded\*\/\s*\[\]/, () => JSON.stringify(views)),
)

const b = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu'] })
try {
  for (const width of [1440, 390, 320]) {
    const p = await b.newPage({ viewport: { width, height: 900 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(pathToFileURL(file).href)
    for (let i = 0; i < 4; i++) {
      if (i) await p.locator('button').nth(i).click()
      await p.waitForSelector('[data-ready="' + i + '"]')
      assert(
        await p.evaluate(
          () => document.body.scrollWidth <= innerWidth && document.querySelector('canvas').width > 920,
        ),
      )
      if (!i) await p.screenshot({ path: folder + '/review' + width + '.jpg' })
      if (i < 3) {
        const r = await p.locator('canvas').boundingBox()
        await p.mouse.click(r.x + r.width * 0.8, r.y + 25)
        assert(Math.abs(Number(await p.locator('input').inputValue()) - 80) < 2)
      }
    }
    await p.keyboard.press('ArrowRight')
    await p.waitForSelector('[data-ready="0"]')
    assert.deepEqual(errors, [])
    console.log(width, 'passed')
    await p.close()
  }
} finally {
  await b.close()
}
