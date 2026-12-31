import * as T from 'three'

// Mature trees grown offline by tools/plants/grow.mjs. Wood is a tree of
// nodes. Every leaf is stored, twenty bytes each, in an order whose every
// prefix covers the whole crown. One unit is a metre on a 12.9 m tree.
export type Tree = {
  // x, y, z, radius, light, parent. Empty where a build brings the wood ready-made (limbs.ts).
  nodes: Float32Array
  // Place, span, midrib, sky access, face, tone and sun from four sides.
  leaves: DataView
  count: number
  radius: number
  base: number
  top: number
}

// A build writes the heads of all trees first, then byte by byte all nodes, then all leaves
// (tools/packedFiles.mjs), marked by the highest bit. This gives it back as it was grown.
function inRows(buffer: ArrayBuffer): ArrayBuffer {
  const from = new Uint32Array(buffer)
  if (from[0] < 2 ** 31) return buffer
  const many = from[0] - 2 ** 31
  const heads = Array.from({ length: many }, (_, t) => from.subarray(1 + 5 * t, 6 + 5 * t))
  const planes = new Uint8Array(buffer, 4 + 20 * many)
  const out = new Uint32Array(from.length),
    bytes = new Uint8Array(out.buffer)
  out[0] = many
  const sum = (k: number) => heads.reduce((n, head) => n + head[k], 0)
  const all = [sum(0), sum(1)]
  const before = [0, 0]
  let at = 4
  for (const head of heads) {
    out.set(head, at / 4)
    at += 20
    for (const [part, wide] of [24, 20].entries()) {
      const start = part * 24 * all[0]
      for (let k = 0; k < wide; k++) {
        const plane = start + k * all[part] + before[part]
        for (let i = 0; i < head[part]; i++) bytes[at + i * wide + k] = planes[plane + i]
      }
      before[part] += head[part]
      at += wide * head[part]
    }
  }
  return out.buffer
}
// Or it leaves the nodes out, and says of the pruned forms which leaves of the grown one they keep: how
// many trees, their heads, how many are pruned, of each its tree and how many leaves it has, then a bit
// for every leaf of that tree, and all leaves byte by byte (`leavesOfTrees`).
const bare = 2 ** 31 + 2 ** 30
function readLeaves(buffer: ArrayBuffer): Tree[] {
  const counts = new Uint32Array(buffer)
  const words = new Float32Array(buffer, 0, 1 + 5 * (counts[0] - bare))
  const many = counts[0] - bare
  let i = 1 + 5 * many
  const cuts = Array.from({ length: counts[i++] }, () => ({ from: counts[i++], count: counts[i++] }))
  const kept = cuts.map(({ from }) => {
    const bits = counts.subarray(i, (i += Math.ceil(counts[2 + 5 * from] / 32)))
    return (k: number) => (bits[k >> 5] >>> (k & 31)) & 1
  })
  const planes = new Uint8Array(buffer, 4 * i)
  const all = planes.length / 20
  let before = 0
  const trees = Array.from({ length: many }, (_, t): Tree => {
    const count = counts[2 + 5 * t]
    const [radius, base, top] = words.subarray(3 + 5 * t, 6 + 5 * t)
    const bytes = new Uint8Array(20 * count)
    for (let k = 0; k < 20; k++)
      for (let j = 0, from = k * all + before; j < count; j++) bytes[20 * j + k] = planes[from + j]
    before += count
    return { nodes: new Float32Array(0), leaves: new DataView(bytes.buffer), count, radius, base, top }
  })
  if (before !== all) throw Error('Invalid tree file')
  const less = cuts.map(({ from, count }, c): Tree => {
    const tree = trees[from],
      whole = new Uint8Array(tree.leaves.buffer as ArrayBuffer),
      bytes = new Uint8Array(20 * count)
    let to = 0,
      base = Infinity
    for (let j = 0; j < tree.count; j++) {
      if (!kept[c](j)) continue
      bytes.set(whole.subarray(20 * j, 20 * j + 20), 20 * to++)
      base = Math.min(base, tree.leaves.getInt16(20 * j + 2, true) / 2000)
    }
    return { ...tree, leaves: new DataView(bytes.buffer), count, base: Math.max(base, tree.base) }
  })
  return inOrder(trees, less)
}
// The pruned ones came first and those behind them later. The traced light knows a tree by its form, so
// no number may change.
const inOrder = (trees: Tree[], less: Tree[]) => [...trees.slice(0, 21), ...less, ...trees.slice(21)]

