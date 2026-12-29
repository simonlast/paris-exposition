// Whether a scene that was written down, packed and unpacked is the same picture as before, for the
// eye of the record and for others: drawn for real, in software or on the card.
//   node tests/entrance/again.mjs [--gpu]
import { execFileSync } from 'node:child_process'
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { createServer } from 'vite'
import { entrance } from '../../src/app/flight.ts'
import { seenBy } from '../../src/loading/entrance/eye.ts'
import { around, written } from '../../tools/entrance/around.mjs'
import { openBrowser } from '../../tools/entrance/browser.mjs'
import { serve } from '../../tools/entrance/serve.mjs'
import { sheet } from '../marquetry/browser.mjs'

const folder = mkdtempSync(join(tmpdir(), 'entrance-'))
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-entrance',
  optimizeDeps: { entries: ['tests/entrance/scene.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null, fs: { strict: false } },
})
await server.listen()
const eyes = [
  [0, 1.2, 0, 0, -0.1],
  [-2, 1.2, -1, -0.4, -0.05],
  [3, 0.7, -3, 0.8, 0.05],
  [0, 5, 2, 0, -0.5],
  // Through a wider lens.
  [-1, 1, -2, 0.3, 0, 65],
  // A while later, when the flag and the clouds have moved on.
  [0, 2, 0, 0, 0.05, 50, 31.4],
]
let failed = 0
// From below, as `sheet` takes them.
const upright = (dots) =>
  Array.from({ length: 270 }, (_, y) => dots.slice(1920 * (269 - y), 1920 * (270 - y))).flat()
