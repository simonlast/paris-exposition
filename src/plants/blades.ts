import * as T from 'three'
import { grow } from '../marquetry/grown.ts'
import { twoByTwo } from '../marquetry/pairs.ts'
import { grownShape } from '../marquetry/plain.ts'
import { aboutOf } from '../marquetry/ready.ts'
import { sheetOf } from '../marquetry/sheet.ts'

// Grass that brings its own levels (marquetry/grown.ts). The shader lets blades down one after the other
// as they get farther away, in the order of their rank, while the others broaden to keep the same cover.
// So a level is the same grass without the blades that are down by then, and nothing shows when it changes.

// The share of the blades that stands at a distance in metres. The same for the shader and here.
export const standingGLSL = '(away<4. ? pow(min(1.,2.4/away),3.95) : .133*pow(min(1.,9./away),1.25))'
export const standing = (away: number) =>
  away < 4 ? Math.min(1, 2.4 / away) ** 3.95 : 0.133 * Math.min(1, 9 / away) ** 1.25
/** Beyond this they have all sunk into the turf. */
export const gone = 40
// A level has the blades that may stand from one of these distances on. The last has a single one, as
// there is no level without anything.
const steps = [0, 2.6, 3, 3.5, 4, 10, 13, 17, 22, 28, 34, gone]
/** What the chooser takes for right from so far (slopeFor in marquetry/joined.ts), for the lens of a walk. */
export const plainOff = (away: number) => (0.75 / 1249) * away

/** Where a tile lies in a shape of many, in its own units, and how many quarters it is turned. */
export type Tile = { x: number; z: number; quarters: number }

/**
 * The blades of `tile`, once for each of `places`, as a shape in pieces. Each blade is as many vertices and
 * triangles as the next, and has its rank in the second number of its direction.
 */
export function bladesOf(tile: T.BufferGeometry, places: Tile[] = [{ x: 0, z: 0, quarters: 0 }]) {
  const index = tile.index!.array,
    { position, normal } = tile.attributes as Record<string, T.BufferAttribute>
  // Those of the first blade are its own. The next one begins with the first that is not.
  let corners = 3
  const own = new Set(index.slice(0, 3))
  while (corners < index.length && [0, 1, 2].some((c) => own.has(index[corners + c]))) {
    for (let c = 0; c < 3; c++) own.add(index[corners + c])
    corners += 3
  }
  const vertices = own.size,
    each = index.length / corners
  if (each % 1 || position.count !== each * vertices) throw Error('Not every blade is like the first')
  const rank = (blade: number) => normal.getY(blade * vertices)
  const sorted = Uint32Array.from({ length: each }, (_, i) => i).sort((a, b) => rank(a) - rank(b))
  const count = each * places.length
  // The lowest rank of all tiles first, then the next.
  const bladeOf = (part: number) => sorted[Math.floor(part / places.length)]
  const { data, layout } = sheetOf(tile)
  const stride = 16 * layout.texels,
    bytes = new Int8Array(data.buffer),
    wordOf = (name: string) => layout.fields.find((f) => f.name === name)!.word

  // The shader makes a blade up to two and a half times as tall and leans it over.
  const balls = new Float32Array(4 * count)
  const [a, b] = [new T.Vector3(), new T.Vector3()]
  const reach = Float32Array.from({ length: each }, (_, blade) => {
    a.fromBufferAttribute(position, blade * vertices)
    let most = 0
    for (let v = 1; v < vertices; v++)
      most = Math.max(most, b.fromBufferAttribute(position, blade * vertices + v).distanceTo(a))
    return 2.5 * most + 0.04
  })
  for (let i = 0; i < count; i++) {
    const blade = bladeOf(i),
      [x, z] = turned(
        places[i % places.length],
        position.getX(blade * vertices),
        position.getZ(blade * vertices),
      )
    balls.set([x, position.getY(blade * vertices), z, reach[blade]], 4 * i)
  }
  const paired = twoByTwo(Uint16Array.from(index.slice(0, corners)))
  const levels = steps.map((from) => {
    // Ranks are kept in 127 steps.
    const least = from < gone ? standing(from) + 0.001 : 0
    let some = 0
    while (some < each && rank(sorted[some]) < least) some++
    return {
      corners: paired.length,
      vertices,
      parts: Math.max(1, some * places.length),
      error: plainOff(from),
    }
  })
  const box = new T.Box3(),
    ball = new T.Sphere()
  for (let i = 0; i < balls.length; i += 4) {
    ball.center.fromArray(balls, i)
    box.union(ball.set(ball.center, balls[i + 3]).getBoundingBox(new T.Box3()))
  }
  const about = {
    ...aboutOf(tile),
    box: [...box.min.toArray(), ...box.max.toArray()],
    triangles: (count * corners) / 3,
  }
  const [p, n] = [wordOf('position'), wordOf('normal')]
  const all = grownShape(
    grow({ balls, levels, stride }),
    levels,
    (_, parts, buffer, corner) => {
      const out = new Uint8Array(buffer),
        floats = new Float32Array(buffer, 0, (parts.length * vertices * stride) / 4),
        signed = new Int8Array(buffer)
      parts.forEach((part, k) => {
        const blade = bladeOf(part),
          place = places[part % places.length]
        const to = k * vertices * stride
        out.set(new Uint8Array(bytes.buffer, blade * vertices * stride, vertices * stride), to)
        for (let v = 0; v < vertices; v++) {
          const at = to + v * stride
          const f = at / 4 + p,
            d = at + 4 * n
          ;[floats[f], floats[f + 2]] = turned(place, floats[f], floats[f + 2])
          ;[signed[d], signed[d + 2]] = turned({ ...place, x: 0, z: 0 }, signed[d], signed[d + 2])
        }
        for (let i = 0; i < paired.length; i++) corner[paired.length * k + i] = paired[i] + vertices * k
      })
    },
    about,
  )
  // The blades that stand 4 m away are always there, so a lawn that one comes to is never bare.
  all.shape.userData.everywhere = { later: 0.99 * plainOff(4) }
  return all
}
/** As a turn about the vertical has it. */
function turned({ x, z, quarters }: Tile, u: number, v: number): [number, number] {
  for (let q = 0; q < quarters; q++) [u, v] = [v, -u]
  return [x + u, z + v]
}
