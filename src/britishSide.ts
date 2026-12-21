import * as T from 'three'
import { layer, Mold } from './geometry/mold.ts'
import { britishMetal, britishSite } from './britishMetal.ts'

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

function bay(m: Colours, glass: Mold, centre: number, plane: number) {
  const at = frame(centre, plane)
  const metal = layer(m, 0x625649),
    gilt = layer(m, 0x745b4c),
    amber = layer(m, 0xc6ad80),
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
      at(s * (0.514 + 0.029 * Math.sin(t * 5 * Math.PI)), sill + 3.362 * t, -0.038)
    gilt.cord(path(24, post), 0.043, 5)
    for (let j = 1; j <= 5; j++) {
      const p = post(j / 5)
      amber.cord([p.clone().setY(p.y - 0.016), p.clone().setY(p.y + 0.016)], 0.054, 5)
    }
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
    const stem = (t: number) => band(0.086 + 0.555 * (1 - t) ** 2, 5.369 + 0.853 * t, -0.073)
    gilt.cord(path(12, stem), 0.035, 5)
    const curl = (u: number, h: number, r: number) =>
      gilt.cord(
        path(16, (t) => {
          const a = t * 1.23 * tau,
            radius = r * (1 - 0.74 * t)
          return band(u + Math.cos(a) * radius, h + Math.sin(a) * radius, -0.073)
        }),
        0.016,
        4,
      )
    curl(0.553, 5.459, 0.111)
    curl(0.041, 6.153, 0.088)
    // Shadowed side ties and a slender criss-cross against each reveal.
    metal.cord([band(0.892, sill, -0.008), band(0.892, 5.823, -0.008)], 0.023, 4)
    for (const h of [5.779, 6.645]) metal.cord([band(0.888, h, 0.009), band(0.97, h, -0.005)], 0.012, 4)
    for (const sign of signs)
      metal.cord(
        path(6, (t) => band(0.928 + sign * 0.041 * Math.cos(t * 6 * Math.PI), 5.779 + 0.866 * t, 0.008)),
        0.009,
        4,
      )
  }
  // Central pale spear over the curls and the five-lobed metal crown.
  const ornament = [
    [6.092, 0.013],
    [6.255, 0.073],
    [6.363, 0.113],
    [6.391, 0.059],
    [6.448, 0.096],
    [6.478, 0.062],
    [6.535, 0.089],
    [6.594, 0.052],
    [6.633, 0.007],
  ]
  for (let i = 1; i < ornament.length; i++) {
    const point = (k: number, j: number) =>
      at(
        ornament[j][1] * Math.sin((k * tau) / 8),
        ornament[j][0],
        -0.067 + ornament[j][1] * 0.55 * Math.cos((k * tau) / 8),
      )
    amber.span(8, (k) => [point(k, i - 1), point(k, i)])
  }
  gilt.cord(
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
      gilt.span(n, (k) => [atTip(k, y0, r0), atTip(k, y1, r1)], true)
  }
}

// The crown over the empty fountain has two distinct recesses. A45536
// fixes the outline, the August pair separates the blue scallops and slots.
export const fountainSill = { centre: -6.8, plane: 7.5, half: 1.343, inset: 0.358 }

