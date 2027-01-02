import * as T from 'three'
import { airLightGLSL, airUniforms } from '../light/air.ts'
import { quality } from './quality.ts'
import { sunOnceGLSL, sunUniforms } from './shadow.ts'

// The shade in every corner that is finer than a cell of the soft light (src/light/air.ts): under a ledge, between
// the figures of a carving, where a chair stands on the floor. One step after the scene for whatever is in the
// picture, out of that picture's own depth, at half its dots each way. A corner takes soft light away and no sun, so
// each dot is asked what share of its light is soft. The last step (contact.ts) lays it on.

/** How far what stands around a dot may be, in metres. A cell of the soft light is half a metre wide. */
const reach = 0.45
const looks = Math.round(quality.hollows)

const corner = 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}'
const finding = () => `varying vec2 st;uniform highp sampler2D zBuffer;
  uniform vec4 ray;uniform vec2 depth,pixels;uniform mat3 turned;uniform vec3 eye,solarDirection;uniform float sunLight;
  ${airLightGLSL()}
  ${sunOnceGLSL}
  vec3 point(vec2 u){
    float z=1./(depth.x*textureLod(zBuffer,u,0.).x+depth.y);
    return vec3(ray.xy*u+ray.zw,-1.)*z;
  }
  void main(){
    // The middle of one of the four dots that this one stands for.
    vec2 here=(2.*floor(gl_FragCoord.xy)+.5)*pixels;
    vec3 p=point(here);
    float far=-p.z;
    // How far the looks go, in parts of the picture. What is so small that it fills a few dots has none.
    vec2 wide=${reach}/(far*ray.xy);
    float dots=wide.y/pixels.y,counts=smoothstep(2.,7.,dots);
    gl_FragColor=vec4(1.,far,0.,1.);
    if(counts<=0.||textureLod(zBuffer,here,0.).x>=1.) return;
    wide*=min(1.,.16/wide.y);
    vec2 a=vec2(pixels.x,0.),b=vec2(0.,pixels.y);
    vec3 r=point(here+a)-p,l=p-point(here-a),u=point(here+b)-p,d=p-point(here-b);
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
    // Each of four by four dots begins elsewhere, and together they have all ways. They are laid over each other below.
    vec2 at=mod(floor(gl_FragCoord.xy),4.);
    float turn=fract(.25*at.x+.0625*at.y+.5*mod(at.y,2.))*6.2832,start=fract(.25*at.y+.5*mod(at.x,2.)+.125);
    float hid=0.,least=.006+.0025*far;
    const float span=${(reach * reach).toFixed(4)};
    for(int i=0;i<${looks};i++){
      float part=(float(i)+start)/${looks.toFixed(1)},way=part*part,round=turn+2.39996*float(i);
      vec3 v=point(here+wide*max(way,.012)*vec2(cos(round),sin(round)))-p;
      float vv=dot(v,v),near=max(0.,1.-vv/span);
      hid+=near*near*max(0.,dot(v,n)-least)/(sqrt(vv)+.01);
    }
    hid=1.-exp(-hid*${(5.5 / Math.max(1, looks)).toFixed(4)});
    // The share of soft light.
    vec3 metres=eye+turned*p,face=turned*n;
    vec4 got=vec4(0.);
    #ifdef SOFT
      float known=softLight(metres,face,got);
      got.rgb=mix(vec3(.7),got.rgb,known);
    #else
      got=vec4(.7);
    #endif
    float soft=dot(got.rgb,vec3(.2126,.7152,.0722)),faces=dot(face,solarDirection);
    float sun=faces>0. ? sunLight*faces*sunOnce(metres,face,solarDirection) : 0.;
    gl_FragColor.r=1.-counts*hid*soft/(soft+sun);
  }`
// Four by four dots, those of the same surface.
const laying = `uniform sampler2D found;
  void main(){
    ivec2 here=ivec2(gl_FragCoord.xy),last=textureSize(found,0)-1;
    float far=texelFetch(found,here,0).y,sum=0.,all=0.;
    for(int i=0;i<16;i++){
      vec2 one=texelFetch(found,clamp(here+ivec2(i&3,i>>2)-1,ivec2(0),last),0).xy;
      float same=max(0.,1.-abs(one.y-far)*12./(.1*far+.4))+1e-4;
      sum+=same*one.x;all+=same;
    }
    gl_FragColor=vec4(sum/all,far,0.,1.);
  }`

