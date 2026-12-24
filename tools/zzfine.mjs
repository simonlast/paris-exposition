import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--enable-features=Vulkan','--use-webgpu-adapter=swiftshader']})
const s=await createServer({cacheDir:'.test/perf/vite-fine',logLevel:'error',server:{host:'localhost',hmr:false,watch:null}});await s.listen()
const out={}
for(const gpu of [false,true]){
 const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log(gpu?'gpu':'gl',m.text().slice(0,900)))
 await p.route('**/scenes.html*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>x</title>'}))
 await p.goto(s.resolvedUrls.local[0]+'scenes.html?fine='+(process.argv[2]||'fair'))
 out[gpu]=await p.evaluate(async gpu=>{

  const F=await import('/src/renderer/fine.ts');const TT=(await import('/tools/zzthree.js')).T
  const c=document.createElement('canvas');c.width=640;c.height=400;let over
  if(gpu)over=await (await import('/src/marquetry/webgpu.ts')).openWebGPU(c,{show:false})
  const r=new TT.WebGLRenderer({canvas:c,context:over?.gl??c.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true})});r.setSize(640,400,false)
  await F.loadFine();const w=F.fineWalk(r);for(let i=0;i<600;i++){w.follow(84,338,true);if(!w.waits())break;await new Promise(d=>setTimeout(d,30))}
  const scene=new TT.Scene(),cam=new TT.PerspectiveCamera(50,1.6,.1,100);cam.position.set(84,6,346);cam.lookAt(84,0,338)
  const m=new TT.Mesh(new TT.PlaneGeometry(30,30).rotateX(-Math.PI/2),new TT.ShaderMaterial({uniforms:F.fineUniforms,vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'varying vec3 p;'+F.fineGLSL()+'void main(){vec4 g;float k=fineLight(p,vec3(0.,1.,0.),g);gl_FragColor=vec4(k<.5?vec3(1.,0.,0.):sqrt(g.rgb*.3+g.a*.6),1.);}'}))
  m.position.set(84,.02,338);scene.add(m);r.render(scene,cam)
  let rows;if(gpu)rows=(await over.read()).rows;else{const g=r.getContext();rows=new Uint8Array(640*400*4);g.readPixels(0,0,640,400,g.RGBA,g.UNSIGNED_BYTE,rows)}
  return Array.from(rows)},gpu)
 await p.close()}
writeFileSync('/tmp/w/fine/zz.json',JSON.stringify(out));await b.close();await s.close();process.exit()
