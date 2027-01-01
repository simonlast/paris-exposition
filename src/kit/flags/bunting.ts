import * as T from 'three'
import { recording, type Kind } from './cloth.ts'

// What a flag is sewn from. Colours are dyed wool in daylight.
export type Design = {
  dyes: [number, number, number]
  // Where the second and third cloths begin, counted from the pole, or from the
  // top when they lie one above the other.
  cuts?: [number, number]
  across?: boolean
  // Drawn on the first cloth in the second dye: the cross of Denmark, the crescent
  // and star of Turkey, the small hammer, sickle and star of the Soviet Union, the sun of
  // Japan, or the upright cross of Greece.
  badge?: 'cross' | 'crescent' | 'sickle' | 'sun' | 'middle'
  // A badge from badges.webp, for cloth that hangs from a bar: which one, how far below
  // the bar it begins and how large its square is, in metres.
  seal?: [which: number, from: number, size: number]
}
export const designs = {
  france: { dyes: [0x26304f, 0xe4ddcc, 0x96392d], cuts: [1 / 3, 2 / 3] },
  belgium: { dyes: [0x1d1b1c, 0xc99a35, 0xa33e33], cuts: [1 / 3, 2 / 3] },
  spain: { dyes: [0xa53d32, 0xd0a23c, 0xa53d32], cuts: [0.25, 0.75], across: true },
  denmark: { dyes: [0xad3c37, 0xe9e4d6, 0xad3c37], badge: 'cross' },
  turkey: { dyes: [0xad4238, 0xe9e4d6, 0xad4238], badge: 'crescent' },
  japan: { dyes: [0xe6e0d2, 0x9a3a33, 0xe6e0d2], badge: 'sun' },
  austria: { dyes: [0xa53d35, 0xe4ddcc, 0xa53d35], cuts: [1 / 3, 2 / 3], across: true },
  greece: { dyes: [0x46618f, 0xe6e2d6, 0x46618f], badge: 'middle' },
  soviet: { dyes: [0x8c2b24, 0xd2a544, 0x8c2b24], badge: 'sickle' },
  poiret: { dyes: [0xad4437, 0xe9e4d6, 0xad4437], cuts: [1 / 3, 2 / 3], across: true },
  // The banners of Britain: A45534 and A45525. The badges come from engravings of
  // 1909, see research/banners.
  wales: { dyes: [0xe2dccb, 0, 0], seal: [0, 0.2, 0.96] },
  england: { dyes: [0x7a3227, 0, 0], seal: [1, 0.06, 1.16] },
  ireland: { dyes: [0x2f3759, 0, 0], seal: [2, 0.12, 1] },
  // One cloth from end to end.
  poland: { dyes: [0x74392c, 0, 0] },
  red: { dyes: [0x96352a, 0, 0] },
  rust: { dyes: [0x7d4735, 0, 0] },
  olive: { dyes: [0x857a55, 0, 0] },
  yellow: { dyes: [0xbca25a, 0, 0] },
  navy: { dyes: [0x3d466c, 0, 0] },
  pale: { dyes: [0xd0cfcc, 0, 0] },
} satisfies Record<string, Design>
export type DesignName = keyof typeof designs
// Set once the picture has come. Until then the cloths are plain.
export const badges = { value: new T.DataTexture(new Uint8Array(4), 1, 1) as T.Texture }
badges.value.needsUpdate = true
export const designNames = Object.keys(designs) as DesignName[]

// One finish for every flag of the fair: wool bunting, sewn in strips, thin
// enough that the sun shines through it. The points move in the vertex shader.
/**
 * `beats` has two numbers for each flag of the fair, the moment of its recording and its size. Flags of all kinds
 * share the one list, so that all that changes from picture to picture is the same for each draw and none has to be made anew.
 */
