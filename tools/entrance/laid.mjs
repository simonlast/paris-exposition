// The files of a ready-made entrance as the site has them: each named by what is in it, so that a
// browser keeps those that a new release leaves alone.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'

/** Lays those in `from` out in `to`, with the `pictures` of the site they need. Gives their names, the list last. */
export function laid(from, pictures, to) {
  mkdirSync(to, { recursive: true })
  let sum = 0
  const names = new Set()
  function lay(bytes) {
    const name = createHash('sha256').update(bytes).digest('hex').slice(0, 20) + '.bin'
    if (names.has(name)) return name
    names.add(name)
    sum += bytes.length
    if (!existsSync(join(to, name))) writeFileSync(join(to, name), bytes)
    return name
  }
  const told = JSON.parse(gunzipSync(readFileSync(join(from, 'entrance.json.gz'))))
  const all = readFileSync(join(from, 'entrance.bin'))
  told.groups = told.groups.map(([at, many]) => [0, many, lay(all.subarray(at, at + many))])
  told.files = told.files.map((name) => lay(readFileSync(join(pictures, name))))
  told.numbers = lay(readFileSync(join(from, 'entrance.data.gz')))
  lay(gzipSync(JSON.stringify(told), { level: 9 }))
  return { files: [...names], MB: sum / 1e6 }
}
