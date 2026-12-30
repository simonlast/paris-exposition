import * as T from 'three'
import { closeGround } from '../ground/ground.ts'
import { closeCity } from '../kit/kit.ts'
import { freely, type Allowance } from '../marquetry/allowance.ts'
import { joinedIn } from './joined.ts'
import { behind, covers, narrow as cutTo, spread } from './glass.ts'
import { poolFiles, strip, stripCopier, type Strips, type TakenPool } from './poolFiles.ts'
import { renderStatic } from './staticBatches.ts'
import { tellImages } from './images.ts'
import { viewTarget } from './viewTarget.ts'

// What still water mirrors. Everything round a pool is drawn once, from a point just
// above the water, into a picture that also holds how far away each thing is. Every
// pixel of the pool then follows its own mirrored ray through that picture until it
// meets something. So a pool mirrors its real trees, walls and sky at the right place
// from wherever you stand, and nothing is drawn twice while you walk. The picture is taken when
// the site is built (poolFiles.ts). Only a pool without one is drawn while you come near.
//
// Whoever has a pool before them, and a photograph, gets a true mirror instead: the fair drawn once
// more from the eye's own image under the water. For a walker it also holds how far away everything
// in it is, so that it fits the next steps as well, and the next one is drawn meanwhile, a strip at a
// time. Two are kept. For every picture of the walk both are laid into one sheet as the eye sees them
// now: each counts by how near the eye is to where it was drawn, and what one thing hides in one of
// them comes from the other. The water reads that sheet alone. So nothing in it is ever swapped for
// something else, and it is as soft in motion as at rest.

// Pools held at once, the nearest first. In Moser's garden three lie close together.
const slots = 3
// True mirrors held at once for a photograph. Moser's garden has a basin at each end of its canal.
const mirrors = 4
const wide = 4096,
  high = 1024,
  // Each pool has a second picture without what stands at its rim. A ray that passes
  // behind an urn goes on in that one, and finds the front that the urn hides.
  rest = 512,
  // It reaches only this high, because the rim's own things stand low.
  brow = 0.61,
  // Under both lies a small map of each: how near the nearest thing is in every block.
  block = 16,
  map = high / block,
  tall = high + rest + map
// Beside it lies room for the true mirrors of a walker, at most this large: two rows, each with the
// mirrors of all pools in view as one place saw them.
const calm = { wide: 2048, high: 1024, rows: 2 }
// The sheet as the eye sees it now: the rows that a whole view would have in it and in the mirrors, and
// the most that it may have in all. The rows don't go by the dots of the moment, as fewer are drawn in
// motion and the water would change. The sheet is only as large as the water in view needs, in steps, as
// the card writes and reads all of it for every picture, however little of it is used. It grows at once
// and shrinks after so many pictures in which half of it would do.
const sheetNow = { wide: 2048, high: 1408, rows: 1000, step: 128, shrinks: 120 }
const storeHigh = slots * tall + calm.rows * calm.high
// The picture runs from a little below the horizon to straight up. Its rows lie closest
// just over the horizon, where a pool looks from most places.
const lowest = -0.35,
  bend = 1.5
// Metres above the water from which the pictures are taken.
const lift = 0.3
// A mirrored ray strides over the small map, and only where something may stand in its way
// takes short steps. So it misses nothing narrow. In radians, seen from the seat.
const stride = 0.035,
  strides = 90,
  // Texels by which the small map looks past the edge of each block.
  beyond = 12
// Things lower than this over the seat's own water are its rim, and no ray meets them.
const kerb = 0.1
// What stands in the middle of a basin, such as a pillar, is met from here up. It must
// touch its own mirror image.
const foot = 0.03
// Frames after which the eye is at rest.
const patience = 10
// The mirrors of all pools in view are drawn in about so many upright strips, one every
// `pace` frames. A strip is a small picture of its own. Parts that all go into one large picture have
// it fetched and put back with every part, all its samples: 3.9 ms a frame in Moser's garden. The first
// mirror has to come sooner, as until then the round picture shows, which breaks up what stands close
// to the water.
const wayStrips = { many: 4, pace: 4 }
// Where the mirrors there are show less of the water in view than this, a strip comes with every frame.
// Whoever glances aside while walking on has left their place by more than `gone` when they look back.
const bare = 0.9
// Metres that the eye may be from where a mirror was drawn. Beyond `worn` the next one is begun, and
// beyond `gone` too much of what one thing hid behind another would be missing.
const worn = 0.04,
  gone = 1.2
// Metres from one frame to the next that nobody walks or flies.
const leap = 3
// How much more the mirror of where somebody stood and looked counts than one of the way when one of
// both has to go: the newest one, and the one from before. People turn back to what they looked
// at, and most often to what they saw last.
const lingers = [9, 6]
// How far past the screen a mirror for the way reaches, in halves of the screen.
const margin = 0.3
// How much of the first mirror fades in with a frame, and of each that comes beside another.
const appears = 0.2,
  joins = 0.125
// The most that a row may still count for when new mirrors take its place.
const spent = 0.02
const near = 0.04,
  far = 3000,
  sideDots = 1536
// Views that make up the two pictures: round and up, then round again.
const sides = 9
// For whoever walks a side takes this many frames, each of which adds a part of the things
// in it, so that no frame takes much longer than the next.
const parts = 6
// Metres from which a pool is made ready, and at which it lets go of its place.
const call = 45

// `pillar`: something stands in the middle of the water. One point cannot see it all
// round, so such a pool takes its second picture from across it. `level` is that of the water,
// which may lie below the sheet at the rim that it is drawn on. `alone`: it shares no picture
// with the water beside it.
export type Water = {
  box: T.Box3
  spot: T.Vector3
  area: number
  pillar: boolean
  level: number
  alone: boolean
}
const waters: Water[] = []
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3()

// Tell of a piece of still water, in world space. It is drawn by a material that asks
// `poolAround` below.
export function addWater(
  shape: T.BufferGeometry,
  place: T.Matrix4,
  pillar = false,
  open = false,
  sunk = 0,
  // Where to look round from, in the frame of the shape, if plants stand in the water.
  seat?: [x: number, z: number],
  alone = false,
  // Its floor shows through it, wherever it isn't seen at a flat angle.
  clear = false,
  // Jets fall into it. What glints there is finer than a dot, and only many pictures together show it smooth.
  stirred = false,
) {
  const p = shape.attributes.position,
    { index } = shape
  const at = (v: T.Vector3, k: number) =>
    v.fromBufferAttribute(p, index ? index.getX(k) : k).applyMatrix4(place)
  const box = new T.Box3(),
    spots: { at: T.Vector3; area: number }[] = []
  let area = 0
  for (let k = 0; k < (index ?? p).count; k += 3) {
    at(a, k)
    at(b, k + 1)
    at(c, k + 2)
    for (const v of [a, b, c]) box.expandByPoint(v)
    const size = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2
    area += size
    // Points spread over the sheet, to choose the one to look round from.
    for (const [u, v] of [
      [1 / 3, 1 / 3],
      [0.15, 0.15],
      [0.7, 0.15],
      [0.15, 0.7],
    ])
      spots.push({
        at: a
          .clone()
          .multiplyScalar(1 - u - v)
          .addScaledVector(b, u)
          .addScaledVector(c, v),
        area: size,
      })
  }
  if (!area) return
  // A quarter of the way out from the middle, because a fountain often stands there. From a
  // pillar well away, or its foot lies below the edge of the picture. An open pool is best
  // seen from its middle: close under a house the seat cannot see what stands on its roof.
  const aim = box.getCenter(new T.Vector3())
  const out = pillar ? 0.27 : open ? 0 : 0.17
  aim.x += (box.max.x - box.min.x) * out
  aim.z += (box.max.z - box.min.z) * out
  if (seat) aim.set(seat[0], aim.y, seat[1]).applyMatrix4(place).setY(aim.y)
  const off = ({ at, area }: (typeof spots)[0]) => at.distanceTo(aim) - 0.2 * Math.sqrt(area)
  const { at: spot } = spots.reduce((best, s) => (off(s) < off(best) ? s : best))
  const still = {
    uniforms: { ...aroundUniforms, sunk: { value: sunk }, clear: { value: clear } },
    glsl: poolImage,
  }
  if (!stirred) tellImages(shape, place, still)
  waters.push({ box, spot, area, pillar, level: spot.y - sunk, alone })
}

// Sheets that touch, or stand over each other in one fountain, share a picture. Seen from far off
// at a flat angle, what stands close round the water breaks up into lines of dots.
function pools() {
  const found: Water[] = []
  for (const w of [...waters].sort((p, q) => q.area - p.area)) {
    const grown = w.box.clone().expandByVector(new T.Vector3(1, 1.4, 1))
    const pool = found.find((f) => {
      if (w.alone || f.alone) return false
      const both = f.box.clone().union(w.box).getSize(a)
      return f.box.intersectsBox(grown) && Math.max(both.x, both.z) < 22
    })
    if (pool) pool.box.union(w.box)
    else found.push({ ...w, box: w.box.clone(), spot: w.spot.clone() })
  }
  return found
}

const empty = () => Array.from({ length: slots }, () => new T.Vector4())
export const aroundUniforms = {
  around: { value: null as T.Texture | null },
  // Where each picture was taken from, and how far it has faded in.
  aroundFrom: { value: empty() },
  // The seat across the pillar that stands in this pool, and 1 where there is one.
  aroundAcross: { value: empty() },
  // The middle and half size of the pool that it serves.
  aroundOver: { value: empty() },
  // Its lowest and highest level, and how far out it is all water: the square of a part of
  // the half size, or 0 for a pool of an odd shape.
  aroundLevel: { value: Array.from({ length: slots }, () => new T.Vector3(1e4, -1e4, 0)) },
  // The true mirrors as this eye sees them: how the scene falls into each, the part it fills, the pool
  // it serves and the level of its water.
  mirrorNow: { value: null as T.Texture | null },
  mirrorProject: { value: Array.from({ length: mirrors }, () => new T.Matrix4()) },
  mirrorPart: { value: Array.from({ length: mirrors }, () => new T.Vector4()) },
  mirrorOver: { value: Array.from({ length: mirrors }, () => new T.Vector4()) },
  mirrorLevel: { value: Array.from({ length: mirrors }, () => 0) },
  // How far they have faded in.
  mirrorShown: { value: 0 },
}

