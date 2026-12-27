// The benchmark of the renderer: today's drawing and Marquetry, the new core, at the same places of
// the same scene, by speed and by closeness to full detail. See docs/bench.md.
//
//   node tools/bench.mjs [commit] [--new='?core=new']        minutes, without a Mac
//   node tools/bench.mjs [commit] --gpu                      everything, on a Mac
//   node tools/bench.mjs --add=<folder> [--note='...']       put a result in the history
//                        [--expected='...']                what it was meant to do
//   node tools/bench.mjs --page                              rebuild docs/bench.html, after a new
//                        line in docs/bench/mini.json too: each version's times on the Mac mini
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { costs, summary } from './proof/score.mjs'
import { page } from './proof/scorePage.mjs'

const root = resolve(import.meta.dirname, '..')
const args = process.argv.slice(2)
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim()
const read = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined)
const book = join(root, 'docs/bench.json')

// What is new wins, and what it lacks stays. Places go by their name.
const merge = (was, now) => {
  if (now === undefined || now === null) return was
  if (Array.isArray(now)) {
    const rest = (was ?? []).filter((a) => !now.some((b) => b.name === a.name))
    return [
      ...now.map((b) =>
        merge(
          was?.find((a) => a.name === b.name),
          b,
        ),
      ),
      ...rest,
    ]
  }
  if (typeof now !== 'object') return now
  return Object.fromEntries(
    [...new Set([...Object.keys(was ?? {}), ...Object.keys(now)])].map((k) => [
      k,
      merge(was?.[k], now[k]),
    ]),
  )
}

const rebuild = () => {
  const list = read(book) ?? []
  // Small pictures of the places lie beside the page. Any run brings the newest ones.
  for (const p of list.flatMap((e) => e.places))
    if (existsSync(join(root, `docs/bench/${p.name}.jpg`))) p.picture = `bench/${p.name}.jpg`
  writeFileSync(join(root, 'docs/bench.html'), page(list, read(join(root, 'docs/bench/mini.json'))))
}
async function shrink(from, to) {
  mkdirSync(to, { recursive: true })
  const path = '/opt/pw-browsers/chromium'
  const browser = await chromium.launch(existsSync(path) ? { executablePath: path } : {})
  const tab = await browser.newPage()
  for (const file of readdirSync(from).filter((f) => /^new-(?!.*\.\d+\.)/.test(f))) {
    const small = await tab.evaluate(
      async (data) => {
        const image = await createImageBitmap(await (await fetch(data)).blob())
        const canvas = new OffscreenCanvas(600, Math.round((600 * image.height) / image.width))
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
        const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 })
        return [...new Uint8Array(await blob.arrayBuffer())]
      },
      'data:image/png;base64,' + readFileSync(join(from, file), 'base64'),
    )
    writeFileSync(join(to, file.slice(4, -4) + '.jpg'), Buffer.from(small))
  }
  await browser.close()
}
if (option('add')) {
  // A run that says where a frame goes (proof.mjs cost) joins the attempt it measured.
  const spent = read(join(option('add'), 'report.json'))
  const entry = read(join(option('add'), 'bench.json')) ?? costs(spent)
  for (const k of ['note', 'expected']) if (option(k)) entry[k] = option(k)
  delete entry.text
  const pictures = join(option('add'), 'pictures')
  if (existsSync(pictures)) await shrink(pictures, join(root, 'docs/bench'))
  const list = read(book) ?? []
  const known = list.findIndex((e) => e.id === entry.id)
  // The looks and the speed of one attempt come from two jobs.
  if (known < 0) list.push(entry)
  else list[known] = merge(list[known], entry)
  writeFileSync(book, JSON.stringify(list, null, 1) + '\n')
  rebuild()
} else if (args.includes('--page')) rebuild()
else {
  const gpu = args.includes('--gpu')
  const sha = git(
    'rev-parse',
    '--short=8',
    (args.find((a) => !a.startsWith('--')) ?? 'HEAD') + '^{commit}',
  )
  const now = option('old') ?? ''
  const next = option('new') ?? (gpu ? '?core=new' : '?core=ready')
  // The reference and today's drawing stay as long as nothing but the renderer changed.
  const scene = git('ls-tree', '-r', sha, 'src', 'public')
    .split('\n')
    .filter((l) => !l.includes('\tsrc/renderer/'))
    .join('\n')
  const key = createHash('sha256').update(scene).digest('hex').slice(0, 10)
  const versions = [`--old=${sha}${now}`, `--new=${sha}${next}`, '--bench']
  const run = (mode, name, ...more) => {
    const { status } = spawnSync(
      process.execPath,
      [join(root, 'tools/proof.mjs'), mode, ...versions, `--name=${name}`, ...more],
      { cwd: root, stdio: 'inherit' },
    )
    if (status) process.exitCode = 1
    return read(join(root, '.test/proof', name, 'report.json'))
  }
  const quick = ['garden', 'flower-bed-back', 'crossing', 'cours', 'esplanade'].join()
  const part = option('part')
  // To climb on: four telling places and the flight that used to freeze, first their speed
  // and then today's pictures beside the new ones. Not for the history.
  if (part === 'short') {
    const some = 'esplanade,garden,cours,map'
    run(
      'speed',
      option('name') ?? 'short',
      '--gpu',
      `--only=${some},rise`,
      `--minutes=${option('minutes') ?? 10}`,
      `--pause=${option('pause') ?? 0}`,
    )
    run('twins', (option('name') ?? 'short') + '-looks', '--gpu', `--only=${some}`)
    process.exit()
  }
  const out = join(root, '.test/bench', option('name') ?? 'result')
  mkdirSync(out, { recursive: true })
  const looks =
    part === 'speed' || part === 'scale'
      ? undefined
      : gpu
        ? run('looks', 'bench-looks', '--gpu', '--samples=32', '--clipSamples=12')
        : run(
            'looks',
            'bench-' + key,
            '--keep',
            '--stills',
            '--window=480x311',
            '--samples=8',
            `--only=${option('only') ?? quick}`,
          )
  const speed =
    gpu && part !== 'looks' && part !== 'scale'
      ? run('speed', 'bench-speed', '--gpu', `--minutes=${option('minutes') ?? 50}`)
      : undefined
  // How both do as the scene grows: today's triangles and nine times as many.
  const scale =
    part === 'scale'
      ? run(
          'scale',
          'bench-scale',
          '--gpu',
          '--near=0,94,60',
          '--detail=1,3',
          '--only=garden,crossing,esplanade',
        )
      : undefined
  const entry = summary({ sha, now, next, gpu, looks, speed, scale, date: new Date().toISOString() })
  writeFileSync(join(out, 'bench.json'), JSON.stringify(entry, null, 1))
  if (looks) {
    const from = join(root, '.test/proof', gpu ? 'bench-looks' : 'bench-' + key)
    cpSync(from, join(out, 'pictures'), {
      recursive: true,
      filter: (f) => !/-true-|\.\d+\.png$/.test(f),
    })
  }
  writeFileSync(join(out, 'report.md'), entry.text + '\n')
  console.log(entry.text)
}
