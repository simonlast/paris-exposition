import { BufferGeometry, Color, Float32BufferAttribute, Uint8BufferAttribute } from 'three'

// Pedestal-mounted shop studies. Heights in metres, section centred on its
// foot. Each cut is an ellipse with its own displacement, folds and finish.
type Cut = [y: number, width: number, depth: number, x?: number, z?: number]
function modelling(name: string) {
  const pos: number[] = [],
    rgb: number[] = [],
    ix: number[] = []
  function loft(cuts: Cut[], tone: number, n = 12, fold = 0, bands?: number[]) {
    const colour = new Color()
    const index = (j: number, i: number) => j * n + ((i + n) % n)
    const base = pos.length / 3
    for (let j = 0; j < cuts.length; j++) {
      const [y, w, d, cx = 0, cz = 0] = cuts[j]
      const band = bands?.[j] ?? tone
      colour.setHex(band)
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n
        const offset = fold * (Math.cos(5 * a + 0.87 * y) + 0.23 * Math.cos(9 * a - 1.2 * y))
        const r = 1 + offset * (1.18 - 0.67 * y)
        const scallop = fold ? fold * 0.14 * Math.cos(3 * a + 0.67 * y) : 0
        pos.push(cx + w * Math.sin(a) * r, y + scallop, cz + d * Math.cos(a) * r)
        rgb.push(Math.round(colour.r * 255), Math.round(colour.g * 255), Math.round(colour.b * 255))
        if (j && y !== cuts[j - 1][0]) {
          const b = base + index(j - 1, i),
            c = base + index(j - 1, i + 1)
          ix.push(b, c, b + n, c, c + n, b + n)
        }
      }
    }
    const top = base + n * (cuts.length - 1)
    for (let i = 2; i < n; i++) ix.push(base, base + i, base + i - 1, top, top + i - 1, top + i)
  }
  function finish() {
    const g = new BufferGeometry()
    g.name = name
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new Uint8BufferAttribute(rgb, 3, true))
    // Continuous texture coordinates for relief's small-scale woven grain.
    const uv = []
    for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] + 0.32 * pos[i + 2], pos[i + 1])
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(ix)
    g.computeVertexNormals()
    return g
  }
  return { loft, finish }
}

const pearl = 0xf7e9d0,
  ebony = 0x362936,
  rim = 0xca9755
