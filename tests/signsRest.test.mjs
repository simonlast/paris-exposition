// Letters are placed apart from what carries them, by hand and often in another file. When the
// front of Goldscheider's shop moved, its letters stayed 43 cm behind and hung in the air. Here
// the finished fair stands, and every letter must have something close behind it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { createServer } from 'vite'
import { assemble } from '../tools/assemble.mjs'

// Letters that a photograph shows standing free.
const free = {
  'louvre-name': 'A45551: STUDIUM-LOUVRE stands on a rail across the open porch',
}
// Metres. Boards bend a little, and the thickest rail or bead under a letter is this deep.
const close = 0.025
const above = 0.006

// The middle and the ends of every stroke, just off the back of the letters.
function strokes({ key, sign, frame }) {
  const at = []
  for (const form of sign.forms) {
    const [outer, ...holes] = form.map((c) => c.map(([x, y]) => new T.Vector2(x, y)))
    const all = [outer, ...holes].flat()
    for (const tri of T.ShapeUtils.triangulateShape(outer, holes)) {
      const mid = tri.reduce((sum, i) => sum.add(all[i]), new T.Vector2()).divideScalar(3)
      // A hair inside, so that letters may reach the very edge.
      at.push(mid, ...tri.map((i) => all[i].clone().lerp(mid, 0.1)))
    }
  }
  const back = sign.depth > 0 ? (sign.gap ?? 0) : 0
  const from = at.map(({ x, y }) => new T.Vector3(x, y, back + above).applyMatrix4(frame))
  const into = new T.Vector3(0, 0, -1).transformDirection(frame)
  return {
    key,
    from,
    into,
    room: new T.Box3().setFromPoints(from).expandByScalar(close + above),
    bare: new Set(from.keys()),
  }
}

// Strike out every point that has a surface close behind it.
function carry(scene, signs) {
  const place = new T.Matrix4(),
    ball = new T.Sphere(),
    box = new T.Box3(),
    ray = new T.Ray(),
    hit = new T.Vector3()
  const corner = [0, 1, 2].map(() => new T.Vector3())
  scene.updateMatrixWorld(true)
  scene.traverse((o) => {
    if (!o.isMesh || o.name.startsWith('Signs ')) return
    const { geometry: g } = o,
      { position } = g.attributes
    if (!g.boundingSphere) g.computeBoundingSphere()
    const end = Math.min(g.index?.count ?? position.count, g.drawRange.start + g.drawRange.count)
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      if (o.isInstancedMesh) o.getMatrixAt(i, place)
      else place.identity()
      place.premultiply(o.matrixWorld)
      ball.copy(g.boundingSphere).applyMatrix4(place)
      const near = signs.filter((s) => s.bare.size && s.room.intersectsSphere(ball))
      if (!near.length) continue
      for (let k = g.drawRange.start; k + 2 < end; k += 3) {
        corner.forEach((p, j) =>
          p.fromBufferAttribute(position, g.index?.getX(k + j) ?? k + j).applyMatrix4(place),
        )
        box.setFromPoints(corner)
        for (const { room, bare, from, into } of near) {
          if (!room.intersectsBox(box)) continue
          for (const j of bare)
            if (
              ray.set(from[j], into).intersectTriangle(...corner, false, hit) &&
              hit.distanceTo(from[j]) < close + above
            )
              bare.delete(j)
        }
      }
    }
  })
}

test('Every letter lies on what carries it', { timeout: 600000 }, async (t) => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => server.close())
  const load = (file) => server.ssrLoadModule('/src/' + file + '.ts')
  const { scene } = await assemble(load)
  const { signs } = await load('kit/signs/relief')
  const all = signs.map(strokes)
  carry(scene, all)
  assert.ok(all.length > 90, 'Too few signs were hung: ' + all.length)
  const loose = all.filter((s) => s.bare.size && !(s.key in free))
  assert.deepEqual(
    loose.map((s) => `${s.key}: ${s.bare.size} of ${s.from.length} points hang in the air`),
    [],
  )
})
