import { closeBy } from '../../plants/closeBy.ts'
import * as T from 'three'
import { palaceGarden } from '../outer/plan.ts'
import type { FoliageTextures, Planting } from '../../plants/foliage.ts'
import { inCanopy } from '../../plants/canopy.ts'
import { cityShade, closeCity, reflectedCity } from '../../kit/kit.ts'
import { Crowd } from '../../renderer/crowd.ts'
import { banks } from '../../world/model.ts'
import { onAlmaRoad } from '../../world/pontAlma.ts'
import { away, surveyed } from './paris.ts'
import { chaillot } from './trocadero.ts'
import avenueTrees from './avenueTrees.json' with { type: 'json' }
import { distantAir, lcg, pulseGLSL } from './haze.ts'

// Trees far beyond the paths. A lumpy crown with a shaded core stands in for a
// whole tree. Those within about 120 m of the grounds are `parkTrees`. Loose
// sprays break the outline of the ones that still show one from the paths. Nearer
// still, over an open square, a spray is a tuft of many small leaves.
function crown(seed: number, detail: number, sprays = 0, leaves = 1) {
  const random = lcg(seed)
  const lobes = Array.from({ length: 11 }, () => {
    const a = random() * Math.PI * 2,
      y = random() * 1.5 - 0.55
    return new T.Vector3(Math.cos(a) * (1 - y * y * 0.4), y, Math.sin(a) * (1 - y * y * 0.4)).normalize()
  })
  const g = new T.IcosahedronGeometry(1, detail)
  const v = new T.Vector3()
  const low = sprays ? 0.5 : 0.66
  // Turns a direction into the point of the crown that it meets.
  const swell = (v: T.Vector3) => {
    v.normalize()
    let r = low
    for (const l of lobes) r = Math.max(r, low + (1.02 - low) * Math.exp(-7.5 * (1 - v.dot(l))))
    const n = Math.sin(v.x * 9 + seed) * Math.cos(v.y * 11) * Math.sin(v.z * 10 + 1.7)
    v.multiplyScalar(r * (1 + 0.09 * n))
    // Flatten the underside where the crown is lifted over the walks.
    return v.set(v.x * 0.5, 0.62 + Math.max(v.y, -0.62) * 0.4, v.z * 0.5)
  }
  const solid = g.attributes.position
  const points: number[] = []
  for (let i = 0; i < solid.count; i++) {
    swell(v.fromBufferAttribute(solid, i))
    if (sprays) v.set(v.x * 0.9, 0.62 + (v.y - 0.62) * 0.9, v.z * 0.9)
    points.push(...v)
  }
  const corner = new T.Vector3()
  for (let i = 0; i < sprays; i++) {
    const y = 1 - (2 * (i + 0.5)) / sprays,
      a = i * 2.39996 + random()
    swell(v.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)))
    const size = (0.06 + 0.065 * random()) / Math.cbrt(leaves)
    for (let n = 0; n < leaves; n++) {
      const leaf =
        leaves > 1
          ? new T.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.13).add(v)
          : v
      for (let k = 0; k < 3; k++) {
        corner.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize()
        points.push(...corner.multiplyScalar(size).add(leaf))
      }
    }
  }
  const p = new T.Float32BufferAttribute(points, 3)
  g.setAttribute('position', p)
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  g.computeVertexNormals()
  const normal = g.attributes.normal
  const trunk = new T.CylinderGeometry(0.022, 0.035, 0.5, 5, 1, true)
    .toNonIndexed()
    .translate(0, 0.25, 0)
  const position = new Float32Array(p.array.length + trunk.attributes.position.array.length)
  position.set(p.array)
  position.set(trunk.attributes.position.array, p.array.length)
  const normals = new Float32Array(position.length)
  // Point the shading outward, half way between the facet and the mass.
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), (p.getY(i) - 0.5) * 1.1, p.getZ(i)).normalize()
    if (i < solid.count)
      v.multiplyScalar(0.8).add(new T.Vector3().fromBufferAttribute(normal, i)).normalize()
    v.toArray(normals, i * 3)
  }
  normals.set(trunk.attributes.normal.array, p.array.length)
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.BufferAttribute(position, 3))
  out.setAttribute('normal', new T.BufferAttribute(normals, 3))
  // The renderer may then join leaves far off, and leave out those that don't show while one moves.
  if (sprays) out.userData.massed = true
  return out
}

// The quay road east of the site can be reached on foot or in low flight,
// so this row joins the fully modelled trees. The yard of the foreign ministry had none.
export const quayRoadTrees = Array.from({ length: 19 }, (_, i) => {
  const x = 196 + i * 9,
    r = (i * 0.618) % 1
  return {
    x: x + r * 2 - 1,
    z: banks(x) + 137 + ((i * 0.37) % 1) * 2,
    height: 12 + 4 * r,
    angle: i * 2.4,
    width: 0.9 + 0.2 * r,
  }
}).filter(({ x }) => x > 250)

