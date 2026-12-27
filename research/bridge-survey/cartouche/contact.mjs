// First intersection from the Seine with west-facing bridge iron, in metres.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import * as T from 'three'
import { bridgeIron } from '../../../src/places/bridge/bridgeIron.ts'

const scene = new T.Scene()
bridgeIron(scene)
scene.updateMatrixWorld(true)
// Drop the eastern twin and simplified reflection meshes.
const west = scene.children.filter((m) => m.castShadow && m.matrixWorld.elements[0] < 0)
assert.ok(west.length, 'No west ironwork')
const ray = new T.Raycaster()
ray.layers.enableAll()
ray.far = 5
const east = new T.Vector3(1, 0, 0)

function sample(label, x, y, z) {
  ray.set(new T.Vector3(-24, +y, +z), east)
  const hit = ray.intersectObjects(west, false)[0]
  const front = hit ? hit.point.x.toFixed(3) : ''
  const clearance = hit && x ? (hit.point.x - Number(x)).toFixed(3) : ''
  return [label, x, y, z, front, clearance].join(',')
}

// Neither study table contains quoted labels or commas inside fields.
function anchors(file) {
  const lines = readFileSync(new URL(file, import.meta.url), 'utf8')
    .trim()
    .split(/\r?\n/)
  const header = lines.shift().split(',')
  return lines.map((line) => {
    const cells = line.split(',')
    assert.equal(cells.length, header.length)
    const [label, x, y, z] = ['feature', 'x', 'y', 'z'].map((k) => cells[header.indexOf(k)])
    assert.ok(label && [x, y, z].every((v) => v && Number.isFinite(+v)))
    return sample(label, x, y, z)
  })
}

const rows = [
  'feature,anchor_x,y,z,front_x,clearance_m',
  ...anchors('measures.csv'),
  ...anchors('points.csv'),
  ...[2.115, 2.035, 1.75, 1.4, 1.18, 1.05, 0.96, 0.8, 0.6, 0.37, 0.05, -0.215, -0.34].map((y) =>
    sample('centre', '', y, 2.14),
  ),
]
const args = process.argv.slice(2)
if (args.length === 2 && args[0] === '--out') {
  mkdirSync(args[1], { recursive: true })
  writeFileSync(join(args[1], 'contact.csv'), rows.join('\n') + '\n')
  console.log('Wrote', rows.length - 1, 'samples')
} else {
  assert.equal(args.length, 0, 'Expected --out DIRECTORY or no arguments')
  const expected = readFileSync(new URL('contact.csv', import.meta.url), 'utf8')
    .trim()
    .split(/\r?\n/)
  assert.deepEqual(rows, expected, 'Verify iron geometry or updated landmark positions')
  console.log('Checked', rows.length - 1, 'samples')
}
