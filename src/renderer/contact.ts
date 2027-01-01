import {
  aloftHold,
  shadedEye,
  sunnyEye,
  dayLight,
  exposureGLSL,
  spotGLSL,
  seenOf,
  spotGrid,
  filmGLSL,
  globalLook,
  walkSky,
  walkWhites,
} from '../light/look.ts'
import type { LightPlate } from '../light/truth.ts'
import { drawGrain } from './grain.ts'
import type { Card } from '../marquetry/gl.ts'
import { daylight } from '../light/daylight.ts'
import { renderStatic } from './staticBatches.ts'
import * as T from 'three'
import { roomEye } from '../light/roomEyes.ts'
import { softHere, softUnit } from '../light/air.ts'
import { lightKept } from '../light/name.ts'
import { calm as calmFair } from './calm.ts'
import { freshness, squeezing, steadyPass } from './steady.ts'
import { viewTarget } from './viewTarget.ts'
import { probe } from './profiling'
import { housed } from './shadow.ts'
import { stretched } from './stretched.ts'
import { risen, surroundings, surroundingsGLSL } from './surroundings.ts'

// One invalid or extreme texel would spread through the glare mip chain as a
// coloured halo. The comparison is false for NaN.
T.ShaderChunk.opaque_fragment += `
gl_FragColor.rgb=dot(gl_FragColor.rgb,vec3(1.))>=0. ? clamp(gl_FragColor.rgb,0.,40.) : vec3(0.);
`

// The look of the whole fair, on the walk and in the photographs. Simon picked it
// on 22 December 2026 from five test pictures of the same places ("I think I like
// C the best"): rich film, whose deep shade still shows detail.
export const look = {
  // Exposure against the plain light of the scene.
  exposure: 2 ** -0.18,
  // Hardly blue. Further towards blue, sunlit roads and stone looked like snow
  // (A45551). Quite neutral, nine plates of ten were cooler than ours. The walk has a
  // film of its own, because Simon found it cold.
  balance: [0.98, 1, 1.035],
  // How far light and shade part. One is what the light itself gives.
  depth: 1.5,
  // In the darkest tones the film flattens out again, below `toe` of that pale stone.
  // Fitted to seven plates, whose deep shade was 1.6 stops lighter than ours.
  toe: 0.25,
  slope: 0.7,
  // The tone that stays put: pale stone in the sun.
  turn: 0.42,
  // Lighter than this, tones slowly close up towards white.
  knee: 0.45,
  colour: 0.92,
}

// The crisp map of the sun ends some 30 m away, and the one beyond it tells nothing smaller than a
// hand: dentils, letters and mouldings of a far front threw no shadow. So from there on a sunlit dot
// goes a short way towards the sun through the depth of the picture itself, and has the sun only
// where nothing stands out before it. Gives the light that is left, against what the frame holds.
// Close by it looks only as far as a flute or a bead is deep, which that map is too coarse for as well.
const farSun = `
   float farSun(vec3 light){
    vec3 p=point(st);
    float far=-p.z,beyond=smoothstep(28.,38.,far),part=1.-smoothstep(110.,150.,far);
    // What shines less than dull paint in the sun has none to lose.
    part*=smoothstep(.55,1.1,dot(light,vec3(.2126,.7152,.0722))/looked.x);
    if(walk<=0.||looked.x<=0.||part<=0.||sun.w<=0.)return 1.;
    vec3 r=point(st+vec2(pixels.x,0.))-p,l=p-point(st-vec2(pixels.x,0.));
    vec3 u=point(st+vec2(0.,pixels.y))-p,d=p-point(st-vec2(0.,pixels.y));
    float dot_=far/focal;
    // Leaves and grass jump from dot to dot. They have their own shade.
    vec4 jumps=abs(vec4(r.z,l.z,u.z,d.z));
    part*=step(3.,dot(step(jumps,vec4(3.*dot_)),vec4(1.)));
    if(part<=0.)return 1.;
    vec3 n=normalize(cross(dot(r,r)<dot(l,l)?r:l,dot(u,u)<dot(d,d)?u:d));
    float faces=dot(n,sun.xyz),seen=-dot(n,normalize(p));
    // Along a face that the sun only grazes, six looks lie half a metre apart, and whatever stands out
    // threw its shadow six times over, as a stair. There the maps have to do.
    part*=smoothstep(.15,.5,faces);
    if(part<=0.||seen<.08)return 1.;
    // As far as those maps look past: a third of a metre off the face, and close by the depth of a
    // flute or a cut letter.
    float least=mix(.003,.008,beyond)+.4*dot_/seen,hid=0.,reach=min(mix(.07,.4,beyond)/faces,1.6);
    // One hit alone may be the rim of a leaf, and drew specks. Two make it dark.
    for(int i=1;i<=6&&hid<1.;i++){
     float way=float(i)/6.;
     vec3 q=p+sun.xyz*max(reach*way*way,.6*dot_*float(i));
     vec2 spot=(q.xy/-q.z-ray.zw)/ray.xy/pixels;
     if(any(lessThan(spot,vec2(0.)))||any(greaterThan(spot*pixels,vec2(1.))))break;
     // Of the four dots around each has its say, by how near it is. With the nearest alone a thin edge
     // comes and goes along its length, and its shadow breaks up into dashes.
     vec2 low=floor(spot-.5),along=spot-.5-low;
     #ifdef MARQUETRY
     // The same for all four at one look: where they are, and how each stands to this face.
     vec4 share=vec4(1.-along.x,along.x,along.x,1.-along.x)*vec4(along.yy,1.-along.yy);
     vec4 z4=1./(depth.x*textureGather(zBuffer,(low+1.)*pixels,0)+depth.y);
     vec4 x4=(ray.x*(low.x+vec4(.5,1.5,1.5,.5))*pixels.x+ray.z)*z4,y4=(ray.y*(low.y+vec4(1.5,1.5,.5,.5))*pixels.y+ray.w)*z4;
     vec4 out4=n.x*(x4-p.x)+n.y*(y4-p.y)+n.z*(-z4-p.z),over4=-z4-q.z;
     hid+=.8*dot(share,smoothstep(vec4(least),vec4(2.*least),out4)*smoothstep(vec4(0.),vec4(least),over4)
      *(1.-smoothstep(vec4(mix(.12,.5,beyond)),vec4(mix(.25,.9,beyond)),over4)));
     #else
     for(int k=0;k<4;k++){
      vec2 to=vec2(k&1,k>>1),share=mix(1.-along,along,to);
      vec3 there=point((low+to+.5)*pixels);
      // It stands out of this face, and before the way to the sun.
      float out_=dot(n,there-p),over=there.z-q.z;
      hid+=.8*share.x*share.y*(smoothstep(least,2.*least,out_)*smoothstep(0.,least,over)*(1.-smoothstep(mix(.12,.5,beyond),mix(.25,.9,beyond),over)));
     }
     #endif
    }
    hid=min(1.,hid);
    // What sky and walls give, against that and the sun.
    float soft=.8/(.8+5.*faces);
    return 1.-part*hid*(1.-soft);
   }
`

// Screen-space contact shading for small reveals the sun map doesn't resolve.
// Reconstruct metric camera-space positions, including the plate's lens shift.
// The pixel read from each block of four by four.
const reach = 2
/** How much more the picture is sharpened for each dot of the scene that it lacks. */
const lacking = 4

