import * as T from 'three'
import { viewTarget } from '../renderer/viewTarget.ts'
import { renderStatic } from '../renderer/staticBatches.ts'
import { reflectedCity } from '../kit.ts'
import { settled } from '../renderer/settle.ts'

// The still basin between Sweden and Poland. The two pavilions, their garden
// and the sky are drawn once more below the water, on a layer of their own so
// that the rest of the city costs nothing.
export const poolLayer = 21
// The only basin with tall trees over it is Sweden's. Those round it are drawn in the water.
export const mirroredTrees = { x: 163.7, z: -110.1, reach: 36 }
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
// `corner` is the side of a square step cut out of every corner. `sunk` puts the water
// that far below the rim. The ground has no hole there, so the walls of the basin are
// found along the line of sight, as if the surface were a window into it.
// `tiles` lays small blue-green tiles of that size on the floor, seen through a hand of clear
// water. `trees` adds the light copies of trees, planting and buildings that shop windows mirror too.
export function stillWater(
  width: number,
  depth: number,
  { corner: step = 0, reach = poolMirror.reach, sunk = 0, tiles = 0, trees = false } = {},
) {
  const target = new T.WebGLRenderTarget(1, 1, { ...viewTarget, resolveDepthBuffer: false })
  const uniforms = {
    reflection: { value: target.texture },
    project: { value: new T.Matrix4() },
    mirrored: { value: 0 },
    tiles: { value: tiles },
    basin: { value: new T.Vector3(width / 2, sunk, depth / 2) },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    // The bank below is one slab 3 km long, and its interpolated depth can
    // rise through a film of water only centimetres above it.
    vertexShader: `varying vec3 site,spot,from;void main(){
      spot=position;from=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
      vec4 p=modelMatrix*vec4(position,1.);site=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;${settled(0.002)}}`,
    fragmentShader: `uniform sampler2D reflection;uniform mat4 project;uniform float mirrored,tiles;uniform vec3 basin;varying vec3 site,spot,from;
    // How far a line runs before it meets a wall of the basin.
    float edge(vec2 p,vec2 d){vec2 t=(sign(d)*basin.xz-p)/(d+step(abs(d),vec2(1e-5))*1e-5);return max(0.,min(t.x,t.y));}
    float speck(vec2 p){return fract(sin(dot(floor(p),vec2(12.99,78.23)))*43758.5);}
    float stain(vec2 p){vec2 f=fract(p);f*=f*(3.-2.*f);p=floor(p);
      return mix(mix(speck(p),speck(p+vec2(1.,0.)),f.x),mix(speck(p+vec2(0.,1.)),speck(p+1.),f.x),f.y);}
    // Stone stained a dull grey brown (A45691), darkest and greenest where the water has stood.
    vec3 wall(vec2 p,float deep){
      float along=p.x+p.y,n=stain(vec2(along*9.,deep*22.))*.6+stain(vec2(along*20.,deep*26.))*.4;
      float wet=smoothstep(.35,.95,deep/basin.y+.45*(n-.5));
      return mix(vec3(.165,.151,.118),vec3(.066,.062,.042),wet)*(.72+.5*n);}
    void main(){
      vec3 eye=cameraPosition-site;float reach=length(eye);vec3 v=eye/reach,at=site;
      vec3 ray=normalize(spot-from),side=vec3(0.);float bank=0.;
      if(basin.y>0.){
        float fall=basin.y/max(-ray.y,1e-4),far=edge(spot.xz,ray.xz);
        // Crossed smoothly over a pixel, so the waterline never crawls.
        float deep=far*-ray.y,soft=max(fwidth(deep),1e-5);
        bank=1.-smoothstep(-soft,soft,deep-basin.y);
        side=wall(spot.xz+ray.xz*far,min(deep,basin.y));
        vec2 hit=clamp(spot.xz+ray.xz*fall,-basin.xz,basin.xz);
        at-=v*fall*reach/length(from-spot);
        // The same walls stand in the water upside down.
        float up=edge(hit,ray.xz)*-ray.y,wide=max(fwidth(up),1e-5);
        float twin=1.-smoothstep(-wide,wide,up-basin.y);
        if(bank<1.)side=mix(wall(hit+ray.xz*edge(hit,ray.xz),basin.y-min(up,basin.y)),side,bank);
        bank=bank+(1.-bank)*twin*.8;
      }
      // Sheltered by buildings and trees. In A45691 the edge of a trunk in it is dead straight.
      vec2 slope=.0004*vec2(sin(at.x*5.1+at.z*2.3)+.6*sin(at.x*13.7-at.z*7.9),
                            sin(at.z*4.3-at.x*3.1)+.6*sin(at.z*12.1+at.x*9.3));
      vec4 q=project*vec4(at,1.);
      vec2 uv=q.xy/q.w*.5+.5+slope*vec2(1.,2.2)/(1.+.04*reach);
      vec3 sky=mix(vec3(.62,.68,.72),vec3(.36,.45,.56),v.y);
      vec3 mirror=mix(sky,texture2D(reflection,uv).rgb,mirrored);
      float f=.02+.98*pow(1.-max(v.y,0.),5.);
      // Shallow water over a dark, slightly mossy floor.
      vec3 bed=vec3(.043,.045,.029)*(.6+.4*v.y);
      if(tiles>0.){
        vec2 cell=(at.xz-v.xz/max(v.y,.15)*.12+slope*9.)/tiles,near=abs(fract(cell)-.5);
        float soft=fwidth(cell.x)+fwidth(cell.y),line=smoothstep(.4-soft,.46+soft,max(near.x,near.y))/(1.+2.*soft);
        float one=fract(sin(dot(floor(cell),vec2(12.9898,78.233)))*43758.5453);
        bed=mix(vec3(.05,.078,.082)*(.75+.5*one),vec3(.105,.12,.112),line);
      }
      gl_FragColor=vec4(mix(mix(bed,mirror,min(1.,f*1.12+.05)),side,bank),1.);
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
    const rim = centre.y,
      level = rim - sunk * water.matrixWorld.getMaxScaleOnAxis()
    if (eye.position.distanceTo(centre) > Math.min(reach, poolMirror.reach) || eye.position.y <= rim) {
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
    // Near plane on the rim, so nothing below it can reach the reflection.
    plane.normal.set(0, 1, 0)
    plane.constant = -rim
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
