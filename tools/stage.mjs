// Where the tools draw the scene. Opens it on a local server and gives them a page whose
// `view` is the canvas:
//
//   const { page, base, close } = await openStage({ width: 700, height: 700 })
//   await page.evaluate(async () => (window.draw = await (await import('/src/app/world.ts')).world(view)))
//
// Without a graphics card most of the time went into preparing shaders, for minutes and in
// every run anew. So one browser stays open between runs and keeps them (stage/surface.js).
// It ends by itself after half an hour without work. `node tools/stage.mjs --stop` ends it
// now. ONCE=1 draws in a browser of its own that keeps nothing.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer as listen } from 'node:net'
import { availableParallelism, tmpdir, userInfo } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { browserArgs, asTheSite, pageOf, prepareNewWay, preparePage } from './newWay.mjs'
import { keptShapes } from './stage/shapes.mjs'

const here = fileURLToPath(import.meta.url)
const root = fileURLToPath(new URL('..', import.meta.url))
const surface = readFileSync(new URL('stage/surface.js', import.meta.url), 'utf8')
const idle = 30 * 60e3
// Cloud containers come with a software renderer that is set to one core.
export const allCores = () => {
  const cores = String(availableParallelism())
  return { ...process.env, SWIFTSHADER_THREADS: cores, SWIFTSHADER_SUSTAINED_THREADS: cores }
}
const software = [
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--js-flags=--expose-gc',
]
const launch = (args, channel) =>
  chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel }),
    args,
    env: allCores(),
  })

const folder = join(tmpdir(), 'paris-stage-' + userInfo().uid)
const fileOf = (port) => join(folder, port + '.json')
const alive = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
const readState = (port) => {
  try {
    return JSON.parse(readFileSync(fileOf(port), 'utf8'))
  } catch {}
}
// The browser is started again when any of these change.
const kind = createHash('sha256')
  .update(readFileSync(here))
  .update(surface)
  .update([process.env.CHROME, process.env.CHROMIUM_WEBGL_RENDERER].join())
  .digest('hex')
const free = (port) =>
  new Promise((resolve) => {
    const probe = listen()
      .once('error', () => resolve())
      .listen(port, '127.0.0.1', () => {
        const { port } = probe.address()
        probe.close(() => resolve(port))
      })
  })

/** The page with the surface, without what the last run left on it. */
async function homeOf(context) {
  let home
  for (const page of context.pages()) {
    const same = page.url().endsWith('/home.html')
    if (same && !home && (await page.evaluate(() => !!window.kept && !kept.lost()))) home = page
    else await page.close()
  }
  await home?.evaluate(() => kept.empty())
  return home
}

// The browser that stays, in a process of its own.
async function keep(port) {
  const inside = await free(0)
  const browser = await launch([
    ...software,
    '--disable-popup-blocking',
    `--remote-debugging-port=${inside}`,
    '--remote-debugging-address=127.0.0.1',
  ])
  const file = fileOf(port)
  writeFileSync(file, JSON.stringify({ pid: process.pid, door: inside, kind }))
  const end = async () => {
    if (readState(port)?.pid === process.pid) rmSync(file, { force: true })
    await browser.close().catch(() => {})
    process.exit()
  }
  process.on('SIGTERM', end)
  browser.on('disconnected', end)
  let last = Date.now()
  setInterval(async () => {
    const state = readState(port)
    if (state?.pid !== process.pid) return void end()
    if (state.user && alive(state.user)) last = Date.now()
    else if (state.user) {
      // It was stopped halfway, and its scene still takes most of the memory.
      delete state.user
      writeFileSync(file, JSON.stringify(state))
      const own = await chromium.connectOverCDP('http://127.0.0.1:' + inside)
      await homeOf(own.contexts()[0])
      await own.close()
    }
    if (Date.now() - last > idle) void end()
  }, 5000)
}
const stop = async (port) => {
  const state = readState(port)
  if (state && alive(state.pid)) {
    process.kill(state.pid)
    for (let i = 0; i < 100 && alive(state.pid); i++) await wait(100)
  }
  rmSync(fileOf(port), { force: true })
}
async function kept(port) {
  let state = readState(port)
  if (!state || state.kind !== kind || !alive(state.pid)) {
    await stop(port)
    spawn(process.execPath, [here, '--keep', String(port)], {
      detached: true,
      stdio: 'ignore',
      cwd: root,
    }).unref()
    for (let i = 0; i < 200 && !(state = readState(port)); i++) await wait(100)
    if (!state) return
  }
  writeFileSync(fileOf(port), JSON.stringify({ ...state, user: process.pid }))
  return state
}

