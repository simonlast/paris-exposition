import * as T from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'

// WSEnd4. A45593S and A73232XS, June. The name occupies about 2/3 of
// the falling canvas, 1/5 of the slant. Exact terminals are inferred.
// Vertices run clockwise around the glyph in the rolled cloth chart.
const letters: Record<string, string> = {
  R: '00 70 91 94 75 96 99 79 76 26 29 09/21 24 54 73 72 61',
  E: '00 90 91 21 24 74 75 25 28 98 99 09',
  D: '00 60 81 92 97 88 69 09/21 28 58 77 72 51',
  F: '00 90 91 21 24 74 75 25 29 09',
  N: '00 20 75 70 90 99 79 24 29 09',
}
const width = 4.72,
  reach = 1.32,
  drop = 1.244

// Cut the ink into the sail. Each internal edge joins two triangles with
// matching positions and normals, even between two different colours.
// No second sheet of graphics, relief or camera-dependent offset.
function canopy() {
  function cloth(name: string) {
    const pos: number[] = [],
      uv: number[] = [],
      normal: number[] = [],
      index: number[] = []
    function panel(edge: T.Vector2[], holes: T.Vector2[][] = []) {
      const start = pos.length / 3
      // Reverse winding. The flat chart runs down the drop.
      for (const face of T.ShapeUtils.triangulateShape(edge, holes))
        index.push(start + face[0], start + face[2], start + face[1])
      for (const { x, y: t } of edge.concat(...holes)) {
        const s = Math.cos((Math.PI * x) / width)
        const crown = 0.036 + 0.036 * s
        pos.push(x, -drop * t - crown * Math.sin(Math.PI * t), reach * t)
        const dx = ((0.036 * Math.PI) / width) * Math.sin((Math.PI * x) / width) * Math.sin(Math.PI * t)
        const dt = drop + Math.PI * crown * Math.cos(Math.PI * t)
        normal.push(...new T.Vector3(-dx * reach, reach, dt).normalize().toArray())
        uv.push(x / width + 0.5, 1 - t)
      }
    }
    function mesh() {
      const g = new T.BufferGeometry()
      g.name = 'Redfern · ' + name
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      g.setIndex(index)
      return g
    }
    return { panel, mesh }
  }
  const clothFace = cloth('canvas'),
    ink = cloth('print')
  const pitch = width * 0.099
  const cols = [
    -width / 2,
    -width * 0.42,
    ...Array.from({ length: 8 }, (_, i) => pitch * (i - 3.5)),
    width * 0.42,
    width / 2,
  ]
  const rows = [0, 0.08, 0.19, 0.3, 0.595, 0.715, 0.84, 0.94, 1]
  for (const [i, x] of cols.slice(1).entries()) {
    const left = cols[i]
    for (const [j, t] of rows.slice(1).entries()) {
      const top = rows[j]
      const edge = [
        [left, top],
        [x, top],
        [x, t],
        [left, t],
      ].map(([u, v]) => new T.Vector2(u, v))
      const ch = 'REDFERN'[i - 2]
      if (j !== 3 || !ch) {
        clothFace.panel(edge)
        continue
      }
      const [outer, ...counters] = letters[ch]
        .split('/')
        .map((path) =>
          path
            .split(' ')
            .map(
              (p) =>
                new T.Vector2(
                  (left + x) / 2 + (Number(p[0]) / 9 - 0.5) * pitch * 0.696,
                  0.447 + (Number(p[1]) / 9 - 0.5) * 0.214,
                ),
            ),
        )
      clothFace.panel(edge, [outer])
      for (const hole of counters) clothFace.panel(hole)
      ink.panel(outer, counters)
    }
  }
  return [clothFace.mesh(), ink.mesh()]
}

const [canvas, ink] = canopy()

export function redfern(put: Put, m: Finishes, cube: T.BufferGeometry, rod: T.BufferGeometry) {
  const top = 3.45,
    back = 0.134,
    bottom = top - drop,
    pivot = 2.24,
    metal = 0x514534
  put(canvas, m.awning, 0xfff5df, 0, top, back, 1, 1, 1)
  put(ink, m.awning, 0x66504a, 0, top, back, 1, 1, 1)
  const span = Math.hypot(reach, bottom - pivot)
  for (const side of [-1, 1]) {
    const x = side * 2.29
    // The upper brackets enter the headed wall and the lower ones the stiles.
    for (const y of [top, pivot]) put(cube, m.bronze, metal, x, y, 0.061, 0.075, 0.113, 0.184)
    put(
      rod,
      m.bronze,
      metal,
      x,
      (pivot + bottom) / 2,
      back + reach / 2,
      0.013,
      span,
      0.013,
      Math.atan2(reach, bottom - pivot),
    )
    for (const [y, z] of [
      [top, back],
      [bottom, back + reach],
    ])
      put(cube, m.bronze, metal, side * (width / 2 + 0.006), y, z, 0.016, 0.053, 0.053)
  }
  for (const [y, z] of [
    [top, back],
    [bottom, back + reach],
  ])
    put(rod, m.bronze, metal, 0, y, z, 0.023, width, 0.023, 0, Math.PI / 2)
}

// A73764X locates a low side light on the river flank of plot 40. The avenue
// flank repeats its frame. One pane, and nothing to see behind it.
export function redfernSide(put: Put, m: Finishes, cube: T.BufferGeometry) {
  const iron = 0x362d29
  put(cube, m.bronze, iron, 0, 0.39, -0.066, 5.05, 0.32, 0.094)
  for (const s of [-1, 1]) {
    put(cube, m.stone, 0x493836, s * 2.318, 1.74, -0.146, 0.437, 3.16, 0.357)
    put(cube, m.bronze, iron, s * 2.088, 1.765, -0.039, 0.061, 3.11, 0.138)
  }
  put(cube, m.bronze, iron, 0, 3.12, -0.067, 4.206, 0.36, 0.194)
}
