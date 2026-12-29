import { nearLine, stretchGLSL } from '../../geometry/nearLine.ts'
import { courtGround, courtPaving } from './invalidesCourt.ts'
import * as T from 'three'
import { walks } from '../outer/clubPlan.ts'
import { cityShade, closeCity } from '../../kit/kit.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { upstreamStreet } from '../../archive/surveys/bridgeSurvey.ts'
import { tramTrack } from './concordePlan.ts'
import { northCorner } from '../quays/concorde.ts'
import { tuftLOD, tussockGLSL, tussocks, turfGLSL } from '../../plants/bedding.ts'
import { concordeDeck, deckHalf } from '../quays/concorde.ts'
import { turfPicture } from './groundPicture.ts'
import { concordeGLSL, officeCourtGLSL } from '../../ground/layout.ts'
import { moserFloor } from '../outer/moserPlan.ts'
import { valleyFloor } from '../../world/sunkenGarden.ts'
import { scans } from '../../ground/masonry.ts'
import { dustRoad } from '../../ground/dust.ts'
import { settStones } from '../../ground/settStones.ts'
import { hexTiling, layer, scanPars } from '../../ground/tiling.ts'
import { frontMaterial, railMaterial } from './frontMaterial.ts'
import { houseMaterial } from './houses.ts'
import { distantAir, pulseGLSL } from './haze.ts'
import { countryside } from './countryside.ts'
import { gardens } from '../../plants/meadow.ts'
import { geometry, surveyed } from './paris.ts'
import { leaveOutSlivers, settle } from '../../renderer/settle.ts'