const f = (x: number) => x.toFixed(5)
// Between a direction and its place in the picture, both ways.
const chart = `
  vec2 aroundPlace(vec3 d,float top){
    float rise=(asin(clamp(d.y,-1.,1.))-(${f(lowest)}))/(top-(${f(lowest)}));
    return vec2(atan(d.x,-d.z)*${f(1 / (2 * Math.PI))}+.5,pow(clamp(rise,0.,1.),${f(1 / bend)}));
  }`
const zenith = Math.PI / 2

// Which true mirror shows what a ray from the water meets, and where. -1: none.
const whichMirror = `
  uniform sampler2D mirrorNow;uniform mat4 mirrorProject[${mirrors}];uniform vec4 mirrorPart[${mirrors}];uniform vec4 mirrorOver[${mirrors}];uniform float mirrorLevel[${mirrors}];uniform float mirrorShown;
  int mirrorOf(vec3 at,vec3 ray,out vec2 u){
    u=vec2(0.);
    for(int i=0;i<${mirrors};i++){
      vec2 off=abs(at.xz-mirrorOver[i].xy)-mirrorOver[i].zw;
      if(mirrorPart[i].z<=0.||max(off.x,off.y)>.3||abs(at.y-mirrorLevel[i])>.4) continue;
      // Water a little above or below the mirror keeps the direction of its ray.
      vec4 q=mirrorProject[i]*(vec4(at.x,2.*mirrorLevel[i]-at.y,at.z,1.)+vec4(ray*14.,0.));
      if(q.w<=0.) return -1;
      u=q.xy/q.w*.5+.5;
      return i;
    }
    return -1;
  }`
// How far off that is (images.ts). Beside the light the sheet holds which part of the way lies before the water.
const poolImage = `
  uniform float sunk;uniform bool clear;
  ${whichMirror}
  float imageShare(vec3 at){
    if(mirrorShown<=0.) return 0.;
    vec3 look=at-cameraPosition;
    // A floor that shows more than the mirror moves with the water.
    if(clear&&-look.y>.35*length(look)) return 0.;
    // Some basins are drawn as a window at the rim, with the water lower down.
    float deeper=1.+sunk/max(1e-3,-look.y);
    look*=deeper;
    vec2 u; int i=mirrorOf(cameraPosition+look,normalize(look*vec3(1.,-1.,1.)),u);
    if(i<0) return 0.;
    // The nearest around, so that an edge moves with what stands in front there as well.
    vec2 grain=.5/vec2(textureSize(mirrorNow,0)); float share=-1.;
    for(int k=0;k<4;k++){
      vec2 o=1.4*grain*(vec2(k&1,k>>1)*2.-1.);
      share=max(share,textureLod(mirrorNow,clamp(mirrorPart[i].xy+clamp(u,0.,1.)*mirrorPart[i].zw+o,mirrorPart[i].xy+grain,mirrorPart[i].xy+mirrorPart[i].zw-grain),0.).a-1.);
    }
    return share<0.?0.:max(1e-5,share/deeper);
  }`

// `poolAround(at, ray, steps, seen)` gives in `seen` the light that comes back along the ray, and
// returns how far that picture has faded in: 0 where there is none. `at` lies on the
// water, `ray` is of length 1 and points up.
export const aroundGLSL = `
  uniform sampler2D around;uniform vec4 aroundFrom[${slots}];uniform vec4 aroundAcross[${slots}];uniform vec4 aroundOver[${slots}];uniform vec3 aroundLevel[${slots}];
  ${whichMirror}
  ${chart}
  // The layer is 0 for the whole picture and 1 for the one without the rim.
  float aroundFarAt(vec2 place,int slot,int layer){
    int rows=layer==0?${high}:${rest};
    ivec2 k=ivec2(vec2(fract(place.x),place.y)*vec2(${wide}.,float(rows)));
    return texelFetch(around,ivec2(min(k.x,${wide - 1}),clamp(k.y,0,rows-1)+slot*${tall}+layer*${high}),0).a;
  }
  float aroundFar(vec3 d,int slot,int layer){
    return aroundFarAt(aroundPlace(d,layer==0?${f(zenith)}:${f(brow)}),slot,layer);
  }
  vec3 aroundLight(vec3 d,float away,int slot,int layer){
    float rows=layer==0?${high}.:${rest}.;
    vec2 p=aroundPlace(d,layer==0?${f(zenith)}:${f(brow)});
    // Four looks close together, as even still water softens what it mirrors.
    // Only what is as far off as the thing that was met, or sky would shine round its edge.
    vec4 sum=vec4(0.),any=vec4(0.);
    for(int k=0;k<4;k++){
      vec2 o=vec2(k<2?-.8:.8,k==0||k==3?-.8:.8)*mat2(.89,.45,-.45,.89);
      float y=(clamp(p.y*rows+o.y,.5,rows-.5)+float(slot*${tall}+layer*${high}))/${storeHigh}.;
      vec4 c=textureLod(around,vec2(p.x+o.x/${wide}.,y),0.);
      any+=vec4(c.rgb,1.);
      if(abs(c.a-away)<.15*away+.05||min(c.a,away)>12.) sum+=vec4(c.rgb,1.);
    }
    return sum.a>0.?sum.rgb/sum.a:.25*any.rgb;
  }
  // Whether a point is still in front of everything. The water itself and its leaves lie
  // in the picture too, but no ray meets them.
  bool aroundMiddle(vec3 q,int slot,int layer){
    vec2 seat=layer==1&&aroundAcross[slot].w>0.?aroundAcross[slot].xz:aroundFrom[slot].xz;
    vec2 p=(q.xz+seat-aroundOver[slot].xy)/aroundOver[slot].zw;
    return dot(p,p)<aroundLevel[slot].z;
  }
  // It lies \`l\` away in the direction \`d\`, where the picture sees something \`s\` away.
  bool aroundClear(vec3 d,float l,float s,float least,int slot,int layer){
    if(l<s||d.y<${f(Math.sin(lowest + 0.01))}) return true;
    if(aroundMiddle(d*s,slot,layer)) least-=${f(kerb - foot)};
    return d.y*s<least;
  }
  // Where the ray stops being clear, between a clear point and one that is not.
  float aroundCross(vec3 from,vec3 ray,float lo,float hi,int slot,int layer,float least){
    for(int k=0;k<6;k++){
      float m=.5*(lo+hi); vec3 q=from+ray*m; float l=length(q);
      if(aroundClear(q/l,l,aroundFar(q/l,slot,layer),least,slot,layer)) lo=m; else hi=m;
    }
    return hi;
  }
  // Nothing in this direction, nor close to it, stands nearer than this.
  float aroundNear(vec2 place,int slot,int layer){
    ivec2 k=ivec2(vec2(fract(place.x),place.y)*vec2(${wide / block}.,layer==0?${high / block}.:${rest / block}.));
    k.x=min(k.x,${wide / block - 1})+layer*${wide / block};
    return texelFetch(around,ivec2(k.x,min(k.y,layer==0?${high / block - 1}:${rest / block - 1})+slot*${tall}+${high + rest}),0).r;
  }
  // What the true mirror of this pool shows, and how much of it counts.
  float poolMirror(vec3 at,vec3 ray,out vec3 seen){
    seen=vec3(0.);
    vec2 u; int i=mirrorOf(at,ray,u);
    if(i>=0){
      vec2 grain=.5/vec2(textureSize(mirrorNow,0)),beyond=max(-u,u-1.);
      float share=1.-smoothstep(0.,.04,max(beyond.x,beyond.y));
      if(share<=0.) return 0.;
      // Even still water softens what it mirrors.
      vec4 sum=vec4(0.);
      for(int k=0;k<4;k++){
        vec2 o=1.4*grain*(vec2(k<2?-1.:1.,k==0||k==3?-1.:1.)*mat2(.89,.45,-.45,.89));
        vec4 c=textureLod(mirrorNow,clamp(mirrorPart[i].xy+clamp(u,0.,1.)*mirrorPart[i].zw+o,mirrorPart[i].xy+grain,mirrorPart[i].xy+mirrorPart[i].zw-grain),0.);
        c.a=min(c.a,1.);
        sum+=.25*vec4(c.rgb*c.a,c.a);
      }
      seen=sum.rgb/max(1e-4,sum.a);
      return share*sum.a;
    }
    return 0.;
  }
  // \`steps\` are the short ones in each stride where something may stand in the way.
  float poolTraced(vec3 at,vec3 ray,int steps,out vec3 seen){
    seen=vec3(0.);
    int slot=-1;
    for(int i=0;i<${slots};i++){
      vec2 off=abs(at.xz-aroundOver[i].xy)-aroundOver[i].zw;
      if(slot<0&&aroundFrom[i].w>0.&&max(off.x,off.y)<.3&&at.y>aroundLevel[i].x&&at.y<aroundLevel[i].y) slot=i;
    }
    if(slot<0) return 0.;
    bool pair=aroundAcross[slot].w>0.,blocked=false,met=false;
    vec3 from=at-aroundFrom[slot].xyz,look=ray,first=ray;
    float off=length(from); int layer=0; bool found=false;
    // A ray that a pillar in the water hides is followed again from across it.
    for(int pass=0;pass<2;pass++){
      if(pass==1){
        if(!blocked) break;
        first=look; found=met;
        from=at-aroundAcross[slot].xyz;
      }
      // Some basins are drawn as a window at the rim, with the water lower down.
      float floorAt=max(from.y,${f(-lift)})+${f(kerb)};
      off=length(from);
      // Seen from there the ray turns from \`start\` by up to \`sweep\`, and lies on one great circle:
      // turned by \`a\` it is in the direction start*cos(a)+side*sin(a), and off*wide/sin(sweep-a) away.
      vec3 start=from/off;
      float along=clamp(dot(start,ray),-1.,1.),sweep=acos(along),wide=sqrt(max(1e-8,1.-along*along)),before=0.,gone=off;
      vec3 side=(ray-start*along)/wide;
      float crown=pass==0?${f(zenith)}:${f(brow)};
      vec2 place=aroundPlace(start,crown);
      // Even strides as seen from where the picture was taken.
      float turns=clamp(ceil(sweep/${f(stride)}),8.,${strides}.);
      look=ray; layer=pass; met=false;
      // \`hidden\`: behind something in this picture, \`was\` away. \`deep\`: in the other one too.
      bool hidden=false,seek=false,deep=false,born=true,clearly=false; float was=0.;
      for(int i=1;i<${strides}&&!met;i++){
        if(float(i)>=turns) break;
        float last=sweep*(float(i)-1.)/turns,turned=sweep*float(i)/turns;
        float ends=max(1e-4,sin(sweep-turned)),reach=off*wide/ends;
        // Within a stride the picture is flat, so the places between lie on a line.
        vec2 past=place;
        place=aroundPlace(start*cos(turned)+side*sin(turned),crown);
        place.x+=floor(past.x-place.x+.5);
        if(max(gone,reach)<aroundNear(.5*(past+place),slot,layer)){ hidden=born=false; before=off*sin(turned)/ends; gone=reach; continue; }
        for(int j=1;j<=steps;j++){
          float a=mix(last,turned,float(j)/float(steps)),turn=sin(a),left=max(1e-4,sin(sweep-a)),t=off*turn/left,since=before;
          vec3 q=start*cos(a)+side*turn; float l=off*wide/left; bool low=q.y<${f(Math.sin(brow - 0.03))};
          before=t;
          // Above the second picture nothing is known.
          if(pass==1&&!low){ hidden=true; was=1e5; continue; }
          float s=aroundFarAt(mix(past,place,float(j)/float(steps)),slot,layer);
          if(aroundClear(q,l,s,floorAt,slot,layer)){ hidden=born=false; continue; }
          // Water that the rim hides from the seat: the ray begins behind it.
          if(born&&!hidden){ hidden=seek=deep=true; was=1e5; }
          if(!hidden){
            vec3 h=from+ray*aroundCross(from,ray,since,t,slot,layer,floorAt);
            float far=length(h); was=aroundFar(h/far,slot,layer);
            if(far-was<.02+.012*far||was>12.){ met=true; look=h/far; break; }
            // It went in under the lip of the rim, so it met the wall below, just over
            // the water. A blade of grass or a chipped edge has no such wall.
            vec2 rim=abs(h.xz+aroundFrom[slot].xz-aroundOver[slot].xy)-aroundOver[slot].zw;
            vec3 beside=.006*vec3(h.z,0.,-h.x),wider=2.5*beside;
            if(!pair&&h.y<floorAt+.12&&max(rim.x,rim.y)<.8&&max(max(aroundFar((h+beside)/far,slot,layer),aroundFar((h-beside)/far,slot,layer)),max(aroundFar((h+wider)/far,slot,layer),aroundFar((h-wider)/far,slot,layer)))<far){ met=true; look=normalize(vec3(h.x,min(from.y,0.)+.05,h.z)); break; }
            if(pair&&pass==0&&was<9.&&aroundMiddle(h/far*was,slot,layer)) blocked=true;
            // It passes behind something. Close to the rim the second picture knows what is
            // there.
            hidden=true; deep=false; seek=!pair&&was<9.;
          }
          // It comes out from behind that thing, and is behind the next: it went in unseen.
          if(low&&s>1.05*was+.15){ if(clearly){ met=true; look=q; break; } clearly=true; continue; }
          clearly=false;
          if(!born) was=s;
          if(!seek||!low) continue;
          if(aroundClear(q,l,aroundFar(q,slot,1),floorAt,slot,1)){ deep=false; continue; }
          if(deep) continue;
          vec3 h=from+ray*aroundCross(from,ray,since,t,slot,1,floorAt);
          float far=length(h);
          if(far-aroundFar(h/far,slot,1)<.02+.012*far){ met=true; look=h/far; layer=1; break; }
          deep=true;
        }
        gone=reach;
      }
    }
    if(blocked&&!met){ from=at-aroundFrom[slot].xyz; off=length(from); look=first; layer=0; met=found; }
    // Farther off than the last step the ray turns so little that it closes in by itself.
    if(!met&&ray.y>${f(Math.sin(brow - 0.03))}) layer=0;
    if(!met) for(int k=0;k<4;k++){
      float s=max(aroundFar(look,slot,layer),off+.01),b=dot(from,ray);
      look=normalize(from+ray*(sqrt(max(0.,b*b-off*off+s*s))-b));
    }
    seen=aroundLight(look,aroundFar(look,slot,layer),slot,layer);
    return aroundFrom[slot].w;
  }
  float poolAround(vec3 at,vec3 ray,int steps,out vec3 seen){
    vec3 still=vec3(0.);
    float calm=mirrorShown>0. ? mirrorShown*poolMirror(at,ray,still) : 0.;
    if(calm>=1.){ seen=still; return 1.; }
    float known=poolTraced(at,ray,steps,seen);
    if(calm<=0.) return known;
    float whole=known+(1.-known)*calm;
    seen=mix(seen*known,still,calm)/max(1e-4,whole);
    return whole;
  }`

