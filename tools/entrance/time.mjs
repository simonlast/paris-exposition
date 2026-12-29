// How soon the entrance that was made ready stands on the screen, on a page with nothing else, on a
// first and on later visits. Saves what it draws.
// Given the record, it also counts the dots that are not as the fair drew them.
//   node tools/entrance/time.mjs <folder of the files> <folder of the site's pictures> [visits=3] [record]
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { closed, how } from './browser.mjs'
import { lensOf } from './lens.mjs'
import { recordOf } from './read.mjs'
import { serve } from './serve.mjs'

const [, , folder, pictures, visits = 3, record] = process.argv
const raw = { 'picture.raw': 'picture.raw', 'rest.raw': 'rest/picture.raw' }
const { url } = await serve(folder, pictures, (name) =>
  record && raw[name] ? readFileSync(join(record, raw[name])) : undefined,
)
/** The eye that stood still. */
let rest
if (record && existsSync(join(record, 'rest', 'frame.json'))) {
  const { objects, frames, at: runs, canvas, data } = recordOf(join(record, 'rest'))
  const size = [canvas.width, canvas.height]
  rest = lensOf({ objects, frame: frames.at(-1), runs, data, held: () => undefined, size }).eye
}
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
  const told = await page.evaluate(
    async ([compares, rest]) => {
      const began = performance.now()
      const steps = []
      const tell = (what) => steps.push([what, Math.round(performance.now() - began)])
      const { play } = await import('/play.js')
      // How long each step takes on the card, where it can tell.
      const can = GPUAdapter.prototype.requestDevice
      GPUAdapter.prototype.requestDevice = function (how) {
        const more = this.features.has('timestamp-query') ? ['timestamp-query'] : []
        return can.call(this, { ...how, requiredFeatures: [...how.requiredFeatures, ...more] })
      }
      let clock
      for (const name of ['beginRenderPass', 'beginComputePass']) {
        const old = GPUCommandEncoder.prototype[name]
        GPUCommandEncoder.prototype[name] = function (pass = {}) {
          if (!clock) return old.call(this, pass)
          const from = 2 * clock.names.length
          const depth = pass.depthStencilAttachment && !pass.colorAttachments.some(Boolean)
          clock.names.push(
            pass.label ?? (name === 'beginRenderPass' ? (depth ? 'depth' : 'picture') : 'sums'),
          )
          return old.call(this, {
            ...pass,
            timestampWrites: {
              querySet: clock.set,
              beginningOfPassWriteIndex: from,
              endOfPassWriteIndex: from + 1,
            },
          })
        }
      }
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
      // And what of it takes how long.
      let passes
      if (device.features.has('timestamp-query')) {
        const sums = []
        const many = 512
        const set = device.createQuerySet({ type: 'timestamp', count: many })
        const buffer = device.createBuffer({ size: 8 * many, usage: 0x204 })
        for (let i = 0; i < 30; i++) {
          clock = { set, names: [] }
          moving(i)
          const { names } = clock
          clock = undefined
          const back = device.createBuffer({ size: 8 * many, usage: 9 })
          const encoder = device.createCommandEncoder()
          encoder.resolveQuerySet(set, 0, 2 * names.length, buffer, 0)
          encoder.copyBufferToBuffer(buffer, 0, back, 0, 8 * many)
          device.queue.submit([encoder.finish()])
          await back.mapAsync(1)
          const at = new BigInt64Array(back.getMappedRange())
          names.forEach((name, k) => {
            sums[k] ??= [k, name, 0]
            sums[k][2] += Number(at[2 * k + 1] - at[2 * k]) / 30e6
          })
          back.destroy()
        }
        passes = sums.sort((a, b) => b[2] - a[2]).slice(0, 14)
      }
      // As the fair came there: with the same step before each picture, and then at rest.
      const step = told.lens.before?.map((x, i) => own.view[i] - x)
      const comes = () => {
        for (let k = 40; k >= 0; k--)
          card.draw({
            ...own,
            view: own.view.map((x, i) => x - k * (step?.[i] ?? 0)),
            ...{ time: (time += 1 / 60), seconds: own.seconds - k / 60 },
          })
      }
      const stands = () => {
        for (let k = 60; k >= 0; k--)
          card.draw({ ...rest, across: 1, time: (time += 1 / 60), seconds: rest.seconds - k / 60 })
      }
      const look = async (draw, name) => {
        draw()
        const copy = new OffscreenCanvas(canvas.width, canvas.height)
        const paper = copy.getContext('2d')
        paper.drawImage(canvas, 0, 0)
        const reader = new FileReader()
        const blob = await copy.convertToBlob()
        const picture = await new Promise((done) => {
          reader.onload = () => done(reader.result)
          reader.readAsDataURL(blob)
        })
        if (!name) return { picture }
        // As it stood on the canvas: blue first.
        const was = new Uint8Array(await (await fetch(name)).arrayBuffer())
        const { data } = paper.getImageData(0, 0, canvas.width, canvas.height)
        const off = [0, 8, 32].map((most) => {
          let many = 0
          for (let i = 0; i < data.length; i += 4)
            if ([0, 1, 2].some((k) => Math.abs(data[i + k] - was[i + 2 - k]) > most)) many++
          return ((400 * many) / data.length).toFixed(3)
        })
        return { picture, off }
      }
      const looks = [await look(comes, compares && '/picture.raw')]
      if (rest) looks.push(await look(stands, '/rest.raw'))
      return { steps, took, pace, passes, wrong, looks }
    },
    [!!record, rest],
  )
  console.log(
    `visit ${visit}: ${told.steps.map(([what, ms]) => `${what} ${(ms / 1000).toFixed(2)}`).join(', ')}`,
  )
  console.log(
    `  pictures took ${told.took.join(' ')} ms one by one, moving every ${told.pace.join(' ms, 95 % within ')} ms, faults: ${told.wrong.length} ${told.wrong.slice(0, 3).join(' | ')}`,
  )
  if (told.passes)
    console.log(
      '  ms on the card while moving:',
      told.passes.map(([k, name, ms]) => `${k} ${name} ${ms.toFixed(2)}`).join(', '),
    )
  for (const [i, { picture, off }] of told.looks.entries()) {
    const name = i ? 'at rest' : 'moving'
    if (off)
      console.log(
        `  ${name}: dots that differ from the fair ${off[0]} %, by over 8: ${off[1]}, over 32: ${off[2]}`,
      )
    const file = `visit-${visit}${i ? '-rest' : ''}.png`
    writeFileSync(join(folder, file), Buffer.from(picture.split(',')[1], 'base64'))
  }
  await closed(context)
}
rmSync(profile, { recursive: true, force: true })
process.exit()