const placed = `
   vec3 point(vec2 u){
    float z=1./(depth.x*textureLod(zBuffer,u,0.).x+depth.y);
    return vec3(ray.xy*u+ray.zw,-1.)*z;
   }
`
// The contact shade around a pixel, smoothed over its own surface.
const contactShade = `
   // Average the block of four by four in which every turn of the samples occurs
   // once. On a flat face one over the depth is linear across the screen. A pixel
   // off the plane of this one lies on another face and stays out.
   #ifdef MARQUETRY
   // The card hands over four dots at one look, so eight looks tell all that takes twenty one by one.
   float settled(){
    vec2 size=vec2(textureSize(shade,0)),at=floor(st*size);
    vec4 deep=textureGather(shade,(at+1.)/size,1);
    if(deep.w<1./160.)return 1.;
    vec4 left=textureGather(shade,(at+vec2(-1.,1.))/size,1),below=textureGather(shade,(at+vec2(1.,-1.))/size,1);
    float l=deep.w-left.z,r=deep.z-deep.w,d=deep.w-below.x,u=deep.x-deep.w;
    vec2 slope=vec2(abs(l)<abs(r)?l:r,abs(d)<abs(u)?d:u);
    float sum=0.,count=0.;
    for(int k=0;k<4;k++){
     vec2 way=vec2(k&1,k>>1)*2.-1.,from=(at+way)/size;
     vec4 other=k==3?deep:k==2?left:k==1?below:textureGather(shade,from,1);
     vec4 off=other-deep.w-slope.x*(way.x+vec4(-1.,0.,0.,-1.))-slope.y*(way.y+vec4(0.,0.,-1.,-1.));
     vec4 same=step(abs(off),vec4(.006*deep.w));
     sum+=dot(textureGather(shade,from,0),same);count+=dot(same,vec4(1.));
    }
    return sum/count;
   }
   #else
   float settled(){
    ivec2 last=textureSize(shade,0)-1,at=ivec2(st*vec2(last+1));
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
   #endif
`
// What the later steps need of each dot of the scene, found once for it and not for every dot of the
// screen: the contact shade, smoothed, the share of the sun that `farSun` leaves, and one over the
// depth of the nearest thing around.
const calming = `varying vec2 st;uniform sampler2D frame;uniform highp sampler2D zBuffer,shade;
   uniform vec4 ray;uniform vec2 depth,pixels;uniform float focal,walk;uniform vec2 looked;uniform vec4 sun;
   ${placed}
   ${contactShade}
   ${farSun}
   void main(){
    ivec2 last=textureSize(zBuffer,0)-1,at=ivec2(gl_FragCoord.xy);
    float z=1.;
    #ifdef MARQUETRY
    for(int k=0;k<4;k++){
     vec4 four=textureGather(zBuffer,vec2(at+ivec2(k&1,k>>1))/vec2(last+1),0);
     four.xy=min(four.xy,four.zw);z=min(z,min(four.x,four.y));
    }
    #else
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)
     z=min(z,texelFetch(zBuffer,clamp(at+ivec2(i,j),ivec2(0),last),0).x);
    #endif
    gl_FragColor=vec4(settled(),farSun(texelFetch(frame,at,0).rgb),depth.x*z+depth.y,1.);
   }`
const veiling = `varying vec2 st;uniform sampler2D frame;uniform vec2 pixels;
   // About three percent of the light spreads widely around bright sky and
   // sunlit stone. Four taps hide the blocks of each small level.
   void main(){
    // Half a texel each way makes four plain reads one smooth curve. A turn that
    // varied from pixel to pixel drew fine ripples along every bright edge.
    vec2 spin=vec2(.7071);
    vec3 sum=vec3(0.);
    for(int k=0;k<4;k++){
     float level=float(k)*1.3+3.6;
     vec2 r=pixels*exp2(level)*.72;
     vec2 a=spin*r,b=vec2(-spin.y,spin.x)*r;
     sum+=(textureLod(frame,st+a,level).rgb+textureLod(frame,st-a,level).rgb
      +textureLod(frame,st+b,level).rgb+textureLod(frame,st-b,level).rgb)*.0625;
    }
    gl_FragColor=vec4(sum,1.);
   }`
/** Has a flat piece show only so much of a picture. */
function showOf(flat: T.BufferGeometry, [left, low, right, high]: number[]) {
  const uv = flat.getAttribute('uv') as T.BufferAttribute
  const corners = Float32Array.of(left, high, right, high, left, low, right, low)
  if (corners.every((v, i) => v === uv.array[i])) return
  uv.copyArray(corners).needsUpdate = true
}

/**
 * Whether the last step is the only one after the scene. In the calm fair nothing is taken from pictures before,
 * nothing sharpened and no shade looked for between dots, so nothing is left for other steps to find out.
 */
const only = !!calmFair && !calmFair.keeps && !calmFair.corners && !calmFair.crisp

/** What a finish of its own adds to the last step: names and functions, then what it does to the light `c` before
 * the film and to the print `plate` after it. */
