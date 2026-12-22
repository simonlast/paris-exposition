import * as T from 'three'
import { distantTree, treeScale, type FoliageTextures } from '../foliage.ts'
import { closeCity } from '../kit.ts'
import { beyond } from '../fair.ts'
import { banks } from '../model.ts'
import { away, surveyed } from './paris.ts'
import { distantAir, lcg, pulseGLSL } from './haze.ts'

// Trees beyond the paths. Those within about 200 m of the grounds take the
// distant version of the site's own chestnuts and elms. Farther out a lumpy
// crown with a shaded core stands in for a whole tree.
function crown(seed: number, detail: number) {
  const random = lcg(seed)
  const lobes = Array.from({ length: 11 }, () => {
    const a = random() * Math.PI * 2,
      y = random() * 1.5 - 0.55
    return new T.Vector3(Math.cos(a) * (1 - y * y * 0.4), y, Math.sin(a) * (1 - y * y * 0.4)).normalize()
  })
  const g = new T.IcosahedronGeometry(1, detail)
  const { position: p } = g.attributes
  const v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    let r = 0.66
    for (const l of lobes) r = Math.max(r, 0.66 + 0.36 * Math.exp(-7.5 * (1 - v.dot(l))))
    const n = Math.sin(v.x * 9 + seed) * Math.cos(v.y * 11) * Math.sin(v.z * 10 + 1.7)
    r *= 1 + 0.09 * n
    v.multiplyScalar(r)
    // Flatten the underside where the crown is lifted over the walks.
    p.setXYZ(i, v.x * 0.5, 0.62 + Math.max(v.y, -0.62) * 0.4, v.z * 0.5)
  }
  g.deleteAttribute('uv')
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
    v.multiplyScalar(0.8).add(new T.Vector3().fromBufferAttribute(normal, i)).normalize()
    v.toArray(normals, i * 3)
  }
  normals.set(trunk.attributes.normal.array, p.array.length)
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.BufferAttribute(position, 3))
  out.setAttribute('normal', new T.BufferAttribute(normals, 3))
  return out
}

// The quay road east of the site can be reached on foot or in low flight,
// so this row joins the fully modelled trees.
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
})

// The straight-down photograph of 24 May 1925 shows closed canopy between the
// river wall and the quay road from x 130 to 290, and big single crowns across
// the road. Rows and spacing inside the canopy are inferred. Today's road is
// wider, so the far row stands on its footway, some 7 m south of the crowns.
export const quayCanopy = [
  { offset: 71, from: 153, to: 290, step: 7.6 },
  { offset: 78, from: 150, to: 290, step: 8.2 },
  { offset: 103.5, from: 142, to: 300, step: 13.5 },
].flatMap(({ offset, from, to, step }, row) =>
  Array.from({ length: Math.floor((to - from) / step) }, (_, i) => {
    const r = (i * 0.618 + row * 0.37) % 1,
      q = (i * 0.414 + row * 0.19) % 1
    const x = from + (i + 0.5 * r) * step
    return {
      x,
      z: banks(x) + offset + q * 1.4 - 0.7,
      height: 13.5 + 5 * q,
      angle: i * 2.4 + row,
      width: 0.95 + 0.25 * r,
    }
  }),
)

// Visitors can walk right up to the surveyed trees along the fence. Those
// join the fully modelled ones too, which carry their own levels of detail.
const beside = (x: number, z: number) => beyond(x, z) < 14
export function fenceTrees() {
  const trees = surveyed()?.trees ?? []
  const list: { x: number; z: number; height: number; angle: number; width: number }[] = []
  for (let i = 0; i < trees.length; i += 3) {
    const [x, z, h] = [trees[i], trees[i + 1], trees[i + 2]]
    if (h < 0 || !beside(x, z) || (x > 345 && x < 480 && z > -204 && z < -110)) continue
    const r = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1
    list.push({ x, z, height: h * (0.88 + 0.24 * r), angle: r * 40, width: 0.95 + 0.25 * r })
  }
  return list
}

export function greenery(scene: T.Scene, foliage: FoliageTextures) {
  const plan = surveyed()
  if (!plan) return
  const random = lcg(7919)
  const sites: [number, number, number, number][] = []
  for (let i = 0; i < plan.trees.length; i += 3) {
    const [x, z, h] = plan.trees.subarray(i, i + 3)
    // Open paving in front of the Porte de la Concorde (A47212S).
    if (x > 345 && x < 480 && z > -204 && z < -110) continue
    if (h > 0 && foliage.trees.length && beside(x, z)) continue
    sites.push([x, z, h * (0.85 + 0.3 * random()), random()])
  }
  const material = new T.MeshStandardMaterial({ roughness: 0.95 })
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
          vec3 green=mix(vec3(.040,.066,.022),vec3(.078,.098,.034),vHue);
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
  // The sky and geometry tools plant no grown trees.
  const grown = foliage.trees.length ? [0, 1, 2].map((form) => distantTree(foliage, form)) : []
  // The rows read darker than the pavilions in postcard 696.
  for (const { material } of grown) material.color.setScalar(0.62)
  const bole = new T.CylinderGeometry(0.02, 0.034, 0.5, 6, 1, true).translate(0, 0.25, 0)
  const bark = new T.MeshStandardMaterial({ color: 0x4a4137, roughness: 0.95 })
  const groups = new Map<string, typeof sites>()
  for (const t of sites) {
    const far = away(t[0], t[1]) > 120
    const mirrored = Math.abs(t[1] - banks(t[0])) < 180 ? 1 : 0
    const form = far || !grown.length ? 3 : t[3] < 0.4 ? 0 : t[3] < 0.75 ? 1 : 2
    // Trees in courts carry a height below nought and show only from the air.
    const court = t[2] < 0 ? 1 : 0,
      cell = court ? 1300 : 520
    const key = [
      form,
      court ? 0 : mirrored,
      Math.floor(t[0] / cell),
      Math.floor(t[1] / cell),
      court,
    ].join()
    const list = groups.get(key)
    if (list) list.push(t)
    else groups.set(key, [t])
  }
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0)
  for (const [key, list] of groups) {
    const add = (
      geometry: T.BufferGeometry,
      finish: T.Material,
      size: (h: number, r: number) => [number, number],
      name = 'Paris trees',
    ) => {
      const mesh = new T.InstancedMesh(geometry, finish, list.length)
      list.forEach(([x, z, h, r], i) => {
        const [w, tall] = size(Math.abs(h), r)
        m.compose(new T.Vector3(x, 0, z), q.setFromAxisAngle(up, r * 40), new T.Vector3(w, tall, w))
        mesh.setMatrixAt(i, m)
      })
      mesh.computeBoundingSphere()
      mesh.name = name
      mesh.userData.customFinish = true
      mesh.receiveShadow = true
      mesh.userData.fromAir = key.endsWith('1')
      if (key[2] === '0') mesh.layers.set(closeCity)
      scene.add(mesh)
    }
    const tree = grown[Number(key[0])]
    if (!tree) add(stand, material, (h, r) => [h * (0.62 + 0.25 * r), h])
    else {
      // Postcard 696 shows the crowns of a row meeting.
      const width = (h: number, r: number) => treeScale(h) * (1.15 + 0.3 * r)
      add(tree.geometry, tree.material, (h, r) => [width(h, r), treeScale(h)])
      add(bole, bark, (h) => [h, h], 'Paris tree trunks')
    }
  }
}
