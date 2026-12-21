import { skew, drift, railOffset, waterPlane } from '../bridgeSurvey'
import { halfSpan, crown, rise } from '../bridgeProfile'
import { waterLevel } from './riverCamera'
import * as T from 'three'
import { airGLSL, type airLight } from './air'

// A periodic height field differentiated once at startup. Filter slopes,
// not unit normals, so subpixel waves average to a flat surface. All three
// bands reuse this map with independent directions, scales and speeds.
function slopeMap() {
  const n = 128,
    count = n * n
  const heights = new Float32Array(count)
  let seed = 1925
  for (let i = 0; i < count; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    heights[i] = seed / 4294967296
  }
  const h = (x: number, y: number) => heights[(x & (n - 1)) + n * (y & (n - 1))]
  const bytes = new Uint8Array(count * 2)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (x + y * n) * 2
      const diagonal = h(x + 1, y + 1) - h(x - 1, y - 1)
      const cross = h(x + 1, y - 1) - h(x - 1, y + 1)
      bytes[i] = Math.round(127.5 + 31.875 * (2 * (h(x + 1, y) - h(x - 1, y)) + diagonal + cross))
      bytes[i + 1] = Math.round(127.5 + 31.875 * (2 * (h(x, y + 1) - h(x, y - 1)) + diagonal - cross))
    }
  const tex = new T.DataTexture(bytes, n, n, T.RGFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

const surface = `
varying vec3 pos;
uniform float clock, mirrorFocal;
uniform bool indirect;
uniform sampler2D mirror, reflectedDepth, slopes;
uniform mat4 project;
${airGLSL}

vec2 wave(vec2 p, vec2 axis, vec2 period, float speed) {
  mat2 basis=mat2(axis,vec2(-axis.y,axis.x));
  vec2 uv=(p*basis-vec2(clock*speed,0.))/period;
  vec2 slope=texture2D(slopes,uv).rg*2.-1.;
  return basis*(slope*(period.x/period));
}

// Project the two edges of the bridge into the river from the sun.
// Use the same rib parabola as the mesh. Measure clearance from water.
const float clearance=${(crown - waterLevel).toFixed(6)};
const float halfSpan=${halfSpan.toFixed(6)},rise=${rise.toFixed(9)};
float daylight(vec2 p) {
  vec2 ray=solarDirection.xz/max(solarDirection.y,.05);
  float z=clamp(p.y/halfSpan,-1.,1.);
  // One correction for the change in clearance along the ray.
  float span=clamp((p.y+ray.y*(clearance-rise*z*z))/halfSpan,-1.,1.);
  float soffit=clearance-rise*span*span;
  float crown=clamp((p.y+ray.y*9.)/70.,-1.,1.);
  float deck=9.38-1.38*crown*crown;
  float lo=min(-${railOffset}-ray.x*soffit,-${railOffset}-ray.x*deck);
  float hi=max( ${railOffset}-ray.x*soffit, ${railOffset}-ray.x*deck);
  lo=min(lo,-14.-ray.x*16.);
  hi=max(hi, 14.-ray.x*16.);
  float width=.42+fwidth(p.x)*.7;
  float lit=smoothstep(-width,width,max(lo-p.x,p.x-hi));
  float bank=max(abs(p.y+.1*p.x),abs(p.y+.1*p.x+8.*(ray.y+.1*ray.x)));
  return lit*(1.-smoothstep(53.,55.,bank));
}

// Project a reflected ray through the actual distance BEYOND the water.
// For a surface point q and the reflected eye e in clip space, a point
// on their line has z/w = (q.z - e.z * fraction) / q.w. This also holds
// when the mirror has a shifted principal point or an oblique near plane.
vec3 radiance(vec3 reflected, vec3 view, float distanceToEye, float unresolved) {
  vec4 q=project*vec4(pos,1.);
  vec2 uv=q.xy/q.w*.5+.5;
  vec4 eye=project*vec4(cameraPosition.x,2.*pos.y-cameraPosition.y,cameraPosition.z,1.);
  float z=2.*texture2D(reflectedDepth,uv).r-1.;
  float fraction=clamp((q.z-z*q.w)/eye.z,0.,1.);
  vec3 deviation=reflected-vec3(-view.x,view.y,-view.z);
  vec4 hit=q+(project*vec4(deviation,0.))*(distanceToEye*fraction);
  vec2 rippled=hit.xy/hit.w*.5+.5;
  vec2 edge=min(uv,1.-uv);
  vec2 coords=mix(uv,rippled,smoothstep(.0,.062,min(edge.x,edge.y)));
  // The projected footprint of unresolved wave slopes broadens with
  // reflected path length. Keep the waterline in focus.
  float radius=unresolved*fraction*mirrorFocal*.023;
  return textureLod(mirror,coords,log2(max(1.,radius))).rgb;
}

// Approximate a single slope distribution by a parabola on +/-sqrt(5) RMS.
// Integrate (1-t*t)(mu + k*t)(1-6*k*t) for the projected facet area
// and a first-order Fresnel attenuation, clipped at the local horizon.
vec4 slopeMass(vec4 cosine, float center, float mu, float k){
  vec4 t=clamp((cosine-center)/(2.*k),-1.,1.);
  vec4 t2=t*t;
  return mu*t*(1.-t2/3.)+k*(1.-6.*mu)*t2*(.5-.25*t2)
       -6.*k*k*t*t2*(1./3.-.2*t2);
}

// At grazing angles one depth from the mirror can see straight through
// the opening, even when many unresolved facets reflect the soffit.
// Integrate only that missed portion. Its radiance comes from the mirror.
vec3 spanReturn(vec3 light,vec3 view,float elevation,float lost){
  if(lost<.005 || view.y>.25) return light;
  vec2 heading=normalize(-view.xz);
  const mat2 frame=mat2(1.,${skew},${-drift},1.)/${1 + drift * skew};
  vec2 u=frame*pos.xz, v=frame*heading;
  // A more oblique chord cannot clear both faces before reaching a bank.
  if(abs(v.x)<.25) return light;
  vec2 path=(${railOffset}*sign(v.x)*vec2(1.,-1.)-u.x)/v.x;
  float front=path.y,back=path.x;
  if(front<=0.) return light;
  vec2 plane=(u.y+path*v.y)/halfSpan;
  // A near-abutment ray can hit the shore, the end drums or a boat.
  // Limit to the part of the reflected beam clear of the haunches.
  float across=max(abs(plane.x),abs(plane.y));
  if(across>=1.) return light;
  vec2 height=clearance-rise*plane*plane;
  // Vertical direction cosines enclosing the soffit from this point.
  // sqrt(5) * ~.67 for bilinear filtering and the three wave directions.
  vec2 angle=height*inversesqrt(height*height+path*path);
  float k=lost*1.5;
  vec4 m=slopeMass(vec4(angle,0.,1.),elevation,.5*(elevation+view.y),k);
  float weight=(m.y-m.x)/max(.0001,m.w-m.z);
  // Fade to the ordinary mirror where the resolved slope already points
  // at the arch or the through-view assumption becomes unreliable.
  weight*=smoothstep(-.5*lost,.9*lost,angle.x-elevation);
  weight*=(1.-smoothstep(.65,1.,across))*smoothstep(.0,8.,front);
  weight*=smoothstep(.005,.03,lost)*(1.-smoothstep(.15,.25,view.y));
  if(weight<.001) return light;
  vec2 mid=pos.xz+heading*.5*(front+back);
  float b=.5*(plane.x+plane.y);
  vec4 clip=project*vec4(mid.x,riverY+clearance-rise*b*b,mid.y,1.);
  if(clip.w<=0.) return light;
  vec2 uv=clip.xy/clip.w*.5+.5;
  vec2 edge=min(uv,1.-uv);
  weight*=smoothstep(.0,.06,min(edge.x,edge.y));
  return mix(light,textureLod(mirror,uv,1.).rgb,clamp(weight,0.,1.));
}

void main(){
  vec2 p=pos.xz;
  vec3 delta=cameraPosition-pos;
  float dist=length(delta);
  vec3 v=delta/dist;
  float coverage=length(fwidth(p));
  float lit=daylight(p);
  // Current toward Pont des Invalides. Small wind waves travel obliquely,
  // sheltered by the banks. Speeds in m/s are estimates for a calm day.
  vec2 river=vec2(-.995037,.099504);
  vec2 current=wave(p,river,vec2(69.,103.),.44);
  vec2 moving=p-river*clock*.44;
  vec2 wind=wave(moving,vec2(-.932,.3625),vec2(18.,30.),.73);
  vec2 capillary=wave(moving,vec2(-.56,-.8285),vec2(3.8,5.9),.28);
  float bank=1.-smoothstep(42.,56.,abs(p.y+.1*p.x));
  // Broad, drifting gusts make adjacent smooth and rough lanes.
  float gust=texture2D(slopes,(moving-vec2(-1.48,.54)*clock)/vec2(340.,220.)).r;
  // Wind shelter follows the bridge, independent of the projected sun shadow.
  float exposure=smoothstep(12.,39.,abs(p.x+5.));
  float shelter=(.4+.6*bank)*(.64+.36*exposure)*(.55+.84*gust);
  float unresolved=smoothstep(.017,.4,coverage);
  // Projected area favours wavelets facing the eye. Estimate lost slope
  // variance by the footprint relative to each wave texture's texel.
  // Characteristic widths in metres are 3.8, 18 and 69 divided by 128.
  // The six finite differences have squared weights summing to 12.
  // Uniform noise variance is 1/12, packed at .25 of full scale.
  float ripple=smoothstep(.02,.13,coverage);
  float chop=smoothstep(.10,.55,coverage);
  float swell=smoothstep(.4,1.8,coverage);
  vec3 sigma=.25*vec3(.148*ripple*shelter,.159*chop*shelter,.082*swell);
  float sigma2=dot(sigma,sigma);
  // Do not retain short-wave variance in both the explicit surface
  // normal and the unresolved Fresnel average.
  vec2 slope=.082*current*(1.-.42*swell)+shelter*(.159*wind*(1.-.6*chop)+.148*capillary*(1.-ripple));
  vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
  vec3 r=reflect(-v,n);
  // Air to water at n=1.333. Reduce grazing back faces where the next
  // crest hides their reflection.
  float cosI=clamp(dot(n,v),0.,1.);
  // Use the projected mean slope for Fresnel only. The mirror already
  // integrates unresolved directions via its reflection footprint.
  float meanCos=max(.0001,v.y);
  float facing=sqrt(cosI*cosI+sigma2);
  // Smith masking for the unresolved waves seen at a grazing angle.
  float mask=2.*meanCos/(meanCos+sqrt(meanCos*meanCos+sigma2));
  cosI=min(facing,1.);
  float cosT=sqrt(1.-.5625*(1.-cosI*cosI));
  vec2 i=vec2(cosI,.75*cosI), t=vec2(.75*cosT,cosT);
  vec2 amplitudes=(i-t)/(i+t);
  float f=.5*dot(amplitudes,amplitudes);
  f*=mask*smoothstep(-.075,.025,r.y);
  // Water in a window reflects the sky on its second bounce. The
  // planar map belongs to the main eye, never to the reflected eye.
  vec3 reflection;
  if(indirect) reflection=horizonLight(r);
  else {
    reflection=radiance(r,v,dist,unresolved);
    reflection=spanReturn(reflection,v,r.y,sqrt(sigma2));
  }
  // Cosine-weighted sky outside the bridge section. Under the deck
  // the soffit limits both sides. Outside, the nearer edge can be
  // eclipsed by the deck or gallery, as in daylight(). The residual
  // 4% estimates secondary return after the bank and haunch losses.
  float b=(p.y+${skew}*p.x)/${1 + skew * drift};
  float h=clearance-rise*min(1.,b*b/(halfSpan*halfSpan));
  float x=abs(p.x-(${drift})*b);
  vec2 edge=${railOffset}+vec2(1.,-1.)*x;
  float deck=9.38-1.38*min(1.,b*b/(70.*70.));
  edge.y=max(edge.y,h*max(edge.y/deck,(14.-x)/16.));
  float openSky=1.-.48*dot(edge,inversesqrt(edge*edge+h*h));
  // Backscatter from suspended sediment receives cool diffuse sky light
  // and warmer direct light. Ripple slopes modulate the incident flux.
  float incident=max(dot(n,solarDirection),.0);
  // Reserve part of the effective suspended-light term for diffuse
  // illumination. Full sky and sun retain the same flux and ripple motion.
  float sunFlux=mix(lit,openSky,.4)*incident*(1.-.76*cloudCover);
  vec3 body=vec3(.033,.081,.093)*openSky+vec3(.115,.181,.155)*sunFlux;
  body*=1.+.081*current.x;
  body*=.68+.32*bank;
  // The mirror was rendered with atmosphere from the virtual eye,
  // including the segment between here and the camera.
  vec3 water=mix(throughAir(body,pos-cameraPosition),reflection,f);
  // Spread unresolved capillary variance into the solar lobe, conserving
  // its integrated intensity as the footprint widens toward the horizon.
  vec3 error=r-solarDirection;
  float variance=.0006+.005*unresolved*shelter;
  float specular=exp(-dot(error,error)/variance)*.005/variance;
  water+=vec3(1.,.73,.415)*specular*lit*(1.-cloudCover);
  gl_FragColor=vec4(water,1.);
  #include <colorspace_fragment>
}`

export function riverSurface(scene: T.Scene, air: ReturnType<typeof airLight>) {
  const mirror = new T.WebGLRenderTarget(640, 384)
  mirror.texture.colorSpace = T.SRGBColorSpace
  mirror.texture.generateMipmaps = true
  mirror.texture.minFilter = T.LinearMipmapLinearFilter
  mirror.depthTexture = new T.DepthTexture(640, 384)
  const reflection = new T.PerspectiveCamera()
  const water = new T.Mesh(
    new T.PlaneGeometry(2 * waterPlane.halfLength, 2 * waterPlane.halfWidth),
    new T.ShaderMaterial({
      uniforms: {
        ...air.uniforms,
        clock: { value: 0 },
        indirect: { value: false },
        mirrorFocal: { value: 1 },
        mirror: { value: mirror.texture },
        reflectedDepth: { value: mirror.depthTexture },
        slopes: { value: slopeMap() },
        project: { value: new T.Matrix4() },
      },
      vertexShader: `varying vec3 pos;
        void main(){
          pos=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        }`,
      fragmentShader: surface,
    }),
  )
  // Draw opaque masonry first so the depth buffer rejects hidden river fragments.
  water.renderOrder = 1
  water.rotation.order = 'YXZ'
  water.rotation.x = -Math.PI / 2
  water.rotation.y = Math.atan(waterPlane.gradient)
  water.position.y = waterLevel
  scene.add(water)
  return { water, mirror, reflection }
}
