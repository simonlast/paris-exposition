import * as T from 'three'
import type { airLight } from './air'

const rad = Math.PI / 180
// NOAA's fractional-year approximation. The exposition dates are in 1925,
// a non-leap year. Return a unit vector toward the sun in the site's frame.
export function sunAt(
  day: number,
  utcHour: number,
  latitude: number,
  longitude: number,
  bearing: number,
) {
  const g = ((2 * Math.PI) / 365) * (day - 1 + (utcHour - 12) / 24)
  const { sin, cos } = Math
  const eq =
    229.18 *
    (0.000075 + 0.001868 * cos(g) - 0.032077 * sin(g) - 0.014615 * cos(2 * g) - 0.040849 * sin(2 * g))
  const dec =
    0.006918 -
    0.399912 * cos(g) +
    0.070257 * sin(g) -
    0.006758 * cos(2 * g) +
    0.000907 * sin(2 * g) -
    0.002697 * cos(3 * g) +
    0.00148 * sin(3 * g)
  const h = (utcHour * 15 + longitude + eq / 4 - 180) * rad,
    lat = latitude * rad
  const east = -cos(dec) * sin(h)
  const north = sin(dec) * cos(lat) - cos(dec) * cos(h) * sin(lat)
  const up = sin(dec) * sin(lat) + cos(dec) * cos(h) * cos(lat)
  return new T.Vector3(east, up, -north).applyAxisAngle(new T.Vector3(0, 1, 0), bearing * rad)
}

// Sunflowers Pure Sky. Brightest HDR sample is at (614,133) on the 1K plate.
// Project the upper hemisphere onto an implied cloud layer. Match both solar
// elevation and azimuth before applying any motion.
const sourceU = 614.5 / 1024
const sourceSlope = Math.tan(Math.PI * (0.5 - 133.5 / 512))
export function registration(sun: T.Vector3) {
  const rotation = 2 * Math.PI * (sourceU - 0.5) - Math.atan2(sun.z, sun.x)
  const slope = (sourceSlope * Math.hypot(sun.x, sun.z)) / sun.y
  return { rotation, slope }
}

// Direct sky and reflected sky must share the same sun alignment and cloud
// phase. Keep this per scene so a second renderer cannot move the first.
export function skyChart(panorama: T.Texture) {
  return {
    panorama: { value: panorama },
    phase: { value: new T.Vector2() },
    registration: { value: new T.Vector2() },
  }
}

// airLight supplies the horizon, solar direction and cloud cover. The dome
// uses screen derivatives. Glossy receivers supply their angular filter.
export const skyRadiance = `
   uniform sampler2D panorama;
   uniform vec2 phase,registration;
   vec3 skyRadiance(vec3 d,float level){
     float cosine=clamp(dot(d,solarDirection),0.,1.);
     // At cloud height an equal horizontal displacement subtends a
     // smaller angle towards the horizon. Leave the solar core stationary.
     vec2 drift=phase*(1.-smoothstep(.80,.995,cosine));
     float scale=mix(1.,registration.y,smoothstep(.24,.985,cosine));
     vec3 ray=vec3(d.x,max(0.,d.y)*scale,d.z);
     ray.xz+=drift*ray.y;
     float u=.5+(atan(ray.z,ray.x)+registration.x)*.159154943;
     float v=atan(ray.y,length(ray.xz))*.636619772;
     vec2 uv=vec2(u,v);
     // Shortest derivatives across the longitude seam.
     vec2 dx=dFdx(uv),dy=dFdy(uv);
     dx.x-=floor(dx.x+.5); dy.x-=floor(dy.x+.5);
     vec3 plate=level<0. ? textureGrad(panorama,uv,dx,dy).rgb : textureLod(panorama,uv,level).rgb;
     float l=dot(plate,vec3(.2126,.7152,.0722));
     vec3 sky=mix(vec3(l),plate,1.12)*vec3(1.14,1.205,1.277);
     // The plate is a display image. Restore range in the lit clouds.
     // The map clips toward the sun. Restore its cloud highlights there.
     sky*=1.+(1.5+2.2*pow(cosine,5.))*l*l*l;
     float glare=.11*pow(cosine,12.)+.38*pow(cosine,350.);
     float disk=1.-smoothstep(.0034,.0059,length(d-solarDirection));
     sky+=vec3(1.,.75,.44)*(glare+disk*4.);
     vec3 horizon=horizonLight(d);
     sky=mix(horizon,sky,smoothstep(.0,.234,d.y));
     vec3 veil=mix(vec3(.75,.798,.851),vec3(.93,.867,.772),smoothstep(.75,.98,solarDirection.x));
     sky=mix(sky,veil,cloudCover);
     return sky;
   }
`

export function skyDome(
  scene: T.Scene,
  chart: ReturnType<typeof skyChart>,
  air: ReturnType<typeof airLight>,
) {
  const uniforms = { ...chart, ...air.uniforms }
  const panorama = chart.panorama.value
  const dome = new T.Mesh(
    new T.SphereGeometry(1, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 dir;
     void main(){
       dir=position;
       vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
       gl_Position=clip.xyww;
     }`,
      fragmentShader: `varying vec3 dir;
   ${air.horizonGLSL}
   ${skyRadiance}
   void main(){
     vec3 sky=skyRadiance(normalize(dir),-1.);
     gl_FragColor=vec4(sky,1.);
     #include <colorspace_fragment>
   }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = 100
  scene.add(dome)

  // A small, static radiance probe keeps convolution off the animation path.
  const probe = document.createElement('canvas')
  probe.width = 1024
  probe.height = 512
  const ctx = probe.getContext('2d')!
  ctx.save()
  // The decoder has already turned the picture over for the texture.
  if (!panorama.flipY) ctx.transform(1, 0, 0, -1, 0, 256)
  ctx.drawImage(panorama.image as CanvasImageSource, 0, 0, 1024, 256)
  ctx.restore()
  const ground = ctx.createLinearGradient(0, 256, 0, 512)
  ground.addColorStop(0, '#b4a899')
  ground.addColorStop(1, '#847c73')
  ctx.fillStyle = ground
  ctx.fillRect(0, 256, 1024, 256)
  scene.environment = new T.CanvasTexture(probe, T.EquirectangularReflectionMapping)
  scene.environment.colorSpace = T.SRGBColorSpace
  function align(sun: T.Vector3, haze: number) {
    const { rotation, slope } = registration(sun)
    uniforms.registration.value.set(rotation, slope)
    uniforms.solarDirection.value.copy(sun)
    uniforms.cloudCover.value = haze
    scene.environmentRotation.y = rotation
  }
  function advance(seconds: number) {
    // A continuous closed path avoids a reset or a visible change of direction.
    const t = (seconds * Math.PI) / 240
    uniforms.phase.value.set(0.235 * Math.sin(t), 0.186 * (Math.cos(t) - 1))
  }
  return { align, advance }
}
