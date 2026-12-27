import * as T from 'three'
import { classify } from '../finishes.ts'
import { chosenFinish, finish as madeOf, placement, relief } from '../kit.ts'
import { extent, type Form } from './pen.ts'
import { solid } from './solid.ts'
import { onlyOnCard } from '../../renderer/pictures.ts'
import { settle } from '../../renderer/settle.ts'

// Every sign outside the bridge shops. The sun's shadow map has texels of
// 22 mm or more, wider than most strokes, so letters lost their shadows and
// looked pasted on. A thin sheet over the wall holds a drawing of the letters.
// Each pixel walks through it towards the sun and towards the eye, and darkens
// the wall by the light that the letters take away. The wall keeps its own
// colour and grain. Cut letters are only this sheet. Raised letters add their
// solid shape. Painted letters are the sheet with a colour.
export type Sign = {
  forms: Form[]
  // Metres. Below zero the letters are cut in, above zero they stand proud.
  depth: number
  // Colour of the floor of a cut letter, or of a painted one.
  paint?: number
  // Share of the paint that covers the wall.
  cover?: number
  // Raised letters: gap between the wall and their back.
  gap?: number
  // Pixels of the drawing per metre.
  fine?: number
}
type Placed = { key: string; sign: Sign; frame: T.Matrix4 }
export const signs: Placed[] = []
const drawings = new Map<string, Sign>()

// Place a sign on a wall whose face is the plane z of the current frame.
export function inscribe(
  key: string,
  make: () => Sign,
  x: number,
  y: number,
  z: number,
  color = 0xffffff,
  bearing = 0,
) {
  let sign = drawings.get(key)
  if (!sign) drawings.set(key, (sign = make()))
  const frame = placement().multiply(
    new T.Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(x, y, z),
  )
  signs.push({ key, sign, frame })
  if (sign.depth > 0) {
    const { forms, depth, gap = 0 } = sign
    // A dark blue letter is painted, not zinc, and a brown one has no grain of wood.
    const guess = chosenFinish() ?? classify(color)
    const made = !chosenFinish() && ['zinc', 'slate', 'timber'].includes(guess) ? 'paint' : guess
    madeOf(made, () =>
      relief('sign-' + key, () => solid(forms, gap, depth), x, y, z, 1, 1, 1, color, bearing),
    )
  }
}

// Wide, as many cards take no more than 8192 pixels in height.
const sheet = 4096
type Region = { x: number; y: number; w: number; h: number; scale: number; left: number; low: number }
// Pack the drawings on shelves, tallest first.
export function layout(list: [string, Sign][]) {
  const regions = new Map<string, Region>()
  const sized = list.map(([key, sign]) => {
    const b = extent(sign.forms)
    // Room for the longest shadow outside a raised letter.
    const margin = Math.max(0.03, sign.depth * 3)
    const width = b.right - b.left + 2 * margin,
      height = b.high - b.low + 2 * margin
    const scale = Math.min(sign.fine ?? 420, (sheet - 8) / width)
    return {
      key,
      region: {
        x: 0,
        y: 0,
        w: Math.ceil(width * scale),
        h: Math.ceil(height * scale),
        scale,
        left: b.left - margin,
        low: b.low - margin,
      },
    }
  })
  sized.sort((a, b) => b.region.h - a.region.h)
  let x = 4,
    y = 4,
    shelf = 0
  for (const { key, region: r } of sized) {
    if (x + r.w + 4 > sheet) {
      x = 4
      y += shelf + 8
      shelf = 0
    }
    r.x = x
    r.y = y
    x += r.w + 8
    shelf = Math.max(shelf, r.h)
    regions.set(key, r)
  }
  return { regions, height: Math.max(4, Math.ceil((y + shelf + 4) / 4) * 4) }
}

