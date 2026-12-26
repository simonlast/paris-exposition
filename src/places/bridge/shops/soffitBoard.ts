import * as T from 'three'
import cast from './soffitRelief.json' with { type: 'json' }

const bytes = (code: string) => Uint8Array.from(atob(code), (c) => c.charCodeAt(0))
const words = (code: string) => new Uint16Array(bytes(code).buffer)
const [across, along] = cast.size
// Height of the board's own box. A panel is hung with this thickness.
const thick = 34

type Corner = number[] // u, v, height in mm, and the turn of the surface

// One casting, from tools/soffit.py. Local Y points into the slab and the
// flowers hang below it. `visible` is the part above the lower rail.
function carve({ points, turn, faces }: typeof cast.near, direction: -1 | 1, visible: number) {
  const p = words(points),
    n = new Int8Array(bytes(turn).buffer),
    f = words(faces)
  const corners: Corner[] = Array.from({ length: p.length / 3 }, (_, i) => [
    p[i * 3] / (across - 1),
    p[i * 3 + 1] / (along - 1),
    p[i * 3 + 2] / 100,
    n[i * 2] / 100,
    n[i * 2 + 1] / 100,
  ])
  const index: number[] = []
  const cuts = new Map<string, number>()
  const cut = (a: number, b: number) => {
    const key = Math.min(a, b) + ':' + Math.max(a, b)
    if (!cuts.has(key)) {
      const t = (visible - corners[a][1]) / (corners[b][1] - corners[a][1])
      cuts.set(key, corners.push(corners[a].map((q, i) => T.MathUtils.lerp(q, corners[b][i], t))) - 1)
    }
    return cuts.get(key)!
  }
  for (let i = 0; i < f.length; i += 3) {
    const kept: number[] = []
    for (let k = 0; k < 3; k++) {
      const a = f[i + k],
        b = f[i + ((k + 1) % 3)]
      const inside = corners[a][1] <= visible
      if (inside) kept.push(a)
      if (inside !== corners[b][1] <= visible) kept.push(cut(a, b))
    }
    for (let k = 2; k < kept.length; k++) index.push(kept[0], kept[k], kept[k - 1])
  }
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = []
  // What the rail cuts off is left out.
  const used = [...new Set(index)],
    place = new Map(used.map((k, i) => [k, i]))
  for (const [u, v, h, x, y] of used.map((k) => corners[k])) {
    position.push(direction * (v / visible - 0.5), -0.5 - h / thick, direction * (u - 0.5))
    // Hanging the board stretches it, and its normals by the inverse.
    const down = -Math.sqrt(Math.max(0, 1 - x * x - y * y))
    const q = new T.Vector3(
      direction * y * 1.171,
      (down * thick) / 1000,
      direction * x * 0.892,
    ).normalize()
    normal.push(q.x, q.y, q.z)
    uv.push(u, 1 - v)
  }
  const g = new T.BufferGeometry()
  g.name = 'Painted soffit'
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index.map((k) => place.get(k)!))
  return g
}

export function paintedBoard(direction: -1 | 1, visible = 1) {
  const g = carve(cast.near, direction, visible)
  // From afar a tenth of the triangles keep every flower in the round.
  g.userData.coarse = { shape: carve(cast.far, direction, visible), off: 3.4 / thick }
  return g
}
