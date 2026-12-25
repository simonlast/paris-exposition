// Turns the picture of what stands round a pool into the numbers of its files.
import * as T from 'three'
import { poolCode } from '/src/renderer/poolFiles.ts'

/** The lowest `high` rows of a round picture as numbers of 8 bits, light and distance apart. */
export function coder(renderer) {
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { picture: { value: null }, far: { value: 0 } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D picture;uniform int far;${poolCode}
        void main(){ vec4 c=texelFetch(picture,ivec2(gl_FragCoord.xy),0); gl_FragColor=far==1?poolFar(c):poolSight(c); }`,
    }),
  )
  quad.frustumCulled = false
  const eye = new T.Camera()
  return async ({ texture, wide, high }, far) => {
    const target = new T.WebGLRenderTarget(wide, high, { depthBuffer: false })
    quad.material.uniforms.picture.value = texture
    quad.material.uniforms.far.value = far ? 1 : 0
    renderer.setRenderTarget(target)
    renderer.render(quad, eye)
    renderer.setRenderTarget(null)
    const four = new Uint8Array(4 * wide * high)
    await renderer.readRenderTargetPixelsAsync(target, 0, 0, wide, high, four)
    target.dispose()
    const three = new Uint8Array(3 * wide * high)
    for (let i = 0, k = 0; i < four.length; i += 4) {
      three[k++] = four[i]
      three[k++] = four[i + 1]
      three[k++] = four[i + 2]
    }
    return three
  }
}
