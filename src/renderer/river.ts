import { skew, drift, railOffset, waterPlane } from '../archive/surveys/bridgeSurvey'
import { halfSpan, crown, rise } from '../places/bridge/bridgeProfile'
import {
  betweenBanks,
  deckHidesBox,
  riverBehindBank,
  riverBehindDeck,
  riverPieces,
  waterLevel,
} from './riverCamera.ts'
import { mirrors, type Shiny } from './reflections.ts'
import * as T from 'three'
import { geometry, surveyed } from '../places/city/paris'
import { airGLSL, type airLight } from './air'
import { slopeRange, waveMap } from './riverWaves'

const surface = `
varying vec3 pos;
uniform float clock;
uniform sampler2D slopes;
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

// Where the mirror has what this water gives back, and how far beyond the water that stands, as a share of its whole
// way from the eye. One depth would switch between the bridge and the sky behind it and leave hard blocks where the two
// mingle, so it is the mean over the facets that share this dot.
struct Mirror { vec4 q, eye; vec2 uv; float fraction, inset, focal; };
Mirror riverMirror(int i,float sigma) {
  Mirror m;
  m.q=mirrorFrom(i,pos);
  m.eye=mirrorProject[i]*vec4(cameraPosition.x,2.*pos.y-cameraPosition.y,cameraPosition.z,1.);
  m.uv=m.q.xy/m.q.w*.5+.5;
  m.focal=mirrorHas[i].z;
  vec2 texel=1./(mirrorPart[i].zw*vec2(textureSize(mirrorDeep,0)));
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float reach=clamp(2.*sigma*m.focal,1.,22.);
  float sum=0.;
  for(int k=0;k < 4;k++) {
    float t=(float(k)+grain)/2.-1.;
    vec2 at=m.uv+texel*vec2(1.5*sin(float(k)*2.4+grain*6.283),t*reach);
    float z=mirrorDepth(i,at);
    sum+=clamp((m.q.z-z*m.q.w)/(m.eye.z-z*m.eye.w),0.,1.);
  }
  m.fraction=sum/4.;
  m.q-=m.eye*m.fraction;
  m.uv=m.q.xy/m.q.w*.5+.5;
  vec2 edge=min(m.uv,1.-m.uv);
  m.inset=smoothstep(.0,.062,min(edge.x,edge.y));
  return m;
}
vec2 landing(int i,Mirror m, vec3 reflected, vec3 view, float distanceToEye) {
  vec3 deviation=reflected-vec3(-view.x,view.y,-view.z);
  vec4 hit=m.q+(mirrorProject[i]*vec4(deviation,0.))*(distanceToEye*m.fraction);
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
  int own=mirrorOf(pos,vec3(0.,1.,0.));
  float has=own<0 ? 0. : mirrorHas[own].x;
  Mirror m;
  float blur=0.;
  if(own>=0) {
    m=riverMirror(own,sigma);
    // Across the line of sight the same tilt only turns the ray by its sine.
    vec3 up=reflect(-v,normalize(n+vec3(heading.x,0.,heading.y)*sigma*.95));
    vec3 level=reflect(-v,n);
    float spacing=length((landing(own,m,up,v,dist)-landing(own,m,level,v,dist))*mirrorPart[own].zw*vec2(textureSize(mirrorSheet,0)));
    float side=2.*sigma*max(v.y,.03)*m.fraction*m.focal;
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
    vec3 light=vec3(0.);
    if(has<1.) light=storedLight(pos,r);
    if(own>=0) light=mix(light,min(mirrorLight(own,landing(own,m,r,v,dist),blur),1.),has);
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
  const water = new T.Mesh(
    new T.PlaneGeometry(2 * waterPlane.halfLength, 2 * waterPlane.halfWidth),
    mirrors(
      new T.ShaderMaterial({
        uniforms: {
          ...air.uniforms,
          clock: { value: 0 },
          slopes: { value: waveMap() },
        },
        vertexShader: `varying vec3 pos;
        void main(){
          pos=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
        }`,
        fragmentShader: surface,
      }),
    ),
  )
  // Draw opaque masonry first so the depth buffer rejects hidden river fragments.
  water.renderOrder = 1
  water.rotation.order = 'YXZ'
  water.rotation.x = -Math.PI / 2
  water.rotation.y = Math.atan(waterPlane.gradient)
  water.position.y = waterLevel
  // Up and down stream the river follows its surveyed course.
  const upstream = () => {
    const course = surveyed()?.river
    if (!course) return
    const upper = new T.Mesh(geometry(course), water.material)
    upper.name = 'Upper Seine'
    upper.renderOrder = 1
    water.updateMatrix()
    upper.matrix
      .copy(water.matrix)
      .invert()
      .multiply(new T.Matrix4().makeTranslation(0, waterLevel, 0))
    upper.matrixAutoUpdate = false
    water.add(upper)
  }
  scene.add(water)
  return { water, upstream }
}

/** The river as one of the planes that mirror. Waves turn what it gives back aside, mostly up and down. */
export const riverShine = (): Shiny => ({
  normal: new T.Vector3(0, 1, 0),
  offset: waterLevel,
  pieces: riverPieces(),
  stepped: 0.05,
  sends: 0.02,
  astray: 0.16,
  // .55 times both sides of `sigma` at its least, which the capillaries leave on the calmest water.
  blurs: 0.008,
  between: betweenBanks,
  hidden: (eye, view) => riverBehindBank(eye, view) || riverBehindDeck(eye, true),
  hides: deckHidesBox,
})
