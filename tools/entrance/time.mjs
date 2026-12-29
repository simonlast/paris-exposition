// How soon the entrance that was made ready stands on the screen, on a page with nothing else, on a
// first and on later visits. Saves what it draws.
// Given the record, it also counts the dots that are not as the fair drew them.
//   node tools/entrance/time.mjs <folder of the files> <folder of the site's pictures> [visits=3] [record]
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { how } from './browser.mjs'
import { serve } from './serve.mjs'

const [, , folder, pictures, visits = 3, record] = process.argv
const { url } = await serve(folder, pictures, (name) =>
  record && name === 'picture.raw' ? readFileSync(join(record, name)) : undefined,
)
const profile = mkdtempSync(join(tmpdir(), 'entrance-'))
for (let visit = 1; visit <= visits; visit++) {
  // A browser of its own each time, which finds what the last one kept.
  const context = await chromium.launchPersistentContext(profile, {
    ...how,
    viewport: { width: 1440, height: 900 },
  })
  const page = await context.newPage()
  page.setDefaultTimeout(0)
  page.on('pageerror', (e) => console.log('error', e.message))
  await page.goto(url)
  const told = await page.evaluate(async (compares) => {
    const began = performance.now()
    const steps = []
    const tell = (what) => steps.push([what, Math.round(performance.now() - began)])
    const { play } = await import('/play.js')
    const canvas = document.querySelector('#view')
    const { device, card, wrong, told } = await play(
      canvas,
      { url: (n) => '/' + n, files: (n) => '/' + n },
      tell,
    )
    await device.queue.onSubmittedWorkDone()
    tell('on the card')
    const took = []
    for (let i = 1; i <= 12; i++) {
      const from = performance.now()
      card.draw()
      await device.queue.onSubmittedWorkDone()
      took.push(Math.round(performance.now() - from))
      if (i === 1 || i === 8) tell('picture ' + i)
      await new Promise(requestAnimationFrame)
    }
    // How fast it goes for somebody who moves, with two pictures under way as in the page.
    const own = told.lens.eye
    const beside = { ...own, view: own.view.map((x, i) => x + (i === 12 ? 0.001 : 0)) }
    let time = 1
    const moving = (i) => card.draw({ ...(i % 2 ? own : beside), time: (time += 1 / 60) })
    const paces = []
    let busy = 0
    for (let i = 0, from = performance.now(); i < 180; i++) {
      while (busy > 1) await new Promise((done) => setTimeout(done))
      moving(i)
      busy++
      device.queue.onSubmittedWorkDone().then(() => busy--)
      await new Promise(requestAnimationFrame)
      const now = performance.now()
      if (i > 60) paces.push(now - from)
      from = now
    }
    paces.sort((a, b) => a - b)
    const pace = [0.5, 0.95].map((x) => paces[Math.floor(x * paces.length)].toFixed(1))
    moving(1)
    const picture = await new Promise((done) => {
      canvas.toBlob((blob) => {
        const reader = new FileReader()
        reader.onload = () => done(reader.result)
        reader.readAsDataURL(blob)
      }, 'image/png')
    })
    let off
    if (compares) {
      // As it stood on the canvas: blue first.
      const was = new Uint8Array(await (await fetch('/picture.raw')).arrayBuffer())
      moving(0)
      moving(1)
      const copy = new OffscreenCanvas(canvas.width, canvas.height).getContext('2d')
      copy.drawImage(canvas, 0, 0)
      const { data } = copy.getImageData(0, 0, canvas.width, canvas.height)
      off = [0, 8, 32].map((most) => {
        let many = 0
        for (let i = 0; i < data.length; i += 4)
          if ([0, 1, 2].some((k) => Math.abs(data[i + k] - was[i + 2 - k]) > most)) many++
        return ((400 * many) / data.length).toFixed(3)
      })
    }
    return { steps, took, pace, wrong, picture, off }
  }, !!record)
  console.log(
    `visit ${visit}: ${told.steps.map(([what, ms]) => `${what} ${(ms / 1000).toFixed(2)}`).join(', ')}`,
  )
  console.log(
    `  pictures took ${told.took.join(' ')} ms one by one, moving every ${told.pace.join(' ms, 95 % within ')} ms, faults: ${told.wrong.length} ${told.wrong.slice(0, 3).join(' | ')}`,
  )
  if (told.off)
    console.log(
      `  dots that differ from the fair: ${told.off[0]} %, by over 8: ${told.off[1]}, over 32: ${told.off[2]}`,
    )
  writeFileSync(join(folder, `visit-${visit}.png`), Buffer.from(told.picture.split(',')[1], 'base64'))
  await context.close()
}
rmSync(profile, { recursive: true, force: true })
process.exit()
