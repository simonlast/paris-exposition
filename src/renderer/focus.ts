import * as T from 'three'

// Whoever leaps to a new place sees it before all of it is there. Like an eye that has just been turned
// somewhere, the picture begins a little soft and becomes sharp once: as fast as it may where all is there,
// slower while anyone would still see something change. It never gets softer again, and never while walking.

/** How soft it begins, as a share of the picture's height. */
const softest = 0.012
/** So many milliseconds it takes at least, and at most. */
const quickest = 350,
  slowest = 1600

export function focusPull() {
  // How much of the way to sharp is left.
  let left = 0,
    then = 0
  let half: T.WebGLRenderTarget | undefined
  const screen = new T.OrthographicCamera()
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { whole: { value: null as T.Texture | null } },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'varying vec2 st;uniform sampler2D whole;void main(){gl_FragColor=textureLod(whole,st,0.);}',
    }),
  )
  quad.frustumCulled = false
  return {
    leap(now: number) {
      left = 1
      then = now
    },
    /** How far each point is spread now, as a share of the picture's height. 0 if it is sharp. */
    spread(now: number, lacks: boolean) {
      if (!left) {
        half?.dispose()
        half = undefined
        return 0
      }
      // One picture that took long is no reason to jump.
      const passed = T.MathUtils.clamp(now - then, 0, 50)
      then = now
      left = Math.max(0, left - passed / (lacks ? slowest : quickest))
      return softest * left * left
    },
    /**
     * The picture as it is shown, so with what is passing over in it (steady.ts), at half its size and all
     * smaller ones. It takes no room but while it is needed.
     */
    lay(renderer: T.WebGLRenderer, whole: T.Texture, wide: number, high: number) {
      half ??= new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      })
      half.setSize(Math.ceil(wide / 2), Math.ceil(high / 2))
      quad.material.uniforms.whole.value = whole
      renderer.setRenderTarget(half)
      renderer.render(quad, screen)
      return half.texture
    },
  }
}

/** The picture spread by `focus`, from its smaller sizes, which are laid out smoothly. */
export const softly = `
   vec4 softly(sampler2D frame,vec2 at,float level){
    vec4 sum=vec4(0.);
    float near=floor(level);
    for(int l=0;l<2;l++){
     // Between four dots each, weighted as a smooth curve through all sixteen.
     vec2 size=vec2(textureSize(frame,int(near)+l)),p=at*size-.5,i=floor(p),f=p-i;
     vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3;
     vec2 a=w0+w1,b=w2+w3,from=(i-.5+w1/a)/size,to=(i+1.5+w3/b)/size;
     vec4 c=a.y*(a.x*textureLod(frame,from,near+float(l))+b.x*textureLod(frame,vec2(to.x,from.y),near+float(l)))
      +b.y*(a.x*textureLod(frame,vec2(from.x,to.y),near+float(l))+b.x*textureLod(frame,to,near+float(l)));
     sum+=c*(l==0?1.-fract(level):fract(level));
    }
    return sum;
   }
`
/** Whether anyone would still see something change in what is drawn (world.ts). */
export const focus: { lacks?: () => boolean } = {}
