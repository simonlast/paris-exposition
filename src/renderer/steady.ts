import * as T from 'three'
import type { Known } from '../marquetry/gl.ts'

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
  }
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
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
    vec3 was=cameFrom(st,min(1.,(told.z-depth.y)/depth.x));
    vec2 u=was.xy;
    // With fewer dots than the screen has, a picture alone tells each dot too little. So it adds to what
    // the ones before have shown, at any speed, and the more the nearer its samples lie.
    float part=scarce>0.?scarce*dot_.a:freshly((u-st)/pixels);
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
    // What the surroundings do not show was hidden or has moved.
    vec3 away=(old-mean)/max(spread,vec3(1e-4));
    old=mean+(old-mean)/max(1.,max(away.x<0.?-away.x:away.x,max(abs(away.y),abs(away.z))));
    float held=clamp(kept.a,dim-.35,dim+.35);
    gl_FragColor=vec4(expand(mix(old,here,part)),mix(held,dim,part));
   }`,
    }),
  )
  quad.frustumCulled = false
  // Matched to the same view drawn sixteen times finer.
  const sharpen = 0.7
  const screen = new T.OrthographicCamera()
  const view = new T.Matrix4(),
    before = new T.Matrix4(),
    eye = new T.Vector3(),
    facing = new T.Quaternion()
  // Milliseconds in which two thirds of a finer picture have come. At once, far leaves would jump.
  const easing = 80
  let nth = 0,
    known = false,
    crisp = 0,
    finer = -Infinity,
    drawn = 0,
    then = 0,
    // Whether the scene that comes next took something over.
    takes = false
  // A long step or a turn of 30 degrees within one frame is a cut too.
  const cuts = (camera: T.PerspectiveCamera) =>
    eye.distanceTo(camera.position) > 3 + camera.position.y * 0.2 ||
    facing.angleTo(camera.quaternion) > 0.52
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
    /** Before the scene is drawn: what it may take over for half of its dots, see `Card.goesOn`. */
    known(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera): Known {
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      const goesOn = known && !cuts(camera) && !before.equals(view)
      const { __webglTexture: picture } = renderer.properties.get(past.texture) as {
        __webglTexture?: WebGLTexture
      }
      nth++
      takes = goesOn && !!picture
      const back = new T.Matrix4()
        .copy(camera.matrixWorld)
        .multiply(camera.projectionMatrixInverse)
        .premultiply(before)
      return { picture: goesOn ? picture : undefined, back: back.elements, turn: nth }
    },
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
      uniforms.scarce.value = scarce ? (stands ? 0.05 : takes ? 0.4 : 0.25) : 0
      if (cuts(camera)) known = false
      takes = false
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
      then = time
      // Pictures come slowly to an eye at rest, so ask for the next one until all is in.
      if (known && eases) queueMicrotask(() => void globalThis.dispatchEvent?.(new Event('picture')))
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
