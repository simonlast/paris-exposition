import * as T from 'three'
import type { FinishLook } from './look.ts'
import { lightTarget, sheet } from './sheet.ts'

const levels = 6
// What is much brighter than white spreads into its surroundings, as in a lens or in the eye. The bright parts are
// halved over and over, and then laid over each other from the widest down, after Jimenez (Call of Duty, 2014).
// With `all` the whole picture spreads, for a soft one.
export function bloom(shared: Record<string, T.IUniform>, own: Record<string, T.IUniform>, all = false) {
  const down = Array.from({ length: levels }, () => lightTarget())
  const up = Array.from({ length: levels - 1 }, () => lightTarget())
  const uniforms = {
    from: { value: null as T.Texture | null },
    wider: { value: null as T.Texture | null },
    dot_: { value: new T.Vector2() },
    size: { value: 0 },
    bright: { value: 1 },
  }
  // A single glint would flicker as a large square, so in the first step the brighter a read is the less it counts.
  const halve = (first: boolean) =>
    sheet(
      {
        ...uniforms,
        ...(first && { opened: shared.opened, gain: shared.gain, finTone: own.finTone }),
      },
      `uniform sampler2D from;uniform vec2 dot_;
      ${first ? 'uniform highp sampler2D opened;uniform float gain,bright;uniform vec4 finTone;' : ''}
      vec3 read(vec2 off){return min(textureLod(from,st+off*dot_,0.).rgb,vec3(40.));}
      vec4 box(vec3 a,vec3 b,vec3 c,vec3 d){
        vec3 mean=.25*(a+b+c+d);
        ${
          first
            ? `mean*=finTone.x*gain*texelFetch(opened,ivec2(0),0).x;
        float light=max(mean.r,max(mean.g,mean.b));
        // It begins softly, half as far below the mark as the mark is high.
        float soft=clamp(light-.5*bright,0.,bright);
        mean*=max(soft*soft/(2.*bright),light-bright)/max(light,1e-4);
        return vec4(mean,1.)/(1.+max(mean.r,max(mean.g,mean.b)));`
            : 'return vec4(mean,1.);'
        }
      }
      void main(){
        vec3 a=read(vec2(-2,2)),b=read(vec2(0,2)),c=read(vec2(2,2)),d=read(vec2(-2,0)),e=read(vec2(0)),f=read(vec2(2,0)),
          g=read(vec2(-2,-2)),h=read(vec2(0,-2)),i=read(vec2(2,-2));
        vec4 sum=.5*box(read(vec2(-1,1)),read(vec2(1,1)),read(vec2(-1,-1)),read(vec2(1,-1)))
          +.125*(box(a,b,d,e)+box(b,c,e,f)+box(d,e,g,h)+box(e,f,h,i));
        gl_FragColor=vec4(sum.rgb/sum.a,1.);
      }`,
    )
  const begin = halve(!all),
    goOn = halve(false)
  const widen = sheet(
    uniforms,
    `uniform sampler2D from,wider;uniform vec2 dot_;uniform float size;
    vec3 read(float x,float y){return textureLod(wider,st+vec2(x,y)*dot_,0.).rgb;}
    void main(){
      vec3 wide=.25*read(0.,0.)+.125*(read(1.,0.)+read(-1.,0.)+read(0.,1.)+read(0.,-1.))
        +.0625*(read(1.,1.)+read(-1.,1.)+read(1.,-1.)+read(-1.,-1.));
      gl_FragColor=vec4(mix(textureLod(from,st,0.).rgb,wide,size),1.);
    }`,
  )
  return (renderer: T.WebGLRenderer, _: T.Camera, look: FinishLook) => {
    const source = shared.frame.value as T.Texture
    const { width, height } = source.image as { width: number; height: number }
    uniforms.size.value = all ? 0.6 : T.MathUtils.clamp(0.35 + 0.6 * look.bloomSize, 0, 0.95)
    uniforms.bright.value = Math.max(0.05, look.bloomFrom)
    down.forEach((target, i) => {
      const by = 2 ** (i + 1)
      target.setSize(Math.max(2, Math.ceil(width / by)), Math.max(2, Math.ceil(height / by)))
      const last = i ? down[i - 1] : { width, height, texture: source }
      uniforms.from.value = last.texture
      uniforms.dot_.value.set(1 / last.width, 1 / last.height)
      ;(i ? goOn : begin)(renderer, target)
    })
    let wider = down[levels - 1]
    for (let i = levels - 2; i >= 0; i--) {
      up[i].setSize(down[i].width, down[i].height)
      uniforms.from.value = down[i].texture
      uniforms.wider.value = wider.texture
      uniforms.dot_.value.set(1 / wider.width, 1 / wider.height)
      widen(renderer, up[i])
      wider = up[i]
    }
    own[all ? 'finSoft' : 'finBloom'].value = wider.texture
  }
}
