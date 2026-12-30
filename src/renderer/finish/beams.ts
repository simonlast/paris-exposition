import * as T from 'three'
import type { SunMap } from './index.ts'
import type { FinishLook } from './look.ts'
import { lightTarget, pointGLSL, sheet, sunMapGLSL } from './sheet.ts'

const steps = 24
// Beams of sun in the air: on its way from the eye each dot asks the sun's shadow map how much of the air before it
// lies in the sun. Drawn with a quarter of the dots each way. Its smaller copies tell how much sun is all around,
// as air that is lit everywhere shows no beams and would only lay milk over the picture (grade.ts).
export function beams(shared: Record<string, T.IUniform>, own: Record<string, T.IUniform>, sun: SunMap) {
  const target = lightTarget({ generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
  const reach = { value: 0 }
  const march = sheet(
    {
      zBuffer: shared.zBuffer,
      ray: shared.ray,
      depth: shared.depth,
      turned: shared.turned,
      eye: shared.eye,
      sunMap: sun.map,
      sunMatrix: sun.matrix,
      towards: sun.direction,
      reach,
    },
    `uniform mat3 turned;uniform vec3 eye,towards;uniform float reach;
    ${pointGLSL}
    ${sunMapGLSL(sun.band)}
    void main(){
      vec3 look=vec3(ray.xy*st+ray.zw,-1.);
      float far=min(reach,metresTo(st)*length(look));
      vec3 way=normalize(turned*look);
      // Neighbours begin at other places of a step, sixteen in turn, and are smoothed together later.
      float start=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float lit=0.,before=0.;
      for(int i=0;i<${steps};i++){
        // Closer together near the eye, where a beam is wide.
        float part=(float(i)+1.)/${steps}.,to=far*part*part;
        lit+=(to-before)*sunAt(eye+way*mix(before,to,start));
        before=to;
      }
      // A wall close by has little air before it.
      gl_FragColor=vec4(vec3(lit/reach*throwsOn(dot(way,towards))),1.);
    }`,
  )
  return (renderer: T.WebGLRenderer, _: T.Camera, look: FinishLook) => {
    const { width, height } = (shared.steady.value as T.Texture).image as T.WebGLRenderTarget
    target.setSize(Math.ceil(width / 4), Math.ceil(height / 4))
    reach.value = look.beamsReach
    march(renderer, target)
    own.finBeams.value = target.texture
  }
}
