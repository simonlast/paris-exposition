import * as T from 'three'

// One Parisian apartment house. Every instance bends this template in the
// vertex shader: `lift` anchors a vertex to the ground, a floor or the eaves,
// and `slot` seats dormers over their own bays. x and z span one unit.
export const nominalEaves = 20
export const enum Part {
  front,
  rear,
  party,
  slate,
  zinc,
  stack,
  dormer,
  ledge,
  pot,
}

export function houseTemplate(near: boolean) {
  const p: number[] = [],
    n: number[] = [],
    lift: number[] = [],
    data: number[] = [],
    index: number[] = []
  type V = [x: number, y: number, z: number]
  // k anchors: 0 ground, 1 eaves, 2+j floor j. dx, dz are metres added after scaling.
  function quad(part: Part, v: V[], anchor: number[], shift: [number, number][] = [], slot = -1) {
    const a = p.length / 3
    const metric = v.map(([x, y, z], i) => {
      const s = shift[i] ?? [0, 0]
      return new T.Vector3(
        (slot < 0 ? x * 18 : 0) + s[0],
        y + (anchor[i] === 1 ? nominalEaves : anchor[i] > 1 ? 4.4 + 3.2 * (anchor[i] - 2) : 0),
        z * 13 + s[1],
      )
    })
    const normal = metric[1].clone().sub(metric[0]).cross(metric[2].clone().sub(metric[0])).normalize()
    v.forEach(([x, y, z], i) => {
      const s = shift[i] ?? [0, 0]
      p.push(x, y, z)
      n.push(normal.x, normal.y, normal.z)
      lift.push(anchor[i], s[0], s[1])
      data.push(part, slot)
    })
    index.push(a, a + 1, a + 2, a, a + 2, a + 3)
  }
  const h = 0.5
  const wall = (part: Part, A: [number, number], B: [number, number]) =>
    quad(
      part,
      [
        [A[0], 0, A[1]],
        [B[0], 0, B[1]],
        [B[0], 0, B[1]],
        [A[0], 0, A[1]],
      ],
      [0, 0, 1, 1],
    )
  wall(Part.front, [-h, h], [h, h])
  wall(Part.rear, [h, -h], [-h, -h])
  wall(Part.party, [h, h], [h, -h])
  wall(Part.party, [-h, -h], [-h, h])
  // Steep slate, then nearly flat zinc to a ridge.
  const slope = 1.25,
    knee = 3.1,
    ridge = 4.5
  for (const s of [1, -1]) {
    const x = h * s
    quad(
      Part.slate,
      [
        [-x, 0, x],
        [x, 0, x],
        [x, knee, x],
        [-x, knee, x],
      ],
      [1, 1, 1, 1],
      [
        [0, 0],
        [0, 0],
        [0, -s * slope],
        [0, -s * slope],
      ],
    )
    quad(
      Part.zinc,
      [
        [-x, knee, x],
        [x, knee, x],
        [x, ridge, 0],
        [-x, ridge, 0],
      ],
      [1, 1, 1, 1],
      [
        [0, -s * slope],
        [0, -s * slope],
        [0, 0],
        [0, 0],
      ],
    )
    // Gable ends of the roof, exposed where the next house is lower.
    quad(
      Part.party,
      [
        [x, 0, x],
        [x, 0, -x],
        [x, knee, -x],
        [x, knee, x],
      ],
      [1, 1, 1, 1],
      [
        [0, 0],
        [0, 0],
        [0, s * slope],
        [0, -s * slope],
      ],
    )
    const a = p.length / 3
    quad(
      Part.party,
      [
        [x, knee, x],
        [x, knee, -x],
        [x, ridge, 0],
        [x, ridge, 0],
      ],
      [1, 1, 1, 1],
      [
        [0, -s * slope],
        [0, s * slope],
        [0, 0],
        [0, 0],
      ],
    )
    index.length -= 3
  }
  // Boxes in metres about a seat on the unit plan.
  function block(
    part: Part,
    x: number,
    z: number,
    lo: V,
    hi: V,
    anchor: number,
    slot = -1,
    bottom = false,
  ) {
    const c = (i: number): V => [x, i & 2 ? hi[1] : lo[1], z]
    const d = (i: number): [number, number] => [i & 1 ? hi[0] : lo[0], i & 4 ? hi[2] : lo[2]]
    const face = (ids: number[]) =>
      quad(part, ids.map(c), [anchor, anchor, anchor, anchor], ids.map(d), slot)
    face([4, 5, 7, 6])
    face([1, 0, 2, 3])
    face([5, 1, 3, 7])
    face([0, 4, 6, 2])
    face([6, 7, 3, 2])
    if (bottom) face([0, 1, 5, 4])
  }
  // The party walls carry the flues well above the ridge.
  block(Part.stack, -h, 0.17, [-0.3, 1.2, -1.9], [0.3, 6.1, 1.9], 1)
  block(Part.stack, -h, -0.22, [-0.3, 1.2, -1.5], [0.3, 5.7, 1.5], 1)
  // Cornice across the full width.
  const span = (y: number, H: number, out: number, anchor: number) => {
    const v = (x: number, up: number): V => [x, up, h]
    quad(
      Part.ledge,
      [v(-h, y), v(h, y), v(h, y + H), v(-h, y + H)],
      [anchor, anchor, anchor, anchor],
      [
        [0, out],
        [0, out],
        [0, out],
        [0, out],
      ],
    )
    quad(
      Part.ledge,
      [v(-h, y + H), v(h, y + H), v(h, y + H), v(-h, y + H)],
      [anchor, anchor, anchor, anchor],
      [
        [0, out],
        [0, out],
        [0, 0],
        [0, 0],
      ],
    )
    quad(
      Part.ledge,
      [v(-h, y), v(h, y), v(h, y), v(-h, y)],
      [anchor, anchor, anchor, anchor],
      [
        [0, 0],
        [0, 0],
        [0, out],
        [0, out],
      ],
    )
  }
  span(-0.45, 0.5, 0.5, 1)
  if (near) {
    span(-0.16, 0.2, 0.62, 3)
    span(-0.16, 0.2, 0.5, 6)
    for (let k = 0; k < 8; k++) block(Part.dormer, 0, h, [-0.62, 0.35, -1.6], [0.62, 2.5, -0.18], 1, k)
    for (const [z, count, top] of [
      [0.17, 6, 6.1],
      [-0.22, 5, 5.7],
    ])
      for (let j = 0; j < count; j++) {
        const at = (j - (count - 1) / 2) * 0.58
        block(
          Part.pot,
          -h,
          z,
          [-0.13, top, at - 0.13],
          [0.13, top + 0.55 + (0.25 * ((j * 7) % 3)) / 2, at + 0.13],
          1,
        )
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('lift', new T.Float32BufferAttribute(lift, 3))
  g.setAttribute('part', new T.Float32BufferAttribute(data, 2))
  g.setIndex(index)
  g.boundingBox = new T.Box3(new T.Vector3(-0.55, -1, -0.6), new T.Vector3(0.55, 34, 0.6))
  g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere())
  return g
}