export type MoreSteps = { head?: string; light?: string; print?: string }
/** The last step, from the steadied light of the scene to the screen. */
const lastStep = (more: MoreSteps = {}) => `varying vec2 st;uniform sampler2D steady,zBuffer,veil;
   uniform highp sampler2D calm;uniform vec4 ray;uniform vec2 depth;uniform vec2 pixels,dots;uniform float strength,gain,walk;uniform vec4 sun;
   uniform float recession,crisp,softHere,indoors,scarce,lacked;uniform vec2 looked;uniform vec4 part;uniform mat3 turned;uniform vec3 eye;
   ${surroundingsGLSL}
   ${placed}
   ${squeezing}
   ${freshness}
   flat in float iris;flat in vec3 glare;uniform vec4 tone;
   float ripple(float a,float k,float s){
    a*=k; float i=floor(a),f=fract(a);
    f=f*f*(3.-2.*f);
    return mix(fract(sin(mod(i,k*6.2832)*127.1+s)*43758.5),fract(sin(mod(i+1.,k*6.2832)*127.1+s)*43758.5),f);
   }
   // Light of the sun scattered in the eye, after the measurements behind
   // Spencer's glare model: a burnt core, a steep skirt, and a veil many
   // degrees wide. It lies over whatever stands in front of the sun.
   vec3 dazzle(){
    if(glare.x<=0.)return vec3(0.);
    vec3 d=normalize(vec3(ray.xy*st+ray.zw,-1.));
    // Half behind a wall, the light comes from the half still in sight.
    vec3 from=sun.xyz+vec3(glare.yz,0.);
    float away=length(d-from)*57.3;
    vec2 q=(d-from).xy;
    float turn=atan(q.y,q.x)+3.1416;
    // Fine lashes of light, never a star.
    float lash=.5*ripple(turn,14./3.1416*2.,3.)+.5*ripple(turn,37./3.1416*2.,8.);
    lash=1.+(lash-.5)*1.1*smoothstep(.5,2.,away)*(1.-smoothstep(5.,16.,away));
    // The burnt core breaks up into glints where leaves stand before it.
    float open=0.;
    if(away<5.)for(int i=0;i<4;i++)
     open+=textureLod(zBuffer,st+pixels*(vec2(i&1,i>>1)*2.-1.),0.).x>=1.?.25:0.;
    float core=90.*exp(-away*away/1.4)*mix(.06,1.,open);
    float skirt=150./pow(1.+away*away/3.,1.7)*lash;
    float veil=.14/(1.+away*away/130.);
    return glare.x*(core*vec3(1.,.95,.86)+skirt*vec3(1.,.85,.60)+veil*vec3(1.,.78,.50));
   }
   // The same film for the walk and the photographs. Around the tone that stays put,
   // light and shade part by a power, half of it by brightness and half by colour,
   // or deep shade turns gaudy.
   ${filmGLSL}
   vec3 develop(vec3 c){
    const vec3 grey=vec3(.2126,.7152,.0722);
    const float turn=${look.turn.toFixed(3)},knee=${look.knee.toFixed(3)};
    float deep=tone.w;
    c=max(c*tone.rgb,vec3(1e-5));
    float dim=dot(c,grey)/turn, foot=${look.toe.toFixed(3)}/dim;
    float lift=pow(1.+foot*foot,.5*(deep-${look.slope.toFixed(3)}));
    c=.5*c*pow(dim,deep-1.)+.5*turn*pow(c/turn,vec3(deep));
    c*=lift;
    // A long shoulder: what is four times as bright as pale stone still shows its grain.
    vec3 over=max(c-knee,0.)/(1.-knee);
    c=min(c,knee)+(1.-knee)*over*pow(1.+pow(over,vec3(1.2)),vec3(-1./1.2));
    return mix(vec3(dot(c,grey)),c,${look.colour.toFixed(3)});
   }
   // Small shadows are found dot by dot, yes or no, and a thin one under a ledge broke up into black
   // dashes. So each dot shares its shade with the ones around it.
   float shaded(){
    vec2 a=.5*pixels,b=vec2(a.x,-a.y);
    return .25*(textureLod(steady,st+a,0.).a+textureLod(steady,st-a,0.).a
     +textureLod(steady,st+b,0.).a+textureLod(steady,st-b,0.).a);
   }
${more.head ?? ''}   void main(){
    float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec4 held=textureLod(steady,st,0.);
    vec3 source=held.rgb;
    float shade=-1.;
    if(crisp>0.){
     // Reading the last frame between its pixels softens the picture a little.
     // The result stays between its neighbours, or every leaf before the sky
     // gets a black rim.
     vec4 right=textureLod(steady,st+vec2(dots.x,0.),0.),left=textureLod(steady,st-vec2(dots.x,0.),0.);
     vec4 above=textureLod(steady,st+vec2(0.,dots.y),0.),below=textureLod(steady,st-vec2(0.,dots.y),0.);
     vec3 e=squeeze(right.rgb),w=squeeze(left.rgb),n=squeeze(above.rgb),s=squeeze(below.rgb);
     // With fewer dots in the scene the shade is as wide as those, and these reads tell it as well.
     if(scarce>0.)shade=.25*held.a+.1875*(right.a+left.a+above.a+below.a);
     vec3 c=squeeze(source);
     vec3 side=.25*(e+w+n+s);
     // Paintings, letters and carving take more than grass, which would sparkle.
     float fine=1.3-.3*smoothstep(0.,.1,length(c-side));
     vec3 low=min(c,min(min(e,w),min(n,s))), high=max(c,max(max(e,w),max(n,s)));
     // Across an upright or level edge, not along it: the little that differs from row to row there would
     // stand out as dots.
     vec2 slope=vec2(dot(e-w,e-w),dot(n-s,n-s));
     float edge=(slope.x-slope.y)/(slope.x+slope.y+1e-5);
     vec2 way=1.-smoothstep(.6,.95,vec2(-edge,edge));
     vec3 own=.25*(way.x*(2.*c-e-w)+way.y*(2.*c-n-s));
     // Only as much as earlier frames have softened it.
     float kept=1.;
     if(scarce<=0.){
      vec3 was=cameFrom(st,textureLod(zBuffer,st,0.).x);
      kept=(1.-freshly((was.xy-st)/pixels))/.84;
     }
     // And as much as it lacks where the scene has fewer dots than the picture.
     kept+=${lacking.toFixed(1)}*lacked;
     source=expand(clamp(c+crisp*kept*fine*own,low,min(high,vec3(.975))));
    }
    vec3 rgb=source;
    #ifndef ONLY
    if(strength>0.){
     // Occlusion belongs to skylight. Leave most of a sunlit surface alone.
     float lit=smoothstep(.45,1.5,dot(source*gain,vec3(.2126,.7152,.0722)));
     rgb*=walk>0.?(shade>=0.?shade:shaded()):mix(textureLod(calm,st,0.).x,1.,lit*.7);
    }
    #endif
    if(recession>0.&&textureLod(zBuffer,st,0.).x<1.){
     vec3 metres=eye+turned*point(st);
     source=recede(source,metres,eye,recession);
     rgb=recede(rgb,metres,eye,recession);
    }
    // A block of four by four holds every start of the march once.
    vec3 c=gain*iris*mix(source,rgb,strength);
    if(walk>0.){
     // A wide open eye would turn the veil into fog.
     // The one look keeps no veil and no darker corners out of doors.
     float older=looked.x>0.?looked.y:1.;
     #ifndef ONLY
     c=mix(c,gain*iris*min(textureLod(veil,st,0.).rgb,vec3(2.5)),mix(.006,.03/iris,older));
     #endif
     c+=dazzle()*mix(.5,1.,older);
     vec2 q=part.xy+st*part.zw-.5;
     c*=1.-.32*older*dot(q,q);
    }
${more.light ?? ''}    vec3 plate;
    if(looked.x>0.&&walk>0.){
     // Corners finer than the cells of the soft light stay a little too light in it. Beside light
     // that was traced for every dot, only the darkest tones of the walk were off.
     float dim=dot(c,vec3(.2126,.7152,.0722));
     plate=lookFilm(c*vec3(${walkWhites.join()})*mix(1.,1.02*dim/(dim+.006),smoothstep(0.,.5,softHere)),1.-indoors);
     if(looked.y>0.)plate=mix(plate,develop(c),looked.y);
    }else plate=develop(c);
${more.print ?? ''}    // Under one display level. Prevents bands across the sky.
    if(walk>0.)plate+=(seed-.5)*.0028*sqrt(plate);
    gl_FragColor=vec4(plate,1.);
    #include <colorspace_fragment>
   }`
