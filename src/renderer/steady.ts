import * as T from 'three'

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

// A sharp cubic in five reads. A plain one blurs a little more each frame.
const sharply = `   vec3 seen(vec2 u,vec2 size){
    vec2 p=u*size,c=floor(p-.5)+.5,f=p-c;
    vec2 a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f);
    vec2 w=b+d,m=(c+d/w)/size,l=(c-1.)/size,r=(c+2.)/size;
    vec4 sum=vec4(textureLod(past,vec2(m.x,l.y),0.).rgb,1.)*w.x*a.y
     +vec4(textureLod(past,vec2(l.x,m.y),0.).rgb,1.)*a.x*w.y
     +vec4(textureLod(past,m,0.).rgb,1.)*w.x*w.y
     +vec4(textureLod(past,vec2(r.x,m.y),0.).rgb,1.)*e.x*w.y
     +vec4(textureLod(past,vec2(m.x,r.y),0.).rgb,1.)*w.x*e.y;
    return max(vec3(0.),sum.rgb/sum.a);
   }
`

// Leaves, blades of grass and window bars thinner than a pixel light up and go
// out as the eye moves. The scene stands still, so the depth of a pixel tells
// where it was in the frame before. Blend with what was seen there.
// The alpha channel holds the contact shade, which is steadied the same way.
export function steadyPass(shared: Record<string, T.IUniform>, contactShade: string) {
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
    // How many dots of the screen one that was drawn covers each way, and how far aside from
    // its usual place the picture was drawn, in its own dots.
    wider: { value: 1 },
    shift: { value: new T.Vector2() },
  }
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 st;uniform sampler2D frame,past;uniform highp sampler2D zBuffer;
   uniform highp sampler2D shade;uniform vec4 ray;uniform vec2 depth;uniform vec2 pixels;
   uniform float fresh;
   ${squeezing}
   ${freshness}
   ${sharply}
   ${contactShade}
   void main(){
    float dim=settled();
    ivec2 at=ivec2(gl_FragCoord.xy),last=textureSize(frame,0)-1;
    vec3 here=squeeze(texelFetch(frame,at,0).rgb);
    if(fresh>.5){gl_FragColor=vec4(expand(here),dim);return;}
    // The nearest surface around the pixel, so that an edge moves with what
    // stands in front.
    vec3 sum=vec3(0.),square=vec3(0.);
    float z=1.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     ivec2 p=clamp(at+ivec2(i,j),ivec2(0),last);
     vec3 c=squeeze(texelFetch(frame,p,0).rgb);
     sum+=c;square+=c*c;
     z=min(z,texelFetch(zBuffer,p,0).x);
    }
    vec3 was=cameFrom(st,z);
    vec2 u=was.xy;
    float part=freshly((u-st)*vec2(last+1));
    if(part>.99||was.z<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))){
     gl_FragColor=vec4(expand(here),dim);return;
    }
    vec3 mean=sum/9.,spread=sqrt(max(vec3(0.),square/9.-mean*mean))*1.25;
    vec3 old=squeeze(seen(u,vec2(last+1)));
    // What the surroundings do not show was hidden or has moved.
    vec3 away=(old-mean)/max(spread,vec3(1e-4));
    old=mean+(old-mean)/max(1.,max(away.x<0.?-away.x:away.x,max(abs(away.y),abs(away.z))));
    float held=clamp(textureLod(past,u,0.).a,dim-.35,dim+.35);
    gl_FragColor=vec4(expand(mix(old,here,part)),mix(held,dim,part));
   }`,
    }),
  )
  quad.frustumCulled = false
  // While one moves the scene may be drawn with fewer dots than the screen has, a part of a dot
  // aside each time (dots.ts). What is kept has all of them, and each picture adds what its own
  // dots happened to meet. Letters and stone become nearly as sharp as if all had been drawn.
  const gather = new T.Mesh(
    quad.geometry,
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 st;uniform sampler2D frame,past;uniform highp sampler2D zBuffer;
   uniform highp sampler2D shade;uniform vec4 ray;uniform vec2 depth;uniform vec2 pixels;
   uniform float fresh,wider;uniform vec2 shift;
   ${squeezing}
   ${freshness}
   ${sharply}
   ivec2 spot,last;
   ${contactShade.replace('ivec2(gl_FragCoord.xy)', 'spot')}
   float deep(int i,int j){return texelFetch(zBuffer,clamp(spot+ivec2(i,j),ivec2(0),last),0).x;}
   void main(){
    last=textureSize(frame,0)-1;
    vec2 size=vec2(textureSize(past,0)),within=st*vec2(last+1)+shift;
    spot=clamp(ivec2(floor(within)),ivec2(0),last);
    float dim=settled();
    // The drawn dots around, the nearest by far the most.
    vec3 sum=vec3(0.),square=vec3(0.);
    vec4 met=vec4(0.);
    float z=1.,best=0.,own=deep(0,0);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     ivec2 p=clamp(spot+ivec2(i,j),ivec2(0),last);
     vec3 c=squeeze(texelFetch(frame,p,0).rgb);
     sum+=c;square+=c*c;
     vec2 off=(vec2(p)+.5-within)*wider;
     float near=exp(-2.5*dot(off,off));
     met+=vec4(c,1.)*near;best=max(best,near);
     z=min(z,texelFetch(zBuffer,p,0).x);
    }
    // Depth runs evenly over the picture of a flat face, so there it is known between the dots
    // too. Elsewhere the nearest surface around counts, so that an edge moves with what stands
    // in front.
    float bent=max(max(abs(deep(-1,0)+deep(1,0)-2.*own),abs(deep(0,-1)+deep(0,1)-2.*own)),
     max(abs(deep(-1,-1)+deep(1,1)-2.*own),abs(deep(-1,1)+deep(1,-1)-2.*own)));
    if(bent<.002*(1.-own)+1e-7){
     vec2 q=within-.5-vec2(spot);
     z=own+q.x*.5*(deep(1,0)-deep(-1,0))+q.y*.5*(deep(0,1)-deep(0,-1));
    }
    vec3 was=cameFrom(st,min(z,1.));
    if(fresh>.5||was.z<=0.||any(lessThan(was.xy,vec2(0.)))||any(greaterThan(was.xy,vec2(1.)))){
     gl_FragColor=vec4(textureLod(frame,within/vec2(last+1),0.).rgb,dim);return;
    }
    // What the surroundings do not show was hidden or has moved, and counts for less.
    vec3 mean=sum/9.,spread=sqrt(max(vec3(0.),square/9.-mean*mean))*1.5+.004;
    vec3 old=squeeze(seen(was.xy,size)),away=abs(old-mean)/spread;
    float far=max(1.,max(away.x,max(away.y,away.z))),count=4./far;
    old=mean+(old-mean)/far;
    float held=clamp(textureLod(past,was.xy,0.).a,dim-.35,dim+.35);
    float part=best/(count+best);
    gl_FragColor=vec4(expand(mix(old,met.rgb/met.a,part)),mix(held,dim,part));
   }`,
    }),
  )
  gather.frustumCulled = false
  // Matched to the same view drawn sixteen times finer.
  const sharpen = 0.7
  const screen = new T.OrthographicCamera()
  const view = new T.Matrix4(),
    before = new T.Matrix4(),
    eye = new T.Vector3(),
    facing = new T.Quaternion()
  let known = false,
    crisp = 0
  return {
    uniforms: { back: uniforms.back, rest: uniforms.rest, wider: uniforms.wider },
    // Forget the past, after a photograph or any other cut.
    reset: () => (known = false),
    crisp: () => crisp,
    /** `width` and `height` are what is kept. `drawn` tells of a picture with fewer dots. */
    render(
      renderer: T.WebGLRenderer,
      camera: T.PerspectiveCamera,
      width: number,
      height: number,
      drawn?: { width: number; shift: T.Vector2 },
    ) {
      uniforms.wider.value = drawn ? width / drawn.width : 1
      if (drawn) uniforms.shift.value.copy(drawn.shift)
      if (now.width !== width || now.height !== height) {
        now.setSize(width, height)
        past.setSize(width, height)
        known = false
      }
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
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
      uniforms.rest.value = before.equals(view) ? 0.5 : 0
      renderer.setRenderTarget(now)
      renderer.render(drawn ? gather : quad, screen)
      // At rest the blend settles on the plain picture, which is sharp by itself.
      // Neither is the first one after a cut.
      if (!known || crisp < 0.02) crisp = 0
      crisp = known && !before.equals(view) ? sharpen : crisp * 0.6
      before.copy(view)
      eye.copy(camera.position)
      facing.copy(camera.quaternion)
      known = true
      ;[now, past] = [past, now]
      return past.texture
    },
  }
}
