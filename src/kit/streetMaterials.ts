import { Pictures } from '../renderer/pictures.ts'
import { tetardDoor } from '../places/bridge/shops/tetard.ts'
import veneerURL from '../places/bridge/shops/rosewood.webp?url'
import { renderStatic } from '../renderer/staticBatches.ts'
import { skyChart } from '../renderer/sky.ts'
import diningURL from '../places/quays/dining-field.webp?url'
import type { ProbeLayout } from '../renderer/probeAtlas'
import acropoleURL from '../places/bridge/shops/acropole.webp?url'
import bannerURL from './flags/badges.webp?url'
import { createSoffitPaint } from '../places/bridge/shops/soffitPaint'
import paintURL from '../places/pomone/pomoneGold.png?url'
import pomoneFloorURL from '../places/pomone/floor.webp?url'
import pomoneRoomsURL from '../places/pomone/rooms.webp?url'
import fasciaURL from '../places/galerie/fascia.webp?url'
import fasciaReliefURL from '../places/galerie/fascia-relief.webp?url'
import { aisleChart } from '../places/pomone/pomoneSeats.ts'
import { floorSky, pavementReturn } from '../renderer/roomLight.ts'
import aisleSkyURL from '../baked/aisle-sky.png?url'
import landingSkyURL from '../baked/landing-sky.png?url'
// Inside the page's own code. The browser puts pictures that a page asks for by themselves last, and
// the whole fair waited for these few lines.
import silkURL from '../places/bridge/shops/poiretSilk.svg?inline'
import deckSkyURL from '../baked/deck-sky.png?url'
import fanSkyURL from '../baked/amours-sky.png?url'
import { signFinishes } from '../places/bridge/shops/signShadow.ts'
import { boards, signDepth } from '../places/bridge/shops/simultaneName.ts'
import stockURL from '../places/bridge/shops/simultane.bin?url'
import printsURL from '../places/bridge/shops/simultane.webp?url'
import { weilSetback } from '../places/bridge/shops/weilPlan.ts'
import weilURL from '../places/bridge/shops/weil.bin?url'
import weilPrintsURL from '../places/bridge/shops/weil.webp?url'
import enamelURL from '../places/bridge/shops/enamel.bin?url'
import enamelPrintsURL from '../places/bridge/shops/enamel.webp?url'
import batikURL from '../places/bridge/shops/batik.bin?url'
import batikPrintsURL from '../places/bridge/shops/batik.webp?url'
import { atelier } from '../places/bridge/shops/batikPlan.ts'
import cecilURL from '../places/bridge/shops/cecil.bin?url'
import cecilPrintsURL from '../places/bridge/shops/cecil.webp?url'
import jourdainURL from '../places/bridge/shops/jourdain.bin?url'
import jourdainPrintsURL from '../places/bridge/shops/jourdain.webp?url'
import beckerURL from '../places/bridge/shops/becker.bin?url'
import gimelURL from '../places/bridge/shops/gimel.bin?url'
import gimelPrintsURL from '../places/bridge/shops/gimel.webp?url'
import linaURL from '../places/bridge/shops/lina.bin?url'
import linaPrintsURL from '../places/bridge/shops/lina.webp?url'
import beckerPrintsURL from '../places/bridge/shops/becker.webp?url'
import reineURL from '../places/bridge/shops/reine.bin?url'
import acropoleGoodsURL from '../places/bridge/shops/acropole.bin?url'
import acropolePrintsURL from '../places/bridge/shops/acropoleGoods.webp?url'
import tetardURL from '../places/bridge/shops/tetard.bin?url'
import tetardPrintsURL from '../places/bridge/shops/tetard.webp?url'
import alexandreURL from '../places/bridge/shops/alexandre.bin?url'
import alexandrePrintsURL from '../places/bridge/shops/alexandre.webp?url'
import fallsURL from '../places/bridge/shops/curtains.bin?url'
import dumasURL from '../places/bridge/shops/dumas.bin?url'
import dumasPrintsURL from '../places/bridge/shops/dumas.webp?url'
import siegelURL from '../places/bridge/shops/siegel.bin?url'
import siegelPrintsURL from '../places/bridge/shops/siegel.webp?url'
import reinePrintsURL from '../places/bridge/shops/reine.webp?url'
import pleyelURL from '../places/bridge/shops/pleyel.bin?url'
import pleyelPrintsURL from '../places/bridge/shops/pleyel.webp?url'
import herbstURL from '../places/bridge/shops/herbst.bin?url'
import herbstPrintsURL from '../places/bridge/shops/herbst.webp?url'
import kissURL from '../places/bridge/shops/kiss.bin?url'
import kissPrintsURL from '../places/bridge/shops/kiss.webp?url'
import maxURL from '../places/bridge/shops/max.bin?url'
import maxPrintsURL from '../places/bridge/shops/max.webp?url'
import { salon } from '../places/bridge/shops/maxPlan.ts'
import {
  enamelFinishes,
  cecilFinishes,
  jourdainFinishes,
  beckerFinishes,
  gimelFinishes,
  linaFinishes,
  pleyelFinishes,
  reineFinishes,
  siegelFinishes,
  dumasFinishes,
  alexandreFinishes,
  acropoleFinishes,
  tetardFinishes,
  stockScale,
  herbstFinishes,
  kissFinishes,
  loadStock,
  batikFinishes,
  maxFinishes,
  weilFinishes,
} from '../places/bridge/shops/shopStock.ts'
import linaSkyURL from '../baked/lina-sky.png?url'
import { reflectedCity, roughPlants } from './kit'
import { reflectedGround, front } from '../ground/ground'
import { scans } from '../ground/masonry.ts'
import { mineral } from '../renderer/mineral'
import { groundTextures } from '../ground/textures'
import { brickMaterial, inPanel } from '../renderer/brick.ts'
import { loadFacade } from '../renderer/facade.ts'
import liftAtlas from '../places/south/liftAtlas.json' with { type: 'json' }
import * as T from 'three'
import { cathedralGlass } from '../places/south/cathedralGlass.ts'
import { sevresMarble } from '../places/south/sevresMarble.ts'
import { mirrorStreet, polishScans } from '../places/south/galleryPolish.ts'
import { viewTarget } from '../renderer/viewTarget.ts'
import { bentGlass } from '../renderer/glass.ts'
import { cutting } from '../renderer/cutting'
import { reflectedRow } from '../renderer/detail'
import {
  deck,
  deckSlope,
  portals,
  groundHeight,
  westAxis,
  galleryAt,
  eastAxis,
  eastCentral,
  redfernSite,
} from '../world/model'
import { delzaFrame } from '../places/bridge/shops/drapery'
import { acropoleZ } from '../places/bridge/shops/boutiques'
import { loadFalls, type Fall } from '../places/bridge/shops/closedShops.ts'
import { archChart, archTile } from '../places/bridge/galleryOrnament.ts'
import { pomoneReceiver } from '../light/walkProbes.ts'

