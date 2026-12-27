// Makes the files with the shapes of places, one after the other (tools/places.mjs).
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { parentPort, workerData } from 'node:worker_threads'
import { gunzipSync } from 'node:zlib'
import { openLibrary } from '../src/marquetry/library.ts'
import { drawnFile, mostBytes } from './drawnFile.mjs'

const { files } = workerData
const read = (i) => readFileSync(files[i])
const library = await openLibrary(async (i) => new Uint8Array(gunzipSync(read(i))), {
  spans: async (i, from, to) => new Uint8Array(read(i).subarray(from, to)),
  unpack: async (bytes) => new Uint8Array(gunzipSync(bytes)),
})

parentPort.on('message', async ({ file, steps }) => {
  // One that was broken off must not be taken for a whole one.
  writeFileSync(`${file}.part`, await drawnFile(library, steps, mostBytes))
  renameSync(`${file}.part`, file)
  parentPort.postMessage(file)
})
