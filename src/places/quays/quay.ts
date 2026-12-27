import { registerRigid } from '../../renderer/staticBatches.ts'
import { setSmoothNormals } from '../../geometry/mold.ts'
import { eastFloats } from './eastFloats.ts'
import { southwestCarving, northwestCarving } from './quayCarving.ts'
import { landingPost } from '../bridge/landingPost.ts'
import postSky from '../../baked/postSky.json' with { type: 'json' }
import { landing as chart } from '../bridge/landing.ts'
import { withBounce } from '../../renderer/vault.ts'
import { quayWorks } from './quayWorks.ts'
import { quayPipe } from './quayPipe.ts'
import { pi, Masonry, stoneVisibility, floorExposure, roll, shade } from './quayStone.ts'
import { portal, support } from './quayPortal.ts'
import { candelabraSeats } from '../bridge/bridgeCandelabrum.ts'
import { bridgeObelisks } from '../bridge/obelisk.ts'
import {
  bridgePoint,
  quayPlan,
  railOffset,
  railWalk,
  northBollard,
} from '../../archive/surveys/bridgeSurvey.ts'
import { railLimit } from '../bridge/bridgeIron.ts'
import { northeast } from './northeast.ts'
import { northwest, southwestGate } from './northQuay.ts'
import * as T from 'three'
import { localSun } from '../../renderer/sunlight.ts'
import { pylons, rad } from '../../world/model.ts'

const { radius, depth } = quayPlan
const spring = -6 + quayPlan.springHeight,
  vault = radius
