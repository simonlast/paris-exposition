import { foliageTexture } from './foliage'
import { pylon } from './pylon'
import { quayHall } from './quayHall'
import { underBridge, visibleIron } from './bridgeIron'
import { bridgeLights, lampShadow } from './bridgeLights'
import { quay } from './quay'
import { streetShadows } from './renderer/shadow'
import { closeGround, reflectedGround } from './ground'
import * as T from 'three'
import { riverSurface } from './renderer/river'
import { reflectCamera } from './renderer/riverCamera'
import { airLight } from './renderer/air'
import { skyDome } from './renderer/sky'
import { parisLight } from './parisLight'
import { probe } from './renderer/profiling'
import transferURL from './delza-daylight.bin?url'
import { shopLighting } from './shopLighting'
import { shopField } from './shopField'
import { contactPass } from './renderer/contact'
import type { Match } from './matches'
import { streetMaterials } from './streetMaterials'
import { street } from './street'
import { bridge } from './bridge'
import { architecture } from './architecture'
import { pomone } from './pomone'
import { pomoneGarden } from './pomoneGarden'
import { flush, closeCity, reflectedCity } from './kit'
import { landscape } from './landscape'
import { rad, groundHeight, pavilionContact, type View } from './model'

const noise = `
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
 vec2 i=floor(p), u=fract(p); u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float fbm(vec2 p){
 float f=0.;
 float a=.57;
 for(int i=0;i<6;i++){f+=a*noise2(p);p=mat2(1.61,1.23,-1.23,1.61)*p+3.;a*=.49;}
 return f;
}`
export async function world(canvas: HTMLCanvasElement, markers?: (camera: T.PerspectiveCamera) => void) {
  probe?.begin('assets')
  const [finishes, visibility, leaves] = await Promise.all([
    streetMaterials(),
    new T.FileLoader().setResponseType('arraybuffer').loadAsync(transferURL),
    foliageTexture(),
  ])
  probe?.end()
  probe?.begin('setup')
  const contact = contactPass()
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  if (probe) renderer.info.autoReset = false
  const gl = renderer.getContext() as WebGL2RenderingContext
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.12, 2500)
  const air = airLight()
  const { water, mirror, reflection } = riverSurface(scene, air)
  const sky = skyDome(scene, finishes.sky, air)
  scene.environmentIntensity = 0.83
  finishes.pleats.envMap = finishes.gold.envMap = scene.environment
  camera.layers.enable(1)
  camera.layers.enable(2)
  camera.layers.enable(3)
  camera.layers.enable(closeGround)
  camera.layers.enable(closeCity)

  const skyLight = new T.HemisphereLight(0xd0e4ff, 0xffdec4, 0.94)
  scene.add(skyLight)
  const sun = new T.DirectionalLight(0xffe0b5, 4.34)
  // Three keys shadow programs with the preceding pass's light counts.
  // Keep the unlit shop depth pass consistent with the main view so the
  // first shadow refresh on a walk can reuse the startup programs.
  sun.layers.enable(shopField.layer)
  skyLight.layers.enable(shopField.layer)
  sun.castShadow = true
  const shadowSize = innerWidth * innerHeight * devicePixelRatio ** 2 < 600000 ? 1024 : 2048
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  sun.shadow.bias = -0.000046
  sun.shadow.normalBias = 0.022
  sun.shadow.camera.near = 5
  sun.shadow.camera.far = 540
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  sun.shadow.camera.layers.enable(1)
  sun.shadow.camera.layers.enable(2)
  sun.shadow.camera.layers.enable(closeCity)
  sun.shadow.camera.layers.enable(underBridge)
  sun.shadow.camera.layers.enable(lampShadow)
  scene.add(sun, sun.target)
  probe?.end()
  probe?.begin('city')
  bridge(scene)
  const updateLamps = bridgeLights(scene)
  architecture()
  pomoneGarden(scene, leaves, finishes.stucco)
  pomone(scene, finishes, leaves)
  const advanceTrees = landscape(scene, leaves, finishes.bank)
  quayHall(scene)
  flush(scene, finishes.bank)
  // Fine mineral grain breaks up large uninterrupted stone and paving surfaces.
  const processed = new Set<T.Material>([finishes.bank])
  scene.traverse((obj) => {
    if (!(obj instanceof T.InstancedMesh) || obj.userData.customFinish || processed.has(obj.material))
      return
    processed.add(obj.material)
    obj.material.color.setScalar(0.73)
    obj.material.onBeforeCompile = (s: { vertexShader: string; fragmentShader: string }) => {
      s.vertexShader =
        'varying vec3 vWorld;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
    vWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`,
        )
      s.fragmentShader =
        'varying vec3 vWorld;\n' +
        noise +
        '\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec2 pt=vWorld.xz+vWorld.y*vec2(.723,1.);
    vec2 uv=pt/vec2(1.25,.72);
    vec2 edge=abs(fract(uv+.5)-.5)/max(fwidth(uv),vec2(.0001));
    float seam=(1.-min(min(edge.x,edge.y),1.))*max(0.,1.-length(fwidth(uv))*5.);
    float grit=noise2(pt*59.);
    float patina=noise2(pt*.78)*.08+noise2(pt*11.)*.09;
    float distanceFade=1.-smoothstep(18.,65.,length(vViewPosition));
    float groundAO=smoothstep(0.,.8,vWorld.y);
    float shade=mix(.73,1.,groundAO);
    if(vWorld.y>.07)diffuseColor.rgb*=shade;
    diffuseColor.rgb*=1.+distanceFade*(patina-.085+(grit-.5)*.11);
    diffuseColor.rgb*=1.-(vWorld.y<.08?.135*seam:0.);`,
        )
    }
  })
  probe?.end()
  probe?.begin('street')
  pylon(scene, finishes.stucco)
  quay(scene, finishes.stucco)
  const reflectStreet = street(scene, finishes)
  probe?.end()
  probe?.begin('light data')
  const detailSun = shopLighting(scene, finishes, visibility as ArrayBuffer)
  probe?.end()
  air.bind(scene)
  const previous = new T.Matrix4()
  const river = new T.Box3(new T.Vector3(-900, -9, -100), new T.Vector3(415, -7, 146))
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()
  // Geometry is static. Wind and water use uniforms, and lamp selection
  // updates instance buffers. Mirrors share the same world transforms.
  // A moving scene node must update its own branch before the first pass.
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  const updateShadow = streetShadows(scene, sun)
  // A turn can expose a shop or tree material that was outside the initial
  // frustum. Compile all variants while loading, with the same linear output
  // and lights as the scene pass. The canvas has a different colour space.
  probe?.begin('shader preparation')
  renderer.setRenderTarget(mirror)
  await renderer.compileAsync(scene, camera)
  renderer.setRenderTarget(null)
  probe?.end()
  let mirrorTime = -Infinity
  let previousHeight = 0
  let previousLight = ''
  const reverse = import.meta.env.DEV && new URLSearchParams(location.search).has('reverseLight')
  type Crop = { width: number; height: number; x: number; y: number; w: number; h: number }
  const draw = (v: View, time: number, lens?: Match, crop?: Crop) => {
    if (probe) {
      probe.frame()
      renderer.info.reset()
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    // Fix the walking sample budget for the entire route. No resize while
    // moving. Allow extra pixel density for frozen comparisons and crops.
    const ratio = Math.min(devicePixelRatio, 1.5, Math.sqrt((lens ? 2600000 : 1600000) / (w * h)))
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio))
      renderer.setDrawingBufferSize(w, h, ratio)
    camera.aspect = w / h
    camera.fov = lens?.fov ?? (w < h ? 70 : 55)
    if (lens && crop) {
      // A sub-frame on the same shifted plate, rendered at full resolution.
      camera.setViewOffset(
        crop.width,
        crop.height,
        crop.x,
        crop.y - lens.shift * crop.height,
        crop.w,
        crop.h,
      )
    } else {
      if (camera.view?.enabled) camera.clearViewOffset()
      camera.updateProjectionMatrix()
      if (lens) camera.projectionMatrix.elements[9] = lens.shift * 2
    }
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.position.set(v.x, (lens?.eye ?? v.y) + groundHeight(v.x, v.z), v.z)
    visibleIron(camera)
    camera.rotation.set(v.pitch * rad, -v.yaw * rad, 0, 'YXZ')
    const nearStreet = Math.abs(v.z) < 80 && Math.abs(v.x) < 21 && v.y < 14
    const light = lens?.id || 'walk'
    const relit = previousLight !== light
    if (relit) {
      previousLight = light
      const delza = light === 'A45530'
      skyLight.intensity = delza ? 0.82 : 1.04
      scene.environmentIntensity = delza ? 0.65 : 0.83
      const lighting = parisLight(light)
      if (reverse && !lens) lighting.sun.z *= -1
      sky.align(lighting.sun, lighting.haze)
      finishes.pleats.envMapRotation.copy(scene.environmentRotation)
      finishes.gold.envMapRotation.copy(scene.environmentRotation)
      sun.position.copy(sun.target.position).addScaledVector(lighting.sun, 270)
      sun.intensity = lighting.strength
      sun.color.set(lens ? 0xffefd9 : 0xffdaa8)
      probe?.begin('sun shadow', gl)
      detailSun.update(renderer, scene, sun)
      probe?.end()
    }
    if (updateShadow(v, !!lens)) {
      sun.updateMatrixWorld()
      sun.target.updateMatrixWorld()
      renderer.shadowMap.needsUpdate = true
    }
    const seconds = lens ? 0 : time * 0.001
    sky.advance(seconds)
    water.material.uniforms.clock.value = seconds
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const moved = !projection.equals(previous) || previousHeight !== canvas.height
    if (moved || relit) frustum.setFromProjectionMatrix(projection)
    advanceTrees(seconds, camera.position, frustum)
    if (moved || relit) {
      previousHeight = canvas.height
      updateLamps(camera.position, frustum)
      probe?.begin('street mirrors', gl)
      reflectStreet(renderer, camera, frustum)
      probe?.end()
      probe?.begin('windows', gl)
      for (const pane of Object.values(finishes.glass))
        pane.prepare(renderer, scene, camera, frustum, light)
      probe?.end()
      previous.copy(projection)
    }
    // The sky moves about a pixel per second in the reflection. Refresh it
    // even when the eye rests. A plate or reduced-motion view holds time at 0.
    if (
      (moved || relit || Math.abs(seconds - mirrorTime) >= 0.5) &&
      frustum.intersectsBox(river) &&
      reflectCamera(camera, reflection)
    ) {
      mirrorTime = seconds
      probe?.begin('river', gl)
      mirror.setSize(
        Math.min(640, Math.ceil(canvas.width * 0.45)),
        Math.min(384, Math.ceil(canvas.height * 0.45)),
      )
      water.material.uniforms.mirrorFocal.value =
        mirror.height * 0.5 * reflection.projectionMatrix.elements[5]
      reflection.layers.set(0)
      reflection.layers.enable(4)
      reflection.layers.enable(5)
      reflection.layers.enable(reflectedGround)
      reflection.layers.enable(reflectedCity)
      water.material.uniforms.project.value.multiplyMatrices(
        reflection.projectionMatrix,
        reflection.matrixWorldInverse,
      )
      water.visible = false
      renderer.setRenderTarget(mirror)
      renderer.render(scene, reflection)
      renderer.setRenderTarget(null)
      water.visible = true
      probe?.end()
    }
    // Each camera uses one multisample target. The final screen quad
    // needs no second set of subsamples on the default framebuffer.
    const margin = Math.min(21 - Math.abs(v.x), 80 - Math.abs(v.z), 14 - v.y)
    const quayDistance = Math.hypot(v.x + 22, v.z - 56)
    const strength = lens
      ? Number(nearStreet || lens.id === '751')
      : Math.max(T.MathUtils.smoothstep(margin, 0, 3), 1 - T.MathUtils.smoothstep(quayDistance, 21, 39))
    contact(renderer, scene, camera, Math.max(strength, pavilionContact(v.x, v.z, v.y)))
    markers?.(camera)
    probe?.present(renderer.info.render.calls, renderer.info.render.triangles)
  }
  return draw
}
