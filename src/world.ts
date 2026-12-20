import * as T from 'three'
import { probe } from './renderer/profiling'
import transferURL from './delza-daylight.bin?url'
import { shopLighting } from './shopLighting'
import { contactPass } from './renderer/contact'
import type { Match } from './matches'
import { streetMaterials } from './streetMaterials'
import { street } from './street'
import { bridge } from './bridge'
import { architecture } from './architecture'
import { flush } from './kit'
import { landscape } from './landscape'
import { rad, deck, type View } from './model'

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
function atmosphere(scene: T.Scene, skyMap: T.Texture) {
  const sky = new T.Mesh(
    new T.SphereGeometry(2050, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      uniforms: { panorama: { value: skyMap } },
      fragmentShader: `varying vec3 dir;uniform sampler2D panorama;
       void main(){
        vec3 d=normalize(dir);
        vec2 uv=vec2((.602+(atan(d.z,d.x)-2.40)/6.2831853),.5+asin(max(.0,d.y))/3.14159);
        vec3 sky=texture2D(panorama,uv).rgb;
        float sun=max(dot(d,normalize(vec3(-.63,.55,.88))),0.);
        sky=sky*vec3(1.15,1.26,1.41)+vec3(1.,.77,.51)*(.29*pow(sun,10.)+2.*pow(sun,280.));
        gl_FragColor=vec4(mix(vec3(.99,.847,.656),sky,smoothstep(-.10,.30,d.y)),1.);
        #include <colorspace_fragment>
       }`,
    }),
  )
  sky.renderOrder = 100
  scene.add(sky)
  const mirror = new T.WebGLRenderTarget(640, 384)
  mirror.texture.colorSpace = T.SRGBColorSpace
  const reflection = new T.PerspectiveCamera()
  const water = new T.Mesh(
    new T.PlaneGeometry(3200, 440),
    new T.ShaderMaterial({
      uniforms: {
        clock: { value: 0 },
        mirror: { value: mirror.texture },
        project: { value: new T.Matrix4() },
      },
      vertexShader: `varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
      fragmentShader: `varying vec3 pos;uniform float clock;uniform sampler2D mirror;uniform mat4 project;${noise}
   void main(){
    vec2 p=pos.xz;
    float dist=length(cameraPosition-pos);
    vec3 dir=normalize(cameraPosition-pos);
    float f=fbm(p*vec2(1.1,4.6)+vec2(clock*.31,.04*clock));
    float bank=abs(p.y+p.x*.1);
    float shade=smoothstep(10.,32.,abs(p.x+9.+(f-.5)*6.))*(1.-smoothstep(42.,55.,bank+(f-.5)*10.));
    vec3 col=mix(vec3(.19,.37,.36),vec3(.43,.635,.679),shade);
    vec4 q=project*vec4(pos,1.);
    vec2 uv=q.xy/q.w*.5+.5;
    float r=noise2(p*vec2(2.,9.)+clock*.6);
    uv.y+=.12*(f-.5)+.022*(r-.5);
    uv.x+=.014*(f-.5);
    vec3 refl=texture2D(mirror,uv).rgb;
    col=mix(col*.86,sqrt(refl)*vec3(.72,.91,.97),clamp(.78-dir.y*.58,.22,.7));
    col+=.12*(f-.45)+.21*smoothstep(.78,.9,f);
    gl_FragColor=vec4(mix(col,vec3(.85,.85,.79),smoothstep(90.,560.,dist)),1.);
   }`,
    }),
  )
  water.rotation.order = 'YXZ'
  water.rotation.x = -Math.PI / 2
  water.rotation.y = 0.09967
  water.position.y = -8
  scene.add(water)
  return { sky, water, mirror, reflection }
}
export async function world(canvas: HTMLCanvasElement) {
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
  const { sky, water, mirror, reflection } = atmosphere(scene, finishes.sky)
  // Keep the 4K background, but convolve only a 256px cube face for indirect light.
  const skyProbe = document.createElement('canvas')
  skyProbe.width = 1024
  skyProbe.height = 512
  skyProbe.getContext('2d')!.drawImage(finishes.sky.image, 0, 0, skyProbe.width, skyProbe.height)
  scene.environment = new T.CanvasTexture(skyProbe, T.EquirectangularReflectionMapping)
  scene.environment.colorSpace = T.SRGBColorSpace
  scene.environmentIntensity = 0.83
  finishes.pleats.envMap = finishes.gold.envMap = scene.environment
  camera.layers.enable(1)
  camera.layers.enable(2)
  camera.layers.enable(3)
  scene.fog = new T.FogExp2(0xf3e8d4, 0.00148)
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
  scene.add(sun, sun.target)
  probe?.end()
  probe?.begin('city')
  bridge()
  architecture()
  landscape()
  flush(scene)
  // Fine mineral grain breaks up large uninterrupted stone and paving surfaces.
  const processed = new Set<T.Material>()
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
    camera.position.set(
      v.x,
      (lens?.eye ?? v.y) +
        deck(v.x, v.z) +
        (Math.abs(v.z) < 70 && Math.abs(v.x) < 20 ? (Math.abs(v.x) > 6.38 ? 0.174 : 0.044) : 0),
      v.z,
    )
    camera.rotation.set(v.pitch * rad, -v.yaw * rad, 0, 'YXZ')
    sky.position.copy(camera.position)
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
      skyLight.intensity = delza ? 0.82 : 0.94
      scene.environmentIntensity = delza ? 0.65 : 0.83
      sun.position
        .copy(sun.target.position)
        .add(delza ? new T.Vector3(200, 188, -25) : new T.Vector3(-126, 110, reverse ? -176 : 176))
      sun.intensity = light === 'A47154' ? 1.6 : light === 'A47195' ? 2.5 : delza ? 5.8 : 4.1
      sun.color.set(lens ? 0xffefd9 : 0xffe1bc)
      probe?.begin('sun shadow', gl)
      detailSun.update(renderer, scene, sun)
      probe?.end()
      renderer.shadowMap.needsUpdate = true
    }
    water.material.uniforms.clock.value = time * 0.001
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
        reflection.position.y = -16 - camera.position.y
        reflection.rotation.x *= -1
        reflection.updateMatrixWorld()
        water.material.uniforms.project.value.multiplyMatrices(
          reflection.projectionMatrix,
          reflection.matrixWorldInverse,
        )
        sky.position.copy(reflection.position)
        water.visible = false
        renderer.setRenderTarget(mirror)
        renderer.render(scene, reflection)
        renderer.setRenderTarget(null)
        sky.position.copy(camera.position)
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
    probe?.present(renderer.info.render.calls, renderer.info.render.triangles)
  }
  return draw
}