// Inverting the visible pavement joint in Rol puts it at -6.14 to -6.07
// at the outer cheek. Blend into the measured -5.95 landing and barrel.
function apronLevel(run: number) {
  return -0.122 * (1 - T.MathUtils.smoothstep(Math.abs(run), 0, 16 / 3))
}
// The last six metres of the coping descend toward the plinth.
// Grade the adjacent slab edge to meet the seat on that side.
function waterEdge(run: number) {
  return Math.min(0, -0.148 * Math.max(0, 1 - run / 6.35) - apronLevel(run))
}
function paving(s: Masonry) {
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const { rows, back, north, south, slope } = quayPlan
  const pitch = depth / back
  // Rol 751 x2550–4325. The second break behind the coping stands
  // 150 mm above the rough strip. Ease it into the two hidden returns.
  const first = 8,
    last = 18
  const curb = (z: number) => -3.98 - 0.027 * z
  const depthAt = (row: number) => Math.max(0, Math.min(1, (row - first) / 2, (last - row) / 2))
  // Lap 8 mm into the lower course to close both ends.
  s.patch(
    last - first,
    1,
    (u, v) => {
      const row = first + u * (last - first),
        z = row * pitch
      const height = v ? 0.022 * depthAt(row) : -0.128 * depthAt(row) - 0.008
      return [curb(z) + slope * z, -5.958 + height, z, 0.63, 0.76]
    },
    true,
  )
  for (let j = -back; j < rows; j++) {
    const count = j < 0 ? 5 : 13
    const left = j < 0 ? -2.88 : north
    const right = j < 0 ? 2.88 : south
    const raised = j >= first && j < last
    const offset = (j % 2) * 0.31
    const boundary = (k: number, z: number) => {
      if (raised && k === 1) return curb(z)
      if (raised && k === 2) return -2.25
      return left + ((right - left) * (k === 0 || k === count ? k : k + offset)) / count
    }
    for (let i = 0; i < count; i++) {
      const variation = Math.cos(i * 4.7 + j * 38.9)
      const a = positions.length / 3
      // Rol 751 x6590–7650 y5210–5655. The roadway shows short,
      // irregular light patches, without the long joints at the water.
      // Keep the surveyed grade, curb and vault. Soften the apron alone.
      const road = j >= 0 && i > 0
      const crown = road ? 0.0012 + 0.0005 * variation : 0.006 + 0.0015 * variation
      const heavy = 0.89 + 0.053 * variation
      const xz = [0, 0.008, 0.992, 1]
      for (const [v, t] of xz.entries())
        for (const [u, l] of xz.entries()) {
          const z = (j + t) * pitch
          const x = T.MathUtils.lerp(boundary(i, z), boundary(i + 1, z), l) + slope * Math.max(0, z)
          const edge = u === 0 || v === 0 || u === 3 || v === 3
          const grade = j >= 0 && i === 0 && u < 2 ? waterEdge(z) : 0
          // Crossfall back to the surveyed level before the bore approach.
          const fall = raised && i < 2 ? depthAt(j + t) * (i === 0 ? 0.022 * l : -0.128 * (1 - l)) : 0
          const y = -5.958 + apronLevel(z) + grade + fall + (edge ? 0 : crown)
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
          if (road) {
            // Continuous mineral grain across the unresolved breaks.
            uv.push(x * 0.87 + z * 0.29, z * 0.87 - x * 0.29)
            const wear = 0.047 * Math.sin(2.19 * x + 1.51 * z) + 0.035 * Math.cos(1.34 * x - 2.07 * z)
            colors.push((edge ? 0.82 : 0.88) + wear, -1, base * wall * sky)
          } else {
            uv.push(x * 0.56 + variation, z * 0.56 + Math.sin(i + j * 6.31))
            colors.push(edge ? 0.48 : heavy, -1, base * wall * sky)
          }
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
  setSmoothNormals(g)
  s.parts.push(g)
  // Exposed returns at the two long sides and on the last riser.
  const run = pitch * rows
  for (const x of [north, south])
    s.patch(
      rows,
      1,
      (u, v) => [
        x + slope * u * run,
        -6.011 + apronLevel(u * run) + 0.053 * v + (x === north ? waterEdge(u * run) : 0),
        u * run,
        0.59,
      ],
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
    return [X(u), spring + 2.864 * Math.sin(a), mid(u) - 2.864 * Math.cos(a), 0.72, 0.025]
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
        (u, v) => [X(end), -6.07 + 1.575 * v, mid(end) + side * r(u), 0.72, 0.025],
        end ? side > 0 : side < 0,
      )
  }
  for (const side of [-1, 1]) {
    stone.patch(12, 1, (u, v) => [X(u), -6.07 + 1.575 * v, mid(u) + side * 2.864, 0.72, 0.025], side > 0)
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
// Use that section by symmetry beneath the other terminal posts. Work in
// station space before the bridge skew so each landing meets its own shoe.
function terminalSeat(stone: Masonry, side: number, bank: number) {
  const flip = side === bank
  const top = [
    [53.79, -5.87],
    [54.5, -5.87],
    [54.92, -5.61],
    [56.26, -5.61],
  ]
  const point = (i: number, across: number, up: number): [number, number, number, number] => {
    const [b, height] = top[i]
    const { x, z } = bridgePoint(side * (20.35 - 1.61 * across), bank * b)
    return [x, T.MathUtils.lerp(-8.9, height, up), z, 0.54]
  }
  const n = top.length - 1
  for (let i = 0; i < n; i++) {
    stone.patch(1, 1, (u, v) => point(i + v, u, 1), !flip)
    // A continuous plan chart avoids projecting the inclined face nearly edge-on.
    const { position, uv } = stone.parts.at(-1)!.attributes
    for (let j = 0; j < position.count; j++) uv.setXY(j, position.getX(j), position.getZ(j))
    stone.patch(1, 1, (u, v) => point(i + v, u, 0), flip)
  }
  for (const end of [0, 1]) {
    stone.patch(n, 1, (u, v) => point(Math.round(n * u), end, v), (end === 1) !== flip)
    stone.patch(1, 1, (u, v) => point(end * n, u, v), (end === 0) !== flip)
  }
}

// Rol 751, behind the terminal scroll. IGN strip 39 places the
// rounded face near Z 57.14. The width at the water and hidden
// height under the lower courses are inferred from the silhouette.
function southwestReturn(stone: Masonry) {
  const profile = [
    [-8.88, 0.86, 0.54],
    [-6.33, 0.86, 0.67],
    [-6.29, 0.926, 0.71],
    [-6.19, 0.926, 0.81],
    [-6.17, 0.911, 0.84],
    [-6.17, 0.608, 0.84],
    [-6.15, 0.599, 0.84],
    [-5.837, 0.599, 0.84],
    [-5.815, 0.57, 0.8],
  ]
  const g = stone.patch(32, profile.length - 1, (u, v) => {
    const [y, r, shade] = profile[Math.round(v * (profile.length - 1))]
    return [-23.04 + r * Math.sin(2 * pi * u), y, 57.74 + r * Math.cos(2 * pi * u), shade]
  })
  for (const row of [0, profile.length - 1]) {
    const [y, r, shade] = profile[row]
    stone.add(
      new T.CircleGeometry(r, 32).rotateX(row ? -pi / 2 : pi / 2).translate(-23.04, y, 57.74),
      shade,
    )
  }
  // Unwrap each ring to avoid the planar UV fold at the silhouette.
  const { uv, position } = g.attributes
  for (let i = 0; i < uv.count; i++) {
    const y = position.getY(i)
    const r = profile[Math.floor(i / 33)][1]
    uv.setXY(i, ((i % 33) / 32) * 4, y - r)
  }
}

// Bridge the skew from each square lamp bed to the end of the iron.
// The east portals are typological studies using the western section.
function returns(scene: T.Scene, mouth: T.Mesh, mat: T.MeshStandardMaterial) {
  const stone = new Masonry()
  for (const { x, z } of candelabraSeats) {
    const side = Math.sign(x),
      bank = Math.sign(z)
    terminalSeat(stone, side, bank)
    if (x < 0 && z < 0) continue // integrated into the north stair assembly
    if (x > 0) {
      const east = mouth.clone(false)
      east.name = bank > 0 ? 'Southeast study' : 'Northeast study'
      east.position.set(x + 0.827, 0, z + bank * 4.39)
      east.rotation.y = pi / 2
      east.scale.x = -bank
      scene.add(east)
      registerRigid(east)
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
  // The narrow apron under the April rail follows the coping more
  // closely than the main bank. Keep the two ends beneath the June
  // apron and the bridge, and turn at the side of the abutment.
  // Tuck the apron behind the circular toe and return to the original
  // bank face within its footprint. Do not carry the cut along the bank.
  const stations = [-53.66, -35.9, -23.98, -23.72, -23.2, -15.66]
  const ledge = new T.BoxGeometry(1, 2.89, 1, stations.length - 1)
  const p = ledge.attributes.position
  for (let i = 0; i < p.count; i++) {
    const j = Math.round((p.getX(i) + 0.5) * (stations.length - 1))
    const front = j === 2 ? -0.39 : j === 3 ? -0.47 : -0.845
    p.setXYZ(i, stations[j], p.getY(i) - 7.555, p.getZ(i) > 0 ? 0.085 : front)
  }
  ledge.computeVertexNormals()
  stone.add(ledge.rotateY(Math.atan(0.1)).translate(0, 0, 56), 0.56)
  southwestReturn(stone)
  southwestCarving(stone)
  northwestCarving(stone)
  stone.finish(scene, mat).name = 'Bridge bearings'
}

export function quay(scene: T.Scene, limestone: T.MeshStandardMaterial, landingSky: T.Texture) {
  const mouth = portal(scene, limestone)
  mouth.name = 'Western passage'
  const mat = limestone.clone()
  mat.vertexColors = true
  mat.normalScale.setScalar(0.46)
  mat.color.setRGB(0.96, 0.95, 0.925)
  // Paint of a white tone, for the light bake.
  mat.userData.toned = [0.47, 0.46, 0.43]
  mat.onBeforeCompile = (shader) => {
    // Subpixel cuts can cover an MSAA sample while the pixel centre
    // extrapolates the bevel tip far beyond either adjoining tone.
    const covered = (chunk: string) => chunk.replace('varying ', 'centroid varying ')
    shader.vertexShader = shader.vertexShader
      .replace('#include <color_pars_vertex>', covered(T.ShaderChunk.color_pars_vertex))
      .replace('#include <normal_pars_vertex>', covered(T.ShaderChunk.normal_pars_vertex))
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_pars_fragment>', covered(T.ShaderChunk.color_pars_fragment))
      .replace('#include <normal_pars_fragment>', covered(T.ShaderChunk.normal_pars_fragment))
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
       // Mean linear albedo of the paving is 0.39 in the vault bake.
       vec3 tint=vColor.g<0. ? vec3(.462,.46,.444) : vec3(.52,.51,.48);
       diffuseColor.rgb *= tint + vein*vec3(.9,1.,1.05);
       // The smoke of the tugs has blackened the walls and arches up to the string
       // course. The balustrade above them stays pale (A73764X, A73765X).
       {
         vec3 spot=cameraPosition-vViewPosition*mat3(viewMatrix);
         vec3 faces=normalize(vNormal)*mat3(viewMatrix);
         float smoke=smoothstep(-5.9,-5.2,spot.y)*(1.-smoothstep(-.75,-.6,spot.y))
           *(1.-smoothstep(.45,.8,faces.y));
         diffuseColor.rgb*=1.-smoke*clamp(.6+.9*(cloud-.5),.46,.7)*vec3(1.,.99,.96);
         diffuseColor.rgb*=1.+.5*smoothstep(-.75,-.6,spot.y)*(1.-smoothstep(1.5,1.7,spot.y));
       }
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
  const floor = pavement.finish(mouth.parent!, mat)
  floor.name = 'Western paving'
  northwest(scene, mouth, mat)
  southwestGate(scene, mat)
  eastFloats(scene)
  northeast(scene, mat)
  bridgeObelisks(scene, mat)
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
  const { fence, seat } = landing(scene, mat)
  retainingPier(scene, mat)
  return { passage: mouth, fence, seat, floor }
}

// Fine ironwork disappears in the city shadow map. Cast it once in the
// detail pass, extending the existing masonry field by 3.8 m to the left.
export function passageLight(
  { passage, fence, seat, floor }: ReturnType<typeof quay>,
  capitals: T.Mesh[],
) {
  fence.castShadow = false
  return localSun(
    [[passage], capitals, [fence], [seat], [floor]],
    new T.Vector3(-23.65, -2.4, 63.6),
    8.3,
    256,
  )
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
  // Estimated relative finishes from the four member classes in 751.
  // Preserve a common neutral hue on the rods, flats and socketed posts.
  const roundTone = 1.07,
    strapTone = 0.85,
    postTone = 1.42
  function tube(points: number[][], r: number, segments = 1) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    rail.add(new T.TubeGeometry(path, segments, r, 7), roundTone)
  }
  // A continuous rising strap with a short jog, and finer returns.
  // A flat section lets the opposed edges catch different amounts of
  // direct sun. Rol resolves the visible widths, not the hidden depths.
  function strap(path: T.Vector2[], width: number, depth: number) {
    const last = path.length - 1
    const edges = path.slice(1).map((p, i) => {
      const d = p.clone().sub(path[i]).normalize()
      return new T.Vector2(-d.y, d.x)
    })
    const cuts = path.map((_, i) => {
      const a = edges[Math.max(0, i - 1)]
      const b = edges[Math.min(i, last - 1)]
      return a
        .clone()
        .add(b)
        .divideScalar(1 + a.dot(b))
    })
    // A narrow arris on the broad band. Both ends of the thinner
    // returns terminate inside the broad band or a post.
    const w = width / 2
    const d = depth / 2
    const c = 0.002
    const rim =
      last === 1
        ? [
            [-w, d],
            [w, d],
            [w, -d],
            [-w, -d],
          ]
        : [
            [c - w, d],
            [w - c, d],
            [w, d - c],
            [w, c - d],
            [w - c, -d],
            [c - w, -d],
            [-w, c - d],
            [-w, d - c],
          ]
    for (let side = 0; side < rim.length; side++) {
      rail.patch(last, 1, (u, v) => {
        const i = Math.round(u * last)
        const [offset, z] = rim[(side + v) % rim.length]
        return [path[i].x + offset * cuts[i].x, path[i].y + offset * cuts[i].y, z, strapTone]
      })
    }
  }
  // The curls fall outside the uprights in Rol 751. Start inside the
  // end of the rail, taper into the loop and close the cut end.
  function curl(x: number, side: number, level: number, scale: number) {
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
    const path = new T.CatmullRomCurve3(
      guide.map(([a, b]) => new T.Vector3(x + side * a, level + b * scale, 0)),
    )
    const steps = 48,
      ring = 8
    const coil = new T.TubeGeometry(path, steps, 1, ring - 1)
    const { position, normal } = coil.attributes
    for (let j = 0; j <= steps; j++) {
      const p = path.getPointAt(j / steps)
      const radius = 0.0135 + 0.0225 * (1 - T.MathUtils.smoothstep(j, 0, steps / 2))
      for (let k = ring * j; k < ring * (j + 1); k++) {
        position.setXYZ(
          k,
          p.x + normal.getX(k) * radius,
          p.y + normal.getY(k) * radius,
          p.z + normal.getZ(k) * radius,
        )
      }
    }
    rail.add(coil, roundTone)
    const tip = path.getPoint(1)
    rail.add(new T.SphereGeometry(0.0147, 12, 8).translate(tip.x, tip.y, tip.z), roundTone)
  }
  // One shallow turn beyond the bollard. The angle and grade
  // are fitted to the photographed posts and a possible shadow.
  // See the southwest rail study. Keep upright sections plumb.
  const turn = 0.795
  const fall = 0.021
  const yaw = Math.atan(0.092)
  function along(g: T.BufferGeometry, offset: number) {
    g.translate(offset - turn, 0, 0)
      .rotateY(yaw)
      .translate(turn - offset, 0, 0)
  }
  function fence(start: number, end: number, bays: number, scale = 1) {
    const w = (end - start) / bays
    const level = (x: number) => (start < 0 ? 0 : (-(x - turn) * fall) / 0.87)
    const top = (x: number) => level(x) + 0.98 * scale
    tube(
      [
        [start - 0.008, top(start), 0],
        [end + 0.008, top(end), 0],
      ],
      0.036,
    )
    curl(start, -1, level(start), scale)
    curl(end, 1, level(end), scale)
    for (let i = 0; i <= bays; i++) {
      const x = start + w * i
      const y = level(x)
      rail.block(x, y - 0.008, 0, 0.032, 0.98 * scale + 0.008, 0.044, 0.002, postTone)
      rail.block(x, y - 0.008, 0, 0.074, 0.08, 0.073, 0, postTone)
      if (i % 2 === 0)
        tube(
          [
            [x, y, 0.22],
            [x, y + 0.355 * scale, 0.004],
          ],
          0.015,
        )
      if (i === bays) continue
      const point = (f: number, h: number) => new T.Vector2(x + w * f, level(x + w * f) + h * scale)
      const a = point(0.445, 0.501)
      const b = point(0.555, 0.497)
      strap([point(0, 0.055), a, b, point(1, 0.955)], 0.025, 0.032)
      strap([point(0, 0.955), a], 0.007, 0.016)
      strap([b, point(1, 0.055)], 0.007, 0.016)
    }
  }
  fence(-2.885, -0.964, 2)
  const long = rail.parts.length
  fence(0.97, 6.45, 4, 0.91)
  for (const part of rail.parts.slice(long)) along(part, 0)
  // The post was registered separately. Its .092 m shift does
  // not move the coping joints or either iron railing.
  const offset = 0.092
  const seat = (i: number, end: number) => {
    const start = i * 1.19 - 0.395
    const width = end - start
    const centre = (end + start) / 2 - offset
    s.block(centre, -1.68, 0, width - 0.001, 1.51, 0.59, 0.013, 0.55)
    s.block(centre, -0.17, 0, width - 0.003, 0.184, 0.69, 0.015, 0.86 + 0.08 * Math.sin(i * 31))
  }
  for (let i = -10; i <= 0; i++) seat(i, i * 1.19 + turn)
  const bend = s.parts.length
  for (let i = 1; i < 5; i++) seat(i, i * 1.19 + turn)
  // The lower course continues under the plinth.
  const cut = 6.585
  seat(5, cut)
  s.block((cut + 7.02) / 2 - offset, -1.68, 0, 7.02 - cut, 1.55, 0.69, 0.006, 0.62)
  // Cut the first course flush where it meets the straight coping.
  const grade = new T.Matrix4().makeShear(-fall, 0, 0, 0, 0, 0)
  for (const part of s.parts.slice(bend)) {
    const pos = part.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + offset
      if (x < turn + 0.04) pos.setX(i, x - offset - Math.tan(yaw) * pos.getZ(i))
    }
    part
      .translate(offset - turn, 0, 0)
      .applyMatrix4(grade)
      .translate(turn - offset, 0, 0)
    along(part, offset)
  }
  const postParts = landingPost()
  stoneVisibility(postParts, postSky)
  s.parts.push(...postParts)
  const fenceMesh = rail.finish(root, iron)
  // The masonry builder stores sky visibility in blue. This mesh uses
  // a standard metal material, so all three channels carry reflectance.
  const color = fenceMesh.geometry.attributes.color
  for (let i = 0; i < color.count; i++) color.setZ(i, color.getX(i))
  fenceMesh.scale.y = 0.87
  fenceMesh.name = 'Landing fence'

  // Rol 751 x2798–2865. One squat iron mooring pin on the straight cap.
  // Estimate the round return from the visible overhang.
  const mooring = new Masonry()
  mooring.turned(0, 0, 0, [
    [0.008, 0.061, 0.1],
    [0.024, 0.057, 0.1],
    [0.133, 0.056, 0.12],
    [0.14, 0.087, 0.105],
    [0.154, 0.089, 0.13],
    [0.165, 0.079, 0.13],
  ])
  mooring.add(new T.CircleGeometry(0.079, 16).rotateX(-pi / 2).translate(0, 0.165, 0), 0.13)
  const pin = mooring.finish(root, iron)
  pin.position.set(-8.24, 0, 0.17)
  pin.name = 'West mooring pin'
  const tone = pin.geometry.attributes.color
  for (let i = 0; i < tone.count; i++) tone.setZ(i, tone.getX(i))

  const post = s.finish(root, stone)
  post.position.x = offset
  post.name = 'Landing bollard'

  // The north post sits inland from the water edge. Keep the quay
  // coping on its own line and reuse just the visible turned profile.
  const north = new Masonry()
  north.parts.push(...postParts)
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
  return { fence: fenceMesh, seat: post }
}

// Raised masonry under the southwestern pylon, projected beyond the
// plane of the vault. The stepped section continues around all corners.
function retainingPier(scene: T.Scene, mat: T.MeshStandardMaterial) {
  const { x, z, rot } = pylons.find((p) => p.z > 0 && p.x < 0)!
  const pier = new Masonry()
  pier.block(0, -8.87, 0, 6.06, 3.94, 5.85, 0.034, 0.7)
  // The core stays behind the grooves on all four sides. A73764X shows the courses
  // on the face towards the west.
  pier.block(0, -5.06, 0, 5.4, 4.65, 5.4, 0, 0.38)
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