// Copies one side into the round picture, with distances.
const sheet = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    name: 'round picture',
    depthTest: false,
    depthWrite: false,
    uniforms: {
      picture: { value: null },
      depth: { value: null },
      clip: { value: new T.Matrix4() },
      ahead: { value: new T.Vector3() },
      top: { value: 0 },
      start: { value: near },
      outer: { value: 0 },
    },
    vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D picture,depth;uniform mat4 clip;uniform vec3 ahead;uniform float top,start,outer;varying vec2 st;
    void main(){
      float turn=(st.x-.5)*${f(2 * Math.PI)},crown=outer>.5?${f(brow)}:${f(zenith)},rise=${f(lowest)}+(crown-(${f(lowest)}))*pow(st.y,${f(bend)});
      vec3 d=vec3(sin(turn)*cos(rise),sin(rise),-cos(turn)*cos(rise));
      vec4 q=clip*vec4(d,1.);
      vec2 p=q.xy/q.w*.5+.5;
      if(q.w<=0.||p.x<0.||p.x>1.||p.y<0.||p.y>1.) discard;
      vec4 c=textureLod(picture,p,0.);
      float deep=textureLod(depth,p,0.).r;
      float along=max(1e-4,dot(d,ahead));
      bool up=d.y>max(abs(d.x),abs(d.z));
      if(up!=(top>.5)||(!up&&along<max(abs(d.x),abs(d.z))-1e-5)) discard;
      float away=deep>.999999?60000.:start*${f(far)}/(${f(far)}-deep*(${f(far)}-start))/along;
      gl_FragColor=vec4(min(max(c.rgb,vec3(0.)),vec3(400.)),min(away,60000.));
    }`,
  }),
)
sheet.frustumCulled = false

// Copies a true mirror beside the other pictures.
const copy = new T.ShaderMaterial({
  name: 'mirror of a walker at rest',
  depthTest: false,
  depthWrite: false,
  uniforms: {
    picture: { value: null },
    depth: { value: null },
    from: { value: new T.Vector2() },
    // The part of the picture that this mirror fills, and the way back from it into the scene.
    part: { value: new T.Vector4(0, 0, 1, 1) },
    back: { value: new T.Matrix4() },
  },
  vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D picture,depth;uniform vec2 from;uniform vec4 part;uniform mat4 back;
    void main(){
      vec2 p=gl_FragCoord.xy-from;
      float d=texelFetch(depth,ivec2(p),0).r;
      // How far in front of the eye it is.
      float w=d<1.?(back*vec4(vec3((p-part.xy)/part.zw,d)*2.-1.,1.)).w:0.;
      gl_FragColor=vec4(clamp(texelFetch(picture,ivec2(p),0).rgb,0.,400.),w>1./60000.?1./w:60000.);
    }`,
})