export function buntingMaterial(kind: Kind, beats: { value: Float32Array }) {
  const { moves, seen, rest } = recording(kind)
  const many = beats.value.length / 2
  const material = new T.MeshStandardMaterial({ roughness: 0.92, side: T.DoubleSide })
  const rows = designNames.map((k) => designs[k] as Design)
  const dyes = rows.flatMap((d) => d.dyes.map((c) => new T.Color(c)))
  const cuts = rows.map(({ cuts = [2, 3], across, badge, seal }) =>
    seal
      ? new T.Vector4(2 + seal[1], 2 + seal[2], 0, 4 + seal[0])
      : new T.Vector4(
          ...cuts,
          Number(!!across),
          badge === 'middle'
            ? -2
            : badge === 'sun'
              ? -1
              : 1 + ['cross', 'crescent', 'sickle'].indexOf(badge ?? ''),
        ),
  )
  material.userData.albedo = [0.3, 0.26, 0.25]
  material.onBeforeCompile = (shader) => {
    shader.uniforms.moves = { value: moves }
    shader.uniforms.seen = { value: seen }
    shader.uniforms.rest = { value: rest }
    shader.uniforms.net = { value: new T.Vector3(kind.nx, kind.ny, kind.count) }
    shader.uniforms.coarse = { value: new T.Vector3(...kind.lightSize) }
    shader.uniforms.dyes = { value: dyes }
    shader.uniforms.cuts = { value: cuts }
    shader.uniforms.badges = badges
    shader.uniforms.beats = beats
    shader.vertexShader =
      `uniform highp sampler3D moves, seen; uniform highp sampler2D rest;
      uniform vec3 net, coarse;
      uniform vec2 beats[${many}];
      attribute vec4 sewn;
      varying vec2 cloth; varying vec4 vSewn, vOpen;
      ivec4 moments; vec4 share;
      // Where a point of the cloth is now, on a smooth curve through four moments.
      vec3 spot(ivec2 p){
        p=clamp(p,ivec2(0),ivec2(net.xy));
        return texelFetch(rest,p,0).xyz
          +share.x*texelFetch(moves,ivec3(p,moments.x),0).xyz+share.y*texelFetch(moves,ivec3(p,moments.y),0).xyz
          +share.z*texelFetch(moves,ivec3(p,moments.z),0).xyz+share.w*texelFetch(moves,ivec3(p,moments.w),0).xyz;
      }\n` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `vec2 beat=beats[int(sewn.w)>>1];
          int last=int(net.z);
          ivec2 me=ivec2(uv*net.xy+.5);
          int now=int(beat.x); float f=beat.x-float(now);
          moments=ivec4((now+last-1)%last,now%last,(now+1)%last,(now+2)%last);
          share=.5*vec4(f*(f*(2.-f)-1.),f*f*(3.*f-5.)+2.,f*(f*(4.-3.*f)+1.),f*f*(f-1.));
          vec3 moved=spot(me);
          vec3 objectNormal=normalize(cross(spot(me+ivec2(1,0))-spot(me-ivec2(1,0)),spot(me+ivec2(0,1))-spot(me-ivec2(0,1)))+1e-9);
          cloth=uv; vSewn=vec4(sewn.xyz,float(int(sewn.w)&1));
          vec3 look=vec3((uv*(coarse.xy-1.)+.5)/coarse.xy,(beat.x*coarse.z/net.z+.5)/coarse.z);
          vOpen=textureLod(seen,look,0.);
          vOpen.xyz=3.*(vOpen.xyz-.5);
          // From the flag's own directions to the camera's.
          vOpen.xyz=normalMatrix*mat3(instanceMatrix)*vOpen.xyz/beat.y;`,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=moved;')
        // The kept sun map holds the mean shape. Look for the shade of buildings
        // and trees, a stride towards the sun and so clear of the flag itself.
        .replace(
          '#include <worldpos_vertex>',
          `vec4 worldPosition=vec4(position,1.);
          #ifdef USE_INSTANCING
            worldPosition=instanceMatrix*worldPosition;
          #endif
          worldPosition=modelMatrix*worldPosition;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
            mat4 sunMap=directionalShadowMatrix[0];
            worldPosition.xyz-=beat.y*2.5*normalize(vec3(sunMap[0][2],sunMap[1][2],sunMap[2][2]));
          #endif`,
        )
    shader.fragmentShader =
      `uniform sampler2D badges; uniform vec3 dyes[${dyes.length}]; uniform vec4 cuts[${cuts.length}];
      varying vec2 cloth; varying vec4 vSewn, vOpen;
      float layers, crumple;
      float strip(float d,float half_,float px){ return clamp((half_-abs(d))/max(px,1e-5)+.5,0.,1.)*min(1.,2.*half_/max(px,1e-5)); }
      float crescent(vec2 p,float r,float off,float inner){ return min(r-length(p),length(p-vec2(off,0.))-inner); }
      float star(vec2 p,float r){
        const vec2 k=vec2(.809017,-.587785), l=vec2(-.809017,-.587785);
        p.x=abs(p.x); p-=2.*max(dot(k,p),0.)*k; p-=2.*max(dot(l,p),0.)*l; p.x=abs(p.x); p.y-=r;
        vec2 side=.382*vec2(.587785,.809017)-vec2(0.,1.);
        float h=clamp(dot(p,side)/dot(side,side),0.,r);
        return -length(p-side*h)*sign(p.y*side.x-p.x*side.y);
      }
      float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float soft(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+vec2(1.,1.)),f.x),f.y); }\n` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `{
          int made=int(vSewn.x+.5);
          vec4 cut=cuts[made];
          vec2 size=vSewn.yz, at=cloth*size;
          vec2 px=fwidth(at)+1e-5;
          bool over=cut.z>.5;
          float along=over?1.-cloth.y:cloth.x, reach=over?size.y:size.x, blur=over?px.y:px.x;
          float a=clamp((along-cut.x)*reach/blur+.5,0.,1.), b=clamp((along-cut.y)*reach/blur+.5,0.,1.);
          vec3 dye=mix(mix(dyes[3*made],dyes[3*made+1],a),dyes[3*made+2],b);
          // The arms are a seventh of the hoist wide, and the first quarter square.
          if(cut.w>3.5){
            // The banners narrow to half towards the foot. Seen from the front, the
            // hoist runs from right to left.
            float square=cut.y-2.;
            vec2 to=vec2(.5-(cloth.y-.5)*size.y*(1.-.5*cloth.x)/square,1.-(at.x-cut.x+2.)/square);
            if(all(lessThan(abs(to-.5),vec2(.5)))){
              vec2 cell=vec2(1./3.,1.);
              vec4 mark=textureGrad(badges,(vec2(cut.w-4.,0.)+to)*cell,dFdx(at.yx)/square*cell,dFdy(at.yx)/square*cell);
              dye=mix(dye,mark.rgb,mark.a);
            }
          }else if(cut.w>1.5){
            float fine=max(px.x,px.y)/size.y;
            float sign;
            if(cut.w<2.5){
              vec2 to=at/size.y-.5;
              sign=max(crescent(to,.25,.0625,.2),star((to-vec2(.27,0.)).yx*vec2(1.,-1.),.125));
            }else{
              vec2 to=at/size.y-vec2(.3,.72);
              // Haft from the lower right to the head at the upper left.
              vec2 haft=vec2(to.x+to.y,to.y-to.x)*.7071;
              float hammer=max(min(.011-abs(haft.x),.1-abs(haft.y)),min(.036-abs(haft.x+.008),.017-abs(haft.y-.085)));
              float sickle=max(crescent(vec2(-to.x-to.y,to.x-to.y)*.7071,.1,.022,.088),min(.011-abs(to.x+to.y+.02)*.7071,.03-abs(to.y-to.x+.23)*.7071));
              sign=max(max(hammer,sickle),star(to-vec2(0.,.155),.04));
            }
            dye=mix(dye,dyes[3*made+1],clamp(sign/fine+.5,0.,1.));
          }else if(cut.w<-1.5){
            // Greece on land: arms a fifth of the hoist wide, crossed in the middle.
            vec2 to=at-.5*size;
            dye=mix(dye,dyes[3*made+1],max(strip(to.x,.1*size.y,px.x),strip(to.y,.1*size.y,px.y)));
          }else if(cut.w<-.5){
            float fine=max(px.x,px.y);
            dye=mix(dye,dyes[3*made+1],clamp((.3*size.y-length(at-.5*size))/fine+.5,0.,1.));
          }else if(cut.w>.5){
            float arm=size.y/14.;
            float bar=clamp((arm-abs(at.y-.5*size.y))/px.y+.5,0.,1.);
            float post=clamp((arm-abs(at.x-size.y/2.))/px.x+.5,0.,1.);
            dye=mix(dye,dyes[3*made+1],max(bar,post));
          }
          // Strips half a yard wide, felled together, and a folded hem all round.
          float edge=min(min(at.y,size.y-at.y),size.x-at.x);
          float hem=clamp((.026-edge)/max(px.x,px.y)+.5,0.,1.);
          float felled=max(strip((along-cut.x)*reach,.008,blur),strip((along-cut.y)*reach,.008,blur));
          float wide=size.y/max(1.,floor(size.y/.46+.5));
          float lane=(fract(at.y/wide+.5)-.5)*wide;
          felled=max(felled,strip(lane,.006,px.y)*step(.3,min(at.y,size.y-at.y)/wide));
          // Two rows of stitches show as fine dark lines.
          float stitch=max(strip(edge-.024,.0022,max(px.x,px.y)),strip(abs(lane)-.006,.0018,px.y)*step(.3,min(at.y,size.y-at.y)/wide));
          float tape=clamp((.045-at.x)/px.x+.5,0.,1.);
          layers=1.+hem+1.4*felled+2.*tape;
          dye=mix(dye,vec3(.66,.62,.52),tape*vSewn.w);
          // Uneven dye, and dust that gathers towards the free end.
          // Thin wool crumples: soft creases a hand apart that run with the flag, and
          // finer ones between them. They fade once they are narrower than a pixel.
          float step_=max(px.x,px.y);
          vec2 slack=at+.05*vec2(soft(at*3.1),soft(at*2.7+9.));
          crumple=.0075*soft(slack*vec2(3.1,11.))*clamp(1.6-step_/.03,0.,1.)
            +.0028*soft(slack*vec2(9.,31.)+4.)*clamp(1.6-step_/.011,0.,1.);
          float worn=soft(at*vec2(1.7,2.9)+vSewn.x*7.)*.6+soft(at*9.)*.4;
          dye*=.93+.14*worn;
          dye=mix(dye,vec3(dot(dye,vec3(.3,.5,.2)))*vec3(1.05,1.,.9),.05+.07*cloth.x);
          // The threads themselves, from close by. Beyond that they blend.
          float near=clamp(1.-max(px.x,px.y)/.0007,0.,1.);
          vec2 yarn=at/.0011;
          float check=.5+.5*sin(6.28318*yarn.x)*sin(6.28318*yarn.y);
          dye*=1.+near*(.34*check-.17);
          float slub=clamp(1.-max(px.x,px.y)/.006,0.,1.);
          dye*=1.+slub*.09*(soft(at*vec2(60.,900.))+soft(at*vec2(900.,60.))-1.);
          diffuseColor.rgb=dye*(1.-.12*min(layers-1.,1.5))*(1.-.35*stitch);
          }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          {
            vec3 right=dFdx(-vViewPosition), up=dFdy(-vViewPosition);
            vec3 r1=cross(up,normal), r2=cross(normal,right);
            float det=dot(right,r1);
            normal=normalize(abs(det)*normal-sign(det)*(dFdx(crumple)*r1+dFdy(crumple)*r2));
          }`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
          {
            // Thin wool lets a good part of the sun through, coloured twice over
            // by the dye. Hems and seams are double and stay dark.
            float past=pow(.42,layers-1.);
            float back=max(0.,-dot(normal,directLight.direction));
            vec3 tint=pow(max(diffuseColor.rgb,vec3(.001)),vec3(1.22));
            // Where other folds hang between this one and the sun, a third of
            // the light still comes through them.
            float clear=smoothstep(.12,.8,vOpen.w+dot(vOpen.xyz,directLight.direction));
            float sun=mix(.3,1.,clear);
            reflectedLight.directDiffuse*=.9*sun;
            reflectedLight.indirectDiffuse*=mix(.42,1.,smoothstep(.3,.85,vOpen.w));
            reflectedLight.directDiffuse+=sun*tint*directLight.color*back*past*.9*RECIPROCAL_PI;
            #if NUM_HEMI_LIGHTS > 0
              vec3 behind=getHemisphereLightIrradiance(hemisphereLights[0],-geometryNormal);
              // One layer against the sky glows. Where it hangs doubled, little comes through.
              reflectedLight.indirectDiffuse+=tint*behind*past*mix(.12,.5,smoothstep(.35,.8,vOpen.w))*RECIPROCAL_PI;
            #endif
          }
          #endif`,
        )
  }
  material.addEventListener('dispose', () => [moves, seen, rest].forEach((t) => t.dispose()))
  material.customProgramCacheKey = () => 'bunting-' + designNames.length + '-' + many
  return material
}
