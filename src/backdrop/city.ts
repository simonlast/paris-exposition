import * as T from 'three'
import { closeCity } from '../kit.ts'
import { banks } from '../model.ts'
import { houseTemplate } from './blockShape.ts'
import { houseMaterial } from './houses.ts'
import { cityPlan, type House } from './plan.ts'
import { distantAir, pulseGLSL } from './haze.ts'

const roadway = `
  vec2 q=vPad.xy, reach=vPad.zw;
  float grain=noise2(vWorldXZ*1.7)*.5+noise2(vWorldXZ*.21)*.5;
  float px=max(length(fwidth(q)),.001);
  vec2 inset=reach-abs(q);
  float edge=min(inset.x,inset.y);
  float walk=smoothstep(3.1-px,3.1+px,edge);
  float kerb=clamp(1.-abs(edge-3.1)/(.16+px),0.,1.)*min(1.,.3/px);
  vec3 setts=vec3(.150,.143,.132)*(.72+.5*grain);
  setts*=1.-.22*train(vWorldXZ.x/.19+.5*floor(vWorldXZ.y/.14),0.,.13,px/.19);
  diffuseColor.rgb=mix(setts,vec3(.30,.285,.26)*(.78+.4*grain),walk);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.34,.31),kerb);
  if(vPark>.5) {
    // Worn lawns cut by broad gravel walks, brown under the trees.
    float bed=noise2(vWorldXZ*.031), tuft=noise2(vWorldXZ*.9)*.5+noise2(vWorldXZ*.17)*.5;
    float lawn=smoothstep(.36,.44,bed+.10*tuft)*smoothstep(3.,4.5,edge);
    lawn*=1.-train(q.x/64.,.46,.54,px/64.)*.9;
    vec3 gravel=vec3(.255,.225,.170)*(.72+.45*grain);
    vec3 grass=mix(vec3(.050,.068,.022),vec3(.105,.105,.045),tuft);
    diffuseColor.rgb=mix(gravel,grass,clamp(lawn,0.,1.));
  }
`

// Draw all houses of one compass sector together. The walk only ever sees
// a few sectors, and each uses the detailed template near the grounds only.
export function city(scene: T.Scene) {
  const { houses, pads } = cityPlan()
  const material = houseMaterial()
  const shapes = [houseTemplate(true), houseTemplate(false)]
  const sectors = new Map<string, House[]>()
  for (const h of houses) {
    // Distance to the box a visitor can reach.
    const dx = Math.max(-840 - h.x, 0, h.x - 374),
      dz = Math.max(-424 - h.z, 0, h.z - 631)
    const far = Math.hypot(dx, dz) > 170 ? 1 : 0
    const cell = far ? 760 : 300
    // Only the fronts along the quays can appear in the river.
    const mirrored = Math.abs(h.z - banks(h.x)) < 260 ? 1 : 0
    const key = [far, mirrored, Math.floor(h.x / cell), Math.floor(h.z / cell)].join()
    const list = sectors.get(key)
    if (list) list.push(h)
    else sectors.set(key, [h])
  }
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0)
  const meshes: T.InstancedMesh[] = []
  for (const [key, list] of sectors) {
    const shape = new T.BufferGeometry()
    const template = shapes[Number(key[0])]
    for (const [name, a] of Object.entries(template.attributes)) shape.setAttribute(name, a)
    shape.setIndex(template.index)
    shape.boundingBox = template.boundingBox!.clone()
    shape.boundingSphere = template.boundingSphere!.clone()
    const lots = new Float32Array(list.length * 4)
    const mesh = new T.InstancedMesh(shape, material, list.length)
    list.forEach((h, i) => {
      m.compose(new T.Vector3(h.x, 0, h.z), q.setFromAxisAngle(up, h.angle), new T.Vector3(h.w, 1, h.d))
      mesh.setMatrixAt(i, m)
      lots.set([Math.max(2, Math.round(h.w / 3)), h.eaves, h.seed, h.streets], i * 4)
    })
    shape.setAttribute('lot', new T.InstancedBufferAttribute(lots, 4))
    mesh.computeBoundingSphere()
    mesh.name = 'Paris houses'
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    if (key[2] === '0') mesh.layers.set(closeCity)
    scene.add(mesh)
    meshes.push(mesh)
  }
  const ground = new T.MeshStandardMaterial({
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
  })
  ground.customProgramCacheKey = () => 'paris-streets'
  ground.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute float park; varying float vPark; varying vec4 vPad; varying vec2 vWorldXZ;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vPark=park;
        vPad.zw=.5*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
        vPad.xy=position.xz*2.*vPad.zw;
        vWorldXZ=(instanceMatrix*vec4(position,1.)).xz;`,
      )
    s.fragmentShader =
      'varying float vPark; varying vec4 vPad; varying vec2 vWorldXZ;\n' +
      pulseGLSL +
      s.fragmentShader
        .replace('#include <color_fragment>', roadway)
        .replace('#include <opaque_fragment>', distantAir())
  }
  const plane = new T.PlaneGeometry().rotateX(-Math.PI / 2)
  plane.setAttribute(
    'park',
    new T.InstancedBufferAttribute(
      Float32Array.from(pads, (p) => Number(!!p.park)),
      1,
    ),
  )
  const streets = new T.InstancedMesh(plane, ground, pads.length)
  pads.forEach((p, i) => {
    m.compose(new T.Vector3(p.x, 0.03, p.z), q.setFromAxisAngle(up, p.angle), new T.Vector3(p.w, 1, p.d))
    streets.setMatrixAt(i, m)
  })
  streets.computeBoundingSphere()
  streets.userData.customFinish = true
  streets.receiveShadow = true
  scene.add(streets)
  return meshes
}