export function readTrees(file: ArrayBuffer): Tree[] {
  if (new Uint32Array(file, 0, 1)[0] >= bare) return readLeaves(file)
  const buffer = inRows(file)
  const counts = new Uint32Array(buffer)
  const words = new Float32Array(buffer)
  let i = 1
  const trees = Array.from({ length: counts[0] }, (): Tree => {
    const n = counts[i],
      count = counts[i + 1]
    const [radius, base, top] = words.subarray(i + 2, (i += 5))
    const nodes = words.subarray(i, (i += 6 * n))
    const leaves = new DataView(buffer, 4 * i, 20 * count)
    i += 5 * count
    return { nodes, leaves, count, radius, base, top }
  })
  if (i !== words.length) throw Error('Invalid tree file')
  // The same trees after the pruners of the city, cut from the grown ones so that they add
  // nothing to the file. Two chestnuts limbed up, then an elm and a chestnut on either hand
  // cut back over a street that lies above their feet.
  const ragged = (a: number, b: number) => Math.sin(1.9 * a + 0.7) + Math.sin(3.1 * b + 1.3 * a)
  return inOrder(trees, [
    ...trees.slice(0, 2).map((tree) => pruned(tree, (x, y, z) => y < limbedTo + 0.45 * ragged(x, z))),
    ...[trees[2], trees[2], trees[0], trees[1]].map((tree, i) => {
      const hand = i % 2 ? -1 : 1
      return pruned(
        tree,
        (x, y, z) => hand * x > 1.35 + 0.08 * ragged(y, z) && y < 7 + 0.35 * ragged(x, z),
        true,
      )
    }),
  ])
}
export const limbedTo = 5.6

// Takes away the leaves in a space, and the twigs that end there. A bough that
// only passes through on its way to other leaves stays, unless it is `sawn` off there.
function pruned(tree: Tree, inside: (x: number, y: number, z: number) => boolean, sawn = false): Tree {
  const { nodes, leaves, count } = tree
  const n = nodes.length / 6
  const wanted = new Uint8Array(n),
    parent = new Uint8Array(n),
    off = new Uint8Array(n)
  for (let i = 0; i < n; i++) if (nodes[6 * i + 5] >= 0) parent[nodes[6 * i + 5]] = 1
  // Parents come before their children.
  if (sawn)
    for (let i = 1; i < n; i++)
      off[i] = off[nodes[6 * i + 5]] || Number(inside(nodes[6 * i], nodes[6 * i + 1], nodes[6 * i + 2]))
  for (let i = n - 1; i >= 0; i--) {
    const [x, y, z] = nodes.subarray(6 * i, 6 * i + 3)
    if (!parent[i] && !off[i] && !inside(x, y, z)) wanted[i] = 1
    if (wanted[i] && nodes[6 * i + 5] >= 0) wanted[nodes[6 * i + 5]] = 1
  }
  const place = new Int32Array(n)
  const wood: number[] = []
  for (let i = 0; i < n; i++) {
    if (!wanted[i]) continue
    place[i] = wood.length / 6
    const from = nodes[6 * i + 5]
    wood.push(...nodes.subarray(6 * i, 6 * i + 5), from < 0 ? from : place[from])
  }
  // A leaf by the cut goes with its twig.
  const cell = (x: number, y: number, z: number) =>
    Math.floor(x / 0.28) * 1e6 + Math.floor(y / 0.28) * 1e3 + Math.floor(z / 0.28)
  const wooded = new Set<number>()
  for (let i = 0; i < wood.length; i += 6) wooded.add(cell(wood[i], wood[i + 1], wood[i + 2]))
  const steps = [-0.28, 0, 0.28]
  const held = (x: number, y: number, z: number) =>
    (!sawn && !steps.some((d) => inside(x + d, y, z) || inside(x, y + d, z))) ||
    steps.some((a) =>
      steps.some((b) => steps.some((c) => a * b * c === 0 && wooded.has(cell(x + a, y + b, z + c)))),
    )
  const bytes = new Uint8Array(leaves.buffer, leaves.byteOffset, 20 * count)
  const kept = new Uint8Array(20 * count)
  let left = 0,
    base = Infinity
  for (let i = 0; i < count; i++) {
    const at = (k: number) => leaves.getInt16(20 * i + 2 * k, true) / 2000
    if (inside(at(0), at(1), at(2)) || !held(at(0), at(1), at(2))) continue
    kept.set(bytes.subarray(20 * i, 20 * i + 20), 20 * left++)
    base = Math.min(base, at(1))
  }
  return {
    ...tree,
    nodes: new Float32Array(wood),
    leaves: new DataView(kept.buffer, 0, 20 * left),
    count: left,
    base: Math.max(base, tree.base),
  }
}

