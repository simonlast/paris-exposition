import * as T from 'three'
import { file } from '../loading/files.ts'
import { arrive } from '../loading/arrive.ts'
import { clichyFloorGLSL } from '../ground/clichyFloor.ts'
import { lowCourt, moserFoot } from './lowCourt.ts'

// Scans of real stone, four in one texture: the flecks of a red marble, the
// grit of cast stone with its height, and the stains of an old cement wall.
// Every channel is a tone, half where the stone has its mean colour, so the
// paint keeps the colour that a plate shows. See tools/stone_scans.py.
const size = 1024
export async function loadScans(url: string) {
  const response = await arrive(file(url))
  if (!response.ok) throw Error('Cannot load ' + url)
  const strip = await createImageBitmap(await response.blob(), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  })
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const packed = new Uint8Array(size * size * 4)
  for (let k = 0; k < 4; k++) {
    ctx.drawImage(strip, 0, k * size, size, size, 0, 0, size, size)
    const { data } = ctx.getImageData(0, 0, size, size)
    for (let i = k; i < packed.length; i += 4) packed[i] = (data[i - k] * data[i - k]) / 255 + 0.5
  }
  strip.close()
  const scans = new T.DataTexture(packed, size, size)
  scans.wrapS = scans.wrapT = T.RepeatWrapping
  scans.magFilter = T.LinearFilter
  scans.minFilter = T.LinearMipmapLinearFilter
  scans.generateMipmaps = true
  scans.anisotropy = 8
  scans.needsUpdate = true
  return scans
}

