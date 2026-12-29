import * as T from 'three'
import { treeSpan, uvSpan, type Finish } from './form.ts'
import { leadedGlass, plateGlass, windowGlass } from './glazing.ts'
import { fetchPicture, standIn } from '../../kit/paintings.ts'
import type { Finishes } from '../../kit/streetMaterials.ts'
import { made } from '../../loading/workshop/made.ts'
import { beforehand } from '../../loading/beforehand/index.ts'
import { daub, pebbles, wicker } from './fields.ts'
import { scanGLSL } from '../../renderer/scans.ts'
import { siteOf } from '../../renderer/site.ts'

// Fields that take longest come with the build, others from a worker at every visit, as they
// would be large to fetch.
function slowField(name: string, draw: () => Uint8Array<ArrayBuffer>) {
  const { shapes } = made('field ' + name, () => ({
    shapes: [new T.BufferGeometry().setAttribute('texel', new T.BufferAttribute(draw(), 4))],
  }))
  return texture(shapes[0].attributes.texel.array as Uint8Array<ArrayBuffer>)
}
function texture(data: Uint8Array<ArrayBuffer>) {
  const size = Math.sqrt(data.length / 4)
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}
// Diamond leading, in blue.
function leading() {
  const size = 256,
    data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = (i + 0.5) / size,
        v = (j + 0.5) / size
      const d = (t: number) => Math.abs((((t % 1) + 1) % 1) - 0.5) * 2
      const bar = Math.max(d(u + v), d(u - v))
      const lead = Math.min(1, Math.max(0, (bar - 0.8) / 0.06))
      const k = 4 * (j * size + i)
      data[k] = data[k + 1] = 255
      data[k + 2] = 255 * lead
      data[k + 3] = 255
    }
  return texture(data)
}