// Lays the mirrors that are kept into the sheet as the eye sees them now: one of these for each pool.
const lay = new T.ShaderMaterial({
  name: 'mirror of this moment',
  depthTest: false,
  depthWrite: false,
  uniforms: {
    around: { value: null },
    // The part of the sheet, from its low corner to its high one, the way back from it into the scene,
    // the eye's image under the water, and the level of that.
    part: { value: new T.Vector4() },
    back: { value: new T.Matrix4() },
    image: { value: new T.Vector3() },
    level: { value: 0 },
    // Of each row: how the scene falls into its mirror, the part of the store it fills, how much it
    // counts, and whether the eye has moved since it was drawn.
    project: { value: Array.from({ length: calm.rows }, () => new T.Matrix4()) },
    kept: { value: Array.from({ length: calm.rows }, () => new T.Vector4()) },
    counts: { value: Array.from({ length: calm.rows }, () => new T.Vector2()) },
  },
  vertexShader:
    'uniform vec4 part;varying vec2 at;void main(){at=position.xy;gl_Position=vec4(mix(part.xy,part.zw,position.xy*.5+.5)*2.-1.,0.,1.);}',
  fragmentShader: `uniform sampler2D around;varying vec2 at;uniform mat4 back;uniform vec3 image;uniform float level;
    uniform mat4 project[${calm.rows}];uniform vec4 kept[${calm.rows}];uniform vec2 counts[${calm.rows}];
    // How far in front of the mirror's eye the first thing at this place of its picture is.
    float deepAt(vec2 u,int i){
      // Not a mean of its neighbours: between a pillar and what is far behind it lies nothing halfway, and
      // rays that met it there gave the pillar teeth.
      vec2 size=vec2(textureSize(around,0)),grain=.5/size;
      return texelFetch(around,ivec2((kept[i].xy+clamp(u*kept[i].zw,grain,kept[i].zw-grain))*size),0).a;
    }
    // What one mirror shows of a ray from the water, and how much of it counts. It ends where nobody had
    // looked. \`sure\` falls where something hid from it what the ray would meet.
    // The ray is followed until it goes behind something. Between where it leaves the water and where it
    // is lost in the distance it runs along a straight line in the picture, and one over its depth
    // changes evenly on the way. From where the mirror was drawn that line is a point.
    float shownIn(int i,vec3 at,vec3 ray,out vec3 seen,out float sure,out float away_){
      seen=vec3(0.); sure=1.; away_=0.;
      vec4 from=project[i]*vec4(at,1.),away=project[i]*vec4(ray,0.);
      if(from.w<=.02||away.w<=.02) return 0.;
      vec2 first=from.xy/from.w*.5+.5,last=away.xy/away.w*.5+.5,u=last,grain=.5/vec2(textureSize(around,0));
      if(counts[i].y>0.){
        // Dots between the two.
        float apart=length((last-first)*kept[i].zw*.5/grain),many=clamp(ceil(apart),1.,32.),near=1./from.w;
        float before=0.,beside=1.,met=-1.;
        bool hidden=false;
        for(int k=1;k<=32;k++){
          if(float(k)>many) break;
          float far=float(k)/many;
          if(near*(1.-far)>=1./deepAt(mix(first,last,far),i)){ hidden=false; before=far; continue; }
          if(!hidden) for(int j=0;j<5;j++){
            float m=.5*(before+far);
            if(near*(1.-m)>=1./deepAt(mix(first,last,m),i)) before=m; else far=m;
          }
          float there=1./deepAt(mix(first,last,far),i);
          // Far behind it at once, the ray has passed its edge and didn't meet it.
          if(there-near*(1.-far)<.04*near/many+.03*there){ met=far; break; }
          // The last dots before the edge already hold some of the thing itself.
          if(!hidden) beside=max(0.,before-2.5/max(apart,1e-3));
          hidden=true; before=float(k)/many;
        }
        // What stands behind an edge isn't in the picture. What shows next to it is the best guess.
        if(met<0.){ met=hidden?beside:1.; if(hidden) sure=.02; }
        // An edge of something nearer that ends right here has mixed its colour in, and would be left as
        // a hair where that thing stood.
        float aside=min(1.5,.5*apart)/max(apart,1e-3),here=deepAt(mix(first,last,met),i);
        if(deepAt(mix(first,last,met+aside),i)<.97*here) met-=aside;
        else if(deepAt(mix(first,last,met-aside),i)<.97*here) met+=aside;
        u=mix(first,last,met);
      }
      vec2 beyond=max(-u,u-1.);
      float share=1.-smoothstep(0.,.04,max(beyond.x,beyond.y));
      if(share>0.) seen=textureLod(around,clamp(kept[i].xy+clamp(u,0.,1.)*kept[i].zw,kept[i].xy+grain,kept[i].xy+kept[i].zw-grain),0.).rgb;
      away_=max(0.,(deepAt(u,i)-from.w)/away.w);
      return share;
    }
    void main(){
      vec4 to=back*vec4(at,1.,1.);
      vec3 ray=normalize(to.xyz/to.w-image);
      vec3 from=image+ray*(level-image.y)/max(ray.y,1e-4),sum=vec3(0.);
      // The row that counts more comes first, as it often is enough.
      int first=counts[1].x>counts[0].x?1:0;
      float all=0.,most=0.,far=0.,out_=length(from-image);
      for(int k=0;k<${calm.rows};k++){
        int i=k==0?first:1-first;
        if(counts[i].x<=0.||(all>.9*counts[first].x&&counts[i].x<.01*all)) continue;
        vec3 seen; float sure,met,share=shownIn(i,from,ray,seen,sure,met),own=share*sure*counts[i].x;
        sum+=own*seen; all+=own; far+=own*out_/(out_+met); most=max(most,share);
      }
      // How much this counts, or 1 and which part of the way to what is mirrored lies before the water.
      gl_FragColor=all>0.?vec4(sum/all,most<1.?most:1.+far/all):vec4(0.);
    }`,
})

