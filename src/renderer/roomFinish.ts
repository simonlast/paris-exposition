import * as T from 'three'
import { scanGLSL } from './scans.ts'

// Plaster and pale stone inside a room. No weather reaches them, so they get no stains, no
// dirt and no worn edges: a wall keeps the arcs and small pits of the float and a slow
// change of tone, a floor the clouds of its stone. A46182S measures both: 1 % of the tone in patches a
// hand wide on the walls, about three times that on the floor.
export function roomFinish(material: T.Material, stone: T.Texture, wear: T.Texture) {
  const flecked = material.userData.room === 'stone'
  material.customProgramCacheKey = () => (flecked ? 'room-stone' : 'room-plaster')
  material.onBeforeCompile = (s) => {
    s.uniforms.stoneScans = { value: stone }
    s.uniforms.wear = { value: wear }
    s.vertexShader =
      'varying vec3 vWorld;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`,
      )
    s.fragmentShader =
      `uniform sampler2D stoneScans,wear; varying vec3 vWorld;
      ${scanGLSL}
      vec3 roomBump;
      float roomCloud(vec2 p){
        vec2 i=floor(p),f=fract(p); f*=f*(3.-2.*f);
        return mix(mix(scanDice(i).x,scanDice(i+vec2(1.,0.)).x,f.x),mix(scanDice(i+vec2(0.,1.)).x,scanDice(i+1.).x,f.x),f.y)-.5;
      }\n` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          {
            vec3 out_=normalize(vNormal)*mat3(viewMatrix),face=abs(out_),wx=dFdx(vWorld),wy=dFdy(vWorld);
            vec3 along=vec3(1.,0.,0.),across=vec3(0.,1.,0.);
            if(face.y>.72) across=vec3(0.,0.,1.);
            // Rooms stand at a slant to the axes, so a wall is measured along the nearest eighth
            // of a turn. A free angle would tear the scan on round mouldings.
            else { float turn=floor(atan(-out_.x,out_.z)*1.27324+.5)*.785398; along=vec3(cos(turn),0.,sin(turn)); }
            vec2 at=vec2(dot(vWorld,along),dot(vWorld,across)),dx=vec2(dot(wx,along),dot(wx,across)),dy=vec2(dot(wy,along),dot(wy,across));
            // The scan of stains strays by a twentieth only, hence the large shares below.
            float px=max(length(wx),length(wy)),slow=textureGrad(stoneScans,at*.31,dx*.31,dy*.31).a*2.-1.;
            ${
              flecked
                ? `// Clouds of a foot, a hand and a finger in the bed of the stone. The scans stray too
            // little for a floor that is seen at a low angle and near white.
            float across_=min(length(wx),length(wy));
            float cloud_=roomCloud(at*3.1)+roomCloud(at*11.+7.)*(1.-smoothstep(.02,.05,across_))
              +roomCloud(at*37.+3.)*(1.-smoothstep(.006,.016,across_));
            roomBump=vec3(0.);
            diffuseColor.rgb*=1.+.16*cloud_;`
                : `vec3 wall=floatedPlaster(wear,at,dx,dy,px);
            roomBump=(along*wall.x+across*wall.y)*.8;
            diffuseColor.rgb*=1.+.11*slow+.7*wall.z;`
            }
          }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          normal=normalize(normal+mat3(viewMatrix)*roomBump);`,
        )
  }
}
