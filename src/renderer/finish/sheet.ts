import * as T from 'three'

const screen = new T.OrthographicCamera()
const plane = new T.PlaneGeometry(2, 2)

/** A step that fills a picture of its own. Its text finds the place in `st`. */
export function sheet(uniforms: Record<string, T.IUniform>, fragmentShader: string) {
  const mesh = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'varying vec2 st;\n' + fragmentShader,
    }),
  )
  mesh.frustumCulled = false
  return (renderer: T.WebGLRenderer, to: T.WebGLRenderTarget) => {
    renderer.setRenderTarget(to)
    renderer.render(mesh, screen)
  }
}
/** A picture of light, which may be brighter than white. */
export const lightTarget = (options: T.RenderTargetOptions = {}) =>
  new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false, ...options })
/** Where a dot of the frame stands before the eye, in metres. */
export const pointGLSL = `
  uniform highp sampler2D zBuffer;uniform vec4 ray;uniform vec2 depth;
  float metresTo(vec2 at){ return 1./(depth.x*textureLod(zBuffer,at,0.).x+depth.y); }
`
/** The sun that reaches a point, by the map. Beyond it all is in the sun. */
export const sunMapGLSL = ([from, height]: [number, number]) => `
  uniform highp sampler2DShadow sunMap;uniform mat4 sunMatrix;
  float sunAt(vec3 p){
    vec3 s=(sunMatrix*vec4(p,1.)).xyz;
    if(any(lessThan(s,vec3(0.)))||any(greaterThan(s,vec3(1.))))return 1.;
    return textureLod(sunMap,vec3(s.x,${from.toFixed(4)}+${height.toFixed(4)}*s.y,s.z),0.);
  }
  // Dust throws most of the light on, a little to the sides and less back. It is 1 straight before the sun.
  float throwsOn(float cosine){ return .125*pow(1.25-cosine,-1.5); }
`