function drawing(list: [string, Sign][], regions: Map<string, Region>, height: number) {
  // Offline tools have no canvas and draw nothing.
  if (typeof document === 'undefined') return new T.Texture()
  const canvas = document.createElement('canvas')
  canvas.width = sheet
  canvas.height = height
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.fillRect(0, 0, sheet, height)
  c.fillStyle = '#fff'
  for (const [key, { forms }] of list) {
    const r = regions.get(key)!
    for (const form of forms) {
      c.beginPath()
      for (const contour of form) {
        for (const [i, [x, y]] of contour.entries()) {
          const u = r.x + (x - r.left) * r.scale,
            v = r.y + (y - r.low) * r.scale
          i ? c.lineTo(u, v) : c.moveTo(u, v)
        }
        c.closePath()
      }
      c.fill('evenodd')
    }
  }
  const rgba = c.getImageData(0, 0, sheet, height).data,
    ink = new Uint8Array(sheet * height)
  for (let i = 0; i < ink.length; i++) ink[i] = rgba[4 * i]
  const map = new T.DataTexture(ink, sheet, height, T.RedFormat)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return onlyOnCard(map)
}

function finish(map: T.Texture) {
  const mat = new T.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false })
  mat.customProgramCacheKey = () => 'sign-relief'
  mat.onBeforeCompile = (s) => {
    s.uniforms.ink = { value: map }
    s.vertexShader =
      `attribute vec4 chart,tone;attribute vec2 cutting;
      varying vec4 inkChart,inkTone;varying float inkDepth,inkGap;\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        inkChart=chart;inkTone=tone;inkDepth=cutting.x;inkGap=cutting.y;`,
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        'void main() {',
        `uniform sampler2D ink;
      varying vec4 inkChart,inkTone;varying float inkDepth,inkGap;
      // Direction in the wall per metre of depth.
      vec2 slopeOf(vec3 ray,vec3 face,float limit){
        vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
        vec2 s=vec2(dot(ray,normalize(cross(up,face))),dot(ray,up))/max(.02,dot(ray,face));
        return s*min(1.,limit/max(length(s),.0001));
      }
      void main() {`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
        vec2 size=vec2(textureSize(ink,0)),perMetre=inkChart.zw;
        vec2 px=fwidth(inkChart.xy)*size;
        float blur=max(px.x,px.y);
        float lod=max(0.,log2(max(blur,.001)));
        // One drawn edge spans a texel. Tighten it when seen close.
        float soft=clamp(.5*blur,.06,.5);
        #define INK(p) mix(smoothstep(.5-soft,.5+soft,textureLod(ink,p,0.).r),textureLod(ink,p,lod).r,smoothstep(.7,1.6,blur))
        float letter=INK(inkChart.xy);
        vec3 toSun=directionalLights[0].direction;
        float height=dot(toSun,normal);
        vec2 sunward=slopeOf(toSun,normal,5.)*perMetre;
        vec3 direct=reflectedLight.directDiffuse,indirect=reflectedLight.indirectDiffuse;
        float whole=max(dot(direct+indirect,vec3(.3,.5,.2)),.0001);
        float open=1.,sunPast=1.,side=0.;
        float deep=abs(inkDepth);
        vec3 tint=inkTone.rgb;
        float cover=inkTone.a;
        float alpha=0.;
        vec3 body=vec3(0.);
        if(inkDepth<0.){
          // The eye enters the cut and lands on its floor or on a side.
          vec2 away=-slopeOf(normalize(vViewPosition),normal,4.)*perMetre*deep;
          float reach=1.,inside=1.;
          for(int i=1;i<=10;i++){
            float t=float(i)/10.;
            float here=textureLod(ink,inkChart.xy+away*t,lod).r;
            if(here<.5&&inside>.5){reach=t-.05;inside=0.;}
          }
          vec2 at=inkChart.xy+away*reach;
          float down=reach*deep;
          for(int i=1;i<=14;i++){
            float t=float(i)/14.;
            sunPast=min(sunPast,smoothstep(.2,.7,textureLod(ink,at+sunward*down*t,lod).r));
          }
          if(height<.02)sunPast=0.;
          // Sky seen from the floor, by how wide the cut is there.
          float room=textureLod(ink,at,log2(max(1.,deep*perMetre.y*size.y*1.6))).r;
          open=mix(1.,.25+.75*smoothstep(.15,.95,room),reach);
          if(inside<.5){
            // A side of the cut. Its normal points into the letter.
            vec2 e=2.5/size;
            vec2 g=vec2(textureLod(ink,at+vec2(e.x,0.),1.).r-textureLod(ink,at-vec2(e.x,0.),1.).r,
                        textureLod(ink,at+vec2(0.,e.y),1.).r-textureLod(ink,at-vec2(0.,e.y),1.).r);
            vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
            vec3 n=normalize(normalize(cross(up,normal))*g.x+up*g.y+normal*.0001);
            sunPast*=clamp(dot(n,toSun)/max(height,.05),0.,1.6);
            open*=.62+.2*dot(n,up);
          }
          vec3 light=direct*sunPast+indirect*open;
          float keep=min(1.,dot(light,vec3(.3,.5,.2))/whole);
          alpha=letter*mix(1.-keep,1.,cover);
          body=light*tint*cover*letter;
        }else{
          float shade=0.;
          if(deep>.0005){
            for(int i=0;i<18;i++)
              shade=max(shade,textureLod(ink,inkChart.xy+sunward*deep*mix(inkGap,1.,(float(i)+.5)/18.),lod).r);
            shade=height<.02?0.:smoothstep(.12,.62,shade);
            float wide=log2(max(1.,deep*perMetre.y*size.y));
            // Light comes in behind a letter that stands clear of the wall.
            open=exp(-1.1*(1.-.6*inkGap)*textureLod(ink,inkChart.xy,wide+1.).r);
          }
          vec3 light=direct*(1.-shade)+indirect*open;
          alpha=1.-min(1.,dot(light,vec3(.3,.5,.2))/whole);
          if(cover>0.){
            body=(direct+indirect)*tint*cover*letter;
            alpha=mix(alpha,1.,cover*letter);
          }
          if(deep>.0005){
            // From afar this sheet wins over letters a centimetre in front of it, and laid their own
            // shadow on their faces. Leave out what stands behind a letter as the eye sees it.
            vec2 eyeward=slopeOf(normalize(vViewPosition),normal,4.)*perMetre*deep;
            float hidden=0.;
            for(int i=0;i<3;i++)
              hidden=max(hidden,INK(inkChart.xy+eyeward*mix(inkGap,1.,float(i)*.5)));
            alpha*=1.-smoothstep(.45,.85,hidden);
          }
        }
        if(alpha<.004)discard;
        outgoingLight=body/alpha;
        diffuseColor.a=alpha;
      }
      #include <opaque_fragment>`,
      )
  }
  settle(mat, 0.001)
  return mat
}

