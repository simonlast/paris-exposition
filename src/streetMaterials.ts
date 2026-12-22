import { Pictures } from './renderer/pictures.ts'
import { tetardDoor } from './tetard.ts'
import { cabinetFinishes } from './pleyelDisplay.ts'
import stageURL from './pleyel-sky.png?url'
import veneerURL from './rosewood.webp?url'
import { renderStatic } from './renderer/staticBatches.ts'
import { skyChart } from './renderer/sky.ts'
import diningURL from './dining-field.webp?url'
import { loadPalette } from './palette.ts'
import type { ProbeLayout } from './renderer/probeAtlas'
import acropoleURL from './acropole.webp?url'
import bannerURL from './banner.webp?url'
import { createSoffitPaint } from './soffitPaint'
import { behindDelzaReturn, vestibule } from './renderer/vestibule.ts'
import paintURL from './pomoneGold.png?url'
import fasciaURL from './galerie/fascia.webp?url'
import fasciaReliefURL from './galerie/fascia-relief.webp?url'
import { aisleChart } from './pomoneSeats.ts'
import { floorSky, pavementReturn } from './renderer/roomLight.ts'
import aisleSkyURL from './aisle-sky.png?url'
import landingSkyURL from './landing-sky.png?url'
import silkURL from './poiretSilk.svg?url'
import deckSkyURL from './deck-sky.png?url'
import fanSkyURL from './amours-sky.png?url'
import { signFinishes } from './signShadow.ts'
import { boards, signDepth } from './simultaneName.ts'
import stockURL from './simultane.bin?url'
import printsURL from './simultane.webp?url'
import { weilSetback } from './weilPlan.ts'
import weilURL from './weil.bin?url'
import weilPrintsURL from './weil.webp?url'
import enamelURL from './enamel.bin?url'
import enamelPrintsURL from './enamel.webp?url'
import batikURL from './batik.bin?url'
import batikPrintsURL from './batik.webp?url'
import { atelier } from './batikPlan.ts'
import herbstURL from './herbst.bin?url'
import herbstPrintsURL from './herbst.webp?url'
import kissURL from './kiss.bin?url'
import kissPrintsURL from './kiss.webp?url'
import caseGlassURL from './cases-glass.webp?url'
import caseReliefURL from './cases-relief.webp?url'
import casePrintsURL from './cases-prints.webp?url'
import caseObjectsURL from './cases-objects.webp?url'
import maxURL from './max.bin?url'
import maxPrintsURL from './max.webp?url'
import { salon } from './maxPlan.ts'
import {
  enamelFinishes,
  herbstFinishes,
  kissFinishes,
  loadStock,
  batikFinishes,
  maxFinishes,
  weilFinishes,
} from './shopStock.ts'
import linaSkyURL from './lina-sky.png?url'
import { reflectedCity } from './kit'
import { reflectedGround, front } from './ground'
import { scans } from './ground/masonry.ts'
import { mineral } from './renderer/mineral'
import { groundTextures } from './ground/textures'
import { loadFacade } from './renderer/facade.ts'
import * as T from 'three'
import { cathedralGlass } from './south/cathedralGlass.ts'
import { mirrorStreet } from './south/galleryPolish.ts'
import { viewTarget } from './renderer/viewTarget.ts'
import { paneMask, paneSpan, mirrorRipple, type mirrorFrame } from './renderer/paneMask.ts'
import { reflectedRow } from './renderer/detail'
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
} from './model'
import { delzaFrame } from './drapery'
import { acropoleZ } from './boutiques'
import { pomoneReceiver } from './walkProbes.ts'

