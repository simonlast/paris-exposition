// Where the eyes of a visitor can be, a metre apart: wherever the page lets anyone walk.
//
//     node tools/light/surfaces/eyes.mjs <folder> [x,z,x,z]        writes eyes.npy
import { mkdirSync, writeFileSync } from 'node:fs'
import { standHeight, walkable, walkingEye } from '../../../src/world/model.ts'
import { underHeight, underRoom } from '../../../src/world/quayFloor.ts'

const [folder, part = '-1200,-800,1200,1200'] = process.argv.slice(2)
const [x0, z0, x1, z1] = part.split(',').map(Number)
const eyes = []
for (let x = x0; x <= x1; x++)
  for (let z = z0; z <= z1; z++) {
    if (walkable(x, z)) eyes.push(x, standHeight(x, z) + walkingEye, z)
    if (underRoom(x, z)) eyes.push(x, underHeight(x, z) + walkingEye, z)
  }
// A list as numpy keeps them.
const shape = `{'descr': '<f8', 'fortran_order': False, 'shape': (${eyes.length / 3}, 3), }`
const head = Buffer.from('\x93NUMPY\x01\x00\x00\x00' + shape.padEnd(117) + '\n', 'latin1')
head.writeUInt16LE(118, 8)
mkdirSync(folder, { recursive: true })
writeFileSync(folder + '/eyes.npy', Buffer.concat([head, Buffer.from(Float64Array.from(eyes).buffer)]))
console.log(eyes.length / 3, 'places to stand')
