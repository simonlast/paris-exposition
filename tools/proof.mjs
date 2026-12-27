// Is one version of the scene better than another? Speed, looks and scale of two
// versions, measured on the same machine. See docs/proof.md.
//
//   node tools/proof.mjs speed --old=36675529 --new=911b34e1 [--minutes=30] [--gpu]
//   node tools/proof.mjs looks --old='HEAD' --new='HEAD?core=new' [--gpu]
//   node tools/proof.mjs scale --old=... --new=... [--detail=1,2,3,5] [--near=0,94,60] [--gpu]
//   node tools/proof.mjs load --old=... --new=... [--minutes=30] [--gpu]
//   node tools/proof.mjs cost --old=... --new=... [--only=garden,air] [--seconds=60] [--gpu]
//   node tools/proof.mjs twins --old=... --new=... [--bench] [--photos=A45540S,751] [--gpu]
//   node tools/proof.mjs profile --old=... --new=... [--bench --only=cours] [--gpu]   our own code
//   node tools/proof.mjs roam --new=... [--from=0 --to=12000] [--speed=8] [--gpu]   every frame of a
//     walk through the whole fair, 12 km and 25 minutes, and where it is slowest
//   node tools/proof.mjs arriving --new=... [--gpu]   how much a visitor sees arriving on a fast
//     flight and walk, and how long a leap takes until the picture stays
//
// A version is a commit, then switches in the address, then +name for a switch of
// the renderer's test observer: 911b34e1+apart draws without joining.
import { cpus, freemem, loadavg, totalmem } from 'node:os'
import { build, createServer, preview } from 'vite'
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { createServer as createHttpServer } from 'node:http'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { installMeter } from './perfPage.mjs'
import {
  stills as usual,
  close,
  flights,
  clips,
  places,
  surprises,
  benchClips,
  benchFlights,
} from './proof/views.mjs'
import { compare, ledger, median, slowest } from './proof/measure.js'
import { patch } from './proof/patch.mjs'
import { installCosts } from './proof/cost.js'
import { installPasses } from './proof/passes.js'
import { installPipelines } from './perfPipelines.js'

const args = process.argv.slice(2)
const mode = args[0]
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
if (
  !['speed', 'looks', 'scale', 'load', 'cost', 'twins', 'profile', 'roam', 'arriving'].includes(mode) ||
  !(option('old') || mode === 'roam' || mode === 'arriving') ||
  !option('new')
) {
  console.error(
    'node tools/proof.mjs speed|looks|scale|load|cost|twins|profile|roam|arriving --old=<commit> --new=<commit>',
  )
  process.exit(1)
}
const gpu = args.includes('--gpu')
const together = args.includes('--together')
const only = option('only')?.split(',')
// The places of the benchmark (docs/bench.md) instead of the usual views.
const bench = args.includes('--bench')
let stills = usual
const lowFirst = (list) => [
  ...list.filter((v) => !(v.view.y > 60)),
  ...list.filter((v) => v.view.y > 60),
]
const wanted = (list) => {
  const some = only ?? (bench && list !== stills ? [...benchFlights, ...benchClips] : undefined)
  return some ? [...list, ...(list === usual ? close : [])].filter((v) => some.includes(v.name)) : list
}
const root = realpathSync(resolve(import.meta.dirname, '..'))
const out = join(root, '.test/proof', option('name') ?? mode)
// With --keep, slow reference pictures of still views that are there already stay.
// With --judge, take the pictures that an earlier run left there.
const drawn = args.includes('--judge')
if (!drawn && !args.includes('--keep')) rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const began = Date.now()
const minutes = () => (Date.now() - began) / 60000
const say = (...text) => console.log(minutes().toFixed(1).padStart(5), ...text)
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim()

// Simon's window. The page draws it as 1926 × 1246 pixels.
const [width, height] = (option('window') ?? '1440x932').split('x').map(Number)
// A MacBook Air shows the window 28.6 cm wide, seen from half a metre.
const density = () => (0.5 * (pictureWidth / 0.286) * Math.PI) / 180
let pictureWidth = 1926

function version(side) {
  const [, commit, query = '', flags = ''] = option(side).match(/^([^?+]+)(?:\?([^+]*))?(?:\+(.*))?$/)
  const sha = git('rev-parse', '--verify', commit + '^{commit}')
  const path = join(root, '.test/proof-trees', sha.slice(0, 12))
  if (!existsSync(join(path, 'package.json'))) {
    git('worktree', 'prune')
    git('worktree', 'add', '--force', '--quiet', '--detach', path, sha)
  }
  if (!existsSync(join(path, 'node_modules'))) {
    if (git('diff', '--name-only', sha, '--', 'package-lock.json'))
      execFileSync('npm', ['ci', '--ignore-scripts'], { cwd: path, stdio: 'inherit' })
    else symlinkSync(realpathSync(join(root, 'node_modules')), join(path, 'node_modules'))
  }
  cpSync(join(root, 'tools/proof'), join(path, 'tools/proof'), { recursive: true })
  return { side, sha, path, query, flags: flags.split('+').filter(Boolean), name: option(side) }
}
const sides = { new: version('new') }
sides.old = option('old') ? version('old') : { ...sides.new, side: 'old' }

if (bench || option('photos')) {
  const { comparisonViews } = await import(join(sides.new.path, 'src/archive/matches.ts'))
  const photos = (option('photos')?.split(',') ?? []).map((id) => {
    const m = comparisonViews.find((m) => m.id === id)
    if (!m) throw Error('No photograph ' + id)
    const view = { x: m.x, z: m.z, y: m.y, yaw: m.yaw, pitch: m.pitch }
    return { name: 'photo-' + id, view }
  })
  stills = bench ? [...places, ...surprises(comparisonViews, sides.new.sha)] : []
  stills = [...stills.filter(({ name }) => !only || only.includes(name)), ...photos]
}
// Places of one's own: name:x,z,height,yaw and maybe pitch, parted by semicolons.
if (option('at'))
  stills = option('at')
    .split(';')
    .map((text) => {
      const [name, list] = text.split(':'),
        [x, z, y, yaw, pitch = 0] = list.split(',').map(Number)
      return { name, view: { x, z, y, yaw, pitch } }
    })

