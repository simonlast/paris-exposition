import { createServer } from 'vite'
import { assemble } from './tools/assemble.mjs'
const server = await createServer({ server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},logLevel:'silent',cacheDir:'/tmp/vtq'})
const mod=(n)=>server.ssrLoadModule('/src/'+n+'.ts')
await assemble(mod);const {standing}=await mod('foliage')
for(const s of standing){const t=s.tree;if(Math.hypot(t.x+164.9,t.z+146.2)<9)console.log(JSON.stringify(t))}
process.exit(0)
