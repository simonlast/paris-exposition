import { landing as chart } from './landing.ts'
import { withBounce } from './renderer/vault.ts'
import { quayWorks } from './quayWorks.ts'
import { quayPipe } from './quayPipe.ts'
import { pi, type Profile, Masonry, floorExposure, roll, shade } from './quayStone.ts'
import { portal, support } from './quayPortal.ts'
import { candelabraSeats } from './bridgeCandelabrum.ts'
import { bridgePoint, quayPlan, railOffset, railWalk, northBollard } from './bridgeSurvey.ts'
import { railLimit } from './bridgeIron.ts'
import { northeast } from './northeast.ts'
import { northwest } from './northQuay.ts'
import * as T from 'three'
import { pylons, rad } from './model.ts'

const { radius, depth } = quayPlan
const spring = -6 + quayPlan.springHeight,
  vault = radius
// Inverting the visible pavement joint in Rol puts it at -6.14 to -6.07
// at the outer cheek. Blend into the measured -5.95 landing and barrel.
function apronLevel(run: number) {
  return -0.122 * (1 - T.MathUtils.smoothstep(Math.abs(run), 0, 16 / 3))
}
function paving(s: Masonry) {
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const { rows, back, north, south, slope } = quayPlan
  const pitch = depth / back
  for (let j = -back; j < rows; j++) {
    const count = j < 0 ? 5 : 13
    const left = j < 0 ? -2.88 : north
    const right = j < 0 ? 2.88 : south
    for (let i = 0; i < count; i++) {
      const offset = (j % 2) * 0.31
      const start = left + ((right - left) * (i === 0 ? 0 : i + offset)) / count
      const end = left + ((right - left) * (i === count - 1 ? count : i + 1 + offset)) / count
      const variation = Math.cos(i * 4.7 + j * 38.9)
      const a = positions.length / 3
      const heavy = 0.89 + 0.053 * variation
      const xz = [0, 0.008, 0.992, 1]
      for (const [v, t] of xz.entries())
        for (const [u, l] of xz.entries()) {
          const z = (j + t) * pitch
          const x = T.MathUtils.lerp(start, end, l) + slope * Math.max(0, z)
          const edge = u === 0 || v === 0 || u === 3 || v === 3
          const y = -5.958 + apronLevel(z) + (edge ? 0 : 0.006 + 0.0015 * variation)
          const wall =
            1 -
            0.66 *
              Math.exp(-Math.max(0, radius - Math.abs(x)) * 3.4) *
              T.MathUtils.smoothstep(1 - z, 0, 2)
          const base =
            1 -
            0.67 *
              Math.exp(
                -4 * Math.max(0, Math.hypot(x + 2.75, Math.max(0, Math.abs(z + 2.005) - 0.1175)) - 0.25),
              )
          const h = spring - y + (pi / 4) * vault
          const sky = floorExposure(-z, x, radius, h, 46.893)
          positions.push(x, y, z)
          // Separate cuts from the same quarry, with no grain continuing
          // across a joint. Use one metric scale for both directions.
          uv.push(x * 0.56 + variation, z * 0.56 + Math.sin(i + j * 6.31))
          colors.push(edge ? 0.48 : heavy, -1, base * wall * sky)
          if (u && v) {
            const n = a + 4 * v + u
            index.push(n - 5, n - 1, n - 4, n - 4, n - 1, n)
          }
        }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  s.parts.push(g)
  // Exposed returns at the two long sides and on the last riser.
  const run = pitch * rows
  for (const x of [north, south])
    s.patch(
      rows,
      1,
      (u, v) => [x + slope * u * run, -6.011 + apronLevel(u * run) + 0.053 * v, u * run, 0.59],
      x > 0,
    )
  s.patch(1, 1, (u, v) => [north + (south - north) * u + slope * run, -6.011 + 0.053 * v, run, 0.59])
}

// The scans constrain both mouths but do not show the middle of the barrel.
// Join the measured straight lengths with a smooth skew in the covered run.
function bore(stone: Masonry, west: T.Vector3, east: T.Vector3) {
  const x0 = west.x + depth,
    x1 = east.x - depth
  const mid = (u: number) => T.MathUtils.lerp(west.z, east.z, T.MathUtils.smoothstep(u, 0, 1))
  const X = (u: number) => T.MathUtils.lerp(x0 - 0.04, x1 + 0.04, u)
  // Carry the plain lining marginally inside its neighbour to avoid cracks
  // at the change from an irregularly cut stone to a circular section.
  stone.patch(12, 36, (u, v) => {
    const a = pi * v
    return [X(u), spring + 2.864 * Math.sin(a), mid(u) - 2.864 * Math.cos(a), 0.25, 0.025]
  })
  // Close the annular faces at both ends. Overlap alone leaves daylight
  // between the irregular inner radius and this plain cylinder.
  for (const end of [0, 1]) {
    const r = (u: number) => 2.864 + 0.052 * u
    stone.patch(
      1,
      36,
      (u, v) => [
        X(end),
        spring + r(u) * Math.sin(pi * v),
        mid(end) - r(u) * Math.cos(pi * v),
        0.25,
        0.025,
      ],
      !end,
    )
    for (const side of [-1, 1])
      stone.patch(
        1,
        1,
        (u, v) => [X(end), -6.07 + 1.575 * v, mid(end) + side * r(u), 0.25, 0.025],
        end ? side > 0 : side < 0,
      )
  }
  for (const side of [-1, 1]) {
    stone.patch(12, 1, (u, v) => [X(u), -6.07 + 1.575 * v, mid(u) + side * 2.864, 0.25, 0.025], side > 0)
    stone.patch(12, 1, (u, v) => [X(u), -9 + 8.8 * v, mid(u) + side * (5.02 + v * 0.14), 0.58], side < 0)
    stone.patch(1, 1, (u, v) => [x1 + depth * u, -6.1 + 5.87 * v, east.z + side * 5.25, 0.67], side < 0)
  }
  stone.patch(12, 1, (u, v) => [X(u), -5.954, mid(u) + (v - 0.5) * 5.8, 0.58, 0.014], true)
  stone.patch(
    20,
    1,
    (u, v) => [
      x1 - 0.02 + u * 16.45,
      -5.95,
      east.z + (v - 0.5) * 5.8,
      0.7,
      0.018 + 0.72 * Math.pow(u, 6),
    ],
    true,
  )
}
// IGN strips 39-41 give a narrow landing behind the southwest shoe.
// Its inboard edge follows the width of that bearing. Interpolate the
// rise between sampled heights. The underside and course joints are hidden.
function southwestSeat(stone: Masonry) {
  const top = [
    [53.79, -5.87],
    [54.5, -5.87],
    [54.92, -5.61],
    [56.26, -5.61],
  ]
  const point = (i: number, across: number, up: number): [number, number, number, number] => {
    const [b, height] = top[i]
    const { x, z } = bridgePoint(-20.35 + 1.61 * across, b)
    return [x, T.MathUtils.lerp(-8.9, height, up), z, 0.54]
  }
  const n = top.length - 1
  for (let i = 0; i < n; i++) {
    stone.patch(1, 1, (u, v) => point(i + v, u, 1), true)
    // A continuous plan chart avoids projecting the inclined face nearly edge-on.
    const { position, uv } = stone.parts.at(-1)!.attributes
    for (let j = 0; j < position.count; j++) uv.setXY(j, position.getX(j), position.getZ(j))
    stone.patch(1, 1, (u, v) => point(i + v, u, 0))
  }
  for (const side of [0, 1]) {
    stone.patch(n, 1, (u, v) => point(Math.round(n * u), side, v), side === 1)
    stone.patch(1, 1, (u, v) => point(side * n, u, v), side === 0)
  }
}

// Bridge the skew from each square lamp bed to the end of the iron.
// The east portals are typological studies using the western section.
function returns(scene: T.Scene, mouth: T.Mesh, mat: T.MeshStandardMaterial) {
  const stone = new Masonry()
  for (const { x, z } of candelabraSeats) {
    const side = Math.sign(x),
      bank = Math.sign(z)
    if (x < 0 && z < 0) continue // integrated into the north stair assembly
    if (x > 0) {
      const east = mouth.clone(false)
      east.name = bank > 0 ? 'Southeast study' : 'Northeast study'
      east.position.set(x + 0.827, 0, z + bank * 4.39)
      east.rotation.y = pi / 2
      east.scale.x = -bank
      scene.add(east)
      const west = bank > 0 ? mouth.parent! : scene.getObjectByName('Northwest passage')!
      bore(stone, west.position, east.position)
      stone.block(20.28, -0.78, 65.8 * bank, 2.82, 0.84, 18, 0, 0.77)
    }
    const end = bridgePoint(side * railOffset, bank * railLimit)
    const dx = x - end.x,
      dz = z - end.z
    const width = Math.hypot(dx, dz)
    const first = stone.parts.length
    const top = railWalk(railLimit) + 1.015
    stone.block(0, -0.43, 0, width + 0.24, 0.585, 1.09, 0.019, 0.7)
    stone.block(0, 0.115, 0, width + 0.02, top - 0.205, 0.63, 0.018, 0.83)
    stone.block(0, top - 0.145, 0, width + 0.08, 0.145, 0.77, 0.022, 0.97)
    for (const g of stone.parts.slice(first))
      g.rotateY(-Math.atan2(dz, dx)).translate((x + end.x) / 2, 0, (z + end.z) / 2)
    // The front wall continues below water. Fill the bearing beneath the iron.
    stone.block(x - side * 8.27, -9, z - bank * 0.035, 15.23, 3.08, 2.05, 0, 0.45)
    stone.block(x - side * 8.27, -6.04, z - bank * 0.035, 15.23, 5.63, 2.05, 0, 0.54)
    stone.block(x - side * 1.7, -0.73, z + bank * 4.39, 2.9, 0.85, 10.55, 0.02, 0.82)
  }
  southwestSeat(stone)
  stone.finish(scene, mat).name = 'Bridge bearings'
}

export function quay(scene: T.Scene, limestone: T.MeshStandardMaterial, landingSky: T.Texture) {
  const mouth = portal(scene, limestone)
  mouth.name = 'Western passage'
  const mat = limestone.clone()
  mat.vertexColors = true
  mat.normalScale.setScalar(0.46)
  mat.color.setRGB(0.96, 0.95, 0.925)
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.landingSky = { value: landingSky }
    shader.uniforms.landingChart = {
      value: new T.Vector4(chart.x, chart.z, chart.width, -chart.height),
    }
    shader.fragmentShader =
      'uniform sampler2D landingSky; uniform vec4 landingChart;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.r;')
        .replace(
          '#include <map_fragment>',
          `
       // The backing scan contains darker plaster. Retain its aggregate
       // and blend a broad, rotated stain field over the cut limestone.
       float baseStone = texture2D(map, vMapUv).g;
       float grit = texture2D(map, vMapUv*3.91).g;
       float cloud = texture2D(map, mat2(.19,.093,-.093,.19)*vMapUv).g;
       float vein=clamp(.43*baseStone+.65*grit+.78*cloud-.45,-.25,.27);
       // Mean linear albedo of the paving is 0.29 in the vault bake.
       vec3 tint=vColor.g<0. ? vec3(.347,.345,.334) : vec3(.52,.51,.48);
       diffuseColor.rgb *= tint + vein*vec3(.9,1.,1.05);
      `,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
       #include <lights_fragment_end>
       // Floor exposure stores the large-scale horizon and bore. This
       // short-range chart adds the shade of the nearest fixtures. Fade
       // it out at the chart border. Derivatives cross primitive edges.
       vec3 site=cameraPosition-vViewPosition*mat3(viewMatrix);
       vec2 uvLanding=(site.xz-landingChart.xy)/landingChart.zw;
       vec2 dx=dFdx(uvLanding),dy=dFdy(uvLanding);
       float visibility=vColor.b;
       if(vColor.g>1.5) {
         vec2 inside=min(uvLanding,1.-uvLanding)*abs(landingChart.zw);
         float edge=smoothstep(.0,1.,min(inside.x,inside.y));
         float localSky=textureGrad(landingSky,uvLanding,dx,dy).r;
         visibility*=mix(1.,localSky,edge);
       }
       reflectedLight.indirectDiffuse*=visibility;
       reflectedLight.indirectSpecular*=visibility;
     `,
        )
    withBounce(shader, true)
  }
  const pavement = new Masonry()
  paving(pavement)
  support(pavement)
  pavement.finish(mouth.parent!, mat).name = 'Western paving'
  northwest(scene, mouth, mat)
  northeast(scene, mat)
  returns(scene, mouth, mat)
  quayPipe(scene)
  // The same pale board and domed shaft beside the opposite opening.
  // Its width, board joints and back are indistinct in the two plates.
  const sign = quayWorks(scene).clone()
  sign.name = 'North quay sign'
  sign.position.set(-27.35, -5.95 * 0.04, -61.65)
  sign.rotation.y = 1.13
  sign.scale.y = 0.96
  scene.add(sign)
  landing(scene, mat)
  retainingPier(scene, mat)
  return mouth
}

// Two bays to the west of the bollard and four on the bridge side.
// The diagonal is interrupted at the centre of each bay by a short bar.
function landing(scene: T.Scene, stone: T.MeshStandardMaterial) {
  const root = new T.Group()
  root.position.set(-30.72, -5.95, 59.28)
  root.rotation.y = Math.atan(0.05)
  scene.add(root)
  const s = new Masonry(),
    rail = new Masonry()
  const iron = new T.MeshStandardMaterial({
    color: 0xaeb3af,
    roughness: 0.43,
    metalness: 0.42,
    vertexColors: true,
  })
  function tube(points: number[][], r: number, segments = 1) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    rail.add(new T.TubeGeometry(path, segments, r, 7))
  }
  function bar(a: number, b: number, c: number, d: number, r: number) {
    tube(
      [
        [a, b, 0],
        [c, d, 0],
      ],
      r,
    )
  }
  // The curls fall outside the uprights in Rol 751. Start inside the
  // end of the rail, taper into the loop and close the cut end.
  function curl(x: number, side: number) {
    const guide = [
      [0, 0.98],
      [0.105, 0.98],
      [0.231, 0.951],
      [0.306, 0.875],
      [0.332, 0.763],
      [0.307, 0.671],
      [0.241, 0.607],
      [0.157, 0.611],
      [0.113, 0.677],
      [0.128, 0.748],
      [0.18, 0.774],
      [0.227, 0.744],
      [0.239, 0.704],
    ]
    const path = new T.CatmullRomCurve3(guide.map(([a, b]) => new T.Vector3(x + side * a, b, 0)))
    const coil = new T.TubeGeometry(path, 24, 1, 7)
    const { position, normal } = coil.attributes
    for (let j = 0; j <= 24; j++) {
      const p = path.getPointAt(j / 24)
      const radius = 0.0135 + 0.0175 * (1 - T.MathUtils.smoothstep(j, 0, 12))
      for (let k = 8 * j; k < 8 * j + 8; k++) {
        position.setXYZ(
          k,
          p.x + normal.getX(k) * radius,
          p.y + normal.getY(k) * radius,
          p.z + normal.getZ(k) * radius,
        )
      }
    }
    rail.add(coil)
    const tip = path.getPoint(1)
    rail.add(new T.SphereGeometry(0.014, 7, 4).translate(tip.x, tip.y, tip.z))
  }
  function fence(start: number, end: number, bays: number) {
    const w = (end - start) / bays
    bar(start - 0.008, 0.98, end + 0.008, 0.98, 0.033)
    curl(start, -1)
    curl(end, 1)
    for (let i = 0; i <= bays; i++) {
      const x = start + w * i
      rail.block(x, -0.008, 0, 0.05, 0.988, 0.049, 0.003)
      rail.block(x, -0.008, 0, 0.074, 0.08, 0.073, 0)
      // Two braces in the short run, three in the longer one. Their
      // lower ends bear on the coping on the landward side of the rail.
      if (i % 2 === 0)
        tube(
          [
            [x, 0, 0.22],
            [x, 0.355, 0.008],
          ],
          0.019,
        )
      if (i === bays) continue
      const a = x + w * 0.445,
        b = x + w * 0.555
      bar(x, 0.055, a, 0.501, 0.016)
      bar(a - 0.003, 0.501, b + 0.003, 0.497, 0.016)
      bar(b, 0.497, x + w, 0.955, 0.016)
      bar(x, 0.955, a, 0.501, 0.0065)
      bar(b, 0.497, x + w, 0.055, 0.0065)
    }
  }
  fence(-2.885, -0.964, 2)
  fence(0.97, 5.945, 4)
  // The post sits slightly east of the opening centre in Rol 751.
  // Leave the coping joints and both rail runs at their surveyed marks.
  const offset = 0.092
  for (let i = -10; i <= 5; i++) {
    const x = i * 1.19 + 0.2 - offset
    s.block(x, -1.68, 0, 1.189, 1.51, 0.59, 0.013, 0.55)
    s.block(x, -0.17, 0, 1.187, 0.184, 0.69, 0.015, 0.86 + 0.08 * Math.sin(i * 31))
  }
  // The apron drops by about 12 cm to the threshold. A short end
  // return closes the space between the coping and the abutment.
  s.block(6.84 - offset, -1.68, 0, 0.36, 1.55, 0.69, 0.015, 0.62)
  const profileStart = s.parts.length
  // Rol 751, x5110–5510 y4360–5170. Angular steps, the flared stem,
  // two neck grooves and a small bud. Only the near relief is legible.
  // Continue the paired curls on the opposite side, without the diagonal lines
  // which cross the silhouette and continue over the water.
  const point = (a: number, y: number, r: number, t = 1): [number, number, number, number] => [
    r * Math.sin(a),
    y,
    r * Math.cos(a),
    t,
  ]
  function rings(n: number, rows: Profile) {
    s.patch(n, rows.length - 1, (u, v) => {
      const i = Math.round(v * (rows.length - 1))
      const [y, r, t] = rows[i]
      const a = u * 2 * pi + (7 * pi) / 8
      const lobe = Math.cos((a + pi / 8) * 8)
      const bud = Math.cos((a + pi / 8) * 4)
      if (y > 1.41 && y < 1.57) {
        const fold = Math.sin(((y - 1.41) * pi) / 0.16)
        return point(a, y - 0.024 * bud * fold, r + 0.034 * fold * (lobe - bud * 0.51), t)
      }
      if (y > 1.715 && y < 1.89) return point(a, y, r + 0.014 * lobe, t)
      if (y > 2.04 && y < 2.16) return point(a, y, r + 0.011 * bud, t)
      return point(a, y, r, t)
    })
  }
  // In the two exposed tiers each octagonal facet has its own plane.
  // The narrow arris on the lower course follows the upper course round it.
  const plinth: Profile = [
    [-0.055, 0.687, 0.76],
    [0.055, 0.687, 0.85],
    [0.069, 0.674],
    [0.076, 0.663, 0.58],
    [0.084, 0.688, 0.9],
    [0.12, 0.688],
    [0.132, 0.606, 0.72],
    [0.143, 0.606, 0.7],
    [0.238, 0.606],
    [0.25, 0.587],
    [0.268, 0.324],
  ]
  for (let k = 0; k < 8; k++) {
    s.patch(1, plinth.length - 1, (u, v) => {
      const [y, r, t] = plinth[Math.round(v * (plinth.length - 1))]
      return point(((k + u + 0.5) * pi) / 4, y, r, t)
    })
  }
  s.add(
    new T.CircleGeometry(0.687, 8)
      .rotateX(pi / 2)
      .rotateY(pi / 8)
      .translate(0, -0.055, 0),
    0.63,
  )
  const stem: Profile = [
    [0.252, 0.334, 0.71],
    [0.268, 0.365, 0.85],
    [0.318, 0.396],
    [0.406, 0.409],
    [0.5, 0.412],
    [0.6, 0.37],
    [0.716, 0.319],
    [0.844, 0.288],
    [0.989, 0.245],
    [1.14, 0.228],
    [1.255, 0.226],
    [1.325, 0.237],
    [1.37, 0.254],
  ]
  rings(24, stem)
  rings(24, [
    [1.363, 0.243, 0.69],
    [1.38, 0.283, 0.75],
    [1.403, 0.292],
    [1.412, 0.313],
    [1.452, 0.342],
    [1.508, 0.363],
    [1.557, 0.338],
    [1.582, 0.283],
    [1.592, 0.208, 0.55],
    [1.607, 0.206, 0.68],
    [1.632, 0.265],
    [1.699, 0.262],
    [1.72, 0.135, 0.6],
    [1.811, 0.177],
    [1.865, 0.166],
    [1.896, 0.126],
    [1.93, 0.098, 0.64],
    [1.946, 0.145],
    [1.994, 0.15],
    [2.01, 0.093, 0.6],
    [2.036, 0.092, 0.67],
    [2.069, 0.121],
    [2.107, 0.106],
    [2.155, 0.085],
    [2.209, 0.072],
    [2.239, 0.055],
    [2.254, 0.025],
  ])
  s.add(
    new T.CircleGeometry(0.025, 24)
      .rotateX(-pi / 2)
      .rotateY(pi / 8)
      .translate(0, 2.254, 0),
  )
  function skin(y: number) {
    const i = Math.max(
      1,
      stem.findIndex((p) => p[0] >= y),
    )
    const [low, r0] = stem[i - 1],
      [high, r1] = stem[i]
    return T.MathUtils.lerp(r0, r1, (y - low) / (high - low))
  }
  for (let k = 0; k < 4; k++) {
    const a = (k * pi) / 2 - 0.3
    if (k % 2 === 0) {
      // Folded central shoot. The edges enter the flared stem.
      s.patch(12, 7, (u, v) => {
        const f = 2 * u - 1
        // The side blades turn out from the tall centre about halfway up.
        const lobe = Math.cos(3 * pi * f)
        const y = 0.281 + v * (0.401 - 0.045 * f * f + 0.025 * lobe)
        const w = 0.091 + 0.347 * v ** 1.65
        const crest = Math.sin(pi * v)
        const r = skin(y) - 0.015 + (0.059 + 0.027 * lobe) * crest
        return point(a - 0.071 + f * w + 0.014 * crest, y, r - 0.036 * f * f)
      })
      for (const side of [-1, 1]) {
        // From either side of the tall shoot a raised blade opens outward,
        // curling back on itself above the lower rim.
        s.patch(20, 5, (u, v) => {
          const f = side * (2 * v - 1)
          const q = 9.73 * u
          const t = 1 - u
          const h = 0.177 * t + 0.023
          const w = 0.049 * t + 0.014
          const angle =
            a - 0.038 + side * (0.708 - (h + f * w) * 2.33 * Math.cos(q) - 0.236 * t * t * t * t)
          const y =
            0.45 -
            0.157 * t * t * t * t +
            (h + f * w) * Math.sin(q) +
            0.087 * Math.sin(pi * Math.min(1, u * 2.26)) ** 2
          const r =
            skin(y) -
            0.012 +
            (0.046 + 0.027 * t) * Math.cos((f * pi) / 2) ** 1.25 * Math.sin(pi * Math.pow(u, 0.59))
          return point(angle, y, r)
        })
      }
    }
    // The tips flank the rounded central bud in the silhouette.
    // Each small lobe returns into the bud at either end.
    s.patch(6, 6, (u, v) => {
      const f = 2 * u - 1
      const [y, r] = [
        [2.043, 0.066],
        [2.069, 0.135],
        [2.143, 0.126],
        [2.176, 0.128],
        [2.179, 0.11],
        [2.147, 0.102],
        [2.094, 0.073],
      ][Math.round(v * 6)]
      return point(a + f * (0.48 - 0.19 * v), y - 0.039 * f * f, r - 0.056 * f * f)
    })
  }
  const fenceMesh = rail.finish(root, iron)
  fenceMesh.scale.y = 0.87
  fenceMesh.name = 'Landing fence'
  const post = s.finish(root, stone)
  post.position.x = offset
  post.name = 'Landing bollard'

  // The north post sits inland from the water edge. Keep the quay
  // coping on its own line and reuse just the visible turned profile.
  const north = new Masonry()
  north.parts.push(...s.parts.slice(profileStart))
  const bollard = north.finish(scene, stone)
  bollard.name = 'North landing bollard'
  bollard.position.set(northBollard.x, -5.95, northBollard.z)
  bollard.rotation.y = Math.atan(0.106)

  // Rol x1446–1793. Five slender uprights and one continuous rail.
  // Neither diagonal ties nor curled ends resolve here.
  const northRail = new Masonry()
  const pitch = 1.31
  northRail.block(0, 0.77, 0, 4 * pitch + 0.04, 0.042, 0.04, 0.005)
  for (let i = -2; i <= 2; i++) northRail.block(i * pitch, -0.012, 0, 0.038, 0.796, 0.038, 0.004)
  const run = northRail.finish(scene, iron)
  run.name = 'North landing rail'
  run.position.set(-27.1, -5.95, -52.07)
  run.rotation.y = bollard.rotation.y
}

// Raised masonry under the southwestern pylon, projected beyond the
// plane of the vault. The stepped section continues around all corners.
function retainingPier(scene: T.Scene, mat: T.MeshStandardMaterial) {
  const { x, z, rot } = pylons.find((p) => p.z > 0 && p.x < 0)!
  const pier = new Masonry()
  pier.block(0, -8.87, 0, 6.06, 3.94, 5.85, 0.034, 0.7)
  pier.block(0, -5.06, 0, 5.72, 4.65, 5.4, 0, 0.38)
  for (let i = 0; i < 11; i++) {
    const y = -5.05 + 0.4 * i
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
    for (let k = 0; k < 4; k++) {
      const a = corners[k],
        b = corners[(k + 1) % 4]
      pier.patch(
        1,
        10,
        (u, t) => {
          const r = 0.51 * roll(t) + 1.859
          const dx = T.MathUtils.lerp(a[0], b[0], u)
          return [
            (r + 0.91) * dx,
            y + t * 0.4,
            (r + 0.93) * T.MathUtils.lerp(a[1], b[1], u),
            shade(t, i),
          ]
        },
        true,
      )
    }
  }
  pier.block(0, -0.68, 0, 5.79, 0.253, 5.82, 0.028, 0.66)
  pier.block(0, -0.43, 0, 5.89, 0.092, 5.97, 0.021, 0.87)
  pier.block(0, -0.34, 0, 5.95, 0.297, 6.05, 0.056)
  const mesh = pier.finish(scene, mat)
  mesh.position.set(x + 0.21, 0, z + 0.03)
  mesh.rotation.y = -rot * rad
}
