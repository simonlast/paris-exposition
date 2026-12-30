import * as T from 'three'
import { farGLSL, lasts, partsOf, tiles } from '../marquetry/arrivals.ts'

export const squeezing = `
   // Compare and blend in display-like brightness. In linear light one glint
   // outweighs everything around it.
   float grey(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
   vec3 squeeze(vec3 c){return c/(1.+grey(c));}
   vec3 expand(vec3 c){return c/max(.02,1.-grey(c));}
`

// How much of a pixel is taken from this frame alone. A pixel that hardly moves
// keeps most of the frames before, or thin things sparkle. One that moves fast
// takes nothing from them: they no longer fit, and would smear.
export const freshness = `
   uniform highp mat4 back;uniform float rest;
   vec3 cameFrom(vec2 at,float z){
    vec4 was=back*vec4(at*2.-1.,z*2.-1.,1.);
    return vec3(was.xy/was.w*.5+.5,was.w);
   }
   float freshly(vec2 moved){
    float far=length(moved);
    return max(rest,.16+.54*smoothstep(.3,2.5,far)+.3*smoothstep(2.5,7.,far));
   }
`

/**
 * Tells where in the picture something has just come that one would see change, for each tile (joined.ts).
 * There what was seen before passes over into it, instead of being taken for something that has moved.
 */
export const comers: {
  ask?: (eye: T.PerspectiveCamera, time: number) => Uint8Array<ArrayBuffer> | undefined
} = {}

/** A part of the picture in rectangles, which can be others in each picture. */
function partOf(material: T.Material) {
  const most = 512
  const corners = new T.BufferAttribute(new Float32Array(12 * most), 3).setUsage(T.DynamicDrawUsage)
  const squares = new T.BufferGeometry().setAttribute('position', corners)
  squares.setIndex(
    Array.from({ length: most }, (_, n) => [0, 1, 2, 2, 1, 3].map((k) => 4 * n + k)).flat(),
  )
  const mesh = new T.Mesh(squares, material)
  mesh.frustumCulled = false
  const [wide, high] = tiles
  let laid: number[][] | undefined
  return {
    mesh,
    most,
    lay(parts: number[][]) {
      mesh.visible = parts.length > 0
      squares.setDrawRange(0, 6 * parts.length)
      if (!parts.length || parts === laid) return
      laid = parts
      parts.forEach(([x0, y0, x1, y1], n) => {
        for (let k = 0; k < 4; k++)
          corners.setXY(
            4 * n + k,
            (2 * (k & 1 ? x1 : x0)) / wide - 1,
            (2 * (k & 2 ? y1 : y0)) / high - 1,
          )
      })
      corners.clearUpdateRanges()
      corners.addUpdateRange(0, 12 * parts.length)
      corners.needsUpdate = true
    },
  }
}
const allOfIt = [[0, 0, ...tiles]]