const launch = () =>
  chromium.launch({
    ...(existsSync('/opt/pw-browsers/chromium')
      ? { executablePath: '/opt/pw-browsers/chromium' }
      : gpu
        ? { channel: 'chromium' }
        : {}),
    args: [
      ...(gpu
        ? ['--use-angle=metal', '--ignore-gpu-blocklist']
        : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']),
      '--enable-unsafe-webgpu',
      // Exact times of the card's passes.
      ...(mode === 'profile' ? ['--enable-webgpu-developer-features'] : []),
      ...(gpu ? [] : ['--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader']),
    ],
  })

// Runs before the page's own scripts.
function prepare({ flags, finer, soft }) {
  for (const flag of flags) window.renderProbe[flag] = true
  if (finer) {
    window.proofFiner = finer
    // Many moved pictures a pixel can hold sharper textures than one frame may show.
    const give = WebGL2RenderingContext.prototype.shaderSource
    WebGL2RenderingContext.prototype.shaderSource = function (shader, text) {
      const mark = '#define texture2D texture\n'
      if (
        this.getShaderParameter(shader, this.SHADER_TYPE) === this.FRAGMENT_SHADER &&
        text.includes(mark)
      ) {
        const lines = text.replace(mark, '#define texture2D proofTexture\n').split('\n')
        const at = lines.findLastIndex((l) => /^\s*precision \w+ \w+;/.test(l))
        lines.splice(
          at + 1,
          0,
          'vec4 proofTexture(highp sampler2D s, highp vec2 p) { return texture(s, p, -2.0); }',
          'vec4 proofTexture(highp sampler2D s, highp vec2 p, highp float b) { return texture(s, p, b - 2.0); }',
        )
        text = lines.join('\n')
        window.proofSharpened = (window.proofSharpened ?? 0) + 1
      }
      return give.call(this, shader, text)
    }
  }
  window.proofDevices = []
  // What each part of the first opening takes, in milliseconds.
  const open = []
  window.proofStages = {}
  window.renderProbe.begin = (name) => open.push([name, performance.now()])
  window.renderProbe.end = () => {
    const [name, start] = open.pop() ?? []
    if (name) window.proofStages[name] ??= performance.now() - start
  }
  window.proofStage = () => open.at(-1)?.[0]
  if (!window.GPUAdapter) return
  // Without a real card Chrome cannot show on a page what WebGPU draws, and falls over.
  // Give such a version a picture of its own to draw into, which page.js reads back.
  if (soft) {
    const give = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      if (kind !== 'webgpu') return this.proofShown ? null : give.call(this, kind, ...rest)
      return (this.proofShown ??= {
        canvas: this,
        configure(o) {
          this.set = o
        },
        unconfigure() {},
        getConfiguration() {
          return this.set
        },
        getCurrentTexture() {
          const { width, height } = this.canvas
          if (this.texture?.width !== width || this.texture.height !== height) {
            this.texture?.destroy()
            this.texture = this.set.device.createTexture({
              size: [width, height],
              format: this.set.format,
              usage:
                GPUTextureUsage.RENDER_ATTACHMENT |
                GPUTextureUsage.COPY_SRC |
                GPUTextureUsage.TEXTURE_BINDING |
                GPUTextureUsage.COPY_DST,
            })
          }
          return this.texture
        },
      })
    }
  }
  const bytes = { createBuffer: 0, createTexture: 0 }
  const ask = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = async function (...a) {
    const device = await ask.apply(this, a)
    window.proofDevices.push(device)
    return device
  }
  const count = (type, size) => {
    const make = GPUDevice.prototype[type]
    GPUDevice.prototype[type] = function (d) {
      const thing = make.call(this, d)
      const n = size(thing, d)
      bytes[type] += n
      const free = thing.destroy
      thing.destroy = function () {
        bytes[type] -= n
        thing.destroy = free
        return free.call(this)
      }
      return thing
    }
  }
  count('createBuffer', (b) => b.size)
  // Four bytes a texel, near enough for a total that is only compared.
  count(
    'createTexture',
    (t) =>
      t.width * t.height * t.depthOrArrayLayers * 4 * t.sampleCount * (t.mipLevelCount > 1 ? 4 / 3 : 1),
  )
  const { memory } = window.meter
  window.meter.memory = () => {
    const m = memory()
    return {
      ...m,
      buffers: m.buffers + bytes.createBuffer / 1e6,
      textures: m.textures + bytes.createTexture / 1e6,
    }
  }
}

const faults = { old: new Set(), new: new Set() }
async function open(browser, base, side, { query = '', finer, plain } = {}) {
  const page = await browser.newPage(
    browser.newContext ? { viewport: { width, height }, deviceScaleFactor: 2 } : undefined,
  )
  page.setDefaultTimeout(gpu ? 420000 : 1800000)
  page.on('pageerror', (e) => faults[side.side].add(e.message.slice(0, 300)))
  page.on('console', (m) => {
    // WebGPU leaves out a whole frame for one mistake, and only warns.
    const text = m.text().slice(0, 300)
    const counts =
      m.type() === 'error' ||
      (m.type() === 'warning' && /invalid|validat|WGSL|buffers for one|Program:|was lost/i.test(text))
    if (!counts || /vite|WebSocket/i.test(text) || faults[side.side].has(text)) return
    faults[side.side].add(text)
    say('fault,', side.side + ':', text)
  })
  // What a place still waits for: rooms and paintings load when a visitor comes near.
  const loading = new Set()
  page.on('request', (r) => loading.add(r))
  for (const end of ['requestfinished', 'requestfailed']) page.on(end, (r) => loading.delete(r))
  page.arrive = async (view) => {
    for (let calm = 0, i = 0; calm < 2 && i < 30; i++) {
      await page.evaluate((v) => window.proof.visit(v), view)
      await page.waitForTimeout(250)
      calm = loading.size ? 0 : calm + 1
    }
    const came = await page.evaluate((o) => window.proof.complete(o), {
      view,
      most: gpu ? 600 : 12,
      more: gpu ? 60 : 3,
    })
    if (came) (report.pieces ??= []).push({ side: side.side, ...view, ...came })
  }
  await page.addInitScript(installMeter)
  await page.addInitScript(prepare, { flags: plain ? [] : side.flags, finer, soft: !gpu })
  if (mode === 'profile') await page.addInitScript(installPasses)
  if (mode === 'cost') {
    if (together) await page.addInitScript(() => (window.renderProbe.plain = false))
    await page.addInitScript(installPipelines)
    await page.addInitScript(installCosts)
  }
  const search = [plain ? '' : side.query, query].filter(Boolean).join('&')
  await page.goto(base + 'tools/proof/page.html' + (search && '?' + search))
  await page.waitForFunction(() => window.proof)
  if (!gpu) await page.evaluate(() => (window.proofQuiet = 0))
  const info = await page.evaluate((v) => window.proof.open(v), stills[0].view)
  if (gpu && /swiftshader|llvmpipe/i.test(info.card)) throw Error('No GPU here')
  return { page, info }
}
// What the card's process really holds, as macOS counts it.
async function footprint(browser) {
  if (process.platform !== 'darwin') return undefined
  const session = await browser.newBrowserCDPSession()
  const { processInfo } = await session.send('SystemInfo.getProcessInfo')
  let sum = 0
  for (const { id, type } of processInfo) {
    if (type !== 'GPU' && type !== 'renderer') continue
    try {
      // Only a hosted Mac is ours to ask as its owner.
      const how = process.env.CI ? ['sudo', '-n', 'footprint'] : ['footprint']
      const text = execFileSync(how[0], [...how.slice(1), String(id)], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      })
      const [, n, unit] = text.match(/Footprint:\s+([\d.]+)\s+([KMG])B/)
      sum += Number(n) * { K: 1e-3, M: 1, G: 1e3 }[unit]
    } catch {
      return undefined
    }
  }
  return sum
}

const report = {
  date: new Date().toISOString(),
  mode,
  old: sides.old.name,
  new: sides.new.name,
  window: [width, height],
  gpu,
}
const save = () => writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1))
const lines = []
const write = (...text) => {
  for (const t of text) {
    lines.push(t)
    console.log(t)
  }
  writeFileSync(join(out, 'report.md'), lines.join('\n') + '\n')
}
// The report as it stands so far, in place of the one before. A run on a Mac hands it
// out while it goes on.
const sofar = (...text) => {
  lines.splice(0, lines.length, ...text)
  writeFileSync(join(out, 'report.md'), lines.join('\n') + '\n')
}
// How busy and how hot the machine is, as far as it says. A laptop without a fan slows
// down when it is hot, and somebody may be using it.
const condition = () => {
  const now = { load: loadavg()[0], free: freemem() / 1e9 }
  if (process.platform !== 'darwin') return now
  const ask = (...a) => {
    try {
      return execFileSync(...a, { encoding: 'utf8' })
    } catch {
      return ''
    }
  }
  const therm = ask('pmset', ['-g', 'therm']),
    swap = ask('sysctl', ['-n', 'vm.swapusage']),
    power = ask('pmset', ['-g', 'batt'])
  return {
    ...now,
    limit: +(therm.match(/CPU_Speed_Limit\s*=\s*(\d+)/)?.[1] ?? 100),
    warning: /warning level has been recorded/.test(therm.replace(/No \w+ warning.*/g, '')) || undefined,
    swapped: swap.match(/used = ([\d.]+\w)/)?.[1],
    mains: /AC Power/.test(power),
  }
}
const machine = () =>
  gpu
    ? process.env.CI
      ? 'a hosted virtual M1. Any figure for the M5 is an estimate'
      : `${cpus()[0].model}, ${Math.round(totalmem() / 2 ** 30)} GB`
    : 'software drawing in a container. Only good for trying the harness'

