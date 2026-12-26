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

// Solar position in each scan packed by tools/skyPlate.py. Project the upper
// hemisphere onto an implied cloud layer. Match both solar elevation and
// azimuth before applying any motion.
export const scans = {
  clear: { u: 0.60052, slope: Math.tan(43.0 * rad) },
  cloud: { u: 0.58191, slope: Math.tan(23.07 * rad) },
}
export function registration(sun: T.Vector3, scan = scans.clear) {
  const rotation = 2 * Math.PI * (scan.u - 0.5) - Math.atan2(sun.z, sun.x)
  const slope = (scan.slope * Math.hypot(sun.x, sun.z)) / sun.y
  return { rotation, slope }
}

// Direct sky and reflected sky must share the same sun alignment and cloud
// phase. Keep this per scene so a second renderer cannot move the first.
export function skyChart(panorama: T.Texture) {
  return {
    panorama: { value: panorama },
    phase: { value: new T.Vector2() },
    // Turn and slope of the clear scan, then of the overcast one.
    registration: { value: new T.Vector4() },
  }
}

// How far the clouds have moved, in heights of the cloud layer. A closed path
// round the scan's own place avoids a reset or a visible change of direction.
export function cloudDrift(seconds: number): [number, number] {
  const t = (seconds * Math.PI) / 240
  return [0.2 * Math.sin(t), 0.09 * Math.sin(2 * t)]
}
// Cosines from the sun between which the clouds come to rest.
export const stay = [-0.5, 1]

// airLight supplies the horizon, solar direction and cloud cover. The dome
// uses screen derivatives. Glossy receivers supply their angular filter.
export const skyRadiance = `
   uniform sampler2D panorama;
   uniform vec2 phase;
   uniform vec4 registration;
   // Side is 1 for the clear scan in the upper three quarters of the plate
   // and -1 for the overcast one mirrored below it.
   vec3 skyScan(vec3 d,vec2 fit,float side,float level){
     float cosine=clamp(dot(d,solarDirection),0.,1.);
     // At cloud height an equal horizontal displacement subtends a
     // smaller angle towards the horizon. The glow in the scan must stay on
     // the sun, so the clouds beside it stay too. They gain speed over most
     // of the sky: over a narrow ring they are drawn out into streaks.
     vec2 drift=phase*(1.-smoothstep(${stay[0].toFixed(2)},${stay[1].toFixed(2)},dot(d,solarDirection)));
     float scale=mix(1.,fit.y,smoothstep(.24,.985,cosine));
     vec3 ray=vec3(d.x,max(0.,d.y)*scale,d.z);
     ray.xz+=drift*ray.y;
     float u=.5+(atan(ray.z,ray.x)+fit.x)*.159154943;
     float rise=min(.9995,atan(ray.y,length(ray.xz))*.636619772);
     float v=.25+rise*(side>0. ? .75 : -.25);
     vec2 uv=vec2(u,v);
     // Shortest derivatives across the longitude seam.
     vec2 dx=dFdx(uv),dy=dFdy(uv);
     dx.x-=floor(dx.x+.5); dy.x-=floor(dy.x+.5);
     vec3 stored=level<0. ? textureGrad(panorama,uv,dx,dy).rgb : textureLod(panorama,uv,level).rgb;
     return stored/max(vec3(.02),1.-stored);
   }
   vec3 skyRadiance(vec3 d,float level){
     float cosine=clamp(dot(d,solarDirection),0.,1.);
     vec3 sky=skyScan(d,registration.xy,1.,level);
     float disk=1.-smoothstep(.0034,.0059,length(d-solarDirection));
     // Haze scatters forward, so the sky brightens over many degrees.
     sky+=vec3(1.,.80,.52)*(.42*pow(cosine,420.)+.30*pow(cosine,60.)+.12*pow(cosine,12.))+vec3(1.,.93,.80)*disk*60.;
     // The sunny plates show a pale sky that darkens evenly upwards, with soft
     // cloud in some (A45494, A45499S). Thin haze whitens the blue and hides
     // cloud by degrees. A closed grey sky takes over only on a dull day.
     float veil=.7*smoothstep(0.,.6,cloudCover),dull=smoothstep(.76,.92,cloudCover);
     // Where the sun still casts shadows the clouds part and show pale blue.
     veil*=1.-.55*fairness; dull*=1.-fairness;
     // Dust reddens a low sun in the morning plates.
     vec3 dust=mix(vec3(1.),vec3(1.24,1.086,.907),smoothstep(.75,.98,solarDirection.x));
     if(veil>0.){
       vec3 thin=mix(vec3(.775,.76,.725),vec3(.41,.405,.40),max(0.,d.y))*dust;
       // Haze is brightest towards the sun, and drowns the dark undersides there.
       float ahead=cosine*cosine;
       thin*=1.+.5*ahead; veil+=(1.-veil)*.5*ahead*veil;
       sky=mix(sky,vec3(dot(sky,vec3(.2126,.7152,.0722))),.8*min(1.,2.*veil));
       sky=mix(sky,thin,veil);
     }
     if(dull>0.) sky=mix(sky,skyScan(d,registration.zw,-1.,level)*dust*vec3(.83,.80,.75),dull);
     vec3 horizon=horizonLight(d);
     sky=mix(horizon,sky,smoothstep(.0,.17,d.y));
     return sky;
   }
`

