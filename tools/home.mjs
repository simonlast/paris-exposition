// Files that the page draws from are large, and the site has room for 1 GB. So where SHAPES gives
// an address, such as SHAPES=https://shapes.example.org, they stand there and not in the site:
// the pieces, the ready-made shapes, the shadow map and what the first view needs. This lays them
// out in dist-shapes, and tools/publish/shapes.sh sends them. They are named by what is in them, so
// old and new ones lie side by side for ever, and a browser keeps what a new release left alone.
import { createHash } from 'node:crypto'
import { existsSync, linkSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
/** Where they are laid out, ready to be sent. */
export const apart = join(root, 'dist-shapes')
const home = () => process.env.SHAPES?.replace(/\/+$/, '')
const names = new Map()
/** What a file is called there. */
export function nameAway(path) {
  const name =
    names.get(path) ??
    createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 20) + '.bin'
  names.set(path, name)
  return name
}

export function away() {
  const kept = join('node_modules', '.cache') + sep
  return {
    name: 'away',
    apply: 'build',
    enforce: 'pre',
    buildStart() {
      if (!home()) return
      rmSync(apart, { recursive: true, force: true })
      mkdirSync(apart)
    },
    load(id) {
      const [path, how] = id.split('?')
      if (!home() || !path.endsWith('.bin') || !path.includes(kept) || !/\burl\b/.test(how)) return
      const to = join(apart, nameAway(path))
      if (!existsSync(to)) linkSync(path, to)
      return `export default ${JSON.stringify(`${home()}/${nameAway(path)}`)}`
    },
    // The way there is open by the time that the first of them is asked for.
    transformIndexHtml: () =>
      home() && [{ tag: 'link', attrs: { rel: 'preconnect', href: home(), crossorigin: true } }],
  }
}
