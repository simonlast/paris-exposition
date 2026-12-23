// Pictures of a built commit, as a visitor sees them, for looking over a release.
// node tools/releasePictures.mjs <commit> <list> [--gpu] [--out=.test/releases/<commit>] [--only=a,b]
//
// The list is a text file with one name=#address on each line. Every picture opens
// the site anew, waits until it stands still, and is saved as <name>.jpg. What the
// browser complained about is in console.txt, and how long each took in times.txt.
// With --first every view is also kept as it looked 1.5 s after opening.
// With --bare only the scene shows, without the interface over it.
// units.txt names the programs that read the most pictures in one shader stage: a card
// has to allow 16, and most Macs allow no more. Counted from the text, so rather too many.
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'

const args = process.argv.slice(2)
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const [commit, list] = args.filter((a) => !a.startsWith('--'))
if (!list) throw new Error('usage: releasePictures.mjs <commit> <list of name=#address>')
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim()
const gpu = args.includes('--gpu')
const only = option('only')?.split(',')
const views = readFileSync(list, 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('//'))
  .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)])
  .filter(([name]) => !only || only.includes(name))

const sha = git('rev-parse', commit + '^{commit}')
const out = resolve(option('out') ?? '.test/releases/' + sha.slice(0, 8))
mkdirSync(out, { recursive: true })
const tree = resolve('.test/proof-trees', sha.slice(0, 12))
if (!existsSync(tree)) {
  git('worktree', 'prune')
  git('worktree', 'add', '--force', '--quiet', '--detach', tree, sha)
}
if (!existsSync(join(tree, 'node_modules'))) {
  if (git('diff', '--name-only', sha, '--', 'package-lock.json'))
    execFileSync('npm', ['ci', '--ignore-scripts'], { cwd: tree, stdio: 'inherit' })
  else symlinkSync(resolve('node_modules'), join(tree, 'node_modules'))
}
if (!existsSync(join(tree, 'dist/index.html')))
  execFileSync(join(tree, 'node_modules/.bin/vite'), ['build', '--base=./'], {
    cwd: tree,
    stdio: 'inherit',
  })

const site = await preview({
  root: tree,
  configFile: false,
  logLevel: 'error',
  build: { outDir: join(tree, 'dist') },
  preview: { host: '127.0.0.1', port: +(option('port') ?? 5390) },
})
const base = site.resolvedUrls.local[0]
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const said = join(out, 'console.txt'),
  took = join(out, 'times.txt'),
  units = join(out, 'units.txt')
if (!only) for (const file of [said, took, units]) writeFileSync(file, '')
const note = (file, text) => {
  console.log(text)
  appendFileSync(file, text + '\n')
}
let failed = 0
// Runs in the page before anything else.
function keepPrograms() {
  const programs = new Set(),
    { linkProgram } = WebGL2RenderingContext.prototype
  WebGL2RenderingContext.prototype.linkProgram = function (program) {
    programs.add([this, program])
    return linkProgram.call(this, program)
  }
  window.programsByPictures = () =>
    [...programs]
      .filter(([gl, program]) => gl.getProgramParameter(program, gl.LINK_STATUS))
      .map(([gl, program]) => {
        const text = { vertex: '', fragment: '' }
        for (const shader of gl.getAttachedShaders(program) ?? [])
          text[
            gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.VERTEX_SHADER ? 'vertex' : 'fragment'
          ] = gl.getShaderSource(shader)
        const found = { vertex: 0, fragment: 0, all: 0, names: [] }
        for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
          const { name, type, size } = gl.getActiveUniform(program, i)
          // The kinds of sampler of WebGL 2.
          const samples =
            (type >= 0x8b5e && type <= 0x8b62) ||
            [
              0x8dc1, 0x8dc4, 0x8dc5, 0x8dca, 0x8dcb, 0x8dcc, 0x8dcf, 0x8dd2, 0x8dd3, 0x8dd4, 0x8dd7,
            ].includes(type)
          if (!samples) continue
          const word = RegExp('\\b' + name.replace(/\[.*/, '').split('.').pop() + '\\b', 'g')
          for (const stage of ['vertex', 'fragment'])
            if ((text[stage].match(word)?.length ?? 0) > 1) found[stage] += size
          found.all += size
          found.names.push(name)
        }
        const shader = text.fragment.match(/#define SHADER_NAME (.*)/)?.[1] ?? 'without a name'
        return { ...found, names: found.names.join(' '), shader }
      })
      .sort((a, b) => Math.max(b.vertex, b.fragment) - Math.max(a.vertex, a.fragment) || b.all - a.all)
}
try {
  for (const [name, address] of views) {
    const start = Date.now()
    const page = await browser.newPage({
      viewport: { width: 1600, height: 1000 },
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(600000)
    page.on('pageerror', (e) => note(said, `${name}: error: ${e.message}`))
    page.on('requestfailed', (r) => note(said, `${name}: not loaded: ${r.url().replace(base, '')}`))
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type()))
        note(said, `${name}: ${m.type()}: ${m.text().slice(0, 400)}`)
    })
    await page.addInitScript(keepPrograms)
    try {
      await page.goto(base + address)
      await page.waitForSelector('#load[hidden]', { state: 'attached' })
      if (args.includes('--bare'))
        await page.addStyleTag({
          content: 'body *{visibility:hidden!important}#view{visibility:visible!important}',
        })
      // Pictures and finer shapes still arrive. Flags and water never rest, so not for ever.
      let last, picture, looks
      for (looks = 1; looks <= (gpu ? 6 : 1); looks++) {
        await page.waitForTimeout(gpu ? 1500 : 4000)
        last = picture
        picture = await page.screenshot({ type: 'jpeg', quality: 90 })
        // Beside the last one it shows what came late: --first keeps it.
        if (looks === 1 && args.includes('--first'))
          writeFileSync(join(out, name + '-first.jpg'), picture)
        if (last?.equals(picture)) break
      }
      writeFileSync(join(out, name + '.jpg'), picture)
      const size = Math.round(picture.length / 1024)
      // A black picture of this size packs to less than 40 KB.
      if (size < 40) failed++
      note(
        took,
        `${name}: ${((Date.now() - start) / 1000).toFixed(0)} s, ${size} KB${size < 40 ? ', LOOKS EMPTY' : ''}, ${looks > 6 ? 'still changing after 9 s' : `at rest after ${looks} looks`}`,
      )
      const heavy = await page.evaluate(() => window.programsByPictures().slice(0, 4))
      for (const { shader, vertex, fragment, all, names } of heavy)
        note(
          units,
          `${name}: ${shader}: ${vertex} vertex, ${fragment} fragment, ${all} in all: ${names}`,
        )
    } catch (error) {
      failed++
      note(
        took,
        `${name}: FAILED after ${((Date.now() - start) / 1000).toFixed(0)} s: ${error.message.slice(0, 300)}`,
      )
    }
    await page.close()
  }
} finally {
  await browser.close()
  await site.close()
}
console.log(views.length - failed, 'of', views.length, 'drawn, in', out)
process.exitCode = failed ? 1 : 0
