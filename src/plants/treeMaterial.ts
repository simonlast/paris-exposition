import * as T from 'three'
import { crownGrowth, growthGLSL } from './neighbours.ts'

// Bark of the grown trees, and the way each of them bends.
//
// leaf: sky access, root of the radius in metres, swing, tone.
const plantVertex = `
attribute vec4 leaf;
varying vec4 vLeaf;
varying vec4 vBark;
uniform float summerTime;
`
// Four grown trees stand for a thousand. Each site bends its trunk, throws its
// boughs further to some sides, and lets the skirt hang lower on others.
// `stand` holds its habit, a number above 0 for each tree or 0 to keep the form as grown, then
// the block that says what its neighbours leave of it (blockWithShare), and how wide its form is.
export const treeHabit = `
attribute vec3 stand;
#define habit stand.x
vec3 bent(vec3 p){
  if(habit<=0.) return p;
  vec4 a=6.283*fract(habit*vec4(7.13,13.71,29.3,53.9));
  float up=smoothstep(1.5,6.,p.y), r=length(p.xz);
  vec2 out2=p.xz/max(r,.001);
  // Harmonics of the bearing without a trigonometric call for each.
  vec2 two=vec2(out2.x*out2.x-out2.y*out2.y,2.*out2.x*out2.y);
  vec2 three=vec2(two.x*out2.x-two.y*out2.y,two.x*out2.y+two.y*out2.x);
  float lobe=-.06+.15*dot(two,vec2(cos(a.x+.35*p.y),sin(a.x+.35*p.y)))+.11*dot(three,vec2(cos(a.y-.5*p.y),sin(a.y-.5*p.y)));
  float reach=smoothstep(.3,2.6,r);
  vec3 q=p;
  q.xz+=p.xz*lobe*reach+up*.4*vec2(sin(.5*p.y+a.z),sin(.43*p.y+a.w));
  q.y+=smoothstep(.8,4.5,r)*(.6*dot(out2,vec2(cos(a.z),sin(a.z)))+.4*dot(two,vec2(cos(a.w),sin(a.w))));
  return q;
}
`
// A slender tree is a grown one with its sides drawn in, but its wood is as round
// as any and little thinner. Undo the scale across each limb.
// Twigs go where their leaves do (neighbours.ts), each drawn in to its own middle. That is known to
// a hair only, and a hair flickers. So what is wholly gone moves behind the end of the view, too.
export const roundWood = `
${growthGLSL}
vec3 girths(){ return vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); }
float gone=0.;
vec3 rounded(vec3 p,float root){
  vec3 g=girths();
  // The stubs on a twig are of no width of their own, and go when it goes.
  float thick=root*root, left=woodGrowth(thick,p,stand.y,stand.z);
  gone=step(left,0.);
  if(habit>0. && thick>.05){
    // A bole is no lathe work (A45406S, A46192S). It leans one way and back, is flat or fluted here and
    // there, and swells where a bough was sawn off long ago. Two such knees to a tree, each its own.
    vec4 a=6.283*fract(habit*vec4(19.7,83.1,37.9,61.3));
    float one=atan(normal.z,normal.x), up=p.y*g.y;
    float sway=.13*cos(one-a.x-1.1*up)+.05*cos(2.*one-a.y+.8*up)+.035*cos(3.*one-a.z+.3*up)+.04*sin(2.3*up+a.w);
    float knee=pow(max(0.,cos(one-a.z)),6.)*exp(-14.*pow(up-1.5-.22*a.x,2.))+pow(max(0.,cos(one-a.w)),6.)*exp(-20.*pow(up-2.4-.2*a.y,2.));
    left*=1.+smoothstep(.05,.16,thick)*smoothstep(0.,.5,up)*(sway+.2*knee);
  }
  return p+normal*thick*(left*sqrt(g.x*sqrt(g.x*g.y))/g-1.);
}
`
// Leaves throw shadows on each other that are finer than the shadow map. Along
// a ray of the sun the same flecks fall on every leaf. 'open' is the chance of
// sun, and leaves too small for flecks take the mean.
export const dapple = `
// Four corners at once, and no sines, which are slow.
vec4 four(vec4 n){ n=fract(n*.1031); n*=n+33.33; n*=n+n; return fract(n); }
float flecks(vec2 p){
  vec2 i=mod(floor(p),997.), f=fract(p); f*=f*(3.-2.*f);
  vec4 c=four(i.x+57.*i.y+vec4(0.,1.,57.,58.));
  c.xy=mix(c.xy,c.zw,f.y); return mix(c.x,c.y,f.x);
}
// wide is the ground under one pixel, taken outside any branch.
float dapple(vec3 view, vec3 sun, float open, float wide){
  if(wide>.04) return .53;
  vec3 at=cameraPosition-view*mat3(viewMatrix), ray=sun*mat3(viewMatrix);
  vec3 u=normalize(cross(ray,vec3(.31,.2,.93))), v=cross(ray,u);
  vec2 q=vec2(dot(at,u),dot(at,v));
  float limit=mix(.66,.3,open);
  float d=.68*flecks(13.*q)+.32*flecks(31.*q+7.);
  // Shade from a leaf close by is crisp, from one far above it is soft.
  float soft=mix(.03,.12,flecks(3.*q+40.))+6.*wide;
  float lit=smoothstep(limit-soft,limit+soft,d);
  return mix(lit,.53,smoothstep(.012,.04,wide));
}
`
const plantBegin = `
  vec3 transformed=bent(rounded(position,leaf.y));
  // A crown set on a stem of its own has no roots: its foot closes inside the stem, whose
  // top is as wide as this bole (src/outer/oldTree.ts).
  float raised=instanceMatrix[3].y>1.?instanceMatrix[3].y:0.;
  if(raised>0.) transformed.xz*=smoothstep(.08,.26,position.y*length(instanceMatrix[1].xyz));
  vLeaf=leaf;
  vLeaf.x=letThrough(vLeaf.x,stand.y);
  // Its own place on the tree, and which tree.
  vBark=vec4(position+habit*vec3(37.,0.,23.),habit);
  mat3 place=mat3(instanceMatrix);
  vec3 stretch=vec3(dot(place[0],place[0]),dot(place[1],place[1]),dot(place[2],place[2]));
  // Metres above the ground.
  vLeaf.y=position.y*sqrt(stretch.y)+raised;
  if(summerTime>0. && vLeaf.z>0.){
    vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
    float phase=dot(world.xz,vec2(-.16,.07))+.74*summerTime;
    float gust=.16+.84*smoothstep(.35,1.45,sin(phase)+.52*sin(phase*1.43+world.z*.08));
    float start=smoothstep(0.,.7,summerTime);
    vec3 drift=start*vLeaf.z*gust*vec3(.93,.05,-.36)*.012;
    transformed+=(drift*place)/stretch;
  }
`
export function barkMaterial(map: T.Texture, slope: T.Texture, clock: { value: number }) {
  const material = new T.MeshStandardMaterial({ map, normalMap: slope, roughness: 1 })
  material.normalScale.setScalar(2.2)
  // Close up too, the sun on a trunk is what was stored (src/renderer/shadow.ts).
  material.onBeforeCompile = (shader) => {
    shader.uniforms.summerTime = clock
    shader.uniforms.crownGrowth = crownGrowth
    shader.vertexShader =
      plantVertex +
      treeHabit +
      shader.vertexShader
        .replace('void main() {', roundWood + 'void main() {')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=leaf.y>0.?normal*girths():normal;')
        .replace('#include <begin_vertex>', plantBegin)
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nif(gone>0.) gl_Position.z=2.*gl_Position.w;',
        )
    shader.fragmentShader =
      `varying vec4 vLeaf; varying vec4 vBark;
      vec4 four(vec4 n){ n=fract(n*.1031); n*=n+33.33; n*=n+n; return fract(n); }
      float lumps(vec3 p){
        vec3 i=floor(p), f=p-i; f*=f*(3.-2.*f);
        vec4 n=i.x+57.*i.y+113.*i.z+vec4(0.,1.,57.,58.);
        vec4 a=mix(four(n),four(n+113.),f.z);
        a.xy=mix(a.xy,a.zw,f.y); return mix(a.x,a.y,f.x);
      }\n` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        // Two offset patches hide the repeat on a tall bole.
        float patchwork=smoothstep(-.5,.5,sin(vMapUv.y*2.3+sin(vMapUv.x*6.283)*.8));
        // No two trees show the same stretch of it.
        vec2 shift=fract(vBark.w*vec2(17.3,43.7));
        vec2 other=vMapUv+shift+vec2(.43,.27);
        diffuseColor.rgb*=mix(texture2D(map,vMapUv+shift).rgb,texture2D(map,other).rgb,patchwork);
        // Plain young bark on the small branches.
        // Grey the scan: trunks are neutral grey in every plate, never brown (A45406S, A48012, A46192S).
        float barkTone=dot(diffuseColor.rgb,vec3(.3,.6,.1));
        diffuseColor.rgb=mix(diffuseColor.rgb,barkTone*vec3(1.03,1.,.93),.8);
        // In June the trunks are dark, darkest in the furrows (A46137S).
        diffuseColor.rgb*=.75+.25*smoothstep(.04,.42,barkTone);
        // Limbs keep a smoother, paler and greyer skin than the old trunk.
        float aged=smoothstep(.9,1.,vLeaf.w);
        diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.155,.15,.138)*(.7+.9*barkTone),.4),diffuseColor.rgb,aged);
        // Old bark lifts in long plates, each weathered in its own way. Pale
        // lichen spots the ridges, and green algae the side away from the sun.
        // Each of these noises is left out where it could not be seen.
        float grainy=length(fwidth(vBark.xyz));
        float plates=grainy<.08?lumps(vBark.xyz*vec3(9.,2.6,9.)+vBark.yzx*vec3(1.9,1.1,1.7)):.5;
        plates=mix(plates,.5,smoothstep(.03,.08,grainy));
        diffuseColor.rgb*=mix(1.,mix(.62,1.42,smoothstep(.25,.75,plates)),.35+.65*aged);
        float coat=lumps(vBark.xyz*1.7+9.)+.35*(vBark.w-.5);
        float spots=grainy<.03?lumps(vBark.xyz*vec3(21.,17.,21.)):.5;
        spots=mix(spots,.5,smoothstep(.012,.03,grainy));
        float lichen=smoothstep(.62,.72,.55*coat+.45*spots+.12*(barkTone-.3))*smoothstep(.4,1.6,vLeaf.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.285,.22)*(.6+barkTone),.45*lichen);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.92,1.05,.74),.7*smoothstep(.45,.75,coat)*(1.-smoothstep(1.,4.,vLeaf.y)));
        diffuseColor.rgb*=mix(vec3(.84,.86,.9),vec3(1.12,1.08,1.01),fract(vBark.w*7.7));
        // Rain splashes soil up the foot, higher in the furrows, and moss
        // keeps to it. The bark darkens into the ground it stands in.
        float splash=1.-smoothstep(.02,.95,vLeaf.y+1.6*(barkTone-.35)+.12*sin(vMapUv.x*18.8+2.*sin(vMapUv.x*6.283)));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.4,.385,.31),splash*splash);
        diffuseColor.rgb=mix(vec3(.1,.088,.068)*(.6+1.1*barkTone),diffuseColor.rgb,smoothstep(.3,.9,vLeaf.w));
        // The last finger's breadths are dusted with earth, thinning upwards: a firm
        // edge stood round the great chestnut like a rim (A47139).
        if(vLeaf.y<.4){
          float torn=.03+.07*lumps(vBark.xyz*vec3(9.,3.,9.)+5.)+.05*(lumps(vBark.xyz*vec3(38.,30.,38.))-.5)-.05*barkTone;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.165,.13)*(.5+1.2*barkTone),.65*(1.-smoothstep(torn-.07,torn+.24,vLeaf.y)));
        }
        // Every plate shows the trunks near black beside the stone (A45403, A48000).
        diffuseColor.rgb*=.37;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec3 barkScan=mix(texture2D(normalMap,vNormalMapUv+shift).rgb,texture2D(normalMap,vNormalMapUv+shift+vec2(.43,.27)).rgb,patchwork);
        vec2 barkSlope=(barkScan.xy*2.-1.)*normalScale*mix(.6,1.,aged);
        normal=normalize(tbn*vec3(barkSlope,1.));
        roughnessFactor=clamp(barkScan.b,.55,1.);`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
        #include <lights_fragment_end>
        // The traced light already knows the crown overhead, so only the crease is dimmed here.
        float open=mix(.45,1.,smoothstep(.05,.6,vLeaf.x));
        reflectedLight.indirectDiffuse*=open*mix(1.,.7,splash);
        #ifdef BOUNCE
          // As for the leaves: the shade of a photograph is filled up for its stone.
          reflectedLight.indirectDiffuse*=mix(1.,.2,smoothstep(4.6,5.7,indirectScale.x));
        #endif
        reflectedLight.indirectSpecular*=open*.6;`,
        )
  }
  material.customProgramCacheKey = () => 'plant-bark'
  return material
}
