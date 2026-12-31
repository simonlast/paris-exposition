// Whether the picture stays right in every frame while a visitor moves and files arrive. The
// other tests look at pictures that have come to rest.
//
//   node tests/marquetry/motion.mjs [part of a name] [--seed=1] [--phase=0] [--show=12,13] [--all]
//
// A frame is wrong if a patch of it differs from the same view drawn whole.
// Late files always leave some frames rough: hold the sums before and after a change against
// each other there. With all at hand none may be wrong. --show saves
// frames as pictures: as drawn, as they should be and the difference. A seed gives the
// same way and the same delays again. --all prints every frame. Leaves are drawn whole in one
// of eight frames, so --phase=0 to 7 has all of them take their turn elsewhere. --switches={"noForward":true} sets
// what the renderer has for trials (src/marquetry/switches.ts).
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { sheet } from './browser.mjs'

const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const [part = ''] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const only = option('show')?.split(',').map(Number)
const seed = Number(option('seed') ?? 1)
const phase = Number(option('phase') ?? 0)
// How many frames the page may be ahead of the card.
const behind = Number(option('behind') ?? 3)
const all = process.argv.includes('--all')
const switches = JSON.parse(option('switches') ?? '{}')
// So many dots in one patch, each at least one dot away from its edge, are easy to see.
const most = 40
const folder = '.test/motion'
const local = '/opt/pw-browsers/chromium'
const cores = String(availableParallelism())
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : {}),
  env: { ...process.env, SWIFTSHADER_THREADS: cores, SWIFTSHADER_SUSTAINED_THREADS: cores },
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-webgpu-adapter=swiftshader',
  ],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-motion',
  logLevel: 'error',
  server: { host: 'localhost', port: 5390, hmr: false, watch: null },
})
await server.listen()
let failed = 0
try {
  const open = async (room) => {
    const page = await browser.newPage()
    await page.addInitScript((probe) => (window.renderProbe = probe), {
      ...(room && { room }),
      // Leaves in parts, too (partIn in shared.ts), which the page leaves off.
      parted: true,
      ...switches,
    })
    page.setDefaultTimeout(900000)
    page.on('pageerror', (e) => console.log('  error:', e.message))
    page.on(
      'console',
      (m) =>
        ['error', 'warning'].includes(m.type()) &&
        !/ReadPixels/.test(m.text()) &&
        console.log('  ' + m.text().slice(0, 300)),
    )
    await page.route('**/motion.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<title>Motion</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'motion.html')
    return page
  }
  const first = await open()
  const rooms = await first.evaluate(async () => {
    const { cases } = await import('/tests/marquetry/motion.js')
    return Object.entries(cases).map(([name, { room }]) => [name, room])
  })
  await first.close()
  for (const [name, room] of rooms.filter(([n]) => n === part || n.includes(part))) {
    const from = Date.now()
    const page = await open(room)
    const frames = await page
      .evaluate(
        async ([name, settings]) => (await import('/tests/marquetry/motion.js')).run(name, settings),
        [name, { seed, only, behind, phase }],
      )
      .catch((error) => (failed++, console.log(`${name}: BROKE ${error.message.slice(0, 600)}`)))
    await page.close()
    if (!Array.isArray(frames)) continue
    const wrong = frames.filter(({ largest }) => largest > most)
    if (wrong.length) failed++
    const crowded = Math.max(...frames.map((one) => one.crowded || 0))
    if (crowded)
      (failed++,
        console.log(`WRONG  ${name} · ${Math.round(100 * crowded)} % of all triangles in one picture`))
    const again = Math.max(...frames.map((one) => one.again || 0))
    if (again)
      (failed++, console.log(`WRONG  ${name} · ${again} bytes sent again of what had been seen before`))
    const lost = frames.filter((one) => one.lost)
    if (lost.length)
      (failed++,
        console.log(
          `WRONG  ${name} · what was there went again: ${Math.max(...lost.map((one) => one.lost)).toFixed(1)} times as many dots off, in ${lost.length} pictures from ${lost[0].frame} on`,
        ))
    const late = frames.filter((one) => one.late)
    if (late.length)
      (failed++,
        console.log(
          `WRONG  ${name} · ${Math.max(...late.map((one) => one.late)).toFixed(1)} times as many dots off as at rest, ` +
            `in ${late.length} pictures from ${late[0].frame} on`,
        ))
    const seconds = Math.round((Date.now() - from) / 1000)
    console.log(
      `${wrong.length ? 'WRONG' : 'right'}  ${name} · ${wrong.length} of ${frames.length} frames · ${seconds} s`,
    )
    if (wrong.length) {
      const worst = wrong.reduce((a, b) => (b.largest > a.largest ? b : a))
      const spans = []
      for (const { frame } of wrong)
        if (spans.at(-1)?.[1] === frame - 1) spans.at(-1)[1] = frame
        else spans.push([frame, frame])
      console.log('  frames ' + spans.map(([a, b]) => (a === b ? a : `${a} to ${b}`)).join(', '))
      const sum = (key) => frames.reduce((n, frame) => n + frame[key], 0)
      console.log(
        `  in all ${sum('thick')} dots, ${sum('stray')} of them stick out into the sky and ${sum('gone')} let it through`,
      )
      console.log('  worst ' + JSON.stringify({ ...worst, pictures: undefined }))
    }
    for (const { pictures, ...frame } of frames) {
      if (all) console.log('  ' + JSON.stringify(frame))
      if (!pictures) continue
      mkdirSync(folder, { recursive: true })
      const path = `${folder}/${name}-${frame.frame}.png`.replaceAll(/[ ,]+/g, '-')
      writeFileSync(path, sheet(pictures.a, pictures.b, pictures.wide, pictures.high))
      console.log('    ' + path)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
