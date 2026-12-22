import * as T from 'three'
import { cityShade, closeCity } from '../kit.ts'
import { tussockGLSL, tussocks } from '../bedding.ts'
import { concordeGLSL } from '../ground/layout.ts'
import { houseMaterial } from './houses.ts'
import { distantAir, pulseGLSL } from './haze.ts'
import { countryside } from './countryside.ts'
import { geometry, surveyed } from './paris.ts'

// The picture holds baked light and turf. A second one holds metres from the
// kerb line, positive on the carriageway, so the edge stays crisp up close.
// Its corner lies at (-1950, -1650) and it covers 3900 by 3000 metres.
const streets = `
  // Round the toy village the ground of the fair is drawn instead.
  if(vGround.x>-223.5&&vGround.x<-126.7&&vGround.y<158.5&&vGround.y+.1*vGround.x>81.8) discard;
  vec2 spot=(vGround+vec2(1950.,1650.))/vec2(3900.,3000.);
  vec2 plate=texture2D(plan,spot).rg;
  float road=texture2D(kerbs,spot).r*12.-6.;
  // Past the first picture a coarser one goes on to the edge of the survey.
  float beyond=step(.4995,max(abs(spot.x-.5),abs(spot.y-.5)));
  if(beyond>.5) {
    vec3 wide=texture2D(outskirts,vGround/6540.+.5).rgb;
    plate=vec2(min(1.,wide.r*2.3),wide.g);
    road=mix(-3.,3.,wide.b);
  }
  float place=concorde(vGround);
  road=max(road,place);
  plate.g*=1.-step(0.,place);
  float px=max(length(fwidth(vGround)),.001);
  // Turn each layer another way, or the square cells of the noise line up.
  vec2 askew=mat2(.82,.57,-.57,.82)*vGround, other=mat2(.36,.93,-.93,.36)*vGround;
  float grain=noise2(askew*1.7)*.35+noise2(other*.61)*.25+noise2(vGround.yx*.21+askew*.03)*.4;
  float patches=noise2(other*.045)*.65+noise2(askew*.019)*.35;
  // Footways run about four metres deep beside the carriageway.
  // Open courts and squares farther out are gravel and beaten earth.
  float walk=1.-smoothstep(-.5*px-.02,.5*px+.02,road);
  float kerb=clamp((.17+.5*px-abs(road+.15))/px,0.,1.)*min(1.,.34/px);
  // The gutter holds damp and dust.
  float gutter=smoothstep(-.02,.02+px,road)*(1.-smoothstep(.15,.6+px,road));
  vec3 setts=vec3(.128,.128,.127)*(.72+.5*grain)*(.86+.28*patches);
  setts*=1.-.20*train(vGround.x/.19+.5*floor(vGround.y/.14),0.,.13,px/.19);
  vec3 pale=vec3(.285,.268,.238)*(.78+.4*grain);
  vec3 earth=mix(vec3(.255,.236,.200),vec3(.215,.205,.184),smoothstep(.2,.8,patches))*(.72+.5*grain);
  setts*=mix(vec3(1.),vec3(1.95,1.86,1.68),smoothstep(0.,3.,place));
  setts*=1.-.3*gutter;
  // Wheels keep to lines beside the kerb.
  float line=road+.9*noise2(other*.07)+.25*grain;
  float worn=smoothstep(.9,1.6,road)*(1.-smoothstep(4.4,5.8,road))*smoothstep(.3,.65,noise2(vGround.yx*vec2(.021,.09)));
  setts*=1.-.22*worn*(.6*train(line/.97,.1,.38,px/.97)+.6*train(line/.41+.3*sin(line*2.),.2,.45,px/.41));
  diffuseColor.rgb=mix(setts,pale,walk);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.325,.30),kerb*.7);
  diffuseColor.rgb=mix(diffuseColor.rgb,earth,1.-smoothstep(-5.1,-4.5,road));
  float tuft=noise2(vGround*.9)*.45+noise2(vGround*.17)*.35+noise2(vGround*4.1)*.2;
  // The same grass as the gardens of the site, with thatch where blades stand.
  // Most of the city is street, so work it out only on lawns.
  soft=px;
  vec3 facing=normalize(vNormal);
  if(plate.g>.2) {
    vec4 sod=tussock(vGround);
    float away=length(vViewPosition), steep=smoothstep(.25,.8,abs(dot(facing,normalize(vViewPosition))));
    vec3 thatch=mix(vec3(.092,.113,.043),vec3(.112,.142,.052),sod.x)*shoots(vGround)*vec3(.72,.8,.68);
    vec3 crown=vec3(.147,.158,.07)*mix(.86,1.12,sod.x)*mix(1.,.6+.8*tuft,.6);
    vec3 grass=mix(thatch,crown,smoothstep(3.,mix(17.,24.,steep),away))*grassTone(sod,1.);
    float lawn=smoothstep(.56,.62,plate.g+.3*(sod.x-.5)+.1*(tuft-.5)+.34*(shoots(vGround)-.72));
    diffuseColor.rgb=mix(diffuseColor.rgb,muted(grass),lawn);
  }
  diffuseColor.rgb*=mix(.34,1.12,plate.r);
`

// Every house of the surveyed city, its streets, and the quays that hold it
// above the river beyond the straight reach drawn in landscape.ts.
export function city(scene: T.Scene) {
  const plan = surveyed()
  if (!plan) return
  const material = houseMaterial(plan.outskirts)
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
    mesh.userData.fromAir = part.court
    if (!part.mirrored) mesh.layers.set(closeCity)
    const shade = mesh.clone()
    shade.name = 'Shade of houses'
    shade.userData = { customFinish: true }
    shade.layers.set(cityShade)
    shade.castShadow = true
    shade.receiveShadow = false
    scene.add(shade)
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
    s.uniforms.tussocks = { value: tussocks() }
    s.uniforms.kerbs = { value: plan.kerbs }
    s.uniforms.outskirts = { value: plan.outskirts }
    s.vertexShader =
      'varying vec2 vGround;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGround=position.xz;')
    s.fragmentShader =
      'varying vec2 vGround; uniform sampler2D plan; uniform sampler2D kerbs, outskirts;\n' +
      concordeGLSL +
      '\nfloat soft;\n#define TUFT_LOD(s) max(0.,log2(soft*256./(s)))\n' +
      tussockGLSL +
      pulseGLSL +
      s.fragmentShader
        .replace('#include <color_fragment>', streets)
        .replace('#include <opaque_fragment>', distantAir())
  }
  add(geometry(plan.ground), paving, 'Paris streets').position.y = 0.03
  countryside(scene)
}
