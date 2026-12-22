import * as T from 'three'
import { distantTree, treeScale, type FoliageTextures } from '../foliage.ts'
import { closeCity } from '../kit.ts'
import { banks } from '../model.ts'
import { clear } from './plan.ts'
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

export function greenery(scene: T.Scene, foliage: FoliageTextures) {
  const random = lcg(7919)
  const sites: [number, number, number, number][] = []
  const plant = (x: number, z: number, h: number) => {
    const site: (typeof sites)[number] = [
      x + random() * 3 - 1.5,
      z + random() * 3 - 1.5,
      h * (0.8 + 0.4 * random()),
      random(),
    ]
    // Open paving in front of the Porte de la Concorde (A47212S).
    if (x > 345 && x < 480 && z > -204 && z < -110) return
    sites.push(site)
  }
  // Champs-Élysées gardens, behind the palaces and out to the square.
  for (let z = -474; z < -416; z += 10)
    for (let x = -590; x < 400; x += 10.5) if (random() < 0.72 && Math.abs(x + 6) > 22) plant(x, z, 17)
  for (let z = -410; z < -60; z += 11)
    for (let x = 380; x < 470; x += 11) if (random() < 0.62 && z < banks(x) - 78) plant(x, z, 16)
  // Tuileries: the two terraces and the grove of clipped rows.
  for (let z = -330; z < -80; z += 11.5)
    for (let x = 775; x < 1430; x += 11.5)
      if (Math.abs(z + 205) > 24 && random() < 0.8 && z < banks(x) - 70) plant(x, z, 15)
  // The quays keep two rows as far as the river can be followed.
  for (const s of [-1, 1])
    for (let x = -1420; x < 1400; x += 9.5) {
      if (x > -650 && x < 366) continue
      const off = x > 366 ? (s > 0 ? 98 : 72) + 62 : 66
      for (const d of [off, off + 13])
        if (random() < 0.9 && !(x > 330 && x < 470)) plant(x, banks(x) + s * d, 13)
    }
  // The Champ de Mars, the avenue south of the church and odd courts.
  for (let i = 0; i < 150; i++) plant(-1160 + random() * 130 - i * 1.1, 560 + i * 3.4, 14)
  for (let z = 1040; z < 1440; z += 10) for (const x of [-24, -14, 14, 24]) plant(x, z, 13)
  for (let z = 700; z < 1000; z += 10) for (const x of [-150, -138, 138, 150]) plant(x, z, 13)
  for (let i = 0; i < 260; i++) {
    const a = random() * Math.PI * 2,
      r = 500 + random() * 900
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r
    if (!clear(x, z, 6)) plant(x, z, 14)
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
    const far = Math.max(-840 - t[0], t[0] - 374, -424 - t[1], t[1] - 631) > 200
    const mirrored = Math.abs(t[1] - banks(t[0])) < 180 ? 1 : 0
    const form = far || !grown.length ? 3 : t[3] < 0.4 ? 0 : t[3] < 0.75 ? 1 : 2
    const key = [form, mirrored, Math.floor(t[0] / 520), Math.floor(t[1] / 520)].join()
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
        const [w, tall] = size(h, r)
        m.compose(new T.Vector3(x, 0, z), q.setFromAxisAngle(up, r * 40), new T.Vector3(w, tall, w))
        mesh.setMatrixAt(i, m)
      })
      mesh.computeBoundingSphere()
      mesh.name = name
      mesh.userData.customFinish = true
      mesh.receiveShadow = true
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

// Low hills that close the view: Montmartre and Belleville to the north and
// east, and Passy, Saint-Cloud and Meudon beyond the bend of the river.
export function hills(scene: T.Scene) {
  // Bearing in exhibition axes (0 = north, 90 = east), angular height in degrees.
  const crest: [number, number][] = [
    [0, 0.55],
    [20, 0.75],
    [30, 1.35],
    [37, 2.05],
    [43, 1.75],
    [52, 0.9],
    [68, 1.15],
    [82, 1.0],
    [100, 0.55],
    [128, 0.75],
    [150, 0.55],
    [185, 0.6],
    [208, 0.95],
    [224, 1.35],
    [240, 1.55],
    [252, 1.35],
    [262, 1.6],
    [272, 1.75],
    [284, 1.55],
    [300, 1.35],
    [320, 0.95],
    [340, 0.6],
    [360, 0.55],
  ]
  const height = (bearing: number) => {
    const i = crest.findIndex(([b]) => b > bearing)
    const [a, h] = crest[i - 1],
      [b, H] = crest[i]
    const t = T.MathUtils.smoothstep(bearing, a, b)
    const rough =
      0.05 * Math.sin(bearing * 1.7) +
      0.03 * Math.sin(bearing * 4.3 + 1) +
      0.018 * Math.sin(bearing * 11)
    return Math.tan(((h + (H - h) * t + rough) * Math.PI) / 180) * 2300
  }
  const n = 720
  const p: number[] = [],
    index: number[] = []
  for (let i = 0; i <= n; i++) {
    const bearing = (i / n) * 359.99
    const a = (bearing * Math.PI) / 180
    for (const [r, y] of [
      [1560, -2],
      [1900, height(bearing) * 0.55],
      [2300, height(bearing)],
    ])
      p.push(Math.sin(a) * r, y, -Math.cos(a) * r)
    if (!i) continue
    const c = i * 3
    for (const j of [0, 1]) index.push(c + j - 3, c + j, c + j - 2, c + j, c + j + 1, c + j - 2)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const material = new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide })
  material.customProgramCacheKey = () => 'paris-hills'
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 vHill;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHill=position;')
    s.fragmentShader =
      'varying vec3 vHill;\n' +
      pulseGLSL +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `// Roofs and gardens climb the slopes.
          vec2 q=vec2(atan(vHill.x,vHill.z)*2300.,length(vHill.xz)*.16+vHill.y*2.);
          float block=noise2(q*vec2(.045,.13)), house=hash2(floor(q*vec2(.11,.42)));
          vec3 roofs=mix(vec3(.20,.20,.205),vec3(.47,.43,.36),house);
          diffuseColor.rgb=mix(roofs,vec3(.055,.072,.035)*(.7+.6*house),smoothstep(.42,.62,block));`,
        )
        .replace('#include <opaque_fragment>', distantAir(0.0005))
  }
  const mesh = new T.Mesh(g, material)
  mesh.name = 'Paris hills'
  mesh.frustumCulled = false
  scene.add(mesh)
}
