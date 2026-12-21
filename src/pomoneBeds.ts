import { setSmoothNormals } from './geometry/mold.ts'
import { pomoneBorder, pomonePots, pomoneReturn, soilDepth } from './pomoneSeats.ts'
import { staticBatches } from './renderer/staticBatches.ts'
import * as T from 'three'
import { pomoneArcade, pomoneSteps } from './model.ts'

const { x, first, scale, datum, probe } = pomoneArcade
const pitch = pomoneArcade.pitch / scale,
  recess = pomoneArcade.recess / scale
const { width, center, north, south } = pomoneSteps

function ornament(pos: number[], colors: number[], idx: number[]) {
  const g = new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  setSmoothNormals(g)
  return g
}

// Paired turns, measured in the 790 × 287 projected bay chart.
// Follow the flared upper arch down into the adjacent lower curl.
// The route under the opaque tie must be interpolated.
function scroll(
  vertex: (x: number, y: number, z: number, tint: number, gain?: number) => number,
  idx: number[],
  guide: number[][],
  length: number,
  course: number,
  level: number,
  pier = false,
) {
  const line = new T.CatmullRomCurve3(
    guide.map(([u, v]) => new T.Vector3((u * pitch) / 790, 5.9 - (v * 1.65) / 287, 0)),
  )
  const path = line.getSpacedPoints(length)
  function at(t: number, offset: number, d: number, tint: number, gain = 1) {
    const p = line.getPointAt(t)
    const tangent = line.getTangentAt(t)
    // The hook clears the tie on its outer and inner left strokes.
    // The returning tip tucks behind both the tie and the neighbouring leaf.
    const over =
      pier && d > 0.335
        ? (1 - T.MathUtils.smoothstep(p.x, 0.014, 0.235)) *
          T.MathUtils.smoothstep(p.y, 4.634, 4.748) *
          (1 - T.MathUtils.smoothstep(p.y, 4.985, 5.156))
        : 0
    return vertex(p.x - tangent.y * offset, p.y + tangent.x * offset, d + 0.074 * over, tint, gain)
  }
  // Bevel into the fascia. The centre arris separates two tracks.
  for (let i = 0; i < path.length; i++) {
    const t = i / length
    const w = Math.min(1, 0.59 + Math.min(t, 1 - t) * 13)
    const k = at(t, -0.086 * w, 0.335, 0x574949)
    at(t, -0.052 * w, level, 0x342d2b)
    at(t, 0, level + 0.012, 0x7d6b4e)
    at(t, 0.052 * w, level, 0x342d2b)
    at(t, 0.086 * w, 0.335, 0x574949)
    if (i > 0) for (let j = k; j < k + 4; j++) idx.push(j - 5, j, j + 1, j - 5, j + 1, j - 4)
  }
  // Place beads by distance along each offset, so the inner return
  // doesn't collapse at the tight end of the scroll.
  for (const side of [-1, 1]) {
    const samples = path.map((p, i) => {
      const d = line.getTangentAt(i / length)
      return p.clone().add(new T.Vector3(-d.y, d.x, 0).multiplyScalar(0.047 * side))
    })
    const dist = [0]
    for (let i = 1; i <= length; i++) dist.push(dist[i - 1] + samples[i].distanceTo(samples[i - 1]))
    const n = Math.round((course * dist[length]) / line.getLength())
    function fraction(pixel: number) {
      let j = 1
      while (j < length && dist[j] < pixel) j++
      return (j - 1 + (pixel - dist[j - 1]) / (dist[j] - dist[j - 1])) / length
    }
    for (let i = 0; i < n; i++) {
      const t = (d: number) => fraction(((i + 0.5 + d) * dist[length]) / n)
      const tint = (i * 19 + course) % 7 < 3 ? 0xb49e7e : 0xccba9d
      const r = side * 0.045
      const k = at(t(0), r, level + 0.03, tint)
      for (let q = 0; q < 4; q++) {
        const a = (q * Math.PI) / 2 + 0.57 + 0.04 * Math.sin(i * 2.14)
        at(t(Math.cos(a) * 0.52), r + Math.sin(a) * 0.046, level - 0.01, tint, 0.82)
      }
      for (let q = 0; q < 4; q++) idx.push(k, k + 1 + q, k + 1 + ((q + 1) % 4))
    }
  }
}
// A45587S, rectified between piers at z=109.032,114.934 and 120.836.
// A47096S confirms the two rows on the flanking turns and uninterrupted
// dark tie except at the left stroke of the broad central wreath.
// Individual bead counts, projection and colours are inferred.
function wreaths() {
  const pos: number[] = [],
    colors: number[] = [],
    idx: number[] = []
  const color = new T.Color()
  function vertex(x: number, y: number, z: number, tint: number, intensity = 1) {
    pos.push(x, y, z)
    color.setHex(tint).multiplyScalar(intensity)
    colors.push(color.r, color.g, color.b)
    return pos.length / 3 - 1
  }
  function strip(u: number, y: number, z: number, w: number, h: number, c: number) {
    const v = vertex(u, y, 0.335, c)
    vertex(u + w, y, w < h ? z : 0.335, c)
    vertex(u + w, y + h, z, c)
    vertex(u, y + h, w < h ? 0.335 : z, c)
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3)
  }
  // Front face of the fascia is at 336 mm. Continue the pier lattice
  // across its field with fine crossing fillets beneath the dark tie.
  for (let j = 0; j < 62; j++) strip((j * pitch) / 62, 4.334, 0.339, 0.012, 1.53, 0x917c64)
  for (let j = 0; j < 21; j++) strip(0, 4.34 + j * 0.073, 0.34, pitch, 0.012, 0x9b866b)

  const flanks = [
    [147, 142],
    [161, 127],
    [194, 123],
    [225, 152],
    [224, 199],
    [183, 239],
    [123, 236],
    [81, 205],
    [66, 155],
    [81, 96],
    [122, 56],
    [176, 42],
    [234, 53],
    [285, 89],
    [321, 147],
    [351, 207],
    [396, 241],
    [445, 234],
    [480, 198],
    [477, 156],
    [450, 128],
    [415, 132],
    [396, 152],
  ]
  scroll(vertex, idx, flanks, 32, 65, 0.367)
  scroll(
    vertex,
    idx,
    flanks.map(([u, v]) => [760 - u, v + 2]),
    32,
    65,
    0.352,
  )
  const cx = pitch * 0.5 - 0.09
  // The left edge of the middle wreath crosses in front of the darker
  // band, the right edge falls behind. Relief depth follows that weave.
  const woven = (a: number) => 0.355 + 0.089 * T.MathUtils.smoothstep(-Math.cos(a), 0.12, 0.72)
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    const at = (r: number, z: number) =>
      vertex(cx + r * Math.cos(a), 5.074 + r * Math.sin(a), z, 0x897256)
    const n = at(0.486, 0.335)
    at(0.493, woven(a) - 0.009)
    at(0.656, woven(a) - 0.009)
    at(0.662, 0.335)
    const next = i === 23 ? n - 23 * 4 : n + 4
    for (let j = 0; j < 3; j++) {
      const p = n + j,
        q = next + j
      idx.push(p, p + 1, q + 1, p, q + 1, q)
    }
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    const height = woven(a)
    const tint = i % 5 < 2 ? 0xb69e7c : 0xd2c09f
    const petal = (b: number, r: number, d: number, c: number, power = 1) =>
      vertex(cx + r * Math.cos(b), 5.074 + r * Math.sin(b), height + d, c, power)
    const v = petal(a, 0.574, 0.019, tint)
    petal(a - 0.105, 0.54, -0.008, tint, 0.73)
    petal(a + 0.057, 0.474 + 0.024 * Math.sin(i * 2.11), -0.015, tint, 0.71)
    petal(a + 0.105, 0.54, -0.008, tint, 0.73)
    petal(a + 0.095, 0.647, -0.012, tint, 0.71)
    petal(a - 0.056, 0.695 + 0.04 * Math.cos(i * 1.42), -0.006, tint, 0.73)
    petal(a - 0.095, 0.647, -0.012, tint, 0.73)
    for (let k = 0; k < 6; k++) idx.push(v, v + 1 + ((k + 1) % 6), v + 1 + k)
  }
  // An inner fan rises above the ribbon in the centre of the brighter ring.
  for (let i = 0; i < 18; i++) {
    const a = 0.128 + i * 0.168
    const add = (b: number, r: number, z: number, c: number) =>
      vertex(cx + r * Math.cos(b), 5.074 + r * Math.sin(b), z, c)
    const v = add(a, 0.361, 0.369, 0x947a55)
    add(a - 0.082, 0.468, 0.335, 0x79603e)
    add(a + 0.082, 0.468, 0.335, 0xb4986b)
    add(a + 0.046, 0.277, 0.335, 0x867458)
    add(a - 0.046, 0.277, 0.335, 0x75624b)
    for (let k = 0; k < 4; k++) idx.push(v, v + 1 + k, v + 1 + ((k + 1) % 4))
  }
  // A47099, near opening. The span stays horizontal. The return
  // rolls under the head, with narrow projecting ribs across the roll.
  function roll(lo: number, hi: number, rib: boolean) {
    for (let i = 0; i <= (rib ? 3 : 4); i++) {
      const a = (Math.min(i, 3) * Math.PI) / 6
      function edge(u: number, r: number) {
        const y = i === 4 ? 4.21 : 4.267 - r * Math.sin(a)
        const z = i === 4 ? -0.11 : 0.157 + r * Math.cos(a)
        return vertex(u, y, z, rib ? 0x896a50 : 0x464043)
      }
      const k = edge(lo, rib ? 0.172 : 0.175)
      edge(hi, rib ? 0.185 : 0.175)
      if (i > 0) idx.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
  }
  roll(0.35, pitch - 0.35, false)
  for (let j = 0; j < 14; j++) {
    const x = 0.355 + ((pitch - 0.71) * (j + 0.5)) / 14
    roll(x - 0.016, x + 0.016, true)
  }
  // Remove only triangles wholly buried behind the solid tie, after normals.
  const geometry = ornament(pos, colors, idx)
  const visible: number[] = []
  const buried = (i: number) =>
    pos[3 * i] > 0 &&
    pos[3 * i] < pitch &&
    pos[3 * i + 1] > 4.751 &&
    pos[3 * i + 1] < 4.984 &&
    pos[3 * i + 2] < 0.406
  for (let j = 0; j < idx.length; j += 3) {
    if (!(buried(idx[j]) && buried(idx[j + 1]) && buried(idx[j + 2])))
      visible.push(idx[j], idx[j + 1], idx[j + 2])
  }
  geometry.setIndex(visible)
  return geometry
}