export async function streetMaterials(
  coats = loadFacade(),
  displays: Partial<
    Record<
      | 'simultane'
      | 'weil'
      | 'emailles'
      | 'max'
      | 'batik'
      | 'herbst'
      | 'cecil'
      | 'jourdain'
      | 'becker'
      | 'gimel'
      | 'lina'
      | 'pleyel'
      | 'reine'
      | 'siegel'
      | 'dumas'
      | 'alexandre'
      | 'acropole'
      | 'tetard'
      | 'kiss',
      ReturnType<typeof loadStock>
    >
  > & { falls?: Fall[] } = {},
) {
  const loader = new Pictures()
  async function image(name: string, color = true, whole = false) {
    const map = await loader.loadAsync('./bridge/' + name + '.jpg', undefined, true, whole)
    if (color) map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return map
  }
  async function scan(name: string, strength: number) {
    const [map, normalMap, arm] = await Promise.all([
      image(name + '-Diffuse'),
      image(name + '-nor_gl', false),
      image(name + '-arm', false),
    ])
    for (const t of [map, arm, normalMap]) t.wrapS = t.wrapT = T.RepeatWrapping
    const mat = new T.MeshStandardMaterial({
      map,
      normalMap,
      aoMap: arm,
      roughnessMap: arm,
      normalScale: new T.Vector2(strength, strength),
    })
    mat.aoMapIntensity = 1.1
    return mat
  }
  const [
    soffitPaint,
    stucco,
    groundMaps,
    sky,
    painted,
    veins,
    polish,
    smudge,
    satin,
    oak,
    linaStock,
    linaSky,
    fanSky,
    deckSky,
    silk,
    landingSky,
    aisleSky,
    banner,
    pomonePaint,
    fascia,
    fasciaRelief,
    diningField,
    veneer,
    facade,
    galleryStone,
    brickwork,
    liftwork,
    sevresVeins,
    sevresTiles,
    simultane,
    weil,
    emailles,
    max,
    batik,
    herbst,
    cecil,
    jourdain,
    becker,
    gimel,
    pleyel,
    siegel,
    dumas,
    alexandre,
    acropole,
    tetard,
    reine,
    kiss,
    castNormals,
    castTone,
    archNormals,
    archTone,
    pierNormals,
    pierTone,
    mosaicFloor,
    roomCloth,
    falls,
  ] = await Promise.all([
    createSoffitPaint(),
    scan('stucco', 0.45),
    groundTextures(),
    // The light of the sky is measured from it.
    image('skies', true, true),
    loader.loadAsync(acropoleURL),
    image('Marble006'),
    image('Marble006-roughness', false),
    image('SurfaceImperfections001', false),
    image('Metal032', false),
    loader.loadAsync('./bridge/oak.webp'),
    displays.lina ?? loadStock(loader, linaURL, linaPrintsURL, 'Lina Mouton', linaFinishes),
    loader.loadAsync(linaSkyURL),
    loader.loadAsync(fanSkyURL),
    loader.loadAsync(deckSkyURL),
    loader.loadAsync(silkURL),
    loader.loadAsync(landingSkyURL),
    loader.loadAsync(aisleSkyURL),
    loader.loadAsync(bannerURL),
    loader.loadAsync(paintURL),
    loader.loadAsync(fasciaURL),
    loader.loadAsync(fasciaReliefURL),
    loader.loadAsync(diningURL),
    loader.loadAsync(veneerURL),
    coats,
    loader.loadAsync('./south/gallery.webp'),
    loader.loadAsync('./south/brick.webp'),
    loader.loadAsync('./south/lifts.webp'),
    loader.loadAsync('./south/sevres.webp'),
    loader.loadAsync('./south/sevres-floor.webp'),
    displays.simultane ?? loadStock(loader, stockURL, printsURL),
    displays.weil ?? loadStock(loader, weilURL, weilPrintsURL, 'Weil', weilFinishes),
    displays.emailles ?? loadStock(loader, enamelURL, enamelPrintsURL, 'Émaillés', enamelFinishes),
    displays.max ?? loadStock(loader, maxURL, maxPrintsURL, 'MAX', maxFinishes),
    displays.batik ?? loadStock(loader, batikURL, batikPrintsURL, 'Batik', batikFinishes),
    displays.herbst ?? loadStock(loader, herbstURL, herbstPrintsURL, 'Herbst', herbstFinishes),
    displays.cecil ?? loadStock(loader, cecilURL, cecilPrintsURL, 'Cécil', cecilFinishes),
    displays.jourdain ?? loadStock(loader, jourdainURL, jourdainPrintsURL, 'Jourdain', jourdainFinishes),
    displays.becker ?? loadStock(loader, beckerURL, beckerPrintsURL, 'Becker', beckerFinishes),
    displays.gimel ?? loadStock(loader, gimelURL, gimelPrintsURL, 'Gimel', gimelFinishes),
    displays.pleyel ?? loadStock(loader, pleyelURL, pleyelPrintsURL, 'Pleyel', pleyelFinishes),
    displays.siegel ?? loadStock(loader, siegelURL, siegelPrintsURL, 'Siégel', siegelFinishes),
    displays.dumas ?? loadStock(loader, dumasURL, dumasPrintsURL, 'Dumas', dumasFinishes),
    displays.alexandre ??
      loadStock(loader, alexandreURL, alexandrePrintsURL, 'Alexandre', alexandreFinishes),
    displays.acropole ??
      loadStock(loader, acropoleGoodsURL, acropolePrintsURL, 'Acropole', acropoleFinishes),
    displays.tetard ?? loadStock(loader, tetardURL, tetardPrintsURL, 'Tétard', tetardFinishes),
    displays.reine ?? loadStock(loader, reineURL, reinePrintsURL, 'Reine', reineFinishes),
    displays.kiss ?? loadStock(loader, kissURL, kissPrintsURL, 'Paul Kiss', kissFinishes),
    loader.loadAsync('./sculpture/acropole-normal.webp', undefined, false),
    loader.loadAsync('./sculpture/acropole-shade.webp', undefined, false),
    loader.loadAsync('./sculpture/arch-normal.webp', undefined, false),
    loader.loadAsync('./sculpture/arch-shade.webp', undefined, false),
    loader.loadAsync('./sculpture/pier-normal.webp', undefined, false),
    loader.loadAsync('./sculpture/pier-shade.webp', undefined, false),
    loader.loadAsync(pomoneFloorURL),
    loader.loadAsync(pomoneRoomsURL),
    displays.falls ?? loadFalls(fallsURL),
  ])
  for (const t of [castNormals, castTone, archNormals, archTone, pierNormals, pierTone]) t.anisotropy = 8
  for (const t of [archNormals, archTone]) t.wrapS = t.wrapT = T.RepeatWrapping
  mosaicFloor.wrapS = mosaicFloor.wrapT = T.RepeatWrapping
  for (const map of [mosaicFloor, roomCloth]) {
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
  }
  sevresTiles.colorSpace = T.SRGBColorSpace
  sevresTiles.anisotropy = 8
  sevresTiles.wrapS = T.RepeatWrapping
  const sevresFloor = new T.MeshStandardMaterial({
    map: sevresTiles,
    bumpMap: sevresTiles,
    bumpScale: 1.2,
    roughness: 0.62,
  })
  // The joints are a few millimetres deep. Three keeps a bump equally steep at any
  // distance, so from above every joint would glint: let it flatten with the pixel.
  sevresFloor.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <bumpmap_pars_fragment>',
      T.ShaderChunk.bumpmap_pars_fragment.replace(
        'return vec2( dBx, dBy );',
        `float bumpFade = min( 1., .0009 / max( length( fwidth( vBumpMapUv ) ), 1e-6 ) );
        dBx *= bumpFade;
        dBy *= bumpFade;
        return vec2( dBx, dBy );`,
      ),
    )
  }
  diningField.colorSpace = T.SRGBColorSpace
  diningField.generateMipmaps = false
  diningField.minFilter = T.LinearFilter
  silk.colorSpace = T.SRGBColorSpace
  silk.anisotropy = 8
  banner.colorSpace = T.SRGBColorSpace
  banner.anisotropy = 8
  linaSky.anisotropy = fanSky.anisotropy = deckSky.anisotropy = landingSky.anisotropy = 8
  pomonePaint.wrapS = pomonePaint.wrapT = T.RepeatWrapping
  pomonePaint.anisotropy = 8
  painted.colorSpace = T.SRGBColorSpace
  painted.anisotropy = 8
  sky.wrapS = T.RepeatWrapping
  // UVs in metres across each casting, independent of the batch dimensions.
  stucco.color.setRGB(0.89, 0.91, 0.93)
  stucco.aoMapIntensity = 0.32
  // What the shader leaves of the paint, for the light bake. Copies inherit it.
  stucco.userData.shade = 0.76
  // `render` is one for the cement render of the bridge shops, which stood in
  // the weather, and zero for the limestone of everything else.
  const limewash = (render: number) => (s: T.WebGLProgramParametersWithUniforms) => {
    s.uniforms.charted = { value: false }
    s.uniforms.render = { value: render }
    s.vertexShader =
      'uniform bool charted;varying vec3 onWall;varying vec2 underTop;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        `
   #include <uv_vertex>
   onWall=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   // Only the relief carries vertex colours. Its fixed casting chart
   // keeps steep adjacent faces on one axis across the entire triangle.
   vec2 sheet=uv*span.xy;
   // Metres under the top of a block, and whether it is as low as a plinth.
   underTop=vec2((.5-position.y)*span.y,span.y>.15&&span.y<.62?1.:0.);
   if(!charted) {
     vec3 local=position*span,n=abs(normal);
     sheet=n.x>.8?local.zy:(n.y>.8?local.xz:local.xy);
   }
   vMapUv=sheet*1.38+vec2(instanceMatrix[3].z,instanceMatrix[3].y)*.23;
   vNormalMapUv=vMapUv;vAoMapUv=vMapUv;vRoughnessMapUv=vMapUv;`,
      )
    s.uniforms.wear = { value: facade.wear }
    s.fragmentShader =
      'uniform sampler2D wear;uniform float render;varying vec3 onWall;varying vec2 underTop;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     vec3 floatBump=vec3(0.);
     if(render==0.) {
       float lime=texture2D(map,vMapUv).g;
       float grain=texture2D(map,vMapUv*3.87).g;
       diffuseColor.rgb*=clamp(.59+.35*lime+.27*grain,.56,.94);
       // Coats of limewash dry unevenly over metres of wall.
       float coat=2.*texture2D(wear,vMapUv*.095).g-1.;
       diffuseColor.rgb*=1.+coat*vec3(.75,.84,.96);
     } else {
       // One sheet of sandy cement, sprayed for the season: A47154 and A47195 show
       // no rain and no joints, only sand, faint clouds and knocked edges. The scan
       // gives grains up to 2 cm. Its own clouds would show how it repeats.
       vec2 small=vMapUv*2.9+.31;
       float sand=texture2D(map,vMapUv).g/max(.05,textureLod(map,vMapUv,4.7).g)-1.;
       float fine=texture2D(map,small).g/max(.05,textureLod(map,small,4.7).g)-1.;
       // Metres along the wall and above the crown of the pavement.
       vec2 run=vec2(onWall.x+onWall.z,onWall.y);
       float up=run.y-max(0.,.981-.0085*abs(onWall.z)-.00016*onWall.z*onWall.z);
       // The clouds of the coat lie between .47 and .53, so stretch them to about one either way.
       #define cloud(at) clamp((texture2D(wear,at).g-.5)*50.,-2.,2.)
       float broad=cloud(run*vec2(.071,.093));
       float patchy=cloud(run*.29+.37);
       // The dust left the wall yellower than either plate: red over blue 1.35 beside the
       // road, against 1.22 in A45530 and 1.11 in A47154.
       // The walk's sun has since grown less warm by a sixth, and grey is not what stood there:
       // Simon asked for a lighter sandstone. In A45530 it is 1.37 in shade and 1.71 in sun, and
       // on 1 January the walk had 1.45 and 1.54, so judges called the walls grey.
       diffuseColor.rgb*=vec3(.765,.738,.69)*(1.+clamp(.85*clamp(sand,-.16,.25)+.55*clamp(fine,-.14,.2),-.4,.4));
       // Coats dried unevenly over metres. Anything a hand to a forearm wide stays faint: the
       // beam over the sign in A45530 strays by 1 % of its tone at every size from 4 to 30 cm.
       // Twice that looked like leather, and soot in patches like stains.
       float float_=cloud(run*1.63+.61),far_=cloud(run*vec2(.17,.21)+.71);
       diffuseColor.rgb*=1.+(.035*broad+.03*far_+.01*patchy+.006*float_)*vec3(.92,1.,1.1);
       float lies_=smoothstep(.6,.9,(normalize(vNormal)*mat3(viewMatrix)).y);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.31,.27),clamp(lies_*(.10+.07*patchy),0.,.8));
       // The pale dust of the pavement lies on the lowest hand's breadth. In A45530 and
       // A47154 the feet of the piers and the plinths are lighter than the wall above.
       float dusty=exp(-max(0.,up)*(6.-2.*patchy));
       diffuseColor.rgb*=1.+.26*dusty*vec3(.92,1.,1.08);
       // Shoes and brooms have broken the top edge of every plinth down to the white
       // plaster: a thin uneven line with wider chips, plain in both plates.
       if(underTop.y>.9&&up<.8) {
         float knock=cloud(run*vec2(1.9,.4)+.13);
         float wide=.014+.05*smoothstep(.5,1.6,knock);
         float bare=(1.-smoothstep(wide*.6,wide+max(.002,fwidth(underTop.x)),underTop.x))*smoothstep(-1.3,-.4,knock);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.63,.6),.85*bare);
       }
       // The float leaves slow waves that low sun picks out. Three times as steep, they mottled
       // the tall piers, which the sun only grazes: 3 % of their tone, and 1 % in A45530.
       vec3 out_=normalize(vNormal)*mat3(viewMatrix);
       vec3 along=abs(out_.x)>abs(out_.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);
       vec2 hand=vec2(dot(onWall,along),onWall.y)*.21;
       float h=texture2D(wear,hand).g;
       floatBump=(along*(texture2D(wear,hand+vec2(.012,0.)).g-h)+vec3(0.,texture2D(wear,hand+vec2(0.,.012)).g-h,0.))*-.5*(1.-smoothstep(.6,.8,abs(out_.y)));
       // Arrises lose their skin where people and ladders knock them.
       vec3 wx=dFdx(onWall),wy=dFdy(onWall),nx=dFdx(out_),ny=dFdy(out_);
       float bend=sqrt((dot(nx,nx)+dot(ny,ny))/max(dot(wx,wx)+dot(wy,wy),1e-10));
       float edge=smoothstep(30.,90.,bend);
       float chip=edge*smoothstep(.65,1.6,cloud(run*2.3+onWall.x*.7)+.3*patchy);
       diffuseColor.rgb*=1.+.10*edge-.30*chip;
       floatBump.y-=.5*chip;
     }
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
     normal=normalize(normal+mat3(viewMatrix)*floatBump);`,
        )
  }
  const limestone = stucco.clone()
  limestone.onBeforeCompile = limewash(0)
  // Pale sandstone, not brown (Simon, 23 December 2026). Beside the dry road a sunlit
  // wall has 0.70 of its light in A45530 and 0.78 in A47154, and it is a tenth to a
  // seventh redder than the road against green. At 0.44 the walk had only 0.60. Under the
  // cooler walking sun of 26 December the paint carries that warmth itself.
  stucco.color.setRGB(0.532, 0.509, 0.47)
  stucco.normalScale.multiplyScalar(1.7)
  stucco.onBeforeCompile = limewash(1)
  // Freshly cut edges have less weathering and a finer polish. They use
  // the same limestone texture, visibility field and dielectric lighting.
  const jambStone = stucco.clone()
  const stoneFinish = limewash(1)
  jambStone.customProgramCacheKey = () => 'carved-stone'
  jambStone.onBeforeCompile = (s) => {
    stoneFinish(s)
    s.vertexShader =
      'attribute float honed;varying float polish;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      polish=honed;`,
      )
    s.fragmentShader =
      'varying float polish;\n' +
      s.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor *= mix(.84,.53,polish);
      diffuseColor.rgb*=1.+.12*polish;
    `,
      )
    // The two broad facets see different parts of the sky even in shade.
    // Replace up to half the uniform hemisphere fill with a blurred sample
    // around the sun. A wrapped cosine approximates the angular spread.
    // Its mean over all normals is one. The daylight pass applies visibility.
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
      #if NUM_DIR_LIGHTS > 0 && defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
        vec3 toSun=directionalLights[0].direction;
        vec3 axis=envMapRotation*transformNormalByInverseViewMatrix(toSun,viewMatrix);
        vec3 sky=PI*envMapIntensity*textureLod(envMap,axis,roughnessToMip(.32)).rgb;
        const float wrap=.3;
        float lobe=4.*max(0.,dot(geometryNormal,toSun)+wrap)/((1.+wrap)*(1.+wrap));
        float share=min(.5,.12*luminance(directionalLights[0].color));
        irradiance=mix(irradiance,sky*lobe,share);
      #endif
      #include <lights_fragment_end>
    `,
    )
  }
  // The carving is paler and creamier than the wall round it in A45530.
  const relief = stucco.clone()
  relief.color.setRGB(0.6, 0.572, 0.52)
  relief.onBeforeCompile = (s) => {
    stoneFinish(s)
    s.uniforms.charted.value = true
  }
  relief.vertexColors = true
  relief.shadowSide = T.DoubleSide
  // Blend the geometry and lighting of the carved surfaces before the
  // index change. A zero target marks shared vertices. Reflections
  // reuse only these. The shadow pass retains the original depth mesh.
  // How dark a hollow is. Shapes in pieces bring the simpler ones their own.
  const hollow = cutting ? 'color.x' : 'mix(color.x,target.w,weight)'
  const fold = relief.clone()
  fold.customProgramCacheKey = () => 'carved-grid'
  fold.onBeforeCompile = (s) => {
    stoneFinish(s)
    s.uniforms.charted.value = true
    if (cutting) {
      s.vertexShader = s.vertexShader.replace(
        '#include <color_vertex>',
        `vColor=vec4(instanceColor*${hollow},1.);`,
      )
      return
    }
    s.vertexShader =
      'attribute float handoff;attribute vec2 collapse;attribute vec4 target;\n' +
      s.vertexShader
        .replace(
          '#include <uv_vertex>',
          `
        float weight=step(.001,target.w)*handoff;
        vec2 shift=collapse*weight;
        #include <uv_vertex>`,
        )
        .replace('sheet=uv*span.xy;', 'sheet=(uv+vec2(0.,shift.x))*span.xy;')
        .replace('#include <color_vertex>', `vColor=vec4(instanceColor*${hollow},1.);`)
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nobjectNormal=mix(objectNormal,target.xyz,weight);',
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.yz+=shift;')
  }
  // The casts keep their tool marks in maps finer than their grids. `chart`
  // finds the place on the map, right and down, from the point on the wall.
  const carved = (
    from: T.MeshStandardMaterial,
    normals: T.Texture,
    tone: T.Texture,
    chart: string,
    cover = false,
    lean = 1,
  ) => {
    const cast = from.clone()
    const finish = from.onBeforeCompile
    cast.customProgramCacheKey = () => 'carved-cast' + chart + lean
    cast.onBeforeCompile = (s, r) => {
      finish(s, r)
      s.uniforms.carved = { value: normals }
      s.uniforms.creases = { value: tone }
      s.vertexShader =
        'varying vec2 castChart;varying vec3 castX,castY,castZ;varying float castCover;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        castChart=${chart};
        castCover=${cover ? hollow : '1.'};
        mat3 castFrame=mat3(modelViewMatrix)*mat3(instanceMatrix);
        castX=normalize(castFrame[0]);castY=normalize(castFrame[1]);castZ=normalize(castFrame[2]);`,
        )
      if (cover) s.vertexShader = s.vertexShader.replace('instanceColor*' + hollow, 'instanceColor')
      s.fragmentShader =
        'uniform sampler2D carved,creases;varying vec2 castChart;varying vec3 castX,castY,castZ;varying float castCover;\n' +
        s.fragmentShader
          .replace(
            '#include <normal_fragment_begin>',
            `#include <normal_fragment_begin>
        vec3 tool=texture(carved,castChart,-.7).xyz*2.-1.;
        tool.xy*=${lean.toFixed(2)};
        normal=normalize(mix(normal,normalize(castX*tool.x+castY*tool.y+castZ*tool.z),castCover));
        // The grain of the plaster is laid on this frame next. Built before the line
        // above, it would put the slopes of the mesh back.
        tbn[2]=normal;`,
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
        // Local tone from the plate: creases, chips and stains. The scene's
        // own light already gives part of the shading, so use a share of it.
        // In A47154 the casts are nine tenths as light as the wall, shade included.
        diffuseColor.rgb*=mix(1.,texture2D(creases,castChart).r*1.4,castCover);`,
          )
    }
    return cast
  }
  // The heavy cloth that closes the shops nobody photographed. It takes the light
  // of the street like everything else. The vertex colours hold how deep a spot
  // lies between the folds. The uv is in metres of cloth, along and up from the hem.
  const curtain = new T.MeshStandardMaterial({
    roughness: 0.96,
    envMapIntensity: 0.5,
    vertexColors: true,
  })
  curtain.defines = { ...curtain.defines, USE_UV: '' }
  curtain.customProgramCacheKey = () => 'shop-curtain'
  curtain.onBeforeCompile = (s) => {
    s.uniforms.tone = { value: stucco.map }
    s.fragmentShader =
      'uniform sampler2D tone;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Uneven yarn runs down the cloth, and the sun has bleached it in places.
        float slub=texture2D(tone,vec2(vUv.x*5.3,vUv.y*.31)).g-.246;
        float cloud=texture2D(tone,vUv*vec2(.23,.17)+.4).g-.246;
        diffuseColor.rgb*=1.+.5*slub+.35*cloud;
        // The ribs of the weave, 2 mm apart, for whoever comes close.
        vec2 yarn=vUv*vec2(480.,390.);
        vec2 clear=1.-smoothstep(.25,.9,fwidth(yarn));
        diffuseColor.rgb*=1.+.09*clear.x*sin(6.2832*yarn.x)+.05*clear.y*sin(6.2832*yarn.y);
        // The seam of the hem, and the double cloth below it.
        float seam=abs(vUv.y-.09),wide=max(fwidth(vUv.y),.0012);
        diffuseColor.rgb*=(1.-.32*(1.-smoothstep(wide,2.4*wide,seam))*min(1.,.003/wide))*mix(.93,1.,step(.09,vUv.y));`,
      )
  }
  const unit = 'vec2(position.x+.5,.5-position.y)'
  const cast = carved(fold, castNormals, castTone, unit)
  const [left, foot] = archChart
  const arch = carved(
    fold,
    archNormals,
    archTone,
    `vec2((position.x+${left.toFixed(4)})/${archTile.x},(${foot.toFixed(4)}-position.y)/${archTile.y})`,
    true,
    // From across the street each petal is a few pixels wide and its slopes average out.
    1.25,
  )
  // Petals 4 cm deep are finer than the street's shadow map, which smeared each one's
  // shade over the next. Their shade is in the map above, and the wall behind them casts.
  arch.userData.fine = true
  const plain = relief.clone()
  plain.onBeforeCompile = (s) => {
    stoneFinish(s)
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      'vColor=vec4(instanceColor*color.x,1.);',
    )
  }
  // In raking light the full slopes went black in every furrow. In A47154 the furrows
  // stay a quarter darker than the ridges, no more.
  const pier = carved(plain, pierNormals, pierTone, unit, false, 0.55)
  // The same smear left these at half the light of the shaft, where A47154 has seven
  // eighths. The shaft behind casts for them.
  pier.userData.fine = true
  // What a polished piece mirrors: the pane and the street behind the visitor,
  // plaster on the other sides, planks, and the floor. The shop
  // is a box in the frame of the stock.
  // Tétard's own silver is packed at a sixth of its size and stands on plain shelves.
  const polished = tetard.slice(3, 5).map(({ material }) => material)
  const cut = tetard[5].material
  const size = `*${stockScale}.`
  for (const material of [...polished, cut]) {
    material.customProgramCacheKey = () =>
      material === cut ? 'room-in-crystal' : 'room-in-silver' + size
    material.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSpot,vFace,vEye;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          mat4 shop=modelMatrix;
          #ifdef USE_INSTANCING
            shop=modelMatrix*instanceMatrix;
          #endif
          vSpot=position${size};vFace=normal;vEye=(inverse(shop)*vec4(cameraPosition,1.)).xyz${size};`,
        )
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vSpot,vFace,vEye;
          vec3 roomSeen(vec3 p,vec3 d){
            const vec3 low=vec3(-2.1,.2,-2.7),high=vec3(2.1,3.8,0.);
            vec3 t=max((low-p)/d,(high-p)/d);
            float far=min(t.x,min(t.y,t.z));
            vec3 q=p+d*far;
            // Plaster is bright beside the window and dim at the back.
            vec3 seen=vec3(.36,.345,.31)*(.2+1.1*exp(q.z*1.5));
            if(t.y<=far)seen=d.y<0.?vec3(.17,.115,.07)*(.35+1.1*exp(q.z*1.3)):seen*.8;
            if(t.z<=far&&d.z>0.){
              // The avenue: a pale pavement with soft shadows across it, the
              // shops on the other side with dark windows, and the sky.
              float side=d.x*3.+q.x*.6;
              float bars=.5+.32*sin(side*1.7+.9)+.18*sin(side*3.9);
              float houses=.12+.04*sin(side*2.3)+.03*sin(side*5.1);
              vec3 street=mix(vec3(.46,.425,.36)*(.3+.85*bars),vec3(.3,.285,.24)*(.12+1.1*smoothstep(.25,.75,1.-bars)),smoothstep(-.09,-.02,d.y));
              vec3 sky=mix(vec3(1.05,1.06,1.05),vec3(.62,.75,.95),smoothstep(.1,.8,d.y));
              street=mix(street,sky,smoothstep(houses-.04,houses+.04,d.y));
              // The wall round the window has its back to the light.
              float open=smoothstep(1.62,1.38,abs(q.x))*smoothstep(.2,.36,q.y)*smoothstep(3.72,3.55,q.y);
              seen=mix(vec3(.17,.16,.14),street,open);
            }
            // The two bronze uprights of the case nearest to the street.
            float post=abs(abs(d.x)/max(d.z,.01)-1.15);
            seen*=1.-.5*smoothstep(.17,.03,post);
            return seen;
          }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `// No sheet of beaten silver is quite flat.
          vec3 wave=.0028*(sin(vSpot.yzx*vec3(83.,57.,71.))+.6*sin(vSpot.zxy*vec3(131.,149.,97.)+1.7))+.007*sin(vSpot.zxy*vec3(43.,37.,31.)+.6);
          vec3 look=normalize(vSpot-vEye),face=normalize(vFace+wave);
          vec3 back=reflect(look,face);
          float slant=pow(1.-max(0.,dot(-look,face)),5.);
          ${
            material === cut
              ? // Clear where you look straight through, bright and dense at every edge.
                `float rim=1.-abs(dot(look,face));
          vec3 lens=roomSeen(vSpot,normalize(refract(look,face,.66)+vec3(0.,.12,0.)));
          outgoingLight=mix(lens*.8,roomSeen(vSpot,back)*1.5+.03,.25+.7*slant)*vColor.rgb;
          diffuseColor.a=clamp(.16+1.1*rim*rim+.5*smoothstep(.5,1.,max(outgoingLight.r,outgoingLight.b)),0.,1.);`
              : `outgoingLight=roomSeen(vSpot,back)*mix(vec3(.93,.9,.84),vec3(1.),slant)*vColor.rgb;`
          }
          #include <opaque_fragment>`,
        )
    }
  }
  const paintedGlass = new T.MeshStandardMaterial({
    map: painted,
    color: 0xd2d2d2,
    roughness: 0.35,
    emissiveMap: painted,
    emissive: 0xfff4e4,
    emissiveIntensity: 0.08,
  })
  const ceramic = new T.MeshStandardMaterial({ roughness: 0.19, metalness: 0.18, envMapIntensity: 1.6 })
  // White enamel. The signs are not lit by day, so it gives no light of its own.
  const opal = new T.MeshStandardMaterial({ color: 0xfff9e5, roughness: 0.48 })
  const herbstVeil = new T.MeshStandardMaterial({
    transparent: true,
    // Daylight fills the cloth, so little shows through it.
    opacity: 0.985,
    emissive: 0xfff6e4,
    emissiveIntensity: 0.55,
    roughness: 0.93,
    side: T.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
  })
  // Every flat pane of a shop. renderer/glass.ts gives each its reflection once
  // the scene is built.
  const secondaryGlass = new T.MeshBasicMaterial({
    name: 'shop window',
    transparent: true,
    opacity: 0.1,
  })
  oak.anisotropy = 8
  for (const tex of [veins, polish, smudge, satin, oak]) tex.wrapS = tex.wrapT = T.RepeatWrapping
  // Photographed marbles and mosaics of the French gallery, still polished.
  galleryStone.colorSpace = T.SRGBColorSpace
  galleryStone.anisotropy = 8
  const gallery = mirrorStreet(
    new T.MeshStandardMaterial({ map: galleryStone, roughness: 0.2, envMapIntensity: 0.6 }),
    'wall',
  )
  polishScans.value = facade.stone
  brickwork.colorSpace = T.SRGBColorSpace
  brickwork.anisotropy = 8
  const brick = new T.MeshStandardMaterial({
    map: brickwork,
    roughness: 0.82,
    bumpMap: brickwork,
    bumpScale: 1.6,
  })
  // A47963 has the bricks paler and closer in tone than the drawing.
  brick.customProgramCacheKey = () => 'pale brick'
  brick.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.66);
       diffuseColor.rgb=mix(vec3(.62,.58,.5),diffuseColor.rgb,.74);`,
    )
  }
  liftwork.colorSpace = T.SRGBColorSpace
  liftwork.anisotropy = 8
  const lifts = new T.MeshStandardMaterial({
    map: liftwork,
    roughness: 0.84,
    bumpMap: liftwork,
    bumpScale: 0.6,
  })
  brickMaterial(
    lifts,
    facade.stone,
    `${inPanel(liftAtlas.field)}||${inPanel(liftAtlas.soldier)}`,
    inPanel(liftAtlas.soldier),
    'lifts',
  )
  const marble = new T.MeshStandardMaterial({ map: veins, roughnessMap: polish, roughness: 0.74 })
  const valance = new T.MeshStandardMaterial({
    roughness: 0.68,
    bumpMap: stucco.map,
    bumpScale: 0.0008,
    side: T.DoubleSide,
  })
  const enamel = new T.MeshStandardMaterial({
    roughness: 0.88,
    metalness: 0.2,
    roughnessMap: satin,
    bumpMap: stucco.map,
    bumpScale: 0.0011,
  })
  const inlay = new T.MeshStandardMaterial({ metalness: 0.38, roughness: 0.7, roughnessMap: satin })
  // Break up broad highlights in the opaque finishes. Sample in model
  // units so that the grain doesn't stretch over the length of a rail.
  for (const finish of [valance, enamel, inlay]) {
    finish.map = stucco.map
    finish.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
        vMapUv=p.xy+p.z*vec2(.42,.91);
        #ifdef USE_BUMPMAP
          vBumpMapUv = vMapUv;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv = vMapUv;
        #endif
      `,
      )
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        `
        float variation=texture2D(map,vMapUv*.92).g*.64+texture2D(map,vMapUv*6.).g*.36;
        diffuseColor.rgb*=clamp(.63+.84*variation,.59,1.28);
      `,
      )
    }
  }
  const stone = new T.MeshStandardMaterial({ roughness: 0.62 })
  const gold = new T.MeshStandardMaterial({ metalness: 0.78, roughness: 0.29, envMapIntensity: 1.4 })
  const bronze = new T.MeshStandardMaterial({ metalness: 0.66, roughness: 0.28 })
  const light = new T.MeshBasicMaterial({ color: 0xffefc6 })
  // Unbleached cotton canvas: breadths of 61 cm sewn into flat seams, a plain weave for
  // whoever comes close, and a season of rain and dust. uv runs over the whole shade.
  const awning = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.95 })
  awning.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCanvas;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvCanvas=uv*vec2(3.654,2.1);')
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
   varying vec2 vCanvas;
   float canvasHash(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
   float canvasNoise(vec2 p){
     vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
     return mix(mix(canvasHash(i),canvasHash(i+vec2(1,0)),f.x),mix(canvasHash(i+vec2(0,1)),canvasHash(i+1.),f.x),f.y);
   }
   float canvasThick=1.;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   {
     vec2 p=vCanvas,w=fwidth(p)+1e-5;
     // Each breadth took the dye and the sun a little differently.
     float breadth=floor(p.x/.609);
     float tone=1.-.05*canvasHash(vec2(breadth,3.));
     // Rain draws the dust down the slope and leaves it above the bar.
     tone*=1.-.13*smoothstep(.45,.85,canvasNoise(p*vec2(7.,.9))*.65+canvasNoise(p*vec2(23.,2.1)+9.)*.35);
     tone*=1.-.1*canvasNoise(p*3.1+4.);
     tone*=1.-.12*smoothstep(.3,0.,p.y)*canvasNoise(vec2(p.x*9.,p.y*4.));
     // The seams are four layers thick, 14 mm wide, with a row of stitches at each side.
     float off=abs(fract(p.x/.609+.5)-.5)*.609;
     float seam=1.-smoothstep(.007,.007+max(w.x,.0012),off);
     float edge=1.-smoothstep(0.,max(w.x,.0016),abs(off-.0075));
     canvasThick=1.-.55*seam*min(1.,.014/w.x);
     tone*=1.-.05*seam-.24*edge*min(1.,.0032/w.x);
     // The threads of the weave, 1 mm apart.
     vec2 t=p*6283.2/1.1;
     float weave=sin(t.x)*sin(t.y);
     tone*=1.+.09*weave*(1.-smoothstep(.2,.5,max(w.x,w.y)*1000.));
     // Slubs, thick places in the yarn, both ways.
     float slub=canvasNoise(p*vec2(700.,18.))+canvasNoise(p*vec2(18.,700.)+7.)-1.;
     tone*=1.+.12*slub*(1.-smoothstep(.0007,.0022,max(w.x,w.y)));
     diffuseColor.rgb*=tone;
   }`,
      )
      // Sun soaks through the canvas, so its underside glows for whoever stands below.
      .replace(
        '#include <emissivemap_fragment>',
        `
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*.42*canvasThick*smoothstep(0.,.5,-inverseTransformDirection(normal,viewMatrix).y);
  `,
      )
  }
  scans.maps = groundMaps
  const kerb = mineral(groundMaps, front, 'edge')
  const paving = mineral(groundMaps, front, 'walk')
  const bank = mineral(groundMaps, front, 'bank')
  aisleSky.anisotropy = 4
  floorSky(bank, aisleSky, aisleChart)
  const street = mineral(groundMaps, front, 'road')
  const border = mineral(groundMaps, front, 'border')
  veneer.wrapS = veneer.wrapT = T.RepeatWrapping
  veneer.anisotropy = 4
  const { edges } = galleryAt(-1, 1)
  const delzaWall = eastAxis - eastCentral.half,
    tetardWall = eastAxis + eastCentral.half
  const daylight = new T.Color(0.42, 0.5, 0.6)
  const bent = {
    delza: bentGlass(
      {
        x: 11.25,
        // Just in front of the bow, so that its own fittings stay out of the picture.
        z: delzaWall + 0.75,
        ground: deck(11.25, delzaWall),
        opposite: tetardWall - tetardDoor.rear,
      },
      smudge,
      daylight,
    ),
    // Weil looks north to the opposite end of the cross-passage.
    weil: bentGlass(
      { x: 11.25, z: weilSetback - edges[1], ground: deck(11.25, -edges[1]), opposite: -edges[2] },
      smudge,
      daylight,
    ),
  }
  const probes = {
    pomone: showcase(pomoneReceiver.x, pomoneReceiver.z, {
      exposure: 0.4,
      blur: 3.4,
      fade: true,
      receiver: new T.Sphere(new T.Vector3().copy(pomoneReceiver), pomoneReceiver.radius),
    }),
    // Only the metal of the sign uses this one.
    delza: showcase(11.25, delzaWall + 0.06, { exposure: 0.43, size: 512, far: 2500, lift: 1.64 }),
  }
  // What each shop glazes its window with. The flat ones share one glass.
  const pane = { material: secondaryGlass }
  const glass = {
    pomone: probes.pomone,
    delza: bent.delza,
    weil: bent.weil,
    acropole: pane,
    jungmann: pane,
    redfern: pane,
    dumas: pane,
    transom: pane,
    tetard: pane,
    emailles: pane,
    simultane: pane,
    max: pane,
    batik: pane,
  }
  const { board: signBoard, strip: signStrip } = signFinishes(Object.values(boards), signDepth)
  return {
    signBoard,
    signStrip,
    glass,
    bent,
    probes,
    daylight,
    facade,
    jambStone,
    linaStock,
    simultane,
    weil,
    emailles,
    max,
    batik,
    herbst,
    cecil,
    jourdain,
    becker,
    gimel,
    pleyel,
    siegel,
    dumas,
    alexandre,
    acropole,
    tetard,
    reine,
    kiss,
    linaSky,
    fanSky,
    deckSky,
    silk,
    landingSky,
    banner,
    pomonePaint,
    pomoneCloth: { floor: mosaicFloor, rooms: roomCloth },
    galerie: { map: fascia, relief: fasciaRelief },
    satin,
    smudge,
    oak,
    marble,
    gallery,
    brick,
    lifts,
    sevres: sevresMarble(sevresVeins, facade.stone),
    sevresFloor,
    amber: cathedralGlass(),
    valance,
    enamel,
    inlay,
    soffitPaint,
    centralSoffit: {
      overhead: pavementReturn(stucco),
      plain: pavementReturn(stone),
      floral: pavementReturn(soffitPaint),
    },
    stucco,
    limestone,
    curtain,
    falls,
    paving,
    street,
    kerb,
    bank,
    border,
    groundMaps,
    paintedGlass,
    ceramic,
    opal,
    sky: skyChart(sky),
    diningField,
    relief,
    fold,
    cast,
    arch,
    pier,
    secondaryGlass,
    herbstVeil,
    stone,
    gold,
    pleats: passementerie(),
    bronze,
    light,
    awning,
  }
}
export type Finishes = Awaited<ReturnType<typeof streetMaterials>>
// A soft picture of the surroundings of one spot, for metal and for panes that
// are not shop windows. Those are in renderer/glass.ts.
export function showcase(
  x: number,
  z: number,
  {
    exposure,
    blur = 0,
    fade = false,
    receiver,
    size = 256,
    far = 220,
    lift,
  }: {
    fade?: boolean
    receiver?: T.Sphere
    /** Texels along each cube face. */
    size?: number
    far?: number
    /** Height above the deck of the bridge. */
    lift?: number
    exposure: number
    blur?: number
  },
) {
  const target = new T.WebGLCubeRenderTarget(size, {
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
    colorSpace: T.SRGBColorSpace,
  })
  const camera = new T.CubeCamera(0.1, far, target)
  camera.position.set(x, lift === undefined ? 3.22 : deck(x, z) + lift, z)
  camera.layers.enable(reflectedGround)
  camera.layers.enable(reflectedCity)
  camera.layers.enable(roughPlants)
  camera.layers.enable(reflectedRow(1))
  camera.layers.enable(reflectedRow(2))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      exposure: { value: exposure },
      blur: { value: blur },
      env: { value: target.texture },
      cubeX: { value: 1 },
      centre: { value: camera.position },
    },
    vertexShader: `varying vec3 p,n;
   void main(){
    mat4 t=modelMatrix*instanceMatrix;
    p=(t*vec4(position,1.)).xyz;
    n=normalize(mat3(t)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `uniform float exposure, blur; uniform samplerCube env;uniform vec3 centre; uniform float cubeX;
   varying vec3 p,n;
   void main(){
    vec3 eye=normalize(p-cameraPosition);
    vec3 ripple=.00031*vec3(sin(p.y*9.+p.z),cos(p.x*15.+p.y*7.),sin(p.z*11.));
    vec3 r=reflect(eye,normalize(n+ripple));
    float d=min(14.,max(.01,p.y-1.48)/max(.0001,-r.y));
    // A fixed level, not a bias: close to, a bias still shows the texels.
    vec3 col=textureLod(env,(p+r*d-centre)*vec3(cubeX,1.,1.),blur).rgb;
    col*=exposure;
    float light=dot(col,vec3(.21,.72,.07));
    float grazing=pow(1.-min(1.,abs(dot(eye,normalize(n)))),3.);
    gl_FragColor=vec4(col*vec3(.84,.94,.99)+vec3(.012,.015,.015),clamp(.16+.54*grazing+.27*light,.12,.73));
    ${fade ? 'gl_FragColor.a*=1.-smoothstep(28.,32.,distance(cameraPosition,centre));' : ''}
    #include <colorspace_fragment>
   }`,
  })
  const metals: T.MeshStandardMaterial[] = []
  let captured = ''
  function walking(cube: T.CubeTexture, layout: ProbeLayout) {
    captured = 'walk'
    material.uniforms.env.value = cube
    // Three reflects X for prefiltered file environments. A raw
    // camera atlas already has the handedness of a live capture.
    material.uniforms.cubeX.value = layout === 'environment' ? -1 : 1
    if (metals.length && layout !== 'environment')
      throw Error('Prefiltered metals require environment layout')
    for (const mat of metals) mat.envMap = cube
  }
  function prepare(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    eye: T.PerspectiveCamera,
    frustum: T.Frustum,
    lighting: string,
  ) {
    const visible =
      camera.position.distanceToSquared(eye.position) < 32 * 32 && frustum.intersectsSphere(bounds)
    material.visible = visible
    // The shop metal can still be seen through a distant opening after
    // the glass retires. A previous photograph's cube has a different sun.
    if (!visible && lighting !== 'walk') {
      for (const mat of metals) mat.envMap = scene.environment
      return
    }
    if (captured === lighting) {
      for (const mat of metals) mat.envMap = material.uniforms.env.value
      return
    }
    if (!visible) return
    material.uniforms.cubeX.value = 1
    material.uniforms.env.value = target.texture
    // Capture only the incident street light. Never feed the result back
    // into its own cube capture when the archive changes the sun.
    for (const mat of metals) mat.visible = false
    try {
      camera.update(renderer, scene)
    } finally {
      for (const mat of metals) mat.visible = true
    }
    for (const mat of metals) mat.envMap = target.texture
    captured = lighting
  }
  const bounds = receiver ?? new T.Sphere(camera.position, 3.1)
  return { material, prepare, metals, walking, target }
}

// A fine longitudinal grain follows the changing circumference of the folds.
// Reuse one filtered field for surface relief, colour and specular breakup.
function passementerie() {
  const width = 256,
    height = 128,
    bytes = new Uint8Array(width * height * 4)
  let seed = 45530
  function sample() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let x = 0; x < width; x++) {
    const fibre = sample()
    for (let y = 0; y < height; y++) {
      const tone = 0.62 * fibre + 0.38 * sample()
      const offset = 4 * (y * width + x)
      bytes[offset] = bytes[offset + 1] = bytes[offset + 2] = Math.round(135 + 120 * tone)
      bytes[offset + 3] = 255
    }
  }
  const grain = new T.DataTexture(bytes, width, height)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.generateMipmaps = true
  grain.minFilter = T.LinearMipMapLinearFilter
  grain.magFilter = T.LinearFilter
  grain.anisotropy = 4
  grain.needsUpdate = true
  return new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.71,
    envMapIntensity: 1.68,
    map: grain,
    roughnessMap: grain,
    bumpMap: grain,
    bumpScale: 0.00009,
  })
}
