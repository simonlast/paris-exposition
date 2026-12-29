import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'

/** What building begins with: the finishes, the gilding and the forms wait for these (`begins` in src/app/world.ts). */
const begins = /^(goods of |curtains of |gilded |windows of )/

/** The parts of such a file (src/loading/workshop/stored.ts), each with the name of what was made. */
function* partsOf(file) {
  for (let at = 0; at < file.length;) {
    const from = at
    const size = file.readUInt32LE(at)
    const { pack, made } = JSON.parse(file.subarray(at + 4, at + 4 + size))
    at += 4 + size + pack.arrays.reduce((sum, { length }) => sum + length, 0)
    yield { name: made?.[0]?.key ?? '', bytes: file.subarray(from, at) }
  }
}

/**
 * The finished shapes (tools/makeLibrary.mjs) in other files: first one with what building begins with,
 * and then the rest. They lie mixed with the work of the jobs there, so that a visitor would wait for
 * all of them before the first wall stands. `lists` tells which jobs each file has, whose parts come first in it.
 */
export function firstThings(folder, lists) {
  const soon = [],
    others = []
  for (const { file, jobs } of lists) {
    const raw = readFileSync(join(folder, file))
    const parts = [...partsOf(gunzipSync(raw))]
    const isFirst = ({ name }, i) => i >= jobs.length && begins.test(name)
    if (!parts.some(isFirst)) {
      others.push({ file, jobs })
      continue
    }
    soon.push(...parts.filter(isFirst))
    const left = parts.filter((part, i) => !isFirst(part, i))
    if (left.length) others.push({ file: write(folder, left), jobs })
  }
  return soon.length ? [{ file: write(folder, soon), jobs: [], first: true }, ...others] : others
}
function write(folder, parts) {
  const all = Buffer.concat(parts.map(({ bytes }) => bytes))
  const file = `apart-${createHash('sha256').update(all).digest('hex').slice(0, 16)}.bin`
  if (!existsSync(join(folder, file))) writeFileSync(join(folder, file), gzipSync(all, { level: 9 }))
  return file
}