// Both plates resolve an overhanging cluster at the grid head. Drooping
// side tips and a separate compact lower cluster are clear. Smaller lobes
// and the way they meet the backing grid are estimates.
function capitals() {
  const pos: number[] = [],
    colors: number[] = [],
    idx: number[] = []
  const color = new T.Color()
  function point(u: number, y: number, d: number, tint: number, gain = 1) {
    pos.push(u, y, d)
    color.setHex(tint).multiplyScalar(gain)
    colors.push(color.r, color.g, color.b)
    return pos.length / 3 - 1
  }
  // Flat fillets over the dark head, keeping the central upright in relief.
  function fillet(x: number, y: number, z: number, width: number, height: number, tint: number) {
    // A shallow rise keeps the narrow uprights visible at glancing angles.
    const foot = width > height ? 0.314 : 0.3149
    const k = point(x, y, foot, tint, 1)
    point(x + width, y, width > height ? 0.314 : z, tint, 1)
    point(x + width, y + height, z, tint, 1)
    point(x, y + height, width > height ? z : foot, tint, 1)
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  for (let j = -4; j <= 4; j++) if (j) fillet(0.073 * j - 0.0045, 2.98, 0.3169, 0.009, 1.29, 0x947f65)
  for (let j = 0; j < 17; j++) fillet(-0.327, 3.05 + 0.073 * j, 0.33, 0.654, 0.008, 0x968367)
  // A47099, x1850–2000 and x1160–1250. Continue the engaged
  // shafts into the base and soffit. Five collars at 76–78 / 50–53 px.
  // The visible arc ends just inside the masonry. Radius inferred.
  function shaft(side: number, bottom: number, top: number, band: boolean) {
    const tint = band ? 0x967656 : 0x454246
    for (let j = -2; j <= 2; j++) {
      const a = side * 0.5 * j
      function edge(y: number, radius: number) {
        return point(side * (0.26 + radius * Math.cos(a)), y, 0.09 - radius * Math.sin(a), tint)
      }
      const k = edge(bottom, band ? 0.146 : 0.148)
      edge(top, band ? 0.16 : 0.148)
      if (j > -2) idx.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
  }
  for (const side of [-1, 1]) {
    shaft(side, 1.003, 4.215, false)
    for (let i = 0; i < 5; i++) {
      const y = 3.273 + i * 0.196
      shaft(side, y - 0.021, y + 0.018, true)
    }
  }
  // Shallow curved shelf visible in the shadow between the two sprays.
  const base = point(0, 3.023, 0.308, 0x38302b)
  const crown = point(0, 3.107, 0.308, 0x61534c)
  for (let j = -2; j <= 2; j++) {
    const a = (j * Math.PI) / 4
    const u = 0.245 * Math.sin(a)
    const z = 0.308 + 0.194 * Math.cos(a)
    const k = point(u, 3.023, z, 0x493f3a)
    point(u, 3.107, z, 0x695846)
    if (j > -2) idx.push(k - 2, k, k - 1, k - 1, k, k + 1, base, k, k - 2, crown, k - 1, k + 1)
  }
  // A47099 x1720–1820 y835–1400. The lighter clusters sit against
  // the dark pier, above and below the grille. Individual folds inferred.
  function lobe(x: number, y: number, dx: number, dy: number, r: number, depth: number) {
    const side = r / Math.hypot(dx, dy)
    const apex = point(x + 0.52 * dx, y + 0.52 * dy, depth, 0xc6c1b3, 1)
    for (const [t, w] of [
      [0, 0],
      [0.48, -1],
      [0.81, -0.65],
      [1, 0],
      [0.78, 0.74],
      [0.36, 0.9],
    ])
      point(
        x + t * dx - w * dy * side,
        y + t * dy + w * dx * side,
        Math.max(0.349, depth - 0.103),
        0xa9a294,
        0.82,
      )
    for (let i = 0; i < 6; i++) idx.push(apex, apex + 1 + i, apex + 1 + ((i + 1) % 6))
  }
  for (const s of [-1, 1]) {
    lobe(0, 1.776, s * 0.123, -0.113, 0.061, 0.425)
    lobe(s * 0.014, 1.766, s * 0.115, 0.107, 0.058, 0.407)
    lobe(0, 1.865, s * 0.095, 0.164, 0.064, 0.425)
    lobe(s * 0.04, 1.975, s * 0.088, -0.079, 0.049, 0.419)
    lobe(0, 2.913, s * 0.119, -0.115, 0.058, 0.402)
    lobe(0, 2.823, s * 0.105, 0.164, 0.06, 0.426)
    lobe(0, 2.977, s * 0.108, -0.066, 0.052, 0.432)
    lobe(s * 0.028, 2.945, s * 0.073, 0.083, 0.05, 0.411)
  }
  lobe(0, 1.675, 0.014, 0.203, 0.082, 0.43)
  lobe(0.018, 2.792, -0.045, 0.178, 0.058, 0.442)
  // In A47099 three tiers overlap, then fall back into the
  // shadow of the grille. The side pendants hang below the centre.
  // Two rings form a rolled shoulder and a short tucked-in end.
  function bud(x: number, y: number, dx: number, h: number, z: number, r: number, tint: number) {
    const s = point(x, y, 0.307, tint, 0.405)
    for (const [t, width] of [
      [0.41, 1],
      [0.799, 0.875],
    ]) {
      for (let i = 0; i < 5; i++) {
        const a = Math.PI / 2 + (2 * i * Math.PI) / 5
        const spread = width * Math.cos(a),
          roll = width * Math.sin(a)
        point(
          x + dx * (1 - (1 - t) ** 2) + r * spread,
          y - t ** 1.45 * h + r * (0.6 * roll + dx * spread),
          0.307 + (z - 0.307) * Math.sin(t * 2.52) + 0.83 * r * roll,
          tint,
          0.77 + 0.29 * roll,
        )
      }
    }
    const end = point(x + dx, y - h, z - 0.019, tint, 0.74)
    for (let i = 0; i < 5; i++) {
      const p = s + 1 + i,
        q = s + 1 + ((i + 1) % 5)
      idx.push(s, q, p, p, q, p + 5, q, q + 5, p + 5, p + 5, q + 5, end)
    }
  }
  for (const side of [-1, 1]) {
    bud(side * 0.125, 3.442, side * 0.147, 0.441, 0.45, 0.121, 0xa3a19d)
    bud(side * 0.136, 3.33, side * 0.107, 0.283, 0.524, 0.112, 0xb0aeaa)
    bud(side * 0.056, 3.605, side * 0.135, 0.293, 0.493, 0.122, 0xa09e9a)
    bud(side * 0.054, 3.568, side * 0.062, 0.339, 0.54, 0.111, 0xa5a39f)
    bud(side * 0.018, 3.679, side * 0.064, 0.265, 0.487, 0.116, 0xa7a5a1)
  }
  bud(0, 3.738, 0, 0.299, 0.516, 0.128, 0xb0aeaa)
  bud(0, 3.458, 0, 0.273, 0.573, 0.097, 0xa2a09c)
  // Small folded returns sit over the lower faces of the hanging forms.
  for (const s of [-1, 1]) {
    lobe(s * 0.222, 3.219, s * 0.061, -0.16, 0.085, 0.599)
    lobe(s * 0.217, 3.213, s * 0.103, 0.044, 0.061, 0.581)
    lobe(s * 0.25, 3.248, -s * 0.085, -0.096, 0.053, 0.615)
    lobe(s * 0.092, 3.317, s * 0.086, 0.109, 0.06, 0.646)
  }
  // A47099 and A47152S resolve two nested turns over the pier.
  // They repeat with the hanging clusters, including the last return.
  scroll(
    point,
    idx,
    [
      [50, 109],
      [33, 89],
      [10, 80],
      [-15, 87],
      [-55, 118],
      [-72, 172],
      [-55, 220],
      [-7, 243],
      [28, 232],
      [44, 207],
      [44, 180],
    ],
    16,
    23,
    0.353,
    true,
  )
  scroll(
    point,
    idx,
    [
      [44, 133],
      [24, 124],
      [-4, 143],
      [-16, 174],
      [-8, 202],
      [12, 212],
    ],
    8,
    12,
    0.354,
    true,
  )
  return ornament(pos, colors, idx)
}

function gallery(scene: T.Scene, court: T.Texture) {
  const frame = new T.Group()
  frame.position.set(x, datum, first)
  frame.scale.setScalar(scale)
  frame.rotation.y = -Math.PI / 2
  frame.name = 'Gallery'
  const ring = new T.InstancedMesh(
    wreaths(),
    new T.MeshStandardMaterial({ roughness: 0.57, metalness: 0.28, vertexColors: true }),
    6,
  )
  // Preserve hot ridges on exposed metal, while the darker grooves
  // and underlying wire have a softer, broader highlight.
  ring.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <metalnessmap_fragment>',
      `
      #include <metalnessmap_fragment>
      float burnish=smoothstep(.23,.6,diffuseColor.r);
      metalnessFactor=.18+.23*burnish;
      roughnessFactor=.635-.147*burnish;
    `,
    )
  }
  const glass = new T.MeshStandardMaterial({ roughness: 0.224, metalness: 0.093, color: 0x4e4b46 })
  glass.onBeforeCompile = (s) => {
    s.uniforms.court = { value: court }
    s.vertexShader =
      'varying vec3 port;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      port=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `,
      )
    s.fragmentShader =
      `varying vec3 port;
    uniform sampler2D court;
    vec2 fromCourt(vec3 v){
      return vec2(-v.z/2.8,v.y)*(.5/max(.01,-v.x))+.5;
    }
    ` + s.fragmentShader
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 ray=transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,normal),viewMatrix);
    // Back-project the reflection through the actual piers and canopy lip.
    float depth=port.x-${x};
    float span=depth/max(.008,-ray.x);
    vec3 at=port+span*ray;
    float pitch=${pomoneArcade.pitch};
    float lateral=abs(mod(at.z-${first}+.5*pitch,pitch)-.5*pitch);
    float footprint=clamp(.021*span+.5*fwidth(at.z),.022,.51);
    float post=${scale}*(.355+abs(ray.z)*.315*span/depth);
    float view=smoothstep(post-footprint,post+footprint,lateral);
    view*=smoothstep(-footprint,footprint,${4.19 * scale + datum}-at.y);
    view*=smoothstep(-footprint,footprint,at.y-.634);
    // First locate the coarse depth at the reflected sight line. Use it
    // for one correction into the fixed probe. Limit the range to the
    // courtyard to suppress silhouette stretch across depth discontinuities.
    float i=floor((port.z-${first})/pitch);
    vec3 offset=port-vec3(${probe[0]},${probe[1]},${first}+pitch*(i+.5));
    vec3 slope=ray/max(.003,-ray.x);
    vec2 coarse=fromCourt(offset+slope*(offset.x+18.));
    vec2 lo=vec2(.02,i+.045),hi=vec2(.98,i+.955);
    float field=textureLod(court,clamp(coarse+vec2(0.,i),lo,hi)/vec2(1.,5.),3.).a;
    float range=clamp(10.*field/max(.01,1.-field),14.,30.);
    vec2 st=fromCourt(offset+slope*(offset.x+range));
    view*=1.-smoothstep(.424,.494,max(abs(st.x-.5),abs(st.y-.5)));
    vec2 uv=clamp(st+vec2(0.,i),lo,hi)/vec2(1.,5.);
    vec3 returned=textureLod(court,uv,clamp(log2(max(.1,length(fwidth(st)*vec2(420.,150.)))),0.,2.)).rgb;
    // Invert the square-root encoding and allow 0.18 EV of exposure.
    returned=2.27*returned*returned;
    float F=.04+.96*pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),5.);
    // Sum both surfaces of a thin sheet. The probe already contains
    // shelter and indirect light, so add it after scene occlusion.
    float film=2.*F/(1.+F);
    float mask=smoothstep(.02,.05,diffuseColor.r);
    float v=(port.y-(${datum}))/${scale};
    float framed=mask*smoothstep(1.378,1.406,v)*(1.-smoothstep(3.008,3.031,v));
    vec3 backing=mix(vec3(.014,.012,.011),vec3(.031,.029,.024),framed)*(1.-film);
    reflectedLight.directDiffuse*=.042+.054*framed;
    vec3 reflected=mix(vec3(.017,.015,.012),returned,view)*film;
    reflectedLight.directSpecular*=.15/(1.+reflectedLight.directSpecular*1.24);
    outgoingLight=backing+reflectedLight.directDiffuse+reflectedLight.directSpecular+reflected;
    #include <opaque_fragment>
   `,
    )
  }
  const windows = new T.InstancedMesh(new T.PlaneGeometry(1, 2.618), glass, 20)
  const m = new T.Matrix4()
  for (let i = 0; i < 5; i++) {
    ring.setMatrixAt(i, m.makeTranslation(i * pitch, 0, 0))
    for (let j = 0; j < 4; j++) {
      windows.setMatrixAt(
        4 * i + j,
        m
          .makeRotationY(0.007 * Math.cos(i * 4 + j * 1.714))
          .scale(new T.Vector3(j === 0 || j === 3 ? 1.16 : 0.56, 1, 1))
          .setPosition((i + 0.5) * pitch + [-1.2, -0.3, 0.3, 1.2][j], 2.404, -recess + 0.128),
      )
      windows.setColorAt(4 * i + j, new T.Color().setScalar(j === 1 || j === 2 ? 0.148 : 0.91))
    }
  }
  const corner = (pomoneArcade.start - first) / scale + 0.326
  const turn = (x - pomoneArcade.turn) / scale
  ring.setMatrixAt(5, m.makeRotationY(-Math.PI / 2).setPosition(corner, 0, turn - pitch))
  staticBatches()(ring)
  for (const mesh of [ring, windows]) {
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    frame.add(mesh)
  }
  const flowers = new T.InstancedMesh(capitals(), ring.material, 7)
  for (let i = 0; i <= 5; i++) flowers.setMatrixAt(i, m.makeTranslation(i * pitch, 0, 0))
  flowers.setMatrixAt(6, m.makeRotationY(-Math.PI / 2).setPosition(corner, 0, turn))
  flowers.userData.customFinish = true
  flowers.castShadow = flowers.receiveShadow = true
  frame.add(flowers)
  scene.add(frame)
}

// A45587S resolves the colour and size of the flower heads.
// Four curved lobes approximate each open bloom. Species remain unknown.
function corolla() {
  const bud = new T.BufferGeometry()
  const points = [0, 0, 0],
    faces: number[] = [],
    tones = [0.68, 0.41, 0.075]
  function ring(a: number, r: number, y: number, tone: number) {
    points.push(r * Math.sin(a), y, r * Math.cos(a))
    tones.push(tone, tone, tone)
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      k = i * 4 + 1,
      j = i === 3 ? 1 : k + 4
    ring(a - Math.PI / 4, 0.37, 0.06, 0.68)
    ring(a - 0.45, 1.12, 0.42, 1)
    ring(a, 1.36, 0.22, 0.94)
    ring(a + 0.45, 1.12, 0.48, 1)
    faces.push(0, k, j, k, k + 1, k + 2, k, k + 2, j, j, k + 2, k + 3)
  }
  bud.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  bud.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  bud.setIndex(faces)
  setSmoothNormals(bud)
  return bud
}

// A47152S and A47153S support broken salmon clusters. The petal count
// and shape are inferred. The central cup meets the end of each stalk.
// Neighbouring lobes overlap in plan, with one edge curled higher.
function tubBlossom() {
  const points = [0, 0, 0],
    tones = [0.65, 0.41, 0.088],
    index: number[] = []
  const step = (2 * Math.PI) / 5
  function add(a: number, r: number, lift: number, tone: number) {
    points.push(r * Math.sin(a), lift, r * Math.cos(a))
    tones.push(tone, tone, tone)
    return points.length / 3 - 1
  }
  for (let i = 0; i < 5; i++) add(step * (i - 0.5), 0.225, -0.055, 0.61)
  // A low pollen disk models a centre without inventing individual stamens.
  const crown = add(0, 0, 0.149, 0.91)
  tones.splice(-3, 3, 1.18, 1.09, 0.35)
  for (let i = 0; i < 5; i++) {
    const a = i * step,
      reach = 1.138 + 0.066 * Math.sin(1.96 * i),
      curl = 0.185 * Math.cos(1.87 * i)
    const edge = [
      i + 1,
      add(a - 0.685, 0.809, 0.344, 0.87),
      add(a - 0.38, reach * 0.994, 0.465 + curl, 0.98),
      add(a - 0.05, reach * 1.079, 0.27 + curl, 0.96),
      add(a + 0.341, reach * 0.985, 0.421 + curl, 1.09),
      add(a + 0.693, 0.816, 0.571, 1),
      ((i + 1) % 5) + 1,
    ]
    index.push(crown, edge[0], edge.at(-1)!, 0, edge.at(-1)!, edge[0])
    const [root, l, a1, centre, a2, r, foot] = edge
    index.push(root, l, a1, root, a1, centre, root, centre, foot, foot, centre, a2, foot, a2, r)
  }
  return ornament(points, tones, index)
}

// A45587S is a close June view. The three urns carry loose sprays of
// dark leaves and small pale flower heads. Slight trails over the rims
// are most legible against the largest vessel.
export function gardenFinish(
  scene: T.Scene,
  atlas: T.Texture,
  stucco: T.MeshStandardMaterial,
  court: T.Texture,
) {
  terraceLight(scene, stucco)
  gallery(scene, court)
  const spray = new T.PlaneGeometry()
  const uv = spray.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.006 + 0.485 * uv.getX(i), 0.009 + 0.481 * uv.getY(i))
  const mat = new T.MeshStandardMaterial({
    map: atlas,
    alphaTest: 0.39,
    roughness: 0.83,
    side: T.DoubleSide,
  })
  const material = new T.MeshStandardMaterial({ roughness: 0.74 })
  // Preserve the mean projected width (perimeter / pi) of the old
  // four-sided stalk with one fewer side on every garden stem.
  const radius = (4 * Math.SQRT2) / (3 * Math.sqrt(3))
  const stalk = new T.CylinderGeometry(0.7 * radius, radius, 1, 3, 1, true)
  const bud = corolla()
  const bloom = tubBlossom()
  const petals = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: T.DoubleSide })
  const batches = new Map<T.BufferGeometry, { m: T.Matrix4[]; c: number[] }>()
  const q = new T.Object3D()
  const color = new T.Color()
  const up = new T.Vector3(0, 1, 0)
  function add(g: T.BufferGeometry, c: number) {
    if (!batches.has(g)) batches.set(g, { m: [], c: [] })
    q.updateMatrix()
    const b = batches.get(g)!
    b.m.push(q.matrix.clone())
    b.c.push(c)
  }
  // Centre of the five opaque texels at the foot of the scanned stem.
  // Use the actual card transform so lean and roll cannot unseat the plant.
  const foot = new T.Vector3((257.5 / 1024 - 0.006) / 0.485 - 0.5, (17 / 1024 - 0.009) / 0.481 - 0.5, 0)
  const offset = new T.Vector3()
  function leaves(
    x: number,
    y: number,
    z: number,
    r: number,
    a: number,
    slope: number,
    shade: number,
    anchor: 'stem' | 'centre' = 'centre',
  ) {
    q.position.set(x, y, z)
    q.rotation.set(slope, a, 0.28 * Math.sin(a * 7), 'YXZ')
    q.scale.set(r, r * 0.92, 1)
    if (anchor === 'stem')
      q.position.sub(offset.copy(foot).multiply(q.scale).applyQuaternion(q.quaternion))
    add(spray, color.setRGB(shade * 1.25, shade, shade * 0.87).getHex())
  }
  function stem(from: T.Vector3, to: T.Vector3, r: number) {
    q.position.lerpVectors(from, to, 0.5)
    q.scale.set(r, from.distanceTo(to), r)
    q.quaternion.setFromUnitVectors(up, new T.Vector3().subVectors(to, from).normalize())
    add(stalk, 0x5b6334)
  }
  function flower(p: T.Vector3, w: number, a: number, tint: number) {
    q.position.copy(p)
    q.rotation.set(0.59 + 0.46 * Math.sin(3 * a), a, 0.39 * Math.cos(a), 'YXZ')
    q.scale.setScalar(w)
    add(bud, tint)
  }
  for (const z of [122.56, 126.73, 132.8]) {
    const base = new T.Vector3(43.445, 1.863, z)
    for (let j = 0; j < 26; j++) {
      const a = j * 2.4 + z,
        over = j > 17,
        r = over ? 0.266 : 0.061 + j * 0.008,
        h = over ? 0.173 : 0.462 - j * 0.014 + 0.072 * Math.cos(a * 3) + 0.038 * Math.sin(a + z),
        end = base.clone().add(new T.Vector3(r * Math.cos(a), h, r * Math.sin(a)))
      stem(base, end, 0.004)
      const tip = end
        .clone()
        .add(new T.Vector3(0.108 * Math.cos(a), over ? -0.059 : 0.089, 0.109 * Math.sin(a)))
      stem(end, tip, 0.0031)
      leaves(end.x, end.y - 0.049, end.z, 0.196, a, over ? 1.113 : 0.33, 0.406)
      leaves(tip.x, tip.y - 0.063, tip.z, 0.163, a + 1.79, 0.61, 0.685)
      if (over && Math.sin(a + z * 0.14) > -0.31) {
        const droop = tip
          .clone()
          .add(new T.Vector3(0.075 * Math.cos(a), -0.114 - 0.089 * Math.sin(3 * a), 0.075 * Math.sin(a)))
        stem(tip, droop, 0.0029)
        leaves(droop.x, droop.y + 0.038, droop.z, 0.139, a + 0.31, 0.104, 0.545)
      }
      if (j < 12 || j === 15) {
        flower(tip, 0.025, a, 0xf2e3c3)
        flower(end, 0.019, a + 0.57, 0xe0d7b7)
      }
    }
  }
  // Bare grass nearest the paving. Darker bedding and a thin pale
  // flowering strip follow the upper contour of each planted bank.
  for (const side of [-1, 1]) {
    const start = center + side * (width / 2 + 0.236),
      end = (side < 0 ? north : south) - side * 0.119
    const n = Math.ceil(Math.abs(end - start) / 0.109)
    for (let j = 0; j < n; j++) {
      const z = start + ((end - start) * (j + 0.5)) / n,
        t = j * 2.399 + side
      for (let k = 0; k < 8; k++) {
        const x = 41.912 + 0.154 * k + 0.034 * Math.sin(t * 8 + k),
          y = 0.273 + 0.418 * (x - 42.49) + 0.17,
          a = t + k * 1.61
        for (let l = 0; l < 3; l++)
          leaves(
            x + 0.051 * Math.cos(a + l),
            y + 0.04 * Math.sin(t * 2.7 + l) + 0.021,
            z + 0.052 * Math.cos(a + l * 7),
            k > 4 ? 0.337 : 0.258,
            a + l * 1.833,
            1.05 + 0.32 * Math.cos(t + k),
            k >= 6 ? 0.23 : 0.58,
          )
        if (k === 5 || k === 7) {
          const top = new T.Vector3(x, y + 0.119 + 0.034 * Math.sin(a * 3.47), z)
          stem(new T.Vector3(x, y - 0.011, z), top, 0.002)
          flower(top, 0.026, a, k === 5 ? 0x998fa2 : 0x872c1e)
          if (k === 5 || j % 2 === 0) {
            const tip = top.clone().add(new T.Vector3(0.046 * Math.sin(a), 0.032, 0.046 * Math.cos(a)))
            stem(top, tip, 0.0016)
            flower(tip, 0.019, a + 1.1, k === 5 ? 0xa69bbb : 0x712920)
          }
        }
      }
    }
  }
  // Behind both folding chairs in the October front views. The
  // clipped row rises to the upper edge of the dark salon plinth.
  for (let i = 0; i < 17; i++) {
    const a = i * 2.399,
      u = -1.312 + i * 0.137,
      v = 0.201 * Math.cos(a),
      x = pomoneReturn.x - (u + v) / Math.SQRT2,
      z = pomoneReturn.z + (u - v) / Math.SQRT2,
      height = 1.21 + 0.076 * Math.sin(a) + 0.047 * Math.cos(2.53 * a)
    const root = new T.Vector3(x, 0.343, z)
    const tip = new T.Vector3(x + 0.082 * Math.sin(a), height, z + 0.079 * Math.cos(a))
    stem(root, tip, 0.009)
    for (let j = 0; j <= 6; j++) {
      const p = root.clone().lerp(tip, 0.025 + 0.975 * (j / 6) ** 1.24)
      leaves(
        p.x,
        p.y,
        p.z,
        0.613 + 0.095 * Math.cos(a + j),
        a + j * 2.399,
        j % 2 ? 0.73 : 0.21,
        0.345 + 0.108 * Math.sin(a + j),
        'stem',
      )
    }
  }
  for (let i = 0; i < 6; i++) {
    const d = 0.534 + i * 0.194
    const x = pomoneReturn.x + (1.278 - d) / Math.SQRT2
    const z = pomoneReturn.z - (1.278 + d) / Math.SQRT2
    const top = new T.Vector3(x, 0.7 - i * 0.052, z)
    stem(new T.Vector3(x, 0.344, z), top, 0.007)
    for (let j = 0; j < 4; j++)
      leaves(x, 0.355 + ((top.y - 0.355) * j) / 3, z, 0.59, 2.399 * i + j * 1.4, j * 0.23, 0.317, 'stem')
  }
  // The bed nearest the low chairs has a tall uneven back row
  // and a much lower strip of pale and dark flower heads at the front.
  for (let i = 0; i < 53; i++) {
    const t = 2.399 * i,
      x = 36.16 + i * 0.111
    for (let j = 0; j < 5; j++) {
      const a = t + j * 1.257,
        dx = x + 0.096 * Math.cos(a),
        z = 121.52 + 0.266 * Math.sin(a),
        height = 1.19 + 0.157 * Math.sin(t * 3.41) + 0.086 * Math.cos(a) + 0.098 * Math.sin(t * 0.39)
      leaves(dx, height - 0.367, z, 0.742, a, 0.22, 0.484)
      leaves(dx, height - 0.124, z, 0.594, a + 0.721, 0.834, 0.703)
    }
    for (let j = 0; j < 3; j++) {
      const z = 122.34 + j * 0.157,
        y = 0.537 + 0.14 * Math.sin(t * 3 + j) + 0.063 * Math.cos(t * 0.34),
        a = t + j * 1.731
      leaves(x, y - 0.147, z, 0.428, a, 0.856, 0.655)
      const p = new T.Vector3(x, y, z)
      stem(new T.Vector3(x, 0.29, z), p, 0.003)
      flower(p, 0.034, a, (i + j) % 4 === 0 ? 0x984335 : (i + j) % 3 === 0 ? 0xd0b699 : 0xf5dfbf)
    }
  }
  // Low rough planting to the left of the apron in the June plate.
  for (let j = 0; j < 67; j++) {
    const z = 123.04 + 0.149 * j,
      t = 2.399 * j
    for (let i = 0; i < 7; i++) {
      const a = t + i * 1.23
      leaves(
        34.21 + i * 0.204 + 0.069 * Math.cos(a),
        0.123 + 0.062 * Math.sin(t * 3.237 + i),
        z + 0.051 * Math.sin(a),
        0.423 + 0.084 * Math.sin(a * 2.39),
        a,
        0.53,
        0.427,
      )
    }
  }
  // Scatter short tufts on the turf beside the single chair. Use
  // a separate seed to keep the street layout independent.
  let seed = 45587
  function scatter() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 1280; i++) {
    const f = scatter(),
      a = 2 * Math.PI * scatter(),
      x = 35.67 + (0.62 + 0.57 * f) * scatter()
    leaves(
      x,
      0.023,
      123.03 + 9.42 * f,
      0.11 + 0.078 * scatter(),
      a,
      1.13 + 0.31 * scatter(),
      0.54 + 0.58 * scatter(),
    )
  }
  // Orient each cup along the stem and partly toward the clear side.
  // Roll and cup height vary independently of the diameter.
  const tubLight = new T.Vector3(-0.67, 0.53, -0.52)
  const borderLight = new T.Vector3(-0.55, 0.63, -0.55)
  const tubTints = [0xc4715c, 0xd09677, 0xa85847]
  const borderTints = [0xc99178, 0xb66046, 0xe5c396, 0xac5c52, 0xb58f69]
  const axis = new T.Vector3()
  function openCup(
    fork: T.Vector3,
    tip: T.Vector3,
    light: T.Vector3,
    lean: number,
    a: number,
    size: number,
    tint: number,
  ) {
    axis.subVectors(tip, fork).normalize().lerp(light, lean).normalize()
    q.position.copy(tip)
    q.quaternion.setFromUnitVectors(up, axis)
    q.rotateY(a * 2.57)
    q.scale.set(size, size * (0.97 + 0.33 * Math.sin(a * 3.8)), size * (1 + 0.077 * Math.cos(a)))
    add(bloom, tint)
  }
  // Front tubs. A47152S and A47153S agree on a sparse far cluster
  // and a broader near spray in three parts. Depth, species and head
  // counts are estimates. Work across each front edge and out toward it.
  for (const [pot, p] of pomonePots.entries()) {
    const soil = p.rim - soilDepth
    // Vary the inclination independently of the radial spread, or
    // an entire sector of foliage disappears edge-on as you pass.
    for (let i = 0; i < 72; i++) {
      const a = i * 2.399 + pot,
        r = 0.068 + 0.329 * Math.sqrt(i / 72),
        direction = a * 1.72,
        slope = 0.63 + 0.36 * Math.sin(a * 1.73),
        size = 0.343 + 0.065 * Math.sin(3 * a)
      leaves(
        p.x + r * Math.cos(a),
        soil - 0.008,
        p.z + r * Math.sin(a),
        size,
        direction,
        slope,
        0.41 + 0.08 * Math.cos(2 * a),
        'stem',
      )
    }
    const point = (s: number, d: number, h: number) =>
      new T.Vector3(p.x - (s + d) * Math.SQRT1_2, soil + h, p.z + (s - d) * Math.SQRT1_2)
    function cluster(s: number, d: number, h: number, n: number, phase: number) {
      const fork = point(s * 0.87, d - 0.046, h - 0.132)
      stem(point(s * 0.78, d - 0.062, -0.008), fork, 0.0048)
      leaves(fork.x, fork.y, fork.z, 0.165, phase, 0.98, 0.41, 'stem')
      for (let j = 0; j < n; j++) {
        const a = phase + j * 2.4
        const r = Math.sqrt(j + 0.3)
        const tip = point(
          s + 0.049 * r * Math.cos(a),
          d + 0.044 * r * Math.sin(a),
          h + 0.032 * r * Math.cos(a + 0.84),
        )
        stem(fork, tip, 0.0029)
        const leaf = fork.clone().lerp(tip, 0.35)
        leaves(leaf.x, leaf.y, leaf.z, 0.121, a, 1.13, 0.56, 'stem')
        const size = (n > 3 ? 0.03 : 0.026) + 0.004 * Math.cos(a * 3)
        openCup(fork, tip, tubLight, 0.45 + 0.18 * Math.sin(a), a, size, tubTints[j % 3])
      }
    }
    if (pot === 0) {
      cluster(-0.11, 0.15, 0.43, 3, 1.3)
      cluster(0.1, 0.19, 0.415, 1, 3.7)
    } else {
      cluster(-0.235, 0.23, 0.47, 6, 0.6)
      cluster(0.114, 0.28, 0.455, 3, 2.8)
      cluster(0.255, 0.14, 0.51, 3, 4.4)
    }
  }
  // A47152S and A47153S. A higher tuft rises to the left behind
  // the chair backs. Infer the smaller shoots between the two crests.
  const b = pomoneBorder
  const point = (s: number, v: number, h: number) =>
    new T.Vector3(b.x - (s + v) * Math.SQRT1_2, b.rim + h, b.z + (s - v) * Math.SQRT1_2)
  for (let i = 0; i < 15; i++) {
    const a = i * 2.39
    const u = 0.102 * (i - 7),
      v = 0.111 * Math.sin(a + 0.47)
    const h =
      0.34 +
      0.298 * Math.exp(-((i - 2) ** 2) / 11) +
      0.117 * Math.exp(-((i - 9) ** 2) / 6) +
      0.069 * Math.cos(a)
    const base = point(u, v, -0.013)
    const fork = point(u + 0.012 * Math.cos(a), v * 1.13, h - 0.118)
    stem(base, fork, 0.006)
    for (let j = 0; j < 14; j++) {
      const az = j * 2.4 + a,
        p = point(u + 0.054 * Math.sin(az), v + 0.059 * Math.cos(az), -0.013)
      leaves(
        p.x,
        p.y,
        p.z,
        h * (0.71 + scatter() * 0.27),
        az,
        0.3 + 0.68 * scatter(),
        0.4 + 0.27 * scatter(),
        'stem',
      )
    }
    for (let j = 0; j < 5; j++) {
      const az = j * 2.4 + a + 5,
        r = 0.036 * Math.sqrt(0.34 + j),
        tip = point(u + r * Math.cos(az), v * 1.21 + r * Math.sin(az), h + 0.035 * Math.cos(az * 3))
      stem(fork, tip, 0.0027)
      const p = fork.clone().lerp(tip, 0.21)
      leaves(p.x, p.y, p.z, 0.116, az, 0.84 + 0.5 * scatter(), 0.54, 'stem')
      openCup(fork, tip, borderLight, 0.25, az, 0.021 + 0.007 * scatter(), borderTints[(i + j) % 5])
    }
  }
  const cull = staticBatches()
  for (const [g, list] of batches) {
    const mesh = new T.InstancedMesh(
      g,
      g === spray ? mat : g === bud || g === bloom ? petals : material,
      list.m.length,
    )
    for (let i = 0; i < list.m.length; i++) {
      mesh.setMatrixAt(i, list.m[i])
      mesh.setColorAt(i, color.setHex(list.c[i]))
    }
    cull(mesh)
    mesh.name = g === bloom ? 'Pomone · tub flowers' : 'Garden'
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    mesh.castShadow = g !== bud && g !== bloom
    scene.add(mesh)
  }
}
// Isotropic skylight at a horizontal receiver under a long canopy.
// Integrating the cosine-weighted directions to the exposed half-plane
// gives (1 - u/sqrt(u²+h²))/2. Nearby piers reduce the sky view a
// little more. Direct sun and its directional shadow remain separate.
function terraceLight(scene: T.Scene, stucco: T.MeshStandardMaterial) {
  const { foot, tread, count, terrace, back } = pomoneSteps
  const landing = foot + tread * count
  const pavement = stucco.clone(),
    coat = stucco.onBeforeCompile.bind(stucco)
  pavement.customProgramCacheKey = () => 'pomone-terrace'
  pavement.onBeforeCompile = (s, r) => {
    coat(s, r)
    s.vertexShader =
      'varying vec3 terracePoint;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
   terracePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>
  `,
      )
    s.fragmentShader =
      'varying vec3 terracePoint;\n' +
      s.fragmentShader.replace(
        '#include <aomap_fragment>',
        `
   #include <aomap_fragment>
   float u=terracePoint.x-${back};
   float clear=.5-.5*u*inversesqrt(u*u+${(4.19 * scale + datum - terrace) ** 2});
   vec2 delta=vec2(terracePoint.x-${x},mod(terracePoint.z-${first}+${pomoneArcade.pitch / 2},${pomoneArcade.pitch})-${pomoneArcade.pitch / 2})/${scale};
   float pier=.44*.16/(dot(delta,delta)+.16);
   float wall=${x + (recess - 0.128) * scale}-terracePoint.x;
   float gallery=.5+.5*wall*inversesqrt(wall*wall+${(4.19 * scale + datum - terrace) ** 2});
   float post=min(min(abs(terracePoint.z-122.56),abs(terracePoint.z-126.73)),abs(terracePoint.z-132.8));
   vec2 urn=vec2(terracePoint.x-43.445,post);
   float clay=.41*.26/(dot(urn,urn)+.26);
   float approach=max(0.,41.72-terracePoint.x);
   float bed=max(0.,terracePoint.z-122.91);
   float edge=.5+.5*approach*inversesqrt(approach*approach+.133);
   float shade=clear*(1.-pier)*gallery*(1.-clay);
   if(terracePoint.y<.02)shade*=edge*(.61+.39*bed*inversesqrt(bed*bed+.86));
   reflectedLight.indirectDiffuse*=shade;
   reflectedLight.indirectSpecular*=shade;
  `,
      )
  }
  const { start, end } = pomoneArcade
  const floor = new T.InstancedMesh(new T.BoxGeometry(), pavement, 4)
  function slab(i: number, a: number, b: number, z: number, span: number) {
    floor.setMatrixAt(
      i,
      new T.Matrix4().makeScale(b - a, terrace, span).setPosition((a + b) / 2, terrace / 2, z),
    )
    floor.setColorAt(i, new T.Color(0xd3c7b3))
  }
  // Extend to the feet of the mouldings, including the returned bay.
  const edge = x - 0.4 * scale
  const toe = start + (0.326 - 0.4) * scale
  slab(0, landing, edge, (north + south) / 2, south - north)
  slab(1, edge, pomoneArcade.rear, (toe + end) / 2, end - toe)
  slab(3, pomoneArcade.rear, 67.04, (toe + first) / 2, first - toe)
  // Pale apron between the grass and stairs. Its extent on the
  // camera side is estimated where the plate cuts it off.
  const apron = new T.Matrix4().set(
    6.04,
    0,
    0,
    38.79,
    0,
    0.025,
    0,
    -0.0045,
    0,
    0,
    11.56,
    128.614,
    0,
    0,
    0,
    1,
  )
  floor.setMatrixAt(2, apron)
  floor.setColorAt(2, new T.Color(0xc9beac))
  floor.userData.customFinish = true
  // This receiver is flush with the bank. Adding it to the distant
  // shadow map too produced self-shadow bands on the upper surface.
  floor.receiveShadow = true
  scene.add(floor)
}
