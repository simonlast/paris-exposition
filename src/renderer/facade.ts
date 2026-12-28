import * as T from 'three'
import { file } from '../loading/files.ts'
import { finishes, steps } from '../kit/finishes.ts'
import { onlyOnCard } from './pictures.ts'
import { loadScans, scanGLSL } from './scans.ts'
import { arrive } from '../loading/arrive.ts'

// Building surfaces for every part placed by the kit. One program covers
// plaster, stone, timber, zinc, slate, paint, gilding and glazing, so adding
// a finish does not add a draw call.
const size = 1024
const layers = 5

async function strip(name: string) {
  const response = await arrive(file('./bridge/' + name + '.webp'))
  if (!response.ok) throw Error('Cannot load ' + name)
  return createImageBitmap(await response.blob(), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  })
}

// Only the green of the broad marks is read. The other three channels carry a scan of
// floated plaster, so that it costs no picture of its own: tone, slope to the right and
// slope upwards. See tools/plaster_scan.py.
async function trowelled(marks: HTMLCanvasElement, linear: Uint8Array) {
  const response = await arrive(file('./south/plaster-scan.webp'))
  if (!response.ok) throw Error('Cannot load the plaster')
  const strip = await createImageBitmap(await response.blob(), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  })
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const square = (picture: CanvasImageSource, k: number, from: number) => {
    ctx.drawImage(picture, 0, k * from, from, from, 0, 0, size, size)
    return ctx.getImageData(0, 0, size, size).data
  }
  const packed = new Uint8Array(size * size * 4)
  const [broad, tone, right, up] = [
    square(marks, 0, marks.width),
    ...[0, 1, 2].map((k) => square(strip, k, size)),
  ]
  for (let i = 0; i < packed.length; i += 4) {
    packed[i] = (tone[i] * tone[i]) / 255 + 0.5
    packed[i + 1] = linear[broad[i + 1]]
    packed[i + 2] = right[i]
    packed[i + 3] = up[i]
  }
  strip.close()
  const wear = new T.DataTexture(packed, size, size)
  wear.magFilter = T.LinearFilter
  wear.minFilter = T.LinearMipmapLinearFilter
  wear.generateMipmaps = true
  wear.anisotropy = 8
  wear.needsUpdate = true
  return wear
}

// Both strips stack one square per layer. Relief keeps X beside Y in grey.
// See tools/surfaces.py for the sources.
export async function loadFacade() {
  const stone = loadScans('./south/stone-scans.webp')
  const [colour, relief] = await Promise.all([strip('facade'), strip('facade-relief')])
  const canvas = document.createElement('canvas')
  canvas.width = 3 * size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  // One read per pixel returns the tone and both slopes. The scans are almost
  // neutral once divided by their mean, so a single tone is enough.
  const linear = Uint8Array.from(
    { length: 256 },
    (_, i) => 255 * new T.Color().setRGB(i / 255, 0, 0, T.SRGBColorSpace).r + 0.5,
  )
  const grain = new Uint8Array(size * size * 4 * layers)
  let k = 0
  for (let i = 0; i < layers; i++) {
    ctx.drawImage(colour, 0, i * size, size, size, 0, 0, size, size)
    ctx.drawImage(relief, 0, i * size, 2 * size, size, size, 0, 2 * size, size)
    const { data } = ctx.getImageData(0, 0, 3 * size, size)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const p = (y * 3 * size + x) * 4
        grain[k++] = linear[data[p + 1]]
        grain[k++] = data[p + 4 * size]
        grain[k++] = data[p + 8 * size]
        grain[k++] = 255
      }
  }
  // Broad marks are metres wide. Overlay a small copy of the brushed coat and
  // its quarter turn, so one cheap read has no obvious direction.
  canvas.width = canvas.height = 256
  ctx.imageSmoothingQuality = 'high'
  const coat = () => ctx.drawImage(colour, 0, (layers - 1) * size, size, size, 0, 0, 256, 256)
  coat()
  ctx.globalAlpha = 0.5
  ctx.setTransform(0, 1, 1, 0, 0, 0)
  coat()
  const wear = await trowelled(canvas, linear)
  wear.wrapS = wear.wrapT = T.RepeatWrapping
  colour.close()
  relief.close()
  const scans = new T.DataArrayTexture(grain, size, size, layers)
  scans.wrapS = scans.wrapT = T.RepeatWrapping
  scans.magFilter = T.LinearFilter
  scans.minFilter = T.LinearMipmapLinearFilter
  scans.generateMipmaps = true
  scans.anisotropy = 4
  scans.needsUpdate = true
  return { scans: onlyOnCard(scans), wear, stone: await stone }
}
export type Facade = Awaited<ReturnType<typeof loadFacade>>

// The room, curtains and goods behind each pane are the costliest pixels here.
// Set this to false for plain dark glass that keeps its sash and reflection.
const rooms = true

const constants = Object.entries(finishes)
  .map(([name, id]) => `#define ${name.toUpperCase()} ${id}`)
  .join('\n')

const vertexHead = `
flat varying vec4 vPart;   // half size in metres, seed
flat varying vec2 vKind;   // finish, is a box
flat varying mat3 vFrame;  // part to view
varying vec3 vSpot;        // metres from the centre of the part
varying vec3 vPlace;       // metres along the part's axes, shared by a building
varying vec3 vSide;        // normal in the part's axes
`
const vertexBody = `
#include <project_vertex>
{
  mat4 pose=modelMatrix*instanceMatrix;
  vec3 span=vec3(length(pose[0].xyz),length(pose[1].xyz),length(pose[2].xyz));
  mat3 axes=mat3(pose[0].xyz/span.x,pose[1].xyz/span.y,pose[2].xyz/span.z);
  float code=floor(fract(instanceColor.r*${steps}.)*32.);
  vKind=vec2(mod(code,16.),step(16.,code));
  vPart=vec4(.5*span,fract(sin(dot(pose[3].xyz,vec3(12.99,78.23,37.72)))*4375.5));
  vSpot=transformed*span;
  vPlace=transpose(axes)*(pose*vec4(transformed,1.)).xyz;
  vSide=normal;
  vFrame=mat3(viewMatrix)*axes;
}
`

