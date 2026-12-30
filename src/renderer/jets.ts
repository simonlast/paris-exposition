import * as T from 'three'
import { cell, heart, lasts, long, stray, tall } from './jetDots.ts'
import { jetPicture } from './jetPicture.ts'
import { waterUniforms } from './water.ts'

// Thin jets of fountains. Water leaves a pipe as a clear rod, wavers, and falls apart into
// drops that stay together as an arc. Where they land, crowns and beads leap up.
//
// Every jet is two ribbons along its arc, turned to the eye: its heart, and the drops that
// stray from it. Their water is one picture (jetPicture.ts) that slides along at the pace of
// the clock, so thousands of drops cost no more than the ribbon. The graphics card works out
// all of it from the time. Nothing is ever narrower than a pixel, and what was widened is as
// much fainter, so distant jets do not flicker.

export type Jet = {
  from: T.Vector3
  // Metres a second as the water leaves the pipe.
  push: T.Vector3
  // Height of the water or stone it falls on.
  floor: number
  // Half the width of the thread, in metres.
  bore: number
  // Under 1 for a pipe whose water holds together well: how fast it spreads, against others.
  tight?: number
  // Indoors: the light of the room against that of the open sky, in linear red, green and blue.
  room?: [number, number, number]
  // Called once, when somebody first sees it from nearer than `soon` metres: its basin.
  basin?: () => void
}
const all: Jet[] = []
export const addJet = (jet: Jet) => void all.push(jet)

/** Where water runs in the open, and how much of it against Lalique's fountain, for what one hears. */
export function runningWater() {
  const places: { x: number; y: number; z: number; flow: number }[] = []
  for (const { from, bore, room } of all) {
    if (room) continue
    let place = places.find((p) => Math.hypot(p.x - from.x, p.z - from.z) < 10)
    if (!place) places.push((place = { x: from.x, y: from.y, z: from.z, flow: 0 }))
    place.flow += bore * bore
  }
  const most = Math.max(...places.map((p) => p.flow))
  return places.map((p) => ({ ...p, flow: p.flow / most }))
}

const pull = 9.81
const flight = (rise: number, fall: number) => (rise + Math.sqrt(rise * rise + 2 * pull * fall)) / pull
// Splashes of one jet at a time. From farther than `near` metres fewer are drawn, and each
// counts for more.
const soon = 150
const splashes = 52,
  near = 16
// A thread that only drips splashes less than a jet of this bore.
const full = 0.005
const strength = ({ bore }: Jet) => Math.min(1, bore / full)
// Half the width to which drops spread each second: of the heart, and of those that stray. Drops
// grow with it, so a strong jet is made of several beside each other, not of a wider one.
const spread = ({ push, tight = 1 }: Jet) => tight * (0.034 + 0.016 * Math.min(3.4, push.length())),
  strays = ({ push, tight = 1 }: Jet) => tight * (0.07 + 0.045 * Math.min(3.4, push.length()))

// One drawing for all jets of a place that stand in the same light.
export function fairJets() {
  const places: Jet[][] = []
  for (const jet of all) {
    const near = places.find(
      ([first]) => first.from.distanceTo(jet.from) < 30 && first.room?.join() === jet.room?.join(),
    )
    if (near) near.push(jet)
    else places.push([jet])
  }
  return places.flatMap(jetMeshes)
}

// What both shapes share: how fast a jet leaves its pipe at this moment. The pressure is never
// quite even, and every pipe wavers in its own time.
const start = `
  uniform float picture,breeze;
  vec3 jetGo(vec3 push,float left,float own){
    vec3 sway=vec3(sin(left*3.9+own*1.7),0.,sin(left*3.1+own*4.1));
    return push*(1.+.01*sin(left*4.3+own*2.9)+.003*sin(left*9.+own))+sway*length(push)*.006;
  }
  vec3 jetDice(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yzz)*p.zyx);}\n`