// The bed of shrubs behind the railing of the foreign ministry (D-117_0035).
export const ministryShrubs = Array.from({ length: 7 }, (_, i) => ({
  x: 187 + i * 4 + ((i * 0.618) % 1),
  z: 93 + 2.4 * ((i * 0.37) % 1),
  height: 3 + 1.1 * ((i * 0.618) % 1),
  angle: i * 2.4,
  width: 1.15,
  round: true,
}))

// The surveyed trees: x, z, height and a random share.
function cityTrees() {
  const plan = surveyed()
  const sites: [number, number, number, number][] = []
  if (!plan) return sites
  const random = lcg(7919)
  for (let i = 0; i < plan.trees.length; i += 3) {
    const [x, z, h] = plan.trees.subarray(i, i + 3)
    // The rows of the Cours Albert Ier stand where the plans and the air photograph of
    // 1925 put them, also on the strip before the houses.
    if (x > -665 && x < -278 && z > Math.min(-95, -146 - 0.1 * x) && z < -8) continue
    if (palaceGarden(x, z)) continue
    if (inCanopy(x, z)) continue
    if (endOfAvenue(x, z) || onAlmaRoad(x, z)) {
      // Keep the heights of all the others.
      ;(random(), random())
      continue
    }
    sites.push([x, z, h * (0.85 + 0.3 * random()), random()])
  }
  // Two crowns over the garden wall of the rue Fabert, from A-144_0046.
  sites.push([-151, 235, 11, 0.4], [-146.5, 242, 9.5, 0.7])
  // Three more in the garden at the corner of the rue de l'Université.
  sites.push([-145, 290.5, 11, 0.3], [-153, 289, 12, 0.55], [-161.5, 290, 11, 0.8])
  // One behind the porter's lodge at the quay end of the rue Fabert, from the plan.
  sites.push([-143, 200, 9, 0.6])
  return sites.concat(vista, atAvenue)
}
// Round the end of the avenue behind the main gate the trees follow the air
// photographs A-144_0024 and A-144_0029. tools/parisCity.py picks them.
const endOfAvenue = (x: number, z: number) =>
  (x > -100 && x < 110 && z > -512 && z < -343) || (x > 46 && x < 66 && z > -343.1 && z < -330)
const atAvenue = avenueTrees.map(([x, z, h], i): [number, number, number, number] => {
  const r = (i * 0.618) % 1
  return [x, z, h * (0.85 + 0.3 * ((i * 0.7549) % 1)), r]
})
// In A46338S trees close the avenue behind the Porte d'Honneur from side to
// side, 17 to 20 m tall. Today a gap in the gardens beyond the Champs-Élysées
// opens on houses there. Places between today's trees are inferred.
const vista = [
  [-14, -513.5, 17.6],
  [-17, -524, 19.6],
  [-3, -520, 18.2],
  [1.5, -515, 17.8],
  [-10, -536, 19.8],
  [2, -538, 19.4],
  [20, -520, 18.0],
].map(([x, z, h], i): [number, number, number, number] => [x, z, h, (i * 0.618) % 1])
// Trees in courts carry a height below nought and show only from the air.
const inCourt = ([, , height]: number[]) => height < 0
const nearby = (t: number[]) => !inCourt(t) && away(t[0], t[1]) <= 120

// The avenue outside the main gate is lined with trees today. Postcard 696
// looks down on it in 1925 and shows open road and lawn. A tree dropped here
// must be dropped in tools/treeShade.py too, or its shade stays on the ground.
// Beyond the Champs-Élysées trees do close the view (A46338S).
const clearedAvenue = ([x, z]: number[]) => z < -205 && z > -343 && Math.abs(x) < 20
// Nor did any stand between the kerbs of the Quai d'Orsay before the gate
// (A45692S, A45693S). The road is `quaySetts` in ground/layout.ts.
const clearedQuay = ([x, z]: number[]) => x > 104 && x < 170 && Math.abs(z + 0.1 * x - 89.5) < 8.6

// Whether other trees stand on every side of this one, close enough to hide it.
const enclosed = (t: number[], around: number[][]) => {
  const sides = new Set<number>()
  for (const o of around) {
    if (
      o === t ||
      o[2] < t[2] - 0.3 ||
      Math.abs(o[0] - t[0]) > 13 ||
      Math.hypot(o[0] - t[0], o[1] - t[1]) > 13
    )
      continue
    const a = Math.atan2(o[1] - t[1], o[0] - t[0])
    for (const spread of [-0.45, 0, 0.45]) sides.add(Math.floor((a + spread + 7) / (Math.PI / 3)) % 6)
  }
  return sides.size === 6
}
// A visitor can walk up to these, so they join the fully modelled trees. Those at the
// edge of a wood are seen whole, as from the end of the avenue behind the main gate,
// where few and huge leaves would show.
export const parkTrees = (): Planting[] => {
  const park = cityTrees().filter((t) => nearby(t) && !clearedAvenue(t) && !clearedQuay(t))
  const around = closeBy(park, 13, ([x, z]) => [x, z])
  // Postcard 696 shows the crowns of a row meeting.
  return park.map((t) => {
    const [x, z, height, r] = t
    return {
      x,
      z,
      height,
      angle: r * 40,
      width: 1.05 + 0.3 * r,
      within: enclosed(t, around(x, z)) || 1.3,
    }
  })
}