// Read a scan so that its repeat cannot be seen: three pieces of it, each moved
// by a chance amount, meet along the sides of triangles a bit larger than a hand.
export const scanGLSL = `
// Mud and grit are measured from the paving, which lies lower before Place Clichy.
${clichyFloorGLSL}
// The ground a wall stands on, for the mud that rain throws up. Measured from the street, the
// fountain in the low court had a brown band in the middle of its shafts, and so had Moser's jars.
float footing(vec2 p){
  vec2 q=abs(p-vec2(${lowCourt.x},${lowCourt.z}));
  if(max(q.x,q.y)<${lowCourt.half}) return ${lowCourt.floor};
  q=abs(p-vec2(${moserFoot.x},${moserFoot.z}));
  return q.x<${moserFoot.long}.&&q.y<${moserFoot.wide}?${moserFoot.floor}:clichyFloor(p);
}
vec2 scanDice(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec4 scanStone(sampler2D scans,vec2 p,vec2 dx,vec2 dy){
  vec2 q=p*2.7;
  vec2 s=q+(q.x+q.y)*.36602540;
  vec2 i=floor(s),f=fract(s);
  float lower=step(f.y,f.x);
  vec3 w=lower>.5?vec3(1.-f.x,f.x-f.y,f.y):vec3(1.-f.y,f.y-f.x,f.x);
  vec2 b=i+(lower>.5?vec2(1.,0.):vec2(0.,1.));
  // Sharp seams keep the grain crisp. A soft mean of three would grey it.
  w=pow(w,vec3(6.)); w/=w.x+w.y+w.z;
  return textureGrad(scans,p+scanDice(i),dx,dy)*w.x+textureGrad(scans,p+scanDice(b),dx,dy)*w.y+textureGrad(scans,p+scanDice(i+1.),dx,dy)*w.z;
}
// Grains of the scan as lighter and darker specks. New plaster is one even sheet of
// sand (A47154, A47195). A rare black scar is seen again wherever the scan comes back,
// so the specks have a floor.
float specks(float g){ return clamp(g-1.,-.24,.3); }
// Threads of rain on an upright face: thin dark lines a few centimetres apart,
// in groups, each starting and stopping at its own height (the plinths in
// A45501S). 'at' is metres along and up, px metres to a pixel, many how thick
// the group is from 0 to 1.
float rainThreads(vec2 at,float px,float many){
  float sum=0.;
  // Water wanders over the grain, it never runs along a ruler.
  at.x+=.011*sin(at.y*1.9+at.x*1.3)+.004*sin(at.y*6.1+at.x*4.7);
  for(int k=0;k<2;k++){
    float pitch=k==0?.031:.083,x=at.x/pitch+float(k)*.37+.10*sin(at.y*2.3+floor(at.x*3.)); 
    float id=floor(x);
    vec2 roll=scanDice(vec2(id,float(k)*17.+3.)),more=scanDice(vec2(id,float(k)*29.+8.));
    float w=mix(.0012,.0045,more.x)*(k==0?1.:1.8),wide_=max(w,.7*px);
    float d=abs(x-id-.5-.5*(more.y-.5))*pitch;
    wide_*=.75+.5*sin(at.y*9.+roll.x*50.)*sin(at.y*3.7+roll.y*9.);
    float line=(1.-smoothstep(0.,1.7*wide_,d))*w/wide_;
    float run=.5+.5*sin(at.y*mix(.7,2.1,roll.y)+roll.x*40.);
    sum+=line*step(1.-.5*many,roll.x)*mix(.3,1.,more.y)*smoothstep(.25,.9,run);
  }
  return min(1.,sum);
}
// Plaster floated by hand. Slope of its slow waves in xy, and in z the tone of the
// day's patches, hardly lighter or darker than the rest. The builders of 1925 left walls
// so true that A46149 shows no wave at all in slanting light, so ours are only a hint.
vec3 floated(sampler2D scans,vec2 at,vec2 dx,vec2 dy,float px){
  vec2 p=at*.13+.4,gx=dx*.13+vec2(.006,0.),gy=dy*.13+vec2(0.,.006);
  float h=textureGrad(scans,p,gx,gy).a;
  vec2 rise=vec2(textureGrad(scans,p+vec2(.012,0.),gx,gy).a,textureGrad(scans,p+vec2(0.,.012),gx,gy).a)-h;
  float mend=textureGrad(scans,at*.043+.17,dx*.043+vec2(.002,0.),dy*.043+vec2(0.,.002)).a*2.-1.;
  float edge=max(.012,px*.6);
  float patch_=smoothstep(.10,.10+edge,mend)-smoothstep(.13,.13+edge,-mend);
  return vec3(-rise*.18*(1.-smoothstep(.05,.15,px)),.03*patch_);
}
// What use and one season do to a wall beyond the grain: coats that dried unevenly from
// a hand to three metres wide, dust on ledges, and
// grey smears where people and brooms reach. 'uv' is metres along and up. No runs of rain.
// Three or four readings of a picture for each dot, so add none.
// stainShare: how far the slow coats and dirt go, usedShare everything else. Measured on the
// plates in patches a foot wide, less the fall of light: pale plaster strays by 4 % of its tone
// (A45534), stone by more, mud by 12 % and over (A45405).
float usedShare=1.,stainShare=.5;
void wornStone(sampler2D scans,vec3 at,vec3 out_,vec2 uv,vec2 dx,vec2 dy,float px,inout vec3 paint){
  // Turned, so that no patch follows the courses or comes back with the picture.
  const mat2 t1=mat2(.8,.6,-.6,.8),t2=mat2(.342,.94,-.94,.342);
  float a=textureGrad(scans,t1*uv*.087+.31,t1*dx*.087,t1*dy*.087).a*2.-1.;
  float b=textureGrad(scans,t2*uv*.29+.63,t2*dx*.29,t2*dy*.29).a*2.-1.;
  // The stains of the scan all lean one way. Crossed with themselves they are clouds, not veins.
  vec2 vu=vec2(uv.y,-uv.x),ex=vec2(dx.y,-dx.x),ey=vec2(dy.y,-dy.x);
  b=.7*(b+textureGrad(scans,t2*vu*.37+.21,t2*ex*.37,t2*ey*.37).a*2.-1.);
  // Patches a hand wide are lost from across the street, so they are not read there.
  float c=px<.1?(textureGrad(scans,t1*vu*.91+.77,t1*ex*.91,t1*ey*.91).a*2.-1.)*(1.-smoothstep(.05,.1,px)):0.;
  // The scan strays by a twentieth only. Stretched, it has bare patches and soiled ones.
  a=clamp(5.*a,-1.,1.); b=clamp(5.*b,-1.,1.); c=clamp(5.*c,-1.,1.);
  float tone=.32*a+.25*b+.14*c;
  // Dirt gathers in some patches with a ragged rim, the rest stays as it was painted.
  float soiled=smoothstep(.12,.75,.55*b+.45*a+.35*c);
  paint*=max(vec3(.2),1.+stainShare*(tone-.13*soiled)*vec3(.92,1.,1.13));
  float ledge=smoothstep(.55,.9,out_.y);
  paint=mix(paint,vec3(.36,.335,.285),clamp(usedShare*ledge*(.22+.4*b+.25*c),0.,.8));
  float up=at.y-footing(at.xz),reach=(1.-smoothstep(.15,.95+.5*b,up))*(1.-ledge)*step(-.05,up);
  paint*=1.-clamp(usedShare*reach*(.12+.4*max(0.,b)+.3*max(0.,c)),0.,.75)*vec3(.9,1.,1.12);
}
// Plaster as a float leaves it: arcs a forearm long, and between them sand that was torn
// up and pits that were not filled. Slopes in xy, tone in z, all from one spot of one wall.
// The torn sand of the scan runs in rows, so its pits are held back.
// The scan hangs upright and is never turned, only moved from piece to piece.
float isTrowelled=0.;
vec3 floatedPlaster(sampler2D wear,vec2 at,vec2 dx,vec2 dy,float px){
  if(px>.08) return vec3(0.);
  vec2 p=at*.67,gx=dx*.67,gy=dy*.67,q=at*1.15;
  vec2 s=q+(q.x+q.y)*.36602540,i=floor(s),f=fract(s);
  float lower=step(f.y,f.x);
  vec3 w=lower>.5?vec3(1.-f.x,f.x-f.y,f.y):vec3(1.-f.y,f.y-f.x,f.x);
  vec2 b=i+(lower>.5?vec2(1.,0.):vec2(0.,1.));
  vec4 k0=textureGrad(wear,p+scanDice(i),gx,gy),k1=textureGrad(wear,p+scanDice(b),gx,gy),k2=textureGrad(wear,p+scanDice(i+1.),gx,gy);
  // The seams run where the plaster itself is rough, so none is a straight line.
  w=pow(w,vec3(5.))*(.35+vec3(abs(k0.b-.5),abs(k1.b-.5),abs(k2.b-.5))*4.); w/=w.x+w.y+w.z;
  vec4 k=k0*w.x+k1*w.y+k2*w.z;
  float keep=1.-smoothstep(.04,.08,px);
  return vec3((k.ba*2.-1.)*.42,clamp(k.r*2.-1.,-.2,.25))*keep;
}
// What a scan and the weather give to a painted face: pores and grit with their
// relief, slow stains, waves of the float, mud and a dark line at
// the foot. No rain: walls of 1925 are one season old and stained as wide as high
// (A47154, A47195). 'moved' shifts the scan from piece to piece, 'much' is how far the paint
// takes it. 'dull' says how much rougher or smoother the face is than its finish.
void stoneSkin(sampler2D scans,sampler2D wear,vec3 at,vec3 out_,vec2 moved,float much,inout vec3 paint,out vec3 bump,out float dull){
  // Lay the scan on the nearest of three planes. A little chance in the
  // choice hides the change of plane on a round wall.
  vec3 face=abs(out_)+.10*(scanDice(floor(at.xz*90.)+floor(at.y*90.)).x-.5)*vec3(1.,0.,-1.);
  vec3 along,across=vec3(0.,1.,0.);
  if(face.y>.72){ along=vec3(1.,0.,0.); across=vec3(0.,0.,1.); }
  else along=face.x>face.z?vec3(0.,0.,1.):vec3(1.,0.,0.);
  vec2 uv=vec2(dot(at,along),dot(at,across))+moved;
  // Steps on the screen, taken in the round, know nothing of the seam.
  vec3 wx=dFdx(at),wy=dFdy(at);
  vec2 dx=vec2(dot(wx,along),dot(wx,across)),dy=vec2(dot(wy,along),dot(wy,across));
  float px=max(length(wx),length(wy)),upright=1.-smoothstep(.6,.8,abs(out_.y));
  bump=vec3(0.);
  float stain=textureGrad(scans,uv*.19,dx*.19,dy*.19).a*2.-1.,tone=.12*stain;
  dull=.16*stain;
  float keep=1.-smoothstep(.008,.022,px);
  if(isTrowelled>0.){
    vec3 wall=floatedPlaster(wear,uv,dx,dy,px);
    bump+=(along*wall.x+across*wall.y)*much;
    tone+=wall.z; dull+=.25*wall.z;
  }else if(keep>0.){
    vec2 p=uv*.8,gx=dx*.8,gy=dy*.8;
    float e=max(px,.0016);
    vec4 grit=scanStone(scans,p,gx,gy)*2.;
    float h=textureGrad(scans,p,gx,gy).b;
    vec2 rise=vec2(textureGrad(scans,p+vec2(e*.8,0.),gx,gy).b,textureGrad(scans,p+vec2(0.,e*.8),gx,gy).b)-h;
    // Some patches are pitted, others trowelled smooth.
    float rough=keep*clamp(1.+1.1*stain,.3,1.8);
    bump=-(along*rise.x+across*rise.y)*clamp(.0011/e,0.,.6)*rough*much;
    tone+=rough*(.42*specks(grit.g)+.10*(h*2.-1.));
    // High grains are rubbed smooth, pores stay dull.
    dull-=keep*.22*(h*2.-1.);
  }
  vec3 hand=floated(scans,uv,dx,dy,px);
  // A ceiling was floated by hand as well, and light from the side shows it.
  float floats=max(upright,.8*smoothstep(.75,.95,-out_.y));
  bump+=(along*hand.x+across*hand.y)*much*floats;
  tone+=hand.z*floats;
  wornStone(scans,at,out_,uv,dx,dy,px,paint);
  dull-=1.6*hand.z;
  paint*=1.+much*tone*vec3(.95,1.,1.06);
  if(upright>0.){
    float up=at.y-footing(at.xz);
    // Nothing below the street takes mud: basins, boats, quays.
    if(up<.9&&up>-.03){
      float rag=textureGrad(scans,uv*.5,dx*.5,dy*.5).a*2.;
      float base=max(0.,up);
      float splash=1.-smoothstep(.03,.10+.42*rag*rag,base);
      paint*=1.-upright*much*(.22*splash+.38*exp(-base*45.))*vec3(.82,1.,1.2);
      dull+=.1*splash;
    }
  }
}
// How far a point lies on a worn arris, from 0 to 1. Boxes round their edges by
// turning the normal across a narrow strip, so the edge is where it turns fast.
float wornEdge(sampler2D scans,vec3 at,vec3 out_,out float chip){
  vec3 wx=dFdx(at),wy=dFdy(at),nx=dFdx(out_),ny=dFdy(out_);
  float bend=sqrt((dot(nx,nx)+dot(ny,ny))/max(dot(wx,wx)+dot(wy,wy),1e-10));
  float edge=smoothstep(14.,34.,bend);
  vec2 p=vec2(at.x+at.z*.83,at.y+at.z*.31);
  vec2 gx=vec2(wx.x+wx.z*.83,wx.y+wx.z*.31),gy=vec2(wy.x+wy.z*.83,wy.y+wy.z*.31);
  chip=edge*smoothstep(.60,.74,textureGrad(scans,p*1.9,gx*1.9,gy*1.9).b);
  return edge;
}`
