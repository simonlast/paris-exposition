import { renderStatic } from './staticBatches.ts'
import * as T from 'three'
import { viewTarget } from './viewTarget.ts'
import { probe } from './profiling'
import { risen, surroundings, surroundingsGLSL } from './surroundings.ts'

// One invalid or extreme texel would spread through the glare mip chain as a
// coloured halo. The comparison is false for NaN.
T.ShaderChunk.opaque_fragment += `
gl_FragColor.rgb=dot(gl_FragColor.rgb,vec3(1.))>=0. ? clamp(gl_FragColor.rgb,0.,40.) : vec3(0.);
`

// Screen-space contact shading for small reveals the sun map doesn't resolve.
// Reconstruct metric camera-space positions, including the plate's lens shift.
const unveiled = `
  // How much of the sun shows between leaves and roofs. The samples reach a
  // little past its rim, so it slips behind an edge instead of going out.
  float unveiled(){
    if(sun.z>-.02)return 0.;
    vec2 at=(sun.xy/-sun.z-ray.zw)/ray.xy, wide=vec2(.0085)/ray.xy;
    float seen=0.;
    for(int i=0;i<28;i++){
      float r=sqrt((float(i)+.5)/28.),a=float(i)*2.39996;
      vec2 u=at+wide*r*vec2(cos(a),sin(a));
      seen+=textureLod(zBuffer,clamp(u,.001,.999),0.).x>=1.?1.:0.;
    }
    // Light still enters the lens for a while after the sun leaves the frame.
    vec2 past=max(vec2(0.),abs(at-.5)-.5);
    return seen/28.*sun.w*(1.-smoothstep(0.,.16,length(past)));
  }
`

