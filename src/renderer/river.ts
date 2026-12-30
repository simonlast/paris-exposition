import { skew, drift, railOffset, waterPlane } from '../archive/surveys/bridgeSurvey'
import { halfSpan, crown, rise } from '../places/bridge/bridgeProfile'
import { waterLevel } from './riverCamera'
import * as T from 'three'
import { geometry, surveyed } from '../places/city/paris'
import { dotGrain, grainGLSL } from './grain.ts'
import { stirring, tellImages } from './images.ts'
import { viewTarget } from './viewTarget.ts'
import { airGLSL, type airLight } from './air'
import { slopeRange, waveMap } from './riverWaves'

const surface = `
${grainGLSL}
varying vec3 pos;
uniform float clock, mirrorFocal;
uniform bool indirect;
uniform sampler2D mirror, reflectedDepth, slopes;
uniform mat4 project;
${airGLSL}

// Unit-variance slopes of one copy of the sea travelling along an axis.
vec2 wave(vec2 p, vec2 axis, float size, float speed) {
  mat2 basis=mat2(axis,vec2(-axis.y,axis.x));
  vec2 uv=(p*basis-vec2(clock*speed,0.))/size;
  return basis*((texture2D(slopes,uv).rg*2.-1.)*${slopeRange.toFixed(1)});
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
  // The shops stand on the deck, and their skyline is what the low sun draws
  // on the water: bays, tall shafts every 10.4 m and three arched gateways.
  float s=abs(p.y+ray.y*15.+1.5);
  float shaft=abs(mod(s-9.65+5.2,10.4)-5.2);
  float gate=min(s,abs(s-47.));
  float top=13.9+.8*smoothstep(1.,5.2,shaft)+2.6*smoothstep(1.35,.85,shaft)*step(7.,gate)
    +2.3*sqrt(max(0.,1.-gate*gate/42.));
  top=mix(8.6,top,smoothstep(65.,64.,s));
  lo=min(lo,-14.-ray.x*top);
  hi=max(hi, 14.-ray.x*top);
  float width=.42+fwidth(p.x)*.7;
  float lit=smoothstep(-width,width,max(lo-p.x,p.x-hi));
  // The right bank stands 17.5 m farther back beyond the low platform.
  float set=17.5*step(142.,p.x), q=p.y+.1*p.x, far=q+8.*(ray.y+.1*ray.x);
  float bank=max(max(q,-q-set),max(far,-far-set));
  // The straight banks turn away past the Alma and the Concorde.
  float straight=smoothstep(1000.,960.,-p.x)*smoothstep(400.,360.,p.x);
  return lit*(1.-straight*smoothstep(53.,55.,bank));
}

// Project a reflected ray through the actual distance BEYOND the water.
// For a surface point q and the reflected eye e in clip space, a point
// on their line has z/w = (q.z - e.z * fraction) / q.w. This also holds
// when the mirror has a shifted principal point or an oblique near plane.
struct Mirror { vec4 q; vec2 uv; float fraction, inset; };
Mirror mirrorAt(float sigma) {
  Mirror m;
  m.q=project*vec4(pos,1.);
  // Where the reflected eye stands in the picture of the one that drew the mirror, which may be
  // some metres off. There what this water mirrors stands elsewhere, the more so the nearer it is.
  // So its distance says where to look, and what is found there says it again, better. For the
  // very eye that drew the mirror all this comes to nothing.
  vec4 eye=project*vec4(cameraPosition.x,2.*pos.y-cameraPosition.y,cameraPosition.z,1.);
  m.uv=m.q.xy/m.q.w*.5+.5;
  for(int i=0;i < 2;i++) {
    float z=2.*textureLod(reflectedDepth,clamp(m.uv,0.,1.),0.).r-1.;
    vec4 there=m.q-eye*clamp((m.q.z-z*m.q.w)/(eye.z-z*eye.w),0.,1.);
    m.uv=there.xy/there.w*.5+.5;
  }
  // Average the reflected distance over the facets that share this pixel.
  // A single depth would switch between the bridge and the sky behind it,
  // leaving hard blocks where the two reflections mingle.
  vec2 texel=1./vec2(textureSize(reflectedDepth,0));
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float reach=clamp(2.*sigma*mirrorFocal,1.,22.);
  float sum=0.;
  for(int i=0;i < 4;i++) {
    float t=(float(i)+grain)/2.-1.;
    vec2 at=m.uv+texel*vec2(1.5*sin(float(i)*2.4+grain*6.283),t*reach);
    float z=2.*textureLod(reflectedDepth,clamp(at,0.,1.),0.).r-1.;
    sum+=clamp((m.q.z-z*m.q.w)/(eye.z-z*eye.w),0.,1.);
  }
  m.fraction=sum/4.;
  m.q-=eye*m.fraction;
  m.uv=m.q.xy/m.q.w*.5+.5;
  vec2 edge=min(m.uv,1.-m.uv);
  m.inset=smoothstep(.0,.062,min(edge.x,edge.y));
  return m;
}
vec2 landing(Mirror m, vec3 reflected, vec3 view, float distanceToEye) {
  vec3 deviation=reflected-vec3(-view.x,view.y,-view.z);
  vec4 hit=m.q+(project*vec4(deviation,0.))*(distanceToEye*m.fraction);
  return mix(m.uv,hit.xy/max(.001,hit.w)*.5+.5,m.inset);
}

// Air to water at n=1.333, unpolarised.
float fresnel(float c) {
  float t=sqrt(1.-.5625*(1.-c*c));
  vec2 i=vec2(c,.75*c), o=vec2(.75*t,t);
  vec2 r=(i-o)/(i+o);
  return .5*dot(r,r);
}

void main(){
  vec2 p=pos.xz;
  vec3 delta=cameraPosition-pos;
  float dist=length(delta);
  vec3 v=delta/dist;
  float coverage=length(fwidth(p));
  float lit=daylight(p);
  // Current toward Pont des Invalides at an estimated .44 m/s. A light west
  // wind raises short waves against it, travelling at their deep-water phase
  // speed and crossing at a few angles so no pattern slides as one sheet.
  vec2 river=vec2(-.995037,.099504);
  vec2 moving=p-river*clock*.44;
  float bank=1.-smoothstep(38.,56.,abs(p.y+.1*p.x));
  // Gusts leave long smooth lanes between patches of darker, rougher water.
  vec2 lane=vec2(dot(p,river),dot(p,vec2(-river.y,river.x)));
  float gust=texture2D(slopes,(lane-vec2(-1.1,.05)*clock)/vec2(2300.,610.)).r
            +texture2D(slopes,(lane.yx+vec2(.03,-.7)*clock)/vec2(380.,1270.)).g-1.;
  gust=smoothstep(-.24,.26,gust);
  // Wind shelter follows the bridge, independent of the projected sun shadow.
  float exposure=smoothstep(12.,39.,abs(p.x+5.));
  float shelter=(.45+.55*bank)*(.66+.34*exposure)*mix(.42,1.22,gust);
  vec3 strength=vec3(.030,.052,.058)*vec3(.55+.45*shelter,shelter,shelter);
  // The slopes each scale loses to filtering return below as roughness.
  // Typical wavelengths are a sixteenth of the tile.
  vec3 lost=smoothstep(vec3(.12),vec3(.95),coverage*16./vec3(83.,21.7,4.9));
  vec2 swell=wave(moving,vec2(.9285,-.3714),83.,2.6)+wave(moving,vec2(.6139,.7894),61.,2.2);
  // The short waves ride and bunch on the longer ones.
  vec2 riding=moving-swell*.21;
  vec2 chop=wave(riding,vec2(.8021,-.5972),21.7,1.33)+wave(riding,vec2(.9756,.2195),14.3,1.08);
  riding-=chop*.034;
  vec2 ripple=wave(riding,vec2(.4472,-.8944),4.9,.63)+wave(riding,vec2(.8944,.4472),3.1,.51);
  vec2 slope=.7071*(strength.x*swell+strength.y*chop+strength.z*ripple);
  // Per-axis variance of everything finer than the pixel, with a floor for
  // capillaries below the last tile.
  float sigma2=.5*dot(strength*strength,lost*(2.-lost))+.00006+.0007*shelter*shelter*lost.z;
  float sigma=sqrt(sigma2);
  vec3 n=normalize(vec3(-slope.x,1.,-slope.y));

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
  // Light scattered back by silt and algae. The A73764X and A73765X plates
  // give a grey, slightly olive river with no blue of its own.
  float incident=max(dot(n,solarDirection),.0);
  float sunFlux=mix(lit,openSky,.48)*incident*(1.-.76*cloudCover);
  vec3 body=vec3(.080,.086,.069)*openSky+vec3(.137,.127,.085)*sunFlux;
  // Silt gathers in threads along the current.
  float silt=texture2D(slopes,(lane-vec2(.44*clock,0.))/vec2(970.,137.)).g-.5;
  body*=(.70+.30*bank)*(1.+.55*silt);
  // The mirror was rendered with atmosphere from the virtual eye,
  // including the segment between here and the camera.
  body=throughAir(body,pos-cameraPosition);

  // Integrate the unresolved facets along the line of sight. A tilt moves a
  // grazing reflection mostly up and down, which draws the long upright
  // streaks of a river. Each facet has its own Fresnel term and area.
  vec2 heading=normalize(v.xz+vec2(1e-5));
  vec3 water=vec3(0.);
  float total=0.;
  Mirror m;
  float blur=0.;
  if(!indirect) {
    m=mirrorAt(sigma);
    // Across the line of sight the same tilt only turns the ray by its sine.
    float px=float(textureSize(mirror,0).y);
    vec3 up=reflect(-v,normalize(n+vec3(heading.x,0.,heading.y)*sigma*.95));
    vec3 level=reflect(-v,n);
    float spacing=length((landing(m,up,v,dist)-landing(m,level,v,dist))*vec2(textureSize(mirror,0)));
    float side=2.*sigma*max(v.y,.03)*m.fraction*mirrorFocal;
    blur=log2(max(1.,max(side,min(spacing*.55,side*3.+2.))));
  }
  #pragma unroll_loop_start
  for ( int i = 0; i < 5; i ++ ) {
  {
    float t=(float(UNROLLED_LOOP_INDEX)-2.)*.95;
    vec3 facet=normalize(n+vec3(heading.x,0.,heading.y)*sigma*t);
    float c=dot(facet,v);
    // Facets turned away are hidden by the next crest.
    float w=exp(-.5*t*t)*max(0.,c)/facet.y;
    vec3 r=reflect(-v,facet);
    float f=fresnel(clamp(c,0.,1.));
    // A ray sent downward meets the water again before it can leave.
    float again=smoothstep(-.06,.02,r.y);
    f*=mix(.35,1.,again);
    r.y=abs(r.y);
    vec3 light;
    if(indirect) light=horizonLight(r);
    else light=min(textureLod(mirror,landing(m,r,v,dist),blur).rgb,1.);
    water+=w*mix(body,light,f);
    total+=w;
  }
  }
  #pragma unroll_loop_end
  water/=max(total,.0001);

  // Sun glitter from the slope distribution of the same facets. The floor
  // covers the solar disk and the finest capillaries.
  vec3 halfway=normalize(v+solarDirection);
  vec2 miss=-halfway.xz/max(halfway.y,.05)-slope;
  float spread=sigma2+.00013;
  float density=exp(-.5*dot(miss,miss)/spread)/(6.2832*spread);
  float up2=halfway.y*halfway.y;
  float masking=2./(v.y+sqrt(v.y*v.y+sigma2));
  float glitter=fresnel(dot(halfway,v))*density*masking/(8.*up2*up2);
  float spark=min(1.9*glitter,16.);
  // Each spark is a small image of the sun and burns out towards white.
  water+=mix(vec3(1.,.72,.41),vec3(1.,.90,.74),smoothstep(2.,12.,spark))*spark*lit*(1.-cloudCover);
  gl_FragColor=vec4(water,1.);
  #include <colorspace_fragment>
}`