/**
 * What light is seen through and that adds its own, such as the mirror of a pane. It stands in front of the depth that
 * corners are found by, and only a part of that dot's light lies in the corner. So no shade is laid on there.
 */
const clear = new T.Scene()
clear.matrixWorldAutoUpdate = false
export function seenThrough(panes: T.InstancedMesh) {
  // Its own copy, as the numbers of what joins the fair go once they are on the card.
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', panes.geometry.attributes.position.clone())
  shape.setIndex(panes.geometry.index?.clone() ?? null)
  const same = new T.InstancedMesh(shape, undefined, 0)
  same.instanceMatrix = new T.InstancedBufferAttribute(panes.instanceMatrix.array.slice(), 16)
  same.count = panes.count
  panes.updateWorldMatrix(true, false)
  same.matrixWorld.copy(panes.matrixWorld)
  same.frustumCulled = false
  clear.add(same)
}
const standing = `varying float away;
  void main(){
    vec4 at=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
    away=-at.z;
    gl_Position=projectionMatrix*at;
  }`
const freeing = `varying float away;uniform highp sampler2D zBuffer;uniform sampler2D found;uniform vec2 depth,pixels;
  void main(){
    float z=textureLod(zBuffer,(2.*floor(gl_FragCoord.xy)+.5)*pixels,0.).x;
    if(z<1.&&1./(depth.x*z+depth.y)<away) discard;
    gl_FragColor=vec4(1.,texelFetch(found,ivec2(gl_FragCoord.xy),0).y,0.,1.);
  }`

/** For the last step: the light that a dot keeps, from the four around it that lie as far off. */
export const hollowGLSL = looks
  ? `uniform sampler2D hollows;
   float hollowed(vec2 u,float far){
    vec2 at=u*vec2(textureSize(hollows,0))-.5,low=floor(at),f=at-low;
    ivec2 last=textureSize(hollows,0)-1;
    vec2 sum=vec2(0.);
    for(int k=0;k<4;k++){
     ivec2 to=ivec2(k&1,k>>1);
     vec2 one=texelFetch(hollows,clamp(ivec2(low)+to,ivec2(0),last),0).xy,near=mix(1.-f,f,vec2(to));
     sum+=(near.x*near.y+.01)/(.01+abs(one.y-far)/far)*vec2(one.x,1.);
    }
    return sum.x/sum.y;
   }`
  : 'float hollowed(vec2 u,float far){ return 1.; }'

export function hollowPass(shared: Record<string, T.IUniform>) {
  const [found, laid] = [0, 1].map(
    () =>
      new T.WebGLRenderTarget(1, 1, {
        format: T.RGFormat,
        type: T.HalfFloatType,
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
        depthBuffer: false,
      }),
  )
  const plain = { depthTest: false, depthWrite: false, vertexShader: corner }
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const screen = new T.OrthographicCamera()
  // They are made with the first picture, as they read the light of the place, which has come by then.
  let steps: [T.ShaderMaterial, T.ShaderMaterial, T.ShaderMaterial] | undefined
  const make = (): typeof steps => {
    const { zBuffer, ray, depth, pixels, turned, eye, solarDirection } = shared
    const view = { zBuffer, ray, depth, pixels, turned, eye, solarDirection }
    const uniforms = { ...view, ...airUniforms, ...sunUniforms }
    return [
      new T.ShaderMaterial({ ...plain, uniforms, fragmentShader: finding() }),
      new T.ShaderMaterial({
        ...plain,
        uniforms: { found: { value: found.texture } },
        fragmentShader: laying,
      }),
      new T.ShaderMaterial({
        ...plain,
        uniforms: { zBuffer, depth, pixels, found: { value: found.texture } },
        vertexShader: standing,
        fragmentShader: freeing,
      }),
    ]
  }
  return {
    texture: laid.texture,
    draw(renderer: T.WebGLRenderer, camera: T.Camera, width: number, height: number) {
      if (!looks) return
      steps ??= make()
      const size = [width, height].map((n) => Math.ceil(n / 2)) as [number, number]
      for (const [i, into] of [found, laid].entries()) {
        into.setSize(...size)
        quad.material = steps![i]
        renderer.setRenderTarget(into)
        renderer.render(quad, screen)
      }
      const clears = renderer.autoClear
      renderer.autoClear = false
      clear.overrideMaterial = steps![2]
      renderer.render(clear, camera)
      renderer.autoClear = clears
    },
  }
}