const fragmentHead = `
${constants}
${rooms ? '#define ROOMS' : ''}
uniform mediump sampler2DArray facadeScans;
uniform sampler2D wear;
uniform sampler2D stoneScans;
${scanGLSL}
flat varying vec4 vPart;
flat varying vec2 vKind;
flat varying mat3 vFrame;
varying vec3 vSpot, vPlace, vSide;

float dice(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 onFace(vec3 p,int axis){return axis==0?p.zy:(axis==1?p.xz:p.xy);}
float grain3(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 a=vec4(dice(i.xy+i.z*37.),dice(i.xy+vec2(1.,0.)+i.z*37.),dice(i.xy+vec2(0.,1.)+i.z*37.),dice(i.xy+1.+i.z*37.));
  float z=i.z*37.+37.;
  vec4 b=vec4(dice(i.xy+z),dice(i.xy+vec2(1.,0.)+z),dice(i.xy+vec2(0.,1.)+z),dice(i.xy+1.+z));
  vec4 c=mix(a,b,f.z);
  return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);
}
// A crease where smooth noise crosses its middle. w is its half width.
float crease(float n,float w){return 1.-smoothstep(0.,w,abs(n-.5));}
// Coverage of a line of half width w at distance d, no narrower than a pixel
// and paler by the same factor.
float hairline(float d,float w,float px){
  float wide=max(w,.6*px);
  return (1.-smoothstep(wide-.5*px,wide+.5*px,d))*w/wide;
}
`

// Rays continue through the flat panel, so each window gains a reveal, a sash
// with glazing bars, curtains and a room. p is metres from the centre of the
// opening, ray and sun have z running into the building.
const windowGLSL = `
struct Pane{vec3 tone;vec3 slope;float sun;float clear;};
bool inside(vec2 p,vec2 h){return all(lessThan(abs(p),h));}
float bars(vec2 p,vec2 h,vec2 count,float shop,float px){
  vec2 edge=h-abs(p);
  float d=min(edge.x,edge.y)-(shop>.5?.045:.06);
  float mask=1.-smoothstep(-.5*px,.5*px,d);
  vec2 q=(p+h)/(2.*h)*count;
  vec2 gap=abs(fract(q+.5)-.5)*2.*h/count;
  if(count.x>1.) mask=max(mask,hairline(gap.x,shop>.5?.022:.019,px));
  if(shop>.5) mask=max(mask,hairline(abs(p.y-.46*h.y),.028,px));
  else if(count.y>1.) mask=max(mask,hairline(gap.y,.016,px));
  return mask;
}
Pane openPane(vec2 p,vec2 h,vec3 ray,vec3 sun,float seed,float shop,float px){
  Pane o;o.slope=vec3(0.,0.,1.);o.sun=0.;o.clear=0.;
  vec3 sash=shop>.5?vec3(.085,.062,.045):vec3(.50,.47,.39);
  float sunny=step(.02,sun.z);
  vec2 slant=sun.xy/max(.02,sun.z);
  // Solid panel below a shop window.
  float riser=shop>.5?min(.55,.36*h.y):0.;
  float deep=min(.17,.16*min(h.x,h.y));
  vec2 lean=ray.xy/max(.05,ray.z);
  vec2 q=p+lean*deep;
  if(!inside(q,h)){
    // The side of the opening. Take whichever wall the ray meets first.
    // A level ray has to choose a wall too, or the row of the horizon burns white.
    vec2 way=vec2(ray.x<0.?-1.:1.,ray.y<0.?-1.:1.);
    vec2 reach=(h-p*way)/max(abs(ray.xy),vec2(1e-5));
    bool jamb=reach.x<reach.y;
    float z=min(reach.x,reach.y)*ray.z;
    o.slope=jamb?vec3(-way.x,0.,0.):vec3(0.,-way.y,0.);
    vec2 hit=p+lean*z;
    vec2 from=hit+slant*z*.98;
    o.sun=sunny*float(inside(from,h+.001));
    o.tone=vec3(.60,.56,.47)*mix(1.,.62,z/deep);
    return o;
  }
  vec2 from=q+slant*deep;
  vec2 rim=smoothstep(vec2(-.012),vec2(.012),h-abs(from));
  float lit=sunny*rim.x*rim.y;
  if(q.y<riser-h.y){
    vec2 cell=vec2(max(1.,floor(h.x/.45+.5)),1.);
    vec2 w=vec2(h.x,.5*riser)/cell;
    vec2 e=w-abs(mod(q+h,2.*w)-w);
    float d=min(e.x,e.y);
    float bead=smoothstep(.05,.05+px,d)-smoothstep(.068,.068+px,d);
    o.tone=sash*(1.-.45*bead);o.sun=lit;
    return o;
  }
  vec2 mid=vec2(0.,.5*riser), size=h-mid;
  vec2 count=shop>.5?vec2(max(1.,floor(size.x/.8+.5)),1.)
    :vec2(2.*max(1.,floor(size.x/.75+.5)),max(1.,floor(2.*size.y/.85+.5)));
  float front=bars(q-mid-lean*.032,size,count,shop,px);
  float back=bars(q-mid,size,count,shop,px);
  float wood=max(front,back);
  vec3 woodTone=sash*mix(.42,1.,front/max(wood,.001));

  // Behind the glass. Everything here is lit through the opening.
  vec3 room=vec3(.045);float patchSun=0.;
  #ifdef ROOMS
  float below=shop>.5?h.y-riser:h.y+.35;
  vec3 halfRoom=vec3(h.x+.7,0.,shop>.5?1.25:4.4);
  float tx=(halfRoom.x*sign(ray.x)-q.x)/(ray.x+1e-5);
  float ty=ray.y<0.?(-below-q.y)/min(-1e-5,ray.y):(h.y+.2-q.y)/max(1e-5,ray.y);
  float tz=halfRoom.z/max(.05,ray.z);
  float t=min(tz,min(tx,ty));
  vec3 hit=vec3(q,0.)+ray*t;
  float s1=fract(seed*17.3),s2=fract(seed*53.7),s3=fract(seed*91.1);
  vec3 wall=mix(vec3(.46,.40,.30),mix(vec3(.24,.29,.27),vec3(.40,.25,.20),s2),step(.45,s1));
  float shade=1./(1.+1.3*hit.z*hit.z/max(.5,h.y));
  if(t==ty&&ray.y<0.){
    wall=shop>.5?vec3(.40,.35,.27)
      :vec3(.30,.19,.11)*(.82+.3*step(.5,fract(hit.x*4.+floor(hit.z*2.)*.5)));
    vec2 patch0=hit.xy+slant*hit.z;
    patchSun=sunny*float(inside(patch0-mid,size-.05))*(1.-.8*bars(patch0-mid,size,count,shop,.02));
    patchSun*=max(0.,sun.y)/max(.15,sun.z);
  }else if(t==ty) wall=vec3(.58,.55,.48);
  else if(shop>.5){
    // Draped backing to the display.
    float fold=sin(hit.x*21.+hit.z*17.+2.*sin(hit.x*4.+seed*6.));
    wall=mix(vec3(.38,.33,.25),mix(vec3(.14,.17,.20),vec3(.30,.10,.09),s2),step(.5,s1))*(.72+.28*fold);
  }else{
    // Doorway or cupboard on the far wall, a dado and a picture rail.
    float door=step(abs(hit.x-(s3-.5)*h.x*1.5),.5)*step(hit.y,1.9-below);
    wall*=1.-.55*door;
    wall*=mix(.66,1.,step(.95-below,hit.y));
  }
  room=wall*shade*(shop>.5?.62:.46);
  patchSun*=shop>.5?.5:.55;
  if(shop>.5){
    // Goods stand on the shelf. Turned profiles catch light on one side.
    vec2 g=q+lean*.42;
    float cell=.46+.24*s3;
    float i=floor(g.x/cell);
    float a=dice(vec2(i,seed*97.)),b=dice(vec2(seed*41.,i+3.));
    float tall=.18+.5*a*a;
    float y=(g.y+below)/tall;
    float r=(.25+.75*sin(clamp(y*2.6+.35+b,0.,3.1)))*(.07+.06*b);
    if(b>.72) r=.11+.05*a;
    float x=(g.x-(i+.5+.5*(b-.5))*cell)/r;
    if(a>.12&&y>0.&&y<1.&&abs(x)<1.){
      vec3 glaze=mix(vec3(.62,.55,.42),mix(vec3(.12,.24,.27),vec3(.42,.16,.09),fract(a*7.)),step(.4,fract(b*5.)));
      room=glaze*(.24+.5*smoothstep(.12,.03,abs(x+.35))*step(.4,a)+.60*sqrt(1.-x*x)*(.6+.4*x*sign(slant.x+.01)));
      patchSun=0.;
    }
  }else{
    // Net curtains to the sides, or a roller blind.
    vec2 c=q+lean*.11;
    float drawn=mix(.30,.62,s2)*h.x;
    float net=step(.38,s1)*smoothstep(0.,.03,abs(c.x)-(h.x-drawn+.05*sin(c.y*1.7+seed*9.)));
    float fold=.5+.5*sin(c.x*58.+2.4*sin(c.x*9.+seed*20.)+.5*c.y);
    float blind=step(s1,.22)*step(h.y*(1.-2.*mix(.22,.6,s3)),c.y);
    float cloth=max(net*.86,blind*.96)*step(abs(c.x),h.x);
    vec3 linen=vec3(.70,.64,.51)*(blind>.5?.55:.30+.30*fold);
    room=mix(room,linen,cloth);
    patchSun=mix(patchSun,lit*(blind>.5?.55:.30+.35*fold),cloth);
  }
  #endif
  o.tone=mix(room,woodTone,wood);
  o.sun=mix(patchSun,lit*mix(.35,1.,front/max(wood,.001)),wood);
  o.clear=1.-wood;
  return o;
}
`