// The published form of a version, with nothing in it but the scene.
async function serve(side, purpose) {
  const outDir = join(side.path, '.test/proof-' + purpose)
  const rules = patch(purpose)
  if (!existsSync(join(outDir, 'tools/proof/page.html')) || !args.includes('--built'))
    await build({
      root: side.path,
      base: './',
      logLevel: 'error',
      plugins: [rules],
      build: {
        outDir,
        emptyOutDir: true,
        // A profile should name our functions as we do.
        minify: purpose !== 'profile',
        rollupOptions: { input: join(side.path, 'tools/proof/page.html') },
      },
    })
  const missing = rules.missing()
  if (purpose === 'detail' && missing.length && !args.includes('--built'))
    throw Error(side.name + ' has no place to add detail: ' + missing)
  const server = await preview({
    root: side.path,
    build: { outDir },
    preview: { host: '127.0.0.1', port: 0 },
    logLevel: 'error',
  })
  return { base: server.resolvedUrls.local[0], close: () => server.close() }
}
async function servers(purpose) {
  const first = await serve(sides.old, purpose)
  const second = sides.new.sha === sides.old.sha ? first : await serve(sides.new, purpose)
  return { old: first, new: second }
}

// One visit: open the version by itself, look at every view, close it.
async function visit(server, side, { query, views, paths } = {}) {
  const browser = await launch()
  try {
    const { page, info } = await open(browser, server.base, side, { query })
    const row = {
      side: side.side,
      load: info.load,
      first: info.first,
      settled: info.settled,
      stages: info.stages,
      card: info.card,
      size: info.size,
      idle: info.idle,
      detail: info.detail,
      stills: {},
      flights: {},
    }
    for (const { name, view } of views) {
      if (bench) await page.arrive(view)
      const n = gpu ? 14 : 2
      // Turning a hair each time, so that nothing is kept from the last frame.
      const frames = Array.from({ length: n }, (_, i) => ({
        ...view,
        yaw: view.yaw + (i % 2 ? 0.04 : -0.04),
      }))
      row.stills[name] = await page.evaluate((o) => window.proof.time(o), { frames, lead: gpu ? 5 : 1 })
      say(
        side.side.padEnd(4),
        name,
        median(row.stills[name].all).toFixed(1),
        'ms, own code',
        median(row.stills[name].own).toFixed(1),
      )
    }
    for (const { name, frames } of paths) {
      row.flights[name] = await page.evaluate((o) => window.proof.time(o), {
        frames: gpu ? frames : frames.slice(0, 3),
        lead: gpu ? 5 : 1,
      })
      const { all } = row.flights[name]
      say(side.side.padEnd(4), name, median(all).toFixed(1), 'ms, longest', Math.max(...all).toFixed(0))
    }
    row.memory = await page.evaluate(() => window.proof.memory())
    row.footprint = await footprint(browser)
    return row
  } finally {
    await browser.close()
  }
}
const sums = (visits, views, paths) => {
  const of = (value) => compare(visits.map((v) => ({ side: v.side, value: value(v) })))
  return [
    ...views.map(({ name }) => ({
      kind: 'still',
      name,
      unit: 'ms',
      ...of((v) => median(v.stills[name].all)),
    })),
    ...views.map(({ name }) => ({
      kind: 'frames in a row',
      name,
      unit: 'ms',
      ...of((v) => v.stills[name].flow),
    })),
    ...paths.flatMap(({ name }) => [
      { kind: 'flight', name, unit: 'ms', ...of((v) => median(v.flights[name].all)) },
      { kind: 'slowest frames', name, unit: 'ms', ...of((v) => slowest(v.flights[name].all)) },
    ]),
    ...views.map(({ name }) => ({
      kind: 'own code',
      name,
      unit: 'ms',
      ...of((v) => median(v.stills[name].own)),
    })),
    { kind: 'load', name: 'until built', unit: 's', ...of((v) => v.load / 1000) },
    { kind: 'load', name: 'until first picture', unit: 's', ...of((v) => v.first / 1000) },
    { kind: 'load', name: 'until it is final', unit: 's', ...of((v) => v.settled / 1000) },
    {
      kind: 'memory',
      name: 'shapes',
      unit: 'MB',
      ...of((v) => v.memory.buffers),
    },
    { kind: 'memory', name: 'pictures', unit: 'MB', ...of((v) => v.memory.textures) },
    { kind: 'memory', name: 'whole browser', unit: 'MB', ...of((v) => v.footprint) },
  ]
}
const number = (n) => (n === undefined ? '' : n >= 100 ? n.toFixed(0) : n.toFixed(1))
const table = (rows) => [
  '| What | View | Old | New | New ÷ old | 99% range | Same version twice | Verdict |',
  '|---|---|---:|---:|---:|---:|---:|---|',
  ...rows
    .filter((r) => r.old !== undefined && r.new !== undefined)
    .map(
      (r) =>
        `| ${r.kind} | ${r.name} | ${number(r.old)} ${r.unit} | ${number(r.new)} ${r.unit} | ${r.ratio?.toFixed(2) ?? ''} | ${r.low ? r.low.toFixed(2) + ' to ' + r.high.toFixed(2) : ''} | ${r.drift === undefined ? '' : '±' + (100 * r.drift).toFixed(0) + '%'} | ${r.verdict} |`,
    ),
]

async function speed() {
  const at = await servers('speed')
  say('built')
  const budget = Number(option('minutes') ?? 25)
  const views = lowFirst(wanted(stills)),
    paths = wanted(flights)
  const visits = (report.visits = [])
  // Old, new, new, old: a machine that slows down over time harms both alike. The
  // number of runs follows from the time allowed, never from the result so far.
  let longest = 0
  for (let i = 0; ; i++) {
    const start = minutes()
    if (i % 2 === 0 && i >= 4 && start + 2.2 * longest > budget) break
    const side = sides[['old', 'new', 'new', 'old'][i % 4]]
    const before = condition()
    visits.push({ ...(await visit(at[side.side], side, { views, paths })), before, after: condition() })
    longest = Math.max(longest, minutes() - start)
    say('machine', JSON.stringify(visits.at(-1).after))
    const v = visits.at(-1)
    say(
      side.side.padEnd(4),
      'first picture',
      (v.first / 1000).toFixed(1) + ' s',
      ...views.map(({ name }) => name + ' ' + median(v.stills[name].all).toFixed(0)),
    )
    save()
    if (i) tell()
    if (option('pause')) await new Promise((done) => setTimeout(done, 1000 * Number(option('pause'))))
  }
  for (const s of new Set(Object.values(at))) await s.close()
  console.log(lines.join('\n'))

  function tell() {
    report.rows = sums(visits, views, paths)
    sofar(
      `## Speed: ${sides.old.name} against ${sides.new.name}`,
      '',
      `${visits.length} visits in turn on ${machine()}. Drawn as ${visits[0].size.join(' × ')} on ${visits[0].card}.`,
      '',
      ...table(report.rows),
    )
  }
}

