import * as T from 'three'
import { viewTarget } from '../renderer/viewTarget.ts'
import { renderStatic } from '../renderer/staticBatches.ts'
import { reflectedCity } from '../kit.ts'
import { settled } from '../renderer/settle.ts'

// The still basin between Sweden and Poland. The two pavilions, their garden
// and the sky are drawn once more below the water, on a layer of their own so
// that the rest of the city costs nothing.
export const poolLayer = 21
// Tuning for slower machines. Zero reach leaves plain sky in the water.
export const poolMirror = { reach: 48, scale: 0.5, limit: 900 }

const clip = new T.Vector4(),
  corner = new T.Vector4(),
  plane = new T.Plane(),
  centre = new T.Vector3()

function surface(w: number, d: number, step: number) {
  if (!step) return new T.PlaneGeometry(w, d)
  const [a, b, c, e] = [w / 2, d / 2, w / 2 - step, d / 2 - step]
  const ring = [
    [a, e],
    [c, e],
    [c, b],
    [-c, b],
    [-c, e],
    [-a, e],
    [-a, -e],
    [-c, -e],
    [-c, -b],
    [c, -b],
    [c, -e],
    [a, -e],
  ]
  return new T.ShapeGeometry(new T.Shape(ring.map(([x, y]) => new T.Vector2(x, y))))
}
// `corner` is the side of a square step cut out of every corner. `tiles` lays small blue-green
// tiles of that size on the floor, seen through a hand of clear water. `trees` adds the light copies
// of trees, planting and buildings that shop windows mirror too.
export function stillWater(
  width: number,
  depth: number,
  { corner: step = 0, reach = poolMirror.reach, tiles = 0, trees = false } = {},
) {
  const target = new T.WebGLRenderTarget(1, 1, { ...viewTarget, resolveDepthBuffer: false })
  const uniforms = {
    reflection: { value: target.texture },
    project: { value: new T.Matrix4() },
    mirrored: { value: 0 },
    tiles: { value: tiles },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    // The bank below is one slab 3 km long, and its interpolated depth can
    // rise through a film of water only centimetres above it.
    vertexShader: `varying vec3 site;void main(){
      vec4 p=modelMatrix*vec4(position,1.);site=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;${settled(0.002)}}`,
    fragmentShader: `uniform sampler2D reflection;uniform mat4 project;uniform float mirrored,tiles;varying vec3 site;
    void main(){
      vec3 eye=cameraPosition-site;float reach=length(eye);vec3 v=eye/reach;
      // A basin sheltered by buildings and trees. Only a breath of movement.
      vec2 slope=.0016*vec2(sin(site.x*5.1+site.z*2.3)+.6*sin(site.x*13.7-site.z*7.9),
                            sin(site.z*4.3-site.x*3.1)+.6*sin(site.z*12.1+site.x*9.3));
      vec4 q=project*vec4(site,1.);
      vec2 uv=q.xy/q.w*.5+.5+slope*vec2(1.,2.2)/(1.+.04*reach);
      vec3 sky=mix(vec3(.62,.68,.72),vec3(.36,.45,.56),v.y);
      vec3 mirror=mix(sky,texture2D(reflection,uv).rgb,mirrored);
      float f=.02+.98*pow(1.-max(v.y,0.),5.);
      // Shallow water over a dark, slightly mossy floor.
      vec3 bed=vec3(.043,.045,.029)*(.6+.4*v.y);
      if(tiles>0.){
        vec2 at=(site.xz-v.xz/max(v.y,.15)*.12+slope*9.)/tiles,near=abs(fract(at)-.5);
        float soft=fwidth(at.x)+fwidth(at.y),line=smoothstep(.4-soft,.46+soft,max(near.x,near.y))/(1.+2.*soft);
        float one=fract(sin(dot(floor(at),vec2(12.9898,78.233)))*43758.5453);
        bed=mix(vec3(.05,.078,.082)*(.75+.5*one),vec3(.105,.12,.112),line);
      }
      gl_FragColor=vec4(mix(bed,mirror,min(1.,f*1.12+.05)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const water = new T.Mesh<T.BufferGeometry, T.ShaderMaterial>(
    surface(width, depth, step).rotateX(-Math.PI / 2),
    material,
  )
  water.name = 'Still water'
  const mirror = new T.PerspectiveCamera()
  let ready = false,
    busy = false
  water.onBeforeRender = (renderer, scene, eye) => {
    const lens = eye as T.PerspectiveCamera
    if (busy || !lens.isPerspectiveCamera) return
    centre.setFromMatrixPosition(water.matrixWorld)
    const level = centre.y
    if (eye.position.distanceTo(centre) > Math.min(reach, poolMirror.reach) || eye.position.y <= level) {
      uniforms.mirrored.value = 0
      return
    }
    if (!ready) {
      ready = true
      scene.traverse((o) => {
        const { isLight, isMesh, material } = o as T.Light & T.Mesh
        const dome =
          isMesh &&
          (material as T.ShaderMaterial).isShaderMaterial &&
          (material as T.ShaderMaterial).side === T.BackSide
        if (isLight || dome) o.layers.enable(poolLayer)
      })
    }
    mirror.copy(lens, false)
    mirror.position.y = 2 * level - eye.position.y
    mirror.rotation.x *= -1
    mirror.rotation.z *= -1
    mirror.layers.set(poolLayer)
    if (trees) mirror.layers.enable(reflectedCity)
    mirror.updateMatrixWorld()
    const m = mirror.projectionMatrix.elements
    m[9] *= -1
    const inverse = mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    // Near plane on the water, so nothing below it can reach the reflection.
    plane.normal.set(0, 1, 0)
    plane.constant = -level
    plane.applyMatrix4(mirror.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    corner.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(inverse)
    const span = clip.dot(corner)
    if (span <= 0) return
    clip.multiplyScalar(2 / span)
    m[2] = clip.x
    m[6] = clip.y
    m[10] = clip.z + 1
    m[14] = clip.w
    inverse.copy(mirror.projectionMatrix).invert()
    uniforms.project.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    const { width: w, height: h } = renderer.domElement
    const scale = Math.min(poolMirror.scale, poolMirror.limit / Math.max(w, h))
    target.setSize(Math.ceil(w * scale), Math.ceil(h * scale))
    const previous = renderer.getRenderTarget(),
      face = renderer.getActiveCubeFace(),
      shadows = renderer.shadowMap.autoUpdate,
      stale = renderer.shadowMap.needsUpdate
    busy = true
    renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false
    renderer.setRenderTarget(target)
    renderer.clear()
    renderStatic(renderer, scene, mirror)
    renderer.setRenderTarget(previous, face)
    renderer.shadowMap.autoUpdate = shadows
    renderer.shadowMap.needsUpdate = stale
    busy = false
    uniforms.mirrored.value = 1
  }
  return water
}
