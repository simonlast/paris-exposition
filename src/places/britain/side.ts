import * as T from 'three'
import { layer, Mold } from '../../geometry/mold.ts'
import { britishMetal, britishSite } from './metal.ts'

// Side wall coordinates. The three measured window centres are in A45536.
// The August views A46152S and A46153S resolve the glazing and openwork.
// Architectural Record, Oct 1925 p. 368, shows a fourth bay behind
// the entrance shoulder. Its left jamb alone is visible in A45536.
export const bays = [-26.52, -21.85, -17.18, -12.51]
const tau = Math.PI * 2
const signs = [-1, 1]
const plaster = 0xf1e5d3,
  pale = 0xded3bf,
  brass = 0xaa8354
type Colours = Map<number, Mold>
const path = (n: number, at: (t: number) => T.Vector3) =>
  Array.from({ length: n + 1 }, (_, j) => at(j / n))
const frame = (centre: number, plane: number) => (x: number, y: number, d: number) =>
  new T.Vector3(-plane - d, y, centre + x)

// A turned piece: pairs of height and radius, handed to `put` as offsets from its own axis.
function turned(
  mold: Mold,
  profile: number[][],
  put: (x: number, y: number, d: number) => T.Vector3,
  n = 6,
) {
  for (let i = 1; i < profile.length; i++) {
    const point = (k: number, [y, r]: number[]) =>
      put(r * Math.sin((k * tau) / n), y, r * Math.cos((k * tau) / n))
    mold.span(n, (k) => [point(k, profile[i - 1]), point(k, profile[i])])
  }
}

