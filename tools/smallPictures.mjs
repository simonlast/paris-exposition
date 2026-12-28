// A small version of every large picture, made with every build and shipped in one
// file. The site opens with these and fetches a full picture once the view can show
// more of it. See src/renderer/pictures.ts and src/renderer/keep.ts.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { basename, join, relative, sep } from 'node:path'
import { halved } from '../src/renderer/halved.ts'
import { opening } from './packedFiles.mjs'

// No side is longer. Pictures up to twice this size come whole at once.
export const longest = 256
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

/** All small pictures behind each other, and for each where it lies and how it was. */
export async function smallPictures(root) {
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
      const quality = half ? 80 : 90
      const mark = createHash('sha256')
        .update(`${version} ${key} ${half ? quality : ''}`)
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
        const small = halved(raw, width, height, times, !plain.test(key))
        const data = await sharp(small.data, {
          raw: { width: small.width, height: small.height, channels: 4 },
        })
          .webp({ quality, alphaQuality: 100, exact: true, smartSubsample: true })
          .toBuffer()
        writeFileSync(file + process.pid, data)
        renameSync(file + process.pid, file)
      }
      made.push({ key, data: readFileSync(file), times, width, height, colour: !plain.test(key) })
    }
  }
  await Promise.all(Array.from({ length: availableParallelism() }, bench))
  // The page reads them as they come. Nothing is built from the ground's, so those come last.
  made.sort((a, b) => halfway.has(a.key) - halfway.has(b.key) || (a.key < b.key ? -1 : 1))
  const places = {}
  let at = 0
  for (const { key, data, times, width, height, colour } of made) {
    places[key] = [at, data.length, times, width, height, +colour]
    at += data.length
  }
  return { file: Buffer.concat(made.map(({ data }) => data)), places }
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
      if (!building) return `export const url = '', places = {}`
      const { file, places } = await smallPictures(root)
      const path = join(root, 'node_modules/.cache/small/pictures.bin')
      writeFileSync(path, file)
      opening.scene.add(path)
      return `export { default as url } from ${JSON.stringify(path + '?url&no-inline')}
export const places = ${JSON.stringify(places)}`
    },
  }
}
