import * as T from 'three'

// Shared by street trees, hedges and beds. Leaves are thin, waxy and
// translucent, and light has to find its way through the plant.
//
// attributes: normal (card), pivot (root of the shoot), leaf (sky access,
// crossfade order, swing, tone). Instanced: span (crossfade window, only
// with FADE).
export const plantVertex = `
attribute vec4 leaf;
varying vec4 vLeaf;
uniform float summerTime;
#ifdef FADE
  attribute vec2 span;
#endif
#ifdef BLADE
  attribute vec3 pivot;
  uniform vec3 solarDirection;
  uniform vec4 crown;
  varying vec3 vCrown;
  varying float vDepth;
  varying float vTree;
#endif
`
const plantBegin = `
  #ifdef SPRAY
    vec3 transformed=(vec4(position,1.)*shootFrame).xyz;
    vec3 bud=vec3(shootFrame[0].w,shootFrame[1].w,shootFrame[2].w);
    vLeaf=vec4(leaf.x*shootTone.x,shootTone.y,leaf.z,shootTone.z);
  #else
    vec3 transformed=position;
    vLeaf=leaf;
    #ifdef BLADE
      vec3 bud=pivot;
    #endif
  #endif
  mat3 place=mat3(instanceMatrix);
  vec3 stretch=vec3(dot(place[0],place[0]),dot(place[1],place[1]),dot(place[2],place[2]));
  #ifdef BLADE
    #ifdef FADE
      // Shoots of one level shrink into their buds as those of the next
      // open. No screen pattern, and the silhouette never jumps.
      float present=smoothstep(span.x-.09,span.x,vLeaf.y)*(1.-smoothstep(span.y,span.y+.09,vLeaf.y));
      transformed=bud+(transformed-bud)*present;
    #endif
    #ifdef NEAR
      // Blades sink into the turf before they become too small to see.
      transformed*=1.-smoothstep(.55*NEAR,NEAR,distance(cameraPosition,instanceMatrix[3].xyz)*(.8+.4*fract(instanceMatrix[3].x*7.1)));
    #endif
    vec3 fromCentre=transformed-vec3(0.,crown.x-.3*crown.y,0.);
    vCrown=normalize(normalMatrix*(place*(fromCentre/stretch)));
    // Leaf area between here and the sun, for an ellipsoidal crown.
    vec3 radii=crown.yzy;
    vec3 ray=normalize((solarDirection*place)/stretch);
    vec3 q=(transformed-vec3(0.,crown.x,0.))/radii, d=ray/radii;
    float A=dot(d,d),B=dot(q,d),C=dot(q,q)-1.;
    vDepth=max(0.,(-B+sqrt(max(0.,B*B-A*C)))/A);
    vTree=fract(dot(instanceMatrix[3].xz,vec2(.3183,.1171)));
  #endif
  if(summerTime>0. && vLeaf.z>0.){
    vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
    float phase=dot(world.xz,vec2(.16,-.07))+.74*summerTime;
    float gust=.16+.84*smoothstep(.35,1.45,sin(phase)+.52*sin(phase*1.43+world.z*.08));
    float start=smoothstep(0.,.7,summerTime);
    #ifdef BLADE
      float own=6.283*vLeaf.y+world.y;
      vec3 drift=start*vLeaf.z*gust*(vec3(-.93,.12,.36)*(.03+.014*sin(phase*2.7+own))
        +.006*vec3(sin(5.1*summerTime+own*3.),cos(4.3*summerTime+own*5.),sin(4.7*summerTime+own*4.)));
    #else
      vec3 drift=start*vLeaf.z*gust*vec3(-.93,.05,.36)*.03;
    #endif
    transformed+=(drift*place)/stretch;
  }
`
// One spray stands for every shoot of a tree. The matrix of the tree advances
// once in SPRAY instances.
const sprayNormal = `
  int shoot=gl_InstanceID%SPRAY;
  mat3x4 shootFrame=mat3x4(texelFetch(shoots,ivec2(0,shoot),0),texelFetch(shoots,ivec2(1,shoot),0),texelFetch(shoots,ivec2(2,shoot),0));
  vec4 shootTone=texelFetch(shoots,ivec2(3,shoot),0);
  vec3 objectNormal=normalize(vec4(normal,0.)*shootFrame);
`
const plantMap = `
  vec4 sprig=texture2D(map,vMapUv);
  // Mips erode small leaves. Restore their coverage, then keep a
  // one-pixel edge for the multisample mask.
  vec2 texel=vMapUv*vec2(textureSize(map,0));
  float footprint=max(dot(dFdx(texel),dFdx(texel)),dot(dFdy(texel),dFdy(texel)));
  float level=max(0.,.5*log2(max(1e-8,footprint)));
  float cover=sprig.a*(1.+.19*level);
  #ifdef BLOOM
    // Petals are photographed white. Tint them and leave the foliage.
    float petal=smoothstep(.12,.3,min(sprig.r,min(sprig.g,sprig.b)));
    diffuseColor.rgb*=sprig.rgb*mix(vec3(1.),vColor.rgb,petal);
  #else
    diffuseColor.rgb*=sprig.rgb;
  #endif
  // Shoots differ in age and trees in vigour.
  float age=vLeaf.w-.5+.6*(vTree-.5);
  diffuseColor.rgb*=vec3(1.+.3*age,1.+.2*age,1.-.05*age)*(1.+.14*sin(vTree*41.));
  float sheet=abs(dot(normalize(vNormal),normalize(vViewPosition)));
  cover*=smoothstep(.04,.26,sheet);
  float edge=clamp((cover-.45)/max(fwidth(cover),.02)+.5,0.,1.);
  if(edge<=.02) discard;
  diffuseColor.a=edge;
`
const plantNormal = `
  vec3 scan=texture2D(normalMap,vNormalMapUv).rgb;
  vec3 cardNormal=normal;
  // Three flips a double-sided normal towards the eye. The photograph
  // was taken from the front, so its slopes mirror on the back.
  vec2 bladeSlope=(scan.xy*2.-1.)*1.05;
  float fine=1./(1.+.35*level);
  normal=normalize(tbn[0]*bladeSlope.x*fine+tbn[1]*bladeSlope.y*fine+normal);
  float shelter=scan.b;
  vec3 crownNormal=normalize(vCrown);
  // A mass of small blades reflects like the surface of the crown.
  normal=normalize(mix(normal,crownNormal,CROWN));
`
const plantLight = `
  #include <lights_fragment_end>
  float access=vLeaf.x;
  float inside=mix(.62,1.,shelter);
  #if NUM_DIR_LIGHTS > 0
    // Beer-Lambert through the remaining crown. The map already contains
    // the shadow of the larger boughs, so use a modest extinction.
    float beam=mix(.045,1.,exp(-EXTINCTION*max(0.,vDepth-.35)));
    vec3 sunlight=directLight.color*beam;
    float facing=dot(normal,directLight.direction);
    float front=max(0.,facing), behind=max(0.,-facing);
    float glow=pow(max(0.,-dot(geometryViewDir,directLight.direction)),3.);
    // Chlorophyll passes yellow-green. Transmittance is close to
    // reflectance, with a forward lobe that lights leaves against the sun.
    vec3 passing=diffuseColor.rgb*vec3(1.28,1.36,.5);
    #ifdef BLOOM
      passing=mix(passing,diffuseColor.rgb*.7,petal);
    #endif
    reflectedLight.directDiffuse*=beam*.92*inside;
    reflectedLight.directSpecular*=beam*.55*inside;
    reflectedLight.directDiffuse+=passing*RECIPROCAL_PI*sunlight*(behind*.95+.16+glow*1.15)*inside;
  #endif
  // Skylight filtered by the crown, tinted by the leaves it meets.
  float open=mix(.06,1.,smoothstep(.16,.95,access))*inside;
  vec3 green=mix(vec3(.86,1.06,.66),vec3(1.),open);
  reflectedLight.indirectDiffuse*=open*green*1.12;
  reflectedLight.indirectSpecular*=open*open*.55;
`

