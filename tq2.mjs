import { createServer } from 'vite'
import { assemble } from './tools/assemble.mjs'
const server = await createServer({ server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},logLevel:'error',cacheDir:'/tmp/vtq'})
const mod=(n)=>server.ssrLoadModule('/src/'+n+'.ts')
for (const [f,k] of [['forecourt','forecourtTrees'],['palaisGarden','palaisTrees'],['gates/albertTrees','albertTrees'],['esplanadeTrees','esplanadeTrees'],['quayGarden','quayGrove'],['eastQuay','eastGrove'],['river/tramway','ledgeTrees'],['backdrop/greenery','parkTrees'],['jouets','jouetTrees'],['northTrees','northTrees'],['coursTrees','coursTrees'],['canopy','canopyTrees'],['outer/plan','outerTrees']]) {
 try{const m=await mod(f);let v=m[k];if(typeof v=='function')v=v();for(const t of v??[])if(Math.hypot(t.x+164.9,t.z+146.2)<5)console.log(f,k,JSON.stringify(t));if(!v)console.log('no',f,k)}catch(e){console.log(f,e.message.slice(0,90))}
}
const m=await mod('landscape').catch(e=>console.log(e.message));
await server.close();process.exit(0)
