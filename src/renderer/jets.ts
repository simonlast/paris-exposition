import * as T from 'three'
import { waterUniforms } from './water.ts'

// Thin jets of fountains. Water leaves a pipe as a clear thread, wavers, and falls apart into
// drops. Every drop is a small shape of its own that flies, lands where and when it must, and
// leaps up again as a bead or a short crown. The graphics card works out all of it from the
// time, so nothing is done on the page while they run. Nothing is ever narrower than a pixel,
// and what was widened is as much fainter, so distant jets do not flicker.

export type Jet = {
  from: T.Vector3
  // Metres a second as the water leaves the pipe.
  push: T.Vector3
  // Height of the water or stone it falls on.
  floor: number
  // Half the width of the thread, in metres.
  bore: number
  // Photographs taken while it was turned off.
  off?: string[]
}
const all: Jet[] = []
export const addJet = (jet: Jet) => void all.push(jet)

const pull = 9.81
const flight = (rise: number, fall: number) => (rise + Math.sqrt(rise * rise + 2 * pull * fall)) / pull
// Drops of one jet that are in the air at a time. A tall one has a few times as many. From
// farther than `near` metres fewer are drawn, and each counts for more.
const drops = 400,
  tallShare = 3,
  near = 16

// One drawing for all jets that run at the same times.
export function fairJets() {
  const kinds = new Set(all.map(({ off = [] }) => off.join()))
  const groups = [...kinds].map((kind) => {
    const jets = all.filter(({ off = [] }) => off.join() === kind)
    return { meshes: jetMeshes(jets), off: jets[0].off }
  })
  return {
    meshes: groups.flatMap(({ meshes }) => meshes),
    show(photograph?: string) {
      for (const { meshes, off } of groups)
        for (const mesh of meshes) mesh.visible = !photograph || !off?.includes(photograph)
    },
  }
}

