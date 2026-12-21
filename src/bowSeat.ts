import * as T from 'three'

// Rol 751, x2680–3040, y5070–5400. Two low upholstered chairs.
// Width and rake from the feet and rear crest. The inner
// profile, textile repeat and colours are estimates. Local front is -Z.
export function bowSeat() {
  const xyz: number[] = [],
    uv: number[] = [],
    tone: number[] = [],
    index: number[] = []
  const wood = new T.Color(0x322727),
    foot = new T.Color(0xc3b89c)
  function point(x: number, y: number, z: number, c: T.Color, u = 0, v = 0) {
    xyz.push(x, y, z)
    tone.push(c.r, c.g, c.b)
    uv.push(u, v)
  }
  function quad(a: number, b: number, c: number, d: number) {
    index.push(a, b, c, a, c, d)
  }
  // Rows run left to right around the outside, viewed from +Z. Use
  // arc length along the arms, so the flowers turn around both corners.
  const rows = [
    [-0.301, -0.306, 0.705],
    [-0.301, -0.245, 0.718],
    [-0.301, 0.19, 0.727],
    [-0.3, 0.272, 0.735],
    [-0.293, 0.304, 0.743],
    [-0.259, 0.314, 0.749],
    [0, 0.317, 0.756],
    [0.259, 0.314, 0.749],
    [0.293, 0.304, 0.743],
    [0.3, 0.272, 0.735],
    [0.301, 0.19, 0.727],
    [0.301, -0.245, 0.718],
    [0.301, -0.306, 0.705],
  ]
  // The padding is thicker than the rear corner radius. Offsetting a
  // normal there folds the inner skin back over itself. Loft to a second
  // rounded corner instead, ending on the straight inner back and sides.
  const corner = [
    [0.208, 0.204],
    [0.202, 0.218],
    [0.184, 0.224],
  ]
  let run = 0
  for (const [i, [x, z, h]] of rows.entries()) {
    const a = rows[Math.max(i - 1, 0)],
      b = rows[Math.min(i + 1, rows.length - 1)]
    if (i) run += Math.hypot(x - a[0], z - a[1])
    const n = new T.Vector2(a[1] - b[1], b[0] - a[0]).normalize()
    const inside = corner[Math.min(i, rows.length - 1 - i) - 3]
    const first = xyz.length / 3
    const profile = [
      [0.0, 0.246, 0.69],
      [0.009, h - 0.052, 1],
      [0.004, h - 0.015, 1],
      [-0.014, h, 1],
      [-0.051, h - 0.008, 1],
      [-0.08, h - 0.05, 0.96],
      [-0.092, 0.325, 0.47],
      [-0.076, 0.246, 0.42],
    ]
    for (const [j, [r, y, light]] of profile.entries()) {
      const v = j < 4 ? y : 2 * h - y + 0.04
      const t = -r / 0.092
      const px = inside && r < 0 ? x + t * (Math.sign(x) * inside[0] - x) : x + n.x * r
      const pz = inside && r < 0 ? z + t * (inside[1] - z) : z + n.y * r
      point(px, y, pz, new T.Color().setScalar(light), 0.08 + run * 0.47, 0.035 + v * 0.69)
      if (i && j) quad(first - 8 + j - 1, first + j - 1, first + j, first - 8 + j)
    }
    if (i) quad(first - 1, first + 7, first, first - 8)
  }
  // Rolled front edge with the fabric flowing over the lip.
  const edge = xyz.length / 3
  for (const x of [-0.229, -0.203, 0, 0.203, 0.229]) {
    const crown = 0.019 * (1 - Math.pow(x / 0.229, 4))
    const section = [
      [-0.307, 0.241],
      [-0.328, 0.268],
      [-0.329, 0.329],
      [-0.3, 0.366 + crown],
      [-0.18, 0.38 + crown],
      [0.255, 0.357],
    ]
    for (const [j, [z, y]] of section.entries()) {
      const k = xyz.length / 3
      point(
        x,
        y,
        z,
        new T.Color().setScalar(0.63 + 0.36 * Math.min(1, (y - 0.24) * 8) - Math.max(z, 0)),
        0.5 + x * 0.47,
        0.4 + (y + z) * 0.69,
      )
      if (k - edge >= 6 && j) quad(k - 7, k - 6, k, k - 1)
    }
  }
  quad(edge, edge + 24, edge + 29, edge + 5)
  // The end cuts need a transverse weave. Sharing the curved surface's
  // vertices would sample a line of the print across the entire arm.
  function endCut(start: number, count: number, reverse: boolean, axis: number) {
    const base = xyz.length / 3
    // Each arm end has its own strip in the unused side margin.
    // Shift by 352 design units, an integral number of warp repeats.
    const inset = axis === 0 ? Math.sign(xyz[3 * start]) * (352 / 1024) : 0
    for (let j = 0; j < count; j++) {
      const i = 3 * (start + j)
      point(
        xyz[i],
        xyz[i + 1],
        xyz[i + 2],
        new T.Color().fromArray(tone, i),
        0.5 + inset + xyz[i + axis] * 0.47,
        0.035 + xyz[i + 1] * 0.69,
      )
      if (j < 2) continue
      if (reverse) index.push(base, base + j, base + j - 1)
      else index.push(base, base + j - 1, base + j)
    }
  }
  endCut(0, 8, false, 0)
  endCut(edge - 8, 8, true, 0)
  endCut(edge, 6, true, 2)
  endCut(edge + 24, 6, false, 2)
  // Tapered uprights, bright ferrules and thin dark apron.
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x = sx * 0.303,
        z = sz * 0.311
      for (const [low, high, r, R, c] of [
        [0, 0.026, 0.011, 0.012, foot],
        [0.026, 0.26, 0.01, 0.0175, wood],
        [0.235, sz > 0 ? 0.742 : 0.704, 0.016, 0.013, wood],
      ] as const) {
        const k = xyz.length / 3
        for (const [y, w] of [
          [low, r],
          [high, R],
        ]) {
          point(x - w, y, z + w, c)
          point(x + w, y, z + w, c)
          point(x + w, y, z - w, c)
          point(x - w, y, z - w, c)
        }
        for (let j = 0; j < 4; j++) {
          const u = k + j,
            v = k + ((j + 1) % 4)
          quad(u, v, v + 4, u + 4)
        }
        quad(k + 4, k + 5, k + 6, k + 7)
      }
    }
  for (const s of [-1, 1]) {
    // Solid top and bottom returns beneath the upholstered shell.
    for (const side of [true, false]) {
      const k = xyz.length / 3
      for (const y of [0.224, 0.257])
        for (const r of [0.0, 0.028])
          for (const t of [-1, 1]) {
            if (side) point((0.311 - r) * s, y, -0.307 * t * s, wood)
            else point(0.304 * t * s, y, (0.317 - r) * s, wood)
          }
      quad(k, k + 1, k + 5, k + 4)
      quad(k + 2, k + 6, k + 7, k + 3)
      quad(k + 4, k + 5, k + 7, k + 6)
      quad(k, k + 2, k + 3, k + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.name = 'Poiret upholstered seat'
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tone, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Index zero uses the darker ground. Keep the frame and ferrules on the
// shared white origin. Both prints have the same developed cloth scale.
export function bowFinish(map: T.Texture) {
  const silk = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.79 })
  silk.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      #ifdef USE_MAP
        if (uv.x > 0.) vMapUv.x = .5 * (vMapUv.x + float(gl_InstanceID));
      #endif
    `,
    )
    // Coarse groups of yarns, about 4–5 mm, expressed in the same cloth UVs
    // as the print. Withdraw the dye modulation before the sampling limit.
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      #ifdef USE_MAP
        vec2 yarn = vMapUv * vec2(1024.,312.);
        vec2 footprint = fwidth(yarn);
        float clear = 1. - smoothstep(.16,.46,max(footprint.x,footprint.y));
        vec2 weave = sin(6.283185*yarn);
        diffuseColor.rgb *= 1. + clear * dot(weave, vec2(.089,.064));
      #endif
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      #ifdef USE_MAP
        if (vMapUv.x > 0.) roughnessFactor = .94;
      #endif
    `,
      )
  }
  return silk
}
