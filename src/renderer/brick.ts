import type * as T from 'three'
import { scanGLSL } from './scans.ts'

// Brickwork drawn brick by brick, so that it holds at arm's length and closes to
// one uneven tone from afar. Each brick has its own colour from the kiln, its own
// grain and a slight tilt. The joints lie back in shade under the brick above.
// 'at' is metres along and up. 'soldier' stands the bricks on end.
export const brickGLSL = `
struct Brick{vec3 colour;vec2 tilt;float rough;};
Brick brickwork(sampler2D scans,vec2 at,vec2 dx,vec2 dy,float px,bool soldier){
  vec2 size=soldier?vec2(.0667,.3):vec2(.225,.0645);
  // No course runs along a ruler.
  at.y+=.0022*sin(at.x*2.1+floor(at.y/size.y)*1.7);
  float row=floor(at.y/size.y);
  float x=at.x/size.x+(soldier?0.:.5*mod(row,2.)+.10*(scanDice(vec2(row,7.)).x-.5));
  vec2 id=vec2(floor(x),row),in_=vec2(x-id.x,at.y/size.y-row);
  vec2 kiln=scanDice(id+vec2(31.,5.)),lie=scanDice(id+vec2(3.,57.))-.5;
  vec4 grain=textureGrad(scans,at*1.9+kiln*7.,dx*1.9,dy*1.9);
  float near_=1.-smoothstep(.003,.012,px);
  // A wall seen from the side blurs along its courses, never across them.
  vec2 wide=abs(dx)+abs(dy);
  // Distance to the nearest side in metres, crumbled a little by the grain.
  vec2 away=min(in_,1.-in_)*size;
  float half_=.0042+.0016*lie.x,crumb=.0035*(grain.g-.5)*near_;
  vec2 soft=max(vec2(.0009),.6*wide);
  vec2 cover=(1.-smoothstep(half_-soft,half_+soft,away+crumb))*min(vec2(1.),half_/(.5*soft));
  // Joints thinner than a pixel keep their share of it.
  cover=mix(cover,2.*half_/size,smoothstep(.35,.9,wide/size));
  float joint=max(cover.x*.8,cover.y);
  // Tan and grey brown, one in seven burnt darker, a few pale.
  float tone=.90+.20*kiln.x-.15*step(.92,kiln.y)+.10*step(kiln.y,.07);
  tone=mix(1.,tone,(1.-smoothstep(.4,1.2,wide.y/size.y))*(1.-smoothstep(.4,1.2,wide.x/size.x)));
  Brick b;
  b.colour=vec3(.400,.356,.288)*tone*mix(vec3(1.03,1.,.95),vec3(.98,1.,1.03),fract(kiln.x*7.3));
  b.colour*=1.+near_*(.55*(grain.g-.5)+.25*(grain.b-.5));
  // The upper lip of a joint keeps the light off it.
  float shade=mix(1.,.62,smoothstep(.5,.9,in_.y)*near_);
  b.colour=mix(b.colour,vec3(.62,.575,.50)*shade,joint);
  vec2 lip=(1.-smoothstep(half_,half_+.0045,away))*sign(in_-.5)*(1.-joint);
  b.tilt=near_*(lip*.55+lie*.05*(1.-joint));
  b.rough=.93-.10*kiln.x*(1.-joint);
  return b;
}`

// Whether a pixel shows one panel of an atlas: its corner, width and height,
// a hair wider so that no seam shows between two sheets.
export const inPanel = ([u, v, w, h]: number[], e = 0.0004) =>
  `(vMapUv.x>=${(u - e).toFixed(5)}&&vMapUv.x<=${(u + w + e).toFixed(5)}&&vMapUv.y>=${(v - e).toFixed(5)}&&vMapUv.y<=${(v + h + e).toFixed(5)})`

// Draw every part of a picture atlas for which `where` holds as brickwork.
export function brickMaterial(
  material: T.MeshStandardMaterial,
  scans: T.Texture,
  where: string,
  soldier: string,
  key: string,
) {
  material.customProgramCacheKey = () => 'brickwork ' + key
  material.onBeforeCompile = (s) => {
    s.uniforms.stoneScans = { value: scans }
    s.fragmentShader =
      'uniform sampler2D stoneScans;\n' +
      scanGLSL +
      brickGLSL +
      '\nBrick brick; bool bricked;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec3 brickOut=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
          vec3 brickAlong=normalize(vec3(brickOut.z,0.,-brickOut.x)+vec3(1e-5,0.,0.));
          bricked=abs(brickOut.y)<.5&&(${where});
          if(bricked){
            vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz,px_=dFdx(p),py_=dFdy(p);
            brick=brickwork(stoneScans,vec2(dot(p,brickAlong),p.y),vec2(dot(px_,brickAlong),px_.y),vec2(dot(py_,brickAlong),py_.y),max(length(px_),length(py_)),${soldier});
            // The slow stains of the wall: rain and dust, metres wide.
            float slow=texture2D(stoneScans,vec2(dot(p,brickAlong),p.y)*.13).a-.5;
            diffuseColor.rgb=brick.colour*(1.+.34*slow)*(1.-.22*exp(-max(p.y-.1,0.)*5.));
          }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nif(bricked) roughnessFactor=brick.rough;',
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          if(bricked) normal=normalize(normalize(vNormal)+mat3(viewMatrix)*(brickAlong*brick.tilt.x+vec3(0.,brick.tilt.y,0.)));`,
        )
  }
  return material
}
