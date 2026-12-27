// Compare the cost of this checkout with main and with M95, the last build
// timed on the M5, at fixed walking views. Runs anywhere: a cloud container
// draws in software, a GitHub Mac runner draws on a real Apple GPU.
// See docs/performance.md for what the estimate can and cannot tell you.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
  rmSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { installMeter, openWalk, drawView, countPipelines } from './perfPage.mjs'
import { installPipelines } from './perfPipelines.js'
import { views, reference, judge, report } from './perfModel.mjs'

const option = (name) =>
  process.argv.find((arg) => arg.startsWith('--' + name + '='))?.slice(name.length + 3)
const root = realpathSync(resolve(import.meta.dirname, '..'))
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const only = option('views')?.split(',')
const hardware = process.argv.includes('--gpu')
const every = hardware || process.argv.includes('--all')
const chosen = views.filter((v) => (only ? only.includes(v.name) : every || v.quick))
if (!chosen.length) throw Error('Unknown view. Use ' + views.map((v) => v.name).join(', '))
const out = join(root, '.test/perf')
mkdirSync(out, { recursive: true })

if (!option('base')) git('fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main')
// Judge only this branch's work, even when main has moved on since.
const base = option('base') ?? git('merge-base', 'HEAD', 'origin/main')
const behind = Number(git('rev-list', '--count', 'HEAD..origin/main'))
if (behind && !option('base'))
  console.log(`Main has ${behind} newer commits. Merge it in first to judge the combined total.`)
function checkout(revision) {
  let sha
  try {
    sha = git('rev-parse', '--verify', '--quiet', revision + '^{commit}')
  } catch {
    git('fetch', '-q', '--depth=1', 'origin', revision)
    sha = git('rev-parse', 'FETCH_HEAD')
  }
  const path = join(out, 'tree-' + sha.slice(0, 12))
  if (!existsSync(join(path, 'package.json'))) {
    rmSync(path, { recursive: true, force: true })
    git('worktree', 'prune')
    git('worktree', 'add', '--quiet', '--detach', path, sha)
  }
  if (!existsSync(join(path, 'node_modules'))) {
    // Share the installed packages unless the two builds pin different ones.
    if (git('diff', '--name-only', sha, '--', 'package-lock.json'))
      execFileSync('npm', ['ci', '--ignore-scripts'], { cwd: path, stdio: 'inherit' })
    else symlinkSync(realpathSync(join(root, 'node_modules')), join(path, 'node_modules'))
  }
  return { path, sha }
}
const builds = [
  { name: 'm95', ...checkout(reference) },
  { name: 'main', ...checkout(base) },
  { name: 'this', path: root, sha: git('rev-parse', 'HEAD') },
]
// Three scenes exceed the memory of the hosted Mac, which then pages and
// slows at random. There, compare with M95 alone and leave main to containers.
if (hardware) builds.splice(1, 1)
// Identical revisions need no second page.
const dirty = git(
  'status',
  '--porcelain',
  '--untracked-files=normal',
  '--',
  'src',
  'public',
  'package-lock.json',
)
if (!dirty && !hardware && builds[2].sha === builds[1].sha)
  console.log('This checkout is identical to ' + base)