// How much of the sun's disc is in sight, and where the middle of that lies.
const unveiling = `
  vec3 unveiled(){
    if(sun.z>-.02)return vec3(0.);
    vec2 at=(sun.xy/-sun.z-ray.zw)/ray.xy;
    // Light still enters the lens when the sun is just outside the frame. What
    // hides it there is unknown, so read a wider part of the rim.
    float past=length(max(vec2(0.),abs(at-.5)-.5));
    vec2 wide=vec2(.0047*(1.+past*60.)/-sun.z)/ray.xy;
    vec3 sum=vec3(0.);float all=0.;
    for(int j=-6;j<=6;j++)for(int i=-6;i<=6;i++){
      vec2 p=vec2(i,j)/6.;
      float w=1.-smoothstep(.8,1.1,length(p));
      if(w<=0.)continue;
      all+=w;
      if(textureLod(zBuffer,clamp(at+wide*p,.001,.999),0.).x>=1.)sum+=w*vec3(1.,p*.0047);
    }
    float share=sum.x/all;
    vec2 middle=past>0.?vec2(0.):sum.yz/max(sum.x,.001);
    return vec3(share*sun.w*(1.-smoothstep(0.,.16,past)),middle);
  }
`
/** What draws the last step in place of the plain one, and what it needs drawn before (finish/index.ts). */
export type Finish = {
  material: T.ShaderMaterial
  /** How far the eye follows the light of the view out of doors, from 0 to 1. */
  adapts: number
  before(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, seconds: number): void
}
/** Makes the last step with something added, from the numbers that the plain one reads. */
export type Finisher = (
  make: (more: MoreSteps, own: Record<string, T.IUniform>) => T.ShaderMaterial,
  shared: Record<string, T.IUniform>,
) => Finish