// One mesh for each stretch of 100 m, all sharing one drawing.
export function hangSigns(scene: T.Scene, layer: number) {
  if (!signs.length) return
  const list = [...drawings]
  const { regions, height } = layout(list)
  const mat = finish(drawing(list, regions, height))
  const blocks = new Map<string, Placed[]>()
  for (const s of signs) {
    const e = s.frame.elements,
      id = Math.round(e[12] / 100) + ',' + Math.round(e[14] / 100)
    blocks.set(id, [...(blocks.get(id) ?? []), s])
  }
  const white = new T.Color()
  for (const [id, block] of blocks) {
    const data = { position: [], normal: [], chart: [], tone: [], cutting: [] } as Record<
      string,
      number[]
    >
    const index: number[] = []
    for (const [i, { key, sign, frame }] of block.entries()) {
      const r = regions.get(key)!
      const grow = new T.Vector3().setFromMatrixScale(frame)
      const face = new T.Vector3(0, 0, 1).transformDirection(frame)
      white.set(sign.paint ?? 0xffffff)
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const p = new T.Vector3(r.left + (u * r.w) / r.scale, r.low + (v * r.h) / r.scale, 0.0025)
        data.position.push(...p.applyMatrix4(frame).toArray())
        data.normal.push(...face.toArray())
        data.chart.push((r.x + u * r.w) / sheet, (r.y + v * r.h) / height)
        data.chart.push(r.scale / sheet / grow.x, r.scale / height / grow.y)
        data.tone.push(white.r, white.g, white.b, sign.paint === undefined ? 0 : (sign.cover ?? 1))
        data.cutting.push(sign.depth, sign.depth > 0 ? (sign.gap ?? 0) / sign.depth : 0)
      }
      index.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3)
    }
    const g = new T.BufferGeometry()
    for (const [name, n] of [
      ['position', 3],
      ['normal', 3],
      ['chart', 4],
      ['tone', 4],
      ['cutting', 2],
    ] as const)
      g.setAttribute(name, new T.Float32BufferAttribute(data[name], n))
    g.setIndex(index)
    const mesh = new T.Mesh(g, mat)
    mesh.name = 'Signs ' + id
    mesh.receiveShadow = true
    mesh.layers.set(layer)
    scene.add(mesh)
  }
}