// Where a frame goes: what each kind of work and each pass takes, for both versions.
// All of it is measured in turn on one page, so one visit each says a lot.
const kinds = {
  own: 'Our own code',
  sending: 'Sending data',
  browser: 'Clearing, resolving and the rest of the browser',
  geometry: 'Draws and their triangles',
  pixels: 'Pixels',
}
async function cost() {
  // With --together, the new version alone, which changes between both ways to draw
  // while the page is open (renderProbe.plain).
  const at = together ? { new: await serve(sides.new, 'speed') } : await servers('speed')
  say('built')
  const views = wanted(stills),
    paths = only ? flights.filter((f) => only.includes(f.name)) : []
  report.places = Object.fromEntries(views.map(({ name }) => [name, {}]))
  report.journeys = Object.fromEntries(paths.map(({ name }) => [name, { old: [], new: [] }]))
  const order = together ? Array(4).fill(sides.new) : [sides.old, sides.new, sides.new, sides.old]
  const kept = {}
  for (const side of order.slice(0, Number(option('visits') ?? (together ? 1 : 2)))) {
    const browser = await launch()
    try {
      const { page, info } = await open(browser, at[side.side].base, side)
      report.card = info.card
      say(
        side.side,
        'first picture',
        (info.first / 1000).toFixed(1),
        's, all in',
        (info.settled / 1000).toFixed(1),
      )
      // Movements first, while the pieces they need are not on the card yet.
      for (const { name, frames } of paths)
        for (const who of together ? ['new', 'old', 'old', 'new'] : [side.side]) {
          const list = await page.evaluate((o) => window.proof.journey(o), {
            frames: gpu ? frames : frames.slice(0, 4),
            plain: together ? who === 'old' : undefined,
          })
          report.journeys[name][who].push(list)
          say(who, name, 'longest frame', Math.max(...list.map((f) => f.all)).toFixed(0), 'ms')
          save()
        }
      for (const { name, view } of views) {
        await page.arrive(view)
        const found = await page.evaluate((o) => window.proof.cost(o), {
          view,
          seconds: gpu ? Number(option('seconds') ?? 60) : 1,
          least: gpu ? 5 : 1,
          frames: gpu ? 3 : 1,
          both: together,
        })
        for (const [i, who] of (together ? ['old', 'new'] : [side.side]).entries()) {
          const place = report.places[name]
          const all = (kept[name + who] ??= [])
          all.push(...found[i].rounds)
          const visits = [...(place[who]?.visits ?? []), median(found[i].rounds.map((r) => r[''].all))]
          place[who] = { ...found[i], ...ledger(all), visits, idle: info.idle }
          say(who, name, place[who].parts.whole.toFixed(1), 'ms,', all.length, 'rounds')
        }
        // Neighbours in time, so what slows the machine down slows both.
        if (together)
          report.places[name].ratio = compare(
            kept[name + 'old'].flatMap((r, i) => [
              { side: 'old', value: r[''].all },
              { side: 'new', value: kept[name + 'new'][i][''].all },
            ]),
          )
        save()
      }
      report.memory = await page.evaluate(() => window.proof.memory())
    } finally {
      await browser.close()
    }
  }
  for (const s of new Set(Object.values(at))) await s.close()
  const show = (v, off) => `${v.toFixed(1)} ± ${off.toFixed(1)}`
  write(
    `## Where a frame goes: ${sides.old.name} against ${sides.new.name}`,
    '',
    `In milliseconds, on ${machine()}. The parts add up to the whole frame. The passes are what a frame gets shorter by when nothing is drawn in them.`,
  )
  for (const { name } of views) {
    const { old, new: next } = report.places[name]
    if (!old || !next) continue
    write('', `### ${name}`, '', '| | Old | New |', '|---|---:|---:|')
    const line = (what, group, k) =>
      write(
        `| ${what} | ${[old, next].map((s) => (s[group][k] === undefined ? '' : show(s[group][k], s.off[group][k]))).join(' | ')} |`,
      )
    line('**Whole frame**', 'parts', 'whole')
    const { ratio } = report.places[name]
    if (ratio?.ratio)
      write(
        `| New ÷ old, by turns | | ${ratio.ratio.toFixed(2)} (${ratio.low.toFixed(2)} to ${ratio.high.toFixed(2)}) |`,
      )
    for (const [k, what] of Object.entries(kinds)) line(what, 'parts', k)
    for (const k of new Set([...Object.keys(old.passes), ...Object.keys(next.passes)]))
      line(k === 'pictures' ? 'Large pictures replaced by a dot' : 'Pass: ' + k, 'passes', k)
    const plain = (what, of) => write(`| ${what} | ${of(old)} | ${of(next)} |`)
    plain('Million triangles', (s) => (s.triangles / 1e6).toFixed(2))
    plain('Draw calls', (s) => s.calls)
    plain('Pipelines', (s) => s.pipelines)
    plain('Waiting for a card with nothing to do, ms', (s) => s.idle?.toFixed(1) ?? '')
    plain('KB sent a frame', (s) => ((s.sent.bytes ?? 0) / 1000).toFixed(0))
    plain('Whole frame, visit by visit', (s) => s.visits.map((v) => v.toFixed(0)).join(', '))
  }
  for (const [name, runs] of Object.entries(report.journeys)) {
    write(
      '',
      `### The way: ${name}`,
      '',
      '| Which | Usual frame | Longest | At frame | Our own code in it | Most of it in | Sent in it | Triangles |',
      '|---|---:|---:|---:|---:|---|---:|---:|',
    )
    for (const [who, lists] of Object.entries(runs))
      for (const list of lists) {
        const worst = list.reduce((a, b) => (b.all > a.all ? b : a))
        const [stage, ms] = Object.entries(worst.stages).sort((a, b) => b[1] - a[1])[0] ?? ['', 0]
        write(
          `| ${who} | ${median(list.map((f) => f.all)).toFixed(0)} ms | ${worst.all.toFixed(0)} ms | ${list.indexOf(worst) + 1} of ${list.length} | ${worst.own.toFixed(0)} ms | ${stage}, ${ms.toFixed(0)} ms | ${(worst.sent.bytes / 1e6).toFixed(1)} MB | ${(worst.triangles / 1e6).toFixed(1)} M |`,
        )
      }
  }
}

// Only the wait: a first visit with nothing kept, and a second one in the same browser.
async function load() {
  const at = await servers('speed')
  say('built')
  const budget = Number(option('minutes') ?? 25)
  const visits = (report.visits = [])
  let longest = 0
  for (let i = 0; ; i++) {
    const start = minutes()
    if (i % 2 === 0 && i >= 4 && start + 2.2 * longest > budget) break
    const side = sides[['old', 'new', 'new', 'old'][i % 4]]
    const browser = await launch()
    try {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })
      const { page, info } = await open(context, at[side.side].base, side)
      const { download } = await page.evaluate(() => window.proof.memory())
      await page.close()
      const again = await open(context, at[side.side].base, side)
      visits.push({ side: side.side, ...info, download, again: again.info })
      say(
        side.side.padEnd(4),
        'first picture',
        (info.first / 1000).toFixed(1),
        's, again',
        (again.info.first / 1000).toFixed(1),
        's',
      )
    } finally {
      await browser.close()
    }
    longest = Math.max(longest, minutes() - start)
    save()
  }
  for (const s of new Set(Object.values(at))) await s.close()
  const row = (kind, name, unit, value) => ({
    kind,
    name,
    unit,
    ...compare(visits.map((v) => ({ side: v.side, value: value(v) }))),
  })
  const stages = [...new Set(visits.flatMap((v) => Object.keys(v.stages)))]
  report.rows = [
    row('first visit', 'until built', 's', (v) => v.load / 1000),
    row('first visit', 'until first picture', 's', (v) => v.first / 1000),
    row('first visit', 'until it is final', 's', (v) => v.settled / 1000),
    row('second visit', 'until first picture', 's', (v) => v.again.first / 1000),
    row('download', 'all files', 'MB', (v) => v.download),
    ...stages.map((s) => row('stage', s, 's', (v) => (v.stages[s] ?? 0) / 1000)),
  ]
  // A stage of a few milliseconds says nothing.
  report.rows = report.rows.filter((r) => r.kind !== 'stage' || Math.max(r.old ?? 0, r.new ?? 0) >= 0.05)
  write(
    `## Load: ${sides.old.name} against ${sides.new.name}`,
    '',
    `${visits.length} new browsers in turn on ${machine()}. Files come from the same machine, so the time on the network is not in it. Stages can overlap and do not add up.`,
    '',
    ...table(report.rows),
  )
}

