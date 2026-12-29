// A small version of every large picture, made with every build and shipped in one
// file. The site opens with these and fetches a full picture once the view can show
// more of it. See src/renderer/pictures.ts and src/renderer/keep.ts.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { basename, join, relative, sep } from 'node:path'
import { halved } from '../src/renderer/halved.ts'
import { firstNeeds, soft } from './library.mjs'
import { opening } from './packedFiles.mjs'

// No side is longer. Pictures up to twice this size come whole at once.
export const longest = 256
// And smaller where nobody at the gate can see more, as the Mac found out (tools/firstPage.js), and where the
// full picture is there before the door opens. What nobody asks for before that isn't in the first file at all.
// A second file has all of them in the usual size, for whoever walks on or begins elsewhere.
const tiniest = 64
const version = 2
// The two of the ground lie under everybody's feet, seven layers of 1,024 dots one above the other.
// The first picture shows them at half their size, a quarter of 10 MB, and the rest comes behind the
// open door. See src/ground/textures.ts.
const halfway = new Set(['ground/colour.jpg', 'ground/relief.jpg'])

// Numbers and not colours: averaged as they are, as the card does. A wrong guess
// costs only time, because the site then fetches the full picture at once.
const plain = /normal|nor_gl|shade|tone|arm|rough|relief|slope|height|mask/i
function* pictures(root) {
  for (const base of ['public', 'src'])
    for (const entry of readdirSync(join(root, base), { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || !/\.(webp|jpe?g|png)$/i.test(entry.name)) continue
      const path = join(entry.parentPath, entry.name)
      const name = relative(join(root, base), path).replaceAll(sep, '/')
      // The archive is not part of the scene.
      if (name.startsWith('photos/')) continue
      // A build gives those in src an address of its own that ends in their name.
      yield { path, key: base === 'public' ? name : basename(name) }
    }
}

/** What the gate needs of the small pictures. */
const needs = () => ({
  // What nobody sees from there can be as small as what comes in full before the door opens. What is
  // `soft` shows a little.
  full: [...firstNeeds('pictures'), ...firstNeeds('covered').filter((name) => !soft.includes(name))],
  halved: firstNeeds('halved'),
  // By name, what is asked for before the door opens. Without a list that is all.
  small: firstNeeds('small'),
})
/**
 * The small pictures that the gate needs behind each other in `file`, all of them in `rest`, and for each where it
 * lies in both and how it was. Those that the gate needs less of are smaller still in the first.
 */
export async function smallPictures(root, { full: inFull, halved: less, small = [] } = needs()) {
  const early = small.length ? new Set(small) : undefined
  const full = new Set(inFull)
  const { default: sharp } = await import('sharp')
  const store = join(root, 'node_modules/.cache/small')
  mkdirSync(store, { recursive: true })
  const list = [...pictures(root)]
  const often = new Map()
  for (const { key } of list) often.set(key, (often.get(key) ?? 0) + 1)
  // Two of one name cannot be told apart, so they come whole.
  const queue = list.filter(({ key }) => often.get(key) === 1)
  const made = []
  const bench = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { path, key } = next
      const { width, height } = await sharp(path).metadata()
      const half = halfway.has(key)
      const times = half ? 1 : Math.ceil(Math.log2(Math.max(width, height) / longest))
      if (times < 2 && !half) continue
      const colour = !plain.test(key)
      const at = (times) =>
        smaller({ path, key, width, height, times, colour, quality: half ? 80 : 90 }, store, sharp)
      const least = Math.floor(Math.log2(Math.max(width, height) / tiniest))
      const enough = half ? times : Math.min(least, full.has(key) ? least : (less[key] ?? times))
      const here = Math.max(times, enough)
      made.push({
        ...{ key, width, height, colour, times: here },
        // The ground lies under whoever stands at the gate.
        data: !early || early.has(key) || half ? await at(here) : undefined,
        usual: { times, data: await at(times) },
      })
    }
  }
  await Promise.all(Array.from({ length: availableParallelism() }, bench))
  // The page reads them as they come. Nothing is built from the ground's, so those come last.
  made.sort((a, b) => halfway.has(a.key) - halfway.has(b.key) || (a.key < b.key ? -1 : 1))
  const places = {}
  let at = 0
  for (const { key, data, times, width, height, colour } of made) {
    places[key] = [...(data ? [at, data.length, times] : [-1, 0, 0]), width, height, +colour]
    at += data?.length ?? 0
  }
  // Whoever comes from the gate lacks those most that weren't in the first file.
  const behind = made.toSorted((a, b) => !!a.data - !!b.data)
  at = 0
  for (const { key, usual } of behind) {
    places[key].push(at, usual.data.length, usual.times)
    at += usual.data.length
  }
  return {
    file: Buffer.concat(made.flatMap(({ data }) => data ?? [])),
    rest: Buffer.concat(behind.map(({ usual }) => usual.data)),
    places,
  }
}
/** One halved so many times, from `store` if it is there. */
async function smaller({ path, key, width, height, times, colour, quality }, store, sharp) {
  const usual = Math.ceil(Math.log2(Math.max(width, height) / longest))
  const mark = createHash('sha256')
    .update(`${version} ${key} ${quality === 80 ? quality : ''}${times > usual ? ` ${times}` : ''}`)
    .update(readFileSync(path))
  const file = join(store, mark.digest('hex').slice(0, 32) + '.webp')
  if (!existsSync(file)) {
    // The site ignores colour profiles too.
    const raw = await sharp(path, { ignoreIcc: true })
      .toColourspace('srgb')
      .ensureAlpha()
      .raw()
      .toBuffer()
    if (raw.length !== width * height * 4) throw Error('Cannot read ' + path)
    const small = halved(raw, width, height, times, colour)
    const data = await sharp(small.data, {
      raw: { width: small.width, height: small.height, channels: 4 },
    })
      .webp({ quality, alphaQuality: 100, exact: true, smartSubsample: true })
      .toBuffer()
    writeFileSync(file + process.pid, data)
    renameSync(file + process.pid, file)
  }
  return readFileSync(file)
}

// Gives the site the small pictures in a build, and none while developing.
export function small() {
  const name = 'virtual:small-pictures'
  let root, building
  return {
    name: 'small-pictures',
    configResolved(config) {
      root = config.root
      building = config.command === 'build' || process.env.SMALL_PICTURES === '1'
    },
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    async load(id) {
      if (id !== '\0' + name) return
      if (!building) return `export const url = '', rest = '', places = {}`
      // Whoever makes the list of what is asked for at the gate has to have all there (makeFirst.mjs).
      const { file, rest, places } = await smallPictures(
        root,
        process.env.SMALL_PICTURES === '1' ? { ...needs(), small: [] } : needs(),
      )
      const path = join(root, 'node_modules/.cache/small/pictures.bin')
      const second = join(root, 'node_modules/.cache/small/allPictures.bin')
      writeFileSync(path, file)
      writeFileSync(second, rest)
      opening.scene.add(path)
      return `export { default as url } from ${JSON.stringify(path + '?url&no-inline')}
export { default as rest } from ${JSON.stringify(second + '?url&no-inline')}
export const places = ${JSON.stringify(places)}`
    },
  }
}
