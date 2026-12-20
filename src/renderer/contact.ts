import * as T from 'three'
import { probe } from './profiling'

// Screen-space contact shading for small reveals the sun map doesn't resolve.
// Reconstruct metric camera-space positions, including the plate's lens shift.
export function contactPass() {
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: 4,
    depthTexture: new T.DepthTexture(1, 1),
    type: T.HalfFloatType,
  })
  const uniforms = {
    frame: { value: target.texture },
    zBuffer: { value: target.depthTexture },
    inverse: { value: new T.Matrix4() },
    pixels: { value: new T.Vector2() },
    focal: { value: 1 },
  }
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 st;uniform sampler2D frame,zBuffer;
   uniform mat4 inverse;uniform vec2 pixels;uniform float focal;
   vec3 point(vec2 u){
    vec4 p=inverse*vec4(vec3(u,texture2D(zBuffer,u).x)*2.-1.,1.);
    return p.xyz/p.w;
   }
   vec3 closer(vec3 a,vec3 b){return dot(a,a)<dot(b,b)?a:b;}
   float contact(vec3 p,float seed){
    if(p.z< -34.)return 1.;
    vec2 ex=vec2(pixels.x,0.),ey=vec2(0.,pixels.y);
    vec3 x=closer(point(st+ex)-p,p-point(st-ex));
    vec3 y=closer(point(st+ey)-p,p-point(st-ey));
    vec3 n=normalize(cross(x,y));
    float radius=clamp(-p.z*.033,.072,.47),sum=0.;
    vec2 dir=vec2(cos(seed*6.283),sin(seed*6.283));
    for(int i=0;i<12;i++){
     float r=(float(i)+.75)/12.;
     vec2 u=st+dir*pixels*max(1.75,r*r*radius*focal/-p.z);
     vec3 delta=point(u)-p;
     float d=length(delta);
     sum+=max(0.,(dot(n,delta)-.001)/max(.0001,d)-.055)*(1.-smoothstep(.0,radius,d));
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
    return 1.-min(.66,sum*.1827)*(1.-smoothstep(18.,34.,-p.z));
   }
   void main(){
    float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec3 rgb=texture2D(frame,st).rgb*contact(point(st),seed);
    // Roll off bright plaster and glass without clipping metallic glints.
    vec3 high=max(vec3(0.),rgb-.63);
    rgb=rgb-high+high/(1.+high*2.7);
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  quad.frustumCulled = false
  const screen = new T.OrthographicCamera()
  return (renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) => {
    const gl = renderer.getContext() as WebGL2RenderingContext
    probe?.begin('scene', gl)
    const { width, height } = renderer.domElement
    target.setSize(width, height)
    uniforms.inverse.value.copy(camera.projectionMatrixInverse)
    uniforms.pixels.value.set(1 / width, 1 / height)
    uniforms.focal.value = camera.projectionMatrix.elements[5] * height * 0.5
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    probe?.end()
    probe?.begin('contact', gl)
    renderer.setRenderTarget(null)
    renderer.render(quad, screen)
    probe?.end()
  }
}