function bay(m: Colours, glass: Mold, centre: number, plane: number) {
  const at = frame(centre, plane)
  // Tones from the 2,000 pixel scan of A46152S, each against the wall beside it.
  const metal = layer(m, 0x47382f),
    gilt = layer(m, 0x7c5e49),
    amber = layer(m, 0x9a8f72),
    trim = layer(m, 0xcbc7ba),
    dark = layer(m, 0x2c2824),
    // The spear and the crown over the arch, both paler than the frames in A46152S.
    spear = layer(m, 0xced0cc),
    crest = layer(m, 0xcfb091),
    wall = layer(m, plaster),
    ledge = layer(m, pale)
  const w = 0.9,
    sill = 1.938,
    crown = (x: number) => 6.813 + 0.127 * (1 - (x / w) ** 2)
  const head = (i: number, d: number) => {
    const x = w * (i / 10 - 1)
    return at(x, crown(x), d)
  }
  wall.span(20, (i) => [head(i, 0), at(w * (i / 10 - 1), 7.04, 0)])
  wall.span(20, (i) => [head(i, -0.29), head(i, 0)])
  metal.span(20, (i) => [
    head(i, -0.262).setY(head(i, 0).y - 0.011),
    head(i, -0.205).setY(head(i, 0).y - 0.011),
  ])
  // A small reveal against the dark frame, splayed head and projected sill.
  const sillSection = [
    [1.781, -0.03],
    [1.78, 0.051],
    [1.841, 0.069],
    [1.865, 0.145],
    [1.931, 0.144],
    [sill, -0.29],
  ]
  for (let k = 1; k < sillSection.length; k++) {
    const p = (i: number, j: number) => at((i * 2 - 1) * 1.01, sillSection[j][0], sillSection[j][1])
    ledge.span(1, (i) => [p(i, k - 1), p(i, k)])
  }
  for (const s of signs) {
    for (let j = 2; j < sillSection.length; j++) {
      const p = (k: number) => at(s * 1.01, sillSection[k][0], sillSection[k][1])
      const v = ledge.vertex(p(0))
      ledge.indices.push(v, ledge.vertex(p(s > 0 ? j : j - 1)), ledge.vertex(p(s > 0 ? j - 1 : j)))
    }
    metal.span(
      1,
      (i) => [
        at(s * 0.899, sill, -0.278 + i * 0.264),
        at(s * 0.899, crown(s * 0.899), -0.278 + i * 0.264),
      ],
      s < 0,
    )
    metal.cord([at(s * 0.871, sill, -0.225), at(s * 0.871, crown(0.871), -0.225)], 0.047, 4)
  }
  // Individual quarries sit behind a continuous grid. Slight surface
  // variation is an estimate. The images do not recover the room behind it.
  const x = (i: number) => (i / 5 - 0.5) * 1.74
  const y = (i: number) => sill + i * 0.486
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 10; j++) {
      const top = (u: number) => (j === 9 ? crown(u) : y(j + 1))
      const tilt = 0.012 * Math.cos(i * 9 + j * 267),
        pitch = 0.011 * Math.sin(i * 79 + j * 7)
      glass.span(1, (k) => [
        at(x(i + k), y(j), -0.248 + tilt * k),
        at(x(i + k), top(x(i + k)), -0.248 + tilt * k + pitch),
      ])
    }
  const sash = layer(m, 0x9f9274)
  for (let j = 1; j < 10; j++)
    sash.cord([at(-0.885, y(j), -0.232), at(0.885, y(j), -0.232)], j === 7 ? 0.028 : 0.018, 4)
  for (let i = 1; i < 5; i++)
    sash.cord([at(x(i), sill, -0.232), at(x(i), crown(x(i)), -0.232)], 0.017, 4)
  // The paired stiles wave below the transom, then turn inwards.
  for (const s of signs) {
    const post = (t: number) =>
      at(s * (0.514 + 0.045 * Math.sin(t * 7 * Math.PI)), sill + 3.18 * t, -0.038)
    gilt.cord(path(24, post), 0.037, 5)
    // A turned cap under the transom, paler than the stile.
    turned(
      amber,
      [
        [3.18, 0.037],
        [3.187, 0.056],
        [3.206, 0.056],
        [3.215, 0.04],
        [3.235, 0.046],
        [3.275, 0.072],
        [3.305, 0.066],
        [3.32, 0.045],
      ],
      (x, y, d) => at(s * 0.514 + x, sill + y, d - 0.038),
    )
    // A thin rod close to the reveal, with hardly any wave.
    gilt.cord(
      path(14, (t) => at(s * (0.846 + 0.007 * Math.sin(t * 7 * Math.PI)), sill + 3.32 * t, -0.07)),
      0.012,
      3,
    )
    const band = (u: number, h: number, d: number) => at(s * u, h, d)
    for (const side of [-0.021, -0.103]) {
      gilt.span(
        1,
        (i) => [band(i ? 0.873 : 0.468, 5.251, side), band(i ? 0.873 : 0.373, 5.373, side)],
        s * (side === -0.021 ? 1 : -1) < 0,
      )
    }
    gilt.span(
      1,
      (i) => [band(i ? 0.873 : 0.373, 5.373, -0.021), band(i ? 0.873 : 0.373, 5.373, -0.103)],
      s < 0,
    )
    gilt.span(
      1,
      (i) => [band(i ? 0.873 : 0.468, 5.251, -0.103), band(i ? 0.873 : 0.468, 5.251, -0.021)],
      s < 0,
    )
    gilt.cord([band(0.514, 5.255, -0.053), band(0.514, 5.369, -0.053)], 0.073, 6)
    const stem = (t: number) => band(0.155 + 0.43 * (1 - t) ** 1.6, 5.369 + 0.8 * t, -0.073)
    gilt.cord(path(10, stem), 0.03, 5)
    // The stem rolls over inwards into a tall oval, and ends in a round scroll on the transom.
    const curl = (mold: Mold, u: number, h: number, rx: number, ry: number, from: number, way: number) =>
      mold.cord(
        path(16, (t) => {
          const a = from + way * t * 1.45 * tau,
            k = 1 - 0.68 * t
          return band(u + Math.cos(a) * rx * k, h + Math.sin(a) * ry * k, -0.073 + 0.012 * t)
        }),
        0.019,
        4,
      )
    curl(gilt, 0.092, 6.165, 0.063, 0.12, 0, 1)
    curl(amber, 0.483, 5.462, 0.1, 0.09, 0, 1)
    // Thin shoots fan out of the stem's foot towards the reveal.
    for (let j = 0; j < 4; j++)
      gilt.cord(
        path(4, (t) =>
          band(0.56 + (0.24 - 0.05 * j) * t, 5.42 + (0.2 + 0.08 * j) * Math.sin(1.9 * t), -0.08),
        ),
        0.01,
        3,
      )
    // A pale strip stands along the opening with a dark slot behind it. On it a wire runs up in waves.
    const [low, high] = [sill - 0.03, 5.8]
    const section = [
      [0.9, 0],
      [0.902, 0.022],
      [0.972, 0.022],
      [0.974, 0],
    ]
    for (let k = 1; k < section.length; k++)
      trim.span(
        1,
        (i) => [
          band(section[k - 1][0], i ? high : low, section[k - 1][1]),
          band(section[k][0], i ? high : low, section[k][1]),
        ],
        s > 0,
      )
    trim.span(1, (i) => [band(i ? 0.972 : 0.902, high, 0), band(i ? 0.972 : 0.902, high, 0.022)], s > 0)
    dark.span(1, (i) => [band(0.974, i ? high : low, 0.014), band(1.006, i ? high : low, 0.014)], s > 0)
    amber.cord([band(0.945, high, 0.012), band(0.945, high + 0.14, 0.012)], 0.02, 5)
    metal.cord(
      path(32, (t) => band(0.945 + 0.03 * Math.cos(t * 8 * Math.PI), high + 0.12 + 0.82 * t, 0.012)),
      0.008,
      3,
    )
  }
  // Central pale spear over the curls and the five-lobed metal crown.
  turned(
    spear,
    [
      [5.98, 0.008],
      [6.15, 0.03],
      [6.3, 0.066],
      [6.385, 0.096],
      [6.405, 0.06],
      [6.45, 0.088],
      [6.475, 0.052],
      [6.53, 0.07],
      [6.56, 0.036],
      [6.64, 0.03],
      [6.72, 0.004],
    ],
    (x, y, d) => at(x, y, d * 0.55 - 0.067),
  )
  // Its tail swings to one side below the curls.
  spear.cord(
    path(12, (t) => at(0.13 * t * t * t - 0.012 * Math.sin(Math.PI * t), 6.05 - 0.34 * t, -0.067)),
    0.014,
    5,
  )
  crest.cord(
    path(10, (t) => at((t - 0.5) * 0.61, 7.029 + 0.032 * Math.sin(t * Math.PI), 0.021)),
    0.025,
    4,
  )
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.153,
      h = 7.01 + 0.326 - 0.044 * Math.abs(i)
    const point = (x: number, y: number, d: number) =>
      at(i * 0.117 + y * Math.sin(a) + x, 7.01 + 0.032 * (1 - (i * i) / 4) + y * Math.cos(a), d)
    const n = 8
    const atTip = (k: number, y: number, r: number) =>
      point(r * Math.cos((tau * k) / n), y, 0.023 + r * 0.57 * Math.sin((tau * k) / n))
    for (const [y0, r0, y1, r1] of [
      [0, 0.049, 0.164, 0.071],
      [0.164, 0.071, h - 7.01, 0.008],
    ])
      crest.span(n, (k) => [atTip(k, y0, r0), atTip(k, y1, r1)], true)
  }
}

