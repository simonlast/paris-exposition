// How soon the entrance that was made ready stands on the screen, on a page with nothing else, on a
// first and on later visits. Saves what it draws.
//   node tools/entrance/time.mjs <folder of the files> <folder of the site's pictures> [visits=3]
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { serve } from './serve.mjs'

const [, , folder, pictures, visits = 3] = process.argv
const { url } = await serve(folder, pictures)
const path = process.env.CHROME ?? '/opt/pw-browsers/chromium'
const profile = mkdtempSync(join(tmpdir(), 'entrance-'))
const mac = process.platform === 'darwin'
for (let visit = 1; visit <= visits; visit++) {
  // A browser of its own each time, which finds what the last one kept.
  const context = await chromium.launchPersistentContext(profile, {
    ...(existsSync(path) ? { executablePath: path } : { channel: 'chromium' }),
    viewport: { width: 1440, height: 900 },
    args: [
      '--enable-unsafe-webgpu',
      ...(mac
        ? ['--use-angle=metal', '--ignore-gpu-blocklist']
        : [
            '--enable-features=Vulkan',
            '--use-webgpu-adapter=swiftshader',
            '--enable-unsafe-swiftshader',
          ]),
    ],
  })
  const page = await context.newPage()
  page.setDefaultTimeout(0)
  page.on('pageerror', (e) => console.log('error', e.message))
  await page.goto(url)
  const told = await page.evaluate(async () => {
    const began = performance.now()
    const steps = []
    const tell = (what) => steps.push([what, Math.round(performance.now() - began)])
    const { play } = await import('/play.js')
    const canvas = document.querySelector('#view')
    const { device, card, wrong } = await play(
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
    card.draw()
    const picture = await new Promise((done) => {
      canvas.toBlob((blob) => {
        const reader = new FileReader()
        reader.onload = () => done(reader.result)
        reader.readAsDataURL(blob)
      }, 'image/png')
    })
    return { steps, took, wrong, picture }
  })
  console.log(
    `visit ${visit}: ${told.steps.map(([what, ms]) => `${what} ${(ms / 1000).toFixed(2)}`).join(', ')}`,
  )
  console.log(
    `  pictures took ${told.took.join(' ')} ms, faults: ${told.wrong.length} ${told.wrong.slice(0, 3).join(' | ')}`,
  )
  writeFileSync(join(folder, `visit-${visit}.png`), Buffer.from(told.picture.split(',')[1], 'base64'))
  await context.close()
}
rmSync(profile, { recursive: true, force: true })
process.exit()