// The picture holds baked light and turf. A second one holds metres from the
// kerb line, positive on the carriageway, so the edge stays crisp up close.
// Its corner lies at (-1950, -1650) and it covers 3900 by 3000 metres.
const streets = `
  // Round the toy village the ground of the fair is drawn instead.
  // West of it the ground runs on past the pylons as far as the quai d'Orsay.
  if(vGround.x>-272.&&vGround.x<-126.7&&vGround.y<(vGround.x>-233.?158.5:138.)&&vGround.y+.1*vGround.x>81.8) discard;
  // So it is between the two palaces, up to the street north of the Petit Palais.
  if(abs(vGround.x-1.5)<45.5&&vGround.y>-343.&&vGround.y<-190.) discard;
  vec2 spot=(vGround+vec2(1950.,1650.))/vec2(3900.,3000.);
  vec2 plate=texture2D(plan,spot).rg;
  float road=texture2D(kerbs,spot).r*12.-6.;
  // Past the first picture a coarser one goes on to the edge of the survey.
  float beyond=step(.4995,max(abs(spot.x-.5),abs(spot.y-.5)));
  if(beyond>.5) {
    vec3 wide=texture2D(outskirts,vGround/6540.+.5).rgb;
    plate=vec2(min(1.,wide.r*2.3),wide.g);
    road=mix(-3.,3.,wide.b);
  }
  float square=concorde(vGround);
  road=max(min(road,-gateFloor(vGround)),square);
  // Courts and the garden behind the houses of the rue Fabert. The survey takes any gap between
  // fronts for a street. From the air they are as pale as gravel where the sun gets in.
  float inner=step(-210.,vGround.x)*step(vGround.x,-138.7)*step(165.,vGround.y)*step(vGround.y,560.)
    *step(8.,abs(vGround.y-306.+.05*(vGround.x+139.)))*step(8.5,abs(vGround.y-437.+.12*(vGround.x+139.)));
  road=mix(road,-6.,inner);
  // By the river wall above the low quay lay trodden ground, not today's lawn (D-117_0002).
  if(vGround.x>372. && vGround.x<476.) plate.g*=smoothstep(26.,28.,-56.-vGround.y-.1*vGround.x);
  plate.g*=1.-step(0.,square);
  #ifdef DECK
  // Across the Pont de la Concorde, positive upstream. Road from ledge to ledge.
  float across=dot(vGround-vec2(444.8,0.),vec2(.9291,.3698));
  plate=vec2(.8,0.);
  road=${deckHalf.toFixed(2)}-abs(across);
  #endif
  // The floor of the moat before the Invalides is grass from wall to wall.
  if(vDown>1.) { plate=vec2(.78,1.); road=-6.; }
  float px=max(length(fwidth(vGround)),.001);
  // Turn each layer another way, or the square cells of the noise line up.
  vec2 askew=mat2(.82,.57,-.57,.82)*vGround, other=mat2(.36,.93,-.93,.36)*vGround;
  float grain=noise2(askew*1.7)*.35+noise2(other*.61)*.25+noise2(vGround.yx*.21+askew*.03)*.4;
  float patches=noise2(other*.045)*.65+noise2(askew*.019)*.35;
  // Footways run about four metres deep beside the carriageway.
  // Open courts and squares farther out are gravel and beaten earth.
  float walk=1.-smoothstep(-.5*px-.02,.5*px+.02,road);
  float kerb=clamp((.17+.5*px-abs(road+.15))/px,0.,1.)*min(1.,.34/px);
  // The gutter holds dirt and dust.
  float gutter=smoothstep(-.02,.02+px,road)*(1.-smoothstep(.15,.6+px,road));
  vec3 pale=vec3(.285,.268,.238)*(.78+.4*grain);
  vec3 setts=vec3(.154,.153,.15)*(.72+.5*grain)*(.9+.2*patches);
  float away=length(vViewPosition);
  vec2 gx=dFdx(vGround), gy=dFdy(vGround);
  float close=1.-smoothstep(18.,45.,away);
  #ifdef SCANS
  // Real stones and grit within a walker's sight.
  if(close>0. && beyond<.5) {
    if(road<0.) {
      Ground laid=hexGround(vGround,gx,gy,ASPHALT);
      pale*=mix(1.,.7+.3*min(dot(laid.colour,vec3(.33))*3.4,2.),close);
      groundTilt=laid.tilt*.6*close;
    } else {
      // The stones of the fair's own streets, in the darker tone of the town.
      float drift=texture2D(wearMap,vGround*.0171+.37).b*.6+texture2D(wearMap,vGround.yx*.083).b*.4;
      Ground stones=settBed(vGround,gx,gy,.1+.45*drift,vec3(.215,0.,0.));
      setts=mix(setts,stones.colour*.6,close);
      groundTilt=stones.tilt*close;
    }
  }
  #endif
  setts*=1.-.20*(1.-close)*train(vGround.x/.19+.5*floor(vGround.y/.14),0.,.13,px/.19);
  vec3 earth=mix(vec3(.255,.236,.200),vec3(.215,.205,.184),smoothstep(.2,.8,patches))*(.72+.5*grain);
  // The Place de la Concorde was smooth, dry and pale (A47212S, A-144_0005).
  float place=smoothstep(300.,330.,vGround.x)*(1.-smoothstep(650.,700.,vGround.x))*smoothstep(-430.,-400.,vGround.y)*(1.-smoothstep(-40.,-10.,vGround.y));
  #ifdef DECK
  place=1.;
  #endif
  // Rue de Constantine and rue Fabert: smooth and dark, with a fine nap along the
  // wheels (A48046S, A47114), and footways of slabs a little
  // under a metre square, laid in courses along the esplanade.
  float flank=step(158.5,vGround.y)*step(vGround.y,588.)*step(-160.,vGround.x)*step(vGround.x,-124.)
    +step(97.,vGround.y)*step(vGround.y,588.)*step(119.,vGround.x)*step(vGround.x,160.)
    +step(284.,vGround.y)*step(vGround.y,301.)*step(111.,vGround.x)*step(vGround.x,119.);
  // The square before the Invalides, down to the foot of the wall round the moat.
  float axis=abs(vGround.x+1.8);
  // It runs on over the bridge to the gate.
  float foot=axis<10.?624.:axis<50.2?607.2:axis<111.5?616.3+.168*(axis-50.2):636.;
  float yard=step(vGround.y,foot)*max(step(588.,vGround.y)*step(-160.,vGround.x)*step(vGround.x,168.),
    step(574.,vGround.y)*step(-126.6,vGround.x)*step(vGround.x,121.5));
  float slabbed=flank;
  flank=max(flank,yard);
  flank*=1.-inner;
  if(flank>0.) {
    // The square was smooth asphalt, dry and pale from the roof of the Invalides (Rol 101069) and
    // a third darker than its pavements in the air photograph of 24 May 1925. Rough stones lay
    // only before the two gates, round their islands.
    float apron=yard*(1.-smoothstep(11.,16.,abs(abs(vGround.x+1.8)-65.)+3.*(noise2(other*.5)-.5)))*(1.-smoothstep(588.,590.5,vGround.y+2.*(noise2(askew*.7)-.5)));
    float even=yard*(1.-apron);
    vec3 smoothed=mix(vec3(.107,.107,.11),vec3(.196,.19,.178),yard)*(.84+.2*grain)*mix(.84+.32*patches,1.,yard);
    #ifdef SCANS
    if(close>0. && road>0.) {
      Ground laid=hexGround(vGround,gx,gy,ASPHALT);
      float coarse=mix(.34,.6,yard); smoothed*=mix(1.,1.-coarse+coarse*min(dot(laid.colour,vec3(.33))*3.4,2.),close);
      groundTilt=laid.tilt*.6*close;
    }
    #endif
    // Short blocks in rows across the street, only just to be seen (A48046S),
    // with broad bands where the wheels run, old patches and dust by the kerb.
    vec2 block=vec2(vGround.x/.215,vGround.y/.092);
    float rank=floor(block.y), stagger=fract(sin(rank*12.99)*437.58); block.x+=stagger;
    vec2 lot=vec2(floor(block.x),rank), at_=fract(block), rim=min(at_,1.-at_)*vec2(.215,.092);
    float cast_=fract(sin(dot(lot,vec2(12.99,78.23)))*43758.5), other_=fract(cast_*91.7);
    float fine_=1.-smoothstep(.02,.13,px);
    float crack=(1.-smoothstep(.002,.007+.45*px,min(rim.x*1.6,rim.y)))*mix(.25,1.,other_);
    // The square is even from the air, with one broad dark band where the traffic runs.
    float busy=1.-.75*yard, mended=busy*smoothstep(.6,.64,noise2(floor(vGround*vec2(.55,.3)+noise2(askew*.2)*2.)*3.7+.5));
    smoothed*=mix(1.,(.88+.24*cast_)*(1.-.42*crack),fine_*(1.-.75*mended)*(1.-even));
    smoothed*=mix(1.,.84+.36*noise2(askew*.6),.6-.6*yard)*mix(1.,.8,mended);
    float bands=noise2(vec2(road*1.35+.5*noise2(vGround.yx*.09),vGround.y*.022));
    smoothed*=mix(1.03,.78+.5*smoothstep(.25,.75,bands),busy);
    // Broad soft blots look damp and rings round the islands look drawn, so the dust keeps to
    // the kerb and to thin runs along it, and what is left of the wear is small.
    float beside=1.-smoothstep(2.,10.,road+3.*noise2(vGround*vec2(.03,.12)));
    smoothed*=1.+yard*(.17*beside-.06);
    smoothed*=1.+yard*.12*(1.-smoothstep(4.,8.,road))*(noise2(vec2(road*2.7+.6*noise2(other*.13),dot(vGround,vec2(.06,.05))))-.5);
    #ifdef SCANS
    // Clouds a few paces wide look damp too. The wear is a hand wide, and long faint lines
    // follow the traffic, which crosses from east to west (air photograph of 24 May 1925).
    if(yard>0.) {
      vec2 drawn=vec2(vGround.x*.0045,vGround.y+.5*sin(vGround.x*.07)+.2*sin(vGround.x*.19+1.));
      float lines=.6*texture2D(wearMap,vec2(drawn.x,drawn.y*.29)).b+.4*texture2D(wearMap,vec2(drawn.x*1.7+.4,drawn.y*.113)).b-.5;
      smoothed*=1.+even*.12*lines+close*(.06*(texture2D(wearMap,askew*1.93).g-.5)+.1*(texture2D(wearMap,other*4.7+.4).g-.5));
    }
    #endif
    // Between the arms of the moat the way to the gate is as pale as the footways it crosses.
    smoothed*=1.+.38*even*step(axis,10.)*smoothstep(602.5,602.9,vGround.y);
    // Black stains of oil, pale scabs and droppings of lime.
    smoothed*=1.-.42*busy*smoothstep(.68,.86,noise2(other*.83)*.75+.25*noise2(askew*5.));
    smoothed=mix(smoothed,vec3(.24,.23,.21),.5*busy*smoothstep(.8,.86,noise2(askew*vec2(.5,1.4))*.7+.3*noise2(other*7.))*(1.-smoothstep(.03,.1,px)));
    smoothed=mix(smoothed,mix(vec3(.23,.215,.185),vec3(.25,.24,.216),even),((.5-.12*even)*(1.-smoothstep(.05,.7+.5*even,road+.5*noise2(other*1.1)-.2))+.12)*(.5+.7*grain));
    groundTilt+=(1.-even)*fine_*close*.05*vec2(cast_-.5,other_-.5);
    #ifdef SCANS
    if(apron>.02 && close>0. && road>0.) {
      float drift=texture2D(wearMap,vGround*.0171+.37).b*.6+texture2D(wearMap,vGround.yx*.083).b*.4;
      Ground stones=settBed(vGround,gx,gy,.1+.45*drift,vec3(.215,0.,0.));
      smoothed=mix(smoothed,stones.colour*.85,close*apron);
      groundTilt=mix(groundTilt,stones.tilt*close,apron);
    }
    #endif
    setts=smoothed;
    vec2 slab=vec2(vGround.x/.9,vGround.y/.86);
    float course=floor(slab.x);
    slab.y+=.5*course+.22*sin(course*2.7);
    vec2 cell=fract(slab), inset=min(cell,1.-cell)*vec2(.9,.86);
    float own=fract(sin(dot(vec2(course,floor(slab.y)),vec2(12.99,78.23)))*43758.5);
    float joint=clamp((.007+.5*px-min(inset.x,inset.y))/px,0.,1.)*min(1.,.014/px);
    pale*=mix(1.,(1.-.62*joint*step(road,-.3))*mix(1.,.86+.26*own,1.-smoothstep(.12,.5,px)),slabbed);
  }
  // The avenue between the palaces was tarred and dusty (A-144_0025). Its
  // surface runs on from the fair's own ground and fades towards the setts.
  // It goes on so round the island and over the Champs-Élysées.
  float avenue=smoothstep(-150.,-100.,vGround.x)*(1.-smoothstep(110.,160.,vGround.x))*smoothstep(-530.,-505.,vGround.y)*step(vGround.y,-300.);
  // There the lane along the north kerb was dark, and dust lay between the
  // lanes in long pale lines (A-144_0024).
  float lane=dot(vGround-vec2(0.,-467.5),vec2(-.375,.927));
  float elysee=avenue*step(0.,lane)*(1.-smoothstep(22.,26.,lane));
  float drawn=lane+1.1*noise2(vec2(vGround.x*.021,3.))+.35*noise2(vec2(vGround.x*.13,lane*.4));
  vec3 tar=vec3(.196,.189,.176)*(.86+.2*grain)*(.84+.32*patches);
  #ifdef SCANS
  float tarred=max(place,avenue);
  if(tarred>0. && close>0. && road>0.) {
    Ground laid=hexGround(vGround,gx,gy,ASPHALT);
    float speck=mix(1.,mix(.5,.35,avenue)+mix(.5,.65,avenue)*min(dot(laid.colour,vec3(.33))*3.4,2.),close);
    tar*=speck;
    groundTilt=mix(groundTilt,laid.tilt*.6*close,tarred);
  }
  #endif
  if(place>0.) {
    // Where the traffic ran it was dark and polished, and dust lay between. The blue of the
    // plan holds that wear, read off A-144_0005 by tools/concordeWear.py.
    float driven_=(texture2D(plan,spot).b*255.-128.)/95.;
    #ifdef DECK
    // The upstream half was the darker one, and the edges stayed pale (A-144_0005).
    driven_=.12-.62*exp(-pow((across-2.7)/1.9,2.))-.2*exp(-pow((across+2.6)/1.4,2.))+.5*smoothstep(4.5,5.4,abs(across));
    #endif
    float wear=clamp(driven_+.35*(noise2(askew*.23)-.5)+.25*(noise2(other*.9)-.5),-1.,1.);
    vec3 trodden=tar*mix(vec3(1.),wear>0.?vec3(1.42,1.39,1.33):vec3(.6,.605,.62),abs(wear));
    // Drips where cars waited, and streaks along the way they ran.
    trodden*=1.+.16*(noise2(vec2(dot(vGround,vec2(.93,.37))*1.7,dot(vGround,vec2(-.37,.93))*.12))-.5);
    trodden*=1.-.3*smoothstep(.7,.88,noise2(other*.83)*.75+.25*noise2(askew*5.))*(.4+.6*smoothstep(.2,-.6,wear));
    setts=mix(setts,trodden,place);
  }
  float dusty=exp(-pow((drawn-8.4)/.55,2.))+.7*exp(-pow((drawn-13.6)/.8,2.))+.8*exp(-pow((drawn-18.4)/1.,2.));
  float driven=mix(.52,.8,smoothstep(6.4,8.,drawn))+.3*dusty*smoothstep(.2,.6,noise2(vec2(vGround.x*.03,lane*.12)));
  setts=mix(setts,tar*vec3(.98,.965,.95)*mix(1.,driven,elysee),avenue);
  setts*=1.-.3*gutter;
  // Wheels keep to lines beside the kerb.
  float line=road+.9*noise2(other*.07)+.25*grain;
  float worn=smoothstep(.9,1.6,road)*(1.-smoothstep(4.4,5.8,road))*smoothstep(.3,.65,noise2(vGround.yx*vec2(.021,.09)));
  setts*=1.-.22*(1.-.7*max(place,avenue))*(1.-.55*flank)*(1.-.75*yard)*worn*(.6*train(line/.97,.1,.38,px/.97)+.6*train(line/.41+.3*sin(line*2.),.2,.45,px/.41));
  // Trams run along the quai past the Place de la Concorde.
  if(road>0. && vGround.x>338. && vGround.x<640. && vGround.y>-132. && vGround.y<-20.)
    setts=mix(setts,vec3(.21,.205,.195),tramRails(vGround,px));
  diffuseColor.rgb=mix(setts,pale,walk);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.325,.30),kerb*.7);
  diffuseColor.rgb=mix(diffuseColor.rgb,earth,(1.-smoothstep(-5.1,-4.5,road))*(1.-flank));
  // The refuges of that square are paved from kerb to kerb (A-144_0005).
  float refuge=step(405.-.3*(vGround.y+178.),vGround.x)*step(vGround.x,594.-.33*(vGround.y+90.))*step(vGround.y,-119.+.4*(vGround.x-378.))*step(-400.,vGround.y);
  // So are the large island at the end of the avenue between the palaces, the two
  // refuges beyond it and the corner to the east (A-144_0024).
  refuge=max(refuge,step(-28.,vGround.x)*step(vGround.x,32.)*step(vGround.y,-389.)*step(-444.5,vGround.y)
    +step(32.,vGround.x)*step(-417.,vGround.y)*step(vGround.y,min(-386.,-386.-.8*(vGround.x-38.))+.6*(patches-.5)));
  // The island is gravel inside a paved border, a little paler, 2.4 m wide.
  float island=step(-28.,vGround.x)*step(vGround.x,32.)*step(vGround.y,-389.)*step(-433.,vGround.y)*(1.-smoothstep(-2.5,-2.3,road+.12*(noise2(other*3.)-.5)));
  if(refuge>0.) diffuseColor.rgb=mix(pale*vec3(1.2,1.18,1.12)*(.9+.2*patches),diffuseColor.rgb,max(1.-walk,kerb*.7));
  // Between the lawns of the palace gardens lie pale gravel in the open and
  // trodden dark earth with moss below the trees (A47891, A47191S).
  float garden=max((1.-smoothstep(-5.6,-5.,road))*(1.-flank)*(1.-beyond)*(1.-refuge),island), under=1.-smoothstep(.5,.92,plate.r);
  float bare=0., lawn=0.; vec3 tread=vec3(0.);
  if(garden>0.) {
    float damp=clamp(under*(.75+.7*noise2(other*.33))+.55*smoothstep(.12,.45,plate.g),0.,1.);
    vec3 gravel=vec3(.27,.243,.2)*(.82+.36*patches), soil=mix(vec3(.108,.086,.06),vec3(.082,.084,.046),noise2(askew*.5));
    // The walks of the architects' club had fresh pale gravel, raked even (A45607S). They run
    // along its terrace and on both sides of the parterre on its axis. See docs/places/club.md.
${walks('vGround')}
    float raked=max(clubWalk,.8*island);
    plate.g*=1.-raked;
    damp*=(1.-raked)*(1.-.8*inner);
    gravel=mix(gravel,vec3(.455,.4,.32)*(.8+.4*patches),raked);
    gravel=mix(gravel,vec3(.4,.36,.295)*(.8+.4*patches),inner);
    soil=mix(soil,gravel*.8,raked);
    tread=mix(gravel,soil,damp)*(.86+.28*grain);
    #ifdef SCANS
    // Only where a visitor can stand beside it.
    if(away<45.+45.*raked && (vGround.y<-140. && vGround.y>-310. && abs(vGround.x)<380. || vGround.y<-335. && vGround.y>-475. && vGround.x>-300. && vGround.x<150. || inner>.5 || vGround.y>85. && vGround.y<200. && vGround.x<-240. && vGround.x>-870. || vGround.y>-140. && vGround.y<-30. && vGround.x<-280. && vGround.x>-720.)) {
      bare=garden*(1.-smoothstep(20.,45.,away-45.*raked));
      Ground stones=hexGround(vGround,gx,gy,PEBBLES), sand=plainGround(askew*1.37,mat2(.82,.57,-.57,.82)*gx*1.37,mat2(.82,.57,-.57,.82)*gy*1.37,SAND);
      float strewn=smoothstep(.45,.85,stones.height+.5*noise2(other*1.9)-.5*damp)*mix(1.,.55,damp);
      vec3 near=mix(soil*sand.colour/vec3(.39,.345,.275),mix(gravel,soil*2.,.6*damp)*stones.colour/vec3(.385,.347,.285),max(strewn,1.-damp));
      tread=mix(tread,near,bare);
      groundTilt=mix(sand.tilt*1.2,stones.tilt,max(strewn,1.-damp))*bare;
      groundCavity=mix(1.,.55+.45*smoothstep(0.,.5,mix(sand.height,stones.height,max(strewn,1.-damp))),bare);
    }
    #endif
    diffuseColor.rgb=mix(diffuseColor.rgb,tread,garden);
  }
  float tuft=noise2(vGround*.9)*.45+noise2(vGround*.17)*.35+noise2(vGround*4.1)*.2;
  // The same grass as the gardens of the site, with thatch where blades stand.
  // Most of the city is street, so work it out only on lawns.
  soft=px;
  vec3 facing=normalize(vNormal);
  if(plate.g>.2) {
    vec4 sod=tussock(vGround);
    vec2 mown=mownTurf(vGround,gx,gy,sod.x);
    float fallen=.68*mown.x;
    float steep=smoothstep(.25,.8,abs(dot(facing,normalize(vViewPosition))));
    vec3 thatch=mix(vec3(.092,.113,.043),vec3(.112,.142,.052),sod.x)*vec3(.85,.88,.8);
    vec3 crown=vec3(.134,.159,.066)*mix(.86,1.12,sod.x)*mix(1.,.6+.8*tuft,.6);
    vec3 grass=mix(thatch,crown,smoothstep(1.5,mix(11.,17.,steep),away))*grassTone(sod,1.);
    grass=dried(grass,mown)*mown.x;
    grass=mix(grass,tread*mix(.7,1.,fallen),.5*under*garden*(1.-smoothstep(.3,.55,sod.w)));
    // Under the dense chestnuts of the Champs-Élysées it is trodden through in patches, as in
    // the palace gardens (A47191S). The blades stand thin in the same places.
    float trodden=.45*under*step(vGround.y,-342.)*garden*(1.-smoothstep(.34,.48,sod.w+.25*(sod.x-.5)));
    lawn=smoothstep(.56,.62,plate.g+.16*(sod.x-.5)+.1*(tuft-.5)+.3*(fallen-.72)-trodden);
    groundTilt*=1.-lawn; groundCavity=mix(groundCavity,1.,lawn);
    diffuseColor.rgb=mix(diffuseColor.rgb,muted(grass),lawn);
  }
  // By the Pont des Invalides the fair's own ground lies below, with its gravel and street
  // stones. The city's asphalt met both in straight lines. Now it ends across the avenue.
  if(vGround.x>-286.&&vGround.x<-239.&&vGround.y<-60.&&vGround.y>(road<0.?-200.:-150.+.5*(noise2(other*1.7)-.5))&&(road>=0.||vGround.x>-250.)) discard;
  #ifdef FORECOURT
  if(lawn<.5) courtPaving(vGround,gx,gy,px,grain,diffuseColor.rgb,groundTilt);
  #endif
  #ifdef OVER_SITE
  if(officeCourt(vGround)||moserFloor(vGround)||valleyFloor(vGround)) discard;
  // A lawn of today, by the river wall before the Czech pavilion. In 1925 the fair's walk ran there.
  if(road<-.02&&vGround.x>296.&&vGround.x<346.&&vGround.y>-124.&&vGround.y<-92.) discard;
  // And one by the house of Provence, up to the street (provenceDrive).
  if(road<-.02&&vGround.x>284.&&vGround.x<346.&&vGround.y>-200.&&vGround.y<-172.) discard;
  // At the Concorde end the street comes in as far as the kerb of the gate, and
  // the pavement by the river wears away into the gravel of the fair.
  // The edge frays into single stones up close.
  float fray=(.7*(grain-.5)+.5*(noise2(askew*13.)-.5)*(1.-smoothstep(.03,.1,px))+.4*(noise2(other*41.)-.5)*(1.-smoothstep(.01,.03,px)));
  float street=step(.5,smoothstep(284.,302.,vGround.x)+fray)*max(step(-.02,road),step(.5,smoothstep(368.,374.,vGround.x)+fray));
  // Elsewhere the footway outside gives way to the gravel in patches.
  street=max(street,step(.5,vRim+fray));
  // One road from kerb to kerb beside the esplanade.
  street=max(street,flank*step(-.02,road));
  if(max(street,max(lawn,garden*smoothstep(.55,.75,under+.5*(patches-.5))))<.5) discard;
  #endif
  // At the head of the ramp from the river the rails cross the open ground before the road.
  if(vGround.x>368. && vGround.x<403. && vGround.y>-132.)
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.205,.195),tramRails(vGround,px));
  diffuseColor.rgb*=mix(.34,1.12,plate.r);
`

