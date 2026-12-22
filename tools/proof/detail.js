// Really finer shapes, for the question of how far a renderer scales. Cuts every
// triangle into n × n smaller ones and moves the new corners a little, so that no
// two pieces lie in one plane and nothing can be merged away again. The move
// depends only on the place of a corner, so shapes that met still meet.
import * as T from 'three'

const plain = (a) => a.isBufferAttribute && !a.isInstancedBufferAttribute
// Twins of a corner on either side of a seam can differ in the last bit.
const round = (v) => Math.round(v * 16384)
function jolt(x, y, z, k) {
  let h =
    Math.imul(round(x), 73856093) ^
    Math.imul(round(y), 19349663) ^
    Math.imul(round(z), 83492791) ^
    Math.imul(k, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1
}

// Changes the geometry in place and returns it. Each old triangle becomes n² new
// ones that follow each other, so ranges of the old list only grow by n².
export function finer(g, n) {
  const position = g.attributes.position
  const names = Object.keys(g.attributes).filter((k) => !g.attributes[k].isInstancedBufferAttribute)
  const was = names.map((k) => {
    const a = g.attributes[k]
    if (plain(a) && !a.isFloat16BufferAttribute) return a
    // Interleaved numbers and half floats, as plain ones.
    const array = new Float32Array(a.count * a.itemSize)
    for (let i = 0; i < a.count; i++)
      for (let c = 0; c < a.itemSize; c++) array[i * a.itemSize + c] = a.getComponent(i, c)
    return new T.BufferAttribute(array, a.itemSize)
  })
  const index = g.index?.array
  const corners = index ? index.length : position.count
  const triangles = Math.floor(corners / 3)
  const inner = ((n - 1) * (n - 2)) / 2
  // Corners along an edge belong to both of its triangles. One slot for each edge.
  let slots = 16
  while (slots < triangles * 4.5) slots *= 2
  const low = new Uint32Array(slots).fill(0xffffffff),
    high = new Uint32Array(slots),
    first = new Uint32Array(slots)
  const old = position.count
  // Count first, then fill arrays of the right size.
  let count = old
  const edge = (a, b) => {
    const [p, q] = a < b ? [a, b] : [b, a]
    let s = (Math.imul(p, 0x9e3779b1) ^ Math.imul(q, 0x85ebca77)) >>> 0
    s = (s ^ (s >>> 15)) & (slots - 1)
    while (low[s] !== 0xffffffff && (low[s] !== p || high[s] !== q)) s = (s + 1) & (slots - 1)
    if (low[s] === 0xffffffff) {
      low[s] = p
      high[s] = q
      first[s] = count
      count += n - 1
    }
    return first[s]
  }
  const at = (i) => (index ? index[i] : i)
  for (let t = 0; t < triangles; t++) {
    const a = at(3 * t),
      b = at(3 * t + 1),
      c = at(3 * t + 2)
    edge(a, b)
    edge(b, c)
    edge(c, a)
    count += inner
  }
  const size = was.map((a) => a.itemSize)
  const from = was.map((a) => a.array)
  const to = was.map((a, k) => {
    const array = new a.array.constructor(count * size[k])
    array.set(a.array.subarray(0, old * size[k]))
    return array
  })
  const whole = to.map((a) => !(a instanceof Float32Array))
  const spot = names.indexOf('position')
  const p = from[spot]
  // Two millimetres at most, or a hundredth of the new edge.
  const write = (v, a, b, c, u, w) => {
    const r = 1 - u - w
    for (let k = 0; k < to.length; k++) {
      const s = size[k],
        o = from[k]
      for (let i = 0; i < s; i++) {
        const value = r * o[a * s + i] + u * o[b * s + i] + w * o[c * s + i]
        to[k][v * s + i] = whole[k] ? Math.round(value) : value
      }
    }
    const span =
      Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]) / n
    return span
  }
  const move = (v, span) => {
    const q = to[spot],
      reach = Math.min(0.002, span * 0.01)
    const x = q[v * 3],
      y = q[v * 3 + 1],
      z = q[v * 3 + 2]
    q[v * 3] = x + reach * jolt(x, y, z, 1)
    q[v * 3 + 1] = y + reach * jolt(x, y, z, 2)
    q[v * 3 + 2] = z + reach * jolt(x, y, z, 3)
  }
  const list = new Uint32Array(triangles * n * n * 3)
  const seen = new Uint8Array(count)
  let inside = 0,
    end = 0
  // The new corners in the middle of triangles come after those of the edges.
  const middle = []
  count = old
  low.fill(0xffffffff)
  const grid = new Uint32Array((n + 1) * (n + 1))
  for (let t = 0; t < triangles; t++) {
    const a = at(3 * t),
      b = at(3 * t + 1),
      c = at(3 * t + 2)
    const spots = [edge(a, b), edge(b, c), edge(c, a)]
    inside = count
    count += inner
    // Row j towards c, column i towards b.
    for (let j = 0; j <= n; j++)
      for (let i = 0; i + j <= n; i++) {
        let v
        if (!i && !j) v = a
        else if (i === n) v = b
        else if (j === n) v = c
        else {
          // Along an edge, count from its corner with the lower number and work
          // out the place from that end, so both triangles agree to the last bit.
          let k = -1
          let q, r, s
          if (!j) [k, q, r, s] = [spots[0], a, b, i]
          else if (i + j === n) [k, q, r, s] = [spots[1], b, c, j]
          else if (!i) [k, q, r, s] = [spots[2], c, a, n - j]
          if (k >= 0) {
            if (q > r) [q, r, s] = [r, q, n - s]
            v = k + s - 1
            if (!seen[v]) {
              seen[v] = 1
              move(v, write(v, q, r, r, s / n, 0))
            }
          } else {
            v = inside++
            move(v, write(v, a, b, c, i / n, j / n))
          }
        }
        grid[j * (n + 1) + i] = v
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i + j < n; i++) {
        const o = j * (n + 1) + i
        list[end++] = grid[o]
        list[end++] = grid[o + 1]
        list[end++] = grid[o + n + 1]
        if (i + j < n - 1) {
          list[end++] = grid[o + 1]
          list[end++] = grid[o + n + 2]
          list[end++] = grid[o + n + 1]
        }
      }
  }
  names.forEach((name, k) => {
    const next = new T.BufferAttribute(to[k], size[k], was[k].normalized)
    next.usage = was[k].usage
    g.setAttribute(name, next)
  })
  g.setIndex(new T.BufferAttribute(list, 1))
  const { start, count: length } = g.drawRange
  g.setDrawRange(start * n * n, length * n * n)
  for (const group of g.groups) {
    group.start *= n * n
    group.count *= n * n
  }
  return g
}

// Every shape of a scene, or only what stands within `reach` metres of a place.
export function finerScene(scene, n, near) {
  const done = new Set(),
    left = {}
  let before = 0,
    after = 0
  const box = new T.Box3(),
    ball = near && new T.Sphere(new T.Vector3(near.x, near.y ?? 1.6, near.z), near.reach)
  scene.updateMatrixWorld(true)
  const skip = (why, count) => (left[why] = (left[why] ?? 0) + count)
  scene.traverse((o) => {
    const g = o.geometry
    if (!o.isMesh || done.has(g)) return
    const count = (g.index ?? g.attributes.position)?.count / 3
    if (near && !box.setFromObject(o).intersectsSphere(ball)) return
    done.add(g)
    before += count
    // These read numbers by the place of a corner in its list.
    if (g.attributes.lightOffset) skip('light stored by corner', count)
    else if (g.isInstancedBufferGeometry || g.morphAttributes.position) skip('built by the card', count)
    else {
      finer(g, n)
      after += count * n * n
      return
    }
    after += count
  })
  return { n, shapes: done.size, before, after, factor: after / before, left }
}
