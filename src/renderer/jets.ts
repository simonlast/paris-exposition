import * as T from 'three'
import { waterUniforms } from './water.ts'

// Thin jets of fountains. Water leaves a pipe as a clear thread, wavers, and breaks up into
// drops that fall apart as they go. Each jet is one ribbon turned to the eye, never narrower
// than a pixel and as much fainter as it was widened, so distant threads do not flicker. The
// whole fair's jets are one drawing, and nothing is worked out on the page while they run.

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

// One drawing for all jets that run at the same times.
export function fairJets() {
  const kinds = new Set(all.map(({ off = [] }) => off.join()))
  const meshes = [...kinds].map((kind) => {
    const jets = all.filter(({ off = [] }) => off.join() === kind)
    return { mesh: jetMesh(jets), off: jets[0].off }
  })
  return {
    meshes: meshes.map(({ mesh }) => mesh),
    show(photograph?: string) {
      for (const { mesh, off } of meshes) mesh.visible = !photograph || !off?.includes(photograph)
    },
  }
}

export function jetMesh(jets: Jet[]) {
  const from: number[] = [],
    push: number[] = [],
    run: number[] = [],
    index: number[] = []
  let count = 0
  // `broken` seconds are added to its age, so that a splash is drops from the start.
  const strip = (jet: Jet, steps: number, broken: number) => {
    const long = flight(jet.push.y, Math.max(0.01, jet.from.y - jet.floor)),
      k = run.length / 4,
      own = count++
    for (let i = 0; i <= steps; i++)
      for (const side of [-1, 1]) {
        from.push(...jet.from)
        push.push(...jet.push)
        // The side also carries the seconds it is broken from the start.
        run.push((i / steps) * long, side * (1 + broken), jet.bore, own)
        if (i < steps && side < 0) {
          const j = k + 2 * i
          index.push(j, j + 1, j + 3, j, j + 3, j + 2)
        }
      }
    return long
  }
  jets.forEach((jet, i) => {
    const long = strip(jet, jet.push.y > 4 ? 60 : 26, 0)
    // Where it lands a few drops leap up again.
    for (let k = 0; k < 3; k++) {
      const turn = i * 2.4 + k * 2.1,
        out = 0.35 + 0.12 * ((i * 7 + k * 5) % 4)
      strip(
        {
          from: new T.Vector3(jet.from.x, jet.floor + 0.01, jet.from.z).addScaledVector(
            new T.Vector3(jet.push.x, 0, jet.push.z),
            long,
          ),
          push: new T.Vector3(out * Math.cos(turn), 1.1 + 0.2 * ((i + k) % 4), out * Math.sin(turn)),
          floor: jet.floor,
          bore: jet.bore,
        },
        7,
        2,
      )
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(from, 3))
  g.setAttribute('push', new T.Float32BufferAttribute(push, 3))
  g.setAttribute('run', new T.Float32BufferAttribute(run, 4))
  g.setIndex(index)
  const box = new T.Box3()
  for (const j of jets) {
    const long = flight(j.push.y, j.from.y - j.floor),
      top = j.from.y + Math.max(0, j.push.y) ** 2 / (2 * pull) + 0.1
    box.expandByPoint(new T.Vector3(j.from.x, top, j.from.z))
    box.expandByPoint(
      new T.Vector3(j.from.x + j.push.x * long, j.floor - 0.1, j.from.z + j.push.z * long),
    )
  }
  g.boundingBox = box.expandByScalar(0.5)
  g.boundingSphere = box.getBoundingSphere(new T.Sphere())

  const tall = { value: 900 }
  const material = new T.MeshLambertMaterial({
    color: 0xf1f5f6,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  material.name = 'fountain jets'
  material.customProgramCacheKey = () => 'fountain jets'
  material.onBeforeCompile = (s) => {
    s.uniforms.picture = tall
    s.uniforms.breeze = waterUniforms.breeze
    s.vertexShader =
      `attribute vec3 push;attribute vec4 run;uniform float picture,breeze;
      varying vec4 vJet;varying vec4 vThread;varying vec3 vJetAt;\n` +
      s.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
        .replace(
          '#include <begin_vertex>',
          `float age=run.x,left=breeze-age,broken=abs(run.y)-1.;
          // The pressure is never quite even, and every pipe wavers in its own time.
          vec3 sway=vec3(sin(left*5.1+run.w*1.7),sin(left*3.3+run.w*2.9),sin(left*4.3+run.w*4.1))
            +.5*vec3(sin(left*12.7+run.w),0.,sin(left*11.3+run.w*3.));
          vec3 go=push+sway*length(push)*(broken>0.?.06:.011);
          vec3 transformed=position+go*age;transformed.y-=${(pull / 2).toFixed(3)}*age*age;
          vec3 way=normalize(go-vec3(0.,${pull.toFixed(2)}*age,0.)+vec3(0.,1e-4,0.));
          vec3 toEye=normalize(cameraPosition-transformed);
          vec3 across=normalize(cross(way,toEye)+vec3(1e-5,0.,0.));
          float pixel=2.*max(.05,-(viewMatrix*vec4(transformed,1.)).z)/(projectionMatrix[1][1]*picture);
          // Drops part company slowly, then faster.
          float spread=run.z+.045*age*age+.015*broken;
          float half_=spread+1.2*pixel;
          transformed+=across*sign(run.y)*half_;
          vJetAt=transformed;
          vJet=vec4(sign(run.y)*half_,age+broken,left,pixel);
          // A fast jet breaks into more drops, not into longer ones.
          float haste=max(1.,length(push)/4.5);
          vThread=vec4(spread,run.w,run.z,haste*haste);`,
        )
    s.fragmentShader =
      `varying vec4 vJet;varying vec4 vThread;varying vec3 vJetAt;
      float jetDice(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      // How much of a pixel a layer of drops covers. x runs across in metres, t is when the water
      // left the pipe. Each drop is drawn as long as the eye sees it blur.
      float jetDrops(float x,float t,float wide,float beat,float size,float share,float pixel){
        vec2 c=vec2(x/wide,t/beat);
        float row=floor(c.x);
        c.y+=jetDice(vec2(row,vThread.y));
        vec2 own=vec2(row+vThread.y*13.,floor(c.y));
        float there=step(jetDice(own),share);
        vec2 q=fract(c)-.5;
        q.x+=.5*(jetDice(own+5.)-.5);
        float reach=max(size,.5*pixel);
        float body=(1.-smoothstep(reach*.6,reach*1.3,abs(q.x)*wide))*(1.-smoothstep(.2,.48,abs(q.y)));
        // A fast drop is a streak that lets most of the light through. Each glints as it turns.
        float glint=jetDice(own+9.);
        body*=mix(1.,.12+.55*glint*glint,smoothstep(1.2,2.6,vThread.w));
        // The drops that leap up from the stone are small.
        if(vJet.y>=2.) body*=.3+.5*glint;
        // From afar only their mean is left.
        return mix(there*body*size/reach,share*size/wide*1.3,smoothstep(.25,.6,pixel/wide));
      }\n` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
          {
            float x=vJet.x,age=vJet.y,left=vJet.z,pixel=vJet.w,wide=vThread.x;
            // A clear thread at first. It swells into beads, then breaks.
            float whole=1.-smoothstep(.16,.62,age);
            float bead=1.+.45*sin(left*61.+vThread.y*3.)*smoothstep(.05,.3,age);
            float bore=vThread.z*bead;
            float thread=clamp((bore-abs(x))/pixel+.5,0.,1.)*min(1.,2.*bore/pixel+.15);
            // Drops lie thickest in the middle, and come in bunches.
            float bunch=.55+.45*sin(left*9.+vThread.y*5.)*sin(left*5.3+vThread.y);
            float mass=exp(-2.2*x*x/(wide*wide))*bunch;
            // A tall jet goes white on its way up, and comes down as scattered drops.
            mass*=1.+1.4*(vThread.w-1.)*(1.-smoothstep(.45,1.1,age));
            float fine=mix(1.,.55,smoothstep(1.2,2.6,vThread.w));
            float rain=jetDrops(x,left*vThread.w,.013*fine,.052,.0038*fine,.4*mass,pixel)
              +jetDrops(x+.004,left*vThread.w+.7,.023*fine,.083,.0056*fine,.3*mass,pixel);
            float veil=mass*mix(.10,.12,smoothstep(1.2,2.6,vThread.w))*smoothstep(.5,1.4,age)*(age<2.?1.:.3);
            // Under pressure the thread is ribbed and glassy, not a white cord.
            float ribs=.45+.55*jetDice(vec2(floor(x/.0022)+vThread.y*7.,floor(left*vThread.w*9.)));
            thread*=mix(1.,ribs,smoothstep(1.2,2.6,vThread.w));
            diffuseColor.a*=clamp(mix(rain+veil,thread,whole),0.,1.)*.86;
            // Water passes on what stands behind it, and is brightest against the light.
            #if NUM_DIR_LIGHTS>0
              vec3 toSun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
              float against=max(0.,dot(normalize(vJetAt-cameraPosition),toSun));
              diffuseColor.rgb*=1.15+1.5*against*against*against;
            #endif
          }`,
      )
  }
  const mesh = new T.Mesh(g, material)
  mesh.name = 'Fountain jets'
  mesh.userData.customFinish = true
  mesh.receiveShadow = true
  // Only the eye sees them. In a pool's kept picture they would stand still.
  mesh.layers.set(3)
  const size = new T.Vector2()
  mesh.onBeforeRender = (renderer) => {
    tall.value = renderer.getRenderTarget()?.height ?? renderer.getDrawingBufferSize(size).y
    ;(material as T.Material & { uniformsNeedUpdate?: boolean }).uniformsNeedUpdate = true
  }
  return mesh
}