// Works out the small map from the two pictures above it, and copies it under them.
const survey = new T.ShaderMaterial({
  name: 'round picture in blocks',
  depthTest: false,
  depthWrite: false,
  uniforms: {
    picture: { value: null },
    slot: { value: 0 },
    copy: { value: 0 },
    // The middle of the pool from the seat, its half size, and how far out it is all water.
    middle: { value: [new T.Vector4(), new T.Vector4()] },
    open: { value: 0 },
  },
  vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D picture;uniform int slot,copy;uniform vec4 middle[2];uniform float open;
    void main(){
      ivec2 k=ivec2(gl_FragCoord.xy);
      if(copy==1){ gl_FragColor=texelFetch(picture,ivec2(k.x,k.y%${tall}-${high + rest}),0); return; }
      int layer=k.x/${wide / block},rows=layer==0?${high}:${rest};
      ivec2 first=ivec2(k.x%${wide / block},k.y)*${block}-${beyond};
      float least=60000.,crown=layer==0?${f(zenith)}:${f(brow)};
      if(k.y*${block}<rows) for(int j=0;j<${block + 2 * beyond};j++){
        int y=first.y+j; if(y<0||y>=rows) continue;
        float rise=${f(lowest)}+(crown-(${f(lowest)}))*pow((float(y)+.5)/float(rows),${f(bend)});
        if(rise<${f(lowest)}+.01) continue;
        for(int i=0;i<${block + 2 * beyond};i++){
          float s=texelFetch(picture,ivec2((first.x+i+${wide})%${wide},y+slot*${tall}+layer*${high}),0).a;
          if(s>=least||sin(rise)*s<${f(foot - lift)}) continue;
          float turn=(float(first.x+i)+.5)*${f((2 * Math.PI) / wide)}-${f(Math.PI)};
          vec2 p=(s*cos(rise)*vec2(sin(turn),-cos(turn))-(layer==0?middle[0].xy:middle[1].xy))/middle[0].zw;
          if(sin(rise)*s>=${f(kerb - lift)}||dot(p,p)<open) least=s;
        }
      }
      gl_FragColor=vec4(least);
    }`,
})

// What one side sees, for whatever chooses the plants. It reads how fine they must be from the
// angle between the planes above and below, so those are of a narrower lens that shuts nothing
// out. The true ones stand in for near and far.
const fine = new T.PerspectiveCamera(72, 1, 0.1, 10)
const sight = new T.Frustum(),
  strait = new T.Frustum(),
  narrow = new T.Frustum(),
  clip = new T.Matrix4()
function sightOf(lens: T.PerspectiveCamera) {
  sight.setFromProjectionMatrix(clip.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse))
  narrow.setFromProjectionMatrix(clip.multiplyMatrices(fine.projectionMatrix, lens.matrixWorldInverse))
  const { planes } = sight
  for (const k of [2, 3]) {
    planes[k + 2].copy(planes[k])
    planes[k].copy(narrow.planes[k]).constant = 1e6
  }
  return sight
}

/** Which of a pool's pictures plants are put out for. */
export type ForPool = 'side' | 'mirror'
/**
 * The mirror that plants are put out for: a pool's, or that of glass, by the thing that keeps its
 * picture (`of`), how many times coarser it may be than what the eye sees, and whoever looks into it now.
 */
export type PlantsFor =
  ForPool | { of: object; coarser: number; viewer?: { place: T.Vector3; view: T.Frustum } }
export type AroundUpdate = {
  renderer: T.WebGLRenderer
  scene: T.Scene
  eye: T.PerspectiveCamera
  frustum: T.Frustum
  /** Changes with the sun. */
  light: string
  /** A photograph. Every pool in it gets a true mirror, at once. */
  still: boolean
  /** Whether a wall between hides a box from the eye. */
  hidden: (box: T.Box3) => boolean
  /** Other work is still under way. Begin nothing new. */
  busy: boolean
  /**
   * The eye has just leapt here, and the shapes of the place still come. Only the pools in view get a
   * quick mirror. A finer one follows once they are there.
   */
  landing?: boolean
  /** What is asked before something is drawn that could come later. Without it, all may come. */
  allowance?: Allowance
  /**
   * Puts out all plants, seen from this point, and keeps what is ready for the visitor. A side of
   * the surroundings is seen from the pool, a mirror from the visitor's own image under the water.
   */
  plant: (eye: T.Vector3, frustum: T.Frustum, forPool: ForPool) => void
}
/** `taken` are the pictures taken ahead, and `side` the dots of a side while one is drawn. */
export function poolPictures(scene: T.Scene, taken: TakenPool[] = [], side = sideDots) {
  scene.updateMatrixWorld()
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.name === 'Still water')
      addWater(
        o.geometry,
        o.matrixWorld,
        false,
        o.userData.open,
        o.material.uniforms.basin.value.y,
        o.userData.seat,
        o.userData.alone,
        o.material.uniforms.tiles.value > 0,
      )
  })
  const all = pools()
  const cameras = Array.from({ length: 5 }, () => {
    const lens = new T.PerspectiveCamera(90, 1, near, far)
    lens.rotation.order = 'YXZ'
    // As fine as the eye sees it. Leaves by the water are mirrored one by one.
    for (const layer of [1, 2, closeGround, closeCity]) lens.layers.enable(layer)
    return lens
  })
  let store: T.WebGLRenderTarget | undefined, flat: T.WebGLRenderTarget | undefined
  // `parts` counts what is done of its picture.
  // `strips` are those of a picture that was taken before, once they have come.
  type Held = { pool: Water; light: string; parts: number; taken?: TakenPool; strips?: Strips }
  // The pictures of a pool that has moved since are of no use.
  const takenOf = ({ spot }: Water, light: string) =>
    taken.find(
      ({ seat: [x, y, z], light: by }) =>
        by === light && Math.hypot(x - spot.x, y - spot.y - lift, z - spot.z) < 0.01,
    )
  const load = poolFiles,
    strips = stripCopier(sheet.geometry)
  const letGo = (of?: Strips) => of?.forEach(({ sight, far }) => (sight.close(), far.close()))
  function hold(slot: number, pool: Water, light: string) {
    letGo(held[slot]?.strips)
    const own: Held = (held[slot] = { pool, light, parts: 0, taken: takenOf(pool, light) })
    if (!own.taken) return
    load(own.taken).then(
      (come) => {
        if (held[slot] === own) own.strips = come
        else letGo(come)
      },
      // Then it is drawn after all.
      () => (own.taken = undefined),
    )
  }
  // Puts the next strip in its place.
  function addStrip(renderer: T.WebGLRenderer, slot: number) {
    const own = held[slot]!
    if (!own.parts) seatOf(slot)
    aroundUniforms.around.value = null
    strips.copy(renderer, store!, slot * tall + own.parts * strip, own.strips![own.parts], cameras[0])
    aroundUniforms.around.value = store!.texture
    if (++own.parts < own.strips!.length) return
    own.strips = undefined
    own.parts = whole
    strips.rest()
    drawMap(renderer, slot)
  }
  // The side that is begun and not finished.
  let begun: { own: Held; turn: number } | undefined
  const held: (Held | undefined)[] = Array(slots).fill(undefined)
  const whole = sides * parts
  const seat = new T.Vector3()
  let frame = 0,
    // Whether somebody stands by a pool whose picture for the way is not whole yet.
    half = false
  const distance = (pool: Water, eye: T.Vector3) => pool.box.distanceToPoint(eye)

  const flatView = () =>
    (flat ??= new T.WebGLRenderTarget(side, side, {
      ...viewTarget,
      // Parts are added to it one after another.
      storeMultisampledColorBuffer: true,
      storeMultisampledDepthBuffer: true,
      depthTexture: new T.DepthTexture(side, side, T.FloatType),
      resolveDepthBuffer: true,
    }))

  // Tells the water from where the pictures of its pool are taken, and which water that is.
  function seatOf(slot: number) {
    const own = held[slot]!
    seat.copy(own.pool.spot)
    seat.y += lift
    const from = aroundUniforms.aroundFrom.value[slot],
      over = aroundUniforms.aroundOver.value[slot]
    const { box } = own.pool
    // Drawn again, the old picture stays until each of its sides is replaced.
    from.set(seat.x, seat.y, seat.z, from.w)
    over.set(
      (box.min.x + box.max.x) / 2,
      (box.min.z + box.max.z) / 2,
      (box.max.x - box.min.x) / 2,
      (box.max.z - box.min.z) / 2,
    )
    const round = own.pool.area > 0.75 * 4 * over.z * over.w
    aroundUniforms.aroundLevel.value[slot].set(box.min.y - 0.4, box.max.y + 0.4, round ? 0.72 : 0)
    const { pillar } = own.pool
    const across = aroundUniforms.aroundAcross.value[slot].set(0, 0, 0, 0)
    if (pillar) across.set(2 * over.x - seat.x, seat.y, 2 * over.y - seat.z, 1)
    return across
  }
  // Draws side `turn` of the two pictures, one part of the things in it at a time.
  function drawSide(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    slot: number,
    plant: AroundUpdate['plant'],
    turn: number,
    part: number,
  ) {
    const own = held[slot]!,
      k = turn % 5,
      outer = turn > 4
    const { box, pillar } = own.pool,
      across = seatOf(slot)
    if (pillar && outer) seat.set(across.x, seat.y, across.z)
    const flat = flatView()
    const lens = cameras[k]
    lens.position.copy(seat)
    lens.rotation.set(k === 4 ? Math.PI / 2 : 0, k === 4 ? 0 : (-k * Math.PI) / 2, 0)
    if (lens.coordinateSystem !== renderer.coordinateSystem) {
      lens.coordinateSystem = renderer.coordinateSystem
      lens.updateProjectionMatrix()
    }
    // Begin beyond whatever stands within three metres of the water.
    const edge = [seat.z - box.min.z, box.max.x - seat.x, box.max.z - seat.z, seat.x - box.min.x][k]
    const start = outer && !pillar ? Math.max(1, edge) + 2.9 : near
    lens.near = start
    lens.updateProjectionMatrix()
    lens.updateMatrixWorld()
    plant(seat, sightOf(lens), 'side')
    const clears = renderer.autoClear
    renderer.setRenderTarget(flat)
    renderer.autoClear = !part
    renderStatic(renderer, scene, lens, { part, of: parts })
    begun = { own, turn }
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    if (part < parts - 1) return
    begun = undefined
    bend(renderer, slot, lens, k === 4, outer)
  }
  // Bends the side that was drawn into its part of the round picture.
  function bend(
    renderer: T.WebGLRenderer,
    slot: number,
    lens: T.PerspectiveCamera,
    top: boolean,
    outer: boolean,
  ) {
    // Made when the pool took its place.
    if (!store || !flat) return
    const clears = renderer.autoClear
    const { uniforms } = sheet.material
    uniforms.picture.value = flat.texture
    uniforms.depth.value = flat.depthTexture
    uniforms.top.value = top ? 1 : 0
    uniforms.start.value = lens.near
    uniforms.outer.value = outer ? 1 : 0
    lens.getWorldDirection(uniforms.ahead.value)
    // Directions only, so the eye's own place drops out.
    uniforms.clip.value
      .copy(lens.matrixWorldInverse)
      .setPosition(0, 0, 0)
      .premultiply(lens.projectionMatrix)
    store.viewport.set(0, slot * tall + (outer ? high : 0), wide, outer ? rest : high)
    store.scissor.copy(store.viewport)
    store.scissorTest = true
    aroundUniforms.around.value = null
    renderer.autoClear = false
    renderer.setRenderTarget(store)
    renderer.render(sheet, lens)
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    aroundUniforms.around.value = store.texture
  }
  // Sides that nobody needs hold plain sky, not what another pool left there.
  function clear(renderer: T.WebGLRenderer, slot: number) {
    store ??= new T.WebGLRenderTarget(wide, storeHigh, {
      type: T.HalfFloatType,
      depthBuffer: false,
      wrapS: T.RepeatWrapping,
      generateMipmaps: false,
    })
    const gl = renderer.getContext() as WebGL2RenderingContext
    store.viewport.set(0, slot * tall, wide, tall)
    store.scissor.copy(store.viewport)
    store.scissorTest = true
    aroundUniforms.aroundFrom.value[slot].w = 0
    renderer.setRenderTarget(store)
    gl.clearBufferfv(gl.COLOR, 0, [0.5, 0.56, 0.62, 60000])
    renderer.setRenderTarget(null)
  }
  function dropFlat() {
    flat?.depthTexture?.dispose()
    flat?.dispose()
    flat = undefined
    begun = undefined
  }

  // The mirrors of a photograph, one above the other in one picture.
  let still: T.WebGLRenderTarget | undefined
  const glass = new T.PerspectiveCamera()
  glass.matrixAutoUpdate = glass.matrixWorldAutoUpdate = false
  for (const layer of [1, 2, closeGround, closeCity]) glass.layers.enable(layer)
  const above = new T.Vector3(0, 1, 0)
  function dropMirrors() {
    rows.fill(undefined)
    aroundUniforms.mirrorPart.value.forEach((part) => part.set(0, 0, 0, 0))
    aroundUniforms.mirrorShown.value = 0
    still?.dispose()
    still = undefined
  }
  type Size = { w: number; h: number; y: number }
  type Mirror = Size & { pool: Water; part: T.Box2 }
  // Which part of the picture each pool fills, one above the other, in a picture of so many dots.
  function layMirrors(
    { eye }: AroundUpdate,
    pools: Water[],
    { width, height }: { width: number; height: number },
    more = 0,
  ) {
    const edge = 1.06 + more
    let y = 0
    return pools.flatMap((pool): Mirror[] => {
      const { min, max } = pool.box,
        { level } = pool
      if (eye.position.y < level + 0.02) return []
      behind(eye, above, level, glass)
      clip.multiplyMatrices(glass.projectionMatrix, glass.matrixWorldInverse)
      const corners = [
        new T.Vector3(min.x, level, min.z),
        new T.Vector3(max.x, level, min.z),
        new T.Vector3(max.x, level, max.z),
        new T.Vector3(min.x, level, max.z),
      ]
      // A little more than the water fills, for where a ripple turns the ray.
      const part = new T.Box2()
      spread(corners, (p) => p, clip, part)
      part
        .expandByScalar(0.03)
        .intersect(new T.Box2(new T.Vector2(-edge, -edge), new T.Vector2(edge, edge)))
      if (part.isEmpty()) return []
      const w = Math.ceil(((part.max.x - part.min.x) * width) / 2),
        h = Math.ceil(((part.max.y - part.min.y) * height) / 2)
      if (w < 2 || h < 2) return []
      y += h
      return [{ pool, part, w, h, y: y - h }]
    })
  }
  // The same for a walker, whatever the dots of the moment.
  const dots = ({ aspect }: T.PerspectiveCamera) => ({
    width: aspect * sheetNow.rows,
    height: sheetNow.rows,
  })
  const mirrorTarget = (jobs: Size[], deep: boolean) => {
    const across = Math.max(...jobs.map((j) => j.w)),
      along = jobs.reduce((sum, j) => sum + j.h, 0)
    const target = new T.WebGLRenderTarget(across, along, {
      ...viewTarget,
      resolveDepthBuffer: deep,
      depthTexture: deep ? new T.DepthTexture(across, along, T.FloatType) : null,
    })
    target.scissorTest = true
    return target
  }
  // Puts the eye's image under the water of a pool, with a view as wide as its part of the picture.
  function aimAt(eye: T.PerspectiveCamera, { level, spot }: Water, part: T.Box2) {
    behind(eye, above, level, glass)
    // The ground has no hole where a sunken basin lies, and slabs have no sides to be seen
    // from below. Begin above both.
    cutTo(glass, part, above, spot.y > level ? spot.y + 0.04 : spot.y)
  }
  // Draws the mirror of one pool, or a strip of it.
  function drawMirror(
    { renderer, scene, eye, plant }: Pick<AroundUpdate, 'renderer' | 'scene' | 'eye' | 'plant'>,
    target: T.WebGLRenderTarget,
    { pool, part, w, h, y }: Mirror,
  ) {
    // The water in the mirrors must not read the picture that is being drawn.
    const { around, mirrorShown } = aroundUniforms,
      was = [around.value, mirrorShown.value] as const,
      clears = renderer.autoClear
    around.value = null
    mirrorShown.value = 0
    behind(eye, above, pool.level, glass)
    clip.multiplyMatrices(glass.projectionMatrix, glass.matrixWorldInverse)
    sight.setFromProjectionMatrix(clip)
    aimAt(eye, pool, part)
    // Leaves are millions of triangles, so a strip has only those of the trees that stand in it. How
    // large they look goes by the upper and the lower edge of the whole view, so those stay.
    clip.multiplyMatrices(glass.projectionMatrix, glass.matrixWorldInverse)
    const { planes } = strait.setFromProjectionMatrix(clip)
    for (const side of [0, 1]) sight.planes[side].copy(planes[side])
    plant(glass.position, sight, 'mirror')
    target.viewport.set(0, y, w, h)
    target.scissor.copy(target.viewport)
    renderer.setRenderTarget(target)
    renderer.autoClear = true
    renderStatic(renderer, scene, glass)
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    ;[around.value, mirrorShown.value] = was
  }
  /** From here on the water of this pool looks up its mirror as this camera saw it. */
  function placeMirror(pool: Water, seen: T.PerspectiveCamera, i: number) {
    const { min, max } = pool.box
    aroundUniforms.mirrorProject.value[i].multiplyMatrices(
      seen.projectionMatrix,
      seen.matrixWorldInverse,
    )
    aroundUniforms.mirrorOver.value[i].set(
      (min.x + max.x) / 2,
      (min.z + max.z) / 2,
      (max.x - min.x) / 2,
      (max.z - min.z) / 2,
    )
    aroundUniforms.mirrorLevel.value[i] = pool.level
  }
  // A photograph gets all of them at once, and uses the picture as it is.
  function drawMirrors(update: AroundUpdate, pools: Water[]) {
    const jobs = layMirrors(update, pools, update.renderer.domElement)
    dropMirrors()
    if (!jobs.length) return
    const target = (still = mirrorTarget(jobs, false))
    jobs.forEach((job, i) => {
      drawMirror(update, target, job)
      placeMirror(job.pool, glass, i)
      aroundUniforms.mirrorPart.value[i].set(
        0,
        job.y / target.height,
        job.w / target.width,
        job.h / target.height,
      )
    })
    aroundUniforms.mirrorShown.value = 1
    aroundUniforms.mirrorNow.value = target.texture
  }

  // Whose mirrors lie in each row, how the scene falls into them and which part of the store they fill,
  // where the eye stood for them, and whether it was on the way.
  type Row = {
    pools: Water[]
    project: T.Matrix4[]
    part: T.Vector4[]
    stood: T.Vector3
    ahead: boolean
    /** How much it counts, how far it has joined the other, and whether light or fair have changed since. */
    counts: number
    joined: number
    old: boolean
  }
  const rows: (Row | undefined)[] = Array(calm.rows).fill(undefined)
  let newest = 0
  const strays = (eye: T.PerspectiveCamera, r: number) =>
    rows[r]?.stood.distanceTo(eye.position) ?? Infinity
  /** Whether there are mirrors that still fit well enough. */
  const there = (eye: T.PerspectiveCamera) => rows.some((_, r) => strays(eye, r) < gone)
  /** Counts each row by how near the eye is to where it was drawn, and lets new ones join slowly. */
  function weigh(eye: T.PerspectiveCamera) {
    const alone = rows.filter(Boolean).length < 2
    rows.forEach((row, r) => {
      if (!row) return
      const goes = !alone && coming?.into === r
      row.joined = alone ? 1 : T.MathUtils.clamp(row.joined + (goes ? -joins : joins), 0, 1)
    })
    // What was drawn in another light goes once the new one is whole.
    rows.forEach((row, r) => {
      const next = rows[1 - r]
      if (row?.old && next && !next.old && next.joined === 1) rows[r] = undefined
    })
    const own = rows.map((row, r) =>
      row ? ((row.joined + 1e-4) * (row.old ? 1e-3 : 1)) / (strays(eye, r) ** 4 + 1e-5) : 0,
    )
    const all = own.reduce((sum, v) => sum + v, 0)
    rows.forEach((row, r) => row && (row.counts = own[r] / all))
  }
  // How much of the water these mirrors show, counted at nine by nine places of each pool: of what an
  // eye sees, or of all that the mirrors of `besides` don't show.
  const spots = Array.from({ length: 81 }, (_, k) => [(k % 9) / 8, Math.floor(k / 9) / 8]),
    within = ({ x, y, w }: T.Vector4) => w > 0 && Math.abs(x) <= w && Math.abs(y) <= w
  type Shown = Pick<Row, 'pools' | 'project' | 'part'>
  function shows(
    pools: Iterable<Water>,
    rows: Shown[],
    { eye, besides }: { eye?: T.PerspectiveCamera; besides?: Shown },
  ) {
    if (eye) clipNow.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    const got = rows.map(() => 0),
      at = new T.Vector4()
    let all = 0,
      any = 0
    for (const pool of pools)
      for (const [u, v] of spots) {
        const { min, max } = pool.box
        const place = () =>
          at.set(min.x + u * (max.x - min.x), pool.level, min.z + v * (max.z - min.z), 1)
        if (eye && !within(place().applyMatrix4(clipNow))) continue
        const shown = ({ pools: has, project, part }: Shown) => {
          const i = has.indexOf(pool)
          return i >= 0 && part[i].z > 0 && within(place().applyMatrix4(project[i]))
        }
        if (besides && shown(besides)) continue
        all++
        const has = rows.map(shown)
        has.forEach((v, k) => (got[k] += +v))
        any += +has.includes(true)
      }
    return { all, got, any }
  }
  /**
   * The row that new mirrors take. Whoever turns away soon sees only a corner of the water. The mirror
   * of that must not take the place of the whole one, or the round picture shows when they turn back. So
   * of two that were drawn near by, the one goes that shows less of the water that the new ones don't
   * show. Their dots tell little: one drawn on the way reaches past the screen, so half a pool can have
   * as many as the whole.
   */
  function rowFor(eye: T.PerspectiveCamera, jobs: Mirror[]) {
    const [one, two] = rows
    if (!one || !two) return one ? 1 : 0
    const less = (a: number, b: number) => (a < b ? 0 : 1)
    const away = [strays(eye, 0), strays(eye, 1)]
    if (Math.max(...away) >= 0.3) return less(-away[0], -away[1])
    const besides = {
      pools: jobs.map(({ pool }) => pool),
      project: jobs.map(({ pool, part }) => {
        aimAt(eye, pool, part)
        return new T.Matrix4().multiplyMatrices(glass.projectionMatrix, glass.matrixWorldInverse)
      }),
      part: jobs.map(({ part }) => new T.Vector4(0, 0, part.max.x - part.min.x, 1)),
    }
    const { got } = shows(new Set([...one.pools, ...two.pools]), [one, two], { besides })
    const [a, b] = [one, two].map(({ ahead }, r) => got[r] * (ahead ? 1 : lingers[r === newest ? 0 : 1]))
    return a === b ? less(one.counts, two.counts) : less(a, b)
  }

  // The next mirrors.
  type Strip = Mirror & { job: number; x: number; target?: T.WebGLRenderTarget; back?: T.Matrix4 }
  let coming:
    | {
        jobs: Mirror[]
        strips: Strip[]
        eye: T.PerspectiveCamera
        ahead: boolean
        /** Frames from one strip to the next, and since the last one. */
        pace: number
        since: number
        /** The row that they take, once they are whole. */
        into?: number
      }
    | undefined
  const drop = (target?: T.WebGLRenderTarget) => {
    target?.depthTexture?.dispose()
    target?.dispose()
  }
  function dropComing() {
    for (const { target } of coming?.strips ?? []) drop(target)
    coming = undefined
  }
  // Draws the next strip, and puts all in their place once they are whole.
  function drawStrip(update: AroundUpdate, poor: boolean) {
    const { jobs, strips, eye, ahead, pace } = coming!,
      { allowance = freely } = update
    const strip = strips.find(({ target }) => !target)
    if (strip) {
      if (++coming!.since < pace || !(poor || allowance.may())) return
      coming!.since = 0
      strip.target = mirrorTarget([strip], true)
      allowance.run(() => drawMirror({ ...update, eye }, strip.target!, strip))
      strip.back = glass.projectionMatrixInverse.clone()
      if (strips.some(({ target }) => !target)) return
    }
    const into = (coming!.into ??= rowFor(eye, jobs))
    // The other one has to take over first, unless much of the water lacks any.
    if (!poor && rows[into] && rows[1 - into] && rows[into].counts > spent) return
    const part = copyMirrors(update.renderer, into, jobs, strips)
    const project = jobs.map(({ pool, part }) => {
      aimAt(eye, pool, part)
      return new T.Matrix4().multiplyMatrices(glass.projectionMatrix, glass.matrixWorldInverse)
    })
    rows[into] = {
      ...{ pools: jobs.map(({ pool }) => pool), project, part, stood: eye.position.clone(), ahead },
      ...{
        counts: 0,
        joined: 0,
        old: false,
      },
    }
    newest = into
    dropComing()
  }
  // Where in the picture of its job each piece lies, and the target that has it from `y` on.
  type Piece = Size & { job: number; x: number; target?: T.WebGLRenderTarget; back?: T.Matrix4 }
  /** Copies them into a row of the store, and tells which part of it each job fills. */
  function copyMirrors(renderer: T.WebGLRenderer, row: number, jobs: Size[], pieces: Piece[]) {
    if (!store) for (let slot = 0; slot < slots; slot++) clear(renderer, slot)
    let x = 0
    const top = slots * tall + row * calm.high
    const quad = new T.Mesh(sheet.geometry, copy),
      clears = renderer.autoClear
    quad.frustumCulled = false
    renderer.autoClear = false
    aroundUniforms.around.value = null
    const parts = jobs.map(({ w, h }, i) => {
      for (const { job, x: off, y, w, h, target, back } of pieces) {
        if (job !== i) continue
        store!.viewport.set(x + off, top, w, h)
        store!.scissor.copy(store!.viewport)
        renderer.setRenderTarget(store!)
        copy.uniforms.picture.value = target!.texture
        copy.uniforms.depth.value = target!.depthTexture
        copy.uniforms.from.value.set(x + off, top - y)
        copy.uniforms.part.value.set(0, y, w, h)
        if (back) copy.uniforms.back.value.copy(back)
        renderer.render(quad, cameras[0])
      }
      x += w
      return new T.Vector4((x - w) / wide, top / store!.height, w / wide, h / store!.height)
    })
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    copy.uniforms.picture.value = copy.uniforms.depth.value = null
    aroundUniforms.around.value = store!.texture
    return parts
  }
  // Lays both rows into the sheet for this eye, all pools at once. The water reads it from here on.
  let now: T.WebGLRenderTarget | undefined,
    roomy = 0
  const laid = Array.from({ length: mirrors }, () => {
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), lay.clone())
    quad.frustumCulled = false
    return quad
  })
  const table = new T.Group().add(...laid)
  /** The sheet, with room for so much. */
  function sheetFor(w: number, h: number) {
    const [wide, high] = [w, h].map((v) => Math.ceil(v / sheetNow.step) * sheetNow.step)
    roomy = now && 2 * wide * high < now.width * now.height ? roomy + 1 : 0
    now ??= new T.WebGLRenderTarget(wide, high, { type: T.HalfFloatType, depthBuffer: false })
    if (roomy > sheetNow.shrinks) now.setSize(wide, high)
    else now.setSize(Math.max(wide, now.width), Math.max(high, now.height))
    return now
  }
  // What it was last laid out from: the pools and the mirrors, and how much each of those counted.
  let from: unknown[] = []
  function layNow(update: AroundUpdate, pools: Water[]) {
    const { renderer, eye } = update,
      { mirrorPart, mirrorProject, mirrorNow } = aroundUniforms
    const needs = [...pools, ...rows.flatMap((row) => [row?.project, row?.counts])]
    if (rested && needs.length === from.length && needs.every((v, i) => v === from[i])) return
    from = needs
    for (const part of mirrorPart.value) part.set(0, 0, 0, 0)
    const jobs = layMirrors(update, pools.slice(0, mirrors), dots(eye))
    if (!jobs.length) return
    // Never more than there is room for.
    const fit = Math.min(1, sheetNow.high / jobs.reduce((sum, { h }) => sum + h, 0))
    for (const job of jobs)
      Object.assign(job, {
        w: Math.min(sheetNow.wide, job.w),
        y: Math.ceil(job.y * fit),
        h: Math.floor(job.h * fit),
      })
    const target = sheetFor(
        Math.max(...jobs.map(({ w }) => w)),
        Math.max(...jobs.map(({ y, h }) => y + h)),
      ),
      { width, height } = target
    mirrorNow.value = target.texture
    laid.forEach((quad, i) => (quad.visible = i < jobs.length))
    jobs.forEach(({ pool, part, w, h, y }, i) => {
      const { uniforms: own } = laid[i].material
      behind(eye, above, pool.level, glass)
      placeMirror(pool, glass, i)
      // From the part of the view that the water fills to the whole of the sheet that it has there.
      const wideOf = part.getSize(new T.Vector2()),
        middle = part.getCenter(new T.Vector2())
      mirrorProject.value[i].premultiply(
        clip
          .makeScale(2 / wideOf.x, 2 / wideOf.y, 1)
          .multiply(new T.Matrix4().makeTranslation(-middle.x, -middle.y, 0)),
      )
      mirrorPart.value[i].set(0, y / height, w / width, h / height)
      own.around.value = store!.texture
      own.part.value.set(0, y / height, w / width, (y + h) / height)
      own.back.value.copy(mirrorProject.value[i]).invert()
      own.image.value.setFromMatrixPosition(glass.matrixWorld)
      own.level.value = pool.level
      rows.forEach((row, r) => {
        const k = row?.pools.indexOf(pool) ?? -1
        own.counts.value[r].set(k < 0 ? 0 : row!.counts, strays(eye, r) > 1e-4 ? 1 : 0)
        if (k < 0) return
        own.project.value[r].copy(row!.project[k])
        own.kept.value[r].copy(row!.part[k])
      })
    })
    // Nothing of what it held before is needed, so the card fetches nothing.
    const clears = renderer.autoClear
    renderer.autoClear = true
    renderer.setRenderTarget(target)
    renderer.render(table, cameras[0])
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
  }
  // Draws and copies one of a few dots, so that all is there that it needs before anybody comes to a pool.
  // The first mirror of all takes several times as long as any later one.
  let copies = false
  function readyMirrors(renderer: T.WebGLRenderer) {
    if (copies || rows.some(Boolean)) return
    copies = true
    const none = [{ w: 2, h: 2, y: 0 }],
      target = mirrorTarget(none, true),
      [pool] = all,
      eye = new T.PerspectiveCamera(60, 1, 0.1, 1000)
    eye.position.copy(pool.spot).y += 5
    eye.lookAt(pool.spot.x, pool.level, pool.spot.z - 5)
    eye.updateMatrixWorld()
    const part = new T.Box2(new T.Vector2(-1, -1), new T.Vector2(1, 1))
    // The leaves are put out for the visitor, and few dots show none.
    drawMirror({ renderer, scene, eye, plant() {} }, target, { ...none[0], pool, part })
    joinedIn(scene)?.ended(glass)
    copyMirrors(renderer, 0, none, [{ ...none[0], job: 0, x: 0, target }])
    drop(target)
  }

  // Counts the frames since the eye last moved, and gives the pools in view their true mirror
  // once it rests. Returns whether there is more to do.
  const seen = new T.Matrix4(),
    looks = new T.Matrix4()
  // Where the eye goes: its step and its turn from one frame to the next, and where it was.
  const step = { place: new T.Vector3(), way: new T.Quaternion() },
    before = { place: new T.Vector3(), way: new T.Quaternion() },
    turned = new T.Quaternion(),
    axis = new T.Vector3()
  // Frames that the first mirror after a leap may still take, not counting those of the landing.
  let leapt = 0,
    /** Whether it leapt with this very picture. */
    leaps = false
  function follow(eye: T.PerspectiveCamera) {
    const { position, quaternion } = eye
    step.place.subVectors(position, before.place)
    step.way.copy(quaternion).multiply(before.way.invert())
    // A leap tells nothing about the way, and no mirror from before it is of any use.
    leaps = step.place.length() > leap
    if (leaps) {
      step.way.identity()
      dropComing()
      if (!there(eye)) dropMirrors()
      leapt = 40
    }
    if (step.place.length() > 0.5) step.place.set(0, 0, 0)
    before.place.copy(position)
    before.way.copy(quaternion)
  }
  // The eye as it will be so many frames later.
  function later(eye: T.PerspectiveCamera, frames: number) {
    const then = new T.PerspectiveCamera().copy(eye, false)
    then.position.addScaledVector(step.place, frames)
    const { x, y, z, w } = step.way
    const sine = Math.hypot(x, y, z) * Math.sign(w || 1)
    // It never looks so far ahead that the pool of now is out of its picture.
    if (Math.abs(sine) > 1e-6)
      then.quaternion.premultiply(
        turned.setFromAxisAngle(
          axis.set(x, y, z).divideScalar(sine),
          Math.min(0.2, 2 * frames * Math.asin(Math.min(1, Math.abs(sine)))),
        ),
      )
    then.updateMatrixWorld()
    return then
  }
  // Whether the mirrors in this row show all of the water in view.
  const clipNow = new T.Matrix4(),
    image = new T.Vector3(),
    screen = new T.Vector2(1, 1)
  function covered(eye: T.PerspectiveCamera, pools: Water[], { pools: mine, part, project }: Row) {
    return pools.every((pool) => {
      const i = mine.indexOf(pool)
      if (i < 0 || !part[i].z) return false
      behind(eye, above, pool.level, glass)
      clipNow.multiplyMatrices(glass.projectionMatrix, glass.matrixWorldInverse)
      image.setFromMatrixPosition(glass.matrixWorld)
      const { min, max } = pool.box,
        y = pool.level
      const corners = [
        new T.Vector3(min.x, y, min.z),
        new T.Vector3(max.x, y, min.z),
        new T.Vector3(max.x, y, max.z),
        new T.Vector3(min.x, y, max.z),
      ]
      return covers(corners, (p) => p, clipNow, project[i], screen, image)
    })
  }
  // Keeps the mirrors close to the truth.
  function onTheWay(update: AroundUpdate, pools: Water[]) {
    // Where the mirrors there are leave much of the water bare, the next one can't come too soon.
    const { all: places, any } = shows(
      ...([pools, rows.filter((row) => !!row), { eye: update.eye }] as const),
    )
    const poor = !there(update.eye) || any < bare * places
    if (coming && poor) coming.pace = 1
    if (!coming && pools.length) {
      const has = aroundUniforms.mirrorShown.value > 0 && rows.some(Boolean)
      const fits = (row: Row | undefined, r: number) =>
        row && !row.old && strays(update.eye, r) < worn && covered(update.eye, pools, row)
      const good = rows.find(fits)
      // Somebody stands and looks at it.
      if (good && rested > 2) good.ahead = false
      if (good) return
      const pace = has && !poor ? wayStrips.pace : 1
      // It serves from when it is whole until the next one is, so it is drawn for the middle of that.
      const eye = later(update.eye, 1.5 * wayStrips.many * pace)
      const jobs = layMirrors({ ...update, eye }, pools, dots(eye), margin)
      for (const job of jobs) Object.assign(job, { h: Math.min(job.h, calm.high) })
      if (!jobs.length) return
      // They lie side by side in one row.
      const long = jobs.reduce((sum, { w }) => sum + Math.min(w, calm.wide), 0)
      for (const job of jobs) job.w = Math.floor(Math.min(job.w, calm.wide) * Math.min(1, wide / long))
      const all = jobs.reduce((sum, { w }) => sum + w, 0)
      const strips = jobs.flatMap(({ pool, part, w, h }, job) => {
        const many = Math.max(1, Math.round((wayStrips.many * w) / all)),
          edge = (k: number) => Math.round((k * w) / many),
          across = (x: number) => part.min.x + ((part.max.x - part.min.x) * x) / w
        return Array.from({ length: many }, (_, k) => {
          const [x, end] = [edge(k), edge(k + 1)]
          const own = new T.Box2(
            new T.Vector2(across(x), part.min.y),
            new T.Vector2(across(end), part.max.y),
          )
          return { pool, job, part: own, x, y: 0, w: end - x, h }
        })
      })
      coming = { jobs, strips, eye, ahead: rested < 1, pace, since: pace }
    }
    // The picture of a leap draws all of the scene for the first time from there. A strip shows only with
    // the others, so it would make that picture twice as long for nothing.
    if (coming && !leaps) drawStrip(update, poor)
  }
  let rested = 0,
    lit = ''
  function trueMirrors(update: AroundUpdate, wanted: { pool: Water }[]) {
    const { eye, frustum, light, hidden } = update,
      shown = aroundUniforms.mirrorShown
    looks.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    rested = looks.equals(seen) ? rested + 1 : 0
    seen.copy(looks)
    if (light !== lit) grownOld()
    lit = light
    follow(eye)
    const pools = wanted
      .map((w) => w.pool)
      .filter((pool) => frustum.intersectsBox(pool.box) && fills(pool, eye) > 1e-3 && !hidden(pool.box))
    // One that was large enough stays so for a while, or it would come and go at the limit.
    const large = pools.filter(
      (pool) => fills(pool, eye) > (rows.some((row) => row?.pools.includes(pool)) ? 2e-3 : 3e-3),
    )
    onTheWay(update, large)
    weigh(eye)
    const has = there(eye)
    // After a leap the plain sky shows until then, as the round picture breaks up pillars.
    if ((has && shown.value === 1) || !large.length) leapt = 0
    else if (leapt && !update.landing) leapt--
    if (leapt)
      held.forEach((own, slot) => {
        if (own && large.includes(own.pool)) aroundUniforms.aroundFrom.value[slot].w = 0
      })
    // Where no water is in view nothing has to fade, and what is there may serve for a moment more.
    if (pools.length) shown.value = T.MathUtils.clamp(shown.value + (has ? appears : -appears), 0, 1)
    if (!shown.value && !has) dropMirrors()
    if (shown.value) layNow(update, pools)
    return !!coming || joining() || (shown.value > 0 && shown.value < 1)
  }
  /** They stay until the new ones are whole. */
  function grownOld() {
    dropComing()
    for (const row of rows) if (row) row.old = true
  }
  const joining = () => rows.some((row) => row && (row.joined < 1 || row.old))

  // The share of a picture that the water of a pool fills.
  function fills(pool: Water, eye: T.PerspectiveCamera) {
    const away = Math.max(0.1, distance(pool, eye.position)),
      high = Math.max(0, eye.position.y - pool.box.max.y)
    const sky = 2 * Math.tan((eye.fov * T.MathUtils.DEG2RAD) / 2)
    return (pool.area * high) / (away * away * Math.hypot(away, high) * sky * sky * eye.aspect)
  }

  function drawMap(renderer: T.WebGLRenderer, slot: number) {
    const small = new T.WebGLRenderTarget((2 * wide) / block, map, {
      type: T.HalfFloatType,
      depthBuffer: false,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    })
    const quad = new T.Mesh(sheet.geometry, survey)
    quad.frustumCulled = false
    const clears = renderer.autoClear
    renderer.autoClear = false
    survey.uniforms.picture.value = store!.texture
    survey.uniforms.slot.value = slot
    survey.uniforms.copy.value = 0
    const over = aroundUniforms.aroundOver.value[slot],
      from = aroundUniforms.aroundFrom.value[slot]
    const across = aroundUniforms.aroundAcross.value[slot]
    ;[from, across.w ? across : from].forEach((seat, i) =>
      survey.uniforms.middle.value[i].set(over.x - seat.x, over.y - seat.z, over.z, over.w),
    )
    survey.uniforms.open.value = aroundUniforms.aroundLevel.value[slot].z
    renderer.setRenderTarget(small)
    renderer.render(quad, cameras[0])
    survey.uniforms.picture.value = small.texture
    survey.uniforms.copy.value = 1
    store!.viewport.set(0, slot * tall + high + rest, small.width, map)
    store!.scissor.copy(store!.viewport)
    renderer.setRenderTarget(store!)
    renderer.render(quad, cameras[0])
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    survey.uniforms.picture.value = null
    small.dispose()
  }

  return {
    pools: all,
    /** The true mirrors that are kept for a walker: how the scene falls into each, and how much it counts. */
    kept: () =>
      rows.flatMap(
        (row) =>
          row?.project.map((project) => ({
            project,
            counts: row.counts,
            ahead: row.ahead,
          })) ?? [],
      ),
    /** Whether somebody who stands still waits for a mirror, so that frames should not idle. */
    waiting: () =>
      !!coming ||
      half ||
      joining() ||
      (aroundUniforms.mirrorShown.value > 0 && aroundUniforms.mirrorShown.value < 1),
    /**
     * Draws pictures of next to nothing. The card and the page make what every pool needs, while nobody
     * looks, or the first pool on the way would stop the visitor for it.
     */
    ready(renderer: T.WebGLRenderer) {
      if (!all.length) return
      if (store) return readyMirrors(renderer)
      clear(renderer, 0)
      const files = all.filter((pool) => takenOf(pool, 'walk')).length
      if (files) strips.ready(renderer, store!, cameras[0])
      if (files < all.length) {
        renderer.setRenderTarget(flatView())
        renderer.clear()
        bend(renderer, 0, cameras[0], false, false)
      }
      drawMap(renderer, 0)
      clear(renderer, 0)
      dropFlat()
      readyMirrors(renderer)
    },
    /** Something new stands in the fair. Take every picture again. */
    renew() {
      grownOld()
      for (const own of held) if (own && !own.taken) own.parts = 0
    },
    /**
     * Draws the pictures of one pool at once, for tools/makeMirrors.mjs. They lie at the bottom of
     * the texture returned. `finish` lets a slow card end what it was given, part by part.
     */
    async take(
      { renderer, scene, plant }: Pick<AroundUpdate, 'renderer' | 'scene' | 'plant'>,
      pool: Water,
      finish?: () => Promise<void>,
    ) {
      if (held[0]?.pool !== pool || held[0].taken) {
        held[0] = { pool, light: 'walk', parts: 0 }
        clear(renderer, 0)
      }
      for (let turn = 0; turn < sides; turn++)
        for (let part = 0; part < parts; part++) {
          drawSide(renderer, scene, 0, plant, turn, part)
          await finish?.()
        }
      drawMap(renderer, 0)
      held[0].parts = whole
      const [x, y, z] = pool.spot.toArray()
      return {
        texture: store!.texture,
        seat: [x, y + lift, z],
        wide,
        high: high + rest,
        tall: store!.height,
      }
    },
    // Returns whether a pool near the eye still waits for its picture.
    step(update: AroundUpdate) {
      const { renderer, scene, eye, frustum, light, hidden, plant, allowance = freely } = update,
        busy = update.busy || !!update.landing
      frame++
      const from = eye.position
      const wanted = all
        .map((pool) => ({ pool, away: distance(pool, from) }))
        .filter(
          ({ pool, away }) =>
            away < (update.still ? 90 : call) &&
            // A photograph needs no picture of a pool out of sight or of a few pixels.
            (!update.still ||
              (frustum.intersectsBox(pool.box) && fills(pool, eye) > 1e-3 && !hidden(pool.box))),
        )
        .sort((p, q) => p.away - q.away)
        .slice(0, update.still ? mirrors : slots)
      if (update.still) {
        rested = 0
        drawMirrors(
          update,
          wanted.map((w) => w.pool),
        )
        return false
      }
      if (still) {
        dropMirrors()
        aroundUniforms.around.value = store?.texture ?? null
      }
      half = false
      const resting = !update.busy && trueMirrors(update, wanted)
      // One thing at a time.
      if (coming && rested >= patience) return true
      let fading = resting
      for (const { pool, away } of wanted) {
        // What comes from files costs nothing that the view waits for.
        if (busy && !takenOf(pool, light)) continue
        let slot = held.findIndex((own) => own?.pool === pool)
        if (slot < 0) {
          // Take an empty place, or that of the farthest pool nobody wants. A pool gives way
          // only to one that is clearly nearer, so two never trade places at every step.
          slot = held.findIndex((own) => !own)
          if (slot < 0) {
            const others = held
              .map((own, i) => ({ i, away: distance(own!.pool, from), pool: own!.pool }))
              .filter((o) => !wanted.some((w) => w.pool === o.pool))
              .sort((p, q) => q.away - p.away)
            if (!others.length || others[0].away < away + 3) continue
            slot = others[0].i
          }
          hold(slot, pool, light)
          clear(renderer, slot)
        }
        if (held[slot]!.light !== light) {
          hold(slot, pool, light)
          clear(renderer, slot)
        }
        const own = held[slot]!
        const shown = aroundUniforms.aroundFrom.value[slot]
        if (own.taken && own.parts < whole) {
          if (own.strips) addStrip(renderer, slot)
          half ||= rested >= patience
          return true
        }
        if (own.parts < whole) {
          // A part at a time on the way there, so that nobody waits for it, and faster for
          // whoever lands beside the water. Who stands still waits for nothing, but needs it at
          // the first step.
          const stands = rested >= patience
          half = stands
          if (stands || (!leaps && frame % (away < 12 ? 2 : 3) === 0 && allowance.may())) {
            const turn = Math.floor(own.parts / parts)
            // Another pool's side was drawn in between.
            if (begun?.own !== own || begun.turn !== turn) own.parts = turn * parts
            allowance.run(() => drawSide(renderer, scene, slot, plant, turn, own.parts % parts))
            if (++own.parts === whole) drawMap(renderer, slot)
          }
          return true
        } else if (shown.w < 1 && !leapt) {
          shown.w = Math.min(1, shown.w + 0.05)
          fading ||= shown.w < 1
        }
      }
      if (busy) return wanted.length > 0
      // Nobody needs the side view once every picture is whole.
      if (!fading || resting) dropFlat()
      return fading
    },
  }
}