export function riverSurface(scene: T.Scene, air: ReturnType<typeof airLight>) {
  // One that shows, and one that is being drawn for the way ahead.
  const pictures = [0, 1].map(() => {
    const target = new T.WebGLRenderTarget(640, 384, viewTarget)
    target.texture.generateMipmaps = true
    target.texture.minFilter = T.LinearMipmapLinearFilter
    target.depthTexture = new T.DepthTexture(640, 384)
    return { target, eye: new T.PerspectiveCamera(), part: { x: 0, y: 0, w: 1, h: 1 } }
  })
  const [{ target: mirror }] = pictures
  const water = new T.Mesh(
    new T.PlaneGeometry(2 * waterPlane.halfLength, 2 * waterPlane.halfWidth),
    new T.ShaderMaterial({
      uniforms: {
        ...air.uniforms,
        dotGrain,
        clock: { value: 0 },
        indirect: { value: false },
        mirrorFocal: { value: 1 },
        mirror: { value: mirror.texture },
        reflectedDepth: { value: mirror.depthTexture },
        slopes: { value: waveMap() },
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
  water.updateMatrix()
  tellImages(water.geometry, water.matrix, stirring)
  // Up and down stream the river follows its surveyed course.
  const upstream = () => {
    const course = surveyed()?.river
    if (!course) return
    const upper = new T.Mesh(geometry(course), water.material)
    upper.name = 'Upper Seine'
    upper.renderOrder = 1
    upper.matrix
      .copy(water.matrix)
      .invert()
      .multiply(new T.Matrix4().makeTranslation(0, waterLevel, 0))
    upper.matrixAutoUpdate = false
    water.add(upper)
    tellImages(upper.geometry, new T.Matrix4().makeTranslation(0, waterLevel, 0), stirring)
  }
  scene.add(water)
  return { water, pictures, upstream }
}
