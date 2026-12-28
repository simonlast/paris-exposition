// The start of a visit went file by file: the page named its first script, that one the next, that one
// the scene, and only the scene its helpers, shaders and translators. Each step cost a first visitor
// 0.2 to 0.4 s before the first byte. So the finished page names them all, and they come side by side.

import { basename } from 'node:path'
import { addressAway } from './home.mjs'
import { packedTrees } from './packedFiles.mjs'

/** Never part of an ordinary visit: opened by an address of its own (src/app/start.ts). */
const apart = /archive\/scoring\/study/
/** What the first scripts ask for, before the scene's own is there. */
const opening = [
  'dm-sans-latin-wght-normal',
  'cormorant-garamond-latin-wght-normal',
  'outlook.worker',
  'shaders',
]
/** What the scene's scripts ask for by themselves on every visit. A build that lacks one stops. */
const helpers = [
  ...['build', 'cast', 'make', 'cloth', 'paris', 'trees', 'crowns', 'crowding', 'depth'].map(
    (name) => name + '.worker',
  ),
  ...['library', 'steps', 'beside', 'keptBlocks'].map((name) => name + '.worker'),
  ...['glslang', 'naga_bg', 'basis_transcoder'],
]

/** The modules that an ordinary visit runs, and the other files that it asks for, at once and next. */
export function startOf(bundle) {
  const modules = new Set()
  const styles = new Set()
  const walk = (name) => {
    const chunk = bundle[name]
    if (chunk?.type !== 'chunk' || modules.has(name) || apart.test(chunk.facadeModuleId ?? '')) return
    modules.add(name)
    for (const style of chunk.viteMetadata?.importedCss ?? []) styles.add(style)
    for (const next of [...chunk.imports, ...chunk.dynamicImports]) walk(next)
  }
  const files = Object.values(bundle)
  for (const file of files) if (file.type === 'chunk' && file.isEntry) walk(file.fileName)
  const named = (name) => {
    // The name, eight letters for its contents, and an ending. That of the shaders tells more.
    const like = new RegExp(`^assets/${name}${name === 'shaders' ? '-.*' : ''}-.{8}\\.\\w+$`)
    const found = files
      .map((file) => file.fileName)
      .filter((file) => like.test(file) && !modules.has(file))
    // Only a build with pieces has shaders.
    if (!found.length && name !== 'shaders')
      throw new Error(`The start of a visit asks for ${name}, which is not in the build`)
    return found
  }
  return {
    modules: [...modules],
    first: [...styles, ...opening.flatMap(named)],
    next: helpers.flatMap(named),
  }
}

// The page asks which release is live as in src/app/release.ts, which takes this answer. It reads each file
// to the end, so that the browser keeps it for whoever asks next. The scene's own script is the largest, and on a
// slow line the rest would only hold it up. It runs for half a second before it calls its helpers, and in
// that time they arrive.
// The trees come with the first scripts too, and go past them: while the page starts, a line of 100 Mbit/s has
// room for just their 12 MB. The scene needs them seconds later, when everything else wants the line, and takes them from
// `early` (src/loading/early.ts), under the address that it would ask for itself.
/** For the head of the page. `first` is asked for beside the modules, and `next` once those are there. */
const script = (first, next, trees) => `{
      live = fetch('./release.json?' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(1500) }).catch(() => {})
      const ask = (names) => names.map((name) => fetch('./' + name, { priority: 'low' }).then((file) => file.arrayBuffer()).catch(() => {}))
      ask(${JSON.stringify(first)})
      early = Object.fromEntries(${JSON.stringify(trees)}.map((url) => [new URL(url, location).href, fetch(url, { priority: 'low' }).then((file) => (file.ok && !file.headers.get('content-encoding') ? file.blob() : undefined)).catch(() => {})]))
      const scripts = [...document.querySelectorAll('link[rel=modulepreload]')]
      Promise.all(scripts.map((link) => new Promise((done) => (link.onload = link.onerror = done)))).then(() => ask(${JSON.stringify(next)}))
    }`

/** Where the scene will ask for the trees: at their own home, or in the site. */
export function treesIn(bundle) {
  if (!packedTrees) return []
  const away = addressAway(packedTrees)
  if (away) return [away]
  const stem = `assets/${basename(packedTrees, '.bin')}-`
  const found = Object.values(bundle).find(({ fileName }) => fileName.startsWith(stem))
  if (!found) throw new Error('The start of a visit asks for the trees, which are not in the build')
  return ['./' + found.fileName]
}

export function startsWith() {
  return {
    name: 'starts-with',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return
        const { modules, first, next } = startOf(bundle)
        return [
          // Behind the poster, as a browser counts these as less urgent.
          ...modules
            .filter((name) => !html.includes(name))
            .map((name) => ({
              tag: 'link',
              attrs: { rel: 'modulepreload', crossorigin: true, href: './' + name },
              injectTo: 'head',
            })),
          { tag: 'script', children: script(first, next, treesIn(bundle)), injectTo: 'head' },
        ]
      },
    },
  }
}
