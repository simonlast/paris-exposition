// Reads a record of tools/entrance/record.js, as it was sent or with each part zipped.
import { closeSync, existsSync, openSync, readFileSync, readSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'

export function recordOf(folder) {
  const zipped = existsSync(join(folder, 'small.json'))
  const record = JSON.parse(readFileSync(join(folder, zipped ? 'small.json' : 'frame.json')))
  const file = openSync(join(folder, zipped ? 'small.gz' : 'all'))
  const read = (from, many) => {
    const bytes = Buffer.alloc(many)
    readSync(file, bytes, 0, many, from)
    return bytes
  }
  const data = zipped
    ? gunzipSync(readFileSync(join(folder, 'small.data.gz')))
    : readFileSync(join(folder, 'data'))
  return {
    ...record,
    data: new Uint8Array(data),
    bytesOf: ({ zip, from, bytes }) =>
      new Uint8Array(zip ? gunzipSync(read(...zip)) : read(from, bytes)),
    close: () => closeSync(file),
  }
}
