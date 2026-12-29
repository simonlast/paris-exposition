// Which ready-made entrance (src/loading/entrance) belongs to this checkout. made.json names them, the
// list last, and tells of which contents it was made. Whoever changes the fair since has none, as it would show
// something else than the fair behind it, until tools/entrance/make.mjs has made another.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

export const madeAt = 'tools/entrance/made.json'
// Neither of these is seen at the entrance.
const beside = /^(public\/(photos|data|icons)|src\/archive)\//
/** A mark of all that the fair is drawn from. */
export function markOf(root) {
  const all = createHash('sha256')
  const names = ['src', 'public', 'tools/shade']
    .flatMap((folder) =>
      readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll(sep, '/')),
    )
    .filter((name) => !beside.test(name) && !/(^|\/)\.[^/]*$/.test(name))
    .sort()
  for (const name of names) {
    const own = createHash('sha256').update(readFileSync(join(root, name)))
    all.update(`${name} ${own.digest('hex')}\n`)
  }
  return all.digest('hex').slice(0, 20)
}
/** The files of the entrance that belongs to it, the list last, or none. */
export function madeFor(root) {
  const at = join(root, madeAt)
  if (!existsSync(at)) return []
  const { of, files } = JSON.parse(readFileSync(at, 'utf8'))
  if (of === markOf(root)) return files
  console.log('The ready-made entrance is of another state of the fair and is left out.')
  return []
}
