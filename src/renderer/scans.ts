import * as T from 'three'
import { file } from '../files.ts'

// Scans of real stone, four in one texture: the flecks of a red marble, the
// grit of cast stone with its height, and the stains of an old cement wall.
// Every channel is a tone, half where the stone has its mean colour, so the
// paint keeps the colour that a plate shows. See tools/stone_scans.py.
const size = 1024
export async function loadScans(url: string) {
  const response = await fetch(file(url))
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
// Threads of rain on an upright face: thin dark lines a few centimetres apart,
// in groups, each starting and stopping at its own height (the plinths in
// A45501S). 'at' is metres along and up, px metres to a pixel, many how thick
// the group is from 0 to 1.
float rainThreads(vec2 at,float px,float many){
  float sum=0.;
  for(int k=0;k<2;k++){
    float pitch=k==0?.031:.083,x=at.x/pitch+float(k)*.37+.10*sin(at.y*2.3+floor(at.x*3.)); 
    float id=floor(x);
    vec2 roll=scanDice(vec2(id,float(k)*17.+3.)),more=scanDice(vec2(id,float(k)*29.+8.));
    float w=mix(.0012,.0045,more.x)*(k==0?1.:1.8),wide_=max(w,.7*px);
    float d=abs(x-id-.5-.5*(more.y-.5))*pitch;
    float line=(1.-smoothstep(.45*wide_,1.3*wide_,d))*w/wide_;
    float run=.5+.5*sin(at.y*mix(.7,2.1,roll.y)+roll.x*40.);
    sum+=line*step(1.-.5*many,roll.x)*mix(.3,1.,more.y)*smoothstep(.25,.9,run);
  }
  return min(1.,sum);
}
// Plaster floated by hand and mended since. Slope of its slow waves in xy, and
// in z the tone of patches, each a little lighter or darker, with a hard edge.
vec3 floated(sampler2D scans,vec2 at,vec2 dx,vec2 dy,float px){
  vec2 p=at*.13+.4,gx=dx*.13+vec2(.006,0.),gy=dy*.13+vec2(0.,.006);
  float h=textureGrad(scans,p,gx,gy).a;
  vec2 rise=vec2(textureGrad(scans,p+vec2(.012,0.),gx,gy).a,textureGrad(scans,p+vec2(0.,.012),gx,gy).a)-h;
  float mend=textureGrad(scans,at*.043+.17,dx*.043+vec2(.002,0.),dy*.043+vec2(0.,.002)).a*2.-1.;
  float edge=max(.012,px*.6);
  float patch_=smoothstep(.10,.10+edge,mend)-smoothstep(.13,.13+edge,-mend);
  return vec3(-rise*.9*(1.-smoothstep(.05,.15,px)),.085*patch_);
}`
