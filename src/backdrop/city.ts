import * as T from 'three'
import { closeCity } from '../kit.ts'
import { houseMaterial } from './houses.ts'
import { distantAir, pulseGLSL } from './haze.ts'
import { geometry, surveyed } from './paris.ts'

// The picture holds baked light, turf and the distance to the nearest front.
// Its corner lies at (-1950, -1650) and it covers 3900 by 3000 metres.
const streets = `
  vec3 plate=texture2D(plan,(vGround+vec2(1950.,1650.))/vec2(3900.,3000.)).rgb;
  float px=max(length(fwidth(vGround)),.001);
  float grain=noise2(vGround*1.7)*.5+noise2(vGround*.21)*.5;
  float patches=noise2(vGround*.045);
  float front=plate.b*20.;
  // Footways run about four metres deep before the fronts, then a kerb.
  // Open courts and squares farther out are gravel and beaten earth.
  float walk=1.-smoothstep(3.9-.5*px-.4,3.9+.5*px+.4,front);
  float kerb=clamp(1.-abs(front-4.)/(.25+px),0.,1.)*min(1.,.4/px);
  vec3 setts=vec3(.118,.113,.106)*(.72+.5*grain)*(.86+.28*patches);
  setts*=1.-.20*train(vGround.x/.19+.5*floor(vGround.y/.14),0.,.13,px/.19);
  vec3 pale=vec3(.285,.268,.238)*(.78+.4*grain);
  vec3 earth=mix(vec3(.255,.236,.200),vec3(.215,.205,.184),smoothstep(.2,.8,patches))*(.72+.5*grain);
  diffuseColor.rgb=mix(setts,pale,walk);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.325,.30),kerb*.7);
  diffuseColor.rgb=mix(diffuseColor.rgb,earth,smoothstep(.88,.99,plate.b));
  float tuft=noise2(vGround*.9)*.45+noise2(vGround*.17)*.35+noise2(vGround*4.1)*.2;
  vec3 grass=mix(vec3(.040,.062,.020),vec3(.100,.110,.042),tuft)*(.8+.4*patches);
  float lawn=smoothstep(.35,.62,plate.g+.12*(tuft-.5));
  diffuseColor.rgb=mix(diffuseColor.rgb,grass,lawn);
  diffuseColor.rgb*=mix(.34,1.12,plate.r);
`

// Every house of the surveyed city, its streets, and the quays that hold it
// above the river beyond the straight reach drawn in landscape.ts.
export function city(scene: T.Scene) {
  const plan = surveyed()
  if (!plan) return
  const material = houseMaterial()
  const add = (shape: T.BufferGeometry, finish: T.Material, name: string) => {
    const mesh = new T.Mesh(shape, finish)
    mesh.name = name
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  for (const part of plan.houses) {
    const mesh = add(geometry(part.shape), material, 'Paris houses')
    mesh.scale.setScalar(0.1)
    if (!part.mirrored) mesh.layers.set(closeCity)
  }
  add(geometry(plan.walls), material, 'Paris quays').scale.setScalar(0.1)
  const paving = new T.MeshStandardMaterial({
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
  })
  paving.customProgramCacheKey = () => 'paris-streets'
  paving.onBeforeCompile = (s) => {
    s.uniforms.plan = { value: plan.picture }
    s.vertexShader =
      'varying vec2 vGround;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGround=position.xz;')
    s.fragmentShader =
      'varying vec2 vGround; uniform sampler2D plan;\n' +
      pulseGLSL +
      s.fragmentShader
        .replace('#include <color_fragment>', streets)
        .replace('#include <opaque_fragment>', distantAir())
  }
  add(geometry(plan.ground), paving, 'Paris streets').position.y = 0.03
}