// The niche of the fountain. Its hood and frame are plaster and stand in
// body.ts. The gilded slats at the back are here.
export const fountainSill = { centre: -6.8, plane: 7.5, half: 1.343, inset: 0.358 }

function niche(m: Colours) {
  const at = frame(fountainSill.centre, fountainSill.plane)
  // Pale as straw beside the sunlit wall in A46152S.
  const gold = layer(m, 0xdfc08c),
    inside = layer(m, 0x966d40)
  const rx = 1.259,
    spring = 5.85,
    ry = 2.065
  // Gold panel with thirteen actual recessed channels. Each groove widens
  // toward the head and is interrupted by the two continuous cross-bands.
  const deep = -0.34,
    proud = -0.316
  const groove = (x: number, t: number, d: number) => {
    const a = (Math.PI / 2) * x
    const fan = t * (0.23 + 0.77 * t)
    return at(
      rx * (x * (1 - fan) + Math.sin(a) * fan),
      spring - 0.09 * (1 - t) + ry * Math.cos(a) * t,
      d,
    )
  }
  const back = (u: number, y: number, d: number) => at(rx * u, y, d)
  for (let j = -7; j <= 6; j++) {
    const l = j === -7 ? -1 : (j + 0.072) / 7,
      r = j === 6 ? 1 : (j + 0.928) / 7
    gold.span(1, (i) => [back(i ? r : l, 1, proud), back(i ? r : l, spring - 0.09, proud)])
    if (j !== -7) {
      const a = (j - 0.072) / 7
      inside.span(1, (i) => [back(i ? l : a, 1, deep), back(i ? l : a, spring - 0.09, deep)])
      for (const x of [a, l])
        inside.span(
          1,
          (i) => [back(x, 1, i ? deep : proud), back(x, spring - 0.09, i ? deep : proud)],
          x === l,
        )
    }
    // Ease out from the vertical stems. Split angles at each edge so adjacent
    // bands use the same vertices along curved seams.
    for (const [t0, t1, cut] of [
      [0, 0.22, 1],
      [0.22, 0.452, 1],
      [0.452, 0.531, 0],
      [0.531, 0.745, 1],
      [0.745, 0.81, 0],
      [0.81, 1, 1],
    ]) {
      const strip = (u: number, v: number, d: number) =>
        gold.span(2, (i) => [groove(u + ((v - u) * i) / 2, t0, d), groove(u + ((v - u) * i) / 2, t1, d)])
      strip(l, r, proud)
      if (j === -7) continue
      const a = (j - 0.072) / 7
      if (!cut) strip(a, l, proud)
      else {
        inside.span(1, (i) => [groove(i ? l : a, t0, deep), groove(i ? l : a, t1, deep)])
        for (const x of [a, l])
          inside.span(
            1,
            (i) => [groove(x, t0, i ? deep : proud), groove(x, t1, i ? deep : proud)],
            x === l,
          )
        for (const t of [t0, t1])
          if (t > 0 && t !== 0.22)
            inside.span(1, (i) => [groove(i ? l : a, t, proud), groove(i ? l : a, t, deep)], t === t1)
      }
    }
  }
}