// A small, static radiance probe keeps convolution off the animation path.
// The sun is a separate light, so hold its surroundings to a modest range
// and fix the mean, which the balance of every material was judged against.
function radianceProbe(panorama: T.Texture) {
  const plate = panorama.image as ImageBitmap
  const w = 512,
    h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h / 2
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  // The decoder has already turned the picture over for the texture.
  const turned = !panorama.flipY
  if (turned) ctx.setTransform(1, 0, 0, -1, 0, h / 2)
  ctx.drawImage(
    plate,
    0,
    turned ? plate.height / 4 : 0,
    plate.width,
    plate.height * 0.75,
    0,
    0,
    w,
    h / 2,
  )
  const pixels = ctx.getImageData(0, 0, w, h / 2).data
  const light = new Float32Array(w * h * 4).fill(1)
  const mean = [0, 0, 0]
  let total = 0
  for (let y = 0; y < h / 2; y++) {
    const weight = Math.sin(((y + 0.5) * Math.PI) / h)
    total += weight * w
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 3; c++) {
        const v = T.MathUtils.clamp(pixels[(y * w + x) * 4 + c] / 255, 0, 0.98)
        const l = v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
        const radiance = Math.min(4, l / (1 - l))
        light[((h - 1 - y) * w + x) * 4 + c] = radiance
        mean[c] += weight * radiance
      }
  }
  const near = [0.456, 0.392, 0.319],
    nadir = [0.231, 0.202, 0.171],
    fixed = [0.317, 0.3582, 0.3718]
  const data = new Uint16Array(light.length)
  for (let i = 0; i < light.length; i++) {
    const c = i % 4,
      y = Math.floor(i / 4 / w)
    const value =
      c === 3
        ? 1
        : y < h / 2
          ? T.MathUtils.lerp(nadir[c], near[c], y / (h / 2))
          : (light[i] * fixed[c] * total) / mean[c]
    data[i] = T.DataUtils.toHalfFloat(value)
  }
  const probe = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType)
  probe.mapping = T.EquirectangularReflectionMapping
  probe.minFilter = probe.magFilter = T.LinearFilter
  probe.wrapS = T.RepeatWrapping
  probe.needsUpdate = true
  return probe
}

export function skyDome(
  scene: T.Scene,
  chart: ReturnType<typeof skyChart>,
  air: ReturnType<typeof airLight>,
) {
  // A printer burns in the sky of a photograph so that its walls stay the
  // brightest thing. Only the visible dome dims, not the light it gives.
  // The haze before far things has a number of its own (`skyHeld`), and the
  // walk keeps it dimmer than the dome, or dark roofs far off turn pale.
  const held = { value: 1 },
    blue = { value: 1 }
  const uniforms = { ...chart, ...air.uniforms, held, blue }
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
   uniform float held,blue;
   ${air.horizonGLSL}
   ${skyRadiance}
   void main(){
     vec3 sky=skyRadiance(normalize(dir),-1.);
     sky=max(mix(vec3(dot(sky,vec3(.2126,.7152,.0722))),sky,blue),0.);
     gl_FragColor=vec4(sky*held,1.);
     #include <colorspace_fragment>
   }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = 100
  scene.add(dome)

  scene.environment = radianceProbe(panorama)
  function align(sun: T.Vector3, haze: number) {
    const { rotation, slope } = registration(sun),
      cloud = registration(sun, scans.cloud)
    uniforms.registration.value.set(rotation, slope, cloud.rotation, cloud.slope)
    uniforms.solarDirection.value.copy(sun)
    uniforms.cloudCover.value = haze
    scene.environmentRotation.y = rotation
  }
  function advance(seconds: number) {
    uniforms.phase.value.set(...cloudDrift(seconds))
  }
  return { align, advance, held, blue }
}
