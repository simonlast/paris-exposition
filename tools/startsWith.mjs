// The start of a visit went file by file: the page named its first script, that one the next, that one
// the scene, and only the scene its helpers, shaders and translators. Each step cost a first visitor
// 0.2 to 0.4 s before the first byte. So the finished page names them all, and they come side by side.

import softLight from '../src/baked/softLight.json' with { type: 'json' }
import { addressIn, addressOfBuilt, addressOfPublic } from './home.mjs'
import { opening as packed } from './packedFiles.mjs'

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

/** Lists of numbers that the scene is built from, and pictures for its finishes: in the build, and in public/. */
const built = ['cloth', 'laliqueCeiling', 'delza-daylight', 'architecture']
const beside = [
  'city/houses.bin',
  'city/ground.webp',
  'light/ground.webp',
  ...['facade.webp', 'facade-relief.webp', 'skies.jpg'].map((name) => 'bridge/' + name),
  ...['stone-scans.webp', 'plaster-scan.webp'].map((name) => 'south/' + name),
]

/**
 * Of all these, what the page needs only once it has built for a while: the houses of the city, the flags,
 * and the scans of the walls (src/renderer/facadeLater.ts), beside `packed.behind`.
 */
const behind = /\/(houses|cloth|facade|facade-relief|stone-scans|plaster-scan)[-.]/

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

const near = (names) => JSON.stringify(names.map((name) => './' + name))

// The page asks which release is live as in src/app/release.ts, which takes this answer. It reads each file
// to the end, so that the browser keeps it for whoever asks next. The scene's own script is the largest, and on a
// slow line the rest would only hold it up. It runs for half a second before it calls its helpers, and in
// that time they arrive.
// The first thing a visitor sees is the entrance in pictures (src/loading/outlook.ts). On a line that they had to
// share they came a second later, so all that is large waits until they are there, at most 1.5 s. They are
// asked for here too, as the script that hangs them runs half a second later. Then what the scene is
// built from comes at once, and the browser keeps it until the scene asks. Building begins when the last of
// it is here, so the few files that are needed later are asked for as less urgent. The soft light goes first,
// as its list tells what else to ask for. The trees, which come later still, are asked for once half of all
// that is here: the last few files alone fill only half of the line. A browser keeps no file of their size for
// a private window, so the page itself holds them in `early` (src/loading/early.ts), under the address that
// the scene would ask for.
// This tells where the soft light around the visitor lies, which can only be asked for then. Its home answers to
// the site alone (src/light/name.ts).
const light = softLight.air?.endsWith('.light') ? [softLight.home + softLight.air] : []
/** For the head of the page. `late` is what of the scene is needed later. `first` and `scene` are asked for beside the modules, and `next` once those are there. */
const script = (first, next, scene, late, trees, views) => {
  const waits = (url) => behind.test(url) || late.includes(url)
  const soon = JSON.stringify(scene.filter((url) => !waits(url)))
  const later = JSON.stringify(scene.filter(waits))
  return `{
      live = fetch('./release.json?' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(1500) }).catch(() => {})
      const ask = (names, priority = 'low') => names.map((name) => fetch(name, { priority }).then((file) => file.arrayBuffer()).catch(() => {}))
      const half = (files) => new Promise((done) => {
        let left = files.length / 2
        for (const file of files) file.then(() => --left <= 0 && done())
      })
      ask(${near(first)})
      const near = /^(localhost|127\\.0\\.0\\.1|\\[::1\\])$/.test(location.hostname)
      const views = location.hash ? [] : ${JSON.stringify(views)}.map((name) => fetch(name).then((file) => file.arrayBuffer()))
      const opened = new Promise((done) => { hung = done; setTimeout(done, 1500); if (views.length) Promise.all(views).then(done, () => {}) })
      const scene = opened.then(() => half([...ask([...(near ? [] : ${JSON.stringify(light)}), ...${soon}], 'high'), ...ask(${later})]))
      early = Object.fromEntries(${JSON.stringify(trees)}.map((url) => [new URL(url, location).href, scene.then(() => fetch(url, { priority: 'low' })).then((file) => (file.ok && !file.headers.get('content-encoding') ? file.blob() : undefined)).catch(() => {})]))
      const scripts = [...document.querySelectorAll('link[rel=modulepreload]')]
      Promise.all(scripts.map((link) => new Promise((done) => (link.onload = link.onerror = done)))).then(() => ask(${near(next)}))
    }`
}

/** What the scene can't be built without, and where its scripts will ask for it. */
export function sceneIn(bundle, marks) {
  const names = Object.values(bundle).map(({ fileName }) => fileName)
  return [
    ...[...packed.scene].map((path) => addressIn(bundle, path)),
    ...built.map((name) => {
      const found = names.find((file) => file.startsWith(`assets/${name}-`) && file.endsWith('.bin'))
      if (!found) throw new Error(`The scene asks for ${name}.bin, which is not in the build`)
      return addressOfBuilt(found)
    }),
    ...beside.map((name) => addressOfPublic(name, marks)),
  ]
}

/** The pictures that the entrance hangs in first: the small one, and what is in view from there without turning far. */
export function viewsIn(bundle) {
  const names = Object.values(bundle).map(({ fileName }) => fileName)
  return ['small', 'ahead', 'right', 'left'].flatMap((name) =>
    names.filter((file) => new RegExp(`^assets/${name}-.{8}\\.webp$`).test(file)).map(addressOfBuilt),
  )
}

/** `contents` gives the marks of the files in public/. */
export function startsWith(contents) {
  return {
    name: 'starts-with',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return
        const { modules, first, next } = startOf(bundle)
        const scene = sceneIn(bundle, contents())
        const late = [...packed.behind].map((path) => addressIn(bundle, path))
        const trees = packed.trees ? [addressIn(bundle, packed.trees)] : []
        return [
          // Behind the poster, as a browser counts these as less urgent.
          ...modules
            .filter((name) => !html.includes(name))
            .map((name) => ({
              tag: 'link',
              attrs: { rel: 'modulepreload', crossorigin: true, href: './' + name },
              injectTo: 'head',
            })),
          {
            tag: 'script',
            children: script(first, next, scene, late, trees, viewsIn(bundle)),
            injectTo: 'head',
          },
        ]
      },
    },
  }
}
