import * as T from 'three'
import { grow } from '../../marquetry/grown.ts'
import { twoByTwo } from '../../marquetry/pairs.ts'
import { grownShape, plainOff } from '../../marquetry/plain.ts'
import { aboutOf } from '../../marquetry/ready.ts'
import { sheetOf } from '../../marquetry/sheet.ts'
import type { Kind } from './cloth.ts'

// A flag is sewn from patches of so many squares a side.
const patch = 4
// How far off a cloth of size 1 may take two and four squares for one, in metres.
const coarser = [45, 140]
/**
 * The net of points as a shape that brings its own levels (marquetry/grown.ts): patches whose squares get
 * larger with the distance. Each point has its mean place. The shader moves it, and finds it by its `uv`.
 */
export function net(kind: Kind) {
  const { nx, ny, count, mean, places } = kind
  const wide = Math.ceil(nx / patch),
    parts = wide * Math.ceil(ny / patch)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(mean, 3))
  const uv = new Float32Array(2 * (nx + 1) * (ny + 1)),
    faces: number[] = []
  const point = (i: number, j: number) => Math.min(ny, j) * (nx + 1) + Math.min(nx, i)
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      uv.set([i / nx, j / ny], 2 * point(i, j))
      if (i < nx && j < ny)
        faces.push(...[0, 1, 3, 0, 3, 2].map((c) => point(i + (c & 1), j + (c >> 1))))
    }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  // Two bytes a number, as pieces have them.
  const { array: ways } = g.attributes.normal
  const short = Int16Array.from({ length: (ways.length / 3) * 4 }, (_, i) =>
    i % 4 < 3 ? Math.round(32767 * ways[((i / 4) | 0) * 3 + (i % 4)]) : 0,
  )
  g.setAttribute('normal', new T.BufferAttribute(short, 4, true))

  const at = (part: number, i: number, j: number) =>
    point(patch * (part % wide) + i, patch * Math.floor(part / wide) + j)
  // How far the wind ever takes each point from its mean place.
  const points = (nx + 1) * (ny + 1),
    strays = new Float32Array(points)
  for (let i = 0, far = T.DataUtils.fromHalfFloat; i < points * count; i++) {
    const [x, y, z] = [far(places[4 * i]), far(places[4 * i + 1]), far(places[4 * i + 2])]
    strays[i % points] = Math.max(strays[i % points], Math.sqrt(x * x + y * y + z * z))
  }
  const balls = new Float32Array(4 * parts),
    box = new T.Box3(new T.Vector3(...kind.low), new T.Vector3(...kind.high))
  const spot = new T.Vector3(),
    middle = new T.Vector3()
  for (let part = 0; part < parts; part++) {
    const own = Array.from({ length: (patch + 1) ** 2 }, (_, k) =>
      at(part, k % (patch + 1), Math.floor(k / (patch + 1))),
    )
    middle.set(0, 0, 0)
    for (const v of own) middle.addScaledVector(spot.fromArray(mean, 3 * v), 1 / own.length)
    const reach = own.map((v) => middle.distanceTo(spot.fromArray(mean, 3 * v)) + strays[v])
    balls.set([...middle.toArray(), Math.max(...reach)], 4 * part)
  }
  const sizes = [1, 2, 4]
  const corners = sizes.map((step) => {
    const side = patch / step,
      list: number[] = []
    for (let j = 0; j < side; j++)
      for (let i = 0; i < side; i++)
        list.push(...[0, 1, 3, 0, 3, 2].map((c) => (j + (c >> 1)) * (side + 1) + i + (c & 1)))
    return twoByTwo(Uint16Array.from(list))
  })
  const levels = sizes.map((step, k) => ({
    corners: corners[k].length,
    vertices: (patch / step + 1) ** 2,
    parts,
    error: k ? plainOff(coarser[k - 1]) : 0,
  }))
  const { data, layout } = sheetOf(g)
  const stride = 16 * layout.texels,
    bytes = new Uint8Array(data.buffer)
  const { shape, plain } = grownShape(
    grow({ balls, levels, stride }),
    levels,
    (level, list, buffer, corner) => {
      const out = new Uint8Array(buffer),
        step = sizes[level],
        side = patch / step + 1
      const { vertices } = levels[level]
      list.forEach((part, n) => {
        for (let v = 0; v < vertices; v++) {
          const from = stride * at(part, step * (v % side), step * Math.floor(v / side))
          out.set(bytes.subarray(from, from + stride), stride * (vertices * n + v))
        }
        corners[level].forEach((c, i) => (corner[corners[level].length * n + i] = vertices * n + c))
      })
    },
    {
      ...aboutOf(g),
      box: [...box.min.toArray(), ...box.max.toArray()],
      triangles: (parts * corners[0].length) / 3,
    },
  )
  return { shape, whole: plain[0].shape }
}
