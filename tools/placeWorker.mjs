// Makes the files with the shapes of places, one after the other (tools/places.mjs).
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { parentPort, workerData } from 'node:worker_threads'
import { gunzipSync, gzipSync } from 'node:zlib'
import { readPieces } from '../src/marquetry/file.ts'
import { writeFirst } from '../src/marquetry/first.ts'
import { openLibrary } from '../src/marquetry/library.ts'

// So many bytes of shapes come over a line of 100 Mbit/s in a second.
const aSecond = 12e6
const { files } = workerData
const read = (i) => readFileSync(files[i])
const library = await openLibrary(async (i) => new Uint8Array(gunzipSync(read(i))), {
  spans: async (i, from, to) => new Uint8Array(read(i).subarray(from, to)),
  unpack: async (bytes) => new Uint8Array(gunzipSync(bytes)),
})
const byHead = new Map(library.all().map((where) => [where[0], where]))

/**
 * The file of a place, as that of the first view (src/marquetry/first.ts): what is missed most
 * first, and only so much of it. `steps` has for each shape where it lies, which steps it needs, and
 * how much each of them is missed, if a card told that.
 */
async function stepsFile(steps) {
  const cuttings = []
  for (const [head, some, much] of steps) {
    const where = byHead.get(head)
    const { head: numbers, source } = library.at(where)
    const { at, begin, steps: told } = readPieces(numbers)
    // Otherwise by how far off the shape is without a step. The finest one that the view needs is
    // just missed there, so this tells how many times rougher the view is without each of the others.
    const off = (s) => told[5 * s + 4]
    const least = some.reduce((least, s) => Math.min(least, off(s) || Infinity), Infinity)
    for (const [i, step] of some.entries()) {
      const [from, to] = [at[begin[step]], at[begin[step + 1]]]
      // What lies in the first file comes with that.
      if (from === to || !library.blocksOf(where, from, to).length) continue
      const by = much ? much[i] : off(step) / least
      cuttings.push({ where: head, step, much: by, bytes: await source(from, to) })
    }
  }
  cuttings.sort((a, b) => b.much - a.much || a.step - b.step)
  const pack = (bytes) => gzipSync(bytes, { level: 9 })
  return writeFirst(new Map(steps.map(([head, some]) => [head, some])), cuttings, pack, 2 ** 15, aSecond)
}

parentPort.on('message', async ({ file, steps }) => {
  // One that was broken off must not be taken for a whole one.
  writeFileSync(`${file}.part`, await stepsFile(steps))
  renameSync(`${file}.part`, file)
  parentPort.postMessage(file)
})
