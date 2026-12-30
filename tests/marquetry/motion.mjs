// Whether the picture stays right in every frame while a visitor moves and files arrive. The
// other tests look at pictures that have come to rest.
//
//   node tests/marquetry/motion.mjs [part of a name] [--seed=1] [--phase=0] [--show=12,13] [--all] [--shard=1/3]
//
// A frame is wrong if a patch of it differs from the same view drawn whole. --show saves frames
// as pictures: as drawn, as they should be and the difference. A seed gives the same way and
// the same delays again. --all prints every frame. Leaves are drawn whole in one
// of eight frames, so --phase=0 to 7 has all of them take their turn elsewhere. --switches={"noForward":true} sets
// what the renderer has for trials (src/marquetry/switches.ts). --instead={"late":[0,0]} changes the case, to tell
// what is only late from what is wrong. {"rests":true,"every":10,"frames":26} has it come to rest at every tenth
// place, {"room":…} gives it more room. Every pull request runs all cases (.github/workflows/pages.yml).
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
// 2/3 runs the second third of the cases.
const [shard, shards] = (option('shard') ?? '1/1').split('/').map(Number)
const instead = JSON.parse(option('instead') ?? '{}')
const switches = JSON.parse(option('switches') ?? '{}')
// So many dots in one patch, each at least one dot away from its edge, are easy to see.
const most = 40
const folder = '.test/motion'
const local = '/opt/pw-browsers/chromium'
const cores = String(availableParallelism())
const browser = await chromium.launch({
  // The smaller browser that a plain headless run takes has no WebGPU.
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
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
    return Object.entries(cases).map(([name, { room, begins, coarse }]) => [
      name,
      { room, begins, coarse },
    ])
  })
  await first.close()
  for (const [name, { room, begins = 0, coarse }] of rooms.filter(
    ([n], i) => n.includes(part) && i % shards === shard - 1,
  )) {
    const from = Date.now()
    const page = await open(instead.room ?? room)
    const frames = await page
      .evaluate(
        async ([name, settings]) => (await import('/tests/marquetry/motion.js')).run(name, settings),
        [name, { seed, only, behind, phase, instead }],
      )
      .catch((error) => (failed++, console.log(`${name}: BROKE ${error.message.slice(0, 600)}`)))
    await page.close()
    if (!Array.isArray(frames)) continue
    const wrong = frames.filter(
      ({ frame, largest }) => frame >= begins && largest > (coarse?.patch ?? most),
    )
    const mean = Math.round(frames.reduce((n, { thick }) => n + thick, 0) / frames.length)
    const bad = wrong.length > 0 || mean > (coarse?.frame ?? Infinity)
    if (bad) failed++
    const soon = frames.findLast(({ largest }) => largest > most)?.frame ?? -1
    const seconds = Math.round((Date.now() - from) / 1000)
    console.log(
      `${bad ? 'WRONG' : 'right'}  ${name} · ${wrong.length} of ${frames.length} frames · ` +
        (begins ? `there after ${soon + 1} · ` : coarse ? `${mean} dots in each · ` : '') +
        `${seconds} s`,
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
