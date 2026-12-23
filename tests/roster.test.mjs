import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { roster } from '../src/marquetry/roster.ts'

const box = new T.Box3(new T.Vector3(0, 0, 0), new T.Vector3(1, 1, 1))
function street(count) {
  const house = new T.Group()
  const things = Array.from({ length: count }, () => {
    const mesh = new T.Mesh()
    house.add(mesh)
    return { mesh, chain: [mesh, house], box }
  })
  return { house, things }
}
const on = ({ bits }, count) =>
  Array.from({ length: count }, (_, n) => n).filter((n) => bits[n >> 5] & (1 << (n & 31)))

test('A roll follows whatever is shown, hidden or moved to another layer', () => {
  const { house, things } = street(40)
  const all = roster()
  assert.equal(all.add(things), 0)
  const eye = new T.Layers()
  assert.equal(on(all.showing(eye), 40).length, 40)
  things[35].mesh.visible = false
  assert.deepEqual([...all.showing(eye).many], [39])
  assert.ok(!on(all.showing(eye), 40).includes(35))
  assert.equal(things[35].mesh.visible, false)
  house.visible = false
  assert.equal(on(all.showing(eye), 40).length, 0)
  house.visible = true
  things[35].mesh.visible = true
  things[2].mesh.layers.set(3)
  assert.ok(!on(all.showing(eye), 40).includes(2))
  eye.set(3)
  assert.deepEqual(on(all.showing(eye), 40), [2])
  eye.enable(0)
  assert.equal(on(all.showing(eye), 40).length, 40)
})

test('What comes later is counted by itself, and whoever watches hears of the camera', () => {
  const all = roster()
  const { things } = street(3)
  all.add(things)
  const camera = new T.PerspectiveCamera()
  all.showing(camera.layers, camera)
  const heard = []
  const more = street(2).things
  more[1].tell = (camera) => heard.push(camera)
  assert.equal(all.add(more), 3)
  assert.deepEqual([...all.showing(camera.layers, camera).many], [3, 2])
  assert.deepEqual(heard, [camera])
})
