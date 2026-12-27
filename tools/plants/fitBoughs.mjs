// Turns, lowers and widens chosen trees until their leaves fall where a
// photograph has leaves, without drawing the scene.
//
//   node tools/plants/fitBoughs.mjs A45403 goal.mjs
//
// The goal file says what is wanted, in fractions of the plate from its top
// left corner:
//   export const want = (x, y) => 1 for leaves, a negative number for clear, 0 for either
//   export const free = [[x, z], ...]    trees that may change. A third entry has
//     options for one tree: a trunk that shows needs a tall tree to be thick.
//     `places: [[x, z], ...]` there tries a tree nobody has surveyed on other spots.
//   export const sunny = [[x, y, z], ...]   optional: corners of a wall or court
//     that lies in the sun. Leaves between it and the sun count against a tree.
//   export const options = { height: [13, 16], width: [0.4, 0.6], turns: 24 }
// Listing the trees takes the assembled scene, about two minutes. They are kept
// in .test/standing.json; delete it after trees have moved.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { createServer } from 'vite'

const [id, goalFile] = process.argv.slice(2)
const { want, free, options, sunny } = await import(pathToFileURL(resolve(goalFile)))
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
})
const mod = (name) => server.ssrLoadModule('/src/' + name + '.ts')
const list = '.test/standing.json'
if (!existsSync(list)) {
  const { assemble } = await import('../assemble.mjs')
  await assemble(mod)
  const { standing } = await mod('plants/foliage')
  mkdirSync('.test', { recursive: true })
  writeFileSync(
    list,
    JSON.stringify(
      standing.map(({ tree, form, matrix }) => ({ ...tree, form, matrix: matrix.elements })),
    ),
  )
}
const trees = JSON.parse(readFileSync(list, 'utf8'))
const { readTrees } = await mod('plants/treeMesh')
const { treeDepth, treeForm, widthOf } = await mod('plants/foliage')
const packed = gunzipSync(readFileSync('src/plants/trees.bin'))
const forms = readTrees(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength))

const match = (await mod('archive/matches')).findMatch(id)
const camera = new T.PerspectiveCamera(match.fov, match.aspect, 0.1, 900)
camera.position.set(match.x, match.eye, match.z)
camera.rotation.set(match.pitch * T.MathUtils.DEG2RAD, -match.yaw * T.MathUtils.DEG2RAD, 0, 'YXZ')
camera.updateMatrixWorld()
camera.updateProjectionMatrix()
camera.projectionMatrix.elements[9] = match.shift * 2
const view = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse)

const views = [view]
if (sunny) {
  // The court as the sun sees it, filling a second picture.
  const { sun } = (await import('../light/photoHours.ts')).parisLight(id, true)
  console.log(
    'sun',
    sun
      .toArray()
      .map((v) => v.toFixed(2))
      .join(' '),
  )
  const lamp = new T.OrthographicCamera(-1, 1, 1, -1, -60, 60)
  lamp.position.set(...sunny[0])
  lamp.lookAt(lamp.position.clone().sub(sun))
  lamp.updateMatrixWorld()
  const box = new T.Box3().setFromPoints(
    sunny.map((p) => new T.Vector3(...p).applyMatrix4(lamp.matrixWorldInverse)),
  )
  Object.assign(lamp, { left: box.min.x, right: box.max.x, bottom: box.min.y, top: box.max.y })
  lamp.updateProjectionMatrix()
  views.push(lamp.projectionMatrix.clone().multiply(lamp.matrixWorldInverse))
}

