import * as T from 'three'
import { waterLevel } from '../bridgeSurvey.ts'
import { pulseGLSL } from './haze.ts'

// Height of the wall's face in metres. The arris of each stone is a little worn.
const reliefGLSL = `
// The grain of the limestone from close by: x is its grain, y its pits and shell holes.
// Each size leaves before a pixel grows as wide as it.
vec2 stoneGrain(vec2 st, float px) {
  vec2 q=mod(st,53.);
  vec4 keep=1.-smoothstep(.25,.8,px*vec4(66.,71.,190.,430.));
  float mottle=noise2(q*23.), crumb=noise2(q*71.+5.);
  float g=.42*(mottle-.5)*keep.x+.5*(crumb-.5)*keep.y;
  if(keep.z>0.) g+=.42*(noise2(q*190.+9.)-.5)*keep.z+.36*(noise2(q*430.)-.5)*keep.w;
  return vec2(g,smoothstep(.73,.93,crumb*.62+mottle*.38+.12*noise2(q*7.))*keep.y);
}
// How far a course is pushed along: each breaks the joints of the one below.
float bond(float course) { return .5*mod(course,2.)+.36*hash1(course*3.1+7.); }
// Mortar still fills some of a joint.
float open(vec2 st) { return .25+.75*smoothstep(.3,.7,noise2(st*2.9+31.)); }
float relief(vec2 st, vec2 size, vec2 slit, float px) {
  float course=floor(st.y/size.y), slot=st.x/size.x+bond(course);
  vec2 off=abs(fract(vec2(slot,st.y/size.y)-.5*slit+.5)-.5)*size;
  float groove=(1.-smoothstep(.003,.012+px,min(off.x,off.y)))*min(1.,.012/px)*open(st);
  vec2 speck=px<.012 ? stoneGrain(st,px) : vec2(0.);
  // Dressed flat, as in A45420S and A48037S. Each block sits a little askew, sinks a little
  // and has lost some of its edge.
  vec2 id=vec2(floor(slot),course), at=(fract(vec2(slot,st.y/size.y))-.5)*size;
  vec2 askew=vec2(hash2(id+3.),hash2(id+17.))-.5;
  float edge=min(off.x,off.y), chip=noise2(st*9.);
  float worn=smoothstep(.0,.006+.07*chip*chip*chip,edge);
  return .012*dot(askew,at)+.004*worn+.0034*noise2(st*13.)+.0024*noise2(st*37.)*(1.-smoothstep(.006,.02,px))+.011*noise2(st*1.7)
    -.009*groove+.0032*speck.x-.0032*speck.y;
}
`

