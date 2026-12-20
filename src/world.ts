import { closeGround, reflectedGround } from './ground'
import * as T from 'three'
import { airLight, airGLSL } from './renderer/air'
import { skyDome } from './renderer/sky'
import { parisLight } from './parisLight'
import { probe } from './renderer/profiling'
import transferURL from './delza-daylight.bin?url'
import { shopLighting } from './shopLighting'
import { contactPass } from './renderer/contact'
import type { Match } from './matches'
import { streetMaterials } from './streetMaterials'
import { street } from './street'
import { bridge } from './bridge'
import { architecture } from './architecture'
import { flush, closeCity, reflectedCity } from './kit'
import { landscape } from './landscape'
import { rad, groundHeight, type View } from './model'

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
function riverSurface(scene: T.Scene, air: ReturnType<typeof airLight>) {
  const mirror = new T.WebGLRenderTarget(640, 384)
  mirror.texture.colorSpace = T.SRGBColorSpace
  const reflection = new T.PerspectiveCamera()
  const water = new T.Mesh(
    new T.PlaneGeometry(3200, 440),
    new T.ShaderMaterial({
      uniforms: {
        ...air.uniforms,
        clock: { value: 0 },
        mirror: { value: mirror.texture },
        project: { value: new T.Matrix4() },
      },
      vertexShader: `varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
      fragmentShader: `varying vec3 pos;uniform float clock;uniform sampler2D mirror;uniform mat4 project;${noise}${airGLSL}
   void main(){
    vec2 p=pos.xz;
    float dist=length(cameraPosition-pos);
    vec3 dir=normalize(cameraPosition-pos);
    float f=fbm(p*vec2(1.1,4.6)+vec2(clock*.31,.04*clock));
    float bank=abs(p.y+p.x*.1);
    float shade=smoothstep(10.,32.,abs(p.x+9.+(f-.5)*6.))*(1.-smoothstep(42.,55.,bank+(f-.5)*10.));
    vec3 col=mix(vec3(.029,.069,.082),vec3(.092,.191,.207),shade);
    vec4 q=project*vec4(pos,1.);
    vec2 uv=q.xy/q.w*.5+.5;
    float r=noise2(p*vec2(2.,9.)+clock*.6);
    uv.y+=.12*(f-.5)+.022*(r-.5);
    uv.x+=.014*(f-.5);
    vec3 refl=texture2D(mirror,uv).rgb;
    float fresnel=.045+.83*pow(1.-max(.0,dir.y),4.);
    col=mix(col,refl*vec3(.78,.86,.91),fresnel);
    // A narrow path of reflected sunlight on the sloping facets.
    vec3 n=normalize(vec3((r-.5)*.25,1.,(f-.5)*.48));
    float glint=max(dot(reflect(-dir,n),solarDirection),0.);
    float focus=mix(950.,84.,smoothstep(35.,165.,dist));
    col+=vec3(1.,.764,.442)*shade*(1.-cloudCover)*pow(glint,focus)*focus*.003;
    col+=.08*(f-.45);
    gl_FragColor=vec4(throughAir(col,pos-cameraPosition),1.);
   #include <colorspace_fragment>
   }`,
    }),
  )
  water.rotation.order = 'YXZ'
  water.rotation.x = -Math.PI / 2
  water.rotation.y = 0.09967
  water.position.y = -8
  scene.add(water)
  return { water, mirror, reflection }
}
export async function world(canvas: HTMLCanvasElement, markers?: (camera: T.PerspectiveCamera) => void) {
  probe?.begin('assets')
  const [finishes, visibility] = await Promise.all([
    streetMaterials(),
    new T.FileLoader().setResponseType('arraybuffer').loadAsync(transferURL),
  ])
  probe?.end()
  probe?.begin('setup')
  const contact = contactPass()
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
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
  scene.add(sun, sun.target)
  probe?.end()
  probe?.begin('city')
  bridge()
  architecture()
  landscape()
  flush(scene, finishes.bank)
  // Fine mineral grain breaks up large uninterrupted stone and paving surfaces.
  const processed = new Set<T.Material>([finishes.bank])
  scene.traverse((obj) => {
    if (!(obj instanceof T.InstancedMesh) || processed.has(obj.material)) return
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
  const last = new T.Vector3(999, 0, 999)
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
    if (
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(h * renderer.getPixelRatio())
    ) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(2600000 / (w * h))))
      renderer.setSize(w, h, false)
    }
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
    camera.rotation.set(v.pitch * rad, -v.yaw * rad, 0, 'YXZ')
    const nearStreet = Math.abs(v.z) < 80 && Math.abs(v.x) < 21 && v.y < 14
    const light = lens?.id || 'walk'
    const detail = nearStreet && v.z > -36 && v.z < 14
    const radius = detail ? 22 : nearStreet ? 47 : v.y > 16 ? 152 : 96
    if (
      previousLight !== light ||
      (nearStreet
        ? Math.round(v.z / 12) !== Math.round(last.z / 12)
        : last.distanceTo(camera.position) > 27) ||
      sun.shadow.camera.right !== radius
    ) {
      last.copy(camera.position)
      previousLight = light
      const r = radius
      sun.shadow.normalBias = detail ? 0.004 : 0.022
      sun.shadow.bias = detail ? -0.000011 : -0.000046
      sun.shadow.radius = detail ? 1.6 : 1
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r })
      sun.shadow.camera.updateProjectionMatrix()
      if (nearStreet) sun.target.position.set(0, 0, Math.round(v.z / 12) * 12)
      else sun.target.position.set(v.x + Math.sin(v.yaw * rad) * 24, 0, v.z - Math.cos(v.yaw * rad) * 24)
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
      renderer.shadowMap.needsUpdate = true
    }
    const seconds = lens ? 0 : time * 0.001
    sky.advance(seconds)
    water.material.uniforms.clock.value = seconds
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (!projection.equals(previous) || previousHeight !== canvas.height) {
      previousHeight = canvas.height
      frustum.setFromProjectionMatrix(projection)
      probe?.begin('street mirrors', gl)
      reflectStreet(renderer, camera, frustum)
      probe?.end()
      probe?.begin('windows', gl)
      for (const pane of Object.values(finishes.glass))
        pane.prepare(renderer, scene, camera, frustum, light)
      probe?.end()
      previous.copy(projection)
      if (frustum.intersectsBox(river)) {
        probe?.begin('river', gl)
        mirror.setSize(
          Math.min(640, Math.ceil(canvas.width * 0.45)),
          Math.min(384, Math.ceil(canvas.height * 0.45)),
        )
        reflection.copy(camera)
        reflection.layers.set(0)
        reflection.layers.enable(4)
        reflection.layers.enable(5)
        reflection.layers.enable(reflectedGround)
        reflection.layers.enable(reflectedCity)
        reflection.position.y = -16 - camera.position.y
        reflection.rotation.x *= -1
        reflection.updateMatrixWorld()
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
    }
    if (nearStreet) contact(renderer, scene, camera)
    else {
      probe?.begin('scene', gl)
      renderer.render(scene, camera)
      probe?.end()
    }
    markers?.(camera)
    probe?.present(renderer.info.render.calls, renderer.info.render.triangles)
  }
  return draw
}