type Options = {
  map: T.Texture
  slope: T.Texture
  clock: { value: number }
  // Centre height, horizontal and vertical radius of the crown.
  crown: T.Vector4
  fade?: boolean
  // Share of the crown's normal in the shading of each blade.
  round?: number
  extinction?: number
  // Instance colours tint only the petals.
  bloom?: boolean
  // Distance in metres at which the plant has shrunk away.
  near?: number
  // Frames of the shoots, when the geometry is a single spray.
  shoots?: T.DataTexture
}
export function leafMaterial({ map, slope, clock, crown, fade = false, round = 0.5, extinction = 0.3, bloom = false, near = 0, shoots }: Options) {
  const material = new T.MeshStandardMaterial({
    map,
    normalMap: slope,
    roughness: 0.62,
    side: T.DoubleSide,
    alphaTest: 0.4,
    alphaToCoverage: true,
  })
  material.defines = {
    ...material.defines,
    BLADE: '',
    CROWN: round.toFixed(3),
    EXTINCTION: extinction.toFixed(3),
    ...(fade && { FADE: '' }),
    ...(bloom && { BLOOM: '' }),
    ...(shoots && { SPRAY: shoots.image.height }),
    ...(near && { NEAR: near.toFixed(1) }),
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.summerTime = clock
    shader.uniforms.crown = { value: crown }
    shader.vertexShader = plantVertex + shader.vertexShader.replace('#include <begin_vertex>', plantBegin)
    if (shoots) {
      shader.uniforms.shoots = { value: shoots }
      shader.vertexShader =
        'uniform highp sampler2D shoots;\n' +
        shader.vertexShader.replace('#include <beginnormal_vertex>', sprayNormal)
    }
    shader.fragmentShader =
      'varying vec4 vLeaf; varying vec3 vCrown; varying float vDepth; varying float vTree;\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', plantMap)
        .replace('#include <alphatest_fragment>', '')
        .replace('#include <color_fragment>', bloom ? '' : '#include <color_fragment>')
        .replace('#include <normal_fragment_maps>', plantNormal)
        .replace('#include <lights_fragment_end>', plantLight)
  }
  material.customProgramCacheKey = () => 'plant-leaf' + (fade ? '-fade' : '') + (bloom ? '-bloom' : '') + (shoots ? '-spray' : '')
  return material
}

