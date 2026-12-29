import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { library } from './tools/library.mjs'
import { away, builtAway, entranceAway } from './tools/home.mjs'
import { lightHome } from './tools/lightHome.mjs'
import { outlook } from './tools/outlook.mjs'
import { crownParts, lightParts, treeFile } from './tools/packedFiles.mjs'
import { shapes } from './tools/shapes.mjs'
import { small } from './tools/smallPictures.mjs'
import { startsWith } from './tools/startsWith.mjs'
import { statues } from './tools/statues.mjs'

// The site's host caches every file for four hours, whatever its contents.
// Files in public/ keep their names between releases, so give them an address
// that changes with their contents. See src/loading/files.ts. A folder left out here
// once paired a new release with an old city, and the site did not start.
function contents(root) {
  const marks = {}
  const base = join(root, 'public')
  for (const entry of readdirSync(base, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    const name = relative(base, path).replaceAll(sep, '/')
    // The archive's photographs keep their contents, and there are thousands.
    // Notes are marked in the list of sources, which spares every visit their names.
    if (/^(photos|data\/notes)\//.test(name)) continue
    marks[name] = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 10)
  }
  return marks
}

let output
export default defineConfig(({ command, isPreview }) => {
  const building = command === 'build' && !isPreview
  const entrance = building ? entranceAway(import.meta.dirname) : []
  return {
    define: {
      __FILES__: JSON.stringify(building ? contents(import.meta.dirname) : {}),
      // Where pictures and lists of numbers stand, if not in the site (tools/home.mjs).
      __HOME__: JSON.stringify((building && process.env.SHAPES?.replace(/\/+$/, '')) || ''),
      // The ready-made entrance, whose files stand there too.
      __ENTRANCE__: JSON.stringify(entrance.at(-1) ?? ''),
      // Such a site draws with Marquetry. See src/renderer/cutting.ts.
      __PIECES__: JSON.stringify(building && process.env.MARQUETRY === '1'),
    },
    experimental: { renderBuiltUrl: builtAway },
    // A second working copy borrows the installed packages of the first.
    server: {
      fs: { allow: [import.meta.dirname, fileURLToPath(new URL('..', import.meta.resolve('three')))] },
    },
    // Workers load the builders only when a ready-made shape is missing.
    worker: { format: 'es' },
    // Both carry a file of their own that must stay beside them.
    optimizeDeps: {
      exclude: ['naga-wasm', '@webgpu/glslang'],
      // The server only finds what the page itself imports. What a worker asks for first
      // had everything bundled again, and code already on its way then failed to load.
      include: [
        'three',
        'three/addons/geometries/RoundedBoxGeometry.js',
        'three/addons/libs/meshopt_decoder.module.js',
        'three/addons/loaders/KTX2Loader.js',
        'three/addons/utils/BufferGeometryUtils.js',
        'meshoptimizer',
        'meshoptimizer/decoder',
        'meshoptimizer/encoder',
        'lucide',
      ],
    },
    plugins: [
      {
        name: 'glslang',
        transform(code, id) {
          if (/glslang\/dist\/web-devel\/glslang\.js/.test(id))
            return {
              code:
                "import where from './glslang.wasm?url'\n" +
                code.replace(
                  /return import\.meta\.url\.substring\(0, i\) \+ '\/glslang\.wasm'/,
                  'return where',
                ),
              map: null,
            }
        },
      },
      away(() => contents(import.meta.dirname)),
      shapes(),
      library(),
      statues(),
      small(),
      lightParts(),
      crownParts(),
      treeFile(),
      lightHome(),
      outlook(),
      startsWith(() => contents(import.meta.dirname)),
      {
        name: 'release',
        apply: 'build',
        configResolved(config) {
          output = resolve(config.root, config.build.outDir)
        },
        // A new icon in the tab gets a new address too.
        transformIndexHtml: {
          order: 'post',
          handler(html) {
            const marks = contents(import.meta.dirname)
            return html.replace(/"(?:\.\/)?(icons\/[^"?]+)"/g, (_, name) => `"./${name}?${marks[name]}"`)
          },
        },
        // A page compares itself with this file when it opens. See src/app/release.ts.
        closeBundle() {
          // This runs after a build that failed too, and must not hide why.
          if (!existsSync(join(output, 'index.html'))) return
          // A photograph without its small picture would be an empty tile in the archive.
          const listed = JSON.parse(readFileSync(join(output, 'data/sources.json'), 'utf8'))
          const lost = listed
            .filter((s) => s.thumb && !existsSync(join(output, s.thumb)))
            .map((s) => s.thumb)
          if (lost.length) throw new Error('Missing thumbnails: ' + lost.join(', '))
          const build = process.env.VITE_BUILD?.slice(0, 12)
          if (build) writeFileSync(join(output, 'release.json'), JSON.stringify({ build }))
        },
      },
    ],
  }
})