// Leaves, blades of grass and window bars thinner than a pixel light up and go
// out as the eye moves. The scene stands still, so the depth of a pixel tells
// where it was in the frame before. Blend with what was seen there.
// The alpha channel holds the contact shade, which is steadied the same way.
export function steadyPass(shared: Record<string, T.IUniform>) {
  const make = () =>
    new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthBuffer: false,
      magFilter: T.LinearFilter,
    })
  let now = make(),
    past = make()
  const came = new T.DataTexture(new Uint8Array(2 * tiles[0] * tiles[1]), ...tiles, T.RGFormat)
  came.magFilter = came.minFilter = T.LinearFilter
  const uniforms = {
    ...shared,
    past: { value: past.texture },
    // From this frame's clip space to that of the last one.
    back: { value: new T.Matrix4() },
    fresh: { value: 1 },
    // The least that is taken from this frame. A view at rest is clean by
    // itself, so it settles within a few frames.
    rest: { value: 0 },
    // Where the scene has fewer dots than the picture: the most that is taken from this frame.
    scarce: { value: 0 },
    // How many dots the scene lacked along each side for one it had, in what the picture still holds.
    lacked: { value: 0 },
    // Where something has just come, and how much of the time it has this picture takes. 0 if nothing has.
    arrived: { value: came as T.Texture },
    takes: { value: 0 },
    // From the last clip space to that of this frame, and whether they differ.
    forth: { value: new T.Matrix4() },
    walks: { value: false },
  }
  // To pass over costs half a millisecond for a whole picture, and while one walks something comes nearly always,
  // but only here and there. So each program draws its own part of the picture, and nothing is drawn twice.
  const [plain, passing] = [false, true].map(
    (comes) =>
      new T.ShaderMaterial({
        uniforms,
        defines: comes ? { COMES: 1 } : {},
        depthTest: false,
        depthWrite: false,
        vertexShader:
          'varying vec2 st;void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `varying vec2 st;uniform sampler2D drawn,past;uniform highp sampler2D calm;
   uniform vec2 depth,pixels;uniform float fresh,gain,scarce;
   ${squeezing}
   ${freshness}
   // A sharp cubic in five reads. A plain one blurs a little more each frame, and even this one does. In
   // motion most of a dot comes this way, over and over, so there it is a little sharper still.
   vec4 seen(vec2 u,vec2 size){
    vec2 p=u*size,c=floor(p-.5)+.5,f=p-c;
    float keen=scarce>0.?.62:.5;
    vec2 a=keen*f*(-1.+f*(2.-f)),b=1.+f*f*(keen-3.+(2.-keen)*f),d=f*(keen+f*(3.-2.*keen+(keen-2.)*f)),e=keen*f*f*(f-1.);
    vec2 w=b+d,m=(c+d/w)/size,l=(c-1.)/size,r=(c+2.)/size;
    vec4 middle=textureLod(past,m,0.);
    vec4 sum=vec4(textureLod(past,vec2(m.x,l.y),0.).rgb,1.)*w.x*a.y
     +vec4(textureLod(past,vec2(l.x,m.y),0.).rgb,1.)*a.x*w.y
     +vec4(middle.rgb,1.)*w.x*w.y
     +vec4(textureLod(past,vec2(r.x,m.y),0.).rgb,1.)*e.x*w.y
     +vec4(textureLod(past,vec2(m.x,r.y),0.).rgb,1.)*w.x*e.y;
    return vec4(max(vec3(0.),sum.rgb/sum.a),middle.a);
   }
   // A picture that was laid out larger is squeezed already, and holds the roots.
   vec3 light(vec3 c){return scarce>0.?c*c:squeeze(c);}
#ifdef COMES
   uniform highp sampler2D arrived,stood;uniform highp mat4 forth;uniform bool walks;uniform float takes;
   ${farGLSL}
   // How far off the nearest was that stood here in the last picture, and where. The picture before is read
   // from two dots to each side, and each of these tells of one more.
   vec3 before(vec2 u){
    ivec2 size=textureSize(stood,0),at=ivec2(u*vec2(size));
    vec3 near=vec3(u,0.);
    for(int k=0;k<4;k++){
     ivec2 one=clamp(at+ivec2(k&1,k>>1)*2-1,ivec2(0),size-1);
     float z=texelFetch(stood,one,0).z;
     if(z>near.z)near=vec3((vec2(one)+.5)/vec2(size),z);
    }
    return vec3(near.xy,1./max(1e-6,near.z));
   }
   // Whether that still stands, only elsewhere in this one: a post that one walks past. Then it is no older
   // state of what shows here now. It is asked of every dot and not of fewer: a stem left a row of echoes.
   bool walkedPast(vec2 u,float near,float expected){
    if(abs(near-expected)<.03*expected)return false;
    vec4 q=forth*vec4(u*2.-1.,(1./near-depth.y)/depth.x*2.-1.,1.);
    if(q.w<=0.)return true;
    float far=q.w*near;
    ivec2 size=textureSize(calm,0);
    return abs(texelFetch(calm,clamp(ivec2((q.xy/q.w*.5+.5)*vec2(size)),ivec2(0),size-1),0).z*far-1.)<.03;
   }
#endif
   void main(){
    // Occlusion belongs to skylight. Leave most of a sunlit surface alone.
    ivec2 at=ivec2(gl_FragCoord.xy),last=textureSize(drawn,0)-1;
    vec4 dot_=texelFetch(drawn,at,0);
    vec3 here=light(dot_.rgb),plain=scarce>0.?expand(here):dot_.rgb;
    vec4 told=textureLod(calm,st,0.);
    float dim=mix(told.x,1.,.7*smoothstep(.45,1.5,dot(plain*gain,vec3(.2126,.7152,.0722))))*told.y;
    if(fresh>.5){gl_FragColor=vec4(expand(here),dim);return;}
    // The nearest surface around the pixel, so that an edge moves with what
    // stands in front.
    // What water shows there moves with its image (images.ts).
    vec3 was=cameFrom(st,min(1.,((told.a>0.?told.a:told.z)-depth.y)/depth.x));
    vec2 u=was.xy;
    // With fewer dots than the screen has, a picture alone tells each dot too little. So it adds to what
    // the ones before have shown, at any speed, and the more the nearer its samples lie.
    float part=scarce>0.?scarce*dot_.a:freshly((u-st)/pixels);
    // Waves run by themselves (images.ts). At rest the uniform of that name says how much of each picture counts.
    if(told.a<0.&&rest<=0.)part=max(part,-told.a);
    if(part>.99||was.z<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))){
     gl_FragColor=vec4(expand(here),dim);return;
    }
    vec3 sum=here,square=here*here;
    // Four looks between the dots take in all nine.
    for(int k=0;k<4;k++){
     vec3 c=light(textureLod(drawn,st+(vec2(k&1,k>>1)*1.5-.75)*pixels,0.).rgb);
     sum+=c;square+=c*c;
    }
    vec3 mean=sum/5.,spread=sqrt(max(vec3(0.),square/5.-mean*mean))*(scarce>0.?1.7:1.5);
    vec4 kept=seen(u,vec2(last+1));
    vec3 old=squeeze(kept.rgb);
    // What the surroundings do not show was hidden or has moved, or it is what stood here until now.
    // That goes over evenly, in the time that is left for it.
#ifdef COMES
    vec2 come=textureLod(arrived,st,0.).rg;
    float left=come.x,over=step(.004,left),far=farOf(come.y);
    if(over>0.){
     // Neither what shows here now nor what did before is as near as what has come.
     vec3 near=before(u);
     float stood_=told.a>0.?cameFrom(st,min(1.,(told.z-depth.y)/depth.x)).z:was.z;
     if((told.z*far<1.&&near.z>far)||(walks&&walkedPast(near.xy,near.z,stood_/told.z)))over=0.;
    }
#endif
    vec3 away=(old-mean)/max(spread,vec3(1e-4));
    vec3 bound=mean+(old-mean)/max(1.,max(away.x<0.?-away.x:away.x,max(abs(away.y),abs(away.z))));
    float held=clamp(kept.a,dim-.35,dim+.35);
#ifdef COMES
    bound=mix(bound,old,over);held=mix(held,kept.a,over);
    part=mix(part,min(1.,takes/max(left,.004)),over);
#endif
    old=bound;
    gl_FragColor=vec4(expand(mix(old,here,part)),mix(held,dim,part));
   }`,
      }),
  )
  const [rest, some] = [partOf(plain), partOf(passing)]
  const quad = new T.Group().add(rest.mesh, some.mesh)
  // Matched to the same view drawn sixteen times finer.
  const sharpen = 0.7
  const screen = new T.OrthographicCamera()
  const view = new T.Matrix4(),
    before = new T.Matrix4(),
    eye = new T.Vector3(),
    facing = new T.Quaternion()
  // Milliseconds in which two thirds of a finer picture have come. At once, far leaves would jump.
  const easing = 80
  let known = false,
    crisp = 0,
    finer = -Infinity,
    drawn = 0,
    then = 0
  return {
    uniforms: {
      back: uniforms.back,
      rest: uniforms.rest,
      scarce: uniforms.scarce,
      lacked: uniforms.lacked,
    },
    // Forget the past, after a photograph or any other cut.
    reset: () => (known = false),
    crisp: () => crisp,
    render(
      renderer: T.WebGLRenderer,
      camera: T.PerspectiveCamera,
      width: number,
      height: number,
      time: number,
      // With how many dots the scene was drawn for one of the picture's.
      across = 1,
    ) {
      // The picture before keeps its size, and is read as it was when that changes. So what was seen
      // in motion goes over into the finer picture of whoever stops.
      if (now.width !== width || now.height !== height) now.setSize(width, height)
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      const size = across * width,
        scarce = across < 1,
        stands = before.equals(view)
      if (size > drawn) finer = time
      drawn = size
      // The same samples again tell nothing new.
      uniforms.scarce.value = scarce ? (stands ? 0.05 : 0.25) : 0
      // A long step or a turn of 30 degrees within one frame is a cut too.
      if (
        eye.distanceTo(camera.position) > 3 + camera.position.y * 0.2 ||
        facing.angleTo(camera.quaternion) > 0.52
      )
        known = false
      uniforms.back.value
        .copy(camera.matrixWorld)
        .multiply(camera.projectionMatrixInverse)
        .premultiply(before)
      uniforms.past.value = past.texture
      uniforms.fresh.value = Number(!known)
      const since = time - finer,
        eases = since >= 0 && since < 4 * easing
      // Whoever stops sees no more than before until all dots are drawn, so nothing changes till then.
      const moves = scarce || !stands
      uniforms.rest.value = moves
        ? 0
        : eases
          ? 1 - Math.exp(-T.MathUtils.clamp(time - then, 8, 50) / easing)
          : 0.5
      const told = comers.ask?.(camera, time),
        comes = known ? told : undefined
      uniforms.takes.value = comes ? T.MathUtils.clamp(time - then, 4, 50) / lasts : 0
      if (comes) {
        came.image.data!.set(comes)
        came.needsUpdate = true
        uniforms.forth.value.copy(uniforms.back.value).invert()
        uniforms.walks.value = !stands
      }
      then = time
      // Pictures come slowly to an eye at rest, so ask for the next one until all is in.
      if (known && (eases || comes))
        queueMicrotask(() => void globalThis.dispatchEvent?.(new Event('picture')))
      const parts = comes && partsOf(comes)
      const many = !!parts && Math.max(parts[0].length, parts[1].length) > some.most
      rest.lay(many ? [] : (parts?.[0] ?? allOfIt))
      // The first picture after a cut takes that one as well, so that it is made before anything comes.
      some.lay(many || (!known && comers.ask) ? allOfIt : (parts?.[1] ?? []))
      renderer.setRenderTarget(now)
      renderer.render(quad, screen)
      // At rest the blend settles on the plain picture, which is sharp by itself.
      // Neither is the first one after a cut.
      if (!known || crisp < 0.02) crisp = 0
      // What is sharpened less has to be sharp by then, or the picture is soft for a moment.
      const stays = eases ? 1 - uniforms.rest.value : 0.6
      crisp = known && moves ? sharpen : crisp * stays
      uniforms.lacked.value = scarce ? 1 / across - 1 : moves ? 0 : uniforms.lacked.value * stays
      before.copy(view)
      eye.copy(camera.position)
      facing.copy(camera.quaternion)
      known = true
      ;[now, past] = [past, now]
      return past.texture
    },
  }
}
