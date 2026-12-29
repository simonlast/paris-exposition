// Draws the walk from the place of a photograph, with the same frame, for the blind judge of
// old against new (docs/critique/walk-beside.md).
//   node tools/besideWalk.mjs <folder> <id> … [--size=1400] [--gpu | --new] [--query=&surfaces=]
// Each photograph gives <id>-walk.jpg. With --both also <id>-comparison.jpg, in the light that was
// traced for the photograph's own hour. A place of your own, to look at a thing from another side,
// is written name@x,eye,z,yaw,pitch,fov and gives <name>-walk.jpg.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { comparisonViews } from '../src/archive/matches.ts'
import { eyeLevel, groundHeight } from '../src/world/model.ts'
import { openStage } from './stage.mjs'

const args = process.argv.slice(2)
const option = (name, fallback) =>
  args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback
const [folder, ...ids] = args.filter((a) => !a.startsWith('--'))
if (!folder || !ids.length) {
  console.error('node tools/besideWalk.mjs <folder> <id> … [--size=1400] [--gpu | --new]')
  process.exit(1)
}
const long = Number(option('size', 1400))
const rad = Math.PI / 180

// A photograph's camera counts from the ground, a visitor's eye from the floor it stands on.
const eyeOf = (lens) => {
  if (lens.eye === undefined) return lens.y
  const wanted = lens.eye + groundHeight(lens.x, lens.z)
  const off = (y) => Math.abs(eyeLevel({ x: lens.x, z: lens.z, y }) - wanted)
  let best = lens.eye
  for (const step of [0.5, 0.02, 0.001])
    for (let i = -50, from = best; i <= 50; i++)
      if (off(from + i * step) < off(best)) best = from + i * step
  if (off(best) > 0.05) console.warn(lens.id, 'stands', off(best).toFixed(2), 'm off in the walk')
  return best
}

// Where a comparison leaves out what stood before its camera, a visitor walks past it. The same
// framing from there, fitted to the bridge, its columns, the barges and the quay within 1.2 pixels.
const steppedUp = {
  A73764X: { x: -219, eye: 1.4518, z: 39.94344, yaw: 89.89779, pitch: 0.0275, fov: 22.86341 },
}

const ownPlace = (text) => {
  const [id, numbers] = text.split('@')
  if (!numbers) return undefined
  const [x, eye, z, yaw, pitch, fov] = numbers.split(',').map(Number)
  return { id, x, eye, z, yaw, pitch, fov, aspect: 1.4 }
}

const jobs = ids.map((id) => {
  const lens = comparisonViews.find((m) => m.id === id) ?? ownPlace(id)
  if (!lens) throw new Error(`${id} is not a comparison`)
  const visitor = { ...lens, ...steppedUp[id] }
  const width = Math.round(lens.aspect > 1 ? long : long * lens.aspect)
  const height = Math.round(lens.aspect > 1 ? long / lens.aspect : long)
  // A visitor's eye has no shifted plate and no roll, so the walk is drawn larger and cut.
  const reach = 1 + 2 * Math.abs(lens.shift ?? 0)
  const tilt = Math.abs(Math.sin((lens.roll ?? 0) * rad)) * Math.max(lens.aspect, 1 / lens.aspect)
  const more = reach * (1 + tilt) + tilt
  return {
    id: lens.id,
    lens,
    width,
    height,
    walk: {
      x: visitor.x,
      z: visitor.z,
      y: eyeOf(visitor),
      yaw: visitor.yaw,
      pitch: visitor.pitch ?? 0,
      rest: 60,
    },
    high: Math.round(height * more),
    wide: Math.round(width * (1 + 2 * tilt)),
    fov: (2 * Math.atan(Math.tan((visitor.fov * rad) / 2) * more)) / rad,
  }
})
mkdirSync(folder, { recursive: true })

const room = Math.max(...jobs.flatMap((j) => [j.high, j.wide])) + 100
const { page, close } = await openStage({
  width: room,
  height: room,
  gpu: args.includes('--gpu'),
  asSite: true,
  query: option('query', ''),
})
page.on(
  'console',
  (m) => ['error', 'warning'].includes(m.type()) && console.warn(m.text().slice(0, 300)),
)
page.on('response', (r) => r.status() >= 400 && console.warn(r.status(), r.url()))
page.on('requestfailed', (r) => console.warn(r.failure()?.errorText, r.url()))
await page.evaluate(async (job) => {
  const { asJpeg, stills } = await import('/tools/newWayPage.js')
  const canvas = window.view
  const fit = (w, h) => {
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
  }
  fit(job.width, job.height)
  const still = await stills(canvas, job.lens)
  window.both = async ({ lens, walk, width, height, wide, high, fov, both }) => {
    fit(width, height)
    const comparison = both && (await asJpeg(await still(lens, lens), 0.92))
    // What came late, such as shadows, needs some frames. Small ones do. The card's own way rests
    // by itself.
    if (!new URLSearchParams(location.search).has('core')) {
      fit(160, 120)
      for (let i = 0; i < 60; i++) {
        await still(walk, undefined, undefined, fov)
        await new Promise((done) => setTimeout(done, 25))
      }
    }
    fit(wide, high)
    // Pools get the mirrors at once that a visitor sees after a moment of rest.
    const drawn = await still({ ...walk, rested: true }, undefined, undefined, fov)
    const cut = new OffscreenCanvas(width, height)
    const paint = cut.getContext('2d')
    paint.imageSmoothingQuality = 'high'
    const by = wide / drawn.width,
      down = (lens.shift ?? 0) * height,
      turn = ((lens.roll ?? 0) * Math.PI) / 180
    if (by === 1 && Math.abs(turn) < 0.0053) {
      // So small a roll moves the edges by a few dots. Smoothed, it left soft bands in the picture,
      // where every dot fell between two. Here each dot is one of the walk's own.
      const whole = new OffscreenCanvas(wide, high).getContext('2d')
      whole.drawImage(drawn, 0, 0)
      const from = new Uint32Array(whole.getImageData(0, 0, wide, high).data.buffer),
        to = paint.createImageData(width, height),
        dots = new Uint32Array(to.data.buffer),
        [c, s] = [Math.cos(turn), Math.sin(turn)]
      const within = (n, all) => Math.min(all - 1, Math.max(0, Math.floor(n + 1e-6)))
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const [a, b] = [x + 0.5 - width / 2, y + 0.5 - height / 2 - down]
          const [u, v] = [a * c + b * s + wide / 2, b * c - a * s + high / 2]
          dots[y * width + x] = from[within(v, high) * wide + within(u, wide)]
        }
      paint.putImageData(to, 0, 0)
    } else {
      paint.translate(width / 2, height / 2 + down)
      paint.rotate(turn)
      paint.drawImage(drawn, -wide / 2, -high / 2, drawn.width * by, drawn.height * by)
    }
    return { ...(both && { comparison }), walk: await asJpeg(cut, 0.92) }
  }
}, jobs[0])
for (const job of jobs) {
  const pictures = await page.evaluate((j) => window.both(j), { ...job, both: args.includes('--both') })
  for (const [name, picture] of Object.entries(pictures))
    writeFileSync(join(folder, `${job.id}-${name}.jpg`), Buffer.from(picture.split(',')[1], 'base64'))
  console.log(job.id, Math.round(process.uptime()) + ' s')
}
await close()
process.exit()