export function contactPass() {
  const target = new T.WebGLRenderTarget(1, 1, {
    ...viewTarget,
    depthTexture: new T.DepthTexture(1, 1),
    // The small levels carry light scattered inside the lens.
    generateMipmaps: !only,
    minFilter: only ? T.LinearFilter : T.LinearMipmapLinearFilter,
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
  const bareShade = new T.DataTexture(new Uint8Array([255, 0]), 1, 1, T.RGFormat)
  bareShade.needsUpdate = true
  // That of the last picture tells what stood where (steady.ts).
  const calm = [0, 1].map(
    () =>
      new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
        depthBuffer: false,
      }),
  )
  // Light spread so widely needs only one dot in eight, each way.
  const veil = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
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
  // The share of the sun in sight, and where the middle of that share lies.
  const disc = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthBuffer: false,
  })
  // Small spots of the frame, from which the eye judges how far to open.
  const spots = new T.WebGLRenderTarget(...spotGrid, {
    type: T.HalfFloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthBuffer: false,
  })
  const uniforms = {
    meter: { value: disc.texture },
    opened: { value: eyes[0].texture },
    // Seconds since the last frame. Below zero the eye settles at once.
    lapse: { value: -1 },
    shade: { value: shade.texture as T.Texture },
    calm: { value: calm[0].texture },
    veil: { value: veil.texture },
    coarse: { value: coarse.texture },
    stood: { value: calm[1].texture },
    frame: { value: target.texture },
    // The same picture and its contact shade, steadied over the last frames.
    steady: { value: target.texture },
    // The scene laid out over all dots of the picture, and the size of one of those.
    drawn: { value: target.texture },
    dots: { value: new T.Vector2() },
    // Which way up the last picture is drawn.
    over: { value: 1 },
    crisp: { value: 0 },
    zBuffer: { value: target.depthTexture },
    ray: { value: new T.Vector4() },
    depth: { value: new T.Vector2() },
    pixels: { value: new T.Vector2() },
    focal: { value: 1 },
    strength: { value: 1 },
    gain: { value: 1 },
    tone: { value: new T.Vector4() },
    walk: { value: 1 },
    // Toward the sun in eye space, and the share of its light that clouds pass.
    sun: { value: new T.Vector4() },
    // The city beyond the fair recedes as the eye climbs.
    outside: { value: surroundings() },
    recession: { value: 0 },
    skyHeld: { value: new T.Vector3(1, 1, 1) },
    // How far the eye has risen above the ground, from 0 to 1, for its exposure.
    aloft: { value: 0 },
    solarDirection: { value: new T.Vector3(0, 1, 0) },
    cloudCover: { value: 0 },
    turned: { value: new T.Matrix3() },
    eye: { value: new T.Vector3() },
    // How far the visitor stands inside any place with a roof of its own (light/roomEyes.ts), from 0 to 1.
    indoors: { value: 0 },
    // Takes the walk to the one look of look.ts. The brightness of ground of paint 1 under the
    // open sky alone, in the light of the scene, or 0 for the older film. Then how far inside
    // a room the eye stands: rooms keep their own eye and film.
    looked: { value: new T.Vector2(lightKept ? softUnit / Math.PI : 0, 0) },
    softHere,
    // Where this picture lies in the whole of a photograph: left, bottom, width, height.
    part: { value: new T.Vector4(0, 0, 1, 1) },
  }
  // The bare paint of a photograph's view, drawn only when its own light lies ready.
  const bare = new T.WebGLRenderTarget(1, 1, viewTarget)
  const plated = plateQuad({
    frame: uniforms.frame,
    zBuffer: uniforms.zBuffer,
    depth: uniforms.depth,
    ray: uniforms.ray,
  })
  const lastMaterial = (more?: MoreSteps, own?: Record<string, T.IUniform>) =>
    new T.ShaderMaterial({
      uniforms: own ? { ...uniforms, ...own } : uniforms,
      depthTest: false,
      depthWrite: false,
      // It is turned over where it goes right onto the page.
      side: T.DoubleSide,
      defines: only ? { ONLY: 1 } : {},
      vertexShader: `varying vec2 st;uniform float walk,over;uniform highp sampler2D opened;
  flat out float iris;flat out vec3 glare;
  #ifdef ONLY
  uniform highp sampler2D zBuffer;uniform vec4 sun,ray;
  ${unveiling}
  #else
  uniform highp sampler2D meter;
  vec3 unveiled(){return texelFetch(meter,ivec2(0),0).xyz;}
  #endif
  void main(){ iris=texelFetch(opened,ivec2(0),0).x;glare=walk>0.?unveiled():vec3(0.);st=uv;gl_Position=vec4(position.x,position.y*over,0.,1.);}`,
      fragmentShader: lastStep(more),
    })
  const plain = lastMaterial()
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), plain)
  quad.frustumCulled = false
  let finish: Finish | undefined
  /** Has the last step done another way, or as ever without one. Until it is asked for nothing of it is made. */
  // Whoever flips between with and without it gets the same one again.
  const made = new WeakMap<Finisher, Finish>()
  const finishWith = (finisher?: Finisher) => {
    finish = finisher && (made.get(finisher) ?? finisher(lastMaterial, uniforms))
    if (finish) made.set(finisher!, finish)
    quad.material = finish?.material ?? plain
  }
  const occlude = new T.Mesh(
    quad.geometry,
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 st;uniform sampler2D zBuffer;
   uniform highp sampler2D coarse;uniform vec4 ray;uniform vec2 depth;uniform vec2 pixels;uniform float focal,walk,softHere;uniform vec2 looked;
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
   // The way the face runs. Over seven pixels where this one lies on their line, or a reed as
   // wide as a pixel would tilt it.
   vec3 slope(vec3 p,vec2 e,float unseen){
    vec3 a=point(st+3.*e)-p,b=p-point(st-3.*e);
    if(length(cross(a,b))<unseen*length(a+b))return a+b;
    return closer(point(st+e)-p,p-point(st-e));
   }
   float contact(vec3 p,float seed,float start){
    if(p.z< -160.)return 1.;
    // Metres of a pixel and a half, and never more than 2 cm. Reeds and fillets that stand
    // out less than this fall into step with the turns of the samples and would draw arcs on
    // their wall.
    float unseen=min(-1.6*p.z/focal,.02);
    vec3 n=normalize(cross(slope(p,vec2(pixels.x,0.),unseen),slope(p,vec2(0.,pixels.y),unseen)));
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
     sum+=max(0.,(dot(n,delta)-max(.001,unseen))/max(.0001,d)-.055)*(1.-smoothstep(.0,radius,d));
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
     // What leaves the picture takes its shade along little by little, not from one step to the next.
     vec2 rim=min(u,1.-u);
     room+=max(0.,dot(n,delta)/max(.0001,d)-.09)*(1.-smoothstep(.35*wide,wide,d))*smoothstep(0.,.1,min(rim.x,rim.y));
    }
    }
    #pragma unroll_loop_end
    float near=1.-min(.72,sum*.5)*(1.-smoothstep(18.,34.,-p.z));
    // Soft light that was traced ahead knows eaves, corners and steps, and would be darkened twice.
    // Only what is smaller than its cells of half a metre is left to add.
    // Farther off they are one and two metres wide, and flutes and mouldings lose what they know of them.
    float known=walk>0.?softHere*(1.-looked.y)*mix(1.,.3,smoothstep(16.,56.,-p.z)):0.;
    return mix(near,1.,.25*known)*(1.-(1.-known)*min(.6,room*.2625)*(1.-smoothstep(90.,160.,-p.z)));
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
  const [settle, spread] = [calming, veiling].map((fragmentShader) => {
    const { shade, frame, zBuffer, ray, depth, pixels, focal, walk, looked, sun } = uniforms
    const mesh = new T.Mesh(
      quad.geometry,
      new T.ShaderMaterial({
        uniforms: { shade, frame, zBuffer, ray, depth, pixels, focal, walk, looked, sun },
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader,
      }),
    )
    mesh.frustumCulled = false
    return mesh
  })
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
  // The glare is as strong as the part of the sun in sight, in this frame and
  // no other. The disc is half a degree wide, about ten pixels: a wall hides it
  // within a few centimetres of walking, a tree leaves many small gaps. Reading
  // every pixel of it makes the change smooth by itself. A delay looks false.
  const watch = new T.Mesh(
    quad.geometry,
    new T.ShaderMaterial({
      uniforms: { zBuffer: uniforms.zBuffer, ray: uniforms.ray, sun: uniforms.sun },
      depthTest: false,
      depthWrite: false,
      vertexShader: `uniform highp sampler2D zBuffer; uniform vec4 sun,ray;
  flat out vec3 seen;
  ${unveiling}
  void main(){ seen=unveiled();gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `flat in vec3 seen;void main(){gl_FragColor=vec4(seen,1.);}`,
    }),
  )
  watch.frustumCulled = false
  const spotted = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { frame: uniforms.frame, zBuffer: uniforms.zBuffer },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 st;uniform sampler2D frame;uniform highp sampler2D zBuffer;
   ${spotGLSL}
   void main(){gl_FragColor=vec4(spotSeen(st),0.,1.);}`,
    }),
  )
  spotted.frustumCulled = false
  const iris = new T.Mesh(
    quad.geometry,
    new T.ShaderMaterial({
      uniforms: {
        frame: uniforms.frame,
        opened: { value: eyes[1].texture as T.Texture },
        lapse: uniforms.lapse,
        // How far the eye opens in the room it stands in, and how much that counts.
        settled: { value: new T.Vector2(1, 0) },
        meter: uniforms.meter,
        spots: { value: spots.texture },
        looked: uniforms.looked,
        aloft: uniforms.aloft,
        walk: uniforms.walk,
        outside: { value: new T.Vector4(1, 1, 0.5, 0.16) },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      // Read a coarse copy of the frame, mostly around the middle. Bright sky
      // counts for little, so looking up does not black out the street.
      fragmentShader: `uniform sampler2D frame;uniform highp sampler2D opened,meter,spots;uniform vec2 looked,settled;uniform float lapse,walk,aloft;uniform vec4 outside;
   ${exposureGLSL}
   void main(){
    float level=log2(float(textureSize(frame,0).x))-3.6;
    vec2 sum=vec2(0.);
    float high=0.;
    for(int i=0;i<48;i++){
     vec2 u=(vec2(i%8,i/8)+.5)/vec2(8.,6.);
     float l=dot(textureLod(frame,u,level).rgb,vec3(.2126,.7152,.0722));
     vec2 q=(u-vec2(.5,.45))/vec2(.42,.38);
     float w=exp(-dot(q,q))*mix(1.,.35,smoothstep(.7,1.3,l));
     sum+=vec2(log(clamp(l,.002,.8)),1.)*w;
     l=min(l,.8);
     high+=l*l*l*l*w;
    }
    // Outdoors the exposure is fixed, so that shade stays shade. Below that the eye
    // makes up for a good half of what the light lacks. A dark room is darker than
    // the street but can be read: the Polish hall, at 6, matches its plate A45684S.
    // A photographer could wait longer than the eye does. The ev of a plate comes on top.
    float wanted=clamp(pow(.125/exp(sum.x/sum.y),.6),1.,12.);
    // Out of doors it follows where one looks: wider towards deep shade, but never so far
    // that the sunlit stone in the same view burns out.
    float pale=sqrt(sqrt(high/sum.y));
    if(walk>0.){
     float shaded=min(pow(outside.w/exp(sum.x/sum.y),outside.z),.5/pale);
     wanted=max(wanted,outside.x*clamp(shaded,1.,outside.y));
    }
    // Where sunlit paving fills the view, as from the air, the eye closes until the
    // road keeps its colour.
    if(walk>0.)wanted*=clamp(pow(.3/exp(sum.x/sum.y),.8),.5,1.);
    // Facing the sun, the eye narrows until the sky around it has colour.
    if(walk>0.)wanted*=1.-.42*texelFetch(meter,ivec2(0),0).x;
    if(looked.x>0.&&walk>0.){
     // From high up one sees the whole fair, and over a dark wood the eye stays as it is for the
     // sunlit paths beside it. Opened for the wood alone it bleached crowns and lawns.
     vec2 rule=lookExposures(looked.x);
     float even=rule.x;
     // What one looks at counts most, but never so far that the rest of the view washes out.
     float seen=mix(min(rule.y,even*1.6),even,aloft);
     // An eye makes up for most of what a shaded view lacks, not for all of it. Shade stays shade.
     float sunny=${sunnyEye}/looked.x;
     seen=min(seen,sunny*pow(seen/sunny,${shadedEye}));
     seen=mix(seen,min(seen,${aloftHold.toFixed(4)}/looked.x),aloft);
     wanted=mix(seen,wanted,looked.y);
    }
    // Indoors the place sets it, whatever is in the frame (light/roomEyes.ts).
    wanted=exp2(mix(log2(wanted),log2(settled.x),settled.y));
    float before=texelFetch(opened,ivec2(0),0).x;
    // Eyes take longer to open than to close. Out of doors it is done within a second: who looks away
    // and back finds the picture as it was, and not a darker one that opens for three seconds.
    float slow=wanted>before?.9:.4;
    // Going in or out it takes its time, once.
    // And what is hardly off it makes up for slowly, or leaves that pass before the sky are seen to dim the street.
    float off=abs(log2(wanted/max(before,.4)));
    if(looked.x>0.&&walk>0.)slow=mix(mix(mix(1.5,.3,smoothstep(.06,.35,off)),.6,smoothstep(.7,2.,off)),slow,looked.y);
    float pace=lapse<0.||!(before>=.4&&before<=900.)?1.:1.-exp(-lapse/slow);
    gl_FragColor=vec4(exp2(mix(log2(max(before,.5)),log2(wanted),pace)),0.,0.,1.);
   }`,
    }),
  )
  iris.frustumCulled = false
  const stood = new T.Vector3(),
    faced = new T.Quaternion()
  // What set the eye last.
  const settledBy = new T.Vector2(-1, -1)
  let then = 0,
    dazzled = false
  // Only the iris takes time. A jump to another place starts it afresh.
  function elapsed(camera: T.PerspectiveCamera, time: number) {
    const dt = (time - then) / 1000
    const jumped =
      !dazzled ||
      dt <= 0 ||
      dt > 1 ||
      // A click on the map flies at up to 900 m a second, and that is no jump.
      stood.distanceTo(camera.position) > 4 + 1000 * dt ||
      faced.angleTo(camera.quaternion) > 0.6
    then = time
    dazzled = true
    stood.copy(camera.position)
    faced.copy(camera.quaternion)
    uniforms.lapse.value = jumped ? -1 : dt
  }
  const whole = new T.Vector4(0, 0, 1, 1)
  const steady = steadyPass(uniforms)
  const larger = stretched()
  Object.assign(uniforms, steady.uniforms)
  let telling: ReturnType<typeof teller> | undefined, holding: ReturnType<typeof holder> | undefined
  const screen = new T.OrthographicCamera(),
    eye = new T.Vector3()
  const draw = (
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    strength: number,
    // How the eye opens: as one walks, for a new picture, or not at all for a part of the last one.
    opens: 'eases' | 'at once' | 'stays' = 'eases',
    sun?: T.Vector3,
    clear = 1,
    time = 0,
    part = whole,
    plate?: { light: LightPlate; held: number; paint: (draw: () => void) => void },
    // With how many dots the scene is drawn for one of the picture's, along each side.
    across = 1,
    // Whether this picture goes to the card in parts, as many as it takes turns of the screen, and is kept
    // with its depth to be moved (marquetry/beats.ts).
    parted?: { parts: number; keep(depth: T.Texture): void },
    // How bright the air is before far things, and its tint.
    air?: T.Vector3,
  ) => {
    if (sun) {
      const d = eye.copy(sun).transformDirection(camera.matrixWorldInverse)
      uniforms.sun.value.set(d.x, d.y, d.z, clear)
      uniforms.solarDirection.value.copy(sun)
      uniforms.cloudCover.value = 1 - clear
    } else uniforms.sun.value.set(0, 0, 1, 0)
    uniforms.recession.value = risen(camera.position.y)
    if (air) uniforms.skyHeld.value.copy(air)
    uniforms.turned.value.setFromMatrix4(camera.matrixWorld)
    uniforms.eye.value.copy(camera.position)
    // From the air crowns and shaded roofs fill most of the view, and a photographer
    // opens up a little for them. The iris takes it back over sunlit paving.
    const { y } = camera.position
    const above = 0.2 * T.MathUtils.smoothstep(y, 20, 120) - 0.1 * T.MathUtils.smoothstep(y, 130, 330)
    uniforms.looked.value.y = housed.value
    uniforms.aloft.value = T.MathUtils.smoothstep(y, 4, 24)
    // The rule of the one look sees for itself how much roof and crown the view holds.
    uniforms.gain.value = 2 ** (uniforms.looked.value.x > 0 ? above * housed.value : above)
    const { balance, depth, open, glance } = daylight
    // Under the trees the eye makes up for more of the missing light. Rooms and views
    // from the air keep what they had.
    const under = (1 - housed.value) * (1 - T.MathUtils.smoothstep(y, 6, 30))
    iris.material.uniforms.outside.value.set(
      2 ** open,
      2 ** (glance + under),
      0.5 + 0.6 * under,
      0.16 - 0.03 * under,
    )
    uniforms.tone.value.set(
      ...(balance.map((v) => v * look.exposure) as [number, number, number]),
      depth,
    )
    uniforms.strength.value = strength
    uniforms.part.value.copy(part)
    const gl = renderer.getContext() as WebGL2RenderingContext
    probe?.begin('scene', gl)
    const { width: wide, height: high } = renderer.domElement
    const fewer = larger.can(renderer) ? Math.min(1, across) : 1
    const width = Math.floor(wide * fewer),
      height = Math.floor(high * fewer)
    // Only the near-field contact pass samples the resolved depth.
    target.resolveDepthBuffer = strength > 0
    target.setSize(width, height)
    // Factor out the zero terms of the inverse perspective matrix for all
    // 17 taps. Include the off-axis principal point of archive crops.
    const m = camera.projectionMatrixInverse.elements
    uniforms.ray.value.set(2 * m[0], 2 * m[5], m[12] - m[0], m[13] - m[5])
    uniforms.depth.value.set(2 * m[11], m[15] - m[11])
    uniforms.pixels.value.set(1 / width, 1 / height)
    uniforms.dots.value.set(1 / wide, 1 / high)
    uniforms.focal.value = camera.projectionMatrix.elements[5] * height * 0.5
    renderer.setRenderTarget(target)
    drawGrain(fewer)
    const parting = parted && (gl.getExtension('MARQUETRY_card') as Card)
    // To find out what shows is one part, with all mirrors and shadows. The other is the picture itself, or
    // two with what is made of its dots.
    parting?.submit()
    parting?.apart(true)
    renderStatic(renderer, scene, camera)
    parting?.submit()
    parting?.apart(false)
    if (parting && parted!.parts > 2) parting.way.part()
    drawGrain(1)
    probe?.end()
    if (plate) {
      bare.setSize(width, height)
      plate.paint(() => {
        renderer.setRenderTarget(bare)
        renderStatic(renderer, scene, camera)
      })
      steady.reset()
      dazzled = false
      plated.show(renderer, plate.light, bare.texture, part, plate.held, camera.position.y)
      return
    }
    probe?.begin('contact', gl)
    // Without it nothing stands close to anything, which each dot sees at its first look.
    const cornered = strength > 0 && calmFair?.corners !== 0
    uniforms.shade.value = cornered ? shade.texture : bareShade
    if (cornered) {
      coarse.setSize(Math.ceil(width / 4), Math.ceil(height / 4))
      renderer.setRenderTarget(coarse)
      renderer.render(reduce, screen)
      shade.setSize(width, height)
      renderer.setRenderTarget(shade)
      renderer.render(occlude, screen)
    }
    if (!only) {
      calm.reverse()
      calm[0].setSize(width, height)
      uniforms.calm.value = calm[0].texture
      uniforms.stood.value = calm[1].texture
      renderer.setRenderTarget(calm[0])
      renderer.render(settle, screen)
      veil.setSize(Math.ceil(width / 8), Math.ceil(height / 8))
      renderer.setRenderTarget(veil)
      renderer.render(spread, screen)
    }
    if (opens === 'stays') dazzled = false
    else if (sun) {
      elapsed(camera, time)
      if (opens === 'at once') uniforms.lapse.value = -1
      if (!only) {
        renderer.setRenderTarget(disc)
        renderer.render(watch, screen)
      }
    } else {
      dazzled = false
      uniforms.lapse.value = -1
    }
    const [next, last] = eyes
    iris.material.uniforms.opened.value = last.texture
    const { share, opened } = roomEye(camera.position)
    uniforms.indoors.value = share
    // An eye that follows less stays nearer to what suits a street half in the sun.
    // In the calm fair it follows nothing, so the place alone sets it.
    const follows = calmFair ? 0 : (finish?.adapts ?? 1)
    const holds = uniforms.looked.value.x > 0 ? (1 - follows) * (1 - share) : 0
    const fixed = share + holds
    const street = sunnyEye / uniforms.looked.value.x
    iris.material.uniforms.settled.value.set(
      holds ? 2 ** ((share * Math.log2(opened) + holds * Math.log2(street)) / fixed) : opened,
      fixed,
    )
    // Where the place alone sets the eye, it is only asked again when that changes.
    const { settled } = iris.material.uniforms
    const same = !!calmFair && fixed === 1 && !probe?.light && settledBy.equals(settled.value)
    settledBy.copy(settled.value)
    const asks = opens !== 'stays' && !same
    if (asks) {
      if (fixed < 1 && uniforms.looked.value.x > 0 && uniforms.walk.value > 0) {
        showOf(spotted.geometry, seenOf(part))
        renderer.setRenderTarget(spots)
        renderer.render(spotted, screen)
      }
      if (calmFair) uniforms.lapse.value = -1
      renderer.setRenderTarget(next)
      renderer.render(iris, screen)
    }
    if (probe?.light)
      for (const [target, held] of [
        [next, probe.light.iris] as const,
        [disc, probe.light.glare] as const,
      ]) {
        holding ??= holder()
        holding.material.uniforms.held.value = held
        renderer.setRenderTarget(target)
        renderer.render(holding, screen)
      }
    if (!asks) uniforms.opened.value = last.texture
    else {
      uniforms.opened.value = next.texture
      eyes.reverse()
    }
    uniforms.drawn.value =
      width === wide && height === high ? target.texture : larger.lay(renderer, target, wide, high)
    uniforms.steady.value = only
      ? uniforms.drawn.value
      : steady.render(renderer, camera, wide, high, time, fewer)
    uniforms.crisp.value = only ? 0 : steady.crisp()
    finish?.before(renderer, camera, time / 1000)
    renderer.setRenderTarget(null)
    if (probe?.tells) {
      telling ??= teller(uniforms)
      telling.material.uniforms.light.value = probe.tells === 'light'
      renderer.render(telling, screen)
    } else {
      // Photographs may be read, and little else is as large as this picture. So nothing copies the rest.
      const card = gl.getExtension('MARQUETRY_card') as Card | null
      const straight = uniforms.walk.value > 0 && !!card?.straight(true)
      uniforms.over.value = straight ? -1 : 1
      renderer.render(quad, screen)
      if (straight) card!.straight(false)
    }
    parted?.keep(target.depthTexture!)
    probe?.end()
  }
  return Object.assign(draw, { finishWith })
}
// Metres along the line of sight, in 4094 steps of a logarithm from half a metre to 4 km, and 0 for
// the sky. src/loading/outlook.worker.ts reads it. Or the light: the iris in steps of a logarithm from 1/16
// to 16, and the share of the sun in sight.
function teller({ zBuffer, depth, opened, meter }: Record<string, T.IUniform>) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { zBuffer, depth, opened, meter, light: { value: false } },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform highp sampler2D zBuffer,opened,meter;uniform vec2 depth;uniform bool light;
   void main(){
    if(light){
     float iris=texelFetch(opened,ivec2(0),0).x;
     gl_FragColor=vec4(log2(iris)/8.+.5,texelFetch(meter,ivec2(0),0).x,0.,1.);
     return;
    }
    float z=texelFetch(zBuffer,ivec2(gl_FragCoord.xy),0).x;
    float metres=abs(1./(depth.x*z+depth.y));
    float n=z>=1.?0.:1.+floor(clamp(log2(metres/.5)/13.,0.,1.)*4094.+.5);
    gl_FragColor=vec4(floor(n/16.)/255.,mod(n,16.)/255.,0.,1.);
   }`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}
/** Fills a target with one number. */
function holder() {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { held: { value: 0 } },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'uniform float held;void main(){gl_FragColor=vec4(held,0.,0.,1.);}',
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** How bright the walk's sky or air is drawn. Rooms keep the older film, and with it the older sky. */
export const heldSky = (out = walkSky) => (lightKept ? T.MathUtils.lerp(out, 1, housed.value) : 1)

const look1 = (name: 'key' | 'adapt' | 'hold' | 'print') => globalLook[name].toFixed(5)

// Metres above the river at which haze has thinned to a third.
const hazeHeight = 250
// Lays the traced light of a photograph on the bare paint, with its haze, exposure and film.
function plateQuad(shared: Record<string, T.IUniform>) {
  const uniforms: Record<string, T.IUniform> = {
    ...shared,
    paint: { value: null },
    skyPart: { value: null },
    sunPart: { value: null },
    range: { value: null },
    window: { value: new T.Vector4(0, 0, 1, 1) },
    skyLight: { value: new T.Vector3() },
    sunLight: { value: new T.Vector3() },
    // Haze per metre, cloud, and mist on the ground.
    weather: { value: new T.Vector3() },
    held: { value: 1 },
    measured: { value: null },
  }
  const reading = `varying vec2 st;uniform sampler2D frame,paint,skyPart,sunPart,range;uniform highp sampler2D zBuffer;
   uniform vec2 depth;uniform float held;uniform vec3 weather;uniform vec4 ray,window;uniform vec3 skyLight,sunLight;
   const vec3 grey=vec3(.2126,.7152,.0722);
   float metres(vec2 at){
    return length(vec3(ray.xy*at+ray.zw,1.))/(depth.x*textureLod(zBuffer,at,0.).x+depth.y);
   }
   // The sixteen nearest dots of the plate. Only those at the depth of this one count, so
   // the light of a wall never spills over the edge of the thing in front of it.
   // Water and the far city are drawn ready lit, and the plate has a mark for them.
   bool ready;
   vec3 lightAt(vec2 here,float far){
    vec2 size=vec2(textureSize(range,0)),at=window.xy+here*window.zw;
    at=vec2(at.x,1.-at.y)*size-.5;
    vec2 base=floor(at),part=at-base;
    float deep=log2(clamp(far,.25,16000.)/.25)/16.;
    vec3 sum=vec3(0.),near=vec3(0.);float all=0.,best=9.;
    for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){
     ivec2 cell=ivec2(clamp(base+vec2(i,j),vec2(0.),size-1.));
     vec3 c=exp2(texelFetch(skyPart,cell,0).rgb*9.-8.)*skyLight+exp2(texelFetch(sunPart,cell,0).rgb*9.-8.)*sunLight;
     vec2 off=vec2(i,j)-part;
     vec2 told=texelFetch(range,cell,0).rg;
     float apart=abs(told.g-deep)*16.;
     float w=max(0.,1.-abs(off.x))*max(0.,1.-abs(off.y))+.002*exp(-dot(off,off));
     w*=1.-smoothstep(.05,.16,apart);
     sum+=c*w;all+=w;
     float cost=apart+.02*dot(off,off);
     if(cost<best){best=cost;near=c;ready=told.r>.5;}
    }
    if(all>.0005)return sum/all;
    // A leaf that has moved since the trace hangs before what was sky then, and would be black. It
    // takes the light of the nearest dot as far off as itself.
    if(best>.3)for(int ring=0;ring<6;ring++){
     for(int k=0;k<12;k++){
      float a=float(k)*.5236+float(ring)*.26;
      ivec2 cell=ivec2(clamp(at+3.*exp2(float(ring))*vec2(cos(a),sin(a)),vec2(0.),size-1.));
      vec2 told=texelFetch(range,cell,0).rg;
      float apart=abs(told.g-deep)*16.;
      if(told.r>.5||apart>=best)continue;
      best=apart;ready=false;
      near=exp2(texelFetch(skyPart,cell,0).rgb*9.-8.)*skyLight+exp2(texelFetch(sunPart,cell,0).rgb*9.-8.)*sunLight;
     }
     if(best<.3)break;
    }
    return near;
   }