const surface = `
#include <color_fragment>
int kind=int(vKind.x+.5);
float whiteness=smoothstep(.56,.70,vColor.g);
bool box=vKind.y>.5;
vec3 facing=abs(vSide);
// On a round shaft the plane of the scan changes grain by grain, not along a ruled line.
if(!box) facing+=.16*(scanDice(floor(vPlace.xz*110.)+floor(vPlace.y*110.)*vec2(7.,3.)).x-.5)*vec3(1.,0.,-1.);
int axis=facing.x>max(facing.y,facing.z)?0:(facing.y>facing.z?1:2);
vec3 along=axis==0?vec3(0.,0.,1.):vec3(1.,0.,0.);
vec3 across=axis==1?vec3(0.,0.,1.):vec3(0.,1.,0.);
vec2 uv=onFace(vPlace,axis);
vec2 spot=onFace(vSpot,axis);
vec2 reach=onFace(vPart.xyz,axis);
vec2 dx=onFace(dFdx(vPlace),axis),dy=onFace(dFdy(vPlace),axis);
float px=max(length(dx),length(dy));
// Where the face sits in the world.
vec3 upward=transpose(vFrame)*viewMatrix[1].xyz;
vec3 world=transpose(mat3(viewMatrix))*(vFrame*vPlace);
float level=dot(vSide,upward);
float upright=1.-smoothstep(.55,.8,abs(level));

vec3 bump=vec3(0.);
vec3 turned=vec3(0.);
float finishRough=-1.,finishMetal=0.,sunShare=1.,clearGlass=0.;

if(kind==LEAVES){
  // Two layers of leaves the size of box, each turned and tilted its own way, with dark gaps.
  // Bare, the heart of a hedge was a smooth board with a few leaves on it (A45607S, A45409S).
  finishRough=.62;
  float shoots=.7+.6*grain3(vPlace*9.);
  float near=1.-smoothstep(.009,.026,px);
  vec3 leaf=vec3(1.);
  if(near>0.){
    float top=0.,tone=.3;
    vec2 tilt=vec2(0.);
    for(int k=0;k<2;k++){
      vec2 at=uv/(k==0?.031:.025)+vec2(19.7,7.3)*float(k);
      vec2 corner=floor(at-.5);
      for(int i=0;i<4;i++){
        vec2 id=corner+vec2(mod(float(i),2.),floor(.5*float(i)));
        float a=dice(id+vPart.w*37.),b=dice(id.yx+5.);
        vec2 d=at-id-.5-.5*(vec2(a,b)-.5);
        float turn=6.28*fract(7.*a+3.*b);
        vec2 axis=vec2(cos(turn),sin(turn));
        d=vec2(dot(d,axis)/.78,dot(d,vec2(-axis.y,axis.x))/.46);
        float rank=.05+fract(5.*b+11.*a)+float(k)*.4;
        if(dot(d,d)<1.&&rank>top){
          top=rank;
          tone=.55+1.25*fract(13.*a+b)*fract(3.*a+9.*b)+.3*float(k);
          tilt=vec2(cos(5.*turn),sin(5.*turn))*.55+axis.yx*d.y*.3;
        }
      }
    }
    leaf=mix(leaf,vec3(tone),near);
    bump=(along*tilt.x+across*tilt.y)*near;
  }
  diffuseColor.rgb*=shoots*leaf;
}else if(kind!=PLAIN){
  float layer=0.,scale=.8,relief=1.,tint=1.;
  vec2 shift=vec2(0.);
  vec2 grainUV=uv;
  float tone=0.,joint=0.;
  finishRough=.9;
  bool glazed=box&&axis!=1&&(kind==WINDOW||kind==SHOPFRONT)&&min(reach.x,reach.y)>.17;
  // The edge of a glazing panel is a painted frame.
  int skin=glazed?kind:((kind==WINDOW||kind==SHOPFRONT)&&box?PAINT:kind);

  if(glazed){
    vec3 outward=cross(along,across);
    outward*=sign(dot(outward,vSide));
    vec3 look=transpose(vFrame)*normalize(-vViewPosition);
    vec3 ray=vec3(dot(look,along),dot(look,across),max(.03,-dot(look,outward)));
    vec3 toSun=vec3(0.,1.,.5);
    #if NUM_DIR_LIGHTS > 0
      vec3 s=transpose(vFrame)*directionalLights[0].direction;
      toSun=vec3(dot(s,along),dot(s,across),dot(s,outward));
    #endif
    Pane pane=openPane(spot,reach,ray,toSun,vPart.w,kind==SHOPFRONT?1.:0.,px);
    diffuseColor.rgb=pane.tone;
    turned=along*pane.slope.x+across*pane.slope.y+outward*pane.slope.z;
    sunShare=pane.sun;
    clearGlass=pane.clear;
    finishRough=mix(.55,.05,clearGlass);
    // Drawn sheet glass is never quite flat.
    if(clearGlass>0.&&px<.03){
      vec2 wave=textureGrad(facadeScans,vec3(uv*.21+vPart.w,4.),dx*.21,dy*.21).gb-.5;
      bump=(along*wave.x+across*wave.y)*.03*clearGlass;
    }
  }else{
    if(kind==WINDOW) diffuseColor.rgb=vec3(.50,.47,.39);
    if(kind==SHOPFRONT) diffuseColor.rgb=vec3(.085,.062,.045);
    if(skin==PLASTER){
      // Staff panels, fitted to whole numbers across each face.
      if(box){
        vec2 count=max(vec2(1.),floor(2.*reach/vec2(2.7,2.2)+.5));
        vec2 cell=2.*reach/count,at=spot+reach;
        vec2 id=floor(at/cell);
        vec2 d=min(mod(at,cell),cell-mod(at,cell));
        vec2 rim=step(vec2(.03),reach-abs(spot));
        d+=1.-rim;
        joint=hairline(min(d.x,d.y),.0022,px);
        tone=(dice(id+vPart.w*71.)-.5)*.10;
        shift=vec2(dice(id+3.),dice(id+vPart.w*31.));
        if(px<.012) bump+=(along*(dice(id+7.)-.5)+across*(dice(id+11.)-.5))*.012;
      }
      scale=.62;relief=.9;finishRough=.93;
    }else if(skin==COAT){
      // Staff leaves its mould smooth. Low sun turned more relief into roughcast.
      scale=.9;relief=.2;tint=.35;finishRough=.93;
      // A shade off white, or it burns out in full sun.
      diffuseColor.rgb*=.92;
    }else if(skin==MARBLE){
      relief=.08;tint=.03;finishRough=.3;
      // One block of marble through the whole building, so veins pass round
      // corners and from flute to flute. They lie aslant, as in plate 194.
      vec3 bed=world-vec3(40.,0.,228.);
      vec3 q=bed-.86*vec3(.46,.76,.46)*dot(bed,vec3(.46,.76,.46));
      // Rough the bed at several sizes so that veins break and fork.
      float drift=grain3(q*1.3+7.);
      float rough=.55*grain3(bed*6.+3.)+.3*grain3(bed*13.+9.)+.15*grain3(bed*29.);
      float close=1.-smoothstep(.012,.05,px);
      if(vColor.g>.75){
        float swell=smoothstep(.25,.75,grain3(bed*1.9+40.));
        float broad=crease(grain3(q*3.4+1.5*drift+.62*rough),.02+.07*swell);
        float fine=crease(grain3(q*8.7+1.6*drift+1.1*rough+11.),.05);
        float smoke=smoothstep(.45,.9,grain3(q*4.4+1.2*drift+.8*rough+31.));
        diffuseColor.rgb*=1.-vec3(.19,.175,.15)*broad*(.2+.8*swell)-vec3(.08,.074,.062)*fine*mix(.4,1.,close)*(1.-.6*swell)-vec3(.09,.083,.07)*smoke;
        if(box){
          // Slabs about 1.4 m long.
          vec2 count=max(vec2(1.),floor(2.*reach/vec2(1.4,.95)+.5));
          vec2 slab=2.*reach/count,at=spot+reach;
          vec2 d=min(mod(at,slab),slab-mod(at,slab))+1.-step(vec2(.02),reach-abs(spot));
          joint=.7*hairline(min(d.x,d.y),.0015,px);
          tone=(dice(floor(at/slab)+vPart.w*71.)-.5)*.05;
        }
      }else{
        // Breccia: angular pieces in a darker net.
        vec3 cell=bed*10.+3.2*rough+.8*drift;
        vec3 home=floor(cell);
        float d1=9.,d2=9.,own=0.;
        for(int k=0;k<27;k++){
          vec3 o=home+vec3(float(k%3)-1.,float((k/3)%3)-1.,float(k/9)-1.);
          vec3 at=o+.15+.7*vec3(dice(o.xy+o.z*7.),dice(o.yz+o.x*11.+3.),dice(o.zx+o.y*13.+5.));
          float d=distance(at,cell);
          if(d<d1){d2=d1;d1=d;own=dice(o.xz+o.y*17.);}else d2=min(d2,d);
        }
        float net=1.-smoothstep(.0,.03+.17*grain3(bed*4.)*rough*1.6,d2-d1);
        diffuseColor.rgb*=(.9+.1*own*close+.1*drift)*(1.-vec3(.34,.37,.39)*net*(.35+.65*drift)*mix(.5,1.,close));
      }
    }else if(skin==STAFF){
      // Plates about 2.4 by 1.45 m. The joints were stopped with plaster and
      // washed over, so most show only as a faint raised band. Some opened.
      scale=.95;relief=1.7;tint=1.25;finishRough=1.;
      if(box){
        vec2 count=max(vec2(1.),floor(2.*reach/vec2(2.4,1.45)+.5));
        vec2 cell=2.*reach/count,at=spot+reach;
        vec2 id=floor(at/cell),f=mod(at,cell);
        vec2 d=min(f,cell-f);
        d+=9.*(1.-step(vec2(.03),reach-abs(spot)));
        bool level0=d.y<d.x;
        float gap=level0?d.y:d.x;
        vec2 line=level0?vec2(floor(at.x/cell.x),floor(at.y/cell.y+.5)):vec2(floor(at.x/cell.x+.5),floor(at.y/cell.y));
        float luck=dice(line+vec2(vPart.w*61.,level0?3.:17.));
        float run=level0?at.x:at.y;
        // How far along the joint the stopping has fallen out.
        float open=step(.40,luck)*smoothstep(.40,.52,textureGrad(wear,vec2(run*.21+luck*7.,luck),vec2(px*.21,0.),vec2(0.)).g);
        // A joint wanders a little from the string line.
        float drift=.004*sin(run*5.+luck*40.);
        joint=open*hairline(abs(gap+drift),level0?.0045:.003,px);
        float band=(1.-smoothstep(.02,.065,gap))*(1.-smoothstep(.01,.05,px));
        tone=(dice(id+vPart.w*71.)-.5)*.15+.05*(luck-.35)*band;
        shift=vec2(dice(id+3.),dice(id+vPart.w*31.));
        // No two plates were hung in quite the same plane.
        bump+=(along*(dice(id+7.)-.5)+across*(dice(id+11.)-.5))*.035;
      }
      // Hollows and floated patches a hand to an arm wide.
      if(px<.09){
        float keep=1.-smoothstep(.03,.09,px);
        vec3 wave=textureGrad(facadeScans,vec3(uv*.17+shift,4.),dx*.17,dy*.17).rgb;
        bump+=(along*(wave.g-.5)+across*(wave.b-.5))*.5*keep;
        // Strokes of the float, crossing, paler where the wash lay thick.
        vec3 stroke=textureGrad(facadeScans,vec3(uv.yx*.52+shift,4.),dx.yx*.52,dy.yx*.52).rgb;
        bump+=(along*(stroke.b-.5)+across*(stroke.g-.5))*.45*keep;
        tone+=keep*((wave.r*2.-1.)*.26+(stroke.r*2.-1.)*.42);
      }
    }else if(skin==CAST){
      // Cast in pieces a metre wide, with tight joints (A45501S). The pores,
      // the grit and the slow stains are scanned. The rain is drawn below.
      scale=.62;relief=.5;tint=.3;finishRough=.95;
      if(axis!=1){
        vec2 cell=box?2.*reach/max(vec2(1.),floor(2.*reach/vec2(1.02,1.5)+.5)):vec2(1.02,1.62);
        vec2 at=box?spot+reach:uv+vec2(.31,0.),id=floor(at/cell),f=mod(at,cell),d=min(f,cell-f);
        if(box) d+=1.-step(vec2(.02),reach-abs(spot));
        joint=.8*max(hairline(d.x,.0016,px),.6*hairline(d.y,.0016,px));
        tone=(dice(id+floor(vPart.w*71.))-.5)*.12;
        shift=vec2(dice(id+3.),dice(id+31.));
        if(px<.02) bump+=(along*(dice(id+7.)-.5)+across*(dice(id+11.)-.5))*.014;
      }
    }else if(skin==STONE){
      layer=1.;scale=.42;relief=.75;finishRough=.86;
      if(box){
        float rows=max(1.,floor(2.*reach.y/(reach.x<.12?1.9:.40)+.5));
        float course=2.*reach.y/rows;
        // A mullion or string course comes in longer lengths.
        float columns=max(1.,floor(2.*reach.x/(reach.y<.12?1.9:.86)+.5));
        float block=2.*reach.x/columns;
        vec2 at=spot+reach;
        float row=floor(at.y/course);
        float bond=columns>1.?.5*mod(row,2.):0.;
        float u=at.x/block+bond;
        vec2 id=vec2(floor(u),row);
        vec2 f=vec2(fract(u)*block,at.y-row*course);
        vec2 d=min(f,vec2(block,course)-f);
        d+=1.-step(vec2(.02),reach-abs(spot));
        joint=hairline(min(d.x,d.y),.003,px);
        tone=(dice(id+vPart.w*57.)-.5)*.13;
        shift=vec2(dice(id+5.),dice(id+vPart.w*13.));
        // Softened arrises either side of the mortar.
        float w=max(.009,px);
        vec2 fall=max(vec2(0.),1.-d/w)*.009/w;
        bump-=.55*(along*fall.x*sign(.5*block-f.x)+across*fall.y*sign(.5*course-f.y));
      }
    }else if(skin==TIMBER||skin==PAINT){
      bool tallFace=reach.y>reach.x;
      vec2 board=tallFace?uv.yx:uv;
      vec2 half0=tallFace?reach.yx:reach;
      vec2 at=tallFace?spot.yx:spot;
      grainUV=board;
      if(skin==TIMBER){
        layer=2.;scale=.9;relief=.8;finishRough=.74;
        if(box&&half0.y>.16){
          float rows=floor(2.*half0.y/.16+.5),width=2.*half0.y/rows;
          float v=at.y+half0.y,row=floor(v/width);
          float d=min(mod(v,width),width-mod(v,width))+1.-step(.02,half0.y-abs(at.y));
          joint=1.6*hairline(d,.003,px);
          tone=(dice(vec2(row,vPart.w*83.))-.5)*.2;
          shift=vec2(dice(vec2(row,4.)),dice(vec2(row,9.)));
        }else shift=vec2(vPart.w,fract(vPart.w*7.));
      }else{
        layer=2.;scale=.9;relief=.22;tint=.22;finishRough=.46;
        shift=vec2(vPart.w,fract(vPart.w*7.));
      }
    }else if(skin==ZINC){
      layer=3.;scale=.7;relief=1.6;tint=1.5;finishRough=.52;finishMetal=.35;
      if(box&&abs(level)>.3&&max(reach.x,reach.y)>.5){
        // Rolled seams run down the fall of the roof.
        vec2 fallLine=abs(onFace(upward,axis));
        bool alongX=fallLine.x>fallLine.y+.01||(max(fallLine.x,fallLine.y)<.02&&reach.x<reach.y);
        float v=alongX?spot.y:spot.x,h=alongX?reach.y:reach.x;
        float n=max(1.,floor(2.*h/.62+.5)),width=2.*h/n;
        float f=mod(v+h,width);
        float d=min(f,width-f);
        float w=max(.022,px);
        float roll=max(0.,1.-d/w)*.022/w;
        vec3 side=alongX?across:along;
        bump+=side*(f<.5*width?1.:-1.)*roll*1.3;
        joint=.8*hairline(abs(d-.026),.004,px);
        tone=(dice(vec2(floor((v+h)/width),vPart.w*29.))-.5)*.10;
      }
    }else if(skin==SLATE){
      layer=4.;scale=1.3;relief=1.4;finishRough=.5;
      vec2 at=uv/vec2(.22,.13);
      float row=floor(at.y);
      at.x+=.5*mod(row,2.);
      vec2 f=fract(at),d=min(f,1.-f)*vec2(.22,.13);
      joint=max(hairline(d.x,.002,px),hairline(f.y*.13,.005,px));
      tone=(dice(vec2(floor(at.x),row))-.5)*.3*(1.-smoothstep(.05,.3,px));
      shift=vec2(dice(vec2(floor(at.x),row+2.)));
    }else if(skin==GILT){
      layer=3.;scale=1.4;relief=2.2;finishRough=.34;finishMetal=.72;
    }else{ // glass too small for a sash
      layer=4.;relief=.2;tint=.1;finishRough=.12;
    }
    if(skin==CAST||skin==PLASTER||skin==COAT||skin==STAFF||skin==STONE){
      // New white staff keeps cleaner ledges than stone.
      usedShare=skin==PLASTER||skin==COAT?.45:1.; stainShare=skin==STONE?.5:.24;
      wornStone(stoneScans,world,transpose(mat3(viewMatrix))*(vFrame*vSide),uv,dx,dy,px,diffuseColor.rgb);
      if(box&&px<.03){
        // Corners are knocked first: a pale rubbed line, and here and there a bite out of it.
        vec2 rim=reach-abs(spot);float e=min(rim.x,rim.y);
        vec4 bite=textureGrad(stoneScans,uv*1.9+vPart.w,dx*1.9,dy*1.9);
        float gone=1.-smoothstep(.0,max(.004,px),e-.03*max(0.,bite.b-.62)-.02*max(0.,bite.a-.6));
        diffuseColor.rgb*=1.+(.05*(1.-smoothstep(.0,.012+px,e))-.10*gone);
      }
    }
    if(skin==PLASTER||skin==COAT){
      vec3 wall=floatedPlaster(wear,uv+shift*3.,dx,dy,px);
      float much=skin==COAT?.6:1.;
      tone+=much*(wall.z+.14*(textureGrad(stoneScans,uv*.19+shift*.2,dx*.19,dy*.19).a*2.-1.));
      bump+=(along*wall.x+across*wall.y)*much;
      relief*=.3; tint*=.3;
    }else if(skin==CAST){
      // Pores and grit up close, slow stains farther off, both from a scan.
      const float much=1.;
      if(px<.02){
        float keep=(1.-smoothstep(.008,.02,px))*much,e=max(px,.0016);
        vec2 p=uv*.8+shift;
        vec4 grit=scanStone(stoneScans,p,dx*.8,dy*.8)*2.;
        float h=textureGrad(stoneScans,p,dx*.8,dy*.8).b;
        vec2 rise=vec2(textureGrad(stoneScans,p+vec2(e*.8,0.),dx*.8,dy*.8).b,textureGrad(stoneScans,p+vec2(0.,e*.8),dx*.8,dy*.8).b)-h;
        bump-=(along*rise.x+across*rise.y)*clamp(.0011/e,0.,.6)*keep;
        tone+=keep*(.42*specks(grit.g)+.10*(h*2.-1.));
      }
      vec3 hand=floated(stoneScans,uv+shift*3.,dx,dy,px);
      bump+=(along*hand.x+across*hand.y)*much*upright;
      tone+=hand.z*much*upright;
      tone+=.14*much*(textureGrad(stoneScans,uv*.19+shift*.2,dx*.19,dy*.19).a*2.-1.);
    }
    // Past a few centimetres per pixel every scan averages to its mean.
    float close=1.-smoothstep(.024,.036,px);
    if(close>0.){
      vec3 grain=textureGrad(facadeScans,vec3(grainUV*scale+shift,layer),dx*scale,dy*scale).rgb;
      vec2 slope=(grain.gb-.5)*2.*relief*close;
      if(grainUV.x!=uv.x) slope=slope.yx;
      bump+=along*slope.x+across*slope.y;
      float fleck=(grain.r*2.-1.)*tint*close;
      diffuseColor.rgb*=1.+fleck;
      finishRough=clamp(finishRough+.5*fleck,.08,1.);
    }
    diffuseColor.rgb*=1.+tone;
    diffuseColor.rgb*=1.-.55*min(1.,joint);

    // Uneven coats and handling, over metres.
    vec2 wideUV=uv*.13+vPart.w*.37;
    float cloud=2.*textureGrad(wear,wideUV,dx*.13,dy*.13).g-1.;
    // A45494 and A45579S show new white walls almost uniform. Mottle on them
    // reads as veined marble. On the wine towers of A45489 and A45415 even a
    // third of it looked like stained concrete, so keep a sixth.
    if(skin==PLASTER) cloud*=mix(.5,.16,whiteness);
    if(skin==COAT) cloud*=.12;
    if(skin==MARBLE) cloud*=.05;
     if(skin==COAT) cloud*=.12;
    if(skin==STAFF) cloud*=.28;
    if(skin==CAST) cloud*=.12;
    diffuseColor.rgb*=1.+cloud*vec3(.85,.93,1.05);
    // The staff of the main gate was brushed and had stood in the rain. Edgar Brandt's print of it
    // (CCA 361422) shows clouds metres high, stains with an edge, and runs down from the crowns.
    if(skin==COAT&&upright>0.&&abs(world.x+.22)<36.&&abs(world.z+179.)<21.){
      float slow=.55*grain3(world*vec3(.62,.34,.62))+.3*grain3(world*vec3(1.9,.9,1.9)+9.)+.15*grain3(world*vec3(6.3,2.7,6.3)+21.);
      float stain=smoothstep(.56,.58+max(.035,px),slow);
      float runs=smoothstep(.55,.85,grain3(world*vec3(8.,.3,8.)+33.))*(1.-smoothstep(.03,.12,px));
      diffuseColor.rgb*=1.05+upright*(.7*(slow-.5)-(.15*stain*(1.6-stain*(slow-.5)*4.)+.12*runs)*vec3(.88,1.,1.14));
    }

    // A small radius on every arris. It keeps a highlight at any distance.
    if(box){
      float thin=min(vPart.x,min(vPart.y,vPart.z));
      float radius=min(skin==STONE?.012:(skin==STAFF?.014:.008),.3*thin);
      vec2 edge=reach-abs(spot);
      float w=max(radius*(1.+3.*cloud),.8*px);
      vec2 roll=max(vec2(0.),1.-edge/w)*min(1.,radius/w);
      bump+=.85*(along*sign(spot.x)*roll.x+across*sign(spot.y)*roll.y);
      if(skin==STAFF&&px<.03&&thin>.03){
        // Corners of cast plaster are knocked about and show the coarse core.
        float rim=min(edge.x,edge.y);
        float knock=textureGrad(facadeScans,vec3(uv*1.9+shift,1.),dx*1.9,dy*1.9).r*2.-1.
          +1.6*(textureGrad(wear,uv*.9+shift,dx*.9,dy*.9).g*2.-1.);
        float chip=smoothstep(.0,.006+px,.075*smoothstep(.0,.30,knock)-rim);
        diffuseColor.rgb*=1.-chip*vec3(.16,.19,.24);
        bump-=.5*chip*(along*sign(spot.x)*step(edge.x,edge.y)+across*sign(spot.y)*step(edge.y,edge.x));
      }
      if((skin==CAST||skin==PLASTER)&&px<.012&&thin>.03){
        // Corners are rubbed and nicked, never a ruled line.
        float rim=min(edge.x,edge.y),bite=textureGrad(stoneScans,uv*1.7+shift,dx*1.7,dy*1.7).g;
        float slow=textureGrad(stoneScans,uv*.37+shift,dx*.37,dy*.37).a;
        float chip=1.-smoothstep(0.,.003+px,rim-.030*smoothstep(.52,.95,bite+.9*(slow-.5)));
        diffuseColor.rgb*=1.-.20*chip;
        bump-=.4*chip*(along*sign(spot.x)*step(edge.x,edge.y)+across*sign(spot.y)*step(edge.y,edge.x));
      }
    }
    // The fair opened in April. Allow one season of rain: faint runs under a
    // ledge, grit thrown up at the foot and dust on top.
    if(skin==STAFF&&upright>0.){
      // Rain carried soot down the whole height, in streaks that start and
      // stop, and splashed mud and hands darkened the lowest metres.
      vec2 run=vec2(.62,.022),drip=vec2(3.4,.05);
      float broad=textureGrad(wear,uv*run,dx*run,dy*run).g*2.-1.;
      float thin=textureGrad(wear,uv*drip+.37,dx*drip,dy*drip).g*2.-1.;
      float soot=smoothstep(-.02,.22,broad)*.6+smoothstep(.02,.2,thin)*.4;
      float ledge=box?exp(-(reach.y-spot.y)*.9):0.;
      diffuseColor.rgb*=1.-upright*soot*(.13+.17*ledge)*vec3(.9,1.,1.14);
      // Under a ledge the drips leave separate dark tails.
      vec2 tail=vec2(6.5,.09);
      float drops=smoothstep(.06,.26,textureGrad(wear,uv*tail+.71,dx*tail,dy*tail).g*2.-1.);
      diffuseColor.rgb*=1.-upright*drops*(.05+.2*ledge)*vec3(.92,1.,1.1);
      // Single stains with an edge: iron and damp coming through from the
      // frame behind, each with a paler heart and a brown rim.
      vec2 seep=vec2(.43,.27);
      float pool=textureGrad(wear,uv*seep+shift*.3+.19,dx*seep,dy*seep).g*2.-1.
        +.3*(textureGrad(wear,uv*2.1,dx*2.1,dy*2.1).g*2.-1.);
      float spot0=smoothstep(.055,.075,pool);
      diffuseColor.rgb*=1.-upright*spot0*(.06+.13*(1.-smoothstep(.07,.16,pool)))*vec3(.6,1.,1.5);
      float up=world.y-.7;
      float patchy=textureGrad(wear,uv*.31+.13,dx*.31,dy*.31).g*2.-1.;
      float damp=1.-smoothstep(.25,2.6,up-5.*patchy);
      diffuseColor.rgb*=1.-upright*damp*.17*vec3(.92,1.,1.12);
      float splash=1.-smoothstep(.05,.42+1.4*max(0.,patchy),up);
      diffuseColor.rgb*=1.-upright*splash*.24*vec3(.85,1.,1.18);
    }
    if((skin==CAST||skin==PLASTER)&&upright>0.){
      if(skin==CAST){
        // Rain leaves thin dark threads on cast plinths, close together under a
        // ledge and here and there in groups (A45501S and A46215S). Plaster walls
        // show none in A47154 and A47195.
        vec2 group=vec2(.55,.031);
        float many=smoothstep(.0,.2,textureGrad(wear,uv*group+.23,dx*group,dy*group).g*2.-1.);
        float under=box?exp(-(reach.y-spot.y)*1.1)*step(.35,2.*reach.y):.25;
        diffuseColor.rgb*=1.-upright*(many*rainThreads(uv,px,.25+.75*many)+.30*many)*(.26+.28*under)*vec3(.92,1.,1.1);
      }
      // Mud splashed up from the ground, ragged at its upper edge, and a dark
      // line where the wall stands on the paving. Boats and the low quay lie below it.
      float over=world.y-clichyFloor(world.xz),up=max(0.,over),rag=scanStone(stoneScans,uv*.5,dx*.5,dy*.5).a*2.;
      float splash=1.-smoothstep(.03,.10+.42*rag*rag,up);
      // Boats, quays and the sides of basins, below the street, take none. Nor does a block
      // that goes on down into a basin.
      float sunk=box?step(world.y-spot.y-reach.y,-.15):0.;
      diffuseColor.rgb*=1.-(1.-sunk)*smoothstep(-.05,-.02,over)*upright*(.24*splash+.55*exp(-up*45.))*vec3(.82,1.,1.2);
    }
    if(axis!=1&&box&&skin==STONE&&reach.y-spot.y<3.5){
      float drop=reach.y-spot.y;
      vec2 run=vec2(1.15,.05);
      float streak=textureGrad(wear,uv*run+vPart.w,dx*run,dy*run).g*2.;
      streak=smoothstep(.98,1.12,streak);
      float wet=exp(-drop*1.1)*(1.-drop/3.5)*step(.35,2.*reach.y);
      diffuseColor.rgb*=1.-wet*(.05+.20*streak)*vec3(.85,1.,1.15);
    }
    float high=world.y-clichyFloor(world.xz),foot=max(0.,high)+.5*step(high,-.4);
    float grit=skin==CAST||skin==PLASTER?0.:(1.-smoothstep(0.,.28+1.6*max(0.,cloud+.08),foot))*upright;
    diffuseColor.rgb*=1.-grit*vec3(.20,.25,.31);
    finishRough=mix(finishRough,.95,.6*grit);
    float dust=smoothstep(.7,.95,level)*(skin==ZINC||skin==SLATE?.25:1.);
    diffuseColor.rgb*=1.-dust*vec3(.12,.13,.15);
  }
}else{
  // Planting keeps a soft mottle and none of the building detail.
  float wide=2.*textureGrad(wear,uv*.17,dx*.17,dy*.17).g-1.;
  diffuseColor.rgb*=1.+1.6*wide;
}
`

