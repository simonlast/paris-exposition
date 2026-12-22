import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig } from 'vite'

// The site's host caches every file for four hours, whatever its contents.
// Files in public/ keep their names between releases, so give the ones the
// scene loads an address that changes with their contents. See src/files.ts.
function contents(root) {
  const marks = {}
  for (const dir of ['bridge', 'data', 'ground', 'plants'])
    for (const name of readdirSync(join(root, 'public', dir)))
      marks[dir + '/' + name] = createHash('sha256')
        .update(readFileSync(join(root, 'public', dir, name)))
        .digest('hex')
        .slice(0, 10)
  return marks
}

let output
export default defineConfig(({ command, isPreview }) => {
  const building = command === 'build' && !isPreview
  return {
    define: { __FILES__: JSON.stringify(building ? contents(import.meta.dirname) : {}) },
    plugins: [
      {
        name: 'release',
        apply: 'build',
        configResolved(config) {
          output = resolve(config.root, config.build.outDir)
        },
        // A page compares itself with this file when it opens. See src/release.ts.
        closeBundle() {
          const build = process.env.VITE_BUILD?.slice(0, 12)
          if (build) writeFileSync(join(output, 'release.json'), JSON.stringify({ build }))
        },
      },
    ],
  }
})
