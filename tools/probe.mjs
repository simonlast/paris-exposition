// Capture the scene at the normal walk sun and verify six unsigned-byte faces.
// Use a dedicated Vite instance so the generator never reads a previous bake.
import { execFileSync } from 'node:child_process'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const check = process.argv.includes('--check')
const delza = process.argv.includes('--delza')
const shop = delza ? 'delza' : 'becker'
const out = resolve('src/' + shop + '-probe.webp')
const server = await createServer({
  publicDir: process.env.PUBLIC_DIR,
  server: { hmr: false, host: '127.0.0.1', watch: null },
  plugins: [
    {
      name: 'capture-local-light',
      enforce: 'pre',
      resolveId(source) {
        if (source.endsWith('-probe.webp?url')) return '\0virtual:probe'
        if (source === '/capture.ts') return '\0virtual:capture'
      },
      load(id) {
        if (id === '\0virtual:probe') return 'export default ""'
        if (id.endsWith('/renderer/probeAtlas.ts')) return 'export function probeAtlas(){return null}'
        if (id === '\0virtual:capture')
          return `
        import * as T from 'three'
        import {world} from '/src/world.ts'
        export async function capture(){
          const update=T.CubeCamera.prototype.update
          const faces=[]
          let side=0
          T.CubeCamera.prototype.update=function(renderer,scene){
            update.call(this,renderer,scene)
            if(this.position.x!==${delza ? 11.25 : -8.4}||this.position.z!==${delza ? -6.69 : 16.2})return
            const target=this.renderTarget
            side=target.width
            for(let i=0;i<6;i++){
              const b=new Uint8Array(4*side*side)
              renderer.readRenderTargetPixels(target,0,0,side,side,b,i)
              faces.push(b)
            }
          }
          const draw=await world(document.querySelector('canvas'))
          draw(${delza ? '{x:11.25,y:1.72,z:-2.8,yaw:0,pitch:4}' : '{x:-4,y:1.72,z:16,yaw:-90,pitch:0}'},0)
          if(faces.length!==6)throw Error('Incomplete walk capture')
          const atlas=document.createElement('canvas')
          atlas.width=3*side;atlas.height=2*side
          const ctx=atlas.getContext('2d')
          for(const [i,b] of faces.entries()){
            for(let j=3;j<b.length;j+=4)b[j]=255
            ctx.putImageData(new ImageData(new Uint8ClampedArray(b.buffer),side,side),(i%3)*side,Math.floor(i/3)*side)
          }
          return atlas.toDataURL().split(',')[1]
        }
       `
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 500))
  })
  await p.route('**/study.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas style="width:1440px;height:900px"></canvas>' }),
  )
  await p.goto(server.resolvedUrls.local[0] + 'study.html')
  const img = await p.evaluate(async () => (await import('/capture.ts')).capture())
  assert.deepEqual(errors, [])
  const b = execFileSync(
    process.env.PYTHON || 'python3',
    [
      '-c',
      `
from PIL import Image
import sys
im = Image.open(sys.stdin.buffer).convert("RGB")
if sys.argv[1] == "delza":
    # The metal PMREM consumes a file cubemap. Change the handedness by
    # reflecting X, exchanging ±X and mirroring each face horizontally.
    side = im.width // 3
    out = Image.new("RGB", im.size)
    for i,j in enumerate([1,0,2,3,4,5]):
        x,y=(j%3)*side,(j//3)*side
        face=im.crop((x,y,x+side,y+side)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        out.paste(face,((i%3)*side,(i//3)*side))
    im=out
im.save(sys.stdout.buffer, "WEBP", lossless=True,method=5)
`,
      shop,
    ],
    { input: Buffer.from(img, 'base64'), maxBuffer: 8 * 1024 * 1024 },
  )
  if (check) assert.ok(readFileSync(out).equals(b), 'probe changed')
  else writeFileSync(out, b)
  console.log(out, b.length)
} finally {
  await browser.close()
  await server.close()
}