export function barkMaterial(map: T.Texture, slope: T.Texture, clock: { value: number }, tone = 1) {
  const material = new T.MeshStandardMaterial({ map, normalMap: slope, roughness: 1 })
  material.normalScale.setScalar(2.2)
  material.defines = { ...material.defines, BARK: (1.9 * tone).toFixed(3) }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.summerTime = clock
    shader.vertexShader = plantVertex + shader.vertexShader.replace('#include <begin_vertex>', plantBegin)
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
        diffuseColor.rgb=mix(diffuseColor.rgb,barkTone*vec3(1.04,1.,.9),.62)*BARK;
        diffuseColor.rgb=mix(vec3(.058,.052,.042)*BARK*.526,diffuseColor.rgb,smoothstep(.3,.9,vLeaf.w));`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec3 barkScan=mix(texture2D(normalMap,vNormalMapUv).rgb,texture2D(normalMap,vNormalMapUv+vec2(.43,.27)).rgb,patchwork);
        vec2 barkSlope=(barkScan.xy*2.-1.)*normalScale;
        normal=normalize(tbn*vec3(barkSlope,1.));
        roughnessFactor=clamp(barkScan.b,.55,1.);`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
        #include <lights_fragment_end>
        float open=mix(.12,1.,smoothstep(.12,.95,vLeaf.x));
        reflectedLight.indirectDiffuse*=open;
        reflectedLight.indirectSpecular*=open*.6;`,
        )
  }
  material.customProgramCacheKey = () => 'plant-bark'
  return material
}