// Restore the compact attributes that Form.geometry writes. Finishes that need
// a program of their own are named after it. The others share one below.
function packed<M extends Record<Finish, T.MeshStandardMaterial>>(materials: M) {
  for (const [name, material] of Object.entries(materials)) {
    const patch = material.onBeforeCompile
    material.name ||= 'cours-' + name
    // The light bake reads the paint without the shader. Tell it that these are roots.
    material.userData.roots = true
    if (material.userData.program !== shared) material.customProgramCacheKey = () => 'cours-' + name
    material.onBeforeCompile = (s, renderer) => {
      patch.call(material, s, renderer)
      // The macro goes after the shader library, whose functions have uv parameters.
      s.vertexShader = s.vertexShader
        .replace('void main() {', `#define uv (uv*${uvSpan}.)\nvoid main() {`)
        .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=color.rgb*color.rgb;')
    }
  }
  return materials
}
const shared = 'cours'
// What each finish does to the paint, in the order of its uniform.
const shades = `
  float bloom=0.,spangle=0.,bed=0.;
  // Scanned stone under plaster, stone and thrown mortar. tone.y of plain faces
  // says how much of it they take. Coats with a relief of their own, as limewash, take none.
  float skin=finish==1?(relief>0.?0.:tone.y):finish==8?.3:0.;
  vec3 skinBump=vec3(0.);
  float skinDull=0.;
  // Brickwork in half bond, drawn from the metres in uv: u along the course and
  // v across it. Joints and bricks fade to their average before they get
  // smaller than a pixel, so that a wall far away stays calm.
  if(finish==9){
    vec2 at=vMapUv/vec2(.225,.055);
    float row=floor(at.y);
    at.x+=.5*mod(row,2.)+.07*sin(row*12.9898);
    vec2 cell=vec2(floor(at.x),row),part=fract(at);
    vec2 edge=min(part,1.-part)*vec2(.225,.055);
    float wide=max(length(dFdx(vMapUv)),length(dFdy(vMapUv)));
    vec4 kiln=fract(sin(vec4(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3)),
      dot(cell,vec2(419.2,371.9)),dot(cell,vec2(71.7,157.3))))*vec4(43758.5453,22578.1459,19642.349,31471.71));
    vec2 rough=texture2D(map,vMapUv*3.1).gg-.245;
    float d=min(edge.x,edge.y)+.006*rough.x;
    float joint=mix(1.-smoothstep(.0035-.5*wide,.0065+.5*wide,d),.2,smoothstep(.008,.026,wide));
    // A course is 5.5 cm high and needs three pixels to show its bricks one by one.
    float near=1.-smoothstep(.008,.028,wide);
    kiln=mix(vec4(.5),kiln,near);
    // Bricks of asbestos cement come out of one mould: pale, even, with a grey joint.
    bool moulded=tone.x>0.;
    // Hand-made bricks: most run from pink to orange, some are burnt blue-brown.
    vec3 fired=diffuseColor.rgb*(.74+.52*kiln.x)*mix(vec3(1.),vec3(1.12,.98,.8),kiln.y)
      *mix(vec3(1.),vec3(.97,.94,1.1),kiln.z);
    fired*=mix(.965,mix(1.,.62,smoothstep(.84,.97,kiln.w)),near);
    fired*=1.+1.3*rough.x+.6*(texture2D(map,vMapUv*.8).g-.245);
    vec3 dye=diffuseColor.rgb;
    vec3 lime=mix(diffuseColor.rgb*.75,vec3(.4,.355,.3),.6);
    if(moulded){
      fired=diffuseColor.rgb*(.95+.1*kiln.x)*mix(vec3(1.),vec3(1.02,1.,.965),kiln.y)*(1.+.5*rough.x+.35*(texture2D(map,vMapUv*.8).g-.245));
      lime=diffuseColor.rgb*tone.x;
    }
    diffuseColor.rgb=mix(fired,lime,joint);
    // Dutch brick, laid by hand: two stretchers and a header, half a repeat on in every other
    // course, in pale mortar, with a thin shade under each brick and a hole here and there (A45414S
    // at full size).
    if(tone.x<0.){
      // No course runs quite level and no two bricks are of one length.
      vec2 hand=vMapUv+vec2(.003*sin(vMapUv.y*60.+vMapUv.x*5.),
        .0014*(sin(vMapUv.x*5.+vMapUv.y*3.7)+sin(vMapUv.x*11.7-vMapUv.y*5.3+1.7)+.3*sin(vMapUv.x*31.+vMapUv.y*9.)));
      row=floor(hand.y/.055);
      float along=hand.x/.56+.5*mod(row,2.)+.012*sin(row*12.9898)+.02*sin(row*7.3+1.),
        run=fract(along)*.56,third=floor(along)*3.;
      vec4 ends=vec4(0.,.225,.45,.56)+.05*(fract(sin((third+vec4(0.,1.,2.,3.))*91.7+row*47.3)*43758.5453)-.5);
      float which=-1.;
      vec2 span_=vec2(ends.x-.11,ends.x);
      if(run>=ends.w){ which=3.; span_=vec2(ends.w,ends.w+.225); }
      else if(run>=ends.z){ which=2.; span_=ends.zw; }
      else if(run>=ends.y){ which=1.; span_=ends.yz; }
      else if(run>=ends.x){ which=0.; span_=ends.xy; }
      float long_=span_.y-span_.x;
      vec2 own=vec2(third+which,row),in_=vec2(run-span_.x,fract(hand.y/.055)*.055);
      kiln=mix(vec4(.5),fract(sin(vec4(dot(own,vec2(127.1,311.7)),dot(own,vec2(269.5,183.3)),
        dot(own,vec2(419.2,371.9)),dot(own,vec2(71.7,157.3))))*vec4(43758.5453,22578.1459,19642.349,31471.71)),near);
      float far=smoothstep(.018,.045,wide);
      vec2 side=min(in_,vec2(long_,.055)-in_)+.024*rough.x-vec2(.004,.0035)*kiln.zy;
      float inner=.016-length(max(.016-side,0.));
      joint=mix(1.-smoothstep(.003-.5*wide,.0065+.5*wide,inner),.24,far);
      // The light comes from the upper left on most plates: a thin shade below and to the right.
      vec2 rim=1.-smoothstep(vec2(.002),vec2(.004+.5*wide),abs(vec2(long_-in_.x-.007,in_.y-.007)));
      float shade=mix(max(.7*rim.x,rim.y)*clamp(.45+6.*rough.x+1.1*(kiln.z-.5),0.,1.),.13,far);
      vec2 gap=(in_-vec2(.012+.05*kiln.x,.004))/vec2(.02+.016*kiln.y,.014);
      float hole=(1.-smoothstep(.5,1.2,length(gap)))*step(1.-.2*smoothstep(.3,.5,texture2D(weather,vMapUv*.23).r),fract(kiln.w*7.3+kiln.x*3.1))*near;
      vec3 bond=vec3(.47,.39,.28)*(1.+1.4*rough.x);
      fired=dye*(.68+.24*kiln.x)*mix(vec3(1.02,.86,.87),vec3(1.09,.93,.66),kiln.y)*(1.+2.2*rough.x);
      fired*=mix(1.,.8,smoothstep(.86,.98,kiln.w)*near);
      // The paint comes in after this, and the mortar has none of it. Some was wiped over the bricks.
      float wiped=max(joint*.82,.3*smoothstep(.55,1.,kiln.z)*near);
      diffuseColor.rgb=mix(fired,bond/max(vColor.rgb,.04),wiped)*(1.-.68*shade)*mix(vec3(1.),vec3(.3,.2,.12),hole);
    }
    float stain=texture2D(weather,vec2(vSite.x-vSite.z*.83,vSite.y*.8)*.17).r;
    diffuseColor.rgb*=moulded?1.05-.13*stain:1.1-.26*stain;
    bed=(-.0045*joint+.004*rough.x+.0016*kiln.z)*near;
  }
  if(finish==1&&skin==0.){
    // Mud keeps its tone apart from its relief, see daub in fields.ts.
    vec2 coatOf=texture2D(map,vMapUv).rg;
    float lime=tone.x>.5?2.*coatOf.r-.49:coatOf.g-.245;
    float broad=texture2D(map,vMapUv*.171+.37).g-.245;
    float run=texture2D(weather,vec2((vSite.x+vSite.z*1.31)*.9,vSite.y*.055)).r;
    float cloud=texture2D(weather,vec2(vSite.x-vSite.z*.83,vSite.y*.8)*.13).r;
    // Exhibition plaster of one season. Faint runs below the copings
    // and a thin splash line, never the grime of a standing street.
    // Limewash shows no runs, only soft patches: tone.y trades one for the other.
    float wall=1.-smoothstep(.4,.8,vUp);
    float splash=wall*(1.-smoothstep(0.,.42+.3*cloud,vSite.y));
    diffuseColor.rgb*=1.+tone.x*(lime+.7*broad)-.13*(1.-tone.y)*wall*(run-.35)-(tone.x<.1?.05:.09+.1*tone.y)*(cloud-.35);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.8,.765,.7),splash*(.75-.6*tone.y));
  }
  if(finish==2||finish==7) diffuseColor.rgb*=tone.x+tone.y*texture2D(map,vMapUv).r;
  // Thrown mortar dries in faint patches and takes up earth at the foot of the wall. A fine coat
  // stays clean down to the grass (A45671S, A45638S).
  // Close to, A47999 and A48000 show an even tone with a fine relief, no stains.
  if(finish==8){
    float coat=mix(texture2D(map,vMapUv).r,texture2D(map,vMapUv.yx*.43+.31).r,.3);
    float damp=texture2D(weather,vec2(vSite.x-vSite.z*.83,vSite.y)*.21).r;
    float foot=1.-smoothstep(.05,.55+.9*damp,vSite.y);
    diffuseColor.rgb*=tone.x+tone.y*coat;
    // The light comes from above, so each clot shades the wall under it, more in a deeper coat.
    // The sky alone would leave it flat.
    // A second coat at another scale keeps the repeat of the map out of sight.
    // The ripples of a brushed coat are about twice as wide as high (A45637).
    vec2 coat_=vMapUv*(tone.y<.3?vec2(.65,1.25):vec2(1.));
    vec2 over_=vec2(coat_.x*.73+coat_.y*.11,coat_.y*.73-coat_.x*.11)+.37;
    float turn=smoothstep(.3,.46,damp);
    float here=mix(texture2D(map,coat_).g,texture2D(map,over_).g,turn);
    float above=mix(texture2D(map,coat_+vec2(0.,.013)).g,texture2D(map,over_+vec2(0.,.011)).g,turn);
    float under=smoothstep(.02,.3,above-here)-.35*smoothstep(.02,.3,here-above);
    float hollow=smoothstep(.5,.2,here);
    // A brush drew the fine coat out in close ripples, their crests as light as their hollows are
    // dark (A45637). Steps like those of thrown mortar left single black pits in it.
    if(tone.y<.3){ under=clamp(4.4*(above-here),-.9,.9); hollow=0.; }
    diffuseColor.rgb*=1.-(.55*under+.16*hollow)*clamp(.5*relief-.1,0.,1.)*(1.-vUp);
    float blotch=texture2D(weather,vec2(vSite.x+vSite.z*.79,vSite.y*1.1)*.83).r+.6*texture2D(weather,vec2(vSite.z-vSite.x*.71,vSite.y)*2.3).r;
    // Fine roughcast keeps an even tone, in the sun and in the shade (A45638S).
    // A coat thrown by several hands dries pale and dark by the half metre (A45711S).
    // The clots of the village church stand on one even tone (A47985).
    float cloudy=tone.y<.3||relief>2.?.28:tone.y>.305&&tone.y<.33?2.4:1.;
    diffuseColor.rgb*=1.-cloudy*(.22*(damp-.35)+.14*(blotch-.56));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.7,.61),foot*(tone.y<.3?.12:.8));
  }
  if(skin>0.){
    vec3 out_=normalize(vNormal)*mat3(viewMatrix);
    float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
    // Coloured paint covers the grain more than lime wash does.
    skin*=mix(.35,1.,1.-smoothstep(.35,.7,(hi-lo)/max(hi,.02)));
    isTrowelled=finish==1&&tone.y<.9?1.:0.;
    // Fine roughcast is one even sheet, without clouds (A45637, A45638S, A47999).
    if(finish==8&&(tone.y<.3||relief>2.)) stainShare=.08;
    if(finish==8&&tone.y<.3) usedShare=.15;
    stoneSkin(stoneScans,wear,vSite,out_,vec2(0.),skin,diffuseColor.rgb,skinBump,skinDull);
    skinDull*=skin;
    // Edges lose their paint first, and here and there a corner of plaster.
    float chip,edge=wornEdge(stoneScans,vSite,out_,chip);
    diffuseColor.rgb*=1.+.08*edge-.38*chip;
    skinBump+=chip*.5*vec3(0.,-1.,0.);
  }
  if(skin<=0.&&(finish==1||finish==8||finish==9)){
    vec3 out_=normalize(vNormal)*mat3(viewMatrix),wx=dFdx(vSite),wy=dFdy(vSite);
    // The nearest of three fixed planes. A direction taken from the face itself swings with every
    // swell of a hand-laid wall, and far from the middle of the fair that drew the stains out in worms.
    vec3 along=abs(out_.x)>abs(out_.z)&&abs(out_.y)<=.72?vec3(0.,0.,1.):vec3(1.,0.,0.),across=abs(out_.y)>.72?vec3(0.,0.,1.):vec3(0.,1.,0.);
    // Mud dries in patches a pace wide, dark and pale (A45405).
    stainShare=finish==1&&tone.x>.8?1.:finish==1?(tone.x<.1?.1:.36):tone.y<.3||relief>2.?.08:.4;
    wornStone(stoneScans,vSite,out_,vec2(dot(vSite,along),dot(vSite,across)),vec2(dot(wx,along),dot(wx,across)),vec2(dot(wy,along),dot(wy,across)),
      max(length(wx),length(wy)),diffuseColor.rgb);
    float chip,edge=wornEdge(stoneScans,vSite,out_,chip);
    diffuseColor.rgb*=1.+.05*edge-.25*chip;
  }
  // A season of shoes: long marks the way people walk, and dust between them.
  if(finish==7){
    float tread=texture2D(map,vMapUv*vec2(.29,.041)).b*.6+texture2D(map,vMapUv*vec2(.11,.023)+.3).b*.4;
    diffuseColor.rgb*=1.1-.42*smoothstep(.42,.78,tread);
  }
  if(finish==5) diffuseColor.rgb*=texture2D(map,vMapUv).rgb;
  if(finish==3){
    float ash=texture2D(map,vMapUv).g-.245;
    float kiln=texture2D(map,vMapUv*.21).g-.245;
    diffuseColor.rgb*=1.+1.1*ash+.8*kiln;
  }
  // Weathered zinc: a dull grey bloom, darker where water runs down the
  // slope (uv.x) and lighter carbonate where it dries.
  if(finish==4){
    spangle=texture2D(map,vMapUv*1.9).g-.245;
    bloom=texture2D(weather,vMapUv*vec2(.31,.37)+.13).r-.35;
    float runs=texture2D(weather,vMapUv*vec2(.09,1.7)).r-.35;
    // Water runs only where uv.x leads down. Sheets on a wall lie the other way, and are clouded
    // in soft patches instead (A47889).
    vec3 zincX=dFdx(vViewPosition),zincY=dFdy(vViewPosition);
    vec3 along=zincX*dFdy(vMapUv.y)-zincY*dFdx(vMapUv.y);
    float down=smoothstep(.1,.3,abs(dot(along,viewMatrix[1].xyz))/(length(along)+1e-9));
    float cloud=texture2D(map,vMapUv.yx*.47+.31).g-.245;
    // Close to, a sheet is marbled a hand wide, with paler smears where hands and rain wiped it.
    float marbled=texture2D(weather,vMapUv*vec2(1.9,2.3)+.61).r-.3;
    float wiped=smoothstep(.56,.8,texture2D(weather,vMapUv*vec2(.55,2.6)+.27).r);
    diffuseColor.rgb*=1.+.5*spangle+.55*bloom-.42*runs*down+(1.2*cloud+.7*marbled+.3*wiped)*(1.-down);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.41,.40),clamp(.9*bloom+.12,0.,.4));
  }
  float timberRough=0.;
  float joint=0.;
  vec3 timberSlope=vec3(0.);
  if(finish==6){
    // Every part is cut from a tree: x runs up the trunk, y and z across it.
    vec3 tree=vTree.xyz*${treeSpan}.;
    vec3 treeX=dFdx(tree),treeY=dFdy(tree);
    vec3 cut=normalize(cross(treeX,treeY)+1e-12);
    float px=max(length(treeX),length(treeY));
    bool flat0=abs(cut.y)>abs(cut.z);
    float id=vTree.w;
    vec2 size=vec2(1./1.83,1./.915);
    vec2 at=vec2(tree.x,flat0?tree.z:tree.y)*size;
    at.y*=fract(id*7.)<.5?-1.:1.;
    at+=vec2(id*13.,id*29.);
    vec2 atX=vec2(treeX.x,flat0?treeX.z:treeX.y)*size,atY=vec2(treeY.x,flat0?treeY.z:treeY.y)*size;
    vec3 figure=textureGrad(map,at,atX,atY).rgb;
    figure*=4.*figure;
    // Boards of one stack differ in depth of colour, and each a little along it.
    float drift=texture2D(weather,vec2(tree.x*.23+id*5.,tree.y*.9+id*3.)).r-.35;
    diffuseColor.rgb*=pow(max(figure,vec3(.02)),vec3(tone.x))*(1.+.22*(fract(id*41.)-.5)+.22*drift);
    float pore=clamp(1.-figure.g,-.4,.6);
    // Sawn across: rings about the heart, darker and duller than the face.
    float sawn=smoothstep(.45,.75,abs(cut.x));
    if(sawn>0.){
      vec2 p=tree.yz;
      float wander=texture2D(weather,p*2.1+id).r;
      float ring=(length(p)+.006*wander)/.0031;
      float early=smoothstep(.35,.0,fract(ring))*(1.-smoothstep(.0007,.002,px));
      float ray=texture2D(map,vec2(length(p)*.3,atan(p.y,p.x)*3.)).g*2.;
      vec3 across=vec3(.62,.56,.50)*(1.-.42*early)*(.55+.45*ray);
      diffuseColor.rgb*=mix(vec3(1.),across/max(pow(max(figure,vec3(.02)),vec3(tone.x)),vec3(.05)),sawn);
      pore=mix(pore,.35+.3*early,sawn);
    }
    // Joints between blocks of parquet. uv is the place within one block.
    if(vMapUv.y>=7.5){
      vec2 block=vec2(vMapUv.x,vMapUv.y-8.);
      vec2 bx=dFdx(block),by=dFdy(block);
      vec2 step1=vec2(length(vec2(bx.x,by.x)),length(vec2(bx.y,by.y)));
      vec2 metres=vec2(length(vec2(treeX.x,treeY.x)),length(flat0?vec2(treeX.z,treeY.z):vec2(treeX.y,treeY.y)))/max(step1,vec2(1e-7));
      vec2 edge=min(block,1.-block)*metres;
      vec2 wide=max(vec2(.0005),.6*step1*metres);
      vec2 line=(1.-smoothstep(wide*.6,wide*1.4,edge))*.0005/wide;
      joint=max(line.x,line.y);
      // Some joints are packed with pale dust, others stand open and black.
      float packed=smoothstep(.3,.62,texture2D(weather,vSite.xz*.9+.4).r+.3*(fract(id*17.)-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.8*joint),vec3(.20,.18,.15),.55*joint*packed);
    }
    // Hands and clothes polish the wood, dust and old wax dull the corners.
    float touched=vColor.a*2.-1.;
    float smear=texture2D(weather,vSite.xz*1.7+vSite.y*vec2(1.3,.7)).r-.35;
    float grime=max(0.,-touched);
    // Pale oak soon shows where it was opened: brown streaks of open pores that run
    // for a hand's length, silver flecks across them, and skin and cloth darkening
    // what is used most. Bog oak is too black for any of it.
    float timberGloss=0.;
    float blond=smoothstep(.12,.32,vColor.g)*step(vMapUv.y,7.5)*(1.-sawn);
    if(blond>0.){
      vec2 run=vec2(tree.x,flat0?tree.z:tree.y)+id*vec2(3.1,1.7);
      float fineness=1.-smoothstep(.0012,.006,px);
      float streak=texture2D(weather,run*vec2(.55,17.)).r-.35,thread=texture2D(weather,run*vec2(1.7,61.)+.3).r-.35;
      float fleck=smoothstep(.62,.8,texture2D(weather,run.yx*vec2(5.,9.)+.7).r);
      float brown=clamp(.46+1.9*streak+2.2*thread*fineness+.9*drift,0.,1.);
      diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.18,1.14,1.09),vec3(.50,.40,.30),brown),blond);
      timberGloss=blond*.13;
      diffuseColor.rgb*=1.+.16*blond*fleck*fineness;
      float held=max(0.,touched)*clamp(.45+1.6*smear,0.,1.);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.60,.49),.8*blond*held);
    }
    diffuseColor.rgb*=mix(vec3(1.),vec3(.24,.21,.19),grime*clamp(.9+smear,0.,1.));
    timberRough=clamp(tone.y+.35*pore+.30*smear+.25*grime-.22*max(0.,touched)-timberGloss,.16,1.);
    // A summer of shoes on the parquet: grit walked in from the garden lies as a
    // grey film across all blocks alike, thinnest where most feet pass, with
    // scratches of hobnails in it. A block never lies quite level with the next.
    vec3 laid=vec3(0.);
    if(vMapUv.y>=7.5){
      float broad=texture2D(weather,vSite.xz*.31+.17).r,patch1=texture2D(weather,vSite.zx*1.3+.6).r,fine=texture2D(weather,vSite.xz*6.7).r;
      float film=clamp(.30+1.3*(broad-.35)+1.2*(patch1-.35)+.9*(fine-.35),.03,.8);
      float seen=1.-smoothstep(.0008,.005,px),score=0.;
      if(seen>0.)
      for(int k=0;k<3;k++){
        float turn=float(k)*2.1+.6; vec2 way=vec2(cos(turn),sin(turn));
        vec2 g=vec2(dot(vSite.xz,way),dot(vSite.xz,vec2(-way.y,way.x)))*vec2(5.5,31.)+float(k)*7.3;
        g.x+=.5*floor(g.y);
        vec4 dice1=fract(sin(vec4(dot(floor(g),vec2(127.1,311.7)),dot(floor(g),vec2(269.5,183.3)),dot(floor(g),vec2(419.2,371.9)),dot(floor(g),vec2(71.7,157.3))))*43758.5453);
        vec2 c=fract(g)-.5;
        // Curved a little, tapering to both ends.
        float off=abs(c.y-.5*(dice1.x-.5)-1.1*(dice1.y-.5)*c.x-1.6*(dice1.z-.5)*c.x*c.x)/31.;
        float half1=.0007*(1.-4.*c.x*c.x)*step(.68,dice1.w);
        score=max(score,(1.-smoothstep(half1,half1+.0006+px,off))*step(.0001,half1)*(.4+.6*dice1.x));
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.150,.128,.099)*(.8+.6*fine),film*(1.-.95*grime));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.24,.20),.6*score*seen*smoothstep(.22,.5,patch1));
      timberRough=clamp(timberRough+.42*film-.06+.2*score*seen,.2,1.);
      laid=vec3(fract(id*53.)-.5,0.,0.)*.012+vec3(0.,0.,fract(id*97.)-.5)*.022;
    }
    // Open pores and raised fibre, then the slow waves a plane leaves.
    float close=1.-smoothstep(.0008,.003,px);
    vec2 stepX=vec2(0.,.0011),stepZ=vec2(.002,0.);
    float here=figure.g;
    float over=textureGrad(map,at+stepX,atX,atY).g;
    over*=4.*over;
    float slant=(over-here)*relief*close*(1.-sawn);
    timberSlope=(flat0?vec3(0.,0.,1.):vec3(0.,1.,0.))*slant*(fract(id*7.)<.5?1.:-1.)+laid;
  }`
