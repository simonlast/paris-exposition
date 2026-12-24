import * as T from 'three'
import { sunlitAir } from './fine.ts'

// Rays of sun in the dust of the air, at half the size of the picture. The walking sun never
// moves, so the share of it that reaches each point of the air is known beforehand, and a ray
// from the eye only has to add up what it meets. Shade adds nothing and stays as dark as it was.
const reach = 45
const steps = 20
export function beamsPass(
  shared: Record<'zBuffer' | 'ray' | 'depth' | 'turned' | 'eye' | 'solarDirection', T.IUniform>,
) {
  if (!sunlitAir) return
  const { lo, size, map } = sunlitAir
  const settings = {
    type: T.HalfFloatType,
    format: T.RedFormat,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: false,
  } as const
  const target = new T.WebGLRenderTarget(1, 1, settings)
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        ...shared,
        airMap: { value: map },
        low: { value: new T.Vector3(...lo) },
        size: { value: new T.Vector3(...size) },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 st;uniform sampler2D zBuffer;uniform highp sampler3D airMap;
  uniform vec4 ray;uniform vec2 depth;uniform mat3 turned;uniform vec3 eye,low,size,solarDirection;
  void main(){
    float z=1./(depth.x*textureLod(zBuffer,st,0.).x+depth.y);
    vec3 way=turned*vec3(ray.xy*st+ray.zw,-1.);
    float slant=length(way);
    way/=slant;
    // Only the part of the ray between the lowest and the highest air. Along the ground the
    // squares of air repeat, farther off than a ray goes.
    vec3 back=1./mix(way,vec3(1e-5),lessThan(abs(way),vec3(1e-5)));
    float a=(low.y-eye.y)*back.y,b=(low.y+size.y-eye.y)*back.y;
    float from=max(0.,min(a,b));
    float to=min(min(z*slant,${reach.toFixed(1)}),max(a,b));
    if(to<=from){gl_FragColor=vec4(0.);return;}
    // Each pixel of a block of four by four starts at a place of its own.
    ivec2 at=ivec2(gl_FragCoord.xy)&3;
    int order[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
    float start=(float(order[at.x+at.y*4])+.5)/16.,stride=(to-from)/${steps.toFixed(1)},sum=0.;
    for(int i=0;i<${steps};i++){
      vec3 p=eye+way*(from+(float(i)+start)*stride);
      // Air right before the eye would lie over the whole view as a veil.
      sum+=textureLod(airMap,(p-low)/size,0.).r*smoothstep(1.,7.,from+(float(i)+start)*stride);
    }
    // Dust throws most of the light on ahead: rays show towards the sun and hardly from behind.
    float ahead=dot(way,solarDirection);
    float phase=min(2.5,.64*pow(1.36-1.2*ahead,-1.5));
    gl_FragColor=vec4(sum*stride*(.12+phase),0.,0.,1.);
  }`,
    }),
  )
  quad.frustumCulled = false
  return {
    texture: target.texture,
    render(renderer: T.WebGLRenderer, screen: T.Camera, width: number, height: number) {
      target.setSize(Math.ceil(width / 2), Math.ceil(height / 2))
      renderer.setRenderTarget(target)
      renderer.render(quad, screen)
    },
  }
}
