import { script } from './clichySigns.ts'

// EALP 0 223. Three compression fields, separately fitted to the flattened
// centre and narrowing ends. R LA BOÉTIE is the house address, not a bay.
const cut: Record<string, string> = {
  M: '00 09 54 99 90',
  P: '00 09 69 87 85 64 04',
  A: '00 49 90/23 73',
  N: '00 09 90 99',
  G: '97 79 29 07 03 21 60 92 94 54',
  O: '39 17 03 20 60 82 86 69 39',
  L: '09 00 90',
  E: '99 09 00 90/05 75',
  B: '00 09 59 88 86 65 05/65 93 81 60 00',
  T: '09 99/49 40',
  I: '40 49',
  K: '09 00/99 04 90',
  F: '00 09 99/05 75',
  R: '00 09 69 87 85 64 04/44 90',
  C: '98 69 39 07 03 20 60 92/50 6- 4-',
  S: '97 69 28 07 16 84 93 71 30 02',
  '6': '89 37 04 12 40 81 83 64 24 03',
  '4': '90 99 02 92',
}
function lettering() {
  const { strip, geometry } = script()
  for (const [cx, w, label] of [
    [-0.98, 0.64, 'MMEPANGON'],
    [0, 0.858, 'LEBATIKFRANCAIS'],
    [0.98, 0.662, '64RLABOETIE'],
  ] as const) {
    const step = w / label.length
    for (const [j, ch] of [...label].entries()) {
      const half =
        ch === 'C'
          ? 0.09
          : 0.113 - 0.051 * Math.max(0, (Math.abs((2 * (j + 0.5)) / label.length - 1) - 0.5) * 2)
      const small = (cx < 0 && j === 2) || (cx > 0 && (j === 3 || j === 4))
      const x = cx + (j + 0.5) * step - w / 2
      for (const path of cut[ch].split('/')) {
        strip(
          path
            .split(' ')
            .map((p) => [
              x + step * 0.8 * (Number(p[0]) / 9 - 0.5),
              0.119 +
                half *
                  (((p[1] === '-' ? -1 : Number(p[1])) * (small ? 0.98 : 2)) / 9 + (small ? 0.02 : -1)),
            ]),
          0.011,
          0.009,
        )
      }
    }
    // EALP 0 223 puts four small scrolls against each title frame.
    for (const horizontal of [-1, 1])
      for (const vertical of [-1, 1]) {
        const ox = cx + horizontal * w * 0.488
        const oy = 0.119 + vertical * 0.09
        strip(
          Array.from({ length: 13 }, (_, i) => {
            const a = i * 0.585
            const r = 1 - i * 0.061
            return [ox + horizontal * r * 0.052 * Math.cos(a), oy + vertical * r * 0.023 * Math.sin(a)]
          }),
          0.008,
          0.01,
        )
      }
    const h = 0.119
    for (const s of [-1, 1]) {
      strip(
        [
          [-0.522, 0.062],
          [-0.226, 0.115],
          [0.226, 0.115],
          [0.522, 0.062],
        ].map(([i, j]) => [cx + i * w, h + s * j]),
        0.012,
        0.013,
      )
    }
  }
  const g = geometry()
  g.name = 'West · EALP 0 223'
  // The near-vertical corners of the compressed letters are trimmed
  // square at the two rails to keep long mitres out of adjacent panels.
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, Math.min(0.24, Math.max(0, pos.getY(i))))
  g.computeVertexNormals()
  return g
}
export const pangon = lettering()

// A suspended, open-work flower at the head of the central light.
// Mirror the two sprays about the stalk. Dimensions in metres.
function flower() {
  const { strip, geometry } = script()
  strip(
    [
      [0, 0],
      [0, 0.186],
      [0.008, 0.295],
      [0, 0.359],
    ],
    0.012,
    0.011,
  )
  for (const s of [-1, 1]) {
    const leaf = (p: number[][], thickness: number, rise: number) =>
      strip(
        p.map(([x, y]) => [x * s, y]),
        thickness,
        rise,
      )
    leaf(
      [
        [0.078, 0],
        [0.149, 0.267],
        [0.114, 0.441],
      ],
      0.012,
      0.009,
    )
    leaf(
      [
        [0, 0.294],
        [0.052, 0.301],
        [0.093, 0.336],
        [0.092, 0.369],
        [0.069, 0.384],
        [0.057, 0.405],
        [0.025, 0.41],
        [0, 0.392],
      ],
      0.011,
      0.01,
    )
    leaf(
      [
        [0, 0.302],
        [0.031, 0.31],
        [0.042, 0.336],
        [0.031, 0.362],
        [0, 0.373],
      ],
      0.014,
      0.013,
    )
    for (const i of [0, 1, 2, 3]) {
      const y = 0.042 + i * 0.063
      const r = 0.068 + i * 0.012
      leaf(
        [
          [0, y - 0.03],
          [0.017, y + 0.008],
          [r * 0.6, y + 0.038],
          [r, y + 0.049],
          [r + 0.008, y + 0.025],
          [r - 0.011, y + 0.019],
        ],
        0.01,
        0.012 + i * 0.0008,
      )
    }
  }
  const g = geometry()
  g.name = 'West · EALP suspended flower'
  g.computeBoundingBox()
  g.translate(0, -g.boundingBox!.min.y, 0)
  return g
}
export const pendant = flower()

// Three paired scrolls under the bright bosses, repeated at each
// of the six pinches in the photographic grille.
function clasp() {
  const { strip, geometry } = script()
  for (const sy of [0.049, 0.151, 0.253]) {
    for (const s of [-1, 1]) {
      strip(
        Array.from({ length: 10 }, (_, i) => {
          const a = 0.66 * i + 0.05
          const r = 0.043 - 0.0032 * i
          return [s * r * Math.cos(a), sy + s * r * Math.sin(a)]
        }),
        0.012,
        0.011,
      )
    }
  }
  const g = geometry()
  g.name = 'West · EALP clasp'
  return g
}
export const scrolls = clasp()