function dress(kind: 'bands' | 'coat' | 'satin') {
  const { loft, finish } = modelling('West · ' + kind)
  // Ebony round foot and small brass neck. No anatomical figure underneath.
  loft(
    [
      [0, 0.149, 0.139],
      [0.026, 0.149, 0.139],
      [0.042, 0.124, 0.118],
      [0.05, 0.019, 0.019],
      [1.509, 0.019, 0.019],
      [1.522, 0.074, 0.067],
      [1.545, 0.074, 0.067],
    ],
    ebony,
  )
  loft(
    [
      [1.409, 0.067, 0.062],
      [1.556, 0.065, 0.062],
      [1.576, 0.044, 0.045],
    ],
    rim,
  )
  const coat = kind === 'coat'
  const cut: Cut[] = [
    [0.183, 0.244, 0.181, -0.018],
    [0.226, 0.247, 0.184, -0.018],
    [0.385, 0.226, 0.173, -0.011],
    [0.573, 0.203, 0.152],
    [0.755, 0.185, 0.132, 0.006],
    [0.88, 0.19, 0.141, 0.011],
    [0.977, 0.176, 0.124, 0.014],
    [1.104, 0.168, 0.126, 0.019],
    [1.218, 0.185, 0.153, 0.018, 0.022],
    [1.331, 0.188, 0.138, 0.011, 0.012],
    [1.406, 0.222, 0.118, 0.006],
    [1.436, 0.208, 0.104],
    [1.48, 0.088, 0.084],
    [1.484, 0.057, 0.054],
  ]
  if (kind === 'bands') {
    const colours = [
      ebony,
      rim,
      pearl,
      0xce4833,
      0x333c60,
      pearl,
      ebony,
      0xad442c,
      pearl,
      0x30395a,
      rim,
      ebony,
      pearl,
    ]
    // Duplicate boundary rings for sharp dyed stripes without coplanar faces.
    const parts: Cut[] = [],
      shades: number[] = []
    for (let j = 0; j < colours.length; j++) {
      parts.push(cut[j], cut[j + 1])
      shades.push(colours[j], colours[j])
    }
    loft(parts, pearl, 20, 0.066, shades)
  } else if (coat) loft(cut, 0xefd2b1, 20, 0.055)
  else {
    // Two bands along the lower hem, like the brightest cloth at Pangon.
    const skirt: Cut[] = [
      cut[0],
      cut[1],
      cut[1],
      [0.278, 0.235, 0.178, -0.015],
      cut[2],
      cut[2],
      ...cut.slice(3),
    ]
    loft(skirt, pearl, 20, 0.127, [rim, rim, 0x713c46, 0xd19d65, 0x874f44])
  }
  for (const s of [-1, 1]) {
    if (kind !== 'bands') {
      loft(
        [
          [0.767, 0.088, 0.085, s * 0.254, 0.082],
          [0.809, 0.094, 0.089, s * 0.261, 0.074],
          [1.019, 0.079, 0.082, s * 0.249, 0.044],
          [1.278, 0.079, 0.085, s * 0.23],
          [1.392, 0.064, 0.082, s * 0.202],
          [1.434, 0.027, 0.046, s * 0.17],
        ],
        coat ? 0xdcb99a : pearl,
        12,
        0.053,
      )
    }
    if (coat) {
      loft(
        [
          [0.78, 0.094, 0.103, s * 0.255, 0.082],
          [0.886, 0.1, 0.11, s * 0.251, 0.069],
        ],
        0x85584c,
        12,
        0.042,
      )
      loft(
        [
          [0.935, 0.03, 0.03, s * 0.02, 0.142],
          [1.223, 0.076, 0.059, s * 0.075, 0.153],
          [1.391, 0.106, 0.077, s * 0.111, 0.077],
          [1.5, 0.085, 0.075, s * 0.078, 0.038],
          [1.525, 0.083, 0.07, s * 0.058, 0.031],
        ],
        0x805443,
        14,
        0.046,
      )
    }
  }
  if (!coat)
    loft(
      [
        [0.863, 0.201, 0.149, 0.009],
        [0.897, 0.204, 0.153, 0.013],
      ],
      kind === 'bands' ? 0x873729 : rim,
    )
  return finish()
}
function bust() {
  const { loft, finish } = modelling('West · mannequin')
  loft(
    [
      [0, 0.149, 0.127],
      [0.037, 0.149, 0.127],
      [0.052, 0.108, 0.091],
      [0.083, 0.095, 0.084],
    ],
    ebony,
  )
  loft(
    [
      [0.076, 0.133, 0.106],
      [0.116, 0.165, 0.123],
      [0.248, 0.225, 0.128],
      [0.284, 0.228, 0.11],
      [0.329, 0.139, 0.091],
      [0.369, 0.066, 0.063],
      [0.464, 0.06, 0.059],
    ],
    pearl,
  )
  head(loft, 0)
  return finish()
}
function head(build: ReturnType<typeof modelling>['loft'], lift: number) {
  function loft(profile: Cut[], shade: number) {
    build(
      profile.map(([y, x, z, u, v]) => [y + lift, x, z, u, v]),
      shade,
    )
  }
  loft(
    [
      [0.41, 0.038, 0.042, 0, 0.071],
      [0.455, 0.078, 0.091, 0, 0.034],
      [0.511, 0.091, 0.099, 0, 0.028],
      [0.581, 0.096, 0.099, 0, 0.019],
      [0.637, 0.089, 0.084, 0, 0.013],
      [0.669, 0.056, 0.067],
      [0.687, 0.031, 0.039],
    ],
    pearl,
  )
  loft(
    [
      [0.424, 0.059, 0.063, 0, -0.044],
      [0.542, 0.108, 0.094, 0, -0.013],
      [0.589, 0.112, 0.123, 0, 0.007],
      [0.668, 0.1, 0.109, 0, 0.001],
      [0.694, 0.073, 0.086],
      [0.707, 0.022, 0.036],
    ],
    0x443638,
  )
  loft(
    [
      [0.577, 0.117, 0.131, 0, 0.011],
      [0.597, 0.114, 0.131, 0, 0.016],
      [0.644, 0.11, 0.123],
      [0.696, 0.097, 0.105],
      [0.722, 0.061, 0.083],
      [0.732, 0.032, 0.044],
    ],
    0xb7654f,
  )
}
export const stripes = dress('bands'),
  wrap = dress('coat'),
  gown = dress('satin'),
  mannequin = bust()

