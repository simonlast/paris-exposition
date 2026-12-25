// The river face of the quay where Poiret's barges lie, stone by stone. A45420S sees
// it beside the stairs of the blue barge: a deep coping, then courses of small
// blocks 19 cm high, and a round recess for a mooring ring. The courses are read
// from the joints at three places, and carried on along the bank at the same size.
// In metres along the bank and inland from it.
import { Color } from 'three'
import { Form } from '../cours/form.ts'
import { westEdge } from '../quays/quayBoat.ts'

const course = 0.192,
  first = -6.27,
  foot = -8.5,
  water = -8
const ring = { a: -49.2, y: -6.92, r: 0.19 }

export function bargeQuay() {
  const f = new Form(4542)
  const [from, to] = [-155, -43.36]
  const rows = Math.ceil((first - foot) / course)
  for (let j = 0; j < rows; j++) {
    const top = first - j * course,
      low = top - course + 0.007
    // Wet, dark and green towards the water.
    const wet = Math.min(1, Math.max(0, (water + 0.75 - top) / 0.55))
    // Three courses stop at the stone that holds the recess.
    const cut = Math.abs((top + low) / 2 - ring.y) < 0.29
    let a = to
    while (a > from + 0.2) {
      const end = cut && a > ring.a ? ring.a + 0.52 : from
      let long = Math.min(a - end, 0.5 + 0.5 * f.random())
      if (a - long - end < 0.25) long = a - end
      const mid = a - long / 2
      const d = westEdge(mid) - 0.062 - 0.014 * f.random()
      const turn = (Math.atan2(westEdge(mid - 0.3) - westEdge(mid + 0.3), 0.6) * 180) / Math.PI
      const damp = Math.min(1, Math.max(0, wet + 0.5 * (f.random() - 0.5) * wet))
      const colour = new Color(0x9a948a).lerp(new Color(0x5a5c4d), damp)
      f.use('stone', colour.getHex(), f.vary(0.13))
      f.at(mid, low, d, turn, () => f.box(0, 0, 0, long - 0.009, top - low, 0.05))
      a -= long
      if (cut && Math.abs(a - ring.a - 0.52) < 1e-6) a = ring.a - 0.5
    }
  }
  // The recess and the stone cut round it.
  const d = westEdge(ring.a) - 0.05
  f.at(ring.a, ring.y, d, 180, () => {
    const hole = Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * 2 * Math.PI
      return [ring.r * Math.cos(t), ring.r * Math.sin(t)]
    })
    f.use('stone', 0x948e84)
    f.slab(
      [
        [-0.51, -0.31],
        [0.49, -0.31],
        [0.49, 0.27],
        [-0.51, 0.27],
      ],
      0,
      0.045,
      [hole],
    )
    f.use('stone', 0x2f2d29)
    f.slab(hole, -0.01, 0.014)
    f.use('metal', 0x3a3029)
    f.tube(
      Array.from({ length: 17 }, (_, i): [number, number, number] => {
        const t = (i / 16) * 2 * Math.PI
        return [0.1 * Math.sin(t), -0.05 + 0.1 * Math.cos(t), 0.03]
      }),
      0.013,
      6,
    )
  })
  // Joints of the coping, across its top and down its face.
  f.use('stone', 0x6b655b)
  for (let a = to - 1.1; a > from; a -= 1.45 + 0.5 * f.random()) {
    f.box(a, -6.25, westEdge(a) - 0.196, 0.008, 0.521, 0.006)
    f.box(a, -5.7295, westEdge(a), 0.008, 0.001, 0.39)
  }
  return f
}
