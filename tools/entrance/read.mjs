// Reads a record of tools/entrance/record.js, as it was sent or with each part zipped.
import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'

export function recordOf(folder) {
  const zipped = existsSync(join(folder, 'small.json'))
  const record = JSON.parse(readFileSync(join(folder, zipped ? 'small.json' : 'frame.json')))
  const parts = join(folder, zipped ? 'small.gz' : 'all')
  const file = existsSync(parts) ? openSync(parts) : undefined
  const read = (from, many) => {
    const bytes = Buffer.alloc(many)
    readSync(file, bytes, 0, many, from)
    return bytes
  }
  const data = zipped
    ? gunzipSync(readFileSync(join(folder, 'small.data.gz')))
    : readFileSync(join(folder, 'data'))
  const bytesOf = ({ zip, from, bytes }) =>
    new Uint8Array(zip ? gunzipSync(read(...zip)) : read(from, bytes))
  /** All that a buffer or a picture without steps holds. */
  const wholeOf = (id) => {
    const { kind, args } = record.objects[id]
    const parts = record.parts.filter((part) => part.id === id)
    const out = new Uint8Array(kind === 'buffer' ? args[0].size : parts[0].row * args[0].size[1])
    for (const part of parts) out.set(bytesOf(part), part.at ?? part.y * part.row)
    return out
  }
  return {
    ...record,
    data: new Uint8Array(data),
    bytesOf,
    wholeOf,
    close: () => file && closeSync(file),
  }
}
