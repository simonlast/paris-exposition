import { britishSide } from './britishSide.ts'
import { britishLantern } from './britishLantern.ts'
import * as T from 'three'
import type { Finishes } from './streetMaterials'
import { bridgeLights } from './bridgeLights'
import { flush } from './kit'
import { probe } from './renderer/profiling'
import { pylon } from './pylon'
import { quayHall } from './quayHall'
import { quay } from './quay'
import { street } from './street'
import { bridge } from './bridge'
import { architecture } from './architecture'
import { pomone } from './pomone'
import { pomoneGarden } from './pomoneGarden'
import { landscape } from './landscape'
const noise = `
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
 vec2 i=floor(p), u=fract(p); u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float fbm(vec2 p){
 float f=0.;
 float a=.57;
 for(int i=0;i<6;i++){f+=a*noise2(p);p=mat2(1.61,1.23,-1.23,1.61)*p+3.;a*=.49;}
 return f;
}`

// The offline sky integrator needs the same seeded construction order as a walk.
export function district(scene: T.Scene, finishes: Finishes, leaves: T.Texture) {
  probe?.begin('city')
  bridge(scene)
  const updateLamps = bridgeLights(scene)
  architecture()
  britishLantern(scene)
  britishSide(scene)
  pomoneGarden(scene, leaves, finishes.stucco)
  pomone(scene, finishes, leaves)
  const advanceTrees = landscape(scene, leaves, finishes.bank)
  quayHall(scene)
  flush(scene, finishes.bank)
  // Fine mineral grain breaks up large uninterrupted stone and paving surfaces.
  const processed = new Set<T.Material>([finishes.bank])
  scene.traverse((obj) => {
    if (!(obj instanceof T.InstancedMesh) || obj.userData.customFinish || processed.has(obj.material))
      return
    processed.add(obj.material)
    obj.material.color.setScalar(0.73)
    obj.material.onBeforeCompile = (s: { vertexShader: string; fragmentShader: string }) => {
      s.vertexShader =
        'varying vec3 vWorld;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
    vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`,
        )
      s.fragmentShader =
        'varying vec3 vWorld;\n' +
        noise +
        '\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec2 pt=vWorld.xz+vWorld.y*vec2(.723,1.);
    vec2 uv=pt/vec2(1.25,.72);
    vec2 edge=abs(fract(uv+.5)-.5)/max(fwidth(uv),vec2(.0001));
    float seam=(1.-min(min(edge.x,edge.y),1.))*max(0.,1.-length(fwidth(uv))*5.);
    float grit=noise2(pt*59.);
    float patina=noise2(pt*.78)*.08+noise2(pt*11.)*.09;
    float distanceFade=1.-smoothstep(18.,65.,length(vViewPosition));
    float groundAO=smoothstep(0.,.8,vWorld.y);
    float shade=mix(.73,1.,groundAO);
    if(vWorld.y>.07)diffuseColor.rgb*=shade;
    diffuseColor.rgb*=1.+distanceFade*(patina-.085+(grit-.5)*.11);
    diffuseColor.rgb*=1.-(vWorld.y<.08?.135*seam:0.);`,
        )
    }
  })
  probe?.end()
  probe?.begin('street')
  pylon(scene, finishes.stucco)
  quay(scene, finishes.stucco)
  const reflectStreet = street(scene, finishes)
  probe?.end()

  return { updateLamps, advanceTrees, reflectStreet }
}