// The pixel read from each block of four by four.
const reach = 2
export function contactPass() {
  const target = new T.WebGLRenderTarget(1, 1, {
    ...viewTarget,
    depthTexture: new T.DepthTexture(1, 1),
    // The small levels carry light scattered inside the lens.
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  // Every fourth depth in metres. Wide samples land far apart, and reading
  // them from the full buffer misses the cache of a tile-based card.
  const coarse = new T.WebGLRenderTarget(1, 1, {
    format: T.RedFormat,
    type: T.FloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthBuffer: false,
  })
  // Contact, and one over the depth to tell faces apart when it is smoothed.
  const shade = new T.WebGLRenderTarget(1, 1, {
    format: T.RGFormat,
    type: T.HalfFloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthBuffer: false,
  })
  // One texel remembers how far the eye has opened. Two take turns.
  const eyes = [0, 1].map(
    () =>
      new T.WebGLRenderTarget(1, 1, {
        format: T.RGBAFormat,
        type: T.HalfFloatType,
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
        depthBuffer: false,
      }),
  )
  const uniforms = {
    opened: { value: eyes[0].texture },
    // Seconds since the last frame. Below zero the eye settles at once.
    lapse: { value: -1 },
    shade: { value: shade.texture },
    coarse: { value: coarse.texture },
    frame: { value: target.texture },
    zBuffer: { value: target.depthTexture },
    ray: { value: new T.Vector4() },
    depth: { value: new T.Vector2() },
    pixels: { value: new T.Vector2() },
    focal: { value: 1 },
    strength: { value: 1 },
    gain: { value: 1 },
    walk: { value: 1 },
    // Toward the sun in eye space, and the share of its light that clouds pass.
    sun: { value: new T.Vector4() },
    // The city beyond the fair recedes as the eye climbs.
    outside: { value: surroundings() },
    recession: { value: 0 },
    turned: { value: new T.Matrix3() },
    eye: { value: new T.Vector3() },
  }
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 st;uniform highp sampler2D opened;
  uniform float walk; uniform sampler2D zBuffer; uniform vec4 sun,ray;
  flat out float iris,glare;
${unveiled}  void main(){ iris=texelFetch(opened,ivec2(0),0).x;glare=walk>0.?unveiled():0.;st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 st;uniform sampler2D frame,zBuffer;
   uniform highp sampler2D shade;uniform vec4 ray;uniform vec2 depth;uniform vec2 pixels;uniform float strength,gain,walk;uniform vec4 sun;
   uniform float recession;uniform mat3 turned;uniform vec3 eye;
   ${surroundingsGLSL}
   vec3 point(vec2 u){
    float z=1./(depth.x*textureLod(zBuffer,u,0.).x+depth.y);
    return vec3(ray.xy*u+ray.zw,-1.)*z;
   }
   // Average the block of four by four in which every turn of the samples occurs
   // once. On a flat face one over the depth is linear across the screen. A pixel
   // off the plane of this one lies on another face and stays out.
   float settled(){
    ivec2 at=ivec2(gl_FragCoord.xy),last=textureSize(shade,0)-1;
    vec2 here=texelFetch(shade,at,0).xy;
    if(here.y<1./160.)return 1.;
    float l=here.y-texelFetch(shade,max(at-ivec2(1,0),ivec2(0)),0).y;
    float r=texelFetch(shade,min(at+ivec2(1,0),last),0).y-here.y;
    float d=here.y-texelFetch(shade,max(at-ivec2(0,1),ivec2(0)),0).y;
    float u=texelFetch(shade,min(at+ivec2(0,1),last),0).y-here.y;
    vec2 slope=vec2(abs(l)<abs(r)?l:r,abs(d)<abs(u)?d:u);
    float sum=here.x,count=1.;
    for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){
     if(x==0&&y==0)continue;
     vec2 other=texelFetch(shade,clamp(at+ivec2(x,y),ivec2(0),last),0).xy;
     float same=step(abs(other.y-here.y-dot(slope,vec2(x,y))),.006*here.y);
     sum+=other.x*same;count+=same;
    }
    return sum/count;
   }
   // About four percent of the light spreads widely around bright sky and
   // sunlit stone. Four rotated taps hide the blocks of each small level.
   // The same light says how bright this part of the view is. Only levels close
   // to the pixel count, so a dark tree against the sky gets no halo.
   vec3 veil(float seed,float here,out float around){
    vec2 spin=vec2(cos(seed*6.283),sin(seed*6.283));
    vec3 sum=vec3(0.);
    vec2 near=vec2(here,1.)*.05;
    for(int k=0;k<4;k++){
     float level=float(k)*1.3+3.6;
     vec2 r=pixels*exp2(level)*.72;
     vec2 a=spin*r,b=vec2(-spin.y,spin.x)*r;
     vec3 part=(textureLod(frame,st+a,level).rgb+textureLod(frame,st-a,level).rgb
      +textureLod(frame,st+b,level).rgb+textureLod(frame,st-b,level).rgb)*.25;
     sum+=part*.25;
     float tone=log2(dot(part,vec3(.2126,.7152,.0722))+.002);
     float alike=exp(-.25*(tone-here)*(tone-here))+.02;
     near+=vec2(tone,1.)*alike;
    }
    around=near.x/near.y;
    return sum;
   }
   // Negative and print response of Hejl and Burgess-Dawson: a soft toe,
   // steady midtones and highlights that lose colour as they saturate.
   flat in float iris,glare;
   float ripple(float a,float k,float s){
    a*=k; float i=floor(a),f=fract(a);
    f=f*f*(3.-2.*f);
    return mix(fract(sin(mod(i,k*6.2832)*127.1+s)*43758.5),fract(sin(mod(i+1.,k*6.2832)*127.1+s)*43758.5),f);
   }
   // Light of the sun scattered in the eye, after the measurements behind
   // Spencer's glare model: a burnt core, a steep skirt, and a veil many
   // degrees wide. It lies over whatever stands in front of the sun.
   vec3 dazzle(){
    if(glare<=.001)return vec3(0.);
    vec3 d=normalize(vec3(ray.xy*st+ray.zw,-1.));
    float away=length(d-sun.xyz)*57.3;
    vec2 q=(d-sun.xyz).xy;
    float turn=atan(q.y,q.x)+3.1416;
    // Fine lashes of light, never a star.
    float lash=.5*ripple(turn,14./3.1416*2.,3.)+.5*ripple(turn,37./3.1416*2.,8.);
    lash=1.+(lash-.5)*1.1*smoothstep(.5,2.,away)*(1.-smoothstep(5.,16.,away));
    float core=90.*exp(-away*away/1.4);
    float skirt=150./pow(1.+away*away/3.,1.7)*lash;
    float veil=.42/(1.+away*away/130.);
    return glare*(core*vec3(1.,.95,.86)+skirt*vec3(1.,.85,.60)+veil*vec3(1.,.78,.50));
   }
   vec3 filmPrint(vec3 c){
    vec3 x=max(vec3(0.),c-.004);
    return pow((x*(6.2*x+.5))/(x*(6.2*x+1.7)+.06),vec3(2.2));
   }
   void main(){
    float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec3 source=texture2D(frame,st).rgb;
    vec3 rgb=source;
    if(strength>0.){
     // Occlusion belongs to skylight. Leave most of a sunlit surface alone.
     float lit=smoothstep(.45,1.5,dot(source*gain,vec3(.2126,.7152,.0722)));
     rgb*=mix(settled(),1.,lit*.7);
    }
    if(recession>0.&&textureLod(zBuffer,st,0.).x<1.){
     vec3 metres=eye+turned*point(st);
     source=recede(source,metres,recession);
     rgb=recede(rgb,metres,recession);
    }
    // A common photographic response keeps the same middle grey as contact
    // shading fades. Compress highlights and keep dark shop details legible.
    vec3 c=gain*iris*mix(source,rgb,strength);
    vec3 printLight=c*(c+.072)/(c*(c+.09)+.182);
    vec3 plate=mix(min(c,1.),printLight,.54);
    if(walk>0.){
     float around;
     vec3 scattered=veil(seed,log2(dot(source,vec3(.2126,.7152,.0722))+.002),around);
     // A wide open eye would turn the same veil into fog.
     c=mix(c,gain*iris*min(scattered,vec3(2.5)),.045/iris)*1.12;
     // Hold back bright parts and open up dark ones a little, as a printer
     // does under the enlarger.
     around+=log2(gain*iris*1.12);
     c*=exp2(1.7*tanh(.09*max(0.,-1.74-around))-.12*max(0.,around+.15));
     c+=dazzle();
     vec2 q=st-.5;
     c*=1.-.32*dot(q,q);
     plate=mix(printLight,filmPrint(c),.72);
     // Under one display level. Prevents bands across the sky.
     plate+=(seed-.5)*.0028*sqrt(plate);
    }
    gl_FragColor=vec4(plate,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  quad.frustumCulled = false
  const meter = new T.Mesh(
    quad.geometry,
    new T.ShaderMaterial({
      uniforms: {
        frame: uniforms.frame,
        opened: { value: eyes[1].texture as T.Texture },
        lapse: uniforms.lapse,
        gain: uniforms.gain,
        zBuffer: uniforms.zBuffer,
        ray: uniforms.ray,
        sun: uniforms.sun,
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      // Read a coarse copy of the frame, mostly around the middle. Bright sky
      // counts for little, so looking up does not black out the street.
      fragmentShader: `uniform sampler2D frame;uniform highp sampler2D opened;uniform float lapse,gain;
   uniform sampler2D zBuffer;uniform vec4 sun,ray;
   ${unveiled}
   void main(){
    float level=log2(float(textureSize(frame,0).x))-3.6;
    vec2 sum=vec2(0.);
    for(int i=0;i<48;i++){
     vec2 u=(vec2(i%8,i/8)+.5)/vec2(8.,6.);
     float l=gain*dot(textureLod(frame,u,level).rgb,vec3(.2126,.7152,.0722));
     vec2 q=(u-vec2(.5,.45))/vec2(.42,.38);
     float w=exp(-dot(q,q))*mix(1.,.35,smoothstep(.7,1.3,l));
     sum+=vec2(log(clamp(l,.004,.8)),1.)*w;
    }
    float asked=pow(.27/exp(sum.x/sum.y),.8);
    // A room lit by one window stays dim, and only the darkest open the eye
    // further.
    float wanted=clamp(asked,1.,4.6)*clamp(pow(asked/12.,1.4),1.,2.6);
    // Facing the sun, the eye narrows until the sky around it has colour.
    wanted*=1.-.42*unveiled();
    float before=texelFetch(opened,ivec2(0),0).x;
    // Eyes take longer to open than to close.
    float pace=lapse<0.||!(before>=.4&&before<=13.)?1.:1.-exp(-lapse/(wanted>before?.9:.4));
    gl_FragColor=vec4(exp2(mix(log2(max(before,.5)),log2(wanted),pace)),0.,0.,1.);
   }`,
    }),
  )
  meter.frustumCulled = false
  const occlude = new T.Mesh(
    quad.geometry,
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 st;uniform sampler2D zBuffer;
   uniform highp sampler2D coarse;uniform vec4 ray;uniform vec2 depth;uniform vec2 pixels;uniform float focal;
   vec3 point(vec2 u){
    float z=1./(depth.x*textureLod(zBuffer,u,0.).x+depth.y);
    return vec3(ray.xy*u+ray.zw,-1.)*z;
   }
   vec3 distant(vec2 u){
    ivec2 cell=clamp(ivec2(u/(4.*pixels)),ivec2(0),textureSize(coarse,0)-1);
    vec2 at=(vec2(cell)*4.+${reach}.5)*pixels;
    return vec3(ray.xy*at+ray.zw,-1.)*texelFetch(coarse,cell,0).x;
   }
   vec3 closer(vec3 a,vec3 b){return dot(a,a)<dot(b,b)?a:b;}
   float contact(vec3 p,float seed,float start){
    if(p.z< -160.)return 1.;
    vec2 ex=vec2(pixels.x,0.),ey=vec2(0.,pixels.y);
    vec3 x=closer(point(st+ex)-p,p-point(st-ex));
    vec3 y=closer(point(st+ey)-p,p-point(st-ey));
    vec3 n=normalize(cross(x,y));
    float radius=clamp(-p.z*.033,.072,.47),wide=1.7,sum=0.,room=0.;
    vec2 spin=vec2(cos(seed*6.283),sin(seed*6.283));
    mat2 basis=mat2(spin,vec2(-spin.y,spin.x));
    float span=radius*focal/-p.z;
    // The small reveals fade out at 34 m.
    if(p.z> -34.){
    #pragma unroll_loop_start
    for ( int i = 0; i < 8; i ++ ) {
    {
     const float angle=2.39996323 * float(UNROLLED_LOOP_INDEX);
     vec2 dir=basis*vec2(cos(angle),sin(angle));
     float r=(float(UNROLLED_LOOP_INDEX)+.75)/8.;
     // The depth sampler is nearest. Reconstruct at the centre of the
     // selected texel, or oblique flat walls occlude themselves.
     vec2 u=st+pixels*round(dir*max(1.75,r*r*span));
     vec3 delta=point(u)-p;
     float d=length(delta);
     sum+=max(0.,(dot(n,delta)-.001)/max(.0001,d)-.055)*(1.-smoothstep(.0,radius,d));
    }
    }
    #pragma unroll_loop_end
    }
    // Eaves, corners, steps and furniture. Too small for the light probes.
    span=min(wide*focal/-p.z,.22/pixels.y);
    #pragma unroll_loop_start
    for ( int i = 0; i < 8; i ++ ) {
    {
     const float turn=2.39996323 * float(UNROLLED_LOOP_INDEX) + .7;
     float r=(float(UNROLLED_LOOP_INDEX)+start)/8.;
     vec2 u=st+pixels*basis*vec2(cos(turn),sin(turn))*max(4.,r*span);
     vec3 delta=distant(u)-p;
     float d=length(delta);
     room+=max(0.,dot(n,delta)/max(.0001,d)-.09)*(1.-smoothstep(.35*wide,wide,d));
    }
    }
    #pragma unroll_loop_end
    float near=1.-min(.66,sum*.274)*(1.-smoothstep(18.,34.,-p.z));
    return near*(1.-min(.6,room*.2625)*(1.-smoothstep(90.,160.,-p.z)));
   }
   void main(){
    // Sixteen turns, each once in every block of four by four.
    ivec2 at=ivec2(gl_FragCoord.xy)&3;
    int cell=at.x+at.y*4;
    int order[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
    float turn=float(order[cell]);
    vec3 p=point(st);
    gl_FragColor=vec4(contact(p,turn/16.,(mod(turn*7.,16.)+.5)/16.),-1./p.z,0.,1.);
   }`,
    }),
  )
  occlude.frustumCulled = false
  const reduce = new T.Mesh(
    quad.geometry,
    new T.ShaderMaterial({
      uniforms: { zBuffer: uniforms.zBuffer, depth: uniforms.depth },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D zBuffer;uniform vec2 depth;
   void main(){
    ivec2 at=min(ivec2(gl_FragCoord.xy)*4+${reach},textureSize(zBuffer,0)-1);
    gl_FragColor=vec4(1./(depth.x*texelFetch(zBuffer,at,0).x+depth.y));
   }`,
    }),
  )
  reduce.frustumCulled = false
  const screen = new T.OrthographicCamera(),
    eye = new T.Vector3(),
    stood = new T.Vector3(Infinity)
  let clock = 0
  return (
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    strength: number,
    ev = 0,
    walk = true,
    sun?: T.Vector3,
    clear = 1,
    seconds = 0,
  ) => {
    if (sun && walk) {
      const d = eye.copy(sun).transformDirection(camera.matrixWorldInverse)
      uniforms.sun.value.set(d.x, d.y, d.z, clear)
    } else uniforms.sun.value.set(0, 0, 1, 0)
    uniforms.walk.value = Number(walk)
    uniforms.recession.value = walk ? risen(camera.position.y) : 0
    uniforms.turned.value.setFromMatrix4(camera.matrixWorld)
    uniforms.eye.value.copy(camera.position)
    uniforms.gain.value = 2 ** ev
    uniforms.strength.value = strength
    const gl = renderer.getContext() as WebGL2RenderingContext
    probe?.begin('scene', gl)
    const { width, height } = renderer.domElement
    // Only the near-field contact pass samples the resolved depth.
    target.resolveDepthBuffer = strength > 0
    target.setSize(width, height)
    // Factor out the zero terms of the inverse perspective matrix for all
    // 17 taps. Include the off-axis principal point of archive crops.
    const m = camera.projectionMatrixInverse.elements
    uniforms.ray.value.set(2 * m[0], 2 * m[5], m[12] - m[0], m[13] - m[5])
    uniforms.depth.value.set(2 * m[11], m[15] - m[11])
    uniforms.pixels.value.set(1 / width, 1 / height)
    uniforms.focal.value = camera.projectionMatrix.elements[5] * height * 0.5
    renderer.setRenderTarget(target)
    renderStatic(renderer, scene, camera)
    probe?.end()
    probe?.begin('contact', gl)
    if (strength > 0) {
      coarse.setSize(Math.ceil(width / 4), Math.ceil(height / 4))
      renderer.setRenderTarget(coarse)
      renderer.render(reduce, screen)
      shade.setSize(width, height)
      renderer.setRenderTarget(shade)
      renderer.render(occlude, screen)
    }
    {
      // A photograph, a still picture and a jump to another place start with settled
      // eyes.
      const lapse = seconds - clock
      const jumped = stood.distanceTo(camera.position) > 6 + 0.2 * camera.position.y
      uniforms.lapse.value = !walk || seconds === 0 || lapse < 0 || lapse > 1 || jumped ? -1 : lapse
      const [next, last] = eyes
      meter.material.uniforms.opened.value = last.texture
      renderer.setRenderTarget(next)
      renderer.render(meter, screen)
      uniforms.opened.value = next.texture
      eyes.reverse()
    }
    clock = seconds
    stood.copy(walk ? camera.position : eye.setScalar(Infinity))
    renderer.setRenderTarget(null)
    renderer.render(quad, screen)
    probe?.end()
  }
}