export async function streetMaterials(
  stock = loadPalette(new URL('./lina.bin', import.meta.url)),
  coats = loadFacade(),
  displays: Partial<
    Record<
      'simultane' | 'weil' | 'emailles' | 'max' | 'batik' | 'herbst' | 'kiss',
      ReturnType<typeof loadStock>
    >
  > = {},
) {
  const loader = new Pictures()
  async function image(name: string, color = true) {
    const map = await loader.loadAsync('./bridge/' + name + '.jpg')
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
    planks,
    caseGlass,
    caseRelief,
    casePrints,
    caseObjects,
    groundMaps,
    sky,
    painted,
    veins,
    polish,
    smudge,
    satin,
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
    stageSky,
    facade,
    galleryStone,
    brickwork,
    liftwork,
    simultane,
    weil,
    emailles,
    max,
    batik,
    herbst,
    kiss,
    castNormals,
    castTone,
  ] = await Promise.all([
    createSoffitPaint(),
    scan('stucco', 0.45),
    scan('wood_floor', 0.7),
    loader.loadAsync(caseGlassURL),
    loader.loadAsync(caseReliefURL),
    loader.loadAsync(casePrintsURL),
    loader.loadAsync(caseObjectsURL),
    groundTextures(),
    image('skies'),
    loader.loadAsync(acropoleURL),
    image('Marble006'),
    image('Marble006-roughness', false),
    image('SurfaceImperfections001', false),
    image('Metal032', false),
    stock,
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
    loader.loadAsync(stageURL),
    coats,
    loader.loadAsync('./south/gallery.webp'),
    loader.loadAsync('./south/brick.webp'),
    loader.loadAsync('./south/lifts.webp'),
    displays.simultane ?? loadStock(loader, stockURL, printsURL),
    displays.weil ?? loadStock(loader, weilURL, weilPrintsURL, 'Weil', weilFinishes),
    displays.emailles ?? loadStock(loader, enamelURL, enamelPrintsURL, 'Émaillés', enamelFinishes),
    displays.max ?? loadStock(loader, maxURL, maxPrintsURL, 'MAX', maxFinishes),
    displays.batik ?? loadStock(loader, batikURL, batikPrintsURL, 'Batik', batikFinishes),
    displays.herbst ?? loadStock(loader, herbstURL, herbstPrintsURL, 'Herbst', herbstFinishes),
    displays.kiss ?? loadStock(loader, kissURL, kissPrintsURL, 'Paul Kiss', kissFinishes),
    loader.loadAsync('./sculpture/acropole-normal.webp', undefined, false),
    loader.loadAsync('./sculpture/acropole-shade.webp', undefined, false),
  ])
  castNormals.anisotropy = castTone.anisotropy = 8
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
  stucco.onBeforeCompile = function (this: T.Material, s) {
    s.uniforms.charted = { value: this === relief }
    s.vertexShader =
      'uniform bool charted;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        `
   #include <uv_vertex>
   vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   // Only the relief carries vertex colours. Its fixed casting chart
   // keeps steep adjacent faces on one axis across the entire triangle.
   vec2 sheet=uv*span.xy;
   if(!charted) {
     vec3 local=position*span,n=abs(normal);
     sheet=n.x>.8?local.zy:(n.y>.8?local.xz:local.xy);
   }
   vMapUv=sheet*1.38+vec2(instanceMatrix[3].z,instanceMatrix[3].y)*.23;
   vNormalMapUv=vMapUv;vAoMapUv=vMapUv;vRoughnessMapUv=vMapUv;`,
      )
    s.uniforms.wear = { value: facade.wear }
    s.fragmentShader =
      'uniform sampler2D wear;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
     float lime=texture2D(map,vMapUv).g;
     float grain=texture2D(map,vMapUv*3.87).g;
     diffuseColor.rgb*=clamp(.59+.35*lime+.27*grain,.56,.94);
     // Coats of limewash dry unevenly over metres of wall.
     float coat=2.*texture2D(wear,vMapUv*.095).g-1.;
     diffuseColor.rgb*=1.+coat*vec3(.75,.84,.96);
    `,
      )
  }
  // Freshly cut edges have less weathering and a finer polish. They use
  // the same limestone texture, visibility field and dielectric lighting.
  const jambStone = stucco.clone()
  const stoneFinish = stucco.onBeforeCompile.bind(stucco)
  jambStone.customProgramCacheKey = () => 'carved-stone'
  jambStone.onBeforeCompile = (s, r) => {
    stoneFinish(s, r)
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
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.87,.81,.71),polish*.40);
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
  const relief = stucco.clone()
  relief.onBeforeCompile = stucco.onBeforeCompile
  relief.vertexColors = true
  relief.shadowSide = T.DoubleSide
  // Blend the geometry and lighting of the carved surfaces before the
  // index change. A zero target marks shared vertices. Reflections
  // reuse only these. The shadow pass retains the original depth mesh.
  const fold = relief.clone()
  fold.customProgramCacheKey = () => 'carved-grid'
  fold.onBeforeCompile = (s, r) => {
    stoneFinish(s, r)
    s.uniforms.charted.value = true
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
        .replace(
          '#include <color_vertex>',
          'vColor=vec4(instanceColor*mix(color.x,target.w,weight),1.);',
        )
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nobjectNormal=mix(objectNormal,target.xyz,weight);',
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.yz+=shift;')
  }
  // The cast from A47195 keeps its tool marks in a map finer than its grid.
  const cast = relief.clone()
  const foldFinish = fold.onBeforeCompile
  cast.customProgramCacheKey = () => 'carved-cast'
  cast.onBeforeCompile = (s, r) => {
    foldFinish(s, r)
    s.uniforms.carved = { value: castNormals }
    s.uniforms.creases = { value: castTone }
    s.vertexShader =
      'varying vec2 castChart;varying vec3 castX,castY,castZ;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        castChart=vec2(position.x+.5,.5-position.y);
        mat3 castFrame=mat3(modelViewMatrix)*mat3(instanceMatrix);
        castX=normalize(castFrame[0]);castY=normalize(castFrame[1]);castZ=normalize(castFrame[2]);`,
      )
    s.fragmentShader =
      'uniform sampler2D carved,creases;varying vec2 castChart;varying vec3 castX,castY,castZ;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
        vec3 tool=texture2D(carved,castChart).xyz*2.-1.;
        normal=normalize(castX*tool.x+castY*tool.y+castZ*tool.z);`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        // Local tone from the plate: creases, chips and stains. The scene's
        // own light already gives part of the shading, so use a share of it.
        diffuseColor.rgb*=pow(texture2D(creases,castChart).r*1.25,1.);`,
        )
  }
  // The empty shops. Their daylight is baked into the vertex colours, and the
  // same share of it is given off, because the street's light stops at the glass.
  const bareRoom = {
    plaster: new T.MeshStandardMaterial({
      color: 0xe9e2d5,
      normalMap: stucco.normalMap,
      normalScale: new T.Vector2(0.16, 0.16),
      roughness: 0.92,
      vertexColors: true,
    }),
    floor: new T.MeshStandardMaterial({
      map: planks.map,
      normalMap: planks.normalMap,
      roughnessMap: planks.roughnessMap,
      normalScale: new T.Vector2(0.7, 0.7),
      vertexColors: true,
    }),
  }
  // The display cases stand in the same light. Moulded glass, printed sheets,
  // and clear glass that closes towards its outline.
  caseGlass.colorSpace = casePrints.colorSpace = caseObjects.colorSpace = T.SRGBColorSpace
  caseGlass.wrapS = caseRelief.wrapS = T.RepeatWrapping
  for (const t of [caseGlass, caseRelief, casePrints, caseObjects]) t.anisotropy = 8
  // The bright shop window behind the visitor, mirrored in polished glass.
  const windowGlint = `vec3 back=reflect(-normalize(vViewPosition),normalize(normal));
        vec2 frame=abs(back.xy-vec2(-.12,.42));
        float glint=smoothstep(.0,.3,back.z)*(1.-smoothstep(.13,.27,frame.x))*(1.-smoothstep(.2,.4,frame.y))*(.55+.8*frame.y);`
  function closing(cut: boolean) {
    const material = new T.MeshStandardMaterial({
      color: 0xe8f0ec,
      roughness: 0.05,
      envMapIntensity: cut ? 1.4 : 3,
      transparent: true,
      depthWrite: false,
      vertexColors: true,
    })
    if (cut) material.defines = { ...material.defines, USE_UV: '' }
    material.customProgramCacheKey = () => (cut ? 'cut-glass' : 'case-glass')
    material.onBeforeCompile = (s) => {
      // Blown and cut glass gathers a pale band inside a dark outline. A flat
      // pane only turns denser at a slant.
      const body = cut
        ? `float side=min(min(vUv.x-10.,11.-vUv.x),min(vUv.y,1.-vUv.y));
        // The edge of a thick slab, polished: light and dark lie along it in bands.
        float slab=step(19.,vUv.x);
        float flatFace=step(9.,vUv.x)*(1.-slab);
        float rim=max(slant,flatFace*.85*(1.-smoothstep(0.,max(.3,fwidth(side)*1.6),side)));
        // The thick foot of the bowl, and every ground edge, are faintly blue.
        float deep=(1.-flatFace)*(1.-slab)*smoothstep(.8,.97,vUv.y);
        float pale=smoothstep(.35,.72,rim),dark=smoothstep(.74,.96,rim);
        vec3 glass=diffuseColor.rgb*mix(1.25,.16,dark)*mix(vec3(1.),vec3(.5,.68,.82),deep);
        float cover=.03+.07*flatFace+.13*pale+.5*dark+.34*deep;
        float band=.5+.5*sin(vUv.y*9.+normal.x*5.+normal.y*7.);
        glass=mix(glass,mix(vec3(.05,.09,.085),vec3(.62,.72,.69),band*band),slab);
        cover=mix(cover,.78-.3*band,slab);`
        : `vec3 glass=diffuseColor.rgb*.8;
        float cover=.02+.3*slant*slant*slant*slant;`
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float slant=1.-abs(dot(normal,normalize(vViewPosition)));
        float shine=max(max(totalSpecular.r,totalSpecular.g),totalSpecular.b);
        ${body}
        ${cut ? windowGlint : ''}
        diffuseColor.a=clamp(cover+shine${cut ? '+glint' : ''},.001,1.);
        outgoingLight=(glass*cover+totalSpecular${cut ? '+glint*vColor.rgb' : ''})/diffuseColor.a;
        #include <opaque_fragment>`,
      )
    }
    return material
  }
  const displayCase = {
    body: new T.MeshStandardMaterial({ roughness: 0.95, vertexColors: true }),
    vase: new T.MeshStandardMaterial({
      map: caseGlass,
      normalMap: caseRelief,
      normalScale: new T.Vector2(0.35, 0.35),
      roughness: 0.3,
      envMapIntensity: 0.8,
      vertexColors: true,
    }),
    print: new T.MeshStandardMaterial({
      map: casePrints,
      roughness: 0.9,
      envMapIntensity: 0.4,
      vertexColors: true,
    }),
    // Veneer in walnut, waxed.
    wood: new T.MeshStandardMaterial({ map: veneer, roughness: 0.42, vertexColors: true }),
    // Brown bronze under a coat of wax.
    cast: new T.MeshStandardMaterial({
      map: casePrints,
      roughness: 0.44,
      metalness: 0.55,
      vertexColors: true,
    }),
    // Polished silver, and black lacquer over a print. Both mirror the room.
    silver: new T.MeshStandardMaterial({ color: 0, roughness: 1, vertexColors: true }),
    lacquer: new T.MeshStandardMaterial({
      map: caseObjects,
      roughness: 0.5,
      envMapIntensity: 0,
      vertexColors: true,
    }),
    card: new T.MeshStandardMaterial({
      map: caseObjects,
      roughness: 0.85,
      envMapIntensity: 0.4,
      vertexColors: true,
    }),
    crystal: closing(true),
    clear: closing(false),
  }
  // The museum photographs are darker than the pieces in daylight.
  displayCase.vase.color.setScalar(1.35)
  // The daylight of the room, given off again in the same share.
  const given = 'totalEmissiveRadiance+=diffuseColor.rgb*.45;'
  const own: [T.MeshStandardMaterial, string, string, string][] = [
    [bareRoom.floor, 'floor', '', given],
    [displayCase.body, 'cloth', '', given],
    [displayCase.print, 'print', '', given],
    [displayCase.card, 'card', '', given],
    // Uneven lime plaster: broad clouds and a fine tooth, both without colour.
    [
      bareRoom.plaster,
      'plaster',
      `float cloud=texture2D(tone,vNormalMapUv*.13+.37).g,tooth=texture2D(tone,vNormalMapUv*.9).g;
      float hand=texture2D(tone,vNormalMapUv.yx*.047+.61).g;
      diffuseColor.rgb*=1.+.5*(cloud-toneMean)+.55*(hand-toneMean)+.36*(tooth-toneMean);`,
      given,
    ],
    [
      displayCase.wood,
      'walnut',
      `float grain=diffuseColor.r;
      diffuseColor.rgb=mix(vec3(.024,.0125,.0068),vec3(.135,.068,.034),smoothstep(.0,.62,grain))*vColor.rgb;`,
      given,
    ],
    // Moulded glass. Smoked glass is clear in the middle and dark where the wall
    // turns away. Opalescent glass is warm in the middle and blue at its edge.
    // Light gathers low in both.
    [
      displayCase.vase,
      'vase',
      '',
      `float turned=1.-abs(dot(normal,normalize(vViewPosition)));
      float opal=step(.5,vMapUv.y),low=1.-fract(vMapUv.y*2.);
      vec3 through=mix(
        mix(vec3(1.42,1.4,1.2),vec3(.3,.36,.29),smoothstep(.12,.95,turned)),
        mix(vec3(1.14,1.09,1.),vec3(.66,.9,1.16),smoothstep(.15,.85,turned)),
        opal);
      through*=.8+.55*low*low;
      ${windowGlint}
      totalEmissiveRadiance+=diffuseColor.rgb*through*.72+vColor.rgb*glint*.1;`,
    ],
  ]
  for (const [material, name, colour, light] of own) {
    material.customProgramCacheKey = () => 'bare-room-' + name
    material.onBeforeCompile = (s) => {
      if (name === 'plaster') s.uniforms.tone = { value: stucco.map }
      s.fragmentShader =
        (name === 'plaster' ? `uniform sampler2D tone;const float toneMean=.246;\n` : '') +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            (name === 'walnut' ? '' : '#include <color_fragment>\n') + colour,
          )
          .replace('#include <emissivemap_fragment>', light)
          // The smoked vase is satin, the opalescent one polished.
          .replace(
            '#include <roughnessmap_fragment>',
            '#include <roughnessmap_fragment>' +
              (name === 'vase' ? '\nroughnessFactor=mix(.6,.3,step(.5,vMapUv.y));' : ''),
          )
    }
  }
  // What a polished piece mirrors: the pane and the street behind the visitor,
  // plaster on the other sides, planks, and the grey cloth it stands on. The
  // shop is a box in the frame of the case, the same for every shop.
  displayCase.silver.defines = { ...displayCase.silver.defines, USE_UV: '' }
  for (const [material, silver] of [
    [displayCase.silver, true],
    [displayCase.lacquer, false],
  ] as const) {
    material.customProgramCacheKey = () => (silver ? 'room-in-silver' : 'room-in-lacquer')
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
          vSpot=position;vFace=normal;vEye=(inverse(shop)*vec4(cameraPosition,1.)).xyz;`,
        )
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vSpot,vFace,vEye;
          vec3 roomSeen(vec3 p,vec3 d,float above){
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
            if(d.y<0.&&above>-.01){
              float run=max(above,0.)/-d.y;
              // Daylight from the window lies across the cloth in front, broken by
              // the posts of the case and by whatever stands beside.
              float lie=.5+.32*sin(d.x*6.2+1.1)+.18*sin(d.x*13.+.4);
              vec3 cloth=vec3(.045,.047,.047)*(.3+.7*smoothstep(0.,.05,run))*(.35+4.2*lie*lie*lie*max(0.,d.z+.25));
              seen=mix(cloth,seen*mix(.35,1.,smoothstep(.17,.3,run*length(d.xz))),smoothstep(.06,.3,run*length(d.xz)));
            }
            return seen;
          }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `// No sheet of beaten silver is quite flat.
          vec3 wave=${silver ? '.0028' : '.0015'}*(sin(vSpot.yzx*vec3(83.,57.,71.))+.6*sin(vSpot.zxy*vec3(131.,149.,97.)+1.7))${silver ? '+.007*sin(vSpot.zxy*vec3(43.,37.,31.)+.6)' : ''};
          vec3 look=normalize(vSpot-vEye),face=normalize(vFace+wave);
          vec3 back=reflect(look,face);
          float slant=pow(1.-max(0.,dot(-look,face)),5.);
          ${
            silver
              ? `outgoingLight=roomSeen(vSpot,back,vUv.x)*mix(vec3(.93,.9,.84),vec3(1.),slant)*vColor.rgb;`
              : `outgoingLight+=diffuseColor.rgb*.45+roomSeen(vSpot,back,-1.)*(.016+.6*slant);`
          }
          #include <opaque_fragment>`,
        )
    }
  }
  const paintedGlass = new T.MeshStandardMaterial({
    map: painted,
    roughness: 0.35,
    emissiveMap: painted,
    emissive: 0xffddaf,
    emissiveIntensity: 0.21,
  })
  const ceramic = new T.MeshStandardMaterial({ roughness: 0.19, metalness: 0.18, envMapIntensity: 1.6 })
  const opal = new T.MeshStandardMaterial({
    color: 0xfff9e5,
    emissive: 0xffd897,
    emissiveIntensity: 0.19,
    roughness: 0.48,
  })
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
  const secondaryGlass = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.105,
    roughness: 0.095,
    metalness: 0.84,
    depthWrite: false,
  })
  // Direct sun at the exposed quay can saturate the metallic approximation.
  // Match its diffuse return with a dielectric, spreading the solar highlight.
  const sunlitGlass = secondaryGlass.clone()
  sunlitGlass.color.setHex(0x6f6f6f)
  sunlitGlass.metalness = 0
  sunlitGlass.roughness = 0.245
  for (const tex of [veins, polish, smudge, satin]) tex.wrapS = tex.wrapT = T.RepeatWrapping
  // Photographed marbles and mosaics of the French gallery, still polished.
  galleryStone.colorSpace = T.SRGBColorSpace
  galleryStone.anisotropy = 8
  const gallery = mirrorStreet(
    new T.MeshStandardMaterial({ map: galleryStone, roughness: 0.2, envMapIntensity: 0.6 }),
  )
  brickwork.colorSpace = T.SRGBColorSpace
  brickwork.anisotropy = 8
  const brick = new T.MeshStandardMaterial({
    map: brickwork,
    roughness: 0.82,
    bumpMap: brickwork,
    bumpScale: 0.6,
  })
  liftwork.colorSpace = T.SRGBColorSpace
  liftwork.anisotropy = 8
  const lifts = new T.MeshStandardMaterial({
    map: liftwork,
    roughness: 0.84,
    bumpMap: liftwork,
    bumpScale: 0.6,
  })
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
  const awning = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.95,
    normalMap: stucco.normalMap,
    normalScale: new T.Vector2(0.32, 0.32),
  })
  awning.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      `
   #include <uv_vertex>
   vNormalMapUv=uv*vec2(.28,2.5);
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
  const west = galleryAt(-1, -1).edges
  const quay = galleryAt(-1, -1).piers
  const passage = galleryAt(1, -1).edges
  const simultaneZ = -(quay[0] + 3 * quay[1]) / 4
  const delzaWall = eastAxis - eastCentral.half,
    tetardWall = eastAxis + eastCentral.half
  const glass = {
    pomone: showcase(pomoneReceiver.x, pomoneReceiver.z, {
      exposure: 0.68,
      blur: 0.89,
      fade: true,
      receiver: new T.Sphere(new T.Vector3().copy(pomoneReceiver), pomoneReceiver.radius),
    }),
    acropole: showcase(8.18, acropoleZ, { exposure: 1.38, folded: smudge }),
    jungmann: showcase(-11.25, -west[1] - 0.095, {
      exposure: 0.84,
      folded: smudge,
      fade: true,
      passage: { height: 1.32, opposite: -west[2] },
    }),
    redfern: showcase(redfernSite.x, redfernSite.z + 0.12, {
      exposure: 0.61,
      folded: smudge,
      fade: true,
      passage: { height: 1.54 },
      receiver: new T.Sphere(new T.Vector3(redfernSite.x, 1.72, redfernSite.z), 3.32),
    }),
    // Weil looks north to the opposite end of the cross-passage.
    weil: showcase(11.25, -edges[1] + weilSetback, {
      exposure: 0.46,
      folded: smudge,
      fade: true,
      passage: { height: 1.3, opposite: -edges[2] },
    }),
    dumas: showcase(8.18, 25.8, { exposure: 1.1, folded: smudge, fade: true }),
    delza: showcase(11.25, delzaWall + 0.06, { exposure: 0.43, imperfections: smudge }),
    transom: crossGlass(smudge, {
      x: 11.25,
      y: deck(11.25, delzaWall) + delzaFrame.centre,
      z: delzaFrame.z + delzaFrame.pane,
      width: delzaFrame.width,
      height: delzaFrame.height,
      facing: 1,
      pixels: [512, 256],
      hidden: behindDelzaReturn,
    }),
    tetard: crossGlass(smudge, {
      x: 11.25,
      y: deck(11.25, tetardWall) + (tetardDoor.h + tetardDoor.sill) / 2,
      z: tetardWall - tetardDoor.rear,
      width: tetardDoor.half * 2,
      height: tetardDoor.h - tetardDoor.sill,
      facing: -1,
      pixels: [160, 480],
    }),
    becker: showcase(-8.4, 16.2, { exposure: 0.48, folded: smudge, fade: true }),
    // The river window faces the bridge railing, 6.3 m away.
    // The pane of Fers émaillés looks east over the river.
    emailles: showcase(14.1, -24.7, {
      exposure: 0.66,
      folded: smudge,
      fade: true,
      facing: 20.3,
    }),
    // Fourrures MAX looks east across the avenue.
    max: showcase(-8.5 + salon.pane, -(quay[2] + 3 * quay[3]) / 4, {
      exposure: 0.5,
      folded: smudge,
      fade: true,
      size: 512,
    }),
    // Le Batik Français looks south to the other end of the cross-passage.
    batik: showcase(
      -11.25 - portals.south.westProjection / 2,
      passage[1] - atelier.setback + atelier.pane,
      {
        exposure: 0.66,
        folded: smudge,
        fade: true,
        passage: { height: 1.4, opposite: passage[2] },
        size: 512,
      },
    ),
    simultane: showcase(-14.2, simultaneZ, {
      exposure: 1.2,
      folded: smudge,
      fade: true,
      facing: -20.3,
      size: 512,
    }),
    siegel: vestibule(glassSamples),
    lina: showcase(-11.25, 6.335 + westAxis, { exposure: 0.43, blur: 1.08 }),
  }
  const { board: signBoard, strip: signStrip } = signFinishes(Object.values(boards), signDepth)
  return {
    signBoard,
    signStrip,
    glass,
    facade,
    jambStone,
    linaStock,
    simultane,
    weil,
    emailles,
    max,
    batik,
    herbst,
    kiss,
    linaSky,
    fanSky,
    deckSky,
    silk,
    landingSky,
    banner,
    pomonePaint,
    galerie: { map: fascia, relief: fasciaRelief },
    satin,
    smudge,
    marble,
    gallery,
    brick,
    lifts,
    amber: cathedralGlass(),
    valance,
    enamel,
    inlay,
    soffitPaint,
    pleyel: cabinetFinishes(stone, bronze, veneer, stageSky),
    centralSoffit: {
      overhead: pavementReturn(stucco),
      plain: pavementReturn(stone),
      floral: pavementReturn(soffitPaint),
    },
    stucco,
    bareRoom,
    displayCase,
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
    secondaryGlass,
    sunlitGlass,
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
// Mirrors sample only the resolved colour and clear every time they render.
const glassSamples = { ...viewTarget, resolveDepthBuffer: false }
// One planar reflection serves the whole run of coplanar panes on each side.
// The reflected camera sees the opposite row, never its own windows.
export function shopGlass(
  side: number,
  frame: ReturnType<typeof mirrorFrame>,
  outer?: { x: number; left: number; right: number },
  target = new T.WebGLRenderTarget(1, 1, glassSamples),
) {
  const x = outer?.x ?? 8.49 * side
  const panes = new T.Box3(
    new T.Vector3(x, 0, outer?.left ?? -62),
    new T.Vector3(x, 6, outer?.right ?? 62),
  )
  const camera = new T.PerspectiveCamera()
  const projection = new T.Matrix4()
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      reflection: { value: target.texture },
      project: { value: projection },
      attenuation: { value: outer ? 0.47 : 1 },
    },
    vertexShader: `varying vec3 pos;void main(){
    pos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`,
    fragmentShader: `uniform sampler2D reflection;uniform mat4 project;uniform float attenuation;varying vec3 pos;
  void main(){
   vec4 q=project*vec4(pos,1.);
   vec2 uv=q.xy/q.w*.5+.5;
   vec3 v=normalize(cameraPosition-pos);

   uv+=${mirrorRipple}*vec2(sin(pos.z*8.+pos.y),sin(pos.y*4.+pos.z));
   vec3 r=min(texture2D(reflection,uv).rgb,1.);
   // Two uncoated glass-air interfaces with internal reflections.
   float face=.042+.958*pow(1.-abs(v.x),5.);
   float sheet=2.*face/(1.+face);
   float opacity=sheet+.055*(1.-sheet);
   gl_FragColor=vec4(r*vec3(.94,.98,1.)*(sheet/opacity)+vec3(.004,.005,.006),opacity*attenuation);
   #include <colorspace_fragment>
  }`,
  })
  // One virtual eye serves parallel recessed panes too. Reflect the
  // sampling point about the shared plane so that its ray stays parallel
  // to the true reflected ray. Keep object culling in the mirror camera.
  const fold = new T.Matrix4().makeScale(-1, 1, 1).setPosition(2 * x, 0, 0)
  const viewProjection = new T.Matrix4()
  const prepareMask = paneMask(camera, material)
  function render(renderer: T.WebGLRenderer, scene: T.Scene, eye: T.PerspectiveCamera) {
    const { width, height } = renderer.domElement
    const scale = Math.min(2 / 3, 960 / Math.max(width, height))
    const w = Math.ceil(width * scale),
      h = Math.ceil(height * scale)
    camera.copy(eye)
    // A horizontal crop offset reverses across a vertical mirror.
    camera.projectionMatrix.elements[8] *= -1
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.position.x = 2 * x - eye.position.x
    camera.rotation.y = -eye.rotation.y
    // The outward-facing panes see the balustrade and the riverbank.
    // There is no facing row beyond the rail.
    camera.layers.disableAll()
    if (!outer) camera.layers.enable(reflectedRow(side > 0 ? 2 : 1))
    camera.rotation.z = -eye.rotation.z
    camera.layers.enable(0)
    camera.layers.enable(reflectedGround)
    camera.layers.enable(reflectedCity)
    camera.updateMatrixWorld()
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    projection.multiplyMatrices(viewProjection, fold)
    const rect = prepareMask(scene, eye, viewProjection, w, h, projection)
    if (rect === null) {
      // street() rechecks the coarse row bounds before every render.
      material.visible = false
      return
    }
    target.setSize(w, h)
    frame(camera, rect)
    renderer.setRenderTarget(target)
    renderStatic(renderer, scene, camera)
    renderer.setRenderTarget(null)
  }
  return { panes, material, render, target }
}

// Each faceted showcase has several pane normals. A shared local radiance
// probe gives the facets different reflections, without a camera per pane.
export function showcase(
  x: number,
  z: number,
  {
    exposure,
    blur = 0,
    imperfections,
    folded,
    fade = false,
    receiver,
    passage,
    facing,
    size = imperfections ? 512 : 256,
  }: {
    folded?: T.Texture
    fade?: boolean
    receiver?: T.Sphere
    passage?: { height: number; opposite?: number }
    /** Texels along each cube face. */
    size?: number
    /** World x of the surface that the pane reflects. */
    facing?: number
    exposure: number
    blur?: number
    imperfections?: T.Texture
  },
) {
  const curved = !!imperfections
  const westPane = folded && x < 0 && !passage && facing === undefined
  const target = new T.WebGLCubeRenderTarget(size, {
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
    colorSpace: T.SRGBColorSpace,
  })
  // Curved cross-passage panes see a different wall from the longitudinal
  // folded fronts. Keep the mesh normal and project onto the actual return.
  const opposite = passage
    ? passage.opposite === undefined
      ? '27.'
      : passage.opposite > z
        ? `(${passage.opposite.toFixed(4)}-p.z)/max(.001,r.z)`
        : `(p.z-(${passage.opposite.toFixed(4)}))/max(.001,-r.z)`
    : westPane
      ? '(8.5-p.x)/max(.001,r.x)'
      : facing !== undefined && facing > x
        ? `(${facing.toFixed(2)}-p.x)/max(.001,r.x)`
        : `(p.x+${(-(facing ?? -8.5)).toFixed(2)})/max(.001,-r.x)`
  const camera = new T.CubeCamera(0.1, curved ? 2500 : westPane ? 77 : 220, target)
  camera.position.set(x, passage ? deck(x, z) + passage.height : curved ? deck(x, z) + 1.64 : 3.22, z)
  camera.layers.enable(reflectedGround)
  camera.layers.enable(reflectedCity)
  camera.layers.enable(reflectedRow(1))
  camera.layers.enable(reflectedRow(2))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      surface: { value: imperfections ?? folded },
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
    n=normalize(${westPane ? 'cross(t[0].xyz,t[1].xyz)' : 'mat3(t)*normal'});
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `uniform sampler2D surface; uniform float exposure, blur; uniform samplerCube env;uniform vec3 centre; uniform float cubeX;
   varying vec3 p,n;
   void main(){
    vec3 eye=normalize(p-cameraPosition);
    vec3 ripple=.00031*vec3(sin(p.y*9.+p.z),cos(p.x*15.+p.y*7.),sin(p.z*11.));
    ${
      curved
        ? `
      vec2 pt=p.xy+vec2(.19,.39)*p.z;
      float marks=texture2D(surface,pt*.88).r;
      float waviness=texture2D(surface,pt*.26,3.).r;
      ripple.xy+=.005*vec2(waviness-.2,cos(pt.y*11.+pt.x*3.)*.37);
    `
        : ''
    }
    ${
      folded
        ? `
      // Project the shared street probe onto the pavement and opposite
      // row from the actual pane. A side facet looks along the street.
      vec2 st=vec2(${passage ? 'p.x+.37*p.z' : 'p.z+.37*p.x'},p.y);
      float veil=texture2D(surface,st*.63).r;
      ripple.${passage ? 'xy' : 'yz'}+=.0028*(veil-.28);
      vec3 r=reflect(eye,normalize(n+ripple));
      float street=${opposite};
      // Intersect the tangent plane at the shop. Blend across the kerb,
      // allowing for the road crown and the width of the reflected texels.
      float rise=${(-deckSlope(z)).toFixed(6)};
      float invDrop=1./max(.001,rise*r.z-r.y);
      float pavement=(p.y-${groundHeight(x, z).toFixed(6)}-(p.z-centre.z)*rise)*invDrop;
      float crossX=abs(p.x+r.x*clamp(min(street,pavement),.1,27.));
      float road=1.-smoothstep(${(front - 0.5).toFixed(3)},${(front + 0.25).toFixed(3)},crossX);
      pavement+=.114*road*invDrop;
      float d=clamp(min(street,pavement),.1,27.);
    `
        : `
    vec3 r=reflect(eye,normalize(n+ripple));
    float d=min(14.,max(.01,p.y-1.48)/max(.0001,-r.y));
    `
    }
    vec3 col=textureCube(env,(p+r*d-centre)*vec3(cubeX,1.,1.),${curved ? '.65+marks*2.' : westPane ? '1.16+veil*.9' : folded ? 'veil*.42' : 'blur'}).rgb;
    col*=exposure;
    float light=dot(col,vec3(.21,.72,.07));
    float grazing=pow(1.-min(1.,abs(dot(eye,normalize(n)))),3.);
    ${
      curved
        ? `
      float recess = smoothstep(-.60,-.28,p.z-centre.z);
      float reflectance = mix(.094,.18,recess);
      // The entrance is in deep shade. Absorption darkens the transmitted
      // room without dimming the street reflected at the outer surface.
      float opacity=mix(.48,.88,grazing);
      gl_FragColor=vec4(col*vec3(.83,.91,1.)*mix(reflectance,.83,grazing)/opacity+
                        vec3(.021,.024,.029)+.029*marks,opacity);`
        : folded
          ? `
    // Estimated reflectance of the display and glass together. Blend
    // transmission and reflection separately in linear light.
    float f=mix(.19,.86,grazing);
    float a=f+.085*(1.-f);
    gl_FragColor=vec4(col*(f/a)*vec3(.94,.98,1.)+veil*.073,a);
    `
          : `
    gl_FragColor=vec4(col*vec3(.84,.94,.99)+vec3(.012,.015,.015),clamp(.16+.54*grazing+.27*light,.12,.73));`
    }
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

// Planar reflections in windows across an aisle. Use the actual pane
// as an off-axis near plane, so nearby ornament and distant signs both
// show the correct parallax. Facing is the sign of the pane normal's z.
type CrossPane = {
  x: number
  y: number
  z: number
  width: number
  height: number
  facing: 1 | -1
  pixels: [number, number]
  hidden?: (eye: T.PerspectiveCamera, pane: T.Box3) => boolean
}
function crossGlass(smudge: T.Texture, { x, y, z, width, height, facing, pixels, hidden }: CrossPane) {
  const bounds = new T.Box3(
    new T.Vector3(x - width / 2, y - height / 2, z),
    new T.Vector3(x + width / 2, y + height / 2, z),
  )
  const mirror = new T.PerspectiveCamera()
  mirror.rotation.y = facing > 0 ? Math.PI : 0
  mirror.layers.enable(reflectedGround)
  mirror.layers.enable(reflectedCity)
  mirror.layers.enable(reflectedRow(1))
  mirror.layers.enable(reflectedRow(2))
  // Keep both targets resident. Implicit mip selection follows the target
  // dimensions, preserving the same roughness bias in pane coordinates.
  const capture = (scale: number) =>
    new T.WebGLRenderTarget(pixels[0] / scale, pixels[1] / scale, {
      ...glassSamples,
      generateMipmaps: true,
      minFilter: T.LinearMipMapLinearFilter,
    })
  const full = capture(1),
    small = capture(8)
  let target = full
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      reflection: { value: target.texture },
      surface: { value: smudge },
      extent: { value: new T.Vector2(width, height) },
    },
    vertexShader: `varying vec2 st;
    void main(){
      st=vec2(1.-uv.x,uv.y);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader: `varying vec2 st;
    uniform sampler2D reflection;
    uniform sampler2D surface;
    uniform vec2 extent;
    void main(){
      vec2 pt=st*extent;
      float marks=texture2D(surface,pt*1.2).r;
      float drawn=texture2D(surface,pt*.55,3.).r;
      vec2 ripple=vec2(sin(st.y*18.+st.x*13.),sin(st.x*12.+st.y*9.))*.00125;
      ripple+=.004*vec2(drawn-.23,sin(pt.y*12.+pt.x*7.)*.46);
      vec3 reflected=min(texture2D(reflection,st+ripple,1.15+marks*2.).rgb,1.);
      gl_FragColor=vec4(vec3(.009,.012,.018)+reflected*vec3(.113,.124,.157)+.032*marks,.76);
      #include <colorspace_fragment>
    }`,
  })
  const previous = new T.Vector3()
  let light = ''
  function prepare(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    eye: T.PerspectiveCamera,
    frustum: T.Frustum,
    lighting: string,
  ) {
    const p = eye.position,
      d = facing * (p.z - z)
    material.visible = d > 0.02 && d < 32 && frustum.intersectsBox(bounds)
    if (!material.visible) return
    const { width, height } = renderer.domElement
    const span = paneSpan(eye, bounds, width, height)
    // Keep the same hysteresis across hidden frames. Only a rendered
    // target can satisfy the position/lighting cache on re-entry.
    target = span < (target === small ? 24 : 20) ? small : full
    material.visible = !hidden?.(eye, bounds)
    if (!material.visible) return
    if (
      previous.equals(p) &&
      light === lighting &&
      material.uniforms.reflection.value === target.texture
    )
      return
    material.uniforms.reflection.value = target.texture
    // West of the entire pane, every reflected ray travels east from
    // its near plane. It cannot touch the opposite (negative x) row.
    if (p.x < bounds.min.x - 0.01) mirror.layers.disable(reflectedRow(2))
    else mirror.layers.enable(reflectedRow(2))
    light = lighting
    previous.copy(p)
    mirror.position.set(p.x, p.y, z - facing * d)
    mirror.near = d
    mirror.far = 2500
    mirror.projectionMatrix.makePerspective(
      facing > 0 ? p.x - bounds.max.x : bounds.min.x - p.x,
      facing > 0 ? p.x - bounds.min.x : bounds.max.x - p.x,
      bounds.max.y - p.y,
      bounds.min.y - p.y,
      d,
      mirror.far,
    )
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    renderer.setRenderTarget(target)
    renderStatic(renderer, scene, mirror)
    renderer.setRenderTarget(null)
  }
  return { material, prepare }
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
