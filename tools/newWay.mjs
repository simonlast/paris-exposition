// Photo comparisons with Marquetry, the way the site draws. On a Mac with --gpu, or in software
// in a cloud container, where the scene opens in about 4 minutes and a photograph takes some more.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { folder } from './library.mjs'

const shared = '/mnt/project-files'

/** Say `--old` for the way before it, for as long as that is there. */
export const newWay = !process.argv.includes('--old')
const gpu = process.argv.includes('--gpu')
/**
 * For tools that anybody runs all day (openStage). In software a photograph takes a quarter of an
 * hour and more this way, against some minutes, so there it has to be asked for with `--new`.
 */
export const asTheSite = newWay && (gpu || process.argv.includes('--new'))

/** Before the server is made: which files it hands to the page. */
export function prepareNewWay() {
  if (!newWay) return
  process.env.MARQUETRY = '1'
  // The page cuts what changed since itself. To cut the whole fair takes ten minutes and more.
  process.env.LIBRARY ??= 'near'
  if (!existsSync(join(folder, 'made.json')) && existsSync(shared)) {
    const newest = readdirSync(shared)
      .filter((name) => name.startsWith('library-'))
      .sort()
      .at(-1)
    if (newest) {
      const parts = readdirSync(join(shared, newest)).filter((name) => name.startsWith('part-'))
      const cache = dirname(folder)
      mkdirSync(cache, { recursive: true })
      console.log(`Taking the cut shapes from ${join(shared, newest)}`)
      execFileSync('sh', [
        '-c',
        'out=$1; shift; cat "$@" | tar xf - -C "$out"',
        'sh',
        cache,
        ...parts.sort().map((name) => join(shared, newest, name)),
      ])
    }
  }
  if (gpu) return
  const { MemTotal, SwapTotal } = Object.fromEntries(
    [...readFileSync('/proc/meminfo', 'utf8').matchAll(/^(\w+): +(\d+)/gm)].map(([, k, v]) => [k, +v]),
  )
  if (MemTotal + SwapTotal < 20e6)
    console.warn(
      'This may run out of memory. As root: fallocate -l 6G /tmp/swap && chmod 600 /tmp/swap && ' +
        'mkswap /tmp/swap && swapon /tmp/swap',
    )
}

/** What the browser is started with. */
export const browserArgs = [
  ...(gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : [
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--js-flags=--expose-gc',
      ]),
  ...(!newWay ? [] : ['--enable-unsafe-webgpu']),
  ...(!newWay || gpu
    ? []
    : ['--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--disable-gpu-watchdog']),
]

/** The address of a page of a tool, such as match-score.html. */
export const pageOf = (name) => name + (newWay ? '?gpu&core=new' : '')

/** Before the page is opened. */
export async function preparePage(page) {
  // The scene looks for this once, when it is loaded. Software can't show what WebGPU draws on
  // a canvas, so nothing is shown and it is read.
  if (newWay)
    await page.addInitScript(() => {
      const none = () => {}
      window.renderProbe = { begin: none, end: none, frame: none, present: none, unseen: true }
    })
  if (newWay && !gpu) await page.addInitScript({ path: join(import.meta.dirname, 'soft.js') })
}
