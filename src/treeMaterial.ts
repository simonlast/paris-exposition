import * as T from 'three'

// Bark of the grown trees, and the way each of them bends.
//
// leaf: sky access, order, swing, tone.
const plantVertex = `
attribute vec4 leaf;
varying vec4 vLeaf;
uniform float summerTime;
`
// Four grown trees stand for a thousand. Each site bends its trunk, throws its
// boughs further to some sides, and lets the skirt hang lower on others.
// `habit` is a number above 0 for each tree, or 0 to keep the form as grown.
export const treeHabit = `
attribute float habit;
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
const plantBegin = `
  vec3 transformed=bent(position);
  // A crown set on a stem of its own has no roots: its foot closes inside the stem.
  if(instanceMatrix[3].y>1.) transformed.xz*=smoothstep(.3,.75,position.y);
  vLeaf=leaf;
  mat3 place=mat3(instanceMatrix);
  vec3 stretch=vec3(dot(place[0],place[0]),dot(place[1],place[1]),dot(place[2],place[2]));
  // Metres above the ground.
  vLeaf.y=position.y*sqrt(stretch.y);
  if(summerTime>0. && vLeaf.z>0.){
    vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
    float phase=dot(world.xz,vec2(.16,-.07))+.74*summerTime;
    float gust=.16+.84*smoothstep(.35,1.45,sin(phase)+.52*sin(phase*1.43+world.z*.08));
    float start=smoothstep(0.,.7,summerTime);
    vec3 drift=start*vLeaf.z*gust*vec3(-.93,.05,.36)*.03;
    transformed+=(drift*place)/stretch;
  }
`
export function barkMaterial(map: T.Texture, slope: T.Texture, clock: { value: number }) {
  const material = new T.MeshStandardMaterial({ map, normalMap: slope, roughness: 1 })
  material.normalScale.setScalar(2.2)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.summerTime = clock
    shader.vertexShader =
      plantVertex + treeHabit + shader.vertexShader.replace('#include <begin_vertex>', plantBegin)
    shader.fragmentShader =
      'varying vec4 vLeaf;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        // Two offset patches hide the repeat on a tall bole.
        float patchwork=smoothstep(-.5,.5,sin(vMapUv.y*2.3+sin(vMapUv.x*6.283)*.8));
        vec2 other=vMapUv+vec2(.43,.27);
        diffuseColor.rgb*=mix(texture2D(map,vMapUv).rgb,texture2D(map,other).rgb,patchwork);
        // Plain young bark on the small branches.
        // Grey the scan towards the lichened bark of a street tree.
        float barkTone=dot(diffuseColor.rgb,vec3(.3,.6,.1));
        diffuseColor.rgb=mix(diffuseColor.rgb,barkTone*vec3(1.05,1.,.88),.4);
        // In June the trunks are dark, darkest in the furrows (A46137S).
        diffuseColor.rgb*=.5+.5*smoothstep(.04,.42,barkTone);
        // Limbs keep a smoother, paler and greyer skin than the old trunk.
        float aged=smoothstep(.9,1.,vLeaf.w);
        diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.16,.15,.128)*(.7+.9*barkTone),.4),diffuseColor.rgb,aged);
        // Rain splashes soil up the foot, higher in the furrows, and moss
        // keeps to it. The bark darkens into the ground it stands in.
        float splash=1.-smoothstep(.02,.95,vLeaf.y+1.6*(barkTone-.35)+.12*sin(vMapUv.x*18.8+2.*sin(vMapUv.x*6.283)));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.4,.385,.31),splash*splash);
        diffuseColor.rgb=mix(vec3(.1,.088,.068)*(.6+1.1*barkTone),diffuseColor.rgb,smoothstep(.3,.9,vLeaf.w));`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec3 barkScan=mix(texture2D(normalMap,vNormalMapUv).rgb,texture2D(normalMap,vNormalMapUv+vec2(.43,.27)).rgb,patchwork);
        vec2 barkSlope=(barkScan.xy*2.-1.)*normalScale*mix(.6,1.,aged);
        normal=normalize(tbn*vec3(barkSlope,1.));
        roughnessFactor=clamp(barkScan.b,.55,1.);`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
        #include <lights_fragment_end>
        float open=mix(.14,1.,smoothstep(.05,.9,vLeaf.x));
        reflectedLight.indirectDiffuse*=open*mix(1.,.7,splash);
        reflectedLight.indirectSpecular*=open*.6;`,
        )
  }
  material.customProgramCacheKey = () => 'plant-bark'
  return material
}