const chance = (seed: number, k: number) => {
  const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453
  return v - Math.floor(v)
}

/** Wood down to a thickness, whether it is coarse, and which rings of a limb stay. */
export type Limb = [least: number, coarse: boolean, skip: number]
/**
 * The wood of a tree as each of these has it, one behind the other in one shape. It is drawn with the first.
 * Its groups say where each begins, and `materialIndex` which one it is. One that is no plainer than the
 * last is left out.
 */
export function woodInLayers(tree: Pick<Tree, 'nodes'>, wanted: Limb[]) {
  const all = wanted.map((how) => woodGeometry(tree, ...how))
  const some = all.filter((g, i) => !i || g.index!.count < 0.9 * all[i - 1].index!.count)
  const g = new T.BufferGeometry()
  for (const name of Object.keys(some[0].attributes)) {
    const lists = some.map((one) => one.attributes[name] as T.BufferAttribute)
    const { array, itemSize, normalized } = lists[0]
    const list = new (array.constructor as Float32ArrayConstructor)(
      lists.reduce((sum, one) => sum + one.array.length, 0),
    )
    lists.reduce((at, one) => (list.set(one.array, at), at + one.array.length), 0)
    g.setAttribute(name, new T.BufferAttribute(list, itemSize, normalized))
  }
  const index = new Uint32Array(some.reduce((sum, one) => sum + one.index!.count, 0))
  let corner = 0,
    vertex = 0
  for (const one of some) {
    const { array, count } = one.index!
    if (count) g.addGroup(corner, count, all.indexOf(one))
    for (let i = 0; i < count; i++) index[corner++] = array[i] + vertex
    vertex += one.attributes.position.count
  }
  g.setIndex(new T.BufferAttribute(index, 1))
  g.setDrawRange(0, g.groups[0].count)
  g.boundingBox = some[0].boundingBox
  g.boundingSphere = some[0].boundingSphere
  return g
}

