// The shapes in pieces as files of the site. tools/makeLibrary.mjs makes them, and they
// stay until anything changes that went into them.
import { fork } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, linkSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('..', import.meta.url))
export const folder = join(root, 'node_modules/.cache/library')
// What went into the files that are there.
export const list = join(folder, 'made.json')
export const digest = (data) => createHash('sha256').update(data).digest('hex')
export const digestOf = (file) => existsSync(join(root, file)) && digest(readFileSync(join(root, file)))
const fits = () =>
  existsSync(list) &&
  Object.entries(JSON.parse(readFileSync(list))).every(([file, mark]) => digestOf(file) === mark)

/** Where the shapes are laid out if they have a home of their own, ready to be sent there. */
export const apart = join(root, 'dist-shapes')

/**
 * Gives the page its files where MARQUETRY=1 asks for them, and none otherwise. They are part
 * of the site, or stand at the address in SHAPES, such as SHAPES=https://shapes.example.org.
 */
export function library() {
  const name = 'virtual:library'
  return {
    name: 'library',
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    async load(id) {
      if (id !== '\0' + name) return
      if (process.env.MARQUETRY !== '1') return 'export default []'
      if (!fits())
        await new Promise((resolve, reject) => {
          const child = fork(join(root, 'tools/makeLibrary.mjs'), {
            execArgv: ['--max-old-space-size=10000'],
          })
          child.on('exit', (code) => (code ? reject(Error('Could not cut the shapes')) : resolve()))
        })
      const files = readdirSync(folder)
        .filter((file) => file.endsWith('.bin'))
        .sort()
      const home = process.env.SHAPES?.replace(/\/+$/, '')
      if (home) {
        // Named by what is in them, so old and new ones can lie side by side for ever.
        rmSync(apart, { recursive: true, force: true })
        mkdirSync(apart)
        const names = files.map((file) => {
          const name = digest(readFileSync(join(folder, file))).slice(0, 20) + '.bin'
          if (!existsSync(join(apart, name))) linkSync(join(folder, file), join(apart, name))
          return `${home}/${name}`
        })
        return `export default ${JSON.stringify(names)}`
      }
      return (
        files
          .map(
            (file, i) => `import u${i} from ${JSON.stringify(join(folder, file) + '?url&no-inline')}\n`,
          )
          .join('') + `export default [${files.map((_, i) => 'u' + i)}]`
      )
    },
  }
}