function niche(m: Colours) {
  const at = frame(fountainSill.centre, fountainSill.plane)
  const wall = layer(m, plaster),
    rim = layer(m, pale),
    bronze = layer(m, brass),
    blue = layer(m, 0x3c5276),
    darkBlue = layer(m, 0x233458)
  const gold = layer(m, 0xb3965f),
    inside = layer(m, 0x604420)
  const rx = 1.259,
    spring = 5.85,
    ry = 2.065
  const arch = (t: number, w: number, h: number, d: number) =>
    at(w * Math.sin(Math.PI * (t - 0.5)), spring + h * Math.cos(Math.PI * (t - 0.5)), d)
  const intervals = 55
  const ring = (b: Mold, w0: number, h0: number, d0: number, w1: number, h1: number, d1: number) => {
    b.span(intervals, (k) => [arch(k / intervals, w0, h0, d0), arch(k / intervals, w1, h1, d1)])
  }
  // The inner reveal is deep cobalt at the front, ochre at the back.
  ring(inside, rx, ry, -0.355, rx, ry, -0.243)
  ring(blue, rx, ry, -0.243, rx, ry, 0.077)
  ring(bronze, rx, ry, 0.077, rx + 0.025, ry + 0.043, 0.098)
  ring(rim, rx + 0.025, ry + 0.043, 0.098, rx + 0.092, ry + 0.127, 0.156)
  ring(blue, rx + 0.092, ry + 0.127, 0.156, rx + 0.13, ry + 0.19, 0.075)
  for (const s of signs) {
    const border = [
      [rx, -0.355],
      [rx, -0.243],
      [rx, 0.077],
      [rx + 0.025, 0.098],
      [rx + 0.092, 0.156],
      [rx + 0.13, 0.075],
      [rx + 0.13, -0.003],
    ]
    for (const [j, part] of [inside, blue, bronze, rim, blue, blue].entries()) {
      const v = (k: number, y: number) => at(s * border[k][0], y, border[k][1])
      part.span(1, (i) => [v(i + j, 1), v(i + j, j === 5 ? spring - 0.94 : spring)], s < 0)
    }
    // Turn down and inward at each spring. The eased tangent matches
    // the hood and continues against the vertical reveal below it.
    const turn = (t: number) => t * t * (3 - 2 * t)
    const height = (t: number) => spring - 0.94 * (1 - t)
    const p = (t: number) => at(s * (rx + 0.13 + 0.451 * turn(t)), height(t), 0.075 + turn(t) * 0.411)
    const q = (t: number) => at(s * (rx + 0.13), height(t), 0.075)
    const shoulder = (t: number) => {
      const v = q(t).lerp(p(t), 0.59)
      v.x += 0.106 * turn(t) * Math.sin(t * Math.PI)
      return v
    }
    const low = layer(m, 0x557188)
    for (const [j, part] of [low, darkBlue].entries()) {
      const a = j ? shoulder : q,
        b = j ? p : shoulder
      part.span(12, (i) => [a((i + 1) / 13), b((i + 1) / 13)], s > 0)
      part.indices.push(
        part.vertex(q(0)),
        part.vertex((s > 0 ? b : a)(1 / 13)),
        part.vertex((s > 0 ? a : b)(1 / 13)),
      )
    }
    // Each moulding meets the same edge on its upper and lower returns.
    const bead = (t: number) => at(s * (rx + 0.13 + 0.481 * turn(t)), height(t), 0.038 + turn(t) * 0.453)
    const edge = (t: number) => at(s * (rx + 0.13 + 0.51 * turn(t)), height(t), -0.003 + turn(t) * 0.434)
    bronze.span(13, (i) => [p(i / 13), bead(i / 13)], s > 0)
    rim.span(13, (i) => [bead(i / 13), edge(i / 13)], s > 0)
    const reveal = (t: number) =>
      at(s * (rx + 0.13 + 0.499 * turn(t)), height(t), -0.006 + turn(t) * 0.392)
    inside.span(13, (i) => [edge(i / 13), reveal(i / 13)], s > 0)
    wall.span(
      13,
      (i) => [reveal(i / 13), at(s * (rx + 0.13 + 0.499 * turn(i / 13)), height(i / 13), -0.009)],
      s > 0,
    )
  }
  // Close the flat cutout behind the raised arch, including both shoulders.
  wall.span(intervals, (i) => [
    arch(i / intervals, rx, ry, -0.001),
    at(rx * Math.sin(Math.PI * (i / intervals - 0.5)), 8.014, -0.001),
  ])
  // A continuous backing inside the ceramic shell closes the narrow seams
  // between the lobes. It starts behind the inner arched trim.
  ring(darkBlue, rx + 0.105, ry + 0.112, 0.009, 1.858, 3.142, 0.033)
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
  // Splayed ceramic hood. Each fluted shell has an arched outer edge,
  // hollow centre and a smaller pale rim toward the inner opening.
  const shells = 11
  const location = (t: number, r: number, h: number) =>
    arch(t, rx + 0.13 + 0.451 * r, ry + 0.19 + 0.845 * r, 0.075 + 0.411 * r + h)
  for (let j = 0; j < shells; j++) {
    const shell = layer(m, [0x557188, 0x718891, 0x394c72][Math.min(j, shells - 1 - j) % 3])
    const petal = (k: number, u: number) => {
      const p = k / 10,
        t = (j + p) / shells,
        wave = Math.sin(p * Math.PI)
      const r = u < 0 ? 1 : u * (0.59 + 0.388 * wave)
      return location(t, r, -0.22 * wave * Math.sin(Math.PI * Math.max(0, u)))
    }
    for (let k = 0; k < 7; k++) shell.span(10, (i) => [petal(i, k / 7), petal(i, (k + 1) / 7)])
    darkBlue.span(10, (i) => [petal(i, 1), petal(i, -1)])
    bronze.cord(
      path(10, (t) => petal(t * 10, 1)),
      0.012,
      4,
    )
    for (let k = 0; k < 2; k++) {
      const v = (i: number, h: number) =>
        location((j + (k + i / 6) / 2) / shells, h * (0.078 + 0.1 * Math.sin((i * Math.PI) / 6)), 0.024)
      rim.span(6, (i) => [v(i, 0), v(i, 1)])
    }
  }
  ring(bronze, 1.84, 3.1, 0.486, 1.87, 3.138, 0.491)
  ring(rim, 1.87, 3.138, 0.491, 1.899, 3.173, 0.431)
  ring(inside, 1.899, 3.173, 0.431, 1.888, 3.16, 0.386)
  ring(wall, 1.888, 3.16, 0.386, 1.888, 3.16, -0.009)
  // A46153S, beneath the stepped fountain pedestal. Nine shallow blue
  // scallops are visible along the lip. The sculpture remains deferred.
  for (let j = -4; j <= 4; j++) {
    const scale = 0.143,
      x = j * scale * 2
    const point = (k: number, h: number) => at(x + scale * Math.cos((k * Math.PI) / 7), 0.886 + h, 0.094)
    const strip = layer(m, 0xa8b3a8)
    strip.span(7, (k) => [point(k, 0), point(k, 0.014 + 0.089 * Math.sin((k * Math.PI) / 7))], true)
    strip.span(
      7,
      (k) => [
        point(k, 0.014 + 0.089 * Math.sin((k * Math.PI) / 7)),
        at(x + scale * Math.cos((k * Math.PI) / 7), 0.9 + 0.089 * Math.sin((k * Math.PI) / 7), 0.08),
      ],
      true,
    )
  }
  const foot = [
    [0.857, 0.023],
    [0.896, 0.084],
    [1, 0.084],
    [1, -fountainSill.inset],
  ]
  for (let i = 0; i < foot.length - 1; i++) {
    const p = (k: number, j: number) => at((2 * k - 1) * fountainSill.half, foot[j][0], foot[j][1])
    rim.span(1, (k) => [p(k, i), p(k, i + 1)])
  }
}