const tramRails = `${stretchGLSL('toTrack')}
float tramRails(vec2 p,float px){
  float d=min(99.,${nearLine('toTrack', 'p', tramTrack)});
  // Four rails, of two tracks 3 m apart.
  d=abs(abs(d-1.5)-.72);
  return clamp((.035+.5*px-d)/px,0.,1.)*min(1.,.07/px);
}
`

// Every house of the surveyed city, its streets, and the quays that hold it
// above the river beyond the straight reach drawn in landscape.ts.
export function city(scene: T.Scene) {
  const plan = surveyed()
  if (!plan) return
  // Finishes keep what they name, and only the pictures should stay.
  const { picture, kerbs, outskirts } = plan
  const material = houseMaterial(outskirts)
  const add = (shape: T.BufferGeometry, finish: T.Material, name: string) => {
    const mesh = new T.Mesh(shape, finish)
    mesh.name = name
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  for (const part of plan.houses) {
    const mesh = add(geometry(part.shape), material, 'Paris houses')
    mesh.scale.setScalar(0.1)
    mesh.userData.fromAir = part.court
    if (!part.mirrored) mesh.layers.set(closeCity)
    const shade = mesh.clone()
    shade.name = 'Shade of houses'
    shade.userData = { customFinish: true }
    shade.layers.set(cityShade)
    shade.castShadow = true
    shade.receiveShadow = false
    scene.add(shade)
  }
  const stone = frontMaterial(),
    iron = railMaterial()
  for (const row of plan.fronts)
    for (const [shape, finish] of [
      [row.wall, stone],
      [row.iron, iron],
    ] as const) {
      const mesh = add(geometry(shape), finish, finish.name)
      mesh.scale.setScalar(0.01)
      mesh.position.set(row.middle[0], 0, row.middle[1])
      mesh.layers.set(closeCity)
    }
  add(geometry(plan.walls), material, 'Paris quays').scale.setScalar(0.1)
  const streetFinish = (overSite = false, forecourt = false, deck = false) => {
    const paving = new T.MeshStandardMaterial({
      roughness: 0.95,
    })
    paving.customProgramCacheKey = () =>
      deck
        ? 'concorde-deck'
        : forecourt
          ? 'invalides-court'
          : overSite
            ? 'palace-lawns'
            : 'paris-streets'
    paving.onBeforeCompile = (s) => {
      const { maps } = scans
      if (maps) {
        s.uniforms.groundColour = { value: maps.groundColour }
        s.uniforms.groundRelief = { value: maps.groundRelief }
        s.uniforms.wearMap = { value: maps.wearMap }
      }
      s.uniforms.plan = { value: picture }
      s.uniforms.tussocks = { value: tussocks() }
      s.uniforms.turfMap = { value: turfPicture.value ?? tussocks() }
      s.uniforms.kerbs = { value: kerbs }
      s.uniforms.outskirts = { value: outskirts }
      s.vertexShader =
        (overSite ? 'attribute float rim; varying float vRim;\n' : '') +
        'varying vec2 vGround; varying float vDown;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\n vGround=position.xz; vDown=-position.y;${overSite ? ' vRim=rim;' : ''}`,
        )
      s.fragmentShader =
        // Leaving out pixels costs a hidden street its early depth test, so only
        // the strip over the site does it.
        (overSite ? '#define OVER_SITE\nvarying float vRim;\n' : '') +
        (deck ? '#define DECK\n' : '') +
        'varying vec2 vGround; varying float vDown; uniform sampler2D plan; uniform sampler2D kerbs, outskirts;\n' +
        (maps
          ? `#define SCANS\n#define PEBBLES ${layer('gravel')}\n#define SAND ${layer('sand')}\n#define ASPHALT ${layer('asphalt')}\nuniform sampler2D wearMap;\n${scanPars}${hexTiling}${dustRoad}${settStones}`
          : '') +
        'float soft, groundCavity=1.; vec2 groundTilt=vec2(0.);\n' +
        tuftLOD('soft') +
        tussockGLSL +
        turfGLSL +
        pulseGLSL +
        tramRails +
        concordeGLSL +
        officeCourtGLSL +
        moserFloor +
        valleyFloor +
        (forecourt ? '\n#define FORECOURT\n' + courtPaving : '') +
        '\n' +
        s.fragmentShader
          .replace('#include <color_fragment>', streets)
          .replace(
            '#include <normal_fragment_maps>',
            'normal=normalize(normal-.9*(viewMatrix*vec4(groundTilt.x,0.,groundTilt.y,0.)).xyz);',
          )
          .replace(
            '#include <aomap_fragment>',
            `#include <aomap_fragment>
            reflectedLight.indirectDiffuse*=groundCavity;
            #ifdef SOFT_READ
              // The blades hand on light to each other, and that light is green. The traced cells know
              // only the ground below them. As in the gardens' own turf (gardens.ts).
              vec3 above=fromAbove(abs(dot(normalize(vNormal),vViewPosition)));
              reflectedLight.directDiffuse*=mix(vec3(1.),vec3(1.12,1.22,.92)*above,lawn*softKnown);
              reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.35,1.45,1.1)*above,lawn*softKnown);
            #endif`,
          )
          .replace('#include <opaque_fragment>', distantAir())
    }
    settle(paving, 0.002)
    leaveOutSlivers(paving, 900)
    return paving
  }
  add(geometry(plan.ground), streetFinish(), 'Paris streets').position.y = 0.03
  add(courtGround(), streetFinish(false, true), 'Court of the Invalides')
  add(concordeDeck(), streetFinish(false, false, true), 'Road of the Pont de la Concorde')
  // The survey stops at the edge of the site, which cuts through the palace
  // gardens. Lay their turf and shaded earth over the gravel on this side.
  const strip = (corners: readonly (readonly [number, number])[]) => {
    const shape = new T.Shape(corners.map(([x, z]) => new T.Vector2(x, -z)))
    const g = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2)
    return g.setAttribute('rim', new T.BufferAttribute(new Float32Array(corners.length), 1))
  }
  // Bands where the city's footway wears away into the gravel of the fair: all
  // of it along the first two corners, none along the last two.
  const worn = (corners: [number, number][]) => {
    const g = strip(corners)
    const { position, rim } = g.attributes
    for (let i = 0; i < 4; i++)
      for (const [x, z] of corners.slice(0, 2))
        if (Math.hypot(position.getX(i) - x, position.getZ(i) - z) < 0.1) rim.setX(i, 1)
    return g
  }
  const quay = (from: number, to: number, outer: number, inner: number) =>
    worn([
      [from, outer - 0.1 * from],
      [to, outer - 0.1 * to],
      [to, inner - 0.1 * to],
      [from, inner - 0.1 * from],
    ])
  const strips = mergeGeometries([
    ...gardens.map(([x0, x1, , z1]) => {
      const [w, e] = [Math.max(x0, -240), x1 > 300 ? 374 : x1]
      return strip([
        [w, -196 - 0.1 * w],
        [w, z1],
        [e, z1],
        [e, -196 - 0.1 * e],
      ])
    }),
    // The rest of the two streets beside the esplanade, up to the fence.
    strip([
      [-132, 158.5],
      [-126.5, 158.5],
      [-126.5, 588],
      [-132, 588],
    ]),
    strip([
      [121.4, 97],
      [128, 97],
      [128, 588],
      [121.4, 588],
    ]),
    // The end of the esplanade, before the square of the Invalides.
    strip([
      [-126.6, 574],
      [121.5, 574],
      [121.5, 588.1],
      [-126.6, 588.1],
    ]),
    strip([
      [111.4, 284],
      [121.4, 284],
      [121.4, 301],
      [111.4, 301],
    ]),
    // Past the Porte de la Concorde the street reaches in to the gate's own
    // kerb, and over the bank between the river wall and the bridge.
    strip([
      [282, -156],
      [282, -125],
      // From here the wall above the tram, and then the head of its ramp.
      [325.8, -113.4],
      [371.7, -118],
      [372.4, -110.7],
      [374, -109.4],
      [374, -156],
    ]),
    strip(northCorner()),
    strip(upstreamStreet),
    quay(-840, -272, 108, 101),
    worn([
      [186, 59.4],
      [341, 43.9],
      [340, 34],
      [186, 49.4],
    ]),
    worn([
      [-700, -5.8],
      [-700, -41],
      [-692.8, -34.1],
      [-691.45, -6.6],
    ]),
  ])
  add(strips, streetFinish(true), 'Palace lawns').position.y = 0.03
  countryside(scene)
}
