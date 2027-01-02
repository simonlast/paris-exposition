// A rough picture of the whole large shadow map in one file, made from its squares. A visitor gets it
// first (src/renderer/farShade.ts), so nothing far away is without shade while the squares come.
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { packDepth, roughDepth, unpackDepth } from '../src/marquetry/depth.ts'

/** What the page unpacks: each square by itself, one after the other. */
export const roughOf = (squares) =>
  Buffer.concat(
    squares.map((packed) => {
      const wide = Math.sqrt(packed.length / 2)
      const rough = roughDepth(unpackDepth(packed, wide), wide)
      return packDepth(rough, Math.sqrt(rough.length))
    }),
  )

/** Writes it for these squares into a folder of its own, unless it is there. */
export function roughShade(files, folder) {
  const own = join(folder, 'shade-rough')
  mkdirSync(own, { recursive: true })
  // Squares are named by what is in them.
  const mark = createHash('sha256')
    .update(files.map((file) => basename(file)).join())
    .update(readFileSync(join(import.meta.dirname, '../src/marquetry/depth.ts')))
  const name = mark.digest('hex').slice(0, 12) + '.bin'
  const path = join(own, name)
  for (const other of readdirSync(own)) if (other !== name) rmSync(join(own, other))
  if (existsSync(path)) return path
  const packed = gzipSync(roughOf(files.map((file) => gunzipSync(readFileSync(file)))), { level: 9 })
  // One that was broken off must not be taken for a whole one.
  writeFileSync(`${path}.part`, packed)
  renameSync(`${path}.part`, path)
  return path
}