export function greenery(scene: T.Scene, foliage: FoliageTextures) {
  // The sky and geometry tools plant no grown trees.
  const sites = foliage.trees.length ? cityTrees().filter((t) => !nearby(t)) : cityTrees()
  if (!sites.length) return
  const material = new T.MeshStandardMaterial({ roughness: 0.95, side: T.DoubleSide })
  material.customProgramCacheKey = () => 'paris-trees'
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 vLeaf; varying float vHue, vUp;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vLeaf=(instanceMatrix*vec4(position,1.)).xyz;
        vHue=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.219);
        vUp=position.y;`,
      )
    s.fragmentShader =
      'varying vec3 vLeaf; varying float vHue, vUp;\n' +
      pulseGLSL +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `float px=length(fwidth(vLeaf));
          float a=noise2(vLeaf.xy*1.1+vLeaf.z*.9), b=noise2(vLeaf.zy*2.9+vLeaf.x*2.3), c=noise2(vLeaf.xz*6.1+vLeaf.y*5.);
          float leaf=mix(a*.45+b*.33+c*.22,.5,smoothstep(.5,3.,px)*.55);
          vec3 green=mix(vec3(.024,.037,.017),vec3(.041,.052,.023),vHue);
          diffuseColor.rgb=green*(.28+1.45*leaf)*smoothstep(-.1,.75,vUp);
          if(vUp<.36) diffuseColor.rgb=vec3(.055,.046,.038);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          normal=normalize(normal+.9*mat3(viewMatrix)*(vec3(a,b,c)-.5)*(1.-smoothstep(.6,4.,px)));`,
        )
        .replace('#include <opaque_fragment>', distantAir())
  }
  const stand = crown(5, 1)
  const ragged = [crown(5, 1, 90), crown(11, 1, 90), crown(23, 1, 90)]
  const leafy = [crown(5, 2, 170, 13), crown(11, 2, 170, 13), crown(23, 2, 170, 13)]
  // The river's mirror takes whole blocks. The eye chooses among small clusters.
  const cell = ([x, z]: (typeof sites)[number], size: number) =>
    [Math.floor(x / size), Math.floor(z / size)].join()
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0)
  const place = ([x, z, height, r]: (typeof sites)[number]) => {
    const h = Math.abs(height),
      w = h * (0.62 + 0.25 * r)
    return m.compose(
      new T.Vector3(x, chaillot(x, z), z),
      q.setFromAxisAngle(up, r * 40),
      new T.Vector3(w, h, w),
    )
  }
  const open = sites.filter((t) => !inCourt(t))
  const near = (t: (typeof sites)[number]) => away(t[0], t[1]) < 260
  const middle = (t: (typeof sites)[number]) => !near(t) && away(t[0], t[1]) < 420
  const plant = (list: typeof sites, shape: T.BufferGeometry, size: number) => {
    if (!list.length) return
    const crowd = new Crowd(
      closeCity,
      list.map((t) => cell(t, size)),
    )
    crowd.part(shape, material, (i) => place(list[i]), 'Paris trees')
    scene.add(crowd)
  }
  for (const [shapes, within] of [
    [leafy, near],
    [ragged, middle],
  ] as const)
    shapes.forEach((shape, k) =>
      plant(
        open.filter((t) => within(t) && Math.floor(t[3] * 97) % shapes.length === k),
        shape,
        60,
      ),
    )
  plant(
    open.filter((t) => !near(t) && !middle(t)),
    stand,
    120,
  )
  const shade = new T.InstancedMesh(stand, new T.MeshStandardMaterial(), sites.length)
  sites.forEach((t, i) => shade.setMatrixAt(i, place(t)))
  shade.computeBoundingSphere()
  shade.name = 'Shade of trees'
  shade.userData.customFinish = true
  shade.layers.set(cityShade)
  shade.castShadow = true
  scene.add(shade)
  const blocks = new Map<string, typeof sites>()
  for (const t of sites) {
    const court = inCourt(t)
    if (!court && Math.abs(t[1] - banks(t[0])) >= 180) continue
    const key = court ? 'court ' + cell(t, 1300) : cell(t, 520)
    const list = blocks.get(key)
    if (list) list.push(t)
    else blocks.set(key, [t])
  }
  for (const [key, list] of blocks) {
    const court = key.startsWith('court')
    const mesh = new T.InstancedMesh(stand, material, list.length)
    list.forEach((t, i) => mesh.setMatrixAt(i, place(t)))
    mesh.computeBoundingSphere()
    mesh.name = 'Paris trees'
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    mesh.userData.fromAir = court
    mesh.layers.set(court ? closeCity : reflectedCity)
    scene.add(mesh)
  }
}