// --gpu refuses software rendering, for the Mac runner.
// One browser each, so every build has its own GPU process to charge.
const launch = () =>
  chromium.launch({
    ...(hardware ? { channel: 'chromium' } : {}),
    ...(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}),
    args: hardware
      ? ['--use-angle=metal', '--ignore-gpu-blocklist']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
const failures = []
const clock = Date.now()
const lap = (t) => process.env.PERF_TRACE && console.log(((Date.now() - clock) / 1000).toFixed(1), t)
try {
  const open = async (build) => {
    build.browser = await launch()
    build.server = await createServer({
      root: build.path,
      cacheDir: join(out, 'vite-' + build.name),
      logLevel: 'error',
      server: { host: '127.0.0.1', hmr: false, watch: null, fs: { strict: false } },
    })
    await build.server.listen()
    const page = await build.browser.newPage({
      viewport: { width: 1440, height: 932 },
      deviceScaleFactor: 2,
    })
    page.setDefaultTimeout(600000)
    page.on('pageerror', (e) => failures.push(build.name + ': ' + e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') failures.push(build.name + ': ' + m.text().slice(0, 300))
    })
    await page.addInitScript(installPipelines)
    await page.addInitScript(installMeter)
    await page.route('**/perf.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<body style="margin:0"><canvas id="view" style="width:1440px;height:932px"></canvas></body>',
      }),
    )
    await page.goto(build.server.resolvedUrls.local[0] + 'perf.html')
    build.page = page
    build.views = {}
    // Vite compiles the source on the first visit. Time the second, alone.
    await page.evaluate(openWalk)
    await page.reload()
  }
  await Promise.all(builds.map(open))
  for (const build of builds) {
    // Keep the faster of two loads. A single one varies by a fifth.
    const first = await build.page.evaluate(openWalk)
    await build.page.reload()
    build.info = await build.page.evaluate(openWalk)
    build.info.load = Math.min(first.load, build.info.load)
    build.system = await build.browser.newBrowserCDPSession()
    console.log(
      `${build.name} ${build.sha.slice(0, 12)} loaded in ${(build.info.load / 1000).toFixed(1)} s`,
    )
  }
  const { renderer } = builds[0].info
  console.log(renderer)
  const software = /swiftshader|llvmpipe/i.test(renderer)
  if (hardware && software) throw Error('No GPU here: the browser fell back to software rendering')
  // Software drawing is charged by processor time, which a busy host does
  // not inflate the way it inflates elapsed time.
  const processor = async ({ system }) =>
    (await system.send('SystemInfo.getProcessInfo')).processInfo
      .filter((p) => p.type === 'GPU')
      .reduce((n, p) => n + p.cpuTime * 1000, 0)
  const rounds = Number(option('rounds') ?? (software ? 2 : 8))
  const frames = software ? 1 : 10
  const pixels = software ? 500000 : 2400000
  const time = async (build, view, count) => {
    const before = await processor(build)
    const sample = await build.page.evaluate(drawView, { pose: view.pose, pixels, frames: count })
    return { ...sample, ms: software ? (await processor(build)) - before : sample.wall }
  }
  // M95 never changes. Keep its timings for later runs in this checkout and
  // redraw one view of it, to correct for a different or busier machine.
  const key = [reference, renderer, pixels].join(' ')
  const cacheFile = join(out, 'm95.json')
  let saved = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {}
  if (!software || saved.key !== key || process.argv.includes('--fresh')) saved = { key, views: {} }
  const anchor = chosen.find((v) => saved.views[v.name])
  let drift = 1
  for (const view of anchor ? [anchor, ...chosen.filter((v) => v !== anchor)] : chosen) {
    const reuse = saved.views[view.name] && view !== anchor
    const drawn = reuse ? builds.slice(1) : builds
    const samples = new Map(drawn.map((b) => [b, []]))
    // The first frame at a view refreshes the sun map and uploads textures.
    await Promise.all(drawn.map((build) => time(build, view, 1)))
    lap('warm ' + view.name)
    // Alternate the builds, so a slow spell reaches all of them.
    for (let round = 0; round < rounds; round++)
      for (const build of round % 2 ? [...drawn].reverse() : drawn)
        samples.get(build).push(await time(build, view, frames))
    for (const [build, rows] of samples) {
      const { calls, triangles } = rows.at(-1)
      const ms = Math.min(...rows.map((r) => r.ms))
      const pipelines = await build.page.evaluate(countPipelines, { pose: view.pose, pixels })
      build.views[view.name] = { ms, calls, triangles, pipelines }
    }
    if (reuse) {
      const old = saved.views[view.name]
      builds[0].views[view.name] = { ...old, ms: old.ms * drift }
    } else if (view === anchor) drift = builds[0].views[view.name].ms / saved.views[view.name].ms
    else saved.views[view.name] = builds[0].views[view.name]
    console.log(
      view.name.padEnd(12) +
        builds.map((b) => `${b.name} ${b.views[view.name].ms.toFixed(0)} ms`).join('  '),
    )
  }
  // A corrected copy would compound the drift, so store only what was drawn.
  writeFileSync(cacheFile, JSON.stringify(saved))
  for (const build of builds) build.memory = await build.page.evaluate(() => window.meter.memory())
  const result = judge(builds, chosen, software)
  result.failures.push(...new Set(failures))
  const text = report(result, { renderer, software, base, dirty: !!dirty, builds })
  console.log('\n' + text)
  writeFileSync(join(out, 'report.md'), text)
  writeFileSync(
    join(out, 'report.json'),
    JSON.stringify(
      {
        renderer,
        base,
        dirty: !!dirty,
        ...result,
        builds: builds.map(({ page, server, browser, system, path, ...b }) => b),
      },
      null,
      2,
    ),
  )
  if (result.failures.length) process.exitCode = 1
} finally {
  for (const build of builds) {
    await build.browser?.close()
    await build.server?.close()
  }
}
