import * as T from 'three'

// Mature trees grown offline by tools/plants/grow.mjs. Wood is a tree of
// nodes. Every leaf is stored, twenty bytes each, in an order whose every
// prefix covers the whole crown. One unit is a metre on a 12.9 m tree.
export type Tree = {
  // x, y, z, radius, light, parent
  nodes: Float32Array
  // Place, span, midrib, sky access, face, tone and sun from four sides.
  leaves: DataView
  count: number
  radius: number
  base: number
  top: number
}

export async function loadTrees(url: string) {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw Error('Cannot load the trees')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return readTrees(await new Response(stream).arrayBuffer())
}

export function readTrees(buffer: ArrayBuffer): Tree[] {
  const counts = new Uint32Array(buffer)
  const words = new Float32Array(buffer)
  let i = 1
  const trees = Array.from({ length: counts[0] }, () => {
    const n = counts[i],
      count = counts[i + 1]
    const [radius, base, top] = words.subarray(i + 2, (i += 5))
    const nodes = words.subarray(i, (i += 6 * n))
    const leaves = new DataView(buffer, 4 * i, 20 * count)
    i += 5 * count
    return { nodes, leaves, count, radius, base, top }
  })
  if (i !== words.length) throw Error('Invalid tree file')
  return trees
}

// Continuous tubes, one per limb. A fork starts inside its parent.
// `skip` keeps one ring in so many along straight distant limbs.
export function woodGeometry({ nodes }: Pick<Tree, 'nodes'>, least: number, coarse = false, skip = coarse ? 3 : 1) {
  const count = nodes.length / 6
  const at = (i: number) => new T.Vector3(nodes[6 * i], nodes[6 * i + 1], nodes[6 * i + 2])
  const children: number[][] = Array.from({ length: count }, () => [])
  for (let i = 0; i < count; i++) if (nodes[6 * i + 5] >= 0) children[nodes[6 * i + 5]].push(i)
  const out = { position: [] as number[], normal: [] as number[], uv: [] as number[], leaf: [] as number[], index: [] as number[] }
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
      ? thick > 0.12 ? 7 : 3
      : thick > 0.15 ? 40 : thick > 0.07 ? 9 : thick > 0.03 ? 6 : thick > 0.009 ? 4 : 3
    const path = chain.filter((_, j) => j % skip === 0 || j === chain.length - 1)
    const rings = path.map((node) => ({ p: at(node), r: nodes[6 * node + 3], light: nodes[6 * node + 4] }))
    // The bole spreads into its roots over the last half metre, too short a
    // stretch for the grown nodes to show.
    const rooted = from < 0 && !coarse
    if (rooted)
      for (const y of [-0.02, 0.05, 0.13, 0.25, 0.45, 0.8]) {
        const j = rings.findIndex((ring) => ring.p.y > y)
        if (j < 1 || rings[j].p.y - y < 0.02 || y - rings[j - 1].p.y < 0.02) continue
        const [a, b] = [rings[j - 1], rings[j]]
        const t = (y - a.p.y) / (b.p.y - a.p.y)
        rings.splice(j, 0, { p: a.p.clone().lerp(b.p, t), r: T.MathUtils.lerp(a.r, b.r, t), light: T.MathUtils.lerp(a.light, b.light, t) })
      }
    // Wood never thins at a stroke, and its joints are bends rather than corners.
    for (let j = rings.length - 2; j >= (rooted ? 8 : 0); j--) rings[j].r = Math.min(rings[j].r, 1.3 * rings[j + 1].r + 0.003)
    if (skip === 1 && !coarse && (thick > 0.012 || !least))
      for (let j = rings.length - 2; j >= 1; j--) {
        const [o, a, b, c] = [rings[j - 1], rings[j], rings[j + 1], rings[Math.min(j + 2, rings.length - 1)]]
        if (a.p.distanceTo(b.p) < 0.14) continue
        const p = a.p.clone().add(b.p).multiplyScalar(0.5625).addScaledVector(o.p, -0.0625).addScaledVector(c.p, -0.0625)
        rings.splice(j + 1, 0, { p, r: (a.r + b.r) / 2, light: (a.light + b.light) / 2 })
      }
    // A limb leaves its parent through a collar.
    if (from >= 0 && !coarse && rings.length > 3 && thick > 0.03) {
      // It has to swell outside the bark of the parent, so count from there.
      const wide = nodes[6 * from + 3], own = rings[1].r
      for (const [out, more] of [[0.75, 1.42], [1.1, 1.3], [1.6, 1.15], [2.4, 1.04]]) {
        let left = out * wide, j = 1
        while (j < rings.length - 1 && left > rings[j].p.distanceTo(rings[j - 1].p)) left -= rings[j].p.distanceTo(rings[j - 1].p), j++
        const [a, b] = [rings[j - 1], rings[j]]
        const t = left / a.p.distanceTo(b.p)
        const r = Math.min(own * more, wide * 0.95)
        if (t > 0.95 || t < 0.05) {
          if (j > 1 || t > 0.5) rings[t > 0.5 ? j : j - 1].r = Math.max(r, rings[t > 0.5 ? j : j - 1].r)
        } else rings.splice(j, 0, { p: a.p.clone().lerp(b.p, t), r: Math.max(r, j > 1 ? Math.min(a.r, b.r) : 0), light: b.light })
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
    const row = out.position.length / 3
    for (const [j, p] of points.entries()) {
      if (j) along += p.distanceTo(points[j - 1])
      tangent.subVectors(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]).normalize()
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
        // Six roots of unequal strength, each a ridge that dies out upwards.
        const ridge = Math.max(0, Math.sin(3 * a + 0.9 * Math.sin(a + 0.7)) * Math.cos(1.5 * a + 0.4) + 0.25 * Math.sin(5 * a))
        const spread = rooted ? Math.exp(-Math.max(0, y + 0.02) * 6.5) * (0.14 + 0.85 * ridge) : 0
        const drift = a + 0.35 * Math.sin(0.8 * y + 1)
        const groove = Math.abs(Math.sin(2.5 * drift + 0.8 * Math.sin(drift - 0.4 * y))) ** 0.6 - 0.75
        const knot = Math.max(0, Math.sin(a - 1.9 * y) * Math.sin(2.7 * y + 2 * Math.sin(a))) ** 3
        return [1 + old * (0.03 * Math.sin(3 * a + y * 0.7) + 0.075 * groove + 0.06 * knot) + foot * 0.16 * Math.sin(5 * a + 1.2) + spread, spread]
      }
      for (let k = 0; k <= sides; k++) {
        const a = (2 * Math.PI * (k % sides)) / sides
        const [flute, spread] = swell(a, p.y)
        point.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a))
        out.position.push(p.x + point.x * r * flute, p.y + point.y * r * flute, p.z + point.z * r * flute)
        if (old) {
          // The surface turns with its flutes.
          const e = 0.05, lean = (swell(a + e, p.y)[0] - swell(a - e, p.y)[0]) / (2 * e * flute)
          point.addScaledVector(right, lean * Math.sin(a)).addScaledVector(across, -lean * Math.cos(a))
        }
        point.y += 1.1 * spread
        point.normalize()
        out.normal.push(point.x, point.y, point.z, 0)
        out.uv.push((k / sides) * repeats, along * scale)
        const light = rings[j].light * (p.y < 0.35 ? 0.55 + 1.3 * Math.max(0, p.y) : 1)
        out.leaf.push(light, 0, T.MathUtils.clamp((0.05 - r) * 8, 0, 0.3), 0.3 + 0.6 * T.MathUtils.smoothstep(r, 0.006, 0.055) + 0.1 * T.MathUtils.smoothstep(r, 0.045, 0.24))
        if (j && k) {
          const q = row + j * (sides + 1) + k
          out.index.push(q - sides - 2, q - sides - 1, q - 1, q - sides - 1, q, q - 1)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  const bytes = Uint8Array.from(out.leaf, (v) => Math.round(255 * Math.max(0, Math.min(1, v))))
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(out.position), 3))
  g.setAttribute('normal', new T.BufferAttribute(Int8Array.from(out.normal, (v) => Math.round(127 * v)), 4, true))
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(out.uv), 2))
  // Sky access, place in a crossfade, swing and tone.
  g.setAttribute('leaf', new T.BufferAttribute(bytes, 4, true))
  const Index = out.position.length / 3 > 65535 ? Uint32Array : Uint16Array
  g.setIndex(new T.BufferAttribute(new Index(out.index), 1))
  g.computeBoundingBox()
  g.boundingBox!.expandByScalar(0.12)
  g.boundingSphere = g.boundingBox!.getBoundingSphere(new T.Sphere())
  return g
}