async function scale() {
  const at = await servers('detail')
  say('built')
  const near = option('near')
  const cuts = (option('detail') ?? '1,2,3,5').split(',').map(Number)
  const views = wanted(stills),
    paths = wanted(flights)
  report.steps = []
  const fallen = new Set()
  for (const n of cuts) {
    const visits = []
    for (const name of ['old', 'new', 'new', 'old', 'old', 'new'].slice(
      0,
      Number(option('visits') ?? 4),
    )) {
      if (fallen.has(name)) continue
      const query = `proofDetail=${n}` + (near ? `&proofNear=${near}` : '')
      try {
        const v = await visit(at[name], sides[name], { query, views, paths })
        visits.push(v)
        say(
          '×' + n * n,
          name,
          'first picture',
          (v.first / 1000).toFixed(1) + ' s',
          ...views.map((w) => w.name + ' ' + median(v.stills[w.name].all).toFixed(0)),
        )
      } catch (e) {
        fallen.add(name)
        visits.push({ side: name, failed: e.message.split('\n')[0] })
        say('×' + n * n, name, 'fell over:', e.message.split('\n')[0])
      }
      report.steps = [...report.steps.filter((s) => s.n !== n), { n, visits }]
      save()
    }
    if (fallen.size === 2) break
  }
  for (const s of new Set(Object.values(at))) await s.close()
  write(
    `## Scale: ${sides.old.name} against ${sides.new.name}`,
    '',
    `On ${machine()}. Every triangle ${near ? 'of the shapes that reach within ' + near.split(',')[2] + ' m of ' + near.split(',').slice(0, 2) : 'of the scene'} is cut in 4, 9 or 25, and leaves, petals and blades become as many smaller ones instead. In brackets: millions of triangles drawn.`,
    '',
  )
  write(
    '| Triangles of those shapes | Version | ' +
      views.map((v) => v.name).join(' | ') +
      ' | First picture | Shapes on the card |',
    '|---|---|' + views.map(() => '---:|').join('') + '---:|---:|',
  )
  for (const { n, visits } of report.steps)
    for (const name of ['old', 'new']) {
      const mine = visits.filter((v) => v.side === name),
        good = mine.filter((v) => !v.failed)
      const detail = good[0]?.detail ?? visits.find((v) => v.detail)?.detail
      const label =
        n === 1
          ? 'today'
          : detail
            ? `×${detail.factor.toFixed(1)}, ${(detail.after / 1e6).toFixed(0)} M, ${((detail.leaves ?? 0) / 1e6).toFixed(0)} M of them foliage`
            : '×' + n * n
      if (!good.length)
        write(
          `| ${label} | ${name} | ${mine[0] ? 'did not run: ' + mine[0].failed.slice(0, 80) : 'fell over earlier'} |` +
            ' |'.repeat(views.length + 1),
        )
      else
        write(
          `| ${label} | ${name} | ` +
            views
              .map(
                (v) =>
                  `${number(median(good.map((g) => median(g.stills[v.name].all))))} ms (${(good[0].stills[v.name].triangles / 1e6).toFixed(1)})`,
              )
              .join(' | ') +
            ` | ${number(median(good.map((g) => g.first / 1000)))} s | ${number(good[0].memory.buffers + (good[0].memory.webgpu ?? 0))} MB |`,
        )
    }
}

