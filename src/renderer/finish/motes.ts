import * as T from 'three'
import type { SunMap } from './index.ts'
import type { FinishLook } from './look.ts'
import { lightTarget, pointGLSL, sunMapGLSL } from './sheet.ts'

const most = 1500
const box = [16, 7, 16]
// Pollen and dust that float in the air round the eye and light up where the sun meets them. They fill a box that goes
// along with the eye: who leaves it on one side comes back on the other, so there is always as much.
export function motes(shared: Record<string, T.IUniform>, own: Record<string, T.IUniform>, sun: SunMap) {
  const target = lightTarget()
  const uniforms = {
    zBuffer: shared.zBuffer,
    ray: shared.ray,
    depth: shared.depth,
    eye: shared.eye,
    sunMap: sun.map,
    sunMatrix: sun.matrix,
    towards: sun.direction,
    seconds: { value: 0 },
    high: { value: 1 },
    along: { value: 1 },
  }
  const cloud = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.CustomBlending,
      blendEquation: T.AddEquation,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      vertexShader: `varying vec2 at;varying float shine;
      uniform vec3 eye,towards;uniform float seconds,high,along;
      ${pointGLSL}
      ${sunMapGLSL(sun.band)}
      vec3 dice(float n){return fract(sin(n*vec3(12.9898,78.233,37.719)+vec3(1.3,4.1,2.7))*43758.5453);}
      void main(){
        const vec3 box=vec3(${box.map((v) => v.toFixed(1)).join()});
        vec3 own=dice(float(gl_InstanceID)+1.),more=dice(float(gl_InstanceID)+907.);
        // It sinks slowly on a breath of wind, each on a wavering way of its own.
        vec3 p=own*box+seconds*vec3(.11,-.02,.05)*(.5+more)
          +.18*sin(seconds*(.25+.5*more)+6.283*more.zxy);
        p=eye+mod(p-eye,box)-.5*box;
        vec3 seen=(viewMatrix*vec4(p,1.)).xyz;
        vec4 clip=projectionMatrix*vec4(seen,1.);
        vec2 spot=clip.xy/clip.w*.5+.5;
        at=position.xy;shine=0.;
        gl_Position=vec4(2.,2.,2.,1.);
        if(seen.z>-.35||any(lessThan(spot,vec2(-.02)))||any(greaterThan(spot,vec2(1.02))))return;
        if(metresTo(clamp(spot,0.,1.))<-seen.z)return;
        float lit=sunAt(p);
        if(lit<=0.)return;
        // Two to five millimetres, larger and paler where the eye doesn't focus. None is smaller than a dot.
        float real=(.001+.0015*more.x)*high*projectionMatrix[1][1]/-seen.z*.5;
        float blur=.004*high*max(0.,1./-seen.z-.4);
        float wide=max(1.1,real+blur);
        vec3 off=abs(p-eye)/box;
        float rim=1.-smoothstep(.4,.5,max(off.x,max(off.y,off.z)));
        // As they turn they glint.
        float turns=.55+.45*sin(seconds*(.6+1.7*more.y)+20.*own.x);
        shine=lit*rim*turns*min(1.,real*real/(wide*wide)*2.5)*(.25+2.*throwsOn(dot(normalize(p-eye),towards)));
        gl_Position=vec4(clip.xy/clip.w+position.xy*wide*2./vec2(high*along,high),0.,1.);
      }`,
      fragmentShader: `varying vec2 at;varying float shine;
      void main(){float r=dot(at,at);if(r>1.)discard;gl_FragColor=vec4(vec3(shine*(1.-r)*(1.-r)*1.6),0.);}`,
    }),
    most,
  )
  cloud.frustumCulled = false
  const scene = new T.Scene().add(cloud)
  const black = new T.Color(0),
    before = new T.Color()
  return (renderer: T.WebGLRenderer, camera: T.Camera, look: FinishLook, seconds: number) => {
    const { width, height } = (shared.steady.value as T.Texture).image as T.WebGLRenderTarget
    target.setSize(Math.ceil(width / 2), Math.ceil(height / 2))
    cloud.count = Math.max(1, Math.round(most * Math.min(1, look.motes)))
    uniforms.seconds.value = seconds
    uniforms.high.value = target.height
    uniforms.along.value = target.width / target.height
    const alpha = renderer.getClearAlpha()
    renderer.getClearColor(before)
    renderer.setClearColor(black, 0)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setClearColor(before, alpha)
    own.finMotes.value = target.texture
  }
}