const [wide, high] = [64, 48]
const leaf = new T.Vector3()
// Leaves of one tree in each cell of the plate.
function cover(tree, { height, width, angle, x = tree.x, z = tree.z }) {
  // Half the directions belong to a second form of chestnut.
  const { leaves, count } = forms[treeForm({ ...tree, angle, width })]
  width = widthOf({ ...tree, angle, width })
  const h = height * (tree.matrix[5] / tree.height)
  const matrix = new T.Matrix4()
    .makeRotationY(angle)
    .scale(
      new T.Vector3(
        h * width,
        h,
        h * width * (tree.wall || tree.forked || tree.traced !== undefined ? 1 : treeDepth(angle)),
      ),
    )
    .setPosition(x, tree.matrix[13], z)
  const cells = new Float32Array(wide * high * views.length)
  for (const [v, view] of views.entries())
    for (let i = 0; i < count; i += 2) {
      leaf
        .set(
          leaves.getInt16(20 * i, true),
          leaves.getInt16(20 * i + 2, true),
          leaves.getInt16(20 * i + 4, true),
        )
        .divideScalar(2000)
        .applyMatrix4(matrix)
        .applyMatrix4(view)
      if (Math.abs(leaf.z) > 1 || Math.abs(leaf.x) >= 1 || Math.abs(leaf.y) >= 1) continue
      cells[
        v * wide * high +
          Math.floor(((1 - leaf.y) / 2) * high) * wide +
          Math.floor(((leaf.x + 1) / 2) * wide)
      ]++
    }
  return cells
}
const add = (sum, cells) => cells.forEach((c, i) => (sum[i] += c))
const goal = Float32Array.from({ length: wide * high }, (_, i) =>
  want(((i % wide) + 0.5) / wide, (Math.floor(i / wide) + 0.5) / high),
)
// A goal may ask for nothing but a clear view.
const all = goal.reduce((sum, w) => sum + Math.max(0, w), 0) || 1
const clear = views.length > 1 ? all / (wide * high) : 0
const score = (cells) => {
  let sum = 0
  cells.forEach((c, i) => {
    sum += (goal[i] ?? -clear) * Math.min(1, c / 2.5)
  })
  return sum / all
}
const show = (cells) => {
  if (sunny)
    console.log(
      'shaded',
      Math.round((100 * cells.slice(wide * high).filter((c) => c > 1).length) / (wide * high)) + ' %',
    )
  for (let y = 0; y < high; y += 2) {
    const row = Array.from({ length: wide }, (_, x) => cells[y * wide + x] + cells[(y + 1) * wide + x])
    console.log(row.map((c) => (c > 8 ? '#' : c > 2 ? '+' : c ? '.' : ' ')).join(''))
  }
}

const chosen = free.map(([x, z]) => trees.find((t) => Math.hypot(t.x - x, t.z - z) < 0.6))
const base = new Float32Array(wide * high * views.length)
for (const t of trees)
  if (!chosen.includes(t) && Math.hypot(t.x - match.x, t.z - match.z) < 30)
    add(base, cover(t, { width: 1, angle: 0, ...t }))
const now = base.slice()
for (const t of chosen) add(now, cover(t, { width: 1, angle: 0, ...t }))
if (sunny) {
  // Which trees stand in the light, to choose the ones that may change.
  const shade = (t) =>
    cover(t, { width: 1, angle: 0, ...t })
      .slice(wide * high)
      .filter((c) => c > 1).length
  for (const t of trees.filter((t) => Math.hypot(t.x - sunny[0][0], t.z - sunny[0][2]) < 40)) {
    const share = shade(t) / (wide * high)
    if (share > 0.02)
      console.log(
        'in the sun',
        t.x.toFixed(1),
        t.z.toFixed(1),
        t.height.toFixed(1),
        Math.round(100 * share) + ' %',
      )
  }
}
console.log('now', score(now).toFixed(2))
show(now)

const choices = chosen.map((t, i) => {
  const { height: heights, width: widths, places = [[t.x, t.z]] } = free[i][2] ?? options
  return places.flatMap(([x, z]) =>
    heights.flatMap((height) =>
      widths.flatMap((width) =>
        Array.from({ length: options.turns }, (_, i) => {
          const form = { x, z, height, width, angle: +((i * 2 * Math.PI) / options.turns).toFixed(2) }
          return [form, cover(t, form)]
        }),
      ),
    ),
  )
})
// One tree at a time, from several starts.
let best = [-Infinity]
for (let start = 0; start < 5; start++) {
  const picked = choices.map((c) => c[(start * 97 + 13) % c.length])
  let top = -Infinity
  for (let round = 0; round < 4; round++)
    for (let j = 0; j < chosen.length; j++) {
      const rest = base.slice()
      picked.forEach(([, cells], i) => i !== j && add(rest, cells))
      for (const choice of choices[j]) {
        const reached = score(rest.map((c, i) => c + choice[1][i]))
        if (reached > top + 1e-6) [top, picked[j]] = [reached, choice]
      }
    }
  if (top > best[0]) best = [top, picked]
}
const end = base.slice()
best[1].forEach(([form, cells], i) => {
  console.log(chosen[i].x.toFixed(1), chosen[i].z.toFixed(1), JSON.stringify(form))
  add(end, cells)
})
console.log('then', best[0].toFixed(2))
show(end)
process.exit()