// Which functions of our own code take the time of a frame, once a place has everything.
async function profile() {
  const at = await servers('profile')
  report.profile = {}
  const text = []
  // Today's drawing changes little, so --sides=new saves half of the wait.
  const which = option('sides')?.split(',') ?? ['old', 'new']
  for (const side of [sides.old, sides.new].filter((s) => which.includes(s.side))) {
    const browser = await launch()
    try {
      const { page } = await open(browser, at[side.side].base, side)
      const session = await page.context().newCDPSession(page)
      await session.send('Profiler.enable')
      await session.send('Profiler.setSamplingInterval', { interval: 200 })
      for (const { name, view } of lowFirst(wanted(stills))) {
        // Coming to rest by itself first: it may take many more frames than the timing.
        await session.send('Profiler.start')
        await page.arrive(view)
        const arriving = [...times((await session.send('Profiler.stop')).profile).values()].filter(
          (f) => !['(idle)', '(program)'].includes(f.name),
        )
        const busy = arriving.reduce((sum, f) => sum + f.self, 0) / 1e6
        const n = gpu ? 30 : 3
        const frames = Array.from({ length: n }, (_, i) => ({
          ...view,
          yaw: view.yaw + (i % 2 ? 0.04 : -0.04),
        }))
        // It has just come to rest, so no waiting inside the timing.
        const quiet = await page.evaluate(() => window.proofQuiet)
        await page.evaluate(() => (window.proofQuiet = 0))
        await session.send('Profiler.start')
        const timed = await page.evaluate((o) => window.proof.time(o), { frames, lead: 1 })
        const { profile } = await session.send('Profiler.stop')
        const passes = await page.evaluate((o) => window.proof.passes(o), {
          frames: frames.slice(0, 15),
        })
        await page.evaluate((q) => (window.proofQuiet = q), quiet)
        // `time` draws the frames once each, and up to fourteen again in a row.
        const drawn = 1 + n + Math.min(14, n)
        const list = [...times(profile).values()].map((f) => ({
          ...f,
          self: f.self / 1000 / drawn,
          total: f.total / 1000 / drawn,
        }))
        const own = median(timed.own),
          whole = median(timed.all)
        const some = list.filter((f) => f.total > 0.05)
        report.profile[`${side.side} ${name}`] = { own, whole, busy, passes, list: some }
        say(side.side, name, whole.toFixed(1), 'ms, own code', own.toFixed(1))
        const row = (f) => `| ${f.name} | ${f.where} | ${f.self.toFixed(2)} | ${f.total.toFixed(2)} |`
        const head = ['| Function | Where | Itself | With what it calls |', '|---|---|---:|---:|']
        text.push(
          '',
          `### ${side.name} at ${name}: ${whole.toFixed(1)} ms a frame, own code ${own.toFixed(1)}`,
          '',
          'By what they take themselves, in ms a frame:',
          '',
          ...head,
          ...list
            .toSorted((a, b) => b.self - a.self)
            .slice(0, 18)
            .map(row),
          '',
          'With what they call:',
          '',
          ...head,
          ...list
            .toSorted((a, b) => b.total - a.total)
            .slice(0, 30)
            .map(row),
          ...(passes
            ? [
                '',
                `The card worked for ${passes.reduce((sum, p) => sum + p.own, 0).toFixed(1)} ms. By pass:`,
                '',
                '| Pass | Times | Draws | Its own ms | From begin to end |',
                '|---|---:|---:|---:|---:|',
                ...passes
                  .toSorted((a, b) => b.own - a.own)
                  .slice(0, 24)
                  .map(
                    (p) =>
                      `| ${p.name} | ${p.times} | ${p.draws} | ${p.own.toFixed(2)} | ${p.long.toFixed(2)} |`,
                  ),
              ]
            : []),
          '',
          `Until everything was there, our code was busy for ${busy.toFixed(1)} s. The most of it, in s:`,
          '',
          '| Function | Where | Itself |',
          '|---|---|---:|',
          ...arriving
            .toSorted((a, b) => b.self - a.self)
            .slice(0, 8)
            .map((f) => `| ${f.name} | ${f.where} | ${(f.self / 1e6).toFixed(2)} |`),
        )
        sofar('## Our own code', ...text)
        save()
      }
    } finally {
      await browser.close()
    }
  }
  for (const s of new Set(Object.values(at))) await s.close()
  console.log(lines.join('\n'))
}
// One walk past everything. Frames come as the screen asks for them, so this says what a visitor
// gets, and not what the card could do.
async function roam() {
  const { squares, viewsAlong, wayThrough } = await import(join(sides.new.path, 'tools/proof/roam.mjs'))
  const views = viewsAlong(wayThrough(), 1).slice(
    Number(option('from') ?? 0),
    Number(option('to') ?? Infinity),
  )
  const speed = Number(option('speed') ?? 8)
  say('A walk of', views.length, 'm, about', Math.round(views.length / speed / 60), 'minutes')
  const server = await serve(sides.new, 'speed')
  const browser = await launch()
  try {
    const { page } = await open(browser, server.base, sides.new)
    await page.arrive(views[0])
    const frames = (report.frames = [])
    const leg = 200
    for (let from = 0; from < views.length - 1; from += leg) {
      const list = await page.evaluate((o) => window.proof.roam(o), {
        views: views.slice(from, from + leg + 1),
        speed,
      })
      frames.push(...list.map(([x, z, yaw, ms, own, triangles]) => ({ x, z, yaw, ms, own, triangles })))
      const all = squares(frames),
        mean = frames.reduce((n, f) => n + f.ms, 0) / frames.length
      const whole = frames.map((f) => f.ms).sort((a, b) => a - b)
      sofar(
        `## A walk through the fair, ${sides.new.name}`,
        '',
        `${Math.min(from + leg, views.length)} of ${views.length} m at ${speed} m/s on ${machine()}. ${frames.length} frames, mean ${mean.toFixed(1)} ms, 95 % under ${whole[Math.floor(whole.length * 0.95)].toFixed(1)}, ${frames.filter((f) => f.ms > 100).length} over 100 ms, ${frames.filter((f) => f.ms > 25).length} over 25 ms.`,
        '',
        'The slowest squares of 24 m, by their middle frame:',
        '',
        '| Look there | Middle ms | Mean | 95 % under | Over 100 ms | Own code | Triangles, millions | Frames |',
        '|---|---:|---:|---:|---:|---:|---:|---:|',
        ...all
          .filter((s) => s.frames > 20)
          .slice(0, 40)
          .map(
            (s) =>
              `| #0,${s.view.x.toFixed(1)},${s.view.z.toFixed(1)},1.62,${(((s.view.yaw % 360) + 360) % 360).toFixed(0)},3,0,-1,explore | ${s.middle.toFixed(1)} | ${s.mean.toFixed(1)} | ${s.late.toFixed(1)} | ${s.long} | ${s.own.toFixed(1)} | ${(s.triangles / 1e6).toFixed(1)} | ${s.frames} |`,
          ),
      )
      save()
      say(from + leg, 'm', mean.toFixed(1), 'ms on average, slowest square', all[0].middle.toFixed(1))
    }
    report.footprint = await footprint(browser)
  } finally {
    await browser.close()
    await server.close()
  }
  console.log(lines.join('\n'))
}
// How much a visitor sees arriving. Files come from this machine, so the network has no part in it.
async function arriving() {
  const { leaps, sums, views, ways } = await import('./proof/arriving.mjs')
  const server = await serve(sides.new, 'speed')
  const browser = await launch()
  const only = option('part')?.split(',')
  const wants = (name) => !only || only.includes(name)
  try {
    const { page } = await open(browser, server.base, sides.new)
    sofar(
      `## What a visitor sees arriving, ${sides.new.name}, ${machine()}`,
      '',
      '| Way | Dots off, mean % | Middle | 95 % under | Worst | Between two whole pictures | Longest frame, ms |',
      '|---|---:|---:|---:|---:|---:|---:|',
    )
    for (const [name, points] of Object.entries(ways)) {
      if (!wants(name)) continue
      const list = views(points)
      await page.arrive(list[0])
      const got = await page.evaluate((o) => window.proof.arriving(o), {
        views: list,
        each: 10,
        every: 500,
        worst: 4,
      })
      const s = sums(got.list.map((p) => p.off)),
        floor = sums(got.floor)
      for (const [i, p] of got.pictures.entries())
        for (const kind of ['seen', 'whole'])
          writeFileSync(join(out, `${name}-${i + 1}-${kind}.jpg`), Buffer.from(p[kind], 'base64'))
      ;(report.arriving ??= {})[name] = {
        ...got,
        pictures: got.pictures.map(({ ms, off }) => ({ ms, off })),
      }
      sofar(
        `| ${name} | ${s.mean} | ${s.middle} | ${s.late} | ${s.worst} at second ${(got.pictures[0].ms / 1000).toFixed(1)} | ${floor.mean} | ${Math.max(...got.frames).toFixed(0)} |`,
      )
      save()
    }
    if (wants('leaps')) {
      sofar(
        '',
        '| Leap to | Seconds until it stays | Dots off at first, % | Longest frame, ms |',
        '|---|---:|---:|---:|',
      )
      let from = leaps.at(-1)
      for (const to of leaps) {
        const got = await page.evaluate((o) => window.proof.leap(o), {
          from: from.view,
          to: to.view,
          seconds: 8,
          least: 0.005,
        })
        ;(report.leaps ??= {})[to.name] = got
        sofar(
          `| ${to.name} | ${got.ready === null ? 'over 8' : (got.ready / 1000).toFixed(2)} | ${(100 * got.first).toFixed(1)} | ${got.longest.toFixed(0)} |`,
        )
        save()
        from = to
      }
      // What the slow ones waited for, a line for each quarter of a second.
      for (const [name, { ready, trace }] of Object.entries(report.leaps))
        if (ready === null || ready > 1000) {
          sofar('', `${name}: ms, pictures, too rough of seen, MB sent, asked, being read, come, early`)
          for (const [i, t] of trace.entries())
            if (i % 3 === 0 && t.ms < (ready ?? 8000) + 300)
              sofar(
                [t.ms, t.i, `${t.rough}/${t.seen}`, t.sent, t.asked, t.away, t.came, t.early].join(' '),
              )
        }
    }
    report.footprint = await footprint(browser)
  } finally {
    await browser.close()
    await server.close()
  }
  console.log(lines.join('\n'))
}
// Microseconds of every function in a CPU profile, by itself and with what it calls.
function times({ nodes, samples, timeDeltas }) {
  const byId = new Map(nodes.map((n) => [n.id, n])),
    parent = new Map(nodes.flatMap((n) => (n.children ?? []).map((c) => [c, n.id])))
  const label = (n) => {
    const { functionName, url, lineNumber } = n.callFrame
    return [
      functionName || '(no name)',
      url.replace(/^.*?\/\/[^/]+\//, '').replace(/\?.*/, '') + ':' + (lineNumber + 1),
    ]
  }
  const found = new Map()
  samples.forEach((id, i) => {
    const time = Math.max(0, timeDeltas[i + 1] ?? 0),
      seen = new Set()
    for (let at = id, first = true; at !== undefined; at = parent.get(at), first = false) {
      const [name, where] = label(byId.get(at)),
        key = name + ' ' + where
      const f = found.get(key) ?? { name, where, self: 0, total: 0 }
      found.set(key, f)
      if (first) f.self += time
      if (!seen.has(key)) f.total += time
      seen.add(key)
    }
  })
  return found
}

// Two ways to draw the same frame that should look alike. No slow reference, so it is
// quick, and every picture says something about the way it was drawn.
async function twins() {
  // The view from high up fills the memory of a hosted Mac, and what follows on the same
  // page takes minutes. So it comes last, and the page is opened again now and then.
  const views = lowFirst(option('at') || option('photos') || bench ? stills : wanted(stills))
  const shelf = createHttpServer((q, r) => {
    const name = q.url.slice(1)
    if (!name) return r.setHeader('content-type', 'text/html').end('<!doctype html>')
    const own = /^(judge|measure)\.js$/.test(name)
    if (own) r.setHeader('content-type', 'text/javascript')
    r.end(readFileSync(own ? join(root, 'tools/proof', name) : join(out, name)))
  })
  await new Promise((done) => shelf.listen(0, '127.0.0.1', done))
  const judge = await launch()
  const desk = await judge.newPage()
  await desk.goto(`http://127.0.0.1:${shelf.address().port}/`)
  await desk.addScriptTag({ type: 'module', url: '/judge.js' })
  await desk.waitForFunction(() => window.twins)
  report.twins = []
  for (const side of [sides.old, sides.new]) {
    if (side.side === 'old' && args.includes('--keep')) {
      if (views.every(({ name }) => existsSync(join(out, `old-${name}.png`)))) continue
    }
    const server = await createServer({
      root: side.path,
      cacheDir: join(side.path, '.test/proof-vite'),
      logLevel: 'error',
      server: { host: '127.0.0.1', hmr: false, ws: false, watch: null, fs: { strict: false } },
    })
    await server.listen()
    try {
      for (let i = 0; i < views.length; i += 8) {
        const browser = await launch()
        try {
          const { page, info } = await open(browser, server.resolvedUrls.local[0], side)
          report.size = info.size
          pictureWidth = info.size[0]
          say(side.side, 'open')
          for (const { name, view } of views.slice(i, i + 8)) {
            await page.arrive(view)
            const { picture } = await page.evaluate((o) => window.proof.stand(o), {
              view,
              frames: gpu ? 16 : 3,
            })
            writeFileSync(join(out, `${side.side}-${name}.png`), Buffer.from(picture, 'base64'))
            const found = side.side === 'new' ? await hold(name) : undefined
            say(
              side.side,
              name,
              ...(found ? [found.off.toFixed(2) + ' % off, worst', found.worst.toFixed(3)] : []),
            )
          }
        } finally {
          await browser.close()
        }
      }
    } finally {
      await server.close()
    }
  }
  await judge.close()
  shelf.close()
  console.log(lines.join('\n'))

  // Each place as soon as both pictures of it are there.
  async function hold(name) {
    const { sheet, ...found } = await desk.evaluate((o) => window.twins(o), {
      old: `/old-${name}.png`,
      now: `/new-${name}.png`,
      density: density(),
    })
    writeFileSync(join(out, `sheet-${name}.jpg`), Buffer.from(sheet, 'base64'))
    report.twins.push({ name, ...found })
    report.twins.sort((a, b) => b.worst - a.worst)
    save()
    sofar(
      `## Alike? ${sides.old.name} and ${sides.new.name}`,
      '',
      'Worst first. 0 is the same and 1 is black against white. The sheets show old, new and the difference eight times as strong.',
      '',
      '| Place | Worst patch | Whole picture | Pixels off by more than 8 of 255 | New minus old: red, green, blue | Where, in pixels |',
      '|---|---:|---:|---:|---:|---|',
      ...report.twins.map(
        (r) =>
          `| ${r.name} | ${r.worst.toFixed(3)} | ${r.mean.toFixed(4)} | ${r.off.toFixed(1)} % | ${r.shift.join(', ')} | ${r.places.map((p) => `${p.x},${p.y}`).join('; ')} |`,
      ),
    )
    return found
  }
}

async function looks() {
  // Software takes seconds for a frame. Enough there to see that all of it works.
  const short = ({ lead, frames, ...rest }) => ({
    ...rest,
    lead: 2,
    frames: frames.slice(lead - 2, lead + 3),
  })
  const names = {
    stills: wanted(stills),
    clips: args.includes('--stills') ? [] : wanted(clips).map((c) => (gpu ? c : short(c))),
  }
  const samples = { still: Number(option('samples') ?? 64), clip: Number(option('clipSamples') ?? 24) }
  const files = { old: {}, new: {}, 'old-true': {}, 'new-true': {} }
  const keep = (who, name, data) => {
    const file = `${who}-${name}.png`
    writeFileSync(join(out, file), Buffer.from(data, 'base64'))
    ;(files[who][name.split('.')[0]] ??= []).push(file)
  }
  const same = sides.old.sha === sides.new.sha
  if (drawn)
    for (const who of Object.keys(files))
      for (const { name, lead, frames } of [...names.stills, ...names.clips]) {
        const list = frames
          ? frames.map((_, i) => `${who}-${name}.${i}.png`).slice(lead)
          : [`${who}-${name}.png`]
        if (list.every((f) => existsSync(join(out, f)))) files[who][name] = list
      }
  for (const side of drawn ? [] : [sides.old, sides.new]) {
    const rules = patch('reference')
    const server = await createServer({
      root: side.path,
      cacheDir: join(side.path, '.test/proof-vite'),
      plugins: [rules],
      logLevel: 'error',
      server: { host: '127.0.0.1', hmr: false, ws: false, watch: null, fs: { strict: false } },
    })
    await server.listen()
    const base = server.resolvedUrls.local[0]
    try {
      for (const slow of side.side === 'new' && same ? [false] : [true, false]) {
        const mine = side.side + (slow ? '-true' : '')
        const ready = names.stills.map(({ name }) => `${mine}-${name}.png`)
        if (
          side.side === 'old' &&
          args.includes('--keep') &&
          ready.every((f) => existsSync(join(out, f)))
        ) {
          names.stills.forEach(({ name }, i) => (files[mine][name] = [ready[i]]))
          if (!slow) {
            const { width, ...kept } = JSON.parse(readFileSync(join(out, 'kept.json'), 'utf8'))
            pictureWidth = width
            Object.assign(report, kept)
          }
          continue
        }
        const browser = await launch()
        // The reference is always drawn the old way, by the version's own scene.
        const { page, info } = await open(browser, base, side, slow ? { finer: 4, plain: true } : {})
        pictureWidth = info.size[0]
        const who = side.side + (slow ? '-true' : '')
        say(who, 'open')
        if (gpu && !slow && names.stills.length)
          (report.arrival ??= {})[who] = await page.evaluate((o) => window.proof.arrival(o), {
            view: names.stills[0].view,
          })
        for (const { name, view } of names.stills) {
          let data
          if (bench) await page.arrive(view)
          if (slow)
            data = await page.evaluate((o) => window.proof.slowly(o), {
              view,
              time: 0,
              samples: samples.still,
            })
          else {
            const { picture, settled, ...cost } = await page.evaluate((o) => window.proof.stand(o), {
              view,
              frames: gpu ? 25 : 4,
            })
            data = picture
            ;((report.cost ??= {})[name] ??= {})[side.side] = { ...cost, own: median(cost.own) }
            if (!settled) (report.restless ??= []).push(`${side.name}: ${name}`)
          }
          keep(who, name, data)
        }
        for (const { name, lead, frames } of names.clips) {
          if (slow)
            for (let i = lead; i < frames.length; i++)
              keep(
                who,
                `${name}.${i}`,
                await page.evaluate((o) => window.proof.slowly(o), {
                  view: frames[i],
                  time: i * 33,
                  samples: samples.clip,
                }),
              )
          else
            (await page.evaluate((o) => window.proof.film(o), { frames, lead })).forEach((data, i) =>
              keep(who, `${name}.${lead + i}`, data),
            )
          say(who, name)
        }
        const memory = await page.evaluate(() => window.proof.memory())
        await browser.close()
        if (!slow) (report.opening ??= {})[side.side] = { ...info, memory }
        if (!slow && side.side === 'old')
          writeFileSync(
            join(out, 'kept.json'),
            JSON.stringify({ cost: report.cost, opening: report.opening, width: pictureWidth }),
          )
        if (slow) report.unmatched = { ...report.unmatched, [side.side]: rules.missing() }
      }
    } finally {
      await server.close()
    }
  }
  if (same) files['new-true'] = files['old-true']
  // An empty page of our own does the arithmetic.
  const browser = await chromium.launch(
    existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {},
  )
  const context = await browser.newContext()
  const shelf = createHttpServer((request, response) => {
    const name = new URL(request.url, 'http://shelf').pathname.slice(1)
    if (/\.\.|\/\//.test(name)) return response.writeHead(404).end()
    if (!name) {
      response.writeHead(200, { 'content-type': 'text/html' })
      return response.end('<script type="module" src="/judge.js"></script>')
    }
    const script = name.endsWith('.js')
    const file = script ? join(root, 'tools/proof', name) : join(out, name)
    if (!existsSync(file)) return response.writeHead(404).end()
    response.writeHead(200, { 'content-type': script ? 'text/javascript' : 'image/png' })
    response.end(readFileSync(file))
  })
  await new Promise((done) => shelf.listen(0, '127.0.0.1', done))
  const helpers = await Promise.all(
    [0, 1, 2].map(async () => {
      const page = await context.newPage()
      page.setDefaultTimeout(1200000)
      await page.goto(`http://127.0.0.1:${shelf.address().port}/`)
      await page.waitForFunction(() => window.cut)
      return page
    }),
  )
  const url = (f) => '/' + f
  const jobs = []
  report.stills = []
  report.clips = []
  const triple = (name, i) => ({
    pictures: { old: url(files.old[name][i]), new: url(files.new[name][i]) },
    references: { old: url(files['old-true'][name][i]), new: url(files['new-true'][name][i]) },
  })
  const stillJob = (name, i, label) => async (page) => {
    const o = triple(name, i)
    const row = {
      name: label,
      moving: label !== name,
      ...(await page.evaluate((o) => window.still(o), { ...o, density: density() })),
      files: o,
    }
    report.stills.push(row)
    const [x, y] = row.between.at
    const cut = (urls, x, y, size, zoom) =>
      page.evaluate((o) => window.cut(o), { urls, x, y, size, zoom })
    writeFileSync(
      join(out, `zoom-${label}.png`),
      Buffer.from(await cut([o.pictures.old, o.pictures.new, o.references.new], x, y, 96, 5), 'base64'),
    )
  }
  for (const { name } of names.stills) jobs.push(stillJob(name, 0, name))
  for (const { name, slow } of names.clips) {
    // The last frame of a movement is what a walking visitor sees.
    if (!slow) jobs.push(stillJob(name, files.old[name].length - 1, name + '-moving'))
    jobs.push(async (page) => {
      const all = files.old[name].map((_, i) => triple(name, i))
      const pick = (kind, side) => all.map((t) => t[kind][side])
      const group = (kind) => ({ old: pick(kind, 'old'), new: pick(kind, 'new') })
      report.clips.push({
        name,
        ...(await page.evaluate((o) => window.clip(o), {
          pictures: group('pictures'),
          references: group('references'),
        })),
      })
    })
  }
  await Promise.all(
    helpers.map(async (page) => {
      while (jobs.length) {
        await jobs.shift()(page)
        // Lets go of the pictures. They are large, and the browser keeps them.
        await page.reload()
        await page.waitForFunction(() => window.cut)
      }
    }),
  )
  const order = [
    ...names.stills.map((v) => v.name),
    ...names.clips.filter((v) => !v.slow).map((v) => v.name + '-moving'),
  ]
  report.stills.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name))
  // Sheets for a judge who must not know: one place, the reference in the middle,
  // the versions left and right by chance. Every fourth shows one version twice.
  const blind = join(out, 'blind')
  mkdirSync(blind, { recursive: true })
  const sheets = report.stills.flatMap((r, i) => [
    { ...r, left: randomInt(2) ? 'old' : 'new' },
    ...(i % 3 ? [] : [{ ...r, left: 'new', twice: true }]),
  ])
  for (let i = sheets.length - 1; i > 0; i--) {
    const k = randomInt(i + 1)
    ;[sheets[i], sheets[k]] = [sheets[k], sheets[i]]
  }
  const key = {}
  for (const [i, r] of sheets.entries()) {
    const right = r.twice || r.left === 'old' ? 'new' : 'old'
    const file = String(i + 1).padStart(2, '0') + '.png'
    const { pictures, references } = r.files
    const [x, y] = r.between.at
    const urls = [pictures[r.left], references.new, pictures[right]]
    const data = await helpers[0].evaluate((o) => window.cut(o), { urls, x, y, size: 96, zoom: 5 })
    writeFileSync(join(blind, file), Buffer.from(data, 'base64'))
    key[file] = { view: r.name, left: r.left, right }
  }
  writeFileSync(join(out, 'blind-key.json'), JSON.stringify(key, null, 1))
  await browser.close()
  shelf.close()
  const f = (n) => n.toFixed(3)
  write(
    `## Looks: ${sides.old.name} against ${sides.new.name}`,
    '',
    `Each version against ${same ? 'the same slow reference' : 'a slow reference of its own scene, because the two commits hold different things'}: ${samples.still} pictures a pixel (${samples.clip} in movement), four samples each, shapes four times finer than needed. On ${machine()}.`,
    '',
    '0 is identical and 1 is black against white, as FLIP counts what people see. "Worst patch" is the mean over the worst 32 × 32 pixels.',
    '',
    '| View | Old, whole | New, whole | Old, worst patch | New, worst patch | Old to new, worst 96 px |',
    '|---|---:|---:|---:|---:|---:|',
    ...report.stills.map(
      (r) =>
        `| ${r.name} | ${f(r.old.mean)} | ${f(r.new.mean)} | ${f(r.old.worst)} | ${f(r.new.worst)} | ${f(r.between.worst)} |`,
    ),
    '',
    'Change between frames that the reference does not make, in per cent of full brightness. "Slowly" moves by less than a pixel a frame and shows flicker alone. At full speed a wrong shape that moves counts too.',
    '',
    '| Movement | Old, whole | New, whole | Old, worst patch | New, worst patch | Old, largest jump | New, largest jump |',
    '|---|---:|---:|---:|---:|---:|---:|',
    ...report.clips.map(
      (r) =>
        `| ${r.name} | ${[r.old.mean, r.new.mean, r.old.worst, r.new.worst, r.old.jump, r.new.jump].map((n) => (100 * n).toFixed(2)).join(' | ')} |`,
    ),
  )
  for (const [who, a] of Object.entries(report.arrival ?? {}))
    write(
      '',
      `Standing still while ${who} finishes, over ${a.frames} frames: the largest change of a patch between two frames is ${(100 * a.worst).toFixed(2)}% of full brightness.`,
    )
  for (const r of report.restless ?? []) write('', `The picture never came to rest: ${r}`)
  if (report.unmatched)
    for (const [side, list] of Object.entries(report.unmatched))
      for (const m of list) write('', `Not made finer in the reference of ${side}: ${m}`)
}

try {
  await { speed, looks, scale, load, cost, twins, profile, roam, arriving }[mode]()
} finally {
  report.faults = { old: [...faults.old], new: [...faults.new] }
  for (const [side, list] of Object.entries(report.faults))
    for (const e of list) write('', `Error in ${side}: ${e}`)
  // Places whose pieces were not all there, or coarser because the room was too small.
  const short = (report.pieces ?? []).filter((p) => p.missed || p.ms === undefined || p.strain > 1)
  if (report.pieces)
    write(
      '',
      `Pieces: at ${report.pieces.length - short.length} of ${report.pieces.length} arrivals everything was there at its fineness.`,
      ...short.map(
        (p) =>
          `- x ${p.x.toFixed(0)}, z ${p.z.toFixed(0)}, y ${p.y.toFixed(0)}: ${p.missed ?? 0} missed after ${p.frames} frames, strain ${p.strain?.toFixed(2)}`,
      ),
    )
  save()
}
