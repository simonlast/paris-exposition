import * as T from 'three'
import { closeGround } from '../ground.ts'
import { closeCity } from '../kit.ts'
import { renderStatic } from './staticBatches.ts'
import { viewTarget } from './viewTarget.ts'

// What still water mirrors. Everything round a pool is drawn once, from a point just
// above the water, into a picture that also holds how far away each thing is. Every
// pixel of the pool then follows its own mirrored ray through that picture until it
// meets something. So a pool mirrors its real trees, walls and sky at the right place
// from wherever you stand, and nothing is drawn twice while you walk.

// Pools held at once, the nearest first.
const slots = 2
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
  short = 16,
  // Texels by which the small map looks past the edge of each block.
  beyond = 12
// Things lower than this over the seat's own water are its rim, and no ray meets them.
const kerb = 0.1
// What stands in the middle of a basin, such as a pillar, is met from here up. It must
// touch its own mirror image.
const foot = 0.03
const near = 0.04,
  far = 3000,
  side = 1536
// Views that make up the two pictures: round and up, then round again.
const sides = 9
// For whoever walks a side takes this many frames, each of which adds a part of the things
// in it, so that no frame takes much longer than the next.
const parts = 6
// Metres from which a pool is made ready, and at which it lets go of its place.
const call = 45

// `pillar`: something stands in the middle of the water. One point cannot see it all
// round, so such a pool takes its second picture from across it.
export type Water = { box: T.Box3; spot: T.Vector3; area: number; pillar: boolean }
const waters: Water[] = []
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3()

// Tell of a piece of still water, in world space. It is drawn by a material that asks
// `poolAround` below.
export function addWater(shape: T.BufferGeometry, place: T.Matrix4, pillar = false, open = false) {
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
  const off = ({ at, area }: (typeof spots)[0]) => at.distanceTo(aim) - 0.2 * Math.sqrt(area)
  const { at: spot } = spots.reduce((best, s) => (off(s) < off(best) ? s : best))
  waters.push({ box, spot, area, pillar })
}