`
  const flat = 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}'
  // Two dots: the exposure and the brightness of the drawn sky, then the tone of its lower part.
  const meter = new T.WebGLRenderTarget(2, 1, {
    type: T.HalfFloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthBuffer: false,
  })
  uniforms.measured.value = meter.texture
  const { measured: _, ...without } = uniforms
  const measure = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: without,
      depthTest: false,
      depthWrite: false,
      vertexShader: flat,
      fragmentShader: `${reading}
   float seen[768];
   // The brightness that a share of the marked dots stays under.
   float under(float share,float count,float side){
    float low=-10.,high=6.;
    for(int k=0;k<14;k++){
     float mid=.5*(low+high),bright=exp2(mid),n=0.;
     for(int i=0;i<768;i++)n+=seen[i]*side>0.&&seen[i]*side<=bright?1.:0.;
     if(n<share*count)low=mid;else high=mid;
    }
    return exp2(high);
   }
   void main(){
    float ground=0.,open=0.,sum=0.;vec3 low=vec3(0.);float lows=0.;
    for(int i=0;i<768;i++){
     vec2 at=(vec2(i%32,i/32)+.5)/vec2(32.,24.);
     vec3 full=textureLod(frame,at,0.).rgb;
     if(textureLod(zBuffer,at,0.).x>=1.){
      float l=max(dot(full,grey),1e-4);
      seen[i]=-l;open++;
      float w=exp(-6.*max(0.,ray.y*at.y+ray.w));
      low+=full*w;lows+=w;
      continue;
     }
     vec3 p=textureLod(paint,at,0.).rgb;
     vec3 light=lightAt(at,metres(at));
     float l=max(1e-4,dot(ready?full*.66/.8:p*light,grey));
     seen[i]=l;ground++;sum+=log(l+.01);
    }
    float sky=open>3.?max(.05,under(.9,open,-1.)):.8;
    if(gl_FragCoord.x>1.){gl_FragColor=vec4(open>3.?low/lows:vec3(0.),1.);return;}
    float middle=exp(sum/max(ground,1.)),bright=under(.88,ground,1.);
    float even=${look1('key')}/middle*pow(middle/.2,1.-${look1('adapt')});
    // Where the sky shows, it holds the exposure down, as does a patch of sun.
    if(open<.03*768.){
     float print=min(${look1('print')}/bright,2.*${look1('print')}/under(.97,ground,1.));
     even=pow(pow(even,4.)+pow(print,4.),.25);
    }
    gl_FragColor=vec4(pow(pow(even,-4.)+pow(${look1('hold')}/bright,-4.),-.25),sky,0.,1.);
   }`,
    }),
  )
  const sheet = new T.Mesh(
    measure.geometry,
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: flat,
      fragmentShader: `${reading}
   uniform highp sampler2D measured;
   ${filmGLSL}
   vec3 veiled(vec3 c){return mix(c,vec3(dot(c,grey))*vec3(1.02,1.,.95),.6*weather.y)*1.2;}
   void main(){
    vec4 told=texelFetch(measured,ivec2(0),0);
    vec3 below=texelFetch(measured,ivec2(1,0),0).rgb;
    vec3 air=dot(below,grey)>0.?veiled(below/told.y)*.8:skyLight*(.62+.08*sunLight.g)*vec3(1.03,1.,.93);
    vec3 full=textureLod(frame,st,0.).rgb,c=full/told.y;
    // The drawn sky has the haze of a clear day in it already.
    // Beside 136 plates our skies came out 18 of 255 too dark, but not the ones under full cloud.
    if(textureLod(zBuffer,st,0.).x>=1.)c=(1.55-.55*smoothstep(.55,.9,weather.y))*mix(air,veiled(c),exp(-max(0.,weather.x-.00025)*1500.));
    else{
     vec3 p=textureLod(paint,st,0.).rgb;
     float far=metres(st);
     vec3 light=lightAt(st,far);
     if(ready)c*=.66;
     else{
      // Dark glass and lacquer show what the scene drew in them. That is brighter than dull paint
      // as dark as this could be in full sun, or a dark wall would turn blotchy (A48037S).
      float dull=dot(p*(skyLight+sunLight),grey)+.002;
      float mirrored=(1.-smoothstep(.02,.05,max(p.r,max(p.g,p.b))))*smoothstep(1.,2.,dot(c,grey)/dull);
      // The drawn sky is held down and greyed under cloud, what mirrors it isn't, and shone like a
      // lamp there (A45409S).
      vec3 shine=mix(c,vec3(dot(c,grey))*vec3(1.02,1.,.95),.6*weather.y)*held;
      c=mix(p*light,max(p*light,shine*1.08),mirrored);
     }
     c=mix(air,c,exp(-weather.x*max(0.,far-60.)));
     // Mist is lit by the shaded wood round it, as in renderer/air.ts.
     c=mix(vec3(.80,.86,.90)*.25,c,exp(-weather.z*far*far/(far+30.)));
    }
    gl_FragColor=vec4(lookFilm(max(c,0.)*told.x),1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  measure.frustumCulled = sheet.frustumCulled = false
  const screen = new T.OrthographicCamera()
  return {
    show(
      renderer: T.WebGLRenderer,
      plate: LightPlate,
      paint: T.Texture,
      window: T.Vector4,
      held: number,
      height: number,
    ) {
      const { sun, sky } = dayLight(plate.up, plate.weather.cloud)
      uniforms.paint.value = paint
      uniforms.skyPart.value = plate.sky
      uniforms.sunPart.value = plate.sun
      uniforms.range.value = plate.depth
      uniforms.window.value.copy(window)
      uniforms.held.value = held
      uniforms.skyLight.value.fromArray(sky)
      uniforms.sunLight.value.fromArray(sun)
      // Haze lies low. This is its mean on the way down to the ground.
      const rise = Math.max(height, 0.1) / hazeHeight
      uniforms.weather.value.set(
        (plate.weather.haze * (1 - Math.exp(-rise))) / rise,
        plate.weather.cloud,
        plate.weather.mist ?? 0,
      )
      renderer.setRenderTarget(meter)
      renderer.render(measure, screen)
      renderer.setRenderTarget(null)
      renderer.render(sheet, screen)
    },
  }
}
