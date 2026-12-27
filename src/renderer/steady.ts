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

<<<<<<< HEAD
=======
// The crisp map of the sun ends some 30 m away, and the one beyond it tells nothing smaller than a
// hand: dentils, letters and mouldings of a far front threw no shadow. So from there on a sunlit dot
// goes a short way towards the sun through the depth of the picture itself, and has the sun only
// where nothing stands out before it. Gives the light that is left, against what the frame holds.
// Close by it looks only as far as a flute or a bead is deep, which that map is too coarse for as well.
const farSun = `
   vec3 placeOf(vec2 u){
    float z=1./(depth.x*textureLod(zBuffer,u,0.).x+depth.y);
    return vec3(ray.xy*u+ray.zw,-1.)*z;
   }
   float farSun(vec3 light){
    // The middle of the dot the scene was drawn with, which may be larger than one of the screen's.
    vec2 mid=(floor(st/pixels)+.5)*pixels;
    vec3 p=placeOf(mid);
    float far=-p.z,beyond=smoothstep(28.,38.,far),part=1.-smoothstep(110.,150.,far);
    // What shines less than dull paint in the sun has none to lose.
    part*=smoothstep(.55,1.1,dot(light,vec3(.2126,.7152,.0722))/looked.x);
    if(walk<=0.||looked.x<=0.||part<=0.||sun.w<=0.)return 1.;
    vec3 r=placeOf(mid+vec2(pixels.x,0.))-p,l=p-placeOf(mid-vec2(pixels.x,0.));
    vec3 u=placeOf(mid+vec2(0.,pixels.y))-p,d=p-placeOf(mid-vec2(0.,pixels.y));
    float dot_=far/focal;
    // Leaves and grass jump from dot to dot. They have their own shade.
    vec4 jumps=abs(vec4(r.z,l.z,u.z,d.z));
    part*=step(3.,dot(step(jumps,vec4(3.*dot_)),vec4(1.)));
    if(part<=0.)return 1.;
    vec3 n=normalize(cross(dot(r,r)<dot(l,l)?r:l,dot(u,u)<dot(d,d)?u:d));
    float faces=dot(n,sun.xyz),seen=-dot(n,normalize(p));
    if(faces<.08||seen<.08)return 1.;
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
     for(int k=0;k<4;k++){
      vec2 to=vec2(k&1,k>>1),share=mix(1.-along,along,to);
      vec3 there=placeOf((low+to+.5)*pixels);
      // It stands out of this face, and before the way to the sun.
      float out_=dot(n,there-p),over=there.z-q.z;
      hid+=.8*share.x*share.y*(smoothstep(least,2.*least,out_)*smoothstep(0.,least,over)*(1.-smoothstep(mix(.12,.5,beyond),mix(.25,.9,beyond),over)));
     }
    }
    hid=min(1.,hid);
    // What sky and walls give, against that and the sun.
    float soft=.8/(.8+5.*faces);
    return 1.-part*hid*(1.-soft);
   }
`

>>>>>>> 7c9150fff0f98e30992c74f72c0c1669015c7770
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
  }
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
<<<<<<< HEAD
      fragmentShader: `varying vec2 st;uniform sampler2D drawn,past;uniform highp sampler2D calm;
   uniform vec2 depth,pixels;uniform float fresh,gain;
=======
      fragmentShader: `varying vec2 st;uniform sampler2D drawn,past;uniform highp sampler2D zBuffer;
   uniform highp sampler2D shade;uniform vec4 ray;uniform vec2 depth;uniform vec2 pixels;
   uniform float fresh,focal,gain,walk;uniform vec2 looked;uniform vec4 sun;
>>>>>>> 7c9150fff0f98e30992c74f72c0c1669015c7770
   ${squeezing}
   ${freshness}
   // A sharp cubic in five reads. A plain one blurs a little more each frame.
   vec3 seen(vec2 u,vec2 size){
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
   void main(){
    // Occlusion belongs to skylight. Leave most of a sunlit surface alone.
    ivec2 at=ivec2(gl_FragCoord.xy),last=textureSize(drawn,0)-1;
    vec3 plain=texelFetch(drawn,at,0).rgb,here=squeeze(plain);
<<<<<<< HEAD
    vec4 told=textureLod(calm,st,0.);
    float dim=mix(told.x,1.,.7*smoothstep(.45,1.5,dot(plain*gain,vec3(.2126,.7152,.0722))))*told.y;
    if(fresh>.5){gl_FragColor=vec4(expand(here),dim);return;}
    // The nearest surface around the pixel, so that an edge moves with what
    // stands in front.
    vec3 was=cameFrom(st,min(1.,(told.z-depth.y)/depth.x));
=======
    float dim=mix(settled(),1.,.7*smoothstep(.45,1.5,dot(plain*gain,vec3(.2126,.7152,.0722))))*farSun(plain);
    if(fresh>.5){gl_FragColor=vec4(expand(here),dim);return;}
    // The nearest surface around the pixel, so that an edge moves with what
    // stands in front.
    vec3 sum=vec3(0.),square=vec3(0.);
    float z=1.;
    // The scene may be drawn with fewer dots than the screen has.
    ivec2 deepest=textureSize(zBuffer,0)-1,under=ivec2(st*vec2(deepest+1));
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     ivec2 p=clamp(at+ivec2(i,j),ivec2(0),last);
     vec3 c=squeeze(texelFetch(drawn,p,0).rgb);
     sum+=c;square+=c*c;
     z=min(z,texelFetch(zBuffer,clamp(under+ivec2(i,j),ivec2(0),deepest),0).x);
    }
    vec3 was=cameFrom(st,z);
>>>>>>> 7c9150fff0f98e30992c74f72c0c1669015c7770
    vec2 u=was.xy;
    float part=freshly((u-st)/pixels);
    if(part>.99||was.z<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))){
     gl_FragColor=vec4(expand(here),dim);return;
    }
    vec3 sum=here,square=here*here;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     if(i==0&&j==0)continue;
     vec3 c=squeeze(texelFetch(drawn,clamp(at+ivec2(i,j),ivec2(0),last),0).rgb);
     sum+=c;square+=c*c;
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
    uniforms: { back: uniforms.back, rest: uniforms.rest },
    // Forget the past, after a photograph or any other cut.
    reset: () => (known = false),
    crisp: () => crisp,
    render(
      renderer: T.WebGLRenderer,
      camera: T.PerspectiveCamera,
      width: number,
      height: number,
      time: number,
      // With how many dots the scene itself was drawn.
      dots = width * height,
    ) {
      // The picture before keeps its size, and is read as it was when that changes. So what was seen
      // in motion goes over into the finer picture of whoever stops.
      if (now.width !== width || now.height !== height) now.setSize(width, height)
      if (dots > drawn) finer = time
      drawn = dots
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
      const since = time - finer,
        eases = since >= 0 && since < 4 * easing
      uniforms.rest.value = !before.equals(view)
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