// Coursed limestone for the retaining walls of the Seine. Every face takes
// its bond from world metres, so separate slabs share one pattern. Damp and
// algae follow the river level; soot and lime run down from the coping.
export function quayStone() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.93 })
  mat.name = 'Quay masonry'
  mat.userData.bankShadow = true
  // What the shader leaves of the paint, for the light bake.
  mat.userData.shade = 0.73
  mat.customProgramCacheKey = () => 'quay-masonry'
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 vWall, vFaceWay;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `vWall=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        vFaceWay=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
        #include <project_vertex>`,
      )
    s.fragmentShader =
      'varying vec3 vWall, vFaceWay;\n' +
      pulseGLSL +
      reliefGLSL +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          bool flat_=abs(vFaceWay.y)>.6;
          float along=abs(vFaceWay.x)>.7 ? vWall.z : vWall.x;
          float px=max(length(fwidth(vWall)),.0008);
          vec2 st=flat_ ? vWall.xz : vec2(along,vWall.y);
          vec2 stx=dFdx(st), sty=dFdy(st);
          // A bluish instance colour asks for the pale, finely jointed courses of
          // the low quay under La Tamise (A45418).
          float dressed=step(.8,diffuseColor.b/max(.01,diffuseColor.r));
          vec2 size=flat_ ? vec2(1.35,.72) : mix(vec2(1.18,.46),vec2(1.02,.335),dressed);
          float course=floor(st.y/size.y);
          float shift=bond(course);
          float slot=st.x/size.x+shift;
          float which=hash2(vec2(floor(slot),course));
          float joint=max(train(st.y/size.y,0.,mix(.035,.028,dressed),px/size.y),train(slot,0.,mix(.014,.008,dressed),px/size.x));
          // One plain coping course over the dressed wall.
          joint*=mix(open(st),1.,max(dressed,smoothstep(.02,.1,px)))*(1.-dressed*(flat_ ? .6 : smoothstep(-6.5,-6.46,vWall.y)));
          float coarse=noise2(st*vec2(.33,.41)+3.), mid=noise2(st*2.3), fine=noise2(st*13.);
          vec3 lime=vec3(.375,.335,.262)*(.80+.34*which)*(.72+.36*coarse+.18*mid+.10*fine);
          lime=mix(lime,lime*vec3(1.035,.99,.93),smoothstep(.72,.95,hash2(vec2(course,floor(slot))+9.)));
          lime=mix(lime,vec3(.56,.535,.475)*(.93+.10*which)*(.80+.24*coarse+.12*mid+.08*fine),dressed);
          if(px<.012) {
            vec2 speck=stoneGrain(st,px);
            lime*=(1.+.62*speck.x)*(1.-.42*speck.y);
          }
          lime*=1.-mix(.42,.34,dressed)*joint;
          float gloss=0.;
          if(!flat_) {
            // Dark runs below the coping, thin pale lime below old joints.
            float run=noise2(vec2(along*1.35,vWall.y*.10))*.62+noise2(vec2(along*5.7,vWall.y*.22))*.38;
            float top=smoothstep(-6.,-.2,vWall.y);
            lime*=1.-mix(.46,.2,dressed)*smoothstep(.46,.80,run)*mix(.45,1.,top);
            lime=mix(lime,vec3(.50,.48,.42),.30*smoothstep(.80,.93,noise2(vec2(along*2.9+40.,vWall.y*.16))));
            // Splash line of the lower quay.
            lime*=1.-.26*(1.-smoothstep(-5.9,-5.0,vWall.y))*step(-5.95,vWall.y)*(1.-dressed);
          } else {
            lime*=.88+.2*mid;
          }
          float level=vWall.y-(${waterLevel.toFixed(1)});
          float ragged=level+.34*(mid-.5)+.22*(noise2(vec2(along*.7,3.))-.5);
          float wet=1.-smoothstep(.10,.42,ragged);
          float weed=(1.-smoothstep(.42,1.12,ragged))*(.55+.45*coarse);
          float tide=pulse(ragged,1.05,1.45,.25);
          lime=mix(lime,vec3(.060,.072,.034)*(.6+.8*mid),weed*mix(.86,.5,dressed));
          lime=mix(lime,lime*1.16,tide*.5);
          lime*=mix(1.,.45,wet);
          gloss=wet;
          diffuseColor.rgb=lime*mix(1.,dot(diffuseColor.rgb,vec3(.333))/.52,.35);`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.94,.30,gloss);')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          {
            // Pitched faces and open joints. The height is worked out one pixel over in
            // each direction: its screen derivatives come in blocks of two pixels and
            // broke every upright joint into steps.
            float seen=mix(1.,.28,dressed)*(1.-smoothstep(.03,.22,px));
            vec2 slit=mix(vec2(.014,.035),vec2(.008,.028),dressed);
            float h0=0., hx=0., hy=0.;
            if(seen>0.) {
              h0=relief(st,size,slit,px);
              hx=(relief(st+stx,size,slit,px)-h0)*seen;
              hy=(relief(st+sty,size,slit,px)-h0)*seen;
            }
            vec3 dpx=dFdx(-vViewPosition), dpy=dFdy(-vViewPosition);
            vec3 r1=cross(dpy,normal), r2=cross(normal,dpx);
            float area=dot(dpx,r1);
            vec3 grad=sign(area)*(hx*r1+hy*r2);
            normal=normalize(abs(area)*normal-grad*.55);
          }`,
        )
  }
  return mat
}