/**
 * Loading leaves 2.6 GB behind that is only cleared when it is asked for. Without this a
 * machine with 16 GB runs out of memory within a few pictures.
 */
export const tidy = (page) =>
  page.evaluate(async () => {
    for (let i = 0; i < 3; i++) {
      globalThis.gc?.()
      await new Promise((done) => setTimeout(done, 700))
    }
  })

// The table with the places of all copies is 1,024 wide and, since release 55, over 8,192 high. A
// graphics card takes that. Software takes no more, and left out buildings and ground without a word.
const widerTable = {
  name: 'wider-table',
  enforce: 'pre',
  transform(code, id) {
    if (!id.split('?')[0].endsWith('/src/marquetry/joined.ts')) return
    const wider = code.replace('const width = 1024', 'const width = 2048').replaceAll('>>10', '>>11')
    if (wider === code) throw new Error('The table of copies in joined.ts is made in another way now')
    return wider
  },
}

/**
 * `plugins` go before those of the site, `first` runs in the page before all else, and
 * `gpu` draws with a Mac's graphics card. With `asSite` the page then draws as the site does,
 * with Marquetry (see stills in newWayPage.js), unless the tool was called with --old. In software
 * that takes far longer, so there only with --new. `query` goes behind the address, such as `&air=NAME`, and then the browser is one of its own.
 */
export async function openStage({
  width,
  height,
  gpu = false,
  plugins = [],
  first,
  asSite = false,
  query = '',
  once = !!process.env.ONCE,
}) {
  const marquetry = asSite && asTheSite
  if (marquetry) prepareNewWay()
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  // Every tool draws at the same address, so that they share the browser. A second one at
  // the same time gets the next.
  let port = 5260
  while (!(await free(port))) port++
  const server = await createServer({
    root,
    logLevel: 'silent',
    plugins: [...(gpu || marquetry ? [] : [widerTable]), ...plugins, keptShapes(join(folder, 'shapes'))],
    server: { port, strictPort: true, host: '127.0.0.1', hmr: false, ws: false, watch: null },
    cacheDir: join(tmpdir(), 'stage-vite-' + port),
  })
  await server.listen()
  const base = server.resolvedUrls.local[0]
  const show = async (page, name, body) => {
    const url =
      base + (marquetry ? pageOf(name + '.html') + query : name + '.html' + query.replace('&', '?'))
    await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body }))
    await page.goto(url)
    await page.unroute(url)
  }
  const open = async (state) => {
    if (!state) {
      const plain = gpu ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : software
      // The small headless browser has no graphics card, the full one does.
      const browser = await launch(marquetry ? browserArgs : plain, gpu ? 'chromium' : undefined)
      const page = await browser.newPage({ viewport: { width, height } })
      if (marquetry) await preparePage(page)
      const start = () =>
        show(
          page,
          'stage',
          '<canvas style="display:block"></canvas><script>window.view=document.querySelector("canvas")</script>',
        )
      return { page, start, end: () => browser.close() }
    }
    const browser = await chromium.connectOverCDP('http://127.0.0.1:' + state.door)
    const [context] = browser.contexts()
    let home = await homeOf(context)
    if (!home) {
      home = await context.newPage()
      await show(
        home,
        'home',
        `<body style="margin:0"><canvas style="display:block"></canvas><script>${surface}</script>`,
      )
    }
    const coming = context.waitForEvent('page')
    await home.evaluate(() => void window.open('about:blank'))
    const page = await coming
    await page.setViewportSize({ width, height })
    const start = () => show(page, 'stage', '<script>window.view=opener.kept.canvas</script>')
    const end = async () => {
      await page.close()
      await home.evaluate(() => kept.empty())
      const { user, ...rest } = readState(port) ?? {}
      if (user === process.pid) writeFileSync(fileOf(port), JSON.stringify(rest))
      await browser.close()
    }
    return { page, start, end }
  }
  const { page, start, end } = await open(
    gpu || once || marquetry || query ? undefined : await kept(port),
  )
  page.setDefaultTimeout(900000)
  page.on('pageerror', (e) => console.error(e.message))
  if (first) await page.addInitScript(first)
  await start()
  return {
    page,
    base,
    async close() {
      await end()
      await server.close()
    },
  }
}

if (process.argv[1] === here) {
  const [, , ask, port] = process.argv
  if (ask === '--keep') await keep(Number(port))
  if (ask === '--stop' && existsSync(folder)) {
    for (const file of readdirSync(folder))
      if (file.endsWith('.json')) await stop(file.replace('.json', ''))
  }
}