export function britishSide(scene: T.Scene) {
  const m = new Map<number, Mold>(),
    glass = new Mold()
  for (const z of bays) bay(m, glass, z, britishSite.d / 2)
  niche(m)
  // A45536 and the August views show slender wavy flutes, duller than the mast, on
  // the lower reaches of the south masts. Hidden profiles are inferred.
  for (const s of signs) {
    const at = frame(-7 + s * 2.7, 7.83)
    for (let j = 0; j < 5; j++) {
      const point = (t: number) => {
        const a = (j * tau) / 5 + 0.31 * Math.sin(t * 5 * Math.PI)
        return at(0.096 * Math.sin(a), 0.531 + t * 1.487, 0.096 * Math.cos(a))
      }
      layer(m, 0x75695a).cord(path(28, point), 0.012, 5)
    }
    const ring = (t: number) => at(0.094 * Math.cos(t * tau), 2.02, 0.094 * Math.sin(t * tau))
    layer(m, 0x6f4f3b).cord(path(16, ring), 0.013, 6)
  }
  const pane = new T.MeshStandardMaterial({
    color: 0x534c47,
    roughness: 0.134,
    metalness: 0.125,
    envMapIntensity: 1.13,
  })
  pane.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
     #include <lights_fragment_end>
     // The angular gap over the river between gallery and opposite roofs.
     vec3 ray=transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,normal),viewMatrix);
     float sky=smoothstep(.054,.24,ray.y);
     reflectedLight.indirectSpecular*=mix(1.46,4.72,sky);
     reflectedLight.indirectSpecular+=sky*.026*vec3(.93,1.,1.12);
   `,
    )
  }
  britishMetal(scene, m, glass, 'British flank', 0, pane)
}