// The low wave border turns from the entrance to the niche and
// continues beyond the other mast. A45536 and the lower edge of A46152S.
function lowerWaves(m: Colours) {
  const metal = layer(m, 0x504337)
  const turn = 2.2 + (1.3 * Math.PI) / 2
  const onWall = (u: number, y: number) => {
    const a = Math.max(0, Math.min(Math.PI / 2, (u - 2.2) / 1.3))
    return new T.Vector3(
      -Math.min(6.2, 4 + u) - 1.302 * Math.sin(a),
      y,
      -3.1 + 1.302 * Math.cos(a) - Math.max(0, u - turn),
    )
  }
  for (const [start, end, n] of [
    [0, turn + 2.356, 11],
    [turn + 5.044, turn + 7.4, 4],
  ]) {
    const step = (end - start) / n
    for (let j = 0; j < n; j++) {
      const u = start + j * step
      const strand = path(6, (t) =>
        onWall(u + t * step, 1.035 + 0.138 * (1 - t) ** 2 - 0.031 * Math.sin(t * Math.PI)),
      )
      for (let k = 1; k <= 9; k++) {
        const a = ((k - 5) * Math.PI) / 5
        const r = 0.09 - 0.0084 * k
        strand.push(onWall(u + step - r * Math.sin(a), 1.125 + r * Math.cos(a)))
      }
      metal.cord(strand, 0.015, 3)
    }
  }
}

export function britishSide(scene: T.Scene) {
  const m = new Map<number, Mold>(),
    glass = new Mold()
  for (const z of bays) bay(m, glass, z, britishSite.d / 2)
  niche(m)
  lowerWaves(m)
  // A45536 and the August views show two contrasting wavy flutes on
  // the lower reaches of the south masts. Hidden profiles are inferred.
  for (const s of signs) {
    const at = frame(-7 + s * 2.7, 7.83)
    for (let j = 0; j < 5; j++) {
      const point = (t: number) => {
        const a = (j * tau) / 5 + 0.31 * Math.sin(t * 5 * Math.PI)
        return at(0.096 * Math.sin(a), 0.531 + t * 1.487, 0.096 * Math.cos(a))
      }
      layer(m, 0xbfa275).cord(path(19, point), 0.024, 4)
    }
    const ring = (t: number) => at(0.094 * Math.cos(t * tau), 2.02, 0.094 * Math.sin(t * tau))
    layer(m, 0x917250).cord(path(12, ring), 0.024, 5)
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
