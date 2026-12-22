import * as T from 'three'

// The street's shadow map has texels of 22 mm, wider than the strokes of most
// shop signs, so raised lettering floated without a shadow. A sign board keeps
// a drawing of its letters instead. Each pixel of the board walks from its
// surface towards the sun through the depth of the letters.
const pixels = 512 // per metre
export type Board = {
  // Limits of the board in metres, in the frame of its letters.
  left: number
  right: number
  low: number
  high: number
  letters: T.BufferGeometry[]
  // Column of the shared drawing, in metres.
  column: number
}
export const sheet = { width: 2, height: 3.3 }

// A flat piece of a board, placed in the frame of the letters.
export function boardPiece(
  b: Board,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  name = 'Sign board',
) {
  const g = new T.PlaneGeometry(x1 - x0, y1 - y0)
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0)
  const p = g.attributes.position,
    uv = g.attributes.uv
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, (b.column + p.getX(i) - b.left) / sheet.width, (p.getY(i) - b.low) / sheet.height)
  g.name = name
  // Plain attributes, so the batch can add its light without copying a primitive.
  const flat = new T.BufferGeometry()
  flat.name = name
  flat.setIndex(g.index)
  for (const key of ['position', 'normal', 'uv']) flat.setAttribute(key, g.attributes[key])
  return flat
}

function drawing(boards: Board[]) {
  const canvas = document.createElement('canvas')
  canvas.width = sheet.width * pixels
  canvas.height = Math.round(sheet.height * pixels)
  const c = canvas.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.fillStyle = '#fff'
  for (const b of boards)
    for (const g of b.letters) {
      const p = g.attributes.position,
        n = g.attributes.normal,
        ix = g.index!
      c.beginPath()
      for (let i = 0; i < ix.count; i += 3) {
        // Faces turned to the street outline the letters.
        if (n.getZ(ix.getX(i)) < 0.9) continue
        for (let k = 0; k < 3; k++) {
          const j = ix.getX(i + k)
          const x = (b.column + p.getX(j) - b.left) * pixels,
            y = canvas.height - (p.getY(j) - b.low) * pixels
          k ? c.lineTo(x, y) : c.moveTo(x, y)
        }
        c.closePath()
      }
      c.fill()
    }
  return canvas
}

export function signFinishes(boards: Board[], depth: number) {
  const map = new T.CanvasTexture(drawing(boards))
  map.anisotropy = 4
  const board = new T.MeshStandardMaterial({ roughness: 0.52 })
  board.defines = { ...board.defines, USE_UV: '' }
  board.customProgramCacheKey = () => 'sign-board'
  board.onBeforeCompile = (s) => {
    s.uniforms.letters = { value: map }
    s.uniforms.metre = { value: new T.Vector3(1 / sheet.width, 1 / sheet.height, depth) }
    // After the declarations, because the walk reads the board's own chart.
    s.fragmentShader = s.fragmentShader
      .replace(
        'void main() {',
        `uniform sampler2D letters;uniform vec3 metre;
      // Share of the sun that passes the letters.
      float behindLetters(vec3 toSun,vec3 face){
        float height=dot(toSun,face);
        if(height<.02)return 1.;
        vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
        vec2 slope=vec2(dot(toSun,normalize(cross(up,face))),dot(toSun,up))/height;
        slope*=min(1.,5./length(slope));
        vec2 step_=slope*metre.z*metre.xy/20.;
        float lod=max(0.,log2(length(step_*vec2(textureSize(letters,0)))));
        float shade=0.;
        for(int i=0;i<20;i++)shade=max(shade,textureLod(letters,vUv+step_*(float(i)+.5),lod).r);
        return 1.-smoothstep(.12,.62,shade);
      }
      void main() {`,
      )
      .replace(
        '#include <lights_fragment_begin>',
        `#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
          float sunPast=behindLetters(directionalLights[0].direction,geometryNormal);
          reflectedLight.directDiffuse*=sunPast;
          reflectedLight.directSpecular*=sunPast;
        #endif`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        // Letters 65 mm deep also hide much of the sky from the board between them.
        float crowd=.55*textureLod(letters,vUv,3.5).r+.9*textureLod(letters,vUv,5.2).r;
        float open=exp(-2.6*crowd);
        reflectedLight.indirectDiffuse*=open;
        reflectedLight.indirectSpecular*=open;`,
      )
  }
  // White oil paint. The returns darken towards the board.
  const strip = new T.MeshStandardMaterial({ roughness: 0.44 })
  strip.userData.fine = true
  strip.customProgramCacheKey = () => 'sign-strip'
  strip.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying float proud;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nproud=position.z;')
    s.fragmentShader =
      'varying float proud;\n' +
      s.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        float open=mix(.3,1.,smoothstep(0.,${(depth * 0.95).toFixed(4)},proud));
        reflectedLight.indirectDiffuse*=open;
        reflectedLight.directDiffuse*=mix(open,1.,.5);`,
      )
  }
  return { board, strip }
}