const hears = (page) => {
  page.on('pageerror', (e) => console.log((failed++, e.message)))
  page.on(
    'console',
    (m) =>
      m.type() === 'error' &&
      !m.text().includes('404') &&
      console.log((failed++, m.text().slice(0, 600))),
  )
}
try {
  const page = await browser.newPage()
  hears(page)
  await page.addInitScript({ path: 'tools/entrance/record.js' })
  await page.route('**/scene.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'scene.html')
  let grown = 0
  await page.exposeFunction('keep', (name, text) => {
    const bytes = Buffer.from(text, 'latin1')
    if (name !== 'all') return writeFileSync(join(folder, name), bytes)
    appendFileSync(join(folder, name), bytes)
    grown += bytes.length
    return grown - bytes.length
  })
  await page.evaluate(() => import('/tests/entrance/scene.js'))
  const seen = async (eye) => ({
    eye: await page.evaluate((eye) => window.at(...eye), eye),
    dots: await page.evaluate(() => window.shown()),
  })
  const was = []
  for (const eye of eyes.slice(1)) was.push(await seen(eye))
  await seen(eyes[0])
  const told = await page.evaluate(async () => {
    window.renderProbe = { ...window.renderProbe, anew: true }
    window.again()
    for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame)
    await window.__rec.take(1)
    // The page goes on, and nothing of that may get into the record.
    const told = await window.__rec.pack((name, bytes) => {
      let text = ''
      for (let i = 0; i < bytes.length; i += 32768)
        text += String.fromCharCode(...bytes.subarray(i, i + 32768))
      return window.keep(name, text)
    })
    window.stopped = true
    window.__rec.over = false
    return told
  })
  console.log(
    `${told.objects} things, ${told.MB.toFixed(1)} MB, not written down: ${told.fails.join(', ')}`,
  )

  const tool = (...args) => execFileSync('node', args, { encoding: 'utf8' })
  tool('tools/entrance/pack.mjs', folder, folder, ...process.argv.filter((a) => a === '--whole'))
  // Where it stood when that was written down.
  const { lens } = JSON.parse(gunzipSync(readFileSync(join(folder, 'entrance.json.gz'))))
  const [x] = seenBy(lens.eye, lens.eye)('at')
  was.unshift(await seen([entrance.x - x, ...eyes[0].slice(1)]))
  await page.close()
  // Only what is chosen for one of these eyes.
  const used = await around(
    folder,
    folder,
    was.map((w) => w.eye),
  )
  writeFileSync(join(folder, 'used.bin'), written(used))
  console.log(
    `${used.map((b) => b.reduce((n, w) => n + w.toString(2).replaceAll('0', '').length, 0)).join(' copies, ')} pieces used`,
  )
  tool('tools/entrance/pack.mjs', folder, folder, `--used=${join(folder, 'used.bin')}`)
  const { url } = await serve(folder, folder)
  const other = await browser.newPage()
  hears(other)
  await other.goto(url)
  const now = await other.evaluate(
    async (eyes) => {
      const { play } = await import('/play.js')
      const canvas = document.querySelector('canvas')
      const { card, wrong, device } = await play(canvas, {
        url: (name) => '/' + name,
        files: (name) => '/' + name,
      })
      const pictures = []
      for (const eye of eyes) {
        // What was hidden in the picture before comes in the next.
        for (let i = 0; i < 4; i++) card.draw(eye)
        const copy = new OffscreenCanvas(canvas.width, canvas.height).getContext('2d')
        copy.drawImage(canvas, 0, 0)
        pictures.push([...copy.getImageData(0, 0, canvas.width, canvas.height).data])
        await device.queue.onSubmittedWorkDone()
      }
      return { pictures, wrong }
    },
    was.map((w) => w.eye),
  )
  for (const wrong of now.wrong) console.log((failed++, wrong))
  now.pictures = now.pictures.map(upright)
  const out = process.argv.find((a) => a.startsWith('--out='))?.slice(6)
  if (out)
    was.forEach(({ dots }, i) =>
      writeFileSync(join(out, `eye-${i + 1}.png`), sheet(dots, now.pictures[i], 480, 270)),
    )
  // As a layer over the page, drawn by a worker: it comes up, one walks in it, and it ends where its
  // files do.
  const layer = await browser.newPage()
  hears(layer)
  await layer.route('**/layer.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body><canvas id="view"></canvas>' }),
  )
  await layer.goto(server.resolvedUrls.local[0] + 'layer.html')
  const walked = await layer.evaluate(async (home) => {
    const { readyMade } = await import('/src/app/readyMade.ts')
    const { entrance } = await import('/src/app/flight.ts')
    const ways = []
    const made = readyMade(
      home,
      () => {},
      (x, z) => ways.push(Math.hypot(x - entrance.x, z - entrance.z)),
    )
    made.look(entrance, 55)
    await made.near
    const came = made.shows()
    for (let i = 0; i < 300 && !made.ends(); i++) {
      made.look(entrance, 55, [8, 0])
      await new Promise((done) => setTimeout(done, 50))
    }
    made.leave()
    await new Promise((done) => setTimeout(done, 600))
    return { came, far: Math.max(...ways), left: !document.querySelector('#entrance') }
  }, url)
  console.log('as a layer:', JSON.stringify(walked))
  if (!walked.came || !walked.left || !(walked.far > 5 && walked.far <= 10.01)) failed++
  was.forEach(({ dots }, i) => {
    let off = 0
    for (let k = 0; k < dots.length; k += 4)
      if ([0, 1, 2].some((c) => Math.abs(dots[k + c] - now.pictures[i][k + c]) > 2)) off++
    const share = (400 * off) / dots.length
    const most = i ? 0.1 : 0
    if (!(share <= most)) failed++
    console.log(`eye ${i + 1}: ${off} dots differ, ${share.toFixed(3)} %, at most ${most}`)
  })
} finally {
  await browser.close()
  await server.close()
  if (!process.argv.includes('--keep')) rmSync(folder, { recursive: true, force: true })
  else console.log(folder)
}
console.log(failed ? `${failed} faults` : 'The same')
process.exit(failed ? 1 : 0)