let water: T.DataTexture | undefined
type Shared = Record<string, T.IUniform>
function material(name: string, shared: Shared, vertex: [string, string], paint: string) {
  const m = new T.MeshLambertMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  m.name = name
  m.customProgramCacheKey = () => name
  const jetWater = { value: (water ??= jetPicture()) }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { breeze: waterUniforms.breeze, jetWater })
    s.vertexShader =
      `varying vec4 vJet;varying vec3 vJetAt;varying vec4 vShown;
      ${start}${vertex[0]}` +
      s.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
        .replace('#include <begin_vertex>', vertex[1])
    s.fragmentShader =
      `uniform sampler2D jetWater;varying vec4 vJet;varying vec3 vJetAt;varying vec4 vShown;\n` +
      s.fragmentShader
        // Lit alike from every side.
        .replace(
          '#include <normal_fragment_maps>',
          'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);',
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          {
            // How much hides what is behind, the sun in it, and the light through it.
            vec3 wet;
            ${paint}
            // Water shows the sky and the ground upside down, so it is greyer than the sky and
            // brighter than a wall. Against the light it glows, and its drops flash.
            float against=0.;
            #if NUM_DIR_LIGHTS>0
              vec3 toSun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
              against=max(0.,dot(normalize(vJetAt-cameraPosition),toSun));
              against*=against;
            #endif
            float hides=max(wet.x,.002);
            diffuseColor.rgb=diffuse*vec3(.95,.98,1.)*(wet.z*(.85+.5*against)+wet.y*(2.+4.*against))/hides;
            diffuseColor.a*=min(1.,wet.x);
          }`,
        )
  }
  return m
}

export function jetMeshes(jets: Jet[]) {
  const height = { value: 900 }
  const box = new T.Box3()
  for (const j of jets) {
    const run = flight(j.push.y, j.from.y - j.floor),
      top = j.from.y + Math.max(0, j.push.y) ** 2 / (2 * pull) + 0.1
    box.expandByPoint(new T.Vector3(j.from.x, top, j.from.z))
    box.expandByPoint(new T.Vector3(j.from.x + j.push.x * run, j.floor - 0.1, j.from.z + j.push.z * run))
  }
  box.expandByScalar(0.8)
  const middle = box.getCenter(new T.Vector3()),
    eye = new T.Vector3()
  const finish = (g: T.BufferGeometry, m: T.MeshLambertMaterial, name: string, far?: () => void) => {
    m.color.setRGB(...(jets[0].room ?? [1, 1, 1]))
    g.boundingBox = box
    g.boundingSphere = box.getBoundingSphere(new T.Sphere())
    const mesh = new T.Mesh(g, m)
    mesh.name = name
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    // Only the eye sees them. In a pool's kept picture they would stand still.
    mesh.layers.set(3)
    const size = new T.Vector2()
    mesh.onBeforeRender = (renderer, _scene, camera) => {
      eye.setFromMatrixPosition(camera.matrixWorld)
      far?.()
      height.value = renderer.getRenderTarget()?.height ?? renderer.getDrawingBufferSize(size).y
      ;(m as T.Material & { uniformsNeedUpdate?: boolean }).uniformsNeedUpdate = true
    }
    return mesh
  }
  const { geometry, uniforms } = landings(jets)
  const most = Math.ceil(splashes * Math.max(...jets.map(strength)))
  let basins = [...new Set(jets.flatMap(({ basin }) => basin ?? []))]
  return [
    finish(ribbons(jets), ribbonMaterial({ picture: height }), 'Fountain jets'),
    finish(geometry, splashMaterial({ picture: height, ...uniforms }), 'Fountain splashes', () => {
      if (basins.length && eye.distanceTo(middle) < soon) {
        for (const stir of basins) stir()
        basins = []
      }
      const share = Math.min(1, Math.max(0.2, near / Math.max(1, eye.distanceTo(middle) - 6)))
      geometry.instanceCount = jets.length * Math.ceil(share * most)
      uniforms.weight.value = most / Math.ceil(share * most)
    }),
  ]
}

function ribbons(jets: Jet[]) {
  const from: number[] = [],
    push: number[] = [],
    run: number[] = [],
    index: number[] = []
  for (const layer of [1, 0])
    jets.forEach((jet, own) => {
      // Hardly a drop strays from a thread.
      if (layer && strength(jet) < 0.4) return
      const whole = flight(jet.push.y, Math.max(0.01, jet.from.y - jet.floor)),
        wide = (layer ? strays : spread)(jet),
        // A thread that falls straight down needs few.
        steps = Math.ceil(whole * (14 + 26 * Math.min(1, jet.push.length() / 0.8)))
      for (let i = 0; i <= steps; i++)
        for (const side of [-1, 1]) {
          const j = run.length / 4
          from.push(...jet.from)
          push.push(...jet.push)
          // The time in the air, the side and in it how fast it widens, the bore, and its name.
          run.push((i / steps) * whole, side * wide, jet.bore, own + 1000 * layer)
          if (i < steps && side < 0) index.push(j, j + 1, j + 3, j, j + 3, j + 2)
        }
    })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(from, 3))
  g.setAttribute('push', new T.Float32BufferAttribute(push, 3))
  g.setAttribute('run', new T.Float32BufferAttribute(run, 4))
  g.setIndex(index)
  return g
}
const ribbonMaterial = (shared: Shared) =>
  material(
    'fountain jets',
    shared,
    [
      'attribute vec3 push;attribute vec4 run;\n',
      `float age=run.x,left=breeze-age,astray=step(999.5,run.w),own=run.w-1000.*astray;
      vec3 go=jetGo(push,left,own);
      vec3 transformed=position+go*age;transformed.y-=${(pull / 2).toFixed(3)}*age*age;
      vec3 toEye=normalize(cameraPosition-transformed);
      vec3 goes=go-vec3(0.,${pull.toFixed(2)}*age-1e-4,0.),across=cross(goes,toEye);
      float turned=length(across)/length(goes);
      across=normalize(across+vec3(1e-5,0.,0.));
      // Which side of a ribbon is left must not change along the jet, or it folds into a zigzag.
      // Seen across, that follows from the way it goes. Seen from in front or behind, where it
      // turns past the eye, the plane it flies in says so. A steep jet falls back beside itself.
      vec3 square=normalize(vec3(-push.z,0.,push.x)+vec3(1e-5,0.,0.));
      bool ahead=abs(dot(normalize(cameraPosition-position),square))<.5;
      vec3 left_=push.y>.95*length(push)?cross(push,toEye):ahead?square:across;
      across*=dot(across,left_)<0.?-1.:1.;
      if(ahead){
        vec3 flat_=square-toEye*dot(square,toEye);
        flat_*=dot(flat_,left_)<0.?-1.:1.;
        across=normalize(mix(normalize(flat_),across,smoothstep(.55,.9,turned)));
      }
      float pixel=2.*max(.05,-(viewMatrix*vec4(transformed,1.)).z)/(projectionMatrix[1][1]*picture);
      float wide=run.z*1.3+abs(run.y)*max(0.,age-.1),half_=wide+pixel,side=sign(run.y);
      transformed+=across*side*half_;
      vJetAt=transformed;
      vJet=vec4(side*half_,wide,pixel,run.z);
      vShown=vec4(age,left/${lasts.toFixed(2)}+own*.37+astray*.51,astray,smoothstep(.05,.35,turned));`,
    ],
    `float age=vShown.x,x=vJet.x,wide=vJet.y,pixel=vJet.z;
    float v=x/wide,inside=smoothstep(1.,.94,abs(v));
    float row=mix(${(heart / 2 / tall).toFixed(5)}+v*${(heart / 2 / tall).toFixed(5)},${((heart + stray / 2) / tall).toFixed(5)}+v*${(stray / 2 / tall).toFixed(5)},vShown.z);
    wet=texture2D(jetWater,vec2(vShown.y,row)).xyz*inside*min(1.,.3+.7*vJet.w/${full.toFixed(4)});
    // The rod of clear water before it breaks. It thins as it falls faster and swells into
    // beads. Light runs along it in threads.
    vec3 ripple=texture2D(jetWater,vec2(vShown.y*.5+.3,row*.2+.15)).xyz;
    float bore=vJet.w*(1.-.3*smoothstep(0.,.4,age))*(1.+.35*sin(vShown.y*260.)*smoothstep(.05,.3,age));
    float body=clamp((bore-abs(x))/pixel+.5,0.,1.)*min(1.,2.*bore/pixel);
    float q=clamp(abs(x)/max(bore,pixel),0.,1.),fine=smoothstep(1.5,.4,pixel/vJet.w);
    float line=mix(.42,.2+.7*exp(-14.*(q-.3)*(q-.3)),fine);
    vec3 rod=vec3(mix(.75,.5+.45*q*q,fine),.35*smoothstep(.3,.9,ripple.x)*(1.-q),line)*body;
    rod.z*=rod.x;rod.y*=rod.x;
    // The heart is whole at first and torn later. Nothing strays before that.
    float torn=smoothstep(.12,.42,age+.08*sin(vShown.y*31.));
    wet=mix(rod*(1.-vShown.z),wet,torn)*vShown.w;`,
  )

function landings(jets: Jet[]) {
  const rows: number[] = []
  jets.forEach((jet, own) =>
    rows.push(...jet.from, jet.floor, ...jet.push, own * 2 + 0.99 * strength(jet)),
  )
  // Where each jet starts, how fast, its name and how hard it splashes: two dots a jet.
  const table = new T.DataTexture(new Float32Array(rows), 2, jets.length, T.RGBAFormat, T.FloatType)
  table.needsUpdate = true
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3),
  )
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.instanceCount = jets.length * splashes
  return { geometry, uniforms: { jets: { value: table }, weight: { value: 1 } } }
}
const splashMaterial = (shared: Shared) =>
  material(
    'fountain splashes',
    shared,
    [
      'uniform highp sampler2D jets;uniform float weight;\n',
      `const float g=${pull.toFixed(2)};
      int many=textureSize(jets,0).y,row=gl_InstanceID%many;
      vec4 jetFrom=texelFetch(jets,ivec2(0,row),0),jetPush=texelFetch(jets,ivec2(1,row),0);
      float one=float(gl_InstanceID/many),own=floor(jetPush.w*.5),hard=(jetPush.w-2.*own)/.99,drop=jetFrom.y-jetFrom.w;
      // One in two is a crown, the others are beads. Each lives, ends and starts elsewhere.
            // How hard it lands. Drops that fell from a house's height throw up as much again as a
      // hand is long, and a mist that hangs over the place.
      vec3 rough=jetPush.xyz;
      float lands=(rough.y+sqrt(rough.y*rough.y+2.*g*drop))/g;
      float force=hard*smoothstep(8.,15.,length(vec3(rough.xz,rough.y-g*lands)));
      // Where it lands hard one in four is a crown, and larger. The rest is spray.
      float crown=1.-step(.5,mod(one,force>.3?4.:2.));
      float mist=step(one,.5)*step(.25,force)*step(.5,mod(own,2.));
      float life=mix(mix(.42,.75,force),mix(.17,.26,force),crown);
      if(mist>.5){life=1.5;crown=1.;}
      float turn=breeze/life+fract(one*.618034+own*.37),s=fract(turn);
      vec3 dice=jetDice(vec3(one,own*7.,mod(floor(turn),977.))),more=jetDice(dice*91.+vec3(one,own,5.));
      life*=.75+.25*more.z;
      vec3 go=jetGo(jetPush.xyz,breeze,own);
      lands=(go.y+sqrt(go.y*go.y+2.*g*drop))/g;
      float astray=6.283*dice.x,far=(.34*sqrt(dice.y)+.5*pow(dice.y,6.))*(1.+.9*force)*(.034+.016*min(3.4,length(go)))*lands*2.;
      vec3 transformed=jetFrom.xyz+go*lands+vec3(cos(astray),0.,sin(astray))*far;
      transformed.y=jetFrom.w;
      float pixel=2.*max(.05,-(viewMatrix*vec4(transformed,1.)).z)/(projectionMatrix[1][1]*picture);
      vec3 toEye=normalize(cameraPosition-transformed),across=normalize(vec3(toEye.z,0.,-toEye.x)+vec3(1e-5,0.,0.));
      float here=weight;
      if(mist>.5){
        float wide=(.2+.38*s)*(.7+.6*more.x);
        transformed+=vec3(cos(turn),0.,sin(turn*1.3))*.3*s+across*position.x*wide;
        transformed+=normalize(cross(across,toEye)+vec3(0.,1e-4,0.))*(position.y-.35)*wide*1.5;
        transformed.y+=.12+.35*s;
        vShown=vec4(position.x,position.y*2.-1.,dice.z,more.z);
        here=.36*force*smoothstep(0.,.25,s)*smoothstep(1.,.35,s);
      }else if(crown>.5){
        float wide=(.02+.05*more.y*more.y)*(.7+.5*s)*(.35+.65*hard)*(1.+2.2*force),high=wide*(2.+.5*force)*(.75+.5*more.x);
        // From above a crown is lower than it is wide.
        vec3 up=normalize(cross(toEye,across)*-1.);up=normalize(mix(up,vec3(0.,1.,0.),.7));
        transformed+=across*position.x*wide+up*position.y*high-up*.05*high;
        float age=min(3.,floor(s*4.)),kind=floor(more.z*7.99);
        vec2 at=vec2(mod(kind,4.)*4.+age,floor(kind/4.));
        vec2 in_=vec2(position.x*.5*(dice.z<.5?-1.:1.)*.96+.5,position.y*.96+.02);
        vShown=vec4((at.x+in_.x)*${(cell / long).toFixed(5)},${((heart + stray) / tall).toFixed(5)}+(at.y+in_.y)*${(cell / tall).toFixed(5)},1.+force,mix(1.,mix(.25,1.5,more.y),force));
        here*=smoothstep(1.,.75,s)*smoothstep(0.,.08,s);
      }else{
        // A bead that leaps up beside it and falls back.
        float hop=s*mix(.42,.75,force);
        vec3 speed=vec3(cos(astray*3.),0.,sin(astray*3.))*(.1+.55*more.y)*(1.+1.2*force);
        speed.y=(.5+1.3*more.x*mix(more.x,1.,.5*force))*(1.+1.1*force);speed*=.5+.5*hard;
        here*=step(hop*g,2.*speed.y);
        transformed+=speed*hop;transformed.y-=.5*g*hop*hop;speed.y-=g*hop;
        float size=mix(.0016+.0028*dice.y*dice.y,.0011+.0042*pow(dice.z,5.),force),reach=size+mix(.006,.011,force)*length(speed);
        vec3 up=normalize(cross(cross(toEye,speed)+vec3(1e-5,0.,0.),toEye));
        float wide=max(size,.65*pixel),long_=max(reach,.65*pixel);
        here*=min(1.,size/wide)*min(1.,reach/long_);
        transformed+=normalize(cross(up,toEye))*position.x*wide*1.3+up*(position.y*2.-1.)*long_*1.2;
        vShown=vec4(position.x,position.y*2.-1.,.5*step(.55,more.z),1.);
      }
      // Hard falls tear their crowns to spray, so more of what stands behind shows.
      here*=(.3+.7*hard)*mix(1.,mix(1.5,.62,min(1.,crown)),mist>.5?0.:force);
      if(here<=0.) transformed=jetFrom.xyz;
      vJetAt=transformed;
      vJet=vec4(here,crown+mist,more.xy);`,
    ],
    `if(vJet.y>1.5){
      // Mist: crowns seen so far out of focus that only their clouds are left.
      float soft=textureLod(jetWater,vec2(vShown.x*.03+vShown.z,.87+vShown.y*.05),4.).x
        +textureLod(jetWater,vec2(vShown.x*.06+vShown.w,.87-vShown.y*.1),3.).x;
      float puff=smoothstep(1.,0.,length(vShown.xy))*vJet.x*(.35+1.4*soft);
      wet=vec3(puff,0.,.8*puff);
    }else if(vJet.y>.5) {
      // Spray melts together, a crown on calm water stands clear.
      // Its place in the picture ends softly, or a square shows where the melting takes from outside.
      vec2 in_=fract(vec2(vShown.x*${(long / cell).toFixed(3)},(vShown.y-${((heart + stray) / tall).toFixed(5)})*${(tall / cell).toFixed(3)}));
      vec2 edge=smoothstep(vec2(0.),vec2(.16,.1),min(in_,1.-in_));
      wet=texture(jetWater,vShown.xy,.9*(vShown.z-1.)).xyz*min(1.,vJet.x)*mix(1.,edge.x*edge.y,min(1.,vShown.z-1.));
      wet.z*=(.7+.3*vShown.z)*vShown.w;
    }
    else{
      float round_=length(vShown.xy);
      float body=smoothstep(1.,.5,round_)*min(1.,vJet.x);
      vec2 spot=vShown.xy-vec2(-.25,.3);
      wet=vec3(.62,(.15+vShown.z)*exp(-9.*dot(spot,spot)),.35+.5*smoothstep(-.6,.9,vShown.y))*body;
      wet.z*=.8;
    }`,
  )