// Rapport général XI, pl. XXIII. Two full-height Siégel & Stockmann
// display figures, one covered by a light cape, one in a dark coat.
function maxFigure(cape: boolean) {
  const { loft, finish } = modelling(cape ? 'West · cape' : 'West · long coat')
  loft(
    [
      [0, 0.294, 0.247],
      [0.029, 0.294, 0.247],
      [0.039, 0.272, 0.229],
    ],
    ebony,
    16,
  )
  for (const s of [-1, 1]) {
    const x = s * 0.063,
      z = s * 0.064
    loft(
      [
        [0.035, 0.046, 0.113, x, z + 0.047],
        [0.058, 0.048, 0.117, x, z + 0.047],
        [0.093, 0.032, 0.044, x, z],
        [0.222, 0.04, 0.044, x, z - 0.013],
        [0.444, 0.05, 0.056, x, z - 0.008],
      ],
      pearl,
      9,
    )
  }
  if (cape) {
    loft(
      [
        [0.317, 0.391, 0.281, -0.057],
        [0.368, 0.385, 0.272, -0.05],
        [0.558, 0.357, 0.248, -0.034],
        [0.787, 0.329, 0.207, -0.012],
        [1.08, 0.272, 0.179],
        [1.351, 0.219, 0.14],
        [1.407, 0.194, 0.126],
        [1.452, 0.081, 0.083],
      ],
      pearl,
      22,
      0.108,
      [0xbd9264, pearl],
    )
    for (const s of [-1, 1])
      loft(
        [
          [1.296, 0.032, 0.052, s * 0.049, 0.093],
          [1.407, 0.082, 0.091, s * 0.081, 0.062],
          [1.48, 0.091, 0.079, s * 0.093, 0.016],
          [1.511, 0.057, 0.063, s * 0.077],
        ],
        0xe6d4b9,
        9,
        0.041,
      )
    loft(
      [
        [0.322, 0.013, 0.023, -0.055, 0.273],
        [0.775, 0.021, 0.021, -0.014, 0.21],
        [1.061, 0.019, 0.021, 0, 0.176],
        [1.388, 0.015, 0.024, 0, 0.123],
      ],
      0xcbb29a,
      7,
    )
  } else {
    const cloth = 0x553d34
    loft(
      [
        [0.308, 0.248, 0.172],
        [0.424, 0.266, 0.187],
        [0.561, 0.257, 0.173],
        [0.76, 0.214, 0.147],
        [1.026, 0.194, 0.138],
        [1.262, 0.217, 0.166],
        [1.388, 0.214, 0.121],
        [1.46, 0.072, 0.082],
      ],
      cloth,
      16,
      0.074,
      [0x9e8063, 0x81624c, cloth],
    )
    for (const s of [-1, 1])
      loft(
        [
          [0.945, 0.07, 0.071, s * 0.265, 0.073],
          [1.008, 0.081, 0.079, s * 0.257, 0.053],
          [1.185, 0.064, 0.077, s * 0.246],
          [1.356, 0.072, 0.089, s * 0.191],
          [1.402, 0.043, 0.05, s * 0.161],
        ],
        cloth,
        9,
        0.038,
        [0x9b754f, cloth],
      )
    loft(
      [
        [1.374, 0.164, 0.124],
        [1.441, 0.144, 0.13],
        [1.49, 0.091, 0.098],
      ],
      0x322a25,
      12,
    )
  }
  loft(
    [
      [1.383, 0.058, 0.066],
      [1.587, 0.061, 0.069],
    ],
    pearl,
    9,
  )
  head(loft, 1.102)
  return finish()
}
export const maxLight = maxFigure(true),
  maxDark = maxFigure(false)

// The right fabric in EALP 0 223 hangs in long irregular patterned
// folds. Only the alternation of light and dark areas is recoverable.
function batik() {
  const { loft, finish } = modelling('West · batik')
  loft(
    [
      [0, 0.173, 0.155],
      [0.031, 0.158, 0.141],
      [0.057, 0.016, 0.016],
      [1.519, 0.017, 0.017],
    ],
    ebony,
    9,
  )
  const rows: Cut[] = []
  for (let j = 0; j <= 20; j++) {
    const y = 0.215 + j * 0.066
    const w = 0.269 - 0.043 * y + 0.041 * Math.cos(3.8 * y)
    rows.push([y, w, 0.148, 0.032 * Math.sin(y * 4), 0.012])
  }
  loft(rows, 0x62413c, 16, 0.139)
  loft(
    [
      [1.521, 0.275, 0.132],
      [1.568, 0.171, 0.094],
      [1.611, 0.081, 0.061],
    ],
    0x623a39,
    12,
    0.078,
  )
  const g = finish()
  const c = g.attributes.color
  for (let j = 0; j <= 20; j++)
    for (let i = 0; i < 16; i++) {
      const ix = 36 + j * 16 + i
      const x = i + 0.95 * Math.cos(j * 0.76)
      const dye = Math.cos(x * 2.1 + j * 0.764) + Math.sin(j * 1.27 - x * 1.614)
      const light = Math.max(0, Math.min(1, dye - 0.16))
      c.setXYZ(ix, 0.104 + 0.814 * light, 0.036 + 0.73 * light, 0.029 + 0.507 * light)
    }
  return g
}
export const hanging = batik()