// What both shapes share: how fast a jet leaves its pipe at this moment. The pressure is never
// quite even, and every pipe wavers in its own time.
const start = `
  uniform float picture,breeze;
  vec3 jetGo(vec3 push,float left,float own){
    vec3 sway=vec3(sin(left*5.1+own*1.7),0.,sin(left*4.3+own*4.1))
      +.5*vec3(sin(left*12.7+own),0.,sin(left*11.3+own*3.));
    return push*(1.+.012*sin(left*7.3+own*2.9)+.008*sin(left*17.+own))+sway*length(push)*.009;
  }
  vec3 jetDice(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yzz)*p.zyx);}\n`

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
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { breeze: waterUniforms.breeze })
    s.vertexShader =
      `varying vec4 vJet;varying vec3 vJetAt;varying vec2 vShown;
      ${start}${vertex[0]}` +
      s.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
        .replace('#include <begin_vertex>', vertex[1])
    s.fragmentShader =
      `varying vec4 vJet;varying vec3 vJetAt;varying vec2 vShown;\n` +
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
            vec2 vShine=vShown;
            ${paint}
            // Water shows the sky and the ground upside down, so it is greyer than the sky and
            // brighter than a wall. Now and then a drop catches the sun, most against the light.
            float against=0.;
            #if NUM_DIR_LIGHTS>0
              vec3 toSun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
              against=max(0.,dot(normalize(vJetAt-cameraPosition),toSun));
            #endif
            diffuseColor.rgb=vec3(.93,.98,1.)*(vShine.x+vShine.y*(.6+1.6*against*against));
          }`,
        )
  }
  return m
}

export function jetMeshes(jets: Jet[]) {
  const tall = { value: 900 }
  const { geometry, uniforms, count } = rain(jets)
  const box = new T.Box3()
  for (const j of jets) {
    const long = flight(j.push.y, j.from.y - j.floor),
      top = j.from.y + Math.max(0, j.push.y) ** 2 / (2 * pull) + 0.1
    box.expandByPoint(new T.Vector3(j.from.x, top, j.from.z))
    box.expandByPoint(
      new T.Vector3(j.from.x + j.push.x * long, j.floor - 0.1, j.from.z + j.push.z * long),
    )
  }
  box.expandByScalar(0.8)
  const middle = box.getCenter(new T.Vector3()),
    eye = new T.Vector3()
  const finish = (g: T.BufferGeometry, m: T.Material, name: string, far?: () => void) => {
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
      tall.value = renderer.getRenderTarget()?.height ?? renderer.getDrawingBufferSize(size).y
      ;(m as T.Material & { uniformsNeedUpdate?: boolean }).uniformsNeedUpdate = true
    }
    return mesh
  }
  return [
    finish(threads(jets), threadMaterial({ picture: tall }), 'Fountain jets'),
    finish(geometry, rainMaterial({ picture: tall, ...uniforms }), 'Fountain drops', () => {
      const share = Math.min(1, Math.max(0.12, near / Math.max(1, eye.distanceTo(middle) - 6)))
      geometry.instanceCount = count * Math.ceil(share * drops)
      uniforms.weight.value = drops / Math.ceil(share * drops)
    }),
  ]
}

// The clear thread at the mouth of each pipe, a ribbon turned to the eye.
const clear = 0.5
function threads(jets: Jet[]) {
  const from: number[] = [],
    push: number[] = [],
    run: number[] = [],
    index: number[] = [],
    steps = 12
  jets.forEach((jet, own) => {
    const long = Math.min(clear, flight(jet.push.y, Math.max(0.01, jet.from.y - jet.floor)))
    for (let i = 0; i <= steps; i++)
      for (const side of [-1, 1]) {
        const j = run.length / 4
        from.push(...jet.from)
        push.push(...jet.push)
        run.push((i / steps) * long, side, jet.bore, own)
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
const threadMaterial = (shared: Shared) =>
  material(
    'fountain jets',
    shared,
    [
      'attribute vec3 push;attribute vec4 run;\n',
      `float age=run.x,left=breeze-age;
      vec3 go=jetGo(push,left,run.w);
      vec3 transformed=position+go*age;transformed.y-=${(pull / 2).toFixed(3)}*age*age;
      vec3 way=normalize(go-vec3(0.,${pull.toFixed(2)}*age-1e-4,0.));
      vec3 across=normalize(cross(way,normalize(cameraPosition-transformed))+vec3(1e-5,0.,0.));
      float pixel=2.*max(.05,-(viewMatrix*vec4(transformed,1.)).z)/(projectionMatrix[1][1]*picture);
      float half_=run.z*1.5+pixel;
      transformed+=across*run.y*half_;
      vJetAt=transformed;
      vJet=vec4(run.y*half_,run.z,left*61.+run.w*3.,pixel);
      vShown=vec2(age,left*23.+run.w*7.);`,
    ],
    `float age=vShown.x,x=vJet.x,pixel=vJet.w;
    // It thins as it falls faster, and swells into beads before it breaks.
    float bore=vJet.y*(1.-.35*smoothstep(0.,.4,age))*(1.+.45*sin(vJet.z)*smoothstep(.05,.35,age));
    float body=clamp((bore-abs(x))/pixel+.5,0.,1.)*min(1.,2.*bore/pixel);
    // A clear rod: a bright line along its middle and darker sides.
    float q=clamp(abs(x)/max(bore,pixel),0.,1.),fine=smoothstep(1.5,.4,pixel/vJet.y);
    float line=mix(.4,.16+.6*exp(-14.*(q-.25)*(q-.25)),fine);
    vShine=vec2(line,.55*pow(.5+.5*sin(vShine.y),6.)*(1.-q));
    diffuseColor.a*=body*mix(.7,.45+.4*q*q+.3*line,fine)*(1.-smoothstep(.22,${clear.toFixed(2)},age));`,
  )

function rain(jets: Jet[]) {
  const rows: number[] = []
  jets.forEach((jet, own) => {
    const share = jet.push.y > 4 ? tallShare : 1
    for (let k = 0; k < share; k++) rows.push(...jet.from, jet.floor, ...jet.push, own + k * 0.37)
  })
  const count = rows.length / 8
  // Where each jet starts and how fast: two dots a jet.
  const table = new T.DataTexture(new Float32Array(rows), 2, count, T.RGBAFormat, T.FloatType)
  table.needsUpdate = true
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  )
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.instanceCount = count * drops
  return { geometry, count, uniforms: { jets: { value: table }, weight: { value: 1 } } }
}
const rainMaterial = (shared: Shared) =>
  material(
    'fountain drops',
    shared,
    [
      'uniform highp sampler2D jets;uniform float weight;\n',
      `const float g=${pull.toFixed(2)};
      int many=textureSize(jets,0).y,row=gl_InstanceID%many;
      vec4 jetFrom=texelFetch(jets,ivec2(0,row),0),jetPush=texelFetch(jets,ivec2(1,row),0);
      float one=float(gl_InstanceID/many),own=jetPush.w,rest=.34;
      float drop=jetFrom.y-jetFrom.w;
      // Each drop flies, splashes and starts again. Its dice are thrown anew every time.
      float trip=(jetPush.y+sqrt(jetPush.y*jetPush.y+2.*g*drop))/g+rest;
      float turn=breeze/trip+fract(one*.618034+own*.37);
      float age=fract(turn)*trip,left=breeze-age;
      vec3 dice=jetDice(vec3(one,own*7.,mod(floor(turn),977.))),more=jetDice(dice*91.+vec3(one,own,5.));
      vec3 go=jetGo(jetPush.xyz,left,own);
      float lands=(go.y+sqrt(go.y*go.y+2.*g*drop))/g;
      // Most stay near the thread they came from, a few stray far.
      float astray=6.283*dice.x,far=(.03+.3*dice.y*dice.y*dice.y)*(.6+.18*length(go));
      vec3 off=vec3(cos(astray),0.,sin(astray))*far;
      float air=min(age,lands),apart=max(0.,air-.3);
      vec3 transformed=jetFrom.xyz+go*air+off*apart;
      transformed.y-=.5*g*air*air;
      vec3 speed=go+off*step(.3,age);speed.y-=g*air;
      // Small drops are many, large ones few.
      float size=mix(.0013,.0036,more.x*more.x),reach,here=1.;
      vShown=vec2(.34+.28*more.y,2.*pow(more.z,9.));
      float hop=age-lands;
      vJet.w=-1.-more.y;
      if(hop>0.){
        transformed.y=jetFrom.w;
        if(dice.z<.34){
          // A crown: a short column of water that rises and sinks back.
          float life=.1+.13*more.x,s=hop/life;
          reach=(.008+.036*more.y*more.y)*sin(3.1416*min(1.,s));
          size=.005+.015*s;
          here=step(s,1.);
          transformed.y+=reach;speed=vec3(0.,1.,0.);
          vJet.w=1.+dice.x;vShown=vec2(.36,1.2*more.z*more.z*more.z);
        }else{
          // A bead that leaps up beside it.
          speed=vec3(cos(astray*3.),0.,sin(astray*3.))*(.1+.5*more.y);
          speed.y=.45+1.15*more.x*more.x;
          here=step(hop*g,2.*speed.y);
          transformed+=speed*hop;transformed.y-=.5*g*hop*hop;speed.y-=g*hop;
          size=.0012+.0018*dice.y;vShown.x*=.8;
        }
      }
      float pixel=2.*max(.05,-(viewMatrix*vec4(transformed,1.)).z)/(projectionMatrix[1][1]*picture);
      vec3 toEye=normalize(cameraPosition-transformed);
      vec3 across=normalize(cross(speed,toEye)+vec3(1e-5,0.,0.)),along=normalize(cross(toEye,across));
      // A drop is seen as a streak as long as a film would be open.
      if(vJet.w<0.) reach=size+.009*abs(dot(speed,along));
      float wide=max(size,.62*pixel),long_=max(reach,.62*pixel);
      here*=min(1.,size/wide)*min(1.,reach/long_)*weight;
      // Drops come out of the thread as it breaks.
      here*=smoothstep(.1,.4,age);
      wide*=1.3;long_*=1.12;
      if(here<=0.) wide=long_=0.;
      transformed+=across*position.x*wide+along*position.y*long_;
      vJetAt=transformed;
      vJet=vec4(position.xy,here,vJet.w);`,
    ],
    `float body,seed=abs(vJet.w)*37.;
    if(vJet.w<0.){
      // A streak of a few drops close behind each other, wherever it is wide enough to show them.
      body=(1.-smoothstep(.45,1.,abs(vJet.x)))*(1.-smoothstep(.55,1.,abs(vJet.y)));
      float show=smoothstep(1.2,.5,fwidth(vJet.x));
      body*=mix(1.,.45+.8*pow(.5+.5*sin(vJet.y*7.+seed),2.),show);
      vShine.y*=mix(1.,step(.5,.5+.5*sin(vJet.y*7.+seed)),show);
    }else{
      // A crown is a thin wall of water: bright at its rim and torn above.
      float up=.5+.5*vJet.y,edge=mix(.6,.65+.3*sin(seed),up),x=vJet.x/edge;
      float top=.5+.45*abs(sin(vJet.x*2.6+seed))*(1.-.3*abs(sin(vJet.x*7.+seed*2.)));
      float in_=(1.-smoothstep(.8,1.,abs(x)))*(1.-smoothstep(top-.12,top,up))*smoothstep(0.,.3,up);
      float rim=smoothstep(.45,.95,abs(x))+smoothstep(top-.3,top-.08,up);
      body=in_*(.07+.42*min(1.,rim));
      vShine.y*=min(1.,rim)*step(.4,fract(sin(floor(vJet.x*3.)+floor(up*4.)*7.+seed)*437.5));
    }
    diffuseColor.a*=clamp(body*vJet.z,0.,1.)*.68;`,
  )
