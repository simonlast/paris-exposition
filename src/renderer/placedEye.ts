import * as T from 'three'
import { airLightGLSL, airUniforms } from '../light/air.ts'
import { shadedEye, sunnyEye } from '../light/look.ts'
import { roomEye } from '../light/roomEyes.ts'

// How far the eye opens in the calm fair: the place alone sets it, by the light that was traced in the air around
// the head. So nothing gets brighter or darker as one looks about. In the open it is the eye for a street in the
// sun. Under trees, in a porch or a covered walk it opens for what is missing there.

/** The light of the sky in an open square, and how many times as far as there the eye opens at most. */
const open = 0.9,
  most = 4
/** In seconds, as light comes from the line after a jump. */
const pace = 0.3

export function placedEye() {
  const uniforms = {
    ...airUniforms,
    opened: { value: null as T.Texture | null },
    head: { value: new T.Vector3() },
    street: { value: 1 },
    /** What a room asks for, and how far inside one stands. */
    room: { value: new T.Vector2(1, 0) },
    lapse: { value: -1 },
  }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      name: 'the eye at its place',
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform highp sampler2D opened;uniform vec3 head;uniform vec2 room;uniform float street,lapse;
   ${airLightGLSL()}
   void main(){
    float light=0.,known=0.;
    #ifdef SOFT
    for(int i=0;i<5;i++){
     vec4 got;
     vec3 way=i<4 ? vec3(i%2==0 ? float(i-1) : 0.,0.,i%2==1 ? float(i-2) : 0.) : vec3(0.,1.,0.);
     float has=softLight(head,way,got);
     light+=has*dot(got.rgb,vec3(.2126,.7152,.0722));
     known+=has;
    }
    #endif
    float lacks=known>.5 ? ${open.toFixed(3)}/max(light/known,1e-4) : 1.;
    float wanted=street*clamp(pow(lacks,${shadedEye.toFixed(3)}),1.,${most.toFixed(1)});
    wanted=exp2(mix(log2(wanted),log2(room.x),room.y));
    float before=texelFetch(opened,ivec2(0),0).x;
    float part=lapse<0.||!(before>0.) ? 1. : 1.-exp(-lapse/${pace.toFixed(2)});
    gl_FragColor=vec4(exp2(mix(log2(max(before,1e-3)),log2(wanted),part)),light/max(known,1e-3),0.,1.);
   }`,
    }),
  )
  mesh.frustumCulled = false
  return {
    mesh,
    /** `ground` is the brightness of ground of paint 1 under the open sky, as in look.ts. */
    at(head: T.Vector3, ground: number, before: T.Texture, lapse: number) {
      const { share, opened } = roomEye(head)
      uniforms.head.value.copy(head)
      uniforms.street.value = sunnyEye / ground
      uniforms.room.value.set(opened, share)
      uniforms.opened.value = before
      uniforms.lapse.value = lapse
      return share
    },
  }
}