// Sheets that touch, or stand over each other in one fountain, share a picture.
function pools() {
  const found: Water[] = []
  for (const w of [...waters].sort((p, q) => q.area - p.area)) {
    const grown = w.box.clone().expandByVector(new T.Vector3(1, 1.4, 1))
    const pool = found.find((f) => {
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
}

const f = (x: number) => x.toFixed(5)
// Between a direction and its place in the picture, both ways.
const chart = `
  vec2 aroundPlace(vec3 d,float top){
    float rise=(asin(clamp(d.y,-1.,1.))-(${f(lowest)}))/(top-(${f(lowest)}));
    return vec2(atan(d.x,-d.z)*${f(1 / (2 * Math.PI))}+.5,pow(clamp(rise,0.,1.),${f(1 / bend)}));
  }`
const zenith = Math.PI / 2

// `poolAround(at, ray, seen)` gives in `seen` the light that comes back along the ray, and
// returns how far that picture has faded in: 0 where there is none. `at` lies on the
// water, `ray` is of length 1 and points up.
export const aroundGLSL = `
  uniform sampler2D around;uniform vec4 aroundFrom[${slots}];uniform vec4 aroundAcross[${slots}];uniform vec4 aroundOver[${slots}];uniform vec3 aroundLevel[${slots}];
  ${chart}
  // The layer is 0 for the whole picture and 1 for the one without the rim.
  float aroundFar(vec3 d,int slot,int layer){
    int rows=layer==0?${high}:${rest};
    ivec2 k=ivec2(aroundPlace(d,layer==0?${f(zenith)}:${f(brow)})*vec2(${wide}.,float(rows)));
    return texelFetch(around,ivec2(k.x%${wide},clamp(k.y,0,rows-1)+slot*${tall}+layer*${high}),0).a;
  }
  vec3 aroundLight(vec3 d,float away,int slot,int layer){
    float rows=layer==0?${high}.:${rest}.;
    vec2 p=aroundPlace(d,layer==0?${f(zenith)}:${f(brow)});
    // Four looks close together, as even still water softens what it mirrors.
    // Only what is as far off as the thing that was met, or sky would shine round its edge.
    vec4 sum=vec4(0.),any=vec4(0.);
    for(int k=0;k<4;k++){
      vec2 o=vec2(k<2?-.8:.8,k==0||k==3?-.8:.8)*mat2(.89,.45,-.45,.89);
      float y=(clamp(p.y*rows+o.y,.5,rows-.5)+float(slot*${tall}+layer*${high}))/${slots * tall}.;
      vec4 c=textureLod(around,vec2(p.x+o.x/${wide}.,y),0.);
      any+=vec4(c.rgb,1.);
      if(abs(c.a-away)<.15*away+.05) sum+=vec4(c.rgb,1.);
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
  bool aroundClear(vec3 q,float l,float s,float least,int slot,int layer){
    if(l<s||q.y/l<${f(Math.sin(lowest + 0.01))}) return true;
    if(aroundMiddle(q*s/l,slot,layer)) least-=${f(kerb - foot)};
    return q.y*s/l<least;
  }
  // Where the ray stops being clear, between a clear point and one that is not.
  float aroundCross(vec3 from,vec3 ray,float lo,float hi,int slot,int layer,float least){
    for(int k=0;k<8;k++){
      float m=.5*(lo+hi); vec3 q=from+ray*m; float l=length(q);
      if(aroundClear(q,l,aroundFar(q/l,slot,layer),least,slot,layer)) lo=m; else hi=m;
    }
    return hi;
  }
  // Nothing in this direction, nor close to it, stands nearer than this.
  float aroundNear(vec3 d,int slot,int layer){
    ivec2 k=ivec2(aroundPlace(d,layer==0?${f(zenith)}:${f(brow)})*vec2(${wide / block}.,layer==0?${high / block}.:${rest / block}.));
    k.x=k.x%${wide / block}+layer*${wide / block};
    return texelFetch(around,ivec2(k.x,min(k.y,layer==0?${high / block - 1}:${rest / block - 1})+slot*${tall}+${high + rest}),0).r;
  }
  float poolAround(vec3 at,vec3 ray,out vec3 seen){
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
      float sweep=acos(clamp(dot(from,ray)/off,-1.,1.)),before=0.,gone=off;
      // Even strides as seen from where the picture was taken.
      float turns=clamp(ceil(sweep/${f(stride)}),8.,${strides}.);
      look=ray; layer=pass; met=false;
      // \`hidden\`: behind something in this picture, \`was\` away. \`deep\`: in the other one too.
      bool hidden=false,seek=false,deep=false,born=true; float was=0.;
      for(int i=1;i<${strides}&&!met;i++){
        if(float(i)>=turns) break;
        float last=sweep*(float(i)-1.)/turns,turned=sweep*float(i)/turns;
        float mid=.5*(last+turned),end=off*sin(turned)/max(1e-4,sin(sweep-turned)),reach=length(from+ray*end);
        vec3 aim=normalize(from+ray*(off*sin(mid)/max(1e-4,sin(sweep-mid))));
        if(max(gone,reach)<aroundNear(aim,slot,layer)){ hidden=born=false; before=end; gone=reach; continue; }
        for(int j=1;j<=${short};j++){
          float a=mix(last,turned,float(j)/${short}.),t=off*sin(a)/max(1e-4,sin(sweep-a)),since=before;
          vec3 q=from+ray*t; float l=length(q); bool low=q.y/l<${f(Math.sin(brow - 0.03))};
          before=t;
          // Above the second picture nothing is known.
          if(pass==1&&!low){ hidden=true; was=1e5; continue; }
          float s=aroundFar(q/l,slot,layer);
          if(aroundClear(q,l,s,floorAt,slot,layer)){ hidden=born=false; continue; }
          // Water that the rim hides from the seat: the ray begins behind it.
          if(born&&!hidden){ hidden=seek=deep=true; was=1e5; }
          if(!hidden){
            vec3 h=from+ray*aroundCross(from,ray,since,t,slot,layer,floorAt);
            float far=length(h); was=aroundFar(h/far,slot,layer);
            if(far-was<.02+.012*far){ met=true; look=h/far; break; }
            // It went in under the lip of the rim, so it met the wall below, just over
            // the water. A blade of grass or a chipped edge has no such wall.
            vec2 rim=abs(h.xz+aroundFrom[slot].xz-aroundOver[slot].xy)-aroundOver[slot].zw;
            vec3 beside=.006*vec3(h.z,0.,-h.x);
            if(!pair&&h.y<floorAt+.12&&max(rim.x,rim.y)<.8&&max(aroundFar((h+beside)/far,slot,layer),aroundFar((h-beside)/far,slot,layer))<far){ met=true; look=normalize(vec3(h.x,min(from.y,0.)+.05,h.z)); break; }
            if(pair&&pass==0&&was<9.&&aroundMiddle(h/far*was,slot,layer)) blocked=true;
            // It passes behind something. Close to the rim the second picture knows what is
            // there.
            hidden=true; deep=false; seek=!pair&&was<9.;
          }
          // It comes out from behind that thing, and is behind the next: it went in unseen.
          if(low&&s>1.05*was+.15){ met=true; look=q/l; break; }
          if(!born) was=s;
          if(!seek||!low) continue;
          if(aroundClear(q,l,aroundFar(q/l,slot,1),floorAt,slot,1)){ deep=false; continue; }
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

export type AroundUpdate = {
  renderer: T.WebGLRenderer
  scene: T.Scene
  eye: T.PerspectiveCamera
  frustum: T.Frustum
  /** Changes with the sun. */
  light: string
  /** Draw at once whatever this view needs, as for a photograph. */
  still: boolean
  /** Whether a wall between hides a box from the eye. */
  hidden: (box: T.Box3) => boolean
  /** Other work is still under way. Begin nothing new. */
  busy: boolean
  /** Puts out all plants, seen from this point. */
  plant: (eye: T.Vector3, frustum: T.Frustum) => void
}
export function poolPictures(scene: T.Scene) {
  scene.updateMatrixWorld()
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.name === 'Still water')
      addWater(o.geometry, o.matrixWorld, false, o.userData.open)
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
  // `parts` counts what is done of the picture a walker needs, and `drawn` marks the sides
  // that are there at all.
  type Held = { pool: Water; light: string; parts: number; drawn: number }
  // The side that is begun and not finished.
  let begun: { own: Held; turn: number } | undefined
  const held: (Held | undefined)[] = Array(slots).fill(undefined)
  const whole = sides * parts
  const seat = new T.Vector3()
  let frame = 0
  const distance = (pool: Water, eye: T.Vector3) => pool.box.distanceToPoint(eye)

  // Draws side `turn` of the two pictures, or one part of the things in it.
  function drawSide(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    slot: number,
    plant: AroundUpdate['plant'],
    turn: number,
    part?: number,
  ) {
    const own = held[slot]!,
      k = turn % 5,
      outer = turn > 4
    seat.copy(own.pool.spot)
    seat.y += lift
    const from = aroundUniforms.aroundFrom.value[slot],
      over = aroundUniforms.aroundOver.value[slot]
    const { box } = own.pool
    from.set(seat.x, seat.y, seat.z, 0)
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
    if (pillar && outer) seat.set(across.x, seat.y, across.z)
    flat ??= new T.WebGLRenderTarget(side, side, {
      ...viewTarget,
      // Parts are added to it one after another.
      storeMultisampledColorBuffer: true,
      storeMultisampledDepthBuffer: true,
      depthTexture: new T.DepthTexture(side, side, T.FloatType),
      resolveDepthBuffer: true,
    })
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
    plant(seat, sightOf(lens))
    const clears = renderer.autoClear
    renderer.setRenderTarget(flat)
    renderer.autoClear = !part
    renderStatic(renderer, scene, lens, part === undefined ? undefined : { part, of: parts })
    begun = { own, turn }
    if (part !== undefined && part < parts - 1) {
      renderer.setRenderTarget(null)
      renderer.autoClear = clears
      return
    }
    begun = undefined
    const { uniforms } = sheet.material
    uniforms.picture.value = flat.texture
    uniforms.depth.value = flat.depthTexture
    uniforms.top.value = k === 4 ? 1 : 0
    uniforms.start.value = start
    uniforms.outer.value = outer ? 1 : 0
    lens.getWorldDirection(uniforms.ahead.value)
    // Made when the pool took its place.
    if (!store) return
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
    own.drawn |= 1 << turn
  }
  // Sides that nobody needs hold plain sky, not what another pool left there.
  function clear(renderer: T.WebGLRenderer, slot: number) {
    store ??= new T.WebGLRenderTarget(wide, tall * slots, {
      type: T.HalfFloatType,
      depthBuffer: false,
      wrapS: T.RepeatWrapping,
      generateMipmaps: false,
    })
    const gl = renderer.getContext() as WebGL2RenderingContext
    store.viewport.set(0, slot * tall, wide, tall)
    store.scissor.copy(store.viewport)
    store.scissorTest = true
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

  // What a photograph shows of a pool: the share of its picture that the water fills, and
  // the sides that the water in view mirrors, which lie beyond it.
  const spot = new T.Vector3()
  function need(pool: Water, eye: T.PerspectiveCamera, frustum: T.Frustum) {
    const { min, max } = pool.box,
      from = eye.position,
      away = Math.max(0.1, distance(pool, from)),
      high = Math.max(0, from.y - max.y)
    const sky = 2 * Math.tan((eye.fov * T.MathUtils.DEG2RAD) / 2)
    const fills = (pool.area * high) / (away * away * Math.hypot(away, high) * sky * sky * eye.aspect)
    let wanted = 0
    const grid = 8
    for (let i = 0; i <= grid; i++)
      for (let j = 0; j <= grid; j++) {
        spot.set(
          T.MathUtils.lerp(min.x, max.x, i / grid),
          max.y,
          T.MathUtils.lerp(min.z, max.z, j / grid),
        )
        if (!frustum.containsPoint(spot)) continue
        const [x, z] = [spot.x - from.x, spot.z - from.z],
          flat = Math.hypot(x, z)
        for (let turn = 0; turn < sides; turn++) {
          const k = turn % 5,
            facing = x * Math.sin((k * Math.PI) / 2) - z * Math.cos((k * Math.PI) / 2)
          if (k === 4 ? high > 0.25 * flat : facing > 0.15 * flat) wanted |= 1 << turn
          // The ray starts at the water, which the seat may see on another side.
          const [ox, oz] = [spot.x - pool.spot.x, spot.z - pool.spot.z],
            over = ox * Math.sin((k * Math.PI) / 2) - oz * Math.cos((k * Math.PI) / 2)
          if (k < 4 && over > 0.7 * Math.hypot(ox, oz)) wanted |= 1 << turn
        }
      }
    // A pool may show between the points.
    return { fills, wanted: wanted || (1 << sides) - 1 }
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
    /** Something new stands in the fair. Take every picture again. */
    renew() {
      for (const own of held) if (own) own.light = ''
    },
    // Returns whether a pool near the eye still waits for its picture.
    step({ renderer, scene, eye, frustum, light, still, busy, hidden, plant }: AroundUpdate) {
      frame++
      const from = eye.position
      const wanted = all
        .map((pool) => ({ pool, away: distance(pool, from) }))
        .filter(
          ({ pool, away }) =>
            away < (still ? 90 : call) &&
            // A photograph needs no picture of a pool out of sight or of a few pixels.
            (!still ||
              (frustum.intersectsBox(pool.box) &&
                need(pool, eye, frustum).fills > 1e-3 &&
                !hidden(pool.box))),
        )
        .sort((p, q) => p.away - q.away)
        .slice(0, slots)
      if (busy && !still) return wanted.length > 0
      let fading = false
      for (const { pool, away } of wanted) {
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
            if (!others.length || (!still && others[0].away < away + 3)) continue
            slot = others[0].i
          }
          held[slot] = { pool, light, parts: 0, drawn: 0 }
          clear(renderer, slot)
        }
        const own = held[slot]!
        if (own.light !== light) {
          own.light = light
          own.parts = own.drawn = 0
          clear(renderer, slot)
        }
        const shown = aroundUniforms.aroundFrom.value[slot]
        if (still) {
          const missing = need(pool, eye, frustum).wanted & ~own.drawn
          for (let turn = 0; turn < sides; turn++)
            if (missing & (1 << turn)) drawSide(renderer, scene, slot, plant, turn)
          if (missing) drawMap(renderer, slot)
          shown.w = 1
        } else if (own.parts < whole) {
          // A part at a time on the way there, so that nobody waits for it, and faster for
          // whoever lands beside the water.
          if (frame % (away < 12 ? 2 : 3) === 0) {
            const turn = Math.floor(own.parts / parts)
            // Another pool's side was drawn in between.
            if (begun?.own !== own || begun.turn !== turn) own.parts = turn * parts
            drawSide(renderer, scene, slot, plant, turn, own.parts % parts)
            if (++own.parts === whole) drawMap(renderer, slot)
          }
          return true
        } else if (shown.w < 1) {
          shown.w = Math.min(1, shown.w + 0.05)
          fading ||= shown.w < 1
        }
      }
      // Nobody needs the side view once every picture is whole.
      if (!fading) dropFlat()
      return fading
    },
  }
}
