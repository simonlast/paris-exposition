import { ExtrudeGeometry, Shape } from 'three'
import { backedPane, both, box, group, relief } from '../../kit/kit.ts'

// Photograph of Mulhaupt's pavilion from the bridge side. The bare
// western flank has a square head before the two round-headed lights.
// Stock and lettering inside the glazing cannot be identified.
const render = 0xe1daca
const raised = 0xece6d6
const joint = 0x958979
const frame = 0x877b69
const light = 0x33414b
const sill = 1.53
const head = 4.57
const radius = 1.16
const reveal = 0.19

function spandrel() {
  const p = new Shape()
  p.moveTo(-radius, 0)
  p.absarc(0, 0, radius, Math.PI, 0, true)
  p.lineTo(radius, radius + 0.12)
  p.lineTo(-radius, radius + 0.12)
  return new ExtrudeGeometry(p, { depth: reveal, curveSegments: 7, bevelEnabled: false })
}

// The two round openings have narrow arched casements behind the reveal.
function casement() {
  const p = new Shape()
  p.absarc(0, 0, radius, Math.PI, 0, true)
  p.absarc(0, 0, radius - 0.066, 0, Math.PI, false)
  return new ExtrudeGeometry(p, { depth: 0.047, curveSegments: 7, bevelEnabled: false })
}

// The side looking away from the bridge is a continuation by symmetry.
// The two furthest bays are behind foliage in the photograph.
function flank(length: number) {
  const edge = length / 2
  const spring = head - radius
  box(0, 0, -reveal / 2, length, sill, reveal, render)
  box(0, head + 0.12, -reveal / 2, length, 6.94 - head - 0.12, reveal, render)
  let previous = -edge
  for (const [i, station] of [2.58, 6.36, 10.24, 14.32, 18.62].entries()) {
    const x = station - edge
    const round = i === 1 || i === 2
    const half = i === 0 ? 0.946 : radius
    box(
      (previous + x - half) / 2,
      sill,
      -reveal / 2,
      x - half - previous,
      head + 0.12 - sill,
      reveal,
      render,
    )
    previous = x + half
    if (round) relief('maumejean-head', spandrel, x, spring, -reveal, 1, 1, 1, render)
    else box(x, head, -reveal / 2, half * 2, 0.12, reveal, render)
    backedPane(x, sill, -0.16, half * 2, head - sill, 0.08, i === 0 ? 0x42505b : light)
    if (round) relief('maumejean-sash', casement, x, spring, -0.119, 1, 1, 1, frame)
    else box(x, head - 0.062, -0.095, half * 2, 0.064, 0.065, frame)
    // Recessed frames. The outer board runs continuously below each light.
    box(x, sill - 0.085, -0.04, half * 2 + 0.13, 0.102, 0.235, raised)
    for (const s of both) {
      box(x + s * (half - 0.036), sill, -0.095, 0.073, head - sill, 0.069, frame)
      box(x + (s * half) / 3, sill, -0.094, 0.046, head - sill, 0.06, frame)
    }
    for (let j = 1; j <= 3; j++)
      box(x, sill + ((head - sill) * j) / 4, -0.093, half * 2, 0.046, 0.057, frame)
  }
  box((previous + edge) / 2, sill, -reveal / 2, edge - previous, head + 0.12 - sill, reveal, render)
  // Paired vertical arrises, one near the corner and another at
  // the far spring. The inscription below the parapet is illegible.
  // The horizontal register is visible as a narrow darker band. Its
  // individual marks are below the resolution of the known reproduction.
  box(-edge + 6.45, 5.77, 0.009, 11.48, 0.276, 0.024, 0xb2a693)
  box(-edge + 6.45, 6.046, 0.02, 11.48, 0.045, 0.063, raised)
  for (const u of [0.35, 12.48, length - 0.35]) {
    box(u - edge, 0.12, 0.019, 0.62, 6.815, 0.067, joint)
    for (const s of both) box(u - edge + s * 0.18, 0.07, 0.045, 0.166, 6.9, 0.145, raised)
  }
}

export function maumejean(w: number, d: number) {
  // Elevated over the lower promenade. Its open shaft spacing,
  // colour and bearer section are approximate. The foremost beam
  // cantilevers beyond the coping and the rear meets solid quay.
  box(0, -0.44, 0, w + 0.19, 0.46, d + 0.19, 0xa39782)
  for (const i of [-1, 0, 1]) {
    const x = i * (w / 2 - 0.44)
    box(x, -0.93, 0, 0.56, 0.5, d - 0.11, 0xb0a48f)
    for (const z of [-8.72, -3.96, 0.8, 5.56, 10.32]) {
      box(x, -6.04, z, 0.41, 5.17, 0.51, 0xc4b9a9)
      box(x, -1.25, z, 0.51, 0.34, 0.7, 0xbeb4a4)
    }
  }
  box(0, 0, 0, w - 2 * reveal, 6.94, d, render)
  for (const s of both) group((s * w) / 2, 0, 0, -s * 90, () => flank(d))
  box(0, 6.94, 0, w + 0.13, 0.13, d + 0.13, raised)
  box(0, 0, 0, w + 0.1, 0.21, d + 0.1, 0xb7ad9d)
  // Toward the Seine the wide dark face is divided by piers into
  // tall, closely spaced lights. The inland entrance remains uncertain.
  group(0, 0, -d / 2, 180, () => {
    const pitch = (w - 0.44) / 3
    for (const i of [-1, 0, 1]) {
      const x = i * pitch
      backedPane(x, 0.44, 0.024, pitch - 0.245, 6.23, 0.09, light)
      for (const s of both) box(x + s * pitch * 0.14, 0.44, 0.088, 0.053, 6.23, 0.06, frame)
      for (const y of [1, 4.54, 5.58]) box(x, y, 0.09, pitch - 0.19, 0.085, 0.086, frame)
    }
    for (const i of [-1.5, -0.5, 0.5, 1.5]) box(i * pitch, 0.12, 0.064, 0.28, 6.86, 0.248, joint)
  })
  const end = d / 2
  backedPane(0, 0.06, end + 0.035, 2.74, 3.54, 0.131, light)
  // The end is hidden. Continue the observed frame sections into the
  // estimated pair of doors and transom without inventing display stock.
  for (const x of [-1.315, 1.315]) box(x, 0.06, end + 0.109, 0.092, 3.54, 0.071, frame)
  for (const [y, h] of [
    [0.06, 0.255],
    [2.81, 0.098],
    [3.49, 0.115],
  ])
    box(0, y, end + 0.108, 2.74, h, 0.079, frame)
  for (const s of both) {
    box(s * 1.423, 0.028, end + 0.074, 0.169, 3.6, 0.229, joint)
    box(s * (w / 2 - 0.295), 0.092, end + 0.043, 0.242, 6.84, 0.138, raised)
  }
  box(0, 3.596, end + 0.072, 3.06, 0.2, 0.284, raised)
  box(0, 0.06, end + 0.103, 0.082, 3.536, 0.058, frame)
}