export function facadeFinish(material: T.MeshStandardMaterial, { scans, wear, stone }: Facade) {
  material.customProgramCacheKey = () => 'facade'
  material.onBeforeCompile = (s) => {
    s.uniforms.facadeScans = { value: scans }
    s.uniforms.wear = { value: wear }
    s.uniforms.stoneScans = { value: stone }
    s.vertexShader = vertexHead + s.vertexShader.replace('#include <project_vertex>', vertexBody)
    s.fragmentShader =
      fragmentHead +
      windowGLSL +
      s.fragmentShader
        .replace('#include <color_fragment>', surface)
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          if(finishRough>=0.) roughnessFactor=finishRough;`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
          if(finishRough>=0.) metalnessFactor=finishMetal;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          if(dot(turned,turned)>0.) normal=vFrame*turned;
          normal=normalize(normal+vFrame*bump);
          #if NUM_DIR_LIGHTS>0
            // A wall the sun only grazes must not catch it on single grains of
            // its relief, which read as white worms on a shaded wall.
            vec3 sunward=directionalLights[0].direction;
            float excess=dot(normal,sunward)-max(0.,2.5*dot(nonPerturbedNormal,sunward));
            if(excess>0.) normal=normalize(normal-sunward*excess);
          #endif`,
        )
        .replace(
          '#include <lights_physical_fragment>',
          `#include <lights_physical_fragment>
          // Both faces of the sheet reflect.
          material.specularColor*=1.+.9*clearGlass;
          // Dry, open plaster has almost no sheen.
          if(int(vKind.x+.5)==STAFF||int(vKind.x+.5)==CAST) material.specularColor*=.3;`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          reflectedLight.directDiffuse*=sunShare;
          if(clearGlass>0.){
            // The sky map has no buildings in it. Stand a dark, uneven skyline
            // of trees and roofs along the horizon of the reflection.
            vec3 mirrored=reflect(-geometryViewDir,normal)*mat3(viewMatrix);
            float turn=atan(mirrored.x,mirrored.z);
            float roofs=.13+.05*sin(turn*7.+world.x*.03)+.035*sin(turn*17.+1.)+.02*sin(turn*41.);
            float open=smoothstep(-.03,.03,mirrored.y-roofs);
            reflectedLight.indirectSpecular*=mix(vec3(1.),mix(mix(vec3(.30,.32,.27),vec3(.80,.74,.62),smoothstep(-.1,.5,sin(turn*5.+world.z*.02))),vec3(1.),open),clearGlass);
          }`,
        )
  }
}
