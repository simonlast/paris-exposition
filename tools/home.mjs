// Files that the page draws from are large, and the site has room for 1 GB. So where SHAPES gives
// an address, such as SHAPES=https://shapes.example.org, they stand there and not in the site:
// the pieces, the ready-made shapes, the shadow map and what the first view needs. So do all pictures
// and lists of numbers, large or small: at the site's own address a browser and the servers near a
// visitor forget every file after four hours, there they keep it for a year. This lays them
// out in dist-shapes, and tools/publish/shapes.sh sends them. They are named by what is in them, so
// old and new ones lie side by side for ever, and a browser keeps what a new release left alone.
import { createHash } from 'node:crypto'
import { existsSync, linkSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { madeFor } from './entrance/made.mjs'
import { addressOf, moves } from '../src/loading/files.ts'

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

/** The address that such a file has there, or nothing if all stand in the site. */
const addressAway = (path) => home() && `${home()}/${nameAway(path)}`
/** Where the scripts ask for a file of the build that a plugin packed at this path. */
export function addressIn(bundle, path) {
  const away = addressAway(path)
  if (away) return away
  const stem = `assets/${basename(path).replace(/\.\w+$/, '')}-`
  const found = Object.values(bundle).find(({ fileName }) => fileName.startsWith(stem))
  if (!found) throw new Error(`${path} is not in the build`)
  return './' + found.fileName
}
/** The same for one that the scripts name themselves, by its name in the build. */
export const addressOfBuilt = (name) => (home() && moves.test(name) ? `${home()}/${name}` : './' + name)
/** And for one of public/, by the marks of its contents. */
export function addressOfPublic(name, marks) {
  if (!marks[name]) throw new Error(`public/${name} is not there`)
  const address = addressOf(name, marks, home() ?? '')
  return address === `${name}?${marks[name]}` ? './' + address : address
}

function lay(from, name) {
  const to = join(apart, name)
  if (existsSync(to)) return
  mkdirSync(dirname(to), { recursive: true })
  linkSync(from, to)
}
// Files of the build that the scripts ask for there.
const asked = new Set()
/** For `renderBuiltUrl`: where a script finds a file of the build, if not beside it. */
export function builtAway(name, { type, hostType }) {
  if (!home() || type !== 'asset' || hostType !== 'js' || !moves.test(name)) return
  asked.add(name)
  return `${home()}/${name}`
}

let ready = []
/** The addresses of the ready-made entrance, whose files were sent before (tools/entrance/lay.mjs). */
export function entranceAway(root) {
  ready = home() ? madeFor(root) : []
  return ready.map((name) => `${home()}/${name}`)
}

/** `contents` gives the marks of the files in public/. */
export function away(contents = () => ({})) {
  let out
  const kept = join('node_modules', '.cache') + sep
  return {
    name: 'away',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      out = resolve(config.root, config.build.outDir)
    },
    buildStart() {
      if (!home()) return
      rmSync(apart, { recursive: true, force: true })
      mkdirSync(apart)
    },
    load(id) {
      const [path, how] = id.split('?')
      if (!home() || !path.endsWith('.bin') || !path.includes(kept) || !/\burl\b/.test(how)) return
      lay(path, nameAway(path))
      return `export default ${JSON.stringify(addressAway(path))}`
    },
    closeBundle() {
      if (!home() || !existsSync(join(out, 'index.html'))) return
      // A few are left out of the site on purpose, such as the trees before they are packed.
      const names = [...asked].filter((name) => existsSync(join(out, name)))
      for (const name of names) lay(join(out, name), name)
      const marks = contents()
      for (const name of Object.keys(marks)) {
        const address = addressOf(name, marks, home())
        if (!address.startsWith(home())) continue
        const to = address.slice(home().length + 1)
        lay(join(root, 'public', name), to)
        names.push(to)
      }
      names.push(...ready)
      // For tools/publish/warm.sh, as the scripts put some of these addresses together themselves.
      writeFileSync(
        join(out, 'away.txt'),
        names
          .sort()
          .map((name) => `${home()}/${name}\n`)
          .join(''),
      )
    },
    // The way there is open by the time that the first of them is asked for.
    transformIndexHtml: () =>
      home() && [{ tag: 'link', attrs: { rel: 'preconnect', href: home(), crossorigin: true } }],
  }
}
