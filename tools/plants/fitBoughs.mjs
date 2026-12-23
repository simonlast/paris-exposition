// Turns, lowers and widens chosen trees until their leaves fall where a
// photograph has leaves, without drawing the scene.
//
//   node tools/plants/fitBoughs.mjs A45403 goal.mjs
//
// The goal file says what is wanted, in fractions of the plate from its top
// left corner:
//   export const want = (x, y) => 1 for leaves, a negative number for clear, 0 for either
//   export const free = [[x, z], ...]    trees that may change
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
const { want, free, options } = await import(pathToFileURL(resolve(goalFile)))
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
  const { standing } = await mod('foliage')
  mkdirSync('.test', { recursive: true })
  writeFileSync(list, JSON.stringify(standing.map(({ tree, form, matrix }) => ({ ...tree, form, matrix: matrix.elements }))))
}
const trees = JSON.parse(readFileSync(list, 'utf8'))
const { readTrees } = await mod('treeMesh')
const { treeDepth } = await mod('foliage')
const packed = gunzipSync(readFileSync('src/trees.bin'))
const forms = readTrees(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength))

const match = (await mod('matches')).findMatch(id)
const camera = new T.PerspectiveCamera(match.fov, match.aspect, 0.1, 900)
camera.position.set(match.x, match.eye, match.z)
camera.rotation.set(match.pitch * T.MathUtils.DEG2RAD, -match.yaw * T.MathUtils.DEG2RAD, 0, 'YXZ')
camera.updateMatrixWorld()
camera.updateProjectionMatrix()
camera.projectionMatrix.elements[9] = match.shift * 2
const view = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse)

const [wide, high] = [64, 48]
const leaf = new T.Vector3()
// Leaves of one tree in each cell of the plate.
function cover(tree, { height, width, angle }) {
  const { leaves, count } = forms[tree.form]
  const h = height * (tree.matrix[5] / tree.height)
  const matrix = new T.Matrix4()
    .makeRotationY(angle)
    .scale(new T.Vector3(h * width, h, h * width * (tree.wall || tree.forked ? 1 : treeDepth(angle))))
    .setPosition(tree.x, tree.matrix[13], tree.z)
  const cells = new Float32Array(wide * high)
  for (let i = 0; i < count; i += 2) {
    leaf
      .set(leaves.getInt16(20 * i, true), leaves.getInt16(20 * i + 2, true), leaves.getInt16(20 * i + 4, true))
      .divideScalar(2000)
      .applyMatrix4(matrix)
      .applyMatrix4(view)
    if (Math.abs(leaf.z) > 1 || Math.abs(leaf.x) >= 1 || Math.abs(leaf.y) >= 1) continue
    cells[Math.floor(((1 - leaf.y) / 2) * high) * wide + Math.floor(((leaf.x + 1) / 2) * wide)]++
  }
  return cells
}
const add = (sum, cells) => cells.forEach((c, i) => (sum[i] += c))
const goal = Float32Array.from({ length: wide * high }, (_, i) => want(((i % wide) + 0.5) / wide, (Math.floor(i / wide) + 0.5) / high))
const score = (cells) => {
  let all = 0,
    sum = 0
  cells.forEach((c, i) => {
    sum += goal[i] * Math.min(1, c / 2.5)
    all += Math.max(0, goal[i])
  })
  return sum / all
}
const show = (cells) => {
  for (let y = 0; y < high; y += 2) {
    const row = Array.from({ length: wide }, (_, x) => cells[y * wide + x] + cells[(y + 1) * wide + x])
    console.log(row.map((c) => (c > 8 ? '#' : c > 2 ? '+' : c ? '.' : ' ')).join(''))
  }
}

const chosen = free.map(([x, z]) => trees.find((t) => Math.hypot(t.x - x, t.z - z) < 0.6))
const base = new Float32Array(wide * high)
for (const t of trees) if (!chosen.includes(t) && Math.hypot(t.x - match.x, t.z - match.z) < 20) add(base, cover(t, { width: 1, angle: 0, ...t }))
const now = base.slice()
for (const t of chosen) add(now, cover(t, { width: 1, angle: 0, ...t }))
console.log('now', score(now).toFixed(2))
show(now)

const choices = chosen.map((t) =>
  options.height.flatMap((height) =>
    options.width.flatMap((width) =>
      Array.from({ length: options.turns }, (_, i) => {
        const form = { height, width, angle: +((i * 2 * Math.PI) / options.turns).toFixed(2) }
        return [form, cover(t, form)]
      }),
    ),
  ),
)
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