export type CoursMaterials = Record<Finish, T.Material>
export function coursMaterials(finishes: Finishes): CoursMaterials {
  // Both thrown plasters read one map.
  const pebbled = slowField('pebbles', pebbles)
  // One program for most finishes, with the finish chosen by a uniform. Chrome on
  // a Mac keeps only so many programs ready, so they are shared where they can be.
  type Look = {
    kind:
      'plain' | 'lime' | 'toned' | 'tile' | 'zinc' | 'print' | 'timber' | 'drugget' | 'thrown' | 'brick'
    map?: T.Texture
    // Repeats of the map in a metre, and how its tone and relief are applied.
    scale?: [number, number]
    tone?: [number, number]
    relief?: number
  }
  const kinds: Look['kind'][] = [
    'plain',
    'lime',
    'toned',
    'tile',
    'zinc',
    'print',
    'timber',
    'drugget',
    'thrown',
    'brick',
  ]
  const finish = (
    { kind, map = finishes.stucco.map!, scale = [1, 1], tone = [0, 0], relief = 0 }: Look,
    options: T.MeshStandardMaterialParameters,
  ) => {
    const m = new T.MeshStandardMaterial({
      vertexColors: true,
      map,
      normalMap: finishes.stucco.normalMap,
      normalScale: new T.Vector2(0, 0),
      ...options,
    })
    m.userData.program = shared
    // What the shader below makes of the paint on average, for the light bake.
    // Lime, tiles and zinc only stray about their own mean.
    m.userData.shade = ([r, g]: number[]) =>
      kind === 'print'
        ? undefined
        : kind === 'timber'
          ? (4 * g * g) ** tone[0]
          : kind === 'toned' || kind === 'drugget' || kind === 'thrown'
            ? tone[0] + tone[1] * r
            : 1
    m.customProgramCacheKey = () => shared
    m.onBeforeCompile = (s) => {
      s.uniforms.weather = { value: finishes.smudge }
      s.uniforms.stoneScans = { value: finishes.facade.stone }
      s.uniforms.wear = { value: finishes.facade.wear }
      s.uniforms.finish = { value: kinds.indexOf(kind) }
      s.uniforms.repeats = { value: new T.Vector2(...scale) }
      s.uniforms.tone = { value: new T.Vector2(...tone) }
      s.uniforms.relief = { value: relief }
      s.vertexShader =
        'attribute vec4 grain;uniform vec2 repeats;varying vec4 vTree;varying vec3 vSite;varying float vUp;\n' +
        s.vertexShader
          .replace(
            '#include <uv_vertex>',
            '#include <uv_vertex>\nvMapUv=uv*repeats;vNormalMapUv=vMapUv;',
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>${siteOf('vSite')}vUp=abs(normal.y);vTree=grain;`,
          )
      s.fragmentShader =
        'uniform sampler2D weather;uniform int finish;uniform vec2 tone;uniform float relief;varying vec4 vTree;varying vec3 vSite;varying float vUp;\nuniform sampler2D stoneScans,wear;\n' +
        scanGLSL +
        '\n' +
        s.fragmentShader
          .replace(
            'void main() {',
            T.ShaderChunk.bumpmap_pars_fragment
              .replace('#ifdef USE_BUMPMAP', '#if 1')
              .replace('uniform sampler2D bumpMap;', '')
              .replace('uniform float bumpScale;', '')
              .replaceAll('bumpMap', 'map')
              .replaceAll('vBumpMapUv', 'vMapUv')
              .replaceAll('bumpScale', 'relief')
              .replaceAll(').x', ').g') + '\nvoid main() {',
          )
          .replace('#include <map_fragment>', shades)
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
            if(finish==2||finish==7||finish==8||(finish==1&&relief>0.)) normal=perturbNormalArb(-vViewPosition,normal,dHdxy_fwd(),faceDirection);
            normal=normalize(normal+mat3(viewMatrix)*skinBump);
            if(finish==9) normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(bed),dFdy(bed)),faceDirection);
            if(finish==6){
              // Turn the slope from the board's axes into the view, using how
              // both change across the screen.
              vec3 du=dFdx(vTree.xyz)*${treeSpan}.,dv=dFdy(vTree.xyz)*${treeSpan}.;
              vec3 pu=dFdx(-vViewPosition),pv=dFdy(-vViewPosition);
              float uu=dot(du,du),uv0=dot(du,dv),vv=dot(dv,dv),det=max(uu*vv-uv0*uv0,1e-20);
              float a=dot(du,timberSlope),b=dot(dv,timberSlope);
              // A thin offcut can lose one of its two directions to rounding.
              if(det>1e-3*uu*vv) normal=normalize(normal-(pu*(vv*a-uv0*b)+pv*(uu*b-uv0*a))/det);
            }`,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
            if(skin>0.) roughnessFactor=clamp(roughnessFactor+skinDull,.4,1.);
            if(finish==4) roughnessFactor=clamp(roughnessFactor+.4*bloom+.3*spangle,.56,.9);
            if(finish==6) roughnessFactor=timberRough;`,
          )
    }
    return m
  }
  // Lime, cement and stone. `scan` is the share of the scanned stone they show, see
  // stoneSkin. Mud takes none and has its own ridges, `mottling` deep.
  const render = (scale: number, mottling: number, scan: number, roughness: number, rough = {}) => {
    const m = finish(
      { kind: 'lime', scale: [scale, scale], tone: [mottling, scan], ...rough },
      { roughness },
    )
    m.color.setScalar(0.8)
    return m
  }
  const plaster = render(1.05, 0, 0.8, 0.93)
  const roughcast = finish(
    { kind: 'thrown', map: pebbled, scale: [1.11, 1.11], tone: [0.75, 0.48], relief: 1.15 },
    { roughness: 0.95 },
  )
  // Roughcast flicked from a machine in even clots of 1 to 2 cm, close together, as on the Maison de
  // Tous (A45438, A47995).
  const tyrol = finish(
    { kind: 'thrown', map: pebbled, scale: [3.3, 3.3], tone: [0.75, 0.46], relief: 1.25 },
    { roughness: 0.95 },
  )
  // The same in clots of 2 to 3 cm, on the column there and the piers between its windows.
  const clotted = finish(
    { kind: 'thrown', map: pebbled, scale: [2.1, 2.1], tone: [0.75, 0.46], relief: 1.5 },
    { roughness: 0.95 },
  )
  // Coarse mud render, trowelled on by hand.
  const mud = render(0.59, 0.9, 0, 0.97, { map: slowField('daub', daub), relief: 1.9 })
  const limewash = render(0.385, 0.2, 0, 0.94, {
    map: texture(beforehand('floated')),
    relief: 2.4,
    tone: [0.2, 0.9],
  })
  // Fine plaster floated smooth and even, as on the arcade of Saint-Pons (the scan of A45606S).
  const gypsum = render(0.385, 0.05, 0, 0.94, {
    map: texture(beforehand('floated')),
    relief: 0.8,
    tone: [0.05, 0.9],
  })
  // Whitewashed roughcast with a finer grain, as on the Spanish pavilion. The tone
  // leaves the paint as it is on average, so that lime wash stays below real white paint.
  // Its grain also shows in the shade, in lumps of 2 cm (A45637).
  const stucco = finish(
    { kind: 'thrown', map: pebbled, scale: [2.1, 2.1], tone: [0.8, 0.23], relief: 1.2 },
    { roughness: 0.95 },
  )
  // Lime thrown on by hand in thick clots, with dark pits between them, as on the village church.
  const spatter = finish(
    { kind: 'thrown', map: pebbled, scale: [1.1, 1.1], tone: [0.74, 0.46], relief: 2.4 },
    { roughness: 0.96 },
  )
  // The same throw a little finer and in pale and dark patches, as on the front of Morancé (A45711S).
  const patchy = finish(
    { kind: 'thrown', map: pebbled, scale: [1.9, 1.9], tone: [0.82, 0.32], relief: 1.65 },
    { roughness: 0.96 },
  )
  const stone = render(1.7, 0, 1, 0.86)
  const wood = finish(
    {
      kind: 'toned',
      map: texture(beforehand('grain')),
      scale: [0.625, 2.5],
      tone: [0.32, 1.25],
      relief: 1.1,
    },
    { roughness: 0.82 },
  )
  // Solid oak, plain or black from centuries in a river. The paint gives the
  // colour, the scan its figure. See Form.board for how a part gets its grain.
  const oak = finish(
    { kind: 'timber', map: finishes.oak, tone: [0.45, 0.42], relief: 0.35 },
    { roughness: 0.5 },
  )
  const weave = finish(
    { kind: 'toned', map: texture(wicker()), scale: [2.1, 2.1], tone: [0.2, 1.35], relief: 1.6 },
    { roughness: 0.78 },
  )
  const drugget = finish(
    {
      kind: 'drugget',
      map: texture(beforehand('drugget')),
      scale: [4.2, 4.2],
      tone: [0.15, 1.75],
      relief: 1.2,
    },
    { roughness: 1 },
  )
  const tile = finish({ kind: 'tile', scale: [2.3, 2.3] }, { roughness: 0.52, metalness: 0.02 })
  // Thick wet-looking glaze that ran down in the kiln, on columns and glazed figures.
  const glaze = finish({ kind: 'tile', scale: [6.5, 0.7] }, { roughness: 0.17, metalness: 0.02 })
  const metal = finish({ kind: 'plain' }, { roughness: 0.55, metalness: 0.35 })
  const zinc = finish({ kind: 'zinc' }, { roughness: 0.7, metalness: 0.4 })
  const glass = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.07,
    metalness: 0,
    envMapIntensity: 1.5,
  })
  const lattice = new T.MeshStandardMaterial({
    vertexColors: true,
    map: leading(),
    roughness: 0.1,
    metalness: 0,
    envMapIntensity: 1.7,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    // The far facets first, then the near ones, or the far side would be
    // painted over the bright facets in front.
    forceSinglePass: false,
  })
  lattice.onBeforeCompile = leadedGlass
  // The bake lets the day through this glass, and it is drawn as bright as that day makes it.
  const milk = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    emissive: 0xfff6e8,
    emissiveIntensity: 0.3,
    side: T.DoubleSide,
  })
  milk.userData = { sheer: true, albedo: [0.62, 0.52, 1] }
  glass.onBeforeCompile = windowGlass
  // Old window glass, almost clear, faintly rippled.
  const pane = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.05,
    metalness: 0,
    envMapIntensity: 1.2,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  // Clean glass scatters next to nothing. White panes in the sun looked milky.
  pane.color.setScalar(0.15)
  pane.onBeforeCompile = plateGlass
  const leaf = finish({ kind: 'plain' }, { roughness: 0.62, side: T.DoubleSide })
  // Such a shape is a mass of loose leaves (src/renderer/looks.ts).
  leaf.userData.loose = true
  // Hung cloths, all on one picture. See tools/britain_cloth.py.
  const prints = new T.Texture(standIn(0x8a7a66))
  prints.colorSpace = T.SRGBColorSpace
  prints.anisotropy = 8
  prints.needsUpdate = !!prints.image
  if (prints.image)
    void fetchPicture(prints, './paintings/britain-cloth.webp').catch((e) => console.warn(e))
  const cloth = finish({ kind: 'print', map: prints }, { roughness: 0.96, side: T.DoubleSide })
  const brick = finish({ kind: 'brick' }, { roughness: 0.9 })
  // Pale bricks of asbestos cement, as on Guimard's town hall. The tone is that of the joint.
  const cladding = finish({ kind: 'brick', tone: [0.6, 0] }, { roughness: 0.88 })
  // Level joints raked out, as on Staal's pavilion.
  const raked = finish({ kind: 'brick', tone: [-1, 0] }, { roughness: 0.92 })
  return packed({
    brick,
    raked,
    cladding,
    plaster,
    limewash,
    gypsum,
    roughcast,
    tyrol,
    clotted,
    mud,
    stucco,
    spatter,
    patchy,
    stone,
    wood,
    oak,
    weave,
    drugget,
    tile,
    glaze,
    metal,
    zinc,
    glass,
    lattice,
    milk,
    pane,
    leaf,
    cloth,
  })
}