// Continuous tubes, one per limb. A fork starts inside its parent.
// `skip` keeps one ring in so many along straight distant limbs.
export function woodGeometry(
  { nodes }: Pick<Tree, 'nodes'>,
  least: number,
  coarse = false,
  skip = coarse ? 3 : 1,
) {
  const count = nodes.length / 6
  const at = (i: number) => new T.Vector3(nodes[6 * i], nodes[6 * i + 1], nodes[6 * i + 2])
  const children: number[][] = Array.from({ length: count }, () => [])
  for (let i = 0; i < count; i++) if (nodes[6 * i + 5] >= 0) children[nodes[6 * i + 5]].push(i)
  const out = {
    position: [] as number[],
    normal: [] as number[],
    uv: [] as number[],
    leaf: [] as number[],
    index: [] as number[],
  }
  const across = new T.Vector3(),
    point = new T.Vector3()
  const starts: [number, number][] = [[-1, 0]]
  while (starts.length) {
    const [from, first] = starts.pop()!
    const chain = from < 0 ? [] : [from]
    let i = first
    for (;;) {
      chain.push(i)
      const next = children[i].filter((c) => nodes[6 * c + 3] >= least)
      if (!next.length) break
      next.sort((a, b) => nodes[6 * b + 3] - nodes[6 * a + 3])
      for (const c of next.slice(1)) starts.push([i, c])
      i = next[0]
    }
    if (chain.length < 2) continue
    const thick = nodes[6 * first + 3]
    const sides = coarse
      ? thick > 0.12
        ? 7
        : 3
      : thick > 0.15
        ? 40
        : thick > 0.07
          ? 9
          : thick > 0.03
            ? 6
            : thick > 0.009
              ? 4
              : 3
    const path = chain.filter((_, j) => j % skip === 0 || j === chain.length - 1)
    const rings = path.map((node) => ({
      p: at(node),
      r: nodes[6 * node + 3],
      light: nodes[6 * node + 4],
    }))
    // The bole spreads into its roots over the last half metre, too short a
    // stretch for the grown nodes to show.
    const rooted = from < 0 && !coarse
    if (rooted)
      for (const y of [-0.02, 0.05, 0.13, 0.25, 0.45, 0.8]) {
        const j = rings.findIndex((ring) => ring.p.y > y)
        if (j < 1 || rings[j].p.y - y < 0.02 || y - rings[j - 1].p.y < 0.02) continue
        const [a, b] = [rings[j - 1], rings[j]]
        const t = (y - a.p.y) / (b.p.y - a.p.y)
        rings.splice(j, 0, {
          p: a.p.clone().lerp(b.p, t),
          r: T.MathUtils.lerp(a.r, b.r, t),
          light: T.MathUtils.lerp(a.light, b.light, t),
        })
      }
    // Wood never thins at a stroke, and its joints are bends rather than corners.
    for (let j = rings.length - 2; j >= (rooted ? 8 : 0); j--)
      rings[j].r = Math.min(rings[j].r, 1.3 * rings[j + 1].r + 0.003)
    if (skip === 1 && !coarse && (thick > 0.012 || !least))
      for (let j = rings.length - 2; j >= 1; j--) {
        const [o, a, b, c] = [
          rings[j - 1],
          rings[j],
          rings[j + 1],
          rings[Math.min(j + 2, rings.length - 1)],
        ]
        if (a.p.distanceTo(b.p) < 0.14) continue
        const p = a.p
          .clone()
          .add(b.p)
          .multiplyScalar(0.5625)
          .addScaledVector(o.p, -0.0625)
          .addScaledVector(c.p, -0.0625)
        // A twig changes its mind at every bud.
        const kink = 0.13 * a.p.distanceTo(b.p) * (1 - T.MathUtils.smoothstep(a.r, 0.01, 0.035))
        if (kink > 0)
          p.add(
            new T.Vector3(
              chance(p.x, 1) - 0.5,
              chance(p.y, 2) - 0.5,
              chance(p.z, 3) - 0.5,
            ).multiplyScalar(kink),
          )
        rings.splice(j + 1, 0, { p, r: (a.r + b.r) / 2, light: (a.light + b.light) / 2 })
      }
    // A limb leaves its parent through a collar.
    if (from >= 0 && !coarse && rings.length > 3 && thick > 0.03) {
      // It has to swell outside the bark of the parent, so count from there.
      const wide = nodes[6 * from + 3],
        own = rings[1].r
      // One that leaves almost along its parent slips out of it. Swollen, it
      // would break through the bark again and again.
      const up =
        nodes[6 * from + 5] < 0
          ? new T.Vector3(0, 1, 0)
          : at(from)
              .sub(at(nodes[6 * from + 5]))
              .normalize()
      const steep = T.MathUtils.smoothstep(
        Math.sqrt(
          1 -
            Math.min(
              1,
              rings[Math.min(3, rings.length - 1)].p.clone().sub(rings[0].p).normalize().dot(up) ** 2,
            ),
        ),
        0.35,
        0.85,
      )
      for (const [out, more] of [
        [0.75, 1.42],
        [1.1, 1.3],
        [1.6, 1.15],
        [2.4, 1.04],
      ]) {
        let left = out * wide,
          j = 1
        while (j < rings.length - 1 && left > rings[j].p.distanceTo(rings[j - 1].p))
          ((left -= rings[j].p.distanceTo(rings[j - 1].p)), j++)
        const [a, b] = [rings[j - 1], rings[j]]
        const t = left / a.p.distanceTo(b.p)
        const r = Math.min(own * T.MathUtils.lerp(1, more, steep), wide * 0.95)
        if (t > 0.95 || t < 0.05) {
          if (j > 1 || t > 0.5) rings[t > 0.5 ? j : j - 1].r = Math.max(r, rings[t > 0.5 ? j : j - 1].r)
        } else
          rings.splice(j, 0, {
            p: a.p.clone().lerp(b.p, t),
            r: Math.max(r, j > 1 ? Math.min(a.r, b.r) : 0),
            light: b.light,
          })
      }
    }
    const points = rings.map(({ p }) => p)
    const tangent = new T.Vector3(),
      right = new T.Vector3(1, 0, 0),
      turn = new T.Quaternion(),
      last = new T.Vector3(0, 1, 0)
    tangent.subVectors(points[1], points[0]).normalize()
    turn.setFromUnitVectors(last, tangent)
    right.applyQuaternion(turn)
    last.copy(tangent)
    // Whole repeats around the limb keep the bark at a constant scale.
    const repeats = Math.max(1, Math.round((2 * Math.PI * thick) / 1.5))
    const scale = repeats / (2 * Math.PI * thick)
    let along = first * 0.37
    // The parent's axis, for the skin that runs on across the joint.
    const foot = from >= 0 ? at(from) : null,
      wide = from >= 0 ? nodes[6 * from + 3] : 0
    const axis =
      foot && nodes[6 * from + 5] >= 0
        ? foot
            .clone()
            .sub(at(nodes[6 * from + 5]))
            .normalize()
        : new T.Vector3(0, 1, 0)
    const toneOf = (r: number) =>
      0.3 + 0.6 * T.MathUtils.smoothstep(r, 0.006, 0.055) + 0.1 * T.MathUtils.smoothstep(r, 0.045, 0.24)
    const reach = new T.Vector3()
    let gone = 0,
      bark = 0
    const row = out.position.length / 3
    for (const [j, p] of points.entries()) {
      if (j) {
        const step = p.distanceTo(points[j - 1])
        gone += step
        along += step
        // The scan narrows with the limb, so it has to shorten with it too.
        bark += (step * thick) / Math.max(rings[j].r, 0.3 * thick)
      }
      tangent
        .subVectors(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)])
        .normalize()
      turn.setFromUnitVectors(last, tangent)
      right.applyQuaternion(turn)
      last.copy(tangent)
      across.crossVectors(tangent, right).normalize()
      const fork = from >= 0 && j === 0
      const end = j === points.length - 1
      let r = fork ? Math.min(rings[j].r * 0.8, thick * 1.35) : rings[j].r
      if (end) r *= 0.4
      // Buttressed foot, and flutes that run up the oldest wood below each
      // limb, drift round it and swell where a branch once stood.
      const old = T.MathUtils.smoothstep(thick, 0.12, 0.25)
      const swell = (a: number, y: number) => {
        const foot = from < 0 ? Math.exp(-Math.max(0, y) * 2.6) : 0
        // Six roots of unequal strength, each a ridge that dies out upwards. The trunks of the
        // plates go into the trodden earth almost straight (A46128S, A46192S, A73815X).
        const ridge = Math.max(
          0,
          Math.sin(3 * a + 0.9 * Math.sin(a + 0.7)) * Math.cos(1.5 * a + 0.4) + 0.25 * Math.sin(5 * a),
        )
        const spread = rooted ? Math.exp(-Math.max(0, y + 0.02) * 6.5) * (0.08 + 0.38 * ridge) : 0
        const drift = a + 0.35 * Math.sin(0.8 * y + 1)
        const groove = Math.abs(Math.sin(2.5 * drift + 0.8 * Math.sin(drift - 0.4 * y))) ** 0.6 - 0.75
        const knot = Math.max(0, Math.sin(a - 1.9 * y) * Math.sin(2.7 * y + 2 * Math.sin(a))) ** 3
        return [
          1 +
            old * (0.03 * Math.sin(3 * a + y * 0.7) + 0.075 * groove + 0.06 * knot) +
            foot * 0.16 * Math.sin(5 * a + 1.2) +
            spread,
          spread,
        ]
      }
      for (let k = 0; k <= sides; k++) {
        const a = (2 * Math.PI * (k % sides)) / sides
        const [flute, spread] = swell(a, p.y)
        point.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a))
        out.position.push(
          p.x + point.x * r * flute,
          p.y + point.y * r * flute,
          p.z + point.z * r * flute,
        )
        if (old) {
          // The surface turns with its flutes.
          const e = 0.05,
            lean = (swell(a + e, p.y)[0] - swell(a - e, p.y)[0]) / (2 * e * flute)
          point.addScaledVector(right, lean * Math.sin(a)).addScaledVector(across, -lean * Math.cos(a))
        }
        point.y += 1.1 * spread
        point.normalize()
        // The crease of a fork is filled with bark, so its skin turns from one
        // limb into the other.
        if (foot && thick > 0.03) {
          reach.fromArray(out.position, out.position.length - 3).sub(foot)
          reach.addScaledVector(axis, -reach.dot(axis))
          const off = reach.length()
          const join = 0.85 * (1 - T.MathUtils.smoothstep(off, 0.95 * wide, 1.75 * wide))
          if (off > 0.3 * wide && join > 0) {
            reach.multiplyScalar(1 / off)
            point.lerp(reach, join * T.MathUtils.smoothstep(point.dot(reach), -0.35, 0.35)).normalize()
          }
        }
        out.normal.push(point.x, point.y, point.z, 0)
        out.uv.push((k / sides) * repeats, (first * 0.37 + bark) * scale)
        const light = rings[j].light * (p.y < 0.35 ? 0.55 + 1.3 * Math.max(0, p.y) : 1)
        out.leaf.push(
          light,
          Math.sqrt(r),
          T.MathUtils.clamp((0.05 - r) * 8, 0, 0.3),
          T.MathUtils.lerp(
            Math.max(toneOf(r), toneOf(wide)),
            toneOf(r),
            foot ? T.MathUtils.smoothstep(gone, wide, 5 * wide) : 1,
          ),
        )
        if (j && k) {
          const q = row + j * (sides + 1) + k
          out.index.push(q - sides - 2, q - sides - 1, q - 1, q - sides - 1, q, q - 1)
        }
      }
    }
  }
  // Up close a twig carries buds and the stubs of last year's side shoots.
  if (!coarse && least < 0.01)
    for (let i = 1; i < count; i++) {
      const r = nodes[6 * i + 3],
        parent = nodes[6 * i + 5]
      if (
        r < 0.0075 ||
        r > 0.03 ||
        r < least ||
        children[i].length > 1 ||
        parent < 1 ||
        chance(i, 5) > 0.55
      )
        continue
      const p = at(i),
        d = p.clone().sub(at(parent)).normalize()
      const side = new T.Vector3(chance(i, 6) - 0.5, chance(i, 7) - 0.35, chance(i, 8) - 0.5)
      side.addScaledVector(d, -side.dot(d)).normalize()
      const turn = d.clone().cross(side)
      const long = 0.03 + 0.13 * chance(i, 9) ** 2,
        thin = Math.min(0.0055, 0.45 * r)
      const tip = p
        .clone()
        .addScaledVector(side, 0.75 * long)
        .addScaledVector(d, 0.66 * long)
      const row = out.position.length / 3
      for (let k = 0; k < 3; k++) {
        const a = 2.0944 * k
        const n = d.clone().multiplyScalar(-Math.cos(a)).addScaledVector(turn, Math.sin(a))
        out.position.push(p.x + thin * n.x, p.y + thin * n.y, p.z + thin * n.z)
        out.normal.push(n.x, n.y, n.z, 0)
      }
      out.position.push(tip.x, tip.y, tip.z)
      out.normal.push(side.x, side.y, side.z, 0)
      for (let k = 0; k < 4; k++) {
        out.uv.push(0.05 * k, 0.1 * k)
        out.leaf.push(nodes[6 * i + 4], 0, 0.25, 0.34)
      }
      out.index.push(row, row + 1, row + 3, row + 1, row + 2, row + 3, row + 2, row, row + 3)
    }
  const g = new T.BufferGeometry()
  const bytes = Uint8Array.from(out.leaf, (v) => Math.round(255 * Math.max(0, Math.min(1, v))))
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(out.position), 3))
  g.setAttribute(
    'normal',
    new T.BufferAttribute(
      Int8Array.from(out.normal, (v) => Math.round(127 * v)),
      4,
      true,
    ),
  )
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(out.uv), 2))
  // Sky access, root of the radius, swing and tone.
  g.setAttribute('leaf', new T.BufferAttribute(bytes, 4, true))
  const Index = out.position.length / 3 > 65535 ? Uint32Array : Uint16Array
  g.setIndex(new T.BufferAttribute(new Index(out.index), 1))
  g.computeBoundingBox()
  g.boundingBox!.expandByScalar(0.12)
  g.boundingSphere = g.boundingBox!.getBoundingSphere(new T.Sphere())
  return g
}
